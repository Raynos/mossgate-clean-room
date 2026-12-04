// Ways round on the land: a goal the straight line to which runs into something you cannot pass points first at
// the place where the way round starts. (Under the hills the doorways do this: underway.ts.)
//
// The Millrace flag (134, 56) stands east of the race, below the mill. From the Ford, and from anywhere on the
// Ford path's side of the stream, the line to it runs up the bank into the mill's round wall; the way that works
// is the Ford path to its bend and down to the sluice, and over the plank walk. So on that side the arrow points
// at the walk's near end, and once you are on the walk (or at its end) at the flag itself. Sedge Tor is climbed by
// its path, and the arrow leads up the path (below).
import { segDist } from '../core/math';
import { MILLPOND_Y, P, QUARRY_FLOOR_Y, QUARRY_RAMP, ROADS, STREAM, surfaceHeight, TOR_PATH, type V2 } from '../world/layout';
import { giantToWorld, worldToGiant } from '../world/giant';
import { YARD_R } from '../world/hollow';
import { buildGraph, type Graph } from './life/paths';

type XZ = { x: number; z: number };

/** The Millrace flag, and the near (west) end of the sluice's plank walk with the walk's line. */
export const MILL_FLAG: [number, number] = [134, 56];
export const SLUICE_NEAR: [number, number] = [112.6, 53.2];
const SLUICE_FAR_X = 130.5;

/** Which side of the stream (from the mill pond down to the ford) a point is on: > 0 the Ford path's side. */
export function fordSide(x: number, z: number): number {
  let best = 1e9, side = 0;
  for (let i = 0; i < 4; i++) {
    const [ax, az] = STREAM[i], [bx, bz] = STREAM[i + 1];
    const [d] = segDist(x, z, ax, az, bx, bz);
    if (d < best) { best = d; side = (bx - ax) * (z - az) - (bz - az) * (x - ax); }
  }
  return side;
}

/** Marks on the minimap and the big map where a way round starts: the end of the sluice walk you can get onto. */
export const WAYMARKS: readonly { name: string; dot: { x: number; z: number; kind: 'poi' } }[] = [
  { name: 'Sluice walk', dot: { x: SLUICE_NEAR[0], z: SLUICE_NEAR[1], kind: 'poi' } },
];

/** The plank walk's top (dressing-meadow.ts lays it 1.15 m over the mill pond). */
const SLUICE_TOP = MILLPOND_Y + 1.15;

/** Where a point at (x, z) falls along a polyline: how far along it, and how far off it. */
export function project(pts: readonly (readonly number[])[], x: number, z: number): { s: number; off: number } {
  let s = 0, best = 1e9, at = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az);
    const [d, t] = segDist(x, z, ax, az, bx, bz);
    if (d < best) { best = d; at = s + t * L; }
    s += L;
  }
  return { s: at, off: best };
}
/** The point `s` metres along a polyline (clamped to its ends). */
export function along(pts: readonly (readonly number[])[], s: number): [number, number] {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az);
    if (s <= L || i === pts.length - 2) { const t = Math.max(0, Math.min(1, s / L)); return [ax + (bx - ax) * t, az + (bz - az) * t]; }
    s -= L;
  }
  return [pts[0][0], pts[0][1]];
}
/** A thumb's lead along a path: the arrow points this far ahead of where you are on it, so it bends with it. */
const LEAD = 7;
const onLand = (x: number, z: number) => ({ x, y: surfaceHeight(x, z), z });

// The Ford path, to its bend by the fingerpost: below the bend a straight line to the sluice walk cuts up the
// bank inside the bend, so there the arrow leads along the path and round the bend first.
const FORD_PATH = ROADS.find((r) => r.pts[0][0] === 81 && r.pts[0][1] === 116)!.pts;
const FORD_BEND = project(FORD_PATH, 115.5, 69.5).s;

// Sedge Tor: its beacon stands on a top whose west and north faces are 60 degrees. The Tor path climbs it from the
// causeway's end round the south-west foot and across the south face; anywhere round the tor the arrow leads onto
// the path and up it, and only on the top at the beacon itself.
const TOR_TOP: [number, number] = [P.sedge_tor[0], P.sedge_tor[1]];
const TOR_PATH_LEN = project(TOR_PATH.pts, ...(TOR_PATH.pts.at(-1) as [number, number])).s;

