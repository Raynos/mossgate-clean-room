// Headless heroes for combat tests: a masher and a player who answers each
// foe the way it asks. Not used by the game. The hero's timings mirror
// src/game/player.ts (swing lengths, the strike moment, cancel point, roll and
// its i-frames, the hurt flinch, the grace after a hit, the sling's draw); keep
// them in step if that file changes.
import type { EnemyId, WeaponId } from '../../data/roster';
import { SWING_SECONDS, WEAPON_DATA, type MoveDef } from '../../sim/data/weapons';
import { mulberry32 } from '../../sim/rng';
import { enemyStats, levelDiffMult } from '../../sim/rules';
import { strikePoise } from './poise';
import { KINDS, type AttackSpec } from './kinds';
import { makeRig, type Rig } from './testing';
import type { Enemy } from './types';

/** player.ts and art/human.ts, copied so tests need no three.js */
export const HERO = {
  run: 5.7,
  radius: 0.34,
  height: 1.5,
  /** clip fraction where a swing lands */
  strike: 0.4,
  /** clip fraction after which a swing can be cancelled into the next */
  cancel: 0.56,
  roll: 0.5,
  rollCd: 0.72,
  iframes: [0.03, 0.4] as const,
  /** grace after a hit */
  safe: 0.45,
  hurtLight: 0.24,
  hurtHeavy: 0.42,
  reach: 2.2,
  draw: 0.4,
};

const TAU = Math.PI * 2;

export interface BotOpts {
  /** 'masher' holds the light attack on the nearest foe and nothing else; 'answer' plays each foe the way it asks */
  policy: 'masher' | 'answer';
  melee?: WeaponId;
  /** the answer bot's ranged weapon (null: none) */
  ranged?: WeaponId | null;
  /** carries a lit flame on the weapon all fight */
  flame?: boolean;
  /** seconds from a wind-up starting to the earliest roll */
  reaction?: number;
  /** misses one dodge in this many (0: never) */
  missOneIn?: number;
  /** uses the charged heavy and the skill (answer bot; default true) */
  heavies?: boolean;
  seed?: number;
  /** the weapon's flame burns out after this many seconds and must be taken again at a lit fire (default: never) */
  flameSeconds?: number;
  /** a fire the answer bot keeps lit (Old Hush's hearth): it lights it when it is out and stops what comes for it */
  hearth?: string;
  /** only fight this group (one camp), the way a player picks a fight */
  group?: string;
  /** food in the pack, as shares of max health; eaten below 45% health when nothing is about to land */
  food?: number[];
}

interface Threat {
  /** seconds until it lands */
  t: number;
  /** where it comes from */
  x: number; z: number;
  e: Enemy | null;
  /** a lunge or a beam: a lane you can step out of */
  lane: boolean;
  /** a travelling ring: roll in through it, toward where it came from */
  ring?: boolean;
  fx: number; fz: number;
}

type Act = 'free' | 'light' | 'heavy' | 'skill' | 'roll' | 'hurt' | 'busy';

interface Swing {
  kind: 'light' | 'heavy' | 'skill';
  move: MoveDef;
  t: number;
  dur: number;
  at: number[];
  done: number;
  hold: boolean;
  charge: number;
  range: number;
  arc: number;
  lunge: number;
  ring: boolean;
}


/** A hero on the fake world's flat ground, driven by a policy. Call step() before world.update(). */
export class HeroBot {
  x = 0; z = 0; yaw = 0;
  vx = 0; vz = 0;
  act: Act = 'free';
  actT = 0;
  swing: Swing | null = null;
  combo = 0;
  comboT = 9;
  rollCd = 0;
  rollT = 0;
  rollX = 0; rollZ = 0;
  safeT = 0;
  hurtT = 0;
  skillCd = 0;
  drawn: 'melee' | 'ranged' = 'melee';
  drawT = 9;
  shotCd = 0;
  shotCount = 0;
  pressT = -1;
  now = 0;
  busyT = 0;
  busyCb: (() => void) | null = null;
  /** a point the policy wants to stand at instead of chasing (set by scripts like the hearth) */
  goal: { x: number; z: number } | null = null;
  private live: Threat[] = [];
  private decided = new Map<string, boolean>();
  readonly stats = { hitsTaken: 0, dodged: 0, rolled: 0, missed: 0, swings: 0, heavies: 0, skills: 0, shots: 0 };
  readonly melee: WeaponId;
  readonly ranged: WeaponId | null;
  readonly flame: boolean;
  readonly reaction: number;
  readonly missOneIn: number;
  readonly heavies: boolean;
  private rng: () => number;
  private offs: (() => void)[] = [];

