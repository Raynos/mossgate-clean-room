import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { verifyCameraTargets, verifyTargets } from './gauntlet-evidence.mjs';

const [registrationPath, priorPath, candidatePath, destination, seedPath] = process.argv.slice(2);
if (![registrationPath, priorPath, candidatePath, destination, seedPath].every(Boolean)) {
  throw Error('Usage: node tools/look/gauntlet-plan-packets.mjs <registration> <prior run> <candidate run> <new output> <private seed file>');
}
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const root = process.cwd();
const registration = read(registrationPath);
const lock = verifyTargets(root, read('docs/look/gauntlet/cel-mappings.json'));
const registry = verifyCameraTargets(root, lock);
const targets = new Map(lock.files.map(entry => [entry.plate, resolve(root, entry.path)]));
const cameras = new Map(registry.entries.map(entry => [entry.camera, entry]));

function loadCapture(runPath) {
  const run = resolve(runPath);
  const data = read(join(run, 'manifest.json'));
  const frames = new Map([...data.stillFrames, ...data.reachableFrames].map(frame => [frame.id + '@' + frame.layout, frame]));
  return { run, revision: data.revision, frames };
}
const prior = loadCapture(priorPath);
const candidate = loadCapture(candidatePath);
if (prior.revision.head !== registration.priorCommit ||
    prior.revision.toolingSha256 !== candidate.revision.toolingSha256 ||
    [prior.revision, candidate.revision].some(revision =>
      revision.identity !== 'clean commit archive' || revision.captureExit !== 0)) {
  throw Error('Packet generation requires the registered prior and two completed clean runs with matching capture tooling.');
}

function comparison(scene) {
  const [camera, layout] = scene.split('@');
  const registered = cameras.get(camera);
  if (!registered?.layouts.includes(layout)) throw Error('Unregistered packet unit: ' + scene);
  const a = prior.frames.get(scene);
  const b = candidate.frames.get(scene);
  if (a?.state !== 'captured' || b?.state !== 'captured') throw Error('The paired capture is missing: ' + scene);
  const positionDelta = Math.hypot(...a.camera.position.map((value, index) => value - b.camera.position[index]));
  const dot = a.camera.orientation.reduce((sum, value, index) => sum + value * b.camera.orientation[index], 0);
  const orientationDelta = Math.acos(Math.min(1, Math.abs(dot))) * 360 / Math.PI;
  const fovDelta = Math.abs(a.camera.fov - b.camera.fov);
  const compositionChanged = positionDelta > 0.25 || orientationDelta > 1 || fovDelta > 0.1;
  return {
    name: scene, target: targets.get(registered.primary),
    prior: join(prior.run, a.image), candidate: join(candidate.run, b.image),
    receipts: { prior: join(prior.run, 'captures', a.stem + '.json'), candidate: join(candidate.run, 'captures', b.stem + '.json') },
    nativeComparison: registered.type === 'reachable',
    spatialComparison: registered.type !== 'reachable',
    compositionChanged,
    lens: { positionDelta, orientationDelta, fovDelta },
  };
}

const packets = registration.chunks.map(({ id, units }) => {
  if (!/^[a-z0-9-]+$/.test(id) || !units.length || units.length > 4) throw Error('Invalid packet chunk: ' + id);
  return [id, {
    seedFile: resolve(seedPath),
    seedCommitment: resolve(dirname(registrationPath), registration.seedCommitment),
    build: { prior: { run: prior.run }, candidate: { run: candidate.run } },
    calibration: {
      scene: 'calibration control',
      target: targets.get('meadow-awake'),
      baseline: resolve('docs/look/gauntlet/benchmarks/meadow-awake-game.png'),
    },
    scenes: units.map(comparison),
  }];
});
if (new Set(packets.map(([id]) => id)).size !== packets.length) throw Error('Duplicate packet chunk.');
mkdirSync(destination);
for (const [id, packet] of packets) writeFileSync(join(destination, id + '.json'), JSON.stringify(packet, null, 2) + '\n', { flag: 'wx' });
console.log(`Prepared ${packets.length} packets with ${packets.flatMap(([, packet]) => packet.scenes).length} paired views.`);
