import { createHash, createHmac, randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { verifySeedWitness } from './gauntlet-evidence.mjs';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { dryCameraClearance, seedBoot, startupTicks, supportAt } from './spatial-boot.mjs';

const [url, bundleSha256, commit, commitmentPath, destination, ...options] = process.argv.slice(2);
const underground = options.includes('--cave');
const elevated = options.includes('--elevated');
const perimeter = options.includes('--perimeter');
const sward = options.includes('--sward');
const focusFlags = options.filter(argument => argument.startsWith('--focus='));
const focusPath = focusFlags[0]?.slice('--focus='.length);
const focus = focusPath ? JSON.parse(readFileSync(focusPath, 'utf8')) : null;
const regionFlags = options.filter(argument => argument.startsWith('--region='));
const region = regionFlags[0]?.slice('--region='.length).split(',').map(Number);
const hourFlags = options.filter(argument => argument.startsWith('--hour='));
const hourText = hourFlags[0]?.slice('--hour='.length);
const hour = hourText === undefined ? 8 : Number(hourText);
const additionalIndexes = options.filter(argument => !argument.startsWith('--'));
if (!url || !/^[a-f0-9]{64}$/.test(bundleSha256 ?? '') || !/^[a-f0-9]{40}$/.test(commit ?? '') ||
    !commitmentPath || !destination || [underground || focus, elevated, perimeter, sward].filter(Boolean).length > 1 ||
    (perimeter && region) || (sward && !region) || (focus && region) || focusFlags.length > 1 || focusPath === '' ||
    regionFlags.length > 1 || (region && (region.length !== 3 || !region.every(Number.isFinite) || region[2] <= 0)) ||
    hourFlags.length > 1 || hourText === '' || !Number.isFinite(hour) || hour < 0 || hour >= 24 ||
    options.some(argument => argument.startsWith('--') && !['--cave', '--elevated', '--perimeter', '--sward', focusFlags[0], regionFlags[0], hourFlags[0]].includes(argument))) {
  throw Error('Expected <frozen predecessor URL> <bundle SHA-256> <commit> <seed commitment JSON> <new output directory> [--cave, --elevated, --perimeter, --sward or --focus=JSON] [--region=x,z,radius] [--hour=0–23.999] [earlier index JSON ...]');
}
const point = xz => Array.isArray(xz) && xz.length === 2 && xz.every(value => Number.isFinite(value) && Math.abs(value) < 250);
const focusTarget = site => site.surface === 'skyline'
  ? !underground && Array.isArray(site.target) && site.target.length === 2
    && site.target.every(value => Number.isFinite(value) && Math.abs(value) < 2000)
    && Number.isFinite(site.elevation)
  : point(site.target);
if (focusPath && (!Array.isArray(focus) || !focus.length || new Set(focus.map(site => site?.id)).size !== focus.length ||
    focus.some(site => !site || !/^[a-z][a-z-]*$/.test(site.id) || !point(site.footing) || !focusTarget(site)
      || !Number.isFinite(site.radius) || site.radius <= 0 || !['land', 'water', 'skyline'].includes(site.surface)
      || (site.sameSideAsFooting !== undefined && (typeof site.sameSideAsFooting !== 'boolean' ||
        (site.sameSideAsFooting && Math.hypot(site.footing[0] - site.target[0], site.footing[1] - site.target[1]) < 0.75)))
      || (site.aimHeight !== undefined && (!Number.isFinite(site.aimHeight) || site.aimHeight < 0.24 || site.aimHeight > 10))
      || (site.distanceRange !== undefined && (!Array.isArray(site.distanceRange) || site.distanceRange.length !== 2
        || !site.distanceRange.every(Number.isFinite) || site.distanceRange[0] < 2
        || site.distanceRange[1] <= site.distanceRange[0]))))) {
  throw Error('Each focus needs a unique name, valid footing and target positions, and a positive radius. Skyline targets require a measured elevation. Any distance range must increase from at least 2 metres.');
}

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const modes = [['dense-desktop', [180, 112]], ['dense-portrait', [100, 218]]];
const indexPath = mode => join('..', 'mossgate-remaster-artifacts', 'zone-2401707', mode, 'index.json');
const sourceModes = underground ? ['overview'] : modes.map(([mode]) => mode);
const historicalBoundary = perimeter ? ['boundary-desktop', 'boundary-portrait'].map(mode =>
  join('..', 'mossgate-remaster-artifacts', 'zone-ceea8e8', mode, 'index.json')) : [];
const previousPaths = [...sourceModes.map(indexPath), ...historicalBoundary, ...additionalIndexes];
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
const isUnseen = point => earlierOrigins.every(previous => Math.hypot(previous.x - point.x, previous.z - point.z) >= 0.75);
const cells = perimeter ? perimeterCells() : sward ? swardCells() : focus ? focusCells() : (underground ? caveStations : squares).map(({ id, x, z }) => {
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
    isUnseen(point)) };
}).filter(cell => cell.alternatives.length);

