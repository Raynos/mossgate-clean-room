// The things that move you: rope lifts, bouncy toadstools, rides along a rail
// (a barrel down the millrace, a quarry bucket, a reed raft) and hanging roots
// to swing on. The world builders register them in data/rigs.ts; this makes
// them work. Everything that carries the body does it through player.override
// and lets go cleanly (jump, arrival, death, or someone else taking over).
//
// Allocation-free per frame: scratch vectors are module-level, prompts are
// built once, and lists are walked by index.
import * as THREE from 'three';
import { buildBucket, buildHangingRoot, buildRaft, buildRideBarrel, buildRope, buildZipTrolley, TROLLEY_HANDS } from '../art/rigprops';
import type { LoopHandle } from '../audio/audio';
import { clamp, damp, dampAngle, easeOutCubic, lerp, TAU } from '../core/math';
import { Shape } from '../render/fx';
import { BOUNCERS, RAILS, SWINGS, ZIPLINES, type Rail, type Swing, type ZipLine } from './data/rigs';
import type { Game, GameSystem } from './game';
import type { InteractPrompt } from './interact';
import { bounceSpeed, landsOnCap, RailPath, rideStep, SWING, swingGrab, swingStep, swingVel, zipStep, ZIP_EASE, RIDE, type P3 } from './rigmath';

/** Everything worth a tweak while playing. */
/**
 * Where the feet of a hero hanging from a rope at height `ropeY` go: `y`, unless the land or a solid (a ledge, a
 * deck, a roof) stands between the rope and the feet: then on top of it. So a rope's end lets the hero go on
 * the floor they land on, never inside it. (It was the surface's height only: a crag's rock ledge took the hero
 * in, and a root under the hills put them up on the land over the cave.)
 */
export function zipFeet(ph: { raycast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number): number }, H: { ground(x: number, y: number, z: number): number }, x: number, ropeY: number, y: number, z: number): number {
  const top = ropeY - 0.2, reach = top - y;
  if (reach > 0) {
    const d = ph.raycast(x, top, z, 0, -1, 0, reach);
    if (d > 1e-3 && d < reach) y = top - d + 0.05;
  }
  return Math.max(y, H.ground(x, ropeY, z) + 0.05);
}

export const RIG_TUNE = {
  /** feet to hands with the arms overhead (the 'glide' pose) */
  armsUp: 2.0,
  /** seconds to hop from where you stood onto a rope, root or ride */
  grabHop: 0.28,
  /** rope lift: length of the hanging body's swing and how fast it settles */
  zipSwingLen: 1.6, zipSwingDamp: 1.6,
  /** rope lift: you may drop off with jump after this long */
  zipLetGoAfter: 0.45,
  /** toadstools: no second bounce within this, and how deep the squash goes */
  bounceCooldown: 0.25, squash: 0.32,
  /** rails: seconds to get up to speed, extra speed per unit of downhill slope */
  railEaseIn: RIDE.easeIn, railSlope: RIDE.slope,
  /** rails: up-speed when you bail out with jump, and hopping off at the end */
  railBailUp: 6.5, railHopOff: 5.2,
  /** rails: seconds before a ride you left floats back to its start */
  railRespawn: 3,
  /** how deep a barrel and a raft ride in the water */
  barrelSink: 0.45, raftSink: 0.08,
  /** the quarry bucket hangs this far below its pulley */
  bucketRope: 3,
  /** swings: stick pump (m/s²), the hop added when you let go, grab reach (m) */
  swingPump: SWING.pump, swingBoost: SWING.boost, swingGrab: SWING.grabRadius,
};

const GRAV_UP = 24;
const ROPE_ID_TROLLEY = 'trolley';

// ---------------------------------------------------------------- locks
const LOCKS = new Map<string, () => boolean>();
/** Gate a rig by id (dungeons: "reach the top first"). Pass null to lift the lock. */
export function rigLock(id: string, locked: (() => boolean) | null): void {
  if (locked) LOCKS.set(id, locked); else LOCKS.delete(id);
}
export function rigLocked(id: string): boolean { const f = LOCKS.get(id); return f ? f() : false; }

// ---------------------------------------------------------------- per-rig state
interface ZipRig {
  def: ZipLine; len: number; ux: number; uy: number; uz: number;
  trolley: THREE.Group;
  /** which end the trolley rests at */
  atB: boolean;
  prompt: InteractPrompt; lockP: InteractPrompt;
}
interface RailRig {
  def: Rail; path: RailPath;
  /** at the pivot for a bucket, at the base otherwise; yawed along the path */
  root: THREE.Group; body: THREE.Group; rope: THREE.Mesh | null;
  /** seconds until a left ride floats home (-1: home) */
  away: number;
  prompt: InteractPrompt; lockP: InteractPrompt;
}
interface SwingRig { def: Swing; dx: number; dz: number; group: THREE.Group; limb: THREE.Group; st: { th: number; w: number }; cool: number; phase: number }

type Mode = 'none' | 'zip' | 'rail' | 'swing';

const _p: P3 = { x: 0, y: 0, z: 0 }, _t: P3 = { x: 0, y: 0, z: 0 };
const _vel = { along: 0, up: 0 };
const SPORE = [0xff9ad5, 0xffe27a, 0x9af5e0, 0xc8a6ff];

export class Rigs implements GameSystem {
  mode: Mode = 'none';
  /** a course holds a boarded ride still at its start until the off */
  hold = false;
  readonly zips: ZipRig[] = [];
  readonly rails: RailRig[] = [];
  readonly swings: SwingRig[] = [];

