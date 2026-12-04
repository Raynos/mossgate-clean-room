// The mill stream's water lies in its bed: at every step of the ribbon as drawn, the land at each of its edges stands
// no more than a hand below the water there, so nowhere does the water hang over the ground as a slab (below the weir
// the east side stood 2 to 4 m over the land, and through the ford the lane's cutting had taken its bank).
import { describe, expect, it } from 'vitest';
import { streamRibbon, waterAt } from '../render/water';
import { Heights } from './heights';
import { roadDist, STREAM, streamBed } from './layout';

const H = new Heights();
H.bakeSurface();

/** How far the land may lie under the water at the ribbon's edge (m). */
const SLACK = 0.15;
/**
 * From just below the weir's foot (the weir step ends at f 2.1 of the stream's seven legs) down to the bog. Above it
 * the mill reach, the chute and the weir are left out: the race is walled and silled with dressed stone there, which
 * the height field does not hold, and they are drawn as they were.
 */
const FROM = 2.15 / (STREAM.length - 1);

describe('the mill stream below the weir', () => {
  const ribbon = streamRibbon(H).filter((s) => s.t >= FROM);
  // the ford pool ends where the water first falls a metre under its level below the weir, and the cascade begins
  const poolY = streamBed(FROM) + 0.32;
  const poolEnd = ribbon.find((s) => s.y < poolY - 1)?.t ?? 1;

  it('is drawn on from the weir down to the bog', () => {
    expect(ribbon.length).toBeGreaterThan(40);
    expect(poolEnd).toBeLessThan(1);
  });

  it('has land under both edges of its water at every step, but where a road wades into it or more water lies on', () => {
    const bad: string[] = [];
    for (const s of ribbon) {
      for (const [side, e] of [['left', s.l], ['right', s.r]] as const) {
        // (where a road runs into the water, as the lane into the ford, the water's edge is the road and lies over it)
        if (roadDist(e[0], e[1]) < 0.5) continue;
        const g = H.h(e[0], e[1]);
        // (or it runs on into more water: across the inside of the ford's elbow, or into the bog)
        const out = side === 'left' ? -1 : 1, bx = e[0] + s.dz * out * 0.3, bz = e[1] - s.dx * out * 0.3;
        if (g < s.y - SLACK && waterAt(H, bx, bz) < s.y - SLACK) bad.push(`t ${s.t.toFixed(3)} ${side} (${e[0].toFixed(1)}, ${e[1].toFixed(1)}): land ${g.toFixed(2)} under water ${s.y.toFixed(2)}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('does not lie on a road below the ford pool', () => {
    const bad: string[] = [];
    for (const s of ribbon) {
      if (s.t <= poolEnd) continue;
      for (let k = 0; k <= 8; k++) {
        const x = s.l[0] + (s.r[0] - s.l[0]) * (k / 8), z = s.l[1] + (s.r[1] - s.l[1]) * (k / 8);
        if (roadDist(x, z) < 0) bad.push(`t ${s.t.toFixed(3)} (${x.toFixed(1)}, ${z.toFixed(1)})`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('is water to a hero wherever it is drawn over land', () => {
    const bad: string[] = [];
    for (const s of ribbon) {
      for (const e of [s.l, s.r]) {
        for (const k of [0.25, 0.5, 0.75]) {
          const x = s.x + (e[0] - s.x) * k, z = s.z + (e[1] - s.z) * k;
          if (H.h(x, z) >= s.y - 0.02) continue;
          const w = waterAt(H, x, z);
          if (Math.abs(w - s.y) > 0.3) bad.push(`t ${s.t.toFixed(3)} (${x.toFixed(1)}, ${z.toFixed(1)}): drawn ${s.y.toFixed(2)}, waterAt ${w.toFixed(2)}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });
});
