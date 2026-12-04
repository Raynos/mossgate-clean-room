// The way to a place under the hills (or back up out of them), for the waypoint.
// A target under the land is reached through a way in (the Way Down, the
// Sinkhole, the root lift, a walk-in mouth) and then room by tunnel by room, so
// the arrow points at the next doorway on that road, never straight through rock
// or up onto the hill over a cave.
import { ROOMS, SHAFTS, TUNNELS, type Room, type Tunnel } from '../world/under';
import { surfaceVia } from './vias';

export type P3 = { x: number; y: number; z: number };
type Pt = [x: number, z: number, y: number];

interface Place { id: string; room?: Room; tunnel?: Tunnel }
/** A doorway between two places (or between a place and the land: `to` null). */
interface Door { a: string; b: string | null; at: Pt; up: boolean; down: boolean; walk?: boolean }

const SURFACE = '';
/** standing this close to a doorway, you are through it */
const THROUGH = 5;
/** a tunnel end this far past a room's rim still opens into it */
const RIM = 8;
/** out of a tunnel's mouth into a room, the arrow leads this far on along the tunnel's line before it turns */
const OUT = 7;

const floorOf = (t: Tunnel, i: number): number => {
  const y = t.pts[i][2];
  if (!Number.isNaN(y)) return y;
  const j = i === 0 ? 1 : i - 1;
  return t.pts[j][2];
};
const ends = (t: Tunnel): Pt[] => [0, t.pts.length - 1].map((i) => [t.pts[i][0], t.pts[i][1], floorOf(t, i)] as Pt);
/** walk-in mouths: a NaN first floor in the map (the world fills it in with the land's height when it bakes) */
const MOUTHS = new Set(TUNNELS.filter((t) => Number.isNaN(t.pts[0][2])).map((t) => t.id));
const mouth = (t: Tunnel): boolean => MOUTHS.has(t.id);

function segDist(x: number, z: number, ax: number, az: number, bx: number, bz: number): { d: number; k: number } {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
  const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L));
  return { d: Math.hypot(x - (ax + dx * k), z - (az + dz * k)), k };
}

const inRoom = (r: Room, x: number, y: number, z: number, slack = 2): boolean =>
  Math.hypot(x - r.x, z - r.z) <= r.r + slack && y >= r.floor - 6 && y <= r.floor + r.head + 2;

function inTunnel(t: Tunnel, x: number, y: number, z: number, slack = 2): boolean {
  for (let i = 1; i < t.pts.length; i++) {
    const a = t.pts[i - 1], b = t.pts[i], s = segDist(x, z, a[0], a[1], b[0], b[1]);
    if (s.d > t.w + slack) continue;
    const fy = floorOf(t, i - 1) + (floorOf(t, i) - floorOf(t, i - 1)) * s.k;
    if (y >= fy - 5 && y <= fy + t.head + 3) return true;
  }
  return false;
}

/** The map as places and doorways, built once. */
function build(): { places: Place[]; doors: Door[] } {
  const places: Place[] = [...TUNNELS.map((t) => ({ id: t.id, tunnel: t })), ...ROOMS.map((r) => ({ id: r.id, room: r }))];
  const doors: Door[] = [];
  const seen = new Set<string>();
  const add = (a: string, b: string, at: Pt): void => {
    const k = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (seen.has(k)) return;
    seen.add(k);
    doors.push({ a, b, at, up: true, down: true });
  };
  for (const t of TUNNELS) {
    const e = ends(t);
    e.forEach((p, i) => {
      if (i === 0 && mouth(t)) return;
      for (const r of ROOMS) if (Math.hypot(p[0] - r.x, p[1] - r.z) <= r.r + RIM && Math.abs(p[2] - r.floor) < 8) add(t.id, r.id, p);
      for (const o of TUNNELS) {
        if (o === t) continue;
        // end to end, or an end on the other's length (a side passage off a road)
        if (inTunnel(o, p[0], p[2], p[1], 1.5)) add(t.id, o.id, p);
      }
    });
    // a walk-in mouth opens on the land
    if (mouth(t)) doors.push({ a: t.id, b: null, at: e[0], up: true, down: true, walk: true });
  }
  for (const s of SHAFTS) {
    const r = ROOMS.find((m) => Math.hypot(s.x - m.x, s.z - m.z) <= m.r);
    if (!r) continue;
    // the root lift goes both ways; the Way Down and the Sinkhole are drops
    doors.push({ a: r.id, b: null, at: [s.x, s.z, r.floor], up: s.id === 'root_lift', down: true });
  }
  return { places, doors };
}

