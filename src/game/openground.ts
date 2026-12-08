// Open ground, and the watch that notices when the hero is not on it (docs/SAVES.md).
//
// Open ground is where a hero can be put down and walk off: finite, inside the world, the
// capsule overlapping nothing solid, ground under the feet within a short drop, not inside
// the hill (the land and the cave shells are surfaces, so a body wholly inside the rock
// touches nothing), and not in water too deep to stand in. Every place the game sets the
// hero down by itself goes through this: waking from a save, waking after a fall, the
// unstuck rule and the Unstuck button.
//
// StuckWatch runs every frame and names a stuck state once it has lasted: NaN, out of the
// world, fallen through the land, buried in a solid, wedged, caught in a crease, held under
// water. The Unstuck system (unstuck.ts) frees the hero. Pure apart from the physics queries.
import type { Heights } from '../world/heights';
import { HALF } from '../world/layout';
import { NO_PROGRESS, NoProgressWatch } from './neverstuck';
import type { Physics } from './physics';

/** What open ground needs to know of the world. */
export interface StuckWorld {
  ph: Physics;
  H: Heights;
  /** level of the water a body at y stands in at (x, z), or -Infinity where it is dry (World.waterAt) */
  water(x: number, z: number, y: number): number;
}

export interface Spot { x: number; y: number; z: number }

/** Water deeper than this over the ground floats the hero (player.ts `afloat`). */
const SWIM_DEPTH = 0.98;
/** Below the land by more than this, and not in a cave, is inside the hill. */
const IN_HILL = 1.5;
/** The lowest anything in the zone goes (the deep caves are near 70 m): under this is out of the world. */
export const KILL_Y = 20;

/** Feet further than this under the land's height, and not in a cave, are sunk into it. */
const UNDER_LAND = 0.3;

/** True if a body at (x, y, z) is inside the land itself: under the surface and not in the caves. */
export function inHill(H: Heights, x: number, y: number, z: number, by = IN_HILL): boolean {
  return y < H.h(x, z) - by && !H.caveContains(x, y + 0.5, z) && !H.caveContains(x, y + 1.3, z);
}

/**
 * A body with its feet at (x, y, z) is clear: finite, inside the world, not in the hill nor sunk more than
 * UNDER_LAND into the land, the capsule touching nothing solid, the feet sunk into nothing (the feet ball sees
 * the few centimetres the capsule test leaves), and inside no closed mesh. Ground under it is not asked: a
 * body let go in the air is clear.
 */
export function bodyClear(w: StuckWorld, x: number, y: number, z: number): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return false;
  if (Math.abs(x) > HALF - 1.5 || Math.abs(z) > HALF - 1.5 || y < KILL_Y) return false;
  if (inHill(w.H, x, y, z, UNDER_LAND)) return false;
  if (!w.ph.fitsPlayer(x, y, z) || w.ph.feetSunk(x, y, z)) return false;
  return !w.ph.insideMesh(x, y + 0.9, z);
}

/**
 * Feet at (x, y, z) are on open ground. `swim`: water deep enough to float in is allowed (a spot in the
 * Drowned Places, which are mostly water), with the capsule still clear and something under it.
 */
export function openGround(w: StuckWorld, x: number, y: number, z: number, swim = false): boolean {
  if (!bodyClear(w, x, y, z)) return false;
  const d = w.ph.raycast(x, y + 0.3, z, 0, -1, 0, swim ? 6 : 1.2);
  if (d >= (swim ? 6 : 1.2)) return false;
  if (!swim && w.water(x, z, y) - (y + 0.3 - d) > SWIM_DEPTH) return false;
  return true;
}

/** Ground under (x, z) found looking down from `top`: the feet height, or NaN. Flat enough to stand on. */
function groundBelow(w: StuckWorld, x: number, top: number, z: number, reach: number, step = 0.35): number {
  const ph = w.ph, d = ph.raycast(x, top, z, 0, -1, 0, reach);
  if (d >= reach) return NaN;
  const dx = ph.raycast(x + step, top, z, 0, -1, 0, reach), dz = ph.raycast(x, top, z + step, 0, -1, 0, reach);
  // not a slope steeper than the hero can walk (as player.ts's unstuck rule)
  const most = (0.4 / 0.35) * step;
  if (Math.abs(dx - d) > most || Math.abs(dz - d) > most) return NaN;
  return top - d + 0.05;
}

