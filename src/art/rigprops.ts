// Little models for the rides and the courses: a barrel to ride the millrace,
// a quarry bucket, a reed raft, the rope-lift trolley, hanging roots, start
// posts, archery targets on their slides, and the gate ring. Kit style: toon
// vertex colours with a soft ink line. Every model sits on its own origin,
// facing +z.
import * as THREE from 'three';
import { castShadow } from '../render/engine';
import { outlineMaterial, toon } from '../render/toon';
import { Geo } from './geo';
import { C } from './kit';

let _m: { body: THREE.Material; ink: THREE.Material } | null = null;
function mats() {
  if (!_m) _m = { body: toon({ vertexColors: true, rim: 0.3, mottle: 0.25 }), ink: outlineMaterial(0x2b2118, 0.012, true) };
  return _m;
}

/** A model: the toon body and its ink hull, sharing one geometry. */
export function inked(geo: THREE.BufferGeometry, shadow = true): THREE.Group {
  const g = new THREE.Group(), m = mats();
  const body = new THREE.Mesh(geo, m.body);
  g.add(shadow ? castShadow(body) : body, new THREE.Mesh(geo, m.ink));
  return g;
}

const ROOT = 0x5e4129, ROOT_TOP = 0x8a6440, REED = 0xb9a25a, REED_TOP = 0xd8c27a, STRAW = 0xe2c46a, STRAW_DARK = 0xc19a44;

// ---------------------------------------------------------------- rides
/** An open-topped barrel to sit in (outer radius ~0.56 m, 1 m tall). The rider sits on its floor. */
export function buildRideBarrel(): THREE.Group {
  const g = new Geo();
  const wall: [number, number][] = [[0.43, 0], [0.52, 0.22], [0.56, 0.5], [0.53, 0.8], [0.47, 1.0]];
  g.lathe(wall, 12, [0, 0, 0], { color: C.plank, colorTop: C.plankLight, flat: true, speckle: 0.12, seed: 3 });
  // the inside: the same wall a stave thinner, wound the other way so it faces in
  g.lathe(wall.map(([r, y]) => [r - 0.05, y] as [number, number]).reverse(), 12, [0, 0, 0], { color: 0x5e4630, colorTop: C.timberLight, flat: true });
  g.cyl(0.47, 0.5, 0.04, 12, [0, 0.98, 0], { color: C.plankLight }, true);
  g.cyl(0.43, 0.43, 0.06, 12, [0, 0.02, 0], { color: 0x4a3626 });
  for (const [y, r] of [[0.16, 0.525], [0.82, 0.535]] as const) g.cyl(r, r, 0.07, 12, [0, y, 0], { color: C.iron, colorTop: 0x5a5e66 }, true);
  // the bung, and a pennant so you can see yourself bobbing down the race
  g.cyl(0.05, 0.05, 0.05, 6, [0, 0.5, 0.56, Math.PI / 2, 0, 0], { color: 0x3a2a1c });
  g.limb(-0.4, 0.9, -0.25, -0.46, 1.75, -0.3, 0.018, 0.015, 4, { color: C.timber });
  g.cone(0.13, 0.42, 3, [-0.46, 1.62, -0.3, 0, 0, -Math.PI / 2, 1, 1, 0.12], { color: C.cloth, colorTop: 0xe8705a });
  return inked(g.build({ smooth: true }));
}

