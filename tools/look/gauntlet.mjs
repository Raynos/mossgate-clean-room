#!/usr/bin/env node
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import { productionModules } from './gauntlet-inventory.mjs';
import { writeSheets } from './gauntlet-sheets.mjs';
import { verifyBlindReceipt, verifyCameraTargets, verifyTargets } from './gauntlet-evidence.mjs';
import { verifyCameras } from './camera-lock.mjs';
import { jpegSize } from '../media/jpeg-size.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url)).replace(/\/$/, '');
const [action, output, ...args] = process.argv.slice(2);
if (!['run', 'audit'].includes(action) || !output) {
  throw Error('Usage: node tools/look/gauntlet.mjs run <new directory> [scene ID or category ...] | audit <directory>');
}
const run = resolve(output);
const captures = join(run, 'captures');
const source = join(run, 'source');
const metadataPath = join(run, 'revision.json');
const saved = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const load = (base, file) => readFileSync(join(base, 'tools/media', file), 'utf8');
const categories = ['zone', 'golden', 'features', 'combat', 'hud', 'cast'];
const layouts = ['p', 'l', 'd'];
const layoutSizes = { p: [402, 874], l: [874, 402], d: [1440, 900] };
const mappingsPath = 'docs/look/gauntlet/cel-mappings.json';
const targetsPath = 'docs/look/targets/approved';
const sourcePaths = ['src', 'public', 'index.html', 'vite.config.ts', 'package.json', 'pnpm-lock.yaml', 'tsconfig.json'];
const hashFile = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const git = (...args) => execFileSync('git', ['-C', root, ...args], { maxBuffer: 50 * 1024 * 1024 });
const gitText = (...args) => git(...args).toString();

function treeFingerprint(base, paths) {
  const hash = createHash('sha256');
  function add(path) {
    const absolute = join(base, path);
    if (statSync(absolute).isDirectory()) {
      for (const name of readdirSync(absolute).sort()) if (name !== '.DS_Store') add(join(path, name));
      return;
    }
    hash.update(path + '\0' + hashFile(absolute) + '\0');
  }
  for (const path of [...paths].sort()) add(path);
  return hash.digest('hex');
}

function registry(base) {
  const stills = load(base, 'shots.js');
  const clips = load(base, 'clips.js');
  return {
    stills: new Function(stills + '\nreturn MEDIA_SHOTS')(),
    clips: new Function(stills + '\n' + clips + '\nreturn MEDIA_CLIPS')(),
    reachable: existsSync(join(base, 'tools/media/reachable.js')) ?
      new Function(stills + '\n' + load(base, 'reachable.js') + '\nreturn MEDIA_REACHABLE')() : [],
  };
}

const matches = (selector, id, type) => selector === type || selector === id
  || (selector.endsWith('/') && id.startsWith(selector));

