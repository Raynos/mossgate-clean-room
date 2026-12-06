#!/usr/bin/env node
import { randomBytes } from 'node:crypto';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { rankBySeed, sha256, targetLockPath, verifyBlindReceipt, verifySeedWitness } from './gauntlet-evidence.mjs';

const inputPath = process.argv[2];
if (inputPath === 'precommit') {
  const [commitmentPath, seedPath] = process.argv.slice(3);
  if (!commitmentPath || !seedPath) throw Error('Supply a public commitment path and a private seed path.');
  const seed = randomBytes(32).toString('hex');
  await writeFile(seedPath, seed + '\n', { flag: 'wx', mode: 0o600 });
  const commitment = { sha256: sha256(seed), createdAt: new Date().toISOString() };
  const ledgerRef = 'refs/mossgate/review-commitments';
  const git = (args, input) => execFileSync('git', args, { input, encoding: 'utf8' }).trim();
  const previous = spawnSync('git', ['rev-parse', '--verify', '--quiet', ledgerRef], { encoding: 'utf8' }).stdout.trim();
  const blob = git(['hash-object', '-w', '--stdin'], JSON.stringify(commitment) + '\n');
  const tree = git(['mktree'], `100644 blob ${blob}\tcommitment.json\n`);
  const parents = previous ? ['-p', previous] : [];
  const witness = git([
    '-c', 'user.name=Mossgate Review Coordinator', '-c', 'user.email=review-coordinator@localhost',
    'commit-tree', tree, ...parents, '-m', 'Commit independent blind-review seed',
  ]);
  git(['update-ref', '--create-reflog', ledgerRef, witness, previous || '0'.repeat(witness.length)]);
  commitment.witness = { ref: ledgerRef, commit: witness };
  await writeFile(commitmentPath, JSON.stringify(commitment, null, 2) + '\n', { flag: 'wx' });
  console.log(commitment.sha256);
  process.exit(0);
}
if (inputPath === 'draw') {
  const [poolPath, commitmentPath, seedPath, countText] = process.argv.slice(3);
  const poolBytes = await readFile(poolPath);
  const pool = JSON.parse(poolBytes);
  const commitment = JSON.parse(await readFile(commitmentPath, 'utf8'));
  const seed = (await readFile(seedPath, 'utf8')).trim();
  const count = Number(countText);
  if (sha256(seed) !== commitment.sha256 || !Array.isArray(pool) ||
      !Number.isSafeInteger(count) || count < 1 || count > pool.length ||
      new Set(pool.map(pose => pose.id)).size !== pool.length || pool.some(pose => !pose.id)) {
    throw Error('Invalid pose pool or seed commitment.');
  }
  const canonical = [...pool].sort((left, right) => left.id.localeCompare(right.id));
  const poses = rankBySeed(canonical, seed, 'held-out-poses').slice(0, count);
  console.log(JSON.stringify({ seedCommitment: commitment.sha256, poolSha256: sha256(poolBytes), poses }, null, 2));
  process.exit(0);
}
if (!inputPath) {
  console.error('Usage: node tools/look/gauntlet-blind.mjs <manifest.json>');
  console.error('Run precommit <public-commitment.json> <private-seed> before the candidate freeze.');
  process.exit(2);
}

const manifest = JSON.parse(await readFile(inputPath, 'utf8'));
if (!Array.isArray(manifest.scenes) || manifest.scenes.length === 0 || manifest.scenes.length > 4) {
  throw Error('A blind packet must contain one to four review scenes.');
}
const sourceDir = dirname(resolve(inputPath));
const seed = (await readFile(resolve(sourceDir, manifest.seedFile), 'utf8')).trim();
const commitment = JSON.parse(await readFile(resolve(sourceDir, manifest.seedCommitment), 'utf8'));
if (!/^[a-f0-9]{64}$/.test(seed) || sha256(seed) !== commitment.sha256) throw Error('Seed commitment mismatch.');
if (commitment.witness && !verifySeedWitness(process.cwd(), commitment)) throw Error('Seed is missing from the coordinator commitment history.');
const { calibration } = manifest;
if (!calibration?.target || !calibration?.baseline || !calibration?.scene) {
  throw Error('Register a target and visibly short baseline for calibration in the manifest.');
}
const packetRoot = await mkdtemp(join(process.env.LOOK_PACKET_TRANSPORT ?? tmpdir(), 'image-review-'));
const receivedDir = join(packetRoot, 'coordinator');
await mkdir(receivedDir, { mode: 0o700 });
console.log(packetRoot);

