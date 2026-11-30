// Proves every under-hill placement in underpop.ts is valid against the baked
// caves (open, headroom, zone, water, pits, keep-outs, spacing), that the four
// under-hill courses are laid out, and walks the main quest from level 1 to
// Old Hush: every objective must resolve to something in the game today, or
// be listed below as a todo naming what the lead has to build.
import { describe, expect, it } from 'vitest';
import { COLLECTIBLES, COURSES, ELITES, ENEMIES, FIRES, NPCS, POIS, ZONES, type CourseId, type EliteId, type EnemyId, type FireId, type PoiId, type ZoneId } from '../../data/roster';
import { QUESTS, QUEST_ITEMS } from '../../sim/quests/content';
import type { ObjectiveDef } from '../../sim/quests/types';
import { FIRE_XZ } from '../../world/fires';
import { giantFireXZ } from '../../world/giant';
import { Heights } from '../../world/heights';
import { HOLLOW_NPCS } from '../../world/hollow';
import { WHEEL } from '../../world/mill';
import { PLATFORMS, ROOMS, SHAFTS, UNDER_FIRE_XZ, UNDER_POI, Under, type UnderZone } from '../../world/under';
import { TOAD_CAPS, UNDER_NPCS, buildUndergrowth } from '../../world/undergrowth';
import { VENTS } from '../underhill';
import { CAMPS, CHESTS, COLLECTIBLE_SPOTS, COURSES_AT, ELITE_SPOTS, FIELD_NPCS, POI_AT } from './population';
import { BOUNCERS, RAILS, SWINGS } from './rigs';
import {
  DROWNED_WATER_Y, RAFT_RAIL, RAFT_START, SWING_FINISH, TOAD_START, UNDER_CAMPS, UNDER_CHESTS, UNDER_COLLECTIBLE_SPOTS,
  UNDER_ELITE_SPOTS, UPDRAFT_VENTS, underCourses, type UnderCourseDef,
} from './underpop';

// ------------------------------------------------------------------ the caves
const H = new Heights();
H.bakeSurface();
const U = new Under(H);
buildUndergrowth(H, U); // plants the Toadstool Drop's caps and the Root Swings' roots

const HOSTILE: UnderZone[] = ['roothalls', 'drowned', 'glowworm', 'barrowroads', 'deep', 'coldhearth'];
const isUnderZone = (z: ZoneId): z is UnderZone => ZONES[z].layer === 'under';
const dist = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz);
const band = (zone: ZoneId) => ZONES[zone].band as readonly [number, number];
const isRare = (c: { id: string }) => c.id.includes('_rare_');

const HEARTH: [number, number] = [100, 32];
const HEARTH_CLEAR = 26;
const THRONE: [number, number] = [U.room('kings_hall').x + 17, U.room('kings_hall').z - 2];
const THRONE_CLEAR = 18;
const LIFT: [number, number] = [-36.5, 5.5];
const KEEP = 12;

const depth = (x: number, z: number) => Math.max(0, U.waterAt(x, z) - H.floorAt(x, z));
const head = (x: number, z: number) => H.ceilAt(x, z) - H.floorAt(x, z);
const inPit = (x: number, z: number) => ROOMS.some((R) => R.pit && dist(x, z, R.x, R.z) < R.r * 1.12);
/** The Sunken Mill's set: the quay (Grindle's arena) and its steps, 13 m round the wheel, the mill wall along x 211. */
/** The millstones and column stumps standing in the mill's water (world/mill.ts): x, z, radius. */
const MILL_STONES: [number, number, number][] = [
  [196, 200, 1.5], [192.5, 204.5, 1.3], [189.5, 209.5, 1.6], [187.5, 215, 1.3], [188, 220, 1.5],
  [182, 203, 1.05], [178, 212, 1.05], [201, 199, 1.05], [180, 222, 1.05], [213, 232, 1.05],
];
const inMill = (x: number, z: number) =>
  PLATFORMS.some((q) => Math.abs(x - q.x) < q.hx + 1 && z > q.z - q.hz - 5 && z < q.z + q.hz + 1) ||
  dist(x, z, WHEEL.x, WHEEL.z) < 13 ||
  (Math.abs(x - 211) < 3 && z > 194 && z < 230);

