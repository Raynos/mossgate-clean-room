// Capture the rainy encounter from four approach directions on the follow camera.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [base, output, layout = 'portrait'] = process.argv.slice(2);
if (!base || !output || !['desktop', 'portrait'].includes(layout)) {
  throw new Error('Usage: node tools/look/shrine-orbits.mjs <game-url> <output-dir> [portrait|desktop]');
}
const out = resolve(output);
mkdirSync(out, { recursive: true });
const browser = (...args) => execFileSync('agent-browser', ['--session', `shrine-orbit-${process.pid}`, ...args], { encoding: 'utf8' });
const url = new URL(base);
url.searchParams.set('title', '0');
const portrait = layout === 'portrait';
if (!portrait) url.searchParams.set('hud', 'desktop');
const receipts = [];
try {
  browser('open', url.href);
  browser('set', 'viewport', ...(portrait ? ['402', '874', '2'] : ['960', '600', '1']));
  browser('wait', '--fn', 'window.__mg?.time > 1 && !window.__mg.paused');
  browser('eval', `(() => {
    const g = window.__mg;
    g.world.map.baseWake = 1;
    g.world.map.dirty = true;
    for (const fire of g.world.fires.all()) g.world.fires.light(fire.id, true);
    const h = g.systems.find(system => 'spiritHome' in system);
    h.rainOn = true; h.rain = 1; h.rainT = 2;
  })()`);
  for (let i = 0; i < 4; i++) {
    const yaw = i * Math.PI / 2;
    const view = JSON.parse(browser('eval', `(async () => {
      const g = window.__mg, h = g.systems.find(system => 'spiritHome' in system);
      h.rainOn = true; h.rainT = 2; g.world.sky.tod = 9.5 / 24;
      const x = h.spiritHome.x - Math.sin(${yaw}) * 3.2;
      const z = h.spiritHome.z - Math.cos(${yaw}) * 3.2;
      g.player.teleport(x, g.world.H.h(x,z) + 0.02, z, ${yaw});
      g.cam.face(${yaw}, -0.13); g.cam.first = true;
      const start = g.time;
      while (g.time - start < 2) await new Promise(requestAnimationFrame);
      return { position: g.player.pos.toArray(), camera: g.engine.camera.position.toArray(),
        spirit: h.spirit.position.toArray(), yaw: ${yaw}, rain: h.rain };
    })()`));
    receipts.push(view);
    browser('screenshot', join(out, `approach-${i}.png`));
  }
  writeFileSync(join(out, 'approaches.json'), JSON.stringify(receipts, null, 2) + '\n');
} finally {
  browser('close');
}
