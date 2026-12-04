import { describe, expect, it } from 'vitest';
import type { EnemyId } from '../../data/roster';
import { TUNING, overlapsFrom } from './world';
import { makeRig, run } from './testing';

// A pack coming at the hero reads as single foes, not one body (CRITIC-R1 A5
// and M7): a foe's first windup of the fight comes at least TUNING.windupGap
// after the last windup of a foe it overlaps as seen from behind the hero,
// and each foe walks at its own pace.
function pack(kind: EnemyId, level: number, n: number, seed: number) {
  const r = makeRig(level, seed);
  for (let i = 0; i < n; i++) r.world.spawn({ kind, level, x: 8 + i * 0.8, y: 0, z: (i - n / 2) * 1.2, instant: true, group: 'pack' });
  return r;
}

describe('a pack is a crowd, not one body', () => {
  for (const [kind, level] of [['hushling', 18], ['mossling', 2], ['bogtoad', 8], ['thornhound', 5]] as const) {
    it(`four ${kind}s open their fight at least ${TUNING.windupGap} s apart`, () => {
      for (const seed of [1, 2, 3]) {
        const r = pack(kind, level, 4, seed);
        const starts: { t: number; uid: number; x: number; z: number; radius: number }[] = [];
        let t = 0;
        r.world.events.on('windup', ({ enemy: e, attack }) => { if (attack.shape !== 'snuff') starts.push({ t, uid: e.uid, x: e.x, z: e.z, radius: e.radius }); });
        run(r, 20, 1 / 60, { each: () => { t += 1 / 60; r.sim.healPlayer(1e6); } });
        expect(new Set(starts.map((s) => s.uid)).size).toBe(4);
        // each foe's first windup waits its turn after a near foe that wound up last
        const seen = new Set<number>();
        let held = 0;
        for (let i = 0; i < starts.length; i++) {
          const s = starts[i], o = starts[i - 1];
          if (seen.has(s.uid)) continue;
          seen.add(s.uid);
          if (!o || o.uid === s.uid) continue;
          if (!overlapsFrom(r.player.x, r.player.z, o, s, TUNING.windupNear)) continue;
          held++;
          expect(s.t - o.t).toBeGreaterThanOrEqual(TUNING.windupGap - 1e-6);
        }
        if (kind === 'hushling') expect(held).toBeGreaterThan(0);
      }
    });
  }

  it('each foe walks in at its own pace', () => {
    const r = pack('hushling', 18, 6, 4);
    const paces = r.world.enemies.map((e) => (e as unknown as { pace: number }).pace);
    expect(new Set(paces.map((v) => v.toFixed(3))).size).toBe(6);
    for (const v of paces) expect(Math.abs(v - 1)).toBeLessThanOrEqual(TUNING.paceSpread + 1e-9);
  });

});
