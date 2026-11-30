// What grows and stands under the hills: giant toadstools, glowing mushrooms,
// crystals, hanging roots, glowworms on the roof like stars, the Lantern
// Market's houses and stalls, the barrow roads' stone ribs.
import * as THREE from 'three';
import { C, PropSet, barrel, basket, bench, crate, stall } from '../art/kit';
import { mulberry32, type Rng } from '../core/math';
import { BOUNCERS, SWINGS, ZIPLINES } from '../game/data/rigs';
import { G } from '../render/globals';
import type { Heights } from './heights';
import { ROOMS, SHAFTS, TUNNELS, UNDER_FIRE_XZ, type Under, type UnderZone } from './under';

const TAU = Math.PI * 2;
/** The root lift's foot in the Lantern Market (its shaft). */
const LIFT_FOOT: readonly [number, number] = (() => { const s = SHAFTS.find((q) => q.id === 'root_lift')!; return [s.x, s.z] as const; })();

/** Where the under-hill folk stand: [x, z, facing]. */
export const UNDER_NPCS: Record<string, [number, number, number]> = {
  rootwhistle: [-63, 4, 1.2],
  glim: [-44.5, 25.5, -2.6],
  burdock: [-39.5, 9.5, -1.0],
  nettle: [124.6, 167.4, 0.9],
  morel: [104, -92, 0.6],
};

/** The Toadstool Drop: caps down the pit, top first. */
export const TOAD_CAPS: { x: number; y: number; z: number; r: number }[] = [];

// ---------------------------------------------------------------- pieces
const HUES: Record<string, [cap: number, capTop: number, spot: number]> = {
  red: [0xb8402c, 0xe8683a, 0xfff0d0],
  amber: [0xc47a22, 0xf2b84a, 0xfff2c8],
  teal: [0x1f8a84, 0x58d8c0, 0xd8fff0],
  blue: [0x2a5cc0, 0x62a8f6, 0xdcf0ff],
  violet: [0x7040b8, 0xb07cf0, 0xf0dcff],
  pale: [0x9aa68a, 0xdce8c0, 0xffffff],
};

/** A toadstool at the origin. Caps a couple of metres across bounce you. */
function toadstool(ps: PropSet, h: number, r: number, hue: keyof typeof HUES, lit: number, seed: number, lean = 0): void {
  const [c0, c1, sp] = HUES[hue];
  const W = ps.wood, L = ps.leaf, rs = r * 0.2 + 0.05;
  const tx = Math.sin(seed * 1.7) * lean * h, tz = Math.cos(seed * 2.3) * lean * h;
  W.limb(0, -0.3, 0, tx, h * 0.84, tz, rs * 1.35, rs * 0.8, 7, { color: 0xb8ac8c, colorTop: 0xf0e6cc, lumpy: rs * 0.12, seed });
  // a frilly skirt under the cap, and the gills glowing faintly
  L.cyl(r * 0.42, rs * 0.9, h * 0.08, 8, [tx * 0.82, h * 0.66, tz * 0.82], { color: 0xe6dcc0, colorTop: 0xfff6e0 }, true);
  L.cyl(r * 0.93, rs, h * 0.1, 10, [tx, h * 0.76, tz], { color: 0xd8c8a0, colorTop: c1, glow: lit * 0.5 }, true);
  L.lathe([[r * 0.93, h * 0.855], [r, h * 0.88], [r * 0.9, h * 0.955], [r * 0.6, h * 1.02], [r * 0.25, h * 1.05], [0, h * 1.055]], 10, [tx, 0, tz], { color: c0, colorTop: c1, glow: lit });
  const n = Math.max(3, Math.round(r * 3.2));
  for (let i = 0; i < n; i++) {
    const a = seed + i * 2.4, d = r * (0.25 + 0.55 * ((i * 0.618) % 1));
    const y = h * (1.05 - 0.19 * (d / r) * (d / r));
    L.ico(r * (0.07 + 0.05 * ((i * 0.37) % 1)), 0, [tx + Math.cos(a) * d, y, tz + Math.sin(a) * d, 0, 0, 0, 1, 0.4, 1], { color: sp, glow: lit * 1.2 + 0.2 });
  }
  ps.cyl(0, h * 0.4, 0, rs * 1.1, h * 0.42);
  if (r >= 1.3) ps.cyl(tx, h * 0.94, tz, r * 0.92, h * 0.1);
}

/** A huddle of little glowing mushrooms. */
function shrooms(ps: PropSet, r: Rng, n: number, s: number, hue: keyof typeof HUES, lit: number): void {
  const [c0, c1] = HUES[hue];
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = r() * s * 1.6, h = s * (0.35 + r() * 0.9), cr = h * (0.3 + r() * 0.2);
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    ps.wood.limb(x, -0.1, z, x + (r() - 0.5) * h * 0.3, h, z + (r() - 0.5) * h * 0.3, h * 0.07, h * 0.05, 4, { color: 0xd8cca8, colorTop: 0xfff4dc });
    ps.leaf.cone(cr, cr * 0.75, 6, [x, h * 0.92, z], { color: c0, colorTop: c1, glow: lit * (0.7 + r() * 0.6) });
  }
}

function stalagmite(ps: PropSet, r: Rng, h: number, w: number, col: number, top: number): void {
  ps.stone.cone(w, h, 6, [0, -0.3, 0, (r() - 0.5) * 0.16, r() * 6, (r() - 0.5) * 0.16], { color: col, colorTop: top, lumpy: w * 0.16, flat: true, seed: Math.floor(r() * 99) });
  if (r() < 0.5) ps.stone.cone(w * 0.55, h * 0.55, 5, [w * 0.9, -0.3, w * 0.3 * (r() - 0.5), 0, r() * 6, 0], { color: col, colorTop: top, lumpy: w * 0.1, flat: true });
  if (w > 0.5) ps.cyl(0, h * 0.25, 0, w * 0.6, h * 0.3);
}

function stalactite(ps: PropSet, r: Rng, h: number, w: number, col: number, tip: number): void {
  ps.stone.cone(w, h, 6, [0, 0.4, 0, Math.PI + (r() - 0.5) * 0.12, r() * 6, 0], { color: tip, colorTop: col, lumpy: w * 0.14, flat: true, seed: Math.floor(r() * 99) });
  if (r() < 0.6) ps.stone.cone(w * 0.5, h * 0.5, 5, [w, 0.4, w * 0.4, Math.PI, r() * 6, 0], { color: tip, colorTop: col, flat: true });
}

function crystals(ps: PropSet, r: Rng, s: number, col: number, top: number, lit: number): void {
  const n = 3 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, lean = 0.15 + r() * 0.5, h = s * (0.6 + r() * 1.1) * (i ? 0.75 : 1.2), w = h * (0.13 + r() * 0.06);
    const x = Math.cos(a) * s * 0.25 * i * 0.6, z = Math.sin(a) * s * 0.25 * i * 0.6;
    ps.leaf.cyl(w * 0.8, w, h, 6, [x, -0.15, z, Math.cos(a) * lean, 0, Math.sin(a) * lean], { color: col, colorTop: top, flat: true, glow: lit * (0.05 + r() * 0.12) });
    ps.leaf.cone(w * 0.8, w * 1.6, 6, [x + Math.sin(a) * lean * h * 0.9, -0.15 + h * Math.cos(lean), z - Math.cos(a) * lean * h * 0.9 + 0, Math.cos(a) * lean, 0, Math.sin(a) * lean], { color: top, flat: true, glow: lit * 0.3 });
  }
  ps.cyl(0, s * 0.4, 0, s * 0.3, s * 0.5);
}

