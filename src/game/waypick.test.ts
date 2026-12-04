import { describe, expect, it } from 'vitest';
import { pickTarget, type At } from './waypick';

const AT: Record<string, At> = {
  // the Unfinished Giant's first step: light the quarry floor, knock over cobbles
  quarry_floor: { x: 150.5, y: 193.7, z: -149.5 },
  'kill:cobble@quarry': { x: 150, y: 250.7, z: -63 },
};
const locate = (t: string): At | null => AT[t] ?? null;
const isFire = (t: string): boolean => !t.includes(':');
// the Quarry Road brazier, up on the rim: the floor brazier is 70 m below
const from: At = { x: 108.4, y: 263.7, z: -65.7 };

describe('the arrow among a step’s targets', () => {
  it('points at the nearest with no flame in hand', () => {
    expect(pickTarget(Object.keys(AT), locate, from, 0, isFire)).toBe('kill:cobble@quarry');
  });

  it('with a flame burning, points at the cold fire it can reach before the flame goes out', () => {
    expect(pickTarget(Object.keys(AT), locate, from, 70, isFire)).toBe('quarry_floor');
    // a flame about to go out: the fire is out of reach, back to the nearest
    expect(pickTarget(Object.keys(AT), locate, from, 5, isFire)).toBe('kill:cobble@quarry');
  });
});