  private ov = (dt: number): void => this.drive(dt);
  private time = 0;
  /** seconds on the current rig */
  private t = 0;
  private hurtT = 0;
  // grab blend: from where the body was to where the rig holds it
  private from = new THREE.Vector3(); private blend = 1;
  // rope lift
  private zip: ZipRig | null = null; private zipB = false;
  private zs = { s: 0, v: 0 }; private zipSw = { th: 0, w: 0 }; private zipPrevV = 0;
  // rail
  private rail: RailRig | null = null;
  private rs = { s: 0, v: 0 }; private steerS = { o: 0, ov: 0 };
  private roll = 0; private pitch = 0; private spin = 0; private bucketSw = { th: 0, w: 0 }; private steep = false; private prevRailV = 0;
  // swing
  private swing: SwingRig | null = null; private sw = { th: 0, w: 0 }; private face = 1; private prevW = 0;
  // the body's tilt (swing and bucket), kept easing out after letting go
  private tilt = 0; private tiltOut = 0;
  // toadstools
  private prevY = 0; private prevVy = 0; private bounceVy = 0; private bounceCool = 0; private squashT = 9; private squashed = false;
  private landPuff = false;
  // sound
  private wind: LoopHandle; private river: LoopHandle; private raftLoop: LoopHandle;
  private creakT = 0; private fxT = 0;

  constructor(private g: Game) {
    this.wind = g.audio.loop('wind_glide', { volume: 0 });
    this.river = g.audio.loop('river', { volume: 0 });
    this.raftLoop = g.audio.loop('raft', { volume: 0 });
    g.player.rig.root.rotation.order = 'YXZ'; // pitch about the body's own right axis (no change while x is 0)
    this.prevY = g.player.pos.y;
    this.sync();
  }

  // ================================================================ registry
  /** Pick up rigs registered since we last looked (builders may add them late). */
  private sync(): void {
    while (this.zips.length < ZIPLINES.length) this.addZip(ZIPLINES[this.zips.length]);
    while (this.rails.length < RAILS.length) this.addRail(RAILS[this.rails.length]);
    while (this.swings.length < SWINGS.length) this.addSwing(SWINGS[this.swings.length]);
  }

  /** Free to climb onto something? */
  canRide(): boolean {
    const g = this.g, p = g.player;
    return this.mode === 'none' && p.alive && !p.override && !p.frozen && !g.travel.gliding && !g.travel.riding;
  }

  private addZip(def: ZipLine): void {
    const g = this.g;
    const dx = def.b[0] - def.a[0], dy = def.b[1] - def.a[1], dz = def.b[2] - def.a[2], len = Math.hypot(dx, dy, dz) || 1;
    const trolley = buildZipTrolley();
    trolley.name = ROPE_ID_TROLLEY;
    g.engine.scene.add(trolley);
    const r: ZipRig = {
      def, len, ux: dx / len, uy: dy / len, uz: dz / len, trolley, atB: false,
      prompt: { label: def.label, icon: 'arrow' },
      lockP: { label: 'Not yet: reach the top first', sub: def.label, icon: 'lock' },
    };
    this.zips.push(r);
    this.parkTrolley(r);
    const end = (atB: boolean) => {
      const e = atB ? def.b : def.a;
      g.interact.add({
        id: `zip:${def.id}:${atB ? 'b' : 'a'}`, x: e[0], y: e[1] - TROLLEY_HANDS - RIG_TUNE.armsUp, z: e[2], radius: 2.4, priority: 2, reachY: 2.8,
        prompt: () => (this.canRide() ? (rigLocked(def.id) ? r.lockP : r.prompt) : null),
        act: () => { if (rigLocked(def.id)) { g.sfx('ui_error'); return; } this.startZip(r, atB); },
      });
    };
    end(false);
    if (def.twoWay) end(true);
  }

  private parkTrolley(r: ZipRig): void {
    const d = r.def, e = r.atB ? d.b : d.a, k = r.atB ? -0.6 : 0.6;
    r.trolley.position.set(e[0] + r.ux * k, e[1] + r.uy * k, e[2] + r.uz * k);
    r.trolley.rotation.set(0, Math.atan2(r.ux, r.uz), 0);
  }

  private addRail(def: Rail): void {
    const g = this.g;
    if (def.pts.length < 2) { this.rails.push({ def, path: new RailPath(def.pts), root: new THREE.Group(), body: new THREE.Group(), rope: null, away: -1, prompt: { label: def.label }, lockP: { label: def.label } }); return; }
    const root = new THREE.Group(); root.rotation.order = 'YXZ';
    const body = def.kind === 'barrel' ? buildRideBarrel() : def.kind === 'bucket' ? buildBucket() : buildRaft();
    body.rotation.order = 'YXZ';
    root.add(body);
    let rope: THREE.Mesh | null = null;
    if (def.kind === 'bucket') {
      // hung from a pulley block: the root is the pivot, the bucket swings beneath
      rope = buildRope();
      rope.position.set(0, -RIG_TUNE.bucketRope, 0); rope.scale.set(1, RIG_TUNE.bucketRope + 2.5, 1);
      root.add(rope);
      body.position.set(0, -RIG_TUNE.bucketRope - 1.49, 0);
    }
    g.engine.scene.add(root);
    const r: RailRig = { def, path: new RailPath(def.pts), root, body, rope, away: -1, prompt: { label: def.label, icon: def.kind === 'bucket' ? 'arrow' : 'dew' }, lockP: { label: 'Not yet: reach the top first', sub: def.label, icon: 'lock' } };
    this.rails.push(r);
    this.homeRail(r);
    const p0 = def.pts[0];
    g.interact.add({
      id: `rail:${def.id}`, x: p0[0], y: p0[1], z: p0[2], radius: 2.8, priority: 2, reachY: 2.6,
      prompt: () => (this.canRide() && r.away < 0 ? (rigLocked(def.id) ? r.lockP : r.prompt) : null),
      act: () => { if (rigLocked(def.id)) { g.sfx('ui_error'); return; } this.board(r); },
    });
  }

