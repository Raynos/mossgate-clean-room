import { describe, expect, it } from 'vitest';
import { QUESTS } from '../sim/quests/content';
import { STAIR_CHAPTER, STAIR_DOOR, barSolid, inDoorway, stairOpen } from './stairbar';

const log = (active: string[], done: string[]) => ({ isActive: (id: string) => active.includes(id), isDone: (id: string) => done.includes(id) });

describe('the Long Stair door', () => {
  it('is barred until the stair\'s chapter is in hand, and open from then on', () => {
    expect(stairOpen(log([], []))).toBe(false);
    expect(stairOpen(log(['main_mistfall'], ['main_first_light']))).toBe(false);
    expect(stairOpen(log([STAIR_CHAPTER], []))).toBe(true);
    expect(stairOpen(log([], [STAIR_CHAPTER]))).toBe(true);
  });

  it('waits on the chapter that sends you down the stair', () => {
    const def = QUESTS.find((q) => q.id === STAIR_CHAPTER);
    expect(def?.kind).toBe('main');
    expect(def!.minLevel).toBeGreaterThanOrEqual(17);
  });

  it('holds a hero coming in from the Hollow, never one inside the house or coming up from below', () => {
    const D = STAIR_DOOR, g = 236;
    // out in the yard, before the door and either side of it
    for (const [x, z] of [[D.x - 3, D.z], [D.x - 1.5, D.z + 1], [D.x - 6, D.z - 4]]) expect(barSolid(x, g, z, g), `${x},${z}`).toBe(true);
    // inside the well-house, at the stair's head, or down the stair: never
    for (const [x, y, z] of [[D.x + 0.5, g, D.z], [D.x + 4, g, D.z + 2], [D.x + 11, g - 1, D.z], [D.x + 13, g - 9, D.z]]) expect(barSolid(x, y, z, g), `${x},${z}`).toBe(false);
    // under the hills anywhere near (the root halls below the Hollow)
    expect(barSolid(D.x - 3, g - 40, D.z, g)).toBe(false);
    // walking up to it from the yard it stays shut right to the door; standing in the doorway, it waits to close
    expect(barSolid(D.x - 0.4, g, D.z, g)).toBe(true);
    expect(inDoorway(D.x - 0.4, D.z)).toBe(true);
    expect(inDoorway(D.x - 2, D.z)).toBe(false);
  });
});
