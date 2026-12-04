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

  it('marks the next foe to strike: the one winding up whose blow lands first, steady, and only in a crowd', () => {
    for (const kind of ['hushling', 'mossling', 'bogtoad'] as const) {
      const r = pack(kind, kind === 'hushling' ? 18 : kind === 'mossling' ? 2 : 8, 4, 1);
      let t = 0, frames = 0, marked = 0, moves = 0, last = -1;
      run(r, 20, 1 / 60, {
        each: () => {
          t += 1 / 60;
          r.sim.healPlayer(1e6);
          const n = r.world.nextStriker();
          const winding = r.world.enemies.filter((e) => e.state === 'windup' && e.attack && e.attack.shape !== 'snuff' && !e.hidden);
          if (winding.length) {
            frames++;
            // a foe winding up is always the one marked
            expect(n?.winding).toBe(true);
            const soonest = Math.min(...winding.map((e) => (1 - e.attackT) * e.attack!.windup));
            expect(n!.inS).toBeLessThan(soonest + 0.35 + 1e-6);
            expect(n!.inS).toBeLessThanOrEqual(n!.enemy.attack!.windup + 1e-6);
          }
          if (n) { marked++; if (n.enemy.uid !== last) moves++; last = n.enemy.uid; }
        },
      });
      expect(frames).toBeGreaterThan(30);
      expect(marked).toBeGreaterThan(frames);
      // it moves with the fight, not every frame
      expect(moves / 20).toBeLessThan(3);
    }
    // one foe alone needs no mark
    const r = pack('mossling', 2, 1, 1);
    run(r, 5, 1 / 60, { each: () => { r.sim.healPlayer(1e6); expect(r.world.nextStriker()).toBeNull(); } });
  });

  it('each foe walks in at its own pace', () => {
    const r = pack('hushling', 18, 6, 4);
    const paces = r.world.enemies.map((e) => (e as unknown as { pace: number }).pace);
    expect(new Set(paces.map((v) => v.toFixed(3))).size).toBe(6);
    for (const v of paces) expect(Math.abs(v - 1)).toBeLessThanOrEqual(TUNING.paceSpread + 1e-9);
  });

});