  private addSwing(def: Swing): void {
    const g = this.g;
    const group = new THREE.Group();
    group.position.set(def.pivot[0], def.pivot[1], def.pivot[2]);
    group.rotation.y = def.yaw;
    const limb = buildHangingRoot(def.length, this.swings.length + 1);
    group.add(limb);
    g.engine.scene.add(group);
    this.swings.push({ def, dx: Math.sin(def.yaw), dz: Math.cos(def.yaw), group, limb, st: { th: 0, w: 0 }, cool: 0, phase: this.swings.length * 1.7 });
  }

  // ================================================================ shared
  /** Put the body somewhere kinematically (no collisions) and keep the physics ticking. */
  private place(x: number, y: number, z: number, dt: number): void {
    const p = this.g.player;
    if (this.blend < 1) {
      // the grab: a short hop from where you were
      this.blend = Math.min(1, this.blend + dt / RIG_TUNE.grabHop);
      const k = easeOutCubic(this.blend);
      x = lerp(this.from.x, x, k); z = lerp(this.from.z, z, k);
      y = lerp(this.from.y, y, k) + Math.sin(this.blend * Math.PI) * 0.45;
    }
    if (dt > 1e-4) p.vel.set((x - p.pos.x) / dt, (y - p.pos.y) / dt, (z - p.pos.z) / dt);
    p.pos.set(x, y, z);
    this.g.physics.teleportPlayer(x, y, z);
    this.g.physics.step(dt);
    p.grounded = false; p.airT = 0;
  }

  private begin(mode: Mode): void {
    const g = this.g, p = g.player;
    if (p.drawn === 'ranged') p.swap();
    p.stow(true);
    this.mode = mode; this.t = 0; this.hurtT = 0;
    this.from.copy(p.pos); this.blend = 0;
    p.override = this.ov;
    p.anim.action = '';
  }

  /** Let go of whatever we are on. The caller sets velocities. */
  private end(): void {
    const g = this.g, p = g.player;
    if (p.override === this.ov) p.override = null;
    p.anim.mode = 'none'; p.anim.lean = 0; p.sprinting = false; p.stow(false);
    this.tiltOut = this.tilt; this.tilt = 0;
    this.mode = 'none'; this.zip = null; this.rail = null; this.swing = null;
    this.landPuff = p.alive;
  }

  /** Someone else took the body (a glide popped from the pack, a scene): tidy up without touching it. */
  private drop(): void {
    const p = this.g.player;
    if (this.rail) this.rail.away = RIG_TUNE.railRespawn;
    if (this.swing) { this.swing.cool = 0.6; }
    this.tiltOut = this.tilt; this.tilt = 0;
    this.mode = 'none'; this.zip = null; this.rail = null; this.swing = null;
    p.rig.root.rotation.x = 0;
  }

  /** Called from player.update while we hold the body. */
  private drive(dt: number): void {
    const p = this.g.player;
    if (!p.alive) { this.letGo('dead'); return; }
    this.t += dt;
    if (p.state === 'hurt') { this.hurtT += dt; if (this.hurtT > 0.3) { p.state = 'normal'; this.hurtT = 0; p.anim.action = ''; } }
    else p.anim.action = '';
    if (this.mode === 'zip') this.driveZip(dt);
    else if (this.mode === 'rail') this.driveRail(dt);
    else if (this.mode === 'swing') this.driveSwing(dt);
    else if (p.override === this.ov) p.override = null;
  }

  /** Let go: 'jump' (bail), 'end' (arrived), 'dead'. */
  letGo(how: 'jump' | 'end' | 'dead'): void {
    const g = this.g, p = g.player;
    const m = this.mode;
    if (m === 'none') return;
    const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    if (m === 'zip') {
      const v = this.zs.v;
      if (how === 'dead') p.vel.set(0, 0, 0);
      else p.vel.set(fx * v * (how === 'end' ? 0.35 : 0.85), how === 'end' ? 1.5 : 3.2, fz * v * (how === 'end' ? 0.35 : 0.85));
      g.sfx('rope_creak', p.pos.x, p.pos.y + 2, p.pos.z, 0.6, 1.3);
      if (this.zip) { this.zip.atB = how === 'end' ? !this.zipB : this.zipB; this.parkTrolley(this.zip); }
    } else if (m === 'rail' && this.rail) {
      const r = this.rail, v = this.rs.v;
      r.path.at(this.rs.s, _p, _t);
      if (how === 'dead') p.vel.set(0, 0, 0);
      else if (how === 'end') p.vel.set(_t.x * Math.min(v, 4), RIG_TUNE.railHopOff, _t.z * Math.min(v, 4));
      else p.vel.set(_t.x * v, RIG_TUNE.railBailUp, _t.z * v);
      r.away = RIG_TUNE.railRespawn;
      if (how !== 'dead') g.sfx('jump', p.pos.x, p.pos.y, p.pos.z, 0.7);
      if (r.def.kind !== 'bucket') g.world.particles.puff(p.pos.x, p.pos.y + 0.3, p.pos.z, 6, 0xdff4ff, 1.2, 0.6, 0.6);
    } else if (m === 'swing' && this.swing) {
      const s = this.swing, Le = s.def.length + SWING.reach;
      swingVel(this.sw, Le, _vel);
      if (how === 'dead') p.vel.set(0, 0, 0);
      else p.vel.set(s.dx * _vel.along, _vel.up + RIG_TUNE.swingBoost, s.dz * _vel.along);
      // the root swings on without you
      s.st.th = this.sw.th; s.st.w = (this.sw.w * Le) / s.def.length * 0.6; s.cool = 0.6;
      if (how !== 'dead') {
        g.sfx('jump', p.pos.x, p.pos.y, p.pos.z, 0.7, 1.1);
        g.sfx('rope_creak', p.pos.x, p.pos.y + 2, p.pos.z, 0.5, 1.2);
        g.world.particles.leaves(p.pos.x, p.pos.y + RIG_TUNE.armsUp, p.pos.z, 5, 0x7fa850, 1.5);
      }
    }
    this.end();
  }

