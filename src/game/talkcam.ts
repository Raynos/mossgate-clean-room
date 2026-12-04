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
      if (!this.who || g.cam.inCine) return;
      const at = g.locate(this.who);
      if (!at) return;
      // a sling drawn has the view at the hero's own eye: it is put away for the talk and the shot starts at once,
      // gliding out of the eye. (The shot used to wait for the eye view to end, which with the sling drawn it never
      // did: the speaker's first line typed over whatever the hero's eye was on, grass and flowers at her feet.)
      if (g.player.drawn === 'ranged') g.player.swap();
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
    // Where the hero stands to talk: back to arm's length if they are on the speaker's toes, and round to a clear
    // side if something waist-high (a brazier, a stall, a crate) stands between the two and would fill the shot.
    const dx = p.pos.x - at.x, dz = p.pos.z - at.z, d = Math.hypot(dx, dz) || 1;
    let hx = p.pos.x, hz = p.pos.z;
    if (!p.override && p.grounded) {
      const fx = p.pos.x, fz = p.pos.z, y0 = p.pos.y;
      const between = (x: number, z: number): boolean => {
        const ex = at.x - x, ez = at.z - z, l = Math.hypot(ex, ez);
        return l > 0.9 && g.physics.sweep(x, y0 + 0.6, z, ex / l, 0, ez / l, l - 0.6, 0.2, 0.5) < l - 0.65;
      };
      const close = d < ARM;
      if (close || (d < 6 && between(fx, fz))) {
        const R = close ? ARM : Math.min(d, 2.4), a0 = Math.atan2(dx, dz);
        for (const off of close ? [0, 0.7, -0.7] : [0.7, -0.7, 1.4, -1.4, 2.1, -2.1]) {
          const tx = at.x + Math.sin(a0 + off) * R, tz = at.z + Math.cos(a0 + off) * R;
          const mx = tx - fx, mz = tz - fz, ml = Math.hypot(mx, mz) || 1;
          // only a straight walk with nothing in the way, onto ground that is the ground here: never off a ledge or into a wall
          const clear = g.physics.sweep(fx, y0 + 0.9, fz, mx / ml, 0, mz / ml, ml, 0.3) >= ml - 0.01;
          const gy = g.physics.raycast(tx, y0 + 1.2, tz, 0, -1, 0, 2.4);
          if (!clear || gy >= 2.2 || Math.abs(1.2 - gy) >= 0.5 || (!close && between(tx, tz))) continue;
          const ty = y0 + 1.2 - gy, T = 0.35 + ml * 0.14;
          let k = 0;
          p.override = (dt) => {
            k = Math.min(1, k + dt / T);
            const e = k * k * (3 - 2 * k);
            const x = fx + (tx - fx) * e, z = fz + (tz - fz) * e, y = y0 + (ty - y0) * e;
            p.vel.set(0, 0, 0); p.pos.set(x, y, z);
            p.yaw = dampAngle(p.yaw, Math.atan2(at.x - x, at.z - z), 12, dt);
            g.physics.teleportPlayer(x, y, z); g.physics.step(dt);
            p.grounded = true;
            if (k >= 1) p.override = null;
          };
          hx = tx; hz = tz;
          break;
        }
      }
    }
    // the side with more room behind it gets the lens
    const head = this.headOf(at);
    let best = -1;
    for (const s of [1, -1]) {
      const shot = talkShot({ sx: at.x, sy: head, sz: at.z, hx, hz, side: s, layout: g.cam.layout, aspect: g.engine.width / g.engine.height, dist: 1 });
      let room = g.physics.sweep(at.x, head, at.z, shot.dx, shot.dy, shot.dz, shot.reach, 0.22, 0.5);
      // a side whose lower frame is full of something (a brazier bowl, a cart) loses to one that shows the speaker whole
      const cx = at.x + shot.dx * shot.reach - at.x, cy = head + shot.dy * shot.reach - 0.45 - (at.y + 0.8), cz = at.z + shot.dz * shot.reach - at.z, cl = Math.hypot(cx, cy, cz) || 1;
      if (g.physics.sweep(at.x, at.y + 0.8, at.z, cx / cl, cy / cl, cz / cl, cl, 0.25, 0.5) < cl - 0.05) room -= 1.5;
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
