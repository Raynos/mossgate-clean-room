// Every way across: thistledown on the wind, and a boar at full gallop.
//   Glide: pick a seed head from a giant thistle on a hilltop, jump, press
//   jump again in the air. You fly where the camera looks: look down to dive,
//   look up to float. Fires throw up a thermal.
//   Boar: offer the wild boar a treat and stand your ground when he charges.
//   Three times and he is yours: the mount button whistles him up anywhere
//   above ground.
import * as THREE from 'three';
import { Boar, buildParasol, buildThistle, fluffMaterial, plantMat } from '../art/mounts';
import { angleDelta, clamp, damp, lerp, TAU } from '../core/math';
import type { LoopHandle } from '../audio/audio';
import { castShadow } from '../render/engine';
import { Shape } from '../render/fx';
import { zoneAt } from '../world/layout';
import { POI_AT } from './data/population';
import type { Game, GameSystem } from './game';
import type { InteractHandle } from './interact';

const GRAV_UP = 24, GRAV_DOWN = 31;
const TROT = 12.5, CHARGE = 16.5, BOAR_JUMP = 10.8;
const GLIDE_SECONDS = 46;

interface Patch { x: number; y: number; z: number; yaw: number; plant: THREE.Mesh; head: THREE.Mesh; ripe: number }
export interface Updraft { x: number; y: number; z: number; r: number; h: number; power: number }
type Tame = 'graze' | 'notice' | 'backoff' | 'paw' | 'charge' | 'skid' | 'sniff' | 'past' | 'friends';

const _v = new THREE.Vector3();

export class Travel implements GameSystem {
  // ---- thistledown
  readonly patches: Patch[] = [];
  /** extra columns of rising air (the under-hill halls add theirs) */
  readonly updrafts: Updraft[] = [];
  /** a seed head in hand, ready to open */
  holding = false;
  gliding = false;
  /** seconds in the air under this head */
  glideT = 0;
  private glideV = 0; private bank = 0; private open = 0; private fluffT = 0; private hurtT = 0;
  private parasol: THREE.Mesh;
  private wind: LoopHandle;
  private thistle = buildThistle();
  private told = false;

  // ---- boar
  riding = false;
  /** on a borrowed boar (the Boar Run): no taming needed, no dismount */
  loaner = false;
  private boar: Boar | null = null;        // the one you ride
  private wild: Boar | null = null;        // the one you win over
  private sty: Boar | null = null;         // yours, at home in the Hollow
  private boarSpot: InteractHandle | null = null;
  private boarAt = new THREE.Vector3(); private boarYaw = 0; private boarOut = 0; private boarIn = -1;
  private rideV = 0; private rideLean = 0; private ramT = 0; private stepPh = 0; private mountT = 9; private boost = 0;
  private hooves: LoopHandle;
  private wildAt = new THREE.Vector3(); private wildYaw = 0; private wildHome = new THREE.Vector3(); private wildGoal = new THREE.Vector3(); private wildT = 0;
  private tame: Tame = 'graze'; private tameT = 0; private trust = 0; private stood = new THREE.Vector3(); private wildV = 0;

  constructor(private g: Game) {
    this.wind = g.audio.loop('wind_glide', { volume: 0 });
    this.hooves = g.audio.loop('boar_gallop', { volume: 0 });
    this.parasol = new THREE.Mesh(buildParasol(), fluffMaterial());
    this.parasol.visible = false; this.parasol.frustumCulled = false;
    g.player.rig.root.add(this.parasol);
    this.plantThistles();
    this.setUpBoars();
    const before = g.itemFx;
    g.itemFx = (fx) => {
      before(fx);
      if (fx.glide) this.takeHead(true);
      if (fx.boarTreat) { if (this.riding) { this.boost = 7; g.sfx('boar_squeal', this.boarAt.x, this.boarAt.y, this.boarAt.z); g.hud.toast('He smells the treat. Hold on!', 'good'); } else g.hud.toast('Tastes of turnip. The boars like them better.', 'info'); }
    };
  }