  // ================================================================ rope lifts
  private startZip(r: ZipRig, fromB: boolean): void {
    const g = this.g, p = g.player;
    if (!this.canRide()) return;
    this.begin('zip');
    this.zip = r; this.zipB = fromB;
    this.zs.s = 0; this.zs.v = ZIP_EASE.grab; this.zipPrevV = this.zs.v;
    this.zipSw.th = 0; this.zipSw.w = 0;
    r.atB = fromB; this.parkTrolley(r);
    g.sfx('rope_creak', p.pos.x, p.pos.y + 2, p.pos.z, 0.9);
    g.sfx('swing_light', p.pos.x, p.pos.y + 2, p.pos.z, 0.5, 0.8);
    g.cam.shake(0.1);
  }

  private driveZip(dt: number): void {
    const g = this.g, p = g.player, r = this.zip!, d = r.def, inp = g.input;
    const arrived = zipStep(this.zs, dt, r.len, d.speed);
    const sgn = this.zipB ? -1 : 1, e = this.zipB ? d.b : d.a, s = this.zs.s;
    const ux = r.ux * sgn, uy = r.uy * sgn, uz = r.uz * sgn;
    const rx = e[0] + ux * s, ry = e[1] + uy * s, rz = e[2] + uz * s;
    // the body lags behind the trolley as it speeds up and swings ahead as it brakes
    const acc = (this.zs.v - this.zipPrevV) / Math.max(dt, 1e-4);
    this.zipPrevV = this.zs.v;
    swingStep(this.zipSw, dt, RIG_TUNE.zipSwingLen, -acc, RIG_TUNE.zipSwingDamp, 0.7);
    const fl = Math.hypot(ux, uz) || 1, fx = ux / fl, fz = uz / fl;
    const hang = TROLLEY_HANDS + RIG_TUNE.armsUp, th = this.zipSw.th;
    const wob = Math.sin(this.time * 1.7) * 0.05 * Math.min(1, this.zs.v / 4);
    let x = rx + fx * Math.sin(th) * hang * 0.6 - fz * wob, y = ry - Math.cos(th) * hang, z = rz + fz * Math.sin(th) * hang * 0.6 + fx * wob;
    y = zipFeet(g.physics, g.world.H, x, ry, y, z);
    this.place(x, y, z, dt);
    p.yaw = dampAngle(p.yaw, Math.atan2(fx, fz), 10, dt);
    this.tilt = 0;
    const a = p.anim;
    a.mode = 'glide'; a.lean = wob * 4;
    p.sprinting = this.zs.v > 8;
    // the trolley rides the rope above the hands, tipping with the swing
    r.trolley.position.set(rx, ry, rz);
    r.trolley.rotation.set(th * 0.5, Math.atan2(fx, fz), 0);
    // whirr, creak and a few fibres off the pulley
    this.creakT -= dt;
    if (this.creakT <= 0) { this.creakT = 0.5 + Math.random() * 0.5; g.sfx('rope_creak', rx, ry, rz, 0.25 + Math.min(0.3, this.zs.v * 0.03), 0.9 + this.zs.v * 0.03); }
    this.fxT -= dt;
    if (this.fxT <= 0 && this.zs.v > 4) {
      this.fxT = 0.05;
      g.world.particles.emit({ x: rx, y: ry - 0.05, z: rz, vx: -ux * 2 + (Math.random() - 0.5), vy: 0.5 + Math.random(), vz: -uz * 2 + (Math.random() - 0.5), life: 0.4, size: 0.04, sizeEnd: 0.01, color: 0xffe2a0, glow: 2, additive: true, gravity: 6, shape: Shape.Spark, stretch: 1.2 });
    }
    if (arrived) this.letGo('end');
    else if (this.t > RIG_TUNE.zipLetGoAfter && this.blend >= 1 && inp.pressed('jump')) this.letGo('jump');
  }

  // ================================================================ rails
  /** Rails whose first point is within `r` of (x, z). */
  railNear(x: number, z: number, r: number): Rail | null {
    let best: Rail | null = null, bd = r;
    for (let i = 0; i < RAILS.length; i++) { const p0 = RAILS[i].pts[0]; if (!p0) continue; const d = Math.hypot(p0[0] - x, p0[2] - z); if (d < bd) { bd = d; best = RAILS[i]; } }
    return best;
  }

