// The numbers. Pure functions only: no state, no bus, no DOM.
import type { EnemyTier } from '../core/events';
import { MAX_LEVEL, ZONES, type EnemyId, type WeaponId, type ZoneId } from '../data/roster';
import { TRINKETS, type TrinketBonus, type TrinketId } from './data/items';
import { WEAPON_DATA, weaponTierMult } from './data/weapons';

export { MAX_LEVEL };

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
export const clampLevel = (level: number): number => clamp(Math.floor(level), 1, MAX_LEVEL);

// ---------------------------------------------------------------- pacing
// The xp curve is built from a time budget: minutes of play per level, the
// kill rate of an ordinary player (travel included) and the xp of an on-level
// mob. Quests are meant to supply the other half, hence the factor of 2.
export const KILLS_PER_MINUTE = 2.5;
export const QUEST_XP_SHARE = 0.5;
// Rares, elites, bosses, bounties, courses and discovery add xp on top of
// plain kills and quests: little at level 1, ~50% by the late bands where
// elites are thick on the ground. The bar is stretched to match.
export function bonusXpFactor(level: number): number {
  return 1.1 + 0.022 * (clampLevel(level) - 1);
}
// A quest pays this many acorns per acorn that kills worth the same xp would
// drop. Elites, bounties and oddment sales sit on the kill side of the
// ledger, so 1.4 works out at roughly 40% of all income from quests.
export const QUEST_ACORN_RATIO = 1.4;

/** Intended minutes to go from `level` to `level + 1` (2 min at 1, ~12 at 19). */
export function minutesForLevel(level: number): number {
  return 2 + 0.55 * (clampLevel(level) - 1);
}

/** Base xp of a normal, on-level enemy with a kind scalar of 1. */
export function mobXp(level: number): number {
  return 8 + 4 * clampLevel(level);
}

/** Base acorns (mean) of a normal, on-level enemy with a kind scalar of 1. */
export function mobAcorns(level: number): number {
  return 3 + 2 * clampLevel(level);
}

/** Xp needed to go from `level` to `level + 1`. 0 at MAX_LEVEL. */
export function xpToNext(level: number): number {
  const l = clampLevel(level);
  if (l >= MAX_LEVEL) return 0;
  const raw = (minutesForLevel(l) * KILLS_PER_MINUTE * mobXp(l) * bonusXpFactor(l)) / (1 - QUEST_XP_SHARE);
  return Math.round(raw / 10) * 10;
}

/** xpToNext for 1..19, handy for HUD and tests. */
export const XP_TABLE: readonly number[] = Array.from({ length: MAX_LEVEL - 1 }, (_, i) => xpToNext(i + 1));

/**
 * Suggested quest reward for the quest engine. A level's quests should add up
 * to ~35% of its bar (half of kill+quest xp, the rest is bonus xp), e.g. two
 * normal quests and a small one per level.
 */
export function questReward(level: number, size: 'small' | 'normal' | 'big' | 'epic' = 'normal'): { xp: number; acorns: number } {
  const share = { small: 0.08, normal: 0.15, big: 0.25, epic: 0.5 }[size];
  const l = clampLevel(level);
  const xp = Math.round((xpToNext(l) || xpToNext(MAX_LEVEL - 1)) * share);
  const acorns = Math.round((xp / mobXp(l)) * mobAcorns(l) * QUEST_ACORN_RATIO);
  return { xp, acorns };
}

// ---------------------------------------------------------------- player
export interface Loadout {
  kilnTier: number;
  trinkets: readonly (TrinketId | null)[];
}

export interface PlayerStats {
  maxHp: number;
  power: number;
  critChance: number;
  critMult: number;
  /** Extra damage fraction while the weapon carries a flame. */
  fireBonus: number;
  /** How long a flame from a brazier stays on the weapon. */
  flameSeconds: number;
  moveSpeedMult: number;
  glideMult: number;
  acornMult: number;
  xpMult: number;
  healMult: number;
}

export function basePlayerHp(level: number): number {
  return 100 + 20 * (clampLevel(level) - 1);
}

export function basePower(level: number): number {
  return 10 + 3 * (clampLevel(level) - 1);
}

export const KILN_MAX = 5;

