// Everything the player can walk up to and use: folk to talk to, braziers to
// light, chests to open. Things register once; each frame the best one in
// reach is offered on the prompt and fired by the interact button.
//
// Pure apart from what it is handed: no three.js, no DOM, so the picking can
// be tested on its own.
import { dampAngle } from '../core/math';
import type { IconId } from '../ui/icons';

export interface InteractPrompt { label: string; sub?: string; icon?: IconId }

export interface InteractDef {
  id: string;
  /** where the player stands to use it: x, z on the ground, y at foot level */
  x: number; y: number; z: number;
  /** reach in metres (flat distance) */
  radius: number;
  /** higher wins a tie; folk over braziers over chests, say */
  priority?: number;
  /** how far above/below the anchor the player may be (default 2.2 m) */
  reachY?: number;
  /** what the prompt says right now, or null when it cannot be used */
  prompt(): InteractPrompt | null;
  act(): void;
  /** hold the button this many seconds to use it (0: a tap) */
  hold?: number;
}

export interface InteractHandle {
  readonly id: string;
  remove(): void;
  move(x: number, y: number, z: number): void;
}

/** The slice of the game the picker reads. `Game` satisfies it. */
export interface InteractHost {
  input: { pressed(b: 'interact'): boolean; is(b: 'interact'): boolean; eat?(b: 'interact'): void; blocked: boolean };
  hud: { setPrompt(p: InteractPrompt | null): void } | null | undefined;
  player: { pos: { x: number; y: number; z: number }; yaw: number; state: string; frozen: boolean; alive: boolean; override?: unknown };
  windows?: { readonly isOpen: boolean } | null;
}

/** A usable thing near a point, and what its prompt says (for the free cursor). */
export interface InteractSpot { readonly entry: InteractDef; readonly prompt: InteractPrompt }

interface Entry extends InteractDef {
  key: number;
  live: boolean;
  shown: InteractPrompt | null;
}

/** Bucket size: everything with a reach under this is found by looking at the 3×3 cells round the player. */
export const CELL = 16;
const OFF = 64; // cells are keyed from -64..+63 (±1 km)
const key = (cx: number, cz: number): number => (cx + OFF) * 256 + (cz + OFF);
const cellOf = (v: number): number => Math.floor(v / CELL);

/** States in which the hands are busy. */
const BUSY = new Set(['attack', 'roll', 'busy', 'hurt', 'dead']);

export class Interact {
  private cells = new Map<number, Entry[]>();
  /** entries too big for one cell (reach over CELL) are checked every frame */
  private wide: Entry[] = [];
  private count = 0;
  /** what is on offer this frame */
  current: Entry | null = null;
  private held = 0;
  private faceX = 0; private faceZ = 0; private faceT = 0;

  constructor(private g: InteractHost) {}

  get size(): number { return this.count; }

  add(def: InteractDef): InteractHandle {
    const e: Entry = { ...def, key: 0, live: true, shown: null };
    this.place(e);
    this.count++;
    return {
      id: def.id,
      remove: () => {
        if (!e.live) return;
        e.live = false;
        this.unplace(e);
        this.count--;
        if (this.current === e) this.current = null;
      },
      move: (x, y, z) => {
        if (!e.live) { e.x = x; e.y = y; e.z = z; return; }
        const k = key(cellOf(x), cellOf(z));
        e.y = y;
        if (k === e.key && e.radius <= CELL) { e.x = x; e.z = z; return; }
        this.unplace(e); e.x = x; e.z = z; this.place(e);
      },
    };
  }

  /** Turn the player smoothly toward a point for a moment (talking, lighting, opening). */
  face(x: number, z: number, seconds = 0.6): void { this.faceX = x; this.faceZ = z; this.faceT = seconds; }

  private place(e: Entry): void {
    if (e.radius > CELL) { this.wide.push(e); e.key = -1; return; }
    e.key = key(cellOf(e.x), cellOf(e.z));
    let list = this.cells.get(e.key);
    if (!list) this.cells.set(e.key, (list = []));
    list.push(e);
  }
  private unplace(e: Entry): void {
    const list = e.key === -1 ? this.wide : this.cells.get(e.key);
    if (!list) return;
    const i = list.indexOf(e);
    if (i >= 0) { list[i] = list[list.length - 1]; list.pop(); }
  }

  /** Can the player use anything at all right now? */
  canUse(): boolean {
    const g = this.g, p = g.player;
    if (g.input.blocked || g.windows?.isOpen) return false;
    if (!p.alive || p.frozen || p.override || BUSY.has(p.state)) return false;
    return true;
  }

