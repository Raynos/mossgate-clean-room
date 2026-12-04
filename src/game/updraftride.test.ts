import { describe, expect, it } from 'vitest';
import { FIRES } from '../data/roster';
import { Heights } from '../world/heights';
import { Under } from '../world/under';
import { UPDRAFT_FIRE, UPDRAFT_FOOT, UPDRAFT_TOP, updraftAt, updraftPath, updraftSecs } from './updraftride';

const H = new Heights();
H.bakeSurface();
new Under(H);
const { x: fx, z: fz } = UPDRAFT_FOOT, { x: tx, z: tz } = UPDRAFT_TOP;
const path = updraftPath({ floor: H.floorAt(fx, fz), roof: H.ceilAt(fx, fz), pit: H.h(fx, fz), rim: H.h(tx, tz) });

describe('the warm wind out of the Updraft Hall (problem 31)', () => {
  it('opens with the Updraft Hall lantern', () => {
    expect(UPDRAFT_FIRE in FIRES).toBe(true);
  });

  it('starts on the hall floor, under the hills, with room to stand', () => {
    expect(H.caveOpen(fx, fz)).toBe(true);
    expect(H.ceilAt(fx, fz) - H.floorAt(fx, fz)).toBeGreaterThan(20);
    expect(path.pts[0][1]).toBeCloseTo(H.floorAt(fx, fz) + 0.1, 3);
  });

  it('sets you down on walkable ground on the rim, a few steps from Flint', () => {
    const end = path.pts[path.pts.length - 1];
    expect(Math.hypot(end[0] - 114, end[2] + 96)).toBeLessThan(8);
    expect(end[1] - H.h(end[0], end[2])).toBeGreaterThan(0);
    expect(end[1] - H.h(end[0], end[2])).toBeLessThan(0.5);
    // flat enough to stand on, all round the landing (not the quarry's lip)
    for (const [dx, dz] of [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]]) expect(H.slope(end[0] + dx, end[2] + dz)).toBeLessThan(0.5);
    // the rim, not the pit below it
    expect(H.h(end[0], end[2])).toBeGreaterThan(H.h(fx, fz) + 40);
    expect(H.isHole(end[0], end[2])).toBe(false);
  });

  it('in the open air it never passes through the land, and it only goes up until it turns for the rim', () => {
    const secs = updraftSecs(path);
    expect(secs).toBeGreaterThan(6);
    expect(secs).toBeLessThan(25);
    let lastY = -Infinity, peaked = false;
    for (let t = 0; t <= secs; t += 0.05) {
      const at = updraftAt(path, t);
      if (at.leg >= 3) expect(at.y, `t ${t.toFixed(2)} at ${at.x.toFixed(1)}, ${at.z.toFixed(1)}`).toBeGreaterThan(H.h(at.x, at.z) - 0.01);
      if (at.leg <= 1) expect(Math.hypot(at.x - fx, at.z - fz)).toBeLessThan(0.01); // straight up the hall and the chimney
      if (at.y < lastY - 1e-6) peaked = true;
      else if (peaked && at.leg < 4) throw new Error('climbs again after it turned');
      lastY = at.y;
    }
    expect(updraftAt(path, secs + 1).done).toBe(true);
  });

  it('the dark legs are the chimney through the rock: from the hall roof to the pit floor', () => {
    const [a, b] = path.dark;
    expect(path.pts[a][1]).toBeLessThan(H.ceilAt(fx, fz));
    expect(path.pts[b][1]).toBeGreaterThan(H.h(fx, fz));
  });
});