/** Why a floor point is not a fair place to put something, or [] if it is. */
function caveErrs(x: number, z: number, zone: ZoneId, opts: { water?: number; head?: number } = {}): string[] {
  const e: string[] = [];
  if (!H.caveOpen(x, z)) return ['in solid rock'];
  if (head(x, z) < (opts.head ?? 2.4)) e.push(`headroom ${head(x, z).toFixed(1)}`);
  if (U.zoneAt(x, z) !== zone) e.push(`zone is ${U.zoneAt(x, z)}, not ${zone}`);
  if (inPit(x, z)) e.push('in a pit');
  if (depth(x, z) > (opts.water ?? 0.6)) e.push(`${depth(x, z).toFixed(2)} m of water`);
  if (inMill(x, z)) e.push('on the Sunken Mill’s quay, wheel or wall');
  return e;
}
/** Centre, half ring and full ring: the points a camp spawns and wanders over. */
const disk = (x: number, z: number, r: number): [number, number][] => {
  const out: [number, number][] = [[x, z]];
  for (const f of [0.5, 1]) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; out.push([x + Math.cos(a) * r * f, z + Math.sin(a) * r * f]); }
  return out;
};

const KEEP_POINTS: { what: string; x: number; z: number; r: number }[] = [
  ...(Object.entries(UNDER_FIRE_XZ) as [FireId, [number, number]][]).map(([id, [x, z]]) => ({ what: `fire ${id}`, x, z, r: 0 })),
  ...Object.entries(UNDER_NPCS).map(([id, [x, z]]) => ({ what: `npc ${id}`, x, z, r: 0 })),
  ...SHAFTS.map((s) => ({ what: `shaft ${s.id}`, x: s.x, z: s.z, r: s.r })),
  { what: 'the root lift', x: LIFT[0], z: LIFT[1], r: 0 },
];

const courses = underCourses(TOAD_CAPS, (x, z) => H.floorAt(x, z));
const courseList = Object.values(courses) as UnderCourseDef[];
const regular = UNDER_CAMPS.filter((c) => !isRare(c));
const rares = UNDER_CAMPS.filter(isRare);