  constructor(readonly r: Rig, readonly o: BotOpts) {
    this.melee = o.melee ?? 'staff';
    this.ranged = o.policy === 'answer' ? o.ranged ?? null : null;
    this.flame = o.policy === 'answer' && !!o.flame;
    this.reaction = o.reaction ?? 0.25;
    this.missOneIn = o.missOneIn ?? 5;
    this.heavies = o.heavies ?? true;
    this.rng = mulberry32((o.seed ?? 1) * 977 + 5);
    if (o.flameSeconds !== undefined) this.flameLeft = o.flameSeconds;
    this.food = [...(o.food ?? [])].sort((a, b) => a - b);
    this.x = r.player.x;
    this.z = r.player.z;
    r.player.radius = HERO.radius;
    r.player.height = HERO.height;
    const ev = r.world.events;
    this.offs.push(ev.on('playerHit', (h) => this.onHurt(h.strength === 'heavy', h.knockX, h.knockZ)));
    this.offs.push(ev.on('playerDodged', () => void this.stats.dodged++));
  }

  dispose(): void {
    for (const off of this.offs) off();
    this.offs = [];
  }

  get onFire(): boolean {
    return this.flame && this.flameLeft > 0;
  }

  /** seconds of flame left on the weapon */
  flameLeft = Infinity;
  /** lit the hearth, took a flame, ate */
  readonly chores = { lit: 0, took: 0, ate: 0 };
  private food: number[] = [];

  private onHurt(heavy: boolean, kx: number, kz: number): void {
    this.stats.hitsTaken++;
    this.vx += kx;
    this.vz += kz;
    if ((heavy || this.act === 'free') && this.swing?.kind !== 'skill' && this.act !== 'busy') {
      this.swing = null;
      this.act = 'hurt';
      this.hurtT = heavy ? HERO.hurtHeavy : HERO.hurtLight;
    }
    this.safeT = HERO.safe;
    this.pressT = -1;
  }

  // ---------------------------------------------------------------- dodging
  /**
   * When an attack in progress lands on the hero (seconds from now), or null
   * when it will not reach them. `left` is what remains of its wind-up.
   */
  private landsIn(e: Enemy, a: AttackSpec, left: number): number | null {
    const dx = this.x - e.x, dz = this.z - e.z;
    const d = Math.hypot(dx, dz);
    const edge = d - e.radius - HERO.radius;
    const winding = e.state === 'windup';
    const leap = a.leap ? (winding ? a.active : a.active * (1 - e.attackT)) : 0;
    switch (a.shape) {
      case 'swipe':
        return winding && edge <= (a.range ?? 1.5) + 0.8 ? left : null;
      case 'nova':
        // a travelling ring is coming from the moment its wind-up ends until it shows on the ground
        if (a.wave) {
          if (edge > (a.radius ?? 8) || (!winding && e.state !== 'attack')) return null;
          const out = winding ? 0 : e.attackT * a.active; // how far the first ring has run
          const t = left + d / a.wave - out;
          return t > -0.1 ? Math.max(0, t) : null;
        }
        return winding && edge <= (a.radius ?? 2) + 0.6 ? left : null;
      case 'slam': {
        if (!winding && !a.leap) return null;
        const ad = Math.hypot(this.x - e.aimX, this.z - e.aimZ);
        return ad <= (a.radius ?? 2) + HERO.radius + 0.6 ? left + leap : null;
      }
      case 'lunge': {
        const fx = Math.sin(e.yaw), fz = Math.cos(e.yaw);
        const along = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
        const reach = e.radius + (a.width ?? 0.6) + HERO.radius;
        if (along < -1 || side > reach + 0.5 || along > (a.range ?? 4) + reach + (winding ? 2 : 0)) return null;
        if (!winding && (e as unknown as { resolved: boolean }).resolved) return null;
        const sp = (a.range ?? 4) / Math.max(0.05, a.active);
        return left + Math.max(0, along - reach) / sp;
      }
      case 'beam': {
        if (!winding) return null;
        const fx = Math.sin(e.yaw), fz = Math.cos(e.yaw);
        const along = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
        return along > -1 && along < (a.range ?? 8) + e.radius + 1 && side < (a.width ?? 0.6) + HERO.radius + 0.6 ? left : null;
      }
      case 'shot':
      case 'volley':
        return winding ? left + d / (a.speed ?? 12) : null;
      case 'lob':
        return winding ? left + Math.max(0.6, d / (a.speed ?? 12)) : null;
      default:
        return null;
    }
  }

