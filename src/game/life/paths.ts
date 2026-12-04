// Where the other adventurers can walk: the zone's roads as a graph, the
// Hollow's own ways round the pond, and the places they stop (inn stools, the
// bounty board, a shop's queue, a fire to warm their hands at, a foe by the
// road). Pure: no three.js. The ways through the Hollow are checked against
// the yard's colliders, its folk and its doors by paths.test.ts.
import type { EnemyId, FireId, ZoneId } from '../../data/roster';
import { ENEMIES, ZONES } from '../../data/roster';
import { segDist } from '../../core/math';
import { ROADS, zoneAt, type V2 } from '../../world/layout';
import { CAMPS, ELITE_SPOTS } from '../data/population';

// ---------------------------------------------------------------- the Hollow's ways
/**
 * A ring round the pond joining the four road ends, kept clear of the yard's
 * props, three metres or more from anyone's post and off the doorsteps. World
 * metres (the yard is drawn at 0.735 of its plan: these are the drawn numbers).
 */
export const HOLLOW_RING: Record<string, V2> = {
  hN: [0, -8], hNNE: [6, -11.2], hNE: [12.5, -10.9], hE: [15.5, 4.5], hSE: [12, 15], hSSE: [4, 21], hS: [0, 22.5],
  hSSW: [-5, 18.2], hSW: [-12.5, 14.5], hW: [-15.5, 5], hWW: [-20.5, 0], hNW: [-13, -6],
  // where the stands are reached from
  innW: [-15.6, -11.8], innE: [-5.8, -14.6], pondFire: [4.2, -2.8], board: [0, 33],
};
export const HOLLOW_LINKS: [string, string][] = [
  ['hN', 'hNNE'], ['hNNE', 'hNE'], ['hNE', 'hE'], ['hE', 'hSE'], ['hSE', 'hSSE'], ['hSSE', 'hS'], ['hS', 'hSSW'], ['hSSW', 'hSW'], ['hSW', 'hW'], ['hW', 'hNW'], ['hNW', 'hN'], ['hW', 'hWW'],
  ['hNW', 'innW'], ['hN', 'innE'], ['hN', 'pondFire'],
];
/** Roads that leave the yard by a way of their own: extra points spliced in after the road's first point. */
// (the bounty board stands on the south road just outside the gate: its readers step off the road there)
const ROAD_VIA: { at: V2; via: V2[] }[] = [{ at: [-15, 5], via: [[-20.5, 0]] }, { at: [0, 22], via: [[0, 33]] }];

export type StandKind = 'seat' | 'board' | 'queue' | 'fire' | 'look';
export interface Stand {
  id: string;
  kind: StandKind;
  x: number; z: number;
  /** the way they face while there */
  face: number;
  /** the node they come and go by, and any points between it and the stand */
  from: string;
  via?: V2[];
  /** seat: height of the seat above the ground */
  seat?: number;
  fire?: FireId;
  /** the shopkeeper whose queue this is */
  shop?: string;
}

// The Kettle and Wick's tables and stools, from the inn's spot as hollow.ts builds them.
const INN = { x: -11.53, z: -17.6, ry: 0.397, s: 1.12, lx: -1, lz: 4.6 };
const innAt = (lx: number, lz: number): V2 => {
  const dx = (lx - INN.lx) * INN.s, dz = (lz - INN.lz) * INN.s, c = Math.cos(INN.ry), s = Math.sin(INN.ry);
  return [INN.x + dx * c + dz * s, INN.z - dx * s + dz * c];
};
/** Table centres (world), for facing. */
export const INN_TABLES: V2[] = [innAt(-3.6, 5.2), innAt(2.2, 5.2)];
const stool = (t: 0 | 1, k: number): V2 => {
  const tx = t === 0 ? -3.6 : 2.2, a = k * 2.1 + tx;
  return innAt(tx + Math.cos(a), 5.2 + Math.sin(a));
};
const faceTo = (x: number, z: number, tx: number, tz: number): number => Math.atan2(tx - x, tz - z);
const seat = (id: string, t: 0 | 1, k: number, from: string, via?: V2[]): Stand => {
  const [x, z] = stool(t, k), [tx, tz] = INN_TABLES[t];
  return { id, kind: 'seat', x, z, face: faceTo(x, z, tx, tz), from, via, seat: 0.45 * INN.s };
};

