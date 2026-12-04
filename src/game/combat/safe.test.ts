import { describe, expect, it } from 'vitest';
import type { EnemyId } from '../../data/roster';
import { FakeEnv, makePlayer, record, run, type Rig } from './testing';
import { CombatWorld } from './world';
import { Sim } from '../../sim/sim';
import { mulberry32 } from '../../sim/rng';
import type { GameBus } from '../../core/events';

// No foe enters the Hollow (PLAYTHROUGH-R1 problem 52: a Tor Ram followed the
// hero in to (7.4, -7.9)). Here the safe place is a 12 m round at the origin.
const R = 12;

class SafeEnv extends FakeEnv {
  safe(x: number, _y: number, z: number): boolean {
    return x * x + z * z < R * R;
  }
}

function rig(seed: number): Rig {
  const env = new SafeEnv(seed);
  const sim = new Sim({ rng: mulberry32(seed + 100) });
  sim.cheat.setLevel(8);
  const world = new CombatWorld({ env, sim, bus: sim.bus as GameBus });
  return { env, sim, world, player: makePlayer(8, 15, 0) };
}

const KINDS: EnemyId[] = ['torram', 'thornhound', 'bogtoad', 'glowmoth', 'mossling', 'pelter'];

describe('the Hollow is safe: no foe sets foot in it', () => {
  for (const kind of KINDS) {
    it(`${kind}: a pack chasing the hero stops at its edge when he goes in, and walks home`, () => {
      for (const seed of [1, 2, 3]) {
        const r = rig(seed);
        const pack = [0, 1, 2].map((i) => r.world.spawn({ kind, level: 8, x: 26, y: 0, z: (i - 1) * 2, instant: true }));
        let inside = 0, worst = Infinity;
        // he runs in past them, they give chase, he steps into the Hollow and stands at its heart
        run(r, 40, 1 / 60, {
          each: (t) => {
            if (t > 3) { const k = Math.min(1, (t - 3) / 3); r.player.x = 15 * (1 - k); r.player.z = 0; }
            for (const e of pack) {
              const d = Math.hypot(e.x, e.z);
              worst = Math.min(worst, d);
              if (d < R) inside++;
            }
          },
        });
        expect(inside, `${kind} seed ${seed}: frames a foe stood in the Hollow (nearest ${worst.toFixed(1)} m)`).toBe(0);
        for (const e of pack) expect(Math.hypot(e.x - 26, e.z), `${kind} goes home`).toBeLessThan(8);
      }
    });
  }

  it('a foe that noticed nobody does not take up a hero standing in the Hollow, and hits nothing', () => {
    const r = rig(4);
    r.player.x = 0; r.player.z = 0;
    for (let i = 0; i < 4; i++) r.world.spawn({ kind: 'thornhound', level: 8, x: R + 3, y: 0, z: (i - 1.5) * 2, instant: true });
    const hits = record(r.world, 'playerHit');
    r.player.x = R - 1; // right at the edge, in reach of the ones outside
    run(r, 20);
    expect(hits.filter((h) => h.from !== null)).toHaveLength(0);
  });

  it('a hold\'s own foes (the snuffer raid on the Gate Brazier) still fight in it', () => {
    const r = rig(5);
    r.player.x = 0; r.player.z = 0;
    r.world.spawn({ kind: 'snuffer', level: 8, x: 4, y: 0, z: 0, instant: true, relentless: true, pen: { x: 0, z: 0, r: 8 } });
    const hits = record(r.world, 'playerHit');
    run(r, 20);
    expect(hits.length).toBeGreaterThan(0);
  });
});
