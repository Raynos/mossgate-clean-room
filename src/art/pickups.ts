// Things you find in the hills: mossy coffers and barrow caskets with lids on
// hinges, bottled dewdrops, glowstones and songstones. Every shape is built
// once and shared; each placed copy is a handful of meshes over the same
// geometry. Models face +z with their base on y = 0.
import * as THREE from 'three';
import { castShadow } from '../render/engine';
import { glow, outlineMaterial, toon } from '../render/toon';
import { Geo } from './geo';
import { C } from './kit';

export type ChestTier = 'coffer' | 'barrow';

const BRONZE = 0xc8913e, BRONZE_DARK = 0x8a5a2a, VERDIGRIS = 0x5f9e86;
const WOOD = 0x7a5636, WOOD_DARK = 0x4a3220, INSIDE = 0x231812;
const GOLD = 0xf0c050, GOLD_DARK = 0xb5862a;

// ---------------------------------------------------------------- materials (made once, never cloned)
let _m: { wood: THREE.Material; stone: THREE.Material; drop: THREE.Material; crystal: THREE.Material; glowM: THREE.Material; ink: THREE.Material } | null = null;
function mats() {
  _m ??= {
    wood: toon({ vertexColors: true, mottle: 0.3, rim: 0.2 }),
    stone: toon({ vertexColors: true, moss: 0.55, mossColor: 0x5a8a3c, mottle: 0.4, rim: 0.12 }),
    drop: toon({ vertexColors: true, rim: 1.1, emissive: 0.35 }),
    crystal: toon({ vertexColors: true, flat: true, rim: 0.6 }),
    glowM: glow(0xffffff, 2.2, { vertexColors: true }),
    ink: outlineMaterial(0x2b2118, 0.011, true),
  };
  return _m;
}

const _mx = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1): THREE.Matrix4 =>
  _mx.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz)).clone();

/** A half cylinder lying along X with its round side up (a chest lid), centred on (0, 0, 0). */
function halfBarrel(r: number, len: number, seg = 12): THREE.BufferGeometry {
  return new THREE.CylinderGeometry(r, r, len, seg, 1, false, Math.PI, Math.PI);
}

/** One placed part: the mesh, and its ink line if it has one. */
function part(geo: THREE.BufferGeometry, mat: THREE.Material, ink = true, shadow = true): THREE.Object3D {
  const m = new THREE.Mesh(geo, mat);
  if (shadow) castShadow(m);
  if (!ink) return m;
  const g = new THREE.Group();
  g.add(m, new THREE.Mesh(geo, mats().ink));
  return g;
}

// ================================================================ chests
interface ChestGeo { body: THREE.BufferGeometry; lid: THREE.BufferGeometry; treasure: THREE.BufferGeometry; w: number; h: number; d: number; stone: boolean }
const chestGeo: Partial<Record<ChestTier, ChestGeo>> = {};