const BOARD: V2 = [5.4, 35.0];
export const HOLLOW_STANDS: Stand[] = [
  seat('inn1', 0, 0, 'innW', [[-16.2, -14.2]]),
  seat('inn2', 0, 2, 'innW'),
  seat('inn3', 1, 2, 'innE'),
  { id: 'board1', kind: 'board', x: 3.9, z: 33.6, face: faceTo(3.9, 33.6, BOARD[0], BOARD[1]), from: 'board' },
  { id: 'board2', kind: 'board', x: 6.3, z: 33.1, face: faceTo(6.3, 33.1, BOARD[0], BOARD[1]), from: 'board' },
  { id: 'shopM1', kind: 'queue', x: 14.6, z: 17.4, face: faceTo(14.6, 17.4, 12.2, 20.0), from: 'hSE', shop: 'marigold' },
  { id: 'shopM2', kind: 'queue', x: 15.8, z: 15.9, face: faceTo(15.8, 15.9, 12.2, 20.0), from: 'hSE', shop: 'marigold' },
  { id: 'shopK1', kind: 'queue', x: 17.6, z: -11.1, face: faceTo(17.6, -11.1, 20.1, -13.7), from: 'hNE', shop: 'maeve' },
  { id: 'warm1', kind: 'fire', x: 5.5, z: -3.9, face: faceTo(5.5, -3.9, 7.35, -5.44), from: 'pondFire', fire: 'hollow_pond' },
  { id: 'warm2', kind: 'fire', x: 4.6, z: -6.0, face: faceTo(4.6, -6.0, 7.35, -5.44), from: 'pondFire', fire: 'hollow_pond' },
];

// ---------------------------------------------------------------- the graph
interface Edge { to: number; len: number }
export interface GNode { i: number; id: string; x: number; z: number; edges: Edge[]; road: number }

export class Graph {
  readonly nodes: GNode[] = [];
  readonly byId = new Map<string, number>();

  add(id: string, x: number, z: number, road = -1): number {
    const i = this.nodes.length;
    this.nodes.push({ i, id, x, z, edges: [], road });
    this.byId.set(id, i);
    return i;
  }
  link(a: number, b: number): void {
    if (a === b || this.nodes[a].edges.some((e) => e.to === b)) return;
    const len = Math.hypot(this.nodes[a].x - this.nodes[b].x, this.nodes[a].z - this.nodes[b].z);
    this.nodes[a].edges.push({ to: b, len });
    this.nodes[b].edges.push({ to: a, len });
  }
  /** The node at (x,z) within `r`, if any. */
  near(x: number, z: number, r: number): number {
    let best = -1, bd = r;
    for (const n of this.nodes) { const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; best = n.i; } }
    return best;
  }
  nearest(x: number, z: number): number { return this.near(x, z, Infinity); }
  id(name: string): number {
    const i = this.byId.get(name);
    if (i === undefined) throw new Error(`no node ${name}`);
    return i;
  }
  /** The shortest way between two nodes, as node indices (Dijkstra; the graph is small). */
  route(a: number, b: number): number[] {
    const n = this.nodes.length, dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n);
    dist[a] = 0;
    for (;;) {
      let u = -1, best = Infinity;
      for (let i = 0; i < n; i++) if (!done[i] && dist[i] < best) { best = dist[i]; u = i; }
      if (u < 0 || u === b) break;
      done[u] = 1;
      for (const e of this.nodes[u].edges) { const d = dist[u] + e.len; if (d < dist[e.to]) { dist[e.to] = d; prev[e.to] = u; } }
    }
    if (a !== b && prev[b] < 0) return [a];
    const out: number[] = [];
    for (let v = b; v >= 0; v = v === a ? -1 : prev[v]) out.push(v);
    return out.reverse();
  }
}

/** Sub-node spacing along the roads: a foe or a fire is never far from a node. */
const STEP = 12;

