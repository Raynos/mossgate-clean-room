// Attack sets and behaviour profiles for the 17 enemy kinds. Pure data.
//
// Damage: `dmg` multiplies the enemy's base damage (enemyStats().damage), which
// is 1/12 of an on-level player's hp. The first attack in each list is the
// kind's basic attack and is tuned so kind.dmg × dmg ≈ 1: an unblocked player
// survives ~12 of them. Heavier moves sit at 1.3–1.6×.
//
// Windups: basic attacks 0.45–0.8 s; heavies and anything that covers ground
// 0.8 s or more (tells.ts holds every attack to its floor).
import { ENEMIES, type EnemyId } from '../../data/roster';
import type { AttackDef } from './types';

/** AttackDef plus the knobs the logic needs. Extra fields are ignored by the game. */
export interface AttackSpec extends AttackDef {
  /** lowest boss phase that may use it */
  phase?: number;
  /** relative pick weight (default 1) */
  weight?: number;
  /** where a slam lands: 'self', 'front' (range ahead; default when `range` is set) or 'target' (the player's feet) */
  at?: 'self' | 'front' | 'target';
  /** fraction of the windup after which facing and aim lock (default 0.7) */
  lockAt?: number;
  /** teleports this far to the player's flank at the start of the active frames */
  blink?: number;
  /** hidden (untargetable) through the windup: vanishing, blinking */
  hide?: boolean;
  /** travels under the ground to the aim point during the windup, hidden (mudlurk) */
  burrow?: boolean;
  /** jumps to the aim point during the active frames; the slam lands as it comes down */
  leap?: boolean;
  /** flying lunge that drops to the player's height and climbs back after */
  dive?: boolean;
  /** nova travels outward as a ring at this speed (m/s) */
  wave?: number;
  /** extra rings after the first, `ringGap` s apart */
  rings?: number;
  ringGap?: number;
  /** a travelling ring that misses an airborne player */
  jumpable?: boolean;
  /** leaves a cloud for this many seconds that hurts `dmg` per tick (0.75 s) */
  linger?: number;
  /** damage taken multiplier during the active frames (rolling armour) */
  guard?: number;
  /** a miss leaves it open for its recover: double damage taken, double poise damage */
  exposed?: boolean;
  /** spent: open for its whole recover whether it landed or not (Old Hush after his ring; the time to step in) */
  spent?: boolean;
  /** a lunge that runs into a wall stuns it this long (exposed) */
  wallStun?: number;
  /** heals itself by this fraction of the damage it deals */
  drain?: number;
  /** straight into this attack id after the recover (feints, vanish-and-strike) */
  next?: string;
  /** floaters: the recover sinks to this hover height (m), down where a staff can reach */
  settle?: number;
  /** snuff: puts out a lit fire within this distance (default 2.2: it must walk there) */
  snuffRange?: number;
  /** summons: level of the adds (default own level − 1) and the cap on that kind alive in the group */
  summonLevel?: number;
  summonMax?: number;
  /** only chosen by script (fire-seeking, chains), never by the picker */
  scripted?: boolean;
}

export interface KindProfile {
  kind: EnemyId;
  /** roster model family */
  family: string;
  radius: number;
  height: number;
  flying: boolean;
  /** hover height above ground or water (flying) */
  hover: number;
  /** notice range, metres (×0.55 from behind) */
  notice: number;
  /** turn rate, rad/s */
  turn: number;
  /** distance from the player's body it likes to hold while waiting, metres */
  prefer: number;
  /** runs away when the player is closer than this (0: never) */
  keepAway: number;
  /** seconds it circles before committing to an attack (thornhound) */
  circle: number;
  /** may wade into water deeper than 0.6 m */
  swim: boolean;
  /** goes for lit fires and snuffs them */
  snuffs: boolean;
  /** stands as a stone until the player comes this close (0: no) */
  dormant: number;
  /** mist-kind: +50% from burning hits and burns, and cold blows only part the mist (MIST_COLD_MULT) */
  mist: boolean;
  /** a hard hide or a blade on guard: light blows deal this share (of damage and poise) unless it is open (exposed, or recovering); heavies and skills land in full. Not on elites, which have their own kits */
  hide?: number;
  /** a mist-kind's share of an unlit blow (default MIST_COLD_MULT) */
  cold?: number;
  /** an attack id it answers a blow its hide or blade turned with, straight away (cooldown permitting) */
  riposte?: string;
  /** runs from a close player at this multiple of its speed, and may run again after `cooldown` s */
  flee?: { speed: number; cooldown: number };
  /** multiplies the seconds between its attacks (under 1: it presses harder) */
  pace?: number;
  /** multiplies the kind's poise (how much stagger breaks its guard) */
  poise?: number;
  /** first entry is the basic attack */
  attacks: AttackSpec[];
  /** the rare's extra move */
  rare: AttackSpec;
}

