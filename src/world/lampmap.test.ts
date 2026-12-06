import { expect, it } from 'vitest';
import { DataUtils, type DataTexture } from 'three';
import { G } from '../render/globals';
import { Heights } from './heights';
import { HALF } from './layout';
import { LampMap, LAMP_N } from './lampmap';

it('turns a window pool with its wall and keeps a lantern visible on both sides', () => {
  const map = new LampMap(new Heights());
  const source = { x: 0, y: 2, z: 0, r: 5, g: 2, b: 1, reach: 8 };
  const red = (x: number, z: number) => {
    const column = Math.floor((x + HALF) * LAMP_N / (2 * HALF));
    const row = Math.floor((z + HALF) * LAMP_N / (2 * HALF));
    return map.data[(row * LAMP_N + column) * 4];
  };
  map.update([{ ...source, facing: [1, 0] }], 'east window');
  expect(red(3, 0)).toBeGreaterThan(0);
  expect(red(-3, 0)).toBe(0);
  expect(red(0, 3)).toBe(0);
  map.update([{ ...source, facing: [0, -1] }], 'north window');
  expect(red(0, -3)).toBeGreaterThan(0);
  expect(red(0, 3)).toBe(0);
  map.update([source], 'lantern');
  expect(red(-3, 0)).toBe(red(3, 0));
  expect(red(0, -3)).toBeGreaterThan(0);
});

it('keeps wet reflections tied to the strongest real window on its illuminated side', () => {
  const map = new LampMap(new Heights(), true);
  const left = { x: -3, y: 2, z: -1, r: 5, g: 3, b: 1, reach: 8, facing: [0, 1] as const };
  map.fixed.push(left, { ...left, x: 3 });
  map.update([], 'fixed');
  const data = (G.uWetLampTex.value as DataTexture).image.data as Uint16Array;
  const source = (x: number, z: number) => {
    const k = Math.floor((z + HALF) * LAMP_N / (2 * HALF)) * LAMP_N +
      Math.floor((x + HALF) * LAMP_N / (2 * HALF));
    return Array.from(data.slice(4 * k, 4 * k + 4), DataUtils.fromHalfFloat);
  };
  expect(source(-3, 1).slice(0, 3)).toEqual([-3, 2, -1]);
  expect(source(3, 1).slice(0, 3)).toEqual([3, 2, -1]);
  expect(source(3, 1)[3]).toBeGreaterThan(0);
  expect(source(3, -3)[3]).toBe(0);
});
