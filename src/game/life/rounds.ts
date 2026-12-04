// The folk's rounds: a few of the Hollow's folk (and two out in the meadow)
// walk a short loop through the day, stopping to do a small thing at each
// stop, and come home to their post. Pure: folk.ts moves their bodies.
//
// Always findable: a giver with something for the hero (a quest to offer, one
// to hand in, a talk step) goes straight back to their post and waits there;
// someone the hero is close to or talking with stops and stays; at night they
// all go home and stay. rounds.test.ts walks every quest to prove it.
import type { NpcId } from '../../data/roster';
import type { QuestLog } from '../../sim/quests';
import { HOLLOW_NPCS } from '../../world/hollow';
import type { V2 } from '../../world/layout';
import { FIELD_NPCS } from '../data/population';
import { Path } from './paths';

/** What they do at a stop (a hand mode the human rig knows, or a clip it plays now and then). */
export type Doing = 'none' | 'talk' | 'carry' | 'sweep' | 'kindle' | 'look';

export interface Stop {
  x: number; z: number;
  /** facing while stopped */
  face: number;
  /** seconds stopped (the post's own is the longest) */
  secs: number;
  doing: Doing;
}

export interface RoundDef {
  /** stops[0] is the post (where folk.ts and the quests place them) */
  stops: Stop[];
  /** legs[i] runs from stops[i] to stops[(i + 1) % n], with the points between */
  via: V2[][];
}

const at = (x: number, z: number, tx: number, tz: number): number => Math.atan2(tx - x, tz - z);
const stop = (x: number, z: number, face: number, secs: number, doing: Doing): Stop => ({ x, z, face, secs, doing });
/** Their post, as the world places them. */
const post = (id: NpcId, secs: number, doing: Doing): Stop => { const [x, z, face] = (HOLLOW_NPCS[id] ?? FIELD_NPCS[id])!; return { x, z, face, secs, doing }; };

/**
 * The rounds. Posts are HOLLOW_NPCS' and FIELD_NPCS' places (rounds.test.ts
 * checks they agree); every leg keeps clear of the props, the pond, the doors
 * and the other folk.
 */
export const ROUNDS: Partial<Record<NpcId, RoundDef>> = {
  // the innkeeper: sweeps his step, warms his hands at the pond brazier, looks out from the jetty, and home round the west side
  dunmow: {
    stops: [
      post('dunmow', 70, 'sweep'),
      stop(6.4, -2.4, at(6.4, -2.4, 7.35, -5.44), 14, 'none'),
      stop(0, 18.9, Math.PI, 12, 'look'),
    ],
    via: [
      [[-5.8, -14.6], [0, -8], [4.2, -2.8]],
      [[15.5, 4.5], [12, 15], [4, 21]],
      [[-5, 18.2], [-12.5, 14.5], [-15.5, 5], [-13, -6], [-15.6, -11.8]],
    ],
  },
  // the stable keeper: a look at the pond, then hay from the bales by the kiln, carried home
  bryony: {
    stops: [
      post('bryony', 60, 'none'),
      stop(13.6, 7.6, at(13.6, 7.6, 0, 7), 9, 'look'),
      stop(16.4, -8.0, at(16.4, -8.0, 16.5, -9.65), 6, 'carry'),
    ],
    via: [[], [[15.5, 4.5]], [[15.5, 4.5]]],
  },
  // the drover: out of the east gate to look down the road for strays, and back
  fennick: {
    stops: [post('fennick', 70, 'none'), stop(37.5, -2.4, Math.PI / 2, 14, 'look')],
    via: [[[26.2, 3.2], [36.5, 1.2]], [[36.5, 1.2], [26.2, 3.2]]],
  },
  // the stone-reader: across the yard to the shrine to light a stick of something, and home
  ashby: {
    stops: [post('ashby', 80, 'none'), stop(-18.4, -9.6, at(-18.4, -9.6, -20.84, -11.5), 10, 'kindle')],
    via: [[[6, -11.2], [0, -8], [-13, -6]], [[-13, -6], [0, -8], [6, -11.2]]],
  },
  // the basket weaver: down to the reeds at the pond's edge and back with an armful
  // (at the reeds east of the shrine-to-gate line: at (-8.6, 14.9) she stood on it, and a hero walking from the
  // shrine's brazier to the gate's was held against her and opened her talk, docs/ROUND-1-CHECK.md, fix 02)
  osier: {
    stops: [post('osier', 55, 'none'), stop(-4.6, 17.4, at(-4.6, 17.4, -3, 13), 8, 'carry')],
    via: [[], []],
  },
  // the Archery Green's warden: out to the butts to pull the arrows, along the line, and back
  pip: {
    stops: [post('pip', 60, 'none'), stop(70.6, -29.6, Math.PI, 6, 'carry'), stop(77.9, -30.6, Math.PI, 6, 'carry')],
    via: [[], [], []],
  },
  // the miller: the bank, the mill door, the shallows
  miller: {
    stops: [post('miller', 55, 'none'), stop(134.2, 69.2, Math.PI, 10, 'carry'), stop(140.5, 47.5, at(140.5, 47.5, 134, 44), 9, 'look')],
    via: [[[140, 62], [139, 68]], [[139, 68], [140, 62], [141, 55]], []],
  },
};