// ---------------------------------------------------------------- tuning
export const MIST_FIRE_MULT = 1.5;
/** what an unlit blow does to a mist-kind */
export const MIST_COLD_MULT = 0.7;
export const SNUFF_RANGE = 2.2;

/** Seconds of wind-up, at least (tells.ts holds every attack to these). */
export const TELL = {
  /** any blow from a normal or rare foe */
  normal: 0.45,
  /** any blow from an elite or a boss: bigger bodies, bigger hits */
  big: 0.6,
  /** heavy blows and anything that covers ground (slams, rings, lobs, beams, marked moves) */
  heavy: 0.8,
  /** a boss's big blow (a heavy one, or an armoured area) */
  bossBig: 1.4,
} as const;

type Extra = Partial<AttackSpec>;
const A = (
  id: string, shape: AttackSpec['shape'], anim: string,
  windup: number, active: number, recover: number, dmg: number, extra: Extra = {},
): AttackSpec => ({ id, shape, anim, windup, active, recover, dmg, ...extra });

// Shared moves
const snuff = (windup = 2.2): AttackSpec =>
  A('snuff', 'snuff', 'snuff', windup, 0.2, 0.8, 0, { scripted: true, marker: true, radius: 1.4 });
const blinkStep = (dist: number, cooldown: number, anim = 'blink'): AttackSpec =>
  A('blink', 'nova', anim, 0.4, 0.05, 0.2, 0, { radius: 0, blink: dist, hide: true, cooldown, minDist: 0, maxDist: 12, weight: 0.6 });

const P = (p: Omit<KindProfile, 'family' | 'flying' | 'hover' | 'keepAway' | 'circle' | 'swim' | 'snuffs' | 'dormant' | 'mist'> & Partial<KindProfile>): KindProfile => ({
  family: ENEMIES[p.kind].shape, flying: false, hover: 0, keepAway: 0, circle: 0, swim: false, snuffs: false, dormant: 0, mist: false, ...p,
});

// ---------------------------------------------------------------- the kinds
const mosslingKit = (basic: number): AttackSpec[] => [
  A('nip', 'swipe', 'bite', 0.5, 0.15, 0.5, basic, { range: 1.3, arc: 1.6, knock: 2 }),
  A('pounce', 'lunge', 'pounce', 0.65, 0.3, 0.7, basic * 1.15, { range: 4.5, width: 0.6, minDist: 2.5, maxDist: 5.5, cooldown: 5, knock: 4 }),
];

