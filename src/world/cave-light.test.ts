import { describe, expect, it } from 'vitest';
import { CaveLightMap, type CaveLight } from './cave-light';
import { Heights } from './heights';

const SIZE = 8;
const X = -31.25;
const Z = -31.25;

function sample(map: CaveLightMap, column: number, level: number): number[] {
  const offset = (3 * SIZE + column + level * SIZE * SIZE) * 4;
  return Array.from(map.data.slice(offset, offset + 3));
}

describe('baked cave lighting heights', () => {
  it('keeps a floor fire and a raised lamp distinct at the same horizontal position', () => {
    const heights = new Heights();
    heights.floor.fill(100);
    const map = new CaveLightMap(heights, SIZE);
    const fire: CaveLight = { x: X, y: 101, z: Z, radius: 20, verticalReach: 4, r: 1, g: 0, b: 0 };
    const lamp: CaveLight = { ...fire, y: 108, r: 0, b: 1 };

    map.update([lamp], [fire]);
    expect(sample(map, 3, 0)).toEqual([127, 0, 0]);
    expect(sample(map, 3, 4)).toEqual([0, 0, 127]);
    expect(sample(map, 3, 8)).toEqual([0, 0, 0]);

    map.update([lamp], []);
    expect(sample(map, 3, 0)).toEqual([0, 0, 0]);
    expect(sample(map, 3, 4)).toEqual([0, 0, 127]);
  });

  it('registers the same world light at different local floor heights on a stair', () => {
    const heights = new Heights();
    for (let i = 0; i < heights.floor.length; i++) {
      heights.floor[i] = i % heights.n < heights.n / 2 ? 100 : 106;
    }
    const map = new CaveLightMap(heights, SIZE);
    map.update([], [{ x: 0, y: 108, z: Z, radius: 100, verticalReach: 3, r: 1, g: 0, b: 0 }]);
    expect(sample(map, 3, 4)[0]).toBeGreaterThan(90);
    expect(sample(map, 4, 1)).toEqual(sample(map, 3, 4));
    expect(sample(map, 3, 1)[0]).toBe(0);
    expect(sample(map, 4, 4)[0]).toBe(0);
  });

  it('preserves the diffuse room fill above the reach of a local fixture', () => {
    const heights = new Heights();
    heights.floor.fill(100);
    const map = new CaveLightMap(heights, SIZE);
    const room: CaveLight = { x: X, y: 100, z: Z, radius: 24, verticalReach: Infinity, r: 0, g: 0, b: 0.35 };
    const fire: CaveLight = { ...room, y: 101, verticalReach: 4, r: 1, b: 0 };
    map.update([room], [fire]);
    expect(sample(map, 3, 0)).toEqual([127, 0, 44]);
    expect(sample(map, 3, 10)).toEqual([0, 0, 44]);
  });
});
