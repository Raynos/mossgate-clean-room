// The walk-in mouths of the ways under the hills: the Great Barrow's door on the downs and the Long Stair's at the
// well. The land is cut away only where a mouth's floor has sunk under the turf; round a mouth's first point, where its
// floor is the turf, a hole showed the cave's bare floor at the land's own height, a grid-stepped brown patch with the
// barrow's offerings standing on it.
import { describe, expect, it } from 'vitest';
import { CELL, Heights } from './heights';
import { HALF } from './layout';
import { Under, WELL } from './under';

const H = new Heights();
H.bakeSurface();
const U = new Under(H);
U.build();

/** Walk the ground a hero stands on along a line, a quarter metre at a time: the biggest step, and where it ends. */
function walk(pts: [number, number][]): { worst: number; at: string; end: [number, number, number] } {
  let y = H.h(pts[0][0], pts[0][1]), worst = 0, at = '', x = pts[0][0], z = pts[0][1];
  for (let q = 0; q < pts.length - 1; q++) {
    const [ax, az] = pts[q], [bx, bz] = pts[q + 1], len = Math.hypot(bx - ax, bz - az);
    for (let s = 0.25; s <= len + 1e-6; s += 0.25) {
      x = ax + (bx - ax) * (s / len); z = az + (bz - az) * (s / len);
      const g = H.ground(x, y + 0.3, z);
      if (Math.abs(g - y) > worst) { worst = Math.abs(g - y); at = `${x.toFixed(2)}, ${z.toFixed(2)}`; }
      y = g;
    }
  }
  return { worst, at, end: [x, y, z] };
}