function perimeterCells() {
  const directions = [
    ['north', 0, -1], ['northeast', 1, -1], ['east', 1, 0], ['southeast', 1, 1],
    ['south', 0, 1], ['southwest', -1, 1], ['west', -1, 0], ['northwest', -1, -1],
  ];
  return directions.flatMap(([side, xSign, zSign]) => modes.flatMap(([mode]) =>
    ['out', 'along'].flatMap(facing => Array.from({ length: 12 }, (_, offset) => {
      const stratum = [side, facing, mode].join('/');
      const id = [side, facing, offset].join('-');
      const alternatives = Array.from({ length: 16 }, (_, attempt) => {
        const key = 'perimeter:' + stratum + ':' + offset + ':' + attempt;
        const inwardRetry = attempt >= 6;
        const coordinate = (sign, axis) => sign
          ? sign * ((inwardRetry ? 238.5 : 248.5) - (inwardRetry ? 17 : 10) * sample(key + ':' + axis))
          : 435 * (sample(key + ':' + axis) - 0.5);
        const outward = Math.atan2(xSign, zSign);
        const turn = facing === 'out' ? 0 : (sample(key + ':end') < 0.5 ? -1 : 1) * Math.PI * 0.39;
        return {
          x: coordinate(xSign, 'x'), z: coordinate(zSign, 'z'),
          heading: outward + turn + (sample(key + ':yaw') - 0.5) * Math.PI / 12,
          pitch: (-14 + 18 * sample(key + ':pitch')) * Math.PI / 180,
          distance: 5.5 + 1.5 * sample(key + ':distance'),
          inwardRetry,
        };
      }).filter(isUnseen);
      return { id, mode, stratum, alternatives };
    }))));
}

function swardCells() {
  return squares.filter(({x,z}) => Math.hypot(x - region[0], z - region[1]) <= region[2] + 13)
    .flatMap(({id: square, x, z}) => modes.flatMap(([mode]) => ['grass', 'verge', 'tree-shade'].flatMap(habitat =>
      ['near', 'middle'].map(scale => {
        const stratum = [habitat, scale, mode].join('/');
        const id = [square, habitat, scale].join('-');
        const alternatives = Array.from({ length: habitat === 'verge' ? 32 : 8 }, (_, attempt) => {
          const key = 'sward:' + stratum + ':' + square + ':' + attempt;
          return {
            x: x + 20 * (sample(key + ':x') - 0.5),
            z: z + 20 * (sample(key + ':z') - 0.5),
            heading: sample(key + ':yaw') * Math.PI * 2,
            pitch: (-28 + 12 * sample(key + ':pitch')) * Math.PI / 180,
            distance: scale === 'near' ? 3.1 + sample(key + ':distance') : 6 + 2 * sample(key + ':distance'),
          };
        }).filter(point => Math.hypot(point.x - region[0], point.z - region[1]) <= region[2] && isUnseen(point));
        return { id, mode, stratum, habitat, scale, alternatives };
      }))));
}

function focusCells() {
  const candidates = (site, mode, offset) => {
    const stratum = site.id + '/' + mode;
    const id = 'focus-' + site.id + '-' + offset;
    const alternatives = Array.from({ length: site.distanceRange ? 20 : 8 }, (_, attempt) => {
      const key = 'focus:' + stratum + ':' + offset + ':' + attempt;
      const angle = 2 * Math.PI * sample(key + ':angle');
      const radius = site.radius * Math.sqrt(sample(key + ':radius'));
      const x = site.footing[0] + Math.sin(angle) * radius;
      const z = site.footing[1] + Math.cos(angle) * radius;
      const sideX = site.footing[0] - site.target[0];
      const sideZ = site.footing[1] - site.target[1];
      const sideMargin = ((x - site.target[0]) * sideX + (z - site.target[1]) * sideZ) / Math.hypot(sideX, sideZ);
      return {
        x, z, sideMargin, heading: Math.atan2(site.target[0] - x, site.target[1] - z),
        distance: underground ? 2.4 + 1.5 * sample(key + ':distance')
          : site.distanceRange ? 2.7 + 2.3 * sample(key + ':distance') : 4 + 3 * sample(key + ':distance'),
      };
    }).filter(origin => point([origin.x, origin.z]) && isUnseen(origin) &&
      (!site.sameSideAsFooting || origin.sideMargin >= 0.75));
    return { id, mode, stratum, focus: site, alternatives };
  };
  return focus.flatMap(site => site.distanceRange
    ? Array.from({ length: 36 }, (_, offset) => modes.map(([mode]) => candidates(site, mode, offset))).flat()
    : modes.flatMap(([mode]) => Array.from({ length: 16 }, (_, offset) => candidates(site, mode, offset))));
}

