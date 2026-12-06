#!/usr/bin/env node
// Plan, resume and audit independent reviews of complete spatial cell sheets.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { createServer } from 'vite';
import { verifyBlindReceipt, verifyCameraTargets, verifyTargets } from './gauntlet-evidence.mjs';
import { zoneHabitat } from './zone-habitat.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const save = (path, data, flag = 'w') => writeFileSync(path, JSON.stringify(data, null, 2) + '\n', { flag });
const lock = verifyTargets(root, read(join(root, 'docs/look/gauntlet/cel-mappings.json')));
const registry = verifyCameraTargets(root, lock);
const targets = new Map(lock.files.map(file => [file.plate, file]));
const targetHashes = new Set(lock.files.map(file => file.sha256));
const [command, directory, ...args] = process.argv.slice(2);
if (!['plan', 'extend', 'run', 'audit', 'retake', 'retry-calibration'].includes(command) || !directory) {
  throw Error('Usage: zone-sheets-review.mjs plan <zone-report directory> <new output> <commitment> <seed> [--exclude-origins=FILE] | extend <queue> <supplement> | run <queue directory> [--mode=MODE] [--through=PACKET] [--limit=N] [--exclude-origins=FILE] | audit <queue directory> [--progress] | retake <queue directory> [--limit=N] [--spread] | retry-calibration <queue directory> [--limit=N]');
}

function selectedOrigins(options, name = '--exclude-origins=') {
  const option = options.find(arg => arg.startsWith(name));
  const ids = option ? read(resolve(option.slice(name.length))) : [];
  if (!Array.isArray(ids) || ids.some(id => typeof id !== 'string' || !id.trim())) {
    throw Error('Expected a JSON array of withheld origin IDs');
  }
  return new Set(ids);
}

function sourceMatrix(mode, role) {
  const path = join(mode[role + 'Index'], 'index.json');
  const data = readFileSync(path);
  if (hash(data) !== mode[role + 'Sha256']) throw Error('Original survey index changed: ' + path);
  const survey = JSON.parse(data);
  return { survey, records: new Map(survey.records.map(record => [record.id, record])) };
}