export function playerStats(level: number, loadout: Loadout): PlayerStats {
  const kiln = clamp(Math.floor(loadout.kilnTier), 0, KILN_MAX);
  const b: Required<TrinketBonus> = {
    hpPct: 0, powerPct: 0, crit: 0, critMult: 0, fireBonus: 0, flameSeconds: 0,
    moveSpeed: 0, glide: 0, acorns: 0, xp: 0, heal: 0,
  };
  for (const t of loadout.trinkets) {
    if (!t) continue;
    const bonus = TRINKETS[t]?.bonus;
    if (!bonus) continue;
    for (const k of Object.keys(b) as (keyof TrinketBonus)[]) b[k] += bonus[k] ?? 0;
  }
  return {
    maxHp: Math.round(basePlayerHp(level) * (1 + b.hpPct)),
    power: Math.round(basePower(level) * (1 + b.powerPct) * 10) / 10,
    critChance: 0.05 + b.crit,
    critMult: 1.5 + b.critMult,
    // A bare flame adds 15%; each kiln tier adds 7% ("every weapon burns hotter").
    fireBonus: 0.15 + 0.07 * kiln + b.fireBonus,
    // a minute bare: long enough to carry the Market Hearth's fire to the Glowworm Sky without sprinting the whole way
    flameSeconds: 60 + 15 * kiln + b.flameSeconds,
    moveSpeedMult: 1 + b.moveSpeed,
    glideMult: 1 + b.glide,
    acornMult: 1 + b.acorns,
    xpMult: 1 + b.xp,
    healMult: 1 + b.heal,
  };
}

// ---------------------------------------------------------------- enemies
export interface EnemyKindScalars {
  hp: number;
  dmg: number;
  xp: number;
  acorns: number;
  /** Stagger points to flinch at tier normal. Move stagger is in the same units. */
  poise: number;
  /** Metres per second when chasing. */
  moveSpeed: number;
  /** Seconds between attacks. */
  attackEvery: number;
}

const kind = (hp: number, dmg: number, xp: number, poise: number, moveSpeed: number, attackEvery: number, acorns = 1): EnemyKindScalars =>
  ({ hp, dmg, xp, acorns, poise, moveSpeed, attackEvery });

export const ENEMY_KINDS: Record<EnemyId, EnemyKindScalars> = {
  mossling: kind(0.75, 0.8, 0.85, 15, 4.5, 1.6), // comes in packs, so each is soft
  burrback: kind(1.0, 0.9, 1.0, 25, 3.5, 2.2),
  snuffer: kind(0.9, 0.9, 1.0, 18, 4.0, 2.0, 1.1),
  thornhound: kind(0.9, 1.15, 1.05, 20, 6.0, 1.4),
  gloomling: kind(0.75, 0.85, 0.85, 15, 4.5, 1.6),
  bogtoad: kind(1.2, 1.0, 1.1, 35, 3.0, 2.4),
  wisp: kind(0.6, 1.0, 0.9, 10, 3.5, 2.0, 1.1), // glass-jaw ranged floater
  mudlurk: kind(1.3, 1.05, 1.15, 40, 2.8, 2.6),
  cobble: kind(1.7, 1.35, 1.3, 80, 2.2, 3.2, 1.2), // golem: tanky, slow, hits hard
  pelter: kind(0.8, 0.9, 0.95, 15, 4.0, 2.0),
  glowmoth: kind(0.7, 1.0, 0.95, 12, 5.5, 1.8),
  galecrow: kind(0.8, 1.1, 1.0, 15, 7.0, 2.4),
  torram: kind(1.3, 1.25, 1.2, 50, 6.5, 3.0),
  bogle: kind(1.1, 1.15, 1.1, 30, 3.8, 2.0),
  stonewarden: kind(1.6, 1.3, 1.3, 90, 2.4, 3.0, 1.2), // walking menhir
  roadbogle: kind(1.1, 1.15, 1.1, 30, 3.8, 2.0),
  hushling: kind(1.0, 1.1, 1.1, 25, 4.2, 1.8, 1.1),
};

export interface TierScalars { hp: number; dmg: number; xp: number; acorns: number; poise: number }

export const TIER_SCALARS: Record<EnemyTier, TierScalars> = {
  normal: { hp: 1, dmg: 1, xp: 1, acorns: 1, poise: 1 },
  rare: { hp: 2.2, dmg: 1.3, xp: 4, acorns: 2.5, poise: 1.5 },
  elite: { hp: 7, dmg: 1.6, xp: 12, acorns: 5, poise: 3 },
  boss: { hp: 22, dmg: 2, xp: 40, acorns: 12, poise: 5 },
};

export interface EnemyStats {
  maxHp: number;
  damage: number;
  xp: number;
  acorns: readonly [number, number];
  poise: number;
  moveSpeed: number;
  attackEvery: number;
}

/**
 * Hp is ~4.2 light staff hits of an on-level player, growing 3%/level faster
 * than player power so weapon tiers matter; damage is 1/12 of on-level hp.
 */
export function enemyBaseHp(level: number): number {
  const l = clampLevel(level);
  return 4.2 * basePower(l) * (1 + 0.03 * (l - 1));
}