// Goals got to by road and only by road: round them the arrow leads along the roads (the same graph the other
// adventurers walk, life/paths.ts) from the road nearest you to the road nearest the goal, `LEAD` ahead, and off the
// road back onto it, no further along than `gate`: past it the last stretch of `road` runs between a cliff and a
// drop, and a hero below its edge is sent back down to the gate to get onto it.
// The High Pass brazier, the Bellwether and the pass itself stand at the top of the north road: a straight line
// from below leaves the road for the slope east of it, where a playtester was held at (21.6, -186), under the
// road's edge (docs/PLAYTHROUGH-R1.md, problem 46).
const NORTH_ROAD = ROADS.find((r) => r.pts[1][0] === 0 && r.pts[1][1] === -34)!.pts;
// The High Beacon stands at the far end of the ridge trail, on the roof of the zone: the straight line from the Hollow
// end of the trail runs up the High Pass slopes, where a hero by thumb was held at (-8, -134) within 30 m.
const RIDGE_TRAIL = ROADS.find((r) => r.pts[0][0] === 16 && r.pts[0][1] === -128)!.pts;
export const BY_ROAD: readonly { name: string; at: [number, number]; r: number; gate: [number, number]; road: readonly V2[]; last?: number }[] = [
  { name: 'the High Pass', at: [16, -176], r: 25, gate: [15.2, -150], road: NORTH_ROAD },
  // (the trail's last leg runs along the top of a bank: straight at the beacon from 12 m out left it for the bank's
  // face, 4 m down, so the arrow keeps to the trail to its end on the beacon's flat)
  { name: 'the High Beacon', at: [-206, -201], r: 16, gate: [-184, -192], road: RIDGE_TRAIL, last: 3 },
];
// Hairpins where the arrow swings for the new leg early, `lead` metres out, so a rider turns inside the bench. Down
// the ridge trail onto the north road at (16, -128) the way turns back on itself by 137 degrees: with the plain lead a
// boar ran wide off the outside, 4.6 m down the slope east of the junction, on every ride; from 26 m out it cuts
// across the gentle slope inside the turn and never drops under the road. (On foot it is the same, a little wider.)
export const EASED_BENDS: readonly { at: [number, number]; lead: number }[] = [{ at: [16, -128], lead: 26 }];
/** The lead along a road route from `s`: LEAD, or longer with an eased hairpin ahead within its own lead. */
function leadOn(pts: readonly V2[], s: number): number {
  for (const b of EASED_BENDS) {
    const q = project(pts, b.at[0], b.at[1]);
    if (q.off > 1.5 || q.s <= s || q.s - s >= b.lead) continue;
    // (only where this route turns back there: up the north road past the trail's foot is a plain bend)
    const a0 = along(pts, q.s - 4), a1 = along(pts, q.s), a2 = along(pts, q.s + 4);
    const ux = a1[0] - a0[0], uz = a1[1] - a0[1], vx = a2[0] - a1[0], vz = a2[1] - a1[1];
    if (ux * vx + uz * vz < 0) return b.lead;
  }
  return LEAD;
}
let GRAPH: Graph | null = null;
const routes = new Map<string, { pts: [number, number][]; len: number; gate: number }>();
/** The roads' way from the node nearest `from` to the node nearest the goal, as a polyline. */
function roadRoute(from: XZ, to: XZ, gate: [number, number]) {
  const g = (GRAPH ??= buildGraph());
  const a = g.nearest(from.x, from.z), b = g.nearest(to.x, to.z), key = `${a}.${b}`;
  let r = routes.get(key);
  if (!r) {
    const pts = g.route(a, b).map((i) => [g.nodes[i].x, g.nodes[i].z] as [number, number]);
    const len = pts.length > 1 ? project(pts, ...pts[pts.length - 1]).s : 0;
    const gp = project(pts, gate[0], gate[1]);
    r = { pts, len, gate: gp.off < 3 ? gp.s : len };
    routes.set(key, r);
  }
  return r;
}
/** The point to lead a hero at `from` to, by road, for a goal at `to`; null where the goal itself will do. */
export function roadVia(from: XZ & { y?: number }, to: XZ): { x: number; y: number; z: number } | null {
  const goal = BY_ROAD.find((b) => Math.hypot(to.x - b.at[0], to.z - b.at[1]) < b.r);
  if (!goal) return null;
  // under the edge of the road's last stretch: back to the gate
  const q = project(goal.road, from.x, from.z), [rx, rz] = along(goal.road, q.s);
  const under = from.y !== undefined && q.off > 3 && from.y < surfaceHeight(rx, rz) - 2;
  const stretch = Math.hypot(goal.gate[0] - goal.at[0], goal.gate[1] - goal.at[1]) + 6;
  if (under && Math.hypot(from.x - goal.at[0], from.z - goal.at[1]) < stretch) return onLand(goal.gate[0], goal.gate[1]);
  const r = roadRoute(from, to, goal.gate);
  if (r.pts.length < 2) return null;
  const p = project(r.pts, from.x, from.z);
  // far from any road, or the last stretch: the goal
  if (p.off > 60 || r.len - p.s < (goal.last ?? 12)) return null;
  // on the road: along it; off it: onto it, short of the gate
  const s = p.off <= 4 ? Math.min(r.len, p.s + leadOn(r.pts, p.s)) : Math.min(r.gate, p.s + 2);
  const [x, z] = along(r.pts, s);
  return onLand(x, z);
}