async function plan(reportDir, output, commitment, seed, options) {
  if (!output || !commitment || !seed) throw Error('A report, output, written commitment and private seed file are required');
  const report = read(join(reportDir, 'zone-report.json'));
  const excluded = selectedOrigins(options);
  const included = selectedOrigins(options, '--only-origins=');
  const prefix = options.find(arg => arg.startsWith('--packet-prefix='))?.slice('--packet-prefix='.length);
  if (options.some(arg => arg.startsWith('--only-origins=')) && !included.size) throw Error('No released origins selected');
  if ((included.size || prefix !== undefined) && !/^[a-z0-9-]+$/.test(prefix ?? '')) {
    throw Error('A supplement requires a unique --packet-prefix');
  }
  mkdirSync(output);
  mkdirSync(join(output, 'proofs'));
  mkdirSync(join(output, 'inputs'));
  mkdirSync(join(output, 'sealed'));
  const vite = await createServer({ configFile: false, root, server: { middlewareMode: true, hmr: false }, logLevel: 'error' });
  const { zoneAt } = await vite.ssrLoadModule('/src/world/layout.ts');
  await vite.close();

  const eligible = [], blocked = [];
  for (const mode of report.modes) {
    const sources = Object.fromEntries(['prior', 'candidate'].map(role => [role, sourceMatrix(mode, role)]));
    const tiles = mode.mode === 'overview' ? 5 : 72;
    for (const cell of mode.cells) {
      const id = 'sheet/' + mode.mode + '/' + cell.id;
      if (included.size && !included.has(cell.id)) continue;
      if (excluded.has(cell.id)) {
        blocked.push({ id, mode: mode.mode, origin: cell.id, tiles, problem: 'withheld for a later blind review' });
        continue;
      }
      const habitat = zoneHabitat({ ...cell, origin: cell.id }, zoneAt);
      const target = targets.get(registry.variants[habitat]?.clear?.[0]);
      if (!target || !cell.before || !cell.after || cell.retakes.length || cell.poseRows.length !== tiles) {
        blocked.push({ id, mode: mode.mode, origin: cell.id, tiles,
          problem: !target ? 'no approved habitat reference' : 'incomplete exact-pose sheet pair',
          retakes: cell.retakes });
        continue;
      }
      const proof = {};
      const images = { prior: cell.before, candidate: cell.after };
      for (const role of ['prior', 'candidate']) {
        const { survey, records } = sources[role];
        const record = records.get(cell.id);
        const filepath = join(output, 'proofs', mode.mode + '-' + cell.id + '-' + role + '.json');
        save(filepath, { id, sourceCommit: report.revisions[role].head,
          bundle: survey.environment.bundle, bundleSha256: survey.environment.bundleSha256,
          imageSha256: images[role].sha256, indexSha256: mode[role + 'Sha256'], settings: {
            viewport: survey.environment.viewport, hour: survey.hour, quality: survey.environment.quality,
          }, poses: record.poses });
        proof[role] = filepath;
      }
      const columns = tiles === 72 ? 12 : 5;
      eligible.push({ id, mode: mode.mode, origin: cell.id, tiles, targetSha256: target.sha256,
        targetPlate: target.plate, imageSha256: { prior: cell.before.sha256, candidate: cell.after.sha256 },
        proofSha256: Object.fromEntries(Object.entries(proof).map(([role, filepath]) => [role, hash(readFileSync(filepath))])),
        scene: { name: id, target: join(root, target.path), prior: cell.before.path, candidate: cell.after.path,
          receipts: proof, nativeComparison: true, cellSheet: { columns, rows: tiles / columns } } });
    }
  }
  const packets = [];
  for (const mode of report.modes) {
    const rows = eligible.filter(entry => entry.mode === mode.mode);
    for (let next = 0; next < rows.length; next += 4) {
      const batch = rows.slice(next, next + 4);
      const id = [prefix, mode.mode, String(next / 4 + 1).padStart(3, '0')].filter(Boolean).join('-');
      const input = join(output, 'inputs', id + '.json');
      save(input, { seedFile: resolve(seed), seedCommitment: resolve(commitment), frozenAt: report.revisions.candidate.finishedAt,
        calibration: { scene: 'village-dawn calibration', target: join(root, targets.get('village-dawn').path),
          baseline: join(root, 'docs/look/gauntlet/benchmarks/village-dawn-clean-control.jpg') },
        build: { prior: { run: report.cleanRuns.prior }, candidate: { run: report.cleanRuns.candidate } },
        scenes: batch.map(entry => entry.scene) });
      packets.push({ id, input, inputSha256: hash(readFileSync(input)),
        cells: batch.map(({ scene, ...entry }) => entry) });
    }
  }
  save(join(output, 'sheet-queue.json'), { version: 1, report: reportDir, revisions: report.revisions, packets, blocked });
  const withheld = blocked.filter(cell => excluded.has(cell.origin)).length;
  console.log(`${eligible.length} complete sheet pairs in ${packets.length} packets; ${withheld} withheld; ${blocked.length - withheld} blocked`);
}

function extend(directory, supplement) {
  const path = join(directory, 'sheet-queue.json');
  const original = read(path);
  const extra = read(join(resolve(supplement), 'sheet-queue.json'));
  if (original.report !== extra.report || JSON.stringify(original.revisions) !== JSON.stringify(extra.revisions)) {
    throw Error('A supplement must use the original exact comparison');
  }
  const withheld = new Set(original.blocked.filter(row => row.problem === 'withheld for a later blind review').map(row => row.id));
  const packetIds = new Set(original.packets.map(packet => packet.id));
  const released = new Set();
  for (const packet of extra.packets) {
    if (packetIds.has(packet.id) || hash(readFileSync(packet.input)) !== packet.inputSha256) throw Error('Invalid supplemental packet ' + packet.id);
    packetIds.add(packet.id);
    for (const cell of packet.cells) {
      if (!withheld.has(cell.id) || released.has(cell.id)) throw Error('Supplement can release only an originally withheld row: ' + cell.id);
      released.add(cell.id);
    }
  }
  const staging = path + '.supplement';
  save(staging, { ...original, packets: [...original.packets, ...extra.packets],
    blocked: original.blocked.filter(row => !released.has(row.id)) }, 'wx');
  renameSync(staging, path);
  console.log(`Added ${released.size} previously withheld layout rows in ${extra.packets.length} supplemental packets`);
}