async function capture() {
  if (existsSync(run)) throw Error('Choose a new output directory for each build: ' + run);
  const workers = Number(process.env.LOOK_WORKERS || 4);
  if (!Number.isInteger(workers) || workers < 1 || workers > 5) throw Error('LOOK_WORKERS must be an integer from 1 to 5');
  const { stills, clips, reachable } = registry(root);
  for (const selector of args) {
    if (!stills.some(({ id }) => matches(selector, id, 'stills')) &&
      !clips.some(({ id }) => matches(selector, id, 'clips')) &&
      !reachable.some(({ id }) => matches(selector, id, 'reachable/'))) throw Error('Unknown scene selector ' + selector);
  }
  mkdirSync(source, { recursive: true });
  const fromRef = process.env.LOOK_REF;
  const head = gitText('rev-parse', '--verify', '--end-of-options', (fromRef ?? 'HEAD') + '^{commit}').trim();
  const dirty = fromRef ? '' : gitText('status', '--short', '--', ...sourcePaths);
  writeFileSync(join(run, 'source-status.txt'), dirty);
  const tooling = ['tools/media', mappingsPath, targetsPath];
  if (fromRef) {
    execFileSync('tar', ['-xf', '-', '-C', source], { input: git('archive', head, ...sourcePaths) });
  }
  for (const path of [...(fromRef ? [] : sourcePaths), ...tooling]) {
    mkdirSync(dirname(join(source, path)), { recursive: true });
    cpSync(join(root, path), join(source, path), { recursive: true });
  }
  const sourceSha256 = treeFingerprint(source, sourcePaths);
  const toolingSha256 = treeFingerprint(source, tooling);
  symlinkSync(join(root, 'node_modules'), join(source, 'node_modules'), 'dir');
  const command = spawnSync('pnpm', ['build'], { cwd: source, stdio: 'inherit' });
  if (command.status !== 0) throw Error('Frozen production build failed');
  const dist = join(source, 'dist');
  const bundle = readFileSync(join(dist, 'index.html'), 'utf8').match(/<script\b[^>]*type="module"[^>]*src="([^"]+)"/)?.[1];
  if (!bundle) throw Error('Production bundle missing from index');
  const revision = {
    head, bundle: bundle.split('/').pop(), bundleSha256: hashFile(join(dist, bundle)),
    sourceSha256, toolingSha256, identity: fromRef ? 'clean commit archive' : 'working tree diagnostic',
    source: relative(run, source), selectors: args.length ? args : ['stills', 'clips', 'reachable/'],
    look: 'cel', workers, startedAt: new Date().toISOString(),
  };
  if (process.env.LOOK_CAMERA_LOCK) {
    const lockPath = join(run, 'camera-lock.json');
    cpSync(resolve(process.env.LOOK_CAMERA_LOCK), lockPath);
    revision.cameraLock = { path: 'camera-lock.json', sha256: hashFile(lockPath) };
  }
  if (process.env.LOOK_HIDE_HUD === '1') revision.hud = 'hidden';
  const server = await preview({ configFile: false, root: source, build: { outDir: dist },
    preview: { host: '127.0.0.1', port: 0, strictPort: true } });
  revision.url = 'http://127.0.0.1:' + server.httpServer.address().port;
  saved(metadataPath, revision);
  try {
    const code = await new Promise((done, reject) => {
      const child = spawn(process.execPath, [join(source, 'tools/media/shoot.mjs'), '--url', revision.url,
        '--out', captures, '--workers', String(workers), '--receipts', '--motion-samples', '--no-same-stage',
        '--bench', join(run, 'timings.json'), '--q', 'look=cel',
        ...(revision.hud === 'hidden' ? ['--hide-hud'] : []), ...revision.selectors], {
        stdio: 'inherit', env: { ...process.env, MEDIA_SESSION: 'look-' + randomUUID() },
      });
      child.once('error', reject);
      child.once('exit', done);
    });
    revision.captureExit = code;
    revision.finishedAt = new Date().toISOString();
    saved(metadataPath, revision);
  } finally {
    await server.close();
  }
}

