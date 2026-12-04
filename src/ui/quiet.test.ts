import { describe, expect, it } from 'vitest';
import { armsRest, inMiddle, overlaps, restCount, restShow, seatPick, type RestFacts } from './quiet';

const rest: RestFacts = { fight: false, hp: 100, hpMax: 100, sinceHp: Infinity, sinceXp: Infinity, sinceAcorns: Infinity, sinceQuest: Infinity, sinceZone: Infinity, flame: 0, desktop: false };

describe('a HUD that rests', () => {
  it('at rest shows only the minimap, the objective line, the menu and the thumbs', () => {
    const s = restShow(rest);
    expect(s).toEqual({ plate: false, xp: false, acorns: false, flame: false, tracker: 'line', zone: false });
    expect(restCount(s, true)).toBe(4);
    expect(restCount(s, false)).toBe(3);
  });
  it('carrying a flame adds the flame timer and nothing else: five at most', () => {
    const s = restShow({ ...rest, flame: 30 });
    expect(s.flame).toBe(true);
    expect(s.plate).toBe(false);
    expect(restCount(s, true)).toBe(5);
  });
  it('a fight brings up health and experience; the tracker shrinks to its line', () => {
    const s = restShow({ ...rest, fight: true, sinceQuest: 1 });
    expect(s.plate).toBe(true);
    expect(s.xp).toBe(true);
    expect(s.tracker).toBe('line');
  });
  it('health rests on a scratched hero, stays on a badly hurt one, and lingers a few seconds after it changes', () => {
    expect(restShow({ ...rest, hp: rest.hpMax * 0.95 }).plate).toBe(false);
    expect(restShow({ ...rest, hp: rest.hpMax * 0.5 }).plate).toBe(false);
    expect(restShow({ ...rest, hp: rest.hpMax * 0.3 }).plate).toBe(true);
    expect(restShow({ ...rest, sinceHp: 2 }).plate).toBe(true);
    expect(restShow({ ...rest, sinceHp: 9 }).plate).toBe(false);
  });
  it('experience and acorns are news: up when they change, then gone', () => {
    expect(restShow({ ...rest, sinceXp: 1 }).xp).toBe(true);
    expect(restShow({ ...rest, sinceXp: 1 }).plate).toBe(true);
    expect(restShow({ ...rest, sinceXp: 8 }).xp).toBe(false);
    expect(restShow({ ...rest, sinceAcorns: 1 }).acorns).toBe(true);
    expect(restShow({ ...rest, sinceAcorns: 8 }).acorns).toBe(false);
  });
  it('the tracker opens to its card when the quest moves, then rests again', () => {
    expect(restShow({ ...rest, sinceQuest: 2 }).tracker).toBe('card');
    expect(restShow({ ...rest, sinceQuest: 20 }).tracker).toBe('line');
  });
  it('the zone name comes and goes on a phone, and stays under a desktop minimap', () => {
    expect(restShow({ ...rest, sinceZone: 1 }).zone).toBe(true);
    expect(restShow({ ...rest, sinceZone: 30 }).zone).toBe(false);
    expect(restShow({ ...rest, desktop: true }).zone).toBe(true);
  });
});

describe('the thumb seat', () => {
  const f = { canMount: false, hp: 100, hpMax: 100, food: 0, seeds: 0, airborne: false };
  it('is empty with nothing to offer', () => expect(seatPick(f)).toBe(null));
  it('offers the boar when he can come', () => expect(seatPick({ ...f, canMount: true })).toBe('mount'));
  it('offers food over the boar when badly hurt', () => expect(seatPick({ ...f, canMount: true, hp: 40, food: 2 })).toBe('food'));
  it('offers the boar over food when only scratched', () => expect(seatPick({ ...f, canMount: true, hp: 90, food: 2 })).toBe('mount'));
  it('offers food when hurt and there is no boar', () => expect(seatPick({ ...f, hp: 90, food: 2 })).toBe('food'));
  it('offers a seed in the air', () => expect(seatPick({ ...f, airborne: true, seeds: 1, hp: 30, food: 1 })).toBe('seed'));
});

describe('the overlap check', () => {
  it('finds boxes that intersect and ignores ones that only touch', () => {
    const a = { id: 'a', x: 0, y: 0, w: 10, h: 10 }, b = { id: 'b', x: 5, y: 5, w: 10, h: 10 }, c = { id: 'c', x: 10, y: 0, w: 5, h: 5 };
    expect(overlaps([a, b, c])).toEqual([['a', 'b']]);
  });
  it('finds what reaches into the middle of the screen', () => {
    const top = { id: 'top', x: 100, y: 10, w: 200, h: 40 }, mid = { id: 'mid', x: 180, y: 300, w: 40, h: 40 }, side = { id: 'side', x: 0, y: 300, w: 60, h: 60 };
    expect(inMiddle([top, mid, side], 400, 800)).toEqual(['mid']);
  });
});

describe('a desktop row of hands', () => {
  it('rests when nothing has called for it, and is up while anything has', () => {
    expect(armsRest({ armed: 0 })).toBe(true);
    expect(armsRest({ armed: 0.1 })).toBe(false);
    expect(armsRest({ armed: 5 })).toBe(false);
  });
});
