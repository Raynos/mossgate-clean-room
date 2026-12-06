// The ways between the two lands, and the wonders under the hills:
//  - the way down: the Great Oak's roots part beneath you and you fall
//  - the root lift between the Lantern Market and the Hollow
//  - the glowworm sky: raise a flame and the roof lifts off in one swirling cloud
//  - warm vents in the Updraft Hall
import type RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { Geo } from '../art/geo';
import { C } from '../art/kit';
import { clamp, damp, lerp } from '../core/math';
import { glow, toon } from '../render/toon';
import { WHEEL } from '../world/mill';
import { Shape } from '../render/fx';
import type { Game, GameSystem } from './game';
import type { InteractPrompt } from './interact';

const ease = (t: number): number => t * t * (3 - 2 * t);
const WAY = { x: -170, z: -28 };
const LIFT = { x: -36.5, z: 5.5 };
const SKY = { x: 115, z: -110, r: 24 };
/** the Updraft Hall's vents: [x, z, radius, height, power] */
export const VENTS: [number, number, number, number, number][] = [
  [196, -92, 6.5, 70, 9.5], [182, -100, 4.5, 48, 8], [208, -82, 4.5, 56, 8.5], [200, -108, 4, 40, 8], [186, -78, 4, 62, 8.5],
];

export class UnderHill implements GameSystem {
  // the way down
  private lid = new THREE.Group();
  private roots: THREE.Mesh[] = [];
  private litter: THREE.Mesh;
  private lidBody: RAPIER.Collider | null = null;
  private lidY = 0;
  private shaftTop = 0;
  private shaftBot = 0;
  private way: 'shut' | 'rumble' | 'falling' | 'open' = 'shut';
  private wayT = 0;
  private part = 0;
  private wind: { set(o: { volume?: number; pitch?: number }): void; stop(): void } | null = null;
  // the root lift
  private deck = new THREE.Group();
  private haul!: THREE.Mesh;
  private deckBody: RAPIER.RigidBody;
  private lampMat = glow(0xffc46b, 0.25);
  private topY: number; private botY: number;
  /** Burdock rang for the lift: step aboard at this end when it arrives */
  private rideWhenHere: 'top' | 'bottom' | null = null;
  private liftY: number; private liftFrom = 0; private liftTo = 0; private liftT = 1; private liftDur = 9;
  private riding = false;
  private creak = 0;
  // the last place you stood, in case the world drops you
  private safe = new THREE.Vector3();
  private safeT = 0;
  private fallT = 0;
  private hasSafe = false;
  // the wheel in the dark
  private wheelGlow = 0;
  private wheelHeld = 0;
  private wheelSeen = false;
  /** told once that the dark wants a flame */
  private wheelHint = false;
  private wheelLoop: { set(o: { volume?: number; pitch?: number; x?: number; y?: number; z?: number }): void; stop(): void } | null = null;
  // the glowworm sky
  private swirl = 0;
  private swirlHeld = 0;
  private skySeen = false;

