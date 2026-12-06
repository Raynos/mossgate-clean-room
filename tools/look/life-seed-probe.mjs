#!/usr/bin/env node
// Compare traveller startup and fixed-input route state in production builds.
import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const [planPath, output] = process.argv.slice(2);
if (!planPath || !output) throw Error('Usage: life-seed-probe.mjs <plan JSON> <new receipt JSON>');
const cases = JSON.parse(readFileSync(planPath, 'utf8'));
if (!Array.isArray(cases) || !cases.length) throw Error('Expected a list of named browser cases');

const seed = 0x2f6e2b1;
const media = readFileSync(new URL('../media/init.js', import.meta.url), 'utf8');
const adapter = readFileSync(new URL('../media/adapter.js', import.meta.url), 'utf8');
const session = 'life-seed-probe-' + randomUUID();
const receipts = [];

// Runs in the page, after the media boot seed and before the first module import.
function observeBoot() {
  if (!location.search.includes('lifeSeedProbe=')) return;
  const random = Math.random;
  const values = [];
  let draws = 0;
  Math.random = () => {
    const value = random();
    draws++;
    values.push(value);
    if (values.length > 160) values.shift();
    return value;
  };
  const extra = Number(new URLSearchParams(location.search).get('lifeSeedProbe'));
  const route = new URLSearchParams(location.search).get('lifeSeedRoute');
  for (let index = 0; index < extra; index++) Math.random();
  let game;
  Object.defineProperty(window, '__mg', {
    configurable: true,
    get: () => game,
    set(value) {
      game = value;
      // Capture the actual game state synchronously, ahead of the first frame.
      const sim = value.life.sim;
      const snapshot = actors => actors.map(actor => ({
        id: actor.def.id, mode: actor.mode, errand: actor.errand,
        x: actor.x, z: actor.z, pathDistance: actor.s, wait: actor.t,
        step: actor.step?.k, stand: actor.stand?.id,
      }));
      const actors = snapshot(sim.list);
      const signature = JSON.stringify(actors);
      let inferredLegacy = [];
      if (typeof sim.seed !== 'number') {
        // Older archives did not retain their seed. Compare states produced by their
        // actual Travellers constructor and route map against the live initial state.
        const matches = seed => JSON.stringify(snapshot(new sim.constructor(sim.map, seed).list)) === signature;
        const recent = [...new Set(values.map(random => 20261203 + Math.floor(random * 1000)))];
        inferredLegacy = recent.filter(matches);
        if (!inferredLegacy.length) inferredLegacy = Array.from({ length: 1000 }, (_, i) => 20261203 + i).filter(matches);
      }
      const receipt = { seed: sim.seed, inferredLegacy, extra, draws, actors, time: sim.time,
        bundle: new URL(document.querySelector('script[type="module"][src]').src).pathname.split('/').at(-1) };
      if (!route) {
        window.__lifeSeedReceipt = receipt;
        game.frame = () => {};
        return;
      }

      const A = window.MEDIA_ADAPTER;
      const [view, lane] = route.split('/');
      const [start, destination, walkTicks, hour] = lane === 'inn'
        ? [[-3, -5], [-6.5, -11.5], 74, 8]
        : [[7.8, 73.5], [9.8, 83.1], 100, 7.5];
      const heading = Math.atan2(destination[0] - start[0], destination[1] - start[1]);
      A.layout(view);
      A.story({ chapter: 'main_long_stair', level: 19 });
      A.clear();
      A.place(...start, heading);
      void A.hour(hour);
      const frame = game.frame.bind(game);
      const keyboard = (type, code) => window.dispatchEvent(new KeyboardEvent(type, {
        code, bubbles: true, cancelable: true,
      }));
      const samples = [];
      const save = (phase, tick) => {
        samples.push({
          phase, tick, time: sim.time, player: game.player.pos.toArray(),
          camera: game.engine.camera.position.toArray(), grounded: game.player.grounded,
          actors: snapshot(sim.list).map((state, i) => {
            const actor = sim.list[i];
            const root = value.life.bodies.get(actor.i)?.rig.root;
            return {
              ...state, name: actor.def.name, yaw: actor.yaw,
              visible: Boolean(root?.visible),
              root: root?.visible ? { position: root.position.toArray(), yaw: root.rotation.y } : null,
            };
          }),
        });
      };
      let tick = 0;
      game.frame = () => {
        if (tick >= 36 + walkTicks) return;
        tick++;
        // Every case drives the same rendered Game.frame under its normal inputs.
        frame(1 / 60);
        if (tick === 18) {
          save('start', tick);
          keyboard('keydown', 'KeyW');
        }
        if (tick === 18 + walkTicks) {
          save('approach', tick);
          keyboard('keyup', 'KeyW');
        }
        if (tick === 36 + walkTicks) {
          save('stop', tick);
          window.__lifeSeedReceipt = { ...receipt, route: { view, lane, destination, walkTicks, samples } };
        }
      };
      if (window.__media) window.__media.fast = true;
    },
  });
}

let page;
try {
  page = await connect(await browserUrlAsync(session));
  await page.initScript('window.__MEDIA_OPTS = { seed: Number(new URLSearchParams(location.search).get("lifeSeed")), touch: !location.search.includes("hud=desktop"), virtualNow: true };\n' +
    media + '\n' + adapter + '\n(' + observeBoot.toString() + ')();');
  for (const test of cases) {
    const dimensions = test.route === 'p' ? [402, 874, 1] : test.route === 'd' ? [1440, 900, 1] : [360, 320, 1];
    await page.viewport(...dimensions);
    const url = new URL(test.url);
    url.searchParams.set('title', '0');
    url.searchParams.set('look', 'cel');
    url.searchParams.set('lifeSeedProbe', String(test.extra ?? 0));
    url.searchParams.set('lifeSeed', String(test.seed ?? seed));
    if (test.route) {
      url.searchParams.set('lifeSeedRoute', test.route + '/' + (test.lane ?? 'meadow'));
      if (test.route === 'd') url.searchParams.set('hud', 'desktop');
    }
    if (!test.ordinary) url.searchParams.set('media', '1');
    await page.open(url.href);
    const deadline = Date.now() + 90_000;
    let receipt;
    while (!receipt && Date.now() < deadline) {
      try {
        receipt = await page.eval('window.__lifeSeedReceipt', 12_000);
      } catch (error) {
        if (!error.message.startsWith('eval timed out:')) throw error;
      }
      if (!receipt) await delay(200);
    }
    if (!receipt || receipt.time !== 0) throw Error('Could not capture the initial traveller state for ' + test.name);
    receipts.push({ name: test.name, url: test.url, mediaSeed: test.ordinary ? null : test.seed ?? seed, ...receipt });
    console.log(test.name + ' · ' + receipt.bundle + ' · derived seed ' + (receipt.seed ?? receipt.inferredLegacy.join(',')));
  }
} finally {
  page?.close();
  await closeSession(session);
}
writeFileSync(output, JSON.stringify(receipts, null, 2) + '\n', { flag: 'wx' });