// ------------------------------------------------------------------ camps
describe('under-hill camps', () => {
  it('have unique ids, the roster’s under-hill enemies and sane shapes', () => {
    const ids = [...CAMPS, ...UNDER_CAMPS].map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of UNDER_CAMPS) {
      expect(HOSTILE, c.id).toContain(c.zone);
      const home = ENEMIES[c.kind].zone;
      // the Cold Hearth has no kind of its own: the deep's hushlings come down to it
      expect(home === c.zone || (c.zone === 'coldhearth' && c.kind === 'hushling'), `${c.id}: ${c.kind} lives in ${home}`).toBe(true);
      expect(c.y, `${c.id}: the consumer puts it on the floor`).toBeUndefined();
      const [lo, hi] = band(c.zone);
      expect(c.level >= lo && c.level <= hi, `${c.id} level ${c.level} in ${lo}-${hi}`).toBe(true);
      if (isRare(c)) {
        expect([c.count, c.radius <= 4, c.respawn >= 240 && c.respawn <= 420, c.level], c.id).toEqual([1, true, true, hi]);
      } else {
        expect(c.count >= 3 && c.count <= 5, `${c.id} count ${c.count}`).toBe(true);
        expect(c.radius >= 2 && c.radius <= 8, `${c.id} radius ${c.radius}`).toBe(true);
        expect(c.respawn >= 45 && c.respawn <= 90, c.id).toBe(true);
      }
    }
  });

  it('stand in open cave: every spawn point in the zone, 2.4 m of headroom, out of pits and deep water', () => {
    const bad: string[] = [];
    for (const c of UNDER_CAMPS) {
      for (const [x, z] of disk(c.x, c.z, c.radius)) {
        const e = caveErrs(x, z, c.zone);
        if (e.length) { bad.push(`${c.id} at ${x.toFixed(1)},${z.toFixed(1)}: ${e.join(', ')}`); break; }
      }
    }
    expect(bad).toEqual([]);
  });

  it('keep clear of fires, folk, shafts, the root lift and the boss floors', () => {
    const bad: string[] = [];
    for (const c of UNDER_CAMPS) {
      for (const k of KEEP_POINTS) {
        const d = dist(c.x, c.z, k.x, k.z) - k.r;
        if (d < KEEP) bad.push(`${c.id}: ${k.what} ${d.toFixed(1)} m`);
        else if (d - c.radius < KEEP * 0.75) bad.push(`${c.id}: its edge is ${(d - c.radius).toFixed(1)} m from ${k.what}`);
      }
      for (const [x, z] of disk(c.x, c.z, c.radius)) {
        if (U.zoneAt(x, z) === 'coldhearth' && dist(x, z, ...HEARTH) < HEARTH_CLEAR) { bad.push(`${c.id}: inside the Cold Hearth’s middle`); break; }
        if (dist(x, z, ...THRONE) < THRONE_CLEAR) { bad.push(`${c.id}: at the King’s Hall throne`); break; }
      }
    }
    expect([...new Set(bad)]).toEqual([]);
  });

  it('keep their distance from each other, the elites and the courses', () => {
    const bad: string[] = [];
    for (let i = 0; i < UNDER_CAMPS.length; i++) for (let j = i + 1; j < UNDER_CAMPS.length; j++) {
      const a = UNDER_CAMPS[i], b = UNDER_CAMPS[j], d = dist(a.x, a.z, b.x, b.z);
      if (d < 20) bad.push(`${a.id}–${b.id} ${d.toFixed(1)} m`);
    }
    for (const c of UNDER_CAMPS) {
      for (const e of UNDER_ELITE_SPOTS) if (dist(c.x, c.z, e.x, e.z) < c.radius + 10) bad.push(`${c.id} on ${e.elite}`);
      for (const k of courseList) {
        if (dist(c.x, c.z, k.start[0], k.start[1]) < c.radius + 8) bad.push(`${c.id} on the ${k.id} start`);
        for (const g of k.gates) if (g.y < 3 && dist(c.x, c.z, g.x, g.z) < c.radius + 5) bad.push(`${c.id} on a ${k.id} gate`);
      }
      for (let i = 0; i < RAFT_RAIL.pts.length - 1; i++) {
        const [ax, , az] = RAFT_RAIL.pts[i], [bx, , bz] = RAFT_RAIL.pts[i + 1];
        for (let s = 0; s <= 1; s += 0.1) if (dist(c.x, c.z, ax + (bx - ax) * s, az + (bz - az) * s) < c.radius + 5) { bad.push(`${c.id} on the raft’s line`); break; }
      }
      for (const [vx, vz, vr] of UPDRAFT_VENTS) if (dist(c.x, c.z, vx, vz) < c.radius + vr + 6) bad.push(`${c.id} in a vent`);
    }
    expect([...new Set(bad)]).toEqual([]);
  });

  it('cover each hostile zone’s band, and give every under-hill kind its camps and a rare', () => {
    for (const zone of HOSTILE) {
      const zc = regular.filter((c) => c.zone === zone);
      const [lo, hi] = band(zone);
      const foes = zc.reduce((s, c) => s + c.count, 0);
      if (zone === 'coldhearth') { expect(zc.length, zone).toBeLessThanOrEqual(3); continue; }
      expect(zc.length, zone).toBeGreaterThanOrEqual(6);
      expect(foes >= 20 && foes <= 40, `${zone}: ${foes} foes`).toBe(true);
      for (let l = lo; l <= hi; l++) expect(zc.some((c) => c.level === l), `${zone} has camps at level ${l}`).toBe(true);
    }
    for (const [kind, def] of Object.entries(ENEMIES) as [EnemyId, (typeof ENEMIES)[EnemyId]][]) {
      if (!isUnderZone(def.zone)) { expect(UNDER_CAMPS.some((c) => c.kind === kind), `${kind} lives on the surface`).toBe(false); continue; }
      expect(regular.filter((c) => c.kind === kind && c.zone === def.zone).length, kind).toBeGreaterThanOrEqual(3);
      const r = rares.filter((c) => c.kind === kind).length;
      expect(r >= 1 && r <= 2, `${def.rare} (${kind}) has ${r} hideouts`).toBe(true);
    }
    expect(UNDER_CAMPS.some((c) => c.zone === 'market'), 'the Lantern Market is safe').toBe(false);
  });
});

// ------------------------------------------------------------------ elites
describe('under-hill elites', () => {
  it('place every under-hill roaming or gate elite once, in a fair spot; the bosses wait in their lairs', () => {
    const ids = UNDER_ELITE_SPOTS.map((e) => e.elite);
    expect(new Set(ids).size).toBe(ids.length);
    const inLair = lairElites();
    for (const [id, def] of Object.entries(ELITES) as [EliteId, (typeof ELITES)[EliteId]][]) {
      if (!isUnderZone(def.zone)) { expect(ids.includes(id), `${id} lives on the surface`).toBe(false); continue; }
      if (def.role === 'boss' || def.role === 'final') {
        expect(ids.includes(id), `${id} wakes in its lair, not from a spot`).toBe(false);
        expect(inLair.has(id), `${id} has a lair`).toBe(true);
        continue;
      }
      expect(ids.includes(id), `${id} (${def.zone}, ${def.role})`).toBe(true);
      const e = UNDER_ELITE_SPOTS.find((s) => s.elite === id)!;
      for (const [x, z] of disk(e.x, e.z, 3)) expect(caveErrs(x, z, def.zone), id).toEqual([]);
      expect([e.respawn, e.scripted ?? false], id).toEqual([600, false]);
      for (const k of KEEP_POINTS) expect(dist(e.x, e.z, k.x, k.z) - k.r, `${id} vs ${k.what}`).toBeGreaterThanOrEqual(KEEP);
    }
  });
});

