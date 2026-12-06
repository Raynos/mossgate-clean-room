#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { installOldHushMeasurement, registerOldHushFall } from './old-hush-fixture.mjs';

const [frozenSource, url, expectedBundleSha256, destination, mode = 'both'] = process.argv.slice(2);
if (!frozenSource || !url || !/^[a-f0-9]{64}$/.test(expectedBundleSha256 ?? '') || !destination ||
    !['stock', 'fall', 'both'].includes(mode)) {
  throw Error('Usage: old-hush-probe.mjs <frozen source> <game URL> <bundle SHA-256> <new output> [stock|fall|both]');
}

const origin = new URL(url);
const index = await fetch(origin);
if (!index.ok) throw Error('The frozen game did not serve its HTML');
const asset = (await index.text()).match(/<script\b[^>]*type="module"[^>]*src="([^"]+)"/)?.[1];
if (!asset) throw Error('The preview HTML does not declare its production module');
const bundle = await fetch(new URL(asset, origin));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
if (!bundle.ok || hash(Buffer.from(await bundle.arrayBuffer())) !== expectedBundleSha256) {
  throw Error('Old Hush probe requires the exact frozen bundle');
}

const output = resolve(destination);
mkdirSync(output);
const media = resolve(frozenSource, 'tools/media');
const temporary = mkdtempSync(join(tmpdir(), 'mossgate-old-hush-'));
const harness = join(temporary, 'tools/media');
const selectors = {
  stock: 'clips/boss-old-hush',
  fall: 'clips/boss-old-hush-fall-probe',
};
const selected = mode === 'both' ? Object.entries(selectors) : [[mode, selectors[mode]]];
const summary = { bundle: asset.split('/').at(-1), bundleSha256: expectedBundleSha256,
  driver: 'Frozen media runner with projected actor geometry over live DOM touch controls',
  harnessSha256: hash(Buffer.concat(['init.js', 'runner.js', 'adapter.js', 'shots.js', 'clips.js', 'shoot.mjs']
    .map(name => readFileSync(join(media, name))))), clips: {} };

try {
  cpSync(media, harness, { recursive: true });
  appendFileSync(join(harness, 'adapter.js'), '\n(' + installOldHushMeasurement.toString() + ')();\n');
  appendFileSync(join(harness, 'clips.js'), '\n(' + registerOldHushFall.toString() + ')();\n');
  const result = spawnSync(process.execPath, [join(harness, 'shoot.mjs'), '--url', origin.href, '--out', output,
    '--workers', '1', '--motion-samples', '--receipts', '--q', 'look=cel', ...selected.map(([, id]) => id)], {
    stdio: 'inherit', env: { ...process.env, MEDIA_SESSION: 'old-hush-probe-' + randomUUID() },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw Error('Old Hush media probe exited with status ' + result.status);
} finally {
  rmSync(temporary, { recursive: true, force: true });
}

for (const [name, id] of selected) {
  const samples = [1, 2, 3, 4, 5].map(number => {
    const stem = id + '-motion-' + number;
    const proof = JSON.parse(readFileSync(join(output, stem + '.json'), 'utf8'));
    if (proof.bundle !== summary.bundle || proof.view !== 'p' || proof.frame < 1) throw Error('Unexpected capture ' + stem);
    return { proof, frame: proof.frame, image: stem + '.jpg', sha256: hash(readFileSync(join(output, stem + '.jpg'))) };
  });
  const { proof } = samples.at(-1);
  const trace = proof.trace;
  if (trace.length !== 480 || trace.some((row, index) => index && row.frame !== trace[index - 1].frame + 1)) {
    throw Error('Incomplete continuous trace for ' + id);
  }
  const measured = trace.filter(row => row.boss.visible && (name === 'stock' || row.state === 'dead'));
  const clipped = measured.filter(({ boss: { bounds } }) => !bounds || bounds[0] < 0 || bounds[1] < 0 ||
    bounds[2] > proof.width || bounds[3] > proof.height);
  const firstDeath = trace.find(row => row.state === 'dead');
  if (!measured.length || (name === 'fall' && (!proof.finish?.death || !firstDeath))) throw Error('No visible boss trace for ' + id);
  const visibleBounds = measured.flatMap(row => row.boss.bounds ? [row.boss.bounds] : []);
  const overlap = row => Object.values(row.boss.covered).reduce((total, pixels) => total + pixels, 0);
  summary.clips[name] = { viewport: [proof.width, proof.height], frames: trace.length,
    measuredFrames: measured.length, measuredWindow: [measured[0].frame, measured.at(-1).frame],
    firstDeath: firstDeath?.frame, stagedFinish: proof.finish, clippedFrames: clipped.length,
    extents: [Math.min(...visibleBounds.map(b => b[0])), Math.min(...visibleBounds.map(b => b[1])),
      Math.max(...visibleBounds.map(b => b[2])), Math.max(...visibleBounds.map(b => b[3]))],
    maxBossButtonOverlapPixels: Math.max(...measured.map(overlap)),
    trace: id + '-motion-5.json', samples: samples.map(({ frame, image, sha256 }) => ({ frame, image, sha256 })) };
}
writeFileSync(join(output, 'summary.json'), JSON.stringify(summary, null, 2) + '\n', { flag: 'wx' });
console.log('Verified Old Hush traces in ' + output);
