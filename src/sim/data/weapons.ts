// Per-weapon combat data. Damage of a move = weaponDamage(...) * move.mult.
// Stagger is in the same units as enemy poise.
import { WEAPONS, type WeaponId } from '../../data/roster';

export type SpeedClass = 'fast' | 'medium' | 'slow' | 'heavy';

/** Seconds per light attack for each speed class. */
export const SWING_SECONDS: Record<SpeedClass, number> = { fast: 0.28, medium: 0.45, slow: 0.62, heavy: 0.85 };

export interface MoveDef {
  name: string;
  mult: number;
  stagger: number;
  /** Hits per use for multi-hit moves (each hit at `mult`). Default 1. */
  hits?: number;
}

export interface HeavyDef extends MoveDef {
  /** Seconds held to fully charge. */
  chargeTime: number;
}

export interface SkillDef extends MoveDef {
  cooldown: number;
  blurb: string;
}

export interface RangedDef {
  /** m/s at no charge and at full charge. */
  speed: readonly [number, number];
  /** Multiplier on world gravity at no charge and at full charge. */
  gravity: readonly [number, number];
  /** Seconds to full draw for the heavy (charged) shot. */
  chargeTime: number;
  pellets: number;
  spreadDeg: number;
  maxRange: number;
  /** Burst radius in metres on impact, 0 = none. */
  splash: number;
}

export interface WeaponData {
  id: WeaponId;
  name: string;
  kind: 'melee' | 'ranged';
  /** Damage factor on player power. Ranged with pellets: per pellet. */
  base: number;
  speed: SpeedClass;
  /** Melee: reach of the arc in metres. Ranged: effective range. */
  range: number;
  /** Melee swing arc in degrees (0 for ranged). */
  arcDeg: number;
  light: readonly MoveDef[];
  heavy: HeavyDef;
  skill: SkillDef;
  ranged?: RangedDef;
  /** Scales Maeve's upgrade acorn prices. */
  upgradeCost: number;
}

export const WEAPON_TIER_MAX = 5;

/** +12% damage per upgrade tier. */
export function weaponTierMult(tier: number): number {
  return 1 + 0.12 * Math.min(WEAPON_TIER_MAX, Math.max(0, Math.floor(tier)));
}

const skill = (id: WeaponId, mult: number, stagger: number, cooldown: number, blurb: string, hits?: number): SkillDef =>
  ({ name: WEAPONS[id].skill, mult, stagger, cooldown, blurb, ...(hits ? { hits } : {}) });

