// Proves every surface placement in population.ts is valid against the baked
// land: zones, slopes, water, fires, roads, the Hollow's peace, spacing, level
// bands, quest coverage and course geometry.
import { describe, expect, it } from 'vitest';
import { segDist } from '../../core/math';
import { COURSES, ELITES, ENEMIES, NPCS, POIS, ZONES, type CourseId, type EliteId, type EnemyId, type PoiId, type ZoneId } from '../../data/roster';
import { QUESTS } from '../../sim/quests/content';
import { FIRE_XZ } from '../../world/fires';
import { MILLRACE_RAIL } from '../../world/dressing-meadow';
import { BOSSES } from '../combat/bosses';
import { Heights } from '../../world/heights';
import { BOG_WATER_Y, MILLPOND_Y, P, POND_Y, ROADS, TARN_Y, roadDist, streamBed, streamDist, zoneAt } from '../../world/layout';
import {
  ARCHERY_SCORE, CAMPS, CHESTS, COLLECTIBLE_SPOTS, COURSES_AT, COURSE_PACE, COURSE_PAR, ELITE_SPOTS, FIELD_NPCS, POI_AT, VISTAS, type CourseDef,
} from './population';

// ------------------------------------------------------------------ the land
const H = new Heights();
H.bakeSurface();

const SURFACE: ZoneId[] = ['hollow', 'meadow', 'thicket', 'bog', 'quarry', 'ridge', 'downs'];
const COMBAT: ZoneId[] = ['meadow', 'thicket', 'bog', 'quarry', 'ridge', 'downs'];
const isSurface = (z: ZoneId) => SURFACE.includes(z);
const HOLLOW_PEACE = 62;

/** Water surface at (x,z) or -Infinity (the same water render/water.ts builds). */
function water(x: number, z: number): number {
  const gr = H.h(x, z);
  let y = -Infinity;
  const disc = (cx: number, cz: number, r: number, wy: number) => { if (wy > gr && Math.hypot(x - cx, z - cz) < r) y = Math.max(y, wy); };
  disc(P.pond[0], P.pond[1], 12.5, POND_Y);
  disc(P.millpond[0], P.millpond[1], 27, MILLPOND_Y);
  disc(P.tarn[0], P.tarn[1], 22, TARN_Y);
  if (x > 40 && z > 40 && BOG_WATER_Y > gr) y = Math.max(y, BOG_WATER_Y);
  const [sd, st] = streamDist(x, z);
  if (sd < 3.4) { const wy = streamBed(st) + 0.32; if (wy > gr) y = Math.max(y, wy); }
  return y;
}
const depth = (x: number, z: number) => Math.max(0, water(x, z) - H.h(x, z));
const FIRES = Object.values(FIRE_XZ) as [number, number][];
const fireDist = (x: number, z: number) => Math.min(...FIRES.map(([fx, fz]) => Math.hypot(x - fx, z - fz)));
function roadCentre(x: number, z: number): number {
  let best = Infinity;
  for (const r of ROADS) for (let i = 0; i < r.pts.length - 1; i++) best = Math.min(best, segDist(x, z, r.pts[i][0], r.pts[i][1], r.pts[i + 1][0], r.pts[i + 1][1])[0]);
  return best;
}
const dist = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz);

/** Why a ground point is not a fair place to put something, or [] if it is. */
function groundErrs(x: number, z: number, zone: ZoneId, opts: { maxSlope?: number; hollowOk?: boolean; fireOk?: boolean } = {}): string[] {
  const e: string[] = [];
  if (Math.abs(x) > 240 || Math.abs(z) > 240) e.push('outside ±240');
  if (zoneAt(x, z) !== zone) e.push(`zone is ${zoneAt(x, z)}, not ${zone}`);
  if (H.slope(x, z) >= (opts.maxSlope ?? 0.45)) e.push(`slope ${H.slope(x, z).toFixed(2)}`);
  if (!opts.hollowOk && Math.hypot(x, z) < HOLLOW_PEACE) e.push('inside the Hollow’s 62 m');
  if (!opts.fireOk && fireDist(x, z) < 9) e.push(`fire ${fireDist(x, z).toFixed(1)} m away`);
  return e;
}
const ring = (x: number, z: number, r: number): [number, number][] => {
  const out: [number, number][] = [[x, z]];
  for (const f of [0.5, 1]) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; out.push([x + Math.cos(a) * r * f, z + Math.sin(a) * r * f]); }
  return out;
};
const island = (x: number, z: number) => { let w = 0; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; if (depth(x + Math.cos(a) * 9, z + Math.sin(a) * 9) > 0.3) w++; } return w >= 10; };

const band = (zone: ZoneId) => ZONES[zone].band as readonly [number, number];
const isRare = (c: (typeof CAMPS)[number]) => c.id.includes('_rare_');
const regular = CAMPS.filter((c) => !isRare(c));
const rares = CAMPS.filter(isRare);
const courseList = Object.values(COURSES_AT) as CourseDef[];