describe('the mouths under the hills', () => {
  // each cell of the land is drawn as two triangles, (i,j) (i+1,j) (i,j+1) and (i+1,j) (i,j+1) (i+1,j+1)
  const n = H.n, m = n - 1;
  const halves = (i: number, j: number): [number, number, number][] => [[j * n + i, j * n + i + 1, (j + 1) * n + i], [j * n + i + 1, (j + 1) * n + i, (j + 1) * n + i + 1]];
  const cutAt = (i: number, j: number, half: number) => H.isHole(-HALF + (i + (half ? 2 : 1) / 3) * CELL, -HALF + (j + (half ? 2 : 1) / 3) * CELL);

  it('cut no hole in the land where the floor under it is the turf', () => {
    // (the cave's bare floor was drawn there at the land's own height: before the barrow door, and in ragged teeth
    // down both lips of its cutting, where a cell was cut whole for one sunken corner)
    const bad: string[] = [];
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
      if (!H.hole[j * m + i]) continue;
      halves(i, j).forEach((ks, half) => {
        if (cutAt(i, j, half) && ks.every((k) => Math.abs(H.surf[k] - H.floor[k]) <= 0.05)) bad.push(`${(-HALF + i * CELL).toFixed(1)}, ${(-HALF + j * CELL).toFixed(1)} ${half ? 'B' : 'A'}`);
      });
    }
    expect(bad).toEqual([]);
  });

  it("meet the land with no crack where a mouth's cut half-cell borders the land", () => {
    // every edge between a cut triangle and one of land: the floor there is the turf, so neither foot nor eye finds a
    // gap; or, at the head of the cut where it goes under, the cave's roof is under the turf and a wall stands between
    const bad: string[] = [];
    const tri = new Map<string, boolean[]>();
    for (const [x0, x1, z0, z1] of [[-205, -165, 155, 200], [0, 45, -25, 15]]) {
      const i0 = Math.floor((x0 + HALF) / CELL), i1 = Math.floor((x1 + HALF) / CELL), j0 = Math.floor((z0 + HALF) / CELL), j1 = Math.floor((z1 + HALF) / CELL);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        halves(i, j).forEach((ks, half) => {
          const cut = cutAt(i, j, half);
          for (const [a, b] of [[ks[0], ks[1]], [ks[1], ks[2]], [ks[0], ks[2]]]) {
            const key = `${Math.min(a, b)}:${Math.max(a, b)}`;
            tri.set(key, [...(tri.get(key) ?? []), cut]);
          }
        });
      }
    }
    for (const [key, sides] of tri) {
      if (sides.length !== 2 || sides[0] === sides[1]) continue;
      for (const k of key.split(':').map(Number)) {
        if (Math.abs(H.floor[k] - H.surf[k]) > 0.01 && !(H.ceil[k] < H.surf[k] - 0.05)) bad.push(`${(-HALF + (k % n) * CELL).toFixed(1)}, ${(-HALF + Math.floor(k / n) * CELL).toFixed(1)}: floor ${H.floor[k].toFixed(2)} turf ${H.surf[k].toFixed(2)}`);
      }
    }
    expect([...new Set(bad)]).toEqual([]);
  });

  it("walk down both lips of the barrow's cutting on the turf, with no step or gap", () => {
    // along the cutting (BARROW_TRENCH: from (-182, 174) north-west), a stride and two outside its stones
    const ux = -Math.SQRT1_2, uz = Math.SQRT1_2, vx = Math.SQRT1_2, vz = Math.SQRT1_2;
    for (const t of [-4.5, -3.5, 3.5, 4.5]) {
      const w = walk([[-182 + ux * -3 + vx * t, 174 + uz * -3 + vz * t], [-182 + ux * 11 + vx * t, 174 + uz * 11 + vz * t]]);
      expect(w.worst, `t ${t}: at ${w.at}`).toBeLessThan(0.4);
    }
  });

  it('walk from the hillside through the barrow door to its first landing (barrow_step1) with no step, lip or gap', () => {
    // down the trench (south-east to north-west), on its line and a stride to either side
    for (const off of [-0.7, 0, 0.7]) {
      const w = walk([[-176 + off, 170 + off], [-182 + off, 174 + off], [-190.6 + off, 181 + off]]);
      expect(w.worst, `${off}: at ${w.at}`).toBeLessThan(0.4);
      // and the hero is on the land at the start and under the hills at the landing
      expect(U.isUnder(-176 + off, H.h(-176 + off, 170 + off) + 0.1, 170 + off)).toBe(false);
      expect(U.isUnder(w.end[0], w.end[1] + 0.1, w.end[2]), `${off}: under at the landing`).toBe(true);
    }
  });

  it('walk from the well-house floor down the Long Stair\'s first flights with no step, lip or gap', () => {
    for (const off of [-0.8, 0, 0.8]) {
      const w = walk([[WELL[0] - 5, WELL[1] + off], [WELL[0], WELL[1] + off], [WELL[0] + 4.5, WELL[1] - 0.3 + off], [WELL[0] + 12, WELL[1] - 0.8 + off]]);
      expect(w.worst, `${off}: at ${w.at}`).toBeLessThan(0.4);
      expect(U.isUnder(w.end[0], w.end[1] + 0.1, w.end[2]), `${off}: under on the stair`).toBe(true);
    }
  });

  it('classifies the shallow King’s Hall roof and the ground above from the baked shell', () => {
    const x = -140, z = 120;
    const ceiling = H.ceilAt(x, z), surface = H.h(x, z), floor = H.floorAt(x, z);
    expect(H.isHole(x, z)).toBe(false);
    expect(surface - ceiling).toBeLessThan(9);
    expect(U.isUnder(x, ceiling, z)).toBe(true);
    expect(U.isUnder(x, floor, z)).toBe(true);
    expect(U.isUnder(x, floor - 0.2, z)).toBe(false);
    expect(U.isUnder(x, (ceiling + surface) / 2, z)).toBe(false);
    expect(U.isUnder(x, surface, z)).toBe(false);
  });

  it('keeps the root shaft below the open rim in the cave and the air above it outside', () => {
    const x = -36.5, z = 5.5;
    const surface = H.h(x, z);
    expect(H.isHole(x, z)).toBe(true);
    expect(U.isUnder(x, surface - 0.5, z)).toBe(true);
    expect(U.isUnder(x, surface + 0.5, z)).toBe(false);
  });
});