let MAP: ReturnType<typeof build> | null = null;
const map = (): ReturnType<typeof build> => (MAP ??= build());

/** Which place under the hills a point is in (tunnels first: a tunnel's mouth reaches into its room). */
export function placeAt(p: P3): string | null {
  const { places } = map();
  for (const pl of places) if (pl.tunnel && inTunnel(pl.tunnel, p.x, p.y, p.z)) return pl.id;
  for (const pl of places) if (pl.room && inRoom(pl.room, p.x, p.y, p.z)) return pl.id;
  return null;
}

/**
 * Where the arrow should point on the way from `from` to `to`: the next doorway
 * (a tunnel end, the foot of the lift, the mouth of a stair or the lip of a
 * shaft on the land), or `to` itself when nothing stands between. `under`
 * says whether a point is in the caves. Doorways on the land come back with
 * the floor's height under them; the caller puts them on the ground.
 */
export function nextDoor(from: P3, to: P3, under: (p: P3) => boolean): { x: number; z: number; y: number; land: boolean } | null {
  const fu = under(from), tu = under(to);
  if (!fu && !tu) return null;
  const a = fu ? placeAt(from) : SURFACE, b = tu ? placeAt(to) : SURFACE;
  if (a === null || b === null) return null;
  const tun = a === SURFACE ? undefined : map().places.find((q) => q.id === a)?.tunnel;
  if (a === b) return tun ? bend(tun, from, [to.x, to.z, to.y]) : null;
  // at a tunnel's mouth into the room you want: on out along the tunnel's line first
  const room = tun && ROOMS.find((r) => r.id === b);
  const onOut = room ? outOfMouth(tun, room, from) : null;
  // (and once out that far you are in the room, though still near enough the mouth to count as in the tunnel)
  if (onOut) return onOut === 'out' ? null : onOut;
  const out = doorOn(a, b, from);
  // a winding tunnel: the arrow follows its bends to the doorway (or the place), not the straight line through the rock
  const aim: Pt = out ? [out.x, out.z, out.y] : [to.x, to.z, to.y];
  // (no doorway left: you stand in the last one, at the head of the place's own winding road)
  const tb = out ? undefined : map().places.find((q) => q.id === b)?.tunnel;
  const next = (tun && bend(tun, from, aim)) || (tb && bend(tb, from, aim)) || out;
  // a way in on the land is walked to over the land, and so by the land's own ways round (vias.ts): from the Hollow
  // straight at the Way Down, the Great Barrow's door or the Drowned Steps held the hero at the yard wall
  if (next && next.land) {
    const v = surfaceVia(from, { x: next.x, z: next.z, y: next.y });
    if (v) return { x: v.x, z: v.z, y: v.y, land: true };
  }
  return next;
}

/**
 * Near a tunnel's mouth into a room (the last few metres inside it, or the first few out): the point OUT metres out
 * along the tunnel's line, so you leave by the mouth's own floor and not over the rim beside it. Where the Glowworm
 * passage from the Updraft Hall opens into the Glowworm Sky, (150, -100), the floor climbs 1.5 to 2.5 m in 2 m
 * either side of the mouth, and a hero led straight at the Sky's fire stuck on that lip; straight on is gentle.
 */
