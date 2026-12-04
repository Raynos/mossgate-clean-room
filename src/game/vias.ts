// Ways round on the land: a goal the straight line to which runs into something you cannot pass points first at
// the place where the way round starts. (Under the hills the doorways do this: underway.ts.)
//
// The Millrace flag (134, 56) stands east of the race, below the mill. From the Ford, and from anywhere on the
// Ford path's side of the stream, the line to it runs up the bank into the mill's round wall; the way that works
// is the Ford path to its bend and down to the sluice, and over the plank walk. So on that side the arrow points
// at the walk's near end, and once you are on the walk (or at its end) at the flag itself. Sedge Tor is climbed by
// its path, and the arrow leads up the path (below).
import { segDist } from '../core/math';
import { MILLPOND_Y, P, ROADS, STREAM, surfaceHeight, TOR_PATH } from '../world/layout';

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

/** Where to point instead of `to` for a hero at `from`, or null to point at `to` itself. */
export function surfaceVia(from: XZ, to: XZ): { x: number; y: number; z: number } | null {
  if (Math.hypot(to.x - TOR_TOP[0], to.z - TOR_TOP[1]) < 14) {
    const top = Math.hypot(from.x - TOR_TOP[0], from.z - TOR_TOP[1]);
    if (top < 10 || top > 90) return null;
    const p = project(TOR_PATH.pts, from.x, from.z);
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
