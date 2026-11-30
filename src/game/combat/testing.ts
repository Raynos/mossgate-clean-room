// Test helpers for the combat logic: a flat fake world, a player, a real Sim.
// Not used by the game.
import type { GameBus } from '../../core/events';
import type { FireId, ZoneId } from '../../data/roster';
import { mulberry32 } from '../../sim/rng';
import { Sim } from '../../sim/sim';
import type { CombatEnv, CombatEvents, Enemy, PlayerTarget } from './types';
import { CombatWorld } from './world';

export interface FakeFire { id: FireId; x: number; y: number; z: number; lit: boolean }
export interface Box { x0: number; z0: number; x1: number; z1: number }

/** Flat ground at y=0, no water, optional wall boxes and fires. */
export class FakeEnv implements CombatEnv {
  fires: FakeFire[] = [];
  walls: Box[] = [];
  zoneId: ZoneId = 'meadow';
  snuffed: FireId[] = [];
  readonly rng: () => number;

  constructor(seed = 1) {
    this.rng = mulberry32(seed);
  }

  ground(x: number, y: number, z: number): number {
    for (const b of this.walls) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return 6;
    return 0;
  }

  water(): number {
    return -Infinity;
  }

  blocked(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
    for (const b of this.walls) {
      // sample the segment; walls are tall boxes
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        const x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = ay + (by - ay) * t;
        if (y < 6 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return true;
      }
    }
    return false;
  }

  zone(): ZoneId {
    return this.zoneId;
  }

  litFiresNear(x: number, y: number, z: number, radius: number): { id: FireId; x: number; y: number; z: number }[] {
    const out: { id: FireId; x: number; y: number; z: number }[] = [];
    for (const f of this.fires) {
      if (!f.lit) continue;
      const dx = f.x - x, dy = f.y - y, dz = f.z - z;
      if (dx * dx + dy * dy + dz * dz <= radius * radius) out.push({ id: f.id, x: f.x, y: f.y, z: f.z });
    }
    return out;
  }

  snuffFire(id: FireId): void {
    for (const f of this.fires) if (f.id === id) f.lit = false;
    this.snuffed.push(id);
  }
}

export function makePlayer(level: number, x = 0, z = 0): PlayerTarget {
  return { x, y: 0, z, vx: 0, vy: 0, vz: 0, radius: 0.4, height: 1.7, alive: true, invulnerable: false, mounted: false, airborne: false, level };
}

export interface Rig {
  env: FakeEnv;
  sim: Sim;
  world: CombatWorld;
  player: PlayerTarget;
}

export function makeRig(level: number, seed = 1): Rig {
  const env = new FakeEnv(seed);
  const sim = new Sim({ rng: mulberry32(seed + 100) });
  sim.cheat.setLevel(level);
  const world = new CombatWorld({ env, sim, bus: sim.bus as GameBus });
  const player = makePlayer(level);
  return { env, sim, world, player };
}

/** Steps the world; keeps the player topped up unless `mortal`. */
export function run(r: Rig, seconds: number, dt = 1 / 60, opts: { mortal?: boolean; each?: (t: number) => boolean | void } = {}): number {
  const n = Math.round(seconds / dt);
  for (let i = 0; i < n; i++) {
    if (!opts.mortal) r.sim.healPlayer(1e9);
    r.player.alive = !r.sim.isDead();
    r.world.update(dt, r.player);
    if (opts.each?.(i * dt)) return (i + 1) * dt;
  }
  return seconds;
}

/** A point-blank ring strike on one enemy. */
export function strikeAt(r: Rig, e: Enemy, power: number, onFire = false, weapon: 'staff' | 'axe' | 'greatsword' = 'staff') {
  return r.world.strike({ weapon, x: e.x, y: e.y, z: e.z, yaw: 0, range: 0.3, arc: Math.PI * 2, reach: 3, power, onFire, maxTargets: 1 });
}

export function record<K extends keyof CombatEvents>(world: CombatWorld, k: K): CombatEvents[K][] {
  const out: CombatEvents[K][] = [];
  world.events.on(k, (p) => out.push(k === 'enemyHit' ? ({ ...p } as CombatEvents[K]) : p));
  return out;
}
