import { describe, expect, it } from 'vitest';
import { ENEMIES, WEAPONS, type EnemyId, type WeaponId } from '../data/roster';
import { ITEMS } from './data/items';
import { WEAPON_DATA } from './data/weapons';
import {
  KILLS_PER_MINUTE, MAX_LEVEL, XP_TABLE, bonusXpFactor, conColor, deathPenalty, enemyStats, levelDiffMult, mobXp,
  playerStats, questReward, rollHit, weaponDamage, xpForKill, xpToNext,
} from './rules';

const bare = { kilnTier: 0, trinkets: [] };

describe('xp curve', () => {
  it('is strictly increasing and stops at max level', () => {
    for (let l = 1; l < MAX_LEVEL - 1; l++) expect(xpToNext(l + 1)).toBeGreaterThan(xpToNext(l));
    expect(xpToNext(MAX_LEVEL)).toBe(0);
    expect(XP_TABLE).toHaveLength(MAX_LEVEL - 1);
  });

  it('paces early levels at a couple of minutes and 19→20 at ~12', () => {
    // Half the bar from kills at the design kill rate, the rest from quests and bonus xp.
    const minutes = (l: number): number => xpToNext(l) / (mobXp(l) * KILLS_PER_MINUTE * 2 * bonusXpFactor(l));
    expect(minutes(1)).toBeGreaterThan(1.5);
    expect(minutes(1)).toBeLessThan(3);
    expect(minutes(19)).toBeGreaterThan(10);
    expect(minutes(19)).toBeLessThan(14);
    let total = 0;
    for (let l = 1; l < MAX_LEVEL; l++) total += minutes(l);
    expect(total).toBeGreaterThan(110);
    expect(total).toBeLessThan(170);
  });

  it('suggests quest rewards that scale with level and size', () => {
    expect(questReward(10, 'big').xp).toBeGreaterThan(questReward(10, 'normal').xp);
    expect(questReward(15).xp).toBeGreaterThan(questReward(5).xp);
    expect(questReward(20, 'epic').xp).toBeGreaterThan(0);
    expect(questReward(5).acorns).toBeGreaterThan(0);
  });
});

describe('combat numbers', () => {
  it('kills an on-level normal enemy in 3–5 light staff hits (with on-level upgrades)', () => {
    for (const level of [1, 5, 10, 15, 20]) {
      const tier = Math.min(5, Math.floor(level / 4));
      const hit = weaponDamage('staff', tier, playerStats(level, bare).power);
      const hp = enemyStats('burrback', level, 'normal').maxHp;
      const hits = hp / hit;
      expect(hits, `level ${level}`).toBeGreaterThanOrEqual(3);
      expect(hits, `level ${level}`).toBeLessThanOrEqual(5.5);
    }
  });

  it('lets an on-level normal enemy kill an un-dodging player in 10–14 hits', () => {
    for (const level of [1, 7, 13, 20]) {
      const hits = playerStats(level, bare).maxHp / enemyStats('burrback', level, 'normal').damage;
      expect(hits).toBeGreaterThanOrEqual(10);
      expect(hits).toBeLessThanOrEqual(14);
    }
  });

  it('keeps every kind within a sane band of the reference', () => {
    for (const k of Object.keys(ENEMIES) as EnemyId[]) {
      const s = enemyStats(k, 10, 'normal');
      const ref = enemyStats('burrback', 10, 'normal');
      expect(s.maxHp / ref.maxHp).toBeGreaterThan(0.5);
      expect(s.maxHp / ref.maxHp).toBeLessThan(2);
      expect(s.acorns[0]).toBeLessThanOrEqual(s.acorns[1]);
    }
    expect(enemyStats('cobble', 10, 'normal').maxHp).toBeGreaterThan(enemyStats('wisp', 10, 'normal').maxHp * 2);
  });

  it('applies rare, elite and boss multipliers', () => {
    const n = enemyStats('snuffer', 8, 'normal');
    const r = enemyStats('snuffer', 8, 'rare');
    const e = enemyStats('snuffer', 8, 'elite');
    const b = enemyStats('snuffer', 8, 'boss');
    expect(r.maxHp / n.maxHp).toBeCloseTo(2.2, 1);
    expect(e.xp / n.xp).toBeCloseTo(12, 0);
    expect(b.maxHp / n.maxHp).toBeCloseTo(22, 0);
    expect(b.damage / n.damage).toBeCloseTo(2, 1);
  });

  it('rolls crits from the rng and scales with fire and level difference', () => {
    const always = (): number => 0;
    const never = (): number => 0.99;
    const base = { base: 100, moveMult: 1, critChance: 0.1, critMult: 1.5, attackerLevel: 5, targetLevel: 5 };
    expect(rollHit({ ...base, rng: never })).toEqual({ amount: 100, crit: false });
    expect(rollHit({ ...base, rng: always })).toEqual({ amount: 150, crit: true });
    expect(rollHit({ ...base, rng: never, onFire: true, fireBonus: 0.5 }).amount).toBe(150);
    expect(rollHit({ ...base, rng: never, attackerLevel: 7 }).amount).toBe(116);
    expect(levelDiffMult(20, 1)).toBe(1.4);
    expect(levelDiffMult(1, 20)).toBe(0.6);
  });

  it('gives MMO-style xp falloff', () => {
    expect(xpForKill(10, 10, 100)).toBe(100);
    expect(xpForKill(5, 10, 100)).toBe(10);
    expect(xpForKill(1, 10, 100)).toBe(10);
    expect(xpForKill(8, 10, 100)).toBe(70);
    expect(xpForKill(12, 10, 100)).toBe(110);
    expect(conColor(4, 10)).toBe('grey');
    expect(conColor(16, 10)).toBe('red');
  });
});