/** Polylines of every course that runs on the ground. */
const groundLegs: [number, number, number, number][] = [];
for (const c of courseList) {
  if (c.kind === 'glide' || c.kind === 'archery') continue;
  const pts: [number, number][] = [[c.start[0], c.start[1]], ...c.gates.map((g) => [g.x, g.z] as [number, number])];
  if (c.id === 'boarrun') pts.push([c.gates[0].x, c.gates[0].z]);
  for (let i = 0; i < pts.length - 1; i++) groundLegs.push([pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]]);
}

// ------------------------------------------------------------------ camps
describe('camps', () => {
  it('have unique ids and sane shapes', () => {
    expect(new Set(CAMPS.map((c) => c.id)).size).toBe(CAMPS.length);
    for (const c of CAMPS) {
      expect(COMBAT, c.id).toContain(c.zone);
      expect(ENEMIES[c.kind].zone, `${c.id}: ${c.kind} lives in ${ENEMIES[c.kind].zone}`).toBe(c.zone);
      expect(c.y, c.id).toBeUndefined();
      if (isRare(c)) {
        expect([c.count, c.radius <= 6, c.respawn >= 240 && c.respawn <= 420], c.id).toEqual([1, true, true]);
      } else {
        const heavy = c.kind === 'cobble' || c.kind === 'stonewarden';
        expect(c.count, c.id).toBeGreaterThanOrEqual(heavy ? 2 : 3);
        expect(c.count, c.id).toBeLessThanOrEqual(6);
        expect(c.radius, c.id).toBeGreaterThanOrEqual(5);
        expect(c.radius, c.id).toBeLessThanOrEqual(12);
        expect(c.respawn >= 45 && c.respawn <= 90, c.id).toBe(true);
      }
    }
  });

  it('stand on fair ground: in zone, off the roads, clear of fires, the Hollow and deep water', () => {
    const bad: string[] = [];
    for (const c of CAMPS) {
      const e = groundErrs(c.x, c.z, c.zone);
      if (roadCentre(c.x, c.z) < 6) e.push(`road centre ${roadCentre(c.x, c.z).toFixed(1)} m`);
      const pts = ring(c.x, c.z, c.radius);
      let wet = 0, dry = 0, deepest = 0;
      for (const [x, z] of pts) {
        if (zoneAt(x, z) !== c.zone) { e.push(`ring leaves the ${c.zone}`); break; }
      }
      for (const [x, z] of pts) {
        if (H.slope(x, z) >= 0.45) { e.push(`ring slope ${H.slope(x, z).toFixed(2)}`); break; }
      }
      for (const [x, z] of pts) {
        if (Math.hypot(x, z) < HOLLOW_PEACE) { e.push('ring in the Hollow'); break; }
      }
      for (const [x, z] of pts) {
        const d = depth(x, z);
        deepest = Math.max(deepest, d);
        if (d > 0.05) wet++;
        if (d <= 0.4) dry++;
      }
      if (c.kind === 'bogtoad' || c.kind === 'mudlurk') {
        // at the water's edge: some of the camp in the pool, some on the bank
        if (wet < pts.length * 0.25) e.push('toads need water');
        if (dry < pts.length * 0.25) e.push('toads need a bank');
        if (deepest > 2) e.push(`water ${deepest.toFixed(1)} m deep`);
      } else if (deepest > 0.4) e.push(`under ${deepest.toFixed(2)} m of water`);
      if (e.length) bad.push(`${c.id}: ${e.join(', ')}`);
    }
    expect(bad).toEqual([]);
  });

  it('keep their distance from each other', () => {
    const bad: string[] = [];
    for (let i = 0; i < CAMPS.length; i++) for (let j = i + 1; j < CAMPS.length; j++) {
      const a = CAMPS[i], b = CAMPS[j], d = dist(a.x, a.z, b.x, b.z);
      if (d < 28) bad.push(`${a.id}–${b.id} ${d.toFixed(1)} m`);
      if (a.kind !== b.kind && d < a.radius + b.radius) bad.push(`${a.id} overlaps ${b.id}`);
    }
    expect(bad).toEqual([]);
  });

  it('leave room for the folk, the elites, the courses and the Thornring', () => {
    const bad: string[] = [];
    for (const c of CAMPS) {
      for (const [id, v] of Object.entries(FIELD_NPCS)) if (v && dist(c.x, c.z, v[0], v[1]) < c.radius + 8) bad.push(`${c.id} on ${id}`);
      for (const e of ELITE_SPOTS) if (dist(c.x, c.z, e.x, e.z) < c.radius + 8) bad.push(`${c.id} on ${e.elite}`);
      for (const [ax, az, bx, bz] of groundLegs) if (segDist(c.x, c.z, ax, az, bx, bz)[0] < c.radius + 3) bad.push(`${c.id} on a course at ${ax},${az}`);
      if (dist(c.x, c.z, P.thornring[0], P.thornring[1]) < 30 + c.radius) bad.push(`${c.id} in the Thornring`);
      const a = COURSES_AT.archery!;
      for (const t of a.targets!) if (dist(c.x, c.z, t[0], t[1]) < c.radius + 10) bad.push(`${c.id} on the Archery Green`);
    }
    expect([...new Set(bad)]).toEqual([]);
  });

  it('cover each zone’s band, rising with distance from the Hollow', () => {
    for (const zone of COMBAT) {
      const [lo, hi] = band(zone);
      const zc = regular.filter((c) => c.zone === zone);
      expect(zc.length, zone).toBeGreaterThanOrEqual(9);
      expect(zc.length, zone).toBeLessThanOrEqual(12);
      for (const c of CAMPS.filter((k) => k.zone === zone)) {
        expect(c.level >= lo && c.level <= hi, `${c.id} level ${c.level}`).toBe(true);
        if (isRare(c)) expect(c.level, c.id).toBe(hi);
      }
      const meanDist: number[] = [];
      for (let l = lo; l <= hi; l++) {
        const at = zc.filter((c) => c.level === l);
        expect(at.length, `${zone} has camps at level ${l}`).toBeGreaterThan(0);
        meanDist.push(at.reduce((s, c) => s + Math.hypot(c.x, c.z), 0) / at.length);
      }
      for (let i = 1; i < meanDist.length; i++) expect(meanDist[i], `${zone} levels rise outward`).toBeGreaterThan(meanDist[i - 1]);
      const awake = CAMPS.filter((c) => c.zone === zone).reduce((s, c) => s + c.count, 0);
      expect(awake, `${zone} enemy count`).toBeGreaterThanOrEqual(30);
      expect(awake, `${zone} enemy count`).toBeLessThanOrEqual(55);
    }
  });

  it('give every surface enemy kind its camps and every rare one or two hideouts', () => {
    for (const [kind, def] of Object.entries(ENEMIES) as [EnemyId, (typeof ENEMIES)[EnemyId]][]) {
      if (!isSurface(def.zone)) {
        expect(CAMPS.some((c) => c.kind === kind), `${kind} lives under the hills`).toBe(false);
        continue;
      }
      expect(regular.filter((c) => c.kind === kind).length, kind).toBeGreaterThanOrEqual(3);
      const r = rares.filter((c) => c.kind === kind).length;
      expect(r >= 1 && r <= 2, `${def.rare} (${kind}) has ${r} hideouts`).toBe(true);
    }
  });
});

