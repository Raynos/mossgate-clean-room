#!/usr/bin/env node
// Capture the R76 public visual controls against one explicitly verified production build.
import { spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { verifyCameras } from './camera-lock.mjs';
import { seedBoot, startupTicks } from './spatial-boot.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const registryPath = 'docs/look/gauntlet/reviews/round-76-controls.json';
const registryBytes = readFileSync(join(root, registryPath));
const registry = JSON.parse(registryBytes);
const [base, revision, bundle, bundleSha256, destination, mode] = process.argv.slice(2);
if (!base || !/^[a-f0-9]{40}$/.test(revision ?? '') || !/^index-[\w-]+\.js$/.test(bundle ?? '') ||
  !/^[a-f0-9]{64}$/.test(bundleSha256 ?? '') || !destination || (mode && mode !== '--fixed-only')) {
  throw Error('Usage: cave-light-controls.mjs <URL> <revision> <index bundle> <bundle SHA-256> <output> [--fixed-only]');
}
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const output = resolve(destination);
const fixed = join(output, 'fixed');
const media = join(output, 'media');
const provenance = { revision, bundle, bundleSha256, registry: registryPath, registrySha256: hash(registryBytes) };

async function verifyBundle() {
  const response = await fetch(new URL('/assets/' + bundle, base), { cache: 'no-store' });
  if (!response.ok || hash(await response.bytes()) !== bundleSha256) throw Error('The frozen game bundle failed its SHA-256 check');
}

function render(control, expectedBundle) {
  const game = window.__mg, engine = game.engine, world = game.world, camera = engine.camera;
  const loadedBundle = new URL(document.querySelector('script[type="module"][src]').src).pathname.split('/').pop();
  if (loadedBundle !== expectedBundle) throw Error('The browser loaded a different bundle');
  game.frame = () => {};
  engine.governor = () => {};
  world.sky.running = false;
  world.sky.tod = control.hour / 24;
  world.sky.overcast = 0;
  world.sky.cave = Number(control.enclosed);
  world.map.baseWake = 1;
  world.map.dirty = true;
  if (control.lit) for (const fire of world.fires.all()) world.fires.light(fire.id, true);
  world.map.update();
  const focus = engine.shadowFocus.fromArray(control.focus);
  camera.aspect = control.width / control.height;
  camera.position.fromArray(control.position);
  camera.quaternion.fromArray(control.orientation);
  camera.fov = control.fov;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  world.grass.uniforms.uPlayer.value.set(focus.x, focus.y, focus.z, 1);
  world.grass.uniforms.uCamPos.value.copy(camera.position);
  for (let i = 0; i < 3; i++) {
    world.update(1 / 60, camera, focus);
    world.endLights();
    engine.render(1 / 60);
  }
  const gl = engine.renderer.getContext();
  const programs = engine.renderer.info.programs;
  if (world.under !== control.enclosed || gl.isContextLost() ||
      programs.some(entry => !gl.getProgramParameter(entry.program, gl.LINK_STATUS))) {
    throw Error('Unexpected cave classification or failed WebGL program at ' + control.name);
  }
  const [x, y, z] = camera.position.toArray();
  return {
    png: engine.renderer.domElement.toDataURL('image/png').split(',')[1],
    bundle: loadedBundle, startup: window.__spatialBoot?.(),
    position: camera.position.toArray(), orientation: camera.quaternion.toArray(), fov: camera.fov,
    hour: control.hour, width: control.width, height: control.height,
    enclosed: world.under, shadows: engine.shadowsOn, programs: programs.length,
    aperture: world.H.isHole(x, z), floor: world.H.floorAt(x, z), ceiling: world.H.ceilAt(x, z), eye: y,
    triangles: engine.renderer.info.render.triangles,
  };
}

async function captureFixed() {
  const session = 'cave-light-fixed-' + randomUUID();
  let page;
  try {
    page = await connect(await browserUrlAsync(session));
    for (const control of registry.fixed) {
      const image = join(fixed, control.name + '.png');
      const receipt = join(fixed, control.name + '.json');
      if (existsSync(receipt)) {
        const captured = read(receipt);
        const sameBuild = ['revision', 'bundle', 'bundleSha256'].every(key => captured.provenance[key] === provenance[key]);
        if (!sameBuild || JSON.stringify(captured.control) !== JSON.stringify(control) ||
            captured.imageSha256 !== hash(readFileSync(image))) throw Error('Existing capture failed verification for ' + control.name);
        continue;
      }
      await page.viewport(control.width, control.height, 1);
      const registration = await page.send('Page.addScriptToEvaluateOnNewDocument', {
        source: '(' + seedBoot + ')(' + control.seed + ',' + startupTicks + ')',
      });
      try {
        await page.open(new URL('/?title=0&look=cel', base).href);
        await page.eval('new Promise(resolve=>{const t=setInterval(()=>{if(window.__spatialBoot?.().ticks===' + startupTicks +
          '){clearInterval(t);resolve(true)}},100)})', 60_000);
      } finally {
        await page.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: registration.identifier });
      }
      const capture = await page.eval(`(${render})(${JSON.stringify(control)},${JSON.stringify(bundle)})`, 150_000);
      if (capture.startup?.seed !== control.seed || capture.startup?.ticks !== startupTicks) throw Error('Wrong deterministic boot');
      const { png, ...state } = capture;
      const bytes = Buffer.from(png, 'base64');
      // The receipt seals the bytes. An image alone is recoverable if capture stopped between writes.
      writeFileSync(image, bytes);
      writeFileSync(receipt, JSON.stringify({ provenance, control, ...state, imageSha256: hash(bytes) }, null, 2) + '\n', { flag: 'wx' });
      console.log(control.name);
    }
  } finally {
    page?.close();
    await closeSession(session);
  }
}