function cofferGeo(): ChestGeo {
  const W = 0.9, H = 0.46, D = 0.58, R = D / 2 + 0.02;
  const g = new Geo();
  // a plank box on a rail, iron at the corners, a brass lock, moss in the seams
  g.box(W + 0.06, 0.07, D + 0.06, [0, 0.035, 0], { color: C.timber, colorTop: WOOD_DARK });
  g.box(W, H - 0.05, D, [0, 0.05 + (H - 0.05) / 2, 0], { color: WOOD, colorTop: C.plankLight, speckle: 0.07, seed: 3 });
  for (const y of [0.2, 0.33]) g.box(W + 0.006, 0.014, D + 0.006, [0, y, 0], { color: WOOD_DARK });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.box(0.075, H - 0.02, 0.075, [sx * W / 2, 0.02 + (H - 0.02) / 2, sz * D / 2], { color: C.iron, colorTop: 0x5c6068 });
  for (const sx of [-1, 1]) {
    g.box(0.07, H - 0.03, D + 0.028, [sx * 0.27, 0.03 + (H - 0.03) / 2, 0], { color: C.iron, colorTop: 0x5c6068 });
    for (const y of [0.13, 0.3]) for (const sz of [-1, 1]) g.ico(0.017, 0, [sx * 0.27, y, sz * (D / 2 + 0.016)], { color: C.brass });
  }
  // A broad key escutcheon cut to an acorn silhouette, with its bronze cup facing the player.
  g.loft([[H - 0.254, 0.018, 0.014, 0, D / 2 + 0.016], [H - 0.218, 0.063, 0.022, 0, D / 2 + 0.016],
    [H - 0.115, 0.093, 0.023, 0, D / 2 + 0.016], [H - 0.067, 0.067, 0.021, 0, D / 2 + 0.016]], 9,
    { color: GOLD_DARK, colorTop: C.brass });
  g.loft([[H - 0.126, 0.105, 0.023, 0, D / 2 + 0.018], [H - 0.091, 0.108, 0.026, 0, D / 2 + 0.018],
    [H - 0.057, 0.071, 0.022, 0, D / 2 + 0.018]], 9, { color: BRONZE_DARK, colorTop: BRONZE });
  g.box(0.028, 0.06, 0.012, [0, H - 0.17, D / 2 + 0.042], { color: 0x1c1612 });
  g.ico(0.019, 0, [0, H - 0.136, D / 2 + 0.042], { color: 0x1c1612 });
  g.box(W - 0.08, 0.012, D - 0.08, [0, H - 0.008, 0], { color: INSIDE });
  // moss creeping up from the ground at two corners, and a toadstool
  g.ico(0.1, 1, [W / 2 - 0.04, 0.05, D / 2 - 0.02, 0, 0, 0, 1.5, 0.55, 1.2], { color: C.turf, colorTop: C.turfLight, lumpy: 0.03, seed: 5 });
  g.ico(0.08, 1, [-W / 2 + 0.03, 0.04, -D / 2 + 0.05, 0, 0, 0, 1.3, 0.5, 1.4], { color: C.turf, colorTop: C.turfLight, lumpy: 0.03, seed: 6 });
  g.cyl(0.012, 0.016, 0.07, 5, [W / 2 + 0.06, 0.02, D / 2 - 0.12], { color: 0xf2ead8 });
  g.sphere(0.035, [W / 2 + 0.06, 0.09, D / 2 - 0.12, 0, 0, 0, 1, 0.6, 1], { color: 0xc9493a, colorTop: 0xe0604a }, 7, 4);

  // the lid, built round its hinge: the back top edge of the box
  const l = new Geo();
  l.add(halfBarrel(R, W + 0.02), { color: WOOD, colorTop: C.plankLight, speckle: 0.06, seed: 4 }, at(0, 0, D / 2, 0, 0, -Math.PI / 2, 0.8, 1, 1));
  l.box(W, 0.016, D, [0, 0.001, D / 2], { color: 0x3a2a1c });
  for (const sx of [-1, 1]) l.add(halfBarrel(R + 0.012, 0.07), { color: C.iron, colorTop: 0x6a6e76 }, at(sx * 0.27, 0, D / 2, 0, 0, -Math.PI / 2, 0.8, 1, 1));
  for (const sx of [-1, 1]) l.add(halfBarrel(R + 0.01, 0.075), { color: C.iron, colorTop: 0x6a6e76 }, at(sx * (W / 2 - 0.02), 0, D / 2, 0, 0, -Math.PI / 2, 0.8, 1, 1));
  l.box(0.1, 0.15, 0.026, [0, -0.07, D / 2 + R - 0.005], { color: GOLD_DARK, colorTop: C.brass });
  l.ico(0.022, 0, [0, -0.11, D / 2 + R + 0.012], { color: C.brass });
  l.ico(0.11, 1, [-0.18, R * 0.8 - 0.04, D / 2 - 0.02, 0, 0, 0, 1.6, 0.45, 1.2], { color: C.turf, colorTop: C.turfLight, lumpy: 0.035, seed: 7 });
  l.ico(0.07, 1, [0.1, R * 0.8 - 0.03, D / 2 + 0.08, 0, 0, 0, 1.4, 0.45, 1.2], { color: C.turf, colorTop: 0xb6d660, lumpy: 0.03, seed: 8 });
  l.ico(0.022, 0, [-0.22, R * 0.8 + 0.02, D / 2], { color: 0xffffff });
  l.ico(0.016, 0, [-0.15, R * 0.8 + 0.03, D / 2 + 0.05], { color: 0xffd93b });

  // what waits inside: a heap of brass acorns, glinting
  const t = new Geo();
  t.sphere(0.3, [0, H - 0.02, 0, 0, 0, 0, 1.25, 0.25, 0.75], { color: GOLD_DARK, colorTop: GOLD, glow: 0.35 }, 10, 5);
  const nuts: [number, number, number][] = [[-0.2, 0.05, 0.08], [0.05, 0.07, -0.04], [0.22, 0.04, 0.1], [-0.05, 0.06, 0.15], [0.15, 0.05, -0.12], [-0.25, 0.03, -0.12]];
  for (const [x, y, z] of nuts) {
    t.sphere(0.04, [x, H + y, z, 0, 0, 0, 1, 1.2, 1], { color: GOLD_DARK, colorTop: GOLD, glow: 0.5 }, 7, 5);
    t.sphere(0.042, [x, H + y + 0.035, z, 0, 0, 0, 1, 0.55, 1], { color: 0x8a5a2a, colorTop: 0xb07a3a }, 7, 4);
  }
  return { body: g.build({ smooth: true }), lid: l.build({ smooth: true }), treasure: t.build(), w: W, h: H, d: D, stone: false };
}