// ------------------------------------------------------------------ quests
describe('quest coverage', () => {
  const kindsInZone = (kind: EnemyId, zone: ZoneId) => regular.filter((c) => c.kind === kind && c.zone === zone).reduce((s, c) => s + c.count, 0);

  it('every surface kill, collect, reach and course objective can be done', () => {
    const bad: string[] = [];
    let checked = 0;
    for (const q of QUESTS) q.steps.forEach((s, si) => {
      for (const o of s.objectives) {
        const where = `${q.id}#${si}`;
        if (o.type === 'kill' && o.enemy && !o.elite) {
          const zone = o.zone ?? ENEMIES[o.enemy].zone;
          if (!isSurface(zone)) continue;
          checked++;
          if (o.rare) { if (!rares.some((c) => c.kind === o.enemy && c.zone === zone)) bad.push(`${where}: no rare ${o.enemy} in ${zone}`); }
          else if (kindsInZone(o.enemy, zone) < 2 * o.count) bad.push(`${where}: ${kindsInZone(o.enemy, zone)} ${o.enemy} in ${zone}, need ${2 * o.count}`);
        } else if (o.type === 'kill' && o.elite) {
          const ez = ELITES[o.elite].zone;
          const door = ['grindle', 'foreman', 'sleeperking'].includes(o.elite);
          if (!isSurface(ez) && !door) continue;
          checked++;
          if (!ELITE_SPOTS.some((e) => e.elite === o.elite)) bad.push(`${where}: ${o.elite} is not placed`);
        } else if (o.type === 'collect') {
          const droppers = (Object.keys(ENEMIES) as EnemyId[]).filter((k) => isSurface(ENEMIES[k].zone) && (ENEMIES[k].drops as readonly string[]).includes(o.item));
          if (!droppers.length) continue;
          checked++;
          const n = droppers.reduce((s, k) => s + kindsInZone(k, ENEMIES[k].zone), 0);
          if (n < 2 * o.count) bad.push(`${where}: only ${n} foes drop ${o.item}, need ${2 * o.count}`);
        } else if (o.type === 'reach') {
          if (!isSurface(POIS[o.poi].zone)) continue;
          checked++;
          if (!POI_AT[o.poi]) bad.push(`${where}: POI ${o.poi} is not placed`);
        } else if (o.type === 'course' && o.course) {
          if (!isSurface(COURSES[o.course].zone)) continue;
          checked++;
          if (!COURSES_AT[o.course]) bad.push(`${where}: course ${o.course} is not laid out`);
        }
      }
    });
    expect(bad).toEqual([]);
    expect(checked).toBeGreaterThan(40);
  });

  it('the quest step compass targets all exist on the surface', () => {
    const missing = new Set<string>();
    for (const q of QUESTS) for (const s of q.steps) if (s.where && isSurface(POIS[s.where].zone) && !POI_AT[s.where]) missing.add(s.where);
    expect([...missing]).toEqual([]);
  });
});