const runFile = promisify(execFile);
async function run(directory, args) {
  const queue = read(join(directory, 'sheet-queue.json'));
  const capacity = Number(process.env.ZONE_SHEET_WORKERS ?? 2);
  if (![1, 2].includes(capacity)) throw Error('ZONE_SHEET_WORKERS must be 1 or 2');
  const limit = Number(args.find(arg => arg.startsWith('--limit='))?.split('=')[1] ?? queue.packets.length);
  if (!Number.isInteger(limit) || limit < 1) throw Error('Invalid packet limit');
  const mode = args.find(arg => arg.startsWith('--mode='))?.slice('--mode='.length);
  const packets = queue.packets.filter(packet => mode === undefined || packet.cells.every(cell => cell.mode === mode));
  if (mode !== undefined && !packets.length) throw Error('Unknown or empty review mode: ' + mode);
  const through = args.find(arg => arg.startsWith('--through='))?.slice('--through='.length);
  const throughIndex = through === undefined ? packets.length - 1 : packets.findIndex(packet => packet.id === through);
  if (through !== undefined && throughIndex < 0) throw Error('Unknown final packet: ' + through);
  const initiallyReserved = selectedOrigins(args);
  const pending = packets.slice(0, throughIndex + 1).filter(packet => !packet.cells.some(cell => initiallyReserved.has(cell.origin)) &&
    !existsSync(join(directory, 'sealed', packet.id, 'receipt.json')));
  if (args.includes('--by-origin')) {
    const modeRank = ['overview', 'dense-desktop', 'dense-portrait'];
    pending.sort((a, b) => a.cells[0].origin.localeCompare(b.cells[0].origin) ||
      modeRank.indexOf(a.cells[0].mode) - modeRank.indexOf(b.cells[0].mode));
  }
  pending.splice(limit);
  await Promise.all(Array.from({ length: capacity }, async () => {
    for (let packet = pending.shift(); packet; packet = pending.shift()) {
      const reserved = selectedOrigins(args);
      if (packet.cells.some(cell => reserved.has(cell.origin))) {
        console.log(packet.id + ' remains pending because it includes a withheld origin');
        continue;
      }
      if (hash(readFileSync(packet.input)) !== packet.inputSha256) throw Error('Packet input changed: ' + packet.id);
      try {
        const { stdout } = await runFile(process.execPath, [join(root, 'tools/look/gauntlet-blind.mjs'), packet.input],
          { cwd: root, maxBuffer: 4 * 1024 * 1024 });
        const coordinator = join(stdout.trimStart().split('\n', 1)[0], 'coordinator');
        if (!existsSync(join(coordinator, 'receipt.json'))) throw Error('No sealed receipt');
        const saved = join(directory, 'sealed', packet.id);
        mkdirSync(saved, { recursive: true });
        for (const file of ['packet.json', 'key.json', 'key.commitment', 'raw-seal.json', 'claude.stdout', 'claude.stderr', 'codex.stdout', 'codex.stderr', 'receipt.json']) {
          cpSync(join(coordinator, file), join(saved, file));
        }
        console.log(packet.id + ': ' + packet.cells.length + ' independent paired cell observations sealed');
      } catch (error) {
        save(join(directory, 'sealed', packet.id + '-error.json'), { packet: packet.id, error: error.stderr ?? error.message });
        console.error(packet.id + ' remains pending: ' + error.message);
        process.exitCode = 1;
      }
    }
  }));
}