// ------------------------------------------------------------------ chests and collectibles
describe('under-hill chests and collectibles', () => {
  const stems = BOUNCERS.filter((b) => !inPit(b.x, b.z));
  const all = [...UNDER_CHESTS.map((c) => ({ id: c.id, x: c.x, z: c.z })), ...UNDER_COLLECTIBLE_SPOTS];

  it('8–12 barrow chests, tucked into side rooms, clear of the toadstool stems', () => {
    expect(UNDER_CHESTS.length >= 8 && UNDER_CHESTS.length <= 12, `${UNDER_CHESTS.length} chests`).toBe(true);
    const ids = [...CHESTS, ...UNDER_CHESTS].map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    const bad: string[] = [];
    for (const c of UNDER_CHESTS) {
      const e = isUnderZone(c.zone) ? caveErrs(c.x, c.z, c.zone, { water: 0.15 }) : [`${c.zone} is on the surface`];
      if (c.zone === 'market') e.push('the market has no chests');
      if (!c.hint) e.push('no hint');
      for (const b of stems) if (dist(c.x, c.z, b.x, b.z) < 2.2) e.push(`inside a toadstool at ${b.x.toFixed(0)},${b.z.toFixed(0)}`);
      for (const k of KEEP_POINTS) if (dist(c.x, c.z, k.x, k.z) < 2.5 + k.r) e.push(`on ${k.what}`);
      if (e.length) bad.push(`${c.id}: ${e.join(', ')}`);
    }
    expect(bad).toEqual([]);
    for (const zone of HOSTILE) if (zone !== 'coldhearth') expect(UNDER_CHESTS.some((c) => c.zone === zone), `${zone} has a chest`).toBe(true);
  });

  it('collectibles are the under-hill share, and the totals match the roster', () => {
    const ids = [...COLLECTIBLE_SPOTS, ...UNDER_COLLECTIBLE_SPOTS].map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const kind of Object.keys(COLLECTIBLES) as (keyof typeof COLLECTIBLES)[]) {
      const n = COLLECTIBLE_SPOTS.filter((c) => c.kind === kind).length + UNDER_COLLECTIBLE_SPOTS.filter((c) => c.kind === kind).length;
      expect(n, `${kind}: surface + under`).toBe(COLLECTIBLES[kind].total);
    }
    const bad: string[] = [];
    for (const c of UNDER_COLLECTIBLE_SPOTS) {
      const zone = U.zoneAt(c.x, c.z);
      const e = zone ? caveErrs(c.x, c.z, zone, { water: c.kind === 'dewdrop' ? 9 : 0.15 }) : ['in solid rock'];
      if (c.kind === 'dewdrop') {
        const plain = c.lift >= 1 && c.lift <= 1.4;
        const reach = c.lift > 1.4 && /jump|glide|climb|swim/i.test(c.hint);
        if (!plain && !reach) e.push(`lift ${c.lift} needs a jump or glide in its hint`);
        if (H.floorAt(c.x, c.z) + c.lift > H.ceilAt(c.x, c.z) - 1) e.push('in the roof');
        if (depth(c.x, c.z) > 0.15 && depth(c.x, c.z) > c.lift - 1 && !/water|swim/i.test(c.hint)) e.push('under water');
      } else if (c.lift < 0 || c.lift > 1) e.push(`lift ${c.lift}`);
      if (!c.hint) e.push('no hint');
      if (e.length) bad.push(`${c.id}: ${e.join(', ')}`);
    }
    expect(bad).toEqual([]);
    // a fair spread: glowstones in every land below, songstones at the great places
    for (const zone of ['roothalls', 'drowned', 'glowworm', 'barrowroads', 'deep'] as UnderZone[]) {
      expect(UNDER_COLLECTIBLE_SPOTS.some((c) => c.kind === 'glowstone' && U.zoneAt(c.x, c.z) === zone), `${zone} glowstone`).toBe(true);
    }
    const great = (['root_fall', 'glowworm_sky', 'cold_hearth'] as PoiId[]).map((p) => UNDER_POI[p]!);
    for (const s of UNDER_COLLECTIBLE_SPOTS.filter((c) => c.kind === 'songstone')) {
      expect(Math.min(...great.map(([x, z]) => dist(s.x, s.z, x, z))), s.id).toBeLessThan(40);
    }
  });

  it('chests and collectibles are at least 12 m apart', () => {
    const bad: string[] = [];
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const d = dist(all[i].x, all[i].z, all[j].x, all[j].z);
      if (d < 12) bad.push(`${all[i].id}–${all[j].id} ${d.toFixed(1)} m`);
    }
    expect(bad).toEqual([]);
  });
});