export interface SearchOpts {
  /** furthest out, metres (default 10) */
  maxR?: number;
  /** nearest ring (default 0: the spot itself first) */
  minR?: number;
  /** how far up or down from y a spot may be (default 3.5: this level, not the cave under it or the hill over it) */
  rise?: number;
  /** allow a spot in deep water */
  swim?: boolean;
  /** only spots with a clear way to them at knee and chest from (x, y, z): never through a wall or a gate */
  clear?: boolean;
  /**
   * only spots the hero can reach: nothing on the lines at knee and chest from (x, y, z) but the solids the
   * body there is in (a buried hero passes out of the rock it is in, never through a wall beyond it). A spot
   * within REACH_FREE m needs no line: no wall fits between.
   */
  reach?: boolean;
}

/** a rescue this near needs no reach test (no wall fits between) */
const REACH_FREE = 0.9;

/**
 * The nearest open ground to (x, y, z): rings out to `maxR`, a spot every ~0.8 m round each ring, each
 * looked for from a little over the hero's head down, so it stays on this level. Null if there is none.
 */
export function nearestOpenGround(w: StuckWorld, x: number, y: number, z: number, o: SearchOpts = {}): Spot | null {
  const maxR = o.maxR ?? 10, minR = o.minR ?? 0, rise = o.rise ?? 3.5;
  const skip = o.reach ? w.ph.embeddingOf(x, y, z) : null;
  const rings: number[] = [];
  for (let r = minR; r <= maxR + 1e-6; r += r < 2 ? 0.6 : 0.9) rings.push(r);
  for (const r of rings) {
    const n = r < 0.01 ? 1 : Math.min(48, Math.max(8, Math.round((Math.PI * 2 * r) / 0.8)));
    // on each ring, the spot nearest the hero's own height: the ground beside a trunk, not the bough over it
    let best: Spot | null = null;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + r * 0.37, cx = x + Math.sin(a) * r, cz = z + Math.cos(a) * r;
      for (const top of [y + 2.2, y + 0.9]) {
        const gy = groundBelow(w, cx, top, cz, rise + 2.2);
        if (!Number.isFinite(gy) || Math.abs(gy - y) > rise) continue;
        if (best && Math.abs(gy - y) >= Math.abs(best.y - y)) continue;
        if (!openGround(w, cx, gy, cz, o.swim)) continue;
        if (o.clear && r > 0.01 && !clearWay(w, x, y, z, cx, gy, cz)) continue;
        if (skip && r > REACH_FREE && !reachable(w, skip, x, y, z, cx, gy, cz)) continue;
        best = { x: cx, y: gy, z: cz };
      }
    }
    if (best) return best;
  }
  return null;
}

function reachable(w: StuckWorld, skip: ReadonlySet<number>, x: number, y: number, z: number, tx: number, ty: number, tz: number): boolean {
  for (const up of [0.5, 1.15]) if (!w.ph.lineClear({ x, y: y + up, z }, { x: tx, y: ty + up, z: tz }, skip)) return false;
  return true;
}

/**
 * Where a body put at (x, y, z) really goes: there, if it is clear; otherwise the nearest open ground it can
 * reach (dry first, then afloat); with none, there after all (the watch frees it). Every teleport, wake,
 * respawn, dismount and ride's end goes through this (player.ts settle).
 */
export function settle(w: StuckWorld, x: number, y: number, z: number): Spot {
  if (bodyClear(w, x, y, z)) return { x, y, z };
  return nearestOpenGround(w, x, y, z, { reach: true }) ?? nearestOpenGround(w, x, y, z, { reach: true, swim: true }) ?? { x, y, z };
}

