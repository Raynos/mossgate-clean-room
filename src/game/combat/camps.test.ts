import { describe, expect, it } from 'vitest';
import { CAMPS, ELITE_SPOTS } from '../data/population';
import { BUSY_NOTICE, ELITE_LEVELS, JOIN_LEVELS, noticeRange, STARTER_LEVEL, starterGap } from './camps';
import { KINDS } from './kinds';
import { HeroBot, runFight } from './bots';
import { makeRig, run } from './testing';

const starters = CAMPS.filter((c) => c.level <= STARTER_LEVEL);
const notice = (c: (typeof CAMPS)[number]) => ({ radius: c.radius, notice: KINDS[c.kind].notice });

describe('one fight at a time in the first hour', () => {
  it('every starter camp keeps its gap from every other', () => {
    expect(starters.length).toBeGreaterThan(8);
    const bad: string[] = [];
    for (let i = 0; i < starters.length; i++) for (let j = i + 1; j < starters.length; j++) {
      const a = starters[i], b = starters[j], d = Math.hypot(a.x - b.x, a.z - b.z), need = starterGap(notice(a), notice(b));
      if (d < need) bad.push(`${a.id} and ${b.id}: ${d.toFixed(1)} m, need ${need.toFixed(1)}`);
    }
    expect(bad).toEqual([]);
  });

  it('a hero busy with one camp is noticed by another only up close, and never by a foe far above them', () => {
    expect(noticeRange(14, false, 2, 1)).toBe(14);
    expect(noticeRange(14, true, 2, 1)).toBe(BUSY_NOTICE);
    expect(noticeRange(14, true, 1 + JOIN_LEVELS + 1, 1)).toBe(0);
    expect(noticeRange(18, false, 1 + ELITE_LEVELS + 1, 1, true)).toBe(BUSY_NOTICE);
    expect(noticeRange(18, false, 1 + ELITE_LEVELS, 1, true)).toBe(18);
  });

  it('a level 1 or 2 hero walking past Burrbeard (level 4) at 15 m is left alone; at level 3 he comes', () => {
    const spot = ELITE_SPOTS.find((e) => e.elite === 'burrbeard')!;
    for (const [level, wakes] of [[1, false], [2, false], [3, true]] as const) {
      const r = makeRig(level, 5);
      r.world.setCamps([], [spot]);
      r.player.x = spot.x + 60; r.player.z = spot.z;
      run(r, 2);
      let noticed = false;
      r.world.events.on('noticed', () => { noticed = true; });
      // walk by, 15 m off, along the road
      for (let x = spot.x + 40; x > spot.x - 40; x -= 0.1) { r.player.x = x; r.player.z = spot.z + 15; run(r, 1 / 60); }
      expect(noticed, `level ${level}`).toBe(wakes);
    }
  });

  // A level 1 hero fights each starter camp from its edge nearest the next camp
  // (the worst side), drawn 10 m out past its edge, with every camp of the meadow awake round them.
  for (const a of starters) {
    it(`fighting ${a.id} wakes no other camp`, () => {
      const r = makeRig(1, 3);
      r.world.setCamps(starters, []);
      let near = starters[0], nd = Infinity;
      for (const b of starters) if (b !== a) { const d = Math.hypot(a.x - b.x, a.z - b.z); if (d < nd) { nd = d; near = b; } }
      const ux = (near.x - a.x) / nd, uz = (near.z - a.z) / nd;
      const others: string[] = [];
      r.world.events.on('noticed', ({ enemy: e }) => { if (e.group !== a.id) others.push(e.group); });
      let fought = false;
      r.world.events.on('noticed', ({ enemy: e }) => { if (e.group === a.id) fought = true; });
      // the meadow wakes round a hero coming from afar, then they walk up to the camp's edge
      r.player.x = a.x - ux * 45; r.player.z = a.z - uz * 45;
      run(r, 2);
      for (let k = 0; k <= 20 && !fought; k++) {
        const d = 45 - k * ((45 + a.radius) / 20);
        r.player.x = a.x - ux * d; r.player.z = a.z - uz * d;
        run(r, 0.5, 1 / 60, { each: () => fought });
      }
      expect(fought).toBe(true);
      // then the fight drifts: the hero is drawn 10 m out past the edge, and fights there for 40 s
      r.player.x = a.x + ux * (a.radius + 10); r.player.z = a.z + uz * (a.radius + 10);
      run(r, 40);
      expect([...new Set(others)]).toEqual([]);
    });
  }

  // M2/M7: a level 8 hero died to the natural toad camp near (209, 108), the
  // only bog camp of five at its level. Toads still punish mashing (band 7-9
  // in skills.test.ts and weapons.test.ts); what is held here is that no bog
  // camp outnumbers the rest, and one who answers never dies to it.
  for (const c of CAMPS.filter((k) => k.kind === 'bogtoad' && k.count > 1)) {
    it(`${c.id} (level ${c.level}, ${c.count} toads) never kills a hero of its level who answers`, () => {
      expect(c.count).toBeLessThanOrEqual(4);
      for (let seed = 1; seed <= 6; seed++) {
        const r = makeRig(c.level, seed);
        r.world.setCamps([c], []);
        r.player.x = c.x - 45; r.player.z = c.z;
        run(r, 2);
        r.player.x = c.x - c.radius - 4;
        const bot = new HeroBot(r, { policy: 'answer', group: c.id, seed, food: [] });
        const f = runFight(r, bot, () => r.world.groupAlive(c.id) === 0 && r.world.enemies.some((e) => e.group === c.id), 180);
        expect(f.died, `seed ${seed}`).toBe(false);
        expect(f.won, `seed ${seed}`).toBe(true);
      }
    });
  }
});