if (action === 'run') await capture();
const revision = read(metadataPath);
const base = revision.source ? join(run, revision.source) : root;
if (revision.sourceSha256 && treeFingerprint(base, sourcePaths) !== revision.sourceSha256) {
  throw Error('Frozen game source fingerprint mismatch');
}
if (revision.toolingSha256 && treeFingerprint(base, ['tools/media', mappingsPath, targetsPath]) !== revision.toolingSha256) {
  throw Error('Frozen capture tooling or target fingerprint mismatch');
}
if (revision.source && hashFile(join(base, 'dist', 'assets', revision.bundle)) !== revision.bundleSha256) {
  throw Error('Frozen production bundle fingerprint mismatch');
}
if (revision.identity === 'clean commit archive' && readFileSync(join(run, 'source-status.txt'), 'utf8').trim()) {
  throw Error('Clean commit captures must have empty source status');
}
const { stills, clips, reachable } = registry(base);
const reviewsPath = join(run, 'reviews.json');
const reviewRecord = existsSync(reviewsPath) ? read(reviewsPath) : { bundle: revision.bundle, frames: {} };
if (reviewRecord.bundle !== revision.bundle) throw Error('Reviews belong to another production bundle');
const reviews = reviewRecord.frames;
const selected = (id, type) => revision.selectors.some(x => matches(x, id, type));
const reviewed = new Set();
function evidence(id, layout, stem, expected, detail = false) {
  const key = stem;
  const review = reviews[key];
  const receiptPath = join(captures, stem + '.json');
  const imagePath = join(captures, stem + '.jpg');
  const imagePresent = existsSync(imagePath);
  let receipt = null;
  let receiptError;
  if (existsSync(receiptPath)) {
    try { receipt = read(receiptPath); } catch (error) { receiptError = error.message; }
  }
  const [width, height] = layoutSizes[layout];
  const dimensions = imagePresent ? jpegSize(imagePath) : null;
  const multiplier = detail && layout !== 'd' ? 2 : 1;
  const image = dimensions?.[0] === width * multiplier && dimensions?.[1] === height * multiplier
    ? 'captures/' + stem + '.jpg' : null;
  const validReceipt = receipt?.id === id && receipt?.view === layout && receipt.bundle === revision.bundle
    && receipt.width === width && receipt.height === height
    && receipt.position?.length === 3 && receipt.orientation?.length === 4
    && [...receipt.position, ...receipt.orientation, receipt.fov, receipt.hour, receipt.overcast].every(Number.isFinite)
    && receipt.calls > 0;
  const state = !expected ? 'outside run' : !imagePresent ? 'missing image' : !image ? 'invalid image or dimensions' :
    !validReceipt ? 'missing or mismatched camera receipt' : 'captured';
  if (review) {
    const validVerdict = ['acceptable', 'needs work', 'invalid'].includes(review.verdict);
    if (!image || !validVerdict || !review.by?.trim() || !review.note?.trim()) throw Error('Invalid review for ' + stem);
    reviewed.add(key);
  }
  return { id, layout, stem, state, image, dimensions, camera: receipt, receiptError, review: review ?? null };
}

const stillFrames = stills.flatMap(item => (item.views ?? layouts).map(layout => {
  const name = (item.views ?? layouts).length > 1 ? item.id + '-' + layout : item.id;
  return evidence(item.id, layout, name, selected(item.id, 'stills'), item.detail);
}));
const reachableFrames = reachable.flatMap(item => item.views.map(layout => {
  const frame = evidence(item.id, layout, item.id + '-' + layout, selected(item.id, 'reachable/'));
  const route = frame.camera?.route;
  if (!route?.player) return frame;
  const [x, , z] = route.player;
  const goal = route.stop ?? item.stop;
  const stopError = Math.hypot(x - goal[0], z - goal[1]);
  const postKeyupDrift = route.postKeyupDrift ?? null;
  return { ...frame, routeChecks: { requestedStop: goal, finalPosition: route.player, stopError, postKeyupDrift,
    control: stopError <= 2.5 && (postKeyupDrift === null || postKeyupDrift <= 1.5) ? 'at intended stop' : 'drift stress view' } };
}));
const motionFrames = clips.flatMap(item => {
  const views = item.views ?? ['p'];
  return views.flatMap(layout => Array.from({length: 5}, (_, index) => {
    const name = views.length > 1 ? item.id + '-' + layout : item.id;
    return evidence(item.id, layout, name + '-motion-' + (index + 1), selected(item.id, 'clips'));
  }));
});
const prior = read(join(root, 'docs/look/cel-adventure/camera-receipts.json'));
const lockedMappings = read(join(base, mappingsPath));
const targetRoot = existsSync(join(base, targetsPath)) ? base : root;
const targetLock = verifyTargets(targetRoot, lockedMappings);
const cameraTargets = verifyCameraTargets(root, targetLock);
const mappings = lockedMappings.map(mapping => {
  const reference = join(root, mapping.original);
  if (!existsSync(reference)) throw Error('Missing original game reference ' + mapping.original);
  const frames = stillFrames.filter(frame => frame.id === mapping.scene);
  if (frames.length !== 3) throw Error('Approved plate missing a registered layout: ' + mapping.plate);
  return { ...mapping, targetRoot, baselineBuild: prior.build, baselineCamera: prior.frames[mapping.plate] ?? null,
    desktop: frames.find(frame => frame.layout === 'd'), comparison: frames.map(frame => frame.stem),
  };
});
for (const key of Object.keys(reviews)) if (!reviewed.has(key)) throw Error('Unknown review key ' + key);
const all = [...stillFrames, ...motionFrames, ...reachableFrames];
const totals = Object.fromEntries(categories.concat('clips', 'reachable').map(category => {
  const frames = all.filter(frame => frame.id.startsWith(category + '/'));
  return [category, Object.fromEntries(layouts.map(layout => {
    const layoutFrames = frames.filter(frame => frame.layout === layout);
    return [layout, {
      registered: layoutFrames.length,
      captured: layoutFrames.filter(frame => frame.state === 'captured').length,
      reviewed: layoutFrames.filter(frame => frame.review).length,
    }];
  }))];
}));
const modules = productionModules(base);
let auditCameraLock = revision.cameraLock;
if (action === 'audit' && process.env.LOOK_CAMERA_LOCK) {
  const path = 'audit-camera-lock.json';
  const target = join(run, path);
  cpSync(resolve(process.env.LOOK_CAMERA_LOCK), target);
  auditCameraLock = { path, sha256: hashFile(target) };
}
const cameraChecks = auditCameraLock ? verifyCameras(run, auditCameraLock, [...stillFrames, ...reachableFrames]) : null;
const reviewablePoses = new Set(reachableFrames.filter(frame => frame.camera?.cameraClass === 'reachable'
  && frame.camera.route?.grounded && frame.routeChecks.control === 'at intended stop'
  && cameraChecks?.some(camera => camera.stem === frame.stem && camera.pass))
  .map(frame => frame.id + '@' + frame.layout));