  // ================================================================ thistles
  private plantThistles(): void {
    const g = this.g, H = g.world.H;
    // hilltops: higher than everything 40 m around
    const found: { x: number; z: number; p: number }[] = [];
    for (let x = -230; x <= 230; x += 10) for (let z = -230; z <= 230; z += 10) {
      const h = H.h(x, z);
      if (h < g.world.waterAt(x, z) + 1 || zoneAt(x, z) === 'hollow') continue;
      let ring = 0, top = true;
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; const r1 = H.h(x + Math.cos(a) * 14, z + Math.sin(a) * 14), r2 = H.h(x + Math.cos(a) * 40, z + Math.sin(a) * 40); if (r1 > h + 0.3) top = false; ring += r2; }
      if (top) found.push({ x, z, p: h - ring / 8 });
    }
    found.sort((a, b) => b.p - a.p);
    const keep: { x: number; z: number }[] = [{ x: -148, z: -177 }, { x: -66, z: -110 }];
    const far = (c: { x: number; z: number }, d: number) => keep.every((k) => Math.hypot(k.x - c.x, k.z - c.z) > d);
    // one within a short walk of the Hollow, for the first lesson: on Thistle Hill, where Thistledown and Tusk points
    const hill = POI_AT.thistle_hill;
    const near = hill ? { x: hill[0], z: hill[1] } : found.find((c) => Math.hypot(c.x, c.z) < 135 && Math.hypot(c.x, c.z) > 45);
    if (near) keep.push(near);
    for (const c of found) { if (keep.length >= 20) break; if (c.p > 4 && far(c, 62)) keep.push(c); }
    for (const c of keep) this.addPatch(c.x, H.h(c.x, c.z), c.z);
  }

  /** Grow a giant thistle here. */
  addPatch(x: number, y: number, z: number): Patch {
    const g = this.g, t = this.thistle, yaw = (x * 12.9898 + z * 78.233) % TAU;
    const plant = castShadow(new THREE.Mesh(t.plant, plantMat())), head = new THREE.Mesh(t.head, fluffMaterial());
    plant.position.set(x, y - 0.05, z); plant.rotation.y = yaw;
    _v.copy(t.headAt).applyAxisAngle(_v.clone().set(0, 1, 0), yaw);
    head.position.set(x + _v.x, y + _v.y, z + _v.z); head.rotation.y = yaw;
    g.engine.scene.add(plant, head);
    const p: Patch = { x, y, z, yaw, plant, head, ripe: 1 };
    this.patches.push(p);
    g.physics.addProps([{ type: 'cyl', x, y: y + 1, z, r: 0.16, hh: 1 }]);
    // a hilltop thistle can grow at a beacon's foot (Sedge Tor's does): with a flame in hand, the cold fire is what you came for
    const fires = [...g.world.fires.all()].filter((f) => !f.under && Math.hypot(f.pos.x - x, f.pos.z - z) < 9);
    g.interact.add({
      id: `thistle:${this.patches.length}`, x, y, z, radius: 2.6, priority: 2, reachY: 3,
      prompt: () => (p.ripe < 1 || this.gliding || this.riding || (g.player.flame > 0 && fires.some((f) => !f.lit)) ? null : this.holding ? { label: 'Thistledown', sub: 'You already have a seed head', icon: 'glide' } : { label: 'Pick a seed head', icon: 'glide' }),
      act: () => { if (!this.holding && p.ripe >= 1) { p.ripe = 0; this.takeHead(false, head.position); } },
    });
    return p;
  }

  /** A seed head in hand: picked off a plant, or popped from a folded seed. */
  private takeHead(fromPack: boolean, at?: THREE.Vector3): void {
    const g = this.g, p = g.player;
    this.holding = true; this.glideT = 0;
    g.sfx('thistle_grab', p.pos.x, p.pos.y + 1.5, p.pos.z);
    const x = at?.x ?? p.pos.x, y = at?.y ?? p.pos.y + 1.6, z = at?.z ?? p.pos.z;
    this.fluffBurst(x, y + 0.4, z, 16, 1.4);
    if (!this.told && !g.sim.hasFlag('first_glide')) { this.told = true; g.hud.toast(g.input.touch ? 'Jump, then tap jump again in the air to drift' : 'Jump, then press jump again in the air to drift', 'good'); }
    if (fromPack && !p.grounded) this.startGlide();
  }

  private fluffBurst(x: number, y: number, z: number, n: number, spread: number): void {
    const fx = this.g.world.particles;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, s = spread * (0.3 + Math.random());
      fx.emit({ x: x + Math.cos(a) * 0.3, y: y + (Math.random() - 0.5) * 0.5, z: z + Math.sin(a) * 0.3, vx: Math.cos(a) * s, vy: 0.5 + Math.random() * 1.4, vz: Math.sin(a) * s, life: 1.6 + Math.random() * 1.6, size: 0.1 + Math.random() * 0.08, sizeEnd: 0.03, color: 0xffffff, colorEnd: 0xfff3d0, glow: 1.15, alpha: 0.95, gravity: -0.25, drag: 1.6, spin: 2, shape: Shape.Star });
    }
  }

  private startGlide(): void {
    const g = this.g, p = g.player;
    if (this.gliding || this.riding) return;
    if (p.drawn === 'ranged') p.swap();
    this.gliding = true; this.open = 0; this.bank = 0; this.hurtT = 0;
    this.glideV = Math.max(7, Math.hypot(p.vel.x, p.vel.z));
    p.vel.y = Math.max(p.vel.y * 0.3, 2.6); // the head fills and lifts you
    p.override = (dt) => this.glide(dt); p.stow(true);
    g.sfx('thistle_grab', p.pos.x, p.pos.y + 2, p.pos.z, 1, 0.8);
    g.sfx('swing_heavy', p.pos.x, p.pos.y + 2, p.pos.z, 0.5, 0.7);
    g.cam.shake(0.12);
    this.fluffBurst(p.pos.x, p.pos.y + 2.4, p.pos.z, 10, 1.8);
  }

  private endGlide(how: 'land' | 'drop' | 'water' | 'dead'): void {
    const g = this.g, p = g.player;
    if (!this.gliding) return;
    this.gliding = false; this.holding = false;
    p.override = null; p.anim.mode = 'none'; p.sprinting = false; p.stow(false);
    this.fluffBurst(p.pos.x, p.pos.y + 2.3, p.pos.z, 34, 2.4);
    g.sfx('thistle_grab', p.pos.x, p.pos.y + 2, p.pos.z, 0.8, 1.25);
    if (how === 'land') { g.world.particles.puff(p.pos.x, p.pos.y + 0.1, p.pos.z, 8, 0xd8d2bc, 1.2, 0.6, 0.3); p.vel.x *= 0.55; p.vel.z *= 0.55; }
    if (this.glideT > 1.2 && !g.sim.hasFlag('first_glide')) g.bus.emit('flagSet', { flag: 'first_glide' });
  }

  private glide(dt: number): void {
    const g = this.g, p = g.player, inp = g.input, cam = g.cam;
    this.glideT += dt;
    // fly where the camera looks
    const ix = inp.moveX, iy = inp.moveY, want = Math.hypot(ix, iy);
    let turn = 0;
    if (want > 0.2) {
      const f = cam.flat, mx = f.x * iy - f.z * ix, mz = f.z * iy + f.x * ix;
      const d = angleDelta(p.yaw, Math.atan2(mx, mz));
      turn = clamp(d * 2.2, -1, 1);
      p.yaw += clamp(d, -1.9 * dt, 1.9 * dt);
    }
    this.bank = damp(this.bank, turn, 4, dt);
    const cf = cam.forward.y;
    const dive = clamp((-cf - 0.4) / 0.4, 0, 1), flare = clamp((cf + 0.16) / 0.4, 0, 1);
    const mult = g.sim.stats().glideMult, spent = Math.max(0, this.glideT - GLIDE_SECONDS * mult);
    const speed = 10.5 + dive * 6 - flare * 4.2;
    let sink = -(1.75 + dive * 4.2 - flare * 0.85) - Math.min(6, spent * 1.1);
    // thermals: fires, and whatever else blows upward
    let lift = 0;
    for (const f of g.world.fires.all()) if (f.lit) lift = Math.max(lift, this.thermal(f.pos.x, f.pos.y, f.pos.z, 5.5, 30, 7.5));
    for (const u of this.updrafts) lift = Math.max(lift, this.thermal(u.x, u.y, u.z, u.r, u.h, u.power));
    if (lift > 0) sink = lerp(sink, lift, Math.min(1, lift / 3));
    this.glideV = damp(this.glideV, speed, 1.6, dt);
    const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    p.vel.x = damp(p.vel.x, fx * this.glideV, 3.2, dt); p.vel.z = damp(p.vel.z, fz * this.glideV, 3.2, dt);
    p.vel.y = damp(p.vel.y, sink, p.vel.y > sink ? 2.6 : 4.5, dt);
    p.sprinting = dive > 0.3;
    p.move(dt);
    const a = p.anim;
    a.mode = 'glide'; a.lean = this.bank; a.action = '';
    if (p.state === 'hurt') { this.hurtT += dt; if (this.hurtT > 0.3) { p.state = 'normal'; this.hurtT = 0; } }
    // trailing down, and the rush of air on a dive
    this.fluffT -= dt;
    if (this.fluffT <= 0) {
      this.fluffT = spent > 0 ? 0.03 : 0.14;
      const part = g.world.particles;
      part.emit({ x: p.pos.x + (Math.random() - 0.5) * 1.4, y: p.pos.y + 2.5 + Math.random() * 0.5, z: p.pos.z + (Math.random() - 0.5) * 1.4, vx: p.vel.x * 0.25, vy: 0.3 + Math.random() * 0.5, vz: p.vel.z * 0.25, life: 1.8 + Math.random(), size: 0.1, sizeEnd: 0.03, color: 0xffffff, glow: 1.1, alpha: 0.9, gravity: -0.15, drag: 1.4, spin: 2, shape: Shape.Star });
      if (this.glideV > 11.5 || lift > 0) {
        const r = 1.2 + Math.random() * 2.2, th = Math.random() * TAU;
        part.emit({ x: p.pos.x + fx * 4 + Math.cos(th) * r * fz, y: p.pos.y + 1.2 + Math.sin(th) * r, z: p.pos.z + fz * 4 - Math.cos(th) * r * fx, vx: -p.vel.x * 0.6, vy: lift > 0 ? 6 : -p.vel.y * 0.3, vz: -p.vel.z * 0.6, life: 0.35, size: 0.07, sizeEnd: 0.02, color: 0xffffff, alpha: 0.5, shape: Shape.Spark, stretch: 2.2 });
      }
    }
    const wet = g.world.waterAt(p.pos.x, p.pos.z, p.pos.y) - p.pos.y;
    if (!p.alive) this.endGlide('dead');
    else if (p.grounded) this.endGlide('land');
    else if (wet > 0.2) { g.sfx('splash', p.pos.x, p.pos.y, p.pos.z); this.endGlide('water'); }
    else if (this.glideT > 0.35 && (inp.pressed('jump') || inp.pressed('dodge'))) this.endGlide('drop');
  }

  private thermal(x: number, y: number, z: number, r: number, h: number, power: number): number {
    const p = this.g.player.pos, d = Math.hypot(p.x - x, p.z - z), up = p.y - y;
    return d < r && up > -1 && up < h ? power * (1 - (d / r) ** 2) * Math.min(1, (h - up) / 6) : 0;
  }

  private updateGlide(dt: number, real: number): void {
    const g = this.g, p = g.player, inp = g.input;
    // regrow, and only draw the plants you can see
    for (const pt of this.patches) {
      const near = Math.abs(pt.x - p.pos.x) < 190 && Math.abs(pt.z - p.pos.z) < 190;
      pt.plant.visible = near;
      if (pt.ripe < 1) pt.ripe = Math.min(1, pt.ripe + dt / 14);
      const s = pt.ripe * pt.ripe * (3 - 2 * pt.ripe);
      pt.head.visible = near && s > 0.02; pt.head.scale.setScalar(Math.max(0.02, s));
      if (near && Math.hypot(pt.x - p.pos.x, pt.z - p.pos.z) < 140) g.hud.dots.push({ x: pt.x, z: pt.z, kind: 'poi' });
    }
    if (!this.gliding && p.alive && !this.riding && !g.windows?.isOpen) {
      const seeds = g.sim.countItem('thistle_seed');
      if (inp.pressed('use2') && !this.holding && seeds > 0) g.useItem('thistle_seed');
      else if (!p.grounded && p.airT > 0.16 && p.state === 'normal' && inp.pressed('jump') && p.inWater < 0.2) {
        if (this.holding) this.startGlide();
        else if (seeds > 0) g.useItem('thistle_seed'); // pops and opens in one go
      }
    }
    // the head: slung on the shoulder until it opens overhead
    this.open = damp(this.open, this.gliding ? 1 : 0, 9, real);
    const ps = this.parasol, o = this.open;
    ps.visible = this.holding && g.cam.fp < 0.72;
    if (ps.visible) {
      const sway = Math.sin(g.time * 1.9) * 0.05;
      ps.position.set(lerp(0.26, 0, o), lerp(1.12, 1.62, o), lerp(-0.3, 0.0, o));
      ps.rotation.set(lerp(-0.5, 0.1 + sway, o), 0, lerp(-0.35, -this.bank * 0.3, o));
      const spent = Math.max(0, this.glideT - GLIDE_SECONDS * g.sim.stats().glideMult);
      ps.scale.setScalar(lerp(0.5, 1.15, o) * (1 - Math.min(0.5, spent * 0.08)));
    }
    this.wind.set({ volume: this.gliding ? clamp(0.25 + this.glideV * 0.035, 0, 0.8) : 0, pitch: 0.8 + this.glideV * 0.03 });
  }

  // ================================================================ boars
  private setUpBoars(): void {
    const g = this.g, H = g.world.H;
    const [px, pz] = [26, 136];
    this.wildHome.set(px, H.h(px, pz), pz); this.wildAt.copy(this.wildHome); this.wildGoal.copy(this.wildHome);
    g.interact.add({
      id: 'boar:wild', x: px, y: this.wildHome.y, z: pz, radius: 30, priority: 3, reachY: 6,
      prompt: () => {
        if (!this.wild || g.sim.state.boar.tamed || this.riding || this.gliding) return null;
        const p = g.player.pos;
        if (Math.hypot(p.x - this.wildAt.x, p.z - this.wildAt.z) > 4.2 || (this.tame !== 'graze' && this.tame !== 'sniff')) return null;
        if (g.sim.countItem('boar_treat') < 1) return { label: 'A wild boar', sub: 'He might be won over with a boar treat', icon: 'boar' };
        return { label: this.trust ? 'Offer another treat' : 'Offer a boar treat', sub: 'Stand your ground when he charges', icon: 'boar' };
      },
      act: () => {
        if (g.sim.countItem('boar_treat') < 1) { g.hud.toast('Bryony sells boar treats at the stable', 'info'); return; }
        this.tame = 'notice'; this.tameT = 0;
        g.sfx('boar_snort', this.wildAt.x, this.wildAt.y, this.wildAt.z);
        g.hud.number(this.wildAt.x, this.wildAt.y + 1.7, this.wildAt.z, '!', 'crit', 0.9);
      },
    });
    // (anchored where he stands and moved with him, so he is scored by distance like folk: anchored at the world's
    // middle with a 400 m reach he outscored anyone, and E by Fennick with the boar parked beside him hopped on,
    // docs/PLAYTHROUGH-R1.md, 23)
    this.boarSpot = g.interact.add({
      id: 'boar:mine', x: 0, y: 0, z: 0, radius: 2.6, priority: 1, reachY: 2,
      prompt: () => {
        if (this.riding || this.gliding || !this.boar || !this.boar.group.visible || this.boarIn >= 0 || this.loaner) return null;
        return { label: 'Hop on', icon: 'boar' };
      },
      act: () => this.mount(),
    });
  }

  get canMount(): boolean {
    const g = this.g, p = g.player;
    return this.riding ? !this.loaner : g.sim.state.boar.tamed && !g.world.under && !this.gliding && p.alive && p.state === 'normal' && p.grounded && p.inWater < 0.4;
  }

  private ensureBoar(saddled = true): Boar {
    if (!this.boar) { this.boar = new Boar(saddled, 3); this.g.engine.scene.add(this.boar.group); }
    this.boar.group.visible = true;
    return this.boar;
  }

  /** Whistle him up: he gallops in from behind and you swing aboard. */
  summon(): void {
    const g = this.g, p = g.player, H = g.world.H;
    if (this.riding || this.boarIn >= 0) return;
    const b = this.ensureBoar();
    if (this.boarOut > 0 && Math.hypot(p.pos.x - this.boarAt.x, p.pos.z - this.boarAt.z) < 3) { this.mount(); return; }
    const f = g.cam.flat, x = p.pos.x - f.x * 13 - f.z * 3, z = p.pos.z - f.z * 13 + f.x * 3;
    this.boarAt.set(x, H.h(x, z), z); this.boarYaw = Math.atan2(p.pos.x - x, p.pos.z - z);
    this.boarIn = 0; this.boarOut = 30;
    b.anim.mode = 'idle';
    g.sfx('ui_equip'); g.sfx('boar_squeal', x, this.boarAt.y, z, 0.8);
  }

  /** A boar is out with you: ridden, coming to the whistle or waiting where you left him. */
  get boarAway(): boolean { return this.riding || this.boarIn >= 0 || this.boarOut > 0; }

  /** Bryony takes him in: off his back, and home to the sty until you whistle again. */
  stableBoar(): void {
    const g = this.g;
    if (this.riding) this.dismount();
    if (this.boar?.group.visible) g.world.particles.puff(this.boarAt.x, this.boarAt.y + 0.6, this.boarAt.z, 10, 0xd8d2bc, 1.4, 0.8, 0.6);
    if (this.boar) { this.boar.group.visible = false; this.boar.anim.speed = 0; }
    this.boarOut = 0; this.boarIn = -1;
  }

  /** Up into the saddle. `loaner` is the stable's own boar, for the Boar Run. */
  mount(loaner = false): void {
    const g = this.g, p = g.player;
    if (this.riding) return;
    if (this.gliding) this.endGlide('drop');
    const b = this.ensureBoar();
    if (p.drawn === 'ranged') p.swap();
    this.loaner = loaner; this.riding = true; this.boarIn = -1; this.mountT = 0;
    this.rideV = Math.min(6, Math.hypot(p.vel.x, p.vel.z)); this.rideLean = 0;
    if (Math.hypot(p.pos.x - this.boarAt.x, p.pos.z - this.boarAt.z) < 4) { p.teleport(this.boarAt.x, Math.max(this.boarAt.y, p.pos.y), this.boarAt.z, this.boarYaw); }
    p.target.mounted = true; p.override = (dt) => this.ride(dt); p.stow(true);
    b.anim.mode = 'idle'; b.anim.squash = 0.8;
    g.sfx('boar_snort', p.pos.x, p.pos.y, p.pos.z); g.sfx('land_soft', p.pos.x, p.pos.y, p.pos.z);
    g.world.particles.puff(p.pos.x, p.pos.y + 0.15, p.pos.z, 8, 0xd8d2bc, 1.4, 0.6, 0.3);
    g.cam.shake(0.15);
  }

  dismount(): void {
    const g = this.g, p = g.player;
    if (!this.riding) return;
    this.riding = false; this.loaner = false;
    p.override = null; p.target.mounted = false; p.anim.mode = 'none'; p.sprinting = false; p.stow(false);
    this.boarAt.copy(p.pos); this.boarYaw = p.yaw; this.boarOut = 25;
    // step off to the left
    const lx = Math.cos(p.yaw), lz = -Math.sin(p.yaw);
    p.vel.set(lx * 3.2, 5.2, lz * 3.2); p.grounded = false;
    g.physics.movePlayer(lx * 0.9, 0.2, lz * 0.9, false);
    g.physics.step(0); g.physics.playerFeet(p.pos);
    g.sfx('jump', p.pos.x, p.pos.y, p.pos.z, 0.6);
    if (this.boar) { this.boar.anim.speed = 0; this.boar.anim.air = 0; this.boar.anim.mode = 'idle'; }
  }

  private ride(dt: number): void {
    const g = this.g, p = g.player, inp = g.input, cam = g.cam, b = this.boar!;
    this.mountT += dt; this.ramT -= dt; this.boost = Math.max(0, this.boost - dt);
    const ix = inp.moveX, iy = inp.moveY, want = Math.min(1, Math.hypot(ix, iy));
    const charge = (inp.is('sprint') || inp.is('dodge') || this.boost > 0) && want > 0.3;
    let target = want > 0.12 ? (charge ? CHARGE + (this.boost > 0 ? 3 : 0) : TROT * Math.max(0.35, want)) : 0;
    const deep = g.world.waterAt(p.pos.x, p.pos.z, p.pos.y) - p.pos.y, wet = clamp(deep / 0.9, 0, 1);
    // a boar swims: his back awash and his rider dry
    const afloat = deep > 0.8;
    target *= 1 - wet * 0.5;
    let turn = 0;
    if (want > 0.12) {
      const f = cam.flat, mx = f.x * iy - f.z * ix, mz = f.z * iy + f.x * ix;
      const d = angleDelta(p.yaw, Math.atan2(mx, mz));
      const rate = lerp(4.6, 1.9, clamp(this.rideV / CHARGE, 0, 1)) * (p.grounded ? 1 : 0.35);
      p.yaw += clamp(d, -rate * dt, rate * dt);
      turn = clamp(d * 1.6, -1, 1);
      // asked to go the other way at speed: dig in and skid round
      if (Math.abs(d) > 1.7 && this.rideV > 7 && p.grounded) { target = 0; if (Math.random() < dt * 30) g.world.particles.puff(p.pos.x, p.pos.y + 0.1, p.pos.z, 1, 0xd8d2bc, 1.2, 0.7, 0.4); }
    }
    this.rideLean = damp(this.rideLean, turn * clamp(this.rideV / 9, 0, 1), 6, dt);
    const acc = target > this.rideV ? (charge ? 13 : 9.5) : 15;
    this.rideV = target > this.rideV ? Math.min(target, this.rideV + acc * dt) : Math.max(target, this.rideV - acc * dt);
    const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    const grip = p.grounded ? 9 : 2;
    p.vel.x = damp(p.vel.x, fx * this.rideV, grip, dt); p.vel.z = damp(p.vel.z, fz * this.rideV, grip, dt);
    if ((p.grounded || (afloat && p.vel.y < 1.5 && deep < 1.3)) && inp.pressed('jump')) {
      p.vel.y = BOAR_JUMP; p.grounded = false;
      g.sfx('jump', p.pos.x, p.pos.y, p.pos.z, 0.8, 0.7); g.sfx('boar_snort', p.pos.x, p.pos.y, p.pos.z, 0.7, 1.2);
      g.world.particles.puff(p.pos.x, p.pos.y + 0.1, p.pos.z, 9, 0xd8d2bc, 1.6, 0.7, 0.3);
    }
    if (afloat) { p.vel.y = p.vel.y < 6 ? damp(p.vel.y, clamp((deep - 0.86) * 6, -2.5, 3), p.vel.y < -3 ? 6 : 10, dt) : p.vel.y - GRAV_UP * dt; p.airT = 0; }
    else if (!p.grounded) { p.vel.y -= (p.vel.y > 0 ? GRAV_UP : GRAV_DOWN) * dt; p.vel.y = Math.max(p.vel.y, -38); p.airT += dt; } else p.vel.y = Math.max(p.vel.y, -3);
    const before = Math.hypot(p.vel.x, p.vel.z);
    p.move(dt);
    const after = Math.hypot(p.vel.x, p.vel.z);
    // ran into something solid
    if (before > 9 && after < before * 0.45 && p.grounded) { this.rideV = after; g.cam.shake(0.4); g.sfx('land_hard', p.pos.x, p.pos.y, p.pos.z, 0.9); g.sfx('boar_squeal', p.pos.x, p.pos.y, p.pos.z, 0.7); g.world.particles.puff(p.pos.x + fx, p.pos.y + 0.6, p.pos.z + fz, 8, 0xd8d2bc, 1.5, 0.7, 0.5); }
    p.sprinting = this.rideV > TROT + 1;
    if (p.state === 'hurt') { this.hurtT += dt; if (this.hurtT > 0.3) { p.state = 'normal'; this.hurtT = 0; } }

    // tusks first: a charge bowls things over, and attack tosses his head
    const toss = inp.pressed('attack');
    if ((this.rideV > 10.5 || toss) && this.ramT <= 0) {
      const hits = g.strike({ weapon: p.melee, x: p.pos.x + fx * 0.9, y: p.pos.y, z: p.pos.z + fz * 0.9, yaw: p.yaw, range: toss ? 2.8 : 2.1, arc: toss ? 2.0 : 1.5, power: toss ? 1.3 : 0.55 + this.rideV * 0.05, heavy: true, onFire: false, knock: 9 + this.rideV * 0.4 });
      if (hits.length) { this.ramT = 0.4; g.hitstop(0.06); cam.shake(0.4); g.sfx('boar_charge', p.pos.x, p.pos.y, p.pos.z); g.world.particles.sparks(p.pos.x + fx * 1.5, p.pos.y + 0.9, p.pos.z + fz * 1.5, 10, 0xffe2a0, 6, 0.16); if (!toss) this.rideV *= 0.86; }
      else if (toss) { this.ramT = 0.5; g.sfx('swing_heavy', p.pos.x, p.pos.y, p.pos.z, 0.7); }
      if (toss) { b.anim.squash = 1.12; g.sfx('boar_snort', p.pos.x, p.pos.y, p.pos.z, 0.8, 1.1); }
    }
    // hoof dust, and turf thrown up at full charge
    if (p.grounded && this.rideV > 4) {
      this.stepPh += this.rideV * dt * 0.75;
      if (this.stepPh > 1) {
        this.stepPh -= 1;
        g.world.particles.puff(p.pos.x - fx * 0.7, p.pos.y + 0.08, p.pos.z - fz * 0.7, this.rideV > TROT + 1 ? 4 : 2, wet > 0.1 ? 0xcfe6f0 : 0xd8d2bc, 1.1, this.rideV > TROT + 1 ? 0.8 : 0.5, 0.5);
        if (this.rideV > TROT + 1) g.world.particles.leaves(p.pos.x - fx * 0.8, p.pos.y + 0.1, p.pos.z - fz * 0.8, 2, 0x6fa040, 2);
        if (this.rideV > TROT + 1) cam.shake(0.04);
      }
    }
    const a = p.anim;
    a.mode = 'ride'; a.lean = this.rideLean; if (a.action === 'hurt' && p.state === 'normal') a.action = '';
    b.anim.speed = this.rideV; b.anim.lean = this.rideLean; b.anim.vy = p.vel.y;
    b.anim.air = damp(b.anim.air, p.grounded || afloat ? 0 : 1, p.grounded ? 18 : 10, dt);
    if (!p.alive) { this.dismount(); p.vel.set(0, 0, 0); }
    else if (this.mountT > 0.4 && !this.loaner && (inp.pressed('mount') || inp.pressed('interact'))) this.dismount();
  }

  /** The wild boar by the Boar Run: grazing, and the game of trust. */
  private updateWild(dt: number): void {
    const g = this.g, p = g.player, H = g.world.H, tamed = g.sim.state.boar.tamed;
    const near = Math.hypot(p.pos.x - this.wildHome.x, p.pos.z - this.wildHome.z) < 110;
    if (tamed && this.tame !== 'friends') { if (this.wild) { this.wild.dispose(); this.wild = null; } return; }
    if (!near) { if (this.wild) this.wild.group.visible = false; return; }
    if (!this.wild) { this.wild = new Boar(false, 1); g.engine.scene.add(this.wild.group); }
    const b = this.wild, at = this.wildAt, a = b.anim;
    b.group.visible = true;
    this.tameT += dt;
    const dx = p.pos.x - at.x, dz = p.pos.z - at.z, dist = Math.hypot(dx, dz), toP = Math.atan2(dx, dz);
    const face = (yaw: number, rate: number) => { this.wildYaw += clamp(angleDelta(this.wildYaw, yaw), -rate * dt, rate * dt); };
    const go = (yaw: number, v: number) => { at.x += Math.sin(yaw) * v * dt; at.z += Math.cos(yaw) * v * dt; };
    let speed = 0;
    switch (this.tame) {
      case 'graze': {
        // wander the paddock edge, rooting about
        this.wildT -= dt;
        const gd = Math.hypot(this.wildGoal.x - at.x, this.wildGoal.z - at.z);
        if (this.wildT <= 0) { this.wildT = 5 + Math.random() * 6; const th = Math.random() * TAU, r = 2 + Math.random() * 6; this.wildGoal.set(this.wildHome.x + Math.cos(th) * r, 0, this.wildHome.z + Math.sin(th) * r); }
        if (gd > 0.6 && dist > 2.2) { face(Math.atan2(this.wildGoal.x - at.x, this.wildGoal.z - at.z), 2.5); speed = 1.5; go(this.wildYaw, speed); a.mode = 'idle'; }
        else { a.mode = dist < 6 ? 'sniff' : 'graze'; if (dist < 6) face(toP, 2); }
        break;
      }
      case 'notice':
        a.mode = 'sniff'; face(toP, 5);
        if (this.tameT > 0.7) { this.tame = 'backoff'; this.tameT = 0; }
        break;
      case 'backoff':
        // trots off to get a run-up, keeping an eye on you
        a.mode = 'idle'; face(toP, 6);
        if (dist < 12.5 && this.tameT < 2.4) { speed = 4.2; go(toP + Math.PI, speed); a.phase -= speed * dt * 4.6; }
        else { this.tame = 'paw'; this.tameT = 0; g.sfx('boar_snort', at.x, at.y, at.z, 1, 0.85); g.hud.toast('Stand your ground!', 'warn'); }
        break;
      case 'paw':
        a.mode = 'paw'; a.t = this.tameT / 1.5; face(toP, 4);
        if (Math.random() < dt * 9) g.world.particles.puff(at.x + Math.sin(this.wildYaw) * 0.5, at.y + 0.08, at.z + Math.cos(this.wildYaw) * 0.5, 1, 0xd8d2bc, 0.9, 0.5, 0.5);
        if (this.tameT > 1.5) { this.tame = 'charge'; this.tameT = 0; this.wildV = 3; this.stood.copy(p.pos); g.sfx('boar_charge', at.x, at.y, at.z); }
        break;
      case 'charge': {
        a.mode = 'idle'; face(toP, 2.2);
        this.wildV = Math.min(14, this.wildV + 16 * dt); speed = this.wildV; go(this.wildYaw, speed);
        if (Math.random() < dt * 22) g.world.particles.puff(at.x, at.y + 0.08, at.z, 1, 0xd8d2bc, 1.1, 0.7, 0.5);
        g.cam.shake(clamp(0.5 - dist * 0.04, 0, 0.3) * dt * 6);
        const flinched = Math.hypot(p.pos.x - this.stood.x, p.pos.z - this.stood.z) > 1.5 || p.state === 'roll' || !p.grounded;
        if (flinched && dist < 9) { this.tame = 'past'; this.tameT = 0; }
        else if (dist < 2.3) {
          this.tame = 'skid'; this.tameT = 0;
          g.cam.shake(0.45); g.hitstop(0.05);
          g.sfx('land_hard', at.x, at.y, at.z); g.sfx('boar_snort', at.x, at.y, at.z, 1, 1.15);
          g.world.particles.puff(at.x + Math.sin(this.wildYaw), at.y + 0.1, at.z + Math.cos(this.wildYaw), 16, 0xd8d2bc, 2.4, 0.9, 0.5);
        } else if (this.tameT > 4) { this.tame = 'past'; this.tameT = 0; }
        break;
      }
      case 'skid':
        a.mode = 'skid'; a.t = this.tameT / 0.55;
        this.wildV = Math.max(0, this.wildV - 30 * dt); speed = this.wildV; if (dist > 1.25) go(this.wildYaw, Math.min(speed, 3));
        if (this.tameT > 0.55) {
          this.tame = 'sniff'; this.tameT = 0; this.trust++;
          g.sim.removeItem('boar_treat', 1);
          g.sfx('boar_snort', at.x, at.y, at.z, 0.8, 1.3); g.sfx('pickup', at.x, at.y, at.z, 0.7);
          g.hud.number(at.x, at.y + 1.6, at.z, '♥', 'heal', 1.3);
          for (let i = 0; i < 8; i++) g.world.particles.emit({ x: at.x + (Math.random() - 0.5) * 0.8, y: at.y + 1.2 + Math.random() * 0.4, z: at.z + (Math.random() - 0.5) * 0.8, vx: 0, vy: 0.8 + Math.random(), vz: 0, life: 0.9 + Math.random() * 0.5, size: 0.14, sizeEnd: 0.02, color: 0xff8fa8, glow: 1.6, additive: true, shape: Shape.Star });
          if (this.trust >= 3) {
            this.tame = 'friends'; this.tameT = 0;
            g.bus.emit('flagSet', { flag: 'boar_tamed' });
            g.audio.stinger('victory');
            g.hud.banner('A friend for the road', 'The boar is yours', g.input.touch ? 'Tap the boar button to whistle him up' : 'Press the mount key to whistle him up', true);
          } else g.hud.toast(this.trust === 1 ? 'He took it! Twice more and he’ll trust you.' : 'One more and he’s yours.', 'good');
        }
        break;
      case 'sniff':
        a.mode = 'sniff'; face(toP, 3);
        if (this.tameT > 14) { this.tame = 'graze'; this.tameT = 0; }
        break;
      case 'past':
        // you flinched: he thunders by, wheels round and goes back to his turnips
        a.mode = 'idle';
        if (this.tameT < 1.1) { speed = this.wildV; go(this.wildYaw, speed); if (Math.random() < dt * 20) g.world.particles.puff(at.x, at.y + 0.08, at.z, 1, 0xd8d2bc, 1.1, 0.7, 0.5); }
        else if (this.tameT < 1.7) { a.mode = 'skid'; a.t = (this.tameT - 1.1) / 0.6; this.wildV = Math.max(0, this.wildV - 26 * dt); go(this.wildYaw, this.wildV); }
        else { this.tame = 'graze'; this.tameT = 0; this.wildT = 0; g.sfx('boar_snort', at.x, at.y, at.z); g.hud.toast('He ran right past. Hold still next time.', 'info'); }
        break;
      case 'friends':
        a.mode = 'happy'; face(toP, 4);
        if (this.tameT > 2.6) {
          // he is yours now: this very boar, saddle and all
          this.boarAt.copy(at); this.boarYaw = this.wildYaw; this.boarOut = 60;
          this.ensureBoar();
          g.world.particles.puff(at.x, at.y + 0.7, at.z, 12, 0xfff3d0, 1.6, 0.8, 0.8);
          b.dispose(); this.wild = null; this.tame = 'graze';
          return;
        }
        break;
    }
    at.y = H.h(at.x, at.z);
    a.speed = speed;
    b.group.position.copy(at); b.group.rotation.y = this.wildYaw;
    b.update(dt);
    if (dist < 60) g.hud.tag(at.x, at.y + 1.75, at.z, { name: 'Wild Boar', sub: this.trust ? '♥'.repeat(this.trust) : '', marker: 'none' });
  }

  private updateBoar(dt: number): void {
    const g = this.g, p = g.player, H = g.world.H, b = this.boar;
    const tamed = g.sim.state.boar.tamed;
    g.hud.canMount = this.canMount;
    if (!this.riding && this.canMount && g.input.pressed('mount') && !g.windows?.isOpen) this.summon();
    // at home in the sty when he is not out with you
    const stall = g.world.spots.get('boar_stall');
    const home = tamed && !this.riding && this.boarOut <= 0 && this.boarIn < 0 && !!stall && Math.hypot(p.pos.x - stall.x, p.pos.z - stall.z) < 80;
    if (home && stall) {
      if (!this.sty) { this.sty = new Boar(true, 5); g.engine.scene.add(this.sty.group); }
      this.sty.group.visible = true; this.sty.group.position.set(stall.x, stall.y, stall.z); this.sty.group.rotation.y = stall.ry;
      const d = Math.hypot(p.pos.x - stall.x, p.pos.z - stall.z);
      this.sty.anim.mode = d < 5 ? 'happy' : 'graze';
      this.sty.update(dt);
    } else if (this.sty) this.sty.group.visible = false;
    if (!b) { this.hooves.set({ volume: 0 }); return; }
    if (this.riding) {
      b.group.position.copy(p.pos); b.group.rotation.y = p.yaw;
      b.update(dt);
      // the rider sits where the saddle is, and rides its bounce
      const ph = b.anim.phase, sp = clamp(this.rideV / 4, 0, 1), run = clamp((this.rideV - 5) / 6, 0, 1), air = b.anim.air;
      const bob = (Math.abs(Math.sin(ph)) * 0.05 * sp + Math.sin(ph + 1) * 0.08 * run) * (1 - air);
      const hop = this.mountT < 0.3 ? Math.sin((this.mountT / 0.3) * Math.PI) * 0.5 : 0;
      const root = p.rig.root;
      root.position.y += 0.5 + bob + hop;
      root.position.x -= Math.sin(p.yaw) * 0.1; root.position.z -= Math.cos(p.yaw) * 0.1;
      root.rotation.z = -this.rideLean * 0.16;
    } else {
      p.rig.root.rotation.z = 0;
      if (this.boarIn >= 0) {
        // galloping in to the whistle
        this.boarIn += dt;
        const dx = p.pos.x - this.boarAt.x, dz = p.pos.z - this.boarAt.z, d = Math.hypot(dx, dz);
        this.boarYaw = Math.atan2(dx, dz);
        const v = Math.min(15, 6 + this.boarIn * 20);
        if (d > 1.5 && this.boarIn < 3) { this.boarAt.x += (dx / d) * v * dt; this.boarAt.z += (dz / d) * v * dt; this.boarAt.y = H.h(this.boarAt.x, this.boarAt.z); b.anim.speed = v; if (Math.random() < dt * 18) g.world.particles.puff(this.boarAt.x, this.boarAt.y + 0.08, this.boarAt.z, 1, 0xd8d2bc, 1, 0.6, 0.5); }
        else if (p.grounded && p.alive && p.state === 'normal') this.mount();
        else if (this.boarIn > 4) { this.boarIn = -1; b.anim.speed = 0; }
      } else {
        b.anim.speed = 0;
        this.boarOut -= dt;
        const d = Math.hypot(p.pos.x - this.boarAt.x, p.pos.z - this.boarAt.z);
        b.anim.mode = d < 4 ? 'sniff' : 'graze';
        if (d < 4) this.boarYaw += clamp(angleDelta(this.boarYaw, Math.atan2(p.pos.x - this.boarAt.x, p.pos.z - this.boarAt.z)), -2 * dt, 2 * dt);
        if (this.boarOut <= 0 || d > 90) { b.group.visible = false; this.boarOut = 0; if (d < 90) g.world.particles.puff(this.boarAt.x, this.boarAt.y + 0.6, this.boarAt.z, 10, 0xd8d2bc, 1.4, 0.8, 0.6); }
      }
      if (b.group.visible) { b.group.position.copy(this.boarAt); b.group.rotation.y = this.boarYaw; b.update(dt); }
    }
    const v = this.riding ? this.rideV : this.boarIn >= 0 ? b.anim.speed : 0;
    this.hooves.set({ x: b.group.position.x, y: b.group.position.y, z: b.group.position.z, volume: v > 1 && (p.grounded || !this.riding) ? clamp(v / 16, 0.15, 0.9) : 0, pitch: 0.7 + v * 0.04 });
  }

  update(dt: number, real: number): void {
    const p = this.g.player;
    if (!p.alive) { if (this.gliding) this.endGlide('dead'); if (this.riding) this.dismount(); }
    this.updateGlide(dt, real);
    if (dt > 0) { this.updateWild(dt); this.updateBoar(dt); }
    this.boarSpot?.move(this.boarAt.x, this.boarAt.y, this.boarAt.z);
  }
}
