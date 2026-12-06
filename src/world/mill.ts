// The Sunken Mill, under the bog: a drowned mill house, a stone quay with its
// cold hearth, and the great wheel still turning in black water.
import * as THREE from 'three';
import { Geo } from '../art/geo';
import { C, PropSet, barrel, crate } from '../art/kit';
import { toon } from '../render/toon';
import type { Heights } from './heights';

/** The wheel's axle: it runs east into the mill wall. */
export const WHEEL = { x: 206.5, y: 123.6, z: 212, r: 10.5, width: 3.4 };
/** The quay where the mill hearth stands (and Grindle holds court). */
export const QUAY = { x: 189, z: 228, y: 121.3, hx: 11, hz: 6.5 };
const WATER = 120.5;

export function buildSunkenMill(H: Heights): { ps: PropSet; wheel: THREE.Group } {
  const ps = new PropSet();
  const S = ps.stone, W = ps.wood;
  const wall = { color: 0x4a5a58, colorTop: 0x7c9088, lumpy: 0.1 };
  const wet = { color: 0x35423f, colorTop: 0x5e7068, lumpy: 0.08 };

  // ---- the quay: old flagstones a hand above the water, steps down into it
  {
    const q = QUAY;
    S.box(q.hx * 2, 3.1, q.hz * 2, [q.x, q.y - 1.65, q.z], { color: 0x2c3836, colorTop: 0x3a4744, lumpy: 0.06, seed: 3 });
    // worn flags, each a shade of its own, with dark joints between
    const tones = [0x56645e, 0x4c5a56, 0x606e64, 0x525f58, 0x5a6a62];
    for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) {
      const w = (q.hx * 2) / 7, d = (q.hz * 2) / 4, k = (i * 5 + j * 3) % 5;
      S.box(w - 0.16, 0.22, d - 0.16, [q.x - q.hx + w * (i + 0.5), q.y - 0.1 - (k % 2) * 0.025, q.z - q.hz + d * (j + 0.5), 0, ((k - 2) * 0.012), 0], { color: 0x34413e, colorTop: tones[k], lumpy: 0.035, seed: i * 9 + j, flat: true });
    }
    ps.box(q.x, q.y - 1.6, q.z, q.hx, 1.6, q.hz);
    for (let i = 0; i < 4; i++) {
      S.box(7, 0.45, 1.1, [q.x - 1, q.y - 0.3 - i * 0.42, q.z - q.hz - 0.5 - i * 1.0], { color: 0x414e4a, colorTop: 0x7c8c82, lumpy: 0.04, seed: 10 + i });
    }
    ps.ramp(q.x - 1, q.y, q.z - q.hz, q.x - 1, q.y - 2.0, q.z - q.hz - 4.6, 3.5, 0.4);
    // mooring posts, sacks and barrels left when the water came
    for (const [dx, dz] of [[-9.5, -5.6], [-4, -5.8], [5, -5.8], [9.6, -5.5]] as const) {
      W.limb(q.x + dx, q.y - 2, q.z + dz, q.x + dx + 0.06, q.y + 1.1, q.z + dz, 0.2, 0.17, 6, { color: 0x3c3226, colorTop: 0x6a5238 });
      ps.cyl(q.x + dx, q.y + 0.4, q.z + dz, 0.22, 0.7);
    }
    ps.at(q.x + 7.2, q.y, q.z + 3.2, 0.4, 1, () => { barrel(ps, 0, 0); barrel(ps, 1.0, 0.3); crate(ps, -1.2, 0.2); crate(ps, -1.1, 0.3, 0.7, 0.5, 0.3); });
    ps.at(q.x - 8, q.y, q.z + 3.6, -0.3, 1, () => { crate(ps, 0, 0, 0, 0.9); barrel(ps, 1.2, -0.2); });
    ps.spot('boss:mill', q.x - 2, q.y, q.z + 1.5, Math.PI);
  }

  // ---- the mill house: a tall drowned wall on the east side, the axle running into it
  {
    const x = WHEEL.x + WHEEL.width / 2 + 2.6, z0 = 196, z1 = 228, base = H.floorAt(x - 2, 212) - 1, top = WHEEL.y + 15;
    // A deep masonry wall with genuine openings; the reveal catches the water light.
    const sill = [{ y: WHEEL.y + 1.5 }, { y: WHEEL.y + 8 }];
    const windows = [200, 224];
    const stoneBand = (lo: number, hi: number, from: number, to: number) => {
      if (hi <= lo || to <= from) return;
      S.box(2.4, hi - lo, to - from, [x, (lo + hi) / 2, (from + to) / 2], { ...wall, seed: Math.round(lo + from) });
    };
    let bottom = base;
    for (const { y } of sill) {
      stoneBand(bottom, y - 1.4, z0, z1);
      let start = z0;
      for (const z of windows) {
        stoneBand(y - 1.4, y + 1.55, start, z - 1.12);
        start = z + 1.12;
        S.box(0.3, 2.85, 2.14, [x + 0.87, y, z], { color: 0x46341f, colorTop: 0xdd9946, glow: 0.28 });
        for (const side of [-1, 1]) {
          for (let j = 0; j < 3; j++) S.box(1.36, 0.61, 0.34, [x - 0.85, y - 1.13 + j * 0.62, z + side * 1.06], wet);
        }
        for (let j = 0; j < 7; j++) {
          const angle = (j + 0.5) * Math.PI / 7;
          S.box(1.38, 0.44, 0.57, [x - 0.85, y + 0.3 + 1.11 * Math.sin(angle), z + 1.11 * Math.cos(angle), angle, 0, 0], { ...wall, seed: j });
        }
        W.box(0.25, 2.65, 0.14, [x + 0.18, y - 0.04, z], { color: 0x392f26 });
        S.box(1.1, 0.4, 2.75, [x - 1.12, y - 1.53, z], { color: 0x607366, colorTop: 0x9da98c });
      }
      stoneBand(y - 1.4, y + 1.55, start, z1);
      bottom = y + 1.55;
    }
    stoneBand(bottom, top, z0, z1);
    ps.box(x, (top + base) / 2, (z0 + z1) / 2, 1.2, (top - base) / 2, (z1 - z0) / 2);
    for (const z of [198, 205.5, 218.5, 226]) S.box(1.6, top - base - 4, 1.8, [x - 1.6, (top + base) / 2 - 2, z, 0, 0, 0.05], { ...wet, seed: Math.round(z) });
    for (let i = 0; i < 7; i++) {
      const crest = top + 0.4 + (i % 3) * 0.5, z = z0 + 2.4 + i * 4.5;
      const h = 1.2 + (i % 3) * 1.1;
      S.box(2.5, h, 3.2, [x, crest, z], { ...wall, seed: 30 + i });
      ps.leaf.ico(1, 0, [x - 0.3, crest + h / 2, z, 0, i, 0, 1.3, 0.38, 1.8], { color: 0x516539, colorTop: 0x93a948, lumpy: 0.1 });
      ps.leaf.sweep([[x - 1.27, crest + h / 2, z, 0.29], [x - 1.38, crest - 0.5, z + 0.23, 0.24], [x - 1.32, crest - 1.7 - i % 3, z + 0.09, 0.04]], 5, { color: 0x465c34, colorTop: 0x819348 });
    }
    // the bearing block the axle sits in, and the launder that still spills on the wheel
    S.box(2.2, 3.2, 3.2, [x - 1.9, WHEEL.y - 0.4, WHEEL.z], { color: 0x3a4644, colorTop: 0x6c7c74, lumpy: 0.05 });
    W.box(WHEEL.width + 4.4, 0.3, 2.0, [WHEEL.x + 1.4, WHEEL.y + WHEEL.r + 2.3, WHEEL.z - 1.2, 0, 0, -0.06], { color: 0x3c3226, colorTop: 0x6a5238 });
    for (const s of [-1, 1]) W.box(WHEEL.width + 4.4, 0.7, 0.16, [WHEEL.x + 1.4, WHEEL.y + WHEEL.r + 2.6, WHEEL.z - 1.2 + s * 0.95, 0, 0, -0.06], { color: 0x3c3226, colorTop: 0x5a4630 });
    for (const dx of [-1.2, 2.6]) W.limb(WHEEL.x + dx, WHEEL.y + WHEEL.r + 2.2, WHEEL.z - 1.2, x - 0.8, WHEEL.y + WHEEL.r - 1.5, WHEEL.z - 1.2, 0.14, 0.12, 5, { color: 0x3c3226 });
    ps.spot('mill:launder', WHEEL.x - 0.9, WHEEL.y + WHEEL.r + 2.1, WHEEL.z - 1.2);
  }
  // the outer bearing: a stone pier standing in the water on the wheel's west side
  {
    const x = WHEEL.x - WHEEL.width / 2 - 1.5, base = H.floorAt(x, WHEEL.z) - 1;
    S.box(1.8, WHEEL.y + 0.6 - base, 3.0, [x, (WHEEL.y + 0.6 + base) / 2, WHEEL.z, 0, 0, -0.02], { ...wet, seed: 8 });
    S.box(2.2, 0.5, 3.4, [x, WHEEL.y + 0.8, WHEEL.z], { color: 0x5e7068, colorTop: 0x8a9a8e, lumpy: 0.04 });
    ps.box(x, (WHEEL.y + 0.6 + base) / 2, WHEEL.z, 0.9, (WHEEL.y + 0.6 - base) / 2, 1.5);
  }

  // ---- drowned things in the hall: column stumps, a sunk cart, millstones like stepping stones
  const stones: [number, number, number][] = [[196, 200, 1.5], [192.5, 204.5, 1.3], [189.5, 209.5, 1.6], [187.5, 215, 1.3], [188, 220, 1.5]];
  stones.forEach(([x, z, r], i) => {
    S.cyl(r, r * 1.04, 0.5, 12, [x, WATER - 0.22, z, (i % 2) * 0.05, i, 0.04], { color: 0x5a6860, colorTop: 0x94a498, lumpy: 0.03, flat: true });
    S.cyl(0.28, 0.28, 0.52, 6, [x, WATER - 0.21, z], { color: 0x20282a });
    S.cyl(r * 0.7, r * 0.9, 2.2, 8, [x, WATER - 2.4, z], { ...wet, seed: i });
    ps.cyl(x, WATER - 0.1, z, r, 0.36);
  });
  for (const [x, z, h, lean] of [[182, 203, 5, 0.06], [178, 212, 2.2, 0.2], [201, 199, 6.5, -0.04], [180, 222, 3.4, -0.1], [213, 232, 4, 0.08]] as const) {
    const b = H.floorAt(x, z);
    S.cyl(0.8, 0.95, h + WATER - b, 8, [x, b - 0.3, z, lean, 0, lean * 0.6], { ...wet, seed: Math.round(x) });
    S.cyl(1.05, 0.85, 0.5, 8, [x + lean * 2, WATER + h - 0.3, z + lean * 3, lean, 0, lean * 0.6], { color: 0x5e7068, colorTop: 0x8a9a8e, flat: true });
    ps.cyl(x, WATER + h / 2 - 1, z, 0.9, h / 2 + 1);
  }

  // ---- the wheel
  const wheel = new THREE.Group();
  const g = new Geo();
  const R = WHEEL.r, wd = WHEEL.width, N = 20;
  const dark = { color: 0x3a2e22, colorTop: 0x66503a, lumpy: 0.03 };
  // axle along local x
  g.cyl(0.55, 0.55, wd + 6, 8, [-(wd + 6) / 2, 0, 0, 0, 0, -Math.PI / 2], { color: 0x2e241a, colorTop: 0x4a3a2a });
  g.cyl(1.25, 1.25, wd + 0.5, 10, [-(wd + 0.5) / 2, 0, 0, 0, 0, -Math.PI / 2], { color: 0x3a2e22, colorTop: 0x5a4630 });
  for (const s of [-1, 1]) {
    const x = s * wd / 2;
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2, am = (a0 + a1) / 2;
      const len = 2 * R * Math.sin(Math.PI / N) + 0.25;
      // rim: outer and inner felloes
      g.box(0.34, 0.62, len, [x, Math.cos(am) * R * Math.cos(Math.PI / N), Math.sin(am) * R * Math.cos(Math.PI / N), am, 0, 0], { ...dark, seed: i });
      g.box(0.3, 0.4, len * 0.82, [x, Math.cos(am) * R * 0.8, Math.sin(am) * R * 0.8, am, 0, 0], { ...dark, seed: i + 40 });
      if (i % 2 === 0) g.box(0.26, R - 1.0, 0.36, [x, Math.cos(a0) * (R / 2 + 0.5), Math.sin(a0) * (R / 2 + 0.5), a0, 0, 0], { ...dark, seed: i + 80 });
      // Iron nail heads pull each stave to the rim. A diagonal knee ties the spoke to its neighbour.
      g.cyl(0.17, 0.2, 0.16, 6, [x + s * 0.17, Math.cos(a0) * R, Math.sin(a0) * R, 0, 0, -s * Math.PI / 2], { color: 0x826842, colorTop: 0xb7a273 });
      if (i % 2 === 0) g.limb(x, Math.cos(a0) * R * 0.53, Math.sin(a0) * R * 0.53, x, Math.cos(a1) * R * 0.81, Math.sin(a1) * R * 0.81, 0.16, 0.15, 5, dark);
    }
    // iron straps
    g.cyl(1.5, 1.5, 0.12, 12, [x - 0.06, 0, 0, 0, 0, -Math.PI / 2], { color: C.iron });
  }
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    // paddles: boards across the rim, green with weed at their tips
    g.box(wd + 0.2, 1.9, 0.14, [0, Math.cos(a) * (R - 0.5), Math.sin(a) * (R - 0.5), a, 0, 0], { color: 0x3c3428, colorTop: 0x5a6a44, lumpy: 0.02, seed: i + 120 });
    if (i % 3 === 0) g.ico(0.5, 1, [(i % 2 ? 1 : -1) * wd * 0.3, Math.cos(a) * (R + 0.2), Math.sin(a) * (R + 0.2), 0, 0, 0, 1.2, 0.5, 1.0], { color: 0x3f7a4a, colorTop: 0x7fc06a, lumpy: 0.25 });
  }
  const mesh = new THREE.Mesh(g.build(), toon({ vertexColors: true, mottle: 0.35, rim: 0.25 }));
  mesh.frustumCulled = false;
  wheel.add(mesh);
  wheel.position.set(WHEEL.x, WHEEL.y, WHEEL.z);
  wheel.name = 'millwheel';
  return { ps, wheel };
}