function swardKind(world, x, z) {
  const width = world.maps.maskTex.image.width;
  const ix = Math.floor((x / 500 + 0.5) * width);
  const iz = Math.floor((z / 500 + 0.5) * width);
  const k = 4 * (iz * width + ix);
  const road = world.maps.mask[k] / 255;
  const wet = world.maps.mask[k + 1] / 255;
  const scree = world.maps.mask[k + 3] / 255;
  if (road > 0.20 || wet > 0.06 || scree > 0.65) return 'non-sward surface';
  const ground = world.H.h(x, z);
  const sun = world.sky.trueSun;
  const inShade = world.flora.canopy.some(crown => {
    const dx = crown.x - x;
    const dy = crown.y - ground;
    const dz = crown.z - z;
    const along = dx * sun.x + dy * sun.y + dz * sun.z;
    const acrossSquared = dx * dx + dy * dy + dz * dz - along * along;
    return along > 0 && acrossSquared <= (0.8 * crown.radius) ** 2;
  });
  const habitat = inShade ? 'tree-shade' : road >= 0.015 ? 'verge' : 'grass';
  return { habitat, ground, road, wet, scree };
}

function screenCells(cells, underground, supportAt, cameraClearance, swardKind, hour) {
  const game = window.__mg;
  const camera = game.engine.camera;
  const skyline = cells.some(cell => cell.focus?.surface === 'skyline') ? window.__holdoutSkyline : null;
  const skylineMeshes = [];
  if (skyline) {
    game.engine.scene.updateMatrixWorld(true);
    game.engine.scene.traverseVisible(mesh => {
      if (mesh.isMesh && !mesh.isSkinnedMesh && camera.layers.test(mesh.layers) &&
          mesh.material?.visible && !mesh.material.transparent && mesh.parent?.name !== 'grass') skylineMeshes.push(mesh);
    });
  }
  if (cells.some(cell => cell.habitat)) {
    game.world.sky.tod = hour / 24;
    game.world.sky.overcast = 0;
    game.world.sky.mistfall = 0;
    game.world.sky.update(0);
  }
  const rejected = {};
  const reject = reason => { rejected[reason] = (rejected[reason] ?? 0) + 1; };
  const admitted = [];
  for (const cell of cells) {
    if (cell.focus?.distanceRange && admitted.filter(point => point.stratum === cell.stratum).length >= 8) continue;
    for (const point of cell.alternatives) {
      const { x, z, heading, distance, pitch } = point;
      if (admitted.some(earlier => Math.hypot(earlier.x - x, earlier.z - z) < 0.75)) { reject('near an admitted origin'); continue; }
      const sward = cell.habitat ? swardKind(game.world, x, z) : null;
      if (sward && sward.habitat !== cell.habitat) { reject('outside declared sward type'); continue; }
      const support = supportAt(x, z, underground);
      if (sward && Math.abs(sward.ground - support.floor) > 0.20) { reject('raised or paved footing'); continue; }
      const eyeX = x - Math.sin(heading) * distance;
      const eyeY = support.floor + (underground ? 1.9 : 2.5);
      const eyeZ = z - Math.cos(heading) * distance;
      const reason = cameraClearance({x, y: support.floor, z}, [eyeX, eyeY, eyeZ], support, underground);
      if (reason) { reject(reason); continue; }

      let aim;
      let focusDistance;
      if (cell.focus) {
        const [tx, tz] = cell.focus.target;
        if (cell.focus.surface === 'skyline') {
          aim = [tx, cell.focus.elevation, tz];
        } else {
          if (underground && !game.world.H.caveOpen(tx, tz)) { reject('focus outside cave volume'); continue; }
          const terrain = underground ? game.world.H.floorAt(tx, tz) : game.world.H.h(tx, tz);
          const water = game.world.waterAt(tx, tz, terrain + 1);
          const hasWater = water > terrain + 0.08;
          if (hasWater !== (cell.focus.surface === 'water')) { reject('focus surface type changed'); continue; }
          aim = [tx, (hasWater ? water : terrain) + (cell.focus.aimHeight ?? (underground ? 1.25 : 0.24)), tz];
        }
        const segment = [aim[0] - eyeX, aim[1] - eyeY, aim[2] - eyeZ];
        const length = Math.hypot(...segment);
        const range = cell.focus.distanceRange;
        if (range && (length < range[0] || length > range[1])) { reject('outside declared focus distance'); continue; }
        const unit = segment.map(value => value / length);
        if (length < 2) { reject('occluded focal point'); continue; }
        if (cell.focus.surface === 'skyline') {
          const ray = new skyline.Raycaster(new skyline.Vector3(eyeX, eyeY, eyeZ), new skyline.Vector3(...unit), 0.15);
          const hit = ray.intersectObjects(skylineMeshes, false).find(row => row.object.material.side !== skyline.BackSide);
          if (!hit || hit.object.name !== 'far-country') { reject('far country is obscured'); continue; }
        } else if (game.physics.sweep(eyeX, eyeY, eyeZ, ...unit, length, 0.05) < length - 0.5) {
          reject('occluded focal point'); continue;
        }
        focusDistance = length;
      }
      camera.position.set(eyeX, eyeY, eyeZ);
      camera.lookAt(...(aim ?? [x, eyeY + distance * Math.tan(pitch), z]));
      admitted.push({ id: cell.id, mode: cell.mode, stratum: cell.stratum, x, z, floor: support.floor, layer: underground ? 'under' : 'surface',
        ...(sward ? { sward: { ...sward, scale: cell.scale, distance } } : aim ? {
          focus: { target: aim, surface: cell.focus.surface, ...(cell.focus.distanceRange ? { distanceMetres: focusDistance } : {}) }
        } : cell.stratum
          ? { inwardRetry: point.inwardRetry, edgeDistanceMetres: 250 - Math.max(Math.abs(x), Math.abs(z)) } : {}),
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
  if (focus?.some(site => site.surface === 'skyline')) {
    const geometrySource = readFileSync(resolve('node_modules/three/build/three.core.js'), 'utf8');
    await page.eval(`import(URL.createObjectURL(new Blob([${JSON.stringify(geometrySource)}], {type:'text/javascript'})))
      .then(module => { window.__holdoutSkyline = module; return true; })`, 60000);
  }
  result = await page.eval(`(${screenCells})(${JSON.stringify(cells)}, ${underground}, (${supportAt}), (${dryCameraClearance}), (${swardKind}), ${hour})`, 60000);
} finally {
  page.close();
  await closeSession(session);
}

const nearBoundaryStrata = perimeter ? new Set(result.admitted.filter(point => !point.inwardRetry).map(point => point.stratum)) : null;
const eligible = elevated ? result.admitted.toSorted((a, b) => b.floor - a.floor).slice(0, Math.ceil(result.admitted.length / 4))
  : perimeter ? result.admitted.filter(point => !point.inwardRetry || !nearBoundaryStrata.has(point.stratum)) : result.admitted;
if (eligible.length < 12) throw Error('Fewer than twelve legal new origins');
const strata = perimeter || sward || focus ? [...new Set(eligible.map(cell => cell.stratum))].sort() : [];
if ((perimeter && strata.length !== 32) || (sward && strata.length !== 12) ||
    (focus && (strata.length !== focus.length * modes.length || strata.some(stratum => eligible.filter(cell => cell.stratum === stratum).length < 2)))) {
  const minimum = focus ? 2 : 1;
  const missing = [...new Set(cells.map(cell => cell.stratum))]
    .filter(stratum => eligible.filter(cell => cell.stratum === stratum).length < minimum);
  throw Error('No legal options for strata ' + missing.join(', ') + '. Rejections: ' + JSON.stringify(result.rejected));
}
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
save(poolFile, eligible.map(cell => ({ id: cell.mode + '/' + cell.id + '@0',
  ...(perimeter ? { stratum: cell.stratum, edgeDistanceMetres: cell.edgeDistanceMetres, inwardRetry: cell.inwardRetry } : {}),
  ...(sward ? { stratum: cell.stratum, sward: cell.sward } : {}),
  ...(focus ? { stratum: cell.stratum, focus: cell.focus } : {}),
})));
save(join(directory, 'geometry-screen.json'), { poseSource: commit, predecessorBundleSha256: bundleSha256,
  seedCommitment: commitment.sha256, hour, sourceIndexes, sourceDirectories, poolFile, poolSha256: hash(readFileSync(poolFile)),
  earlierIndexes, minimumEarlierOriginDistanceMetres: 0.75,
  poses: eligible.length, rejected: result.rejected, familiarSquares: !underground, familiarCaveStations: underground, newOrigins: true,
  ...(region ? { region: { center: region.slice(0, 2), radiusMetres: region[2] } } : {}),
  ...(elevated ? { elevation: { available: result.admitted.length, minimumFloorMetres: eligible.at(-1).floor, topFraction: 0.25 } } : {}),
  ...(perimeter || sward || focus ? { strata } : {}),
  ...(focus ? { focus, focusPlanSha256: hash(readFileSync(focusPath)) } : {}),
  eligibility: 'Dry offsets, real capsule fit, unobstructed camera sphere sweep. No visual candidate inspection.' });
console.log(`Screened ${eligible.length} unseen ${underground ? 'cave' : 'surface'} camera origins`);
