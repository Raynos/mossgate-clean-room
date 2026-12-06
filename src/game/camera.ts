// The camera: a third-person boom that pulls in off walls, a first-person eye
// for ranged weapons, and a slow, deliberate blend between the two.
import * as THREE from 'three';
import { clamp, damp, easeInOutCubic, lerp } from '../core/math';
import type { Engine } from '../render/engine';
import { FallFraming } from './fallframing';
import { fightDepth, freeCone } from './fightshot';
import { bodyShown, layoutOf, tiltFor, TRAVEL, type Layout } from './framing';
import type { Physics } from './physics';

const _f = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Vector3(), _d = new THREE.Vector3();

export class CameraRig {
  /** heading: looks along (sin yaw, cos yaw). pitch: up is positive. */
  yaw = 0; pitch = -0.2;
  /** 0 third person … 1 first person */
  fp = 0;
  wantFP = false;
  /** boom length the player has chosen */
  zoom = 1;
  /** aiming down the weapon (charging a shot): tighter field of view */
  ads = 0; wantAds = false;
  /** eased camera-space sprint/charge kick */
  fovKick = 0;
  readonly forward = new THREE.Vector3(0, 0, 1);
  /** flat forward for movement */
  readonly flat = new THREE.Vector3(0, 0, 1);
  readonly pos = new THREE.Vector3();
  /** where a shot from the centre of the screen starts */
  readonly eye = new THREE.Vector3();
  private pivot = new THREE.Vector3();
  private dist = 5;
  /** how far the boom is tipped above the line of sight, so the hero stands low in the frame */
  private tilt = 0;
  private side = 0;
  /** the crane: how far the boom is swung up over what is behind the hero, and how much of the shoulder it keeps */
  private lift = 0; private sideK = 1;
  /** portrait, landscape or desktop: read by the talk and fight shots too */
  layout: Layout = 'portrait';
  /** 1 with room behind the hero, 0 when the lens is pressed up against the hood: the body is dithered by it */
  bodyShown = 1;
  /** the boom has been pushed in so close that the hero would fill the frame (with a little hysteresis) */
  squeezed = false;
  private trauma = 0;
  private kickPitch = 0; private kickYaw = 0; private kickVel = 0;
  private bob = 0;
  private t = 0;
  private first = true;
  private landDip = 0;
  private fallFraming = new FallFraming();
  // scripted shots
  private cine = 0; private cineWant = 0; private cineRate = 1;
  private cinePos = new THREE.Vector3(); private cineLook = new THREE.Vector3(); private cineFov = 50;
  private cinePosTo = new THREE.Vector3(); private cineLookTo = new THREE.Vector3();
  private cineEase = 0;

  /** the cave's own floor and roof, for keeping the camera inside it (set once the world is built) */
  cave: { floorAt(x: number, z: number): number; ceilAt(x: number, z: number): number } | null = null;
  /** The water level over a spot (very negative where there is none), so the lens never dips under it. */
  water: ((x: number, z: number, y: number) => number) | null = null;

  constructor(private engine: Engine, private physics: Physics) {}

  /** Shake: 0..1, adds up and dies away. */
  shake(amount: number): void { this.trauma = Math.min(1, this.trauma + amount); }
  /** Recoil: tips the view up and lets it settle. */
  kick(pitch: number, yaw = 0): void { this.kickVel += pitch * 22; this.kickYaw += yaw; }
  land(speed: number): void { this.landDip = Math.min(0.32, speed * 0.02); }

  /** Take the camera for a scripted shot. It glides from wherever it is. */
  cineShot(pos: THREE.Vector3, look: THREE.Vector3, fov = 50, seconds = 1.2): void {
    if (this.cineWant === 0 && this.cine < 0.01) { this.cinePos.copy(this.pos); this.cineLook.copy(this.pos).addScaledVector(this.forward, 10); }
    this.cinePosTo.copy(pos); this.cineLookTo.copy(look); this.cineFov = fov;
    this.cineWant = 1; this.cineRate = 1 / Math.max(0.01, seconds); this.cineEase = 2.2 / Math.max(0.2, seconds);
  }
  /** Move the scripted camera while a shot plays (a slow push or pan). */
  cineMove(pos: THREE.Vector3, look: THREE.Vector3): void { this.cinePosTo.copy(pos); this.cineLookTo.copy(look); }
  cineEnd(seconds = 1): void { this.cineWant = 0; this.cineRate = 1 / Math.max(0.01, seconds); }
  get inCine(): boolean { return this.cineWant > 0 || this.cine > 0.02; }

