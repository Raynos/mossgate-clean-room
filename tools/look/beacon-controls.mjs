#!/usr/bin/env node
// Exercise the production foot interaction and fire state on all four beacons.
import { createHash, randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const [address, expectedSha256, output, ...selected] = process.argv.slice(2);
if (!address || !/^[a-f0-9]{64}$/.test(expectedSha256 ?? '') || !output) {
  throw Error('Usage: beacon-controls.mjs <served build URL> <bundle SHA-256> <new output directory> [beacon ID ...]');
}

const url = new URL(address);
const html = await (await fetch(url)).text();
const src = html.match(/<script[^>]+type="module"[^>]+src="([^"]+)"/)?.[1];
if (!src) throw Error('Missing served production bundle');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
if (sha(Buffer.from(await (await fetch(new URL(src, url))).arrayBuffer())) !== expectedSha256) {
  throw Error('Production bundle hash does not match');
}

function exerciseBeacon({ id, origin, view }) {
  const g = window.__mg, A = window.MEDIA_ADAPTER, H = window.__media;
  const fire = g.world.fires.fires.get(id);
  const foot = g.world.spots.get('beaconfoot:' + id);
  const target = foot ?? fire.pos;
  const to = [target.x, target.z];
  const toward = Math.atan2(to[0] - origin[0], to[1] - origin[1]);
  A.layout(view);
  A.story({ chapter: 'main_long_stair', level: 19, fires: 'all', unlit: [id] });
  A.clear();
  A.place(origin[0], origin[1], toward, origin[2]);
  H.fast = true;
  H.thaw();
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
  const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }));
  const pos = () => g.player.pos.toArray();
  return (async () => {
    for (let i = 0; i < 48; i++) await frame();
    if (fire.lit || !g.player.grounded) throw Error(id + ' invalid unlit approach origin ' + pos().join(', '));
    const start = pos();
    const want = 'fire:' + id + (foot ? ':foot' : '');
    let walked = 0, failedCapsuleFrames = 0, arrived = false;
    let held = [];
    const used = new Set();
    const steer = () => {
      const { x, z } = g.player.pos;
      const forward = (target.x - x) * g.cam.flat.x + (target.z - z) * g.cam.flat.z;
      const right = (target.z - z) * g.cam.flat.x - (target.x - x) * g.cam.flat.z;
      const diagonalFloor = Math.max(Math.abs(forward), Math.abs(right)) * 0.42;
      const next = [];
      if (Math.abs(forward) > diagonalFloor) next.push(forward > 0 ? 'KeyW' : 'KeyS');
      if (Math.abs(right) > diagonalFloor) next.push(right > 0 ? 'KeyD' : 'KeyA');
      for (const code of held) if (!next.includes(code)) key('keyup', code);
      for (const code of next) if (!held.includes(code)) { key('keydown', code); used.add(code); }
      held = next;
    };
    try {
      while (walked < 160) {
        steer();
        await frame();
        walked++;
        const [x, y, z] = pos();
        if (!g.physics.fitsPlayer(x, y + 0.10, z)) failedCapsuleFrames++;
        arrived = g.interact.current?.id === want && (id !== 'beacon_bog' || Math.hypot(x - target.x, z - target.z) <= 1.65);
        if (arrived) break;
      }
    } finally {
      for (const code of held) key('keyup', code);
      // Clear the legacy touch movement state with a normal centred stick tap.
      if (view === 'p') {
        const touch = { bubbles: true, cancelable: true, pointerId: 61, pointerType: 'touch',
          clientX: innerWidth * 0.17, clientY: innerHeight * 0.7 };
        g.ui.dispatchEvent(new PointerEvent('pointerdown', touch));
        window.dispatchEvent(new PointerEvent('pointerup', touch));
      }
    }
    for (let i = 0; i < 12; i++) await frame();
    const standing = pos(), prompt = g.interact.current?.shown;
    if (!arrived || failedCapsuleFrames || !g.player.grounded || g.interact.current?.id !== want || !prompt?.label.startsWith('Light')) {
      throw Error(id + ' did not reach its live ignition: ' + JSON.stringify({ start, target: to, standing,
        walked, failedCapsuleFrames, prompt, ground: g.player.grounded, cameraYaw: g.cam.yaw, toward }));
    }
    let collision = null;
    if (foot) {
      const [x, y, z] = standing;
      const dx = fire.pos.x - x, dz = fire.pos.z - z, distance = Math.hypot(dx, dz);
      collision = g.physics.raycast(x, y + 1.3, z, dx / distance, 0, dz / distance, distance);
      if (!(collision > 0.2 && collision < distance - 0.2)) throw Error(id + ' missing solid tower on approach');
    }
    key('keydown', 'KeyE');
    await frame();
    await frame();
    key('keyup', 'KeyE');
    let ticksToLight = 0;
    for (; ticksToLight < 280 && !fire.lit; ticksToLight++) await frame();
    if (!fire.lit || !g.sim.state.litFires.includes(id) || !g.player.alive) throw Error(id + ' did not light from KeyE');
    H.freeze();
    return { id, view, start, standing, finalPosition: pos(), walked, moveKeys: [...used], failedCapsuleFrames, collision,
      prompt, pressed: 'KeyE', ticksToLight, lit: fire.lit, flameAnchor: fire.pos.toArray(),
      ...(foot ? { foot: [foot.x, foot.y, foot.z] } : {}), camera: g.engine.camera.position.toArray(),
      orientation: g.engine.camera.quaternion.toArray(), bundle: new URL(document.querySelector('script[type="module"][src]').src).pathname.split('/').at(-1) };
  })();
}