export const KINDS: Record<EnemyId, KindProfile> = {
  // Pack ambushers: soft, quick, they nip in pairs while the rest circle.
  mossling: P({
    kind: 'mossling', radius: 0.45, height: 0.8, notice: 15, turn: 7, prefer: 3.2,
    attacks: mosslingKit(1.25),
    rare: A('spin', 'nova', 'spin', 0.8, 0.3, 0.6, 1.2, { radius: 2.2, marker: true, cooldown: 7, maxDist: 1.8 }),
  }),
  gloomling: P({
    kind: 'gloomling', radius: 0.45, height: 0.8, notice: 14, turn: 7, prefer: 3.2, pace: 0.7,
    attacks: [
      ...mosslingKit(1.18),
      A('glowpuff', 'lob', 'puff', 0.8, 0.1, 0.6, 0.35, { projectile: 'spore', speed: 9, radius: 1.6, linger: 3, marker: true, minDist: 4, maxDist: 12, cooldown: 8 }),
      // a pack that flashes together punishes standing among them swinging: roll out, or ring them first
      A('flash', 'nova', 'flash', 0.9, 0.2, 1.0, 1.4, { radius: 2.4, marker: true, cooldown: 5, maxDist: 2.2, exposed: true }),
    ],
    rare: A('flash', 'nova', 'flash', 0.8, 0.2, 0.6, 1.2, { radius: 2.6, marker: true, cooldown: 7, maxDist: 2.2 }),
  }),
  // Curls up and rolls: armoured while rolling, dizzy (exposed) after.
  burrback: P({
    kind: 'burrback', radius: 0.6, height: 0.9, notice: 14, turn: 4.5, prefer: 3.5,
    attacks: [
      A('claw', 'swipe', 'claw', 0.55, 0.15, 0.55, 1.1, { range: 1.4, arc: 1.5, knock: 2 }),
      A('roll', 'lunge', 'roll', 0.95, 0.9, 1.5, 1.5, {
        range: 9, width: 0.8, marker: true, armored: true, guard: 0.3, exposed: true, wallStun: 1.6,
        minDist: 3.5, maxDist: 11, cooldown: 6, knock: 7, weight: 1.6,
      }),
    ],
    rare: A('quills', 'volley', 'quills', 0.75, 0.1, 0.7, 0.75, { projectile: 'thorn', count: 5, spread: 0.9, speed: 14, minDist: 3, maxDist: 14, cooldown: 6 }),
  }),
  // Goes for the nearest lit fire and snuffs it unless you pull it off.
  snuffer: P({
    kind: 'snuffer', radius: 0.45, height: 1.4, notice: 16, turn: 5, prefer: 3.5, snuffs: true, mist: true, cold: 0.5,
    attacks: [
      A('pinch', 'swipe', 'pinch', 0.55, 0.15, 0.55, 1.1, { range: 1.5, arc: 1.4, knock: 2 }),
      A('coldpuff', 'shot', 'puff', 0.7, 0.1, 0.6, 0.95, { projectile: 'hush', speed: 10, minDist: 4, maxDist: 13, cooldown: 4 }),
      snuff(),
    ],
    rare: A('clang', 'nova', 'clang', 1.0, 0.2, 0.8, 1.3, { radius: 3, marker: true, cooldown: 8, maxDist: 2.4, knock: 6 }),
  }),
  // Circles, then pounces.
  thornhound: P({
    kind: 'thornhound', radius: 0.55, height: 1.0, notice: 20, turn: 5, prefer: 5.5, circle: 1.8, poise: 1.4,
    attacks: [
      A('bite', 'swipe', 'bite', 0.45, 0.15, 0.5, 0.87, { range: 1.5, arc: 1.3, knock: 2 }),
      A('pounce', 'lunge', 'pounce', 0.8, 0.35, 1.6, 1.25, { range: 7, width: 0.7, marker: true, minDist: 3.5, maxDist: 8.5, cooldown: 3, knock: 5, weight: 2, exposed: true }),
    ],
    rare: A('thorns', 'volley', 'shake', 0.7, 0.1, 0.6, 0.7, { projectile: 'thorn', count: 3, spread: 0.5, speed: 16, minDist: 5, maxDist: 15, cooldown: 6 }),
  }),
  // Tongue lash (pulls), spit lobs, hop slam. Wades.
  bogtoad: P({
    kind: 'bogtoad', radius: 0.8, height: 1.1, notice: 15, turn: 3.5, prefer: 4, swim: true, hide: 0.4, poise: 1.6, pace: 0.8,
    attacks: [
      A('tongue', 'beam', 'tongue', 0.8, 0.2, 0.6, 1.0, { range: 6, width: 0.5, knock: -6, maxDist: 6 }),
      A('spit', 'lob', 'spit', 0.8, 0.1, 0.6, 1.0, { projectile: 'spit', speed: 12, radius: 1.6, marker: true, minDist: 5, maxDist: 16, cooldown: 3 }),
      A('hop', 'slam', 'hop', 1.0, 0.45, 1.4, 1.4, { at: 'target', leap: true, radius: 2.5, marker: true, minDist: 3, maxDist: 9, cooldown: 5, knock: 5, exposed: true }),
    ],
    rare: A('spray', 'volley', 'spit', 0.8, 0.1, 0.7, 0.75, { projectile: 'spit', count: 3, spread: 0.6, speed: 12, gravity: 9, minDist: 4, maxDist: 12, cooldown: 6 }),
  }),
  // Floats, blinks (hidden), throws slow cold motes, keeps its distance.
  wisp: P({
    kind: 'wisp', radius: 0.35, height: 0.7, flying: true, hover: 2.4, notice: 18, turn: 4, prefer: 9, keepAway: 5, mist: true, cold: 0.6, pace: 0.8,
    attacks: [
      A('mote', 'shot', 'cast', 0.7, 0.1, 0.6, 1.0, { projectile: 'wisp', speed: 9, minDist: 4, maxDist: 12, next: 'dip' }),
      // from out of reach, a fan of motes: roll it, or sling a coal into the wisp first
      A('motes', 'volley', 'cast', 0.8, 0.1, 0.7, 0.75, { projectile: 'wisp', count: 3, spread: 0.5, speed: 9, minDist: 6, maxDist: 18, cooldown: 7 }),
      // after each mote it drifts in to see what it hit, low and open: the staff's moment
      A('dip', 'lunge', 'cast', 0.2, 0.6, 1.5, 0, { range: 7, width: 0.5, dive: true, exposed: true, settle: 0.9, scripted: true }),
      blinkStep(8, 6),
    ],
    rare: A('motes', 'volley', 'cast', 0.8, 0.1, 0.7, 0.75, { projectile: 'wisp', count: 3, spread: 0.5, speed: 9, minDist: 3, maxDist: 18, cooldown: 5 }),
  }),
  // Drowned toad: surfaces under you, belly flops.
  mudlurk: P({
    kind: 'mudlurk', radius: 0.9, height: 1.1, notice: 16, turn: 3.5, prefer: 3.5, swim: true, hide: 0.5, pace: 0.85,
    attacks: [
      A('bite', 'swipe', 'bite', 0.6, 0.15, 0.6, 0.95, { range: 1.6, arc: 1.4, knock: 3 }),
      A('surface', 'slam', 'surface', 1.2, 0.3, 1.3, 1.4, { at: 'target', burrow: true, radius: 2.2, marker: true, minDist: 4, maxDist: 16, cooldown: 6, knock: 6, lockAt: 0.75, exposed: true }),
      A('flop', 'slam', 'flop', 1.0, 0.4, 1.1, 1.3, { at: 'target', leap: true, radius: 2.6, marker: true, minDist: 1.5, maxDist: 6, cooldown: 5, knock: 6 }),
    ],
    rare: A('mud', 'lob', 'spit', 0.8, 0.1, 0.7, 0.9, { projectile: 'spit', speed: 12, radius: 2, marker: true, linger: 3, minDist: 5, maxDist: 15, cooldown: 7 }),
  }),
  // Slow golem: big overhead slam, boulder lob.
  cobble: P({
    kind: 'cobble', radius: 1.0, height: 2.6, notice: 14, turn: 2.2, prefer: 3, hide: 0.35,
    attacks: [
      A('punch', 'swipe', 'punch', 0.75, 0.2, 0.8, 0.74, { range: 1.9, arc: 1.4, knock: 4 }),
      A('overhead', 'slam', 'slam', 1.3, 0.25, 1.4, 1.5, { range: 2.4, radius: 2.8, marker: true, armored: true, cooldown: 6, maxDist: 3.6, knock: 8, exposed: true }),
      A('boulder', 'lob', 'throw', 1.1, 0.2, 0.9, 1.2, { projectile: 'rock', speed: 14, radius: 2.2, marker: true, minDist: 6, maxDist: 20, cooldown: 7 }),
    ],
    rare: A('quake', 'nova', 'stomp', 1.3, 0.3, 1.2, 1.3, { radius: 4.5, marker: true, armored: true, cooldown: 9, maxDist: 4, knock: 7 }),
  }),
  // Throws from range, flees when approached, kicks when cornered.
  pelter: P({
    kind: 'pelter', radius: 0.4, height: 1.1, notice: 20, turn: 6, prefer: 11, keepAway: 6, flee: { speed: 1.45, cooldown: 1.2 }, pace: 0.7,
    attacks: [
      A('pebble', 'shot', 'throw', 0.6, 0.1, 0.5, 1.1, { projectile: 'pebble', speed: 18, gravity: 6, minDist: 3, maxDist: 22 }),
      A('scatter', 'volley', 'throw2', 0.8, 0.1, 0.6, 0.7, { projectile: 'scatter', count: 4, spread: 0.5, speed: 16, gravity: 6, minDist: 4, maxDist: 14, cooldown: 5 }),
      A('kick', 'swipe', 'kick', 0.5, 0.15, 0.5, 0.9, { range: 1.2, arc: 1.4, knock: 6, maxDist: 1.4, cooldown: 3 }),
    ],
    rare: A('aimed', 'shot', 'aim', 1.0, 0.1, 0.6, 1.6, { projectile: 'rock', speed: 30, minDist: 6, maxDist: 26, cooldown: 6, marker: true, lockAt: 0.6 }),
  }),
  // Dives from the air and sheds spore clouds.
  glowmoth: P({
    kind: 'glowmoth', radius: 0.5, height: 0.6, flying: true, hover: 2.6, notice: 18, turn: 4, prefer: 6,
    attacks: [
      A('dive', 'lunge', 'dive', 0.8, 0.45, 1.0, 1.0, { range: 8, width: 0.7, dive: true, marker: true, minDist: 2.5, maxDist: 9, knock: 3, exposed: true, settle: 1.4 }),
      A('spores', 'lob', 'shed', 0.8, 0.1, 0.6, 0.35, { projectile: 'spore', speed: 7, radius: 2.2, marker: true, linger: 4, minDist: 2, maxDist: 10, cooldown: 6 }),
    ],
    rare: A('moonring', 'nova', 'flare', 1.0, 0.2, 0.8, 1.0, { radius: 3.5, marker: true, cooldown: 8, maxDist: 3 }),
  }),
  // Swoops in passes from high up and gust-pushes.
  galecrow: P({
    kind: 'galecrow', radius: 0.5, height: 0.6, flying: true, hover: 5, notice: 22, turn: 3.5, prefer: 9,
    attacks: [
      // the swoop pulls up just past you, low and labouring: a beat in staff reach before it climbs again
      A('swoop', 'lunge', 'swoop', 0.8, 0.55, 1.2, 0.9, { range: 11, width: 0.9, dive: true, marker: true, minDist: 4, maxDist: 12, knock: 4, exposed: true, settle: 1.2 }),
      A('gust', 'shot', 'flap', 0.65, 0.1, 0.6, 0.5, { projectile: 'gust', speed: 14, knock: 11, minDist: 4, maxDist: 15, cooldown: 4 }),
    ],
    rare: A('feathers', 'volley', 'flap', 0.8, 0.1, 0.6, 0.65, { projectile: 'arrow', count: 5, spread: 0.7, speed: 18, minDist: 4, maxDist: 16, cooldown: 6 }),
  }),
  // Paws the ground, then charges in a long straight line; stunned by walls.
  torram: P({
    kind: 'torram', radius: 0.8, height: 1.5, notice: 18, turn: 2.6, prefer: 9, poise: 1.4,
    attacks: [
      A('butt', 'swipe', 'butt', 0.6, 0.2, 0.7, 0.8, { range: 1.6, arc: 1.2, knock: 6 }),
      // it runs on past you and skids to a stop, open, a few strides off
      A('charge', 'lunge', 'charge', 1.3, 1.0, 1.6, 1.5, {
        range: 13, width: 0.9, marker: true, armored: true, wallStun: 2.5, minDist: 6, maxDist: 13, cooldown: 6, knock: 12, weight: 2, exposed: true,
      }),
    ],
    rare: A('stomp', 'nova', 'stomp', 1.0, 0.25, 0.9, 1.2, { radius: 3.5, marker: true, cooldown: 8, maxDist: 3, knock: 7 }),
  }),
  // Feints, teleport-steps to your flank, then slashes.
  bogle: P({
    kind: 'bogle', radius: 0.5, height: 1.9, notice: 17, turn: 5, prefer: 3.8, hide: 0.4, riposte: 'riposte', pace: 0.8,
    attacks: [
      A('slash', 'swipe', 'slash', 0.55, 0.15, 0.6, 0.87, { range: 1.8, arc: 1.8, knock: 3 }),
      // the blade that turned your blow comes straight back
      A('riposte', 'swipe', 'slash', 0.45, 0.15, 0.7, 0.87, { range: 1.9, arc: 1.8, knock: 4, scripted: true, cooldown: 2.5 }),
      A('feint', 'swipe', 'feint', 0.5, 0.05, 0, 0, { range: 1.8, arc: 1.8, blink: 2.6, next: 'slash', cooldown: 6, maxDist: 2.6 }),
      blinkStep(5, 7, 'step'),
    ],
    rare: A('cleave', 'slam', 'cleave', 1.1, 0.25, 1.0, 1.4, { range: 2.2, radius: 2.5, marker: true, cooldown: 7, maxDist: 3.2, knock: 6 }),
  }),
  // Stands as a menhir until you come near, wakes with a ring slam.
  stonewarden: P({
    kind: 'stonewarden', radius: 0.9, height: 3.0, notice: 14, turn: 2.2, prefer: 2.5, dormant: 6.5, hide: 0.3, pace: 0.85,
    attacks: [
      A('bash', 'swipe', 'bash', 0.75, 0.2, 0.8, 0.77, { range: 1.8, arc: 1.2, knock: 7 }),
      A('ringslam', 'nova', 'ringslam', 1.2, 0.3, 1.3, 1.4, { radius: 4, marker: true, armored: true, cooldown: 7, maxDist: 3.5, knock: 8, exposed: true }),
    ],
    rare: A('runewave', 'nova', 'runewave', 1.3, 1.6, 1.0, 1.1, { radius: 10, wave: 6.5, jumpable: true, marker: true, armored: true, cooldown: 10, maxDist: 7 }),
  }),
  // Bogle kit plus a lantern beam.
  roadbogle: P({
    kind: 'roadbogle', radius: 0.5, height: 1.9, notice: 18, turn: 5, prefer: 4.5, hide: 0.4, riposte: 'riposte',
    attacks: [
      A('slash', 'swipe', 'slash', 0.55, 0.15, 0.6, 0.87, { range: 1.8, arc: 1.8, knock: 3 }),
      // the blade that turned your blow comes straight back
      A('riposte', 'swipe', 'slash', 0.45, 0.15, 0.7, 0.87, { range: 1.9, arc: 1.8, knock: 4, scripted: true, cooldown: 2.5 }),
      A('feint', 'swipe', 'feint', 0.5, 0.05, 0, 0, { range: 1.8, arc: 1.8, blink: 2.6, next: 'slash', cooldown: 7, maxDist: 2.6 }),
      blinkStep(5, 8, 'step'),
      A('lantern', 'beam', 'lantern', 0.95, 0.35, 0.7, 1.2, { range: 12, width: 0.7, marker: true, minDist: 3, maxDist: 12, cooldown: 6, lockAt: 0.65 }),
    ],
    rare: A('toll', 'nova', 'toll', 1.1, 0.25, 0.9, 1.3, { radius: 3.2, marker: true, cooldown: 8, maxDist: 2.8, knock: 6 }),
  }),
  // Deep snuffers: drain, snuff, blink.
  hushling: P({
    kind: 'hushling', radius: 0.5, height: 1.7, notice: 18, turn: 5, prefer: 4, snuffs: true, mist: true, cold: 0.4, pace: 0.8,
    attacks: [
      A('grasp', 'swipe', 'grasp', 0.55, 0.15, 0.55, 0.9, { range: 1.6, arc: 1.5, drain: 1, knock: 2 }),
      A('hushbolt', 'shot', 'cast', 0.7, 0.1, 0.6, 0.9, { projectile: 'hush', speed: 11, minDist: 4, maxDist: 15, cooldown: 3 }),
      blinkStep(6, 7),
      snuff(1.8),
    ],
    rare: A('hushwave', 'nova', 'hush', 1.2, 1.2, 0.8, 1.1, { radius: 8, wave: 6.5, jumpable: true, marker: true, cooldown: 9, maxDist: 6 }),
  }),
};

/** Attack list for a kind (rares get their extra move). */
export function kindAttacks(kind: EnemyId, rare: boolean): AttackSpec[] {
  const k = KINDS[kind];
  return rare ? [...k.attacks, k.rare] : k.attacks.slice();
}

/** Shape of the area an attack covers, used for 'melee' vs 'ranged' attack tokens. */
export function isRangedShape(s: AttackSpec['shape']): boolean {
  return s === 'shot' || s === 'volley' || s === 'lob' || s === 'beam';
}

/** Default max distance (from body edge to the player's) at which the picker will choose an attack. */
export function defaultMaxDist(a: AttackSpec): number {
  switch (a.shape) {
    case 'swipe': return (a.range ?? 1.5) * 0.9;
    case 'lunge': return (a.range ?? 4) * 0.9;
    case 'slam': return a.at === 'target' ? 12 : (a.range ?? 0) + (a.radius ?? 2) * 0.6;
    case 'nova': return (a.radius ?? 2) * 0.8;
    case 'beam': return (a.range ?? 8) * 0.9;
    case 'summon': return 40;
    case 'snuff': return 1e9;
    default: return 18;
  }
}