function captureMedia() {
  const selectors = [...registry.ordinary.selectors, ...registry.stagedRoomControls.selectors];
  const layouts = registry.ordinary.layouts;
  const has = (selector, layout) => {
    const stem = join(media, selector + '-' + layout);
    return existsSync(stem + '.jpg') && existsSync(stem + '.json') && read(stem + '.json').bundle === bundle;
  };
  const pending = selectors.filter(selector => !layouts.every(layout => has(selector, layout)));
  if (pending.length) {
    const run = spawnSync(process.execPath, [join(root, 'tools/media/shoot.mjs'), '--url', base,
      '--out', media, '--view', layouts.join(','), '--workers', '1', '--receipts', ...pending],
    { stdio: 'inherit', env: { ...process.env, MEDIA_SESSION: 'cave-light-media-' + randomUUID() } });
    if (run.error || run.status !== 0) throw Error('The public media capture did not finish');
  }
  if (!selectors.every(selector => layouts.every(layout => has(selector, layout)))) throw Error('A registered media capture is missing');
  const torch = registry.ordinary.selectors.filter(selector => selector.includes('kings-hall-torch'));
  const checks = verifyCameras(root, { path: registry.ordinary.originalTorchLock, sha256: registry.ordinary.torchLockSha256 },
    torch.flatMap(selector => layouts.map(layout => {
      const stem = selector + '-' + layout;
      return { stem, state: 'captured', camera: read(join(media, stem + '.json')) };
    })));
  if (checks.some(check => !check.pass)) throw Error('The ordinary torch replay does not match the original camera lock');
  return { checks, images: selectors.flatMap(selector => layouts.map(layout => {
    const path = selector + '-' + layout + '.jpg';
    return { path, sha256: hash(readFileSync(join(media, path))) };
  })) };
}

await verifyBundle();
mkdirSync(fixed, { recursive: true });
await captureFixed();
const mediaResult = mode === '--fixed-only' ? null : captureMedia();
await verifyBundle();
writeFileSync(join(output, mode === '--fixed-only' ? 'fixed-manifest.json' : 'manifest.json'),
  JSON.stringify({ ...provenance, fixed: registry.fixed.map(control => read(join(fixed, control.name + '.json'))), media: mediaResult }, null, 2) + '\n');