// ------------------------------------------------------------------ elites
describe('elites', () => {
  const doorPoi: Partial<Record<EliteId, PoiId>> = { grindle: 'sinkhole', foreman: 'giant_boots', sleeperking: 'barrow_door', thornqueen: 'thornring' };
  const spot = (id: EliteId) => ELITE_SPOTS.find((e) => e.elite === id)!;

  it('place every surface elite once, and the bosses at their doors', () => {
    const ids = ELITE_SPOTS.map((e) => e.elite);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [id, def] of Object.entries(ELITES) as [EliteId, (typeof ELITES)[EliteId]][]) {
      const wanted = isSurface(def.zone) || id in doorPoi;
      expect(ids.includes(id), `${id} (${def.zone})`).toBe(wanted);
    }
  });

  it('gate elites hold the roads at their band borders', () => {
    for (const [id, def] of Object.entries(ELITES) as [EliteId, (typeof ELITES)[EliteId]][]) {
      if (def.role !== 'gate') continue;
      const e = spot(id);
      expect(groundErrs(e.x, e.z, def.zone), id).toEqual([]);
      expect(e.respawn, id).toBeGreaterThan(0);
      if (id === 'rubblejack') {
        // the main quest asks you to shift him off the Giant's Boots, not a road
        const [px, pz, pr] = POI_AT.giant_boots!;
        expect(dist(e.x, e.z, px, pz), id).toBeLessThan(pr + 6);
        continue;
      }
      expect(roadDist(e.x, e.z), `${id} is on a road`).toBeLessThanOrEqual(0);
      let border = false;
      for (let r = 10; r <= 70 && !border; r += 10) for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2, z2 = zoneAt(e.x + Math.cos(a) * r, e.z + Math.sin(a) * r);
        if (z2 !== def.zone) { border = true; break; }
      }
      expect(border, `${id} is near its zone's edge`).toBe(true);
    }
  });

  it('roaming elites wander memorable ground and come back after 600 s', () => {
    for (const [id, def] of Object.entries(ELITES) as [EliteId, (typeof ELITES)[EliteId]][]) {
      if (def.role !== 'roaming' || !isSurface(def.zone)) continue;
      const e = spot(id);
      expect(groundErrs(e.x, e.z, def.zone), id).toEqual([]);
      expect([e.respawn, e.scripted ?? false], id).toEqual([600, false]);
    }
  });

  it('bosses are scripted at their doors and never respawn by themselves', () => {
    for (const [id, poi] of Object.entries(doorPoi) as [EliteId, PoiId][]) {
      const e = spot(id), [px, pz, pr] = POI_AT[poi]!;
      expect([e.respawn, e.scripted], id).toEqual([0, true]);
      expect(dist(e.x, e.z, px, pz), `${id} at the ${poi}`).toBeLessThanOrEqual(pr + 14);
      expect(groundErrs(e.x, e.z, POIS[poi].zone), id).toEqual([]);
    }
    const q = spot('thornqueen');
    expect(dist(q.x, q.z, P.thornring[0], P.thornring[1])).toBeLessThan(26.5);
  });
});

