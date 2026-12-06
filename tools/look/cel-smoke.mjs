#!/usr/bin/env node
import { createHash, randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const [url, expectedBundleSha256, output, mode] = process.argv.slice(2);
if (!url || !/^[a-f0-9]{64}$/.test(expectedBundleSha256 ?? '') || !output || (mode && mode !== '--wet-day')) {
  throw Error('Usage: cel-smoke.mjs <frozen game URL> <bundle SHA-256> <new report JSON> [--wet-day]');
}

const session = 'mossgate-smoke-' + randomUUID();
const receipt = { url, expectedBundleSha256, runtimeErrors: [], shaderConsoleErrors: [], passed: false };

async function ready(page, condition) {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    try {
      if (await page.eval(condition, Math.min(12_000, deadline - Date.now()))) return;
    } catch (error) {
      if (!error.message.startsWith('eval timed out:')) throw error;
    }
    await delay(150);
  }
  throw Error('Timed out waiting for ' + condition);
}

function sample() {
  const game = window.__mg;
  const renderer = game.engine.renderer;
  const gl = renderer.getContext();
  const programs = renderer.info.programs ?? [];
  const failures = [];
  let linked = 0;
  let shadersChecked = 0;
  for (const entry of programs) {
    const handle = entry.program;
    if (!handle || !gl.isProgram(handle)) {
      failures.push({ id: entry.id, material: entry.name, type: entry.type, reason: 'Missing live WebGL program' });
      continue;
    }
    const isLinked = gl.getProgramParameter(handle, gl.LINK_STATUS) === true;
    if (isLinked) linked++;
    const attachedShaders = gl.getAttachedShaders(handle) ?? [];
    shadersChecked += attachedShaders.length;
    const failedShaders = attachedShaders.filter(shader => gl.getShaderParameter(shader, gl.COMPILE_STATUS) !== true)
      .map(shader => ({
        type: gl.getShaderParameter(shader, gl.SHADER_TYPE) === gl.VERTEX_SHADER ? 'vertex' : 'fragment',
        log: gl.getShaderInfoLog(shader),
      }));
    if (!isLinked || failedShaders.length) {
      failures.push({ id: entry.id, material: entry.name, type: entry.type, linked: isLinked,
        linkLog: gl.getProgramInfoLog(handle), failedShaders });
    }
  }
  return {
    time: game.time, position: game.player.pos.toArray(), alive: game.player.alive, hp: game.sim.state.hp,
    environment: { hour: game.world.sky.tod * 24, overcast: game.world.sky.overcast, cave: game.world.under },
    contextLost: gl.isContextLost(), webgl2: gl instanceof WebGL2RenderingContext, version: gl.getParameter(gl.VERSION),
    draws: renderer.info.render.calls, bundleUrl: document.querySelector('script[type="module"][src]').src,
    programs: { total: programs.length, linked, shadersChecked, failures },
  };
}

function startWetDay() {
  const game = window.__mg;
  const weather = game.systems.find(system => 'rainOn' in system && 'hillU' in system);
  if (!weather) throw Error('Game weather system is missing');
  weather.rainOn = true;
  weather.rain = 1;
  weather.rainT = 0;
  game.world.sky.running = false;
  game.world.sky.tod = 9.5 / 24;
}

function healthyRender(state) {
  return state.webgl2 && !state.contextLost && state.draws > 0 && state.programs.total > 0 &&
    state.programs.linked === state.programs.total && state.programs.shadersChecked > 0 && !state.programs.failures.length;
}

let page;
try {
  page = await connect(await browserUrlAsync(session));
  page.on(event => {
    if (event.method === 'Runtime.exceptionThrown') {
      const detail = event.params.exceptionDetails;
      receipt.runtimeErrors.push(detail.exception?.description ?? detail.text);
    }
    if (event.method === 'Inspector.targetCrashed') receipt.runtimeErrors.push('Browser target crashed');
    if (event.method === 'Runtime.consoleAPICalled' && event.params.type === 'error') {
      const message = event.params.args.map(arg => arg.value ?? arg.description ?? '').join(' ');
      if (/WebGLProgram|Shader Error/i.test(message) && !receipt.shaderConsoleErrors.includes(message)) {
        receipt.shaderConsoleErrors.push(message);
      }
    }
  });
  await page.viewport(402, 874, 2);
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const route = new URL(url);
  route.searchParams.set('title', '1');
  route.searchParams.set('look', 'cel');
  await page.open(route.href);
  await ready(page, 'window.__mg && document.querySelector(".title") && !document.querySelector("#boot")');
  await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 201, y: 437 }] });
  await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await ready(page, '!document.querySelector(".title") && !window.__mg.cam.inCine');
  receipt.first = await page.eval(`(${sample})()`, 60_000);
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'w', code: 'KeyW', windowsVirtualKeyCode: 87 });
  await delay(2800);
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'w', code: 'KeyW', windowsVirtualKeyCode: 87 });
  await delay(500);
  receipt.after = await page.eval(`(${sample})()`, 60_000);
  const { first, after } = receipt;
  receipt.moved = Math.hypot(after.position[0] - first.position[0], after.position[2] - first.position[2]);
  if (mode === '--wet-day') {
    await page.eval(`(${startWetDay})()`);
    await ready(page, `window.__mg.time > ${after.time + 1} && window.__mg.world.sky.overcast >= 0.95`);
    receipt.wetDay = await page.eval(`(${sample})()`, 60_000);
  }
  const bundle = await fetch(after.bundleUrl);
  if (!bundle.ok) throw Error('Could not read the served bundle');
  receipt.bundleSha256 = createHash('sha256').update(Buffer.from(await bundle.arrayBuffer())).digest('hex');
  receipt.passed = receipt.bundleSha256 === expectedBundleSha256 && first.bundleUrl === after.bundleUrl &&
    first.alive && after.alive && after.hp > 0 && after.time > first.time && receipt.moved > 1 &&
    healthyRender(first) && healthyRender(after) && !receipt.runtimeErrors.length && !receipt.shaderConsoleErrors.length &&
    (mode !== '--wet-day' || (receipt.wetDay.alive && healthyRender(receipt.wetDay) &&
      receipt.wetDay.environment.overcast >= 0.95 && Math.abs(receipt.wetDay.environment.hour - 9.5) < 0.1 &&
      !receipt.wetDay.environment.cave));
} catch (error) {
  receipt.error = error.message;
} finally {
  page?.close();
  await closeSession(session);
}

writeFileSync(output, JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx' });
console.log(`Browser smoke ${receipt.passed ? 'passed' : 'failed'}. ${output}`);
if (!receipt.passed) process.exitCode = 1;
