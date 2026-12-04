// Every drop has a way out. From a grid of points in each basin (the ponds, the
// mill stream and its ford, the bog below the Millrace, the quarry floor) a
// walker with the game's own movement must walk back to a road: no jumping, no
// swimming up a bank it cannot climb. The way is found on a 2 m grid of the land
// (a step is open if it never climbs steeper than 40 degrees and nothing solid
// stands in it), then walked for real by the snag walker, which must arrive.
// Print the ways with WAYOUT=1 (tools/snags.sh does).
import { beforeAll, describe, expect, it } from 'vitest';
import { waterAt } from '../render/water';
import { QUARRY_BUCKET, QUARRY_LIFT } from '../world/giantQuarry';
import { P, QUARRY_FLOOR_Y, roadDist, STREAM, type V2 } from '../world/layout';
import { blocked, buildSnagWorld, cause, Line, standAt, walkLine, type SnagWorld } from './snagwalk';

const SHOW = !!import.meta.env?.WAYOUT;
const CLIMB = Math.tan((40 * Math.PI) / 180), STEEP = 1 - Math.cos((46 * Math.PI) / 180);
const G = 2;

/** Where the hero's feet are at (x,z): on the land or a ramp or deck low on it, or afloat in deep water. */
const stand = (w: SnagWorld, x: number, z: number) => Math.max(standAt(w, x, z, 1.2), waterAt(w.H, x, z) - 1.0);
/** Is there room for the hero standing there? (A little up, so a slope under one side does not count.) */
const room = (w: SnagWorld, x: number, y: number, z: number) => !blocked(w, x, y + 0.22, z);

/** `above`: only a road this high up counts as out (a road that runs down into the basin is not out of it). */
interface Basin { name: string; pts: (w: SnagWorld) => V2[]; rides?: V2[]; within?: number; above?: number }

const wet = (w: SnagWorld, x: number, z: number) => waterAt(w.H, x, z) > -1e8;
const wetNear = (w: SnagWorld, x: number, z: number, r: number) => {
  if (wet(w, x, z)) return true;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; if (wet(w, x + Math.cos(a) * r, z + Math.sin(a) * r)) return true; }
  return false;
};
const grid = (x0: number, z0: number, x1: number, z1: number, st: number, keep: (x: number, z: number) => boolean): V2[] => {
  const out: V2[] = [];
  for (let x = x0; x <= x1; x += st) for (let z = z0; z <= z1; z += st) if (keep(x, z)) out.push([x, z]);
  return out;
};
const along = (pts: V2[], st: number): V2[] => {
  const l = new Line(pts), out: V2[] = [];
  for (let s = 0; s <= l.len; s += st) out.push(l.at(s) as V2);
  return out;
};