/** Which folk walk. */
export const WALKERS = Object.keys(ROUNDS) as NpcId[];

/** The quest log's view folk need: is this one wanted where they stand? */
export type QuestView = Pick<QuestLog, 'markerFor' | 'activeIds' | 'targets' | 'turnInNpc' | 'canTurnIn'>;

/** Someone the hero needs: a quest to give, one to hand in, or a talk step. They hold their post. */
export function wanted(log: QuestView, npc: NpcId): boolean {
  const m = log.markerFor(npc);
  if (m === 'yellow' || m === 'turnin') return true;
  for (const id of log.activeIds()) {
    if (log.canTurnIn(id) && log.turnInNpc(id) === npc) return true;
    if (log.targets(id).includes(npc)) return true;
  }
  return false;
}

export interface RoundFacts {
  /** stay at (or go back to) the post */
  hold: boolean;
  /** the hero is close by, or talking with them: stop where they are */
  stay: boolean;
}

const PACE = 1.35;

/** One walker's day. */
export class Round {
  x: number; z: number; yaw: number;
  speed = 0;
  /** the stop they are at, or -1 when walking */
  at = 0;
  doing: Doing;
  private legs: Path[];
  private back: Path[];
  private leg = -1;
  private dir = 1;
  private s = 0;
  private t: number;
  private goHome = false;
  private visits = 1;

  constructor(readonly def: RoundDef, seed = 0) {
    const n = def.stops.length;
    this.legs = def.stops.map((a, i) => {
      const b = def.stops[(i + 1) % n];
      return new Path([[a.x, a.z], ...def.via[i], [b.x, b.z]]);
    });
    this.back = this.legs.map((p) => new Path(p.pts.slice().reverse()));
    const p = def.stops[0];
    this.x = p.x; this.z = p.z; this.yaw = p.face;
    this.doing = p.doing;
    // they do not all set off at once
    this.t = p.secs * (0.3 + ((seed * 0.618) % 1) * 0.7);
  }

  get home(): boolean { return this.at === 0; }
  get walking(): boolean { return this.at < 0; }

  tick(dt: number, f: RoundFacts): void {
    if (dt <= 0) return;
    const n = this.def.stops.length;
    if (this.at >= 0) {
      this.speed = 0;
      if (f.stay || (f.hold && this.at === 0)) { this.t = Math.max(this.t, 2.5); return; }
      this.t -= dt;
      if (f.hold && this.at !== 0) this.t = 0;
      if (this.t > 0) return;
      // set off: onward round the loop, or home by the shorter way when wanted
      if (f.hold) this.headHome(this.at); else { this.leg = this.at; this.dir = 1; this.s = 0; }
      this.goHome = f.hold;
      this.at = -1;
      return;
    }
    // walking
    if (f.stay) { this.speed = 0; return; }
    if (f.hold && !this.goHome) {
      // turn round if the way back is shorter from here
      this.goHome = true;
      const path = this.cur();
      const ahead = path.len - this.s;
      const fwd = this.dir > 0 ? this.distHome((this.leg + 1) % n, 1) : this.distHome(this.leg, -1);
      const rev = this.dir > 0 ? this.distHome(this.leg, -1) : this.distHome((this.leg + 1) % n, 1);
      if (this.s + rev < ahead + fwd) { this.dir = -this.dir; this.s = path.len - this.s; }
    }
    const path = this.cur();
    this.speed = PACE;
    this.s += PACE * dt;
    const o = { x: 0, z: 0, yaw: 0 };
    path.at(Math.min(this.s, path.len), 0, o);
    this.x = o.x; this.z = o.z; this.yaw = o.yaw;
    if (this.s >= path.len) {
      const reached = this.dir > 0 ? (this.leg + 1) % n : this.leg;
      if (this.goHome && reached !== 0) {
        // keep going the same way round
        this.leg = this.dir > 0 ? reached : (reached - 1 + n) % n;
        this.s = 0;
        return;
      }
      const st = this.def.stops[reached];
      this.at = reached; this.leg = -1; this.goHome = false;
      this.x = st.x; this.z = st.z; this.yaw = st.face;
      this.doing = st.doing;
      this.t = st.secs * (0.8 + 0.4 * ((this.visits++ * 0.618) % 1));
      this.speed = 0;
    }
  }

  private cur(): Path { return this.dir > 0 ? this.legs[this.leg] : this.back[this.leg]; }

  /** Metres from stop `i` to the post going the way `dir` round. */
  private distHome(i: number, dir: number): number {
    const n = this.def.stops.length;
    let d = 0;
    for (let k = i, guard = 0; k !== 0 && guard < n; guard++) {
      if (dir > 0) { d += this.legs[k].len; k = (k + 1) % n; } else { const j = (k - 1 + n) % n; d += this.legs[j].len; k = j; }
    }
    return d;
  }

  private headHome(from: number): void {
    const n = this.def.stops.length;
    if (this.distHome(from, 1) <= this.distHome(from, -1)) { this.leg = from; this.dir = 1; } else { this.leg = (from - 1 + n) % n; this.dir = -1; }
    this.s = 0;
  }
}