function checkPlots(cell, rawPacket, key, revisions) {
  const scenes = key.claude.filter(panel => panel.kind === 'real' && panel.scene === cell.id);
  const target = scenes.find(panel => panel.role === 'target');
  if (target?.sourceSha256 !== cell.targetSha256 || targets.get(cell.targetPlate)?.sha256 !== cell.targetSha256) return false;
  const proofByRole = {};
  const complete = ['prior', 'candidate'].every(role => {
    const raw = rawPacket.captures[cell.id]?.[role];
    const imagePanel = scenes.find(panel => panel.role === role);
    if (!raw || hash(raw.raw) !== cell.proofSha256[role] || imagePanel?.sourceSha256 !== cell.imageSha256[role]) return false;
    const proof = JSON.parse(raw.raw);
    proofByRole[role] = proof;
    return proof.poses.length === cell.tiles && proof.imageSha256 === cell.imageSha256[role] &&
      proof.sourceCommit === revisions[role].head && proof.bundleSha256 === revisions[role].bundleSha256;
  });
  if (!complete) return false;
  const { prior, candidate } = proofByRole;
  return JSON.stringify(prior.settings) === JSON.stringify(candidate.settings) && prior.poses.every((a, index) => {
    const b = candidate.poses[index];
    const distance = Math.hypot(...a.position.map((value, axis) => value - b.position[axis]));
    const dot = a.quaternion.reduce((sum, component, i) => sum + component * b.quaternion[i], 0);
    const lengths = Math.hypot(...a.quaternion) * Math.hypot(...b.quaternion);
    const degrees = 2 * Math.acos(Math.min(1, Math.abs(dot / lengths))) * 180 / Math.PI;
    return a.mode === b.mode && distance <= 0.01 && degrees <= 0.05 && Math.abs(a.fov - b.fov) <= 0.005;
  });
}

// Older workers saved the first pair under attempts/ and reran both reviewers.
// Recover only the failed provider's single retry from the identical packet.
function sheetJudges(directory, id, currentPath, verdict, options) {
  const archive = join(directory, 'attempts', id);
  if (!existsSync(archive)) return verdict.judges;
  const attempts = readdirSync(archive);
  if (attempts.length !== 1) throw Error('Ambiguous initial sheet review: ' + id);
  const initialPath = join(archive, attempts[0]);
  const receipt = read(join(initialPath, 'receipt.json'));
  const initial = verifyBlindReceipt(initialPath, receipt, options);
  const firstSeal = read(join(initialPath, receipt.seal));
  const nextSeal = read(join(currentPath, 'raw-seal.json'));
  if (firstSeal.packetSha256 !== nextSeal.packetSha256 || firstSeal.keyCommitment !== nextSeal.keyCommitment ||
      Date.parse(firstSeal.sealedAt) >= Date.parse(nextSeal.sealedAt)) {
    throw Error('Whole-cell retry changed its sealed inputs: ' + id);
  }
  for (const [name, judge] of Object.entries(initial.judges)) {
    if (judge.calibrated) continue;
    const second = verdict.judges[name];
    if (second.session === judge.session || second.initial) throw Error('Invalid replacement session for ' + id);
    initial.judges[name] = { ...second, initial: judge };
  }
  return initial.judges;
}