  /** Decides once per attack whether this is one of the dodges a person misses. */
  private willDodge(key: string): boolean {
    let v = this.decided.get(key);
    if (v === undefined) {
      v = !(this.missOneIn > 0 && this.rng() < 1 / this.missOneIn);
      if (!v) this.stats.missed++;
      this.decided.set(key, v);
    }
    return v;
  }

  /** Every blow on its way to the hero that a person would have seen by now: seconds until it lands, and where from. */
  private threats(): Threat[] {
    const out: Threat[] = [];
    for (const e of this.r.world.enemies) {
      if (e.state !== 'windup' && e.state !== 'attack') continue;
      const a = e.attack as AttackSpec | null;
      if (!a || a.dmg <= 0) continue;
      const since = e.state === 'windup' ? e.attackT * a.windup : a.windup + e.attackT * a.active;
      if (since < this.reaction) continue;
      const left = e.state === 'windup' ? a.windup * (1 - e.attackT) : 0;
      const t = this.landsIn(e, a, left);
      if (t === null) continue;
      const key = `s${(e as unknown as { serial: number }).serial}`;
      const lane = a.shape === 'lunge' || a.shape === 'beam';
      if (this.willDodge(key)) out.push({ t, x: e.x, z: e.z, e, lane, ring: a.shape === 'nova' && !!a.wave, fx: Math.sin(e.yaw), fz: Math.cos(e.yaw) });
    }
    // things in the air
    for (const p of this.r.world.projectiles) {
      if (p.friendly || !p.alive) continue;
      const q = p as unknown as { g: number; splash: number; serial: number };
      const key = `s${q.serial}`;
      let t: number;
      if (q.splash > 0) {
        // a lob: where and when it comes down
        const g = q.g || 14;
        const tl = (p.vy + Math.sqrt(Math.max(0, p.vy * p.vy + 2 * g * Math.max(0, p.y)))) / g;
        const lx = p.x + p.vx * tl, lz = p.z + p.vz * tl;
        if (Math.hypot(lx - this.x, lz - this.z) > q.splash + HERO.radius + 0.4) continue;
        t = tl;
      } else {
        const vv = p.vx * p.vx + p.vz * p.vz;
        if (vv < 1) continue;
        const rx = this.x - p.x, rz = this.z - p.z;
        t = (rx * p.vx + rz * p.vz) / vv;
        if (t < 0) continue;
        const cx = p.x + p.vx * t - this.x, cz = p.z + p.vz * t - this.z;
        if (Math.hypot(cx, cz) > HERO.radius + p.radius + 0.35) continue;
      }
      if (this.willDodge(key)) out.push({ t, x: p.x, z: p.z, e: null, lane: false, fx: 0, fz: 0 });
    }
    // travelling rings
    for (const m of this.r.world.markers) {
      if (!m.alive || m.kind !== 'wave') continue;
      const d = Math.hypot(this.x - m.x, this.z - m.z);
      if (d < m.radius - 0.5 || d > 22) continue;
      if (this.willDodge(`w${m.uid}`)) out.push({ t: Math.max(0, d - m.radius - 0.6) / 7, x: m.x, z: m.z, e: null, lane: false, ring: true, fx: 0, fz: 0 });
    }
    return out;
  }

  /** Seconds until the hero will want to roll (Infinity when nothing is coming). */
  private nextRoll(): number {
    let best = Infinity;
    for (const th of this.live) best = Math.min(best, th.t - 0.24);
    return best;
  }

  private canCancel(): boolean {
    const s = this.swing;
    return !s || s.t / s.dur > HERO.cancel;
  }

  private tryRolls(): void {
    this.live = this.threats();
    let first: Threat | null = null;
    for (const th of this.live) if (!first || th.t < first.t) first = th;
    if (!first || first.t > 0.24) return;
    if (this.rollCd > 0 || this.act === 'roll' || this.act === 'busy') return;
    if ((this.act === 'light' || this.act === 'heavy' || this.act === 'skill') && !this.canCancel()) return;
    // sideways: out of a lane or an arc, and still close enough to answer
    let dx = this.x - first.x, dz = this.z - first.z;
    const d = Math.hypot(dx, dz) || 1;
    dx /= d; dz /= d;
    const side = this.rng() < 0.5 ? 1 : -1;
    this.swing = null;
    this.act = 'roll';
    this.rollT = 0;
    this.rollCd = HERO.rollCd;
    if (first.ring) { this.rollX = -dx; this.rollZ = -dz; } // in through a ring, not along with it
    else { this.rollX = -dz * side; this.rollZ = dx * side; }
    this.yaw = Math.atan2(this.rollX, this.rollZ);
    this.pressT = -1;
    this.stats.rolled++;
  }

