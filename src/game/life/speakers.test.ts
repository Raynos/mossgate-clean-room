import { describe, expect, it } from 'vitest';
import type { Speaker } from './director';
import { ADVENTURERS } from './people';
import { SpeakerRoll } from './speakers';
import type { Traveller } from './travellers';

const tr = (i: number, mode: string, x = 0): Traveller => ({ i, def: ADVENTURERS[i], level: 3, x, z: 0, mode, zone: 'meadow', foe: null }) as unknown as Traveller;

describe('the speaker roll', () => {
  it('keeps one list and one record per traveller from frame to frame', () => {
    const roll = new SpeakerRoll();
    const folk: Speaker[] = [{ id: 'wren', name: 'Wren', folk: true, x: 0, z: 0, zone: 'hollow' }];
    const list = [tr(0, 'walk'), tr(1, 'fight'), tr(2, 'stand')];
    const a = roll.update(list, folk, (f) => { f.x = 5; });
    const recs = [...a];
    expect(a.length).toBe(4);
    expect(a[1].busy).toBe(true);
    expect(folk[0].x).toBe(5);
    // a quiet frame: nothing new is made
    list[0].x = 9;
    const b = roll.update(list, folk, () => {});
    expect(b).toBe(a);
    expect(b.every((s, i) => s === recs[i])).toBe(true);
    expect(b[0].x).toBe(9);
  });

  it('changes membership only when someone goes away or comes back', () => {
    const roll = new SpeakerRoll();
    const list = [tr(0, 'walk'), tr(1, 'walk'), tr(2, 'walk')];
    const first = [...roll.update(list, [], () => {})];
    list[1].mode = 'away';
    const gone = roll.update(list, [], () => {});
    expect(gone.map((s) => s.id)).toEqual([ADVENTURERS[0].id, ADVENTURERS[2].id]);
    list[1].mode = 'walk';
    const back = roll.update(list, [], () => {});
    expect(back[1]).toBe(first[1]);
  });
});