/** The zone's roads plus the Hollow's ring, as one graph. `road` on a node is its index in ROADS (-1 in the Hollow). */
export function buildGraph(): Graph {
  const g = new Graph();
  for (const [id, [x, z]] of Object.entries(HOLLOW_RING)) g.add(id, x, z);
  for (const [a, b] of HOLLOW_LINKS) g.link(g.id(a), g.id(b));
  ROADS.forEach((road, ri) => {
    let pts: V2[] = road.pts;
    const via = ROAD_VIA.find((v) => Math.hypot(v.at[0] - pts[0][0], v.at[1] - pts[0][1]) < 1);
    if (via) pts = [pts[0], ...via.via, ...pts.slice(1)];
    let prev = -1;
    for (let k = 0; k < pts.length; k++) {
      const [x, z] = pts[k];
      // a vertex shared with another road (or one of the Hollow's road ends) is one node
      let here = g.near(x, z, 1.8);
      if (here < 0) here = g.add(`r${ri}.${k}`, x, z, ri);
      if (prev >= 0) {
        // subdivide the leg so every point on the road is near a node
        const a = g.nodes[prev], len = Math.hypot(x - a.x, z - a.z), n = Math.max(1, Math.round(len / STEP));
        let last = prev;
        for (let j = 1; j < n; j++) {
          const u = j / n, m = g.add(`r${ri}.${k}.${j}`, a.x + (x - a.x) * u, a.z + (z - a.z) * u, ri);
          g.link(last, m); last = m;
        }
        g.link(last, here);
      }
      prev = here;
    }
  });
  return g;
}

// ---------------------------------------------------------------- a walk
/** A polyline walked at a pace, with a lane: walkers keep to the right of the way. */
export class Path {
  readonly pts: V2[];
  readonly cum: number[];
  readonly len: number;
  constructor(pts: V2[]) {
    // drop repeats
    const p: V2[] = [];
    for (const q of pts) if (!p.length || Math.hypot(q[0] - p[p.length - 1][0], q[1] - p[p.length - 1][1]) > 0.05) p.push(q);
    if (p.length === 1) p.push(p[0]);
    this.pts = p;
    this.cum = [0];
    for (let i = 1; i < p.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    this.len = this.cum[this.cum.length - 1];
  }
  /** Where s metres along is, `lane` metres to the right of the way, and the way it faces. */
  at(s: number, lane: number, out: { x: number; z: number; yaw: number }): { x: number; z: number; yaw: number } {
    const c = this.cum, p = this.pts;
    s = Math.max(0, Math.min(this.len, s));
    let lo = 0, hi = c.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= s) lo = m; else hi = m; }
    const seg = c[hi] - c[lo] || 1, u = (s - c[lo]) / seg;
    const ax = p[lo][0], az = p[lo][1], dx = p[hi][0] - ax, dz = p[hi][1] - az, l = Math.hypot(dx, dz) || 1;
    // the lane narrows to nothing at the two ends, where they stop on the spot
    const ends = Math.min(1, s / 2, (this.len - s) / 2);
    const off = lane * Math.max(0, ends);
    out.x = ax + dx * u - (dz / l) * off;
    out.z = az + dz * u + (dx / l) * off;
    out.yaw = Math.atan2(dx, dz);
    return out;
  }
}

/** Node indices to a polyline, with straight legs to a start and an end off the graph. */
export function pathOf(g: Graph, route: number[], from?: V2, to?: V2, fromVia: V2[] = [], toVia: V2[] = []): Path {
  const pts: V2[] = [];
  if (from) pts.push(from, ...fromVia);
  for (const i of route) pts.push([g.nodes[i].x, g.nodes[i].z]);
  if (to) pts.push(...toVia, to);
  return new Path(pts);
}

// ---------------------------------------------------------------- foes by the road
export interface FightSpot {
  id: string;
  x: number; z: number;
  zone: ZoneId;
  band: readonly [number, number];
  foe: EnemyId;
  /** the road node it is reached from */
  node: number;
  /** beside the main road out of the Hollow (the east road to the mill) */
  main: boolean;
}

/**
 * The main road: the east road from the yard to the mill lane, the way a new
 * lamplighter goes first (chapter two is at the mill pond). As segments.
 */
export const MAIN_ROAD: [V2, V2][] = (() => {
  const east = ROADS.find((r) => r.pts[0][0] === 15 && r.pts[0][1] === 5)?.pts ?? [];
  const out: [V2, V2][] = [];
  for (let i = 0; i < east.length - 1 && east[i][0] < 128; i++) out.push([east[i], east[i + 1]]);
  out.push([[128, 4], [126, 14]]);
  return out;
})();
/** Within `r` metres of the main road. */
export const onMainRoad = (x: number, z: number, r = 16): boolean => MAIN_ROAD.some(([a, b]) => segDist(x, z, a[0], a[1], b[0], b[1])[0] < r);