function clearWay(w: StuckWorld, x: number, y: number, z: number, tx: number, ty: number, tz: number): boolean {
  const ux = tx - x, uy = ty - y, uz = tz - z, ul = Math.hypot(ux, uy, uz);
  if (ul < 1e-3) return true;
  return w.ph.sweep(x, y + 0.5, z, ux / ul, uy / ul, uz / ul, ul, 0.12) >= ul
    && w.ph.sweep(x, y + 1.15, z, ux / ul, uy / ul, uz / ul, ul, 0.12) >= ul;
}

/** What the watch reads of the hero each frame. */
export interface StuckBody {
  pos: Spot;
  vel: Spot;
  grounded: boolean;
  swimming: boolean;
  /** the stick held over half way, in the normal state */
  pushing: boolean;
  /** something else owns the body (a ride, a glide, a lift, a scene, the title, death): only NaN and the bounds count */
  held: boolean;
  /** the stick in world space, this frame (0 when not pushed) */
  stick?: { x: number; z: number };
  /** a jump pressed this frame */
  jump?: boolean;
}

export type StuckWhy = 'nan' | 'bounds' | 'fell' | 'buried' | 'wedged' | 'crease' | 'drowned' | 'trapped';

/** How long each state must last before the hero is freed, seconds. */
export const STUCK_AFTER: Record<StuckWhy, number> = { nan: 0, bounds: 0, fell: 0.25, buried: 0.5, wedged: 0.5, crease: 0.75, drowned: 3, trapped: NO_PROGRESS.hold };

/** A safe spot is kept only once the hero has walked this far off it (a trap is never walked off, so never kept). */
export const SAFE_OFF = 0.5;

/**
 * Watches the hero. `check` returns a stuck state once it has lasted (STUCK_AFTER), and keeps the last safe
 * spot: open ground, on the fixed world (not a lift or a raft), dry, looked at four times a second, and kept
 * only once the hero has walked SAFE_OFF off it (till then it is `pending`). A spot the hero is going nowhere
 * on (`suspect`) is never looked at.
 *
 * The no-progress watch (neverstuck.ts) sees what no geometric test does: pushed 1.5 s and going nowhere, in
 * ways that tell a trap from a wall (dead pushes 135 degrees apart, a dead jump, or the body in a solid).
 * Walking into a wall, a fence, a post or one of the folk is never a trap.
 */
export class StuckWatch {
  lastSafe: Spot | null = null;
  /** open ground the hero stands on now, kept once walked off */
  pending: Spot | null = null;
  readonly np = new NoProgressWatch();
  private t: Record<'fell' | 'buried' | 'wedged' | 'crease' | 'notch' | 'drowned', number> = { fell: 0, buried: 0, wedged: 0, crease: 0, notch: 0, drowned: 0 };
  private notchAt: Spot = { x: 0, y: 0, z: 0 };
  private wedgeAt: Spot = { x: 0, y: 0, z: 0 };
  private creaseAt: Spot = { x: 0, y: 0, z: 0 };
  private safeT = 0;

  constructor(private w: StuckWorld) {}

  /** Forget the timers (after the hero is moved). */
  reset(): void { for (const k of Object.keys(this.t) as (keyof StuckWatch['t'])[]) this.t[k] = 0; this.np.reset({ x: NaN, y: NaN, z: NaN }); }

  /** The hero was put somewhere (a teleport, a wake, a rescue): the timers start over and no spot is safe yet. */
  moved(): void { this.reset(); this.lastSafe = null; this.pending = null; }

  /** pushed and going nowhere for a moment: this spot is not kept as safe, nor saved */
  get suspect(): boolean { return this.np.suspect; }

