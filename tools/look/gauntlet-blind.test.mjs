import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { sha256, verifyBlindReceipt } from './gauntlet-evidence.mjs';
import { receiveBlindPacket } from './gauntlet-review-runtime.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const fakeMagick = [
  'const { copyFileSync } = require("node:fs");',
  'const [input, ...flags] = process.argv.slice(2);',
  'if (input === "identify") process.stdout.write("1x1");',
  'else copyFileSync(input, flags.at(-1));',
].join('\n');

const fakeReviewer = [
  'const { readFileSync } = require("node:fs");',
  'const { basename } = require("node:path");',
  'const claude = basename(process.argv[1]) === "claude";',
  'const images = claude',
  '  ? JSON.parse(readFileSync(0)).message.content.slice(1).map(({ source }) => source.data)',
  '  : process.argv[process.argv.indexOf("--image") + 1].split(",").map(path => readFileSync(path).toString("base64"));',
  'const groups = [];',
  'for (let index = 0; index < images.length; index += 3) {',
  '  const [target, first, second] = images.slice(index, index + 3);',
  '  const [a, b] = [index + 2, index + 3].map(id => String(id).padStart(2, "0"));',
  '  const row = { group: groups.length + 1, parity: { [a]: first === target ? "pass" : "fail", [b]: second === target ? "pass" : "fail" }, blockers: { [a]: [], [b]: [] }, evidence: "Fixture comparison" };',
  '  for (const criterion of ["overall", "silhouette", "value", "materials", "grounding", "readability"]) {',
  '    row[criterion] = first === target ? a : second === target ? b : "tie";',
  '  }',
  '  groups.push(row);',
  '}',
  'const result = JSON.stringify({ groups });',
  'if (claude) {',
  '  const model = "claude-opus-5-5";',
  '  console.log(JSON.stringify({ type: "system", subtype: "init", model, session_id: "original", tools: [], mcp_servers: [] }));',
  '  console.log(JSON.stringify({ type: "result", subtype: "success", session_id: "original", result, model_usage_since_last_result: { [model]: { canonicalModel: model } } }));',
  '} else {',
  '  console.error("session id: replacement\\nmodel: gpt-6.2-astra\\nsandbox: read-only\\napproval: never");',
  '  console.log(result);',
  '}',
].join('\n');

test('a missing reviewer leaves a verifiable partial seal and only that judge needs replacement', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'blind-partial-review-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const bin = join(directory, 'bin');
  await mkdir(bin);
  const env = { ...process.env, PATH: bin, LOOK_PACKET_TRANSPORT: directory };
  const script = (path, source) => writeFile(path, '#!' + process.execPath + '\n' + source + '\n', { mode: 0o700 });
  await script(join(bin, 'magick'), fakeMagick);
  const reviewer = join(directory, 'reviewer');
  await script(reviewer, fakeReviewer);
  await symlink(reviewer, join(bin, 'claude'));
  const seed = '1'.repeat(64);
  const manifest = join(directory, 'manifest.json');
  const target = 'target.jpg';
  const baseline = 'baseline.jpg';
  await Promise.all([
    writeFile(join(directory, 'seed'), seed),
    writeFile(join(directory, 'commitment.json'), JSON.stringify({ sha256: sha256(seed) })),
    writeFile(join(directory, target), 'reference'),
    writeFile(join(directory, baseline), 'short baseline'),
    writeFile(manifest, JSON.stringify({
      seedFile: 'seed',
      seedCommitment: 'commitment.json',
      calibration: { scene: 'control', target, baseline },
      scenes: [{ name: 'view', target, prior: baseline, candidate: baseline }],
    })),
  ]);

  const coordinator = await receiveBlindPacket(root, manifest, env);
  const read = name => readFile(join(coordinator, name), 'utf8');
  const receipt = JSON.parse(await read('receipt.json'));
  const seal = JSON.parse(await read(receipt.seal));
  assert.deepEqual(seal.exits.claude, { code: 0, signal: null });
  assert.equal(seal.exits.codex.code, null);
  assert.match(seal.exits.codex.error, /ENOENT/);
  assert.equal(seal.logs['codex.stdout'], sha256(''));
  const partial = verifyBlindReceipt(coordinator, receipt);
  assert.equal(partial.eligible, false);
  assert.equal(partial.heldOutPass, false);
  assert.equal(partial.judges.claude.calibrated, true);
  assert.equal(partial.judges.codex.calibrated, false);
  assert.deepEqual(partial.judges.codex.real, []);
  assert.match(partial.judges.codex.transportError, /ENOENT/);

  const codexLog = join(coordinator, 'codex.stderr');
  const failedLog = await readFile(codexLog);
  await writeFile(codexLog, 'changed');
  assert.throws(() => verifyBlindReceipt(coordinator, receipt), /Evidence hash mismatch: codex.stderr/);
  await writeFile(codexLog, failedLog);

  const replace = provider => spawnSync(process.execPath,
    [join(root, 'tools/look/gauntlet-replace-judge.mjs'), coordinator, provider], { cwd: root, env, encoding: 'utf8' });
  const refused = replace('claude');
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /No permitted replacement remains for claude/);

  await symlink(reviewer, join(bin, 'codex'));
  const replacement = replace('codex');
  assert.equal(replacement.status, 0, replacement.stderr);
  const updated = JSON.parse(await read('receipt.json'));
  const complete = verifyBlindReceipt(coordinator, updated);
  assert.deepEqual(complete.judges.claude, partial.judges.claude);
  assert.deepEqual(complete.judges.codex.initial, partial.judges.codex);
  assert.equal(complete.judges.codex.calibrated, true);
  assert.equal(complete.judges.codex.session, 'replacement');
  assert.deepEqual(JSON.parse(await read(receipt.seal)), seal);

  const deferred = await receiveBlindPacket(root, manifest, { ...env, LOOK_DEFER_REVIEWER: 'codex' });
  const deferredReceipt = JSON.parse(await readFile(join(deferred, 'receipt.json'), 'utf8'));
  assert.equal(JSON.parse(await readFile(join(deferred, deferredReceipt.packet), 'utf8')).deferredReviewer, 'codex');
  const waiting = verifyBlindReceipt(deferred, deferredReceipt);
  assert.equal(waiting.judges.claude.calibrated, true);
  assert.equal(waiting.judges.codex.calibrated, false);
  assert.match(waiting.judges.codex.transportError, /Review deferred before launch/);
});