  // ---------------------------------------------------------------- swings
  private faceTarget(range: number): void {
    const t = this.r.world.nearestEnemy(this.x, 1, this.z, range + 2.2, { yaw: this.yaw, arc: 2.3, aliveOnly: true });
    if (t) this.yaw = Math.atan2(t.x - this.x, t.z - this.z);
  }

  private begin(kind: Swing['kind'], move: MoveDef, dur: number, o: Partial<Swing> = {}): void {
    const d = WEAPON_DATA[this.melee];
    this.swing = { kind, move, t: 0, dur, at: [HERO.strike], done: 0, hold: false, charge: 0, range: d.range, arc: (d.arcDeg * Math.PI) / 180, lunge: 2.4, ring: false, ...o };
    this.act = kind;
    this.faceTarget(this.swing.range);
    this.stats.swings++;
  }

  light(): void {
    const d = WEAPON_DATA[this.melee];
    if (this.comboT > 0.9) this.combo = 0;
    const i = this.combo % d.light.length;
    this.combo = i + 1;
    const last = i === d.light.length - 1;
    // the staff's third light is its twirl, a ring
    const ring = this.melee === 'staff' && i === 2;
    this.begin('light', d.light[i], (SWING_SECONDS[d.speed] / 0.58) * (last ? 1.15 : 1), { ring, lunge: last ? 3.2 : 2.2 });
    if (last) this.combo = 0;
  }

  heavy(): void {
    const d = WEAPON_DATA[this.melee];
    this.begin('heavy', d.heavy, SWING_SECONDS[d.speed] / 0.5 + 0.12, { hold: true, lunge: 3.4, range: d.range + 0.4 });
    this.combo = 0;
    this.stats.heavies++;
  }

  skill(): boolean {
    if (this.skillCd > 0) return false;
    const d = WEAPON_DATA[this.melee];
    this.skillCd = d.skill.cooldown;
    const hits = d.skill.hits ?? 1;
    if (this.melee === 'staff') this.begin('skill', d.skill, 0.95, { at: [0.3, 0.52], ring: true, range: 3.6, arc: TAU, lunge: 0 });
    else if (this.melee === 'axe') this.begin('skill', d.skill, 1.15, { range: 5.2, arc: 0.7, lunge: 2.5 });
    else if (this.melee === 'greatsword') this.begin('skill', d.skill, 1.25, { at: [0.45, 0.82], range: 3.8, arc: 3.6, lunge: 13 });
    else this.begin('skill', d.skill, 1.3, { at: Array.from({ length: hits }, (_, i) => 0.14 + (i / hits) * 0.66), ring: true, range: 2.6, arc: TAU, lunge: 3 });
    this.stats.skills++;
    return true;
  }

  private land(s: Swing, index: number): void {
    const d = WEAPON_DATA[this.melee];
    const heavy = s.kind !== 'light';
    const power = s.kind === 'heavy' ? s.move.mult * (0.55 + 0.45 * s.charge) : s.move.mult * (s.at.length > 1 && s.kind === 'skill' && !s.move.hits ? (index === s.at.length - 1 ? 0.7 : 0.3) : 1);
    this.r.world.strike({
      weapon: this.melee, x: this.x, y: 0, z: this.z, yaw: this.yaw, range: s.range, arc: s.ring ? TAU : s.arc, reach: HERO.reach,
      power, heavy, skill: s.kind === 'skill', onFire: this.onFire, knock: heavy ? 7 : 2.5, poise: strikePoise(d, s.kind, s.move, power),
    });
  }

  /** Seconds from starting this swing to the moment it can be cancelled. */
  private commitTime(kind: Swing['kind']): number {
    const d = WEAPON_DATA[this.melee];
    if (kind === 'light') return (SWING_SECONDS[d.speed] / 0.58) * 1.15 * HERO.cancel;
    if (kind === 'heavy') {
      const dur = SWING_SECONDS[d.speed] / 0.5 + 0.12;
      return Math.max(d.heavy.chargeTime, 0.27 * dur) + (HERO.cancel - 0.27) * dur;
    }
    return 0.95 * HERO.cancel;
  }