// The quarry pit: a floor 60 m down inside sheer walls, and the way up on foot is the ramp road, whose foot is at the
// floor's east corner (207, -139), round the Giant's feet from most of the floor. A playtester on the floor at
// (116, -112) found no way up (docs/PLAYTHROUGH-R1.md, problem 37): from the floor the arrow for anything outside
// the pit leads along the floor to the ramp's foot and up the ramp, and from its top at the goal.
/** How far out of the pit's square a point is: under 1 inside it (the carve in layout.ts's landHeight). */
export function pitD(x: number, z: number): number {
  const dx = x - P.quarry_floor[0], dz = z - P.quarry_floor[1];
  return Math.max(Math.abs(dx * 0.86 + dz * 0.5) / 50, Math.abs(-dx * 0.5 + dz * 0.86) / 40);
}
/**
 * The way across the floor to the ramp's foot: down the west side, past the toes of the Giant's boots and on east,
 * then round the stair tower's north end, under its plank deck, and south down the strip between its east face
 * and the ramp's fence to the foot. (The tower's stone flights are solid, giantKit.ts flight: the way used to run
 * straight through them, lead's queue 4.) In the Giant's frame: (-21.3, 74.2), (-19.5, 56), (-17, 38), (-11, 29.5),
 * (-7, 21), (23, 21), (30, 20.5), (36, 20.5), (41.1, 20), (41.1, 13), (41, 9.3), the foot (43.8, 7.3).
 */
export const PIT_FLOOR_WAY: readonly V2[] = [
  [118, -113], [128.6, -127.9], [139.8, -142.2], [149.2, -146.6], [156.9, -151.9], [182.9, -136.9], [189.2, -133.8],
  [194.4, -130.8], [199.1, -128.7], [202.6, -134.8], [204.4, -138], [207.8, -138.4],
];
const PIT_FLOOR_LEN = project(PIT_FLOOR_WAY, 207.8, -138.4).s;
// the floor way's point at the tower's north-west corner, how far along the way it is, and in the Giant's frame the
// tower's west face and the north end of its stone flights (the plank deck over that end is 17 m up and walked under)
const PIT_TOWER_NW = 6, PIT_NW_S = project(PIT_FLOOR_WAY, ...PIT_FLOOR_WAY[PIT_TOWER_NW]).s, TOWER_X = 31.2, TOWER_N = 19.5;
// (the ramp's points run from its top at the rim down to its foot)
const RAMP = QUARRY_RAMP.pts, RAMP_LEN = project(RAMP, ...(RAMP[RAMP.length - 1] as [number, number])).s;
/** A bench road's own height `s` metres along it (layout.ts lays it to its `ys`). */
export function benchY(road: { pts: readonly V2[]; ys?: number[] }, s: number): number {
  const P = road.pts, ys = road.ys!;
  for (let i = 0; i < P.length - 1; i++) {
    const L = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
    if (s <= L || i === P.length - 2) return ys[i] + (ys[i + 1] - ys[i]) * Math.max(0, Math.min(1, s / L));
    s -= L;
  }
  return ys[0];
}
/** How far along a bench road that climbs all the way it first reaches height `y`. */
function benchAt(road: { pts: readonly V2[]; ys?: number[] }, y: number): number {
  const P = road.pts, ys = road.ys!;
  let s = 0;
  for (let i = 0; i < P.length - 1; i++) {
    const L = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
    if (ys[i + 1] >= y) return s + L * Math.max(0, Math.min(1, (y - ys[i]) / (ys[i + 1] - ys[i] || 1)));
    s += L;
  }
  return s;
}
/** The point to lead a hero at `from` to, out of the pit, for a goal at `to`; null where the goal itself will do. */
export function pitVia(from: XZ & { y?: number }, to: XZ): { x: number; y: number; z: number } | null {
  if (from.y === undefined || pitD(to.x, to.z) < 1 || pitD(from.x, from.z) > 1.1) return null;
  // on the ramp: up it, until near its top
  const r = project(RAMP, from.x, from.z);
  if (r.off < 3.5 && Math.abs(from.y - benchY(QUARRY_RAMP, r.s)) < 3) {
    if (r.s < 10) return null;
    const [x, z] = offTower(from, ...roundTower(from, ...along(RAMP, Math.max(0, r.s - LEAD))));
    return onLand(x, z);
  }
  // on the floor: along the floor way, and past its end onto the ramp
  // (the floor rises a few metres up the foot of its walls where the carve eases out: the start of problem 37 is 7 m up)
  if (from.y > QUARRY_FLOOR_Y + 20 || pitD(from.x, from.z) > 1) return null;
  // (beside the stair tower's west face only the way up to its north-west corner is near you, not the strip behind it,
  // and the arrow goes no further than that corner, so it never points through the tower)
  const [lx, , lz] = worldToGiant(from.x, 0, from.z), west = lx < TOWER_X && lz < TOWER_N;
  const p = project(west ? PIT_FLOOR_WAY.slice(0, PIT_TOWER_NW + 1) : PIT_FLOOR_WAY, from.x, from.z);
  let s = west ? Math.min(PIT_NW_S, p.s + (p.off > 5 ? 4 : LEAD)) : p.s + (p.off > 5 ? 4 : LEAD);
  const at = (s: number) => (s <= PIT_FLOOR_LEN ? along(PIT_FLOOR_WAY, s) : along(RAMP, RAMP_LEN - (s - PIT_FLOOR_LEN)));
  // and never ahead round a corner of the tower: off the way's line by its north-east corner, (196.1, -132.6), the lead
  // 7 m on cut across the tower's corner to (200.5, -131.1), and a hero on a phone pushed into its stones under a Geode
  // Cobble's blows till he died; so no further on than the line from you clears the tower, and round it where none does
  const pad = towerPad(from.x, from.z);
  while (s > p.s + 0.5 && crossesTower(from.x, from.z, ...at(s), pad)) s -= 0.5;
  const [x, z] = offTower(from, ...roundTower(from, ...at(s), pad));
  return onLand(x, z);
}