function barrowGeo(): ChestGeo {
  const W = 1.12, H = 0.58, D = 0.7;
  const g = new Geo();
  // a stone casket on a plinth, bound in old bronze gone green, a spiral on its face
  g.box(W + 0.16, 0.11, D + 0.16, [0, 0.055, 0], { color: C.stoneDark, colorTop: C.stone, lumpy: 0.012, seed: 11 });
  g.box(W, H - 0.1, D, [0, 0.1 + (H - 0.1) / 2, 0], { color: C.stoneDark, colorTop: C.stoneLight, lumpy: 0.01, speckle: 0.06, seed: 12 });
  g.box(W + 0.035, 0.065, D + 0.035, [0, H - 0.05, 0], { color: VERDIGRIS, colorTop: BRONZE });
  g.box(W + 0.035, 0.05, D + 0.035, [0, 0.15, 0], { color: BRONZE_DARK, colorTop: VERDIGRIS });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.box(0.065, H - 0.13, 0.065, [sx * W / 2, 0.12 + (H - 0.13) / 2, sz * D / 2], { color: BRONZE_DARK, colorTop: BRONZE });
  const spiral = (cx: number, cy: number, z: number, turns: number, grow: number, side: number) => {
    let px = cx, py = cy;
    for (let a = 0.35; a <= turns * Math.PI * 2; a += 0.32) {
      const r = 0.012 + grow * a;
      const x = cx + Math.cos(a) * r * side, y = cy + Math.sin(a) * r;
      if (side === 0) continue;
      g.limb(px, py, z, x, y, z, 0.013, 0.013, 4, { color: BRONZE, colorTop: 0xe8b860 });
      px = x; py = y;
    }
  };
  spiral(-0.11, 0.35, D / 2 + 0.01, 1.55, 0.016, 1);
  spiral(0.11, 0.35, D / 2 + 0.01, 1.55, 0.016, -1);
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) g.ico(0.03, 0, [sx * (W / 2 + 0.01), 0.3 + Math.sin(i * 2.09) * 0.07, Math.cos(i * 2.09) * 0.07], { color: BRONZE, colorTop: 0xe8b860 });
  g.box(W - 0.12, 0.012, D - 0.12, [0, H - 0.008, 0], { color: 0x1c1a18 });
  g.ico(0.12, 1, [W / 2 + 0.02, 0.08, -D / 2 + 0.04, 0, 0, 0, 1.6, 0.5, 1.4], { color: C.turf, colorTop: C.turfLight, lumpy: 0.035, seed: 13 });
  g.ico(0.09, 1, [-W / 2 - 0.04, 0.07, D / 2 - 0.08, 0, 0, 0, 1.4, 0.5, 1.6], { color: C.turf, colorTop: C.turfLight, lumpy: 0.03, seed: 14 });

  // the lid: a pitched stone slab, hinged at the back
  const l = new Geo();
  l.box(W + 0.07, 0.1, D + 0.07, [0, 0.05, D / 2], { color: C.stoneDark, colorTop: C.stone, lumpy: 0.01, seed: 15 });
  l.add(new THREE.CylinderGeometry(0.33, 0.33, W - 0.06, 3, 1, false, -Math.PI / 2), { color: C.stone, colorTop: C.stoneLight, flat: true, lumpy: 0.008, seed: 16 }, at(0, 0.115, D / 2, 0, 0, -Math.PI / 2, 0.42, 1, 1));
  l.box(W + 0.09, 0.04, 0.03, [0, 0.05, D + 0.04], { color: BRONZE_DARK, colorTop: BRONZE });
  for (const sx of [-1, 1]) { l.ico(0.045, 1, [sx * (W / 2 - 0.02), 0.17, D / 2], { color: BRONZE, colorTop: 0xe8b860 }); l.box(0.03, 0.04, D + 0.09, [sx * (W / 2 + 0.035), 0.05, D / 2], { color: BRONZE_DARK, colorTop: BRONZE }); }
  l.box(W - 0.02, 0.014, D - 0.02, [0, 0.002, D / 2], { color: 0x2a2826 });

  // inside: gold, a bronze torc and two gems
  const t = new Geo();
  t.sphere(0.36, [0, H - 0.03, 0, 0, 0, 0, 1.3, 0.24, 0.75], { color: GOLD_DARK, colorTop: GOLD, glow: 0.4 }, 10, 5);
  t.add(new THREE.TorusGeometry(0.13, 0.025, 6, 14, Math.PI * 1.7), { color: BRONZE, colorTop: 0xffd27a, glow: 0.4 }, at(0.12, H + 0.035, 0.02, -1.3, 0.3, 0));
  t.ico(0.05, 0, [-0.22, H + 0.04, 0.08], { color: 0xd8344a, glow: 1.2, flat: true });
  t.ico(0.045, 0, [-0.08, H + 0.045, -0.12], { color: 0x3fd0c8, glow: 1.2, flat: true });
  return { body: g.build({ smooth: true }), lid: l.build({ smooth: true }), treasure: t.build(), w: W, h: H, d: D, stone: true };
}

