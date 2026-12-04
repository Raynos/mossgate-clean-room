// Reward tuning. Mirrors the curve in sim/rules.ts (xpToNext, mobXp,
// mobAcorns) so quest content does not import the sim's internals; if that
// curve changes, change these three functions to match.
import { MAX_LEVEL } from '../../../data/roster';

const clampLevel = (l: number): number => Math.min(MAX_LEVEL, Math.max(1, Math.floor(l)));
const mobXp = (l: number): number => 8 + 4 * clampLevel(l);
const mobAcorns = (l: number): number => 3 + 2 * clampLevel(l);
/** the bar is stretched for all the elites about, as in sim/rules.ts */
const bonusXpFactor = (l: number): number => 1.1 + 0.022 * (clampLevel(l) - 1);

export function xpToNext(level: number): number {
  const l = clampLevel(level);
  if (l >= MAX_LEVEL) return 0;
  const minutes = 2 + 0.55 * (l - 1);
  return Math.round((minutes * 2.5 * mobXp(l) * bonusXpFactor(l)) / 0.5 / 10) * 10;
}

/** Total xp from level 1 to (fractional) level `l`. */
export function xpAt(l: number): number {
  const whole = clampLevel(l);
  let sum = 0;
  for (let i = 1; i < whole; i++) sum += xpToNext(i);
  return sum + (l - whole) * xpToNext(whole);
}

/**
 * The share of the main quest: half the xp across a chapter's levels. The
 * foes a chapter sends you after make up the rest; a chapter that asks for
 * few fights, or whose foes pay little to a hero at its level, pays a larger
 * share, so the main line alone meets every chapter's level
 * (xp-chain.test.ts plays it through). Side quests put you ahead.
 */
export const MAIN_SHARE = 0.5;
/** Acorns stay where the economy was tuned: on the old 35% share of the xp. */
const ACORN_SHARE = 0.35;

const round5 = (n: number): number => Math.max(5, Math.round(n / 5) * 5);

function acornsFor(xp: number, level: number): number {
  // Quests pay 40% of the acorns killing would, as in sim/rules.ts.
  return round5((((xp / mobXp(level)) * mobAcorns(level)) * 0.4) / 0.6);
}

/** Main chapter reward spanning levels `from` -> `to` (fractional ok). */
export function chapter(from: number, to: number, share = MAIN_SHARE): { xp: number; acorns: number } {
  const span = xpAt(to) - xpAt(from);
  return { xp: round5(share * span), acorns: acornsFor(round5(ACORN_SHARE * span), from) };
}

export type RewardSize = 'small' | 'normal' | 'big' | 'epic';
const SHARE: Record<RewardSize, number> = { small: 0.06, normal: 0.12, big: 0.2, epic: 0.4 };

/** Side / course / happening reward at a level. */
export function reward(level: number, size: RewardSize = 'normal'): { xp: number; acorns: number } {
  const l = clampLevel(level);
  const base = xpToNext(l) || xpToNext(MAX_LEVEL - 1);
  const xp = round5(base * SHARE[size]);
  return { xp, acorns: acornsFor(xp, l) };
}