// Into the pit: for a goal on its floor, a hero above it went straight off the rim. From Flint at the ramp's top the
// quarry floor's fire was a 40 m drop, and the Giant's boots from the quarry road 52 m; from the High Beacon the
// quarry beacon was 89 m. Now the arrow leads to the ramp's top, down the ramp, and on the floor along the floor
// way while the straight line to the goal would cross the stair tower.
const DOWN: readonly V2[] = [...RAMP, ...[...PIT_FLOOR_WAY].reverse().slice(1)];
const DOWN_LEN = RAMP_LEN + PIT_FLOOR_LEN;
const DOWN_WEST: readonly V2[] = PIT_FLOOR_WAY.slice(0, PIT_TOWER_NW + 1).reverse();
/** the stair tower's footprint in the Giant's frame (its flights are solid), with `pad` round it */
function crossesTower(ax: number, az: number, bx: number, bz: number, pad = 0.5): boolean {
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5);
  for (let i = 0; i <= n; i++) {
    const [lx, , lz] = worldToGiant(ax + ((bx - ax) * i) / n, 0, az + ((bz - az) * i) / n);
    if (lx > TOWER_X - pad && lx < 40.5 + pad && lz > 3.2 - pad && lz < 18.6 + pad) return true;
  }
  return false;
}
/** How much of a 0.8 m margin round the stair tower a hero at (x, z) has (the strip east of it is under 2 m wide). */
function towerPad(x: number, z: number): number {
  let pad = 0.8;
  while (pad > 0.05 && crossesTower(x, z, x, z, pad)) pad -= 0.1;
  return Math.max(0, pad);
}
/** The aim (x, z) for a hero at `from`, or where the line to it would cross the stair tower, the corner of the tower
 * that makes the shorter walk round it: in its lee, south of it at (202.8, -146), the lead up the ramp's foot ran into
 * the base of its south flight, and the hero stood there for good. */
function roundTower(from: XZ, x: number, z: number, pad = towerPad(from.x, from.z)): [number, number] {
  if (crossesTower(from.x, from.z, from.x, from.z, 0) || !crossesTower(from.x, from.z, x, z, Math.min(pad, 0.4))) return [x, z];
  let best: [number, number] = [x, z], bd = Infinity;
  for (const [cx, cz] of [[TOWER_X - 1.2, 3.2 - 1.2], [41.7, 3.2 - 1.2], [41.7, 18.6 + 1.2], [TOWER_X - 1.2, 18.6 + 1.2]]) {
    const [wx, , wz] = giantToWorld(cx, 0, cz);
    if (Math.hypot(wx - from.x, wz - from.z) < 1.5 || crossesTower(from.x, from.z, wx, wz, Math.min(pad, 0.4))) continue;
    const d = Math.hypot(wx - from.x, wz - from.z) + Math.hypot(x - wx, z - wz);
    if (d < bd) { bd = d; best = [wx, wz]; }
  }
  return best;
}
/** The aim (x, z) for a hero at `from`, or where one more pace toward it would brush the stair tower's stones, a point a
 * few paces on along the tower's face and a little out from it: knocked against the stones in a fight the lead ran on
 * along them at a hand's width, and a thumb on the arrow ground the hero's shoulder down the wall. */
