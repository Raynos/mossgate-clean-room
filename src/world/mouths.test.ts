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
  it('cut no hole in the land where the floor under it is the turf', () => {
    const n = H.n, m = n - 1, bad: string[] = [];
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
      if (H.hole[j * m + i] !== 1) continue;
      const ks = [j * n + i, j * n + i + 1, (j + 1) * n + i, (j + 1) * n + i + 1];
      if (ks.every((k) => Math.abs(H.surf[k] - H.floor[k]) <= 0.05)) bad.push(`${(-HALF + i * CELL).toFixed(1)}, ${(-HALF + j * CELL).toFixed(1)}`);
    }
    expect(bad).toEqual([]);
  });

  it('walk from the hillside through the barrow door to the first landing with no step, lip or gap', () => {
    // down the trench (south-east to north-west), on its line and a stride to either side
    for (const off of [-0.7, 0, 0.7]) {
      const w = walk([[-176 + off, 170 + off], [-182 + off, 174 + off], [-190 + off, 182 + off]]);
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
});