// ------------------------------------------------------------------ chests and collectibles
describe('chests and collectibles', () => {
  const hardToReach = (x: number, z: number) => H.h(x, z) >= 330 || island(x, z);

  it('chests sit on dry, fair ground, about six to a zone', () => {
    expect(new Set(CHESTS.map((c) => c.id)).size).toBe(CHESTS.length);
    const bad: string[] = [];
    for (const c of CHESTS) {
      const e = groundErrs(c.x, c.z, c.zone);
      if (depth(c.x, c.z) > 0.15) e.push('in the water');
      if (c.tier === 'barrow' && c.zone !== 'downs' && !hardToReach(c.x, c.z)) e.push('barrow chest on easy ground');
      if (!c.hint) e.push('no hint');
      if (e.length) bad.push(`${c.id}: ${e.join(', ')}`);
    }
    expect(bad).toEqual([]);
    for (const zone of COMBAT) {
      const n = CHESTS.filter((c) => c.zone === zone).length;
      expect(n >= 5 && n <= 7, `${zone} has ${n} chests`).toBe(true);
    }
    expect(CHESTS.filter((c) => c.tier === 'barrow').length).toBeLessThanOrEqual(8);
  });

  it('collectibles are the surface share, each zone with its own', () => {
    const ids = COLLECTIBLE_SPOTS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    const of = (k: string) => COLLECTIBLE_SPOTS.filter((c) => c.kind === k);
    expect([of('dewdrop').length, of('glowstone').length, of('songstone').length]).toEqual([22, 6, 6]);
    const bad: string[] = [];
    for (const c of COLLECTIBLE_SPOTS) {
      const zone = zoneAt(c.x, c.z);
      const e = COMBAT.includes(zone) ? groundErrs(c.x, c.z, zone) : [`in the ${zone}`];
      if (c.kind === 'dewdrop') {
        const plain = c.lift >= 1 && c.lift <= 1.4;
        const reach = c.lift > 1.4 && c.lift <= 6 && /jump|glide|climb/i.test(c.hint);
        if (!plain && !reach) e.push(`lift ${c.lift} needs a jump or glide in its hint`);
        if (depth(c.x, c.z) > 0.15 && !/water|pool/i.test(c.hint)) e.push('over water');
      } else {
        if (c.lift < 0 || c.lift > 1) e.push(`lift ${c.lift}`);
        if (depth(c.x, c.z) > 0.15) e.push('in the water');
      }
      if (e.length) bad.push(`${c.id}: ${e.join(', ')}`);
    }
    expect(bad).toEqual([]);
    for (const zone of COMBAT) {
      const here = COLLECTIBLE_SPOTS.filter((c) => zoneAt(c.x, c.z) === zone);
      expect(here.filter((c) => c.kind === 'dewdrop').length, `${zone} dewdrops`).toBeGreaterThanOrEqual(3);
      expect(here.filter((c) => c.kind === 'songstone').length, `${zone} songstone`).toBe(1);
    }
  });

  it('songstones sit at vistas or standing stones, glowstones in dark corners', () => {
    const vistaLike: [number, number][] = [
      ...VISTAS.map((v) => [v.x, v.z] as [number, number]),
      ...(['archery_green', 'great_oak', 'sedge_tor', 'giant_crown', 'thornring', 'high_beacon', 'barrow_hill'] as PoiId[]).map((p) => [POI_AT[p]![0], POI_AT[p]![1]] as [number, number]),
    ];
    for (const s of COLLECTIBLE_SPOTS.filter((c) => c.kind === 'songstone')) {
      expect(Math.min(...vistaLike.map(([x, z]) => dist(s.x, s.z, x, z))), s.id).toBeLessThan(35);
    }
    const dark: [number, number][] = (['sinkhole', 'barrow_door', 'toadstool_dell', 'hobs_crag'] as PoiId[]).map((p) => [POI_AT[p]![0], POI_AT[p]![1]]);
    for (const s of COLLECTIBLE_SPOTS.filter((c) => c.kind === 'glowstone')) {
      const inPit = zoneAt(s.x, s.z) === 'quarry' && H.h(s.x, s.z) < 200;
      expect(inPit || Math.min(...dark.map(([x, z]) => dist(s.x, s.z, x, z))) < 30, s.id).toBe(true);
    }
  });

  it('chests and collectibles are at least 18 m apart', () => {
    const all: { id: string; x: number; z: number; y?: number }[] = [...CHESTS.map((c) => ({ id: c.id, x: c.x, z: c.z })), ...COLLECTIBLE_SPOTS];
    const bad: string[] = [];
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      if (all[i].y !== all[j].y) continue; // one is up on the Giant, far over the other's head
      const d = dist(all[i].x, all[i].z, all[j].x, all[j].z);
      if (d < 18) bad.push(`${all[i].id}–${all[j].id} ${d.toFixed(1)} m`);
    }
    expect(bad).toEqual([]);
  });
});

// ------------------------------------------------------------------ folk, places, lookouts
describe('folk, places and lookouts', () => {
  it('every surface NPC outside the Hollow stands by their work', () => {
    const want = (Object.keys(NPCS) as (keyof typeof NPCS)[]).filter((n) => NPCS[n].zone !== 'hollow' && isSurface(NPCS[n].zone));
    expect(Object.keys(FIELD_NPCS).sort()).toEqual([...want].sort());
    for (const n of want) {
      const [x, z, f] = FIELD_NPCS[n]!;
      expect(groundErrs(x, z, NPCS[n].zone), n).toEqual([]);
      expect(Math.abs(f), n).toBeLessThanOrEqual(Math.PI + 1e-6);
      const course = (Object.keys(COURSES) as CourseId[]).find((c) => COURSES[c].warden === n);
      if (course) {
        const s = COURSES_AT[course]!.start;
        expect(dist(x, z, s[0], s[1]), `${n} by the ${course} start`).toBeLessThan(20);
      }
    }
  });

  it('every surface POI has a trigger on fair ground', () => {
    const want = (Object.keys(POIS) as PoiId[]).filter((p) => isSurface(POIS[p].zone));
    expect(Object.keys(POI_AT).sort()).toEqual([...want].sort());
    // The old South Gate stands at the south edge, which zoneAt paints as downs; the roster calls it meadow.
    const zoneOverride: Partial<Record<PoiId, ZoneId>> = { gate_south: 'downs' };
    const bad: string[] = [];
    for (const p of want) {
      const [x, z, r] = POI_AT[p]!;
      if (r < 8 || r > 16) bad.push(`${p}: radius ${r}`);
      const zone = zoneOverride[p] ?? POIS[p].zone;
      const e = zone === 'hollow' ? groundErrs(x, z, 'hollow', { hollowOk: true, fireOk: true }) : groundErrs(x, z, zone);
      if (e.length) bad.push(`${p}: ${e.join(', ')}`);
    }
    expect(bad).toEqual([]);
    // the gates' triggers reach under their arches
    for (const gte of ['gate_north', 'gate_south', 'gate_east', 'gate_west'] as const) {
      const [x, z, r] = POI_AT[gte]!;
      expect(dist(x, z, P[gte][0], P[gte][1]), gte).toBeLessThan(r);
    }
  });

  it('Hobb’s three lookouts are the places his quest asks for', () => {
    const q = QUESTS.find((k) => k.id === 'side_hobb_lookouts')!;
    const asked = q.steps.flatMap((s) => s.objectives).filter((o) => o.type === 'reach').map((o) => (o as { poi: PoiId }).poi);
    expect(VISTAS.map((v) => v.id).sort()).toEqual([...asked].sort());
    for (const v of VISTAS) {
      const [x, z, r] = POI_AT[v.id as PoiId]!;
      expect(dist(v.x, v.z, x, z), v.id).toBeLessThan(r);
      expect(groundErrs(v.x, v.z, POIS[v.id as PoiId].zone), v.id).toEqual([]);
      expect(v.name.length, v.id).toBeGreaterThan(3);
    }
  });
});