function audit(directory, args) {
  const queue = read(join(directory, 'sheet-queue.json'));
  const reserved = selectedOrigins(args);
  const nativeAudit = join(queue.report, 'zone-verdict.json');
  const native = new Map(existsSync(nativeAudit) ? read(nativeAudit).coverage.flatMap(row => row.reviews)
    .filter(review => review.calibrated && review.matched && review.retainsPriorPose &&
      ['no loss in inspected view', 'shared blocker', 'regression flagged'].includes(review.status))
    .map(review => [review.pose, review.status]) : []);
  const rows = [];
  for (const packet of queue.packets) {
    const path = join(directory, 'sealed', packet.id);
    if (!existsSync(join(path, 'receipt.json'))) {
      rows.push(...packet.cells.map(cell => ({ ...cell, status: reserved.has(cell.origin) ? 'withheld' : 'pending' })));
      continue;
    }
    const receipt = read(join(path, 'receipt.json'));
    const options = { candidateRevision: queue.revisions.candidate, targetHashes, witnessRoot: root };
    const result = verifyBlindReceipt(path, receipt, options);
    const judges = Object.values(sheetJudges(directory, packet.id, path, result, options));
    const record = read(join(path, receipt.packet));
    const key = read(join(path, receipt.key));
    const calibrated = result.buildEligible && result.witnessed && judges.every(judge => judge.calibrated);
    for (const cell of packet.cells) {
      const evidence = checkPlots(cell, record, key, queue.revisions);
      const observations = judges.map(judge => judge.real.find(row => row.scene === cell.id));
      const allTiles = Array.from({ length: cell.tiles }, (_, index) => index + 1);
      const validIndices = tiles => Array.isArray(tiles) && new Set(tiles).size === tiles.length &&
        tiles.every(tile => Number.isInteger(tile) && tile > 0 && tile <= cell.tiles);
      const validTiles = row => Number.isInteger(row?.inspectedTiles) && row.inspectedTiles >= 0 &&
        row.inspectedTiles <= cell.tiles && validIndices(row.flaggedTiles);
      const unreadable = row => {
        if (!validTiles(row)) return allTiles;
        if (validIndices(row.unreadableTiles) && row.unreadableTiles.length === cell.tiles - row.inspectedTiles &&
            row.unreadableTiles.every(tile => !row.flaggedTiles.includes(tile))) return row.unreadableTiles;
        if (row.inspectedTiles === cell.tiles && row.unreadableTiles === undefined) return [];
        return allTiles;
      };
      const missingReview = new Set(observations.flatMap(unreadable));
      const nativeVerdict = tile => native.get(cell.mode + '/' + cell.origin + '@' + (tile - 1));
      const wholeCell = calibrated && evidence && [...missingReview].every(tile => nativeVerdict(tile));
      const flags = new Set(observations.filter(validTiles).flatMap(row => row.flaggedTiles).concat([...missingReview]));
      const loss = observations.some(row => row && (Object.values(row.votes).includes('prior') || row.blockers.candidate.length));
      const status = !calibrated || !evidence ? 'unverified' : !wholeCell ? 'incomplete visual review' :
        loss || flags.size ? 'native follow-up' : 'non-loss';
      const retakes = status === 'native follow-up' || status === 'incomplete visual review' ?
        (flags.size ? [...flags] : allTiles).map(tile => tile - 1).sort((a, b) => a - b) : [];
      const nativeVerdicts = retakes.flatMap(frame => {
        const verdict = native.get(cell.mode + '/' + cell.origin + '@' + frame);
        return verdict ? [{ frame, verdict }] : [];
      });
      rows.push({ ...cell, status, wholeCell, supplementedByNativeReview: wholeCell && missingReview.size > 0,
        observations, nativeVerdicts,
        nativeRetakes: retakes.filter(frame => !nativeVerdicts.some(review => review.frame === frame)) });
    }
  }
  const whole = rows.filter(row => row.wholeCell);
  const surfaceModes = ['dense-desktop', 'dense-portrait', 'overview'];
  const reviewedSurface = new Map();
  for (const row of whole) {
    if (!surfaceModes.includes(row.mode) || !/^cell-\d{2}-\d{2}$/.test(row.origin)) continue;
    reviewedSurface.set(row.origin, (reviewedSurface.get(row.origin) ?? 0) + 1);
  }
  const stats = { cells: rows.length + queue.blocked.length, wholeCellsInspected: whole.length,
    wholeCellsInspectedWithNativeSupplement: whole.filter(row => row.supplementedByNativeReview).length,
    surfaceOriginsInspectedInEveryLayout: [...reviewedSurface.values()].filter(count => count === surfaceModes.length).length,
    withheldRows: queue.blocked.filter(row => row.problem === 'withheld for a later blind review').length +
      rows.filter(row => row.status === 'withheld').length,
    entireCellsWithNoLoss: rows.filter(row => row.status === 'non-loss').length,
    nativePosesIndependentlyReviewed: rows.reduce((sum, row) => sum + (row.nativeVerdicts?.length ?? 0), 0),
    nativeRegressionFlags: rows.reduce((sum, row) => sum + (row.nativeVerdicts?.filter(review => review.verdict === 'regression flagged').length ?? 0), 0),
    nativeSharedBlockers: rows.reduce((sum, row) => sum + (row.nativeVerdicts?.filter(review => review.verdict === 'shared blocker').length ?? 0), 0),
    pending: rows.filter(row => ['pending', 'withheld', 'unverified', 'incomplete visual review'].includes(row.status)).length + queue.blocked.length,
    exactPosesAwaitingNativeReview: rows.reduce((sum, row) => sum + (row.nativeRetakes?.length ?? 0), 0) };
  save(join(directory, 'sheet-audit.json'), { ...stats, rows, blocked: queue.blocked });
  save(join(directory, 'native-follow-up.json'), rows.flatMap(row =>
    (row.nativeRetakes ?? []).map(frame => ({ frame, request: row.mode + '/' + row.origin + '@' + frame, status: row.status }))));
  console.log(JSON.stringify(stats));
  const hasOpenResults = stats.pending || stats.exactPosesAwaitingNativeReview || stats.nativeRegressionFlags || stats.nativeSharedBlockers;
  if (hasOpenResults && !args.includes('--progress')) process.exitCode = 1;
}