// ------------------------------------------------------------------ courses
describe('under-hill courses', () => {
  const underIds = (Object.keys(COURSES) as CourseId[]).filter((c) => isUnderZone(COURSES[c].zone));

  it('lay out exactly the four under-hill courses, none of them on the surface list', () => {
    expect(underIds.sort()).toEqual(['rafts', 'swings', 'toadstool', 'updraft']);
    expect(Object.keys(courses).sort()).toEqual([...underIds].sort());
    for (const id of underIds) { expect(courses[id]!.id).toBe(id); expect(courses[id]!.under).toBe(true); expect(COURSES_AT[id]).toBeUndefined(); }
    expect(UPDRAFT_VENTS).toEqual(VENTS);
  });

  it('start on the cave floor in their zone, facing the first gate', () => {
    for (const c of courseList) {
      const [x, z, f] = c.start;
      expect(caveErrs(x, z, COURSES[c.id].zone, { water: 0.3 }), c.id).toEqual([]);
      let d = Math.atan2(c.gates[0].x - x, c.gates[0].z - z) - f;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      expect(Math.abs(d), `${c.id} faces its first gate`).toBeLessThan(0.3);
      expect(c.blurb.length, c.id).toBeGreaterThan(10);
      expect(c.limit, c.id).toBeGreaterThan(COURSES[c.id].medals[0]);
    }
  });

  it('every gate hangs in open cave, under the roof', () => {
    const bad: string[] = [];
    for (const c of courseList) c.gates.forEach((g, i) => {
      if (!H.caveOpen(g.x, g.z)) { bad.push(`${c.id} ${i}: in rock`); return; }
      const y = H.floorAt(g.x, g.z) + g.y;
      if (y < H.floorAt(g.x, g.z) - 0.01) bad.push(`${c.id} ${i}: under the floor`);
      if (y + Math.min(g.r, 3) > H.ceilAt(g.x, g.z) - 1) bad.push(`${c.id} ${i}: in the roof`);
      if (U.zoneAt(g.x, g.z) !== COURSES[c.id].zone) bad.push(`${c.id} ${i}: zone ${U.zoneAt(g.x, g.z)}`);
    });
    expect(bad).toEqual([]);
  });

  it('the Toadstool Drop starts at the lip and lands on every cap in turn', () => {
    const c = courses.toadstool!;
    expect(TOAD_CAPS.length).toBeGreaterThanOrEqual(6);
    expect(dist(c.start[0], c.start[1], -219, -89)).toBeLessThan(8);
    expect(inPit(c.start[0], c.start[1])).toBe(false);
    expect(Math.abs(H.floorAt(c.start[0], c.start[1]) - U.room('toad_top').floor)).toBeLessThan(2.5);
    TOAD_CAPS.forEach((cap, i) => {
      const g = c.gates[i];
      expect([g.x, g.z], `gate ${i} on cap ${i}`).toEqual([cap.x, cap.z]);
      expect(H.floorAt(g.x, g.z) + g.y - cap.y, `gate ${i} just over the cap`).toBeCloseTo(0.6, 5);
    });
    const last = c.gates[c.gates.length - 1];
    expect(last.y).toBeLessThan(4);
    for (let i = 1; i < c.gates.length; i++) {
      const a = c.gates[i - 1], b = c.gates[i], ya = H.floorAt(a.x, a.z) + a.y, yb = H.floorAt(b.x, b.z) + b.y;
      expect(yb, `gate ${i} is lower than the one before`).toBeLessThan(ya);
      expect(Math.hypot(b.x - a.x, yb - ya, b.z - a.z), `gate ${i} a bounce from the last`).toBeLessThan(16);
    }
    expect(TOAD_START).toEqual([c.start[0], c.start[1]]);
  });

  it('the Updraft Hall’s hoops ride the vents up and round', () => {
    const c = courses.updraft!;
    expect(c.kind).toBe('glide');
    expect(dist(c.start[0], c.start[1], 184, -96)).toBeLessThan(10);
    let last = -Infinity, rising = 0;
    c.gates.forEach((g, i) => {
      const v = UPDRAFT_VENTS.find(([x, z, r]) => dist(g.x, g.z, x, z) < r);
      expect(v, `hoop ${i} over a vent`).toBeDefined();
      expect(g.y, `hoop ${i} inside the warm air`).toBeLessThanOrEqual(v![3] - 2);
      if (g.y > last) rising++;
      last = g.y;
      if (i) expect(dist(c.gates[i - 1].x, c.gates[i - 1].z, g.x, g.z), `hoop ${i} spacing`).toBeGreaterThanOrEqual(12);
    });
    expect(rising, 'mostly climbing').toBeGreaterThanOrEqual(c.gates.length - 2);
    expect(new Set(c.gates.map((g) => `${g.x},${g.z}`)).size, 'goes round every vent').toBe(UPDRAFT_VENTS.length);
  });

  it('the Root Swings go root to root, east ledge to west', () => {
    const c = courses.swings!;
    const roots = SWINGS.filter((s) => s.id.startsWith('swing_'));
    expect(roots.length).toBe(5);
    expect(dist(c.start[0], c.start[1], 80, -131)).toBeLessThan(4);
    roots.forEach((s, i) => {
      const g = c.gates[i];
      expect([g.x, g.z]).toEqual([s.pivot[0], s.pivot[2]]);
      expect(H.floorAt(g.x, g.z) + g.y, `gate ${i} at the rest tip`).toBeCloseTo(s.pivot[1] - s.length - 1, 5);
    });
    const fin = c.gates[c.gates.length - 1];
    expect([fin.x, fin.z]).toEqual(SWING_FINISH);
    expect(dist(fin.x, fin.z, 46, -160)).toBeLessThan(4);
    expect(caveErrs(fin.x, fin.z, 'glowworm'), 'the west ledge').toEqual([]);
  });

  it('the Drowned Steps raft runs a ~260 m loop on the water through all three halls', () => {
    const c = courses.rafts!, r = RAFT_RAIL;
    expect(RAILS).toContain(r);
    expect(RAILS.filter((k) => k.id === r.id).length).toBe(1);
    expect([r.kind, r.speed, r.sway, c.rail]).toEqual(['raft', 7, 3, r.id]);
    const [nx, nz] = UNDER_NPCS.nettle;
    expect(dist(c.start[0], c.start[1], nx, nz), 'Nettle stands by the start post, on the dry bank').toBeLessThan(6);
    expect(dist(r.pts[0][0], r.pts[0][2], nx, nz), 'the raft is moored near Nettle').toBeLessThan(20);
    expect(dist(c.start[0], c.start[1], r.pts[0][0], r.pts[0][2]), 'the post by the raft').toBeLessThan(25);
    for (const k of RAILS) if (k !== r && k.pts[0]) expect(dist(c.start[0], c.start[1], k.pts[0][0], k.pts[0][2]), `${k.id} too near`).toBeGreaterThan(25);
    let len = 0;
    const halls = new Set<string>();
    const bad: string[] = [];
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, ay, az] = r.pts[i], [bx, , bz] = r.pts[i + 1], l = dist(ax, az, bx, bz);
      expect(ay).toBeCloseTo(DROWNED_WATER_Y - 0.08, 5);
      len += l;
      for (let s = 0; s < l; s += 1) {
        const x = ax + ((bx - ax) * s) / l, z = az + ((bz - az) * s) / l;
        if (U.zoneAt(x, z) !== 'drowned' || depth(x, z) < 0.5 || head(x, z) < 3) bad.push(`${x.toFixed(0)},${z.toFixed(0)}: depth ${depth(x, z).toFixed(2)} head ${head(x, z).toFixed(1)}`);
        if (inMill(x, z)) bad.push(`${x.toFixed(0)},${z.toFixed(0)}: through the mill’s quay, wheel or wall`);
        // the raft is ~2 m across: its line keeps a metre of water beside it past every stone
        for (const [sx, sz, sr] of MILL_STONES) if (dist(x, z, sx, sz) < sr + 1) bad.push(`${x.toFixed(0)},${z.toFixed(0)}: hits the millstone or stump at ${sx},${sz}`);
        const nx2 = -(bz - az) / l, nz2 = (bx - ax) / l;
        for (const o of [-2, 2]) if (!H.caveOpen(x + nx2 * o, z + nz2 * o)) bad.push(`${x.toFixed(0)},${z.toFixed(0)}: no room to steer`);
        for (const R of ROOMS) if (R.zone === 'drowned' && !R.pit && dist(x, z, R.x, R.z) < R.r * 0.8) halls.add(R.id);
      }
    }
    expect([...new Set(bad)]).toEqual([]);
    expect(len).toBeGreaterThan(240);
    expect(len).toBeLessThan(290);
    expect([...halls].sort()).toEqual(['drowned_steps', 'flooded_hall', 'sunken_mill']);
    const end = r.pts[r.pts.length - 1];
    expect(dist(end[0], end[2], r.pts[0][0], r.pts[0][2]), 'comes back round').toBeLessThan(45);
    c.gates.forEach((g, i) => {
      expect(g.y, `gate ${i} floats on the water`).toBeCloseTo(DROWNED_WATER_Y - H.floorAt(g.x, g.z), 5);
      let near = Infinity;
      for (const p of r.pts) near = Math.min(near, dist(g.x, g.z, p[0], p[2]));
      expect(near, `gate ${i} on the raft’s line`).toBeLessThan(1);
      if (i) { const d = dist(c.gates[i - 1].x, c.gates[i - 1].z, g.x, g.z); expect(d >= 12 && d <= 45, `gate ${i}: ${d.toFixed(1)} m`).toBe(true); }
    });
    expect(caveErrs(RAFT_START[0], RAFT_START[1], 'drowned', { water: 0.3 }), 'the post stands on the bank').toEqual([]);
  });
});