function run(command, args, cwd, stdin, outputName) {
  return new Promise((done, reject) => {
    const child = spawn(command, args, { cwd, stdio: ['pipe', 'pipe', 'pipe'] });
    const logs = ['stdout', 'stderr'].map(name => {
      const stream = createWriteStream(join(receivedDir, outputName + '.' + name), { flags: 'wx', mode: 0o600 });
      child[name].pipe(stream);
      return new Promise((finish, fail) => {
        stream.on('finish', finish);
        stream.on('error', fail);
      });
    });
    child.on('error', reject);
    child.stdin.on('error', error => {
      if (error.code !== 'EPIPE') reject(error);
    });
    child.on('close', code => {
      Promise.all(logs).then(() => done({ code }), reject);
    });
    child.stdin.end(stdin);
  });
}

const reviewers = ['claude', 'codex'];
const packets = {};
const realScenes = manifest.scenes.map(scene => ({ ...scene, kind: 'real' }));
if (new Set(realScenes.map(scene => scene.name)).size !== realScenes.length) throw Error('Review scene names must be unique.');
const duplicate = rankBySeed(realScenes, seed, 'duplicate')[0];
const scenes = [
  ...realScenes,
  { ...duplicate, kind: 'duplicate' },
  { name: calibration.scene, kind: 'parity-control', target: calibration.target, prior: calibration.baseline, candidate: calibration.target },
  { name: calibration.scene, kind: 'tie-control', target: calibration.target, prior: calibration.baseline, candidate: calibration.baseline },
];
for (const reviewer of reviewers) {
  const cwd = join(packetRoot, reviewer);
  await mkdir(cwd, { mode: 0o700 });
  const panels = [];
  const promptGroups = [];
  for (const [index, scene] of rankBySeed(scenes, seed, reviewer).entries()) {
    const panelOrder = ['target', ...rankBySeed(['prior', 'candidate'], seed, reviewer + ':panels:' + index)];
    const entries = [];
    const targetInput = resolve(sourceDir, scene.target);
    const size = spawnSync('magick', ['identify', '-format', '%wx%h', targetInput], { encoding: 'utf8' });
    const dimensions = size.stdout?.trim();
    if (size.status !== 0 || !/^\d+x\d+$/.test(dimensions)) throw Error('Cannot read reference size: ' + targetInput);
    for (const role of panelOrder) {
      const input = isAbsolute(scene[role]) ? scene[role] : join(sourceDir, scene[role]);
      const id = String(panels.length + 1).padStart(2, '0');
      const name = id + '.jpg';
      const alignment = (scene.nativeComparison || scene.spatialComparison || scene.compositionChanged || scene.hudComparison) && role !== 'target' ? [] :
        ['-resize', dimensions, '-gravity', 'center', '-background', '#181818', '-extent', dimensions];
      const args = [input, '-auto-orient', '-colorspace', 'sRGB', '-strip', ...alignment, '-sampling-factor', '4:4:4', '-quality', '92', join(cwd, name)];
      const conversion = spawnSync('magick', args, { encoding: 'utf8' });
      if (conversion.status !== 0) throw Error(conversion.stderr || conversion.error);
      const bytes = await readFile(join(cwd, name));
      const sourceSha256 = sha256(await readFile(input));
      const entry = { scene: scene.name, kind: scene.kind, group: index + 1, role, id, name, input, sha256: sha256(bytes), sourceSha256, bytes, lens: scene.lens, dimensions: alignment.length ? dimensions : 'native gameplay', closureQuestion: scene.closureQuestion };
      panels.push(entry);
      entries.push(entry);
    }
    const target = entries.find(entry => entry.role === 'target');
    const pair = entries.filter(entry => entry.role !== 'target');
    const standard = ' Compare the composition and visual finish against the reference. A clear material, lighting, or composition gap keeps parity below pass.';
    const scope = scene.hudComparison ?
      ' A and B show the same game input or HUD workload. Compare visible interface layout, value contrast, visual grouping and legibility. Notice which controls overlap, get hidden or lose visible focus. The target informs the style of the game behind the UI. Give parity based on readable and coherent HUD finish rather than whether the concept image contains a UI. Do not infer whether an untested action works.' :
      scene.cellSheet ?
      ` A and B are complete matched diagnostic cell sheets with ${scene.cellSheet.columns} columns and ${scene.cellSheet.rows} rows. Compare every matching tile in row-major order. In this group add "inspectedTiles" (the count of readable tile pairs actually inspected), "flaggedTiles" (1-based indices with a suspected visual defect), and "unreadableTiles" (1-based indices of pairs too small or unclear to inspect). Exclude unreadable pairs from the inspected count and report an empty list if none. Use the target for shared habitat traits only. A landmark absent from both game views is not a missing silhouette merely because it appears in the concept. Foreground fill is a flag if it visibly clips the camera or obscures a subject the corresponding older tile shows. Do not infer cell coverage from a few examples.` :
      scene.compositionChanged ?
      ' A and B may have different framing. Describe any framing difference separately from materials, lighting, and environmental detail.' :
      scene.spatialComparison ?
      ' A and B use the same frozen diagnostic lens. Use the reference for shared material, lighting and environmental traits. Judge appearance and visible defects without inferring reachability.' :
      scene.nativeComparison ? ' The same reachable game camera is used for A and B. Compare their composition directly and use the reference for shared material, lighting and environmental traits.' : standard;
    const feature = scene.closureQuestion ? ` For A and B independently answer this visible-feature question: ${scene.closureQuestion} In the row add "visibleFeature" with both comparison panel IDs as keys and "yes", "no", or "unreadable" for each. Answer from the picture only, regardless of your relative preference or parity.` : '';
    promptGroups.push(`Group ${index + 1}: TARGET / reference ${target.id}. A is ${pair[0].id}. B is ${pair[1].id}.${scope}${feature}`);
  }
  const parityRule = 'Follow each group’s comparison scope. A parity pass requires comparable finish on all visual traits that scope calls for. Use borderline or fail whenever you identify a clear shortfall on an applicable trait.';
  const prompt = `Review only the image pixels and this prompt. Do not use tools. Each group attaches TARGET first and its comparison images A and B second and third. Compare only A and B for preference. If A and B are identical, tie them on every criterion and give them the same parity. Target parity compares each of A and B to TARGET. Attached image IDs in order: ${panels.map(panel => panel.id).join(', ')}.\n${promptGroups.join('\n')}\nJudge the visible finish of this original stylized 3D adventure. Treat framing, finish and parity separately. Use "tie" on a criterion when neither image is clearly preferable, and on overall when neither is clearly preferable. ${parityRule} Consider a visible sky leak, severe clipping, missing silhouette or its loss in the background, and impossible camera or gameplay appearance as blockers if evident. Do not infer builds, intent or traversability. Return only JSON {"groups":[{"group":1,"overall":"02","silhouette":"02","value":"tie","materials":"03","grounding":"tie","readability":"02","parity":{"02":"borderline","03":"fail"},"blockers":{"02":[],"03":["visible clipping"]},"evidence":"brief concrete detail and largest gaps"}]}. Each criterion or overall gives one of that group's two comparison panel numbers (strings) or "tie". Parity for each comparison is "pass", "borderline" or "fail". Report one row per group. If an image did not load say so in evidence and omit that group.`;
  packets[reviewer] = { cwd, panels, prompt };
}

