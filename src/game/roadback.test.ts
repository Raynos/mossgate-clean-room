import { describe, expect, it } from 'vitest';
import { roadDist } from '../world/layout';
import { nearestRoad } from './roadback';

describe('return to the road', () => {
  it('finds the middle of the nearest road, and its heading', () => {
    // beside the north road, a little east of it
    const r = nearestRoad(5, -20);
    expect(r.x).toBeCloseTo(0, 5);
    expect(r.z).toBeCloseTo(-20, 5);
    expect(Math.abs(Math.cos(r.yaw))).toBeCloseTo(1, 5);
  });
  it('lands on a road from anywhere in the zone, the Ford gorge and the bog among them', () => {
    for (const [x, z] of [[100, 111], [200, 110], [-150, -150], [150, -120], [60, 60]]) {
      const r = nearestRoad(x, z);
      expect(roadDist(r.x, r.z)).toBeLessThan(0);
    }
  });
});
