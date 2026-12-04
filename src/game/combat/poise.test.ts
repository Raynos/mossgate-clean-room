import { describe, expect, it } from 'vitest';
import { WEAPON_DATA } from '../../sim/data/weapons';
import { strikePoise } from './poise';
import { makeRig } from './testing';

// A blow breaks as much guard as its move says, once: the heavy and the skill
// were multiplied by their stagger twice (staff heavy 102, skill 90).
describe('poise: each blow counts its stagger once', () => {
  const poiseTaken = (kind: 'light' | 'heavy' | 'skill', move: { mult: number; stagger: number; name: string }, power: number): number => {
    const r = makeRig(10, 2);
    const e = r.world.spawn({ kind: 'cobble', level: 10, x: 0, y: 0, z: 2, instant: true }) as unknown as { poise: number; maxPoise: number; exposedT: number };
    e.maxPoise = e.poise = 1e4;
    const d = WEAPON_DATA.staff;
    r.world.strike({
      weapon: 'staff', x: 0, y: 0, z: 0, yaw: 0, range: 3, arc: 2, power, heavy: kind !== 'light', skill: kind === 'skill', onFire: false,
      poise: strikePoise(d, kind, move, power),
    });
    return 1e4 - e.poise;
  };
  const d = WEAPON_DATA.staff;

  it('a light takes its move’s stagger', () => {
    // the cobble's shell turns a light: it takes the hide's share of the poise too
    const hide = 0.35;
    for (const mv of d.light) expect(poiseTaken('light', mv, mv.mult)).toBeCloseTo(mv.stagger * hide, 3);
  });

  it('a full heavy takes the heavy’s stagger, a tap less', () => {
    expect(poiseTaken('heavy', d.heavy, d.heavy.mult)).toBeCloseTo(d.heavy.stagger, 3);
    expect(poiseTaken('heavy', d.heavy, d.heavy.mult * 0.55)).toBeCloseTo(d.heavy.stagger * 0.55, 3);
  });

  it('a skill takes the skill’s stagger, split over its hits', () => {
    const sum = poiseTaken('skill', d.skill, d.skill.mult * 0.3) + poiseTaken('skill', d.skill, d.skill.mult * 0.7);
    expect(sum).toBeCloseTo(d.skill.stagger, 3);
  });
});