export interface ChestView {
  root: THREE.Group;
  /** pivot at the hinge: rotate x negative to open */
  lid: THREE.Group;
  treasure: THREE.Object3D;
  w: number; h: number; d: number;
}

export function buildChest(tier: ChestTier): ChestView {
  const cg = (chestGeo[tier] ??= tier === 'coffer' ? cofferGeo() : barrowGeo());
  const m = mats(), mat = cg.stone ? m.stone : m.wood;
  const root = new THREE.Group();
  root.add(part(cg.body, mat));
  const lid = new THREE.Group();
  lid.position.set(0, cg.h, -cg.d / 2);
  lid.add(part(cg.lid, mat));
  root.add(lid);
  const treasure = part(cg.treasure, m.wood, false, false);
  root.add(treasure);
  root.name = `chest_${tier}`;
  return { root, lid, treasure, w: cg.w, h: cg.h, d: cg.d };
}

/** How far a lid opens (radians, negative x). */
export const LID_OPEN = -1.95;

// ================================================================ collectibles
export interface PickupView {
  root: THREE.Group;
  /** the part that turns slowly */
  spin: THREE.Group;
  /** the part that goes when it is taken (hidden or shrunk) */
  take: THREE.Object3D;
  /** world-height of the glowing heart above the root, for sparkles */
  heart: number;
}

let _dew: { body: THREE.BufferGeometry; shine: THREE.BufferGeometry } | null = null;
export function buildDewdrop(): PickupView {
  _dew ??= (() => {
    const b = new Geo();
    // fat at the bottom, drawn to a soft point, the colour of a cold pond
    b.lathe([[0, -0.19], [0.09, -0.175], [0.155, -0.12], [0.18, -0.04], [0.17, 0.04], [0.13, 0.12], [0.075, 0.2], [0.03, 0.26], [0, 0.29]], 14, [0, 0, 0], { color: 0x2fb2bc, colorTop: 0xc8fff8 });
    const s = new Geo();
    s.sphere(0.04, [-0.07, 0.06, 0.15, 0, 0, -0.5, 0.75, 1.6, 0.4], { color: 0xffffff }, 8, 5);
    s.ico(0.018, 0, [0.075, -0.08, 0.16], { color: 0xffffff });
    return { body: b.build({ smooth: true }), shine: s.build() };
  })();
  const m = mats();
  const root = new THREE.Group(), spin = new THREE.Group(), take = new THREE.Group();
  spin.add(part(_dew.body, m.drop, true, true));
  // the catch-light stays put while the drop turns, so it always reads as light on glass
  take.add(spin, part(_dew.shine, m.glowM, false, false));
  root.add(take);
  return { root, spin, take, heart: 0 };
}

