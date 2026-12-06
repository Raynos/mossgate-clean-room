// Sample real browser frames on one Mac Chrome session at a time.
// AGENT_BROWSER_EXECUTABLE_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
//   node tools/look/cel-perf.mjs http://127.0.0.1:5243 http://127.0.0.1:5234
import { setTimeout as delay } from 'node:timers/promises';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const urls = process.argv.slice(2);
if (urls.length < 1 || urls.length > 2) throw new Error('Usage: cel-perf.mjs <current game URL> [baseline game URL]');
const seconds = Number(process.env.CEL_PERF_SECONDS ?? 20);
if (!Number.isInteger(seconds) || seconds < 1 || seconds > 60) throw new Error('Sample duration must be 1–60 seconds');

const session = 'cel-perf-' + process.pid;
const devices = [
  { name: 'desktop', width: 1440, height: 900, dpr: 1, touch: false, tier: 'high' },
  { name: 'phone-emulated', width: 402, height: 874, dpr: 2, touch: true, tier: 'med' },
];
const scenes = ['Hollow', 'Beacon Ridge'];
const selectedDevices = devices.filter(({ name }) => !process.env.CEL_PERF_DEVICE || name === process.env.CEL_PERF_DEVICE);
const selectedScenes = scenes.filter((scene) => !process.env.CEL_PERF_SCENE || scene === process.env.CEL_PERF_SCENE);
if (!selectedDevices.length || !selectedScenes.length) throw new Error('Unknown CEL_PERF_DEVICE or CEL_PERF_SCENE');

async function ready(page, condition) {
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    try {
      if (await page.eval(condition, Math.min(12_000, deadline - Date.now()))) return;
    } catch (error) {
      if (!error.message.startsWith('eval timed out:')) throw error;
    }
    await delay(150);
  }
  throw new Error('Timed out waiting for ' + condition);
}

function measure(seconds) {
  const g = window.__mg;
  const { engine, world } = g;
  const { camera, renderer } = engine;
  const gl = renderer.getContext();
  const extension = gl.getExtension('WEBGL_debug_renderer_info');
  const snapshot = () => ({
    position: g.player.pos.toArray(),
    camera: camera.position.toArray(),
    rotation: camera.quaternion.toArray(),
    fov: camera.fov,
    hour: 24 * world.sky.tod,
    cave: world.under,
  });
  const device = {
    userAgent: navigator.userAgent,
    renderer: extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : null,
    viewport: [innerWidth, innerHeight, devicePixelRatio],
    touch: matchMedia('(pointer: coarse)').matches,
    tier: engine.quality.name,
  };
  const bundle = new URL(document.querySelector('script[type=module][src]').src).pathname.split('/').pop();
  const start = snapshot();
  const intervals = [];
  const draws = [];
  const triangles = [];
  const scales = new Set();
  const grass = new Set();
  const buffers = new Set();
  const framesBySecond = Array(seconds).fill(0);
  const round = (x) => Number(x.toFixed(2));
  const quantile = (sorted, q) => sorted[Math.ceil((sorted.length - 1) * q)];
  const stats = (values, quantiles) => {
    const sorted = [...values].sort((a, b) => a - b);
    return [...quantiles.map((q) => round(quantile(sorted, q))), round(sorted.at(-1))];
  };
  let first;
  let previous;
  return new Promise((resolve, reject) => {
    function frame(now) {
      if (document.visibilityState !== 'visible') {
        reject(new Error('The game tab became hidden during sampling'));
        return;
      }
      first ??= now;
      if (previous !== undefined) {
        const bin = Math.min(seconds - 1, Math.floor((now - first) / 1000));
        framesBySecond[bin]++;
        intervals.push(now - previous);
        draws.push(renderer.info.render.calls);
        triangles.push(renderer.info.render.triangles);
        scales.add(round(engine.dynScale));
        grass.add(engine.detail);
        buffers.add(renderer.domElement.width + '×' + renderer.domElement.height);
      }
      previous = now;
      if (now - first < seconds * 1000) {
        requestAnimationFrame(frame);
        return;
      }
      resolve({
        device, bundle, start, end: snapshot(),
        frames: intervals.length, elapsedMs: round(now - first),
        fps: round(1000 * intervals.length / (now - first)),
        fpsPerSecond: stats(framesBySecond, [0, 0.5]),
        frameMs: stats(intervals, [0.5, 0.95, 0.99]),
        over33Ms: intervals.filter((ms) => ms > 33.5).length,
        draws: stats(draws, [0.5, 0.95]),
        triangles: stats(triangles, [0.5, 0.95]),
        renderScales: [...scales].sort(),
        grassShares: [...grass].sort(),
        buffers: [...buffers],
      });
    }
    requestAnimationFrame(frame);
  });
}

let page;
try {
  await ab(session, '--headed', 'open', 'about:blank');
  page = await connect(await browserUrlAsync(session));
  for (const device of selectedDevices) {
    await page.send('Emulation.setDeviceMetricsOverride', {
      width: device.width, height: device.height, deviceScaleFactor: device.dpr, mobile: device.touch,
    });
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: device.touch });
    for (const [index, origin] of urls.entries()) {
      const url = new URL(origin);
      url.searchParams.set('title', '1');
      await page.send('Storage.clearDataForOrigin', { origin: url.origin, storageTypes: 'local_storage' });
      await page.open(url.href);
      await ready(page, 'window.__mg && document.querySelector(".title") && !document.querySelector("#boot")');
      if (device.touch) {
        await page.send('Input.dispatchTouchEvent', {
          type: 'touchStart', touchPoints: [{ x: device.width / 2, y: device.height / 2 }],
        });
        await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } else {
        const point = { x: device.width / 2, y: device.height / 2, button: 'left', clickCount: 1 };
        await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...point });
        await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point });
      }
      await ready(page, '!document.querySelector(".title") && !window.__mg.cam.inCine');
      for (const scene of selectedScenes) {
        if (scene === 'Beacon Ridge') {
          await page.eval(`(() => {
            const g = window.__mg, x = -198, z = -196, yaw = Math.PI / 4;
            g.player.teleport(x, g.world.H.h(x, z) + 0.05, z, yaw);
            g.cam.face(yaw, -0.28);
            g.cam.first = true;
          })()`);
        }
        await delay(2500);
        const result = await page.eval(`(${measure})(${seconds})`, (seconds + 15) * 1000);
        if (result.device.tier !== device.tier || result.device.touch !== device.touch ||
            String(result.device.viewport) !== String([device.width, device.height, device.dpr])) {
          throw new Error('Unexpected device configuration: ' + JSON.stringify(result.device));
        }
        console.log(JSON.stringify({ build: index === 0 ? 'current' : 'baseline', scene, ...result }));
      }
    }
  }
} finally {
  page?.close();
  await closeSession(session);
}