describe('player', () => {
  it('grows hp and power with level', () => {
    expect(playerStats(1, bare).maxHp).toBe(100);
    expect(playerStats(10, bare).maxHp).toBe(280);
    expect(playerStats(20, bare).maxHp).toBe(480);
    expect(playerStats(20, bare).power).toBeGreaterThan(playerStats(1, bare).power * 5);
  });

  it('burns hotter and longer with kiln tiers', () => {
    const k0 = playerStats(10, bare);
    const k5 = playerStats(10, { kilnTier: 5, trinkets: [] });
    expect(k5.fireBonus).toBeGreaterThan(k0.fireBonus + 0.3);
    expect(k5.flameSeconds).toBeGreaterThan(k0.flameSeconds);
  });

  it('adds trinket bonuses', () => {
    const t = playerStats(10, { kilnTier: 0, trinkets: ['dew_locket', 'clover'] });
    expect(t.maxHp).toBe(Math.round(280 * 1.08));
    expect(t.critChance).toBeCloseTo(0.1);
  });

  it('charges a small, capped mending fee on death', () => {
    expect(deathPenalty(0)).toBe(0);
    expect(deathPenalty(1000)).toBe(50);
    expect(deathPenalty(1_000_000)).toBe(250);
  });
});

describe('data tables', () => {
  it('has combat data for every weapon with a 3–4 light chain and the roster skill', () => {
    for (const w of Object.keys(WEAPONS) as WeaponId[]) {
      const d = WEAPON_DATA[w];
      expect(d.kind).toBe(WEAPONS[w].kind);
      expect(d.light.length).toBeGreaterThanOrEqual(3);
      expect(d.light.length).toBeLessThanOrEqual(4);
      expect(d.skill.name).toBe(WEAPONS[w].skill);
      expect(d.skill.cooldown).toBeGreaterThan(0);
      if (d.kind === 'ranged') expect(d.ranged).toBeDefined();
    }
    expect(WEAPON_DATA.kettle.ranged?.pellets).toBe(7);
    expect(WEAPON_DATA.longbow.ranged?.gravity[1]).toBeLessThan(WEAPON_DATA.sling.ranged?.gravity[1] ?? 0);
  });

  it('has an item for every oddment drop', () => {
    for (const k of Object.keys(ENEMIES) as EnemyId[]) for (const d of ENEMIES[k].drops) expect(ITEMS[d], d).toBeDefined();
  });
});