function offTower(from: XZ, x: number, z: number): [number, number] {
  const near = (lx: number, lz: number): [number, number] => [Math.max(TOWER_X, Math.min(40.5, lx)), Math.max(3.2, Math.min(18.6, lz))];
  const [gx, , gz] = worldToGiant(from.x, 0, from.z), [qx, qz] = near(gx, gz), d = Math.hypot(gx - qx, gz - qz);
  if (d < 0.01) {
    // on the footprint itself, against the foot of a flight: straight out by the nearest face, then round from there
    // (in the lee of the south flight, (202.8, -146), the lead ran on north through its base and the hero stood for good)
    const faces: [number, number, number][] = [[gx - TOWER_X, TOWER_X - 1.3, gz], [40.5 - gx, 40.5 + 1.3, gz], [gz - 3.2, gx, 3.2 - 1.3], [18.6 - gz, gx, 18.6 + 1.3]];
    const f = faces.reduce((m, c) => (c[0] < m[0] ? c : m));
    const [wx, , wz] = giantToWorld(f[1], 0, f[2]);
    return [wx, wz];
  }
  if (d > 1.4) return [x, z];
  const [ax, , az] = worldToGiant(x, 0, z), L = Math.hypot(ax - gx, az - gz);
  if (L < 0.01) return [x, z];
  const sx = gx + ((ax - gx) / L) * Math.min(0.9, L), sz = gz + ((az - gz) / L) * Math.min(0.9, L), [rx, rz] = near(sx, sz);
  if (Math.hypot(sx - rx, sz - rz) >= 0.5) return [x, z];
  const nx = (gx - qx) / d, nz = (gz - qz) / d, out = Math.max(0, 0.62 - d) * 3;
  let tx = -nz, tz = nx;
  if ((ax - gx) * tx + (az - gz) * tz < 0) { tx = -tx; tz = -tz; }
  const [wx, , wz] = giantToWorld(gx + tx * 2.5 + nx * out, 0, gz + tz * 2.5 + nz * out);
  return [wx, wz];
}
/** The point to lead a hero at `from` to, down into the pit, for a goal on its floor; null where the goal will do. */
export function pitInVia(from: XZ & { y?: number }, to: XZ & { y?: number }): { x: number; y: number; z: number } | null {
  if (from.y === undefined || pitD(to.x, to.z) > 0.95 || (to.y ?? surfaceHeight(to.x, to.z)) > QUARRY_FLOOR_Y + 20) return null;
  const onFloor = pitD(from.x, from.z) <= 1 && from.y < QUARRY_FLOOR_Y + 20;
  // the floor way's point nearest the goal, counted down from the ramp's top
  const g = RAMP_LEN + (PIT_FLOOR_LEN - project(PIT_FLOOR_WAY, to.x, to.z).s);
  if (onFloor) {
    // along the floor way to its point nearest the goal, then at the goal (straight across the floor the Giant's body
    // and the tower stand in the way); beside the tower's west face, by its north-west corner only, as on the way out
    const [lx, , lz] = worldToGiant(from.x, 0, from.z), west = lx < TOWER_X && lz < TOWER_N, sNW = DOWN_LEN - PIT_NW_S;
    const ps = Math.max(RAMP_LEN, west ? sNW + project(DOWN_WEST, from.x, from.z).s : project(DOWN, from.x, from.z).s);
    if (Math.abs(g - ps) <= LEAD && !crossesTower(from.x, from.z, to.x, to.z)) return null;
    let s = ps + Math.sign(g - ps) * Math.min(LEAD, Math.abs(g - ps));
    if (west && g < sNW) s = Math.max(sNW, s);
    const [x, z] = along(DOWN, s);
    return onLand(x, z);
  }
  // on the ramp: down it
  const r = project(RAMP, from.x, from.z);
  if (r.off < 3.5 && Math.abs(from.y - benchY(QUARRY_RAMP, r.s)) < 3) {
    const [x, z] = along(DOWN, Math.min(DOWN_LEN, g, r.s + LEAD));
    return onLand(x, z);
  }
  // above it: to the ramp's top
  return onLand(RAMP[0][0], RAMP[0][1]);
}

// Tops with one way up: for a goal on the top, a hero below it is led to the foot of that way first, and from there
// at the goal. The Meadow Green brazier (66, -22) stands on a plateau whose west bank is about 60 degrees; from the
// Hollow a playtester was held on it at (52.4, -16.2), and the way up is from the east (docs/PLAYTHROUGH-R1.md).
export const UP_WAYS: readonly { name: string; top: [number, number]; r: number; foot: [number, number] }[] = [
  { name: 'the Meadow Green', top: [66, -22], r: 14, foot: [80, 5] },
  // the Barrow Door Brazier stands on the Great Barrow's mound 7 m over its door, where the mound climbs at 60 degrees:
  // from Nine Wicks, south-east, the straight line held the hero against the door's jamb at (-178.3, 176.4); from the
  // east it is a walk of 2 s
  { name: 'the Barrow Door Brazier', top: [-178, 181], r: 5, foot: [-166, 180] },
];
/** The foot of the way up for a goal on a top, for a hero below it; null where the goal itself will do. */
export function upVia(from: XZ & { y?: number }, to: XZ): { x: number; y: number; z: number } | null {
  if (from.y === undefined) return null;
  const w = UP_WAYS.find((u) => Math.hypot(to.x - u.top[0], to.z - u.top[1]) < u.r);
  if (!w || Math.hypot(from.x - w.top[0], from.z - w.top[1]) > 80) return null;
  if (from.y > surfaceHeight(w.top[0], w.top[1]) - 4 || Math.hypot(from.x - w.foot[0], from.z - w.foot[1]) < 8) return null;
  return onLand(w.foot[0], w.foot[1]);
}