  constructor(private g: Game) {
    const H = g.world.H, scene = g.engine.scene;
    const wood = toon({ vertexColors: true, mottle: 0.3, rim: 0.1 });

    // ---- the lid of roots over the way down
    let top = -1e9;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; top = Math.max(top, H.h(WAY.x + Math.cos(a) * 5.4, WAY.z + Math.sin(a) * 5.4)); }
    this.lidY = top + 0.05;
    const rg = new Geo();
    rg.limb(0, -0.5, -0.9, 0.25, 0.26, 2.0, 0.36, 0.27, 6, { color: 0x4a3626, colorTop: 0x6e5236, lumpy: 0.05 });
    rg.limb(0.25, 0.26, 2.0, -0.15, 0.2, 3.9, 0.27, 0.18, 6, { color: 0x5a422c, colorTop: 0x7a5a3a, lumpy: 0.03 });
    rg.limb(-0.15, 0.2, 3.9, 0.1, 0.12, 5.7, 0.18, 0.06, 5, { color: 0x5a422c, colorTop: 0x7a5a3a });
    rg.ico(0.34, 1, [0.2, 0.42, 1.6, 0, 0, 0, 1.5, 0.45, 2.2], { color: 0x4f8a45, colorTop: 0x86bd4c, lumpy: 0.15 });
    rg.ico(0.22, 1, [-0.1, 0.34, 3.6, 0, 0, 0, 1.4, 0.45, 2.0], { color: 0x4f8a45, colorTop: 0x9ac85a, lumpy: 0.15 });
    rg.limb(0.2, 0.3, 1.9, 1.4, 0.2, 3.6, 0.16, 0.05, 4, { color: 0x5a422c });
    rg.limb(0.0, 0.25, 3.4, -1.2, 0.14, 4.6, 0.13, 0.04, 4, { color: 0x5a422c });
    const rootGeo = rg.build();
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * Math.PI * 2 + 0.2, m = new THREE.Mesh(rootGeo, wood);
      m.position.set(Math.cos(a) * 5.3, (i % 2) * 0.16, Math.sin(a) * 5.3);
      m.rotation.order = 'YXZ';
      m.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)) + (i % 3 - 1) * 0.12;
      m.scale.setScalar(0.9 + (i % 4) * 0.07);
      m.castShadow = true;
      this.roots.push(m); this.lid.add(m);
    }
    const lg = new Geo();
    lg.cyl(4.7, 4.9, 0.18, 14, [0, 0.0, 0], { color: 0x5a6a34, colorTop: 0x8a9a4a, lumpy: 0.12, flat: true });
    for (let i = 0; i < 16; i++) { const a = i * 2.4, d = 0.6 + ((i * 0.618) % 1) * 3.6; lg.ico(0.35 + ((i * 0.37) % 1) * 0.3, 0, [Math.cos(a) * d, 0.2, Math.sin(a) * d, 0, a, 0, 1, 0.3, 1], { color: [0xc8862e, 0x8a9a4a, 0xd8a83a, 0x6a8a3a][i % 4] }); }
    this.litter = new THREE.Mesh(lg.build(), toon({ vertexColors: true }));
    this.lid.add(this.litter);
    this.lid.position.set(WAY.x, this.lidY, WAY.z);
    scene.add(this.lid);
    if (g.sim.hasFlag('fell_the_way_down')) { this.way = 'open'; this.part = 1; this.poseLid(); }
    else this.lidBody = g.physics.addBox(WAY.x, this.lidY - 0.2, WAY.z, 4.9, 0.3, 4.9);

    // ---- the shaft under the lid: the oak's roots wind down its walls, hung with shelf fungus that burns amber
    // by the daylight and turns to the Root Halls' sea-green as you go down, and with glowworm threads at the foot
    {
      const top = this.lidY - 1.2, bot = Math.min(top - 20, H.ceilAt(WAY.x, WAY.z));
      this.shaftTop = top; this.shaftBot = bot;
      const sg = new Geo();
      let seed = 7;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const deep = (y: number) => clamp((top - y) / (top - bot), 0, 1);
      const hue = new THREE.Color(), teal = new THREE.Color(0x4fe6cc);
      const cap = (x: number, y: number, z: number, r: number) => {
        const a = Math.atan2(x, z), k = clamp(deep(y) * 1.5 - 0.2 + (rnd() - 0.5) * 0.3, 0, 1);
        hue.setHex(0xff8f30).lerp(teal, k);
        const tiers = 1 + ((rnd() * 3) | 0);
        for (let t = 0; t < tiers; t++) {
          const rr = r * (1 - t * 0.22), in0 = 1 - (0.1 + rr * 0.09);
          sg.ico(rr, 1, [x * in0, y - t * (0.3 + r * 0.25), z * in0, 0, a + (rnd() - 0.5) * 0.5, 0, 1.35, 0.2, 1], { color: hue.getHex(), glow: 0.15 + rnd() * 0.3 + k * 0.25 });
        }
      };
      const N = 7;
      for (let r = 0; r < N; r++) {
        const dir = r % 2 ? 1 : -1, a0 = (r / N) * 6.2832 + rnd() * 0.5, tw = 0.03 + rnd() * 0.03, thick = 0.36 + rnd() * 0.3;
        const at = (y: number): [number, number, number] => {
          const d = top - y, a = a0 + dir * d * tw + Math.sin(d * 0.21 + r) * 0.24, R = 3.75 + Math.sin(d * 0.13 + r * 2.1) * 0.32;
          return [Math.cos(a) * R, y, Math.sin(a) * R];
        };
        // each root trails out of the shaft's foot and hangs into the hall below
        const end = bot - 4 - rnd() * 9;
        let y = top + 1.6, p = at(y);
        while (y > end) {
          const y2 = Math.max(end, y - 4.5), q = at(y2), last = y2 <= end;
          const k0 = thick * (1 - 0.5 * deep(y)), k1 = last ? 0.04 : thick * (1 - 0.5 * deep(y2));
          const bark = hue.setHex(0x6e5236).lerp(teal.clone().setHex(0x3e2c1e), deep(y) * 0.8 + (rnd() - 0.5) * 0.12).getHex();
          sg.limb(p[0], p[1], p[2], q[0], q[1], q[2], k0, k1, 6, { color: bark, lumpy: 0.05 });
          sg.ico(k0 * 1.12, 1, [p[0], p[1], p[2], rnd() * 3, rnd() * 3, 0, 1, 1.25, 1], { color: bark, lumpy: 0.12 });
          // a rootlet feeling for the middle
          if (rnd() < 0.35 && !last) {
            const b = Math.atan2(p[2], p[0]) + (rnd() - 0.5) * 1.6, l = 0.9 + rnd() * 1.5;
            sg.limb(p[0], p[1], p[2], p[0] - Math.cos(b) * l, p[1] - 1.2 - rnd() * 1.6, p[2] - Math.sin(b) * l, k0 * 0.36, 0.02, 4, { color: bark });
          }
          // moss in the reach of the daylight
          if (deep(y) < 0.22 && rnd() < 0.8) sg.ico(0.34 + rnd() * 0.3, 1, [p[0] * 0.93, p[1], p[2] * 0.93, 0, rnd() * 6, 0, 1.3, 0.6, 1.3], { color: 0x3f7a3a, colorTop: 0x86bd4c, lumpy: 0.2 });
          if (rnd() < 0.6 && !last) cap(p[0], p[1] - rnd() * 2, p[2], 0.2 + rnd() * 0.3);
          y = y2; p = q;
        }
      }
      // loose shelves straight on the rock between the roots
      for (let i = 0; i < 22; i++) { const a = rnd() * 6.2832, yy = top - 3 - rnd() * (top - bot - 4); cap(Math.cos(a) * 4.0, yy, Math.sin(a) * 4.0, 0.16 + rnd() * 0.22); }
      // glowworm threads, thick toward the foot
      for (let i = 0; i < 34; i++) {
        const a = rnd() * 6.2832, R = 2.7 + rnd() * 0.9, yy = bot - 2 + (1 - rnd() ** 0.6) * (top - bot) * 0.75, len = 1.6 + rnd() * 3.4;
        const x = Math.cos(a) * R, z = Math.sin(a) * R;
        sg.cyl(0.012, 0.012, len, 3, [x, yy - len, z], { color: 0x8a8272 });
        for (let b = 0, nb = 3 + ((rnd() * 4) | 0); b < nb; b++) sg.ico(0.05 + rnd() * 0.035, 0, [x, yy - len * (0.25 + 0.75 * (b / (nb - 1))), z], { color: 0x9aefff, glow: 1.4 });
      }
      const shaft = new THREE.Mesh(sg.build(), wood);
      shaft.position.set(WAY.x, 0, WAY.z);
      shaft.matrixAutoUpdate = false; shaft.updateMatrix();
      scene.add(shaft);
    }

    // ---- the root lift
    this.topY = H.h(LIFT.x, LIFT.z) + 0.16;
    this.botY = H.floorAt(LIFT.x, LIFT.z) + 0.16;
    const dg = new Geo();
    dg.cyl(1.95, 2.05, 0.24, 12, [0, -0.24, 0], { color: C.plank, colorTop: C.plankLight, flat: true });
    dg.cyl(2.1, 2.1, 0.1, 12, [0, -0.3, 0], { color: 0x4a3626 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.52;
      if (i === 0) continue; // the gap you step on by
      dg.limb(Math.cos(a) * 1.8, -0.1, Math.sin(a) * 1.8, Math.cos(a) * 1.85, 1.05, Math.sin(a) * 1.85, 0.07, 0.06, 5, { color: C.timber });
      const b = ((i + 1) / 6) * Math.PI * 2 + 0.52;
      if (i < 5) dg.limb(Math.cos(a) * 1.85, 1.0, Math.sin(a) * 1.85, Math.cos(b) * 1.85, 1.0, Math.sin(b) * 1.85, 0.04, 0.04, 4, { color: 0x8a6a42 });
    }
    // four roots gather overhead into the one that hauls it
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.3; dg.limb(Math.cos(a) * 1.9, 0.9, Math.sin(a) * 1.9, 0, 4.4, 0, 0.09, 0.14, 5, { color: 0x4a3626, colorTop: 0x6e5236 }); }
    dg.cone(0.26, 0.2, 6, [0, 3.72, 0], { color: C.iron });
    const deckMesh = new THREE.Mesh(dg.build(), wood);
    deckMesh.castShadow = true;
    const lamp = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), this.lampMat);
    lamp.scale.y = 1.3; lamp.position.y = 3.42;
    this.deck.add(deckMesh, lamp);
    scene.add(this.deck);
    // the root that hauls it: it pays out from the old root up in the Hollow
    this.haul = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1, 6).translate(0, -0.5, 0), toon({ color: 0x4a3626 }));
    this.haul.position.set(LIFT.x, this.topY + 4.5, LIFT.z);
    scene.add(this.haul);
    const below = g.player.pos.y < H.h(g.player.pos.x, g.player.pos.z) - 20;
    this.liftY = below && g.sim.hasFlag('rootlift_unlocked') ? this.botY : this.topY;
    this.deckBody = g.physics.addKinematicBox(LIFT.x, this.liftY - 0.14, LIFT.z, 1.85, 0.12, 1.85);
    this.deck.position.set(LIFT.x, this.liftY, LIFT.z);
    for (const end of ['top', 'bottom'] as const) {
      const y = end === 'top' ? this.topY : this.botY;
      g.interact.add({
        id: `rootlift:${end}`, x: LIFT.x, y, z: LIFT.z, radius: 3.6, priority: 2, reachY: 4,
        prompt: () => this.liftPrompt(end),
        act: () => this.liftAct(end),
      });
    }
    g.bus.on('flagSet', (e) => { if (e.flag === 'rootlift_unlocked') this.sendLift(this.botY, 11); });
    // Burdock's "Ride the root lift": he rings for it and sees you aboard
    const prevService = g.service;
    g.service = (npc, job) => (job === 'lift' ? this.liftService() : false) || prevService(npc, job);

    // ---- warm vents
    for (const [x, z, r, h, power] of VENTS) g.travel.updrafts.push({ x, y: H.floorAt(x, z), z, r, h, power });
    this.skySeen = g.sim.hasFlag('glowworm_sky_seen');
    this.wheelSeen = g.sim.hasFlag('wheel_seen');
  }

  // ------------------------------------------------------------ the way down
  private poseLid(): void {
    const k = ease(clamp(this.part, 0, 1));
    this.roots.forEach((m, i) => {
      const shiver = this.way === 'rumble' ? Math.sin(this.g.time * 31 + i * 2.1) * 0.035 * Math.min(1, this.wayT * 2) : 0;
      m.rotation.x = -k * (1.15 + (i % 3) * 0.14) + shiver;
      m.rotation.z = k * ((i % 2) - 0.5) * 0.5;
    });
    this.litter.scale.setScalar(Math.max(0.001, 1 - k * 1.6));
    this.litter.visible = k < 0.6;
  }

  private updateWay(dt: number): void {
    const g = this.g, p = g.player, pp = p.pos;
    if (this.way === 'shut') {
      const d = Math.hypot(pp.x - WAY.x, pp.z - WAY.z);
      if (d < 4.4 && pp.y > this.lidY - 1.5 && pp.y < this.lidY + 2.5 && p.alive && !p.override && g.quests.isActive('main_way_down') && !g.windows?.isOpen) {
        this.way = 'rumble'; this.wayT = 0;
        const fx = pp.x, fz = pp.z;
        g.sfx('root_part', WAY.x, this.lidY, WAY.z, 1, 0.9);
        g.hud.toast('The roots are moving…');
        p.override = (ddt) => {
          // the roots draw you to the middle, then let go
          const k = clamp(this.wayT / 1.25, 0, 1), e = ease(k);
          const x = lerp(fx, WAY.x, e), z = lerp(fz, WAY.z, e), y = this.lidY + 0.12 - e * 0.25;
          p.vel.set(0, 0, 0); p.pos.set(x, y, z);
          g.physics.teleportPlayer(x, y, z); g.physics.step(ddt);
          p.grounded = true;
        };
      }
    } else if (this.way === 'rumble') {
      this.wayT += dt;
      g.cam.shake(dt * 0.9);
      if (Math.random() < dt * 30) g.world.particles.leaves(WAY.x + (Math.random() - 0.5) * 8, this.lidY + 0.3, WAY.z + (Math.random() - 0.5) * 8, 1, 0xc8862e);
      if (Math.random() < dt * 20) g.world.particles.puff(WAY.x + (Math.random() - 0.5) * 9, this.lidY + 0.1, WAY.z + (Math.random() - 0.5) * 9, 1, 0x8a7a5a, 0.4, 0.5, 0.5);
      if (this.wayT > 1.3) {
        this.way = 'falling'; this.wayT = 0;
        if (this.lidBody) { g.physics.remove(this.lidBody); this.lidBody = null; }
        p.override = null; p.grounded = false; p.vel.set(0, -3, 0);
        g.sfx('door_stone', WAY.x, this.lidY, WAY.z, 0.8, 0.7);
        g.cam.shake(0.5);
        g.world.particles.leaves(WAY.x, this.lidY + 0.4, WAY.z, 40, 0xd8a83a);
        this.wind = g.audio.loop('wind_glide', { volume: 0, pitch: 0.8 });
      }
    } else if (this.way === 'falling') {
      this.wayT += dt;
      this.part = Math.min(1, this.part + dt * 1.6);
      const fl = g.world.H.floorAt(WAY.x, WAY.z);
      const speed = clamp(-p.vel.y / 38, 0, 1);
      this.wind?.set({ volume: speed * 0.8, pitch: 0.7 + speed * 0.6 });
      // leaves fall with you, and the wind of it streaks past
      if (pp.y > fl + 14 && Math.random() < dt * 26) {
        const a = Math.random() * 6.28, d = 1 + Math.random() * 2.6;
        g.world.particles.emit({ x: pp.x + Math.cos(a) * d, y: pp.y - 4 - Math.random() * 8, z: pp.z + Math.sin(a) * d, vx: 0, vy: -p.vel.y * -0.55, vz: 0, life: 0.5, size: 0.05, sizeEnd: 0.02, color: 0xdff6ff, alpha: 0.5, stretch: 5, additive: true, glow: 1 });
        g.world.particles.leaves(pp.x + Math.cos(a) * d, pp.y - 2, pp.z + Math.sin(a) * d, 1, 0xd8a83a);
      }
      if (pp.y < fl + 9 || this.wayT > 14) {
        this.way = 'open';
        this.wind?.stop(); this.wind = null;
        if (!g.sim.hasFlag('fell_the_way_down')) g.bus.emit('flagSet', { flag: 'fell_the_way_down' });
        g.audio.stinger('discover');
      }
    } else if (this.part < 1) this.part = Math.min(1, this.part + dt * 1.6);
    // the King's Hall is lit from its wheel of candles
    if (Math.abs(pp.y - 262) < 16 && Math.hypot(pp.x + 140, pp.z - 120) < 34) {
      const fl = 0.92 + 0.08 * Math.sin(g.time * 7.3) * Math.sin(g.time * 3.1);
      g.world.lights.add(-140, 265.5, 120, 34, 1.25 * fl, 0.95 * fl, 0.6 * fl);
    }
    // in the shaft the fungus lights the rock about you: amber under the daylight, sea-green toward the halls
    if (this.part > 0.5 && pp.y < this.shaftTop + 2 && pp.y > this.shaftBot - 12 && Math.hypot(pp.x - WAY.x, pp.z - WAY.z) < 7) {
      const k = clamp((this.shaftTop - pp.y) / (this.shaftTop - this.shaftBot), 0, 1), w = 1.15;
      g.world.lights.add(pp.x, pp.y - 5, pp.z, 17, lerp(1.0, 0.3, k) * w, lerp(0.7, 0.9, k) * w, lerp(0.34, 0.8, k) * w);
      g.world.lights.add(WAY.x, Math.min(this.shaftTop - 3, pp.y + 16), WAY.z, 24, 0.85 * (1 - k), 0.78 * (1 - k), 0.6 * (1 - k));
    }
    if (this.way === 'rumble' || this.part > 0 && this.part < 1 || this.way === 'falling') this.poseLid();
  }

  // ------------------------------------------------------------ the root lift
  private get awake(): boolean { return this.g.sim.hasFlag('rootlift_unlocked'); }
  private at(end: 'top' | 'bottom'): boolean { return this.liftT >= 1 && Math.abs(this.liftY - (end === 'top' ? this.topY : this.botY)) < 0.3; }

  private liftPrompt(end: 'top' | 'bottom'): InteractPrompt | null {
    if (this.riding) return null;
    if (!this.awake) {
      if (end === 'top') return { label: 'The root lift', sub: 'Fast asleep. Something below must wake it.' };
      return this.g.quests.isActive('main_way_down') || this.g.sim.hasFlag('fell_the_way_down') ? { label: 'Wake the root lift', sub: this.g.player.onFire ? 'Touch your flame to its lantern' : 'It wants a flame from the hearth', icon: 'flame' } : null;
    }
    if (this.liftT < 1) return { label: 'The root lift', sub: 'On its way…' };
    if (this.at(end)) return { label: end === 'top' ? 'Ride the root lift down' : 'Ride the root lift up', sub: end === 'top' ? 'To the Lantern Market' : 'To the Hollow', icon: 'jump' };
    return { label: 'Call the root lift', sub: 'Pull the bell-root' };
  }

  private liftAct(end: 'top' | 'bottom'): void {
    const g = this.g, p = g.player;
    if (this.riding || this.liftT < 1) return;
    if (!this.awake) {
      if (end === 'bottom' && p.onFire) {
        p.busy('kindle', 0.9, 0.5, () => {
          g.bus.emit('flagSet', { flag: 'rootlift_unlocked' });
          g.world.particles.flash(LIFT.x, this.botY + 2, LIFT.z, 0xffd27a, 2.5, 0.3, 4);
          g.sfx('brazier_light', LIFT.x, this.botY + 2, LIFT.z, 1);
          g.hud.banner('The roots remember', 'The Root Lift wakes', '', true);
          g.audio.stinger('discover');
        });
      } else {
        g.sfx('ui_error', p.pos.x, p.pos.y, p.pos.z, 0.6);
        g.hud.toast(end === 'top' ? 'The root lift is fast asleep.' : 'It wants a flame. Take one from the Market Hearth.');
      }
      return;
    }
    if (!this.at(end)) { this.sendLift(end === 'top' ? this.topY : this.botY, 7); g.sfx('lever', LIFT.x, p.pos.y + 2, LIFT.z, 0.8); return; }
    // step aboard and ride
    this.riding = true;
    const fx = p.pos.x, fz = p.pos.z;
    let t = 0;
    this.sendLift(end === 'top' ? this.botY : this.topY, 9.5, 0.7);
    p.stow(true);
    p.override = (dt) => {
      t += dt;
      const k = ease(clamp(t / 0.6, 0, 1));
      const x = lerp(fx, LIFT.x, k), z = lerp(fz, LIFT.z, k), y = this.liftY + 0.02;
      if (dt > 1e-4) p.vel.set(0, 0, 0);
      p.pos.set(x, y, z);
      g.physics.teleportPlayer(x, y, z); g.physics.step(dt);
      p.grounded = true;
      if (this.liftT >= 1 && t > 1) {
        p.override = null; this.riding = false; p.stow(false);
        g.sfx('land_soft', x, y, z, 0.8);
        g.cam.shake(0.15);
      }
    };
  }

  /** The keeper's service: ride from whichever end you are at, calling the lift first if it is away. */
  private liftService(): boolean {
    const g = this.g, p = g.player.pos;
    if (!this.awake) {
      g.windows?.scene({ id: 'burdock.lift.asleep', lines: [{ speaker: 'burdock', text: 'She’s fast asleep, the old girl. Touch a flame from the Market Hearth to her lantern and she’ll wake for you.' }] });
      return true;
    }
    if (this.riding) return true;
    const end = p.y < this.topY - 20 ? 'bottom' : 'top';
    if (this.liftT >= 1 && this.at(end)) { this.liftAct(end); return true; }
    // away at the other end (or still moving): ring for it and step aboard when it lands
    if (this.liftT >= 1) this.sendLift(end === 'top' ? this.topY : this.botY, 7);
    this.rideWhenHere = end;
    g.sfx('lever', LIFT.x, p.y + 2, LIFT.z, 0.8);
    g.hud.toast('Burdock rings the bell-root. The lift is on its way.', 'info');
    return true;
  }

  private sendLift(to: number, seconds: number, delay = 0): void {
    this.liftFrom = this.liftY; this.liftTo = to; this.liftDur = seconds; this.liftT = -delay / seconds;
    this.g.sfx('rope_creak', LIFT.x, this.liftY, LIFT.z, 0.9, 0.6);
  }

  private updateLift(dt: number): void {
    const g = this.g;
    if (this.liftT < 1) {
      this.liftT = Math.min(1, this.liftT + dt / this.liftDur);
      const k = clamp(this.liftT, 0, 1);
      // ease out of the start and into the stop, steady in between
      const e = k < 0.15 ? (k * k) / 0.255 : k > 0.85 ? 1 - ((1 - k) * (1 - k)) / 0.255 : (k - 0.075) / 0.85;
      this.liftY = lerp(this.liftFrom, this.liftTo, e);
      this.creak -= dt;
      if (this.creak <= 0 && k > 0) { this.creak = 1.1 + Math.random() * 0.8; g.sfx('rope_creak', LIFT.x, this.liftY + 3, LIFT.z, 0.5, 0.8 + Math.random() * 0.3); }
      if (this.liftT >= 1) g.sfx('land_hard', LIFT.x, this.liftY, LIFT.z, 0.6, 0.7);
    }
    // the lift Burdock rang for has come: aboard, if you are still waiting by it
    const want = this.rideWhenHere;
    if (want && this.liftT >= 1) {
      if (!this.at(want)) this.sendLift(want === 'top' ? this.topY : this.botY, 7);
      else {
        this.rideWhenHere = null;
        const p = g.player.pos;
        if (Math.hypot(p.x - LIFT.x, p.z - LIFT.z) < 12 && Math.abs(p.y - this.liftY) < 4 && g.player.alive && !g.player.override) this.liftAct(want);
      }
    }
    const sway = this.liftT < 1 ? Math.sin(g.time * 1.7) * 0.012 : 0;
    this.deck.position.set(LIFT.x, this.liftY, LIFT.z);
    this.deck.rotation.set(sway, 0, sway * 0.7);
    this.deckBody.setNextKinematicTranslation({ x: LIFT.x, y: this.liftY - 0.14, z: LIFT.z });
    this.haul.scale.y = Math.max(0.05, this.topY + 4.5 - (this.liftY + 4.35));
    this.lampMat.uniforms.uTint.value.setRGB(1.0, 0.77, 0.42).multiplyScalar(this.awake ? 1.7 + Math.sin(g.time * 5) * 0.12 : 0.2);
    if (this.awake && dt > 0) g.world.lights.add(LIFT.x, this.liftY + 3.2, LIFT.z, 9, 1.0, 0.72, 0.4);
  }

  // ------------------------------------------------------------ the glowworm sky
  private updateSky(dt: number): void {
    const g = this.g, p = g.player, u = (g.world.glowworms.material as THREE.ShaderMaterial).uniforms;
    const H = g.world.H;
    const inHall = Math.hypot(p.pos.x - SKY.x, p.pos.z - SKY.z) < SKY.r && p.pos.y < H.h(p.pos.x, p.pos.z) - 30;
    const raise = inHall && p.onFire;
    if (raise) this.swirlHeld += dt; else this.swirlHeld = Math.max(0, this.swirlHeld - dt * 0.5);
    const want = raise ? 1 : 0;
    const before = this.swirl;
    this.swirl = damp(this.swirl, want, want ? 0.55 : 0.3, dt);
    u.uSwirl.value = this.swirl;
    u.uSwirlAt.value.set(SKY.x, H.floorAt(SKY.x, SKY.z) + 26, SKY.z, 27);
    if (raise && before < 0.02 && this.swirl >= 0.02) {
      g.sfx('glowworm_swirl', SKY.x, p.pos.y + 20, SKY.z, 1);
      g.cam.shake(0.1);
    }
    if (this.swirl > 0.03 && dt > 0) {
      // the whole hall brightens as they wheel
      g.world.lights.add(SKY.x, H.floorAt(SKY.x, SKY.z) + 24, SKY.z, 70, 0.3 * this.swirl, 0.75 * this.swirl, 1.0 * this.swirl);
    }
    if (!this.skySeen && this.swirlHeld > 3.2) {
      this.skySeen = true;
      g.bus.emit('flagSet', { flag: 'glowworm_sky_seen' });
      g.hud.banner('A wonder', 'The Glowworm Sky', '', true);
      g.audio.stinger('discover');
    }
  }

  // ------------------------------------------------------------ the wheel in the dark
  private updateMill(dt: number): void {
    const g = this.g, p = g.player.pos, w = g.world.millWheel;
    const d = Math.hypot(p.x - WHEEL.x, p.z - WHEEL.z);
    if (d > 90 || p.y > 170) { if (this.wheelLoop) { this.wheelLoop.stop(); this.wheelLoop = null; } return; }
    w.rotation.x -= dt * 0.3;
    g.world.caves.millWheelAngle.value = w.rotation.x;
    if (!this.wheelLoop) this.wheelLoop = g.audio.loop('waterwheel', { volume: 0, x: WHEEL.x, y: WHEEL.y, z: WHEEL.z });
    this.wheelLoop.set({ volume: clamp(1.1 - d / 60, 0, 0.9) });
    const part = g.world.particles, water = 120.5;
    if (dt > 0 && d < 60) {
      // the launder's spill, and the churn where the paddles come up out of the water
      for (let i = 0; i < 3; i++) part.emit({ x: WHEEL.x - 2.6 + Math.random() * 1.2, y: WHEEL.y + WHEEL.r + 2.0, z: WHEEL.z - 1.2 + (Math.random() - 0.5) * 1.4, vx: -1.2, vy: -1, vz: (Math.random() - 0.5) * 0.6, life: 0.9, size: 0.16, sizeEnd: 0.1, color: 0xbfe8e0, alpha: 0.75, gravity: 16, stretch: 3, lit: true });
      const hz = Math.sqrt(Math.max(0, WHEEL.r * WHEEL.r - (WHEEL.y - water) ** 2));
      for (const s of [-1, 1]) if (Math.random() < dt * 22) {
        const x = WHEEL.x + (Math.random() - 0.5) * WHEEL.width, z = WHEEL.z + s * hz;
        part.emit({ x, y: water + 0.1, z, vx: (Math.random() - 0.5) * 1.5, vy: 1.5 + Math.random() * 2.2, vz: -s * (0.5 + Math.random()), life: 0.7, size: 0.22, sizeEnd: 0.5, color: 0xd8f4ee, alpha: 0.6, gravity: 7, lit: true });
        if (Math.random() < 0.3) part.emit({ x, y: water + 0.04, z: z + s * 0.6, life: 1.1, size: 0.5, sizeEnd: 2.4, color: 0xbfe8e0, alpha: 0.35, shape: Shape.Ring, lit: true, flat: true });
      }
    }
    // your flame finds it: the great wheel looms up out of the black
    const lit = g.world.fires.isLit('drowned_wheel');
    const found = lit || (g.player.onFire && d < 34);
    this.wheelGlow = damp(this.wheelGlow, found ? 1 : 0, found ? 0.9 : 0.5, dt);
    const k = this.wheelGlow;
    if (k > 0.02 && dt > 0) {
      g.world.lights.add(WHEEL.x - 7, WHEEL.y + 5, WHEEL.z - 3, 30, 1.25 * k, 0.86 * k, 0.5 * k);
      g.world.lights.add(WHEEL.x - 3, WHEEL.y - 2, WHEEL.z + 8, 22, 0.5 * k, 0.72 * k, 0.7 * k);
    }
    if (!this.wheelSeen) {
      this.wheelHeld = found && d < 34 ? this.wheelHeld + dt : 0;
      // near it in the dark with no flame: say what it wants (the step only says to see it)
      if (!found && d < 30 && !this.wheelHint) {
        this.wheelHint = true;
        const oil = g.sim.countItem('lamp_oil') > 0;
        g.hud.toast(oil ? 'Something huge turns out there in the black. Your flame would show it: a Lamp Oil relights it.' : 'Something huge turns out there in the black. Your flame would show it.', 'info');
      }
      if (this.wheelHeld > 1.6) {
        this.wheelSeen = true;
        g.bus.emit('flagSet', { flag: 'wheel_seen' });
        g.hud.banner('A wonder', 'The Wheel in the Dark', '', true);
        g.audio.stinger('discover');
        g.sfx('giant_step', WHEEL.x, WHEEL.y, WHEEL.z, 1, 0.7);
        g.cam.shake(0.35);
      }
    }
  }

  // ------------------------------------------------------------ a hand back up
  /** Nobody is lost through a crack in the world: slip under the floor and you are set back where you last stood. */
  private updateRescue(dt: number): void {
    const g = this.g, p = g.player, H = g.world.H, x = p.pos.x, z = p.pos.z;
    if (p.override || !p.alive) { this.fallT = 0; return; }
    if (p.grounded) {
      this.safeT += dt;
      if (this.safeT > 0.6) { this.safeT = 0; this.safe.copy(p.pos); this.hasSafe = true; }
    }
    let low = H.h(clamp(x, -249, 249), clamp(z, -249, 249));
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const sx = clamp(x + i * 2.2, -249, 249), sz = clamp(z + j * 2.2, -249, 249);
      if (H.caveOpen(sx, sz)) low = Math.min(low, H.floorAt(sx, sz));
    }
    const lost = p.pos.y < low - 9 || Math.abs(x) > 258 || Math.abs(z) > 258;
    this.fallT = lost ? this.fallT + dt : 0;
    if (this.fallT > 0.5 && this.hasSafe) {
      this.fallT = 0;
      p.teleport(this.safe.x, this.safe.y + 0.25, this.safe.z, p.yaw);
      g.world.particles.puff(this.safe.x, this.safe.y + 0.4, this.safe.z, 8, 0xe8dcc0, 1, 0.8, 0.8);
      g.bus.emit('toast', { text: 'You catch yourself and scramble back.', kind: 'info' });
    }
  }

  update(dt: number): void {
    this.updateRescue(dt);
    this.updateWay(dt);
    this.updateLift(dt);
    this.updateSky(dt);
    this.updateMill(dt);
    // warm air you can see: motes rising over each vent when you are near
    const p = this.g.player.pos;
    if (dt > 0 && p.x > 150 && p.z < -50 && p.y < 200) {
      for (const [x, z, r, h] of VENTS) {
        if (Math.random() > dt * 14) continue;
        const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * r, y = this.g.world.H.floorAt(x, z);
        this.g.world.particles.emit({ x: x + Math.cos(a) * d, y: y + Math.random() * h * 0.5, z: z + Math.sin(a) * d, vx: 0, vy: 5 + Math.random() * 4, vz: 0, life: 1.6 + Math.random(), size: 0.07, sizeEnd: 0.02, color: 0xffd8a0, colorEnd: 0x8fd8ff, alpha: 0.7, glow: 1.4, additive: true, stretch: 2.5 });
      }
    }
  }
}