const controls = {
  beacon_ridge: [-196.4, -197.4],
  beacon_bog: [200.1, 203.8],
  beacon_downs: [-204, 207],
  beacon_quarry: [171.2, -157.6, 280],
};
if (selected.some(id => !Object.hasOwn(controls, id))) throw Error('Selected an unknown beacon ID');
const jobs = selected.length ? selected.map(id => [id, controls[id]]) : Object.entries(controls);
const mediaDir = new URL('../media/', import.meta.url);
const boot = ['init.js', 'adapter.js'].map(name => readFileSync(new URL(name, mediaDir), 'utf8')).join('\n');
const session = 'beacon-controls-' + randomUUID();
mkdirSync(output);
let page;
let failed = 0;
try {
  page = await connect(await browserUrlAsync(session));
  await page.initScript('window.__MEDIA_OPTS = { touch: !location.search.includes("hud=desktop"), virtualNow: true };\n' + boot);
  for (const view of ['d', 'p']) {
    const [width, height] = view === 'd' ? [1440, 900] : [402, 874];
    await page.viewport(width, height, 1);
    const game = new URL('/?media=1&title=0&look=cel' + (view === 'd' ? '&hud=desktop' : ''), url);
    for (const [id, origin] of jobs) {
      const file = id + '-' + view;
      try {
        await page.open(game.href);
        await page.eval('new Promise(resolve => { const timer = setInterval(() => { if (window.__mg?.time > 0.2) { clearInterval(timer); resolve(true); } }, 100); })', 60000);
        const state = await page.eval('(' + exerciseBeacon.toString() + ')(' + JSON.stringify({ id, origin, view }) + ')', 60000);
        const image = Buffer.from(await page.shot(width, height, 1, 84));
        writeFileSync(join(output, file + '.jpg'), image, { flag: 'wx' });
        writeFileSync(join(output, file + '.json'), JSON.stringify({ ...state, bundleSha256: expectedSha256, imageSha256: sha(image) }, null, 2) + '\n', { flag: 'wx' });
        console.log(file + ' · lit after ' + state.ticksToLight + ' ticks');
      } catch (error) {
        failed++;
        console.error(file + ' · ' + error.message);
        writeFileSync(join(output, file + '-error.json'), JSON.stringify({ id, view, origin, bundleSha256: expectedSha256,
          failure: error.message }, null, 2) + '\n', { flag: 'wx' });
      }
    }
  }
} finally {
  page?.close();
  await closeSession(session);
}
if (failed) process.exitCode = 1;