  private updateSwing(dt: number, target: Enemy | null): void {
    const s = this.swing!;
    const before = s.t / s.dur;
    if (s.hold) {
      s.charge = Math.min(1, s.charge + dt / (WEAPON_DATA[this.melee].heavy.chargeTime || 0.6));
      s.t = Math.min(s.t + dt, s.dur * 0.27);
      this.faceTarget(s.range);
      if (s.charge >= 1) s.hold = false;
    } else s.t += dt;
    const u = s.t / s.dur;
    void before;
    if (!s.hold && u < HERO.strike + 0.06 && u > 0.12 && s.lunge > 0) {
      const push = (s.lunge / (s.dur * (HERO.strike - 0.06))) * (s.kind === 'skill' && s.lunge > 8 ? 1 : 0.55);
      const gap = target ? Math.hypot(target.x - this.x, target.z - this.z) - s.range * 0.55 : 9;
      if (gap > 0 || s.lunge > 8) {
        this.vx = Math.sin(this.yaw) * push;
        this.vz = Math.cos(this.yaw) * push;
      }
    }
    while (s.done < s.at.length && u >= s.at[s.done]) {
      this.land(s, s.done);
      s.done++;
    }
    if (u >= 1) {
      this.swing = null;
      this.act = 'free';
      this.comboT = 0;
    } else if (u > HERO.cancel) this.comboT = 0;
  }

  // ---------------------------------------------------------------- the sling
  private aimShot(e: Enemy, speed: number, g: number): { dx: number; dy: number; dz: number } {
    const ox = this.x, oy = 1.38, oz = this.z;
    let tx = e.x, ty = e.y + e.height * 0.5, tz = e.z;
    for (let k = 0; k < 2; k++) {
      const D = Math.hypot(tx - ox, tz - oz), T = D / (speed * 0.9);
      tx = e.x + e.vx * T; tz = e.z + e.vz * T; ty = e.y + e.height * 0.5 + e.vy * T;
    }
    const dx = tx - ox, dz = tz - oz, H = ty - oy, D = Math.hypot(dx, dz) || 1e-3;
    const v2 = speed * speed;
    const disc = v2 * v2 - g * (g * D * D + 2 * H * v2);
    const th = disc >= 0 ? Math.atan((v2 - Math.sqrt(disc)) / (g * D)) : Math.PI / 4;
    return { dx: (dx / D) * Math.cos(th), dy: Math.sin(th), dz: (dz / D) * Math.cos(th) };
  }

  private shootAt(e: Enemy): void {
    const w = this.ranged!;
    const d = WEAPON_DATA[w], rd = d.ranged!;
    const move = d.light[this.shotCount % d.light.length];
    const speed = rd.speed[0], g = 22 * rd.gravity[0];
    const dir = this.aimShot(e, speed, g);
    this.yaw = Math.atan2(e.x - this.x, e.z - this.z);
    this.r.world.shoot({
      weapon: w, kind: w === 'sling' ? 'ember' : w === 'longbow' ? 'arrow' : 'scatter', x: this.x + dir.dx * 0.5, y: 1.38 + dir.dy * 0.5, z: this.z + dir.dz * 0.5,
      dx: dir.dx, dy: dir.dy, dz: dir.dz, speed, gravity: g, power: move.mult, onFire: this.onFire || w === 'sling', splash: rd.splash,
    });
    this.shotCount++;
    this.shotCd = SWING_SECONDS[d.speed] * (w === 'longbow' ? 0.75 : 0.9);
    this.stats.shots++;
  }

  private setDrawn(want: 'melee' | 'ranged'): void {
    if (this.drawn === want || (want === 'ranged' && !this.ranged)) return;
    this.drawn = want;
    this.drawT = 0;
    this.pressT = -1;
    this.swing = null;
    if (this.act !== 'roll' && this.act !== 'hurt' && this.act !== 'busy') this.act = 'free';
  }

  /** Lock the body into a one-shot action (kindling a fire); `cb` fires at the end. */
  busy(seconds: number, cb: () => void): void {
    this.swing = null;
    this.act = 'busy';
    this.busyT = seconds;
    this.busyCb = cb;
  }

  // ---------------------------------------------------------------- policies
  private alive(): Enemy[] {
    return this.r.world.enemies.filter((e) => e.state !== 'dead' && !e.hidden && e.state !== 'return' && (!this.o.group || e.group === this.o.group));
  }