  /** Board a rail by id (courses use this at their countdown). */
  ride(id: string): boolean {
    this.sync();
    for (let i = 0; i < this.rails.length; i++) if (this.rails[i].def.id === id) { const r = this.rails[i]; if (r.def.pts.length < 2 || !this.canRide()) return false; r.away = -1; this.homeRail(r); this.board(r); return true; }
    return false;
  }

  private board(r: RailRig): void {
    const g = this.g, p = g.player;
    if (!this.canRide() || r.def.pts.length < 2) return;
    this.begin('rail');
    this.rail = r;
    this.rs.s = 0; this.rs.v = 0; this.prevRailV = 0; this.steerS.o = 0; this.steerS.ov = 0;
    this.roll = 0; this.pitch = 0; this.spin = 0; this.bucketSw.th = 0; this.bucketSw.w = 0; this.steep = false;
    r.path.at(0, _p, _t);
    p.yaw = Math.atan2(_t.x, _t.z);
    // the lens behind the rider, looking down the ride: boarding faced you into the camera (CRITIC-R1 D09)
    g.cam.face(p.yaw, -0.18);
    g.sfx(r.def.kind === 'bucket' ? 'rope_creak' : 'barrel_bump', _p.x, _p.y, _p.z, 0.9);
    if (r.def.kind !== 'bucket') g.sfx('splash', _p.x, _p.y, _p.z, 0.5, 1.2);
    g.cam.shake(0.1);
  }

  /** Where the ride's base sits at s, offset sideways by o; written to _p, tangent to _t. Returns the water height or -Infinity. */
  private railBase(r: RailRig, s: number, o: number): number {
    r.path.at(s, _p, _t);
    const fl = Math.hypot(_t.x, _t.z) || 1, rx = -_t.z / fl, rz = _t.x / fl;
    _p.x += rx * o; _p.z += rz * o;
    if (r.def.kind === 'bucket') return -Infinity;
    const wy = this.g.world.waterAt(_p.x, _p.z, _p.y); // pass the height: the raft floats on the still water under the hills
    if (wy > _p.y - 1.5 && wy < _p.y + 1.5) { _p.y = wy - (r.def.kind === 'barrel' ? RIG_TUNE.barrelSink : RIG_TUNE.raftSink); return wy; }
    return -Infinity;
  }

  private homeRail(r: RailRig): void {
    if (r.def.pts.length < 2) return;
    this.railBase(r, 0, 0);
    const yaw = Math.atan2(_t.x, _t.z);
    r.root.rotation.set(0, yaw, 0);
    if (r.def.kind === 'bucket') r.root.position.set(_p.x, _p.y + RIG_TUNE.bucketRope + 1.49, _p.z);
    else r.root.position.set(_p.x, _p.y, _p.z);
    r.body.rotation.set(0, 0, 0);
  }

