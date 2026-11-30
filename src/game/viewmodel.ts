// First person: the hero's own hands and the ranged weapon, riding on the
// camera. Slides up as the view goes first-person, lags behind the look,
// bobs with each step, draws back with the charge and kicks on release.
import * as THREE from 'three';
import { Geo } from '../art/geo';
import { buildWeapon, type WeaponModel } from '../art/human';
import type { WeaponId } from '../data/roster';
import { toon } from '../render/toon';
import type { Game, GameSystem } from './game';

const FWD = new THREE.Vector3(0, 0, 1);
const _d = new THREE.Vector3(), _w = new THREE.Vector3();
const ease = (t: number): number => t * t * (3 - 2 * t);
const damp = (a: number, b: number, rate: number, dt: number): number => a + (b - a) * (1 - Math.exp(-rate * dt));

function armGeo(): THREE.BufferGeometry {
  // a forearm lying along +z: elbow at −0.5, wrist at 0, a mitten of a hand beyond
  const g = new Geo();
  g.limb(0, 0, -0.55, 0, 0, -0.05, 0.058, 0.038, 7, { color: 0xb9ad94, colorTop: 0xd9ceb4 });
  g.cyl(0.043, 0.043, 0.03, 7, [0, 0, -0.065, Math.PI / 2, 0, 0], { color: 0x2c7470 });
  g.ico(0.04, 1, [0, 0, 0.0, 0, 0, 0, 0.95, 0.8, 1.25], { color: 0xd9ae86 });
  g.ico(0.018, 0, [0.032, 0.0, 0.016], { color: 0xd9ae86 });
  return g.build();
}

export class ViewModel implements GameSystem {
  private root = new THREE.Group();   // follows the camera
  private rig = new THREE.Group();    // sway, bob and recoil
  private armL: THREE.Mesh; private armR: THREE.Mesh;
  private model: WeaponModel | null = null;
  private modelId = '';
  private handL = new THREE.Vector3(); private handR = new THREE.Vector3();
  private swayX = 0; private swayY = 0; private bob = 0; private kick = 0; private lastShots = 0; private whip = 0;
  /** world position of the muzzle (arrow tip, sling cup, kettle spout), for sparks and embers */
  readonly muzzle = new THREE.Vector3();

  constructor(private g: Game) {
    const mat = toon({ vertexColors: true, rim: 0.3, noShadow: true });
    const geo = armGeo();
    this.armL = new THREE.Mesh(geo, mat); this.armR = new THREE.Mesh(geo, mat);
    this.rig.add(this.armL, this.armR);
    this.root.add(this.rig);
    this.root.visible = false;
    g.engine.scene.add(this.root);
    for (const m of [this.armL, this.armR]) m.frustumCulled = false;
  }

  private equip(id: WeaponId): void {
    const tier = this.g.sim.state.weapons[id] ?? 0;
    const key = `${id}|${tier}`;
    if (key === this.modelId) return;
    this.modelId = key;
    if (this.model) { this.model.group.removeFromParent(); this.model.off?.removeFromParent(); }
    const m = (this.model = buildWeapon(id, tier));
    this.rig.add(m.group);
    if (m.off) this.rig.add(m.off);
    m.group.traverse((o) => { o.frustumCulled = false; });
    m.off?.traverse((o) => { o.frustumCulled = false; });
  }

  private arm(mesh: THREE.Mesh, ex: number, ey: number, ez: number, hand: THREE.Vector3): void {
    mesh.position.copy(hand);
    _d.set(hand.x - ex, hand.y - ey, hand.z - ez).normalize();
    mesh.quaternion.setFromUnitVectors(FWD, _d);
  }