  private distTo(e: Enemy): number {
    return Math.hypot(e.x - this.x, e.z - this.z) - e.radius - HERO.radius;
  }

  /** Can a swing of this range touch it (height included)? */
  private reachable(e: Enemy, range: number): boolean {
    return this.distTo(e) <= range * 0.92 && e.y <= HERO.reach && e.y + e.height >= -HERO.reach;
  }

  /** Would a light swung now break this foe's guard or finish it before anything else lands? */
  private interrupts(t: Enemy): boolean {
    const d = WEAPON_DATA[this.melee];
    const i = this.comboT > 0.9 ? 0 : this.combo % d.light.length;
    const strikeAt = (SWING_SECONDS[d.speed] / 0.58) * HERO.strike;
    for (const th of this.live) if (th.t < strikeAt + 0.1 || th.e !== t) return false;
    const mv = d.light[i];
    const hide = (KINDS[t.kind] as { hide?: number }).hide;
    const share = hide !== undefined && !t.exposed && t.state !== 'recover' ? hide : 1;
    const dmg = this.r.sim.weaponStats(this.melee).hit * mv.mult * levelDiffMult(this.r.sim.level(), t.level) * share * (this.onFire ? 1.15 : 1);
    const poise = (t as unknown as { poise: number }).poise;
    return t.hp <= dmg || poise <= mv.stagger * mv.mult * share;
  }

  /** The hearth and the flame: light the one when it is out, take the other when it is gone, when nothing is about to land. */
  private chore(foes: Enemy[]): { target: Enemy | null; walk: { x: number; z: number } | null } | null {
    if (this.act !== 'free') return null;
    // eat: the smallest bite that does, when there is a moment
    const sim = this.r.sim, max = sim.stats().maxHp;
    if (this.food.length && sim.state.hp < max * 0.45 && this.nextRoll() > 0.9) {
      const need = 1 - sim.state.hp / max;
      const fit = this.food.findIndex((f) => f >= need * 0.6);
      const i = fit >= 0 ? fit : this.food.length - 1;
      const share = this.food.splice(i, 1)[0];
      this.busy(0.5, () => { sim.healPlayer(max * share); this.chores.ate++; });
      return { target: null, walk: null };
    }
    const fires = this.r.env.fires;
    const hearth = this.o.hearth ? fires.find((f) => f.id === this.o.hearth) : undefined;
    // no keeper walking to it, and nothing landing for a while
    const quiet = this.nextRoll() > 1.6 && !foes.some((e) => KINDS[e.kind].snuffs && !e.elite && (e as unknown as { fireId: string | null }).fireId);
    let job: { x: number; z: number; light: boolean } | null = null;
    if (hearth && !hearth.lit) job = { x: hearth.x, z: hearth.z, light: true };
    else if (this.flame && this.flameLeft < 4) {
      let best = Infinity;
      for (const f of fires) {
        if (!f.lit) continue;
        const d = Math.hypot(f.x - this.x, f.z - this.z);
        if (d < best) { best = d; job = { x: f.x, z: f.z, light: false }; }
      }
    }
    if (!job || !quiet) return null;
    const d = Math.hypot(job.x - this.x, job.z - this.z);
    if (d > 1.6) return { target: null, walk: { x: job.x, z: job.z } };
    const j = job;
    this.busy(j.light ? 1.1 : 0.85, () => {
      const f = fires.find((q) => Math.hypot(q.x - j.x, q.z - j.z) < 0.01);
      if (!f) return;
      if (j.light) { f.lit = true; this.chores.lit++; }
      else if (f.lit && this.o.flameSeconds !== undefined) { this.flameLeft = this.o.flameSeconds; this.chores.took++; }
    });
    return { target: null, walk: null };
  }