// The ford lies in a bowl: north of it a hill rises 40 m, its face 60 to 70 degrees, past what a body climbs (56,
// physics.ts). From the Ford Brazier the straight line to the Hollow runs up that face, and a hero by thumb stood at
// (78.3, 109.6) for the whole walk to Wren. Out of the bowl the arrow goes by the road that makes the shortest walk to
// where the straight line can be climbed: the meadow lane up its sunken way west, the causeway east, or the Ford path.
const FORD_AT: V2 = [81, 116];
// (on a road: within its sunken way, 2.2 m wide; a body 1.4 m off the lane's line, at (75.8, 111.9), stood on its
// side bank for good, where the land's mesh climbs at 60 degrees, while up the line itself he walked in 6 s)
const ON_WAY = 1;
const FORD_OUTS: readonly (readonly V2[])[] = (() => {
  const lane = ROADS.find((r) => r.pts.some((p) => p[0] === 76 && p[1] === 114))!.pts, i = lane.findIndex((p) => p[0] === 81 && p[1] === 116);
  return [lane.slice(0, i + 1).reverse(), lane.slice(i), FORD_PATH];
})();
/** Whether the straight line from (x, z) toward `to` climbs anywhere in its first 40 m steeper than 45 degrees (the land's
 * collision mesh is coarser than surfaceHeight, and runs steeper by patches) */
function steepOn(x: number, z: number, to: XZ): boolean {
  const D = Math.hypot(to.x - x, to.z - z), ux = (to.x - x) / D, uz = (to.z - z) / D;
  let h = surfaceHeight(x, z);
  for (let d = 1.5; d <= Math.min(40, D); d += 1.5) {
    const n = surfaceHeight(x + ux * d, z + uz * d);
    if (n - h > 1.5) return true;
    h = n;
  }
  return false;
}
const FORD_OUT_LEN = FORD_OUTS.map((r) => project(r, ...r[r.length - 1]).s);
/** steepOn from each 2 m along each way out, for the goals asked of late (the arrow asks four times a second) */
const fordSteep = new Map<string, Int8Array[]>();
function steepAlong(i: number, k: number, to: XZ): boolean {
  const key = `${Math.round(to.x)},${Math.round(to.z)}`;
  let m = fordSteep.get(key);
  if (!m) {
    if (fordSteep.size > 32) fordSteep.clear();
    m = FORD_OUTS.map((_, j) => new Int8Array(Math.ceil(FORD_OUT_LEN[j] / 2) + 1).fill(-1));
    fordSteep.set(key, m);
  }
  if (m[i][k] < 0) { const [x, z] = along(FORD_OUTS[i], k * 2); m[i][k] = steepOn(x, z, to) ? 1 : 0; }
  return m[i][k] === 1;
}
/** The way out of the ford's bowl for a goal up its steep sides, for a hero in it or on a road out of it; else null. */
export function fordOutVia(from: XZ & { y?: number }, to: XZ): { x: number; y: number; z: number } | null {
  if (Math.hypot(from.x - FORD_AT[0], from.z - FORD_AT[1]) > 60 || Math.hypot(to.x - from.x, to.z - from.z) < 3 || !steepOn(from.x, from.z, to)) return null;
  // where you get onto each way out: where you are on it; off it in the bowl, at the water's edge (the Ford Brazier's
  // apron stands a bank's height above the lane where it starts to climb); off it out of the bowl, down to it from up to
  // 15 m away (a thistledown glide can end anywhere in the cut the Ford path climbs: from its west bank, 4 to 10 m off
  // the path, the line to Bryony in the Hollow ran up the hill and a hero walked 2 m in 9 s, (97.7, 87.9))
  const inBowl = Math.hypot(from.x - FORD_AT[0], from.z - FORD_AT[1]) < 9;
  let best: { cost: number; road: readonly V2[]; s: number; exit: number } | null = null;
  for (let i = 0; i < FORD_OUTS.length; i++) {
    const road = FORD_OUTS[i], p = project(road, from.x, from.z), on = p.off <= ON_WAY;
    if (!inBowl && p.off > 15) continue;
    const s = on || !inBowl ? p.s : Math.min(p.s, 2), len = FORD_OUT_LEN[i];
    // the first point on along it from which the straight line can be climbed
    let k = Math.ceil(s / 2);
    while (k * 2 < len && steepAlong(i, k, to)) k++;
    const exit = Math.max(s, k * 2);
    if (exit >= len) continue;
    const [sx, sz] = along(road, s), [ex, ez] = along(road, exit);
    const cost = Math.hypot(sx - from.x, sz - from.z) + exit - s + Math.hypot(to.x - ex, to.z - ez);
    if (!best || cost < best.cost) best = { cost, road, s, exit };
  }
  if (!best) return null;
  // off the road: onto it; on it: along it, to 2 m past where the line can be climbed (and back to its line, short,
  // once you drift half a metre off it)
  const p = project(best.road, from.x, from.z);
  const [x, z] = along(best.road, p.off > ON_WAY ? (inBowl ? best.s : p.s + 1) : Math.min(best.exit + 2, p.s + (p.off > 0.5 ? 2.5 : LEAD)));
  return onLand(x, z);
}