async function retryCalibration(directory, args) {
  const queue = read(join(directory, 'sheet-queue.json'));
  const limit = Number(args.find(arg => arg.startsWith('--limit='))?.split('=')[1] ?? 1);
  if (!Number.isInteger(limit) || limit < 1) throw Error('Invalid retry limit');
  const mode = args.find(arg => arg.startsWith('--mode='))?.slice('--mode='.length);
  const reserved = selectedOrigins(args);
  const assignments = join(queue.report, 'packet-receipts');
  const paths = [];
  if (existsSync(assignments)) {
    for (const file of readdirSync(assignments).filter(name => name.endsWith('.json')).sort()) {
      const { path, entries } = read(join(assignments, file));
      if (entries.every(({ id }) => {
        const [layout, origin] = id.split('/');
        return (!mode || layout === mode) && !reserved.has(origin);
      })) paths.push(path);
    }
  }
  for (const packet of queue.packets) {
    if (packet.cells.some(cell => (mode && cell.mode !== mode) || reserved.has(cell.origin))) continue;
    if (existsSync(join(directory, 'attempts', packet.id))) continue;
    paths.push(join(directory, 'sealed', packet.id));
  }
  let count = 0;
  for (const path of paths) {
    if (count >= limit) break;
    if (!existsSync(join(path, 'receipt.json'))) continue;
    const verdict = verifyBlindReceipt(path, read(join(path, 'receipt.json')), {
      candidateRevision: queue.revisions.candidate, targetHashes, witnessRoot: root,
    });
    if (!verdict.buildEligible || !verdict.witnessed) continue;
    const failed = Object.entries(verdict.judges).filter(([provider, judge]) => !judge.calibrated && !judge.initial &&
      !existsSync(join(path, 'replacement-' + provider)));
    if (!failed.length) continue;
    for (const [provider] of failed) {
      const { stdout } = await runFile(process.execPath,
        [join(root, 'tools/look/gauntlet-replace-judge.mjs'), path, provider], { cwd: root });
      console.log(stdout.trim());
    }
    count++;
  }
  if (!count) console.log('No eligible packets need a calibration retry');
  if (count && existsSync(assignments)) {
    const { stdout } = await runFile(process.execPath,
      [join(root, 'tools/look/zone-report.mjs'), 'audit', queue.report, '--progress'], { cwd: root });
    console.log(stdout.trim());
  }
}

