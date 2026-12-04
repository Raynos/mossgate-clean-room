// Fair elites: every gate and roaming elite keeps to its spot (leash and
// reset), lets the road beside it be, and never sits on top of a low-level
// quest objective or the end of a trial. (Every blow having a tell, and no
// blow killing an expected-level hero from full, is held in tells.test.ts.)
import { describe, expect, it } from 'vitest';
import { ELITES, FIRES, NPCS, POIS, type EliteId, type FireId, type NpcId, type PoiId } from '../../data/roster';
import { QUESTS, stepTargets, type Waypoint } from '../../sim/quests';
import { FIRE_XZ } from '../../world/fires';
import { HOLLOW_NPCS } from '../../world/hollow';
import { roadDist, ROADS } from '../../world/layout';
import { segDist } from '../../core/math';
import { CAMPS, COURSES_AT, ELITE_SPOTS, FIELD_NPCS, POI_AT } from '../data/population';
import { UNDER_ELITE_SPOTS } from '../data/underpop';
import { BOSSES } from './bosses';
import { makeRig, run, strikeAt } from './testing';

const FIELD = [...ELITE_SPOTS, ...UNDER_ELITE_SPOTS].filter((s) => !s.scripted);
const SURFACE = ELITE_SPOTS.filter((s) => !s.scripted);
const notice = (id: EliteId): number => BOSSES[id].notice;
/** Room to spare past the aggro radius: a step or two, a dodge. */
const MARGIN = 3;

describe('fair elites', () => {
  for (const spot of FIELD) {
    it(`${spot.elite}: leashes home and resets when the hero runs`, () => {
      const L = ELITES[spot.elite].level;
      const r = makeRig(L, 7);
      const e = r.world.spawn({ elite: spot.elite, x: 0, y: 0, z: 0, instant: true, leash: BOSSES[spot.elite].leash });
      r.player.x = 0; r.player.z = 6;
      run(r, 1.5);
      expect(e.aggro, 'notices a hero beside it').toBe(true);
      strikeAt(r, e, 2);
      expect(e.hp).toBeLessThan(e.maxHp);
      // the hero runs a long way off
      r.player.x = 0; r.player.z = BOSSES[spot.elite].leash + 60;
      run(r, 40, 1 / 30, { each: () => !e.aggro && Math.hypot(e.x, e.z) < 3 && e.hp === e.maxHp });
      expect(e.aggro).toBe(false);
      expect(Math.hypot(e.x, e.z)).toBeLessThan(3);
      expect(e.hp).toBe(e.maxHp);
    });
  }

  it('a roaming elite cannot see the road from its spot', () => {
    const bad: string[] = [];
    for (const s of SURFACE) {
      if (ELITES[s.elite].role !== 'roaming') continue;
      const d = roadDist(s.x, s.z);
      if (d < notice(s.elite) + MARGIN) bad.push(`${s.elite}: road ${d.toFixed(1)} m off, aggro ${notice(s.elite)} m`);
    }
    expect(bad).toEqual([]);
  });

  it('a gate elite holds its own road and no other', () => {
    const bad: string[] = [];
    for (const s of SURFACE) {
      if (ELITES[s.elite].role !== 'gate') continue;
      const near = ROADS.filter((rd) => {
        let best = Infinity;
        for (let i = 0; i < rd.pts.length - 1; i++) best = Math.min(best, segDist(s.x, s.z, rd.pts[i][0], rd.pts[i][1], rd.pts[i + 1][0], rd.pts[i + 1][1])[0] - rd.w);
        return best < notice(s.elite) + MARGIN;
      });
      // a junction counts as one road: the roads it holds must all meet within its sight
      if (near.length > 1) {
        const ends = near.map((rd) => rd.pts);
        const meet = ends.every((pts) => pts.some(([x, z]) => Math.hypot(x - s.x, z - s.z) < notice(s.elite) + MARGIN));
        if (!meet) bad.push(`${s.elite}: sees ${near.length} roads`);
      }
    }
    expect(bad).toEqual([]);
  });

  /** Where a target stands on the land, with the radius it covers. */
  function at(t: Waypoint): [number, number, number][] {
    if (t.startsWith('elite:')) return [];
    if (t.startsWith('kill:')) {
      const spec = t.slice(5), rare = spec.endsWith('*');
      const [kind, zone] = (rare ? spec.slice(0, -1) : spec).split('@');
      return CAMPS.filter((c) => (!kind || c.kind === kind) && (!zone || c.zone === zone) && (!rare || c.id.includes('_rare_'))).map((c) => [c.x, c.z, c.radius]);
    }
    if (t in FIRES) { const p = FIRE_XZ[t as FireId]; return p ? [[p[0], p[1], 1]] : []; }
    if (t in NPCS) { const p = HOLLOW_NPCS[t as NpcId] ?? FIELD_NPCS[t as NpcId]; return p ? [[p[0], p[1], 1]] : []; }
    if (t in POIS) { const p = POI_AT[t as PoiId]; return p ? [[p[0], p[1], Math.min(p[2], 6)]] : []; }
    const c = COURSES_AT[t as keyof typeof COURSES_AT];
    return c ? [[c.start[0], c.start[1], 2]] : [];
  }

  it('no level 1-3 quest objective lies inside an elite’s aggro radius', () => {
    const bad: string[] = [];
    let checked = 0;
    for (const q of QUESTS) {
      if (q.minLevel > 3) continue;
      for (const step of q.steps) {
        for (const t of stepTargets(step)) {
          for (const [x, z, rad] of at(t)) {
            checked++;
            for (const s of SURFACE) {
              const d = Math.hypot(x - s.x, z - s.z) - rad;
              if (d < notice(s.elite) + MARGIN) bad.push(`${q.id}: ${t} is ${d.toFixed(1)} m from ${s.elite} (aggro ${notice(s.elite)} m)`);
            }
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(10);
    expect(bad).toEqual([]);
  });

  it('no trial starts or finishes inside an elite’s aggro radius', () => {
    const bad: string[] = [];
    for (const c of Object.values(COURSES_AT)) {
      if (!c) continue;
      const last = c.gates.at(-1);
      const ends: [string, number, number, number][] = [['start', c.start[0], c.start[1], 2]];
      if (last) ends.push(['finish', last.x, last.z, last.r]);
      for (const [what, x, z, rad] of ends) {
        for (const s of SURFACE) {
          const d = Math.hypot(x - s.x, z - s.z) - rad;
          if (d < notice(s.elite) + MARGIN) bad.push(`${c.id} ${what} is ${d.toFixed(1)} m from ${s.elite} (aggro ${notice(s.elite)} m)`);
        }
      }
    }
    expect(bad).toEqual([]);
  });
});
