// Ways under the hills that a fresh play-through found closed (docs/PLAYTHROUGH-R1.md).
import { describe, expect, it } from 'vitest';
import { Heights } from './heights';
import { Under } from './under';

const H = new Heights();
H.bakeSurface();
new Under(H).build();

describe('the market passage into the Drowned Places', () => {
  // Problem 16: the passage stopped at the hall's rim, where a 1.2 m sill of the hall's rough edge stood across it
  // at (122, 167). It could be jumped from inside the hall and not walked from the market side.
  it('walks down into the hall with no sill, either way', () => {
    const ux = 0.786, uz = 0.618; // along the passage's last leg, from (118, 164) toward the hall's middle
    for (const side of [-1.5, 0, 1.5]) {
      let prev = NaN;
      for (let t = -8; t <= 22; t += 0.5) {
        const x = 118 + ux * t - uz * side, z = 164 + uz * t + ux * side, f = H.floorAt(x, z);
        expect(H.caveOpen(x, z)).toBe(true);
        expect(H.ceilAt(x, z) - f).toBeGreaterThan(3);
        // no half-metre step is steeper than 45 degrees, up or down (the hero climbs 56; the sill was 1.2 m sheer)
        if (!Number.isNaN(prev)) expect(Math.abs(f - prev)).toBeLessThan(0.5);
        // and past the passage's last point (floor 120.6) the way never climbs again: the sill stood at 122.1
        if (t >= 0) expect(f).toBeLessThan(121.1);
        prev = f;
      }
    }
  });
});
