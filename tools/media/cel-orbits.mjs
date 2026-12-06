// Four headings on the normal follow camera at eight staged locations.
// Usage: node tools/media/cel-orbits.mjs <local-game-url> <scratch-dir> [--portrait]
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [base, directory, layout] = process.argv.slice(2);
if (!base || !directory || (layout && layout !== '--portrait')) {
  throw new Error('Usage: node tools/media/cel-orbits.mjs <local-game-url> <scratch-dir> [--portrait]');
}
const out = resolve(directory);
mkdirSync(out, { recursive: true });
const portrait = layout === '--portrait';
const width = portrait ? 402 : 960;
const height = portrait ? 874 : 540;
const dpr = portrait ? 2 : 1;
const session = `cel-orbits-${process.pid}`;
const browser = (...args) => execFileSync('agent-browser', ['--session', session, ...args], { encoding: 'utf8' }).trim();
const evaluate = (code) => JSON.parse(browser('eval', code));
const sites = [
  ['pond', 10, 4, false],
  ['shrine', -21, -8, false],
  ['thicket', -139, 45, false],
  ['bog', 112, 150, false],
  ['beacon', -207, -195, false],
  ['market', -38, 32, true],
  ['glowworms', 100, -104, true],
  ['cold-hearth', 84, 16, true],
];
const headings = [['north', Math.PI], ['east', Math.PI / 2], ['south', 0], ['west', -Math.PI / 2]];
const records = [];
const url = new URL(base);
url.searchParams.set('title', '0');
if (!portrait) url.searchParams.set('hud', 'desktop');
url.searchParams.set('look', 'cel');

try {
  browser('open', url.href);
  browser('set', 'viewport', width.toString(), height.toString(), dpr.toString());
  browser('wait', '--fn', 'window.__mg?.time > 0.5 && !window.__mg.paused');
  const environment = evaluate(`(() => {
    const g = __mg, renderer = g.engine.renderer, gl = renderer.getContext();
    const gpu = gl.getExtension('WEBGL_debug_renderer_info');
    g.input.touch = ${portrait};
    window.dispatchEvent(new Event('resize'));
    g.world.map.baseWake = 1;
    g.world.map.dirty = true;
    for (const fire of g.world.fires.all()) g.world.fires.light(fire.id, true);
    const rain = g.systems.find(s => 'rainOn' in s);
    rain.rainOn = false; rain.rainCool = Infinity;
    g.foes.combat.camps = [];
    for (const mob of [...g.foes.combat.mobs]) g.foes.combat.removeMob(mob);
    return { browser: navigator.userAgent, gpu: gpu && gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL),
      viewport: [innerWidth, innerHeight, devicePixelRatio], quality: g.engine.quality };
  })()`);

  for (const [place, x, z, underground] of sites) {
    for (const [light, hour] of [['day', 12], ['night', 0]]) {
      for (const [heading, yaw] of headings) {
        const id = `${place}-${light}-${heading}`;
        const stats = evaluate(`(async () => {
          const g = __mg, e = g.engine, r = e.renderer;
          g.world.sky.tod = ${hour / 24};
          const y = g.world.H.${underground ? 'floorAt' : 'h'}(${x}, ${z});
          g.player.teleport(${x}, y + 0.05, ${z}, ${yaw});
          g.cam.face(${yaw}, -0.2);
          g.cam.first = true;
          const counts = () => ({ calls: r.info.render.calls, triangles: r.info.render.triangles });
          const shadow = e.renderShadow;
          let shadowCounts;
          e.renderShadow = function () {
            shadow.call(e);
            shadowCounts = counts();
          };
          const next = () => new Promise(resolve => requestAnimationFrame(resolve));
          try {
            for (let i = 0; i < 12; i++) await next();
            const samples = [];
            let previous = await next();
            for (let i = 0; i < 12; i++) {
              const now = await next();
              samples.push(now - previous);
              previous = now;
            }
            return { zone: g.zone, under: g.world.under, position: g.player.pos.toArray(),
              camera: e.camera.position.toArray(), heroOpacity: g.cam.bodyShown, fov: e.camera.fov,
              render: counts(), shadow: shadowCounts, pixels: [e.rtScene.width, e.rtScene.height],
              scale: e.dynScale, grass: e.detail, frameMs: samples };
          } finally {
            delete e.renderShadow;
          }
        })()`);
        browser('screenshot', join(out, `${id}.png`));
        records.push({ id, place, light, hour, heading, ...stats });
        writeFileSync(join(out, 'orbits.json'), JSON.stringify({ environment, records }, null, 2));
        console.log(id);
      }
    }
  }
} finally {
  browser('close');
}