export function enemyBaseDamage(level: number): number {
  return basePlayerHp(level) / 12;
}

export function enemyStats(k: EnemyId, level: number, tier: EnemyTier): EnemyStats {
  const s = ENEMY_KINDS[k];
  const t = TIER_SCALARS[tier];
  const mean = mobAcorns(level) * s.acorns * t.acorns;
  return {
    maxHp: Math.round(enemyBaseHp(level) * s.hp * t.hp),
    damage: Math.round(enemyBaseDamage(level) * s.dmg * t.dmg * 10) / 10,
    xp: Math.round(mobXp(level) * s.xp * t.xp),
    acorns: [Math.max(1, Math.round(mean * 0.6)), Math.max(1, Math.round(mean * 1.4))],
    poise: Math.round(s.poise * t.poise),
    moveSpeed: s.moveSpeed,
    attackEvery: s.attackEvery,
  };
}

export function rollAcorns(range: readonly [number, number], rng: () => number): number {
  const [lo, hi] = range;
  return lo + Math.floor(rng() * (hi - lo + 1));
}

// ---------------------------------------------------------------- weapons
/** Damage of one base hit (move mult 1, per pellet for the kettle). */
export function weaponDamage(weapon: WeaponId, tier: number, playerPower: number): number {
  return playerPower * WEAPON_DATA[weapon].base * weaponTierMult(tier);
}

// ---------------------------------------------------------------- hits
/** ±8% per level of difference, clamped to ±40%. */
export function levelDiffMult(attackerLevel: number, targetLevel: number): number {
  return clamp(1 + 0.08 * (attackerLevel - targetLevel), 0.6, 1.4);
}

export interface HitInput {
  base: number;
  moveMult: number;
  rng: () => number;
  critChance?: number;
  critMult?: number;
  onFire?: boolean;
  fireBonus?: number;
  attackerLevel: number;
  targetLevel: number;
}

export function rollHit(h: HitInput): { amount: number; crit: boolean } {
  const crit = (h.critChance ?? 0) > 0 && h.rng() < (h.critChance ?? 0);
  let amount = h.base * h.moveMult * levelDiffMult(h.attackerLevel, h.targetLevel);
  if (h.onFire) amount *= 1 + (h.fireBonus ?? 0);
  if (crit) amount *= h.critMult ?? 1.5;
  return { amount: Math.max(1, Math.round(amount)), crit };
}

// ---------------------------------------------------------------- xp from kills
/** MMO-style: up to +25% for tougher mobs, sliding to 10% for grey mobs 5+ levels below. */
export function xpForKill(enemyLevel: number, playerLevel: number, baseXp: number): number {
  const diff = enemyLevel - playerLevel;
  let mult: number;
  if (diff >= 0) mult = 1 + 0.05 * Math.min(diff, 5);
  else if (diff <= -5) mult = 0.1;
  else mult = 1 + 0.15 * diff;
  return Math.max(1, Math.round(baseXp * mult));
}

export type ConColor = 'grey' | 'green' | 'yellow' | 'orange' | 'red';

/** Nameplate colour of an enemy relative to the player. */
export function conColor(enemyLevel: number, playerLevel: number): ConColor {
  const d = enemyLevel - playerLevel;
  if (d <= -5) return 'grey';
  if (d <= -3) return 'green';
  if (d <= 2) return 'yellow';
  if (d <= 4) return 'orange';
  return 'red';
}

// ---------------------------------------------------------------- death & discovery
/** The mending fee: 5% of acorns carried, never more than 250. */
export function deathPenalty(acorns: number): number {
  return Math.min(250, Math.floor(Math.max(0, acorns) * 0.05));
}

/** Representative level of a zone: the middle of its band, 1 for the safe towns. */
export function zoneLevel(zone: ZoneId): number {
  const band = ZONES[zone].band;
  return band ? Math.round((band[0] + band[1]) / 2) : 1;
}

/** One-off reward the first time a medal tier (1 bronze, 2 silver, 3 gold) is reached. */
export function courseReward(level: number, medal: 1 | 2 | 3): { xp: number; acorns: number } {
  const mult = [3, 5, 8][medal - 1];
  return { xp: Math.round(mobXp(level) * mult), acorns: Math.round(mobAcorns(level) * mult) };
}

export type DiscoveryKind = 'zone' | 'poi' | 'fire' | 'collectible';

/** Small xp for finding things, as a fraction of the current level's bar. */
export function discoveryXp(kind: DiscoveryKind, level: number): number {
  const share = { zone: 0.04, poi: 0.01, fire: 0.015, collectible: 0.008 }[kind];
  const bar = xpToNext(level) || xpToNext(MAX_LEVEL - 1);
  return Math.max(5, Math.round(bar * share));
}
