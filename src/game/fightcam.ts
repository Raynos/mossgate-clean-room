// The fight shot. While anything has the hero on its list, the camera makes
// room: it draws back and rises so the hero and whatever is attacking are both
// in the picture, and on a touch screen it turns, gently and only while the
// look thumb is at rest, to keep the fight in view. It also raises the marks at
// the screen's edge that warn of a blow coming from outside the view.
import * as THREE from 'three';
import { ThreatMarks } from '../ui/threat';
import { blowLeft, blowReach, shotLeft } from './combat/blowclock';
import { fightNeed, threatFor, weigh } from './fightshot';
import type { Game, GameSystem } from './game';

const _v = new THREE.Vector3();

export class FightCam implements GameSystem {
  private k = 0;
  private x = 0;
  private z = 0;
  private need = 0;
  private marks: ThreatMarks;

  constructor(private g: Game) { this.marks = new ThreatMarks(g.ui); }

  update(_dt: number, real: number): void {
    const g = this.g, p = g.player.pos, cam = g.cam;
    let sx = 0, sz = 0, ws = 0, need = 0, n = 0, bx = 0, bz = 0, bd = 1e9;
    this.marks.begin();
    const quiet = !g.player.alive || cam.inCine || !!g.windows?.isOpen;
    for (const e of g.foes.combat.enemies) {
      if (e.state === 'dead') continue;
      const d = Math.hypot(e.x - p.x, e.z - p.z);
      const big = e.tier === 'elite' || e.tier === 'boss';
      // the great ones are in the picture from the moment they rise, before they have so much as looked at the hero
      if (big && e.tier === 'boss' && d < 34 && Math.abs(e.y - p.y) < 14 && (e.aggro || e.state === 'spawn') && d < bd) { bd = d; bx = e.x; bz = e.z; }
      if (e.state === 'spawn' || !e.aggro) continue;
      if (d > 26 || Math.abs(e.y - p.y) > 14) continue;
      if (big && d < bd) { bd = d; bx = e.x; bz = e.z; }
      const w = weigh(d, big, e.state === 'windup' || e.state === 'attack');
      sx += e.x * w; sz += e.z * w; ws += w; n++;
      need = Math.max(need, fightNeed(d, e.height, e.radius));
      // a blow on its way from somewhere the lens is not looking: until it lands, a lunge's run and a shot's
      // flight included (combat/blowclock.ts, ROUND-1-CHECK Borrow 1)
      if (quiet || !e.attack) continue;
      const left = blowLeft(e, d);
      if (left === null) continue;
      _v.set(e.x, e.y + e.height * 0.6, e.z).project(g.engine.camera);
      const t = threatFor({ left, dist: d, reach: blowReach(e.attack, e.radius), ndcX: _v.x, ndcY: _v.y, behind: _v.z > 1 });
      if (t) this.marks.show(t.angle, t.urgency, big);
    }
    // and a shot already thrown from off the screen, from where it is now
    if (!quiet) for (const s of g.foes.combat.projectiles) {
      const left = shotLeft(s, p.x, p.z);
      if (left === null) continue;
      _v.set(s.x, s.y, s.z).project(g.engine.camera);
      const t = threatFor({ left, dist: 0, reach: 1, ndcX: _v.x, ndcY: _v.y, behind: _v.z > 1 });
      if (t) this.marks.show(t.angle, t.urgency, false);
    }
    this.marks.end();
    // into a fight quickly, out of it slowly: the shot does not snap back the moment the last one falls
    this.k = n > 0 && !quiet ? Math.min(1, this.k + real * 2.2) : Math.max(0, this.k - real * 0.7);
    cam.great = bd < 1e9 && !quiet ? { x: bx, z: bz } : null;
    if (n > 0) {
      const tx = sx / ws, tz = sz / ws;
      const a = 1 - Math.exp(-real * 5);
      if (this.need === 0) { this.x = tx; this.z = tz; }
      this.x += (tx - this.x) * a; this.z += (tz - this.z) * a;
      this.need += (need - this.need) * (1 - Math.exp(-real * 2.5));
    } else if (this.k <= 0) this.need = 0;
    cam.fight = this.k > 0.01 ? { x: this.x, z: this.z, need: this.need, k: this.k, turn: g.input.touch } : null;
  }
}