/** A root from the roof: `drop` metres long. Reaches the floor when `pillar`. */
function root(ps: PropSet, r: Rng, drop: number, thick: number, pillar: boolean): void {
  let x = 0, y = 0.6, z = 0, rad = thick;
  const n = Math.max(3, Math.round(drop / 3.2));
  const a0 = r() * TAU;
  for (let i = 0; i < n; i++) {
    const t = (i + 1) / n, a = a0 + i * 1.9;
    const nx = Math.cos(a) * thick * 1.3 * (pillar ? 1 : t), nz = Math.sin(a) * thick * 1.3 * (pillar ? 1 : t), ny = 0.6 - drop * t;
    const nr = pillar ? thick * (0.62 + 0.5 * Math.abs(t - 0.5)) : thick * (1 - t * 0.86);
    ps.wood.limb(x, y, z, nx, ny, nz, rad, nr, 6, { color: 0x4a3626, colorTop: 0x6e5236, lumpy: rad * 0.12, seed: i });
    if (!pillar && i > 0 && r() < 0.55) ps.wood.limb(x, y, z, x + (r() - 0.5) * 2.4, y - 1.2 - r() * 2.4, z + (r() - 0.5) * 2.4, rad * 0.35, 0.03, 4, { color: 0x5a4430 });
    x = nx; y = ny; z = nz; rad = nr;
  }
  if (pillar) for (let i = 0; i < 4; i++) { const a = a0 + i * 1.6; ps.wood.limb(x, y + 1.6, z, x + Math.cos(a) * thick * 3, y - 0.4, z + Math.sin(a) * thick * 3, thick * 0.5, thick * 0.2, 5, { color: 0x4a3626, colorTop: 0x6e5236 }); }
}

/** A root-folk house: a fat toadstool with a round door and warm windows. Door faces +z. */
function shroomHouse(ps: PropSet, s: number, hue: keyof typeof HUES, seed: number): void {
  const [c0, c1, sp] = HUES[hue], W = ps.wood, L = ps.leaf;
  ps.at(0, 0, 0, 0, s, () => {
    W.lathe([[0, -0.3], [2.5, -0.3], [2.25, 0.8], [1.95, 2.2], [2.05, 3.3], [0, 3.4]], 10, [0, 0, 0], { color: 0xcfc4a4, colorTop: 0xf4ecd4, lumpy: 0.07, seed });
    L.lathe([[1.9, 3.1], [3.9, 3.0], [4.1, 3.3], [3.6, 4.3], [2.4, 5.2], [1.0, 5.7], [0, 5.8]], 12, [0, 0, 0], { color: c0, colorTop: c1, glow: 0.12, lumpy: 0.06, seed });
    for (let i = 0; i < 9; i++) { const a = seed + i * 2.4, d = 1.2 + ((i * 0.618) % 1) * 2.2; L.ico(0.3 + ((i * 0.37) % 1) * 0.22, 0, [Math.cos(a) * d, 5.75 - d * d * 0.14, Math.sin(a) * d, 0, 0, 0, 1, 0.4, 1], { color: sp, glow: 0.35 }); }
    // door, step, windows, a crooked chimney
    W.cyl(0.78, 0.78, 0.16, 10, [0, 1.05, 2.12, Math.PI / 2, 0, 0], { color: 0x6a3f24, colorTop: 0x9a6236 });
    W.cyl(0.92, 0.92, 0.1, 10, [0, 1.05, 2.06, Math.PI / 2, 0, 0], { color: 0x3c2a1c });
    ps.glowG.ico(0.07, 0, [0.45, 1.05, 2.3], { color: C.glowWarm });
    ps.stone.box(1.5, 0.22, 0.8, [0, -0.02, 2.5], { color: C.stoneDark, colorTop: C.stoneLight, lumpy: 0.04 });
    for (const sx of [-1, 1]) {
      const a = sx * 0.95;
      ps.glowG.cyl(0.36, 0.36, 0.08, 8, [Math.sin(a) * 2.02, 1.9, Math.cos(a) * 2.02, Math.PI / 2, a, 0], { color: C.glowHot, colorTop: C.glowWarm });
      W.box(0.06, 0.74, 0.06, [Math.sin(a) * 2.08, 2.26, Math.cos(a) * 2.08, 0, a, 0], { color: 0x3c2a1c });
      W.box(0.74, 0.06, 0.06, [Math.sin(a) * 2.08, 2.26, Math.cos(a) * 2.08, 0, a, 0], { color: 0x3c2a1c });
    }
    W.limb(-1.6, 4.6, -1.2, -1.9, 6.4, -1.5, 0.24, 0.2, 5, { color: 0x6b5a4a });
    W.cyl(0.3, 0.26, 0.2, 5, [-1.9, 6.35, -1.5], { color: 0x4a3d32 });
    ps.spot(`smoke:shroom${seed}`, -1.9, 6.7, -1.5);
    ps.cyl(0, 1.6, 0, 2.3, 1.9);
  });
}

/** A hanging lantern: a little glass gourd on a thread. */
function hangLantern(ps: PropSet, x: number, y: number, z: number, col: number, s = 1): void {
  ps.leaf.ico(0.17 * s, 1, [x, y, z, 0, 0, 0, 1, 1.25, 1], { color: col, glow: 1.5 });
  ps.wood.cone(0.13 * s, 0.1 * s, 5, [x, y + 0.2 * s, z], { color: C.iron });
}

/** A string of lanterns sagging between two points. */
function lanternString(ps: PropSet, ax: number, ay: number, az: number, bx: number, by: number, bz: number, n: number, cols: number[]): void {
  let px = ax, py = ay, pz = az;
  for (let i = 1; i <= n; i++) {
    const t = i / n, sag = Math.sin(t * Math.PI) * Math.hypot(bx - ax, bz - az) * 0.13;
    const x = ax + (bx - ax) * t, y = ay + (by - ay) * t - sag, z = az + (bz - az) * t;
    ps.wood.limb(px, py, pz, x, y, z, 0.022, 0.022, 3, { color: 0x3a2c20 });
    if (i < n) hangLantern(ps, x, y - 0.26, z, cols[i % cols.length], 0.9);
    px = x; py = y; pz = z;
  }
}

/** Two uprights and a lintel across a barrow road, with a carved sign that glows a little. */
function rib(ps: PropSet, w: number, head: number, seed: number): void {
  const S = ps.stone, o = { color: 0x7a725e, colorTop: 0xb0a88e, lumpy: 0.07, seed };
  for (const s of [-1, 1]) { S.box(0.8, head + 0.4, 0.95, [s * w, head / 2 - 0.2, 0, 0, 0, s * 0.03], o); ps.box(s * w, head / 2, 0, 0.4, head / 2, 0.48); }
  S.box(w * 2 + 1.5, 0.75, 1.1, [0, head + 0.2, 0, 0, 0, 0.012 * ((seed % 5) - 2)], { ...o, seed: seed + 1 });
  // a spiral: three rings
  for (let i = 0; i < 3; i++) ps.glowG.cyl(0.11 + i * 0.1, 0.11 + i * 0.1, 0.03, 9, [0, head + 0.2, 0.56 + i * 0.002, Math.PI / 2, 0, 0], { color: i % 2 ? 0x8fd8ff : 0xc8f0ff }, true);
}

// ---------------------------------------------------------------- the planting
export interface GlowPool { x: number; z: number; radius: number; r: number; g: number; b: number }
const rgb = (hex: number, k: number): [number, number, number] => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };

export function buildUndergrowth(H: Heights, U: Under): { sets: Map<UnderZone, PropSet>; stars: THREE.Points; glows: GlowPool[] } {
  const glows: GlowPool[] = [];
  const pool = (x: number, z: number, radius: number, hex: number, k: number): void => { const [cr, cg, cb] = rgb(hex, k); glows.push({ x, z, radius, r: cr, g: cg, b: cb }); };
  const sets = new Map<UnderZone, PropSet>();
  const set = (z: UnderZone): PropSet => { let s = sets.get(z); if (!s) sets.set(z, (s = new PropSet())); return s; };
  const r = mulberry32(8807);

  // places to keep clear: fires, folk, the foot of every shaft, the middle of every passage
  const keep: [number, number, number][] = [];
  for (const k of Object.values(UNDER_FIRE_XZ)) if (k) keep.push([k[0], k[1], 4]);
  for (const k of Object.values(UNDER_NPCS)) keep.push([k[0], k[1], 3]);
  for (const s of SHAFTS) keep.push([s.x, s.z, s.r + 5]);
  keep.push([100, 32, 30], [-52, 14, 15], [-140, 120, 15], [-198, 108, 7], [196, -92, 9], [194, 214, 14]);
  // the Sunken Mill's quay, its wheel and the mill wall
  keep.push([182, 228, 7.5], [189, 228, 7.5], [196, 228, 7.5], [206.5, 212, 13], [210, 200, 6], [210, 224, 6]);
  const axis = (x: number, z: number): number => {
    let best = 9;
    for (const T of TUNNELS) for (let q = 0; q < T.pts.length - 1; q++) {
      const a = T.pts[q], b = T.pts[q + 1], vx = b[0] - a[0], vz = b[1] - a[1];
      const u = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz)));
      best = Math.min(best, Math.hypot(x - a[0] - vx * u, z - a[1] - vz * u) / T.w);
    }
    return best;
  };
  const free = (x: number, z: number, pad = 0): boolean => {
    for (const k of keep) if (Math.hypot(x - k[0], z - k[1]) < k[2] + pad) return false;
    return axis(x, z) > 0.66;
  };
  const at = (x: number, z: number): { f: number; c: number; head: number; zone: UnderZone } | null => {
    const zone = U.zoneAt(x, z);
    if (!zone || !H.caveOpen(x, z)) return null;
    const f = H.floorAt(x, z), c = H.ceilAt(x, z);
    return { f, c, head: c - f, zone };
  };
  const flat = (x: number, z: number): boolean => Math.abs(H.floorAt(x + 1.2, z) - H.floorAt(x - 1.2, z)) + Math.abs(H.floorAt(x, z + 1.2) - H.floorAt(x, z - 1.2)) < 1.5;

  // what each land grows
  const FLORA: Record<UnderZone, { hues: (keyof typeof HUES)[]; rock: [number, number]; big: number; small: number; crystal: number; mites: number; tites: number; roots: number; lit: number; cry: [number, number] }> = {
    roothalls: { hues: ['teal', 'amber', 'red', 'pale'], rock: [0x4c4034, 0x7c6a52], big: 0.9, small: 2.2, crystal: 0.1, mites: 0.5, tites: 0.3, roots: 1.5, lit: 0.9, cry: [0x2f9e8a, 0x80f0c8] },
    market: { hues: ['amber', 'red', 'teal'], rock: [0x5a4634, 0x8a7052], big: 0.35, small: 1.0, crystal: 0, mites: 0.2, tites: 0.25, roots: 0.9, lit: 0.8, cry: [0xe0a040, 0xfff0b0] },
    drowned: { hues: ['pale', 'teal'], rock: [0x40524e, 0x6c8478], big: 0.2, small: 1.2, crystal: 0.3, mites: 0.5, tites: 0.6, roots: 0.3, lit: 1.0, cry: [0x2fa890, 0x88f0d0] },
    glowworm: { hues: ['blue', 'violet', 'teal'], rock: [0x333a66, 0x5a66a0], big: 0.45, small: 1.8, crystal: 0.7, mites: 0.9, tites: 1.0, roots: 0.1, lit: 1.1, cry: [0x2f6fe0, 0x78c0ff] },
    barrowroads: { hues: ['pale'], rock: [0x6a6252, 0x9a927a], big: 0, small: 0.5, crystal: 0, mites: 0.1, tites: 0, roots: 0.15, lit: 0.7, cry: [0x9ad0ff, 0xe0f4ff] },
    deep: { hues: ['violet', 'blue'], rock: [0x4a4658, 0x7a768c], big: 0.05, small: 0.7, crystal: 0.6, mites: 0.6, tites: 0.5, roots: 0, lit: 0.9, cry: [0x7a5ce0, 0xb8a4ff] },
    coldhearth: { hues: ['blue', 'pale'], rock: [0x41465c, 0x767c98], big: 0, small: 0.6, crystal: 0.9, mites: 0.8, tites: 0.9, roots: 0, lit: 0.9, cry: [0x5a9ae0, 0xa8d8ff] },
  };

  // ---- scatter, room by room and passage by passage
  const scatter = (cx: number, cz: number, rx: number, rz: number, zone: UnderZone, mul: number): void => {
    const F = FLORA[zone], ps = set(zone);
    const area = Math.PI * rx * rz, n = Math.round((area / 60) * mul);
    const pick = (): keyof typeof HUES => F.hues[Math.floor(r() * F.hues.length)];
    const tryAt = (fn: (x: number, z: number, p: { f: number; c: number; head: number }) => void, need = 0, wallish = false): void => {
      for (let k = 0; k < 6; k++) {
        const a = r() * TAU, d = Math.sqrt(r()) * (wallish ? 0.55 + r() * 0.5 : 1);
        const x = cx + Math.cos(a) * rx * d, z = cz + Math.sin(a) * rz * d;
        const p = at(x, z);
        if (!p || p.zone !== zone || p.head < 2.2 || !free(x, z, need)) continue;
        fn(x, z, p);
        return;
      }
    };
    for (let i = 0; i < n * F.big; i++) tryAt((x, z, p) => {
      if (p.head < 7 || !flat(x, z)) return;
      const h = Math.min(p.head * 0.6, 2.4 + r() * r() * 7), cr = h * (0.42 + r() * 0.2), hue = pick();
      ps.at(x, p.f, z, r() * TAU, 1, () => toadstool(ps, h, cr, hue, 0.25 + r() * 0.3 * F.lit, Math.floor(r() * 1e4), 0.06 + r() * 0.1));
      pool(x, z, cr * 2.2 + 3, HUES[hue][1], 0.75);
      if (cr >= 1.3) BOUNCERS.push({ x, y: p.f + h * 1.04, z, r: cr * 0.9, power: 11 + Math.min(5, h * 0.5) });
    }, 2.5);
    for (let i = 0; i < n * F.small; i++) tryAt((x, z, p) => {
      const hue = pick();
      ps.at(x, p.f, z, 0, 1, () => shrooms(ps, r, 3 + Math.floor(r() * 5), 0.35 + r() * 0.5, hue, (0.7 + r() * 0.9) * F.lit));
      pool(x, z, 4.5, HUES[hue][1], 0.6);
    });
    for (let i = 0; i < n * F.crystal; i++) tryAt((x, z, p) => {
      ps.at(x, p.f, z, r() * TAU, 1, () => crystals(ps, r, 0.7 + r() * r() * 2.2, F.cry[0], F.cry[1], (0.5 + r() * 0.7) * F.lit));
      pool(x, z, 7, F.cry[0], 0.8);
    }, 0.5, true);
    for (let i = 0; i < n * F.mites; i++) tryAt((x, z, p) => {
      const h = Math.min(p.head * 0.5, 1 + r() * r() * 5);
      ps.at(x, p.f, z, 0, 1, () => stalagmite(ps, r, h, 0.3 + h * 0.16, F.rock[0], F.rock[1]));
    }, 1, true);
    for (let i = 0; i < n * F.tites; i++) tryAt((x, z, p) => {
      if (p.head < 6) return;
      const h = Math.min(p.head * 0.4, 1.2 + r() * r() * 7);
      ps.at(x, p.c, z, 0, 1, () => stalactite(ps, r, h, 0.3 + h * 0.13, F.rock[0], F.rock[1]));
    }, -3);
    for (let i = 0; i < n * F.roots; i++) tryAt((x, z, p) => {
      const pillar = p.head < 16 && r() < 0.4 && flat(x, z);
      const drop = pillar ? p.head + 0.6 : Math.min(p.head - 3.4, 3 + r() * 12);
      if (drop < 2.5) return;
      ps.at(x, p.c, z, 0, 1, () => root(ps, r, drop, pillar ? 0.5 + r() * 0.5 : 0.22 + r() * 0.3, pillar));
      if (pillar) ps.cyl(x, p.f + p.head / 2, z, 0.6, p.head / 2);
    }, 1.5);
  };
  for (const R of ROOMS) if (!R.pit) scatter(R.x, R.z, R.r * 0.97, (R.rz ?? R.r) * 0.97, R.zone, 1);
  for (const T of TUNNELS) for (let q = 0; q < T.pts.length - 1; q++) {
    const a = T.pts[q], b = T.pts[q + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / 12));
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; scatter(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, T.w * 1.1 + 2, T.w * 1.1 + 2, T.zone, T.stairs ? 1.4 : 2.2); }
  }

  // ---- where the roots part: a great soft cap to land on, a ring of lesser ones
  {
    const ps = set('roothalls'), sx = -170, sz = -28, f = H.floorAt(sx, sz);
    ps.at(sx, f, sz, 0.4, 1, () => toadstool(ps, 3.2, 6.2, 'red', 0.45, 77));
    BOUNCERS.push({ x: sx, y: f + 3.2 * 1.04, z: sz, r: 5.8, power: 8.5 });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.3, d = 9.5 + (i % 3) * 2.6, x = sx + Math.cos(a) * d, z = sz + Math.sin(a) * d, h = 1.4 + (i % 4) * 0.8;
      ps.at(x, H.floorAt(x, z), z, a, 1, () => toadstool(ps, h, h * 0.62, (['teal', 'amber', 'red'] as const)[i % 3], 0.5, i * 13, 0.1));
      if (h * 0.62 >= 1.3) BOUNCERS.push({ x, y: H.floorAt(x, z) + h * 1.04, z, r: h * 0.56, power: 11 });
    }
    // the oak's own roots come down round the hole
    const c = H.ceilAt(sx + 8, sz);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, x = sx + Math.cos(a) * 7.5, z = sz + Math.sin(a) * 7.5; ps.at(x, H.ceilAt(x, z), z, 0, 1, () => root(ps, r, 10 + (i % 3) * 7, 0.6, false)); }
    void c;
  }

  // ---- the Toadstool Drop: caps down the pit, each a hop from the last
  {
    const ps = set('roothalls'), pit = U.room('toad_pit');
    const top = U.room('toad_top').floor;
    let a = Math.atan2(-89 - pit.z, -219 - pit.x) + 0.5;
    for (let y = top - 7, i = 0; y > pit.floor + 5; y -= 7.5, i++) {
      const d = 6.2 - (i % 2) * 1.6, x = pit.x + Math.cos(a) * d, z = pit.z + Math.sin(a) * d, cr = 3.3 - (i % 3) * 0.3;
      const wx = pit.x + Math.cos(a) * 12.5, wz = pit.z + Math.sin(a) * 12.5;
      const hue = (['red', 'amber', 'teal', 'violet'] as const)[i % 4];
      ps.wood.limb(wx, y - 5, wz, x, y - 0.5, z, 0.75, 0.5, 7, { color: 0xb8ac8c, colorTop: 0xf0e6cc, lumpy: 0.07, seed: i });
      ps.at(x, y - 3, z, a, 1, () => {
        const [c0, c1, sp] = HUES[hue];
        ps.leaf.cyl(cr * 0.93, 0.5, 0.36, 10, [0, 2.3, 0], { color: 0xd8c8a0, colorTop: c1, glow: 0.4 }, true);
        ps.leaf.lathe([[cr * 0.93, 2.6], [cr, 2.7], [cr * 0.9, 2.92], [cr * 0.6, 3.1], [cr * 0.25, 3.17], [0, 3.18]], 12, [0, 0, 0], { color: c0, colorTop: c1, glow: 0.45 });
        for (let k = 0; k < 8; k++) { const b = k * 2.4 + i, dd = cr * (0.25 + 0.55 * ((k * 0.618) % 1)); ps.leaf.ico(cr * 0.09, 0, [Math.cos(b) * dd, 3.18 - 0.5 * (dd / cr) * (dd / cr), Math.sin(b) * dd, 0, 0, 0, 1, 0.4, 1], { color: sp, glow: 0.9 }); }
        ps.cyl(0, 2.85, 0, cr * 0.92, 0.3);
      });
      BOUNCERS.push({ x, y: y + 0.18, z, r: cr * 0.9, power: 7.5 });
      TOAD_CAPS.push({ x, y: y + 0.18, z, r: cr });
      a += 1.25;
    }
    // a soft bed at the bottom, and a root to ride back up
    ps.at(pit.x, pit.floor, pit.z, 0, 1, () => toadstool(ps, 1.6, 5.5, 'pale', 0.6, 5));
    BOUNCERS.push({ x: pit.x, y: pit.floor + 1.66, z: pit.z, r: 5, power: 7 });
    const bx = pit.x + 9.5, bz = pit.z + 3, tx = -218, tz = -87.5;
    ps.wood.limb(bx, pit.floor - 0.5, bz, tx + 1, top + 9, tz - 1, 0.3, 0.2, 6, { color: 0x4a3626, colorTop: 0x6e5236, lumpy: 0.05 });
    ZIPLINES.push({ id: 'toad_root', a: [bx, pit.floor + 0.2, bz], b: [tx, top + 0.3, tz], speed: 11, label: 'Ride the root up' });
  }

  // ---- the Root Swings: hanging roots over the chasm, and a root to climb out by
  {
    const ps = set('glowworm'), pit = U.room('swing_pit');
    const ax = 86, az = -126, bx = 44, bz = -162, len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
    const mid = (pit.x - ax) * dx + (pit.z - az) * dz, yaw = Math.atan2(dx, dz);
    for (let i = 0; i < 5; i++) {
      const s = mid + (i - 2) * 6.6, x = ax + dx * s, z = az + dz * s;
      const tip = 100.6 - (i - 2) * 0.5, L = 13, py = tip + L, c = H.ceilAt(x, z);
      ps.wood.limb(x, c + 0.6, z, x, py, z, 0.45, 0.22, 6, { color: 0x4a3626, colorTop: 0x6e5236, lumpy: 0.05, seed: i });
      ps.leaf.ico(0.5, 1, [x, py, z, 0, 0, 0, 1, 0.7, 1], { color: 0x3f7a4a, colorTop: 0x7fc06a, lumpy: 0.2 });
      SWINGS.push({ id: `swing_${i}`, pivot: [x, py, z], length: L, yaw });
    }
    const ex = pit.x - dz * 11, ez = pit.z + dx * 11, lx = ax + dx * (mid - 19) - dz * 3, lz = az + dz * (mid - 19) + dx * 3;
    ps.wood.limb(ex, pit.floor - 0.5, ez, lx, H.floorAt(lx, lz) + 7, lz, 0.3, 0.2, 6, { color: 0x4a3626, colorTop: 0x6e5236 });
    ZIPLINES.push({ id: 'swing_root', a: [ex, pit.floor + 0.2, ez], b: [lx, H.floorAt(lx, lz) + 0.3, lz], speed: 10, label: 'Climb the root' });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, x = pit.x + Math.cos(a) * 9, z = pit.z + Math.sin(a) * 9; ps.at(x, pit.floor, z, a, 1, () => toadstool(ps, 2 + (i % 3), 2.2 + (i % 2) * 0.8, i % 2 ? 'blue' : 'violet', 0.6, i * 7, 0.08)); BOUNCERS.push({ x, y: pit.floor + (2 + (i % 3)) * 1.04, z, r: 2 + (i % 2) * 0.7, power: 12 }); }
  }

  // ---- the Lantern Market
  {
    const ps = set('market'), cx = -50, cz = 10;
    const fl = (x: number, z: number): number => H.floorAt(x, z);
    const face = (x: number, z: number): number => Math.atan2(-52 - x, 14 - z);
    const houses: [number, number, number, keyof typeof HUES][] = [[-78, -6, 1.15, 'red'], [-82, 16, 1.0, 'amber'], [-70, 34, 1.1, 'teal'], [-48, 41, 0.95, 'red'], [-26, 30, 1.05, 'violet'], [-22, -8, 1.0, 'amber'], [-40, -22, 1.2, 'red'], [-62, -19, 0.9, 'teal']];
    houses.forEach(([x, z, s, hue], i) => { ps.at(x, fl(x, z), z, face(x, z), 1, () => shroomHouse(ps, s, hue, i + 1)); keep.push([x, z, 5]); });
    // stalls in a ring round the hearth, each with its clutter
    const cols: [number, number][] = [[0xb8402c, 0xf2ead8], [C.clothGreen, 0xf2ead8], [0x3a6ea8, 0xf2ead8], [0xd8a030, 0x7a3a26], [0x8a4aa8, 0xf2e2f0], [0x2a8a80, 0xf2ead8]];
    for (let i = 0; i < 6; i++) {
      // (the one that would stand in the root lift's doorway steps back along the ring)
      let a = 0.5 + (i / 6) * TAU;
      const d = 13.5 + (i % 2) * 2.5;
      if (Math.hypot(-52 + Math.cos(a) * d - LIFT_FOOT[0], 14 + Math.sin(a) * d - LIFT_FOOT[1]) < 7) a -= 0.4;
      const x = -52 + Math.cos(a) * d, z = 14 + Math.sin(a) * d;
      ps.at(x, fl(x, z), z, face(x, z), 1, () => {
        stall(ps, cols[i][0], cols[i][1]);
        if (i % 2) { barrel(ps, 1.9, 0.3); basket(ps, -1.8, 0.5, 0, 1.1); } else { crate(ps, -1.9, 0.2); crate(ps, -1.8, 0.3, 0.7, 0.5, 0.4); basket(ps, 1.8, 0.6); }
        // wares: little glowing gourds on the counter
        for (let k = 0; k < 4; k++) ps.leaf.ico(0.11, 0, [-0.8 + k * 0.52, 1.12, 0.1, 0, 0, 0, 1, 1.2, 1], { color: [0xffc46b, 0x8fe8c8, 0xff9a6a, 0xb8a0ff][(k + i) % 4], glow: 0.9 });
        for (const s of [-1, 1]) hangLantern(ps, s * 1.1, 2.2, 0.75, [0xffc46b, 0x8fe8c8][(i + (s > 0 ? 1 : 0)) % 2]);
      });
    }
    ps.spot('npc:glim', UNDER_NPCS.glim[0], fl(UNDER_NPCS.glim[0], UNDER_NPCS.glim[1]), UNDER_NPCS.glim[1], UNDER_NPCS.glim[2]);
    // lantern strings from tall poles to the housetops
    const poles: [number, number][] = [[-52, 28], [-66, 12], [-56, -4], [-38, 2], [-36, 20]];
    poles.forEach(([x, z], i) => {
      const y = fl(x, z);
      ps.wood.limb(x, y - 0.3, z, x + 0.15, y + 7.2, z, 0.16, 0.1, 5, { color: C.timber, colorTop: C.plank });
      ps.cyl(x, y + 1.5, z, 0.2, 1.6);
      hangLantern(ps, x + 0.15, y + 7.5, z, 0xffd27a, 1.6);
      const [nx, nz] = poles[(i + 1) % poles.length];
      lanternString(ps, x + 0.15, y + 7.1, z, nx + 0.15, fl(nx, nz) + 7.1, nz, 9, [0xffc46b, 0xff9a6a, 0x8fe8c8, 0xffe2a0]);
      lanternString(ps, x + 0.15, y + 7.1, z, -52, fl(-52, 18) + 9.5, 18 - 0.01 * i, 7, [0xffc46b, 0xffe2a0]);
    });
    // the elder's seat: a throne of roots on a low mound
    {
      const [x, z, ry] = UNDER_NPCS.rootwhistle, y = fl(x, z);
      ps.at(x, y, z, ry, 1, () => {
        ps.stone.cyl(2.6, 3.0, 0.4, 10, [0, -0.1, 0], { color: 0x6a5a48, colorTop: 0x9a8668, lumpy: 0.05, flat: true });
        for (let i = 0; i < 7; i++) { const a = Math.PI + (i - 3) * 0.32; ps.wood.limb(Math.sin(a) * 1.9, 0.2, Math.cos(a) * 1.9, Math.sin(a) * (1.2 - Math.abs(i - 3) * 0.1), 3.4 - Math.abs(i - 3) * 0.5, Math.cos(a) * 1.3, 0.24, 0.1, 5, { color: 0x4a3626, colorTop: 0x7a5a3a, lumpy: 0.03 }); }
        ps.leaf.ico(0.9, 1, [0, 3.5, -1.2, 0, 0, 0, 1.6, 0.6, 1], { color: 0x3f7a4a, colorTop: 0x8fd070, lumpy: 0.2 });
        hangLantern(ps, -1.5, 2.6, -0.6, 0x8fe8c8, 1.3); hangLantern(ps, 1.5, 2.3, -0.7, 0xffc46b, 1.3);
        ps.cyl(0, 0.1, 0, 2.7, 0.2);
        ps.box(0, 1.2, -1.6, 1.6, 1.4, 0.3);
        ps.spot('npc:rootwhistle', 0, 0.3, -0.3, 0);
      });
    }
    // benches, a well of glow-water, barrels of mushroom ale
    for (const [x, z] of [[-58, 22], [-46, 8], [-60, 8]] as const) ps.at(x, fl(x, z), z, face(x, z) + Math.PI, 1, () => bench(ps));
    ps.at(-44, fl(-44, 14), 14, 0.3, 1, () => { barrel(ps, 0, 0); barrel(ps, 0.95, 0.2); barrel(ps, 0.45, 0.1, 0.95, 0.9); crate(ps, -1.1, 0.3); });
    // the root lift's foot: a ring of roots and its keeper's post
    {
      const [lx, lz] = LIFT_FOOT, y = fl(lx, lz);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; ps.wood.limb(lx + Math.cos(a) * 3.3, y - 0.4, lz + Math.sin(a) * 3.3, lx + Math.cos(a + 0.4) * 2.9, y + 2.2 + (i % 2), lz + Math.sin(a + 0.4) * 2.9, 0.3, 0.14, 5, { color: 0x4a3626, colorTop: 0x7a5a3a }); if (i !== 2 && i !== 3) ps.cyl(lx + Math.cos(a) * 3.2, y + 1, lz + Math.sin(a) * 3.2, 0.3, 1.2); }
      ps.spot('npc:burdock', UNDER_NPCS.burdock[0], fl(UNDER_NPCS.burdock[0], UNDER_NPCS.burdock[1]), UNDER_NPCS.burdock[1], UNDER_NPCS.burdock[2]);
      ps.spot('lift:bottom', lx, y, lz);
    }
    void cx; void cz;
  }

  // ---- the barrow roads: stone ribs down every passage, pillars and a high seat in the King's Hall
  {
    const ps = set('barrowroads');
    let k = 0;
    for (const T of TUNNELS) {
      if (T.zone !== 'barrowroads') continue;
      for (let q = 0; q < T.pts.length - 1; q++) {
        const a = T.pts[q], b = T.pts[q + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / 7.5));
        const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u;
          if (!H.caveOpen(x, z) || H.isHole(x, z)) continue;
          ps.at(x, H.floorAt(x, z), z, yaw, 1, () => rib(ps, T.w * 0.78, Math.min(T.head * 0.72, H.ceilAt(x, z) - H.floorAt(x, z) - 0.9), k++));
        }
      }
    }
    const K = U.room('kings_hall'), fy = (x: number, z: number): number => H.floorAt(x, z);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.31, x = K.x + Math.cos(a) * 15.5, z = K.z + Math.sin(a) * 15.5, y = fy(x, z), top = H.ceilAt(x, z) - y;
      ps.at(x, y, z, a, 1, () => {
        ps.stone.cyl(1.0, 1.25, 0.6, 8, [0, -0.2, 0], { color: 0x6a6252, colorTop: 0x9a927a, flat: true });
        ps.stone.cyl(0.72, 0.82, top, 8, [0, 0.3, 0], { color: 0x7a725e, colorTop: 0xb0a88e, lumpy: 0.05, seed: i });
        for (let q = 0; q < 2; q++) ps.glowG.cyl(0.84, 0.84, 0.06, 8, [0, 2.2 + q * 0.5, 0], { color: 0x8fd8ff }, true);
        ps.cyl(0, top / 2, 0, 0.85, top / 2);
      });
    }
    const tx = K.x + 17, tz = K.z - 2;
    ps.at(tx, fy(tx, tz), tz, -Math.PI / 2, 1, () => {
      const S = ps.stone, o = { color: 0x7a725e, colorTop: 0xb8b094, lumpy: 0.05 };
      S.box(7, 0.45, 5, [0, 0.05, 0], o); S.box(5.4, 0.45, 3.6, [0, 0.45, -0.4], o);
      S.box(2.0, 0.9, 1.6, [0, 1.1, -0.8], o); S.box(2.4, 3.6, 0.6, [0, 2.4, -1.8], { ...o, seed: 4 });
      for (const s of [-1, 1]) S.box(0.5, 1.6, 1.6, [s * 1.2, 1.4, -0.8], o);
      for (let i = 0; i < 5; i++) S.box(0.3, 0.5 + (i % 2) * 0.3, 0.3, [-0.9 + i * 0.45, 4.4, -1.8], { color: 0xb09a52, colorTop: 0xf0d27a, glow: 0.3 });
      ps.box(0, 0.25, 0, 3.5, 0.25, 2.5); ps.box(0, 1.2, -1.2, 1.3, 1.6, 0.9);
      ps.spot('boss:barrow', 0, 0.7, 2.2, 0);
    });

    // ---- the hall is a king's grave, and was furnished like one
    const kr = mulberry32(4117), S = ps.stone, W = ps.wood, Gl = ps.glowG;
    const rockO = { color: 0x7a725e, colorTop: 0xb0a88e, lumpy: 0.06, flat: true };
    const ang = (a: number, b: number): number => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    const DOOR = Math.PI, CAMP = Math.atan2(102 - K.z, -145 - K.x);
    const candle = (x: number, y: number, z: number, h: number): void => {
      W.cyl(0.05, 0.06, h, 6, [x, y, z], { color: 0xe9dfc2, colorTop: 0xfaf3dc });
      Gl.ico(0.055, 0, [x, y + h + 0.07, z, 0, 0, 0, 0.8, 1.5, 0.8], { color: C.glowHot });
    };
    // a ring of orthostats against the rock, every other pair bridged by a lintel, the old spirals cut in their faces
    const NO = 22;
    for (let i = 0; i < NO; i++) {
      const a = (i / NO) * TAU + 0.14;
      if (ang(a, DOOR) < 0.4) continue;
      const x = K.x + Math.cos(a) * 21.4, z = K.z + Math.sin(a) * 21.4;
      if (!H.caveOpen(x, z)) continue;
      const y = fy(x, z), top = H.ceilAt(x, z) - y, h = Math.min(top + 0.4, 5.6 + kr() * 2.4), w = 3.3 + kr() * 0.7;
      ps.at(x, y, z, Math.atan2(-Math.cos(a), -Math.sin(a)), 1, () => {
        S.box(w, h + 0.5, 0.95, [0, h / 2 - 0.25, 0, (kr() - 0.5) * 0.05, (kr() - 0.5) * 0.08, (kr() - 0.5) * 0.04], { ...rockO, seed: 4200 + i });
        ps.box(0, h / 2, 0, w / 2, h / 2, 0.5);
        if (i % 2 === 0) for (let k = 0; k < 30; k++) { const t = k * 0.5, rr = 0.07 + k * 0.021; Gl.box(0.07, 0.07, 0.03, [Math.cos(t) * rr, Math.min(h - 0.9, 3.3) + Math.sin(t) * rr, 0.5, 0, 0, t], { color: 0x6fc8e8 }); }
        else if (h > 4.6) S.box(w + 3.2, 0.8, 1.2, [w * 0.5 + 0.2, h + 0.1, 0, 0, 0, (kr() - 0.5) * 0.04], { ...rockO, seed: 4240 + i });
      });
    }
    // six sleepers on their biers in the aisle behind the pillars, a pale line of the old light round every lid
    let lain = 0;
    for (let i = 0; i < 10 && lain < 6; i++) {
      const a = ((i + 0.5) / 10) * TAU + 0.31;
      if (ang(a, DOOR) < 0.5 || ang(a, 0) < 0.55 || ang(a, CAMP) < 0.3) continue;
      const x = K.x + Math.cos(a) * 18.7, z = K.z + Math.sin(a) * 18.7;
      if (!H.caveOpen(x, z)) continue;
      const n = lain++;
      ps.at(x, fy(x, z), z, Math.atan2(-Math.cos(a), -Math.sin(a)) + Math.PI / 2, 1, () => {
        S.box(1.5, 0.3, 3.0, [0, 0.1, 0], rockO);
        S.box(1.15, 0.6, 2.6, [0, 0.52, 0], { ...rockO, seed: 4300 + n });
        S.box(1.3, 0.16, 2.75, [0, 0.9, 0], { color: 0x8a826c, colorTop: 0xc4bca0, flat: true });
        Gl.box(1.34, 0.035, 2.79, [0, 0.82, 0], { color: 0x8fd8ff });
        // the sleeper, carved: head, breast, the long line of the legs, a round shield and a sword laid along it
        S.ico(0.2, 1, [0, 1.12, 1.02, 0, 0, 0, 1, 0.8, 1.1], { color: 0x9a927a, colorTop: 0xc8c0a6 });
        S.ico(0.34, 1, [0, 1.06, 0.42, 0, 0, 0, 1.15, 0.5, 1.5], { color: 0x9a927a, colorTop: 0xc8c0a6 });
        S.ico(0.28, 1, [0, 1.02, -0.55, 0, 0, 0, 1.0, 0.45, 2.6], { color: 0x9a927a, colorTop: 0xc8c0a6 });
        W.cyl(0.36, 0.36, 0.07, 10, [0, 1.2, 0.3, 0.08, 0, 0], { color: n % 2 ? 0x3f6fae : 0x8a3f3a, colorTop: n % 2 ? 0x5a8fd0 : 0xb85a4a });
        W.cyl(0.09, 0.11, 0.06, 6, [0, 1.27, 0.3, 0.08, 0, 0], { color: C.brass });
        W.box(0.07, 0.03, 1.5, [0.34, 1.12, -0.2], { color: 0xb8bcc4 }); W.box(0.3, 0.04, 0.07, [0.34, 1.13, 0.42], { color: C.brass });
        candle(-0.5, 0.98, 1.2, 0.2 + kr() * 0.15); candle(0.52, 0.98, -1.2, 0.16 + kr() * 0.15);
        ps.box(0, 0.5, 0, 0.75, 0.5, 1.5);
      });
    }
    // grave goods heaped at the feet of the orthostats: jars, a spill of gold, shields and spears, and candles still burning
    for (let i = 0; i < NO; i++) {
      const a = (i / NO) * TAU + 0.14 + (kr() - 0.5) * 0.08;
      if (ang(a, DOOR) < 0.45 || ang(a, 0) < 0.3) continue;
      const x = K.x + Math.cos(a) * 20.2, z = K.z + Math.sin(a) * 20.2;
      if (!H.caveOpen(x, z)) continue;
      ps.at(x, fy(x, z), z, Math.atan2(-Math.cos(a), -Math.sin(a)), 1, () => {
        const kind = i % 4;
        if (kind === 0) {
          for (let k = 0; k < 3; k++) { const sc = 0.7 + kr() * 0.6, jx = -0.8 + k * 0.8 + (kr() - 0.5) * 0.2; W.lathe([[0, 0], [0.2, 0], [0.34, 0.3], [0.3, 0.62], [0.16, 0.74], [0.2, 0.84], [0, 0.84]], 8, [jx, 0, (kr() - 0.5) * 0.4, 0, 0, 0, sc, sc, sc], { color: [0x9a6a4a, 0x7a5a48, 0xa87a52][k], colorTop: 0xc49a6a, flat: true }); }
          candle(0.9, 0, 0.5, 0.3); candle(1.05, 0, 0.3, 0.2);
        } else if (kind === 1) {
          S.ico(0.7, 1, [0, 0.05, 0.1, 0, kr() * 6, 0, 1.3, 0.34, 1], { color: 0xb8922e, colorTop: 0xf0cf62, lumpy: 0.12, flat: true, glow: 0.12 });
          for (let k = 0; k < 9; k++) { const t = kr() * TAU, d = 0.5 + kr() * 0.7; W.cyl(0.07, 0.07, 0.025, 6, [Math.cos(t) * d, 0.02 + (d < 0.8 ? 0.16 : 0), 0.1 + Math.sin(t) * d * 0.7, kr() * 0.4, 0, kr() * 0.4], { color: 0xe8c04a, glow: 0.2 }); }
          W.cyl(0.19, 0.17, 0.14, 8, [0.1, 0.3, 0.1, 0.1, 0, 0.12], { color: 0xe8c04a, glow: 0.3 }, true);
          for (let k = 0; k < 5; k++) { const t = (k / 5) * TAU; W.cone(0.035, 0.1, 4, [0.1 + Math.cos(t) * 0.18, 0.43, 0.1 + Math.sin(t) * 0.18], { color: 0xf0cf62, glow: 0.3 }); }
        } else if (kind === 2) {
          W.cyl(0.62, 0.62, 0.08, 10, [-0.4, 0.62, -0.42, Math.PI / 2 - 0.28, 0, 0], { color: 0x3f6fae, colorTop: 0x5a8fd0 });
          W.cyl(0.16, 0.2, 0.08, 6, [-0.4, 0.64, -0.36, Math.PI / 2 - 0.28, 0, 0], { color: C.brass });
          for (const sx of [0.5, 0.85]) { W.limb(sx, 0, -0.1, sx + 0.1, 3.1, -0.5, 0.03, 0.03, 4, { color: 0x6a4e34 }); W.cone(0.06, 0.34, 4, [sx + 0.1, 3.1, -0.5, -0.13, 0, 0], { color: 0xb8bcc4 }); }
        } else {
          S.box(1.1, 0.5, 0.7, [0, 0.25, 0, 0, 0.2, 0], { ...rockO, seed: 4400 + i });
          W.lathe([[0, 0], [0.22, 0], [0.3, 0.1], [0.26, 0.14], [0, 0.05]], 8, [0, 0.5, 0], { color: 0x8a5a3a });
          for (let k = 0; k < 4; k++) candle(-0.42 + k * 0.28 + (kr() - 0.5) * 0.06, 0.5, 0.2 * (k % 2 ? 1 : -1), 0.14 + kr() * 0.22);
        }
      });
    }
    // banners down every pillar, the king's blue and his gold turn about
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.31, x = K.x + Math.cos(a) * 14.55, z = K.z + Math.sin(a) * 14.55, y = fy(x, z);
      ps.at(x, y, z, Math.atan2(-Math.cos(a), -Math.sin(a)), 1, () => {
        const blue = i % 2 === 0;
        W.box(1.25, 0.08, 0.08, [0, 6.6, 0], { color: 0x4a3626 });
        W.box(1.05, 2.9, 0.04, [0, 5.1, 0.02, 0.03, 0, 0], { color: blue ? 0x2f5590 : 0xb8882e, colorTop: blue ? 0x4d7fc4 : 0xe2b23c, sway: [0.5, 0.04] });
        W.box(1.05, 0.14, 0.05, [0, 6.2, 0.03], { color: blue ? 0xe2b23c : 0x2f5590 });
        for (let k = 0; k < 3; k++) W.cone(0.19, 0.42, 3, [-0.35 + k * 0.35, 3.66, 0.02, Math.PI, 0, 0, 1, 1, 0.12], { color: blue ? 0x2f5590 : 0xb8882e });
        for (let k = 0; k < 16; k++) { const t = k * 0.6, rr = 0.05 + k * 0.016; W.box(0.05, 0.05, 0.02, [Math.cos(t) * rr, 5.2 + Math.sin(t) * rr, 0.05, 0, 0, t], { color: blue ? 0xf0cf62 : 0x2f5590 }); }
      });
    }
    // a great wheel of candles hung over the middle of the floor on four chains
    {
      const cy = fy(K.x, K.z), roof = H.ceilAt(K.x, K.z) - cy, hy = Math.min(8.2, roof - 3);
      ps.at(K.x, cy, K.z, 0, 1, () => {
        for (let k = 0; k < 16; k++) {
          const t0 = (k / 16) * TAU, t1 = ((k + 1) / 16) * TAU;
          W.limb(Math.cos(t0) * 3.1, hy, Math.sin(t0) * 3.1, Math.cos(t1) * 3.1, hy, Math.sin(t1) * 3.1, 0.09, 0.09, 5, { color: C.iron });
          candle(Math.cos(t0) * 3.1, hy + 0.08, Math.sin(t0) * 3.1, 0.3 + (k % 3) * 0.08);
        }
        for (let k = 0; k < 4; k++) {
          const t = (k / 4) * TAU + 0.4;
          W.limb(Math.cos(t) * 3.1, hy, Math.sin(t) * 3.1, -Math.cos(t) * 3.1, hy, -Math.sin(t) * 3.1, 0.05, 0.05, 4, { color: C.iron });
          W.limb(Math.cos(t) * 3.1, hy, Math.sin(t) * 3.1, 0, Math.min(roof + 0.5, hy + 4.2), 0, 0.035, 0.035, 4, { color: C.iron });
        }
        W.limb(0, Math.min(roof + 0.5, hy + 4.2), 0, 0, roof + 0.6, 0, 0.05, 0.05, 4, { color: C.iron });
        Gl.ico(0.26, 1, [0, hy - 0.5, 0, 0, 0, 0, 1, 1.4, 1], { color: 0x8fd8ff });
        W.limb(0, hy, 0, 0, hy - 0.3, 0, 0.03, 0.03, 4, { color: C.iron });
        // and under it, the king's spiral set in the floor in pale stones
        for (let t = 2.6, k = 0; k < 190; k++) {
          const rr = 0.36 * t;
          if (rr > 8.6) break;
          const px = Math.cos(t) * rr, pz = Math.sin(t) * rr;
          S.box(0.56, 0.06, 0.42, [px, fy(K.x + px, K.z + pz) - cy - 0.008, pz, 0, -t, 0], { color: k % 6 === 0 ? 0xb8b094 : 0x8f876f, colorTop: k % 6 === 0 ? 0xe0d8bc : 0xb4ac92, flat: true, seed: 4500 + k });
          if (k % 6 === 0) Gl.box(0.12, 0.02, 0.12, [px, fy(K.x + px, K.z + pz) - cy + 0.028, pz, 0, -t + 0.78, 0], { color: 0x6fc8e8 });
          t += 0.66 / rr;
        }
      });
    }
  }

  // ---- the Cold Hearth: a ring of old stones standing watch
  {
    const ps = set('coldhearth'), R = U.room('cold_hearth');
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + 0.12, d = 32 + (i % 2) * 2.5, x = R.x + Math.cos(a) * d, z = R.z + Math.sin(a) * d;
      if (!H.caveOpen(x, z) || axis(x, z) < 1.3) continue;
      const h = 7 + (i % 3) * 2.5;
      ps.at(x, H.floorAt(x, z), z, -a, 1, () => {
        ps.stone.box(2.2, h, 1.3, [0, h / 2 - 0.5, 0, 0.03 * ((i % 5) - 2), 0, 0.04 * ((i % 3) - 1)], { color: 0x3e4258, colorTop: 0x7c84a4, lumpy: 0.14, seed: i });
        for (let q = 0; q < 3; q++) ps.glowG.cyl(0.16 + q * 0.14, 0.16 + q * 0.14, 0.03, 9, [0, h * 0.62, 0.68, Math.PI / 2, 0, 0], { color: 0x9ad0ff }, true);
        ps.box(0, h / 2, 0, 1.1, h / 2, 0.65);
      });
    }
  }

  // ---- glowworms on the roofs, like stars
  const pos: number[] = [], seed: number[] = [], colr: number[] = [];
  const starry = (cx: number, cz: number, rad: number, n: number, col: [number, number, number], minHead: number): void => {
    for (let i = 0; i < n; i++) {
      const a = r() * TAU, d = Math.sqrt(r()) * rad, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      if (!H.caveOpen(x, z) || H.isHole(x, z)) continue;
      const c = H.ceilAt(x, z);
      if (c - H.floorAt(x, z) < minHead) continue;
      // in clusters and trails, as glowworms are
      const cl = Math.sin(x * 0.31 + z * 0.17) * Math.sin(x * 0.11 - z * 0.29);
      if (cl < -0.15 && r() < 0.8) continue;
      pos.push(x, c - 0.12 - r() * 0.5, z);
      seed.push(r(), 0.6 + r() * 1.2);
      const v = 0.7 + r() * 0.6, w = r() < 0.12 ? 1 : 0;
      colr.push((col[0] + w * 0.4) * v, (col[1] + w * 0.2) * v, col[2] * v);
    }
  };
  for (const R of ROOMS) {
    const big = Math.max(R.r, R.rz ?? 0);
    if (R.zone === 'glowworm') starry(R.x, R.z, big, R.id === 'glow_sky' ? 5200 : 1500, [0.45, 0.95, 1.5], 5);
    else if (R.zone === 'roothalls') starry(R.x, R.z, big, R.id === 'root_fall' ? 2600 : 700, [0.6, 1.4, 1.0], 6);
    else if (R.zone === 'market') starry(R.x, R.z, big, 900, [1.4, 1.1, 0.6], 10);
    else if (R.zone === 'coldhearth') starry(R.x, R.z, big, 1400, [0.7, 0.9, 1.6], 10);
    else if (R.zone === 'drowned') starry(R.x, R.z, big, 600, [0.5, 1.3, 1.1], 6);
  }
  for (const T of TUNNELS) if (T.zone === 'glowworm' || T.zone === 'roothalls') for (let q = 0; q < T.pts.length - 1; q++) {
    const a = T.pts[q], b = T.pts[q + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(len / 10);
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; starry(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, T.w, 60, T.zone === 'glowworm' ? [0.45, 0.95, 1.5] : [0.6, 1.4, 1.0], 3); }
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  sg.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 2));
  sg.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  const stars = new THREE.Points(sg, new THREE.ShaderMaterial({
    uniforms: { uTime: G.uTime, uCamPos: G.uCamPos, uScale: { value: 1700 }, uSwirl: { value: 0 }, uSwirlAt: { value: new THREE.Vector4(115, 130, -110, 26) } },
    vertexShader: /* glsl */ `
      attribute vec2 aSeed; attribute vec3 color;
      uniform float uTime; uniform float uScale; uniform float uSwirl; uniform vec4 uSwirlAt;
      varying vec3 vCol; varying float vTw;
      void main() {
        vec3 p = position;
        // the glowworm sky: near the flame they let go of the roof and wheel in one great cloud
        float near = 1.0 - smoothstep(uSwirlAt.w * 1.2, uSwirlAt.w * 1.7, distance(p.xz, uSwirlAt.xz));
        float k = uSwirl * near;
        // three spiral arms winding down toward the flame, like a slow whirlpool of stars
        float rr = 0.12 + 0.88 * fract(aSeed.x * 7.31);
        float arm = floor(aSeed.x * 3.0) / 3.0 * 6.2831 + (fract(aSeed.x * 91.7) - 0.5) * 0.9;
        float a = arm + rr * 4.2 - uTime * (0.55 + 0.25 * (1.0 - rr)) + sin(uTime * 0.7 + aSeed.x * 30.0) * 0.08;
        float rad = uSwirlAt.w * rr;
        float fy = uSwirlAt.y - (1.0 - rr) * (1.0 - rr) * 15.0 + sin(a * 2.0 + aSeed.y * 5.0) * 1.2 + (fract(aSeed.x * 3.7) - 0.5) * 3.0;
        vec3 q = vec3(uSwirlAt.x + cos(a) * rad, fy, uSwirlAt.z + sin(a) * rad);
        p = mix(p, q, k * k * (3.0 - 2.0 * k));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float tw = 0.6 + 0.4 * sin(uTime * (0.8 + aSeed.y) + aSeed.x * 40.0);
        vTw = tw; vCol = color;
        gl_PointSize = clamp(uScale * (0.1 + 0.07 * aSeed.y) * (0.7 + 0.5 * tw) * (1.0 + k * 0.7) / -mv.z, 2.5, 44.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vCol; varying float vTw;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float core = smoothstep(0.42, 0.0, d), halo = smoothstep(1.0, 0.0, d);
        gl_FragColor = vec4(vCol * (core * 2.6 + halo * halo * 0.5) * vTw, 1.0);
      }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  stars.frustumCulled = false;
  stars.name = 'glowworms';
  pool(-170, -28, 16, 0xe8683a, 0.7);
  for (const [x, z] of [[-52, 28], [-66, 12], [-56, -4], [-38, 2], [-36, 20]]) pool(x, z, 14, 0xffc878, 0.8);
  return { sets, stars, glows };
}