function spreadNative(report, pending, attempted, limit) {
  const groups = new Map(report.modes.flatMap(mode => mode.cells.map(cell => {
    const region = cell.layer === 'under' ? cell.id.replace(/-\d+-\d+$/, '') :
      Math.floor(cell.x / 100) + ',' + Math.floor(cell.z / 100);
    return [mode.mode + '/' + cell.id, cell.layer + ':' + region];
  })));
  const groupOf = request => groups.get(request.split('@')[0]);
  const usage = new Map();
  for (const request of attempted) {
    const group = groupOf(request);
    usage.set(group, (usage.get(group) ?? 0) + 1);
  }
  const pool = new Map();
  for (const row of pending) {
    const group = groupOf(row.request);
    if (!group) throw Error('Native pose is outside the registered comparison: ' + row.request);
    const groupRows = pool.get(group) ?? [];
    groupRows.push(row);
    pool.set(group, groupRows);
  }
  for (const [group, rows] of pool) {
    rows.sort((a, b) => Number(b.status === 'incomplete visual review') - Number(a.status === 'incomplete visual review') ||
      hash(group + a.request).localeCompare(hash(group + b.request)));
  }
  const selected = [];
  while (pool.size && selected.length < limit) {
    const group = [...pool.keys()].sort((a, b) => (usage.get(a) ?? 0) - (usage.get(b) ?? 0) ||
      hash(a).localeCompare(hash(b)))[0];
    const rows = pool.get(group);
    selected.push(rows.shift().request);
    if (!rows.length) pool.delete(group);
    usage.set(group, (usage.get(group) ?? 0) + 1);
  }
  return selected;
}

async function retake(directory, args) {
  const queue = read(join(directory, 'sheet-queue.json'));
  const pending = read(join(directory, 'native-follow-up.json'));
  const limit = Number(args.find(arg => arg.startsWith('--limit='))?.split('=')[1] ?? 12);
  if (!Number.isInteger(limit) || limit < 1 || limit > 48) throw Error('Native batch size must be 1–48');
  if (!pending.length) { console.log('No flagged native retakes'); return; }
  if (!queue.packets.length) throw Error('No committed packet inputs for this queue');
  const donePath = join(directory, 'native-attempts.json');
  const activePath = join(directory, 'native-active.json');
  const done = new Set(existsSync(donePath) ? read(donePath) : []);
  const reserved = selectedOrigins(args);
  const withheld = request => reserved.has(request.split('@')[0].split('/').at(-1));
  const available = pending.filter(row => !done.has(row.request) && !withheld(row.request));
  const selection = existsSync(activePath) ? read(activePath) : args.includes('--spread')
    ? spreadNative(read(join(queue.report, 'zone-report.json')), available, done, limit)
    : available.slice(0, limit).map(row => row.request);
  if (!selection.length) { console.log('All flagged retakes have been attempted'); return; }
  if (selection.some(withheld)) throw Error('A native batch includes a newly reserved origin');
  if (!existsSync(activePath)) save(activePath, selection, 'wx');
  const output = join(directory, 'native-' + hash(selection.join('\n')).slice(0, 10));
  if (selection.every(pose => done.has(pose))) {
    renameSync(activePath, join(output, 'completed-selection.json'));
    return;
  }
  const committed = read(queue.packets[0].input);
  if (!existsSync(join(output, 'retakes.json'))) {
    const { stdout } = await runFile(process.execPath, [join(root, 'tools/look/zone-retake.mjs'), queue.report, output, ...selection],
      { cwd: root, env: { ...process.env, ZONE_RETAKE_RESUME: '1' } });
    console.log(stdout.trim());
  }
  const { stdout } = await runFile(process.execPath, [join(root, 'tools/look/zone-packet.mjs'), queue.report, output,
    committed.seedCommitment, committed.seedFile, '--run'], { cwd: root });
  console.log(stdout.trim());
  const summary = await runFile(process.execPath, [join(root, 'tools/look/zone-report.mjs'), 'audit', queue.report, '--progress'], { cwd: root });
  console.log(summary.stdout.trim());
  for (const pose of selection) done.add(pose);
  const pendingPath = donePath + '.pending';
  save(pendingPath, [...done]);
  renameSync(pendingPath, donePath);
  renameSync(activePath, join(output, 'completed-selection.json'));
}

if (command === 'plan') await plan(resolve(directory), args[0] && resolve(args[0]), args[1], args[2], args.slice(3));
else if (command === 'extend') extend(resolve(directory), args[0]);
else if (command === 'run') await run(resolve(directory), args);
else if (command === 'retake') await retake(resolve(directory), args);
else if (command === 'retry-calibration') await retryCalibration(resolve(directory), args);
else audit(resolve(directory), args);
