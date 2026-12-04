// Every quest step points somewhere real and somewhere fair: each target the
// tracker can pick (an unlit fire, a person, a place, an elite, a camp, a
// course, or the step's own `where`) resolves to a spot in the world, and that
// spot lies in country a hero of the quest's level can live through.
import { describe, expect, it } from 'vitest';
import { COURSES, ELITES, FIRES, NPCS, POIS, ZONES, type CourseId, type EliteId, type FireId, type NpcId, type PoiId, type ZoneId } from '../../data/roster';
import { createQuestLog, QUESTS, stepTargets, type Waypoint } from '../../sim/quests';
import { FakeHost } from '../../sim/quests/fake-host';
import { FIRE_XZ } from '../../world/fires';
import { GIANT_FIRES } from '../../world/giant';
import { HOLLOW_NPCS } from '../../world/hollow';
import { zoneAt } from '../../world/layout';
import { UNDER_FIRE_XZ, UNDER_POI } from '../../world/under';
import { UNDER_NPCS } from '../../world/undergrowth';
import { CAMPS, COURSES_AT, ELITE_SPOTS, FIELD_NPCS, POI_AT } from './population';
import { UNDER_CAMPS, UNDER_ELITE_SPOTS } from './underpop';
import { BOSSES } from '../combat/bosses';

/** A resolved target: the zone it is really in and the level of whatever guards it. */
interface Spot { zone: ZoneId; level?: number }

const band = (z: ZoneId): readonly [number, number] | null => ZONES[z].band;
/** Surface spots take the zone the land says they are in, not the one their name suggests. */
const up = (x: number, z: number): Spot => ({ zone: zoneAt(x, z) });

function resolve(t: Waypoint): Spot[] {
  if (t.startsWith('elite:')) {
    const id = t.slice(6) as EliteId;
    const s = ELITE_SPOTS.find((e) => e.elite === id) ?? UNDER_ELITE_SPOTS.find((e) => e.elite === id);
    // lair bosses (Old Hush) are fought where their step points; their own zone stands in
    return [{ zone: s && !(id in UNDER_ELITE_SPOTS) && ZONES[ELITES[id].zone].layer === 'over' ? zoneAt(s.x, s.z) : ELITES[id].zone, level: ELITES[id].level }];
  }
  if (t.startsWith('kill:')) {
    const spec = t.slice(5), rare = spec.endsWith('*');
    const [kind, zone] = (rare ? spec.slice(0, -1) : spec).split('@');
    return [...CAMPS, ...UNDER_CAMPS]
      .filter((c) => (!kind || c.kind === kind) && (!zone || c.zone === zone) && (!rare || c.id.includes('_rare_')))
      .map((c) => ({ zone: c.zone, level: c.level }));
  }
  if (t in FIRES) {
    const f = t as FireId, at = FIRE_XZ[f];
    if (at) return [up(at[0], at[1])];
    if (UNDER_FIRE_XZ[f] || GIANT_FIRES.includes(f)) return [{ zone: FIRES[f].zone }];
    return [];
  }
  if (t in NPCS) {
    const n = t as NpcId, at = HOLLOW_NPCS[n] ?? FIELD_NPCS[n];
    if (at) return [up(at[0], at[1])];
    return UNDER_NPCS[n] ? [{ zone: NPCS[n].zone }] : [];
  }
  if (t in POIS) {
    const p = t as PoiId, at = POI_AT[p];
    if (at) return [up(at[0], at[1])];
    return UNDER_POI[p] ? [{ zone: POIS[p].zone }] : [];
  }
  if (t in COURSES) {
    const c = COURSES_AT[t as CourseId];
    return [c ? up(c.start[0], c.start[1]) : { zone: COURSES[t as CourseId].zone }];
  }
  return [];
}

/** A hero can live in country whose band starts no more than two levels above them. */
const SURVIVES = 2;
/**
 * Arenas on a band's near edge, pitched below the band on purpose (the
 * Thornring's first ring is level 12 on the L16-18 downs): fair if no camp of
 * the band stands within this many metres of it.
 */
const EDGE_ARENAS: Partial<Record<Waypoint, readonly [number, number]>> = { thornring: POI_AT.thornring!.slice(0, 2) as [number, number] };
const EDGE_CLEAR = 45;
const edgeFair = (t: Waypoint, level: number): boolean => {
  const at = EDGE_ARENAS[t];
  return !!at && CAMPS.every((c) => c.level <= level + SURVIVES || Math.hypot(c.x - at[0], c.z - at[1]) > EDGE_CLEAR);
};