/** A quarry bucket with its bail; you stand in it holding the rope. Rim at 0.85 m. */
export function buildBucket(): THREE.Group {
  const g = new Geo();
  const wall: [number, number][] = [[0.5, 0], [0.56, 0.3], [0.62, 0.6], [0.66, 0.85]];
  g.lathe(wall, 10, [0, 0, 0], { color: 0x6e5236, colorTop: C.plank, flat: true, speckle: 0.15, seed: 5 });
  g.lathe(wall.map(([r, y]) => [r - 0.05, y] as [number, number]).reverse(), 10, [0, 0, 0], { color: 0x3e2e20, colorTop: 0x5e4630, flat: true });
  g.cyl(0.5, 0.5, 0.06, 10, [0, 0, 0], { color: 0x3e2e20 });
  for (const [y, r] of [[0.08, 0.515], [0.45, 0.6], [0.78, 0.665]] as const) g.cyl(r, r, 0.08, 10, [0, y, 0], { color: C.iron, colorTop: 0x5a5e66 }, true);
  // the bail: lugs on two sides and an iron hoop up to the rope's hook
  for (const s of [-1, 1]) g.box(0.08, 0.14, 0.1, [s * 0.66, 0.72, 0], { color: C.iron });
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI, a1 = ((i + 1) / n) * Math.PI;
    g.limb(-Math.cos(a0) * 0.68, 0.74 + Math.sin(a0) * 0.75, 0, -Math.cos(a1) * 0.68, 0.74 + Math.sin(a1) * 0.75, 0, 0.022, 0.022, 4, { color: 0x45484f });
  }
  // a lump of quarry stone ballast in one side
  g.ico(0.16, 0, [0.28, 0.12, -0.24], { color: C.stoneDark, colorTop: C.stone, flat: true });
  return inked(g.build({ smooth: true }));
}

/** A rope from (0,0,0) up to (0,1,0): scale y to the length you need. */
export function buildRope(radius = 0.028): THREE.Mesh {
  const g = new Geo();
  g.cyl(radius, radius, 1, 5, [0, 0, 0], { color: C.rope, colorTop: 0xd3b985 }, true);
  const mesh = new THREE.Mesh(g.build(), mats().body);
  mesh.frustumCulled = false;
  return castShadow(mesh);
}

/** A reed raft, 2.8 m long, deck at 0.2 m. Bundles of reed, lashed, with a curled prow. */
export function buildRaft(): THREE.Group {
  const g = new Geo();
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.19, len = 1.35 - Math.abs(i) * 0.06;
    g.limb(x, 0.1, -len, x, 0.1, len, 0.1, 0.1, 6, { color: REED, colorTop: REED_TOP, speckle: 0.15, seed: 10 + i });
    // ends taper and the bow curls up
    g.limb(x, 0.1, len, x, 0.28 + (3 - Math.abs(i)) * 0.05, len + 0.4, 0.1, 0.03, 5, { color: REED_TOP });
    g.limb(x, 0.1, -len, x, 0.16, -len - 0.25, 0.1, 0.04, 5, { color: REED });
  }
  for (const z of [-0.85, 0, 0.85]) g.box(1.45, 0.05, 0.08, [0, 0.21, z], { color: 0x6e5236 });
  // a punt pole along the side and a little lantern on a crook at the stern
  g.limb(0.62, 0.24, -1.2, 0.66, 0.26, 1.3, 0.025, 0.022, 5, { color: C.timberLight });
  g.limb(-0.5, 0.2, -1.1, -0.55, 1.25, -1.15, 0.03, 0.025, 5, { color: C.timber });
  g.limb(-0.55, 1.25, -1.15, -0.4, 1.4, -1.1, 0.025, 0.02, 4, { color: C.timber });
  g.sphere(0.08, [-0.36, 1.25, -1.08], { color: C.glowWarm, glow: 1.5 });
  g.cone(0.09, 0.08, 6, [-0.36, 1.31, -1.08], { color: C.iron });
  return inked(g.build({ smooth: true }));
}

/** The rope-lift trolley: a pulley riding the rope at the origin and a toggle to hang from. Hands at y = -0.42. */
export function buildZipTrolley(): THREE.Group {
  const g = new Geo();
  g.cyl(0.11, 0.11, 0.06, 10, [-0.03, -0.11, 0, 0, 0, Math.PI / 2], { color: C.timberLight, colorTop: C.plankLight });
  for (const s of [-1, 1]) g.box(0.02, 0.28, 0.22, [s * 0.05, -0.12, 0], { color: C.iron });
  g.limb(0, -0.24, 0, 0, -0.4, 0, 0.022, 0.02, 4, { color: C.rope });
  g.limb(-0.3, -0.42, 0, 0.3, -0.42, 0, 0.032, 0.032, 6, { color: C.timber, colorTop: C.timberLight });
  return inked(g.build({ smooth: true }));
}
export const TROLLEY_HANDS = 0.42;