  /**
   * The best thing in reach of a point facing `yaw`: nearest first, things in
   * front of the player preferred, priority breaking ties. `keep` is held on to
   * unless something is clearly better, so the prompt does not flicker.
   */
  pick(px: number, py: number, pz: number, yaw: number, keep: Entry | null = null): Entry | null {
    const q = this.q;
    q.px = px; q.py = py; q.pz = pz; q.fx = Math.sin(yaw); q.fz = Math.cos(yaw);
    q.keep = keep; q.best = null; q.bestS = Infinity; q.keepS = Infinity;
    const cx = cellOf(px), cz = cellOf(pz);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const list = this.cells.get(key(cx + i, cz + j));
      if (list) for (let k = 0; k < list.length; k++) this.consider(list[k]);
    }
    for (let k = 0; k < this.wide.length; k++) this.consider(this.wide[k]);
    const best = q.best;
    q.best = q.keep = null;
    if (keep && best !== keep && q.keepS < q.bestS + 0.12) return keep;
    return best;
  }

  private q = { px: 0, py: 0, pz: 0, fx: 0, fz: 1, keep: null as Entry | null, best: null as Entry | null, bestS: 0, keepS: 0 };
  private consider(e: Entry): void {
    const q = this.q;
    const dx = e.x - q.px, dz = e.z - q.pz;
    const d2 = dx * dx + dz * dz;
    if (d2 > e.radius * e.radius) return;
    if (Math.abs(q.py - e.y) > (e.reachY ?? 2.2)) return;
    const p = e.prompt();
    e.shown = p;
    if (!p) return;
    const d = Math.sqrt(d2);
    const dot = d > 1e-3 ? (dx * q.fx + dz * q.fz) / d : 1;
    // 0 at the anchor, 1 at the edge of reach; behind the player costs up to half a reach
    const s = d / e.radius + (1 - dot) * 0.25 - (e.priority ?? 0) * 0.3;
    if (e === q.keep) q.keepS = s;
    if (s < q.bestS) { q.bestS = s; q.best = e; }
  }

  update(dt: number, real: number): void {
    const g = this.g, p = g.player;
    if (this.faceT > 0) {
      this.faceT -= real;
      const want = Math.atan2(this.faceX - p.pos.x, this.faceZ - p.pos.z);
      p.yaw = dampAngle(p.yaw, want, 11, Math.max(dt, real * 0.5));
    }
    if (dt <= 0 || !this.canUse()) { this.current = null; this.held = 0; g.hud?.setPrompt(null); return; }
    const was = this.current;
    const cur = (this.current = this.pick(p.pos.x, p.pos.y, p.pos.z, p.yaw, was && was.live ? was : null));
    if (cur !== was) this.held = 0;
    g.hud?.setPrompt(cur ? cur.shown : null);
    if (!cur) return;
    const hold = cur.hold ?? 0;
    if (hold > 0) {
      if (g.input.is('interact')) {
        this.held += dt;
        if (this.held >= hold) { this.held = 0; g.input.eat?.('interact'); this.fire(cur); }
      } else this.held = 0;
    } else if (g.input.pressed('interact')) {
      g.input.eat?.('interact');
      this.fire(cur);
    }
  }

  /**
   * Everything usable within `r` metres of a point (flat), with what its prompt
   * says now: the free cursor picks from these. The array is reused.
   */
  around(x: number, z: number, r: number): readonly InteractSpot[] {
    const out = this.aroundOut;
    out.length = 0;
    const n = Math.ceil(r / CELL), cx = cellOf(x), cz = cellOf(z);
    const look = (e: Entry): void => {
      if (!e.live || (e.x - x) ** 2 + (e.z - z) ** 2 > r * r) return;
      const p = e.prompt();
      if (p) out.push({ entry: e, prompt: p });
    };
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) this.cells.get(key(cx + i, cz + j))?.forEach(look);
    this.wide.forEach(look);
    return out;
  }
  private aroundOut: InteractSpot[] = [];

  /** Is the player in reach of this one (flat reach, less a little, and the height)? */
  inReach(e: InteractDef, slack = 0.25): boolean {
    const p = this.g.player.pos;
    const r = Math.max(0.6, e.radius - slack);
    return (e.x - p.x) ** 2 + (e.z - p.z) ** 2 <= r * r && Math.abs(p.y - e.y) <= (e.reachY ?? 2.2);
  }

  /** Use a thing now (a click walked up to it). False if it cannot be used from here or at all. */
  use(e: InteractDef): boolean {
    const entry = e as Entry;
    if (!entry.live || !this.canUse() || !this.inReach(entry, 0) || !entry.prompt()) return false;
    this.fire(entry);
    return true;
  }

  /** 0..1 of a hold in progress, for anyone drawing a ring. */
  get holdProgress(): number { const h = this.current?.hold ?? 0; return h > 0 ? Math.min(1, this.held / h) : 0; }

  private fire(e: Entry): void {
    this.current = null;
    this.g.hud?.setPrompt(null);
    e.act();
  }
}
