#!/usr/bin/env node
// Render explicitly frozen spatial poses at native image size in two builds.
// ZONE_RETAKE_SERIAL=1 keeps only one browser alive on a busy capture host.
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { preview } from 'vite';
import { installShrineBoot } from './shrine-wet-fixture.mjs';
import { dryCameraClearance, seedBoot, startupTicks, supportAt } from './spatial-boot.mjs';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const save = (path, value) => {
  const staging = path + '.pending-' + randomUUID();
  writeFileSync(staging, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
  renameSync(staging, path);
};
const [directory, destination, ...selection] = process.argv.slice(2);
if (!directory || !destination || !selection.length) {
  throw Error('Usage: zone-retake.mjs <report directory or route build pair JSON> <new output> <origin[@frame] or route stem> ...');
}
const output = resolve(destination);
const routeMode = directory.endsWith('.json');
const routePair = routeMode ? read(resolve(directory)) : null;
const cleanRuns = routePair?.game;
const report = routeMode ? {
  cleanRuns, revisions: Object.fromEntries(['prior', 'candidate'].map(role => [role, read(join(cleanRuns[role], 'revision.json'))])),
  modes: [],
} : read(join(directory, 'zone-report.json'));
const queue = routeMode ? { entries: [] } : read(join(directory, 'queue.json'));
const poseRun = routePair?.poseRun ?? cleanRuns?.prior;
if (routeMode && read(join(poseRun, 'revision.json')).bundleSha256 !== report.revisions.prior.bundleSha256) {
  throw Error('Route pose run and predecessor game must use the same production bundle');
}
const indexes = new Map(report.modes.map(mode => {
  const bytes = readFileSync(join(mode.priorIndex, 'index.json'));
  if (hash(bytes) !== mode.priorSha256) throw Error('Predecessor survey index changed for ' + mode.mode);
  return [mode.mode, JSON.parse(bytes)];
}));
const wetBoot = report.wetBoot;
const overcast = Number(process.env.ZONE_RETAKE_OVERCAST ?? wetBoot?.scene.overcast ?? 0);
if (!Number.isFinite(overcast) || overcast < 0 || overcast > 1) throw Error('ZONE_RETAKE_OVERCAST must be 0–1');
const dollyMeters = Number(process.env.ZONE_RETAKE_DOLLY_METERS ?? 0);
if (!Number.isFinite(dollyMeters) || Math.abs(dollyMeters) > 10 || (routeMode && dollyMeters)) {
  throw Error('ZONE_RETAKE_DOLLY_METERS needs a finite spatial offset within 10 meters');
}
const liveBoot = process.env.ZONE_RETAKE_LIVE_BOOT === '1';
const resume = process.env.ZONE_RETAKE_RESUME === '1';
if (resume && liveBoot) throw Error('Only fixed-step retakes can resume from screenshots');
const storyBoot = report.storyBoot;
const storyAdapter = storyBoot ? readFileSync(new URL('../media/adapter.js', import.meta.url), 'utf8') : '';
if (storyBoot && (liveBoot || routeMode || hash(storyAdapter) !== storyBoot.adapterSha256)) {
  throw Error('Locked story retakes require fixed-step spatial boot and the registered media adapter');
}
if (wetBoot && (!storyBoot || wetBoot.scene.overcast !== overcast ||
    hash(readFileSync(new URL('./shrine-wet-fixture.mjs', import.meta.url))) !== wetBoot.driverSha256)) {
  throw Error('Locked shrine rain retakes require the sealed fixture and overcast state');
}
mkdirSync(output, { recursive: resume });

const jobs = selection.map(request => {
  if (routeMode) {
    if (!/^reachable\/[a-z-]+-[dp]$/.test(request)) throw Error('A route stress retake needs an exact prior capture stem');
    const control = read(join(poseRun, 'captures', request + '.json'));
    if (control.cameraClass !== 'reachable' || control.bundle !== report.revisions.prior.bundle) {
      throw Error('Route control does not belong to the predecessor run: ' + request);
    }
    const [x, y, z] = control.route.player;
    return { id: request, stem: request.replace('/', '-'), entry: { origin: control.id, layer: control.underground ? 'under' : 'surface' },
      site: { x, y, z }, pose: { position: control.position, quaternion: control.orientation, fov: control.fov },
      hour: control.hour, overcast: control.overcast, width: control.width, height: control.height, view: control.view };
  }
  const [id, explicit] = request.split('@');
  const [modeName, origin] = id.split('/');
  const mode = report.modes.find(mode => mode.mode === modeName);
  const cell = mode?.cells.find(cell => cell.id === origin);
  const entry = queue.entries.find(row => row.id === id) ??
    (cell && explicit !== undefined ? { id, mode: modeName, origin, layer: cell.layer } : null);
  if (!entry) throw Error('Use a queued origin or specify an exact registered frame: ' + id);
  const site = indexes.get(entry.mode).records.find(record => record.id === entry.origin);
  const frame = explicit === undefined ? entry.representative ?? entry.retakes[0] : Number(explicit);
  if (!site?.poses[frame] || !Number.isInteger(frame)) throw Error('Invalid frame: ' + request);
  const multiplier = entry.mode.endsWith('-desktop') ? 8 : entry.mode.endsWith('-portrait') ? 4 : 5;
  const basePose = site.poses[frame];
  let pose = basePose;
  if (dollyMeters) {
    const [x, y, z, w] = basePose.quaternion;
    const forwardX = -2 * (x * z + y * w);
    const forwardZ = 2 * (x * x + y * y) - 1;
    const horizontal = Math.hypot(forwardX, forwardZ);
    if (horizontal < 0.001) throw Error('A vertical lens has no horizontal dolly direction: ' + request);
    const [eyeX, eyeY, eyeZ] = basePose.position;
    pose = { ...basePose, position: [eyeX + dollyMeters * forwardX / horizontal, eyeY, eyeZ + dollyMeters * forwardZ / horizontal] };
  }
  return { id: id + '@' + frame, stem: id.replace('/', '-') + '-' + frame, entry, site: { x: site.x, y: site.floor, z: site.z },
    dryGroundScreen: indexes.get(entry.mode).dryGroundScreen === true,
    poseSource: mode.poseSource,
    captureStory: storyBoot?.captureStory,
    wetScene: wetBoot?.scene,
    pose, basePose, hour: mode.hour, overcast, width: mode.viewport[0] * multiplier, height: mode.viewport[1] * multiplier };
});

function prepare(captureStory) {
  const g = window.__mg;
  if (captureStory && (g.sim.state.level !== captureStory.level || !g.quests.isActive(captureStory.chapter) ||
      (captureStory.fires === 'all' && ![...g.world.fires.all()].every(fire => fire.lit)))) {
    throw Error('Native boot did not reach the locked story fixture');
  }
  g.frame = () => {};
  g.engine.governor = () => {};
  g.world.sky.running = false;
  g.world.map.baseWake = 1;
  g.world.map.dirty = true;
  for (const fire of g.world.fires.all()) g.world.fires.light(fire.id, true);
  g.world.map.update();
  return { bundle: new URL(document.querySelector('script[type="module"][src]').src).pathname.split('/').pop(),
    tier: g.engine.quality.name, startup: window.__spatialBoot?.() ?? 'unfixed application boot' };
}

function render(job, supportAt, cameraClearance) {
  const g = window.__mg, engine = g.engine, world = g.world, camera = engine.camera;
  const underground = job.entry.layer === 'under';
  const clearanceFailure = job.dryGroundScreen ?
    cameraClearance(job.site, job.pose.position, supportAt(job.site.x, job.site.z, underground), underground) : null;
  const [x, y, z] = job.pose.position;
  const subject = engine.shadowFocus;
  subject.set(job.site.x, job.site.y, job.site.z);
  world.sky.tod = job.hour / 24;
  world.sky.overcast = job.overcast;
  world.sky.cave = underground ? 1 : 0;
  world.grass.uniforms.uPlayer.value.set(subject.x, subject.y, subject.z, 1);
  camera.position.set(x, y, z);
  camera.quaternion.fromArray(job.pose.quaternion);
  camera.fov = job.pose.fov;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  world.grass.uniforms.uCamPos.value.copy(camera.position);
  const rain = job.wetScene ? window.MEDIA_ADAPTER.hap : null;
  if (rain && (!rain.rainOn || rain.rain !== job.wetScene.rain || Math.abs(rain.shelterT - job.wetScene.shelterSeconds) > .03)) {
    throw Error('Registered shrine rain did not survive the spatial replay');
  }
  if (rain) g.cam.pos.set(x, y, z);
  for (let i = 0; i < 3; i++) {
    rain?.updateRain(0, 1 / 60);
    world.update(1 / 60, camera, subject);
    world.endLights();
    engine.render(1 / 60);
  }
  const H = world.H;
  const inTerrain = underground ? !H.caveOpen(x, z) || H.floorAt(x, z) > y || H.ceilAt(x, z) < y : H.h(x, z) > y;
  const waterHeight = world.waterAt(subject.x, subject.z, subject.y + 1);
  const wetOrigin = waterHeight > subject.y + 0.1;
  return { buffer: engine.renderer.domElement.toDataURL('image/jpeg', 0.92).split(',')[1], inTerrain,
    ...(job.dryGroundScreen ? { clearanceFailure } : {}),
    wetOrigin, waterHeight: wetOrigin ? waterHeight : null,
    position: camera.position.toArray(), orientation: camera.quaternion.toArray(),
    scale: engine.dynScale, hour: job.hour, overcast: world.sky.overcast, underground,
    fov: camera.fov, story: job.captureStory ?? { survey: 'fully awake, all fires lit' },
    ...(rain ? { wetFixture: { rain: rain.rain, shelterSeconds: rain.shelterT } } : {}) };
}

const results = {};
const repeatControls = {};
const sampledLayouts = new Set();
const checkJobIds = new Set(jobs.filter(job => {
  const size = job.width + 'x' + job.height;
  if (sampledLayouts.has(size)) return false;
  sampledLayouts.add(size);
  return true;
}).map(job => job.id));
async function retakeRole(role) {
  const run = report.cleanRuns[role];
  const revision = report.revisions[role];
  const dist = join(run, revision.source, 'dist');
  if (hash(readFileSync(join(dist, 'assets', revision.bundle))) !== revision.bundleSha256) throw Error('Frozen game bundle changed for ' + role);
  const server = await preview({ configFile: false, root: join(run, revision.source),
    build: { outDir: dist }, preview: { host: '127.0.0.1', port: 0, strictPort: true } });
  const address = 'http://127.0.0.1:' + server.httpServer.address().port + '/?title=0&look=cel';
  const session = 'zone-retake-' + randomUUID();
  let page;
  try {
    let viewport = '';
    let identity;
    const sequence = liveBoot ? jobs : jobs.flatMap(job => checkJobIds.has(job.id) ? [job, { ...job, repeat: true }] : [job]);
    for (const job of sequence) {
      const suffix = '-' + role + (job.repeat ? '-repeat' : '');
      const image = join(output, job.stem + suffix + '.jpg');
      const receipt = join(output, job.stem + suffix + '.json');
      const view = job.view ?? (job.entry.mode?.endsWith('-portrait') ? 'p' : 'd');
      const seed = wetBoot ? 381725 : Number.parseInt(hash('mossgate-spatial-v1:' + job.id).slice(0, 8), 16);
      const expected = { id: (routeMode ? 'route-stress/' : 'spatial/') + job.id, view, width: job.width,
        height: job.height, hud: false, cameraClass: routeMode ? 'frozen route stress lens' : 'frozen spatial lens',
        origin: job.entry.origin, frame: job.id.split('@').at(-1), sourceRevision: revision.head,
        poseSource: job.poseSource ?? report.revisions.prior.head, poseSha256: hash(JSON.stringify(job.pose)),
        ...(storyBoot ? { storyBootSha256: hash(JSON.stringify(storyBoot)) } : {}),
        ...(wetBoot ? { wetBootSha256: hash(JSON.stringify(wetBoot)) } : {}),
        ...(dollyMeters ? { dollyMeters, registeredPoseSha256: hash(JSON.stringify(job.basePose)) } : {}) };
      let state;
      if (resume && existsSync(image) && existsSync(receipt)) {
        state = read(receipt);
        if (Object.entries(expected).some(([key, value]) => state[key] !== value) ||
            state.bundle !== revision.bundle || state.startup?.seed !== seed || state.startup?.ticks !== startupTicks ||
            (wetBoot && (state.wetFixture?.rain !== wetBoot.scene.rain ||
              Math.abs((state.wetFixture?.shelterSeconds ?? -1) - wetBoot.scene.shelterSeconds) > .03)) ||
            state.hour !== job.hour || state.overcast !== job.overcast || state.imageSha256 !== hash(readFileSync(image))) {
          throw Error('Existing native frame failed its identity check: ' + image);
        }
      } else {
        for (const path of [image, receipt]) {
          if (resume && existsSync(path)) renameSync(path, path + '.interrupted-' + randomUUID());
        }
        page ??= await connect(await browserUrlAsync(session));
        const next = job.width + 'x' + job.height;
        if (!liveBoot || viewport !== next) {
          if (viewport !== next) await page.viewport(job.width, job.height, 1);
          const registration = liveBoot ? null : await page.send('Page.addScriptToEvaluateOnNewDocument', {
            source: storyAdapter + '\n;(' + (wetBoot ? installShrineBoot : seedBoot) + ')(' +
              [seed, startupTicks, JSON.stringify(storyBoot?.captureStory ?? null)].join(',') + ')',
          });
          try {
            await page.open(address);
            const ready = liveBoot ? 'window.__mg?.time>.3' : 'window.__spatialBoot?.().ticks===' + startupTicks;
            await page.eval('new Promise(resolve=>{const id=setInterval(()=>{if(' + ready + '){clearInterval(id);resolve(true)}},100)})', 60000);
          } finally {
            if (registration) await page.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: registration.identifier });
          }
          if (wetBoot) {
            const wet = await page.eval('window.__r87Wet.stage()', 90000);
            if (JSON.stringify(wet) !== JSON.stringify(wetBoot.scene)) throw Error('Registered shrine rain stage failed verification');
          }
          identity = await page.eval('(' + prepare + ')(' + JSON.stringify(storyBoot?.captureStory ?? null) + ')');
          if (identity.bundle !== revision.bundle) throw Error('Browser loaded a different game bundle');
          if (!liveBoot && (identity.startup.seed !== seed || identity.startup.ticks !== startupTicks)) {
            throw Error('Spatial boot did not use the registered seed and tick count');
          }
          viewport = next;
        }
        const { buffer, ...rendered } = await page.eval(`(${render})(${JSON.stringify(job)}, (${supportAt}), (${dryCameraClearance}))`, 60000);
        const picture = Buffer.from(buffer, 'base64');
        if (picture[0] !== 0xff || picture[1] !== 0xd8) throw Error('Renderer did not return a JPEG');
        writeFileSync(image, picture, { flag: 'wx' });
        state = { ...expected, imageSha256: hash(picture), ...identity, ...rendered };
        save(receipt, state);
      }
      if (job.repeat) {
        const original = results[job.id][role];
        const firstSha256 = read(original.receipt).imageSha256;
        const repeatSha256 = state.imageSha256;
        (repeatControls[job.id] ??= {})[role] = { firstSha256, repeatSha256, match: firstSha256 === repeatSha256, image, receipt };
      } else {
        (results[job.id] ??= {})[role] = { image, receipt, inTerrain: state.inTerrain, wetOrigin: state.wetOrigin,
          ...(job.dryGroundScreen ? { clearanceFailure: state.clearanceFailure } : {}) };
      }
    }
  } finally {
    page?.close();
    await closeSession(session);
    await server.close();
  }
}
const roles = ['prior', 'candidate'];
if (process.env.ZONE_RETAKE_SERIAL === '1') {
  for (const role of roles) await retakeRole(role);
} else {
  await Promise.all(roles.map(retakeRole));
}
const orderedResults = Object.fromEntries(jobs.map(job => [job.id, results[job.id]]));
if (!liveBoot) {
  save(join(output, 'reproducibility.json'), repeatControls);
  if (Object.values(repeatControls).some(roles => Object.values(roles).some(control => !control.match))) {
    throw Error('Same-build repeat rendered different pixels; keep the capture as diagnostic evidence and investigate boot drift');
  }
}
save(join(output, 'retakes.json'), { cleanRuns: report.cleanRuns, entries: orderedResults });
console.log(jobs.length + ' spatial poses retaken in both builds; visual inspection pending');
