import { describe, expect, it } from 'vitest';
import { UNDER_FIRE_XZ } from '../world/under';
import { HUSH_REST } from './combat/hush';
import { wakeFireFor } from './resume';

// Continue from the title wakes you by the fire nearest where you left off,
// through the same safe-rest rule as waking after a fall (CRITIC-R1 D04).
const fire = (id: 'cold_hearth' | 'hush_rest' | 'deep_stair1', lit: boolean) => {
  const [x, z] = UNDER_FIRE_XZ[id]!;
  return { id, lit, under: true, pos: { x, y: 0, z } };
};

describe('waking on Continue', () => {
  it('leaving off by the lit Cold Hearth wakes you by the rest brazier, outside his ring', () => {
    const fires = [fire('cold_hearth', true), fire('hush_rest', true), fire('deep_stair1', true)];
    // the save kept the hero mid-fight, a few metres from the hearth
    expect(wakeFireFor(fires, 101, 0, 38, true)?.id).toBe(HUSH_REST.fire);
  });

  it('with the rest brazier dark it is the hearth, as after a fall', () => {
    const fires = [fire('cold_hearth', true), fire('hush_rest', false)];
    expect(wakeFireFor(fires, 101, 0, 38, true)?.id).toBe('cold_hearth');
  });

  it('elsewhere it is simply the nearest lit fire on your layer', () => {
    const fires = [fire('cold_hearth', true), fire('hush_rest', true), fire('deep_stair1', true)];
    expect(wakeFireFor(fires, 150, 0, -40, true)?.id).toBe('deep_stair1');
    expect(wakeFireFor(fires, 150, 0, -40, false)).toBeNull();
  });

  it('deep under the bog with no cave fire lit near, it is the brazier over your head, not the Hollow', () => {
    const fires = [
      { id: 'bog_mill', lit: true, under: false, pos: { x: 141, y: 214, z: 181 } },
      { id: 'market_hearth', lit: true, under: true, pos: { x: -52, y: 150, z: 18 } },
      { id: 'hollow_pond', lit: true, under: false, pos: { x: 7, y: 236, z: -5 } },
    ];
    // left off in the Sunken Mill
    expect(wakeFireFor(fires, 194, 119, 214, true)?.id).toBe('bog_mill');
  });
});
