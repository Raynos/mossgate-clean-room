import { describe, expect, it } from 'vitest';
import { wallBetween, walled, WALLED_EVERY } from './walled';

// a world with one wall across x = 5: a ray that crosses it stops there, any other runs its full length
const world = (wallAt: number | null) => {
  let casts = 0;
  return {
    get casts() { return casts; },
    raycast(ox: number, _oy: number, _oz: number, dx: number, _dy: number, _dz: number, max: number): number {
      casts++;
      if (wallAt === null || dx <= 0) return max;
      const t = (wallAt - ox) / dx;
      return t > 0 && t < max ? t : max;
    },
  };
};

describe('a name is not read through a wall', () => {
  const cam = { x: 0, y: 1.6, z: 0 };
  it('a head behind the wall is walled, one in front of it is not, and nobody is walled by their own body', () => {
    expect(wallBetween(world(5), cam, 10, 1.6, 0)).toBe(true);
    expect(wallBetween(world(5), cam, 4, 1.6, 0)).toBe(false);
    expect(wallBetween(world(null), cam, 10, 1.6, 0)).toBe(false);
    // a wall right at the head (their own collider) does not count: the ray stops 0.7 m short
    expect(wallBetween(world(9.6), cam, 10, 1.6, 0)).toBe(false);
    // and a head at arm's length is never asked about
    expect(wallBetween(world(0.5), cam, 1, 1.6, 0)).toBe(false);
  });
  it('each head is looked at a few times a second, not every frame', () => {
    const w = world(5), who = {};
    for (let f = 0; f < 60; f++) walled(who, w, cam, 10, 1.6, 0, f / 60);
    expect(w.casts).toBeLessThanOrEqual(Math.ceil(1 / WALLED_EVERY) + 2);
    expect(walled(who, w, cam, 10, 1.6, 0, 1)).toBe(true);
  });
});