  /** A foe worth keeping in frame (touch only): with the look thumb at rest the camera eases round to hold it near the middle. */
  assist: { x: number; z: number } | null = null;
  /**
   * The fight, set each frame by FightCam: its middle, the boom it needs, how far into it we are (0..1)
   * and whether the camera may turn by itself (touch only: a mouse is never steered).
   */
  fight: { x: number; z: number; need: number; k: number; turn: boolean } | null = null;
  private lookIdle = 0;
  /** the boss or elite of the fight, if one is up: the lens keeps it in the picture on any screen (set by FightCam) */
  great: { x: number; z: number } | null = null;
  private hadGreat = false;
  private intro = 0;
  /**
   * A place that wants to be seen from the side with room (set each frame by whoever owns it, null otherwise): with the
   * look hand at rest the view eases round until the spot is ahead of the hero. The barred well-house door sets it, so
   * a hero stopped at the rope with the view along the house's front is seen from the yard, the door and rope past him,
   * not from a metre behind his hood with the roof and a door post filling the screen.
   */
  lean: { x: number; z: number } | null = null;

  /** Point the camera straight at something (used after respawn and when a talk begins). */
  face(yaw: number, pitch = -0.2): void { this.yaw = yaw; this.pitch = pitch; }

  frameFall(dt: number, boss: THREE.Object3D | null, hero: THREE.Object3D, manual: boolean): void {
    if (manual || this.inCine || this.wantFP || this.fp > 0.01 || this.lookIdle < 0.5 || this.engine.width >= this.engine.height) {
      this.fallFraming.clear();
      return;
    }
    this.fallFraming.update(this.engine.camera, this.engine.width, this.engine.height, dt, boss, hero);
  }