// The Hollow's yard wall (hollow.ts): a ring of dry stone 1.25 m high at YARD_R, open where each road leaves (a gap
// 2 x 0.175 rad wide, posts just outside it) and at one stile south-east. A straight arrow from inside the yard to
// anywhere out in the zone, or back in, held the hero against the wall: from Wren to the meadow ford he stood at
// (25.6, 15.8) for the whole walk, in the game and in the audit walker, and so did 146 of the 376 quest legs that
// leave the yard and 45 of those that come into it. Across the wall the arrow now goes by the gap that makes the
// shortest way, first to a point on your side of it, then through it.
/** the gaps' bearings round the yard, as hollow.ts lays them out (atan2(z, x)), and how far either side of each a
 * body passes clear (posts 0.02 rad out from a gap's edge, 0.6 m round) */
const YARD_WAYS: readonly { a: number; half: number; inner: readonly V2[] }[] = (() => {
  const out: { a: number; half: number; inner: V2[] }[] = [];
  for (const rd of ROADS) {
    const p = rd.pts;
    if (Math.hypot(p[0][0], p[0][1]) >= YARD_R) continue;
    for (let i = 1; i < p.length; i++) {
      const [ax, az] = p[i - 1], [bx, bz] = p[i];
      if (Math.hypot(bx, bz) < YARD_R) continue;
      let lo = 0, hi = 1;
      for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (Math.hypot(ax + (bx - ax) * m, az + (bz - az) * m) < YARD_R) lo = m; else hi = m; }
      const cx = ax + (bx - ax) * lo, cz = az + (bz - az) * lo;
      out.push({ a: Math.atan2(cz, cx), half: 0.195 * YARD_R - 1.4, inner: [...p.slice(0, i).map((q) => [q[0], q[1]] as V2), [cx, cz]] });
      break;
    }
  }
  // (not the stile south-east: from Teasel for the mill pond, led out over it, the hero stood at (10.9, 20.1) and at
  // (8.5, 31.9) for 90 s in the game; its slabs pass a body only square on, so the arrow leaves and comes in by roads)
  return out;
})();
const wrapA = (d: number) => Math.atan2(Math.sin(d), Math.cos(d));
/** the wall's stones wander 1.2 m either side of YARD_R: in the yard, or out of it, clear of them */
const yardSide = (x: number, z: number): -1 | 0 | 1 => { const r = Math.hypot(x, z); return r < YARD_R - 1.8 ? -1 : r > YARD_R + 1.8 ? 1 : 0; };
/** Where the straight line from a to b crosses the wall's ring (its bearing), or null if it does not. */
function ringCross(ax: number, az: number, bx: number, bz: number): number | null {
  const dx = bx - ax, dz = bz - az, A = dx * dx + dz * dz, B = 2 * (ax * dx + az * dz), C = ax * ax + az * az - YARD_R * YARD_R;
  const D = B * B - 4 * A * C;
  if (A < 1e-9 || D < 0) return null;
  for (const t of [(-B - Math.sqrt(D)) / (2 * A), (-B + Math.sqrt(D)) / (2 * A)]) if (t >= 0 && t <= 1) return Math.atan2(az + dz * t, ax + dx * t);
  return null;
}
const throughWay = (a: number | null) => a !== null && YARD_WAYS.some((w) => Math.abs(wrapA(a - w.a)) * YARD_R < w.half);
/** Just in through a gap, for somewhere deeper in the yard: on in along the road to its start by the pond first. */
function inYard(from: XZ, aim: XZ): { x: number; y: number; z: number } | null {
  if (Math.hypot(from.x, from.z) < YARD_R - 12 || Math.hypot(aim.x - from.x, aim.z - from.z) < 12) return null;
  for (const w of YARD_WAYS) {
    const p = project(w.inner, from.x, from.z);
    if (p.off > 3 || p.s < 5) continue;
    // (unless the aim lies on along the road itself)
    const q = project(w.inner, aim.x, aim.z);
    if (q.off < 3 && q.s > p.s - 2) return null;
    const [x, z] = along(w.inner, p.s - 5);
    return onLand(x, z);
  }
  return null;
}
/** The point to lead a hero at `from` to for `aim` on the other side of the Hollow's yard wall; null where none is needed. */
export function yardVia(from: XZ, aim: XZ): { x: number; y: number; z: number } | null {
  const s0 = yardSide(from.x, from.z), s1 = yardSide(aim.x, aim.z);
  if (s0 === -1 && s1 === -1) return inYard(from, aim);
  if (s1 === 0 || s0 === s1 || Math.hypot(from.x, from.z) > YARD_R + 40) return null;
  // (in the stones' own band: the side you are heading from is the far side from the aim)
  const side = s0 === 0 ? -s1 : s0;
  const cross = ringCross(from.x, from.z, aim.x, aim.z);
  if (side > 0 && throughWay(cross)) return null;
  // the way through that makes the shortest walk
  let best = YARD_WAYS[0], bd = Infinity;
  for (const w of YARD_WAYS) {
    const gx = Math.cos(w.a) * YARD_R, gz = Math.sin(w.a) * YARD_R, d = Math.hypot(gx - from.x, gz - from.z) + Math.hypot(aim.x - gx, aim.z - gz);
    if (d < bd) { bd = d; best = w; }
  }
  // from inside: along the road that leaves by it (the yard's cottages, fences and pond stand between the roads), onto
  // it first if you are off it, and on out 4 m past the wall
  if (side < 0) {
    const L: V2[] = [...best.inner, [Math.cos(best.a) * (YARD_R + 4), Math.sin(best.a) * (YARD_R + 4)]];
    const p = project(L, from.x, from.z), len = project(L, ...L[L.length - 1]).s;
    const [x, z] = along(L, Math.min(len, p.s + (p.off > 3 ? 2 : 5)));
    return onLand(x, z);
  }
  // from outside: through it to a point 4 m beyond, once that line goes through it; till then to a point 4 m short of it
  // (the far point 4 m in along the road that comes in by it, as the garden fence east of Wren stands close by the east
  // gap's bearing)
  const near = YARD_R + side * 4, inLen = project(best.inner, ...best.inner[best.inner.length - 1]).s;
  const [fx, fz] = along(best.inner, Math.max(0, inLen - 4));
  // (and once you stand in the gap itself, among the stones, on through: there the line to the far point may not cross
  // the ring at all, and the hero was sent back out and in by turns at the stile, (17.6, 26), for good)
  const inGap = s0 === 0 && Math.abs(wrapA(Math.atan2(from.z, from.x) - best.a)) * YARD_R < best.half;
  if (inGap || throughWay(ringCross(from.x, from.z, fx, fz))) return onLand(fx, fz);
  return onLand(Math.cos(best.a) * near, Math.sin(best.a) * near);
}