  private driveRail(dt: number): void {
    const g = this.g, p = g.player, r = this.rail!, d = r.def, inp = g.input, cam = g.cam;
    const kind = d.kind;
    // speed and steering (rigmath rideStep): ease in, quicker downhill, held still while a course
    // counts down; on the water the stream flings the barrel to the outside of a bend
    r.path.at(this.rs.s, _p, _t);
    const slope = -_t.y;
    // steering against the path's side
    let lateral = 0;
    if (!this.hold && inp.moving) {
      const f = cam.flat, ix = inp.moveX, iy = inp.moveY;
      const mx = f.x * iy - f.z * ix, mz = f.z * iy + f.x * ix;
      const fl = Math.hypot(_t.x, _t.z) || 1;
      lateral = clamp(mx * (-_t.z / fl) + mz * (_t.x / fl), -1, 1);
    }
    const bump = rideStep(this.rs, this.steerS, r.path, d.speed, d.sway, lateral, this.hold, kind === 'barrel', dt);
    const acc = (this.rs.v - this.prevRailV) / Math.max(dt, 1e-4);
    this.prevRailV = this.rs.v;
    const water = this.railBase(r, this.rs.s, this.steerS.o);
    const yaw = Math.atan2(_t.x, _t.z);
    const turn = r.path.turn(this.rs.s);
    this.roll = damp(this.roll, clamp(-turn * this.rs.v * 0.4 - this.steerS.ov * 0.12, -0.35, 0.35), 5, dt);
    this.pitch = damp(this.pitch, clamp(-Math.asin(clamp(_t.y, -1, 1)) * 0.7, -0.5, 0.5), 4, dt);
    const tm = this.time;
    let bob = 0;
    if (kind !== 'bucket') bob = (Math.sin(tm * 2.3) * 0.05 + Math.sin(tm * 3.7 + 1) * 0.03) * (water > -Infinity ? 1 : 0.3);
    let x = _p.x, y = _p.y + bob, z = _p.z;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    if (kind === 'bucket') {
      // the bucket swings under its pulley: lags as it speeds up, sways when steered
      swingStep(this.bucketSw, dt, RIG_TUNE.bucketRope + 1.5, -acc, 0.5, 0.6);
      const th = this.bucketSw.th + Math.sin(tm * 1.1) * 0.03;
      const px = _p.x, py = _p.y + RIG_TUNE.bucketRope + 1.49, pz = _p.z, down = RIG_TUNE.bucketRope + 1.49 - 0.07;
      x = px + fx * Math.sin(th) * down; y = py - Math.cos(th) * down; z = pz + fz * Math.sin(th) * down;
      r.root.position.set(px, py, pz); r.root.rotation.set(th, yaw, this.roll * 0.5);
      this.tilt = th;
    } else {
      r.root.position.set(_p.x, _p.y + bob, _p.z);
      r.root.rotation.set(this.pitch, yaw, this.roll);
      if (kind === 'barrel') { this.spin += (0.6 + Math.abs(this.steerS.ov) * 0.9 + this.rs.v * 0.05) * dt; r.body.rotation.set(0, this.spin, Math.sin(tm * 2.1) * 0.05); }
      else r.body.rotation.set(0, 0, Math.sin(tm * 1.6) * 0.03);
      y += kind === 'barrel' ? 0.08 : 0.22;
      this.tilt = this.pitch;
    }
    this.place(x, y, z, dt);
    p.yaw = dampAngle(p.yaw, yaw, 8, dt);
    const a = p.anim;
    a.mode = kind === 'barrel' ? 'sit' : kind === 'bucket' ? 'glide' : 'sweep';
    a.lean = this.roll * 2;
    p.sprinting = this.rs.v > d.speed * 1.3;

    // ---- splash, sway and wake
    const part = g.world.particles;
    if (bump > 1.1) {
      g.sfx(kind === 'bucket' ? 'hit_wood' : 'barrel_bump', x, y, z, clamp(bump / 3, 0.4, 1));
      cam.shake(0.12);
      if (water > -Infinity) for (let i = 0; i < 6; i++) part.emit({ x: x + (Math.random() - 0.5), y: water + 0.1, z: z + (Math.random() - 0.5), vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 2, vz: (Math.random() - 0.5) * 3, life: 0.6, size: 0.12, sizeEnd: 0.04, color: 0xe8f6ff, alpha: 0.8, gravity: 12, shape: Shape.Drop, lit: true });
    }
    if (water > -Infinity) {
      if (slope > 0.25) this.steep = true;
      else if (this.steep && slope < 0.08) {
        // came down off the weir
        this.steep = false;
        g.sfx('splash', x, y, z, 1, 0.9); cam.shake(0.3); g.hitstop(0.04);
        for (let i = 0; i < 16; i++) { const an = Math.random() * TAU, sp = 1.5 + Math.random() * 3; part.emit({ x: x + Math.cos(an) * 0.5, y: water + 0.1, z: z + Math.sin(an) * 0.5, vx: Math.cos(an) * sp, vy: 3 + Math.random() * 3, vz: Math.sin(an) * sp, life: 0.8, size: 0.15, sizeEnd: 0.05, color: 0xe8f6ff, alpha: 0.85, gravity: 12, shape: Shape.Drop, lit: true }); }
        part.emit({ x, y: water + 0.04, z, life: 0.9, size: 0.6, sizeEnd: 3.5, color: 0xdff4ff, alpha: 0.6, shape: Shape.Ring, lit: true, flat: true });
      }
      this.fxT -= dt;
      if (this.fxT <= 0 && this.rs.v > 0.5) {
        this.fxT = kind === 'raft' ? 0.07 : 0.11;
        const rx = -fz, rz = fx, w = kind === 'raft' ? 0.75 : 0.55;
        for (let sd = -1; sd <= 1; sd += 2) {
          const bx = x - fx * (kind === 'raft' ? 1.4 : 0.4) + rx * w * sd, bz = z - fz * (kind === 'raft' ? 1.4 : 0.4) + rz * w * sd;
          part.emit({ x: bx, y: water + 0.03, z: bz, vx: rx * sd * 0.8 - fx * 0.3, vy: 0, vz: rz * sd * 0.8 - fz * 0.3, life: kind === 'raft' ? 1.4 : 0.8, size: 0.25, sizeEnd: kind === 'raft' ? 1.6 : 1.0, color: 0xdff4ff, alpha: 0.5, drag: 0.8, shape: Shape.Ring, lit: true, flat: true });
        }
        if (kind === 'barrel' && Math.random() < 0.5) part.emit({ x: x + (Math.random() - 0.5) * 0.9, y: water + 0.05, z: z + (Math.random() - 0.5) * 0.9, vx: (Math.random() - 0.5) * 1.5, vy: 1.5 + Math.random() * 1.5, vz: (Math.random() - 0.5) * 1.5, life: 0.5, size: 0.09, sizeEnd: 0.03, color: 0xe8f6ff, alpha: 0.8, gravity: 12, shape: Shape.Drop, lit: true });
      }
    } else if (kind === 'bucket') {
      this.creakT -= dt;
      if (this.creakT <= 0) { this.creakT = 0.7 + Math.random() * 0.6; g.sfx('rope_creak', x, y + 2, z, 0.35 + Math.min(0.3, this.rs.v * 0.04), 0.8 + this.rs.v * 0.04); }
    }

    if (this.rs.s >= r.path.length - 0.02 && !this.hold) this.letGo('end');
    else if (!this.hold && this.t > 0.5 && this.blend >= 1 && inp.pressed('jump')) this.letGo('jump');
  }

  private updateRails(dt: number): void {
    const g = this.g, p = g.player, part = g.world.particles;
    for (let i = 0; i < this.rails.length; i++) {
      const r = this.rails[i];
      if (r.def.pts.length < 2) continue;
      const near = Math.abs(r.root.position.x - p.pos.x) < 200 && Math.abs(r.root.position.z - p.pos.z) < 200;
      r.root.visible = near;
      if (r === this.rail) continue;
      if (r.away >= 0) {
        r.away -= dt;
        // left behind: it floats where it is, then pops home
        if (r.away < 0) {
          part.puff(r.root.position.x, r.root.position.y + 0.5, r.root.position.z, 8, 0xd8d2bc, 1.2, 0.8, 0.5);
          this.homeRail(r);
          part.puff(r.root.position.x, r.root.position.y + 0.5, r.root.position.z, 10, 0xfff3d0, 1.2, 0.8, 0.6);
        } else if (r.away < 0.4) r.root.scale.setScalar(Math.max(0.05, r.away / 0.4));
        continue;
      }
      r.root.scale.setScalar(1);
      if (!near || r.def.kind === 'bucket') continue;
      // bobbing at its mooring
      const bob = Math.sin(this.time * 1.8 + i) * 0.04;
      this.railBase(r, 0, 0);
      r.root.position.y = _p.y + bob;
      r.body.rotation.z = Math.sin(this.time * 1.3 + i) * 0.04;
    }
  }