const key = Object.fromEntries(reviewers.map(reviewer => [reviewer, packets[reviewer].panels.map(({ bytes, ...entry }) => entry)]));
const keyBytes = JSON.stringify(key, null, 2) + '\n';
const keyCommitment = sha256(keyBytes);
const captures = {};
for (const scene of realScenes) {
  if (!scene.receipts) continue;
  captures[scene.name] = Object.fromEntries(await Promise.all(['prior', 'candidate'].map(async role => {
    const raw = await readFile(resolve(sourceDir, scene.receipts[role]), 'utf8');
    return [role, { sha256: sha256(raw), raw }];
  })));
}
const builds = {};
for (const role of ['prior', 'candidate']) {
  if (!manifest.build?.[role]?.run) continue;
  const run = resolve(sourceDir, manifest.build[role].run);
  const revision = JSON.parse(await readFile(join(run, 'revision.json'), 'utf8'));
  const status = await readFile(join(run, 'source-status.txt'), 'utf8');
  const bundle = await readFile(join(run, revision.source, 'dist', 'assets', revision.bundle));
  if (sha256(bundle) !== revision.bundleSha256) throw Error('Production bundle mismatch: ' + role);
  builds[role] = { revision, status };
}
const packet = {
  seedCommitment: commitment,
  keyCommitment,
  protocol: 'target-first-ab',
  frozenAt: manifest.frozenAt,
  heldOutDraw: manifest.heldOutDraw ? JSON.parse(await readFile(resolve(sourceDir, manifest.heldOutDraw), 'utf8')) : null,
  scenePlan: scenes.map(({ name, kind }) => ({ name, kind })),
  builds,
  captures,
  panels: Object.fromEntries(reviewers.map(reviewer => [
    reviewer,
    packets[reviewer].panels.map(({ id, sha256 }) => ({ id, sha256 })),
  ])),
  prompts: Object.fromEntries(reviewers.map(reviewer => [reviewer, packets[reviewer].prompt])),
};
const packetPath = join(receivedDir, 'packet.json');
const packetBytes = JSON.stringify(packet, null, 2) + '\n';
await writeFile(packetPath, packetBytes, { flag: 'wx', mode: 0o600 });
await writeFile(join(receivedDir, 'key.commitment'), keyCommitment + '\n', { flag: 'wx', mode: 0o600 });
const { claude, codex } = packets;
const claudePayload = JSON.stringify({
  type: 'user',
  message: {
    role: 'user',
    content: [
      { type: 'text', text: claude.prompt },
      ...claude.panels.map(panel => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: panel.bytes.toString('base64') } })),
    ],
  },
  session_id: '',
  parent_tool_use_id: null,
}) + '\n';