function outOfMouth(t: Tunnel, r: Room, from: P3): { x: number; z: number; y: number; land: boolean } | 'out' | null {
  for (const i of [0, t.pts.length - 1]) {
    const e = t.pts[i], q = t.pts[i === 0 ? 1 : i - 1];
    if (Math.hypot(e[0] - r.x, e[1] - r.z) > r.r + RIM || Math.abs(floorOf(t, i) - r.floor) >= 8) continue;
    const L = Math.hypot(e[0] - q[0], e[1] - q[1]) || 1, dx = (e[0] - q[0]) / L, dz = (e[1] - q[1]) / L;
    // how far past the mouth you are along the tunnel's line, and how far to one side of it
    const on = (from.x - e[0]) * dx + (from.z - e[1]) * dz, side = Math.abs((from.x - e[0]) * dz - (from.z - e[1]) * dx);
    if (on < -THROUGH || side > t.w + 2) continue;
    if (on > OUT - 2) return 'out';
    return { x: e[0] + dx * OUT, z: e[1] + dz * OUT, y: r.floor, land: false };
  }
  return null;
}

/** Along a winding tunnel toward `at`: the next bend on the way, if one stands between. */
function bend(t: Tunnel, from: P3, at: Pt): { x: number; z: number; y: number; land: boolean } | null {
  const near = (x: number, z: number): number => {
    let best = 0, bd = Infinity;
    for (let i = 1; i < t.pts.length; i++) {
      const s = segDist(x, z, t.pts[i - 1][0], t.pts[i - 1][1], t.pts[i][0], t.pts[i][1]);
      if (s.d < bd) { bd = s.d; best = i - 1 + s.k; }
    }
    return best;
  };
  const u = near(from.x, from.z), v = near(at[0], at[1]);
  if (Math.abs(v - u) < 1e-3) return null;
  // the bends between, in the order you meet them
  const step = v > u ? 1 : -1;
  for (let i = step > 0 ? Math.floor(u) + 1 : Math.ceil(u) - 1; step > 0 ? i < v : i > v; i += step) {
    const p = t.pts[i];
    if (Math.hypot(p[0] - from.x, p[1] - from.z) < THROUGH) continue;
    return { x: p[0], z: p[1], y: floorOf(t, i), land: false };
  }
  return null;
}

function doorOn(a: string, b: string, from: P3): { x: number; z: number; y: number; land: boolean } | null {
  const { doors } = map();
  // Dijkstra over places; the cost is the walk from where you came in to the doorway out
  const cost = new Map<string, number>([[a, 0]]);
  const entry = new Map<string, Pt>([[a, [from.x, from.z, from.y]]]);
  const via = new Map<string, Door>();
  const open = new Set<string>([a]);
  while (open.size) {
    let cur = '', best = Infinity;
    for (const k of open) { const c = cost.get(k)!; if (c < best) { best = c; cur = k; } }
    open.delete(cur);
    if (cur === b) break;
    const e = entry.get(cur)!;
    for (const d of doors) {
      let next: string;
      if (d.a === cur) { next = d.b ?? SURFACE; if (d.b === null && !d.up) continue; }
      else if ((d.b ?? SURFACE) === cur) { next = d.a; if (d.b === null && !d.down) continue; }
      else continue;
      const c = best + Math.hypot(d.at[0] - e[0], d.at[1] - e[1], cur === SURFACE ? 0 : d.at[2] - e[2]);
      if (c < (cost.get(next) ?? Infinity)) { cost.set(next, c); entry.set(next, d.at); via.set(next, d); open.add(next); }
    }
  }
  if (!via.has(b)) return null;
  // the doorways in order, from where you are to the place you want
  const path: Door[] = [];
  for (let k = b; k !== a;) {
    const d = via.get(k)!;
    path.unshift(d);
    k = d.a === k ? (d.b ?? SURFACE) : d.a;
  }
  // a doorway you are standing in is behind you already: point on at the next one, or the place itself (but a lift
  // or a shaft is passed only once you are on its other side)
  let i = 0;
  while (i < path.length && (path[i].b !== null || path[i].walk) && Math.hypot(path[i].at[0] - from.x, path[i].at[1] - from.z) < THROUGH && Math.abs(path[i].at[2] - from.y) < 4) i++;
  if (i >= path.length) return null;
  const d = path[i];
  return { x: d.at[0], z: d.at[1], y: d.at[2], land: d.b === null && i === 0 && a === SURFACE };
}