  /** Picks a target and what to do; returns the point to walk to (or null to stand). */
  private decide(): { target: Enemy | null; walk: { x: number; z: number } | null } {
    const foes = this.alive();
    if (!foes.length) return { target: null, walk: this.goal };
    const d = WEAPON_DATA[this.melee];
    const free = this.act === 'free' || ((this.act === 'light' || this.act === 'heavy' || this.act === 'skill') && this.canCancel() && !this.swing?.hold);
    if (this.o.policy === 'masher') {
      let t = foes[0], best = Infinity;
      for (const e of foes) {
        const dd = this.distTo(e);
        if (dd < best) { best = dd; t = e; }
      }
      if (free && this.reachable(t, d.range)) {
        this.light();
        return { target: t, walk: null };
      }
      return { target: t, walk: this.act === 'free' ? { x: t.x, z: t.z } : null };
    }
    // ---- the player who answers
    const chore = this.chore(foes);
    if (chore) return chore;
    const keeping = !!this.o.hearth;
    const scored = foes.map((e) => {
      let s = this.distTo(e);
      if (e.exposed || e.state === 'stagger') s -= 4;
      if (KINDS[e.kind].snuffs && e.state === 'windup' && e.attack?.shape === 'snuff') s -= 20;
      // whatever walks to the fire you keep is stopped first
      if (keeping && KINDS[e.kind].snuffs && !e.elite && (e as unknown as { fireId: string | null }).fireId && (e as unknown as { pulledT: number }).pulledT <= 0) s -= 30;
      const high = e.y - HERO.reach > 0;
      if (high && !this.ranged) s += 8;
      return { e, s };
    }).sort((a, b) => a.s - b.s);
    const t = scored[0].e;
    const high = t.y > HERO.reach - 0.2;
    const runner = KINDS[t.kind].keepAway > 0 && this.distTo(t) > 4;
    // and anything holding off well out of reach gets a coal while it waits
    const holding = !t.flying && t.state === 'strafe' && this.distTo(t) > 6.5 && !this.live.length;
    const wantRanged = !!this.ranged && (high || runner || (t.flying && this.distTo(t) > 3) || (holding && (this.drawn === 'ranged' || this.drawT > 1.5)));
    this.setDrawn(wantRanged ? 'ranged' : 'melee');
    const soon = this.nextRoll();
    if (this.drawn === 'ranged') {
      if (this.act === 'free' && this.drawT >= HERO.draw && this.shotCd <= 0 && soon > 0.15) this.shootAt(t);
      // keep a sling's distance from what it shoots
      const dd = this.distTo(t);
      if (dd > 18) return { target: t, walk: { x: t.x, z: t.z } };
      if (dd < 4 && !t.flying) return { target: t, walk: { x: this.x - (t.x - this.x), z: this.z - (t.z - this.z) } };
      return { target: t, walk: null };
    }
    // a lane coming: step out of it while there is time, and stay close
    for (const th of this.live) {
      if (!th.lane || th.t < 0.24 || th.t > 1.2 || this.act !== 'free') continue;
      const rx = this.x - th.x, rz = this.z - th.z;
      const side = rx * th.fz - rz * th.fx;
      const s = side >= 0 ? 1 : -1;
      return { target: t, walk: { x: this.x + th.fz * s * 3, z: this.z - th.fx * s * 3 } };
    }
    if (free) {
      const near = foes.filter((e) => this.distTo(e) < 3.4 && e.y < HERO.reach).length;
      if (this.heavies && near >= 2 && this.skillCd <= 0 && soon > this.commitTime('skill')) {
        this.skill();
        return { target: t, walk: null };
      }
      if (this.reachable(t, d.range)) {
        const prof = KINDS[t.kind] as { hide?: number };
        // a shut hide wants a heavy; with a fast blade, lights for anything else (an open hide takes them in full)
        const open = t.exposed || t.state === 'recover';
        const fast = d.speed === 'fast';
        const tough = fast ? !!prof.hide && !open : !!prof.hide || enemyStats(t.kind, t.level, t.tier).poise >= 40;
        // a heavy into an open foe: double weight on its guard, half again on its health
        const openFor = t.exposed ? (t as unknown as { exposedT: number }).exposedT : 0;
        const wantHeavy = this.heavies && t.state !== 'windup' && (tough || openFor > this.commitTime('heavy') - 0.25);
        if (wantHeavy && soon > this.commitTime('heavy')) {
          this.heavy();
          return { target: t, walk: null };
        }
        if (soon > this.commitTime('light') || this.interrupts(t)) {
          this.light();
          return { target: t, walk: null };
        }
        return { target: t, walk: null };
      }
    }
    return { target: t, walk: this.act === 'free' ? { x: t.x, z: t.z } : null };
  }

