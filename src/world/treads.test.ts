// A body on a stair is drawn on its treads, not sunk into them (CRITIC-R1 A4).
import { describe, expect, it } from 'vitest';
import { stairTreads, TreadIndex } from './treads';

// one straight stair running +z, dropping 8.4 m over 20 m: twenty treads of 1 m
const ramp = (_x: number, z: number): number => 100 - Math.max(0, Math.min(20, z)) * 0.42;
const runs = [{ pts: [[0, 0, 100], [0, 20, 91.6]], w: 4, stairs: true }, { pts: [[50, 0, 100], [50, 20, 91.6]], w: 4 }];

describe('stair treads', () => {
  const treads = stairTreads(ramp, runs), ix = new TreadIndex(treads);

  it('lays one tread per 0.42 m of drop, only where a run is marked as stairs', () => {
    expect(treads.length).toBe(20);
    expect(treads.every((t) => Math.abs(t.x) < 1e-9)).toBe(true);
    expect(treads[0].top).toBeCloseTo(ramp(0, 0.5) + 0.11, 6);
  });

  it('lifts a body to the top of the tread it stands on, more toward the downhill edge', () => {
    const mid = ix.lift(0, 5.5, ramp(0, 5.5)), low = ix.lift(0, 5.95, ramp(0, 5.95));
    expect(mid).toBeCloseTo(0.11, 6);
    expect(low).toBeGreaterThan(0.25);
    expect(low).toBeLessThan(0.36);
    // drawn height (ramp + lift) is the same anywhere on one tread: a flat step
    expect(ramp(0, 5.95) + low).toBeCloseTo(ramp(0, 5.5) + mid, 6);
  });

  it('never pushes a body down, and each step down is one riser', () => {
    let prev = Infinity;
    for (let z = 0.5; z < 19.6; z += 0.05) {
      const l = ix.lift(0.7, z, ramp(0.7, z)), y = ramp(0.7, z) + l;
      expect(l).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(prev + 1e-9);
      expect(prev === Infinity ? 0 : prev - y).toBeLessThan(0.43);
      prev = y;
    }
  });

  it('is nothing off the side of the steps, on a plain ramp, or on another level', () => {
    expect(ix.lift(4, 5.9, ramp(4, 5.9))).toBe(0);
    expect(ix.lift(50, 5.9, ramp(50, 5.9))).toBe(0);
    expect(ix.lift(0, 5.9, ramp(0, 5.9) - 30)).toBe(0);
  });
});
