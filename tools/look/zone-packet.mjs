#!/usr/bin/env node
// Turn native paired retakes into calibrated, independent review packets.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { createServer } from 'vite';
import { verifyBlindReceipt, verifyCameraTargets, verifyTargets } from './gauntlet-evidence.mjs';
import { zoneHabitat } from './zone-habitat.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const save = (path, data) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
const [directory, native, commitment, seed, ...options] = process.argv.slice(2);
if (!directory || !native || !commitment || !seed) {
  throw Error('Usage: zone-packet.mjs <report directory> <native retakes directory> <seed commitment> <private seed file> [--run]');
}
const reportDir = resolve(directory);
const nativeDir = resolve(native);
const report = read(join(reportDir, 'zone-report.json'));
const queue = read(join(reportDir, 'queue.json'));
const retakes = read(join(nativeDir, 'retakes.json'));
const mapping = verifyTargets(root, read(join(root, 'docs/look/gauntlet/cel-mappings.json')));
const registry = verifyCameraTargets(root, mapping);
const locked = new Map(mapping.files.map(file => [file.plate, file]));
const targetHashes = new Set(mapping.files.map(file => file.sha256));
const vite = await createServer({ configFile: false, root, server: { middlewareMode: true, hmr: false }, logLevel: 'error' });
const { zoneAt } = await vite.ssrLoadModule('/src/world/layout.ts');
await vite.close();

const plans = [];
const unavailable = [];
for (const [pose, frames] of Object.entries(retakes.entries)) {
  const [origin] = pose.split('@');
  const [mode, originId] = origin.split('/');
  const cell = report.modes.find(row => row.mode === mode)?.cells.find(row => row.id === originId);
  const entry = queue.entries.find(row => row.id === origin) ??
    (cell ? { ...cell, id: origin, origin: originId } : null);
  if (!entry) throw Error('Native pair was not in the spatial queue: ' + pose);
  if (frames.prior.inTerrain || frames.candidate.inTerrain) {
    unavailable.push({ pose, problem: 'Frozen lens intersects terrain; requires a second safe-pose retake' });
    continue;
  }
  if (frames.prior.clearanceFailure || frames.candidate.clearanceFailure) {
    unavailable.push({ pose, problem: 'Frozen dry-ground or camera clearance changed',
      prior: frames.prior.clearanceFailure, candidate: frames.candidate.clearanceFailure });
    continue;
  }
  const zone = zoneHabitat(entry, zoneAt);
  const { hour, overcast } = read(frames.candidate.receipt);
  let conditions = 'clear';
  if (overcast > 0.3) conditions = 'rain';
  else if (hour >= 5.5 && hour < 7) conditions = 'dawn';
  else if (hour >= 17.5 && hour < 20) conditions = 'dusk';
  const variants = registry.variants[zone];
  const target = locked.get((variants?.[conditions] ?? variants?.clear)?.[0]);
  if (!target) {
    unavailable.push({ pose, problem: 'No locked target for habitat ' + zone });
    continue;
  }
  plans.push({
    id: entry.id, pose, targetSha256: target.sha256, targetPlate: target.plate,
    scene: { name: pose, target: join(root, target.path), prior: frames.prior.image, candidate: frames.candidate.image,
      lens: 'frozen spatial lens', nativeComparison: true, spatialComparison: true,
      receipts: { prior: frames.prior.receipt, candidate: frames.candidate.receipt } },
  });
}

const packetsDir = join(nativeDir, 'packets');
mkdirSync(packetsDir, { recursive: true });
const assignmentsDir = join(reportDir, 'packet-receipts');
mkdirSync(assignmentsDir, { recursive: true });
const inputs = [];
for (let i = 0; i < plans.length; i += 4) {
  const rows = plans.slice(i, i + 4);
  const path = join(packetsDir, 'packet-' + String(i / 4 + 1).padStart(3, '0') + '.json');
  const anchor = locked.get('village-dawn');
  save(path, { seedFile: resolve(seed), seedCommitment: resolve(commitment),
    frozenAt: report.revisions.candidate.finishedAt,
    calibration: { scene: 'village-dawn calibration', target: join(root, anchor.path),
      baseline: join(root, 'docs/look/gauntlet/benchmarks/village-dawn-clean-control.jpg') },
    build: { prior: { run: report.cleanRuns.prior }, candidate: { run: report.cleanRuns.candidate } },
    scenes: rows.map(row => row.scene) });
  inputs.push({ path, entries: rows.map(row => ({ id: row.id, scene: row.pose, targetSha256: row.targetSha256,
    targetPlate: row.targetPlate, pose: row.pose })) });
}
save(join(packetsDir, 'queue.json'), { packets: inputs, unavailable });
console.log(`${inputs.length} packets prepared for ${plans.length} spatial views; ${unavailable.length} blocked before review`);

if (options.includes('--run')) {
  const run = promisify(execFile);
  for (const input of inputs) {
    const key = createHash('sha256').update(readFileSync(input.path)).digest('hex');
    const assignment = join(assignmentsDir, key + '.json');
    if (existsSync(assignment)) continue;
    try {
      // Keep the raw seal under the native batch. If capture stopped after
      // sealing, recover that same reviewer pair before starting a new one.
      const transport = join(packetsDir, 'transport', key);
      mkdirSync(transport, { recursive: true, mode: 0o700 });
      const sealed = readdirSync(transport).filter(name => name.startsWith('image-review-'))
        .map(name => join(transport, name, 'coordinator'))
        .filter(path => existsSync(join(path, 'receipt.json')));
      if (sealed.length > 1) throw Error('Multiple sealed receipts for one packet');
      let path = sealed[0];
      if (!path) {
        const argv = [join(root, 'tools/look/gauntlet-blind.mjs'), input.path];
        const { stdout } = await run(process.execPath, argv,
          { cwd: root, maxBuffer: 4 * 1024 * 1024, env: { ...process.env, LOOK_PACKET_TRANSPORT: transport } });
        path = join(stdout.trimStart().split('\n', 1)[0], 'coordinator');
      }
      const receipt = read(join(path, 'receipt.json'));
      const checked = verifyBlindReceipt(path, receipt, { candidateRevision: report.revisions.candidate, targetHashes, witnessRoot: root });
      if (checked.witnessed && checked.buildEligible) {
        for (const [provider, judge] of Object.entries(checked.judges)) {
          if (judge.calibrated || judge.initial || existsSync(join(path, 'replacement-' + provider))) continue;
          const retried = await run(process.execPath,
            [join(root, 'tools/look/gauntlet-replace-judge.mjs'), path, provider], { cwd: root });
          console.log(retried.stdout.trim());
        }
      }
      writeFileSync(assignment, JSON.stringify({ path, entries: input.entries }, null, 2) + '\n', { flag: 'wx' });
      console.log(input.entries.length + ' independent verdicts sealed at ' + path);
    } catch (error) {
      if (error.code === 'EEXIST') continue;
      console.error('Packet remains pending: ' + input.path, error.stderr?.trim() || error.message);
      process.exitCode = 1;
    }
  }
}
