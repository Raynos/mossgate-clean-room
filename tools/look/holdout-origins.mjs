import { createHash, createHmac, randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { verifySeedWitness } from './gauntlet-evidence.mjs';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { dryCameraClearance, seedBoot, startupTicks, supportAt } from './spatial-boot.mjs';

const [url, bundleSha256, commit, commitmentPath, destination, ...options] = process.argv.slice(2);
const underground = options.includes('--cave');
const elevated = options.includes('--elevated');
const regionFlags = options.filter(argument => argument.startsWith('--region='));
const region = regionFlags[0]?.slice('--region='.length).split(',').map(Number);
const hourFlags = options.filter(argument => argument.startsWith('--hour='));
const hourText = hourFlags[0]?.slice('--hour='.length);
const hour = hourText === undefined ? 8 : Number(hourText);
const additionalIndexes = options.filter(argument => !argument.startsWith('--'));
if (!url || !/^[a-f0-9]{64}$/.test(bundleSha256 ?? '') || !/^[a-f0-9]{40}$/.test(commit ?? '') ||
    !commitmentPath || !destination || (underground && elevated) ||
    regionFlags.length > 1 || (region && (region.length !== 3 || !region.every(Number.isFinite) || region[2] <= 0)) ||
    hourFlags.length > 1 || hourText === '' || !Number.isFinite(hour) || hour < 0 || hour >= 24 ||
    options.some(argument => argument.startsWith('--') && !['--cave', '--elevated', regionFlags[0], hourFlags[0]].includes(argument))) {
  throw Error('Expected <frozen predecessor URL> <bundle SHA-256> <commit> <seed commitment JSON> <new output directory> [--cave or --elevated] [--region=x,z,radius] [--hour=0–23.999] [earlier index JSON ...]');
}

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const modes = [['dense-desktop', [180, 112]], ['dense-portrait', [100, 218]]];
const indexPath = mode => join('..', 'mossgate-remaster-artifacts', 'zone-2401707', mode, 'index.json');
const sourceModes = underground ? ['overview'] : modes.map(([mode]) => mode);
const previousPaths = [...sourceModes.map(indexPath), ...additionalIndexes];
const layer = underground ? 'under' : 'surface';
const earlierOrigins = [];
const earlierIndexes = previousPaths.map(path => {
  const bytes = readFileSync(path);
  for (const { x, z, layer: earlierLayer } of JSON.parse(bytes).records) {
    if (earlierLayer !== layer) continue;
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
const squares = Array.from({ length: 400 }, (_, index) => {
  const row = Math.floor(index / 20);
  const column = index % 20;
  return { id: `cell-${String(row).padStart(2, '0')}-${String(column).padStart(2, '0')}`,
    x: -237.5 + 25 * column, z: -237.5 + 25 * row };
});
const caveStations = underground ? JSON.parse(readFileSync(indexPath('overview'), 'utf8')).records
  .filter(record => record.layer === 'under' && /^(room|tunnel)-/.test(record.id)) : [];
const cells = (underground ? caveStations : squares).map(({ id, x, z }) => {
  const mode = sample(id + ':layout') < 0.5 ? 'dense-desktop' : 'dense-portrait';
  const width = underground ? 7 : 18;
  const alternatives = Array.from({ length: underground ? 10 : 6 }, (_, attempt) => {
    const key = id + ':' + attempt;
    return {
      x: x + width * (sample(key + ':x') - 0.5),
      z: z + width * (sample(key + ':z') - 0.5),
      heading: sample(key + ':heading') * Math.PI * 2,
      distance: (underground ? 2.4 : 5.5) + 1.5 * sample(key + ':distance'),
      pitch: (-18 + 27 * sample(key + ':pitch')) * Math.PI / 180,
    };
  });
  return { id, mode, alternatives: alternatives.filter(point =>
    (!region || Math.hypot(region[0] - point.x, region[1] - point.z) <= region[2]) &&
    earlierOrigins.every(previous => Math.hypot(previous.x - point.x, previous.z - point.z) >= 0.75)) };
}).filter(cell => cell.alternatives.length);

function screenCells(cells, underground, supportAt, cameraClearance) {
  const game = window.__mg;
  const camera = game.engine.camera;
  const rejected = {};
  const reject = reason => { rejected[reason] = (rejected[reason] ?? 0) + 1; };
  const admitted = [];
  for (const cell of cells) {
    for (const point of cell.alternatives) {
      const { x, z, heading, distance, pitch } = point;
      if (admitted.some(earlier => Math.hypot(earlier.x - x, earlier.z - z) < 0.75)) { reject('near an admitted origin'); continue; }
      const support = supportAt(x, z, underground);
      const eyeX = x - Math.sin(heading) * distance;
      const eyeY = support.floor + (underground ? 1.9 : 2.5);
      const eyeZ = z - Math.cos(heading) * distance;
      const reason = cameraClearance({x, y: support.floor, z}, [eyeX, eyeY, eyeZ], support, underground);
      if (reason) { reject(reason); continue; }

      camera.position.set(eyeX, eyeY, eyeZ);
      camera.lookAt(x, eyeY + distance * Math.tan(pitch), z);
      admitted.push({ id: cell.id, mode: cell.mode, x, z, floor: support.floor, layer: underground ? 'under' : 'surface',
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
  result = await page.eval(`(${screenCells})(${JSON.stringify(cells)}, ${underground}, (${supportAt}), (${dryCameraClearance}))`, 60000);
} finally {
  page.close();
  await closeSession(session);
}

const eligible = elevated ? result.admitted.toSorted((a, b) => b.floor - a.floor).slice(0, Math.ceil(result.admitted.length / 4))
  : result.admitted;
if (eligible.length < 12) throw Error('Fewer than twelve legal new origins');
const directory = resolve(destination);
mkdirSync(directory);
const save = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const sourceIndexes = {};
const sourceDirectories = {};
for (const [mode, viewport] of modes) {
  const local = join(directory, mode);
  mkdirSync(local);
  const records = eligible.filter(cell => cell.mode === mode).map(({ mode: _, ...record }) => record);
  const file = join(local, 'index.json');
  save(file, { hour, dryGroundScreen: true, environment: { viewport }, records });
  sourceIndexes[mode] = hash(readFileSync(file));
  sourceDirectories[mode] = local;
}
const poolFile = join(directory, 'pool.json');
save(poolFile, eligible.map(cell => ({ id: cell.mode + '/' + cell.id + '@0' })));
save(join(directory, 'geometry-screen.json'), { poseSource: commit, predecessorBundleSha256: bundleSha256,
  seedCommitment: commitment.sha256, hour, sourceIndexes, sourceDirectories, poolFile, poolSha256: hash(readFileSync(poolFile)),
  earlierIndexes, minimumEarlierOriginDistanceMetres: 0.75,
  poses: eligible.length, rejected: result.rejected, familiarSquares: !underground, familiarCaveStations: underground, newOrigins: true,
  ...(region ? { region: { center: region.slice(0, 2), radiusMetres: region[2] } } : {}),
  ...(elevated ? { elevation: { available: result.admitted.length, minimumFloorMetres: eligible.at(-1).floor, topFraction: 0.25 } } : {}),
  eligibility: 'Dry offsets, real capsule fit, unobstructed camera sphere sweep. No visual candidate inspection.' });
console.log(`Screened ${eligible.length} unseen ${underground ? 'cave' : 'surface'} camera origins`);
