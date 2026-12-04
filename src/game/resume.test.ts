import { describe, expect, it } from 'vitest';
import { UNDER_FIRE_XZ } from '../world/under';
import { HUSH_REST } from './combat/hush';
import { layerFireFor, wakeFireFor } from './resume';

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

describe('the fire you wake by after a fall', () => {
  // PLAYTHROUGH-R1 problem 17: a fall in the Drowned Places woke the hero at the Market Hearth, 300 m back
  // through the passage, because the nearest lit fire on the layer won at any distance.
  const fires = [
    { id: 'bog_mill', lit: true, under: false, pos: { x: 141, y: 214, z: 181 } },
    { id: 'bog_causeway', lit: true, under: false, pos: { x: 109, y: 212, z: 146 } },
    { id: 'market_hearth', lit: true, under: true, pos: { x: -52, y: 150, z: 18 } },
    { id: 'drowned_steps', lit: false, under: true, pos: { x: 130, y: 119, z: 172 } },
    { id: 'hollow_pond', lit: true, under: false, pos: { x: 7, y: 236, z: -5 } },
  ];
  const drowned = [146, 119, 186] as const;

  it('in the Drowned Places with the Market Hearth last lit, it is the bog fire over your head', () => {
    expect(layerFireFor(fires, 'market_hearth', ...drowned, true)?.id).toBe('bog_mill');
  });

  it('gone down from the bog, it stays the bog fire, not the Market Hearth', () => {
    expect(layerFireFor(fires, 'bog_causeway', ...drowned, true)?.id).toBe('bog_mill');
  });

  it('with the Drowned Steps fire lit, it is that one', () => {
    const lit = fires.map((f) => (f.id === 'drowned_steps' ? { ...f, lit: true } : f));
    expect(layerFireFor(lit, 'market_hearth', ...drowned, true)?.id).toBe('drowned_steps');
  });

  it('near the last fire lit on your own layer, that fire is kept', () => {
    expect(layerFireFor(fires, 'market_hearth', -40, 150, 30, true)?.id).toBe('market_hearth');
    // and on the land above, the last fire lit is kept however far (the old rule)
    expect(layerFireFor(fires, 'hollow_pond', 150, 214, 190, false)?.id).toBe('hollow_pond');
  });

  it('crossing to the land above, the nearest lit fire there takes over', () => {
    expect(layerFireFor(fires, 'market_hearth', 140, 214, 178, false)?.id).toBe('bog_mill');
  });
});