// ------------------------------------------------------------------ the main quest, step by step
/** The game's own source (src/game, tests left out), one string per file. */
const SOURCES = import.meta.glob<string>(['../**/*.ts', '!../**/*.test.ts'], { query: '?raw', import: 'default', eager: true });
const gameSources = (): string[] => Object.values(SOURCES);

/** Bosses that wake in a lair (trials.ts `add('<elite>', …)` or anyone's `addLair('<elite>', …)`), with what their fall raises. */
function lairs(): { elite: string; dungeon?: string; flag?: string }[] {
  const out: { elite: string; dungeon?: string; flag?: string }[] = [];
  for (const src of gameSources()) for (const line of src.split('\n')) {
    const m = /\b(?:add|addLair)\('(\w+)'/.exec(line);
    if (!m || !(m[1] in ELITES)) continue;
    const dungeon = /dungeon: '(\w+)'/.exec(line)?.[1] ?? /, '(\w+)'\);?\s*$/.exec(line)?.[1];
    out.push({ elite: m[1], dungeon, flag: /flag: '(\w+)'/.exec(line)?.[1] });
  }
  return out;
}
const lairElites = (): Set<string> => new Set(lairs().map((l) => l.elite));

/** Which flags (and dungeon clears, as `dungeon:<id>`) something in the game raises today, found in the game's own source. */
function flagEmitters(): Set<string> {
  const out = new Set<string>();
  for (const src of gameSources()) {
    for (const m of src.matchAll(/'flagSet',\s*\{\s*flag:\s*'(\w+)'/g)) out.add(m[1]);
    for (const m of src.matchAll(/'dungeonCleared',\s*\{\s*dungeon:\s*'(\w+)'/g)) out.add(`dungeon:${m[1]}`);
  }
  for (const l of lairs()) { if (l.flag) out.add(l.flag); if (l.dungeon) out.add(`dungeon:${l.dungeon}`); }
  return out;
}

/**
 * Main-quest objectives nothing in the game can satisfy yet, and what the
 * lead has to build for each. Keyed `quest#step:type:what`.
 */
const LEAD_TODO: Record<string, string> = {
  'main_unfinished_giant#3:dungeon:giant': 'the Foreman’s lair in the Giant’s head (trials.addLair(\'foreman\', …, \'giant\')) so his fall clears the giant dungeon',
};

describe('main quest: level 1 to Old Hush', () => {
  const main = QUESTS.filter((q) => q.kind === 'main');
  const flags = flagEmitters();
  const npcs = new Set<string>([...Object.keys(HOLLOW_NPCS), ...Object.keys(FIELD_NPCS), ...Object.keys(UNDER_NPCS)]);
  const allCamps = [...CAMPS, ...UNDER_CAMPS];
  const allElites = [...ELITE_SPOTS, ...UNDER_ELITE_SPOTS];
  const inLair = lairElites();
  const foesOf = (kind: EnemyId, zone?: ZoneId) => allCamps.filter((c) => !isRare(c) && c.kind === kind && (!zone || c.zone === zone)).reduce((s, c) => s + c.count, 0);

  /** Items the chain has handed you by the time it asks for them (quest rewards and start items). */
  const given = new Set<string>();
  const keyOf = (qid: string, si: number, o: ObjectiveDef): string => {
    switch (o.type) {
      case 'kill': return `${qid}#${si}:kill:${o.elite ?? o.enemy ?? 'any'}`;
      case 'light': return `${qid}#${si}:light:${(o.fires ?? [])[0] ?? o.zone ?? 'any'}`;
      case 'talk': return `${qid}#${si}:talk:${o.npc}`;
      case 'reach': return `${qid}#${si}:reach:${o.poi}`;
      case 'flag': return `${qid}#${si}:flag:${o.flag}`;
      case 'collect': return `${qid}#${si}:collect:${o.item}`;
      case 'course': return `${qid}#${si}:course:${o.course ?? 'any'}`;
      case 'dungeon': return `${qid}#${si}:dungeon:${o.dungeon}`;
      case 'arena': return `${qid}#${si}:arena:${o.ring}`;
      case 'level': return `${qid}#${si}:level:${o.level}`;
    }
  };

  /** What is missing for one objective, or null when the game can do it today. */
  function missing(qid: string, si: number, o: ObjectiveDef): string | null {
    switch (o.type) {
      case 'kill':
        if (o.elite) {
          const spot = allElites.find((e) => e.elite === o.elite);
          if (inLair.has(o.elite)) return null; // trials.ts wakes it when you walk into its lair
          if (!spot) return `${o.elite} is not placed`;
          if (spot.scripted) return `${o.elite} is scripted and no lair wakes it`;
          return null;
        }
        if (o.enemy) {
          const n = foesOf(o.enemy, o.zone);
          return n >= 2 * o.count ? null : `${n} ${o.enemy}${o.zone ? ` in ${o.zone}` : ''}, need ${2 * o.count}`;
        }
        return allCamps.length ? null : 'no camps';
      case 'light':
        for (const f of o.fires ?? []) {
          const at = FIRE_XZ[f] ?? UNDER_FIRE_XZ[f] ?? giantFireXZ(f);
          if (!at) return `fire ${f} is not placed`;
          // an under-hill fire stands in open cave in its zone (the mill hearth on its quay counts)
          if (UNDER_FIRE_XZ[f] && !(H.caveOpen(at[0], at[1]) && U.zoneAt(at[0], at[1]) === FIRES[f].zone)) return `fire ${f} is not in open ${FIRES[f].zone} cave`;
        }
        return null;
      case 'talk':
        if (!npcs.has(o.npc)) return `${o.npc} is not standing anywhere`;
        if (o.deliver && !given.has(o.deliver.item)) return `nothing gives ${o.deliver.item} first`;
        if (NPCS[o.npc].zone !== 'hollow' && isUnderZone(NPCS[o.npc].zone)) {
          const [x, z] = UNDER_NPCS[o.npc]!;
          const e = caveErrs(x, z, NPCS[o.npc].zone, { water: 1.5 });
          if (e.length) return `${o.npc}: ${e.join(', ')}`;
        }
        return null;
      case 'reach': {
        if (POI_AT[o.poi]) return null;
        const u = UNDER_POI[o.poi];
        if (!u) return `POI ${o.poi} has no trigger`;
        if (o.poi === 'long_stair') return null; // the top step, up in the Hollow's well-house
        return H.caveOpen(u[0], u[1]) && U.zoneAt(u[0], u[1]) === POIS[o.poi].zone ? null : `POI ${o.poi} is not in open ${POIS[o.poi].zone} cave`;
      }
      case 'flag':
        return flags.has(o.flag) ? null : `nothing raises ${o.flag}`;
      case 'collect': {
        if (given.has(o.item)) return null;
        const droppers = (Object.keys(ENEMIES) as EnemyId[]).filter((k) => (ENEMIES[k].drops as readonly string[]).includes(o.item));
        const n = droppers.reduce((s, k) => s + foesOf(k), 0);
        return n >= 2 * o.count ? null : `only ${n} foes drop ${o.item}`;
      }
      case 'course':
        if (!o.course) return null;
        return COURSES_AT[o.course] || courses[o.course] ? null : `course ${o.course} is not laid out`;
      case 'dungeon':
        return flags.has(`dungeon:${o.dungeon}`) ? null : `nothing clears the ${o.dungeon} dungeon`;
      default:
        return null;
    }
  }

  // walk the chain in order, so items given early are in hand later
  const results: { key: string; quest: string; step: number; problem: string | null }[] = [];
  for (const q of main) {
    for (const it of q.startItems ?? []) given.add(it.item);
    q.steps.forEach((s, si) => { for (const o of s.objectives) results.push({ key: keyOf(q.id, si, o), quest: q.id, step: si, problem: missing(q.id, si, o) }); });
    for (const it of q.rewards.items ?? []) given.add(it.item);
  }

  it('the chain is whole: thirteen quests, each requiring the one before', () => {
    expect(main.length).toBe(13);
    for (let i = 1; i < main.length; i++) expect(main[i].requires, main[i].id).toContain(main[i - 1].id);
    for (const id of ['wrens_letter', 'last_ember']) expect(QUEST_ITEMS[id], id).toBeDefined();
  });

  it('every kill, reach, light, talk, flag and collect resolves to something in the game', () => {
    const bad = results.filter((r) => r.problem && !LEAD_TODO[r.key]).map((r) => `${r.key}: ${r.problem}`);
    expect(bad).toEqual([]);
    expect(results.length).toBeGreaterThan(40);
  });

  it('every todo names a real main-quest objective (drop it once built)', () => {
    for (const key of Object.keys(LEAD_TODO)) {
      const r = results.find((k) => k.key === key);
      expect(r, `${key} is not a main-quest objective`).toBeDefined();
    }
  });

  for (const [key, what] of Object.entries(LEAD_TODO)) it.todo(`${key}: needs ${what}`);
});