  // ================================================================ swings
  private updateSwings(dt: number): void {
    const g = this.g, p = g.player;
    const free = this.canRide() && !p.grounded && p.airT > 0.05;
    const reach = RIG_TUNE.swingGrab;
    for (let i = 0; i < this.swings.length; i++) {
      const s = this.swings[i], d = s.def;
      s.cool -= dt;
      const dx = d.pivot[0] - p.pos.x, dz = d.pivot[2] - p.pos.z;
      const near = Math.abs(dx) < 150 && Math.abs(dz) < 150;
      s.group.visible = near;
      if (s === this.swing) { s.limb.rotation.x = -this.sw.th; continue; }
      if (!near) continue;
      // swaying in the draught, settling after a ride
      swingStep(s.st, dt, d.length, Math.sin(this.time * 0.9 + s.phase) * 0.35, 0.5);
      s.limb.rotation.x = -s.st.th;
      if (!free || s.cool > 0) continue;
      // grab: the resting tip within reach of the body (feet+0.6 .. hands)
      const tx = d.pivot[0], ty = d.pivot[1] - d.length, tz = d.pivot[2];
      const cy = clamp(ty, p.pos.y + 0.6, p.pos.y + RIG_TUNE.armsUp);
      const ex = tx - p.pos.x, ey = ty - cy, ez = tz - p.pos.z;
      if (ex * ex + ey * ey + ez * ez <= reach * reach) { this.grabSwing(s); return; }
    }
  }

  private grabSwing(s: SwingRig): void {
    const g = this.g, p = g.player, d = s.def;
    this.begin('swing');
    this.swing = s;
    const Le = d.length + SWING.reach;
    const hx = p.pos.x - d.pivot[0], hy = p.pos.y + RIG_TUNE.armsUp - d.pivot[1], hz = p.pos.z - d.pivot[2];
    const along = hx * s.dx + hz * s.dz, vAlong = p.vel.x * s.dx + p.vel.z * s.dz;
    swingGrab(along, -hy, vAlong, Math.min(p.vel.y, 2), Le, this.sw);
    this.prevW = this.sw.w;
    // face the way you were going along the swing
    const fa = Math.abs(vAlong) > 0.5 ? vAlong : Math.sin(p.yaw) * s.dx + Math.cos(p.yaw) * s.dz;
    this.face = fa >= 0 ? 1 : -1;
    const tx = d.pivot[0], ty = d.pivot[1] - d.length, tz = d.pivot[2];
    g.sfx('rope_creak', tx, ty, tz, 0.9, 0.9);
    g.sfx('swing_light', tx, ty, tz, 0.6, 0.7);
    g.world.particles.leaves(tx, ty, tz, 7, 0x7fa850, 1.6);
    g.cam.shake(0.12);
    g.hitstop(0.035);
  }

  private driveSwing(dt: number): void {
    const g = this.g, p = g.player, s = this.swing!, d = s.def, inp = g.input, cam = g.cam;
    const Le = d.length + SWING.reach;
    let drive = 0;
    if (inp.moving) {
      const f = cam.flat, ix = inp.moveX, iy = inp.moveY;
      const mx = f.x * iy - f.z * ix, mz = f.z * iy + f.x * ix, m = Math.hypot(mx, mz) || 1;
      drive = clamp((mx * s.dx + mz * s.dz) / m, -1, 1) * Math.min(1, Math.hypot(ix, iy)) * RIG_TUNE.swingPump;
    }
    swingStep(this.sw, dt, Le, drive);
    const th = this.sw.th, st = Math.sin(th), ct = Math.cos(th), R = d.length + RIG_TUNE.armsUp;
    this.place(d.pivot[0] + s.dx * st * R, d.pivot[1] - ct * R, d.pivot[2] + s.dz * st * R, dt);
    p.yaw = dampAngle(p.yaw, this.face > 0 ? d.yaw : d.yaw + Math.PI, 12, dt);
    this.tilt = this.blend < 1 ? -th * this.face * this.blend : -th * this.face;
    const a = p.anim;
    a.mode = 'glide'; a.lean = 0;
    // a creak at each end of the swing, a rush through the bottom
    const w = this.sw.w;
    if (Math.sign(w) !== Math.sign(this.prevW) && Math.abs(th) > 0.35) g.sfx('rope_creak', d.pivot[0], d.pivot[1] - d.length, d.pivot[2], 0.35, 0.85 + Math.random() * 0.2);
    if (Math.sign(th) !== Math.sign(th - w * dt) && Math.abs(w) * Le > 5) { g.sfx('swing_light', p.pos.x, p.pos.y + 1, p.pos.z, clamp(Math.abs(w) * Le * 0.06, 0.2, 0.7), 0.7 + Math.abs(w) * 0.1); }
    this.prevW = w;
    if (this.t > 0.2 && this.blend >= 1 && inp.pressed('jump')) this.letGo('jump');
  }

