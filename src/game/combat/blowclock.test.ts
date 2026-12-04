import { describe, expect, it } from 'vitest';
import { ENEMIES, type EnemyId } from '../../data/roster';
import { blowLeft, blowReach, EDGE_LEAD, shotLeft } from './blowclock';
import { makeRig, run } from './testing';

// ROUND-1-CHECK Borrow 1: every blow from a foe off the screen is preceded by an edge mark for at least
// 0.6 s; when a wind-up is shorter than that, the mark leads the wind-up. The mark shows while blowLeft
// (or shotLeft, for a shot in flight) is at most EDGE_LEAD and the foe is within its reach and 3 m
// (fightshot.ts threatFor); here nothing is ever on the screen.
const KINDS = Object.keys(ENEMIES) as EnemyId[];
const mid = (k: EnemyId): number => Math.round((ENEMIES[k].band[0] + ENEMIES[k].band[1]) / 2);

function leads(kind: EnemyId, seed: number): { lead: number; atk: string }[] {
  const L = mid(kind), r = makeRig(L, seed);
  r.player.seen = () => false;
  for (let i = 0; i < 3; i++) {
    const a = (i - 1) * 0.5;
    r.world.spawn({ kind, level: L, x: Math.sin(a) * 6, y: 0, z: -Math.cos(a) * 6, yaw: a, instant: true, group: 'p' });
  }
  let t = 0, since = -1, flying: { alive: boolean }[] = [];
  const out: { lead: number; atk: string }[] = [];
  r.world.events.on('playerHit', (h) => {
    // a cloud left lingering on the ground is a place, not a blow: only a shot's landing counts
    if (!h.from || !h.attack || ((h.attack as { linger?: number }).linger && !flying.some((s) => !s.alive))) return;
    out.push({ lead: since < 0 ? 0 : t - since, atk: `${h.from.kind}:${h.attack.id}` });
  });
  run(r, 40, 1 / 60, {
    each: (tt) => {
      t = tt;
      r.sim.healPlayer(1e6);
      let on = false;
      for (const e of r.world.enemies) {
        if (e.state === 'dead' || !e.attack) continue;
        const d = Math.hypot(e.x - r.player.x, e.z - r.player.z);
        const left = blowLeft(e, d);
        if (left !== null && left <= EDGE_LEAD && d <= blowReach(e.attack, e.radius) + 3) on = true;
      }
      flying = r.world.projectiles.filter((s) => s.alive && !s.friendly);
      for (const s of r.world.projectiles) {
        const left = shotLeft(s, r.player.x, r.player.z);
        if (left !== null && left <= EDGE_LEAD) on = true;
      }
      if (on && since < 0) since = t;
      if (!on) since = -1;
    },
  });
  return out;
}

describe('a blow from off the screen is marked at its edge 0.6 s before it lands', () => {
  for (const kind of KINDS) {
    it(`${kind}: a pack of three behind the hero`, () => {
      const all = [1, 2].flatMap((s) => leads(kind, s));
      // the hit is read one frame after the update it lands in
      const short = all.filter((h) => h.lead < 0.6 - 1 / 60);
      expect(short.map((h) => `${h.atk} ${h.lead.toFixed(2)}`), `${all.length} blows`).toEqual([]);
    });
  }
});