  // ---------------------------------------------------------------- the frame
  step(dt: number): void {
    const p = this.r.player;
    this.now += dt;
    this.comboT += dt; this.rollCd -= dt; this.safeT -= dt; this.skillCd -= dt; this.drawT += dt; this.shotCd -= dt;
    this.flameLeft -= dt;
    if (this.r.sim.isDead()) {
      p.alive = false;
      return;
    }
    if (this.o.policy === 'answer') this.tryRolls();
    let wantX = 0, wantZ = 0, speed = 0;
    let target: Enemy | null = null;
    if (this.act === 'roll') {
      this.rollT += dt;
      const u = this.rollT / HERO.roll;
      const sp = 11 + (4.6 - 11) * u * u;
      this.vx = this.rollX * sp; this.vz = this.rollZ * sp;
      if (u >= 1) this.act = 'free';
    } else if (this.act === 'hurt') {
      this.hurtT -= dt;
      if (this.hurtT <= 0) this.act = 'free';
    } else if (this.act === 'busy') {
      this.busyT -= dt;
      if (this.busyT <= 0) {
        this.act = 'free';
        const cb = this.busyCb;
        this.busyCb = null;
        cb?.();
      }
    }
    if (this.act !== 'roll' && this.act !== 'busy') {
      const plan = this.decide();
      target = plan.target;
      if (plan.walk) {
        const dx = plan.walk.x - this.x, dz = plan.walk.z - this.z, d = Math.hypot(dx, dz);
        const stop = target && plan.walk.x === target.x ? target.radius + HERO.radius + 0.6 : 0.3;
        if (d > stop) {
          wantX = dx / d; wantZ = dz / d;
          speed = HERO.run * (this.drawn === 'ranged' ? 0.82 : 1);
          if (this.act === 'free') this.yaw = Math.atan2(dx, dz);
        }
      }
      if (this.act === 'hurt') speed *= 0.3;
    }
    if (this.swing) {
      this.updateSwing(dt, target);
      const s = this.swing as Swing | null;
      if (s) speed *= s.t / s.dur > 0.62 ? 0.5 : 0.06;
    }
    if (this.act !== 'roll') {
      // the character controller eases toward the wanted velocity
      const acc = (speed > 0 ? 38 : 46) * dt;
      const tx = wantX * speed, tz = wantZ * speed;
      const ddx = tx - this.vx, ddz = tz - this.vz, dd = Math.hypot(ddx, ddz);
      if (dd <= acc) { this.vx = tx; this.vz = tz; } else { this.vx += (ddx / dd) * acc; this.vz += (ddz / dd) * acc; }
    }
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    p.x = this.x; p.z = this.z; p.y = 0;
    p.vx = this.vx; p.vz = this.vz; p.vy = 0;
    p.alive = true;
    p.invulnerable = this.safeT > 0 || (this.act === 'roll' && this.rollT > HERO.iframes[0] && this.rollT < HERO.iframes[1]);
  }
}

// ---------------------------------------------------------------- fights
export interface FightResult {
  won: boolean;
  died: boolean;
  /** seconds */
  time: number;
  /** share of max health lost, summed over the fight (can pass 1 only if it died) */
  taken: number;
  /** health left, 0..1 */
  hpLeft: number;
  stats: HeroBot['stats'];
}

/** Steps a rig with a bot until the group is cleared, the hero dies or time runs out. */
export function runFight(r: Rig, bot: HeroBot, done: () => boolean, maxT = 180, dt = 1 / 60, each?: (t: number) => void): FightResult {
  const maxHp = r.sim.stats().maxHp;
  let taken = 0;
  const off = r.world.events.on('playerHit', (h) => void (taken += h.amount));
  let t = 0;
  while (t < maxT) {
    bot.step(dt);
    r.player.alive = !r.sim.isDead();
    r.world.update(dt, r.player);
    each?.(t);
    t += dt;
    if (r.sim.isDead() || done()) break;
  }
  off();
  bot.dispose();
  const died = r.sim.isDead();
  return { won: !died && done(), died, time: t, taken: taken / maxHp, hpLeft: died ? 0 : r.sim.state.hp / maxHp, stats: bot.stats };
}

/** An on-level pack of `count` of one kind, 9 m in front of the hero, fought by a bot. */
export function packFight(kind: EnemyId, level: number, opts: BotOpts, seed = 1, count = 3, maxT = 180): FightResult {
  const r = makeRig(level, seed);
  for (let i = 0; i < count; i++) {
    const a = (i - (count - 1) / 2) * 0.35;
    r.world.spawn({ kind, level, tier: 'normal', x: Math.sin(a) * 9, y: 0, z: Math.cos(a) * 9, yaw: Math.PI + a, group: 'pack', instant: true });
  }
  const bot = new HeroBot(r, { ...opts, seed });
  return runFight(r, bot, () => r.world.groupAlive('pack') === 0, maxT);
}