const BASINS: Basin[] = [
  { name: 'Hollow pond', pts: (w) => grid(P.pond[0] - 12, P.pond[1] - 12, P.pond[0] + 12, P.pond[1] + 12, 3, (x, z) => wet(w, x, z)) },
  { name: 'mill pond', pts: (w) => grid(P.millpond[0] - 26, P.millpond[1] - 26, P.millpond[0] + 26, P.millpond[1] + 26, 5, (x, z) => wet(w, x, z)) },
  { name: 'tarn', pts: (w) => grid(P.tarn[0] - 22, P.tarn[1] - 22, P.tarn[0] + 22, P.tarn[1] + 22, 5, (x, z) => wet(w, x, z)) },
  // down the middle of the mill stream's bed, under its bridges, to the ford and the bog
  { name: 'mill stream', pts: (w) => along(STREAM, 3).filter(([x, z]) => wet(w, x, z)) },
  // under each of the three little bridges, at both water's edges: a blind playtester was held below the last one for
  // 80 s (docs/CRITIC-R1.md), so from right there the way up must be close
  {
    name: 'under the Millrace bridges', within: 16,
    pts: () => [31, 57, 74].flatMap((s) => {
      const l = new Line(STREAM), [x, z] = l.at(s), [x2, z2] = l.at(s + 0.5), d = Math.hypot(x2 - x, z2 - z);
      const nx = (z2 - z) / d, nz = -(x2 - x) / d;
      return [-2.4, 0, 2.4].map((o) => [x + nx * o, z + nz * o] as V2);
    }),
  },
  { name: 'ford and the bog below the Millrace', pts: (w) => grid(80, 108, 132, 160, 4, (x, z) => wet(w, x, z)) },
  { name: 'bog', pts: (w) => grid(44, 44, 244, 244, 12, (x, z) => wet(w, x, z) && !w.H.isHole(x, z)) },
  // the pit floor is 95 m down: its ways up are the two-way rope lift and the bucket, which count as roads here, and
  // the floor is 76 m across with them at two corners, so up to 60 m from one (points inside the Giant are left out)
  {
    name: 'quarry floor', within: 60,
    pts: (w) => grid(120, -170, 196, -96, 6, (x, z) => w.H.h(x, z) < QUARRY_FLOOR_Y + 3 && room(w, x, w.H.h(x, z), z)),
    rides: [[QUARRY_LIFT.b[0], QUARRY_LIFT.b[2]], [QUARRY_BUCKET.pts[0][0], QUARRY_BUCKET.pts[0][2]]],
  },
  // where a playtester was held in the Ford's pit (docs/PLAYTHROUGH-R1.md, handoff), and the foot of the meadow lane
  { name: 'the Ford pit', within: 30, pts: () => [[84.5, 116], [86, 118], [81, 114], [122, 93], [90, 116], [118, 100]] },
  // and on foot, with no ride: from the corners and the middle of the floor (a glide off the Giant's crown lands in
  // it too) up the ramp road to the quarry road at the rim; a playtester found no way up (docs/PLAYTHROUGH-R1.md, 37)
  {
    name: 'quarry floor on foot, up the ramp', within: 250, rides: [], above: QUARRY_FLOOR_Y + 50,
    pts: () => [[116, -112], [156, -128], [176, -160], [134, -152], [184, -122], [196, -146]],
  },
  // the foot of Sedge Tor's 60 degree west face, where a playtester was held twice (docs/PLAYTHROUGH-R1.md, 22): the
  // Tor path runs below it
  { name: 'under Sedge Tor\'s west face', within: 30, pts: () => [[184, 203], [172, 206], [188, 214]] },
  // the long slope north of the ridge trail west of the saddle, where a playtester slid to (-48.8, -134) and ran out of
  // flame walking back (docs/PLAYTHROUGH-R1.md, 45)
  {
    name: 'below the ridge trail west of the saddle', within: 80,
    pts: () => [[-48.8, -134], [-44, -150], [-56, -150], [-42, -164], [-34, -168], [-30, -162], [-60, -160]],
  },
];
/** How far a walker may have to go from anywhere in a basin before it is up out of it (on a road, or 2.5 m up). */
const OUT_WITHIN = 40;

