import { createHash, randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { seedBoot, startupTicks } from './spatial-boot.mjs';

const [url, expectedSha256, output] = process.argv.slice(2);
if (!url || !/^[a-f0-9]{64}$/.test(expectedSha256 ?? '') || !output) {
  throw Error('Usage: inn-access-probe.mjs <frozen game URL> <bundle SHA-256> <new receipt JSON>');
}

const index = await fetch(url);
const asset = (await index.text()).match(/<script\b[^>]*type="module"[^>]*src="([^"]+)"/)?.[1];
if (!index.ok || !asset) throw Error('Frozen game page did not declare its production module');
const bundle = await fetch(new URL(asset, url));
const hash = createHash('sha256').update(Buffer.from(await bundle.arrayBuffer())).digest('hex');
if (!bundle.ok || hash !== expectedSha256) throw Error('Wrong frozen bundle');

function probe() {
  const game = window.__mg;
  const player = game.player;
  const door = game.world.spots.get('door:inn');
  if (!door) throw Error('Inn door spot missing');
  const step = Object.getPrototypeOf(game).frame.bind(game);
  const outward = { x: Math.sin(door.ry), z: Math.cos(door.ry) };
  const start = { x: door.x + outward.x * 5, z: door.z + outward.z * 5 };
  const distance = point => Math.hypot(player.pos.x - point.x, player.pos.z - point.z);
  const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }));

  function walk(point, within, limit) {
    game.cam.face(Math.atan2(point.x - player.pos.x, point.z - player.pos.z), -0.1);
    for (let index = 0; index < 9; index++) step(1 / 60);
    let ticks = 0;
    key('keydown', 'KeyW');
    try {
      while (distance(point) > within && ticks < limit) {
        step(1 / 60);
        ticks++;
      }
    } finally {
      key('keyup', 'KeyW');
    }
    for (let index = 0; index < 18; index++) step(1 / 60);
    return { ticks, distance: distance(point), position: player.pos.toArray(), grounded: player.grounded };
  }

  player.teleport(start.x, game.world.H.h(start.x, start.z) + 0.05, start.z, Math.atan2(-outward.x, -outward.z));
  const threshold = walk(door, 0.58, 150);
  const innkeeper = game.locate('dunmow');
  const access = innkeeper ? walk(innkeeper, 2.3, 100) : null;
  const prompt = game.interact.current?.id;
  const before = game.windows.isOpen;
  key('keydown', 'KeyE');
  step(1 / 60);
  key('keyup', 'KeyE');
  for (let index = 0; index < 3; index++) step(1 / 60);
  return { door, start, threshold, access, prompt, interactionOpened: !before && game.windows.isOpen };
}

const session = 'inn-threshold-' + randomUUID();
const page = await connect(await browserUrlAsync(session));
try {
  await page.initScript('(' + seedBoot + ')(946201,' + startupTicks + ')');
  const layouts = {};
  for (const [name, width, height] of [['desktop', 1440, 900], ['portrait', 402, 874]]) {
    await page.viewport(width, height, 1);
    await page.open(new URL('/?title=0&look=cel', url).href);
    await page.eval('new Promise(resolve=>{const t=setInterval(()=>{if(window.__spatialBoot?.().ticks===' + startupTicks + '){clearInterval(t);resolve(true)}},100)})', 60000);
    layouts[name] = await page.eval('(' + probe + ')()', 60000);
  }
  writeFileSync(output, JSON.stringify({ url, hash, layouts }, null, 2) + '\n', { flag: 'wx' });
  if (Object.values(layouts).some(result => result.threshold.distance > 0.58 || !result.threshold.grounded ||
      result.prompt !== 'npc:dunmow' || !result.interactionOpened)) {
    throw Error('Inn threshold or Dunmow interaction did not pass in both layouts');
  }
  console.log('Verified grounded Inn threshold and Dunmow interaction in both layouts');
} finally {
  page.close();
  await closeSession(session);
}
