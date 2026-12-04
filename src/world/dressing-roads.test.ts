// A dressed group every 40 to 60 m of road (BORROW-R1 borrow 4).
import { describe, expect, it } from 'vitest';
import { buildDressingParts } from './dressing';
import { WAY_MOST, roadDressed, waymarkStations } from './dressing-roads';
import { Heights } from './heights';
import { ROADS, roadDist } from './layout';

const H = new Heights();
H.bakeSurface();
const { ps, parts } = buildDressingParts(H);
const mine = parts.find((p) => p.name === 'waymarks')!;
const before = ps.colliders.slice(0, mine.colliders[0]);
const marks = waymarkStations(H, before);

describe('waymarks', () => {
  it('stand on the verge: off every road, a stride or two from the one they mark, on ground a hero can walk up to', () => {
    expect(marks.length).toBeGreaterThan(12);
    for (const w of marks) {
      expect(roadDist(w.x, w.z), `${w.x.toFixed(0)},${w.z.toFixed(0)} is off the road`).toBeGreaterThan(1.4);
      expect(Math.hypot(w.x - w.rx, w.z - w.rz)).toBeLessThan(ROADS[w.road].w + 2);
      expect(Math.abs(H.h(w.x, w.z) - H.h(w.rx, w.rz))).toBeLessThan(2.6);
    }
  });

  it('leave no road bare for more than 60 m', () => {
    const bare: string[] = [];
    ROADS.forEach((R, road) => {
      if (R.ys) return;
      let since = 0, from = R.pts[0];
      for (let q = 0; q < R.pts.length - 1; q++) {
        const a = R.pts[q], b = R.pts[q + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let d = 0; d < len; d += 2) {
          const x = a[0] + ((b[0] - a[0]) * d) / len, z = a[1] + ((b[1] - a[1]) * d) / len;
          if (roadDressed(x, z, before) || marks.some((w) => Math.hypot(w.rx - x, w.rz - z) < 3)) { since = 0; from = [x, z]; continue; }
          since += 2;
          if (since === WAY_MOST + 2) bare.push(`road ${road} from ${from[0].toFixed(0)},${from[1].toFixed(0)}`);
        }
      }
    });
    expect(bare).toEqual([]);
  });

  it('are built where the stations say, each with something solid', () => {
    expect(mine.colliders[1] - mine.colliders[0]).toBeGreaterThanOrEqual(marks.length);
    for (const w of marks) {
      expect(ps.colliders.slice(mine.colliders[0]).some((c) => c.type === 'cyl' && Math.hypot(c.x - w.x, c.z - w.z) < 0.05), `stone at ${w.x.toFixed(0)},${w.z.toFixed(0)}`).toBe(true);
    }
  });
});
