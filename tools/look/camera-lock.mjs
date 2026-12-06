import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const hoursApart = (a, b) => Math.min(Math.abs(a - b), 24 - Math.abs(a - b));

function poseDelta(a, b) {
  const position = Math.hypot(...a.position.map((axis, index) => axis - b.position[index]));
  const norm = Math.hypot(...a.orientation) * Math.hypot(...b.orientation);
  const dot = a.orientation.reduce((sum, axis, index) => sum + axis * b.orientation[index], 0);
  const rotation = 2 * Math.acos(Math.min(1, Math.abs(dot / norm))) * 180 / Math.PI;
  return { position, rotation, fov: Math.abs(a.fov - b.fov) };
}

const sameState = (a, b) => a.cameraClass === b.cameraClass
  && a.underground === b.underground && a.width === b.width && a.height === b.height
  && a.tier === b.tier && a.scale === b.scale && a.hud === b.hud
  && Math.abs(a.overcast - b.overcast) <= 0.01 && hoursApart(a.hour, b.hour) <= 1 / 60
  && JSON.stringify(a.story) === JSON.stringify(b.story);

export function verifyCameras(run, reference, frames) {
  const bytes = readFileSync(join(run, reference.path));
  if (sha256(bytes) !== reference.sha256) throw Error('Camera lock fingerprint mismatch');
  const lock = JSON.parse(bytes);
  if (lock.version !== 1 || !lock.cameras?.length) throw Error('Invalid camera lock');
  const stems = new Set();
  return lock.cameras.map(({ stem, control }) => {
    if (stems.has(stem)) throw Error('Duplicate camera lock ' + stem);
    stems.add(stem);
    const frame = frames.find(item => item.stem === stem);
    if (!frame || frame.state !== 'captured' || !control?.story) return { stem, pass: false, reason: 'Camera or story receipt missing' };
    const delta = poseDelta(control, frame.camera);
    const stateMatch = sameState(control, frame.camera);
    return { stem, delta, stateMatch, pass: stateMatch && delta.position <= 0.25 && delta.rotation <= 1 && delta.fov <= 1 };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [run, output, ...stems] = process.argv.slice(2);
  if (!run || !output || !stems.length) throw Error('Usage: camera-lock.mjs <control run> <new lock JSON> <capture stem ...>');
  const manifest = read(join(run, 'manifest.json'));
  const cameras = stems.map(stem => {
    const frame = [...manifest.stillFrames, ...(manifest.reachableFrames ?? [])].find(item => item.stem === stem);
    if (!frame || frame.state !== 'captured' || !frame.camera.story) throw Error('No valid control capture for ' + stem);
    return { stem, control: frame.camera, imageSha256: sha256(readFileSync(join(run, frame.image))) };
  });
  const lock = { version: 1, source: manifest.revision.head, bundle: manifest.revision.bundle,
    bundleSha256: manifest.revision.bundleSha256, cameras };
  writeFileSync(output, JSON.stringify(lock, null, 2) + '\n', { flag: 'wx' });
}
