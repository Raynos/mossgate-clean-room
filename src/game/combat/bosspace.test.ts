import { describe, expect, it } from 'vitest';
import { ELITES } from '../../data/roster';
import { UNDER_CAMPS } from '../data/underpop';
import { BOSSES } from './bosses';
import { HeroBot, runFight } from './bots';
import { BOSS_PACE, bossPool, expectedDps, heroLight, paceGear, type PacedBoss } from './bosspace';
import { makeRig } from './testing';

// Each main boss falls in 90 to 180 s of hand play to the hero who comes to
// him (PLAYTHROUGH-R1 problems 36 and 41: the Foreman fell in 70 s, the
// Sleeper King took six minutes). The table is bosspace.ts.
const IDS = Object.keys(BOSS_PACE) as PacedBoss[];

describe('boss health is set by how long he should last', () => {
  it('each pool over what the hero takes off him a second is 90 to 180 s, the table\'s own seconds', () => {
    for (const id of IDS) {
      const r = makeRig(BOSS_PACE[id].hero, 1);
      const e = r.world.spawnElite(id, 0, 0, 14);
      const s = e.maxHp / expectedDps(id);
      expect(s, id).toBeGreaterThanOrEqual(89.9); // the pool is rounded to a whole point
      expect(s, id).toBeLessThanOrEqual(180);
      expect(Math.abs(e.maxHp - bossPool(id)) / bossPool(id), id).toBeLessThan(0.01);
      expect(s, id).toBeCloseTo(BOSS_PACE[id].seconds, 0);
    }
  });

  it('the paces hold: the answer bot at the table\'s hero lands about what the table says', () => {
    for (const id of IDS) {
      const p = BOSS_PACE[id], g = paceGear(p.hero);
      let dealt = 0, time = 0;
      for (const seed of [1, 2]) {
        const r = makeRig(p.hero, seed);
        r.sim.state.weapons.staff = g.tier;
        r.sim.state.kilnTier = g.kiln;
        const hush = id === 'oldhush';
        if (hush) {
          r.env.zoneId = 'coldhearth';
          r.env.fires.push({ id: 'cold_hearth', x: 0, y: 0, z: 0, lit: false });
          r.player.x = 18; r.player.z = -16;
        }
        const e = hush ? r.world.spawnElite(id, 0, 0, 13) : r.world.spawnElite(id, 0, 0, 14, 'boss');
        const bot = new HeroBot(r, {
          policy: 'answer', melee: 'staff', ranged: 'sling', flame: true, seed,
          ...(hush ? { hearth: 'cold_hearth', flameSeconds: 60, food: [0.35, 0.35, 0.35, 0.7, 0.7] } : { food: [0.4, 0.4, 0.4, 0.4, 0.4, 0.4] }),
        });
        const f = runFight(r, bot, () => e.state === 'dead', 400);
        dealt += e.maxHp - Math.max(0, e.hp);
        time += f.time;
      }
      const pace = dealt / time / heroLight(id);
      expect(pace / p.pace, `${id} (level ${ELITES[id].level}) to a level-${p.hero} hero: ${pace.toFixed(2)} light blows a second`).toBeGreaterThan(0.75);
      expect(pace / p.pace, id).toBeLessThan(1.33);
    }
  });

  // ROUND-1 item 2: the play-through needed an unkillable hero through the
  // Great Barrow, and the driver eating its chapter's food beat the Sleeper
  // King 0 of 8 and Grindle 1 of 7 (docs/COMBAT.md "Every main boss, the
  // driver eating"). These are the numbers measured by real input since.
  it('Grindle, the Sleeper King and the Barrow road are pinned where an eating hand was measured', () => {
    expect(BOSS_PACE.grindle).toEqual({ hero: 9, seconds: 90, pace: 1.3, blows: 0.65 });
    expect(BOSS_PACE.sleeperking).toEqual({ hero: 15, seconds: 110, pace: 1.35, blows: 0.6, hand: 0.21 });
    expect(BOSSES.grindle.dmg).toBe(0.65);
    expect(BOSSES.sleeperking.dmg).toBe(0.6);
    // the King's road-wardens come at the chapter's level, and less often (a hand's 416 s fight drew 18)
    const rise = BOSSES.sleeperking.attacks.find((a) => a.id === 'rise')!;
    expect(rise.summonLevel).toBe(16);
    expect(rise.cooldown).toBe(40);
    expect(BOSSES.sleeperking.phases.find((ph) => ph.summon)?.summon?.level).toBe(16);
    // the King's Hall's packs by his lair: three at 17
    for (const id of ['barrowroads_roadbogle_6', 'barrowroads_roadbogle_7']) {
      const c = UNDER_CAMPS.find((q) => q.id === id)!;
      expect([c.count, c.level], id).toEqual([3, 17]);
    }
  });
});