describe('quest waypoints', () => {
  const rows: { at: string; target: string; why: string }[] = [];
  let checked = 0;
  for (const q of QUESTS) {
    q.steps.forEach((s, si) => {
      const at = `${q.id}#${si} (L${q.minLevel})`;
      const targets = new Set<Waypoint>([...stepTargets(s), ...(s.where ? [s.where] : [])]);
      for (const t of targets) {
        checked++;
        const spots = resolve(t);
        if (!spots.length) { rows.push({ at, target: t, why: 'resolves to nowhere' }); continue; }
        // a camp target needs one camp of that kind the hero can take; every other target must be fair itself
        const fair = (sp: Spot): string | null => {
          const b = band(sp.zone);
          if (b && b[0] > q.minLevel + SURVIVES) return `in ${sp.zone} (L${b[0]}-${b[1]})`;
          if (sp.level !== undefined && !t.startsWith('elite:') && sp.level > q.minLevel + SURVIVES) return `level ${sp.level} foes`;
          if (t.startsWith('elite:') && sp.level !== undefined && sp.level > q.minLevel + 3) return `elite of level ${sp.level}`;
          return null;
        };
        const why = edgeFair(t, q.minLevel) ? [null] : spots.map(fair);
        if (why.every((w) => w !== null)) rows.push({ at, target: t, why: why[0]! });
      }
    });
  }

  it('every step target resolves to a real place', () => {
    expect(rows.filter((r) => r.why === 'resolves to nowhere')).toEqual([]);
    expect(checked).toBeGreaterThan(200);
  });

  it('every step target lies in country the quest’s level can survive', () => {
    expect(rows.filter((r) => r.why !== 'resolves to nowhere')).toEqual([]);
  });

  it('The Meadow Wakes points into the meadow, never at the South Gate', () => {
    const q = QUESTS.find((d) => d.id === 'main_meadow_wakes')!;
    const t = stepTargets(q.steps[0]);
    expect(t).not.toContain('gate_south');
    expect(t).toEqual(expect.arrayContaining(['meadow_stile', 'meadow_green', 'meadow_mill', 'meadow_ford', 'kill:mossling@meadow']));
  });

  it('First Light’s braziers are pointed at one by one, not at the middle of the pond', () => {
    const q = QUESTS.find((d) => d.id === 'main_first_light')!;
    expect(stepTargets(q.steps[1])).toEqual(['hollow_pond', 'hollow_gate', 'hollow_shrine']);
  });

  it('the tracker drops each brazier as it catches and picks the one the game calls nearest', () => {
    const host = new FakeHost();
    const log = createQuestLog(host);
    log.accept('main_first_light');
    host.setFlag('got_first_flame');
    expect(log.targets('main_first_light')).toEqual(['hollow_pond', 'hollow_gate', 'hollow_shrine']);
    log.chooser = (t) => t[t.length - 1];
    expect(log.currentWaypoint()).toBe('hollow_shrine');
    host.light('hollow_shrine');
    expect(log.targets('main_first_light')).toEqual(['hollow_pond', 'hollow_gate']);
    expect(log.currentWaypoint()).toBe('hollow_gate');
    // nothing the game can find: the step's own place stands in
    log.chooser = () => null;
    expect(log.currentWaypoint()).toBe('hollow_yard');
    host.light('hollow_pond'); host.light('hollow_gate');
    expect(log.currentWaypoint()).toBe('wren');
  });
});

/** Where on the land a target stands (surface only: elites keep above ground). */
function placesOf(t: Waypoint): [number, number][] {
  if (t.startsWith('elite:')) return [];
  if (t.startsWith('kill:')) {
    const spec = t.slice(5), rare = spec.endsWith('*');
    const [kind, zone] = (rare ? spec.slice(0, -1) : spec).split('@');
    return CAMPS.filter((c) => (!kind || c.kind === kind) && (!zone || c.zone === zone) && (!rare || c.id.includes('_rare_'))).map((c) => [c.x, c.z]);
  }
  const at = FIRE_XZ[t as FireId] ?? HOLLOW_NPCS[t as NpcId] ?? FIELD_NPCS[t as NpcId] ?? POI_AT[t as PoiId] ?? COURSES_AT[t as CourseId]?.start;
  return at ? [[at[0], at[1]]] : [];
}

describe('elites and the quests below them', () => {
  /** An elite this many levels above a quest is a wall, not a fight: keep it off the quest's ground. */
  const OUTCLASSED = 3;
  it('no quest sends you inside the reach of an elite far above its level', () => {
    const bad: string[] = [];
    for (const q of QUESTS) for (const s of q.steps) {
      for (const t of new Set<Waypoint>([...stepTargets(s), ...(s.where ? [s.where] : [])])) {
        const places = placesOf(t);
        for (const e of ELITE_SPOTS) {
          if (e.scripted || ELITES[e.elite].level <= q.minLevel + OUTCLASSED) continue;
          const b = BOSSES[e.elite], r = Math.max(b.notice, b.leash);
          // a camp target is fine while one camp of it is clear; anything else must be clear itself
          const near = places.filter(([x, z]) => Math.hypot(x - e.x, z - e.z) <= r);
          if (places.length && (t.startsWith('kill:') ? near.length === places.length : near.length)) bad.push(`${q.id} (L${q.minLevel}) ${t}: ${e.elite} L${ELITES[e.elite].level} at ${Math.round(Math.hypot(near[0][0] - e.x, near[0][1] - e.z))} m`);
        }
      }
    }
    expect(bad).toEqual([]);
  });
});