  // ================================================================ toadstools
  private updateBounce(dt: number): void {
    const g = this.g, p = g.player, inp = g.input;
    this.bounceCool -= dt;
    // keep the throw whole: a jump released (or a coyote hop) must not cut it short
    if (this.bounceVy > 0) {
      this.bounceVy -= GRAV_UP * dt;
      if (p.override || p.grounded || this.bounceVy <= 0 || p.vel.y === 0) this.bounceVy = 0;
      else if (p.vel.y < this.bounceVy - 0.6) p.vel.y = this.bounceVy;
    }
    if (!BOUNCERS.length || this.bounceCool > 0 || p.override || !p.alive || g.travel.gliding || g.travel.riding) return;
    const falling = this.prevVy < -0.5 || p.vel.y < -0.5;
    for (let i = 0; i < BOUNCERS.length; i++) {
      const b = BOUNCERS[i];
      if (!landsOnCap(p.pos.x, p.pos.z, this.prevY, p.pos.y, falling, b.x, b.y, b.z, b.r)) continue;
      const held = inp.is('jump');
      const vy = bounceSpeed(b.power, held);
      if (p.pos.y < b.y) { p.pos.y = b.y + 0.02; g.physics.teleportPlayer(p.pos.x, p.pos.y, p.pos.z); }
      p.vel.y = vy; p.grounded = false; p.airT = 0.01;
      this.bounceVy = vy; this.bounceCool = RIG_TUNE.bounceCooldown; this.squashT = 0;
      g.sfx('bounce', b.x, b.y, b.z, 0.95, clamp(1.15 - (b.power - 8.6) * 0.025, 0.7, 1.3) * (0.96 + Math.random() * 0.08));
      if (held) g.sfx('jump', p.pos.x, p.pos.y, p.pos.z, 0.5, 1.2);
      g.cam.shake(0.08 + Math.min(0.2, b.power * 0.006)); g.cam.land(8);
      const part = g.world.particles;
      part.ring(b.x, b.y + 0.05, b.z, 0xfff0c8, b.r * 2.6, 0.35, 1.6);
      for (let k = 0; k < 18; k++) {
        const an = Math.random() * TAU, rr = b.r * (0.4 + Math.random() * 0.6), sp = 0.6 + Math.random() * 1.6;
        part.emit({ x: b.x + Math.cos(an) * rr, y: b.y + 0.1, z: b.z + Math.sin(an) * rr, vx: Math.cos(an) * sp, vy: 1 + Math.random() * 2.5, vz: Math.sin(an) * sp, life: 1.2 + Math.random(), size: 0.07 + Math.random() * 0.05, sizeEnd: 0.02, color: SPORE[k % SPORE.length], glow: 1.8, alpha: 0.9, gravity: -0.3, drag: 1.6, shape: Shape.Soft, additive: true });
      }
      break;
    }
  }

  // ================================================================ frame
  update(dt: number): void {
    if (dt <= 0) return;
    const g = this.g, p = g.player;
    this.time += dt;
    this.sync();
    if (this.mode !== 'none' && p.override !== this.ov) this.drop();
    this.updateBounce(dt);
    this.updateSwings(dt);
    this.updateRails(dt);

    // ---- the body: squash and stretch off a cap, tilt on a swing or a bucket, roll on a ride
    const root = p.rig.root;
    if (this.squashT < 0.9) {
      this.squashT += dt;
      const s = 1 - RIG_TUNE.squash * Math.cos(this.squashT * 22) * Math.exp(-this.squashT * 7), w = 1 / Math.sqrt(s);
      root.scale.set(w, s, w); this.squashed = true;
    } else if (this.squashed) { root.scale.set(1, 1, 1); this.squashed = false; }
    if (this.mode === 'swing' || (this.mode === 'rail' && this.rail?.def.kind === 'bucket')) root.rotation.x = this.tilt;
    else if (this.mode === 'rail') { root.rotation.x = this.tilt * 0.5; root.rotation.z = -this.roll * 0.6; }
    else if (this.tiltOut !== 0) { this.tiltOut = Math.abs(this.tiltOut) < 0.01 ? 0 : damp(this.tiltOut, 0, 10, dt); root.rotation.x = this.tiltOut; }

    // ---- a puff where you come down
    if (this.landPuff && p.grounded) {
      this.landPuff = false;
      g.world.particles.puff(p.pos.x, p.pos.y + 0.1, p.pos.z, 10, p.inWater > 0.2 ? 0xdff4ff : 0xd8d2bc, 1.3, 0.7, 0.4);
    } else if (this.landPuff && this.mode !== 'none') this.landPuff = false;

    // ---- sound beds
    const zipV = this.mode === 'zip' ? this.zs.v : this.mode === 'swing' ? Math.abs(this.sw.w) * ((this.swing?.def.length ?? 0) + SWING.reach) : 0;
    this.wind.set({ volume: zipV > 1 ? clamp(0.1 + zipV * 0.04, 0, 0.6) : 0, pitch: 0.8 + zipV * 0.04 });
    const rk = this.mode === 'rail' ? this.rail!.def.kind : null;
    this.river.set({ volume: rk === 'barrel' ? clamp(0.25 + this.rs.v * 0.1, 0, 0.8) : 0, pitch: 0.8 + this.rs.v * 0.08 });
    this.raftLoop.set({ volume: rk === 'raft' ? clamp(0.2 + this.rs.v * 0.12, 0, 0.8) : 0, pitch: 0.8 + this.rs.v * 0.1 });

    this.prevY = p.pos.y; this.prevVy = p.vel.y;
  }
}
