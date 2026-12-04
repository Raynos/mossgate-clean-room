import { describe, expect, it } from 'vitest';
import { ENEMIES, type EnemyId } from '../../data/roster';
import { packFight, type FightResult } from './bots';

// Each kind asks for its own answer from the kit (docs/COMBAT.md has the
// table). Proven here with two headless heroes on the same kit (staff, sling,
// the carried flame) against an on-level pack of three of each kind:
//  - the masher swings lights at whatever is nearest and never rolls;
//  - the answer bot plays like a person: it reacts 250 ms late, misses one
//    dodge in five, and uses the answer (roll the big blow, punish the opening,
//    heavy a hard hide, ring a crowd, sling what flies, light what is mist).

const BANDS: [number, number][] = [[1, 3], [4, 6], [7, 9], [10, 12], [13, 15], [16, 18], [19, 20]];
const SEEDS = [1, 2, 3, 4, 5, 6];
const mid = (k: EnemyId): number => Math.round((ENEMIES[k].band[0] + ENEMIES[k].band[1]) / 2);
const kindsIn = ([lo, hi]: [number, number]): EnemyId[] => (Object.keys(ENEMIES) as EnemyId[]).filter((k) => mid(k) >= lo && mid(k) <= hi);

interface Tally { fights: number; won: number; time: number; taken: number }
function tally(kinds: EnemyId[], policy: 'masher' | 'answer'): Tally {
  const t: Tally = { fights: 0, won: 0, time: 0, taken: 0 };
  for (const k of kinds) {
    for (const seed of SEEDS) {
      const f: FightResult = packFight(k, mid(k), { policy, ranged: 'sling', flame: true }, seed);
      t.fights++;
      if (f.won) t.won++;
      // a fight not won is a fight not finished
      t.time += f.won ? f.time : 180;
      t.taken += Math.min(1, f.taken);
    }
  }
  return t;
}

describe('a skill asked by each kind: masher against answer, per band', () => {
  for (const band of BANDS) {
    const kinds = kindsIn(band);
    it(`band ${band[0]}-${band[1]} (${kinds.join(', ')})`, () => {
      expect(kinds.length).toBeGreaterThan(0);
      const m = tally(kinds, 'masher');
      const a = tally(kinds, 'answer');
      // the answer always wins, with clearly less damage
      expect(a.won).toBe(a.fights);
      expect(a.taken / a.fights).toBeLessThan(0.3);
      expect(a.taken).toBeLessThan(m.taken * 0.5);
      if (band[1] <= 3) {
        // the meadow stays gentle: mashing still wins, without much harm
        expect(m.won).toBe(m.fights);
        expect(m.taken / m.fights).toBeLessThan(0.45);
        return;
      }
      // from the thicket up mashing is not the best plan: the answer is faster too
      expect(a.time).toBeLessThan(m.time * 0.9);
      // from the bog up mashing loses, or nearly: half the hero's health gone, or a death in three
      if (band[0] >= 7) expect(m.taken / m.fights >= 0.5 || m.won <= (m.fights * 2) / 3).toBe(true);
    });
  }
});
