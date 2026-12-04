// The Mistfall beacon holds, walked on the real ground: the land under the
// three hill beacons and the Giant's crown (his colliders, as physics has
// them) under the quarry one. Every snuffer and its company must come up on
// the hold's own floor inside its ring, where the hero can reach it, and keep
// to the ring while it fights (PLAYTHROUGH-R1 problem 48: the quarry's
// snuffers floated over the crown and one fell to the pit floor, so the hold
// never ended).
import { beforeAll, describe, expect, it } from 'vitest';
import type { Collider } from '../../art/kit';
import { BEACONS, type FireId } from '../../data/roster';
import { buildGiant, GIANT } from '../../world/giant';
import { FIRE_XZ } from '../../world/fires';
import { Heights } from '../../world/heights';
import { Encounter, MISTFALL_BEACON_WAVES, PEN_MARGIN } from './encounters';
import { FakeEnv, makePlayer, strikeAt, type Rig } from './testing';
import { CombatWorld } from './world';
import { Sim } from '../../sim/sim';
import { mulberry32 } from '../../sim/rng';
import type { GameBus } from '../../core/events';
import type { Enemy } from './types';

const RADIUS = 15; // trials.ts holds every beacon at 15 m
const REACH = 2.2; // the hero's blows reach this far up and down (TUNING.strikeReach)

let H: Heights;
let cols: Collider[];

/** The tops of the Giant's colliders at (x,z). */
function tops(x: number, z: number): number[] {
  const out: number[] = [];
  for (const c of cols) {
    if (c.type === 'cyl') { if (Math.hypot(x - c.x, z - c.z) <= c.r) out.push(c.y + c.hh); continue; }
    if (c.type === 'box') {
      const dx = x - c.x, dz = z - c.z, cs = Math.cos(c.ry), sn = Math.sin(c.ry);
      if (Math.abs(dx * cs - dz * sn) <= c.hx && Math.abs(dx * sn + dz * cs) <= c.hz) out.push(c.y + c.hy);
      continue;
    }
    const dx = c.bx - c.ax, dz = c.bz - c.az, L2 = dx * dx + dz * dz;
    if (L2 < 1e-9) continue;
    const t = ((x - c.ax) * dx + (z - c.az) * dz) / L2;
    if (t < 0 || t > 1 || Math.abs((x - c.ax) * dz - (z - c.az) * dx) / Math.sqrt(L2) > c.hw) continue;
    out.push(c.ay + (c.by - c.ay) * t);
  }
  return out;
}

/** The ground the game gives a fight: the land, and on the Giant what a 7 m ray down from 1.3 m over y meets, else y itself (giantclimb.ts). */
class LandEnv extends FakeEnv {
  override ground(x: number, y: number, z: number): number {
    const s = H.ground(x, y, z);
    if (y < s + 3 || y > 320 || x < 118 || x > 218 || z < -198 || z > -104) return s;
    const from = y + 1.3;
    let best = -Infinity;
    for (const t of [s, ...tops(x, z)]) if (t <= from && t >= from - 7 && t > best) best = t;
    return best > -Infinity ? best : y;
  }
}

/** The floor a body near y truly stands on at (x,z) (land or a collider top), or null if there is none within 0.3 m. */
function floorNear(x: number, y: number, z: number): number | null {
  for (const t of [H.ground(x, y, z), ...tops(x, z)]) if (Math.abs(t - y) <= 0.3) return t;
  return null;
}

/** Where trials.ts stands each hold: the beacon's foot, or the Giant's crown. */
function holdAt(id: FireId): { x: number; y: number; z: number } {
  if (id === 'beacon_quarry') return { x: GIANT.crown[0], y: GIANT.crown[1], z: GIANT.crown[2] };
  const [bx, bz] = FIRE_XZ[id]!;
  const yaw = Math.atan2(-bx, -bz); // the tower faces the Hollow; its foot spot is 6.2 m out in front
  const x = bx + Math.sin(yaw) * 6.2, z = bz + Math.cos(yaw) * 6.2;
  return { x, y: H.h(x, z), z };
}

function rig(seed: number, at: { x: number; y: number; z: number }): Rig {
  const env = new LandEnv(seed);
  const sim = new Sim({ rng: mulberry32(seed + 100) });
  sim.cheat.setLevel(18);
  const world = new CombatWorld({ env, sim, bus: sim.bus as GameBus });
  const player = makePlayer(18, at.x, at.z);
  player.y = at.y;
  return { env, sim, world, player };
}

beforeAll(() => {
  H = new Heights();
  H.bakeSurface();
  cols = buildGiant(H).colliders;
});

describe('every snuffer of every beacon hold stands where the hero can reach it', () => {
  for (const id of BEACONS) {
    it(`${id}: each wave comes up on the hold's floor inside its ring, and keeps to it`, () => {
      const at = holdAt(id);
      for (const seed of [1, 2, 3]) {
        const r = rig(seed, at);
        const enc = new Encounter(r.world, { waves: MISTFALL_BEACON_WAVES[id as 'beacon_bog'], x: at.x, y: at.y, z: at.z, radius: RADIUS, group: `mist:${id}` });
        enc.start();
        const bad: string[] = [];
        const check = (e: Enemy, when: string, ring: number): void => {
          const d = Math.hypot(e.x - at.x, e.z - at.z);
          const tag = `${when} ${e.kind} seed ${seed} at (${e.x.toFixed(1)}, ${e.y.toFixed(1)}, ${e.z.toFixed(1)})`;
          if (d > ring) bad.push(`${tag}: ${d.toFixed(1)} m out`);
          // flyers hover and come down to strike (world.test: flyers come into reach); a hop is in the air
          if (e.flying || e.state === 'attack' || e.state === 'windup') return;
          if (floorNear(e.x, e.y, e.z) === null) bad.push(`${tag}: no floor under it`);
          if (id === 'beacon_quarry' && Math.abs(e.y - at.y) > REACH) bad.push(`${tag}: off the crown's floor`);
        };
        let waves = 0;
        for (let t = 0; t < 600 && enc.state === 'running'; t += 1 / 30) {
          const before = r.world.enemies.length;
          enc.update(1 / 30, r.player);
          r.world.update(1 / 30, r.player);
          r.sim.healPlayer(1e6);
          const live = r.world.enemies.filter((e) => e.state !== 'dead');
          if (r.world.enemies.length > before) for (const e of live) if (e.state === 'spawn') check(e, 'spawned', RADIUS);
          // let each wave fight a while, then put it down
          if (live.length && live.every((e) => e.state !== 'spawn')) {
            for (const e of live) check(e, 'fighting', RADIUS + PEN_MARGIN + 0.05);
            if (Math.round(t * 30) % 300 === 0) { for (const e of live) strikeAt(r, e, 1e4); waves++; }
          }
        }
        expect(bad.slice(0, 6), `${id}`).toEqual([]);
        expect(enc.state, `${id} seed ${seed}`).toBe('done');
        expect(waves).toBeGreaterThanOrEqual(MISTFALL_BEACON_WAVES[id as 'beacon_bog'].length);
      }
    });
  }
});
