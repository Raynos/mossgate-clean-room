import { createHash, createHmac, randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { verifySeedWitness } from './gauntlet-evidence.mjs';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { dryCameraClearance, seedBoot, startupTicks, supportAt } from './spatial-boot.mjs';

const [url, bundleSha256, commit, commitmentPath, destination, ...additionalIndexes] = process.argv.slice(2);
if (!url || !/^[a-f0-9]{64}$/.test(bundleSha256 ?? '') || !/^[a-f0-9]{40}$/.test(commit ?? '') ||
    !commitmentPath || !destination) {
  throw Error('Expected <frozen predecessor URL> <bundle SHA-256> <commit> <seed commitment JSON> <new output directory> [earlier index JSON ...]');
}

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const modes = [['dense-desktop', [180, 112]], ['dense-portrait', [100, 218]]];
const previousPaths = [
  ...modes.map(([mode]) => join('..', 'mossgate-remaster-artifacts', 'zone-2401707', mode, 'index.json')),
  ...additionalIndexes,
];
const earlierOrigins = [];
const earlierIndexes = previousPaths.map(path => {
  const bytes = readFileSync(path);
  for (const { x, z } of JSON.parse(bytes).records) {
    if (Number.isFinite(x) && Number.isFinite(z)) earlierOrigins.push({ x, z });
  }
  return { path: resolve(path), sha256: hash(bytes) };
});
const commitment = JSON.parse(readFileSync(commitmentPath, 'utf8'));
if (!verifySeedWitness('.', commitment)) throw Error('Missing witnessed seed commitment');
const pageResponse = await fetch(url);
const module = (await pageResponse.text()).match(/<script\b[^>]*type="module"[^>]*src="([^"]+)"/)?.[1];
if (!pageResponse.ok || !module) throw Error('Could not identify the frozen predecessor module');
const assetResponse = await fetch(new URL(module, url));
if (!assetResponse.ok || hash(Buffer.from(await assetResponse.arrayBuffer())) !== bundleSha256) {
  throw Error('The supplied predecessor bundle fingerprint does not match');
}

// Only the public commitment affects geometry generation. The concealed seed
// is used by the separate draw command after geometric screening.
const sample = label => createHmac('sha256', commitment.sha256).update(label).digest().readUInt32BE(0) / 4294967296;
const cells = Array.from({ length: 400 }, (_, index) => {
  const row = Math.floor(index / 20);
  const column = index % 20;
  const id = `cell-${String(row).padStart(2, '0')}-${String(column).padStart(2, '0')}`;
  const mode = sample(id + ':layout') < 0.5 ? 'dense-desktop' : 'dense-portrait';
  const alternatives = Array.from({ length: 6 }, (_, attempt) => {
    const key = id + ':' + attempt;
    return {
      x: -237.5 + 25 * column + 18 * (sample(key + ':x') - 0.5),
      z: -237.5 + 25 * row + 18 * (sample(key + ':z') - 0.5),
      heading: sample(key + ':heading') * Math.PI * 2,
      distance: 5.5 + 1.5 * sample(key + ':distance'),
      pitch: (-18 + 27 * sample(key + ':pitch')) * Math.PI / 180,
    };
  });
  return { id, mode, alternatives: alternatives.filter(point =>
    earlierOrigins.every(previous => Math.hypot(previous.x - point.x, previous.z - point.z) >= 0.75)) };
});

function screenCells(cells, supportAt, cameraClearance) {
  const game = window.__mg;
  const camera = game.engine.camera;
  const rejected = {};
  const reject = reason => { rejected[reason] = (rejected[reason] ?? 0) + 1; };
  const admitted = [];
  for (const cell of cells) {
    for (const point of cell.alternatives) {
      const { x, z, heading, distance, pitch } = point;
      const support = supportAt(x, z, false);
      const eyeX = x - Math.sin(heading) * distance;
      const eyeY = support.floor + 2.5;
      const eyeZ = z - Math.cos(heading) * distance;
      const reason = cameraClearance({x, y: support.floor, z}, [eyeX, eyeY, eyeZ], support);
      if (reason) { reject(reason); continue; }

      camera.position.set(eyeX, eyeY, eyeZ);
      camera.lookAt(x, eyeY + distance * Math.tan(pitch), z);
      admitted.push({ id: cell.id, mode: cell.mode, x, z, floor: support.floor, layer: 'surface',
        poses: [{ position: camera.position.toArray(), quaternion: camera.quaternion.toArray(),
          fov: cell.mode === 'dense-desktop' ? 56 : 79.01955844940153, heading, pitch, mode: 'boom' }] });
      break;
    }
  }
  return { admitted, rejected };
}

const session = 'holdout-origin-screen-' + randomUUID();
const page = await connect(await browserUrlAsync(session));
let result;
try {
  await page.viewport(1440, 896, 1);
  await page.initScript('(' + seedBoot + ')(381725,' + startupTicks + ')');
  await page.open(new URL('/?title=0&look=cel', url).href);
  await page.eval('new Promise(resolve=>{const t=setInterval(()=>{if(window.__spatialBoot?.().ticks===' + startupTicks + '){clearInterval(t);resolve(true)}},100)})', 60000);
  result = await page.eval(`(${screenCells})(${JSON.stringify(cells)}, (${supportAt}), (${dryCameraClearance}))`, 60000);
} finally {
  page.close();
  await closeSession(session);
}

if (result.admitted.length < 12) throw Error('Fewer than twelve legal new origins');
const directory = resolve(destination);
mkdirSync(directory);
const save = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const sourceIndexes = {};
const sourceDirectories = {};
for (const [mode, viewport] of modes) {
  const local = join(directory, mode);
  mkdirSync(local);
  const records = result.admitted.filter(cell => cell.mode === mode).map(({ mode: _, ...record }) => record);
  const file = join(local, 'index.json');
  save(file, { hour: 8, dryGroundScreen: true, environment: { viewport }, records });
  sourceIndexes[mode] = hash(readFileSync(file));
  sourceDirectories[mode] = local;
}
const poolFile = join(directory, 'pool.json');
save(poolFile, result.admitted.map(cell => ({ id: cell.mode + '/' + cell.id + '@0' })));
save(join(directory, 'geometry-screen.json'), { poseSource: commit, predecessorBundleSha256: bundleSha256,
  seedCommitment: commitment.sha256, sourceIndexes, sourceDirectories, poolFile, poolSha256: hash(readFileSync(poolFile)),
  earlierIndexes, minimumEarlierOriginDistanceMetres: 0.75,
  poses: result.admitted.length, rejected: result.rejected, familiarSquares: true, newOrigins: true,
  eligibility: 'Dry 25 m square offsets, real capsule fit, unobstructed camera sphere sweep. No visual candidate inspection.' });
console.log(`Screened ${result.admitted.length} unseen sub-cell camera origins`);
