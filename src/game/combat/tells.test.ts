import { describe, expect, it } from 'vitest';
import { ELITES, type EliteId } from '../../data/roster';
import { levelDiffMult } from '../../sim/rules';
import { BOSSES } from './bosses';
import { BLOW_CAP, blowShare, chainOf, everyBlow, TELL, tellFloor } from './tells';

describe('tells: every blow can be read and answered', () => {
  const blows = everyBlow();

  it('covers every kind, rare and elite', () => {
    expect(blows.length).toBeGreaterThan(80);
    expect(new Set(blows.filter((b) => b.elite).map((b) => b.elite)).size).toBe(Object.keys(ELITES).length);
  });

  it(`no wind-up under ${TELL.normal} s (normal), ${TELL.big} s (elites and bosses), ${TELL.heavy} s (heavy or area), ${TELL.bossBig} s (a boss's big blow)`, () => {
    const bad = blows.filter((b) => b.a.windup + 1e-9 < tellFloor(b.kind, b.tier, b.a)).map((b) => `${b.who}.${b.a.id} ${b.a.windup} < ${tellFloor(b.kind, b.tier, b.a)}`);
    expect(bad).toEqual([]);
  });

  it('every blow that leaves its foe open on a miss is marked on the ground', () => {
    // in a real fight the hound circling at the screen's edge is read by its lane, not its pose
    const bad = blows.filter((b) => b.a.exposed && b.a.dmg > 0 && !b.a.marker).map((b) => `${b.who}.${b.a.id}`);
    expect(bad).toEqual([]);
  });

  it('one blow from a same-level foe: at most a quarter of the hero (normal and rare), 45% (elites and bosses)', () => {
    const bad = blows
      .filter((b) => blowShare(b.kind, b.tier, b.a) > BLOW_CAP[b.tier] + 1e-9)
      .map((b) => `${b.who}.${b.a.id} ${(blowShare(b.kind, b.tier, b.a) * 100).toFixed(0)}%`);
    expect(bad).toEqual([]);
  });

  it('no elite blow or chained combo kills a hero a level below it from full health', () => {
    for (const id of Object.keys(BOSSES) as EliteId[]) {
      const b = BOSSES[id], L = ELITES[id].level, mult = levelDiffMult(L, Math.max(1, L - 1));
      for (const a of b.attacks) {
        if (a.scripted) continue;
        const chain = chainOf(b.attacks, a);
        const sum = chain.reduce((s, x) => s + blowShare(ELITES[id].kind, b.tier, x), 0) * mult;
        expect(sum, `${id}.${chain.map((x) => x.id).join('>')}`).toBeLessThan(0.75);
      }
    }
  });
});