const receiptPath = process.env.LOOK_BLIND_RECEIPT;
const poolPath = process.env.LOOK_HELD_OUT_POOL;
const targetHashes = new Map(targetLock.files.map(file => [file.plate, file.sha256]));
const expectedTargets = new Map(cameraTargets.entries.flatMap(({camera, primary, layouts}) =>
  layouts.map(layout => [camera + '@' + layout, targetHashes.get(primary)])));
const blind = receiptPath ? verifyBlindReceipt(dirname(resolve(receiptPath)), read(resolve(receiptPath)), {
  candidateRevision: revision, targetHashes: new Set(targetHashes.values()), expectedTargets, witnessRoot: root,
  reviewablePoses, heldOutPool: poolPath ? readFileSync(resolve(poolPath)) : undefined,
}) : null;
const manifest = { revision, totals, stillFrames, motionFrames, reachableFrames, mappings, cameraTargets, modules,
  eligibility: { cleanCommit: revision.identity === 'clean commit archive',
    cameraLock: !!cameraChecks && cameraChecks.every(check => check.pass), reviewableReachablePoses: [...reviewablePoses] },
  cameraLock: auditCameraLock, cameraChecks, blind,
  missing: all.filter(frame => !['captured', 'outside run'].includes(frame.state)).map(frame => frame.stem),
};
saved(join(run, 'manifest.json'), manifest);
saved(join(run, 'production-modules.json'), modules);
writeSheets(root, run, manifest);
console.log(`${stills.length} registered stills / ${stillFrames.length} layout views, ${clips.length} registered clips / ${motionFrames.length} motion samples, ${reachable.length} reachable controls / ${reachableFrames.length} layout views, ${mappings.length} approved mappings, ${modules.length} production modules`);
console.log(`${all.filter(frame => frame.state === 'captured').length} captured with receipts, ${reviewed.size} manually reviewed, ${manifest.missing.length} requested views missing or invalid`);
if (manifest.missing.length || revision.captureExit !== 0 || cameraChecks?.some(check => !check.pass)) process.exitCode = 1;
if (cameraChecks) console.log(`${cameraChecks.filter(check => check.pass).length}/${cameraChecks.length} locked camera comparisons matched`);
