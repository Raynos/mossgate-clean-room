#!/usr/bin/env node
// Isolate the production game's actual rigs and equipment in a controlled yard lens.
import { createHash, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const [gameDirectory, url, destination] = process.argv.slice(2);
if (!gameDirectory || !url || !destination) throw Error('Usage: roster.mjs <frozen gauntlet run> <game URL> <new output>');
const run = resolve(gameDirectory), output = resolve(destination);
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const identity = read(join(run, 'revision.json'));
const source = join(run, identity.source);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
if (identity.identity !== 'clean commit archive' || digest(readFileSync(join(source, 'dist/assets', identity.bundle))) !== identity.bundleSha256) {
  throw Error('Roster needs the frozen production bundle');
}
const bundleResponse = await fetch(new URL('assets/' + identity.bundle, url + '/'));
if (!bundleResponse.ok || digest(Buffer.from(await bundleResponse.arrayBuffer())) !== identity.bundleSha256) {
  throw Error('Roster URL does not serve the frozen bundle bytes');
}
mkdirSync(output);
const vite = await createServer({ root: source, configFile: false, server: { middlewareMode: true, hmr: false }, logLevel: 'error' });
const { ENEMIES, ELITES, NPCS, WEAPONS } = await vite.ssrLoadModule('/src/data/roster.ts');
await vite.close();

function prepare(includeFolk, weapons) {
  const g = window.__mg, e = g.engine, world = g.world;
  g.frame = () => {};
  e.governor = () => {};
  world.sky.running = false;
  world.sky.tod = 10 / 24;
  world.map.baseWake = 1;
  world.map.dirty = true;
  world.map.update();
  const contents = new Map();
  for (const c of g.zoo?.list ?? []) {
    c.update(1 / 60);
    const { kind, rare, elite } = c.v;
    contents.set(elite ? 'elite/' + elite : (rare ? 'rare/' : 'enemy/') + kind, c.group);
  }
  const player = g.player;
  if (includeFolk) {
    const people = g.systems.find(system => system.people instanceof Map);
    for (const [id, person] of people.people) contents.set('resident/' + id, person.rig.root);
    contents.set('cast/lamplighter', player.rig.root);
    player.teleport(26, world.H.h(26, 136), 136);
    g.travel.updateWild(1 / 60);
    contents.set('mount/wild-boar', g.travel.wild.group);
    contents.set('mount/saddled-boar', g.travel.ensureBoar(true).group);
  }
  const keep = new Set(e.scene.children);
  window.rosterRender = (id, angle) => {
    const part = id.split('/');
    const x = -1, z = 36, ground = world.H.h(x, z);
    let subject = contents.get(id);
    let equipped;
    if (part[0] === 'weapon') {
      const weapon = part[1], category = weapons[weapon].kind;
      g.sim.state.equipped[category] = weapon;
      g.sim.state.weapons[weapon] = 3;
      player.drawn = category;
      player.sheathed = false;
      player.syncWeapons(true);
      player.teleport(x, ground, z, 0);
      player.finish(1 / 60, false);
      subject = player.rig.root;
      const model = category === 'ranged' ? player.weaponR : player.weaponM;
      equipped = category === 'ranged' ? model.off ?? model.group : model.group;
    }
    subject.visible = true;
    subject.rotation.y = 0;
    subject.position.set(x, ground, z);
    subject.updateMatrixWorld(true);
    let bounds;
    subject.traverse(mesh => {
      if (!bounds && mesh.isMesh) {
        mesh.geometry.computeBoundingBox();
        bounds = new mesh.geometry.boundingBox.constructor();
      }
    });
    if (!bounds) throw Error('No mesh for ' + id);
    bounds.setFromObject(subject, true);
    const attachment = equipped && {
      socket: equipped.parent.name,
      bone: player.rig.bones.indexOf(equipped.parent),
      localPosition: equipped.position.toArray(),
      lowestVertexAboveGround: new bounds.constructor().setFromObject(equipped, true).min.y - ground,
    };
    const center = bounds.getCenter(e.camera.position.clone());
    const extents = bounds.getSize(e.camera.position.clone());
    const yaw = angle * Math.PI / 180;
    const distance = Math.max(extents.x, extents.y, extents.z) * 1.9;
    e.camera.position.set(center.x + Math.sin(yaw) * distance, center.y + extents.y * 0.13, center.z + Math.cos(yaw) * distance);
    e.camera.lookAt(center);
    e.camera.fov = 38;
    e.camera.updateProjectionMatrix();
    e.camera.updateMatrixWorld(true);
    for (const object of contents.values()) object.visible = object === subject;
    subject.visible = true;
    // Keep the actual surface and sunlight. Hide NPCs and wildlife that would
    // otherwise enter the neutral staging area from the everyday population.
    for (const child of e.scene.children) {
      if (!keep.has(child)) continue;
      if (child !== subject && (child.isGroup || child.isMesh) &&
        !world.surfaceGroups.includes(child) && child !== world.sky.mesh) child.visible = false;
    }
    world.update(1 / 60, e.camera, subject.position);
    world.endLights();
    e.render(1 / 60);
    return { image: e.renderer.domElement.toDataURL('image/jpeg', 0.90).split(',')[1],
      position: e.camera.position.toArray(), orientation: e.camera.quaternion.toArray(), fov: e.camera.fov,
      extents: extents.toArray(), attachment, draws: e.renderer.info.render.calls };
  };
  return [...contents.keys(), ...(includeFolk ? Object.keys(weapons).map(id => 'weapon/' + id) : [])];
}

const initial = [
  'cast/lamplighter', 'mount/wild-boar', 'mount/saddled-boar',
  ...Object.keys(WEAPONS).map(id => 'weapon/' + id), ...Object.keys(NPCS).map(id => 'resident/' + id),
];
const expected = new Set([...initial,
  ...Object.keys(ENEMIES).flatMap(id => ['enemy/' + id, 'rare/' + id]), ...Object.keys(ELITES).map(id => 'elite/' + id)]);
const session = 'mossgate-roster-' + randomUUID();
const receipts = {};
let page;
try {
  page = await connect(await browserUrlAsync(session));
  await page.viewport(640, 640, 1);
  for (let row = 0; row <= 7; row++) {
    const address = new URL(url + '/');
    address.searchParams.set('title', '0');
    address.searchParams.set('look', 'cel');
    if (row) address.searchParams.set('zoo', row);
    await page.open(address.href);
    await page.eval(`new Promise(resolve=>{const id=setInterval(()=>{if(window.__mg?.time>.35 ${row ? '&& window.__mg.zoo' : ''}){clearInterval(id);resolve(true)}},100)})`, 60000);
    const bundle = await page.eval('new URL(document.querySelector(\'script[type="module"][src]\').src).pathname.split("/").pop()');
    if (bundle !== identity.bundle) throw Error('Roster URL does not serve the frozen bundle');
    const ids = await page.eval('(' + prepare + ')(' + (row === 0) + ', ' + JSON.stringify(WEAPONS) + ')');
    for (const id of ids) {
      if (receipts[id]) throw Error('Duplicate roster model ' + id);
      const category = id.split('/')[0];
      mkdirSync(join(output, category), { recursive: true });
      receipts[id] = [];
      for (const angle of [0, 90, 180]) {
        const { image, ...state } = await page.eval(`rosterRender(${JSON.stringify(id)}, ${angle})`, 60000);
        const pixels = Buffer.from(image, 'base64');
        const file = id + '-' + angle + '.jpg';
        writeFileSync(join(output, file), pixels);
        receipts[id].push({ id, angle, file, imageSha256: digest(pixels), ...state });
      }
    }
    console.log('Roster row ' + row + ': ' + ids.length + ' models in three views');
  }
} finally {
  page?.close();
  await closeSession(session);
}
const missing = [...expected].filter(id => !receipts[id]);
const unexpected = Object.keys(receipts).filter(id => !expected.has(id));
const font = existsSync('/System/Library/Fonts/Helvetica.ttc') ? '/System/Library/Fonts/Helvetica.ttc' : 'DejaVu-Sans';
for (const category of new Set(Object.keys(receipts).map(id => id.split('/')[0]))) {
  const rows = Object.entries(receipts).filter(([id]) => id.startsWith(category + '/'));
  for (let i = 0; i < rows.length; i += 6) {
    const inputs = rows.slice(i, i + 6).flatMap(([, views]) => views.flatMap(view => [
      '-label', view.id.split('/')[1] + ' · ' + view.angle + '°', join(output, view.file),
    ]));
    execFileSync('magick', ['montage', '-font', font, '-pointsize', '13', '-fill', '#e6ebf4', '-background', '#1c2028',
      ...inputs, '-tile', '3x', '-geometry', '200x200+7+7', '-quality', '86', join(output, `${category}-${Math.floor(i / 6) + 1}.jpg`)]);
  }
}
writeFileSync(join(output, 'roster.json'), JSON.stringify({ revision: identity.head, bundle: identity.bundle,
  bundleSha256: identity.bundleSha256, expected: expected.size, captured: Object.keys(receipts).length, missing, unexpected,
  pose: 'isolated studio diagnostic in live renderer', receipts }, null, 2) + '\n');
console.log(Object.keys(receipts).length + '/' + expected.size + ' models in three views, ' + missing.length + ' missing.');
if (missing.length || unexpected.length) process.exitCode = 1;