/**
 * Places beside the roads where a foe might be met: nine to twelve metres off the
 * way, clear of the camps (so nobody seems to be in the hero's own fights), the
 * elites, the fires, the Hollow and the gates. `ok` filters by the lie of the land.
 */
export function fightSpots(g: Graph, ok: (x: number, z: number, rx: number, rz: number) => boolean = () => true): FightSpot[] {
  const out: FightSpot[] = [];
  const pass = (near: boolean, want?: ZoneId): void => {
    let n = 0;
    ROADS.forEach((road) => {
      for (let k = 0; k < road.pts.length - 1; k++) {
        const [ax, az] = road.pts[k], [bx, bz] = road.pts[k + 1], len = Math.hypot(bx - ax, bz - az);
        for (let s = 6; s < len - 4; s += near ? 5 : 10) {
          const u = s / len, rx = ax + (bx - ax) * u, rz = az + (bz - az) * u;
          for (const side of near ? [1, -1] : [(n++ & 1) ? 1 : -1]) {
            // (a bog road has little dry ground beside it: there the foe comes up onto the causeway's edge)
            const off = near ? 4 : 9 + (n % 3) * 1.5;
            const x = rx - ((bz - az) / len) * off * side, z = rz + ((bx - ax) / len) * off * side;
            if (Math.hypot(x, z) < 50 || Math.abs(x) > 228 || Math.abs(z) > 228) continue;
            const zone = zoneAt(x, z), band = ZONES[zone].band;
            if (!band || (want && zone !== want)) continue;
            if (CAMPS.some((c) => Math.hypot(c.x - x, c.z - z) < c.radius + 12)) continue;
            if (ELITE_SPOTS.some((e) => Math.hypot(e.x - x, e.z - z) < 28)) continue;
            if (out.some((f) => Math.hypot(f.x - x, f.z - z) < 24)) continue;
            if (!ok(x, z, rx, rz)) continue;
            const kinds = (Object.keys(ENEMIES) as EnemyId[]).filter((e) => ENEMIES[e].zone === zone);
            if (!kinds.length) continue;
            out.push({ id: `f${out.length}`, x, z, zone, band, foe: kinds[out.length % kinds.length], node: g.nearest(rx, rz), main: onMainRoad(rx, rz) });
          }
        }
      }
    });
  };
  pass(false);
  for (const z of ['meadow', 'thicket', 'bog', 'quarry', 'ridge', 'downs'] as ZoneId[]) if (out.filter((f) => f.zone === z).length < 3) pass(true, z);
  return out;
}

/** A stand beside each fire near a road: a couple of metres off, on the road's side, facing the flame. */
export function fireStands(g: Graph, fires: { id: FireId; x: number; z: number }[], ok: (x: number, z: number) => boolean = () => true): Stand[] {
  const out: Stand[] = [];
  for (const f of fires) {
    if (Math.hypot(f.x, f.z) < 45) continue; // the Hollow's own are placed by hand
    const ni = g.nearest(f.x, f.z), n = g.nodes[ni], d = Math.hypot(n.x - f.x, n.z - f.z);
    if (d > 26 || d < 0.5) continue;
    for (const turn of [0.5, -0.5]) {
      const a = Math.atan2(n.x - f.x, n.z - f.z) + turn, x = f.x + Math.sin(a) * 2.3, z = f.z + Math.cos(a) * 2.3;
      if (!ok(x, z)) continue;
      out.push({ id: `fire:${f.id}:${turn > 0 ? 'a' : 'b'}`, kind: 'fire', x, z, face: faceTo(x, z, f.x, f.z), from: n.id, fire: f.id });
    }
  }
  return out;
}

/** Named places they travel between (nearest road node to each). */
export const PLACES: Record<string, V2> = {
  millpond: [126, 14], stile: [38, 78], ford: [86, 118], causeway: [112, 150], bog: [150, 152], quarry: [150, -134], quarry_road: [104, -62],
  pass: [14, -176], saddle: [-28, -172], tarn: [-118, -182], beacon: [-204, -204], thicket: [-84, 22], oak: [-170, -28], downs: [-70, 96],
  thornring: [-108, 152], barrow: [-186, 188], gate_north: [0, -244], gate_south: [0, 244], gate_east: [244, 0], gate_west: [-244, 0],
};
export const GATES = ['gate_north', 'gate_south', 'gate_east', 'gate_west'] as const;