  update(dt: number, real: number): void {
    const g = this.g, p = g.player, cam = g.engine.camera, cr = g.cam;
    const on = p.drawn === 'ranged' && !!p.ranged && cr.fp > 0.25 && p.alive && !cr.inCine;
    this.root.visible = on;
    if (!on || !p.ranged) return;
    this.equip(p.ranged);
    const m = this.model!;
    // the camera looks down −z; the models are built looking down +z
    this.root.position.copy(cam.position);
    this.root.quaternion.copy(cam.quaternion);
    this.root.rotateY(Math.PI);

    const k = ease(Math.min(1, Math.max(0, (cr.fp - 0.25) / 0.75)));
    const sp = Math.min(1, Math.hypot(p.vel.x, p.vel.z) / 5);
    this.bob += real * (5 + sp * 6) * (p.grounded ? sp : 0);
    this.swayX = damp(this.swayX, Math.max(-0.07, Math.min(0.07, -g.input.lookX * 1.6)), 9, real);
    this.swayY = damp(this.swayY, Math.max(-0.07, Math.min(0.07, g.input.lookY * 1.6)), 9, real);
    if (p.shotCount !== this.lastShots) { this.lastShots = p.shotCount; this.kick = 1; this.whip = 1; }
    this.kick = damp(this.kick, 0, 11, real);
    this.whip = damp(this.whip, 0, 7, real);
    const c = p.charge, ads = cr.ads, t = g.time;
    const tremble = c > 0.95 ? Math.sin(t * 38) * 0.003 : 0;
    const r = this.rig;
    r.position.set(-this.swayX * 0.6 + Math.sin(this.bob) * 0.012 * sp + tremble, (k - 1) * 0.5 + this.swayY * 0.5 - Math.abs(Math.cos(this.bob)) * 0.014 * sp - (1 - Math.min(1, p.vel.y > 0 ? 1 : 1 + p.vel.y * 0.02)) * 0.04, -this.kick * 0.07);
    r.rotation.set(-this.kick * 0.09 + this.swayY * 0.5, this.swayX * 0.8, Math.sin(this.bob) * 0.014 * sp);

    const style = m.style;
    const nx = Math.min(1, cam.aspect * 1.25); // portrait screens are narrow: bring the hands in
    if (style === 'bow') {
      // bow upright in the left hand, canted; the right hand draws the arrow to the cheek
      const bow = m.off!, s = 0.5;
      const bx = (0.1 - ads * 0.06) * nx, by = -0.3 + ads * 0.03, bz = 0.86;
      const pull = (0.1 + c * 0.24) * (1 - this.whip) + this.whip * -0.02;
      bow.scale.setScalar(s); m.group.scale.setScalar(s);
      bow.position.set(bx, by, bz); bow.rotation.set(0, 0, -0.95 + ads * 0.25);
      // the string is part of the bow mesh, so sell the draw with the arrow and hand
      m.group.visible = p.sinceShot > 0.22;
      m.group.position.set(bx - 0.016, by + 0.024, bz - pull + 0.36 * s);
      m.group.rotation.set(0, 0, 0);
      this.handL.set(bx + 0.01, by - 0.02, bz + 0.02);
      this.handR.set(bx - 0.02, by + 0.02, bz - pull - 0.14 * s);
      this.arm(this.armL, 0.3 * nx + 0.1, -0.7, 0.3, this.handL);
      this.arm(this.armR, -0.26 * nx - 0.06, -0.6, bz - pull - 0.6, this.handR);
      this.muzzle.set(bx, by + 0.03, bz + 0.3);
    } else if (style === 'sling') {
      // a stave sling in the right hand: back over the shoulder as it charges, whipped forward to throw
      const back = c * 0.75 * (1 - this.whip) - this.whip * 0.95;
      const out = c * (1 - this.whip);
      const hx = (-0.17 + ads * 0.05) * nx - out * 0.07, hy = -0.34 + c * 0.05, hz = 0.72 - c * 0.12;
      m.group.scale.setScalar(0.6);
      m.group.position.set(hx, hy, hz);
      m.group.rotation.set(-0.5 - back, 0.12 - out * 0.5, 0.1 + Math.sin(t * 16) * 0.04 * c);
      this.handR.set(hx, hy, hz);
      this.handL.set(0.16 * nx, -0.47, 0.62);
      this.arm(this.armR, -0.3 * nx - 0.06, -0.8, 0.3, this.handR);
      this.arm(this.armL, 0.3 * nx + 0.08, -0.9, 0.3, this.handL);
      this.muzzle.set(hx - out * 0.2, hy + 0.36, hz + 0.3 - out * 0.2);
    } else {
      // the kettle: cradled in both hands, spout forward, rattling as the pressure builds
      const hx = (-0.1 + ads * 0.08) * nx, hy = -0.33 + ads * 0.03, hz = 0.72;
      const rat = c * 0.012;
      m.group.scale.setScalar(0.62);
      m.group.position.set(hx + Math.sin(t * 47) * rat, hy + Math.cos(t * 53) * rat, hz);
      m.group.rotation.set(-0.08 - this.kick * 0.2, 0.06, Math.sin(t * 41) * c * 0.05);
      this.handR.set(hx - 0.02, hy - 0.01, hz - 0.08);
      this.handL.set(hx + 0.09, hy - 0.05, hz + 0.13);
      this.arm(this.armR, -0.3 * nx - 0.06, -0.8, 0.3, this.handR);
      this.arm(this.armL, 0.3 * nx + 0.1, -0.85, 0.35, this.handL);
      this.muzzle.set(hx, hy + 0.075, hz + 0.42);
      if (c > 0.3 && dt > 0 && Math.random() < dt * 14 * c) { this.rig.localToWorld(_w.copy(this.muzzle)); g.world.particles.puff(_w.x, _w.y, _w.z, 1, 0xf2ead8, 0.03, 0.12, 0.5); }
    }
    this.rig.updateWorldMatrix(true, false);
    this.rig.localToWorld(this.muzzle);
    // a carried flame, or a full charge, glows at the business end: all tiny, this is right on the lens
    const hot = p.onFire || ((p.ranged === 'sling' || p.ranged === 'kettle') && c > 0.5);
    if (dt > 0 && hot) {
      g.world.lights.add(this.muzzle.x, this.muzzle.y, this.muzzle.z, 2.2, 0.5, 0.3, 0.12);
      if (Math.random() < dt * 12) g.world.particles.emit({ x: this.muzzle.x, y: this.muzzle.y, z: this.muzzle.z, vx: (Math.random() - 0.5) * 0.12, vy: 0.2 + Math.random() * 0.2, vz: (Math.random() - 0.5) * 0.12, life: 0.4 + Math.random() * 0.3, size: 0.018, sizeEnd: 0.004, color: 0xffc46b, colorEnd: 0xff5a1f, glow: 2.2, additive: true });
    }
    if (this.kick > 0.85 && dt > 0 && p.ranged === 'kettle') g.world.particles.flash(this.muzzle.x, this.muzzle.y, this.muzzle.z, 0xffb86a, 0.16, 0.07, 2.5);
  }
}