/** The 2 m grid round a basin: which steps are open, and from every point the way to the nearest road. */
class Ways {
  readonly nx: number; readonly nz: number;
  readonly h: Float32Array; readonly open: Uint8Array; readonly next: Int32Array; readonly dist: Float64Array;
  constructor(readonly w: SnagWorld, readonly x0: number, readonly z0: number, x1: number, z1: number, rides: V2[] = [], above = -Infinity) {
    this.nx = Math.ceil((x1 - x0) / G) + 1; this.nz = Math.ceil((z1 - z0) / G) + 1;
    const n = this.nx * this.nz, H = w.H;
    this.h = new Float32Array(n); this.open = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const [x, z] = this.xz(i);
      this.h[i] = stand(w, x, z);
      this.open[i] = !H.isHole(x, z) && room(w, x, this.h[i], z) ? 1 : 0;
    }
    const seeds: number[] = [];
    for (let i = 0; i < n; i++) { const [x, z] = this.xz(i); if (this.open[i] && ((roadDist(x, z) < -0.6 && this.h[i] > above) || rides.some(([rx, rz]) => Math.hypot(x - rx, z - rz) < 2.5))) seeds.push(i); }
    [this.dist, this.next] = this.search(seeds);
  }
  /** Dijkstra out from `seeds`, backwards along the steps a walker can take: how far, and the next step, from each point. */
  search(seeds: number[]): [Float64Array, Int32Array] {
    const n = this.nx * this.nz;
    const dist = new Float64Array(n).fill(Infinity), next = new Int32Array(n).fill(-1);
    const heap: [number, number][] = [];
    const push = (d: number, i: number) => {
      heap.push([d, i]);
      for (let k = heap.length - 1; k > 0;) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; }
    };
    const pop = (): [number, number] => {
      const top = heap[0], last = heap.pop()!;
      if (heap.length) {
        heap[0] = last;
        for (let k = 0; ;) {
          const l = k * 2 + 1, r = l + 1; let m = k;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m;
        }
      }
      return top;
    };
    for (const i of seeds) { dist[i] = 0; push(0, i); }
    while (heap.length) {
      const [d, j] = pop();
      if (d > dist[j]) continue;
      const jx = j % this.nx, jz = (j / this.nx) | 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue;
        const ix = jx + dx, iz = jz + dz;
        if (ix < 0 || iz < 0 || ix >= this.nx || iz >= this.nz) continue;
        const i = iz * this.nx + ix;
        if (!this.open[i]) continue;
        const nd = d + Math.hypot(dx, dz) * G;
        if (nd >= dist[i] || !this.step(i, j)) continue;
        dist[i] = nd; next[i] = j; push(nd, i);
      }
    }
    return [dist, next];
  }
  xz(i: number): V2 { return [this.x0 + (i % this.nx) * G, this.z0 + ((i / this.nx) | 0) * G]; }
  at(x: number, z: number): number {
    const ix = Math.round((x - this.x0) / G), iz = Math.round((z - this.z0) / G);
    return ix < 0 || iz < 0 || ix >= this.nx || iz >= this.nz ? -1 : iz * this.nx + ix;
  }
  /** Can a walker go from point i to its neighbour j? (Down anything; up no steeper than CLIMB; nothing in the way.) */
  step(i: number, j: number): boolean {
    const [ax, az] = this.xz(i), [bx, bz] = this.xz(j), H = this.w.H;
    const len = Math.hypot(bx - ax, bz - az), k = Math.ceil(len / 0.5);
    let prev = this.h[i];
    for (let s = 1; s <= k; s++) {
      const x = ax + ((bx - ax) * s) / k, z = az + ((bz - az) * s) / k, y = stand(this.w, x, z);
      if (H.isHole(x, z) || (y - prev) / (len / k) > CLIMB) return false;
      // climbing on bare land: the ground's own pitch, any way it faces, is what the hero's feet meet
      if (y > prev + 0.02 && y - H.h(x, z) < 0.05 && H.slope(x, z) > STEEP) return false;
      prev = y;
    }
    for (const u of [0.25, 0.5, 0.75]) {
      const mx = ax + (bx - ax) * u, mz = az + (bz - az) * u;
      if (!room(this.w, mx, stand(this.w, mx, mz), mz)) return false;
    }
    return true;
  }
  /** The way from (x,z) to a road (or along another search's steps), as points, or null. */
  way(x: number, z: number, dist = this.dist, next = this.next): V2[] | null {
    let i = this.at(x, z);
    if (i < 0) return null;
    // start from the nearest open grid point that has a way
    if (!Number.isFinite(dist[i])) {
      let best = -1, bd = Infinity;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const j = i + dz * this.nx + dx;
        if (j >= 0 && j < dist.length && Number.isFinite(dist[j]) && dist[j] < bd) { bd = dist[j]; best = j; }
      }
      if (best < 0) return null;
      i = best;
    }
    const out: V2[] = [[x, z]];
    for (let k = 0; i >= 0 && k < 2000; k++, i = next[i]) out.push(this.xz(i));
    return out;
  }
  /** A picture of a patch: '#' no room, ' ' no way to a road, '=' road, else metres to a road in tens. */
  map(x0: number, z0: number, x1: number, z1: number): string {
    const rows: string[] = [];
    for (let z = z0; z <= z1; z += G) {
      let row = `${String(z).padStart(5)} `;
      for (let x = x0; x <= x1; x += G) {
        const i = this.at(x, z);
        row += i < 0 ? '?' : !this.open[i] ? '#' : !Number.isFinite(this.dist[i]) ? ' ' : this.dist[i] === 0 ? '=' : String(Math.min(9, Math.floor(this.dist[i] / 10)));
      }
      rows.push(row);
    }
    return rows.join('\n');
  }
}
const WAYMAP = import.meta.env?.WAYMAP as string | undefined;

