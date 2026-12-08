// Where you left off. The save keeps what you have and what you have done, and
// the last open ground you stood on (sim.where, docs/SAVES.md), so coming back
// wakes you by the nearest lit fire to it and not at the far end of the map in
// the Hollow. A spot saved in another world (the save's world stamp is not this
// build's) is forgotten at boot (game.ts), and you wake by your respawn fire.
// Wherever you wake, it is open ground (openground.ts).
import { FIRES, type FireId } from '../data/roster';
import { wakeFire } from './combat/hush';
import type { Fire } from '../world/fires';
import type { Game, GameSystem } from './game';
import type { SavedSpot } from '../sim/saves';
import { nearestOpenGround, openGround, type Spot, type StuckWorld } from './openground';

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
export function spotBy(g: Pick<Game, 'physics' | 'world'>, f: { pos: { x: number; y: number; z: number }; under: boolean }, toward?: { x: number; z: number }): { x: number; y: number; z: number } {
  const ph = g.physics, H = g.world.H, fx = f.pos.x, fy = f.pos.y, fz = f.pos.z, w = stuckWorld(g);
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
      // and the whole body clear: not a shoulder in the hearth's stone or the bank behind (the audit found 63
      // of 728 wake spots with the capsule a few centimetres into a hearth, a bowl's plinth or a slope)
      if (!ph.fitsPlayer(x, y + 0.3, z)) continue;
      found.push({ x, y: y + 0.3, z });
    }
  }
  // the fire's own footing is the highest ground round it; anything lower is down a bank
  let top = -Infinity;
  for (const c of found) top = Math.max(top, c.y);
  // dry ground first; a fire in the Drowned Places may have only water round it, and you wake afloat
  const pick = (cs: typeof found) => cs.find((c) => onLand || c.y > top - 0.7);
  const dry = pick(found.filter((c) => openGround(w, c.x, c.y, c.z))) ?? pick(found);
  if (dry) return dry;
  // nothing at the fire's foot: the nearest open ground to it, dry before wet
  const near = nearestOpenGround(w, fx, fy - 1, fz, { minR: 1.5 }) ?? nearestOpenGround(w, fx, fy - 1, fz, { minR: 1.5, swim: true });
  return near ?? { x: fx + 1.6, y: fy + 0.5, z: fz + 1.6 };
}

/**
 * Trust the loaded save's spot only in the world it was written in: with any other stamp (a remaster moved
 * the land under it) the spot is forgotten, the progress stays, and the hero wakes by the respawn fire.
 * True if the spot was kept.
 */
export function trustSpot(sim: { where: SavedSpot | null; savedWorld: string | null }, stamp: string): boolean {
  if (sim.where && sim.savedWorld !== stamp) sim.where = null;
  return sim.where !== null;
}

/**
 * The spot to keep in the save for a hero at `p`: here, if it is open ground and the body is the hero's own
 * (standing, or afloat with the body clear) and not going nowhere (`suspect`: pushed and not moving, a trap
 * no test sees); otherwise the last safe spot; otherwise none (keep what was kept).
 */
export function keepSpot(w: StuckWorld, p: { pos: Spot; grounded: boolean; swimming: boolean; held: boolean; suspect?: boolean }, lastSafe: Spot | null): Spot | null {
  const here = !p.held && !p.suspect && (p.grounded || p.swimming) && openGround(w, p.pos.x, p.pos.y, p.pos.z, p.swimming);
  return here ? p.pos : lastSafe;
}

/** The open-ground view of a running game (openground.ts). */
export function stuckWorld(g: Pick<Game, 'physics' | 'world'>): StuckWorld {
  return { ph: g.physics, H: g.world.H, water: (x, z, y) => g.world.waterAt(x, z, y) };
}

/** Where the hero wakes by the respawn fire (as after a fall), or the Hollow's start if it has none. */
export function respawnSpot(g: Game): { x: number; y: number; z: number; yaw: number } {
  const f = g.world.fires.fires.get(g.sim.respawnFire());
  const by = f ? spotBy(g, f) : null;
  return by ? { ...by, yaw: clearYaw(g, by, Math.PI) } : { x: 3, y: g.world.H.h(3, 21) + 0.05, z: 21, yaw: Math.PI };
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
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.save(); g.sim.save(); } });
  }

  /**
   * The lit fire nearest where the last session ended; with no spot kept (none saved, or saved in another
   * world), the respawn fire if it burns; or null to start in the Hollow as ever.
   */
  point(): WakePoint | null {
    const g = this.g;
    // a new game has nowhere to go back to
    if (!g.sim.hasFlag('got_first_flame')) return null;
    const at = g.sim.where;
    let best: Fire | null;
    let x: number, z: number;
    if (at) {
      x = at.x; z = at.z;
      const under = g.world.caves.isUnder(at.x, at.y + 0.5, at.z);
      best = wakeFireFor(g.world.fires.all(), at.x, at.y, at.z, under);
    } else {
      const f = g.world.fires.fires.get(g.sim.respawnFire());
      best = f && f.lit ? f : null;
      x = best?.pos.x ?? 0; z = best?.pos.z ?? 0;
    }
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

  /**
   * Keep where you stand in the save (sim.where), only ever open ground: standing on it, or afloat in the
   * Drowned Places with the body clear (they are mostly water, the Sunken Mill all of it). Riding the boar,
   * gliding, on a lift or anywhere else, it is the last safe spot the unstuck watch kept, or what was kept.
   */
  private save(): void {
    const g = this.g, p = g.player, sim = g.sim;
    if (!p.alive || g.title?.showing) return;
    const watch = g.unstuck?.watch;
    const spot = keepSpot(stuckWorld(g), { pos: p.pos, grounded: p.grounded, swimming: p.swimming, held: !!p.override, suspect: watch?.suspect }, watch?.lastSafe ?? null);
    if (spot) sim.where = { x: +spot.x.toFixed(2), y: +spot.y.toFixed(2), z: +spot.z.toFixed(2), yaw: +p.yaw.toFixed(3) };
  }
}
