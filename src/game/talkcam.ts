// The talk shot. When a conversation opens the camera leaves the hero's back
// and frames whoever is speaking: face in the upper half above the talk box on
// a phone, face and the hero's shoulder on a wide screen. The hero steps back
// off the speaker's toes first. When the talk closes the travel camera returns.
import * as THREE from 'three';
import { NPC_LOOKS } from '../art/human';
import { dampAngle } from '../core/math';
import type { NpcId } from '../data/roster';
import type { Game, GameSystem } from './game';
import { talkShot, vfovFor } from './talkshot';

const _pos = new THREE.Vector3(), _look = new THREE.Vector3();
/** folk who sit: their face is lower than their size says */
const SEATED: Partial<Record<NpcId, number>> = { teasel: 0.46 };
/** how close the hero may stand to whoever they are talking to */
const ARM = 1.75;

export class TalkCam implements GameSystem {
  private who: NpcId | null = null;
  private on = false;
  private t = 0;
  private side = 1;
  private dist = 3;

  constructor(private g: Game) {
    g.bus.on('npcTalked', ({ npc }) => { this.who = npc; });
  }

  update(_dt: number, real: number): void {
    const g = this.g, open = !!g.windows?.isOpen;
    if (!this.on) {
      if (!open) { this.who = null; return; }
      if (!this.who || g.cam.inCine || g.cam.fp > 0.2) return;
      const at = g.locate(this.who);
      if (!at) return;
      this.begin(at);
    }
    if (!open || !this.who) { this.end(); return; }
    const at = g.locate(this.who);
    if (!at) { this.end(); return; }
    this.t += real;
    this.aim(at, real);
    g.cam.cineMove(_pos, _look);
  }

  private headOf(at: { x: number; y: number; z: number }): number {
    const size = NPC_LOOKS[this.who!]?.size ?? 1;
    return at.y + 1.5 * size - (SEATED[this.who!] ?? 0) * size;
  }

  private begin(at: { x: number; y: number; z: number }): void {
    const g = this.g, p = g.player;
    this.on = true;
    this.t = 0;
    // off the speaker's toes: the hero walks back to arm's length, facing them
    const dx = p.pos.x - at.x, dz = p.pos.z - at.z, d = Math.hypot(dx, dz) || 1;
    if (d < ARM && !p.override && p.grounded) {
      const fx = p.pos.x, fz = p.pos.z;
      const tx = at.x + (dx / d) * ARM, tz = at.z + (dz / d) * ARM;
      // only if the ground there is the ground here: never back off a ledge or into a wall
      const clear = g.physics.sweep(fx, p.pos.y + 0.9, fz, dx / d, 0, dz / d, ARM - d, 0.3) >= ARM - d - 0.01;
      const gy = g.physics.raycast(tx, p.pos.y + 1.2, tz, 0, -1, 0, 2.4);
      if (clear && gy < 2.2 && Math.abs(1.2 - gy) < 0.5) {
        const ty = p.pos.y + 1.2 - gy;
        let k = 0;
        p.override = (dt) => {
          k = Math.min(1, k + dt / 0.35);
          const e = k * k * (3 - 2 * k);
          const x = fx + (tx - fx) * e, z = fz + (tz - fz) * e, y = p.pos.y + (ty - p.pos.y) * e;
          p.vel.set(0, 0, 0); p.pos.set(x, y, z);
          p.yaw = dampAngle(p.yaw, Math.atan2(at.x - x, at.z - z), 12, dt);
          g.physics.teleportPlayer(x, y, z); g.physics.step(dt);
          p.grounded = true;
          if (k >= 1) p.override = null;
        };
      }
    }
    // the side with more room behind it gets the lens
    const head = this.headOf(at);
    let best = -1;
    for (const s of [1, -1]) {
      const shot = talkShot({ sx: at.x, sy: head, sz: at.z, hx: p.pos.x, hz: p.pos.z, side: s, layout: g.cam.layout, aspect: g.engine.width / g.engine.height, dist: 1 });
      const room = g.physics.sweep(at.x, head, at.z, shot.dx, shot.dy, shot.dz, shot.reach, 0.22, 0.5);
      if (room > best + 0.4) { best = room; this.side = s; this.dist = Math.max(1.3, Math.min(shot.reach, room - 0.05)); }
    }
    this.aim(at, 0);
    g.cam.cineShot(_pos, _look, this.fov(), 0.55);
  }

  private fov(): number { return this.g.cam.layout === 'portrait' ? 40 : 42; }

  private aim(at: { x: number; y: number; z: number }, _real: number): void {
    const g = this.g, p = g.player;
    const shot = talkShot({ sx: at.x, sy: this.headOf(at), sz: at.z, hx: p.pos.x, hz: p.pos.z, side: this.side, layout: g.cam.layout, aspect: g.engine.width / g.engine.height, dist: this.dist, vfov: vfovFor(this.fov(), g.engine.width / g.engine.height) });
    // a slow drift, so the shot breathes
    const sway = Math.sin(this.t * 0.35) * 0.06;
    _pos.set(shot.px + shot.rx * sway, shot.py + Math.sin(this.t * 0.27) * 0.02, shot.pz + shot.rz * sway);
    _look.set(shot.lx, shot.ly, shot.lz);
  }

  private end(): void {
    if (this.on) this.g.cam.cineEnd(0.6);
    this.on = false;
    this.who = null;
  }
}