let w: SnagWorld;
beforeAll(async () => { w = await buildSnagWorld(); }, 60000);

describe('every drop has a way out', () => {
  for (const b of BASINS) {
    it(`${b.name}: from every point in it a walker walks back to a road`, () => {
      const pts = b.pts(w);
      expect(pts.length, `${b.name} has points`).toBeGreaterThan(0);
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (const [x, z] of pts) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
      const ways = new Ways(w, Math.floor(x0 - 60), Math.floor(z0 - 60), x1 + 60, z1 + 60, b.rides, b.above);
      // WAYMAP="x0,z0,x1,z1" draws that patch of the grid
      if (WAYMAP) { const [a, b2, c, d] = WAYMAP.split(',').map(Number); console.info(`${b.name}\n${ways.map(a, b2, c, d)}`); }
      // out of it: on a road or ride, or on dry land 3 m clear of the water's edge with a way on from there
      const [outDist, outNext] = ways.search(ways.dist.reduce<number[]>((a, d, i) => {
        // (a dry pit like the quarry is only out by its road or rides)
        if (d === 0 || (!b.rides && Number.isFinite(d) && !wetNear(w, ...ways.xz(i), 3))) a.push(i);
        return a;
      }, []));
      const stuck: string[] = [];
      let longest = 0, longestOut = 0;
      for (const [x, z] of pts) {
        const at = `${x.toFixed(0)},${z.toFixed(0)}`;
        const first = ways.way(x, z, outDist, outNext);
        if (!first) { stuck.push(`${at}: no way up within 60 m`); continue; }
        const exit = first[first.length - 1], rest = ways.way(exit[0], exit[1])!;
        const out = new Line(first).len, all = out + new Line(rest).len;
        longest = Math.max(longest, all); longestOut = Math.max(longestOut, out);
        if (out > (b.within ?? OUT_WITHIN)) stuck.push(`${at}: the nearest way up is ${out.toFixed(0)} m off`);
        // walked in two goes, up out of it and then on to the road, so a way that doubles back is not misread; a walker
        // held on the way (by a post it ran straight at, cutting a corner) looks again from where it stands, twice
        legs: for (const [k, start] of [[0, first], [1, rest.slice(1)]] as [number, V2[]][]) {
          let leg = start, y: number | undefined;
          for (let tries = 0; tries < 3; tries++) {
            if (leg.length < 2 || new Line(leg).len < 1.5) continue legs;
            const l = new Line(leg);
            const r = walkLine(w, b.name, l, { skip: 0, judge: false, arrive: 1.5, maxSeconds: l.len / 2 + 10, record: true, startY: y });
            if (r.arrived) continue legs;
            const [px, py, pz] = r.path[r.path.length - 1] ?? [x, 0, z];
            const again = k === 0 ? ways.way(px, pz, outDist, outNext) : ways.way(px, pz);
            if (tries < 2 && again) { leg = again; y = py + 0.05; continue; }
            const [cx, cz] = l.at(l.project(px, pz, 0, 1e9) + 2), d = Math.hypot(cx - px, cz - pz) || 1;
            stuck.push(`${at}: the walker did not get ${k === 0 ? 'out' : 'on to the road'} along its ${l.len.toFixed(0)} m way (held at ${px.toFixed(1)},${pz.toFixed(1)} y ${py.toFixed(1)}: ${cause(w, px, py, pz, (cx - px) / d, (cz - pz) / d)})`);
            break legs;
          }
        }
      }
      if (SHOW) console.info(`WAYOUT| ${b.name}: ${pts.length} points, ${stuck.length} stuck, out within ${longestOut.toFixed(0)} m, longest way to a road ${longest.toFixed(0)} m\n${stuck.map((s) => `WAYOUT|   ${s}`).join('\n')}`);
      expect(stuck).toEqual([]);
    }, 240000);
  }
});