  check(dt: number, b: StuckBody): StuckWhy | null {
    const p = b.pos, v = b.vel, w = this.w;
    if (![p.x, p.y, p.z, v.x, v.y, v.z].every(Number.isFinite)) return 'nan';
    if (Math.abs(p.x) > HALF + 0.5 || Math.abs(p.z) > HALF + 0.5 || p.y < KILL_Y || p.y > 1500) return 'bounds';
    this.np.step(dt, p, !b.held, b.stick?.x ?? 0, b.stick?.z ?? 0, !!b.jump, !b.grounded && !b.swimming);
    if (b.held) { this.reset(); return null; }
    const t = this.t;
    // fallen through the land: under it and not in a cave
    t.fell = inHill(w.H, p.x, p.y, p.z) ? t.fell + dt : 0;
    if (t.fell >= STUCK_AFTER.fell) return 'fell';
    // buried: the capsule in something solid, feet and chest
    t.buried = w.ph.fitsPlayer(p.x, p.y, p.z) ? 0 : t.buried + dt;
    if (t.buried >= STUCK_AFTER.buried) return 'buried';
    // wedged: pushing on with the stick, off the ground, and going nowhere
    if (b.pushing && !b.grounded && !b.swimming) {
      if (t.wedged === 0 || dist(p, this.wedgeAt) > 0.15) { copy(this.wedgeAt, p); t.wedged = 1e-6; }
      t.wedged += dt;
      if (t.wedged >= STUCK_AFTER.wedged) return 'wedged';
    } else t.wedged = 0;
    // a crease or a V-notch: off the ground and not falling, held where the stick cannot move it
    if (!b.grounded && !b.swimming) {
      if (t.crease === 0 || dist(p, this.creaseAt) > 0.1) { copy(this.creaseAt, p); t.crease = 1e-6; }
      t.crease += dt;
      if (t.crease >= STUCK_AFTER.crease) return 'crease';
    } else t.crease = 0;
    // a V-notch: the controller has the hero "on the ground" resting on two faces too steep to stand on, and the
    // stick gets nowhere (against a wall on flat ground the ground underfoot is flat: that is a stop, not this)
    if (b.pushing && b.grounded && !b.swimming && !flatUnder(w, p.x, p.y, p.z)) {
      if (t.notch === 0 || dist(p, this.notchAt) > 0.15) { copy(this.notchAt, p); t.notch = 1e-6; }
      t.notch += dt;
      if (t.notch >= STUCK_AFTER.crease + 0.5) return 'crease';
    } else t.notch = 0;
    // held under: the head under water and not afloat (a roof over the water)
    t.drowned = !b.swimming && w.water(p.x, p.z, p.y) > p.y + 1.6 ? t.drowned + dt : 0;
    if (t.drowned >= STUCK_AFTER.drowned) return 'drowned';
    // going nowhere, every way it was pushed (or in a solid while it was): a trap no test above saw
    if (this.np.held >= NO_PROGRESS.hold && this.np.trapped(!w.ph.fitsPlayer(p.x, p.y, p.z) || w.ph.feetSunk(p.x, p.y, p.z) || !!w.ph.insideMesh(p.x, p.y + 0.9, p.z))) return 'trapped';
    // the last safe spot: the pending one, once walked off
    if (this.pending && dist(p, this.pending) >= SAFE_OFF) { this.lastSafe = this.pending; this.pending = null; }
    this.safeT -= dt;
    if (this.safeT <= 0 && b.grounded && !b.swimming && !this.suspect) {
      this.safeT = 0.25;
      if (!this.pending && openGround(w, p.x, p.y, p.z) && w.ph.groundIsFixed(p.x, p.y, p.z) && w.water(p.x, p.z, p.y) < p.y + 0.15) this.pending = { x: p.x, y: p.y, z: p.z };
    }
    return null;
  }
}

/**
 * Flat enough ground under the feet to stand on (the same test as the open-ground search), looked at within the
 * body's own footprint: probes a capsule's width out reached into a wall the hero leaned on (its +x or +z
 * side), read the wall as a steep face and named a hero walking into it a V-notch.
 */
function flatUnder(w: StuckWorld, x: number, y: number, z: number): boolean {
  return Number.isFinite(groundBelow(w, x, y + 0.5, z, 1.5, 0.15));
}

const dist = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const copy = (o: Spot, p: Spot) => { o.x = p.x; o.y = p.y; o.z = p.z; };
