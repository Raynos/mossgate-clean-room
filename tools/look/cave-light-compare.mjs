#!/usr/bin/env node
// Pair captured evidence with its exact predecessor without assigning visual verdicts.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const [previous, current, destination] = process.argv.slice(2);
if (!previous || !current || !destination) {
  throw Error('Usage: cave-light-compare.mjs <prior control run> <candidate control run> <new output>');
}
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const prior = read(join(previous, 'manifest.json'));
const candidate = read(join(current, 'manifest.json'));
if (prior.registrySha256 !== candidate.registrySha256 || prior.bundleSha256 === candidate.bundleSha256) {
  throw Error('The comparison requires the same control registry and different frozen game bundles');
}
const output = resolve(destination);
const projects = [previous, current].map(resolveDir => resolve(resolveDir));
const runs = [prior, candidate];

function row(name, paths, digests, cameras, fields) {
  const images = paths.map((path, index) => {
    const absolute = join(projects[index], path);
    if (hash(absolute) !== digests[index]) throw Error('Screenshot hash mismatch for ' + absolute);
    return { path: relative(output, absolute), sha256: digests[index] };
  });
  return {
    name, images,
    cameraMatched: fields.every(field => JSON.stringify(cameras[0][field]) === JSON.stringify(cameras[1][field])),
    cameras,
  };
}

const poses = ['position', 'orientation', 'fov', 'width', 'height', 'hour'];
const fixed = prior.fixed.map(control => {
  const name = control.control.name;
  const partner = candidate.fixed.find(item => item.control.name === name);
  if (!partner) throw Error('Candidate fixed observation missing for ' + name);
  const path = 'fixed/' + name + '.png';
  return row(name, [path, path], [control.imageSha256, partner.imageSha256], [control, partner],
    [...poses, 'enclosed', 'shadows', 'aperture', 'control']);
});
const named = prior.media.images.map(image => {
  const partner = candidate.media.images.find(item => item.path === image.path);
  if (!partner) throw Error('Candidate named observation missing for ' + image.path);
  const path = 'media/' + image.path;
  const cameras = projects.map(project => read(join(project, path.replace(/\.jpg$/, '.json'))));
  return row(image.path.slice(0, -4), [path, path], [image.sha256, partner.sha256], cameras,
    [...poses, 'cameraClass', 'underground', 'overcast', 'hud', 'story', 'tier', 'scale']);
});
if (fixed.length !== candidate.fixed.length || named.length !== candidate.media.images.length) {
  throw Error('Extra candidate observations were not registered by the predecessor');
}
const builds = runs.map(({ revision, bundle, bundleSha256 }) => ({ revision, bundle, bundleSha256 }));
const escaped = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const gallery = [...fixed, ...named].map(item => '<section><h2>' + escaped(item.name) + '</h2><p>' +
  (item.cameraMatched ? 'Matching camera and scene state' : 'Camera or scene state differs. Review the receipts.') +
  '</p><div>' + item.images.map((image, index) => '<figure><a href="' + escaped(image.path) +
    '"><img loading="lazy" src="' + escaped(image.path) + '" alt="' + escaped(item.name) +
    '"></a><figcaption>' + builds[index].revision.slice(0, 7) + '</figcaption></figure>').join('') + '</div></section>').join('\n');

mkdirSync(output);
writeFileSync(join(output, 'comparison.json'), JSON.stringify({ builds, registrySha256: prior.registrySha256, fixed, named }, null, 2) + '\n');
writeFileSync(join(output, 'index.html'), '<!doctype html><meta charset="utf-8"><title>Cave lighting controls</title>' +
  '<style>body{max-width:1260px;margin:auto;padding:2rem;background:#161917;color:#f2f4ef;font:16px system-ui} ' +
  'section>div{display:grid;grid-template-columns:1fr 1fr;gap:1rem} figure{margin:0} img{max-width:100%;max-height:75vh;width:auto;display:block} a{color:inherit}</style>' +
  '<h1>Cave lighting controls</h1>' + gallery);
console.log(JSON.stringify({ fixed: fixed.length, named: named.length,
  cameraMismatches: [...fixed, ...named].filter(item => !item.cameraMatched).map(item => item.name) }));