/** A hanging root `len` metres long, from the origin down -y, with a knot to hold at the end. */
export function buildHangingRoot(len: number, seed = 1): THREE.Group {
  const g = new Geo();
  const n = Math.max(3, Math.round(len / 0.8));
  let px = 0, pz = 0;
  for (let i = 0; i < n; i++) {
    const u0 = i / n, u1 = (i + 1) / n;
    // a gentle wander that comes back to the line at the tip, so the hand-hold is on the pendulum
    const w = Math.sin(u1 * Math.PI) * 0.12;
    const x = Math.sin(seed * 3.1 + i * 1.7) * w, z = Math.cos(seed * 1.3 + i * 2.3) * w;
    g.limb(px, -u0 * len, pz, x, -u1 * len, z, 0.12 - u0 * 0.06, 0.12 - u1 * 0.06, 5, { color: ROOT, colorTop: ROOT_TOP, lumpy: 0.01, seed: seed + i });
    if (i % 2 === 1 && i < n - 1) g.limb(x, -u1 * len, z, x + Math.sin(i * 2.1 + seed) * 0.4, -u1 * len - 0.35, z + Math.cos(i * 1.4) * 0.4, 0.035, 0.01, 4, { color: ROOT });
    px = x; pz = z;
  }
  g.ico(0.13, 1, [0, -len, 0], { color: ROOT, colorTop: ROOT_TOP, lumpy: 0.02 });
  // a few pale leaves and glowing beads of sap near the hold
  for (let i = 0; i < 3; i++) g.cone(0.07, 0.2, 4, [Math.cos(i * 2.1) * 0.13, -len + 0.25 + i * 0.12, Math.sin(i * 2.1) * 0.13, 0.4, i * 2.1, 0, 1, 1, 0.35], { color: 0x7fa850, colorTop: 0xb7d95a });
  g.sphere(0.035, [0.09, -len + 0.5, 0.02], { color: 0xbff0a0, glow: 1.2 });
  return inked(g.build({ smooth: true }));
}

// ---------------------------------------------------------------- courses
/** A course start post: a crooked post, a gold pennant, a lantern and a chalk line at its foot (the line runs along x). */
export function buildStartPost(): THREE.Group {
  const g = new Geo();
  g.limb(0, -0.2, 0, 0.04, 2.5, 0.02, 0.08, 0.065, 6, { color: C.timber, colorTop: C.timberLight });
  g.cone(0.32, 0.9, 3, [0.45, 2.22, 0.02, 0, 0, -Math.PI / 2, 1, 1, 0.1], { color: C.clothGold, colorTop: 0xf3cf6a });
  g.box(0.62, 0.34, 0.05, [0, 1.35, 0.09, 0, 0, 0.04], { color: C.plank, colorTop: C.plankLight });
  g.limb(0.04, 2.42, 0.02, -0.32, 2.5, 0.02, 0.03, 0.025, 4, { color: C.timber });
  g.cyl(0.08, 0.1, 0.2, 6, [-0.32, 2.12, 0.02], { color: C.glowHot, colorTop: C.glowWarm, glow: 1.2 });
  g.cone(0.13, 0.11, 6, [-0.32, 2.32, 0.02], { color: C.iron });
  for (let i = 0; i < 9; i++) g.box(0.24, 0.02, 0.16, [0.55 + i * 0.3, 0.02, 0.4, 0, (i % 3) * 0.05, 0], { color: 0xf2ead2 });
  return inked(g.build({ smooth: true }));
}

export type TargetLook = 'butt' | 'bird' | 'wheel';

