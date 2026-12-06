#!/usr/bin/env node
// Compare the live traveller state at production boot, before the simulation ticks.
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
      window.__lifeSeedReceipt = { seed: sim.seed, inferredLegacy, extra, draws, actors, time: sim.time,
        bundle: new URL(document.querySelector('script[type="module"][src]').src).pathname.split('/').at(-1) };
      game.frame = () => {};
    },
  });
}

let page;
try {
  page = await connect(await browserUrlAsync(session));
  await page.viewport(360, 320, 1);
  await page.initScript('window.__MEDIA_OPTS = ' + JSON.stringify({ seed, touch: true, virtualNow: true }) +
    ';\n' + media + '\n(' + observeBoot.toString() + ')();');
  for (const test of cases) {
    const url = new URL(test.url);
    url.searchParams.set('title', '0');
    url.searchParams.set('look', 'cel');
    url.searchParams.set('lifeSeedProbe', String(test.extra ?? 0));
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
    receipts.push({ name: test.name, url: test.url, mediaSeed: test.ordinary ? null : seed, ...receipt });
    console.log(test.name + ' · ' + receipt.bundle + ' · derived seed ' + (receipt.seed ?? receipt.inferredLegacy.join(',')));
  }
} finally {
  page?.close();
  await closeSession(session);
}
writeFileSync(output, JSON.stringify(receipts, null, 2) + '\n', { flag: 'wx' });
