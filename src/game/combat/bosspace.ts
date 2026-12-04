// How long each main boss takes to fall, in one place (PLAYTHROUGH-R1
// problems 36 and 41). Each boss's health is set from the hero who comes to
// him: the level of his chapter (between the level it opens at and the next
// chapter's) and the gear the story gives by then (a staff, a tier every
// four levels, a kiln tier every six). His pool is the seconds he should
// last times what that hero takes off him a second, so the fight's length is
// set here and nowhere else (bosses.ts reads `bossHpMult`).
//
// What the hero takes off a second is his light staff blow (the weapon's
// base hit at his tier and power, and the level gap) times the boss's pace:
// light blows' worth a second that the boss's own fight lets land (his
// openings, his armour, his cloak, the fire he fears). The paces are measured
// with the answer bot at these heroes (docs/COMBAT.md "Boss health");
// bosspace.test.ts plays each fight to keep them honest.
import { ELITES, type EliteId } from '../../data/roster';
import { basePower, enemyStats, levelDiffMult, weaponDamage } from '../../sim/rules';

export interface BossPace {
  /** the hero's level when he comes to this boss */
  hero: number;
  /** seconds the fight should take that hero, hand play (docs/COMBAT.md: 90 to 180) */
  seconds: number;
  /** light blows' worth a second his fight lets land */
  pace: number;
  /**
   * What his own blows are worth (BossDef.dmg; default 1): set so a hero of
   * this level, eating as a player does, beats him 4 to 6 times in 8 by hand
   * (docs/COMBAT.md "Every main boss, the driver eating").
   */
  blows?: number;
  /**
   * The share of the bot's pace a hand lands in his fight (default 1),
   * measured by real input: the Sleeper King's blinks, long beam and
   * road-wardens leave a hand a fifth of the openings the bot takes.
   */
  hand?: number;
}

/** The main bosses: the three dungeon bosses and Old Hush. */
export const BOSS_PACE = {
  grindle: { hero: 9, seconds: 90, pace: 1.3, blows: 0.65 },
  foreman: { hero: 13, seconds: 110, pace: 2.2 },
  sleeperking: { hero: 15, seconds: 110, pace: 1.35, blows: 0.6, hand: 0.21 },
  oldhush: { hero: 20, seconds: 100, pace: 2.63 },
} as const satisfies Partial<Record<EliteId, BossPace>>;

export type PacedBoss = keyof typeof BOSS_PACE;

/** The gear the story gives a hero of this level: staff tier and kiln tier (the curve tools/media's story() stages). */
export function paceGear(level: number): { tier: number; kiln: number } {
  return { tier: Math.min(5, Math.floor(level / 4)), kiln: Math.min(3, Math.floor(level / 6)) };
}

/** The light staff blow of the hero who comes to this boss, on him. */
export function heroLight(id: PacedBoss): number {
  const p = BOSS_PACE[id];
  return weaponDamage('staff', paceGear(p.hero).tier, basePower(p.hero)) * levelDiffMult(p.hero, ELITES[id].level);
}

/** What that hero, by hand, takes off him a second. */
export function expectedDps(id: PacedBoss): number {
  return heroLight(id) * BOSS_PACE[id].pace * ((BOSS_PACE[id] as BossPace).hand ?? 1);
}

/** What his blows are worth (BossDef.dmg). */
export function bossBlows(id: PacedBoss): number {
  return (BOSS_PACE[id] as BossPace).blows ?? 1;
}

/** His health. */
export function bossPool(id: PacedBoss): number {
  return Math.round(BOSS_PACE[id].seconds * expectedDps(id));
}

/** The multiplier on a boss's health (BossDef.hp) that gives him his pool. */
export function bossHpMult(id: PacedBoss): number {
  const e = ELITES[id];
  return bossPool(id) / enemyStats(e.kind, e.level, 'boss').maxHp;
}
