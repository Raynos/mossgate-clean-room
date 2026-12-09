// The hero: movement on Rapier's character controller, melee combos, charged
// heavies, skills, the dodge roll, shooting, and the flame carried on a weapon.
import * as THREE from 'three';
import type { Sfx } from '../audio/audio';
import { attachLongbow, buildHuman, buildWeapon, B, HERO_LOOK, MOVES, newAnim, poseHuman, STRIKE, type HumanAnim, type WeaponModel } from '../art/human';
import type { Rig } from '../art/rig';
import { angleDelta, clamp, damp, dampAngle, lerp, TAU } from '../core/math';
import type { GameBus } from '../core/events';
import type { WeaponId } from '../data/roster';
import { Trail, type Flame } from '../render/fx';
import { SWING_SECONDS, WEAPON_DATA, type MoveDef } from '../sim/data/weapons';
import type { Sim } from '../sim/sim';
import type { CameraRig } from './camera';
import { strikePoise } from './combat/poise';
import { CONTACT_HOLD, swingClock } from './combat/weight';
import type { Hit, PlayerShot, PlayerStrike, PlayerTarget, ProjectileKind } from './combat/types';
import type { Input } from './input';
import type { Physics } from './physics';
import { settle } from './openground';
import { rollOverEdge } from './rolledge';
import type { World } from './world';

export interface PlayerHost {
  input: Input; cam: CameraRig; physics: Physics; world: World; sim: Sim; bus: GameBus;
  strike(s: PlayerStrike): Hit[];
  shoot(s: PlayerShot): void;
  /** nearest enemy worth turning to face, or null */
  softTarget(x: number, y: number, z: number, yaw: number, range: number): { x: number; y: number; z: number } | null;
  /** aim-assisted direction for a shot from the eye */
  aimDir(out: THREE.Vector3): void;
  hitstop(seconds: number): void;
  sfx(id: Sfx, x?: number, y?: number, z?: number, volume?: number, pitch?: number): void;
  /** light every unlit fire within r of a point; returns how many caught */
  kindleNear(x: number, y: number, z: number, r: number): number;
  /** a skill fired: flash its name */
  skillCalled(name: string): void;
  /** called for every landed melee/ranged hit so the game can throw numbers and sparks */
  onHits(hits: Hit[], heavy: boolean, onFire: boolean): void;
  /** the foes, if any: a boss or elite on the bar means a fight is on (a roll then stops at a long drop, rolledge.ts) */
  foes?: { bossOnBar: object | null };
}

type State = 'normal' | 'attack' | 'roll' | 'hurt' | 'dead' | 'busy';
interface Attack {
  kind: 'light' | 'heavy' | 'skill';
  clip: string; move: MoveDef; t: number; dur: number;
  /** strike moments as clip fractions, and which have landed */
  at: number[]; done: number;
  /** charging a heavy: frozen at the top of the windup */
  hold: boolean; charge: number;
  range: number; arc: number; lunge: number; ring: boolean;
}

const RUN = 5.7, SPRINT = 7.9, GRAV_UP = 24, GRAV_DOWN = 31, JUMP = 8.6;
const PROJ: Record<string, ProjectileKind> = { sling: 'ember', longbow: 'arrow', kettle: 'scatter' };
const _v = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _dir = new THREE.Vector3();

