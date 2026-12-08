// The solids the game's systems place after the world is built (game.ts create, after the stamp): the giant
// thistles on the hilltops (travel.ts), the course start posts (courses.ts), the bar across the Long Stair's
// door (stairbar.ts) and the Thornring's hedge while a ring is fought (trials.ts). Each system builds its
// own from here, and so do the tests' worlds (snagwalk.ts), so a test stands in the world the browser has.
// Pure: no Three, no Rapier.
import type { Collider } from '../art/kit';
import { segDist, TAU } from '../core/math';
import type { Heights } from '../world/heights';
import { P, ROADS, zoneAt } from '../world/layout';
import { TOAD_CAPS } from '../world/undergrowth';
import { COURSES_AT, POI_AT, type CourseDef } from './data/population';
import { underCourses, type UnderCourseDef } from './data/underpop';

type BoxCollider = Extract<Collider, { type: 'box' }>;
type CylCollider = Extract<Collider, { type: 'cyl' }>;

/** The bar across the Long Stair's door while it is barred (stairbar.ts): the door's ground is `ground`. */
export function stairBarBox(door: { x: number; z: number; half: number }, ground: number): BoxCollider {
  return { type: 'box', x: door.x - 0.1, y: ground + 1.4, z: door.z, hx: 0.15, hy: 1.7, hz: door.half + 0.15, ry: 0 };
}

/** The Thornring's three rings: the radius of each fight. */
export const RING_R = [11, 18.5, 26.5];

/** The hedge that walls in ring `n` (1 to 3) while its fight lasts (trials.ts startRing). */
export function hedgeBoxes(H: Heights, n: number): BoxCollider[] {
  const R = RING_R[n - 1], [cx, cz] = P.thornring, out: BoxCollider[] = [];
  const seg = Math.ceil((Math.PI * 2 * (R + 1.6)) / 2.6);
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2, x = cx + Math.cos(a) * (R + 1.6), z = cz + Math.sin(a) * (R + 1.6);
    out.push({ type: 'box', x, y: H.h(x, z) + 2.4, z, hx: 0.5, hy: 3.4, hz: 1.5, ry: -a });
  }
  return out;
}

/** Where the giant thistles grow (travel.ts): hilltops higher than everything 40 m round, and two set ones. */
export function thistleSpots(H: Heights, waterAt: (x: number, z: number) => number): { x: number; z: number }[] {
  const found: { x: number; z: number; p: number }[] = [];
  for (let x = -230; x <= 230; x += 10) for (let z = -230; z <= 230; z += 10) {
    const h = H.h(x, z);
    if (h < waterAt(x, z) + 1 || zoneAt(x, z) === 'hollow') continue;
    let ring = 0, top = true;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; const r1 = H.h(x + Math.cos(a) * 14, z + Math.sin(a) * 14), r2 = H.h(x + Math.cos(a) * 40, z + Math.sin(a) * 40); if (r1 > h + 0.3) top = false; ring += r2; }
    // (and off the roads: a stalk standing in one stopped a walker on it, src/game/snags.test.ts)
    if (top && !onRoad(x, z, 1.5)) found.push({ x, z, p: h - ring / 8 });
  }
  found.sort((a, b) => b.p - a.p);
  const keep: { x: number; z: number }[] = [{ x: -148, z: -177 }, { x: -66, z: -110 }];
  const far = (c: { x: number; z: number }, d: number) => keep.every((k) => Math.hypot(k.x - c.x, k.z - c.z) > d);
  // one within a short walk of the Hollow, for the first lesson: on Thistle Hill, where Thistledown and Tusk points
  const hill = POI_AT.thistle_hill;
  const near = hill ? { x: hill[0], z: hill[1] } : found.find((c) => Math.hypot(c.x, c.z) < 135 && Math.hypot(c.x, c.z) > 45);
  if (near) keep.push(near);
  for (const c of found) { if (keep.length >= 20) break; if (c.p > 4 && far(c, 62)) keep.push(c); }
  return keep;
}

/** How far (x, z) is outside the nearest road's edge, m (below 0: on it). A road's `w` is its half-width (the snag audit walks its edges at w - 0.5). */
function roadGap(x: number, z: number): number {
  let gap = Infinity;
  for (const r of ROADS) for (let i = 0; i + 1 < r.pts.length; i++) {
    const [a, b] = [r.pts[i], r.pts[i + 1]];
    gap = Math.min(gap, segDist(x, z, a[0], a[1], b[0], b[1])[0] - r.w);
  }
  return gap;
}
const onRoad = (x: number, z: number, margin: number) => roadGap(x, z) < margin;

/** A giant thistle's stalk, standing at (x, y, z). */
export function thistleStalk(x: number, y: number, z: number): CylCollider {
  return { type: 'cyl', x, y: y + 1, z, r: 0.16, hh: 1 };
}

/** A course's start post: a step to the right of the mark, or the left where the right is a road (courses.ts build). `at` is the ground it stands on. */
export function startPost(def: CourseDef | UnderCourseDef, at: (x: number, z: number) => number): { x: number; y: number; z: number; collider: CylCollider } {
  const sx = def.start[0], sz = def.start[1], facing = def.start[2];
  const fx = Math.sin(facing), fz = Math.cos(facing);
  // (a step to the left instead where the right is a road and the left is less so; the Drift's post stood in the
  // ridge trail)
  const right = roadGap(sx - fz * 1.6, sz + fx * 1.6), left = roadGap(sx + fz * 1.6, sz - fx * 1.6);
  const side = right < 0.3 && left > right ? -1 : 1;
  // (and a mark in the middle of a road has its post out at the road's edge, never in the way)
  let out = 1.6;
  if (roadGap(sx - fz * 1.6 * side, sz + fx * 1.6 * side) < 0.3) {
    while (out < 6 && roadGap(sx - fz * out * side, sz + fx * out * side) < 0.3) out += 0.2;
    if (out >= 6) out = 1.6;
  }
  const px = sx - fz * out * side, pz = sz + fx * out * side, py = at(px, pz);
  return { x: px, y: py, z: pz, collider: { type: 'cyl', x: px, y: py + 1.2, z: pz, r: 0.1, hh: 1.2 } };
}

/** Where a course's fade sets the hero down (courses.ts): on the mark, 5 cm up; settled onto open ground there. */
export function courseStart(def: CourseDef | UnderCourseDef, at: (x: number, z: number) => number): { x: number; y: number; z: number } {
  return { x: def.start[0], y: at(def.start[0], def.start[1]) + 0.05, z: def.start[1] };
}

/** Every course the zone builds, with the ground its marks stand on (courses.ts): the surface ones, then the deep ones. */
export function allCourses(H: Heights): { id: string; def: CourseDef | UnderCourseDef; at: (x: number, z: number) => number }[] {
  const out: { id: string; def: CourseDef | UnderCourseDef; at: (x: number, z: number) => number }[] = [];
  const land = (x: number, z: number) => H.h(x, z), floor = (x: number, z: number) => H.floorAt(x, z);
  for (const [id, def] of Object.entries(COURSES_AT)) if (def) out.push({ id, def, at: land });
  const deep = underCourses(TOAD_CAPS, floor);
  for (const [id, def] of Object.entries(deep)) if (def && !out.some((c) => c.id === id)) out.push({ id, def, at: floor });
  return out;
}
