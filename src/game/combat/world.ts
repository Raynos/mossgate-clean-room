// CombatWorld: enemies, their AI and attacks, projectiles, telegraph markers,
// camps that wake and sleep around the player, and the damage maths both ways.
// Pure logic: no three.js, no DOM. The game calls update() every frame and
// draws what it finds in `enemies`, `projectiles` and `markers`.
//
// Steady state is allocation-free: mobs, projectiles, markers and hazards are
// pooled or long-lived, and update() makes no arrays or closures. Events do
// allocate their payloads, but they are occasional. Burn-tick enemyHit events
// reuse one payload object: copy what you need, don't keep it.
//
// Projectile and Marker objects are pooled. Once one has left its list (it is
// dropped on the update after `alive` goes false) the same object may come
// back later as a new one with a new `uid`: key your meshes by uid, or let go
// of an object when it leaves the list.
import { Bus, type EnemyTier, type GameBus } from '../../core/events';
import { ELITES, ENEMIES, type EliteId, type EnemyId, type FireId, type WeaponId } from '../../data/roster';
import { WEAPON_DATA } from '../../sim/data/weapons';
import { enemyStats, levelDiffMult, rollHit } from '../../sim/rules';
import type { Sim } from '../../sim/sim';
import { BOSSES, type BossDef, type BossPhase } from './bosses';
import { defaultMaxDist, isRangedShape, KINDS, kindAttacks, MIST_COLD_MULT, MIST_FIRE_MULT, SNUFF_RANGE, type AttackSpec, type KindProfile } from './kinds';
import { noticeRange } from './camps';
import { restHeal } from './hush';
import { EDGE_LEAD } from './blowclock';
import { enemyHitWeight, PAUSE_MS, playerHitWeight } from './weight';
import type {
  Camp, CombatEnv, CombatEvents, Enemy, EnemyState, EliteSpot, Hit, Marker, PlayerShot, PlayerStrike, PlayerTarget,
  Pen, Projectile, ProjectileKind, SpawnOpts,
} from './types';

// ---------------------------------------------------------------- tuning
export const TUNING = {
  wakeDist: 95,
  sleepDist: 135,
  /** a waking camp never pops a member closer than this */
  popMinDist: 40,
  /** seconds between one foe's windup and the next foe's first of the fight: a pack coming in does not wind up as one (CRITIC-R1 A5) */
  windupGap: 0.4,
  /** metres between two bodies' edges, across the hero's line of sight, within which the later one's first windup waits */
  windupNear: 1.5,
  /** each foe's own pace on the way in: its speed is up to this much either side of its kind's, so a pack does not march in step */
  paceSpread: 0.08,
  /** metres beyond its preferred distance at which a foe stops walking at its own pace and fights */
  paceNear: 3,
  /** a flyer's recover after any attack lasts at least this long, low and near the hero (CRITIC: moths out of reach) */
  flyerOpen: 1.6,
  /** how low a flyer settles through that recover when its attack names no settle, metres over the ground */
  flyerSettle: 1.2,
  /** and how near it drifts in, metres edge to edge */
  flyerNear: 0.8,
  /** at no less than this speed, m/s */
  flyerDart: 6,
  /** nextStriker: foes within this many metres (edge to edge) of the hero are in the fight */
  strikerRange: 14,
  /** nextStriker: seconds sooner another foe must be before the mark moves off the one it is on */
  strikerHold: 0.35,
  /** share of a shut hide's light-blow damage a fast blade keeps on top of the hide (it glances) */
  fastGlance: 0.4,
  /** a fast blade's unbroken chain of light blows into a foe that is not open: blows this close together are one chain */
  snipGap: 0.75,
  /** the first this many of a chain cut in full */
  snipFree: 3,
  /** each blow past them keeps this much less, down to snipFloor */
  snipDull: 0.4,
  snipFloor: 0.25,
  /** an awake camp's respawns stay at least this far away */
  respawnMinDist: 12,
  campCheckEvery: 0.25,
  rareChance: 0.04,
  leash: 34,
  maxMeleeTokens: 2,
  maxRangedTokens: 2,
  /** from this hero level the pack presses: one more melee attacker at a time (the meadow stays two) */
  pressLevel: 7,
  noticeBehind: 0.55,
  noticeEvery: 0.2,
  packAlert: 14,
  alertTime: 0.45,
  maxSlopeTan: Math.tan((50 * Math.PI) / 180),
  maxWade: 0.6,
  burnSeconds: 3,
  /** of the igniting hit, per second */
  burnFrac: 0.12,
  burnTick: 0.5,
  poiseRegenDelay: 2.5,
  stagger: { normal: 0.9, rare: 0.75, elite: 0.6, boss: 0.5 } as Record<EnemyTier, number>,
  knockDecay: 7,
  knockMax: 9,
  knockTier: { normal: 1, rare: 0.8, elite: 0.5, boss: 0.2 } as Record<EnemyTier, number>,
  corpseTime: 3,
  bossCorpseTime: 8,
  spawnTime: 1.0,
  eliteSpawnTime: 1.6,
  /** damage taken while rising out of the ground */
  spawnDamage: 0.3,
  /** damage taken during a boss's phase beat */
  specialDamage: 0.5,
  exposedMult: 2,
  strikeReach: 2.2,
  playerShotMaxAge: 6,
  cloudTick: 0.75,
  waveWidth: 1.3,
  rareScale: 1.25,
  waitRing: 3.6,
  planTimeout: 4,
  snuffSeek: 24,
  /** a cloaked boss bared by a fire keeps this far inside its light (its cloak's radius round the fire): his walk and his lunges */
  lightEdge: 2,
  /** and his blinks land this much further in again */
  lightBlink: 3,
  /** a snuffer at a fire that still holds waits this far off it, metres edge to fire (seekFire) */
  keeperWait: 3.5,
  pulledTime: 8,
  fireScanEvery: 1,
  lobGravity: 14,
  hopHeight: 2.5,
  wanderSpeed: 0.35,
  returnSpeed: 1.25,
  /** seconds a boss taken off mid-fight keeps its wounds for the hero's return (keepWounds) */
  woundsKeep: 300,
  /** seconds a foe going home may get no nearer before it gives up the way and stays (returnHome) */
  returnStuck: 2.5,
  fleeTime: 1.2,
  fleeCooldown: 2.5,
  defaultKnock: 2,
};

const TAU = Math.PI * 2;

const PROJ_RADIUS: Record<ProjectileKind, number> = {
  pebble: 0.15, arrow: 0.12, scatter: 0.12, rock: 0.35, spit: 0.3, wisp: 0.3, gust: 0.7, thorn: 0.15, spore: 0.3, hush: 0.35, ember: 0.2,
};

