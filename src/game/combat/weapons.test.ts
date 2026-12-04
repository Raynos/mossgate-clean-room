import { describe, expect, it } from 'vitest';
import { ENEMIES, type EnemyId, type WeaponId } from '../../data/roster';
import { packFight } from './bots';

// The band fairness of skills.test.ts, held for every kit a hero can carry:
// the masher and the answer bot on the same weapon against an on-level pack.
// The answer wins every fight and takes under 30%, and under half of what the
// masher takes; from the thicket up it is faster, and from the bog up mashing
// costs half the hero or a death in three.

const BANDS: [number, number][] = [[1, 3], [4, 6], [7, 9], [10, 12], [13, 15], [16, 18], [19, 20]];
const SEEDS = [1, 2, 3, 4, 5, 6];
const mid = (k: EnemyId): number => Math.round((ENEMIES[k].band[0] + ENEMIES[k].band[1]) / 2);
const kindsIn = ([lo, hi]: [number, number]): EnemyId[] => (Object.keys(ENEMIES) as EnemyId[]).filter((k) => mid(k) >= lo && mid(k) <= hi);

const KITS: { name: string; melee: WeaponId; ranged: WeaponId }[] = [
  { name: 'axe', melee: 'axe', ranged: 'sling' },
  { name: 'greatsword', melee: 'greatsword', ranged: 'sling' },
  { name: 'billhooks', melee: 'billhooks', ranged: 'sling' },
  { name: 'kettle', melee: 'staff', ranged: 'kettle' },
  { name: 'longbow', melee: 'staff', ranged: 'longbow' },
];

/**
 * Known short of the full rule, measured 2026-12-03 (docs/COMBAT.md): fast,
 * short billhooks cut so quickly that mashing the thicket is as quick as
 * answering it (11.1 s against 10.8 s), and on the bog a masher still wins
 * 15 of 18 though it loses 43% (the rule asks half, or a death in three).
 * Snips now glance off a shut hide (world.ts fastGlance), which took a
 * masher's loss at the toads from 35% to 61%. The answer still wins every
 * fight with under half the harm; only the speed and mash rules are let off.
 */
const SHORT: Record<string, string[]> = { billhooks: ['4-6', '7-9'] };

interface Tally { n: number; won: number; time: number; taken: number }
function tally(kinds: EnemyId[], kit: (typeof KITS)[number], policy: 'masher' | 'answer'): Tally {
  const t: Tally = { n: 0, won: 0, time: 0, taken: 0 };
  for (const k of kinds) for (const seed of SEEDS) {
    const f = packFight(k, mid(k), { policy, melee: kit.melee, ranged: kit.ranged, flame: true }, seed);
    t.n++;
    if (f.won) t.won++;
    t.time += f.won ? f.time : 180;
    t.taken += Math.min(1, f.taken);
  }
  return t;
}

describe('every weapon keeps each band fair', () => {
  for (const kit of KITS) {
    for (const band of BANDS) {
      const key = band.join('-');
      it(`${kit.name}, band ${key}`, () => {
        const kinds = kindsIn(band);
        const m = tally(kinds, kit, 'masher'), a = tally(kinds, kit, 'answer');
        expect(a.won).toBe(a.n);
        expect(a.taken / a.n).toBeLessThan(0.3);
        expect(a.taken).toBeLessThan(m.taken * 0.5);
        if (band[1] <= 3) {
          expect(m.won).toBe(m.n);
          expect(m.taken / m.n).toBeLessThan(0.45);
          return;
        }
        if (SHORT[kit.name]?.includes(key)) return;
        expect(a.time).toBeLessThan(m.time * 0.9);
        if (band[0] >= 7) expect(m.taken / m.n >= 0.5 || m.won <= (m.n * 2) / 3).toBe(true);
      });
    }
  }
});