// ------------------------------------------------------------------ courses
/** Seconds for a clean run on the ideal line at COURSE_PACE. */
function coursePar(c: CourseDef): number {
  const S = COURSE_PACE;
  const pts = [{ x: c.start[0], z: c.start[1], a: H.h(c.start[0], c.start[1]) }, ...c.gates.map((g) => ({ x: g.x, z: g.z, a: H.h(g.x, g.z) + g.y }))];
  const legs = pts.slice(1).map((b, i) => ({ d: dist(pts[i].x, pts[i].z, b.x, b.z), dh: b.a - pts[i].a }));
  const sum = (f: (l: { d: number; dh: number }) => number, ls = legs) => ls.reduce((s, l) => s + f(l), 0);
  switch (c.kind) {
    case 'glide': {
      const last = legs[legs.length - 1];
      const fall = Math.max(last.d / S.glide, Math.sqrt((2 * Math.max(0, -last.dh)) / S.gravity));
      return S.leap + sum((l) => l.d / S.glide, legs.slice(0, -1)) + fall;
    }
    case 'ride': {
      if (c.id === 'millrace') return sum((l) => l.d) / S.barrel;
      const loop = sum((l) => l.d, legs.slice(1)) + dist(c.gates[c.gates.length - 1].x, c.gates[c.gates.length - 1].z, c.gates[0].x, c.gates[0].z);
      return S.boarStart + (legs[0].d + S.laps * loop) / S.boar;
    }
    case 'run':
      return sum((l) => l.d / S.sprint + (Math.abs(l.dh) > l.d ? Math.abs(l.dh) / S.lift : Math.max(0, l.dh) / S.runAscent));
    case 'climb':
      return sum((l) => l.d / S.climbAcross + Math.max(0, l.dh) / S.climbUp);
    case 'hop':
      return sum((l) => l.d) / S.hop;
    default:
      return 0;
  }
}