/** A target of radius 1 facing +z, centred at the origin. Scale it to the target's radius. */
export function buildTarget(look: TargetLook): THREE.Group {
  const g = new Geo();
  const face = (z: number) => {
    const rings: [number, number][] = [[1, 0xf3ecd6], [0.78, C.cloth], [0.54, 0xf3ecd6], [0.3, C.clothGold]];
    rings.forEach(([r, c], i) => g.cyl(r, r, 0.03, 16, [0, 0, z + i * 0.012, Math.PI / 2, 0, 0], { color: c }));
  };
  if (look === 'butt') {
    g.cyl(1.05, 1.05, 0.5, 16, [0, 0, -0.5, Math.PI / 2, 0, 0], { color: STRAW_DARK, colorTop: STRAW, speckle: 0.2, seed: 7 });
    face(0.0);
  } else if (look === 'wheel') {
    // a hay wheel: a fat round of straw, banded, that rolls about its axle (z here is its face)
    g.cyl(1, 1, 0.7, 14, [0, 0, -0.35, Math.PI / 2, 0, 0], { color: STRAW_DARK, colorTop: STRAW, speckle: 0.25, lumpy: 0.03, seed: 9 });
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI; g.box(2.02, 0.07, 0.04, [0, 0, 0.36, 0, 0, a], { color: C.rope }); }
    face(0.37);
  } else {
    // a wicker bird on a string (1.5 m of it at radius 0.5), a target on its breast
    g.limb(0, 0.5, 0, 0, 3.5, 0, 0.03, 0.03, 4, { color: C.rope });
    g.sphere(0.75, [0, 0, -0.1, 0, 0, 0, 1, 0.8, 1.2], { color: 0xa8854e, colorTop: 0xc9a46a, flat: true, speckle: 0.2, seed: 4 });
    g.sphere(0.4, [0, 0.45, 0.65], { color: 0xb8945a, flat: true });
    g.cone(0.12, 0.35, 5, [0, 0.42, 1.0, Math.PI / 2, 0, 0], { color: C.clothGold });
    for (const s of [-1, 1]) g.cone(0.45, 1.3, 4, [s * 0.6, 0.15, -0.2, 0, 0, -s * 1.25, 1, 1, 0.25], { color: 0x9a7a46, colorTop: 0xc9a46a, flat: true });
    g.cone(0.4, 0.7, 4, [0, 0.1, -0.85, -Math.PI / 2 - 0.3, 0, 0, 1, 1, 0.25], { color: 0x8a6a3e });
    const rings: [number, number][] = [[0.5, 0xf3ecd6], [0.34, C.cloth], [0.18, C.clothGold]];
    rings.forEach(([r, c], i) => g.cyl(r, r, 0.03, 12, [0, -0.05, 0.86 + i * 0.012, Math.PI / 2, 0, 0], { color: c }));
  }
  return inked(g.build({ smooth: true }));
}

/** The slide a moving target runs along: `half` metres each way along x, the target centre `h` above the ground (y = 0). */
export function buildTargetSlide(look: TargetLook, half: number, h: number): THREE.Group {
  const g = new Geo();
  if (look === 'bird') {
    // two tall poles and a line between their tops
    for (const s of [-1, 1]) g.limb(s * (half + 0.6), -0.3, 0, s * (half + 0.5), h + 1.95, 0, 0.08, 0.06, 5, { color: C.timber, colorTop: C.timberLight });
    g.limb(-(half + 0.5), h + 1.75, 0, half + 0.5, h + 1.75, 0, 0.02, 0.02, 4, { color: C.rope });
  } else {
    // a low wooden track with stops at each end
    for (const z of [-0.45, 0.45]) g.box(half * 2 + 1.6, 0.12, 0.12, [0, 0.06, z], { color: C.plank, colorTop: C.plankLight });
    for (const s of [-1, 1]) g.box(0.14, 0.4, 1.1, [s * (half + 0.8), 0.2, 0], { color: C.timber });
    if (look === 'butt') for (const s of [-1, 1]) g.limb(s * (half + 0.8), 0, -0.3, s * (half + 0.8), h + 0.4, -0.3, 0.06, 0.05, 5, { color: C.timber });
    if (look === 'butt') g.limb(-(half + 0.8), h + 0.4, -0.3, half + 0.8, h + 0.4, -0.3, 0.05, 0.05, 5, { color: C.timberLight });
  }
  return inked(g.build({ smooth: true }));
}

/** The gate hoop: a torus of radius 1 in the xy plane (its hole looks along z). */
export function gateRingGeometry(): THREE.BufferGeometry { return new THREE.TorusGeometry(1, 0.05, 6, 48); }
/** A beam of light: an open cylinder of radius 1 from y = 0 to y = 1. */
export function gateBeamGeometry(): THREE.BufferGeometry { const g = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true); g.translate(0, 0.5, 0); return g; }
/** A little diamond to hang over a target that still scores. */
export function markerGeometry(): THREE.BufferGeometry { return new THREE.OctahedronGeometry(0.22, 0); }