/** Where to point instead of `to` for a hero at `from`, or null to point at `to` itself. */
export function surfaceVia(from: XZ & { y?: number }, to: XZ & { y?: number }): { x: number; y: number; z: number } | null {
  // under the hills these are not your ways: the caves lead room by tunnel (underway.ts). A hero in the Glowworm passage
  // under the quarry pit was led toward the pit's floor way 90 m overhead, over a 2.5 m lip in the cave floor.
  if (from.y !== undefined && from.y < surfaceHeight(from.x, from.z) - 9) return null;
  const v0 = landVia(from, to);
  // whatever it points at, out of the ford's bowl by a road
  const v = fordOutVia(from, v0 ?? to) ?? v0;
  // and across the Hollow's yard wall only by a gap in it
  return yardVia(from, v ?? to) ?? v;
}

function landVia(from: XZ & { y?: number }, to: XZ & { y?: number }): { x: number; y: number; z: number } | null {
  const byRoad = roadVia(from, to) ?? pitVia(from, to) ?? pitInVia(from, to) ?? upVia(from, to);
  if (byRoad) return byRoad;
  if (Math.hypot(to.x - TOR_TOP[0], to.z - TOR_TOP[1]) < 14) {
    const top = Math.hypot(from.x - TOR_TOP[0], from.z - TOR_TOP[1]);
    if (top < 10 || top > 90) return null;
    const p = project(TOR_PATH.pts, from.x, from.z);
    // below the path, off it: back along it to where it is at your height, as its built-up edge is a bank you cannot
    // climb (from the south face under the east turn, (215, 240), the nearest of it is 8 m up)
    if (from.y !== undefined && p.off > 2.5 && from.y < benchY(TOR_PATH, p.s) - 2) {
      const [x, z] = along(TOR_PATH.pts, Math.min(p.s, benchAt(TOR_PATH, from.y + 0.5)));
      return onLand(x, z);
    }
    // off the path: to the nearest of it; on it: up it
    const [x, z] = along(TOR_PATH.pts, p.off > 5 ? p.s : Math.min(TOR_PATH_LEN, p.s + LEAD));
    return onLand(x, z);
  }
  if (Math.hypot(to.x - MILL_FLAG[0], to.z - MILL_FLAG[1]) > 4) return null;
  // on the walk, or at its near end: on to the flag
  if (Math.abs(from.z - SLUICE_NEAR[1]) < 1.6 && from.x > SLUICE_NEAR[0] - 2.5 && from.x < SLUICE_FAR_X + 1) return null;
  // the Ford path's side of the race, from the mill pond down to the ford bowl
  if (from.z < 50 || from.z > 125 || from.x < 66 || fordSide(from.x, from.z) <= 0) return null;
  // on the Ford path below its bend: along it, round the bend by the fingerpost
  const p = project(FORD_PATH, from.x, from.z);
  if (p.off < 6 && p.s < FORD_BEND - 3) { const [x, z] = along(FORD_PATH, Math.min(FORD_BEND + 2, p.s + LEAD)); return onLand(x, z); }
  return { x: SLUICE_NEAR[0], y: SLUICE_TOP, z: SLUICE_NEAR[1] };
}