const claudeArgs = ['--print', '--model', 'claude-opus-5-5', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--restricted', '--safe-mode', '--strict-mcp-config', '--no-chrome', '--tools', '', '--disable-slash-commands', '--no-session-persistence', '--system-prompt', 'Review the provided images independently. Use only the prompt and attached pixels.'];
const codexArgs = ['exec', '--ephemeral', '--ignore-user-config', '--ignore-rules', '--skip-git-repo-check', '--sandbox', 'read-only', '--model', 'gpt-6.2-astra', '--disable', 'shell_tool', '--disable', 'unified_exec', '-c', 'approval_policy="never"', '-c', 'web_search="disabled"', '--color', 'never', '--image', codex.panels.map(panel => panel.name).join(','), '--', codex.prompt];
const outcomes = await Promise.allSettled([
  run('claude', claudeArgs, claude.cwd, claudePayload, 'claude'),
  run('codex', codexArgs, codex.cwd, '', 'codex'),
]);
let complete = true;
for (const [index, outcome] of outcomes.entries()) {
  const reviewer = reviewers[index];
  if (outcome.status === 'rejected' || outcome.value.code !== 0) {
    console.error(reviewer, outcome.status === 'rejected' ? outcome.reason : outcome.value.code);
    process.exitCode = 1;
    complete = false;
  }
}
if (complete) {
  const logFiles = reviewers.flatMap(reviewer => [reviewer + '.stdout', reviewer + '.stderr']);
  const logs = Object.fromEntries(await Promise.all(logFiles.map(async name => [name, sha256(await readFile(join(receivedDir, name)))])));
  const seal = { sealedAt: new Date().toISOString(), packetSha256: sha256(packetBytes), keyCommitment, logs };
  await writeFile(join(receivedDir, 'raw-seal.json'), JSON.stringify(seal, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  await writeFile(join(receivedDir, 'key.json'), keyBytes, { flag: 'wx', mode: 0o600 });
  const receipt = { version: 2, seed, revealedAt: new Date().toISOString(), packet: 'packet.json', seal: 'raw-seal.json', key: 'key.json' };
  await writeFile(join(receivedDir, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  const targetLock = JSON.parse(await readFile(targetLockPath, 'utf8'));
  const targetHashes = new Set(targetLock.files.map(file => file.sha256));
  console.log(JSON.stringify(verifyBlindReceipt(receivedDir, receipt, {
    candidateRevision: builds.candidate?.revision, targetHashes, witnessRoot: process.cwd(),
  }), null, 2));
}