describe('courses', () => {
  const surfaceCourses = (Object.keys(COURSES) as CourseId[]).filter((c) => isSurface(COURSES[c].zone));

  it('lay out exactly the surface courses', () => {
    expect(surfaceCourses.length).toBe(9);
    expect(Object.keys(COURSES_AT).sort()).toEqual([...surfaceCourses].sort());
    for (const id of surfaceCourses) expect(COURSES_AT[id]!.id).toBe(id);
  });

  it('start in their zone, facing the first gate', () => {
    for (const c of courseList) {
      const [x, z, f] = c.start;
      expect(groundErrs(x, z, COURSES[c.id].zone), c.id).toEqual([]);
      const [tx, tz] = c.kind === 'archery'
        ? [c.targets!.reduce((s, t) => s + t[0], 0) / c.targets!.length, c.targets!.reduce((s, t) => s + t[1], 0) / c.targets!.length]
        : [c.gates[0].x, c.gates[0].z];
      let d = Math.atan2(tx - x, tz - z) - f;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      expect(Math.abs(d), `${c.id} faces its first gate`).toBeLessThan(0.3);
      expect(c.blurb.length, c.id).toBeGreaterThan(10);
      expect(c.limit, c.id).toBeGreaterThan(COURSES[c.id].medals[0] * (('scored' in COURSES[c.id]) ? 0 : 1));
    }
  });

  it('space their gates 12–45 m apart', () => {
    const bad: string[] = [];
    for (const c of courseList) {
      const gs = c.id === 'boarrun' ? [...c.gates, c.gates[0]] : c.gates;
      for (let i = 1; i < gs.length; i++) {
        const d = dist(gs[i - 1].x, gs[i - 1].z, gs[i].x, gs[i].z);
        if (d < 12 || d > 45) bad.push(`${c.id} gate ${i}: ${d.toFixed(1)} m`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('keep ground gates on fair ground, clear of fires and the Hollow', () => {
    const bad: string[] = [];
    for (const c of courseList) c.gates.forEach((g, i) => {
      const splash = c.id === 'drift' && i === c.gates.length - 1;
      const air = c.kind === 'glide' || (c.kind === 'climb' && g.y > 2);
      if (air || splash) return;
      if (Math.abs(g.x) > 240 || Math.abs(g.z) > 240) bad.push(`${c.id} ${i}: outside`);
      if (Math.hypot(g.x, g.z) < HOLLOW_PEACE) bad.push(`${c.id} ${i}: in the Hollow`);
      if (fireDist(g.x, g.z) < 9) bad.push(`${c.id} ${i}: by a fire`);
      const wet = depth(g.x, g.z);
      if (c.kind === 'ride' && c.id === 'millrace') {
        if (wet < 0.5) bad.push(`${c.id} ${i}: barrel gate out of the stream`);
        if (Math.abs(g.y - wet) > 0.15) bad.push(`${c.id} ${i}: gate not on the water line`);
      } else if (c.kind === 'ride' || c.kind === 'run') {
        if (H.slope(g.x, g.z) >= 0.35) bad.push(`${c.id} ${i}: slope ${H.slope(g.x, g.z).toFixed(2)}`);
        if (wet > 0.05) bad.push(`${c.id} ${i}: in water`);
      } else if (c.kind === 'hop') {
        if (Math.abs(g.y - (wet > 0.3 ? wet : 0)) > 0.15) bad.push(`${c.id} ${i}: stone not at the water line`);
      }
    });
    const stones = COURSES_AT.stones!;
    expect(stones.gates.filter((g) => depth(g.x, g.z) > 0.3).length / stones.gates.length).toBeGreaterThanOrEqual(0.6);
    expect(bad).toEqual([]);
  });

  it('the boar run is a 250–350 m loop', () => {
    const c = COURSES_AT.boarrun!;
    const gs = [...c.gates, c.gates[0]];
    let loop = 0;
    for (let i = 1; i < gs.length; i++) loop += dist(gs[i - 1].x, gs[i - 1].z, gs[i].x, gs[i].z);
    expect(loop).toBeGreaterThanOrEqual(250);
    expect(loop).toBeLessThanOrEqual(350);
    for (const g of c.gates) expect(g.r, 'gates 6 m wide').toBe(3);
  });

  it('the drift is flyable: every ring is reached by a plain glide, clear of the ground', () => {
    const c = COURSES_AT.drift!;
    const sinkSlope = COURSE_PACE.glideSink / COURSE_PACE.glide;
    let ax = c.start[0], az = c.start[1], alt = H.h(ax, az) + 3;
    c.gates.forEach((g, i) => {
      const d = dist(ax, az, g.x, g.z);
      const next = H.h(g.x, g.z) + g.y;
      const drop = alt - next;
      if (i === c.gates.length - 1) {
        // the splash: let go over the pond
        expect(depth(g.x, g.z), 'the drift ends in the Hollow pond').toBeGreaterThan(1);
        expect(g.y).toBe(0);
      } else {
        expect(drop, `ring ${i} never climbs`).toBeGreaterThanOrEqual(0);
        expect(drop, `ring ${i} drop ≤ 0.18 × ${d.toFixed(0)} m`).toBeLessThanOrEqual(0.18 * d + 1e-6);
        expect(Math.abs(alt - sinkSlope * d - next), `ring ${i}: a plain glide arrives inside it`).toBeLessThanOrEqual(g.r);
        for (let s = 0; s <= 1; s += 0.02) {
          const x = ax + (g.x - ax) * s, z = az + (g.z - az) * s;
          expect(alt + (next - alt) * s - H.h(x, z), `ring ${i} clears the ground`).toBeGreaterThan(1.5);
        }
      }
      ax = g.x; az = g.z; alt = next;
    });
  });

  it('the archery green has 12–16 targets in range, some moving', () => {
    const c = COURSES_AT.archery!;
    const ts = c.targets!;
    expect(ts.length).toBeGreaterThanOrEqual(12);
    expect(ts.length).toBeLessThanOrEqual(16);
    expect(ts.filter((t) => t[4] === 1).length).toBeGreaterThanOrEqual(3);
    let total = 0;
    for (const [x, z, h, r, moving] of ts) {
      const d = dist(c.start[0], c.start[1], x, z);
      expect(d >= 15 && d <= 45, `target at ${x},${z} is ${d.toFixed(1)} m out`).toBe(true);
      expect(depth(x, z)).toBe(0);
      expect(zoneAt(x, z)).toBe('meadow');
      expect(h > 0 && h <= 8 && r > 0, `${x},${z}`).toBe(true);
      total += (moving ? ARCHERY_SCORE.moving : ARCHERY_SCORE.still) + (d > ARCHERY_SCORE.longFrom ? ARCHERY_SCORE.longBonus : 0);
    }
    const [bronze, , gold] = COURSES.archery.medals;
    expect(total, 'gold is tight but possible').toBeGreaterThanOrEqual(gold * 1.15);
    expect(bronze / total, 'bronze is easy').toBeLessThanOrEqual(0.4);
    expect(c.limit).toBe(60);
  });

  it('pars match the geometry: bronze is easy, gold is tight but possible', () => {
    const rows: string[] = [];
    for (const c of courseList) {
      if (c.kind === 'archery') continue;
      const par = coursePar(c);
      const [bronze, , gold] = COURSES[c.id].medals;
      rows.push(`${c.id.padEnd(10)} par ${par.toFixed(1).padStart(5)}  gold ${String(gold).padStart(3)} (${(gold / par).toFixed(2)})  bronze ${String(bronze).padStart(3)} (${(bronze / par).toFixed(2)})`);
      expect(Math.abs(par - COURSE_PAR[c.id]!), `${c.id} declared par ${COURSE_PAR[c.id]} vs ${par.toFixed(1)}`).toBeLessThanOrEqual(1);
      expect(gold / par, `${c.id} gold`).toBeGreaterThanOrEqual(1.05);
      expect(gold / par, `${c.id} gold`).toBeLessThanOrEqual(1.35);
      expect(bronze / par, `${c.id} bronze`).toBeGreaterThanOrEqual(1.5);
      expect(c.limit, `${c.id} limit`).toBeGreaterThan(bronze);
    }
    console.log(['course pars', ...rows].join('\n'));
  });
});

// ------------------------------------------------------------------ summary
describe('the Millrace finish', () => {
  const end = MILLRACE_RAIL.pts[MILLRACE_RAIL.pts.length - 1];
  const last = COURSES_AT.millrace!.gates[COURSES_AT.millrace!.gates.length - 1];

  it('ends in the meadow, clear of every elite’s notice and leash, so the result card never meets an intro', () => {
    expect(zoneAt(end[0], end[2])).toBe('meadow');
    expect(zoneAt(last.x, last.z)).toBe('meadow');
    for (const e of ELITE_SPOTS) {
      const b = BOSSES[e.elite], r = Math.max(b.notice, b.leash) + 5;
      expect(dist(end[0], end[2], e.x, e.z), e.elite).toBeGreaterThan(r);
      expect(dist(last.x, last.z, e.x, e.z), e.elite).toBeGreaterThan(r);
    }
  });

  // the barrel drops you in the ford pool: a stroke or two (players swim past 0.98 m) and you stand
  it('leaves you a stroke and a wade from the lane, over ground you can walk', () => {
    let best: [number, number] | null = null, bd = Infinity;
    for (let dx = -15; dx <= 15; dx += 0.5) for (let dz = -15; dz <= 15; dz += 0.5) {
      const x = end[0] + dx, z = end[2] + dz;
      if (roadDist(x, z) <= 0 && Math.hypot(dx, dz) < bd) { bd = Math.hypot(dx, dz); best = [x, z]; }
    }
    expect(best, 'a road within 15 m').not.toBeNull();
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, x = end[0] + (best![0] - end[0]) * t, z = end[2] + (best![1] - end[2]) * t;
      expect(H.slope(x, z), `slope at ${x.toFixed(1)},${z.toFixed(1)}`).toBeLessThan(0.45);
      const wade = Math.hypot(x - end[0], z - end[2]) > 3;
      expect(depth(x, z), `depth at ${x.toFixed(1)},${z.toFixed(1)}`).toBeLessThan(wade ? 0.98 : 1.5);
    }
  });
});

describe('summary', () => {
  it('prints the density of each zone', () => {
    const head = 'zone     band   camps rares foes elites chests dew glow song';
    const rows = [head, '-'.repeat(head.length)];
    for (const zone of COMBAT) {
      const zc = CAMPS.filter((c) => c.zone === zone);
      const el = ELITE_SPOTS.filter((e) => zoneAt(e.x, e.z) === zone).length;
      const col = COLLECTIBLE_SPOTS.filter((c) => zoneAt(c.x, c.z) === zone);
      const [lo, hi] = band(zone);
      rows.push([
        zone.padEnd(8), `${lo}-${hi}`.padEnd(6),
        String(zc.filter((c) => !isRare(c)).length).padStart(5), String(zc.filter(isRare).length).padStart(5),
        String(zc.reduce((s, c) => s + c.count, 0)).padStart(4), String(el).padStart(6),
        String(CHESTS.filter((c) => c.zone === zone).length).padStart(6),
        String(col.filter((c) => c.kind === 'dewdrop').length).padStart(3), String(col.filter((c) => c.kind === 'glowstone').length).padStart(4),
        String(col.filter((c) => c.kind === 'songstone').length).padStart(4),
      ].join(' '));
    }
    expect(rows.every((r) => r.length <= 80)).toBe(true);
    console.log(rows.join('\n'));
  });
});