export const WEAPON_DATA: Record<WeaponId, WeaponData> = {
  staff: {
    id: 'staff', name: WEAPONS.staff.name, kind: 'melee', base: 1.0, speed: 'medium', range: 2.6, arcDeg: 140,
    light: [
      { name: 'Sweep', mult: 1.0, stagger: 10 },
      { name: 'Back Sweep', mult: 1.0, stagger: 10 },
      { name: 'Twirl', mult: 1.15, stagger: 12 },
      { name: 'Flare Thrust', mult: 1.4, stagger: 18 },
    ],
    heavy: { name: 'Ember Overhead', mult: 2.2, stagger: 32, chargeTime: 0.6 },
    skill: skill('staff', 1.8, 30, 12, 'Spin the flame in a full circle: hits all round you and lights every brazier it touches.'),
    upgradeCost: 0.8,
  },
  sling: {
    id: 'sling', name: WEAPONS.sling.name, kind: 'ranged', base: 0.85, speed: 'medium', range: 30, arcDeg: 0,
    light: [
      { name: 'Flick', mult: 1.0, stagger: 6 },
      { name: 'Flick', mult: 1.0, stagger: 6 },
      { name: 'Whirl Shot', mult: 1.3, stagger: 10 },
    ],
    heavy: { name: 'Hot Coal', mult: 1.9, stagger: 22, chargeTime: 0.7 },
    skill: skill('sling', 0.9, 8, 12, 'Lob five coals in a fan; each bursts in sparks.', 5),
    // Lobs: slow and arcing; a full whirl flattens it a little.
    ranged: { speed: [16, 22], gravity: [1.0, 0.8], chargeTime: 0.7, pellets: 1, spreadDeg: 0, maxRange: 30, splash: 1.5 },
    upgradeCost: 0.8,
  },
  axe: {
    id: 'axe', name: WEAPONS.axe.name, kind: 'melee', base: 1.4, speed: 'slow', range: 2.2, arcDeg: 100,
    light: [
      { name: 'Chop', mult: 1.0, stagger: 14 },
      { name: 'Chop', mult: 1.05, stagger: 14 },
      { name: 'Splitting Overhead', mult: 1.6, stagger: 28 },
    ],
    heavy: { name: 'Felling Swing', mult: 2.6, stagger: 40, chargeTime: 0.8 },
    skill: skill('axe', 3.5, 60, 14, 'A great two-handed overhead that lands like a falling tree, in a line ahead of you.'),
    upgradeCost: 1.0,
  },
  longbow: {
    id: 'longbow', name: WEAPONS.longbow.name, kind: 'ranged', base: 1.2, speed: 'slow', range: 70, arcDeg: 0,
    light: [
      { name: 'Snap Shot', mult: 0.6, stagger: 5 },
      { name: 'Snap Shot', mult: 0.6, stagger: 5 },
      { name: 'Nock and Loose', mult: 0.8, stagger: 8 },
    ],
    heavy: { name: 'Full Draw', mult: 2.0, stagger: 25, chargeTime: 0.9 },
    skill: skill('longbow', 0.9, 10, 14, 'Five thistle-fletched arrows rain down on the spot you mark.', 5),
    // Nearly flat when fully drawn.
    ranged: { speed: [30, 60], gravity: [0.5, 0.1], chargeTime: 0.9, pellets: 1, spreadDeg: 0, maxRange: 70, splash: 0 },
    upgradeCost: 1.0,
  },
  greatsword: {
    id: 'greatsword', name: WEAPONS.greatsword.name, kind: 'melee', base: 2.0, speed: 'heavy', range: 3.2, arcDeg: 160,
    light: [
      { name: 'Gate Swing', mult: 1.0, stagger: 20 },
      { name: 'Return Swing', mult: 1.0, stagger: 20 },
      { name: 'Barrow Cleave', mult: 1.5, stagger: 35 },
    ],
    heavy: { name: 'Hinge Drop', mult: 2.6, stagger: 55, chargeTime: 1.0 },
    skill: skill('greatsword', 4.0, 90, 16, 'Shoulder the blade and charge like a gate swinging open; knocks foes flat.'),
    upgradeCost: 1.2,
  },
  kettle: {
    id: 'kettle', name: WEAPONS.kettle.name, kind: 'ranged', base: 0.32, speed: 'medium', range: 12, arcDeg: 0,
    light: [
      { name: 'Puff', mult: 1.0, stagger: 3 },
      { name: 'Puff', mult: 1.0, stagger: 3 },
      { name: 'Double Puff', mult: 1.2, stagger: 4 },
    ],
    heavy: { name: 'Big Puff', mult: 1.6, stagger: 5, chargeTime: 0.6 },
    skill: skill('kettle', 1.2, 4, 12, 'Tip the kettle and pour a cone of boiling cinders; everything hit catches fire.', 10),
    // Seven pellets in a pepper-pot spread; mult and stagger are per pellet.
    ranged: { speed: [26, 30], gravity: [0.6, 0.5], chargeTime: 0.6, pellets: 7, spreadDeg: 24, maxRange: 12, splash: 0 },
    upgradeCost: 1.2,
  },
  billhooks: {
    id: 'billhooks', name: WEAPONS.billhooks.name, kind: 'melee', base: 0.72, speed: 'fast', range: 2.0, arcDeg: 120,
    light: [
      { name: 'Snip', mult: 1.0, stagger: 6 },
      { name: 'Snip', mult: 1.0, stagger: 6 },
      { name: 'Lop', mult: 1.1, stagger: 8 },
      { name: 'Hedge Hook', mult: 1.5, stagger: 14 },
    ],
    // the cross cut is what answers a hard hide or a bogle's guard (combat/weapons.test.ts)
    heavy: { name: 'Cross Cut', mult: 2.4, stagger: 32, chargeTime: 0.5 },
    skill: skill('billhooks', 0.6, 6, 10, 'A whirl of eight quick cuts, like a hedge getting its spring trim.', 8),
    upgradeCost: 1.3,
  },
};

export const WEAPON_IDS = Object.keys(WEAPON_DATA) as WeaponId[];
