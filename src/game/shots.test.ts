import { describe, expect, it } from 'vitest';
import { fightDepth, fightNeed, threatFor, WARN, weigh } from './fightshot';
import { TALK, talkShot, vfovFor } from './talkshot';

describe('the talk shot', () => {
  const base = { sx: 0, sy: 1.6, sz: 0, hx: 0, hz: 2, aspect: 1.6, dist: 3.8 };

  it('stands the lens on the hero side of the speaker, swung to one side', () => {
    const s = talkShot({ ...base, side: 1, layout: 'desktop' });
    expect(s.pz).toBeGreaterThan(1.5);
    expect(Math.abs(s.px)).toBeGreaterThan(1);
    expect(Math.hypot(s.dx, s.dy, s.dz)).toBeCloseTo(1, 5);
  });

  it('puts the hero on the lens right when it takes the +1 side, and mirrors on the other', () => {
    for (const side of [1, -1]) {
      const s = talkShot({ ...base, side, layout: 'desktop' });
      const toHero = (base.hx - s.px) * s.rx + (base.hz - s.pz) * s.rz;
      expect(Math.sign(toHero)).toBe(side);
      // the face is put on the other half of the screen from the hero: the look point is on the hero's side of it
      const aside = (s.lx - base.sx) * s.rx + (s.lz - base.sz) * s.rz;
      expect(Math.sign(aside)).toBe(side);
    }
  });

  it('looks below the face so it rides high over the talk box', () => {
    for (const layout of ['portrait', 'landscape', 'desktop'] as const) {
      const aspect = layout === 'portrait' ? 0.46 : 1.6;
      const s = talkShot({ ...base, aspect, side: 1, layout, vfov: vfovFor(40, aspect) });
      expect(s.ly).toBeLessThan(base.sy);
      expect(TALK[layout].faceY).toBeGreaterThan(0.6);
    }
  });

  it('knows the field of view a portrait screen really gets', () => {
    expect(vfovFor(42, 1.6)).toBeCloseTo((42 * Math.PI) / 180, 6);
    expect(vfovFor(40, 0.46)).toBeGreaterThan((50 * Math.PI) / 180);
    expect(vfovFor(40, 0.46)).toBeLessThanOrEqual((58 * Math.PI) / 180 + 1e-9);
  });
});

describe('the fight shot', () => {
  it('counts the near, the big and the striking for more', () => {
    expect(weigh(2, false, false)).toBeGreaterThan(weigh(10, false, false));
    expect(weigh(5, true, false)).toBeGreaterThan(weigh(5, false, false));
    expect(weigh(5, false, true)).toBeGreaterThan(weigh(5, false, false));
  });

  it('leaves the boom alone for a mossling at arm length and draws back for a giant', () => {
    expect(fightDepth(fightNeed(2, 0.9, 0.4), 6.6, 1)).toBe(1);
    const big = fightDepth(fightNeed(8, 6, 2), 6.6, 1);
    expect(big).toBeGreaterThan(1.4);
    expect(big).toBeLessThanOrEqual(1.7);
    expect(fightDepth(fightNeed(8, 6, 2), 6.6, 0)).toBe(1);
  });
});

describe('a warning at the edge of the screen', () => {
  const blow = { left: 0.4, dist: 2, reach: 2.5, ndcX: 0, ndcY: 0, behind: false };

  it('is not raised for a foe in view, one out of reach, or a blow not yet due', () => {
    expect(threatFor(blow)).toBeNull();
    expect(threatFor({ ...blow, ndcX: 1.4, dist: 9 })).toBeNull();
    expect(threatFor({ ...blow, ndcX: 1.4, left: WARN + 0.2 })).toBeNull();
  });

  it('points to the side the blow comes from, more urgently as it nears', () => {
    const right = threatFor({ ...blow, ndcX: 1.5 })!;
    expect(Math.cos(right.angle)).toBeGreaterThan(0.9);
    const left = threatFor({ ...blow, ndcX: -1.5 })!;
    expect(Math.cos(left.angle)).toBeLessThan(-0.9);
    expect(threatFor({ ...blow, ndcX: 1.5, left: 0.1 })!.urgency).toBeGreaterThan(right.urgency);
  });

  it('reads a foe straight behind as below', () => {
    const t = threatFor({ ...blow, behind: true, ndcX: 0.05, ndcY: 0.1 })!;
    expect(Math.sin(t.angle)).toBeLessThan(-0.5);
  });
});
