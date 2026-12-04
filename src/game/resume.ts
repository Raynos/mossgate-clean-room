// Where you left off. The save keeps what you have and what you have done; this
// keeps where you stood, so coming back wakes you by the nearest lit fire to it
// and not at the far end of the map in the Hollow.
import { FIRES, type FireId } from '../data/roster';
import { wakeFire } from './combat/hush';
import type { Game, GameSystem } from './game';

const KEY = 'mossgate.where.v1';

export interface WakePoint { x: number; y: number; z: number; yaw: number; fire: string }

interface WakeFire { id: string; lit: boolean; under: boolean; pos: { x: number; y: number; z: number } }

/**
 * The fire to wake by for a hero who left off at (x, y, z): the nearest lit one on the same layer
 * (within 220 m; under the hills, failing that, the nearest lit fire of any level), then through the same safe-rest rule as waking after a fall (combat/hush.ts
 * wakeFire), so leaving off by the lit Cold Hearth wakes you by the rest brazier outside Old Hush's
 * ring, not inside it.
 */
export function wakeFireFor<F extends WakeFire>(fires: Iterable<F>, x: number, y: number, z: number, under: boolean): F | null {
  const all = [...fires];
  let best: F | null = null, bd = 220;
  for (const f of all) {
    if (!f.lit || f.under !== under) continue;
    const d = Math.hypot(f.pos.x - x, (f.pos.y - y) * 2, f.pos.z - z); // a fire on another level counts as further
    if (d < bd) { bd = d; best = f; }
  }
  // under the hills with no lit fire of your own level near: the fire over your head (the Sinkhole's brazier above
  // the Sunken Mill), not the Hollow at the far end of the map
  if (!best && under) {
    let bx = Infinity;
    for (const f of all) {
      if (!f.lit) continue;
      const d = Math.hypot(f.pos.x - x, f.pos.z - z);
      if (d < bx) { bx = d; best = f; }
    }
  }
  if (!best) return null;
  const safe = wakeFire(best.id, (id) => all.some((f) => f.id === id && f.lit));
  return all.find((f) => f.id === safe) ?? best;
}

/**
 * The fire to wake by after a fall, kept twice a second while alive (foes.ts keepRespawnOnLayer): the last
 * one lit, unless you are now on the other layer from it or, under the hills, more than 220 m from it. Then
 * it is wakeFireFor's pick, as on Continue, so a fall in the Drowned Places wakes you by the bog's fire above
 * and not at the Market Hearth 300 m back (PLAYTHROUGH-R1 problem 17); failing that, the nearest lit fire
 * on your layer at any distance.
 */
export function layerFireFor<F extends WakeFire>(fires: Iterable<F>, curId: string, x: number, y: number, z: number, under: boolean): F | null {
  const all = [...fires];
  const cur = all.find((f) => f.id === curId) ?? null;
  const far = !!cur && under && Math.hypot(cur.pos.x - x, (cur.pos.y - y) * 2, cur.pos.z - z) > 220;
  if (cur && cur.under === under && !far) return cur;
  const near = wakeFireFor(all, x, y, z, under);
  if (near) return near;
  let best: F | null = null, bd = Infinity;
  for (const f of all) {
    if (!f.lit || f.under !== under) continue;
    const d = Math.hypot(f.pos.x - x, (f.pos.y - y) * 2, f.pos.z - z);
    if (d < bd) { bd = d; best = f; }
  }
  return best ?? cur;
}

/**
 * A safe place to stand beside a fire: ground at the fire's own foot (not the bottom of the cliff it
 * stands on, nor the rock behind it), clear overhead and in plain sight of the flame. Looks first toward
 * `toward`, then round the fire and a little further out.
 */