let _glowst: { base: THREE.BufferGeometry; crystal: THREE.BufferGeometry } | null = null;
export function buildGlowstone(): PickupView {
  _glowst ??= (() => {
    const b = new Geo();
    b.ico(0.27, 1, [0, 0.06, 0, 0, 0.4, 0, 1.3, 0.62, 1.1], { color: C.stoneDark, colorTop: C.stoneLight, lumpy: 0.05, flat: true, seed: 21 });
    b.ico(0.12, 0, [0.26, 0.02, 0.12, 0.3, 0, 0, 1, 0.7, 1], { color: C.stoneDark, colorTop: C.stone, lumpy: 0.03, flat: true, seed: 22 });
    b.ico(0.08, 0, [-0.22, 0.01, -0.16], { color: C.stoneDark, colorTop: C.stone, flat: true, seed: 23 });
    const c = new Geo();
    // a cluster of amber crystals, faceted, lit from within
    const shard = (x: number, z: number, h: number, r: number, rx: number, rz: number) => {
      c.cyl(r, r * 0.92, h, 6, [x, 0.15, z, rx, 0.3, rz], { color: 0xd8701a, colorTop: 0xffb84a, glow: 0.7, flat: true });
      // the tip sits on the prism's top face, carried by the same tilt
      const tip = new THREE.Vector3(0, h, 0).applyEuler(new THREE.Euler(rx, 0.3, rz, 'YXZ'));
      c.cone(r, r * 1.6, 6, [x + tip.x, 0.15 + tip.y, z + tip.z, rx, 0.3, rz], { color: 0xffb84a, colorTop: 0xfff0b0, glow: 1.1, flat: true });
    };
    shard(0, 0, 0.3, 0.075, 0.05, 0.06);
    shard(0.1, 0.06, 0.16, 0.05, 0.3, -0.55);
    shard(-0.1, 0.04, 0.2, 0.055, 0.25, 0.5);
    shard(0.01, -0.1, 0.13, 0.04, -0.6, 0.1);
    return { base: b.build({ smooth: true }), crystal: c.build({ smooth: true }) };
  })();
  const m = mats();
  const root = new THREE.Group(), spin = new THREE.Group();
  root.add(part(_glowst.base, m.stone));
  spin.add(part(_glowst.crystal, m.crystal, true, true));
  root.add(spin);
  return { root, spin, take: spin, heart: 0.36 };
}

let _song: { stone: THREE.BufferGeometry; rune: THREE.BufferGeometry } | null = null;
export function buildSongstone(): PickupView {
  _song ??= (() => {
    const s = new Geo();
    // a little standing stone, a flat face turned to the front, with a note cut into it
    s.cyl(0.15, 0.24, 1.0, 6, [0, -0.08, 0, 0, Math.PI / 6, 0], { color: C.stoneDark, colorTop: C.stoneLight, lumpy: 0.018, flat: true, speckle: 0.05, seed: 31 });
    s.ico(0.13, 0, [0.22, 0.0, 0.1], { color: C.stoneDark, colorTop: C.stone, flat: true, seed: 32 });
    s.ico(0.09, 0, [-0.2, 0.0, 0.14], { color: C.stoneDark, colorTop: C.stone, flat: true, seed: 33 });
    s.ico(0.11, 1, [-0.12, 0.03, -0.18, 0, 0, 0, 1.6, 0.5, 1.3], { color: C.turf, colorTop: C.turfLight, lumpy: 0.03, seed: 34 });
    const note = (g: Geo, z: number, color: number) => {
      const o = { color };
      g.sphere(0.034, [-0.024, 0.455, z, 0, 0, 0.45, 1.35, 0.95, 0.3], o, 8, 5);
      g.box(0.016, 0.135, 0.016, [0.019, 0.525, z], o);
      g.box(0.055, 0.016, 0.016, [0.043, 0.585, z, 0, 0, -0.55], o);
      g.add(new THREE.TorusGeometry(0.088, 0.007, 4, 20), o, at(0, 0.51, z));
    };
    // the cut (always there) ...
    const face = (y: number) => (0.24 - 0.09 * ((y + 0.08) / 1.0)) * Math.cos(Math.PI / 6);
    note(s, face(0.5) + 0.02, 0x3a3e44);
    // ... and the song in it, which goes out once it is heard
    const r = new Geo();
    note(r, face(0.5) + 0.028, 0x9ff5ff);
    return { stone: s.build({ smooth: true }), rune: r.build() };
  })();
  const m = mats();
  const root = new THREE.Group(), spin = new THREE.Group();
  root.add(part(_song.stone, m.stone));
  const rune = part(_song.rune, m.glowM, false, false);
  spin.add(rune);
  root.add(spin);
  return { root, spin, take: rune, heart: 0.5 };
}
