// The minimap's projection, with the hero's X and Z about 100 m apart
// (CRITIC-R1 U6 and P7, fourth pass: a bogtoad 7 m away fell off the glass).
import { describe, expect, it } from 'vitest';
import { mmInside, mmPoint, rimMarks } from './minimap-proj';

const SIZE = 192, SPAN = 150, K = SIZE / SPAN; // the phone's glass: 150 m across

describe('the minimap projection', () => {
  it('puts the hero at the centre wherever they stand', () => {
    for (const [hx, hz] of [[0, 0], [207, 107], [-180, 60], [40, -210]]) {
      expect(mmPoint(hx, hz, hx, hz, K, SIZE)).toEqual({ x: SIZE / 2, y: SIZE / 2 });
    }
  });

  it('a foe 7 m off in the bog (hero at 207, 107) stands beside the arrow, not 95 m north', () => {
    const pt = mmPoint(212, 112, 207, 107, K, SIZE);
    expect(pt.x - SIZE / 2).toBeCloseTo(5 * K, 6);
    expect(pt.y - SIZE / 2).toBeCloseTo(5 * K, 6);
    expect(mmInside(pt, SIZE, 12)).toBe(true);
  });

  it('east is right, south is down, and each axis reads the hero on that axis alone', () => {
    const hx = 20, hz = 120;
    const east = mmPoint(hx + 10, hz, hx, hz, K, SIZE), south = mmPoint(hx, hz + 10, hx, hz, K, SIZE);
    expect(east.x).toBeGreaterThan(SIZE / 2); expect(east.y).toBeCloseTo(SIZE / 2, 6);
    expect(south.y).toBeGreaterThan(SIZE / 2); expect(south.x).toBeCloseTo(SIZE / 2, 6);
    // moving the hero east must not move a marker up or down the glass
    const a = mmPoint(50, 130, 0, 100, K, SIZE), b = mmPoint(50, 130, 30, 100, K, SIZE);
    expect(b.y).toBeCloseTo(a.y, 6);
    expect(b.x).toBeCloseTo(a.x - 30 * K, 6);
  });

  it('what is past the rim is outside', () => {
    expect(mmInside(mmPoint(207, 107 + 80, 207, 107, K, SIZE), SIZE)).toBe(false);
    expect(mmInside(mmPoint(207, 107 + 60, 207, 107, K, SIZE), SIZE)).toBe(true);
  });
});

describe('quest marks beyond the glass', () => {
  it('only the nearest three get a rim tick', () => {
    const far = [0, 1, 2, 3, 4, 5].map((i) => ({ a: i, d: 300 - i * 10 }));
    expect(rimMarks(far).sort()).toEqual([3, 4, 5]);
  });
  it('a stack of marks on one bearing is one tick, the nearest of them', () => {
    const far = [{ a: 1.0, d: 200 }, { a: 1.05, d: 120 }, { a: 1.1, d: 150 }, { a: -2, d: 400 }];
    expect(rimMarks(far)).toEqual([1, 3]);
  });
  it('bearings either side of the wrap count as close', () => {
    const far = [{ a: Math.PI - 0.1, d: 100 }, { a: -Math.PI + 0.1, d: 110 }];
    expect(rimMarks(far)).toEqual([0]);
  });
});