export function spotBy(g: Game, f: { pos: { x: number; y: number; z: number }; under: boolean }, toward?: { x: number; z: number }): { x: number; y: number; z: number } {
  const ph = g.physics, H = g.world.H, fx = f.pos.x, fy = f.pos.y, fz = f.pos.z;
  const a0 = toward && Math.hypot(toward.x - fx, toward.z - fz) > 3 ? Math.atan2(toward.x - fx, toward.z - fz) : Math.PI / 4;
  const found: { x: number; y: number; z: number }[] = [];
  // a fire on the land (or a cave floor) wants you on that land too, not up on the wall beside it; one on a tower or a ledge has only its deck
  const base = (x: number, z: number): number => (f.under ? H.floorAt(x, z) : H.h(x, z));
  const b0 = base(fx, fz), onLand = Math.abs(fy - 1.5 - b0) < 1.6;
  for (let k = 0; k < 12; k++) {
    const a = a0 + Math.ceil(k / 2) * (k % 2 ? 1 : -1) * (Math.PI / 6), sx = Math.sin(a), sz = Math.cos(a);
    for (const r of [1.9, 2.5, 3.2]) {
      const x = fx + sx * r, z = fz + sz * r;
      if (f.under && !H.caveOpen(x, z)) continue;
      // the ground: within reach below the flame, and not a start inside something solid
      const d = ph.raycast(x, fy + 1, z, 0, -1, 0, 5.4);
      if (d < 0.7 || d >= 5.4) continue;
      const y = fy + 1 - d;
      if (y > fy - 0.6) continue;
      if (onLand && (Math.abs(y - base(x, z)) > 0.45 || y < b0 - 1.6)) continue;
      // room to stand, and nothing between the flame and you
      if (ph.raycast(x, y + 0.3, z, 0, 1, 0, 1.9) < 1.9) continue;
      const lx = x - (fx + sx * 0.9), ly = y + 1.2 - (fy + 1), lz = z - (fz + sz * 0.9), ll = Math.hypot(lx, ly, lz);
      if (ph.raycast(fx + sx * 0.9, fy + 1, fz + sz * 0.9, lx / ll, ly / ll, lz / ll, ll) < ll - 0.05) continue;
      found.push({ x, y: y + 0.3, z });
    }
  }
  // the fire's own footing is the highest ground round it; anything lower is down a bank
  let top = -Infinity;
  for (const c of found) top = Math.max(top, c.y);
  return found.find((c) => onLand || c.y > top - 0.7) ?? { x: fx + 1.6, y: fy + 0.5, z: fz + 1.6 };
}

/** The facing nearest `want` that leaves the camera room behind you (not a cliff or a wall in the lens). */
export function clearYaw(g: Game, at: { x: number; y: number; z: number }, want: number): number {
  for (let k = 0; k < 8; k++) {
    const yaw = want + Math.ceil(k / 2) * (k % 2 ? 1 : -1) * (Math.PI / 4);
    if (g.physics.raycast(at.x, at.y + 1.4, at.z, -Math.sin(yaw) * 0.97, 0.24, -Math.cos(yaw) * 0.97, 5.5) >= 5.5) return yaw;
  }
  return want;
}

export class Resume implements GameSystem {
  private t = 3;

  constructor(private g: Game) {
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(); });
  }

  /** The lit fire nearest where the last session ended, or null to start in the Hollow as ever. */
  point(): WakePoint | null {
    const g = this.g;
    let at: number[] | null = null;
    try {
      // a new game has nowhere to go back to
      if (!g.sim.hasFlag('got_first_flame')) { localStorage.removeItem(KEY); return null; }
      const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
      if (Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number' && Number.isFinite(n))) at = v as number[];
    } catch { /* private mode: nothing was kept */ }
    if (!at) return null;
    const [x, y, z] = at as [number, number, number];
    const under = g.world.caves.isUnder(x, y + 0.5, z);
    const best = wakeFireFor(g.world.fires.all(), x, y, z, under);
    if (!best) return null;
    const p = g.player.pos;
    // already home: no need to move anyone
    if (Math.hypot(best.pos.x - p.x, best.pos.z - p.z) < 40 && Math.abs(best.pos.y - p.y) < 12) return null;
    const name = (FIRES[best.id as FireId]?.name ?? 'fire').replace(/^The /, '');
    // stand on the side you came from, looking back the way you were going
    const to = spotBy(g, best, { x, z }), far = Math.hypot(x - to.x, z - to.z) > 4;
    return { ...to, yaw: clearYaw(g, to, far ? Math.atan2(x - to.x, z - to.z) : Math.PI), fire: name };
  }

  /** Where you would stand beside a fire (the audit in tools asks every fire). */
  beside(id: string): { x: number; y: number; z: number } | null {
    const f = this.g.world.fires.fires.get(id as FireId);
    return f ? spotBy(this.g, f) : null;
  }

  /** Put the lamplighter down at a wake point. */
  wake(at: WakePoint): void {
    const g = this.g;
    g.player.teleport(at.x, at.y, at.z, at.yaw);
    g.cam.face(at.yaw, -0.12);
    g.bus.emit('toast', { text: `You wake by the ${at.fire.replace(/^The /, '')}`, kind: 'info' });
  }

  update(_dt: number, real: number): void {
    this.t -= real;
    if (this.t > 0) return;
    this.t = 3;
    this.save();
  }

  private save(): void {
    const p = this.g.player;
    // a ride on the boar holds the hero (an override) the whole way: it is still where you are
    const riding = !!this.g.travel?.riding;
    // (and swimming counts as being somewhere: the Drowned Places are mostly water, the Sunken Mill all of it)
    if (!p.alive || !(p.grounded || p.swimming) || (p.override && !riding)) return;
    try { localStorage.setItem(KEY, JSON.stringify([+p.pos.x.toFixed(1), +p.pos.y.toFixed(1), +p.pos.z.toFixed(1)])); } catch { /* private mode */ }
  }
}
