import { describe, expect, it } from 'vitest';
import { campSpec, pickCamp } from './campnear';
import type { Camp } from './combat/types';
import { CAMPS } from './data/population';

const camp = (id: string, kind: string, x: number, z: number, level = 1, zone = 'meadow'): Camp =>
  ({ id, kind, zone, x, z, radius: 8, count: 4, level, respawn: 60 }) as unknown as Camp;
const flat = () => 0;
const unknown = () => null;
const pick = (camps: Camp[], spec: string, x: number, z: number, level = 6, live: (c: Camp) => number | null = unknown) =>
  pickCamp([{ camps, under: false }], campSpec(spec), { x, y: 0, z }, level, flat, live)?.camp.id ?? null;

describe('the camp a kill waypoint points at', () => {
  it('reads kind, zone and the rare mark', () => {
    expect(campSpec('mossling@meadow')).toEqual({ kind: 'mossling', zone: 'meadow', rare: false });
    expect(campSpec('thornhound@')).toEqual({ kind: 'thornhound', zone: '', rare: false });
    expect(campSpec('burrback@meadow*')).toEqual({ kind: 'burrback', zone: 'meadow', rare: true });
  });

  it('passes over a rare’s hideout unless the rare is asked for', () => {
    const camps = [camp('thicket_rare_thornhound_1', 'thornhound', 10, 0), camp('thicket_thornhound_1', 'thornhound', 60, 0)];
    expect(pick(camps, 'thornhound@', 0, 0)).toBe('thicket_thornhound_1');
    expect(pick(camps, 'thornhound@*', 0, 0)).toBe('thicket_rare_thornhound_1');
    // only a hideout holds the kind: point there after all
    expect(pick([camps[0]], 'thornhound@', 0, 0)).toBe('thicket_rare_thornhound_1');
  });

  it('moves on from a camp the hero has just emptied', () => {
    const camps = [camp('a', 'mossling', 5, 0), camp('b', 'mossling', 60, 0)];
    expect(pick(camps, 'mossling@meadow', 0, 0)).toBe('a');
    expect(pick(camps, 'mossling@meadow', 0, 0, 6, (c) => (c.id === 'a' ? 0 : null))).toBe('b');
    // both empty: the nearer still
    expect(pick(camps, 'mossling@meadow', 0, 0, 6, () => 0)).toBe('a');
  });

  it('prefers a fair camp to a nearer one far above the hero', () => {
    const camps = [camp('high', 'snuffer', 20, 0, 9), camp('fair', 'snuffer', 60, 0, 4)];
    expect(pick(camps, 'snuffer@', 0, 0, 4)).toBe('fair');
    expect(pick(camps, 'snuffer@', 0, 0, 8)).toBe('high');
  });

  it('sends Thistledown and Tusk’s thornhound hunt to a thicket camp, not Rosethorn’s roses', () => {
    // from the stable in the Hollow, where Bryony sends you
    const id = pickCamp([{ camps: CAMPS, under: false }], campSpec('thornhound@'), { x: 19.9, y: 236, z: 10.9 }, 6, () => 236, unknown)?.camp.id;
    expect(id).toBe('thicket_thornhound_1');
  });
});