const sat = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const clampN = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const smooth = (t: number): number => t * t * (3 - 2 * t);
function angleDelta(a: number, b: number): number {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

// ---------------------------------------------------------------- internals
interface CampSlot {
  mob: Mob | null;
  timer: number;
  deferred: boolean;
}

class CampState {
  awake = false;
  readonly slots: CampSlot[] = [];
  constructor(
    readonly id: string,
    readonly kind: EnemyId | null,
    readonly elite: EliteId | null,
    readonly level: number,
    readonly x: number,
    readonly y: number,
    readonly z: number,
    readonly radius: number,
    readonly respawn: number,
    count: number,
  ) {
    for (let i = 0; i < count; i++) this.slots.push({ mob: null, timer: 0, deferred: false });
  }
}

class MarkerImpl implements Marker {
  uid = 0;
  shape: Marker['shape'] = 'circle';
  x = 0; y = 0; z = 0;
  yaw = 0;
  radius = 0;
  width = 0;
  t = 0;
  alive = false;
  kind: NonNullable<Marker['kind']> = 'telegraph';
}

class ProjImpl implements Projectile {
  uid = 0;
  kind: ProjectileKind = 'pebble';
  friendly = false;
  weapon: WeaponId | null = null;
  x = 0; y = 0; z = 0;
  vx = 0; vy = 0; vz = 0;
  radius = 0.2;
  age = 0;
  onFire = false;
  alive = false;
  // internal
  owner: Mob | null = null;
  atk: AttackSpec | null = null;
  dmg = 0;
  g = 0;
  maxAge = 5;
  splash = 0;
  pierce = 0;
  power = 1;
  skill = false;
  serial = 0;
  marker: MarkerImpl | null = null;
  flightT = 1;
  linger = 0;
  knock = 0;
  dodged = false;
  readonly hitUids = new Int32Array(8);
  nHits = 0;
}

class Hazard {
  active = false;
  wave = true;
  owner: Mob | null = null;
  atk: AttackSpec | null = null;
  x = 0; y = 0; z = 0;
  r = 0;
  maxR = 0;
  speed = 0;
  delay = 0;
  age = 0;
  life = 0;
  tickT = 0;
  dmg = 0;
  level = 1;
  serial = 0;
  done = false;
  jumpable = false;
  knock = 0;
  marker: MarkerImpl | null = null;
}

class Mob implements Enemy {
  x = 0; y = 0; z = 0;
  vx = 0; vy = 0; vz = 0;
  yaw = 0;
  hp: number;
  maxHp: number;
  state: EnemyState = 'spawn';
  stateT = 0;
  attack: AttackSpec | null = null;
  attackT = 0;
  aimX = 0; aimY = 0; aimZ = 0;
  speed = 0;
  burning = 0;
  phase = 0;
  deadT = 0;
  aggro = false;
  hitX = 0; hitZ = 1;
  sinceHit = 1e6;
  /** a fast blade's chain into this foe while it is not open (TUNING.snipGap): how long, and when its last blow fell */
  snips = 0; snipT = -1e6;
  spawnT = 0;
  hidden = false;
  shielded = false;
  exposed = false;

  // ---- internal
  readonly cd: Float64Array;
  dmgBase: number;
  moveSpeed: number;
  attackEvery: number;
  maxPoise: number;
  poise: number;
  homeX = 0; homeY = 0; homeZ = 0;
  leash: number;
  relentless: boolean;
  spawnDur: number;
  plan: AttackSpec | null = null;
  planT = 0;
  nextAttack = 0;
  token = 0;
  serial = 0;
  resolved = false;
  /** this attack's blow landed on the hero (a blow that lands leaves no opening) */
  landed = false;
  dodgedSerial = -1;
  marker: MarkerImpl | null = null;
  lockX = 0; lockZ = 1;
  startX = 0; startY = 0; startZ = 0;
  diveY = 0; diveT = 0.5;
  strafeDir = 1;
  strafeT = 0;
  circleT = 0;
  /** has begun a windup at the hero since it last noticed them (the first one waits its turn in the pack) */
  opened = false;
  /** its own walking pace on the way in, near 1 (TUNING.paceSpread) */
  pace = 1;
  fleeT = 0;
  fleeCd = 0;
  thinkT = 0;
  fireId: FireId | null = null;
  fireX = 0; fireY = 0; fireZ = 0;
  fireScanT = 0;
  fireCount = 0;
  pulledT = 0;
  cloakOn = false;
  get cloaked(): boolean { return this.cloakOn; }
  /** seconds until a cloaked boss sends its keepers for the fire that was lit (-1: none due) */
  keeperT = -1;
  burnDps = 0;
  burnAcc = 0;
  burnTickT = 0;
  kx = 0; kz = 0;
  lastWeapon: WeaponId = 'staff';
  lastOnFire = false;
  campSlot: CampSlot | null = null;
  exposedT = 0;
  /** nearest it has been to home on this way back, and seconds since it got nearer (returnHome) */
  returnBest = Infinity;
  returnStuck = 0;
  /** seconds this recover lasts (recoverOf, fixed when the recover begins) */
  recoverFor = 0;
  /** the ring it may not leave (a hold's spawns; a bared cloaked boss's light), or null */
  pen: Pen | null = null;
  /** a cloaked boss's light, kept to while a fire bares it (lightPen) */
  light: Pen | null = null;
  wanderX = 0; wanderZ = 0; wanderT = 0; wanderR = 4;
  haste = 1;
  ringsLeft = 0;
  ringT = 0;
  dvx = 0; dvz = 0;
  prevX = 0; prevY = 0; prevZ = 0;
  summoned = false;
  removed = false;
  notice = 15;
  fireMult: number;

  constructor(
    readonly uid: number,
    readonly kind: EnemyId,
    readonly elite: EliteId | null,
    readonly tier: EnemyTier,
    readonly level: number,
    readonly name: string,
    readonly scale: number,
    readonly radius: number,
    readonly height: number,
    readonly flying: boolean,
    readonly group: string,
    readonly prof: KindProfile,
    readonly boss: BossDef | null,
    readonly attacks: AttackSpec[],
    hp: number, dmg: number, poise: number, moveSpeed: number, attackEvery: number,
    leash: number, relentless: boolean,
  ) {
    this.hp = this.maxHp = hp;
    this.dmgBase = dmg;
    this.maxPoise = this.poise = Math.max(1, poise);
    this.moveSpeed = moveSpeed;
    this.attackEvery = attackEvery;
    this.leash = leash;
    this.relentless = relentless;
    this.cd = new Float64Array(attacks.length);
    this.spawnDur = boss ? TUNING.eliteSpawnTime : TUNING.spawnTime;
    this.fireMult = boss?.fireWeak ?? (prof.mist ? MIST_FIRE_MULT : 1);
  }

  get dead(): boolean {
    return this.state === 'dead';
  }
}

// ---------------------------------------------------------------- the world
/** Seen from (x, z), does body b stand within `near` metres (edge to edge) of body a's line of sight, on the same side? */
export function overlapsFrom(x: number, z: number, a: { x: number; z: number; radius: number }, b: { x: number; z: number; radius: number }, near: number): boolean {
  const ax = a.x - x, az = a.z - z, bx = b.x - x, bz = b.z - z;
  const la = Math.hypot(ax, az);
  if (la < 1e-3 || ax * bx + az * bz <= 0) return la < 1e-3;
  const across = Math.abs(ax * bz - az * bx) / la;
  return across < a.radius + b.radius + near;
}

/**
 * Where a body would stand at (x,z) if it walked there from (cx,cy,cz), or
 * null if it cannot: every half-metre step no steeper than a foe can climb,
 * never off an edge, and the floor under each step a real one (asked from
 * two heights it gives the same answer; off the Giant's colliders the ground
 * the fight is given hands back the height it was asked from).
 */
export function floorWalk(env: CombatEnv, cx: number, cy: number, cz: number, x: number, z: number): number | null {
  const real = (px: number, py: number, pz: number): number | null => {
    const a = env.ground(px, py + 1.5, pz), b = env.ground(px, py + 2.5, pz);
    return Number.isFinite(a) && Math.abs(a - b) < 0.05 ? a : null;
  };
  let y = real(cx, cy, cz) ?? cy;
  const dx = x - cx, dz = z - cz, d = Math.sqrt(dx * dx + dz * dz);
  const n = Math.max(1, Math.ceil(d / 0.5)), step = d / n;
  for (let i = 1; i <= n; i++) {
    const g = real(cx + (dx * i) / n, y, cz + (dz * i) / n);
    if (g === null || Math.abs(g - y) > 0.03 + step * TUNING.maxSlopeTan) return null;
    y = g;
  }
  return y;
}

export class CombatWorld {
  readonly events = new Bus<CombatEvents>();
  readonly enemies: Enemy[] = [];
  readonly projectiles: Projectile[] = [];
  readonly markers: Marker[] = [];
  readonly env: CombatEnv;
  readonly sim: Sim;
  readonly bus: GameBus;

  private mobs: Mob[] = this.enemies as Mob[];
  private projs: ProjImpl[] = this.projectiles as ProjImpl[];
  private marks: MarkerImpl[] = this.markers as MarkerImpl[];
  // Pooled: a dead object sits out one frame in limbo before it is reused.
  private projPool: ProjImpl[] = [];
  private projLimbo: ProjImpl[] = [];
  private markPool: MarkerImpl[] = [];
  private markLimbo: MarkerImpl[] = [];
  private hazards: Hazard[] = [];
  private camps: CampState[] = [];
  private campAcc = 0;
  private meleeTokens = 0;
  private rangedTokens = 0;
  private serialSeq = 1;
  private markUid = 1;
  private mobUid = 1;
  private projUid = 1;
  private gy = 0;
  private time = 0;
  /** the player as of the last update (a riposte needs to know where to cut) */
  private lastPlayer: PlayerTarget | null = null;
  /** the hero stands in the safe place (the Hollow) this frame: no foe fights him there */
  private heroSafe = false;
  private coneScratch: Enemy[] = [];
  private coneDist: number[] = [];
  private strikeScratch: Mob[] = [];
  private strikeDist: number[] = [];
  private readonly burnHit: Hit = { enemy: null as unknown as Enemy, amount: 0, crit: false, killed: false, staggered: false, x: 0, y: 0, z: 0 };
  private readonly burnEvt: CombatEvents['enemyHit'] = {
    hit: this.burnHit, weapon: 'staff', heavy: false, skill: false, onFire: true, dirX: 0, dirZ: 0, ranged: false, strength: 'light', pause: 0,
  };

  constructor(opts: { env: CombatEnv; sim: Sim; bus: GameBus }) {
    this.env = opts.env;
    this.sim = opts.sim;
    this.bus = opts.bus;
    for (let i = 0; i < 24; i++) this.hazards.push(new Hazard());
  }

  // ================================================================ population
  /** Call once (or when the layout changes). Replaces any previous camps. */
  setCamps(camps: Camp[], elites: EliteSpot[]): void {
    for (const c of this.camps) for (const s of c.slots) if (s.mob) this.removeMob(s.mob);
    this.camps = [];
    for (const c of camps) {
      const y = c.y ?? this.env.ground(c.x, 1000, c.z);
      this.camps.push(new CampState(c.id, c.kind, null, c.level, c.x, y, c.z, c.radius, c.respawn, c.count));
    }
    for (const e of elites) {
      if (e.scripted) continue;
      const y = e.y ?? this.env.ground(e.x, 1000, e.z);
      this.camps.push(new CampState(`elite:${e.elite}`, null, e.elite, ELITES[e.elite].level, e.x, y, e.z, 0, e.respawn > 0 ? e.respawn : Infinity, 1));
    }
  }

  spawn(o: SpawnOpts): Enemy {
    const elite = o.elite ?? null;
    const kind: EnemyId | undefined = elite ? ELITES[elite].kind : o.kind;
    if (!kind) throw new Error('spawn: kind or elite required');
    const boss = elite ? BOSSES[elite] : null;
    const prof = KINDS[kind];
    const level = o.level ?? (elite ? ELITES[elite].level : ENEMIES[kind].band[0]);
    const tier: EnemyTier = o.tier ?? (boss ? boss.tier : 'normal');
    const attacks = boss ? boss.attacks : kindAttacks(kind, tier === 'rare');
    const scale = boss ? boss.scale : tier === 'rare' ? TUNING.rareScale : tier === 'elite' ? 1.5 : tier === 'boss' ? 2 : 1;
    const name = elite ? ELITES[elite].name : tier === 'rare' ? ENEMIES[kind].rare : ENEMIES[kind].name;
    const st = enemyStats(kind, level, tier);
    const m = new Mob(
      this.mobUid++, kind, elite, tier, level, name, scale, prof.radius * scale, prof.height * scale, prof.flying, o.group ?? (elite ? `elite:${elite}` : kind),
      prof, boss, attacks, Math.round(st.maxHp * (boss?.hp ?? 1)), st.damage * (boss?.dmg ?? 1), st.poise * (boss ? 1 : prof.poise ?? 1), st.moveSpeed, boss?.attackEvery ?? st.attackEvery * (prof.pace ?? 1),
      o.leash ?? boss?.leash ?? TUNING.leash, !!o.relentless,
    );
    m.notice = boss?.notice ?? prof.notice;
    const w = boss && elite ? this.wounds.get(elite) : undefined;
    if (boss && elite && w) {
      this.wounds.delete(elite);
      if (this.time - w.t < TUNING.woundsKeep) {
        m.hp = Math.max(1, Math.round(m.maxHp * w.frac));
        m.phase = w.phase;
        m.haste = boss.phases.slice(0, w.phase).reduce((h, q) => q.haste ?? h, 1);
      }
    }
    // from its uid, not the fight's dice, so the spread does not reshuffle every roll after it
    if (!boss) m.pace = 1 + TUNING.paceSpread * (2 * ((m.uid * 0.6180339887) % 1) - 1);
    m.x = o.x; m.z = o.z;
    m.pen = o.pen ?? null;
    const g = this.env.ground(o.x, o.y + 1.5, o.z);
    const ground = Number.isFinite(g) ? g : o.y;
    if (m.flying) {
      const w = this.env.water(o.x, o.z);
      m.y = Math.max(ground, Number.isFinite(w) ? w : -1e9) + prof.hover;
    } else m.y = ground;
    m.homeX = m.x; m.homeY = m.y; m.homeZ = m.z;
    m.prevX = m.x; m.prevY = m.y; m.prevZ = m.z;
    m.yaw = o.yaw ?? this.env.rng() * TAU;
    m.strafeDir = this.env.rng() < 0.5 ? -1 : 1;
    m.thinkT = this.env.rng() * TUNING.noticeEvery;
    m.fireScanT = this.env.rng() * TUNING.fireScanEvery;
    m.wanderT = 1 + this.env.rng() * 3;
    if (o.instant) this.setState(m, 'idle');
    else m.state = 'spawn';
    m.spawnT = o.instant ? 1 : 0;
    this.mobs.push(m);
    this.events.emit('spawned', { enemy: m });
    return m;
  }

  spawnElite(id: EliteId, x: number, y: number, z: number, group?: string): Enemy {
    return this.spawn({ elite: id, x, y, z, group: group ?? `elite:${id}` });
  }

  despawnGroup(group: string): void {
    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const m = this.mobs[i];
      if (m.group !== group) continue;
      this.keepWounds(m);
      this.removeMob(m);
    }
  }

  /**
   * A boss taken off the map mid-fight while the hero lives (he fell off the Foreman's crown, or walked off)
   * keeps its wounds for when he comes back (PLAYTHROUGH-R1 problem 36): the next spawn of it within
   * TUNING.woundsKeep seconds starts where this one left off. A fall that kills the hero resets it (reset).
   */
  private keepWounds(m: Mob): void {
    if (!m.boss || !m.elite || m.state === 'dead' || m.hp >= m.maxHp || !this.lastPlayer?.alive) return;
    this.wounds.set(m.elite, { frac: m.hp / m.maxHp, phase: m.phase, t: this.time });
  }
  private readonly wounds = new Map<EliteId, { frac: number; phase: number; t: number }>();

  groupAlive(group: string): number {
    let n = 0;
    for (const m of this.mobs) if (m.group === group && m.state !== 'dead') n++;
    return n;
  }

  /** Player died / load: everything goes home at full health. Summoned adds vanish. */
  reset(): void {
    this.wounds.clear();
    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const m = this.mobs[i];
      if (m.summoned || m.state === 'dead') {
        this.removeMob(m);
        continue;
      }
      this.cancelAttack(m);
      this.goHomeNow(m);
    }
    for (const p of this.projs) this.killProj(p);
    for (const h of this.hazards) this.endHazard(h);
    for (const mk of this.marks) mk.alive = false;
    this.compactProjectiles();
    this.compactMarkers();
    this.meleeTokens = 0;
    this.rangedTokens = 0;
    for (const m of this.mobs) m.token = 0;
  }

  // ================================================================ queries
  nearestEnemy(x: number, y: number, z: number, maxDist: number, opts?: { yaw?: number; arc?: number; aliveOnly?: boolean }): Enemy | null {
    const aliveOnly = opts?.aliveOnly ?? true;
    const useArc = opts?.yaw !== undefined && opts.arc !== undefined && opts.arc < TAU - 1e-3;
    const fx = useArc ? Math.sin(opts!.yaw!) : 0;
    const fz = useArc ? Math.cos(opts!.yaw!) : 0;
    const half = useArc ? opts!.arc! / 2 : 0;
    let best: Enemy | null = null;
    let bestD = maxDist * maxDist;
    for (const m of this.mobs) {
      if (m.hidden || m.removed) continue;
      if (aliveOnly && m.state === 'dead') continue;
      const dx = m.x - x, dy = m.y + m.height * 0.5 - y, dz = m.z - z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > bestD) continue;
      if (useArc) {
        const pd = Math.sqrt(dx * dx + dz * dz);
        if (pd > m.radius + 0.2) {
          const ang = Math.acos(clampN((dx * fx + dz * fz) / pd, -1, 1));
          if (ang > half + Math.asin(Math.min(1, m.radius / pd))) continue;
        }
      }
      bestD = d2;
      best = m;
    }
    return best;
  }

  /** Enemies inside a 3D cone, nearest first. The returned array is reused: read it before the next call. */
  enemiesInCone(x: number, y: number, z: number, dx: number, dy: number, dz: number, maxDist: number, cosHalfAngle: number): Enemy[] {
    const out = this.coneScratch;
    const ds = this.coneDist;
    out.length = 0;
    ds.length = 0;
    const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    const ux = dx / l, uy = dy / l, uz = dz / l;
    for (const m of this.mobs) {
      if (m.hidden || m.removed || m.state === 'dead') continue;
      const vx = m.x - x, vy = m.y + m.height * 0.5 - y, vz = m.z - z;
      const d = Math.sqrt(vx * vx + vy * vy + vz * vz);
      if (d > maxDist + m.radius) continue;
      if (d > 1e-4) {
        // allow for the body's size
        const c = (vx * ux + vy * uy + vz * uz) / d;
        const slack = Math.min(1, m.radius / d);
        if (c < cosHalfAngle - slack) continue;
      }
      let i = out.length;
      out.push(m);
      ds.push(d);
      while (i > 0 && ds[i - 1] > d) {
        out[i] = out[i - 1];
        ds[i] = ds[i - 1];
        i--;
      }
      out[i] = m;
      ds[i] = d;
    }
    return out;
  }

  // ================================================================ player attacks
  strike(s: PlayerStrike): Hit[] {
    const out: Hit[] = [];
    const reach = s.reach ?? TUNING.strikeReach;
    const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw);
    const ring = s.arc >= TAU - 1e-3;
    const half = s.arc / 2;
    const cand = this.strikeScratch;
    const cd = this.strikeDist;
    cand.length = 0;
    cd.length = 0;
    for (const m of this.mobs) {
      if (m.state === 'dead' || m.hidden || m.removed || m.state === 'return') continue;
      const dx = m.x - s.x, dz = m.z - s.z;
      const d = Math.sqrt(dx * dx + dz * dz);
      if (d - m.radius > s.range) continue;
      if (m.y > s.y + reach || m.y + m.height < s.y - reach) continue;
      if (!ring && d > m.radius + 0.3) {
        const ang = Math.acos(clampN((dx * fx + dz * fz) / d, -1, 1));
        if (ang > half + Math.asin(Math.min(1, m.radius / d))) continue;
      }
      let i = cand.length;
      cand.push(m);
      cd.push(d);
      while (i > 0 && cd[i - 1] > d) {
        cand[i] = cand[i - 1];
        cd[i] = cd[i - 1];
        i--;
      }
      cand[i] = m;
      cd[i] = d;
    }
    if (!cand.length) return out;
    const n = Math.min(cand.length, s.maxTargets ?? cand.length);
    const data = WEAPON_DATA[s.weapon];
    // a skill is flagged heavy too: its own stagger, not the heavy's
    const poiseBase = s.skill ? data.skill.stagger : s.heavy ? data.heavy.stagger : data.light[0].stagger * s.power;
    const poise = poiseBase * (s.poise ?? 1);
    const knock = s.knock ?? (s.heavy ? 4 : 1.5);
    const st = this.sim.stats();
    const ws = this.sim.weaponStats(s.weapon);
    for (let i = 0; i < n; i++) {
      const m = cand[i];
      // the push runs from the swing to the body; right on top of it, the way the swing faces
      const d = cd[i];
      const dirX = d > 1e-3 ? (m.x - s.x) / d : fx, dirZ = d > 1e-3 ? (m.z - s.z) / d : fz;
      const r = rollHit({
        base: ws.hit, moveMult: s.power, rng: this.env.rng, critChance: st.critChance, critMult: st.critMult,
        onFire: s.onFire, fireBonus: st.fireBonus, attackerLevel: this.sim.level(), targetLevel: m.level,
      });
      out.push(this.applyDamage(m, r.amount, r.crit, s.weapon, s.onFire, !!s.heavy, !!s.skill, poise, knock, dirX, dirZ, false, m.x, m.y + m.height * 0.5, m.z));
    }
    cand.length = 0;
    return out;
  }

  shoot(s: PlayerShot): Projectile {
    const p = this.allocProj();
    const l = Math.sqrt(s.dx * s.dx + s.dy * s.dy + s.dz * s.dz) || 1;
    p.kind = s.kind;
    p.friendly = true;
    p.weapon = s.weapon;
    p.x = s.x; p.y = s.y; p.z = s.z;
    p.vx = (s.dx / l) * s.speed;
    p.vy = (s.dy / l) * s.speed;
    p.vz = (s.dz / l) * s.speed;
    p.radius = PROJ_RADIUS[s.kind] ?? 0.2;
    p.onFire = s.onFire;
    p.g = s.gravity;
    p.maxAge = TUNING.playerShotMaxAge;
    p.splash = s.splash ?? 0;
    p.pierce = s.pierce ?? 0;
    p.power = s.power;
    p.skill = !!s.skill;
    this.projs.push(p);
    this.events.emit('projectileFired', { p, from: null });
    return p;
  }

  // ================================================================ the frame
  update(dt: number, player: PlayerTarget): void {
    if (!(dt > 0)) return;
    this.lastPlayer = player;
    this.heroSafe = !!this.env.safe?.(player.x, player.y, player.z);
    if (dt > 0.1) dt = 0.1;
    this.time += dt;
    for (const [id, t] of this.fireHold) if (t - dt <= 0) this.fireHold.delete(id); else this.fireHold.set(id, t - dt);
    this.compactMarkers();
    this.compactProjectiles();
    this.campTick(dt, player);

    const mobs = this.mobs;
    for (let i = 0; i < mobs.length; i++) {
      const m = mobs[i];
      m.prevX = m.x; m.prevY = m.y; m.prevZ = m.z;
      m.dvx = 0; m.dvz = 0;
      this.tick(m, dt, player);
    }
    this.separate(player);
    for (let i = 0; i < mobs.length; i++) this.integrate(mobs[i], dt);
    this.updateProjectiles(dt, player);
    this.updateHazards(dt, player);

    // corpses
    let j = 0;
    for (let i = 0; i < mobs.length; i++) {
      const m = mobs[i];
      if (m.state === 'dead' && m.deadT > (m.boss ? TUNING.bossCorpseTime : TUNING.corpseTime)) {
        this.detach(m);
        this.events.emit('removed', { enemy: m });
        continue;
      }
      mobs[j++] = m;
    }
    mobs.length = j;
  }

  // ================================================================ per-mob AI
  private tick(m: Mob, dt: number, p: PlayerTarget): void {
    if (m.state === 'stagger') m.stateT -= dt;
    else m.stateT += dt;
    if (m.state === 'dead') {
      m.deadT += dt;
      return;
    }
    // timers
    m.sinceHit += dt;
    for (let i = 0; i < m.cd.length; i++) if (m.cd[i] > 0) m.cd[i] -= dt;
    if (m.nextAttack > 0) m.nextAttack -= dt;
    if (m.pulledT > 0) m.pulledT -= dt;
    if (m.fleeCd > 0) m.fleeCd -= dt;
    if (m.exposedT > 0) m.exposedT -= dt;
    m.exposed = m.exposedT > 0;
    if (m.keeperT > 0) {
      m.keeperT -= dt;
      const k = m.boss?.cloak?.keepers;
      // the light is still up: send the little ones to put it out
      // never more than `count` of them about at once
      if (m.keeperT <= 0 && k && !m.cloakOn && m.aggro) {
        const n = k.count - this.countInGroup(m.group, k.kind, m);
        if (n > 0) this.summonAdds(m, k.kind, n, k.level);
      }
    }
    if (m.sinceHit > TUNING.poiseRegenDelay) m.poise = m.maxPoise;
    m.shielded = m.cloakOn || (m.state === 'attack' && m.attack !== null && (m.attack as AttackSpec).guard !== undefined);
    if (m.burning > 0) this.burn(m, dt);
    if ((m.state as EnemyState) === 'dead') return; // burnt to death
    if (m.boss?.cloak || (m.prof.snuffs && !m.boss)) this.scanFires(m, dt);
    if (m.boss?.cloak) m.pen = this.lightPen(m, m.boss.cloak.radius);

    const dx = p.x - m.x, dz = p.z - m.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    const edge = dist - m.radius - p.radius;

    switch (m.state) {
      case 'spawn':
        m.spawnT = m.spawnDur > 0 ? sat(m.stateT / m.spawnDur) : 1;
        if (m.spawnT >= 1) {
          this.setState(m, 'idle');
          if (m.relentless && p.alive) this.alert(m, p, true);
        }
        return;
      case 'idle':
      case 'wander':
        this.idle(m, dt, p, dist);
        return;
      case 'alert':
        this.face(m, dx, dz, dt);
        if (m.stateT >= TUNING.alertTime * (m.prof.dormant ? 1.8 : 1)) this.setState(m, 'chase');
        return;
      case 'chase':
      case 'strafe':
      case 'flee':
        this.combat(m, dt, p, dx, dz, dist, edge);
        return;
      case 'return':
        this.returnHome(m, dt, p);
        return;
      case 'windup':
        this.windup(m, dt, p, dx, dz);
        return;
      case 'attack':
        this.active(m, dt, p);
        return;
      case 'recover': {
        const a = m.attack as AttackSpec;
        const rec = m.recoverFor;
        m.attackT = rec > 0 ? sat(m.stateT / rec) : 1;
        // a flyer that has struck comes down and in to the hero: a melee blow can reach it before it climbs again
        if (this.driftsIn(m, a) && edge > TUNING.flyerNear) {
          const sp = Math.min(this.dartOf(m), (edge - TUNING.flyerNear) * 4);
          m.dvx = (dx / dist) * sp; m.dvz = (dz / dist) * sp;
        }
        if (m.stateT >= rec) this.finishAttack(m, p);
        return;
      }
      case 'stagger':
        if (m.stateT <= 0) this.setState(m, 'chase');
        return;
      case 'special':
        if (m.stateT >= this.beatLen(m)) {
          this.setState(m, 'chase');
          m.nextAttack = 0.4;
        }
        return;
    }
  }

  private beatLen(m: Mob): number {
    const ph = m.boss && m.phase > 0 ? m.boss.phases[m.phase - 1] : null;
    return ph?.beat ?? 1.8;
  }

  private setState(m: Mob, s: EnemyState): void {
    m.state = s;
    m.stateT = 0;
    if (s !== 'windup' && s !== 'attack' && s !== 'recover') {
      m.attack = null;
      m.attackT = 0;
    }
  }

  // ---------------------------------------------------------------- idle, notice
  private idle(m: Mob, dt: number, p: PlayerTarget, dist: number): void {
    // snuffers head for fires even when nobody is about
    if (m.prof.snuffs && !m.boss && m.fireId && m.pulledT <= 0) {
      this.seekFire(m, dt, p);
      if (m.state === 'windup') return;
    } else if (!m.prof.dormant && !m.boss) {
      m.wanderT -= dt;
      if (m.state === 'idle') {
        if (m.wanderT <= 0) {
          const a = this.env.rng() * TAU, r = Math.sqrt(this.env.rng()) * m.wanderR;
          m.wanderX = m.homeX + Math.sin(a) * r;
          m.wanderZ = m.homeZ + Math.cos(a) * r;
          m.state = 'wander';
          m.stateT = 0;
          m.wanderT = 8;
        }
      } else {
        const wx = m.wanderX - m.x, wz = m.wanderZ - m.z;
        const wd = Math.sqrt(wx * wx + wz * wz);
        if (wd < 0.5 || m.wanderT <= 0) {
          m.state = 'idle';
          m.stateT = 0;
          m.wanderT = 2 + this.env.rng() * 4;
        } else {
          const sp = m.moveSpeed * TUNING.wanderSpeed;
          m.dvx = (wx / wd) * sp;
          m.dvz = (wz / wd) * sp;
          this.face(m, wx, wz, dt);
        }
      }
    }
    // notice
    m.thinkT += dt;
    if (m.thinkT < TUNING.noticeEvery) return;
    m.thinkT = 0;
    if (!p.alive) return;
    if (this.heroSafe && !m.pen) return;
    if (m.relentless) {
      if (!this.busyWithFire(m)) this.alert(m, p, true);
      return;
    }
    if (m.prof.dormant) {
      if (dist < m.prof.dormant + p.radius) this.alert(m, p, true);
      return;
    }
    if (this.busyWithFire(m)) return;
    // one fight at a time: a hero busy with another camp is noticed only up close (camps.ts)
    let range = noticeRange(m.notice, this.fightingElsewhere(m, p), m.level, p.level, m.tier === 'elite');
    if (range <= 0) return;
    const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw);
    const dx = p.x - m.x, dz = p.z - m.z;
    if (dist > 0.01 && (dx * fx + dz * fz) / dist < -0.2) range *= TUNING.noticeBehind;
    const dy = p.y - m.y;
    if (dist > range || Math.abs(dy) > range * 0.6) return;
    if (this.env.blocked(m.x, m.y + m.height * 0.8, m.z, p.x, p.y + p.height * 0.6, p.z)) return;
    this.alert(m, p, true);
  }

  /** The hero is in a fight with foes of another camp (or loose foes) near them. */
  private fightingElsewhere(m: Mob, p: PlayerTarget): boolean {
    for (const o of this.mobs) {
      if (o === m || !o.aggro || o.state === 'dead' || o.state === 'return') continue;
      if (m.group !== null && o.group === m.group) continue;
      const dx = o.x - p.x, dz = o.z - p.z;
      if (dx * dx + dz * dz < 30 * 30) return true;
    }
    return false;
  }

  private alert(m: Mob, p: PlayerTarget, pack: boolean): void {
    if (m.aggro || m.state === 'dead') return;
    m.aggro = true;
    m.opened = false;
    this.setState(m, 'alert');
    m.nextAttack = 0.3 + this.env.rng() * 0.9;
    m.circleT = m.prof.circle * (0.7 + 0.6 * this.env.rng());
    this.events.emit('noticed', { enemy: m });
    if (m.boss) this.events.emit('bark', { enemy: m, text: m.boss.barks.aggro });
    if (m.prof.dormant) {
      // the menhir wakes with its ring slam
      const i = this.attackIndex(m, 'ringslam');
      if (i >= 0) {
        m.plan = m.attacks[i];
        m.planT = 0;
      }
    }
    if (!pack) return;
    const r2 = TUNING.packAlert * TUNING.packAlert;
    for (const o of this.mobs) {
      if (o === m || o.aggro || o.group !== m.group || o.state === 'dead' || o.state === 'spawn' || o.state === 'return') continue;
      if (this.busyWithFire(o)) continue;
      const dx = o.x - m.x, dz = o.z - m.z;
      if (dx * dx + dz * dz < r2) this.alert(o, p, false);
    }
  }

  // ---------------------------------------------------------------- fires
  /**
   * The foe that strikes the hero next, when two or more are at them (CRITIC-R1 M7: in a pile of bodies, which
   * one to watch). A foe winding up comes first, the one whose blow lands soonest; else the one whose next blow
   * is due soonest, near enough to make it. `inS` is the seconds until the blow lands (winding) or until the
   * windup is due (not yet). A pick holds until another is clearly sooner, so the mark does not flicker. Null
   * with fewer than two foes on the hero.
   */
  nextStriker(): { enemy: Enemy; winding: boolean; inS: number } | null {
    const p = this.lastPlayer;
    if (!p || !p.alive) { this.striker = null; return null; }
    let best: Mob | null = null, bestS = Infinity, bestWind = false, n = 0, keepS = Infinity, keepWind = false;
    for (const m of this.mobs) {
      if (!m.aggro || m.hidden || m.state === 'dead' || m.state === 'return' || m.state === 'spawn' || m.state === 'flee') continue;
      if (Math.abs(m.y - p.y) > 6) continue;
      const dx = m.x - p.x, dz = m.z - p.z, edge = Math.sqrt(dx * dx + dz * dz) - m.radius - p.radius;
      if (edge > TUNING.strikerRange) continue;
      n++;
      const a = m.attack;
      const winding = m.state === 'windup' && !!a && a.shape !== 'snuff';
      let s: number;
      if (winding) s = (1 - m.attackT) * a!.windup;
      else if (m.state === 'attack' || m.state === 'recover' || m.state === 'stagger') continue;
      else if (m.plan || edge <= m.prof.prefer + 2) s = m.plan ? 0 : Math.max(0, m.nextAttack);
      else continue;
      // a windup always outranks a blow not yet begun
      const rank = winding ? s : 100 + s;
      if (rank < bestS) { best = m; bestS = rank; bestWind = winding; }
      if (m === this.striker) { keepS = rank; keepWind = winding; }
    }
    if (n < 2 || !best) { this.striker = null; return null; }
    // keep the last pick unless the best is a new windup or clearly sooner
    if (this.striker && keepS < Infinity && best !== this.striker && !(bestWind && !keepWind) && keepS - bestS < TUNING.strikerHold) {
      best = this.striker; bestS = keepS; bestWind = keepWind;
    }
    this.striker = best;
    return { enemy: best, winding: bestWind, inS: bestWind ? bestS : bestS - 100 };
  }
  private striker: Mob | null = null;

  /**
   * Seconds of recover after attack `a`. A flyer's (unless a follow-up attack is its window) lasts long enough
   * to drift in from where it struck and then TUNING.flyerOpen more, low and near the hero.
   */
  private recoverOf(m: Mob, a: AttackSpec, p: PlayerTarget): number {
    if (!this.driftsIn(m, a)) return a.recover;
    const edge = Math.hypot(p.x - m.x, p.z - m.z) - m.radius - p.radius;
    return Math.max(a.recover, TUNING.flyerOpen + Math.max(0, edge - TUNING.flyerNear) / this.dartOf(m));
  }

  /**
   * Does this flyer come down and in after attack `a`? Not when a follow-up is its window (a wisp's mote, then
   * its dip), or after a move that hurts nothing (a blink). A dive that was rolled ends metres past the hero: it too.
   */
  private driftsIn(m: Mob, a: AttackSpec): boolean {
    return m.flying && !a.next && a.dmg > 0;
  }

  /** How fast a flyer darts in after an attack, m/s. */
  private dartOf(m: Mob): number {
    return Math.max(m.moveSpeed, TUNING.flyerDart);
  }

  /** When a foe (not a boss) last began a windup at the hero, and which (see tooSoon). */
  private lastWindupT = -9;
  private lastWindupBy: Mob | null = null;

  /** A foe's first windup of a fight comes less than TUNING.windupGap after that of another foe it overlaps on
   *  screen: seen from the hero (the camera stands behind them), its body is within TUNING.windupNear of the
   *  other's line. A boss is not held. */
  private tooSoon(m: Mob): boolean {
    const o = this.lastWindupBy, p = this.lastPlayer;
    if (m.boss || m.opened || !o || !p || o === m || this.time - this.lastWindupT >= TUNING.windupGap) return false;
    return overlapsFrom(p.x, p.z, o, m, TUNING.windupNear);
  }

  /** Seconds a fire lit in a cloaked boss's ring still holds against snuffers (bosses.ts cloak.hold). */
  private readonly fireHold = new Map<FireId, number>();
  /** How often each such fire has been put out this fight: every snuff makes the next hold longer. */
  private readonly fireSnuffs = new Map<FireId, number>();

  /** Seconds this fire still holds against snuffers (0: it can be put out). */
  fireHeld(id: FireId): number { return this.fireHold.get(id) ?? 0; }

  private scanFires(m: Mob, dt: number): void {
    m.fireScanT -= dt;
    if (m.fireScanT > 0) return;
    m.fireScanT = m.boss ? 0.5 : TUNING.fireScanEvery;
    if (m.boss?.cloak) {
      const fires = this.env.litFiresNear(m.homeX, m.homeY, m.homeZ, m.boss.cloak.radius);
      m.fireCount = fires.length;
      if (fires.length) {
        const f = fires[Math.floor(this.env.rng() * fires.length) % fires.length];
        if (!m.fireId || !this.hasFire(fires, m.fireId)) {
          m.fireId = f.id; m.fireX = f.x; m.fireY = f.y; m.fireZ = f.z;
        }
      } else m.fireId = null;
      const on = fires.length === 0;
      if (on !== m.cloakOn) {
        m.cloakOn = on;
        if (m.aggro && m.state !== 'dead') {
          const text = on ? m.boss.barks.cloak : m.boss.barks.uncloak;
          if (text) this.events.emit('bark', { enemy: m, text });
          // the light catches it bare: a few seconds wide open, then it sends keepers for the fire
          const c = m.boss.cloak;
          if (!on && c.window) m.exposedT = Math.max(m.exposedT, c.window);
          // the fire just lit holds a while: no snuffer can put it out, and the keepers come when it gives
          let hold = 0;
          if (!on && c.hold) for (const lit of fires) {
            hold = Math.max(hold, c.hold + (c.holdGrow ?? 0) * (this.fireSnuffs.get(lit.id) ?? 0));
            this.fireHold.set(lit.id, hold);
          }
          // the keepers set out as the window shuts (Borrow 5): they walk at the fire and wait by it while it holds
          if (!on && c.keepers) m.keeperT = (c.window ?? 0) + c.keepers.delay;
          if (on) m.keeperT = -1;
        }
      }
      return;
    }
    // snuffers: nearest lit fire within reach
    if (m.state === 'windup' || m.state === 'attack' || m.state === 'recover' || m.state === 'return') return;
    // a rest fire (the Last Rest Brazier) is never theirs to put out
    // a fire that holds is still theirs to walk at: they wait by it (seekFire) until it gives
    const fires = this.env.litFiresNear(m.x, m.y, m.z, TUNING.snuffSeek).filter((f) => restHeal(f.id) === 0);
    m.fireCount = fires.length;
    m.fireId = null;
    let best = Infinity;
    for (const f of fires) {
      const dx = f.x - m.x, dz = f.z - m.z;
      const d = dx * dx + dz * dz;
      if (d < best) {
        best = d;
        m.fireId = f.id; m.fireX = f.x; m.fireY = f.y; m.fireZ = f.z;
      }
    }
  }

  /** A plain snuffer on its way to a fire ignores the player until pulled off. */
  private busyWithFire(m: Mob): boolean {
    return m.prof.snuffs && !m.boss && m.fireId !== null && m.pulledT <= 0;
  }

  private hasFire(fires: { id: FireId }[], id: FireId): boolean {
    for (const f of fires) if (f.id === id) return true;
    return false;
  }

  private seekFire(m: Mob, dt: number, p: PlayerTarget): void {
    const dx = m.fireX - m.x, dz = m.fireZ - m.z;
    const d = Math.sqrt(dx * dx + dz * dz);
    // a fresh light holds: it stands guard by the fire, facing it, until the hold gives
    if (m.fireId && this.fireHold.has(m.fireId) && d <= TUNING.keeperWait + m.radius) {
      if (m.state !== 'strafe') { m.state = 'strafe'; m.stateT = 0; }
      this.face(m, dx, dz, dt);
      return;
    }
    if (d <= SNUFF_RANGE + m.radius) {
      const i = this.snuffIndex(m);
      if (i >= 0) {
        this.startAttack(m, m.attacks[i], p);
        return;
      }
    }
    if (m.state !== 'chase' && m.state !== 'wander') {
      m.state = m.aggro ? 'chase' : 'wander';
      m.stateT = 0;
    }
    const sp = m.moveSpeed * 0.9 * m.haste;
    if (d > 0.01) {
      m.dvx = (dx / d) * sp;
      m.dvz = (dz / d) * sp;
    }
    this.face(m, dx, dz, dt);
  }

  private snuffIndex(m: Mob): number {
    for (let i = 0; i < m.attacks.length; i++) if (m.attacks[i].shape === 'snuff') return i;
    return -1;
  }

  // ---------------------------------------------------------------- combat movement
  private combat(m: Mob, dt: number, p: PlayerTarget, dx: number, dz: number, dist: number, edge: number): void {
    // the hero has gone into the safe place (the Hollow): the leash breaks at its edge (a hold's own foes fight on)
    if (!p.alive || (this.heroSafe && !m.pen)) {
      if (m.relentless) {
        m.aggro = false;
        this.dropPlan(m);
        this.setState(m, 'idle');
      } else this.startReturn(m);
      return;
    }
    if (!m.relentless) {
      const hx = m.x - m.homeX, hz = m.z - m.homeZ;
      const px = p.x - m.homeX, pz = p.z - m.homeZ;
      const lim = m.leash;
      // the leash is on the map, so it also snaps when the player drops through to the other layer
      if (hx * hx + hz * hz > lim * lim || px * px + pz * pz > (lim + 10) * (lim + 10) || this.env.apart?.(m.homeX, m.homeY, m.homeZ, p.x, p.y, p.z)) {
        this.startReturn(m);
        return;
      }
    }
    // snuffers drift back to their fire once they are no longer pulled
    if (m.prof.snuffs && !m.boss && m.fireId && m.pulledT <= 0 && !m.plan) {
      this.seekFire(m, dt, p);
      return;
    }
    // on the way in each keeps its own pace; once at the fight they all move alike
    const sp = m.moveSpeed * m.haste * (edge > m.prof.prefer + TUNING.paceNear ? m.pace : 1);
    // toward the player; when right on top of them, whichever way it faces
    const near = dist < 1e-3;
    const ux = near ? Math.sin(m.yaw) : dx / dist, uz = near ? Math.cos(m.yaw) : dz / dist;

    // flee
    if (m.state === 'flee') {
      m.fleeT -= dt;
      const fl = m.prof.flee?.speed ?? 1.05;
      m.dvx = -ux * sp * fl;
      m.dvz = -uz * sp * fl;
      this.face(m, -dx, -dz, dt);
      if (m.fleeT <= 0 || edge > m.prof.keepAway * 2.2) {
        m.fleeCd = m.prof.flee?.cooldown ?? TUNING.fleeCooldown;
        m.state = 'chase';
        m.stateT = 0;
      }
      return;
    }
    if (m.prof.keepAway > 0 && edge < m.prof.keepAway && m.fleeCd <= 0 && !(m.plan && m.plan.shape === 'swipe')) {
      this.dropPlan(m);
      m.state = 'flee';
      m.stateT = 0;
      m.fleeT = TUNING.fleeTime;
      return;
    }

    this.face(m, dx, dz, dt);
    if (m.circleT > 0 && edge < m.prof.prefer + 3) m.circleT -= dt;

    // choose an attack
    // a pack opens one at a time: a foe's first blow, due just after that of a foe it overlaps on screen, waits a beat
    if (!m.plan && m.nextAttack <= 0 && this.tooSoon(m)) m.nextAttack = TUNING.windupGap - (this.time - this.lastWindupT) + 0.05;
    if (!m.plan && m.nextAttack <= 0 && !(m.circleT > 0 && edge > 1.2)) {
      m.plan = this.pick(m, edge, p);
      m.planT = 0;
      if (!m.plan) m.nextAttack = 0.25;
    }
    if (m.plan) {
      const a = m.plan;
      m.planT += dt;
      const minD = a.minDist ?? 0;
      const maxD = a.maxDist ?? defaultMaxDist(a);
      if ((minD <= 0 || edge >= minD - 0.01) && edge <= maxD) {
        if (isRangedShape(a.shape) && this.env.blocked(m.x, m.y + m.height * 0.7, m.z, p.x, p.y + p.height * 0.5, p.z)) {
          // no line of sight: side-step and try again
          this.strafe(m, ux, uz, sp, edge, Math.max(minD, Math.min(maxD, m.prof.prefer)));
          if (m.planT > 2) this.dropPlan(m, 0.6);
          return;
        }
        // in reach, but a foe it overlaps has just begun: its first blow waits a beat
        if (this.tooSoon(m)) return;
        this.startAttack(m, a, p);
        return;
      }
      if (m.planT > TUNING.planTimeout) {
        this.dropPlan(m, 0.5);
        return;
      }
      if (edge > maxD) {
        m.dvx = ux * sp;
        m.dvz = uz * sp;
        if (m.state !== 'chase') {
          m.state = 'chase';
          m.stateT = 0;
        }
      } else {
        // too close for this one: back off
        m.dvx = -ux * sp * 0.8;
        m.dvz = -uz * sp * 0.8;
      }
      return;
    }
    // waiting: hold a ring around the player, circling
    let ring = m.prof.prefer;
    if (this.needsTokens(m) && ring < TUNING.waitRing + 1 && this.meleeTokens >= this.meleeCap()) ring = TUNING.waitRing + (m.uid % 3) * 0.6;
    this.strafe(m, ux, uz, sp, edge, ring);
    m.strafeT -= dt;
    if (m.strafeT <= 0) {
      m.strafeT = 2 + this.env.rng() * 3;
      if (this.env.rng() < 0.5) m.strafeDir = -m.strafeDir;
    }
  }

  private strafe(m: Mob, ux: number, uz: number, sp: number, edge: number, ring: number): void {
    const err = edge - ring;
    const radial = clampN(err * 0.8, -1, 1);
    const tang = m.circleT > 0 ? 0.75 : 0.4;
    m.dvx = ux * radial * sp + -uz * m.strafeDir * sp * tang;
    m.dvz = uz * radial * sp + ux * m.strafeDir * sp * tang;
    const s: EnemyState = err > 1.5 ? 'chase' : 'strafe';
    if (m.state !== s) {
      m.state = s;
      m.stateT = 0;
    }
  }

  private startReturn(m: Mob): void {
    this.cancelAttack(m);
    m.aggro = false;
    m.burning = 0;
    this.setState(m, 'return');
    m.returnBest = Infinity;
    m.returnStuck = 0;
    // a cloaked boss going home starts the next fight fresh: its fires hold as at first
    if (m.boss?.cloak) { this.fireSnuffs.clear(); this.fireHold.clear(); }
  }

  private returnHome(m: Mob, dt: number, p: PlayerTarget): void {
    const dx = m.homeX - m.x, dz = m.homeZ - m.z;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d < 0.8) {
      this.goHomeNow(m);
      return;
    }
    // no nearer home for a while (a wall, a drop, or the world setting it back on its landing):
    // it gives up the way home, makes where it stands its home and, with the hero still about, fights
    if (d < m.returnBest - 0.25) { m.returnBest = d; m.returnStuck = 0; }
    else if ((m.returnStuck += dt) > TUNING.returnStuck) {
      m.homeX = m.x; m.homeY = m.y; m.homeZ = m.z;
      const near = Math.hypot(p.x - m.x, p.z - m.z) < m.notice && !this.env.apart?.(m.x, m.y, m.z, p.x, p.y, p.z);
      if (p.alive && near) { m.aggro = false; this.alert(m, p, false); } else this.goHomeNow(m);
      return;
    }
    if (m.stateT > 15) {
      this.goHomeNow(m);
      return;
    }
    const sp = m.moveSpeed * TUNING.returnSpeed;
    m.dvx = (dx / d) * sp;
    m.dvz = (dz / d) * sp;
    this.face(m, dx, dz, dt);
  }

  private goHomeNow(m: Mob): void {
    if (Math.abs(m.x - m.homeX) + Math.abs(m.z - m.homeZ) > 3) {
      m.x = m.homeX; m.y = m.homeY; m.z = m.homeZ;
      m.prevX = m.x; m.prevY = m.y; m.prevZ = m.z;
    }
    m.hp = m.maxHp;
    m.poise = m.maxPoise;
    m.burning = 0;
    m.burnDps = 0;
    m.aggro = false;
    m.hidden = false;
    m.exposedT = 0;
    m.kx = m.kz = 0;
    m.phase = 0;
    m.haste = 1;
    m.pulledT = 0;
    m.plan = null;
    m.nextAttack = 0;
    for (let i = 0; i < m.cd.length; i++) m.cd[i] = 0;
    this.setState(m, 'idle');
    m.wanderT = 2 + this.env.rng() * 3;
  }

  private face(m: Mob, dx: number, dz: number, dt: number): void {
    if (dx * dx + dz * dz < 1e-6) return;
    const target = Math.atan2(dx, dz);
    const d = angleDelta(m.yaw, target);
    const max = (m.prof.turn * m.haste * dt) / Math.max(1, Math.sqrt(m.scale) * 0.8);
    m.yaw += d > max ? max : d < -max ? -max : d;
    if (m.yaw > Math.PI) m.yaw -= TAU;
    else if (m.yaw < -Math.PI) m.yaw += TAU;
  }

  // ---------------------------------------------------------------- tokens & picking
  private needsTokens(m: Mob): boolean {
    return m.tier === 'normal' || m.tier === 'rare';
  }

  private tokenType(a: AttackSpec): number {
    if (a.shape === 'summon' || a.shape === 'snuff' || a.dmg <= 0) return 0;
    return isRangedShape(a.shape) ? 2 : 1;
  }

  /** How many may swing at the hero at once. */
  private meleeCap(): number {
    return (this.lastPlayer?.level ?? 1) >= TUNING.pressLevel ? TUNING.maxMeleeTokens + 1 : TUNING.maxMeleeTokens;
  }

  private takeToken(m: Mob, a: AttackSpec): boolean {
    if (!this.needsTokens(m)) return true;
    const t = this.tokenType(a);
    if (t === 0 || m.token === t) return true;
    this.releaseToken(m);
    if (t === 1) {
      if (this.meleeTokens >= this.meleeCap()) return false;
      this.meleeTokens++;
    } else {
      if (this.rangedTokens >= TUNING.maxRangedTokens) return false;
      this.rangedTokens++;
    }
    m.token = t;
    return true;
  }

  private releaseToken(m: Mob): void {
    if (m.token === 1) this.meleeTokens--;
    else if (m.token === 2) this.rangedTokens--;
    m.token = 0;
  }

  private dropPlan(m: Mob, wait = 0): void {
    m.plan = null;
    m.planT = 0;
    this.releaseToken(m);
    if (wait > 0) m.nextAttack = Math.max(m.nextAttack, wait);
  }

  private weightOf(m: Mob, i: number, edge: number): number {
    const a = m.attacks[i];
    if (a.scripted || m.cd[i] > 0 || (a.phase ?? 0) > m.phase) return 0;
    if (a.shape === 'snuff') return (a.snuffRange ?? 0) >= 10 && m.fireId && m.fireCount > 0 ? a.weight ?? 1 : 0;
    if (a.shape === 'summon') {
      if (!a.summons) return 0;
      if (this.countInGroup(m.group, a.summons, m) >= (a.summonMax ?? a.summonCount ?? 1)) return 0;
    }
    if (this.needsTokens(m)) {
      const t = this.tokenType(a);
      if (t === 1 && m.token !== 1 && this.meleeTokens >= this.meleeCap()) return 0;
      if (t === 2 && m.token !== 2 && this.rangedTokens >= TUNING.maxRangedTokens) return 0;
    }
    let w = a.weight ?? 1;
    const minD = a.minDist ?? 0;
    const maxD = a.maxDist ?? defaultMaxDist(a);
    if (minD > 0 && edge < minD) w *= 0.1;
    else if (edge > maxD) w *= 0.25;
    return w;
  }

  private pick(m: Mob, edge: number, p: PlayerTarget): AttackSpec | null {
    let total = 0;
    for (let i = 0; i < m.attacks.length; i++) total += this.weightOf(m, i, edge);
    if (total <= 0) return null;
    let r = this.env.rng() * total;
    for (let i = 0; i < m.attacks.length; i++) {
      const w = this.weightOf(m, i, edge);
      if (w <= 0) continue;
      if (r < w) {
        const a = m.attacks[i];
        return this.takeToken(m, a) ? a : null;
      }
      r -= w;
    }
    void p;
    return null;
  }

  private attackIndex(m: Mob, id: string): number {
    for (let i = 0; i < m.attacks.length; i++) if (m.attacks[i].id === id) return i;
    return -1;
  }

  private countInGroup(group: string, kind: EnemyId, except: Mob): number {
    let n = 0;
    for (const o of this.mobs) if (o !== except && o.group === group && o.kind === kind && o.state !== 'dead' && !o.elite) n++;
    return n;
  }

  // ---------------------------------------------------------------- attacks
  private startAttack(m: Mob, a: AttackSpec, p: PlayerTarget): void {
    if (!this.takeToken(m, a)) {
      this.dropPlan(m, 0.3);
      return;
    }
    m.plan = null;
    m.planT = 0;
    const i = m.attacks.indexOf(a);
    if (i >= 0) m.cd[i] = a.cooldown ?? 0;
    m.state = 'windup';
    m.stateT = 0;
    m.attack = a;
    m.attackT = 0;
    // a quick blow from off the screen waits out the rest of the edge mark's lead before its wind-up runs
    // (ROUND-1-CHECK Borrow 1): it stands at the wind-up's first pose, the mark already up
    if (a.dmg > 0 && a.windup < EDGE_LEAD && p.seen && !p.seen(m.x, m.y + m.height * 0.6, m.z)) m.stateT = a.windup - EDGE_LEAD;
    if (!m.boss && a.shape !== 'snuff') { this.lastWindupT = this.time; this.lastWindupBy = m; m.opened = true; }
    m.resolved = false;
    m.landed = false;
    m.serial = this.serialSeq++;
    this.aimAt(m, a, p);
    if (a.hide || a.burrow) m.hidden = true;
    if (a.marker) {
      const mk = this.addMarker();
      m.marker = mk;
      this.placeMarker(m, a, mk);
      this.events.emit('markerShown', { m: mk });
    }
    this.events.emit('windup', { enemy: m, attack: a });
  }

  private aimAt(m: Mob, a: AttackSpec, p: PlayerTarget): void {
    if (a.shape === 'snuff') {
      m.aimX = m.fireX; m.aimY = m.fireY; m.aimZ = m.fireZ;
    } else if (a.shape === 'nova' || (a.shape === 'slam' && (a.at === 'self' || (a.at === undefined && !a.range)))) {
      m.aimX = m.x; m.aimY = m.y; m.aimZ = m.z;
    } else if (a.shape === 'slam' && a.at !== 'target') {
      const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw);
      const r = (a.range ?? 2) + m.radius * 0.5;
      m.aimX = m.x + fx * r; m.aimZ = m.z + fz * r;
      m.aimY = this.groundAt(m.aimX, m.y, m.aimZ, m.y);
    } else {
      m.aimX = p.x; m.aimY = p.y; m.aimZ = p.z;
      if (p.airborne && (a.shape === 'slam' || a.shape === 'lob')) m.aimY = this.groundAt(p.x, p.y, p.z, p.y);
    }
  }

  private placeMarker(m: Mob, a: AttackSpec, mk: MarkerImpl): void {
    mk.yaw = m.yaw;
    switch (a.shape) {
      case 'slam':
      case 'lob':
      case 'snuff':
        mk.shape = 'circle';
        mk.x = m.aimX; mk.y = m.aimY; mk.z = m.aimZ;
        mk.radius = a.radius ?? 2;
        break;
      case 'nova':
        mk.shape = a.wave ? 'ring' : 'circle';
        mk.x = m.x; mk.y = m.y; mk.z = m.z;
        mk.radius = a.radius ?? 2;
        mk.width = a.wave ? TUNING.waveWidth : 0;
        break;
      case 'swipe':
        mk.shape = 'cone';
        mk.x = m.x; mk.y = m.y; mk.z = m.z;
        mk.radius = (a.range ?? 1.5) + m.radius;
        mk.width = a.arc ?? 1.6;
        break;
      case 'lunge':
      case 'beam':
        mk.shape = 'line';
        mk.x = m.x; mk.y = m.y; mk.z = m.z;
        mk.radius = (a.range ?? 6) + m.radius;
        mk.width = (a.width ?? 0.6) + m.radius * (a.shape === 'lunge' ? 1 : 0);
        break;
      default: {
        // shots and volleys: a line toward the aim
        mk.shape = a.shape === 'volley' ? 'cone' : 'line';
        mk.x = m.x; mk.y = m.y; mk.z = m.z;
        const dx = m.aimX - m.x, dz = m.aimZ - m.z;
        mk.radius = Math.max(4, Math.sqrt(dx * dx + dz * dz));
        mk.width = a.shape === 'volley' ? a.spread ?? 0.6 : 0.3;
      }
    }
  }

  private windup(m: Mob, dt: number, p: PlayerTarget, dx: number, dz: number): void {
    const a = m.attack as AttackSpec;
    m.attackT = a.windup > 0 ? sat(m.stateT / a.windup) : 1;
    const lock = a.lockAt ?? 0.7;
    if (m.attackT < lock) {
      if (a.shape === 'snuff') this.face(m, m.fireX - m.x, m.fireZ - m.z, dt);
      else {
        this.face(m, dx, dz, dt);
        if (!(a.shape === 'nova' || a.shape === 'slam') || a.at === 'target' || a.burrow) this.aimAt(m, a, p);
        else if (a.shape === 'slam') this.aimAt(m, a, p);
      }
    }
    if (a.burrow) {
      // tunnel toward the aim point
      const bx = m.aimX - m.x, bz = m.aimZ - m.z;
      const bd = Math.sqrt(bx * bx + bz * bz);
      if (bd > 0.3) {
        const sp = Math.min(bd / dt, m.moveSpeed * 2.6);
        m.x += (bx / bd) * sp * dt;
        m.z += (bz / bd) * sp * dt;
        m.y = this.groundAt(m.x, m.y, m.z, m.y);
      }
    }
    const mk = m.marker;
    if (mk) {
      const total = a.windup + (a.leap ? a.active : 0);
      mk.t = total > 0 ? sat(m.stateT / total) : 1;
      if (a.shape === 'lob') mk.t *= 0.5;
      this.placeMarker(m, a, mk);
    }
    if (m.stateT >= a.windup) this.beginActive(m, p);
  }

  private beginActive(m: Mob, p: PlayerTarget): void {
    const a = m.attack as AttackSpec;
    m.state = 'attack';
    m.stateT = 0;
    m.attackT = 0;
    this.events.emit('struck', { enemy: m, attack: a });
    if (a.blink) this.blink(m, a.blink, p);
    if (a.hide && !a.burrow) m.hidden = false;
    let keepMarker = false;
    const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw);
    switch (a.shape) {
      case 'swipe':
        if (a.dmg > 0) this.hitSwipe(m, a, p);
        break;
      case 'lunge':
        m.lockX = fx; m.lockZ = fz;
        m.startX = m.x; m.startY = m.y; m.startZ = m.z;
        if (a.dive) {
          const ddx = p.x - m.x, ddz = p.z - m.z;
          m.diveY = p.y + p.height * 0.5;
          m.diveT = clampN(Math.sqrt(ddx * ddx + ddz * ddz) / Math.max(1, a.range ?? 8), 0.2, 0.8);
        }
        break;
      case 'slam':
        if (a.leap) {
          m.startX = m.x; m.startY = m.y; m.startZ = m.z;
          keepMarker = true;
        } else {
          if (a.burrow) {
            m.x = m.aimX; m.z = m.aimZ;
            m.y = this.groundAt(m.x, m.aimY, m.z, m.aimY);
            m.hidden = false;
          }
          this.hitCircle(m, a, m.aimX, m.aimY, m.aimZ, a.radius ?? 2, p);
          if (a.linger) this.addCloud(m, a, m.aimX, m.aimY, m.aimZ);
        }
        break;
      case 'nova':
        if (a.wave) {
          const n = 1 + (a.rings ?? 0);
          for (let i = 0; i < n; i++) this.addWave(m, a, i * (a.ringGap ?? 1));
        } else if (a.dmg > 0) this.hitCircle(m, a, m.x, m.y, m.z, a.radius ?? 2, p);
        break;
      case 'beam':
        this.hitBeam(m, a, p);
        break;
      case 'shot':
      case 'volley':
        this.fireShots(m, a, p);
        break;
      case 'lob':
        this.fireLobs(m, a);
        keepMarker = true;
        break;
      case 'summon':
        if (a.summons) this.summonAdds(m, a.summons, a.summonCount ?? 1, a.summonLevel);
        break;
      case 'snuff':
        this.doSnuff(m);
        break;
    }
    if (m.marker && !keepMarker) {
      m.marker.t = 1;
      m.marker.alive = false;
      m.marker = null;
    }
  }

  private active(m: Mob, dt: number, p: PlayerTarget): void {
    const a = m.attack as AttackSpec;
    m.attackT = a.active > 0 ? sat(m.stateT / a.active) : 1;
    if (a.shape === 'lunge') {
      const sp = (a.range ?? 4) / Math.max(0.05, a.active);
      const stepX = m.lockX * sp * dt, stepZ = m.lockZ * sp * dt;
      if (m.flying) {
        m.x += stepX;
        m.z += stepZ;
        if (a.dive) {
          const t = m.attackT, th = m.diveT;
          const low = Math.max(m.diveY, this.groundAt(m.x, m.y, m.z, m.y) + 0.3);
          m.y = t < th ? lerp(m.startY, low, smooth(t / th)) : lerp(low, m.startY, smooth((t - th) / (1 - th)));
        }
      } else {
        const nx = m.x + stepX, nz = m.z + stepZ;
        const wall = this.env.blocked(m.x, m.y + m.height * 0.5, m.z, nx, m.y + m.height * 0.5, nz) || !this.canStand(m, nx, nz);
        if (wall) {
          if (a.wallStun) {
            this.endAttackFrames(m);
            this.stagger(m, a.wallStun, true);
            return;
          }
          m.stateT = a.active; // the dash ends here
        } else {
          m.x = nx; m.z = nz; m.y = this.gy;
        }
      }
      if (!m.resolved && a.dmg > 0) {
        const ddx = p.x - m.x, ddz = p.z - m.z;
        const reach = m.radius + (a.width ?? 0.6) + p.radius;
        if (ddx * ddx + ddz * ddz < reach * reach && this.vertOverlap(m, p, a.dive ? 0.8 : 0.3)) {
          const d = Math.sqrt(ddx * ddx + ddz * ddz) || 1;
          this.hurtFromAttack(m, a, p, ddx / d, ddz / d);
          if (!a.armored && !a.dive) m.stateT = a.active;
        }
      }
    } else if (a.shape === 'slam' && a.leap) {
      const t = m.attackT;
      m.x = lerp(m.startX, m.aimX, t);
      m.z = lerp(m.startZ, m.aimZ, t);
      m.y = lerp(m.startY, m.aimY, t) + Math.sin(Math.PI * t) * TUNING.hopHeight * Math.sqrt(m.scale);
      if (m.marker) m.marker.t = sat((a.windup + m.stateT) / (a.windup + a.active));
    }
    if (m.stateT >= a.active) {
      if (a.shape === 'slam' && a.leap) {
        m.x = m.aimX; m.z = m.aimZ;
        m.y = this.groundAt(m.x, m.aimY, m.z, m.aimY);
        if (m.marker) {
          m.marker.t = 1;
          m.marker.alive = false;
          m.marker = null;
        }
        this.hitCircle(m, a, m.aimX, m.y, m.aimZ, a.radius ?? 2, p);
        if (a.linger) this.addCloud(m, a, m.aimX, m.y, m.aimZ);
      }
      this.endAttackFrames(m);
      m.state = 'recover';
      m.stateT = 0;
      m.attackT = 0;
      m.recoverFor = this.recoverOf(m, a, p);
      // a big blow that misses leaves it open; one that lands does not; a spent one leaves it open either way
      if ((a.exposed && !m.landed) || a.spent) m.exposedT = a.recover;
    }
  }

  /** The active frames are over (or cut short): stop hiding, drop windup markers. */
  private endAttackFrames(m: Mob): void {
    if (m.hidden && m.attack && !(m.attack as AttackSpec).burrow) m.hidden = false;
    if (m.attack && (m.attack as AttackSpec).burrow) m.hidden = false;
  }

  private finishAttack(m: Mob, p: PlayerTarget): void {
    const a = m.attack as AttackSpec;
    const nextId = a.next;
    const haste = m.haste;
    m.nextAttack = (m.attackEvery * (0.6 + 0.6 * this.env.rng())) / haste;
    if (m.prof.circle > 0) m.circleT = m.prof.circle * (0.6 + 0.6 * this.env.rng());
    this.setState(m, 'chase');
    if (nextId && p.alive) {
      const i = this.attackIndex(m, nextId);
      if (i >= 0) {
        this.startAttack(m, m.attacks[i], p);
        return;
      }
    }
    this.releaseToken(m);
  }

  /** Stops whatever it was doing (stagger, death, phase beat, leash). */
  private cancelAttack(m: Mob): void {
    if (m.marker) {
      m.marker.alive = false;
      m.marker = null;
    }
    m.hidden = false;
    m.plan = null;
    m.planT = 0;
    this.releaseToken(m);
    if (m.state === 'windup' || m.state === 'attack' || m.state === 'recover') {
      m.attack = null;
      m.attackT = 0;
    }
  }

  private stagger(m: Mob, seconds: number, exposed: boolean): void {
    this.cancelAttack(m);
    this.setState(m, 'stagger');
    m.stateT = seconds;
    if (exposed) m.exposedT = seconds;
    m.poise = m.maxPoise;
  }

  // ---------------------------------------------------------------- moves
  /**
   * While a fire bares a cloaked boss he keeps to its light: the fight stays
   * where the hero can hurt him (PLAYTHROUGH-R1 problem 57: his blinks and
   * lunges carried Old Hush north out of the Cold Hearth's ring).
   */
  private lightPen(m: Mob, radius: number): Pen | null {
    if (m.cloakOn || !m.fireId) return null;
    const l = (m.light ??= { x: 0, z: 0, r: 0 });
    l.x = m.fireX; l.z = m.fireZ; l.r = radius - TUNING.lightEdge;
    return l;
  }

  private blink(m: Mob, dist: number, p: PlayerTarget): void {
    const base = Math.atan2(m.x - p.x, m.z - p.z);
    const arena = m.boss?.arena ?? 0;
    for (let tries = 0; tries < 6; tries++) {
      const side = this.env.rng() < 0.5 ? -1 : 1;
      const ang = base + side * (0.9 + this.env.rng() * 1.3);
      let tx = p.x + Math.sin(ang) * dist;
      let tz = p.z + Math.cos(ang) * dist;
      if (arena > 0) {
        const hx = tx - m.homeX, hz = tz - m.homeZ;
        const hd = Math.sqrt(hx * hx + hz * hz);
        if (hd > arena) {
          tx = m.homeX + (hx / hd) * arena;
          tz = m.homeZ + (hz / hd) * arena;
        }
      }
      const pen = m.pen, keep = pen ? pen.r - TUNING.lightBlink : 0;
      if (pen && keep > 0) {
        const lx = tx - pen.x, lz = tz - pen.z, ld = Math.sqrt(lx * lx + lz * lz);
        if (ld > keep) {
          tx = pen.x + (lx / ld) * keep;
          tz = pen.z + (lz / ld) * keep;
          // pulled in on top of the hero: another bearing
          if (Math.hypot(tx - p.x, tz - p.z) < 4) continue;
        }
      }
      let g = this.env.ground(tx, p.y + 3, tz);
      if (!Number.isFinite(g) || Math.abs(g - p.y) > 3) continue;
      // no floor there: off the Giant's colliders the ground answers the height it was asked from, so ask it twice
      if (Math.abs(this.env.ground(tx, p.y + 2, tz) - g) > 0.05) continue;
      if (pen) {
        // a hold's foe comes out of the air where the hero could walk to it, on the hold's floor (problem 48)
        const walk = floorWalk(this.env, p.x, p.y, p.z, tx, tz);
        if (walk === null) continue;
        g = walk;
      }
      const w = this.env.water(tx, tz);
      if (!m.flying && !m.prof.swim && w - g > TUNING.maxWade) continue;
      m.x = tx; m.z = tz;
      m.y = m.flying ? Math.max(g, Number.isFinite(w) ? w : -1e9) + m.prof.hover : g;
      m.yaw = Math.atan2(p.x - tx, p.z - tz);
      return;
    }
  }

  private doSnuff(m: Mob): void {
    if (!m.fireId) return;
    const id = m.fireId;
    if (!m.boss) {
      const dx = m.fireX - m.x, dz = m.fireZ - m.z;
      const lim = SNUFF_RANGE + m.radius + 1;
      if (dx * dx + dz * dz > lim * lim) return;
      // a boss that has not yet looked since the fire was lit looks now, so a fresh light holds from the first frame
      this.recloak(m.fireX, m.fireZ);
      // held, or already out (two keepers' snuffs landing on one frame count once)
      if (this.fireHold.has(id) || !this.hasFire(this.env.litFiresNear(m.fireX, m.fireY, m.fireZ, 2), id)) { m.fireId = null; m.fireScanT = 0; return; }
    }
    this.fireSnuffs.set(id, (this.fireSnuffs.get(id) ?? 0) + 1);
    this.env.snuffFire(id);
    m.fireId = null;
    m.fireScanT = 0;
    this.events.emit('fireSnuffedBy', { enemy: m, fire: id });
    if (!m.boss) this.recloak(m.fireX, m.fireZ);
  }

  /** A fire in a cloaked boss's ring went out or is about to: it looks again now, so every light counts (window, hold). */
  private recloak(x: number, z: number): void {
    for (const b of this.mobs) {
      const c = b.boss?.cloak;
      if (!c || b.state === 'dead') continue;
      const dx = x - b.homeX, dz = z - b.homeZ;
      if (dx * dx + dz * dz > c.radius * c.radius) continue;
      b.fireScanT = 0;
      this.scanFires(b, 0);
    }
  }

  private summonAdds(m: Mob, kind: EnemyId, count: number, level?: number): void {
    const lvl = Math.max(1, level ?? m.level - 1);
    // a cloaked boss keeps no more than `adds` of its little ones about at once, of every kind
    const cap = m.boss?.cloak?.adds;
    if (cap !== undefined) {
      let alive = 0;
      for (const o of this.mobs) if (o.summoned && o.group === m.group && o.state !== 'dead') alive++;
      count = Math.min(count, cap - alive);
    }
    for (let i = 0; i < count; i++) {
      const ang = this.env.rng() * TAU;
      const r = m.radius + 2 + this.env.rng() * 2.5;
      const pen = m.boss ? null : m.pen;
      const add = this.spawn({ kind, level: lvl, x: m.x + Math.sin(ang) * r, y: m.y, z: m.z + Math.cos(ang) * r, group: m.group, relentless: true, ...(pen ? { pen } : {}) }) as Mob;
      add.summoned = true;
      add.homeX = m.homeX; add.homeY = m.homeY; add.homeZ = m.homeZ;
      // a keeper picks its fire the moment it is up, not on its next look round
      if (add.prof.snuffs) add.fireScanT = 0;
    }
  }

  private fireShots(m: Mob, a: AttackSpec, p: PlayerTarget): void {
    const n = a.shape === 'volley' ? Math.max(1, a.count ?? 3) : 1;
    const spread = a.shape === 'volley' ? a.spread ?? 0.6 : 0;
    const speed = a.speed ?? 12;
    const g = a.gravity ?? 0;
    const sx = m.x + Math.sin(m.yaw) * m.radius, sy = m.y + m.height * 0.6, sz = m.z + Math.cos(m.yaw) * m.radius;
    const tx = p.x - sx, ty = p.y + p.height * 0.55 - sy, tz = p.z - sz;
    const hd = Math.sqrt(tx * tx + tz * tz) || 1;
    const T = hd / speed;
    const base = Math.atan2(tx, tz);
    const vyAim = ty / T + 0.5 * g * T;
    const full = spread >= TAU - 0.01;
    for (let i = 0; i < n; i++) {
      const off = n === 1 ? 0 : full ? (TAU * i) / n : spread * (i / (n - 1) - 0.5);
      const ang = base + off;
      const pr = this.allocProj();
      pr.kind = a.projectile ?? 'pebble';
      pr.friendly = false;
      pr.weapon = null;
      pr.x = sx; pr.y = sy; pr.z = sz;
      pr.vx = Math.sin(ang) * speed;
      pr.vz = Math.cos(ang) * speed;
      pr.vy = Math.min(speed, vyAim);
      pr.radius = PROJ_RADIUS[pr.kind];
      pr.g = g;
      pr.maxAge = Math.min(6, ((a.maxDist ?? 20) + 8) / speed + 1);
      pr.owner = m;
      pr.atk = a;
      pr.dmg = m.dmgBase * a.dmg;
      pr.serial = m.serial;
      pr.knock = a.knock ?? TUNING.defaultKnock;
      this.projs.push(pr);
      this.events.emit('projectileFired', { p: pr, from: m });
    }
  }

  private fireLobs(m: Mob, a: AttackSpec): void {
    const n = Math.max(1, a.count ?? 1);
    const speed = a.speed ?? 12;
    const g = a.gravity ?? TUNING.lobGravity;
    const sx = m.x + Math.sin(m.yaw) * m.radius, sy = m.y + m.height * 0.8, sz = m.z + Math.cos(m.yaw) * m.radius;
    for (let i = 0; i < n; i++) {
      let tx = m.aimX, tz = m.aimZ, ty = m.aimY;
      let mk = m.marker;
      if (i > 0) {
        const ang = this.env.rng() * TAU, r = (0.4 + 0.6 * this.env.rng()) * (a.spread ?? 3);
        tx += Math.sin(ang) * r;
        tz += Math.cos(ang) * r;
        ty = this.groundAt(tx, ty, tz, ty);
        mk = this.addMarker();
        mk.shape = 'circle';
        mk.x = tx; mk.y = ty; mk.z = tz;
        mk.radius = a.radius ?? 2;
        mk.t = 0.5;
        this.events.emit('markerShown', { m: mk });
      }
      const dx = tx - sx, dz = tz - sz;
      const hd = Math.sqrt(dx * dx + dz * dz);
      const T = Math.max(0.6, hd / speed);
      const pr = this.allocProj();
      pr.kind = a.projectile ?? 'rock';
      pr.friendly = false;
      pr.weapon = null;
      pr.x = sx; pr.y = sy; pr.z = sz;
      pr.vx = dx / T;
      pr.vz = dz / T;
      pr.vy = (ty - sy + 0.5 * g * T * T) / T;
      pr.radius = PROJ_RADIUS[pr.kind];
      pr.g = g;
      pr.maxAge = T + 2;
      pr.flightT = T;
      pr.owner = m;
      pr.atk = a;
      pr.dmg = m.dmgBase * a.dmg;
      pr.serial = m.serial;
      pr.splash = a.radius ?? 1.6;
      pr.linger = a.linger ?? 0;
      pr.knock = a.knock ?? TUNING.defaultKnock;
      pr.marker = mk;
      this.projs.push(pr);
      this.events.emit('projectileFired', { p: pr, from: m });
    }
    m.marker = null; // owned by the first lob now
  }

  // ---------------------------------------------------------------- hit tests against the player
  private vertOverlap(m: Mob, p: PlayerTarget, pad: number): boolean {
    return p.y < m.y + m.height + pad && p.y + p.height > m.y - pad;
  }

  private hitSwipe(m: Mob, a: AttackSpec, p: PlayerTarget): void {
    const dx = p.x - m.x, dz = p.z - m.z;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d > (a.range ?? 1.5) + m.radius + p.radius || !this.vertOverlap(m, p, 0.3)) return;
    if (d > 0.3) {
      const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw);
      const ang = Math.acos(clampN((dx * fx + dz * fz) / d, -1, 1));
      if (ang > (a.arc ?? 1.6) / 2 + Math.asin(Math.min(1, p.radius / d))) return;
    }
    const inv = d > 1e-4 ? 1 / d : 0;
    this.hurtFromAttack(m, a, p, dx * inv, dz * inv);
  }

  private hitCircle(m: Mob, a: AttackSpec, cx: number, cy: number, cz: number, r: number, p: PlayerTarget): void {
    if (a.dmg <= 0) return;
    const dx = p.x - cx, dz = p.z - cz;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d > r + p.radius || p.y > cy + 1.8 || p.y + p.height < cy - 1) return;
    const inv = d > 1e-4 ? 1 / d : 0;
    this.hurtFromAttack(m, a, p, d > 1e-4 ? dx * inv : Math.sin(m.yaw), d > 1e-4 ? dz * inv : Math.cos(m.yaw));
  }

  private hitBeam(m: Mob, a: AttackSpec, p: PlayerTarget): void {
    const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw);
    const len = (a.range ?? 8) + m.radius;
    const dx = p.x - m.x, dz = p.z - m.z;
    const t = clampN(dx * fx + dz * fz, 0, len);
    const cx = m.x + fx * t, cz = m.z + fz * t;
    const ex = p.x - cx, ez = p.z - cz;
    const w = (a.width ?? 0.6) + p.radius;
    if (ex * ex + ez * ez > w * w) return;
    if (Math.abs(p.y + p.height * 0.5 - (m.y + m.height * 0.5)) > 2 + m.height * 0.3) return;
    const d = Math.sqrt(dx * dx + dz * dz) || 1;
    this.hurtFromAttack(m, a, p, dx / d, dz / d);
  }

  private hurtFromAttack(m: Mob, a: AttackSpec, p: PlayerTarget, dirX: number, dirZ: number): void {
    if (m.resolved) return;
    m.resolved = true;
    if (this.hurt(m, a, m.dmgBase * a.dmg, p, dirX, dirZ, a.knock ?? TUNING.defaultKnock, m.serial, m.level)) m.landed = true;
  }

  /** Deals damage to the player, or records a dodge if they have i-frames. */
  private hurt(from: Mob, a: AttackSpec | null, base: number, p: PlayerTarget, dirX: number, dirZ: number, knock: number, serial: number, level: number): boolean {
    if (!p.alive || this.sim.isDead()) return false;
    if (p.invulnerable) {
      if (from.dodgedSerial !== serial) {
        from.dodgedSerial = serial;
        this.events.emit('playerDodged', { from });
      }
      return false;
    }
    const st = this.sim.stats() as { armour?: number; armor?: number };
    const armour = Math.max(0, st.armour ?? st.armor ?? 0);
    const amount = Math.max(1, Math.round((base * levelDiffMult(level, p.level) * 100) / (100 + armour)));
    const w = playerHitWeight(amount, this.sim.stats().maxHp, !!a?.marker);
    this.sim.damagePlayer(amount);
    if (a?.drain && from.state !== 'dead') from.hp = Math.min(from.maxHp, from.hp + amount * a.drain);
    this.events.emit('playerHit', {
      amount, from, attack: a, x: p.x, y: p.y + p.height * 0.5, z: p.z, knockX: dirX * knock, knockZ: dirZ * knock, strength: w.strength, pause: w.pause,
    });
    return true;
  }

  // ---------------------------------------------------------------- hazards (rings, clouds)
  private allocHazard(): Hazard {
    for (const h of this.hazards) if (!h.active) return h;
    const h = new Hazard();
    this.hazards.push(h);
    return h;
  }

  private addWave(m: Mob, a: AttackSpec, delay: number): void {
    const h = this.allocHazard();
    h.active = true;
    h.wave = true;
    h.owner = m;
    h.atk = a;
    h.x = m.x; h.y = m.y; h.z = m.z;
    h.r = 0;
    h.maxR = a.radius ?? 8;
    h.speed = a.wave ?? 7;
    h.delay = delay;
    h.age = 0;
    h.dmg = m.dmgBase * a.dmg;
    h.level = m.level;
    h.serial = m.serial;
    h.done = false;
    h.jumpable = !!a.jumpable;
    h.knock = a.knock ?? 4;
    h.marker = null;
  }

  private addCloud(m: Mob, a: AttackSpec, x: number, y: number, z: number): void {
    const h = this.allocHazard();
    h.active = true;
    h.wave = false;
    h.owner = m;
    h.atk = a;
    h.x = x; h.y = y; h.z = z;
    h.r = h.maxR = a.radius ?? 2;
    h.life = a.linger ?? 3;
    h.age = 0;
    h.tickT = 0.3;
    h.dmg = m.dmgBase * a.dmg;
    h.level = m.level;
    h.serial = this.serialSeq++;
    h.done = false;
    h.knock = 0;
    const mk = this.addMarker();
    mk.shape = 'circle';
    mk.kind = 'cloud';
    mk.x = x; mk.y = y; mk.z = z;
    mk.radius = h.r;
    mk.t = 0;
    h.marker = mk;
    this.events.emit('markerShown', { m: mk });
  }

  private endHazard(h: Hazard): void {
    if (h.marker) h.marker.alive = false;
    h.marker = null;
    h.active = false;
    h.owner = null;
    h.atk = null;
  }

  private updateHazards(dt: number, p: PlayerTarget): void {
    for (const h of this.hazards) {
      if (!h.active) continue;
      const owner = h.owner as Mob;
      if (h.wave) {
        if (h.delay > 0) {
          h.delay -= dt;
          if (h.delay > 0) continue;
        }
        if (!h.marker) {
          const mk = this.addMarker();
          mk.shape = 'ring';
          mk.kind = 'wave';
          mk.x = h.x; mk.y = h.y; mk.z = h.z;
          mk.width = TUNING.waveWidth;
          h.marker = mk;
          this.events.emit('markerShown', { m: mk });
        }
        h.age += dt;
        h.r = h.speed * h.age;
        const mk = h.marker;
        mk.radius = h.r;
        mk.t = sat(h.r / h.maxR);
        if (!h.done && p.alive) {
          const dx = p.x - h.x, dz = p.z - h.z;
          const d = Math.sqrt(dx * dx + dz * dz);
          if (Math.abs(d - h.r) < TUNING.waveWidth * 0.5 + p.radius && p.y < h.y + 1.6 && p.y + p.height > h.y - 1) {
            h.done = true;
            if (h.jumpable && p.airborne) {
              if (owner.dodgedSerial !== h.serial) {
                owner.dodgedSerial = h.serial;
                this.events.emit('playerDodged', { from: owner });
              }
            } else {
              const inv = d > 1e-4 ? 1 / d : 0;
              this.hurt(owner, h.atk, h.dmg, p, dx * inv, dz * inv, h.knock, h.serial, h.level);
            }
          }
        }
        if (h.r >= h.maxR) this.endHazard(h);
      } else {
        h.age += dt;
        if (h.marker) h.marker.t = sat(h.age / h.life);
        h.tickT -= dt;
        if (h.tickT <= 0) {
          h.tickT = TUNING.cloudTick;
          const dx = p.x - h.x, dz = p.z - h.z;
          if (p.alive && !p.invulnerable && dx * dx + dz * dz < (h.r + p.radius) * (h.r + p.radius) && p.y < h.y + 2.2 && p.y + p.height > h.y - 0.5) {
            this.hurt(owner, h.atk, h.dmg, p, 0, 0, 0, h.serial, h.level);
          }
        }
        if (h.age >= h.life) this.endHazard(h);
      }
    }
  }

  // ---------------------------------------------------------------- projectiles
  private allocProj(): ProjImpl {
    const p = this.projPool.pop() ?? new ProjImpl();
    p.uid = this.projUid++;
    p.alive = true;
    p.age = 0;
    p.owner = null;
    p.atk = null;
    p.dmg = 0;
    p.g = 0;
    p.splash = 0;
    p.pierce = 0;
    p.power = 1;
    p.skill = false;
    p.onFire = false;
    p.marker = null;
    p.flightT = 1;
    p.linger = 0;
    p.knock = 0;
    p.dodged = false;
    p.nHits = 0;
    p.serial = 0;
    return p;
  }

  private killProj(p: ProjImpl): void {
    p.alive = false;
    if (p.marker) {
      p.marker.alive = false;
      p.marker = null;
    }
  }

  private compactProjectiles(): void {
    const ps = this.projs;
    const limbo = this.projLimbo;
    for (let i = 0; i < limbo.length; i++) this.projPool.push(limbo[i]);
    limbo.length = 0;
    let j = 0;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      if (p.alive) ps[j++] = p;
      else {
        p.owner = null;
        p.atk = null;
        limbo.push(p);
      }
    }
    ps.length = j;
  }

  private projHit(p: ProjImpl, what: 'enemy' | 'player' | 'ground' | 'water'): void {
    this.events.emit('projectileHit', { p, x: p.x, y: p.y, z: p.z, what });
  }

  private updateProjectiles(dt: number, pl: PlayerTarget): void {
    const ps = this.projs;
    const n = ps.length;
    for (let i = 0; i < n; i++) {
      const p = ps[i];
      if (!p.alive) continue;
      const ox = p.x, oy = p.y, oz = p.z;
      p.vy -= p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.age += dt;
      if (p.marker) p.marker.t = 0.5 + 0.5 * sat(p.age / p.flightT);
      if (p.age > p.maxAge) {
        this.killProj(p);
        continue;
      }
      if (p.friendly) {
        if (this.projVsEnemies(p, pl)) continue;
      } else if (!p.splash) {
        // direct hit on the player capsule
        const cy = clampN(p.y, pl.y + pl.radius, pl.y + pl.height - pl.radius);
        const dx = p.x - pl.x, dy = p.y - cy, dz = p.z - pl.z;
        const r = p.radius + pl.radius;
        if (pl.alive && dx * dx + dy * dy + dz * dz < r * r) {
          const owner = p.owner as Mob;
          if (pl.invulnerable) {
            if (!p.dodged) {
              p.dodged = true;
              if (owner.dodgedSerial !== p.serial) {
                owner.dodgedSerial = p.serial;
                this.events.emit('playerDodged', { from: owner });
              }
            }
          } else {
            const hv = Math.sqrt(p.vx * p.vx + p.vz * p.vz) || 1;
            this.hurt(owner, p.atk, p.dmg, pl, p.vx / hv, p.vz / hv, p.knock, p.serial, owner.level);
            this.projHit(p, 'player');
            this.killProj(p);
            continue;
          }
        }
      }
      // world
      const g = this.env.ground(p.x, oy + 0.5, p.z);
      const w = this.env.water(p.x, p.z);
      let what: 'ground' | 'water' | null = null;
      if (Number.isFinite(w) && p.y <= w && (!Number.isFinite(g) || w >= g)) what = 'water';
      else if (Number.isFinite(g) && p.y <= g) what = 'ground';
      else if (p.age > 0.05 && this.env.blocked(ox, oy, oz, p.x, p.y, p.z)) what = 'ground';
      if (what) {
        if (what === 'ground' && Number.isFinite(g) && p.y < g) p.y = g;
        if (what === 'water') p.y = w;
        this.impact(p, pl, what);
      }
    }
  }

  private impact(p: ProjImpl, pl: PlayerTarget, what: 'ground' | 'water'): void {
    if (p.friendly) {
      if (p.splash > 0) this.splashEnemies(p, -1);
    } else if (p.splash > 0) {
      const owner = p.owner as Mob;
      const dx = pl.x - p.x, dz = pl.z - p.z;
      const r = p.splash + pl.radius;
      if (pl.alive && dx * dx + dz * dz < r * r && pl.y < p.y + 1.8 && pl.y + pl.height > p.y - 1) {
        const d = Math.sqrt(dx * dx + dz * dz);
        const inv = d > 1e-4 ? 1 / d : 0;
        this.hurt(owner, p.atk, p.dmg, pl, dx * inv, dz * inv, p.knock, p.serial, owner.level);
      }
      if (p.linger > 0 && p.atk && what === 'ground') this.addCloud(owner, p.atk, p.x, p.y, p.z);
    }
    this.projHit(p, what);
    this.killProj(p);
  }

  private hitBefore(p: ProjImpl, uid: number): boolean {
    for (let i = 0; i < p.nHits; i++) if (p.hitUids[i] === uid) return true;
    return false;
  }

  /** Returns true if the projectile is spent. */
  private projVsEnemies(p: ProjImpl, pl: PlayerTarget): boolean {
    void pl;
    for (const m of this.mobs) {
      if (m.state === 'dead' || m.hidden || m.removed || m.state === 'return') continue;
      const dx = p.x - m.x, dz = p.z - m.z;
      const r = m.radius + p.radius;
      if (dx * dx + dz * dz > r * r) continue;
      if (p.y < m.y - p.radius || p.y > m.y + m.height + p.radius) continue;
      if (this.hitBefore(p, m.uid)) continue;
      if (p.nHits < p.hitUids.length) p.hitUids[p.nHits++] = m.uid;
      this.projDamage(p, m);
      if (p.splash > 0) this.splashEnemies(p, m.uid);
      if (p.pierce > 0) {
        p.pierce--;
        continue;
      }
      this.projHit(p, 'enemy');
      this.killProj(p);
      return true;
    }
    return false;
  }

  private projDamage(p: ProjImpl, m: Mob): void {
    const w = p.weapon as WeaponId;
    const st = this.sim.stats();
    const ws = this.sim.weaponStats(w);
    const data = WEAPON_DATA[w];
    const r = rollHit({
      base: ws.hit, moveMult: p.power, rng: this.env.rng, critChance: st.critChance, critMult: st.critMult,
      onFire: p.onFire, fireBonus: st.fireBonus, attackerLevel: this.sim.level(), targetLevel: m.level,
    });
    const hv = Math.sqrt(p.vx * p.vx + p.vz * p.vz) || 1;
    // a full draw (the sling's hot coal, the bow's full draw) lands like a heavy
    const heavy = !p.skill && p.power >= data.heavy.mult * 0.98;
    const poise = p.skill ? data.skill.stagger : heavy ? data.heavy.stagger : data.light[0].stagger * p.power;
    this.applyDamage(m, r.amount, r.crit, w, p.onFire, heavy, p.skill, poise, heavy ? 3 : 1, p.vx / hv, p.vz / hv, true, p.x, p.y, p.z);
  }

  private splashEnemies(p: ProjImpl, skipUid: number): void {
    const r = p.splash;
    for (const m of this.mobs) {
      if (m.uid === skipUid || m.state === 'dead' || m.hidden || m.removed || m.state === 'return') continue;
      const dx = m.x - p.x, dz = m.z - p.z;
      const rr = r + m.radius;
      if (dx * dx + dz * dz > rr * rr) continue;
      if (p.y < m.y - r || p.y > m.y + m.height + r) continue;
      this.projDamage(p, m);
    }
  }

  // ---------------------------------------------------------------- damage to enemies
  private applyDamage(
    m: Mob, amount: number, crit: boolean, weapon: WeaponId, onFire: boolean, heavy: boolean, skill: boolean,
    poiseDmg: number, knock: number, dirX: number, dirZ: number, ranged: boolean, hx: number, hy: number, hz: number,
  ): Hit {
    let through = this.guardMult(m);
    // a hard hide or a blade on guard turns light blows (and most of their weight) until the foe is open
    const turned = m.prof.hide !== undefined && !m.boss && !heavy && !skill && !this.isOpen(m);
    // quick snips glance off a hide more than a slower blow: the cross cut is their answer (weapons.test.ts)
    if (turned) through *= (m.prof.hide as number) * (WEAPON_DATA[weapon]?.speed === 'fast' ? TUNING.fastGlance : 1);
    // a fast blade cut on and on into a foe that is not open dulls: its speed is for openings, not for mashing (NEXT.md billhooks)
    if (WEAPON_DATA[weapon]?.speed === 'fast' && !heavy && !skill && !ranged) {
      m.snips = !this.isOpen(m) && this.time - m.snipT < TUNING.snipGap ? m.snips + 1 : 0;
      m.snipT = this.time;
      if (m.snips >= TUNING.snipFree) through *= Math.max(TUNING.snipFloor, 1 - TUNING.snipDull * (m.snips - TUNING.snipFree + 1));
    }
    const mult = through * this.bonusMult(m, onFire);
    let dmg = Math.max(1, Math.round(amount * mult));
    const pendingPhase = m.boss !== null && m.phase < m.boss.phases.length;
    if (pendingPhase && dmg >= m.hp) dmg = Math.max(0, m.hp - 1);
    m.hp -= dmg;
    m.sinceHit = 0;
    m.hitX = dirX; m.hitZ = dirZ;
    m.lastWeapon = weapon;
    m.lastOnFire = onFire;
    if (onFire) {
      m.burnDps = Math.max(m.burning > 0 ? m.burnDps : 0, amount * TUNING.burnFrac);
      m.burning = TUNING.burnSeconds;
    }
    // poise and knockback (not through armoured moves)
    const atk = m.attack as AttackSpec | null;
    const armoredNow = (m.state === 'windup' || m.state === 'attack') && !!atk?.armored;
    let staggered = false;
    if (!armoredNow && m.state !== 'special' && m.state !== 'spawn' && m.hp > 0) {
      m.poise -= poiseDmg * (m.exposedT > 0 ? 2 : 1) * (turned ? (m.prof.hide as number) : 1);
      if (m.poise <= 0 && m.state !== 'stagger') {
        staggered = true;
        // a guard broken by a heavy or a skill is left wide open; a flinch from light blows is not
        this.stagger(m, TUNING.stagger[m.tier], heavy || skill);
      }
      if (knock > 0) {
        const k = knock * TUNING.knockTier[m.tier];
        m.kx = clampN(m.kx + dirX * k, -TUNING.knockMax, TUNING.knockMax);
        m.kz = clampN(m.kz + dirZ * k, -TUNING.knockMax, TUNING.knockMax);
      }
    }
    // a blade on guard cuts back at the blow it turned
    if (turned && m.prof.riposte && m.hp > 0 && m.aggro && (m.state === 'chase' || m.state === 'strafe') && !m.plan && !this.tooSoon(m)) {
      const i = this.attackIndex(m, m.prof.riposte);
      if (i >= 0 && m.cd[i] <= 0) {
        const p = this.lastPlayer;
        if (p) this.startAttack(m, m.attacks[i], p);
      }
    }
    // a hit pulls snuffers off their fire, wakes sleepers, starts fights
    if (m.prof.snuffs && !m.boss) {
      if (m.state === 'windup' && atk?.shape === 'snuff') {
        // caught in the act (the Snuffer Hunt counts these)
        if (m.fireId) this.bus.emit('snuffStopped', { kind: m.kind, fire: m.fireId });
        this.cancelToChase(m);
      }
      m.pulledT = TUNING.pulledTime;
    }
    if (!m.aggro && m.hp > 0 && m.state !== 'spawn') {
      m.aggro = true;
      if (m.state === 'idle' || m.state === 'wander' || m.state === 'chase') {
        this.setState(m, 'chase');
        m.nextAttack = 0.4;
        this.events.emit('noticed', { enemy: m });
        if (m.boss) this.events.emit('bark', { enemy: m, text: m.boss.barks.aggro });
        // the pack comes too
        for (const o of this.mobs) {
          if (o === m || o.aggro || o.group !== m.group || o.state === 'dead' || o.state === 'spawn' || o.state === 'return') continue;
          const ox = o.x - m.x, oz = o.z - m.z;
          if (ox * ox + oz * oz < TUNING.packAlert * TUNING.packAlert) {
            o.aggro = true;
            this.setState(o, 'alert');
            o.nextAttack = 0.5 + this.env.rng();
            this.events.emit('noticed', { enemy: o });
          }
        }
      }
    }
    const killed = m.hp <= 0;
    const hit: Hit = { enemy: m, amount: dmg, crit, killed, staggered, x: hx, y: hy, z: hz };
    const w = enemyHitWeight({ killed, staggered, heavy, skill, ranged, through, tier: m.tier });
    this.events.emit('enemyHit', { hit, weapon, heavy, skill, onFire, dirX, dirZ, ranged, strength: w.strength, pause: w.pause });
    if (killed) this.kill(m, weapon, onFire, dirX, dirZ);
    else if (m.boss) this.checkPhases(m);
    return hit;
  }

  private cancelToChase(m: Mob): void {
    this.cancelAttack(m);
    this.setState(m, 'chase');
    m.nextAttack = 0.5;
  }

  /** The share of a blow that gets through what guards it right now (rising, a phase beat, rolling armour, a cloak). */
  private guardMult(m: Mob): number {
    let mult = 1;
    if (m.state === 'spawn') mult *= TUNING.spawnDamage;
    else if (m.state === 'special') mult *= TUNING.specialDamage;
    else if (m.state === 'attack' && m.attack && (m.attack as AttackSpec).guard !== undefined) mult *= (m.attack as AttackSpec).guard as number;
    if (m.cloakOn && m.boss?.cloak) mult *= m.boss.cloak.mult;
    return mult;
  }

  /** What opens a foe up or bites deeper: exposed, fire (and cold on mist). */
  private bonusMult(m: Mob, onFire: boolean): number {
    let mult = 1;
    if (m.exposedT > 0) mult *= TUNING.exposedMult;
    if (onFire) mult *= m.fireMult;
    // mist parts round cold iron
    else if (m.prof.mist && !m.boss) mult *= m.prof.cold ?? MIST_COLD_MULT;
    return mult;
  }

  /** Open to a full blow: exposed (a broken guard, a dizzy spell) or still recovering from its own attack. */
  private isOpen(m: Mob): boolean {
    return m.exposedT > 0 || m.state === 'recover';
  }

  private burn(m: Mob, dt: number): void {
    const t = Math.min(dt, m.burning);
    m.burning -= dt;
    m.burnAcc += m.burnDps * t;
    m.burnTickT -= dt;
    if (m.burning <= 0) m.burning = 0;
    if (m.burnTickT > 0 && m.burning > 0) return;
    m.burnTickT = TUNING.burnTick;
    let mult = 1;
    if (m.cloakOn && m.boss?.cloak) mult *= m.boss.cloak.mult;
    if (m.state === 'special') mult *= TUNING.specialDamage;
    mult *= m.fireMult;
    let dmg = Math.floor(m.burnAcc * mult);
    if (dmg < 1) {
      if (m.burning <= 0) m.burnAcc = 0;
      return;
    }
    m.burnAcc -= dmg / mult;
    if (m.burning <= 0) m.burnAcc = 0;
    if (m.boss && m.phase < m.boss.phases.length && dmg >= m.hp) dmg = Math.max(0, m.hp - 1);
    if (dmg <= 0) return;
    m.hp -= dmg;
    const h = this.burnHit;
    h.enemy = m;
    h.amount = dmg;
    h.crit = false;
    h.killed = m.hp <= 0;
    h.staggered = false;
    h.x = m.x; h.y = m.y + m.height * 0.6; h.z = m.z;
    this.burnEvt.weapon = m.lastWeapon;
    this.burnEvt.strength = h.killed ? 'kill' : 'light';
    this.burnEvt.pause = h.killed ? PAUSE_MS.kill[m.tier] : 0;
    this.events.emit('enemyHit', this.burnEvt);
    if (m.hp <= 0) this.kill(m, m.lastWeapon, true, m.hitX, m.hitZ);
    else if (m.boss) this.checkPhases(m);
  }

  private checkPhases(m: Mob): void {
    const boss = m.boss as BossDef;
    let entered: BossPhase | null = null;
    while (m.phase < boss.phases.length && m.hp / m.maxHp <= boss.phases[m.phase].at) {
      entered = boss.phases[m.phase];
      m.phase++;
      this.events.emit('phase', { enemy: m, phase: m.phase });
      this.events.emit('bark', { enemy: m, text: entered.bark });
      if (entered.haste) m.haste = entered.haste;
      if (entered.snuffAll) {
        const fires = this.env.litFiresNear(m.homeX, m.homeY, m.homeZ, boss.cloak?.radius ?? 30);
        for (const f of fires) {
          this.env.snuffFire(f.id);
          this.events.emit('fireSnuffedBy', { enemy: m, fire: f.id });
        }
        m.fireScanT = 0;
      }
      if (entered.summon) this.summonAdds(m, entered.summon.kind, entered.summon.count, entered.summon.level);
    }
    if (entered) {
      this.cancelAttack(m);
      this.setState(m, 'special');
      m.poise = m.maxPoise;
      m.kx = m.kz = 0;
    }
  }

  private kill(m: Mob, weapon: WeaponId, onFire: boolean, dirX: number, dirZ: number): void {
    this.cancelAttack(m);
    m.hp = 0;
    m.burning = 0;
    m.hidden = false;
    m.shielded = false;
    m.exposed = false;
    m.exposedT = 0;
    this.setState(m, 'dead');
    m.deadT = 0;
    m.kx = m.kz = 0;
    if (m.campSlot) {
      const camp = this.campOf(m.campSlot);
      m.campSlot.timer = camp ? camp.respawn : Infinity;
    }
    this.events.emit('enemyDied', { enemy: m, weapon, dirX, dirZ });
    if (m.boss) this.events.emit('bark', { enemy: m, text: m.boss.barks.death });
    this.bus.emit('enemyKilled', {
      kind: m.kind, level: m.level, tier: m.tier, ...(m.elite ? { elite: m.elite } : {}),
      zone: this.env.zone(m.x, m.y, m.z), weapon, onFire,
    });
    if (this.groupAlive(m.group) === 0) this.events.emit('groupCleared', { group: m.group });
  }

  // ---------------------------------------------------------------- movement
  private separate(p: PlayerTarget): void {
    const mobs = this.mobs;
    const n = mobs.length;
    for (let i = 0; i < n; i++) {
      const a = mobs[i];
      if (!this.pushable(a)) continue;
      for (let j = i + 1; j < n; j++) {
        const b = mobs[j];
        if (a.flying !== b.flying || !this.pushable(b)) continue;
        const dx = b.x - a.x, dz = b.z - a.z;
        const min = a.radius + b.radius + 0.3;
        const d2 = dx * dx + dz * dz;
        if (d2 >= min * min) continue;
        let d = Math.sqrt(d2);
        let nx: number, nz: number;
        if (d < 1e-4) {
          const ang = ((a.uid * 7 + b.uid * 13) % 360) * (Math.PI / 180);
          nx = Math.sin(ang); nz = Math.cos(ang);
          d = 0;
        } else {
          nx = dx / d; nz = dz / d;
        }
        const push = ((min - d) / min) * 4;
        const wa = b.radius / (a.radius + b.radius), wb = 1 - wa;
        a.dvx -= nx * push * wa; a.dvz -= nz * push * wa;
        b.dvx += nx * push * wb; b.dvz += nz * push * wb;
      }
      // keep out of the player's capsule
      if (!a.flying && p.alive) {
        const dx = a.x - p.x, dz = a.z - p.z;
        const min = a.radius + p.radius;
        const d2 = dx * dx + dz * dz;
        if (d2 < min * min) {
          const d = Math.sqrt(d2);
          const push = ((min - d) / min) * 5;
          if (d > 1e-4) {
            a.dvx += (dx / d) * push;
            a.dvz += (dz / d) * push;
          } else {
            a.dvx -= Math.sin(a.yaw) * push;
            a.dvz -= Math.cos(a.yaw) * push;
          }
        }
      }
    }
  }

  private pushable(m: Mob): boolean {
    if (m.state === 'dead' || m.hidden || m.state === 'spawn') return false;
    if (m.state === 'attack' && m.attack && (m.attack.shape === 'lunge' || (m.attack as AttackSpec).leap)) return false;
    return true;
  }

  private integrate(m: Mob, dt: number): void {
    if (m.state === 'dead' || m.removed) {
      m.speed = 0;
      m.vx = m.vy = m.vz = 0;
      return;
    }
    const scripted = m.state === 'attack' && m.attack && (m.attack.shape === 'lunge' || (m.attack as AttackSpec).leap);
    if (!scripted && !(m.state === 'windup' && (m.attack as AttackSpec | null)?.burrow)) {
      const armoredNow = (m.state === 'windup' || m.state === 'attack') && !!(m.attack as AttackSpec | null)?.armored;
      const vx = m.dvx + (armoredNow ? 0 : m.kx);
      const vz = m.dvz + (armoredNow ? 0 : m.kz);
      if (vx !== 0 || vz !== 0) this.moveMob(m, vx * dt, vz * dt);
      if (m.flying && m.pen) this.keepIn(m, m.pen);
      if (m.flying && m.state !== 'spawn') {
        const g = this.env.ground(m.x, m.y + 0.5, m.z);
        const w = this.env.water(m.x, m.z);
        const base = Math.max(Number.isFinite(g) ? g : m.y - m.prof.hover, Number.isFinite(w) ? w : -1e9);
        const a = m.state === 'recover' ? (m.attack as AttackSpec | null) : null;
        const target = base + (a ? a.settle ?? (this.driftsIn(m, a) ? Math.min(m.prof.hover, TUNING.flyerSettle) : m.prof.hover) : m.prof.hover);
        m.y += (target - m.y) * (1 - Math.exp(-3 * dt));
      }
    }
    // no foe sets foot in the safe place: whatever moved it there this frame (a step, a shove, a leap, a dive) it stops at the edge
    if (!m.pen && this.env.safe?.(m.x, m.y, m.z) && !this.env.safe(m.prevX, m.prevY, m.prevZ)) {
      m.x = m.prevX; m.z = m.prevZ;
      m.y = m.flying ? m.prevY : this.groundAt(m.x, m.prevY, m.z, m.prevY);
      m.kx = 0; m.kz = 0;
    }
    const decay = Math.exp(-TUNING.knockDecay * dt);
    m.kx *= decay;
    m.kz *= decay;
    if (Math.abs(m.kx) < 0.01) m.kx = 0;
    if (Math.abs(m.kz) < 0.01) m.kz = 0;
    m.vx = (m.x - m.prevX) / dt;
    m.vy = (m.y - m.prevY) / dt;
    m.vz = (m.z - m.prevZ) / dt;
    m.speed = Math.sqrt(m.vx * m.vx + m.vz * m.vz);
  }

  private moveMob(m: Mob, mx: number, mz: number): boolean {
    if (m.flying) {
      m.x += mx;
      m.z += mz;
      return true;
    }
    const nx = m.x + mx, nz = m.z + mz;
    if (this.canStand(m, nx, nz)) {
      m.x = nx; m.z = nz; m.y = this.gy;
      return true;
    }
    if (mx !== 0 && this.canStand(m, nx, m.z)) {
      m.x = nx; m.y = this.gy;
      return false;
    }
    if (mz !== 0 && this.canStand(m, m.x, nz)) {
      m.z = nz; m.y = this.gy;
      return false;
    }
    return false;
  }

  /** A flyer that has drifted past its pen's edge is set back on it. */
  private keepIn(m: Mob, pen: Pen): void {
    const dx = m.x - pen.x, dz = m.z - pen.z, d = Math.sqrt(dx * dx + dz * dz);
    if (d <= pen.r) return;
    m.x = pen.x + (dx / d) * pen.r;
    m.z = pen.z + (dz / d) * pen.r;
  }

  /** Can a ground mob step to (x,z)? Sets this.gy to the ground height there. */
  private canStand(m: Mob, x: number, z: number): boolean {
    const pen = m.pen;
    if (pen) {
      // no step out past a hold's ring (a step back in from outside it is fine)
      const nd = (x - pen.x) ** 2 + (z - pen.z) ** 2;
      if (nd > pen.r * pen.r && nd > (m.x - pen.x) ** 2 + (m.z - pen.z) ** 2) return false;
    }
    const g = this.env.ground(x, m.y + 1.5, z);
    if (!Number.isFinite(g)) return false;
    const sx = x - m.x, sz = z - m.z;
    const step = Math.sqrt(sx * sx + sz * sz);
    const dy = g - m.y;
    if (dy > 0.03 + step * TUNING.maxSlopeTan) return false;
    if (dy < -8) return false;
    // a hold's foes keep to its floor: no dropping off a ledge out of the hero's reach
    if (pen && -dy > 0.03 + step * TUNING.maxSlopeTan) return false;
    if (!m.prof.swim) {
      const w = this.env.water(x, z);
      if (w - g > TUNING.maxWade) return false;
    }
    this.gy = g;
    return true;
  }

  private groundAt(x: number, y: number, z: number, fallback: number): number {
    const g = this.env.ground(x, y + 1.5, z);
    return Number.isFinite(g) ? g : fallback;
  }

  // ---------------------------------------------------------------- camps
  private campTick(dt: number, p: PlayerTarget): void {
    if (!this.camps.length) return;
    for (const c of this.camps) for (const s of c.slots) if (s.timer > 0) s.timer -= dt;
    this.campAcc += dt;
    if (this.campAcc < TUNING.campCheckEvery) return;
    this.campAcc = 0;
    const wake2 = TUNING.wakeDist * TUNING.wakeDist;
    const sleep2 = TUNING.sleepDist * TUNING.sleepDist;
    for (const c of this.camps) {
      const dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (c.awake && d2 > sleep2) {
        c.awake = false;
        for (const s of c.slots) {
          if (s.mob) this.removeMob(s.mob);
          s.mob = null;
          s.deferred = false;
        }
      } else if (!c.awake && d2 < wake2) {
        c.awake = true;
        for (const s of c.slots) if (!s.mob) s.deferred = true;
        this.fillCamp(c, p);
      } else if (c.awake) this.fillCamp(c, p);
    }
  }

  private fillCamp(c: CampState, p: PlayerTarget): void {
    for (const s of c.slots) {
      if (s.mob || s.timer > 0) continue;
      const minD = s.deferred ? TUNING.popMinDist : TUNING.respawnMinDist;
      for (let tries = 0; tries < 4; tries++) {
        const a = this.env.rng() * TAU, r = Math.sqrt(this.env.rng()) * c.radius;
        const x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r;
        const dx = x - p.x, dy = c.y - p.y, dz = z - p.z;
        if (dx * dx + dy * dy + dz * dz < minD * minD) continue;
        const m = (c.elite
          ? this.spawn({ elite: c.elite, x, y: c.y, z, group: c.id })
          : this.spawn({
            // a rare's hideout (`<zone>_rare_<kind>_<n>`) always holds the rare; any camp may turn one up by chance
            kind: c.kind as EnemyId, level: c.level, tier: c.id.includes('_rare_') || this.env.rng() < TUNING.rareChance ? 'rare' : 'normal', x, y: c.y, z, group: c.id,
          })) as Mob;
        m.campSlot = s;
        m.wanderR = Math.max(2, c.radius * 0.6);
        s.mob = m;
        s.deferred = false;
        break;
      }
    }
  }

  private campOf(slot: CampSlot): CampState | null {
    for (const c of this.camps) if (c.slots.includes(slot)) return c;
    return null;
  }

  // ---------------------------------------------------------------- bookkeeping
  /** Unlink a mob from tokens, markers and its camp slot. */
  private detach(m: Mob): void {
    this.cancelAttack(m);
    m.removed = true;
    if (m.campSlot && m.campSlot.mob === m) m.campSlot.mob = null;
    m.campSlot = null;
  }

  /** Remove right away (despawn, sleep, reset). Emits 'removed'. */
  private removeMob(m: Mob): void {
    const i = this.mobs.indexOf(m);
    if (i < 0) return;
    for (let k = i; k < this.mobs.length - 1; k++) this.mobs[k] = this.mobs[k + 1];
    this.mobs.length--;
    this.detach(m);
    this.events.emit('removed', { enemy: m });
  }

  private addMarker(): MarkerImpl {
    const mk = this.markPool.pop() ?? new MarkerImpl();
    mk.uid = this.markUid++;
    mk.alive = true;
    mk.t = 0;
    mk.kind = 'telegraph';
    mk.yaw = 0;
    mk.width = 0;
    this.marks.push(mk);
    return mk;
  }

  private compactMarkers(): void {
    const ms = this.marks;
    const limbo = this.markLimbo;
    for (let i = 0; i < limbo.length; i++) this.markPool.push(limbo[i]);
    limbo.length = 0;
    let j = 0;
    for (let i = 0; i < ms.length; i++) {
      const mk = ms[i];
      if (mk.alive) ms[j++] = mk;
      else limbo.push(mk);
    }
    ms.length = j;
  }
}