export class Player {
  readonly pos = new THREE.Vector3();
  readonly vel = new THREE.Vector3();
  yaw = 0;
  grounded = true;
  /** how far the hero is drawn above the ramp, onto a stair tread (eased, so each step is a step and not a pop) */
  private treadUp = 0;
  state: State = 'normal';
  readonly rig: Rig;
  readonly anim: HumanAnim = newAnim();
  readonly height = 1.5;
  readonly target: PlayerTarget = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, radius: 0.34, height: 1.5, alive: true, invulnerable: false, mounted: false, airborne: false, level: 1 };
  /** which weapon is out */
  drawn: 'melee' | 'ranged' = 'melee';
  melee: WeaponId = 'staff';
  ranged: WeaponId | null = null;
  /** seconds of brazier-fire left on the weapon */
  flame = 0;
  /** world position of the weapon's ember (where its flame is drawn), valid in third person */
  readonly ember = new THREE.Vector3();
  /** skill cooldowns, seconds left */
  skillCd: Partial<Record<WeaponId, number>> = {};
  /** 0..1 heavy/shot charge for the HUD and the view model */
  charge = 0;
  /** seconds since the last shot left (view model recoil) */
  sinceShot = 9;
  shotCount = 0;
  sprinting = false;
  inWater = 0;
  /** afloat in water too deep to stand in */
  swimming = false;
  private swimT = 0;
  /** movement and actions are frozen (dialogue, set pieces) */
  frozen = false;
  /** other systems (glide, ride) take the body over */
  override: ((dt: number) => void) | null = null;
  /** the stick this frame in world space (0 when not free to move), and a jump that really started (jump speed given, never a refused press): the unstuck watch reads them */
  readonly stick = { x: 0, z: 0 };
  jumped = false;
  /** counts every time the body is put somewhere (a teleport, a ride let go): the unstuck watch starts over */
  placed = 0;
  private wasHeld = false;
  /** extra speed multiplier from buffs */
  speedMult = 1;

  private atk: Attack | null = null;
  private combo = 0; private comboT = 9;
  /** seconds of play the swing still stands in its contact pose after a blow landed (CONTACT_HOLD) */
  private contactT = 0;
  private buffer = 0; private bufferHeavy = false;
  private rollT = 0; private rollDir = new THREE.Vector3(); private rollCd = 0;
  private hurtT = 0; private safeT = 0;
  private coyote = 0; private jumpBuf = 0;
  /** seconds off the ground */
  airT = 0;
  private runT = 0;
  /** walking on with the stick and getting nowhere: where it started, and for how long */
  pushing = false; private heldX = 0; private heldZ = 0; private heldT = 0;
  private stepPhase = 0;
  private busyT = 0; private busyDur = 1; private busyAt = 0; private busyCb: (() => void) | null = null;
  private deadT = 0;
  private weaponM: WeaponModel | null = null; private weaponR: WeaponModel | null = null;
  private trail = new Trail(16, 0.12);
  private flameFx: Flame;
  private drawT = 9;
  private shotCd = 0;
  private pressing = false; private pressT = 0;
  private lean = 0;
  private fpHidden = false;

  constructor(private g: PlayerHost) {
    this.rig = buildHuman(HERO_LOOK);
    g.world.engine.scene.add(this.rig.root, this.trail.mesh);
    this.flameFx = g.world.flames.add(0, 0, 0, 0.55, false);
    g.bus.on('playerDied', () => this.die());
    this.syncWeapons();
    g.bus.on('weaponEquipped', () => this.syncWeapons());
    g.bus.on('weaponUpgraded', () => this.syncWeapons(true));
  }

  // ------------------------------------------------------------ weapons
  syncWeapons(force = false): void {
    const eq = this.g.sim.state.equipped;
    if (force || eq.melee !== this.melee || !this.weaponM) {
      this.weaponM?.group.removeFromParent(); this.weaponM?.off?.removeFromParent();
      this.melee = eq.melee;
      this.weaponM = buildWeapon(this.melee, this.g.sim.state.weapons[this.melee] ?? 0);
    }
    if (force || eq.ranged !== this.ranged) {
      this.weaponR?.group.removeFromParent(); this.weaponR?.off?.removeFromParent();
      this.ranged = eq.ranged;
      this.weaponR = this.ranged ? buildWeapon(this.ranged, this.g.sim.state.weapons[this.ranged] ?? 0) : null;
      if (!this.ranged) this.drawn = 'melee';
    }
    this.attach();
  }
  private attach(): void {
    const m = this.weaponM, r = this.weaponR, rig = this.rig;
    // slung across the back, outside the cloak: stood on end, then leaned over a shoulder (a staff's lamp rides beside the hood)
    const back = (obj: THREE.Object3D, tilt: number, x: number) => { rig.bones[B.Spine].add(obj); obj.position.set(x, 0.04, -0.33); obj.rotation.order = 'ZXY'; obj.rotation.set(-Math.PI / 2, 0, tilt * 1.15); };
    if (m) {
      if (this.drawn === 'melee' && !this.stowed && !this.sheathed) {
        rig.bones[B.WeapR].add(m.group); m.group.position.set(0, 0, 0); m.group.rotation.set(0, 0, 0);
        if (m.off) { rig.bones[B.WeapL].add(m.off); m.off.position.set(0, 0, 0); m.off.rotation.set(0, 0, 0); }
      } else { back(m.group, 0.5, 0.04); if (m.off) back(m.off, -0.5, -0.04); }
    }
    if (r) {
      const body = r.off ?? r.group;
      if (r.style === 'bow') attachLongbow(body, rig, this.drawn === 'ranged' && !this.stowed && !this.sheathed);
      else if (this.drawn === 'ranged') { rig.bones[B.WeapL].add(body); body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); }
      else back(body, -0.6, -0.06);
      if (r.off) r.group.visible = false;
    }
  }
  /** hands free (gliding, riding): the weapon rides on the back */
  stowed = false;
  stow(on: boolean): void { if (this.stowed !== on) { this.stowed = on; this.attach(); } }
  /** the weapon is put away (the holster key, or a safe place): the hands are free */
  sheathed = false;
  /** Put the weapon away (true) or draw it (false). */
  sheathe(on: boolean): void {
    if (this.sheathed === on || this.state === 'dead') return;
    if (on && this.drawn === 'ranged') { this.drawn = 'melee'; this.g.cam.wantFP = false; this.pressing = false; this.charge = 0; }
    if (on && this.atk) { this.atk = null; this.state = 'normal'; this.anim.action = ''; }
    this.sheathed = on;
    this.drawT = 0;
    this.attach();
    this.g.sfx('ui_equip', this.pos.x, this.pos.y + 1, this.pos.z, 0.6, on ? 0.85 : 1.1);
  }
  get weapon(): WeaponId { return this.drawn === 'ranged' && this.ranged ? this.ranged : this.melee; }
  get onFire(): boolean { return this.flame > 0; }
  get alive(): boolean { return this.state !== 'dead'; }
  get rolling(): boolean { return this.state === 'roll'; }
  get attacking(): Attack | null { return this.atk; }

  /** Draw or holster the ranged weapon. */
  swap(): void {
    if (!this.ranged || this.state === 'dead' || this.state === 'roll') return;
    if (this.atk) { this.atk = null; this.state = 'normal'; }
    this.sheathed = false;
    this.drawn = this.drawn === 'ranged' ? 'melee' : 'ranged';
    this.drawT = 0; this.pressing = false; this.charge = 0;
    this.attach();
    this.g.sfx('ui_equip');
    this.g.cam.wantFP = this.drawn === 'ranged';
    if (this.drawn === 'ranged') this.yaw = this.g.cam.yaw;
  }

  /** Take a brazier's fire onto the weapon. */
  takeFlame(): void {
    this.flame = this.g.sim.stats().flameSeconds;
    this.rig.hitFlash(1, 0.6, 0.2, 0.7, 3);
    this.g.sfx('fire_ignite', this.pos.x, this.pos.y + 1, this.pos.z);
    this.g.world.particles.sparks(this.ember.x, this.ember.y, this.ember.z, 18, 0xffb45a, 4, 0.14);
    this.g.bus.emit('flameChanged', { lit: true, seconds: this.flame });
  }

  // ------------------------------------------------------------ placement
  /**
   * Put the body at (x, y, z). Unless a ride or a scene holds it (they place it where they mean to), the spot goes
   * through open ground first (openground.ts settle): a spot in a solid becomes the nearest open ground reachable
   * from it. Every teleport, wake, respawn and mount goes through here (docs/SAVES.md).
   */
  teleport(x: number, y: number, z: number, yaw = this.yaw): void {
    if (!this.override) ({ x, y, z } = settle(this.stuckWorld(), x, y, z));
    this.placed++;
    this.pos.set(x, y, z); this.vel.set(0, 0, 0); this.yaw = yaw;
    this.g.physics.teleportPlayer(x, y, z);
    this.rig.root.position.copy(this.pos); this.rig.snap();
    this.grounded = true;
  }

  /** Lock the body into a one-shot action; `cb` fires at fraction `at`. */
  busy(action: string, seconds: number, at = 0.4, cb?: () => void): void {
    if (this.state === 'dead') return;
    this.atk = null; this.state = 'busy';
    this.busyT = 0; this.busyDur = seconds; this.busyAt = at; this.busyCb = cb ?? null;
    this.anim.action = action; this.anim.actionT = 0;
  }

  /** Something hit us. */
  hurt(knockX: number, knockZ: number, heavy: boolean): void {
    if (this.state === 'dead') return;
    this.rig.hitFlash(1, 0.25, 0.2, 0.85, 6);
    this.vel.x += knockX; this.vel.z += knockZ;
    if (heavy || this.state === 'normal') {
      if (this.atk?.kind !== 'skill') { this.atk = null; this.state = 'hurt'; this.hurtT = heavy ? 0.42 : 0.24; this.anim.action = 'hurt'; this.anim.actionT = 0; }
    }
    this.safeT = 0.45;
    this.pressing = false; this.charge = 0;
  }
  private die(): void {
    this.state = 'dead'; this.atk = null; this.deadT = 0; this.flame = 0;
    this.anim.action = 'die'; this.anim.actionT = 0;
    this.vel.set(0, 0, 0);
    if (this.drawn === 'ranged') { this.drawn = 'melee'; this.attach(); this.g.cam.wantFP = false; }
  }
  private stuckWorld() {
    const g = this.g;
    return { ph: g.physics, H: g.world.H, water: (x: number, z: number, y: number) => g.world.waterAt(x, z, y) };
  }

  /** A ride, a glide or a scene let go of the body: if it left it in a solid, out onto open ground. */
  private released(): void {
    const s = settle(this.stuckWorld(), this.pos.x, this.pos.y, this.pos.z);
    if (s.x === this.pos.x && s.y === this.pos.y && s.z === this.pos.z) return;
    this.placed++;
    this.pos.set(s.x, s.y, s.z); this.vel.set(0, 0, 0);
    this.g.physics.teleportPlayer(s.x, s.y, s.z);
    this.rig.root.position.copy(this.pos);
    this.grounded = true;
  }

  /** Back on our feet at a fire. */
  revive(x: number, y: number, z: number, yaw: number): void {
    this.state = 'normal'; this.anim.action = ''; this.safeT = 2.5;
    this.teleport(x, y, z, yaw);
  }
  get deadFor(): number { return this.state === 'dead' ? this.deadT : 0; }

  // ------------------------------------------------------------ frame
  update(dt: number): void {
    const g = this.g, inp = g.input, cam = g.cam;
    const fp = this.drawn === 'ranged';
    this.comboT += dt; this.rollCd -= dt; this.safeT -= dt; this.drawT += dt; this.shotCd -= dt; this.sinceShot += dt;
    for (const k in this.skillCd) { const w = k as WeaponId; if ((this.skillCd[w]! -= dt) <= 0) delete this.skillCd[w]; }
    if (this.flame > 0) { this.flame -= dt; if (this.flame <= 0) { this.flame = 0; g.bus.emit('flameChanged', { lit: false, seconds: 0 }); g.world.particles.puff(this.ember.x, this.ember.y, this.ember.z, 4, 0x9aa0a8, 0.3, 0.4, 0.8); } }

    this.stick.x = 0; this.stick.z = 0; this.jumped = false;
    if (this.wasHeld && !this.override && this.alive) this.released();
    this.wasHeld = !!this.override;
    if (this.override) { this.override(dt); this.finish(dt, fp); return; }

    // ---- what the player is asking for
    let mx = 0, mz = 0, want = 0;
    const free = !this.frozen && this.state !== 'dead' && this.state !== 'busy';
    if (free && inp.moving) {
      const f = cam.flat, ix = inp.moveX, iy = inp.moveY;
      mx = f.x * iy - f.z * ix; mz = f.z * iy + f.x * ix;
      want = Math.min(1, Math.hypot(ix, iy));
      const m = Math.hypot(mx, mz) || 1; mx /= m; mz /= m;
    }
    this.pushing = want > 0.5 && this.state === 'normal';
    if (this.state === 'normal') { this.stick.x = mx * want; this.stick.z = mz * want; }
    this.jumped = false;
    // sprint: hold dodge after a roll, or just keep running flat out
    this.runT = want > 0.92 && this.grounded ? this.runT + dt : 0;
    this.sprinting = want > 0.6 && !fp && this.state === 'normal' && (inp.is('sprint') || (inp.is('dodge') && this.rollCd < 0.3) || this.runT > 1.6);
    if (inp.pressed('swap') && free) this.swap();
    if (inp.pressed('sheathe') && free) this.sheathe(!this.sheathed);
    // reaching for a fight draws the weapon, and the swing goes on
    if (this.sheathed && free && (inp.pressed('attack') || inp.pressed('heavy') || inp.pressed('skill'))) this.sheathe(false);

    // ---- water
    const wy = g.world.waterAt(this.pos.x, this.pos.z, this.pos.y);
    const depth = wy - this.pos.y;
    this.inWater = depth > 0.15 ? Math.min(1, depth / 0.9) : 0;
    // too deep to stand in: you float chest-deep and swim
    const afloat = depth > 0.98 && wy > -1e8;
    if (afloat) this.sprinting = false;

    // ---- actions
    if (free) {
      if (inp.pressed('dodge') && this.rollCd <= 0 && this.grounded && this.state !== 'roll' && (this.state !== 'attack' || this.canCancel())) this.startRoll(mx, mz);
      if (fp) this.updateRanged(dt); else this.updateMeleeInput(dt);
      if (inp.pressed('skill')) this.trySkill();
    }

    // ---- state machines
    let speed = RUN * want * this.speedMult * g.sim.stats().moveSpeedMult;
    if (this.sprinting) speed = SPRINT * this.speedMult * g.sim.stats().moveSpeedMult;
    if (fp) speed *= this.pressing ? 0.55 : 0.82;
    speed *= 1 - this.inWater * 0.42;
    let turn = 13, control = 1;
    if (this.state === 'attack' && this.atk) { this.updateAttack(dt); const u = this.atk ? this.atk.t / this.atk.dur : 1; speed *= u > 0.62 ? 0.5 : 0.06; turn = u < 0.2 ? 9 : 2.5; }
    else if (this.state === 'roll') {
      this.rollT += dt;
      const u = this.rollT / 0.5;
      const sp = lerp(11, 4.6, u * u);
      this.vel.x = this.rollDir.x * sp; this.vel.z = this.rollDir.z * sp;
      // in a fight a roll stops short of an edge with a long drop under it (rolledge.ts)
      if (g.foes?.bossOnBar && this.grounded && rollOverEdge((x, y, z, m) => g.physics.raycast(x, y, z, 0, -1, 0, m), this.pos.x, this.pos.y, this.pos.z, this.rollDir.x, this.rollDir.z, sp * dt)) { this.vel.x = 0; this.vel.z = 0; }
      this.anim.action = fp ? '' : 'roll'; this.anim.actionT = Math.min(1, u);
      control = 0;
      if (u >= 1) { this.state = 'normal'; this.anim.action = ''; }
    } else if (this.state === 'hurt') { this.hurtT -= dt; this.anim.actionT = 1 - this.hurtT / 0.42; speed *= 0.3; if (this.hurtT <= 0) { this.state = 'normal'; this.anim.action = ''; } }
    else if (this.state === 'busy') {
      const before = this.busyT / this.busyDur;
      this.busyT += dt;
      const u = this.busyT / this.busyDur;
      this.anim.actionT = u;
      if (before < this.busyAt && u >= this.busyAt) { const cb = this.busyCb; this.busyCb = null; cb?.(); }
      control = 0; this.vel.x = damp(this.vel.x, 0, 12, dt); this.vel.z = damp(this.vel.z, 0, 12, dt);
      if (u >= 1 && this.state === 'busy') { this.state = 'normal'; this.anim.action = ''; }
    } else if (this.state === 'dead') { this.deadT += dt; this.anim.actionT = Math.min(1, this.deadT / 1.1); control = 0; this.vel.x = damp(this.vel.x, 0, 6, dt); this.vel.z = damp(this.vel.z, 0, 6, dt); }

    // ---- horizontal velocity
    if (control > 0) {
      const acc = this.grounded ? (want > 0 ? 38 : 46) : 11;
      const tx = mx * speed, tz = mz * speed;
      const dx = tx - this.vel.x, dz = tz - this.vel.z, d = Math.hypot(dx, dz), step = acc * dt;
      if (d <= step) { this.vel.x = tx; this.vel.z = tz; } else { this.vel.x += (dx / d) * step; this.vel.z += (dz / d) * step; }
    }
    // ---- facing
    const prevYaw = this.yaw;
    if (fp) this.yaw = cam.yaw;
    else if (want > 0.05 && this.state !== 'roll' && this.state !== 'dead' && this.state !== 'busy') this.yaw = dampAngle(this.yaw, Math.atan2(mx, mz), turn, dt);
    this.lean = damp(this.lean, clamp(angleDelta(prevYaw, this.yaw) / Math.max(dt, 1e-3) * 0.12, -1, 1) * Math.min(1, Math.hypot(this.vel.x, this.vel.z) / RUN), 8, dt);

    // ---- jump and gravity
    this.coyote = this.grounded ? 0.12 : this.coyote - dt;
    this.jumpBuf = free && inp.pressed('jump') ? 0.14 : this.jumpBuf - dt;
    if (this.jumpBuf > 0 && this.coyote > 0 && (this.state === 'normal' || (this.state === 'attack' && this.canCancel()))) {
      this.vel.y = JUMP * (1 - this.inWater * 0.3); this.grounded = false; this.coyote = 0; this.jumpBuf = 0; this.jumped = true;
      if (this.atk) { this.atk = null; this.state = 'normal'; this.anim.action = ''; }
      g.sfx('jump', this.pos.x, this.pos.y, this.pos.z, 0.6);
      g.world.particles.puff(this.pos.x, this.pos.y + 0.1, this.pos.z, 4, 0xd8d2bc, 0.35, 0.35, 0.3);
    }
    if (afloat) {
      // deep water holds you up, and gravity has no say in it; a plunge is braked hard, and a kick sends you clean out onto a bank
      if (!this.swimming && this.vel.y < -4) this.splash(wy, Math.min(1, -this.vel.y / 14));
      if (this.jumpBuf > 0 && this.vel.y < 1.5 && depth < 1.5 && (this.state === 'normal' || this.state === 'attack')) {
        this.vel.y = JUMP * 1.1; this.jumpBuf = 0; this.grounded = false; this.jumped = true;
        this.splash(wy, 0.55);
      } else if (this.vel.y < 6) this.vel.y = damp(this.vel.y, clamp((depth - 1.04) * 6, -2.5, 3.2), this.vel.y < -3 ? 6 : 10, dt);
      else this.vel.y -= GRAV_UP * dt;
      this.airT = 0;
    } else if (!this.grounded) {
      if (this.vel.y > 3 && inp.released('jump')) this.vel.y *= 0.55;
      this.vel.y -= (this.vel.y > 0 ? GRAV_UP : GRAV_DOWN) * dt;
      this.vel.y = Math.max(this.vel.y, -38);
      this.airT += dt;
    } else this.vel.y = Math.max(this.vel.y, -0.8); // just a lean on the ground (snapping keeps us on it): a hard push down a slope cancels walking up it
    this.swimming = afloat && !this.grounded && depth > 0.98 && this.vel.y < 5;

    this.move(dt);
    this.finish(dt, fp);
  }

  /** Water thrown up where the hero breaks the surface. */
  private splash(wy: number, k: number): void {
    const g = this.g, x = this.pos.x, z = this.pos.z;
    g.sfx('splash', x, wy, z, 0.5 + k * 0.5);
    for (let i = 0; i < 2; i++) g.world.particles.emit({ x, y: wy + 0.03, z, life: 0.8 + i * 0.35, size: 0.4 + i * 0.3, sizeEnd: 2.2 + k * 2 + i, color: 0xdff4ff, alpha: 0.6, shape: 3, lit: true, flat: true });
    g.world.particles.puff(x, wy + 0.15, z, Math.round(5 + k * 9), 0xdff4ff, 0.5 + k * 0.7, 0.3 + k * 0.25, 0.3);
  }

  /** Push the capsule through the world and read back where it got to. */
  move(dt: number): void {
    const g = this.g;
    const wasGrounded = this.grounded, fall = this.vel.y;
    const r = g.physics.movePlayer(this.vel.x * dt, this.vel.y * dt, this.vel.z * dt, this.grounded && this.vel.y <= 0);
    g.physics.step(dt);
    g.physics.playerFeet(this.pos);
    // what the world allowed is what we are doing
    if (dt > 1e-4) {
      // ...but going up a hill is not being stopped. Only when less than half the ground asked for was made, counting
      // the rise, has something solid got in the way; a climb keeps its run and the slope alone sets the pace.
      const hz = Math.hypot(r.x, r.z), asked = Math.hypot(this.vel.x, this.vel.z) * dt;
      if (Math.hypot(hz, Math.max(0, r.y)) < asked * 0.5) {
        const ax = r.x / dt, az = r.z / dt;
        if (Math.abs(ax) < Math.abs(this.vel.x)) this.vel.x = lerp(this.vel.x, ax, 0.6);
        if (Math.abs(az) < Math.abs(this.vel.z)) this.vel.z = lerp(this.vel.z, az, 0.6);
      }
      if (this.vel.y > 0 && r.y < this.vel.y * dt * 0.5) this.vel.y = 0; // bumped a ceiling
    }
    this.grounded = r.grounded && this.vel.y <= 0.01;
    if (this.grounded && !wasGrounded) {
      const hard = fall < -15;
      this.anim.landed = 0;
      g.cam.land(-fall);
      if (this.airT > 0.25) {
        g.sfx(this.inWater > 0.3 ? 'splash' : hard ? 'land_hard' : 'land_soft', this.pos.x, this.pos.y, this.pos.z, hard ? 1 : 0.6);
        g.world.particles.puff(this.pos.x, this.pos.y + 0.1, this.pos.z, hard ? 12 : 6, 0xd8d2bc, hard ? 1.1 : 0.6, hard ? 0.7 : 0.45, 0.25);
        if (hard) g.cam.shake(0.3);
      }
      this.airT = 0;
    }
    if (this.grounded) this.airT = 0;
    this.unstick(dt);
  }

  /**
   * The unstuck rule: two seconds of walking on with the stick without getting half a metre from where it started
   * (wedged between a post and a bank, caught in a crease of rock) and the hero is set free: lifted onto the nearest
   * clear, standable ground within 2.5 m the way they were pushing, with a clear way to it at the chest.
   */
  private unstick(dt: number): void {
    const p = this.pos;
    if (!this.pushing || Math.hypot(p.x - this.heldX, p.z - this.heldZ) > 0.5) { this.heldX = p.x; this.heldZ = p.z; this.heldT = 0; return; }
    if ((this.heldT += dt) < 2) return;
    this.heldT = 0;
    const ph = this.g.physics;
    // (only on the way they were pushing, give or take 60 degrees: a flat wall met square on is a stop, not a snag)
    for (const r of [0.8, 1.3, 1.9, 2.5]) for (const turn of [0, 0.5, -0.5, 1.0, -1.0]) {
      const a = this.yaw + turn, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
      // ground there: no more than a step up or a short drop, and not a slope steeper than the hero can walk
      const top = p.y + 1.4, d = ph.raycast(x, top, z, 0, -1, 0, 3.4);
      if (d >= 3.4) continue;
      const y = top - d;
      const dx = ph.raycast(x + 0.35, top, z, 0, -1, 0, 3.4), dz = ph.raycast(x, top, z + 0.35, 0, -1, 0, 3.4);
      if (Math.abs(dx - d) > 0.4 || Math.abs(dz - d) > 0.4) continue;
      if (!ph.fitsPlayer(x, y + 0.05, z)) continue;
      // never through or over a wall, a fence or a gate: there must be a clear way from here to there at the knee
      // and at the chest (so it frees the hero from a crease in the ground, not from anything built)
      const ux = x - p.x, uy = y - p.y, uz = z - p.z, ul = Math.hypot(ux, uy, uz);
      if (ph.sweep(p.x, p.y + 0.5, p.z, ux / ul, uy / ul, uz / ul, ul, 0.12) < ul) continue;
      if (ph.sweep(p.x, p.y + 1.15, p.z, ux / ul, uy / ul, uz / ul, ul, 0.12) < ul) continue;
      ph.teleportPlayer(x, y + 0.05, z);
      p.set(x, y + 0.05, z);
      this.vel.set(0, 0, 0);
      this.heldX = x; this.heldZ = z;
      return;
    }
  }

  /** Pose, place and dress the body. Shared by every movement mode. */
  finish(dt: number, fp: boolean): void {
    const g = this.g, a = this.anim, rig = this.rig;
    const sp = Math.hypot(this.vel.x, this.vel.z);
    a.time += dt; a.speed = this.state === 'roll' ? 0 : sp; a.vy = this.vel.y; a.lean = this.lean; a.landed += dt;
    a.air = damp(a.air, this.grounded || this.swimming ? 0 : 1, this.grounded ? 22 : 9, dt);
    a.swim = damp(a.swim ?? 0, this.swimming ? 1 : 0, this.swimming ? 7 : 12, dt);
    const stride = 0.52 + Math.min(1, sp / SPRINT) * 0.62;
    a.phase += (sp / stride) * dt * (this.grounded ? 1 : 0.35);
    const style = this.weaponM?.style;
    a.armed = this.drawn === 'ranged' || this.sheathed ? 'none' : style === 'dual' ? 'dual' : style === 'staff' || style === 'greatsword' ? 'two' : 'one';
    if (this.drawn === 'ranged' && this.weaponR?.style === 'bow' && !this.stowed && !this.sheathed) a.armed = 'bow';
    if (a.mode === 'none' || a.mode === 'aim') a.mode = fp ? 'aim' : 'none';
    a.pitch = fp ? g.cam.pitch : 0;
    const rate = poseHuman(rig, a);
    rig.apply(dt, rate);
    rig.root.position.copy(this.pos);
    // on a stair under the hills the hero is drawn on the tread, a step at a time, while the body walks the ramp
    const tl = this.grounded ? g.world.caves.treadLift(this.pos.x, this.pos.y, this.pos.z) : 0;
    this.treadUp += (tl - this.treadUp) * Math.min(1, dt * 16);
    rig.root.position.y += this.treadUp;
    rig.root.rotation.y = this.yaw;
    // swimming: a stroke lifts the shoulders, and every stroke leaves its ring on the water
    if (this.swimming) {
      const go = Math.min(1, sp / 2.2);
      rig.root.position.y += a.swim * (go * 0.2 + Math.sin(a.time * (3.2 + go * 3.4) * 2) * 0.025);
      this.swimT -= dt * (0.5 + go);
      if (this.swimT <= 0) {
        this.swimT = 0.62;
        const wy = g.world.waterAt(this.pos.x, this.pos.z, this.pos.y);
        if (go > 0.2) g.sfx('swim', this.pos.x, wy, this.pos.z, 0.25 + go * 0.25, 0.92 + Math.random() * 0.16);
        g.world.particles.emit({ x: this.pos.x, y: wy + 0.03, z: this.pos.z, life: 1.0, size: 0.5, sizeEnd: 1.9 + go * 0.8, color: 0xdff4ff, alpha: 0.42, shape: 3, lit: true, flat: true });
      }
    }

    // first person hides the body from the eye but keeps its shadow
    // (and so does a boom squeezed right up against the back of the hat in a tight spot)
    const hide = g.cam.fp > 0.72 || g.cam.squeezed;
    if (hide !== this.fpHidden) {
      this.fpHidden = hide;
      rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) { if (hide) o.layers.disable(0); else o.layers.enable(0); } });
    }

    // footsteps
    if (this.grounded && sp > 1.2 && this.state !== 'roll') {
      const ph = Math.floor(a.phase / Math.PI);
      if (ph !== this.stepPhase) {
        this.stepPhase = ph;
        const wet = this.inWater > 0.1, under = g.world.under;
        const onProp = this.pos.y > g.world.H.h(this.pos.x, this.pos.z) + 0.25;
        g.sfx(wet ? 'step_water' : under ? 'step_stone' : onProp ? 'step_wood' : 'step_grass', this.pos.x, this.pos.y, this.pos.z, 0.35 + Math.min(0.4, sp / 16), 0.92 + Math.random() * 0.16);
        if (wet) g.world.particles.emit({ x: this.pos.x, y: g.world.waterAt(this.pos.x, this.pos.z, this.pos.y) + 0.03, z: this.pos.z, life: 0.7, size: 0.3, sizeEnd: 1.5, color: 0xdff4ff, alpha: 0.55, shape: 3, lit: true, flat: true });
        else if (this.sprinting) g.world.particles.puff(this.pos.x, this.pos.y + 0.08, this.pos.z, 2, 0xd8d2bc, 0.2, 0.32, 0.2);
      }
    }

    // weapon ember, trail and carried flame
    const wm = this.weaponM;
    if (wm) {
      wm.group.updateWorldMatrix(true, false);
      this.ember.copy(wm.ember).applyMatrix4(wm.group.matrixWorld);
      const swing = this.atk && !this.atk.hold ? this.atk.t / this.atk.dur : -1;
      if (swing > 0.2 && swing < 0.66 && this.drawn === 'melee') {
        _b.copy(wm.tip).applyMatrix4(wm.group.matrixWorld); _a.copy(wm.base).applyMatrix4(wm.group.matrixWorld).lerp(_b, 0.45);
        this.trail.setColor(this.onFire ? 0xff8a2a : 0xfff4d6, this.onFire ? 2.6 : 0.7);
        this.trail.feed(_a, _b);
        if (this.onFire && Math.random() < dt * 60) g.world.particles.ember(_b.x, _b.y, _b.z, 0.12, 0.6);
      } else if (swing < 0) this.trail.cut();
    }
    this.trail.update(dt);
    const f = this.flameFx;
    f.on = this.onFire && this.drawn === 'melee' && !hide;
    f.x = this.ember.x; f.y = this.ember.y; f.z = this.ember.z;
    f.size = 0.5 + Math.min(0.2, this.flame * 0.02);
    if (f.on) g.world.lights.add(this.ember.x, this.ember.y + 0.2, this.ember.z, 7, 1.7, 0.85, 0.3);

    // what enemies see
    const t = this.target;
    t.x = this.pos.x; t.y = this.pos.y; t.z = this.pos.z; t.vx = this.vel.x; t.vy = this.vel.y; t.vz = this.vel.z;
    t.alive = this.state !== 'dead'; t.airborne = !this.grounded; t.level = g.sim.level();
    t.invulnerable = this.safeT > 0 || this.frozen || (this.state === 'roll' && this.rollT > 0.03 && this.rollT < 0.4);
  }

  // ------------------------------------------------------------ melee
  private canCancel(): boolean { const a = this.atk; return !a || a.t / a.dur > 0.56; }

  private updateMeleeInput(dt: number): void {
    const inp = this.g.input;
    this.buffer -= dt;
    if (inp.pressed('attack')) { this.buffer = 0.32; this.bufferHeavy = false; this.pressT = 0; }
    if (inp.pressed('heavy')) { this.buffer = 0.32; this.bufferHeavy = true; }
    if (inp.is('attack')) this.pressT += dt; else this.pressT = 0;
    const a = this.atk;
    // releasing a held heavy lets it fall
    if (a?.hold && !(inp.is('attack') || inp.is('heavy'))) a.hold = false;
    if (this.state === 'roll' || this.state === 'hurt') return;
    // holding the button through a light swing turns the next one into a charged heavy
    const wantHeavy = this.bufferHeavy || (this.pressT > 0.34 && inp.is('attack'));
    if (this.buffer > 0 || (wantHeavy && this.canCancel() && inp.is('attack') && !a?.hold)) {
      if (this.canCancel() && (this.state === 'normal' || this.state === 'attack')) {
        if (wantHeavy) this.startHeavy(); else this.startLight();
        this.buffer = 0;
      }
    }
  }

  private face(range: number): void {
    const t = this.g.softTarget(this.pos.x, this.pos.y, this.pos.z, this.yaw, range + 2.2);
    if (t) this.yaw = Math.atan2(t.x - this.pos.x, t.z - this.pos.z);
    else if (this.g.input.moving) { const f = this.g.cam.flat, i = this.g.input; this.yaw = Math.atan2(f.x * i.moveY - f.z * i.moveX, f.z * i.moveY + f.x * i.moveX); }
  }

  private begin(kind: Attack['kind'], clip: string, move: MoveDef, dur: number, o: Partial<Attack> = {}): void {
    const d = WEAPON_DATA[this.melee];
    this.atk = { kind, clip, move, t: 0, dur, at: [STRIKE], done: 0, hold: false, charge: 0, range: d.range, arc: (d.arcDeg * Math.PI) / 180, lunge: 2.4, ring: false, ...o };
    this.contactT = 0;
    this.state = 'attack';
    this.anim.action = clip; this.anim.actionT = 0;
    this.face(this.atk.range);
  }
  private startLight(): void {
    const d = WEAPON_DATA[this.melee], mv = MOVES[this.weaponM!.style];
    if (this.comboT > 0.9) this.combo = 0;
    const i = this.combo % d.light.length;
    this.combo = i + 1;
    const last = i === d.light.length - 1;
    const clipName = mv.light[i % mv.light.length];
    this.begin('light', clipName, d.light[i], (SWING_SECONDS[d.speed] / 0.58) * (last ? 1.15 : 1), { ring: clipName === 'spin', lunge: last ? 3.2 : 2.2 });
    if (last) this.combo = 0;
  }
  private startHeavy(): void {
    const d = WEAPON_DATA[this.melee], mv = MOVES[this.weaponM!.style];
    this.begin('heavy', mv.heavy, d.heavy, SWING_SECONDS[d.speed] / 0.5 + 0.12, { hold: true, lunge: 3.4, range: d.range + 0.4 });
    this.combo = 0;
  }
  private trySkill(): void {
    if (this.drawn === 'ranged') { this.rangedSkill(); return; }
    if (this.skillCd[this.melee] || !(this.state === 'normal' || (this.state === 'attack' && this.canCancel())) || !this.grounded) return;
    const d = WEAPON_DATA[this.melee], st = this.weaponM!.style, mv = MOVES[st];
    this.skillCd[this.melee] = d.skill.cooldown;
    const hits = d.skill.hits ?? 1;
    if (st === 'staff') this.begin('skill', mv.skill, d.skill, 0.95, { at: [0.3, 0.52], ring: true, range: 3.6, arc: TAU, lunge: 0 });
    else if (st === 'axe') this.begin('skill', mv.skill, d.skill, 1.15, { range: 5.2, arc: 0.7, lunge: 2.5 });
    else if (st === 'greatsword') this.begin('skill', mv.skill, d.skill, 1.25, { at: [0.45, 0.82], range: 3.8, arc: 3.6, lunge: 13 });
    else this.begin('skill', mv.skill, d.skill, 1.3, { at: Array.from({ length: hits }, (_, i) => 0.14 + (i / hits) * 0.66), ring: true, range: 2.6, arc: TAU, lunge: 3 });
    this.g.sfx('swing_heavy', this.pos.x, this.pos.y + 1, this.pos.z, 1, 0.8);
    this.g.skillCalled(d.skill.name);
  }

  private updateAttack(dt: number): void {
    const a = this.atk!, g = this.g;
    const before = a.t / a.dur;
    if (a.hold) {
      // charging: rise to the top of the windup and wait there, shaking with held weight
      a.charge = Math.min(1, a.charge + dt / a.move.mult * 0 + dt / (WEAPON_DATA[this.melee].heavy.chargeTime || 0.6));
      this.charge = a.charge;
      a.t = Math.min(a.t + dt, a.dur * 0.27);
      if (a.charge >= 1 && before < 0.27 && a.t / a.dur >= 0.27) g.world.particles.flash(this.ember.x, this.ember.y, this.ember.z, 0xfff0c8, 1.2, 0.12, 3);
      if (a.charge >= 1 && Math.random() < dt * 20) g.world.particles.sparks(this.ember.x, this.ember.y, this.ember.z, 1, this.onFire ? 0xff9a3a : 0xfff0c8, 1.5, 0.1);
      this.face(a.range);
      if (a.charge > 1.6 * 0 + 1 && a.t >= a.dur * 0.27 && this.pressT === 0 && !g.input.is('heavy')) a.hold = false;
    } else {
      // a blow that landed holds its contact pose a beat after the hit-pause (combat/weight.ts)
      const c = swingClock(a.t, this.contactT, dt);
      a.t = c.t; this.contactT = c.hold;
    }
    const u = a.t / a.dur;
    this.anim.actionT = u;
    // step into the swing
    if (!a.hold && this.contactT <= 0 && u < STRIKE + 0.06 && u > 0.12 && a.lunge > 0) {
      const push = (a.lunge / (a.dur * (STRIKE - 0.06))) * (a.kind === 'skill' && a.lunge > 8 ? 1 : 0.55);
      const t = g.softTarget(this.pos.x, this.pos.y, this.pos.z, this.yaw, a.range + 2.2);
      const gap = t ? Math.hypot(t.x - this.pos.x, t.z - this.pos.z) - a.range * 0.55 : 9;
      if (gap > 0 || a.lunge > 8) { this.vel.x = Math.sin(this.yaw) * push; this.vel.z = Math.cos(this.yaw) * push; }
    }
    if (before < 0.22 && u >= 0.22 && !a.hold) g.sfx(a.kind === 'light' ? (this.weaponM!.style === 'staff' ? 'swing_staff' : 'swing_light') : 'swing_heavy', this.pos.x, this.pos.y + 1, this.pos.z, 0.8, a.kind === 'light' ? 0.95 + this.combo * 0.06 : 0.85);
    while (a.done < a.at.length && u >= a.at[a.done]) { this.land(a, a.done); a.done++; }
    if (u >= 1) { this.atk = null; this.state = 'normal'; this.anim.action = ''; this.comboT = 0; this.charge = 0; }
    else if (u > 0.56) this.comboT = 0;
  }

  /** The moment a swing connects (or doesn't). */
  private land(a: Attack, index: number): void {
    const g = this.g, d = WEAPON_DATA[this.melee];
    const heavy = a.kind !== 'light';
    const power = a.kind === 'heavy' ? a.move.mult * lerp(0.55, 1, a.charge) : a.move.mult * (a.at.length > 1 && a.kind === 'skill' && !a.move.hits ? (index === a.at.length - 1 ? 0.7 : 0.3) : 1);
    const hits = g.strike({
      weapon: this.melee, x: this.pos.x, y: this.pos.y, z: this.pos.z, yaw: this.yaw, range: a.range, arc: a.ring ? TAU : a.arc, reach: 2.2,
      power, heavy, skill: a.kind === 'skill', onFire: this.onFire, knock: heavy ? 7 : 2.5, poise: strikePoise(d, a.kind, a.move, power),
    });
    this.charge = 0;
    const fx = this.pos.x + Math.sin(this.yaw) * a.range * 0.7, fz = this.pos.z + Math.cos(this.yaw) * a.range * 0.7;
    if (hits.length) {
      g.onHits(hits, heavy, this.onFire); // the pause comes with each enemyHit (combat/weight.ts)
      this.contactT = CONTACT_HOLD;
      g.cam.shake(heavy ? 0.42 : 0.16);
      this.rig.root.position.addScaledVector(_v.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), -0.04);
    } else if (heavy && !a.ring) {
      // a heavy that finds only ground still lands like one
      const gy = g.world.H.h(fx, fz);
      if (Math.abs(gy - this.pos.y) < 1.5) { g.world.particles.puff(fx, gy + 0.15, fz, 8, 0xd8d2bc, 0.8, 0.6, 0.5); g.cam.shake(0.22); g.sfx('slam', fx, gy, fz, 0.6); }
    }
    // the lamplighter's burning arc lights every brazier it sweeps
    if (a.ring && this.melee === 'staff' && a.kind !== 'light' && index === 0) {
      const n = g.kindleNear(this.pos.x, this.pos.y, this.pos.z, 10.5);
      g.world.particles.ring(this.pos.x, this.pos.y + 0.9, this.pos.z, 0xffb45a, n ? 22 : 8, 0.5, 3);
      if (n >= 3) g.bus.emit('flagSet', { flag: 'burning_arc_done' });
    }
    if (a.ring) g.world.particles.ring(this.pos.x, this.pos.y + 0.8, this.pos.z, this.onFire ? 0xff9a3a : 0xfff0c8, a.range * 2.1, 0.28, 1.6);
  }

  private startRoll(mx: number, mz: number): void {
    const g = this.g;
    if (mx === 0 && mz === 0) { mx = Math.sin(this.yaw); mz = Math.cos(this.yaw); if (this.drawn === 'ranged') { mx = -mx; mz = -mz; } }
    this.rollDir.set(mx, 0, mz);
    if (this.drawn !== 'ranged') this.yaw = Math.atan2(mx, mz);
    this.state = 'roll'; this.rollT = 0; this.rollCd = 0.72; this.atk = null; this.pressing = false; this.charge = 0;
    g.sfx('roll', this.pos.x, this.pos.y, this.pos.z, 0.7);
    g.world.particles.puff(this.pos.x, this.pos.y + 0.15, this.pos.z, 6, 0xd8d2bc, 0.5, 0.5, 0.2);
  }

  // ------------------------------------------------------------ ranged
  private updateRanged(dt: number): void {
    const g = this.g, inp = g.input, w = this.ranged!, d = WEAPON_DATA[w], r = d.ranged!;
    if (this.drawT < 0.4 || this.state !== 'normal') { this.pressing = false; this.charge = 0; g.cam.wantAds = false; return; }
    const down = inp.is('attack') || inp.is('heavy');
    if (down && !this.pressing && this.shotCd <= 0) {
      this.pressing = true; this.pressT = 0;
      g.sfx(w === 'longbow' ? 'bow_draw' : w === 'sling' ? 'sling_whirl' : 'ui_tap', this.pos.x, this.pos.y + 1.3, this.pos.z, 0.7);
    }
    if (this.pressing) {
      this.pressT += dt;
      this.charge = clamp(this.pressT / r.chargeTime, 0, 1);
      g.cam.wantAds = this.pressT > 0.18;
      if (!down) { this.fire(this.pressT < 0.16 ? 0 : this.charge); this.pressing = false; this.charge = 0; g.cam.wantAds = false; }
    } else g.cam.wantAds = false;
  }

  private fire(c: number, skill = false, fan = 0): void {
    const g = this.g, w = this.ranged!, d = WEAPON_DATA[w], r = d.ranged!;
    const cam = g.cam;
    const full = c >= 0.98;
    const move = skill ? d.skill : full ? d.heavy : d.light[this.shotCount % d.light.length];
    const mult = skill ? d.skill.mult : full ? d.heavy.mult : lerp(move.mult, d.heavy.mult * 0.8, c);
    g.aimDir(_dir);
    const right = _v.set(-Math.cos(cam.yaw), 0, Math.sin(cam.yaw));
    const speed = lerp(r.speed[0], r.speed[1], c), grav = 22 * lerp(r.gravity[0], r.gravity[1], c);
    const ox = cam.eye.x + _dir.x * 0.5 + right.x * 0.16, oy = cam.eye.y - 0.12 + _dir.y * 0.5, oz = cam.eye.z + _dir.z * 0.5 + right.z * 0.16;
    const n = skill && w !== 'kettle' ? 1 : r.pellets;
    const spread = ((r.spreadDeg * Math.PI) / 180) * (skill ? 1.25 : 1) * (1 - c * 0.3);
    for (let i = 0; i < n; i++) {
      let dx = _dir.x, dy = _dir.y, dz = _dir.z;
      if (n > 1 || fan) {
        const a = n > 1 ? Math.random() * TAU : 0, rr = n > 1 ? Math.sqrt(Math.random()) * spread * 0.5 : 0;
        const yawOff = Math.cos(a) * rr + fan, pitOff = Math.sin(a) * rr;
        const cy = Math.cos(yawOff), sy = Math.sin(yawOff);
        const nx = dx * cy + dz * sy, nz = dz * cy - dx * sy;
        dx = nx; dz = nz; dy += pitOff;
        const m = Math.hypot(dx, dy, dz); dx /= m; dy /= m; dz /= m;
      }
      g.shoot({ weapon: w, kind: PROJ[w] ?? 'pebble', x: ox, y: oy, z: oz, dx, dy, dz, speed, gravity: grav, power: mult, onFire: this.onFire || w === 'sling', splash: r.splash, skill });
    }
    if (!fan) {
      this.shotCount++; this.sinceShot = 0;
      this.shotCd = skill ? 0.3 : SWING_SECONDS[d.speed] * (w === 'longbow' ? 0.75 : 0.9);
      cam.kick(w === 'kettle' ? 0.05 : 0.02 + c * 0.022, (Math.random() - 0.5) * 0.012);
      cam.shake(w === 'kettle' ? 0.3 : 0.08 + c * 0.14);
      g.sfx(w === 'longbow' ? 'bow_release' : w === 'sling' ? 'sling_throw' : 'kettle_fire', ox, oy, oz, 0.9, 0.95 + c * 0.1);
      if (w === 'kettle') { g.world.particles.flash(ox + _dir.x * 1.5, oy + _dir.y * 1.5 - 0.1, oz + _dir.z * 1.5, 0xffc27a, 0.6, 0.09, 3); g.world.particles.puff(ox + _dir.x * 1.6, oy + _dir.y * 1.6 - 0.1, oz + _dir.z * 1.6, 5, 0xe8e2d8, 0.3, 0.4, 0.6); }
    }
  }

  private rangedSkill(): void {
    const w = this.ranged!;
    if (this.skillCd[w] || this.drawT < 0.4 || this.state !== 'normal') return;
    const d = WEAPON_DATA[w];
    this.skillCd[w] = d.skill.cooldown;
    this.g.skillCalled(d.skill.name);
    if (w === 'kettle') { this.fire(1, true); this.fire(1, true, 0.0001); return; }
    // sling and bow: a fan of five
    for (let i = -2; i <= 2; i++) if (i !== 0) this.fire(1, true, i * (w === 'sling' ? 0.11 : 0.055));
    this.fire(1, true);
  }
}