  update(dt: number, feet: THREE.Vector3, o: { height: number; lookX: number; lookY: number; speed: number; grounded: boolean; mounted: boolean; sprint: number; under: boolean }): void {
    this.t += dt;
    const portrait = this.engine.height > this.engine.width;
    this.yaw -= o.lookX;
    this.lookIdle = Math.abs(o.lookX) + Math.abs(o.lookY) > 0.0005 ? 0 : this.lookIdle + dt;
    const fight = this.fight, fk = fight ? fight.k : 0;
    // a great foe is brought into the picture as it rises, and kept there while the look hand is at rest:
    // on a desktop too, where the lens is otherwise the player's alone
    const great = this.great;
    if (great && !this.hadGreat) this.intro = 1.6;
    this.hadGreat = !!great;
    this.intro = Math.max(0, this.intro - dt);
    if (great && this.fp < 0.3 && this.cine < 0.01 && this.lookIdle > (this.intro > 0 ? 0.12 : fight?.turn ? 0.45 : 0.9)) {
      const dx = great.x - feet.x, dz = great.z - feet.z;
      if (dx * dx + dz * dz > 1.5 * 1.5) {
        let d = Math.atan2(dx, dz) - this.yaw;
        d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2;
        const over = Math.abs(d) - (portrait ? 0.10 : 0.3);
        if (over > 0) {
          // A charge can cross the narrow portrait frame before the usual gentle correction.
          const rate = portrait && Math.abs(d) > 0.42 ? 6.0 : this.intro > 0 ? 3.4 : 2.2;
          this.yaw += Math.sign(d) * Math.min(over, over * dt * rate, dt * 5.5);
        }
      }
    } else if (fight && fight.turn && this.fp < 0.3 && this.cine < 0.01 && this.lookIdle > 0.45) {
      // touch: with the look thumb at rest the camera eases round to keep the fight in the picture
      const dx = fight.x - feet.x, dz = fight.z - feet.z;
      if (dx * dx + dz * dz > 1.5 * 1.5) {
        let d = Math.atan2(dx, dz) - this.yaw;
        d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2;
        const over = Math.abs(d) - freeCone(portrait);
        if (over > 0) this.yaw += Math.sign(d) * over * Math.min(1, dt * 2.6) * Math.min(1, (this.lookIdle - 0.45) * 2.5) * fk;
      }
    } else if (this.assist && this.fp < 0.3 && this.cine < 0.01 && this.lookIdle > 0.8) {
      const dx = this.assist.x - feet.x, dz = this.assist.z - feet.z;
      if (dx * dx + dz * dz > 2.2 * 2.2) {
        let d = Math.atan2(dx, dz) - this.yaw;
        d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2;
        // a portrait screen sees a narrow slice: hold the foe closer to the middle there
        const free = portrait ? 0.13 : 0.34, over = Math.abs(d) - free;
        if (over > 0) this.yaw += Math.sign(d) * over * Math.min(1, dt * 2.6) * Math.min(1, (this.lookIdle - 0.8) * 2);
      }
    }
    if (this.lean && !great && !fight && this.fp < 0.3 && this.cine < 0.01 && this.lookIdle > 0.35) {
      const dx = this.lean.x - feet.x, dz = this.lean.z - feet.z;
      if (dx * dx + dz * dz > 0.5 * 0.5) {
        let d = Math.atan2(dx, dz) - this.yaw;
        d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2;
        const over = Math.abs(d) - 0.2;
        if (over > 0) this.yaw += Math.sign(d) * over * Math.min(1, dt * 3) * Math.min(1, (this.lookIdle - 0.35) * 2.5);
      }
    }
    // under the hills a stair tips the view with it: looking level down a falling tunnel shows nothing but its roof
    if (o.under && this.cave && this.fp < 0.3 && this.cine < 0.01 && this.lookIdle > 0.6) {
      const f0 = this.cave.floorAt(feet.x, feet.z), f1 = this.cave.floorAt(feet.x + Math.sin(this.yaw) * 4, feet.z + Math.cos(this.yaw) * 4);
      if (Number.isFinite(f0) && Number.isFinite(f1) && Math.abs(feet.y - f0) < 1.5) {
        const slope = Math.atan2(f1 - f0, 4);
        if (Math.abs(slope) > 0.16) {
          const d = -0.2 + slope * 0.85 - this.pitch;
          if (Math.abs(d) > 0.06) this.pitch += d * Math.min(1, dt * 1.8) * Math.min(1, (this.lookIdle - 0.6) * 2);
        }
      }
    }
    // a view left pointing at the sky (after a shot loosed upward, or a ride that ended on a rise) comes back to the
    // road once the hero is walking again and the look has been left alone
    if (this.fp < 0.3 && this.cine < 0.01 && this.ads < 0.05 && this.pitch > 0.14 && o.speed > 1.2 && this.lookIdle > 1.4) {
      this.pitch += (-0.12 - this.pitch) * Math.min(1, dt * 1.3) * Math.min(1, (this.lookIdle - 1.4) * 1.5);
    }
    this.pitch = clamp(this.pitch + o.lookY, this.fp > 0.5 ? -1.35 : -1.15, this.fp > 0.5 ? 1.35 : 0.95);

    // blend third ↔ first person: unhurried, eased
    this.fp = clamp(this.fp + (this.wantFP ? dt / 0.42 : -dt / 0.36), 0, 1);
    const k = easeInOutCubic(this.fp);
    this.ads = damp(this.ads, this.wantAds && this.wantFP ? 1 : 0, 9, dt);

    // recoil spring
    this.kickVel += (-this.kickPitch * 190 - this.kickVel * 17) * dt;
    this.kickPitch += this.kickVel * dt;
    this.kickYaw = damp(this.kickYaw, 0, 9, dt);
    this.landDip = damp(this.landDip, 0, 9, dt);
    this.trauma = Math.max(0, this.trauma - dt * 1.7);
    const sh = this.trauma * this.trauma;
    const n = (s: number) => Math.sin(this.t * s) * Math.sin(this.t * s * 0.73 + 1.3);
    // (the crane lift, below, looks down the more the boom is swung up over what is behind the hero)
    // (and a lift below nought lets a steep look down out flatter, so the boom passes under a low roof behind the hero)
    const lifted = (l: number): number => (l > 0 ? Math.min(this.pitch, Math.max(-1.12, this.pitch - l * (1 - k))) : l < 0 ? Math.max(this.pitch, Math.min(-0.3, this.pitch - l * (1 - k))) : this.pitch);
    const jig = this.kickPitch + sh * 0.045 * n(47);
    let pitch = lifted(this.lift) + jig;
    const yaw = this.yaw + this.kickYaw + sh * 0.045 * n(53);
    const roll = sh * 0.04 * n(41);

    const cp = Math.cos(pitch);
    _f.set(Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp);
    this.forward.copy(_f);
    this.flat.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));

    // ---- third-person boom
    const lay = TRAVEL[(this.layout = layoutOf(this.engine.width, this.engine.height))];
    // the boom turns about the chest, so the feet can be set low in the frame and the view ahead stays open over the hood
    const anchor = o.height * (o.mounted ? 1.2 : 0.84);
    _p.set(feet.x, feet.y + anchor, feet.z);
    if (this.first) { this.pivot.copy(_p); this.first = false; }
    // the pivot trails the body a touch: it gives runs and landings their weight
    this.pivot.x = damp(this.pivot.x, _p.x, 22, dt); this.pivot.z = damp(this.pivot.z, _p.z, 22, dt);
    this.pivot.y = damp(this.pivot.y, _p.y, o.grounded ? 12 : 20, dt);
    if (this.pivot.distanceToSquared(_p) > 36) this.pivot.copy(_p);
    // speed draws the lens back a little: a sprint, a gallop and a glide all want more road in view
    const fast = clamp((o.speed - 6.5) / 9, 0, 1);
    // a fight draws it back further, by as much as the biggest thing in it needs
    const want = lay.depth * this.zoom * (o.mounted ? 1.14 : 1) * (o.under ? 0.86 : 1) * (1 + Math.max(0, -pitch) * 0.2) * (1 + fast * 0.12) * (fight ? fightDepth(fight.need, lay.depth, fk) : 1);
    // shoulder: the lens stands to the hero's right, unless a wall is there; further out in a fight, so the swing is seen past the hood
    const sideWant = lay.side * (1 + fk * 0.45) * (1 - k);
    const rx = -Math.cos(this.yaw), rz = Math.sin(this.yaw);
    // (both sweeps let go of what they start touching as they move off it: the boom is set right against a wall by
    // the shoulder sweep, a step later it starts a hair inside, and a sweep that stops at once read no room at all,
    // so on a bank or along a tower the lens slammed in to the hood and eased out again several times a second)
    const sideRoom = sideWant > 0.01 ? this.physics.sweep(this.pivot.x, this.pivot.y, this.pivot.z, rx, 0, rz, sideWant, LENS, THIN, true) : 0;
    this.side = sideRoom * this.sideK < this.side ? sideRoom * this.sideK : damp(this.side, sideRoom * this.sideK, 4, dt);
    // tipped up by the tilt, the lens looks along the line of sight from above it
    // (and it rises a little in a fight: a foe two strides ahead stands clear of the hood)
    this.tilt = damp(this.tilt, (tiltFor(lay.feet, (this.engine.camera.fov * Math.PI) / 180, anchor, this.dist) + fk * (portrait ? 0.06 : 0.03)) * (1 - k), 5, dt);
    // the boom from a shoulder `s` out, swung `l` further up than the one in use: sets _e and _d, gives its reach
    const boom = (s: number, l: number): number => {
      _e.set(this.pivot.x + rx * s, this.pivot.y - this.landDip, this.pivot.z + rz * s);
      const bp = pitch - l - this.tilt, cb = Math.cos(bp);
      _d.set(-Math.sin(yaw) * cb, -Math.sin(bp), -Math.cos(yaw) * cb);
      // looking up: the camera settles low behind the heels instead of burying itself in the ground,
      // so the hero stays small at the foot of the frame and the sky (or the cave roof) fills the rest
      let reach = want;
      const low = feet.y + 0.75 - _e.y;
      if (_d.y * want < low) {
        const flatLen = Math.hypot(_d.x, _d.z) * want;
        const fx = flatLen > 1e-4 ? _d.x / Math.hypot(_d.x, _d.z) : -this.flat.x, fz = flatLen > 1e-4 ? _d.z / Math.hypot(_d.x, _d.z) : -this.flat.z;
        const back = Math.max(flatLen, want * 0.72);
        _d.set(fx * back, low, fz * back);
        reach = _d.length();
        _d.multiplyScalar(1 / reach);
      }
      return reach;
    };
    // the crane: a boom that would be cut short (a stair falling away under the hero puts the steps behind him in its
    // path; a tunnel bending round puts its wall there) swings up over it, and in off the shoulder when the shoulder is
    // what is in the way, before it is pushed in to the hood. It looks a third further than it reaches, so it starts to
    // swing ahead of the contact, and it settles at the least swing that clears.
    // under the hills the cave is a shell with nothing behind it, and the sides of an open cut have no skin to sweep
    // against: there the boom also keeps inside the open cave as the grid has it, along its whole length and a lens's
    // width either side, so the lens never ends up in a wall, over a roof, or round a bend from the hero
    const cave = this.cave;
    // (the hero standing in open cave by the grid, not the world's own `under`: that waits for the lens to be 9 m down,
    // and the open cut and the first covered flights above it are shallower)
    const caveFree = cave && cave.ceilAt(feet.x, feet.z) - cave.floorAt(feet.x, feet.z) > 1.1 && feet.y > cave.floorAt(feet.x, feet.z) - 1 && feet.y < cave.ceilAt(feet.x, feet.z)
      ? (len: number): number => {
        const px = -_d.z, pz = _d.x, pl = Math.hypot(px, pz) || 1, ox = (px / pl) * 0.45, oz = (pz / pl) * 0.45;
        // the line itself: the first spot it leaves the open cave
        // (tested on the same steps whatever the length asked, so a boom easing out is cut back to the very spot it was
        // cut to the frame before, not a step short of it one frame and past it the next, which pumped the lens)
        let free = len;
        for (let t = 0.45; t < len + 0.3; t += 0.3) {
          const x = _e.x + _d.x * t, y = _e.y + _d.y * t, z = _e.z + _d.z * t;
          const f = cave.floorAt(x, z), c = cave.ceilAt(x, z);
          if (c - f < 1.1 || y > c - 0.25 || y < f + 0.15) { free = Math.max(0.4, Math.min(len, t - 0.3)); break; }
        }
        // the lens at its end: a lens's width clear either side too (a hero hugging the inside of a bend has the wall
        // at his elbow, so this is asked of the lens only, and not within arm's reach of him)
        for (let t = free; t > 1.2; t = Math.ceil((t - 0.45) / 0.3 - 1e-6) * 0.3 + 0.15) {
          const x = _e.x + _d.x * t, y = _e.y + _d.y * t, z = _e.z + _d.z * t;
          let ok = true;
          for (const q of [-1, 1]) {
            const f2 = cave.floorAt(x + ox * q, z + oz * q), c2 = cave.ceilAt(x + ox * q, z + oz * q);
            if (c2 - f2 < 0.6 || y < f2 + 0.1 || y > c2 - 0.1) ok = false;
          }
          if (ok) return t;
        }
        return Math.min(free, 1.2);
      }
      : null;
    if (k < 0.5 && this.cine < 0.01) {
      const clear = (s: number, l: number): number => {
        const reach = boom(s, l), r = reach * 1.3, hit = this.physics.sweep(_e.x, _e.y, _e.z, _d.x, _d.y, _d.z, r, LENS, THIN, true);
        if (!caveFree) return hit / r;
        // (the lens's room either side is asked where the lens would stand, not only a third further out: past a bend
        // the far end can be clear while the lens itself, short of it, is against the wall)
        return Math.min(Math.min(hit, caveFree(hit)) / r, caveFree(Math.min(hit, reach)) / reach);
      };
      const now = lifted(this.lift);
      let pick = -1, pickSide = 1, best = -1, pickF = 0;
      const held = clear(this.side, 0);
      if (Math.abs(this.lift) > 0.01 || this.sideK < 0.99 || held < 0.98) {
        // (the fixed tries, then each pitch of the table that suits the look, kept and dropped shoulder in turn: read
        // from the tables in place, nothing built per frame)
        const to = this.pitch > -0.05 ? CRANE_TO : this.pitch < -0.6 ? CRANE_OUT : NO_PITCHES;
        for (let q = 0, n = CRANE.length + to.length * 2; q < n; q++) {
          const c = q < CRANE.length ? CRANE[q] : null;
          const sk = c ? c[0] : 1 - ((q - CRANE.length) & 1), l = c ? c[1] : this.pitch - to[(q - CRANE.length) >> 1];
          // (l is from the player's own pitch; boom() swings from the pitch in use, which already holds the lift)
          const f = clear(sideRoom * sk, now - lifted(l));
          if (f >= 0.98) { pick = l; pickSide = sk; pickF = f; break; }
          // (with none clear, the most room, and only then the least swing: a short boom puts the hero's hood in the frame)
          const score = f - Math.abs(l) * 0.08 - (1 - sk) * 0.05;
          if (score > best) { best = score; pick = l; pickSide = sk; pickF = f; }
        }
      } else pick = 0;
      // (it swings as fast as the boom is pushed in, about a tenth of a second, so a thumb turning the view into a
      // wall at a stair's bend sees the crane rise rather than the hood; it lets down slowly)
      const swing = pick * this.lift < 0 || Math.abs(pick) > Math.abs(this.lift);
      // (a step round the inside of a bend can close the boom in use to under half in a single frame, the lens's room
      // either side being gone at once, while the crane's pick is clear: then the pick is taken at once, a short step
      // of the lens, rather than the lens slammed in to the hood and eased slowly out again)
      if (held < 0.5 && pickF > held + 0.3) {
        if (pickSide < this.sideK) { this.sideK = pickSide; this.side = Math.min(this.side, sideRoom * pickSide); }
        if (swing) { this.lift = pick; pitch = lifted(this.lift) + jig; }
      }
      this.lift = swing ? damp(this.lift, pick, 25, dt) : damp(this.lift, pick, 1.6, dt);
      this.sideK = pickSide < this.sideK ? damp(this.sideK, pickSide, 25, dt) : damp(this.sideK, pickSide, 2, dt);
    } else { this.lift = damp(this.lift, 0, 4, dt); this.sideK = damp(this.sideK, 1, 4, dt); }
    const reach = boom(this.side, 0);
    // a ball the size of the near plane is swept down the boom, so the lens stops short of a wall instead of looking through its skin;
    // posts, saplings and folk do not stop it: they are faded, not flinched from
    let room = this.physics.sweep(_e.x, _e.y, _e.z, _d.x, _d.y, _d.z, reach, LENS, THIN, true);
    if (caveFree) room = caveFree(room);
    // (a hero backed up against a wall has it within a lens's width of his head: held 0.4 out the lens was in the
    // stone, docs/ROUND-1-CHECK.md, Borrow 1. There a ball just round the near plane's corners is swept instead, and
    // the lens may come in to the hood, which is hidden when squeezed, rather than through the wall's face)
    else if (room < 0.4) room = Math.min(0.4, this.physics.sweep(_e.x, _e.y, _e.z, _d.x, _d.y, _d.z, 0.4, NEAR_BALL, THIN, true));
    room = Math.max(caveFree ? 0.4 : 0, Math.min(reach, room));
    // (pushed in to within a few strides of the hero it is cut at once: eased, a hero backing into a wall at a run
    // had the lens in the stone for a few frames on the way in)
    this.dist = room < this.dist ? (room < 3 ? room : damp(this.dist, room, 40, dt)) : damp(this.dist, room, 2.4, dt);
    this.pos.copy(_e).addScaledVector(_d, this.dist);
    // never skim so close to the ground that the near plane cuts it open
    // (and never lift through a low roof to do it: under the hills the probe starts below the ceiling and the lift stops short of it)
    const up = Math.min(1.75, this.physics.raycast(this.pos.x, this.pos.y, this.pos.z, 0, 1, 0, 1.75));
    const top = Math.max(0.05, Math.min(1.6, up - 0.15));
    const under = this.physics.raycast(this.pos.x, this.pos.y + top, this.pos.z, 0, -1, 0, top + 0.6) - top;
    if (under < 0.55) this.pos.y += Math.min(0.55 - under, Math.max(0, up - 0.3));
    // under the hills the camera stays inside the open cave whatever the colliders say: the eased boom is cut at once
    // where the grid closes (above, the room it eases out to was already held inside it)
    if (caveFree && cave) {
      const cut = caveFree(this.dist);
      if (cut < this.dist) { this.dist = cut; this.pos.copy(_e).addScaledVector(_d, this.dist); }
      const f = cave.floorAt(this.pos.x, this.pos.z), c = cave.ceilAt(this.pos.x, this.pos.z);
      if (c - f > 0.9) this.pos.y = Math.min(Math.max(this.pos.y, f + 0.4), c - 0.45);
    }

    // the lens stays out of the water: a hero wading or swimming is watched from above the surface, never from under it
    if (this.water) {
      const wy = this.water(this.pos.x, this.pos.z, feet.y + 0.5);
      if (wy > -1e8 && this.pos.y < wy + 0.32 && this.pos.y > wy - 3 && feet.y + o.height > wy) { const lift = wy + 0.32 - this.pos.y; this.pos.y += up >= 1.75 ? lift : Math.min(lift, Math.max(0, up - 0.3)); }
    }

    this.squeezed = this.dist < (this.squeezed ? 1.05 : 0.8);
    this.bodyShown = bodyShown(this.dist);

    // ---- first-person eye
    this.bob += dt * Math.min(9, o.speed * 1.9) * (o.grounded ? 1 : 0);
    const bobAmt = Math.min(1, o.speed / 6) * (o.grounded ? 1 : 0) * (1 - this.ads * 0.7);
    this.eye.set(feet.x, feet.y + o.height * 0.9 - this.landDip * 0.8 + Math.sin(this.bob * 2) * 0.018 * bobAmt, feet.z);
    this.eye.x += Math.cos(this.yaw) * Math.cos(this.bob) * 0.014 * bobAmt; this.eye.z -= Math.sin(this.yaw) * Math.cos(this.bob) * 0.014 * bobAmt;
    this.pos.lerp(this.eye, k);

    const cam = this.engine.camera;
    cam.position.copy(this.pos);
    cam.rotation.set(pitch, yaw + Math.PI, roll, 'YXZ');
    // field of view: wider first-person, tighter when aiming, a kick when sprinting
    this.fovKick = damp(this.fovKick, o.sprint, 5, dt);
    let fov = lerp(56, 64, k) * (1 - this.ads * 0.2) + this.fovKick * 5 * (1 - k);

    // ---- scripted shots take over smoothly
    const cs = dt * this.cineRate;
    this.cine = this.cineWant > this.cine ? Math.min(this.cineWant, this.cine + cs) : Math.max(this.cineWant, this.cine - cs);
    if (this.cine > 0) {
      this.cinePos.x = damp(this.cinePos.x, this.cinePosTo.x, this.cineEase, dt); this.cinePos.y = damp(this.cinePos.y, this.cinePosTo.y, this.cineEase, dt); this.cinePos.z = damp(this.cinePos.z, this.cinePosTo.z, this.cineEase, dt);
      this.cineLook.x = damp(this.cineLook.x, this.cineLookTo.x, this.cineEase, dt); this.cineLook.y = damp(this.cineLook.y, this.cineLookTo.y, this.cineEase, dt); this.cineLook.z = damp(this.cineLook.z, this.cineLookTo.z, this.cineEase, dt);
      const w = easeInOutCubic(this.cine);
      _q0.copy(cam.quaternion);
      cam.position.lerp(this.cinePos, w);
      _m.lookAt(this.cinePos, this.cineLook, THREE.Object3D.DEFAULT_UP);
      _q1.setFromRotationMatrix(_m);
      cam.quaternion.copy(_q0).slerp(_q1, w);
      fov = lerp(fov, this.cineFov, w);
      this.pos.copy(cam.position);
    }
    cam.updateMatrixWorld();
    this.engine.setFov(fov);
    this.fallFraming.resetProjection(cam);
  }
}
/** the lens as a ball: a little over the near plane's reach */
const LENS = 0.22;
/** a ball just round the near plane's corners (0.12 out, the widest portrait view), for a lens pushed right in */
const NEAR_BALL = 0.17;
/** cylinders thinner than this are posts, saplings, folk, and a brazier's bowl: the picture cuts a round in them over the hero (render/toon.ts) */
const THIN = 0.72;
/** the crane's tries, cheapest first: [share of the shoulder kept, swing up in radians] */
const CRANE: readonly (readonly [number, number])[] = [[1, 0], [1, 0.15], [0, 0], [1, 0.3], [0, 0.15], [1, 0.45], [0, 0.3], [1, 0.6], [0, 0.45], [1, 0.75], [0, 0.6], [0, 0.75]];
/**
 * and after them, swings to these pitches, looking down: a player looking up at the roof on a stair going down has
 * the boom low behind the heels, in the steps above, and from there it must swing further than any fixed amount
 */
const CRANE_TO = [-0.3, -0.5, -0.7, -0.9];
// and a steep look down, its boom up into a low roof (a house, a cave's ceiling), comes out flatter, under it
const CRANE_OUT = [-0.6, -0.45, -0.3];
const NO_PITCHES: readonly number[] = [];
const _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion(), _m = new THREE.Matrix4();
