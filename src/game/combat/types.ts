// The contract between combat logic (no rendering, no DOM, no three.js) and
// the game that draws it. Logic owns enemies, projectiles and damage maths;
// the game owns the player's body, the camera, models, particles and sound.
import type { EnemyTier } from '../../core/events';
import type { EliteId, EnemyId, FireId, WeaponId, ZoneId } from '../../data/roster';

/** What the logic may ask of the world. Supplied by the game. */
export interface CombatEnv {
  /** Height of walkable ground at (x,z), searching down from just above y (so it works under the hills too). */
  ground(x: number, y: number, z: number): number;
  /** Water surface height at (x,z), or -Infinity where there is none. */
  water(x: number, z: number): number;
  /** True if something solid stands between the two points. */
  blocked(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean;
  /** Zone at a point (for kill events). */
  zone(x: number, y: number, z: number): ZoneId;
  /** True when the two points are on different layers (one under the hills, one on the land above), so nothing should chase across. */
  apart?(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean;
  /** The safe place (the Hollow): no foe walks into it, and none fights a hero who stands in it. */
  safe?(x: number, y: number, z: number): boolean;
  /** Lit fires near a point (snuffers go for them). */
  litFiresNear(x: number, y: number, z: number, radius: number): { id: FireId; x: number; y: number; z: number }[];
  /** An enemy puts a fire out. */
  snuffFire(id: FireId): void;
  /** 0..1 random. */
  rng(): number;
}

/** The player as enemies see them. The game fills this in every frame. */
export interface PlayerTarget {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  radius: number;
  height: number;
  alive: boolean;
  /** Dodge roll i-frames, cutscenes, respawn grace. */
  invulnerable: boolean;
  /** On the boar. */
  mounted: boolean;
  /** Off the ground (gliding, jumping). */
  airborne: boolean;
  level: number;
  /** Is this point on the screen? (set by the game; absent in tests: everything is seen) */
  seen?: (x: number, y: number, z: number) => boolean;
}

export type EnemyState =
  | 'spawn'    // rising out of the ground / fading in; cannot be hit hard
  | 'idle' | 'wander'
  | 'alert'    // has noticed the player: a beat before chasing
  | 'chase' | 'strafe' | 'flee' | 'return'
  | 'windup'   // telegraph; `attack` is set, attackT runs 0..1
  | 'attack'   // active frames; attackT runs 0..1
  | 'recover'  // attackT runs 0..1
  | 'stagger'  // poise broken; stateT counts down
  | 'special'  // boss-only scripted beat (phase change, summon, vanish)
  | 'dead';    // deadT counts up; removed once it passes `corpseTime`

export type AttackShape =
  | 'swipe'   // arc in front: range, arc (radians, full width)
  | 'lunge'   // dash along facing then hit: range is the dash length, width is half-width of the lane
  | 'slam'    // circle at a ground point: radius
  | 'shot'    // one projectile
  | 'volley'  // several projectiles (count, spread)
  | 'lob'     // arcing projectile that lands on a marked circle: radius is the splash
  | 'beam'    // line from the enemy: range, width
  | 'nova'    // ring around self: radius
  | 'summon'  // calls adds
  | 'snuff';  // puts out a fire it has reached

export interface AttackDef {
  id: string;
  shape: AttackShape;
  /** seconds */
  windup: number; active: number; recover: number;
  /** multiple of the enemy's base damage */
  dmg: number;
  range?: number; arc?: number; width?: number; radius?: number;
  count?: number; spread?: number;
  projectile?: ProjectileKind; speed?: number; gravity?: number;
  /** knockback speed given to the player, m/s */
  knock?: number;
  /** min/max distance at which the enemy chooses this */
  minDist?: number; maxDist?: number;
  cooldown?: number;
  /** draw a ground marker during windup (elites and bosses, and anything with a circle) */
  marker?: boolean;
  /** cannot be staggered out of it */
  armored?: boolean;
  /** name of the animation the model should play ('bite', 'slam', 'cast', 'throw', 'charge', 'spin' ...) */
  anim: string;
  /** for 'summon' */
  summons?: EnemyId; summonCount?: number;
}

export type ProjectileKind =
  | 'pebble' | 'arrow' | 'scatter' | 'rock' | 'spit' | 'wisp' | 'gust' | 'thorn' | 'spore' | 'hush' | 'ember';

export interface Enemy {
  readonly uid: number;
  /** roster kind (elites have the kind they are built on, plus `elite`) */
  readonly kind: EnemyId;
  readonly elite: EliteId | null;
  readonly tier: EnemyTier;
  readonly level: number;
  readonly name: string;
  /** model scale: rares and elites are bigger */
  readonly scale: number;
  /** body radius and height in metres, after scale */
  readonly radius: number;
  readonly height: number;
  /** flies/hovers: y is not glued to the ground */
  readonly flying: boolean;
  /** group tag set by whoever spawned it (camp id, arena wave, dungeon room) */
  readonly group: string;

  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  yaw: number;
  hp: number; maxHp: number;
  state: EnemyState;
  /** seconds in the current state */
  stateT: number;
  attack: AttackDef | null;
  /** 0..1 through the current windup/attack/recover */
  attackT: number;
  /** where the current attack is aimed (ground point) */
  aimX: number; aimY: number; aimZ: number;
  /** planar speed right now, m/s (for the walk cycle) */
  speed: number;
  /** seconds of burning left */
  burning: number;
  /** boss phase, 0-based */
  phase: number;
  /** seconds since death */
  deadT: number;
  /** has the player on its threat list */
  aggro: boolean;
  /** last hit direction (unit, planar), for hit reactions and ragdoll toss */
  hitX: number; hitZ: number;
  /** seconds since last hit taken; large when never */
  sinceHit: number;
  /** 0..1 for 'spawn' */
  spawnT: number;
  /** invisible/untargetable (wisps blinking, Old Hush vanishing) */
  hidden: boolean;
  /** (added) takes much less damage right now: Old Hush's hush cloak, a burrback's rolling armour. Draw a sheen. */
  shielded?: boolean;
  /** (added) in a boss's hush cloak right now: no fire burns near his home, so blows do his cloak's share (Old Hush, 30%) */
  cloaked?: boolean;
  /** (added) wide open right now (a big blow that missed, stunned against a wall, a guard broken by a heavy): takes double. Draw stars. */
  exposed?: boolean;
}

export interface Projectile {
  readonly uid: number;
  readonly kind: ProjectileKind;
  /** true: the player's */
  readonly friendly: boolean;
  readonly weapon: WeaponId | null;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  radius: number;
  age: number;
  onFire: boolean;
  alive: boolean;
}

export interface Marker {
  readonly uid: number;
  readonly shape: 'circle' | 'cone' | 'line' | 'ring';
  x: number; y: number; z: number;
  yaw: number;
  radius: number;     // circle/ring radius, cone/line length
  width: number;      // cone arc in radians, line half-width
  /** 0..1 fill; the hit lands at 1 */
  t: number;
  alive: boolean;
  /**
   * (added) 'telegraph' (default): a filling warning, the hit lands at t=1.
   * 'wave': a travelling ring (hush waves); `radius` is the ring's current radius, `width` its thickness; jump or roll through it.
   * 'cloud': a lingering hazard (spore cloud); t runs 0..1 over its life.
   */
  kind?: 'telegraph' | 'wave' | 'cloud';
}

export interface Hit {
  enemy: Enemy;
  amount: number;
  crit: boolean;
  killed: boolean;
  /** poise broke on this hit */
  staggered: boolean;
  /** where it landed */
  x: number; y: number; z: number;
}

/** A melee swing or an area burst from the player. */
export interface PlayerStrike {
  weapon: WeaponId;
  x: number; y: number; z: number;
  yaw: number;
  range: number;
  /** full arc in radians; 2π for a ring */
  arc: number;
  /** vertical reach above and below */
  reach?: number;
  /** multiplier on the weapon's base hit */
  power: number;
  heavy?: boolean;
  skill?: boolean;
  onFire: boolean;
  /** m/s shove */
  knock?: number;
  /** extra poise damage multiplier */
  poise?: number;
  /** at most this many targets (default: all) */
  maxTargets?: number;
}

export interface PlayerShot {
  weapon: WeaponId;
  kind: ProjectileKind;
  x: number; y: number; z: number;
  dx: number; dy: number; dz: number;
  speed: number; gravity: number;
  power: number;
  onFire: boolean;
  /** radius of the burst on impact, 0 for none */
  splash?: number;
  pierce?: number;
  skill?: boolean;
}

export interface SpawnOpts {
  kind?: EnemyId;
  elite?: EliteId;
  level?: number;
  tier?: EnemyTier;
  x: number; y: number; z: number;
  yaw?: number;
  group?: string;
  /** home point and leash; defaults to the spawn point and 34 m */
  leash?: number;
  /** attacks on sight from any distance and never leashes (arena, raids, dungeon rooms) */
  relentless?: boolean;
  /** skip the rise-from-the-ground beat */
  instant?: boolean;
  /** a ring it never steps out of (a hold's spawns keep to the hold) */
  pen?: Pen;
}

/** A ring on the ground, centre and radius. */
export interface Pen { x: number; z: number; r: number }

/**
 * How a landed hit should feel, strongest first: 'kill' (it died), 'stagger'
 * (its guard broke), 'block' (armour, a hide or a cloak turned most of it),
 * 'heavy' (a charged heavy or a skill), 'light'. weight.ts decides.
 */
export type HitStrength = 'kill' | 'stagger' | 'block' | 'heavy' | 'light';

/** Things the logic tells the game, for models, particles, numbers and sound. */
export interface CombatEvents {
  spawned: { enemy: Enemy };
  removed: { enemy: Enemy };
  noticed: { enemy: Enemy };
  windup: { enemy: Enemy; attack: AttackDef };
  /** the moment an attack goes active (whoosh, muzzle flash) */
  struck: { enemy: Enemy; attack: AttackDef };
  /**
   * The hero's blow landed. dirX/dirZ: the way it pushed (unit, planar).
   * strength and pause (suggested hit-pause, ms) say how hard to draw it.
   * Burn ticks come through here too, as 'light' with pause 0 (or 'kill').
   */
  enemyHit: { hit: Hit; weapon: WeaponId; heavy: boolean; skill: boolean; onFire: boolean; dirX: number; dirZ: number; ranged: boolean; strength: HitStrength; pause: number };
  enemyDied: { enemy: Enemy; weapon: WeaponId; dirX: number; dirZ: number };
  /** A blow landed on the hero. knockX/knockZ: the shove (m/s). strength and pause (ms) as for enemyHit. */
  playerHit: { amount: number; from: Enemy | null; attack: AttackDef | null; x: number; y: number; z: number; knockX: number; knockZ: number; strength: 'heavy' | 'light'; pause: number };
  /** the player slipped an attack with i-frames at the last moment */
  playerDodged: { from: Enemy };
  projectileFired: { p: Projectile; from: Enemy | null };
  projectileHit: { p: Projectile; x: number; y: number; z: number; what: 'enemy' | 'player' | 'ground' | 'water' };
  markerShown: { m: Marker };
  phase: { enemy: Enemy; phase: number };
  /** a boss barks a line (ids are free text shown as a subtitle) */
  bark: { enemy: Enemy; text: string };
  fireSnuffedBy: { enemy: Enemy; fire: FireId };
  groupCleared: { group: string };
}

// ---------------------------------------------------------------- population
/** A place where a few of one kind live. The logic spawns them when the player comes near and brings them back after `respawn` seconds. */
export interface Camp {
  id: string;
  zone: ZoneId;
  kind: EnemyId;
  x: number; z: number;
  /** y is only given under the hills; on the surface the ground is used */
  y?: number;
  /** they are scattered and wander within this */
  radius: number;
  count: number;
  level: number;
  /** seconds */
  respawn: number;
}
/** Where a named elite or boss stands. */
export interface EliteSpot {
  elite: EliteId;
  x: number; z: number; y?: number;
  /** seconds; 0 = never comes back by itself (dungeon bosses, the final boss) */
  respawn: number;
  /** only spawned by script (dungeon bosses, Old Hush, the Thorn Queen) */
  scripted?: boolean;
}
/** One wave of a scripted fight. */
export interface Wave {
  spawns: { kind?: EnemyId; elite?: EliteId; count: number; level: number; tier?: EnemyTier }[];
  /** seconds to wait after the previous wave is cleared */
  delay?: number;
  /** subtitle shown as the wave begins */
  bark?: string;
}
