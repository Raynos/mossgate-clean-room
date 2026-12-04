// The Unfinished Giant and the Quarry Run, walked without a renderer: the
// colliders' top surfaces (boxes, cylinders and ramps, as physics builds them)
// plus the terrain, checked along the climb, round each arena, under every
// spot the game scripts against, along the rope lifts and the bucket, and
// through the Quarry Run's gates.
import { beforeAll, describe, expect, it } from 'vitest';
import type { Collider, PropSet } from '../art/kit';
import { COURSES_AT } from '../game/data/population';
import { RAILS, ZIPLINES } from '../game/data/rigs';
import { RailPath } from '../game/rigmath';
import { BOWL_FLAME_H, buildGiant, GIANT, giantToWorld, PLINTH_H, ROPE_HANG, worldToGiant, type V3 } from './giant';
import { QUARRY_BUCKET, QUARRY_LIFT, QUARRY_RUN } from './giantQuarry';
import { Heights } from './heights';

const STEP = 0.5; // the character's autostep
const TOL = 0.4; // how close the floor must be to a point said to stand on it
const MAX_SLOPE = Math.tan((45 * Math.PI) / 180) + 0.02;
const HANG = 2.42; // the rider's feet below a rope lift's trolley (TROLLEY_HANDS + armsUp)

interface Slab { top: number; bottom: number }

/** Surfaces at an xz: every collider covering it, and the ground. */
class World {
  private grid = new Map<string, Collider[]>();
  constructor(readonly H: Heights, cols: Collider[]) {
    for (const c of cols) {
      const [x0, z0, x1, z1] = aabb(c);
      for (let gx = Math.floor(x0 / 4); gx <= Math.floor(x1 / 4); gx++) {
        for (let gz = Math.floor(z0 / 4); gz <= Math.floor(z1 / 4); gz++) {
          const k = `${gx},${gz}`;
          let l = this.grid.get(k);
          if (!l) this.grid.set(k, (l = []));
          l.push(c);
        }
      }
    }
  }
  slabs(x: number, z: number): Slab[] {
    const out: Slab[] = [{ top: this.H.h(x, z), bottom: -1e9 }];
    for (const c of this.grid.get(`${Math.floor(x / 4)},${Math.floor(z / 4)}`) ?? []) {
      const s = slabAt(c, x, z);
      if (s) out.push(s);
    }
    return out;
  }
  /** The floor under a body standing near y: the highest top no more than a step above it. */
  floor(x: number, z: number, y: number): number {
    let best = -1e9;
    for (const s of this.slabs(x, z)) if (s.top <= y + STEP && s.top > best) best = s.top;
    return best;
  }
  /** Is there any walkable top within tol of y (kerbs and props round an arena's edge do not count against it)? */
  anyFloor(x: number, z: number, y: number, tol = TOL): boolean {
    return this.slabs(x, z).some((s) => Math.abs(s.top - y) <= tol);
  }
  /** Anything solid between y0 and y1 within r of (x,z)? */
  blocked(x: number, z: number, y0: number, y1: number, r: number): boolean {
    const offs = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]];
    for (const [ox, oz] of offs) for (const s of this.slabs(x + ox, z + oz)) if (s.top > y0 && s.bottom < y1) return true;
    return false;
  }
}

function aabb(c: Collider): [number, number, number, number] {
  if (c.type === 'cyl') return [c.x - c.r, c.z - c.r, c.x + c.r, c.z + c.r];
  if (c.type === 'box') { const e = Math.hypot(c.hx, c.hz); return [c.x - e, c.z - e, c.x + e, c.z + e]; }
  const e = c.hw;
  return [Math.min(c.ax, c.bx) - e, Math.min(c.az, c.bz) - e, Math.max(c.ax, c.bx) + e, Math.max(c.az, c.bz) + e];
}

function slabAt(c: Collider, x: number, z: number): Slab | null {
  if (c.type === 'cyl') return Math.hypot(x - c.x, z - c.z) <= c.r ? { top: c.y + c.hh, bottom: c.y - c.hh } : null;
  if (c.type === 'box') {
    // physics turns a box by ry about y: local = R(-ry) · (p - centre)
    const dx = x - c.x, dz = z - c.z, cs = Math.cos(c.ry), sn = Math.sin(c.ry);
    const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
    return Math.abs(lx) <= c.hx && Math.abs(lz) <= c.hz ? { top: c.y + c.hy, bottom: c.y - c.hy } : null;
  }
  // a ramp's top face runs A→B along its centre line, hw to each side, level across
  const dx = c.bx - c.ax, dz = c.bz - c.az, L2 = dx * dx + dz * dz;
  if (L2 < 1e-9) return null;
  const t = ((x - c.ax) * dx + (z - c.az) * dz) / L2;
  if (t < 0 || t > 1) return null;
  const lat = Math.abs((x - c.ax) * dz - (z - c.az) * dx) / Math.sqrt(L2);
  if (lat > c.hw) return null;
  const top = c.ay + (c.by - c.ay) * t;
  const cosP = Math.sqrt(L2) / Math.hypot(Math.sqrt(L2), c.by - c.ay);
  return { top, bottom: top - c.thick / cosP };
}

/** Walk a polyline of feet positions on the real surfaces; returns the problems found. */
function walk(w: World, pts: V3[], o: { clearance?: boolean; tol?: number } = {}): string[] {
  const errs: string[] = [];
  const tol = o.tol ?? TOL;
  let prev: { x: number; z: number; f: number } | null = null;
  let anchor: { x: number; z: number; f: number } | null = null;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.25));
    for (let k = 0; k <= n; k++) {
      const t = k / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t;
      const f = w.floor(x, z, y);
      const at = `[${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}]`;
      if (Math.abs(f - y) > tol) errs.push(`unsupported at ${at}: floor ${f.toFixed(2)}`);
      if (prev && f - prev.f > STEP) errs.push(`step of ${(f - prev.f).toFixed(2)} at ${at}`);
      if (o.clearance !== false && w.blocked(x, z, f + 0.55, f + 1.7, 0.3)) errs.push(`blocked at ${at}`);
      if (!anchor) anchor = { x, z, f };
      const run = Math.hypot(x - anchor.x, z - anchor.z);
      if (run >= 1) {
        if (Math.abs(f - anchor.f) / run > MAX_SLOPE) errs.push(`slope ${((Math.atan(Math.abs(f - anchor.f) / run) * 180) / Math.PI).toFixed(0)}° at ${at}`);
        anchor = { x, z, f };
      }
      prev = { x, z, f };
    }
  }
  return [...new Set(errs)];
}

let H: Heights;
let ps: PropSet;
let w: World;
beforeAll(() => {
  H = new Heights();
  H.bakeSurface();
  ps = buildGiant(H);
  w = new World(H, ps.colliders);
});

describe('the Giant data', () => {
  it('has the four arenas and the crown in order, all big enough', () => {
    expect(GIANT.arenas.map((a) => a.id)).toEqual(['boots', 'knee', 'palm', 'shoulder', 'crown']);
    for (const a of GIANT.arenas.slice(0, 4)) expect(a.r * 2).toBeGreaterThanOrEqual(14);
    expect(GIANT.arenas[4].r * 2).toBeGreaterThanOrEqual(22);
    const h = GIANT.crown[1] - GIANT.entry[1];
    expect(h).toBeGreaterThanOrEqual(60);
    expect(h).toBeLessThanOrEqual(90);
  });
  it('has 3–4 chests, 8–12 wardens, a bowl per arena and two lifts', () => {
    expect(GIANT.chestSpots.length).toBeGreaterThanOrEqual(3);
    expect(GIANT.chestSpots.length).toBeLessThanOrEqual(4);
    expect(GIANT.wardenSpots.length).toBeGreaterThanOrEqual(8);
    expect(GIANT.wardenSpots.length).toBeLessThanOrEqual(12);
    expect(GIANT.braziers.length).toBe(GIANT.arenas.length);
    expect(GIANT.lifts.map((l) => [l.id, l.unlocksAt])).toEqual([['giant_lift_1', 'knee'], ['giant_lift_2', 'shoulder']]);
  });
  it('registers its rigs once, as asked', () => {
    for (const id of ['giant_lift_1', 'giant_lift_2']) {
      const z = ZIPLINES.filter((q) => q.id === id);
      expect(z.length).toBe(1);
      expect(z[0].speed).toBe(7);
      expect(z[0].twoWay).toBe(true);
    }
    const q = ZIPLINES.filter((z) => z.id === 'quarryrun_lift');
    expect(q.length).toBe(1);
    expect(q[0]).toMatchObject({ speed: 6, twoWay: true, label: 'Ride the rope lift' });
    const b = RAILS.filter((r) => r.id === 'quarryrun_bucket');
    expect(b.length).toBe(1);
    expect(b[0]).toMatchObject({ kind: 'bucket', speed: 6, sway: 0 });
  });
  it('builds the same thing every time', () => {
    const again = buildGiant(H);
    expect(again.colliders.length).toBe(ps.colliders.length);
    expect(JSON.stringify(again.colliders)).toBe(JSON.stringify(ps.colliders));
    for (const k of ['stone', 'wood', 'leaf', 'glowG'] as const) expect(again[k].vertexCount).toBe(ps[k].vertexCount);
  });
  it('stays under the triangle budget', () => {
    let tris = 0;
    for (const k of ['stone', 'wood', 'leaf', 'glowG'] as const) {
      if (!ps[k].vertexCount) continue;
      const geo = ps[k].build();
      tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
    }
    console.info(`giant + quarry: ${tris} triangles, ${ps.colliders.length} colliders`);
    expect(tris).toBeLessThanOrEqual(250_000);
  });
});

describe('the climb', () => {
  it('has route points no more than 6 m apart, from the entry to the crown', () => {
    const r = GIANT.route;
    expect(r[0]).toEqual(GIANT.entry);
    expect(r[r.length - 1]).toEqual(GIANT.crown);
    for (let i = 1; i < r.length; i++) expect(Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1], r[i][2] - r[i - 1][2])).toBeLessThanOrEqual(6);
  });
  it('can be walked: supported, no step over 0.5 m, no slope over 45°, head room all the way', () => {
    expect(walk(w, GIANT.route)).toEqual([]);
  });
  it('passes through every arena in order', () => {
    let from = 0;
    for (const a of GIANT.arenas) {
      const i = GIANT.route.findIndex((p, k) => k >= from && Math.hypot(p[0] - a.x, p[2] - a.z) < 1.5 && Math.abs(p[1] - a.y) < 0.5);
      expect(i, a.id).toBeGreaterThanOrEqual(0);
      from = i;
    }
  });
  it('gives every arena its full radius of floor', () => {
    for (const a of GIANT.arenas) {
      const bad: string[] = [];
      for (const f of [0, 0.25, 0.5, 0.75, 1]) {
        const n = f === 0 ? 1 : 32;
        for (let i = 0; i < n; i++) {
          const ang = (i / n) * Math.PI * 2, x = a.x + Math.cos(ang) * a.r * f, z = a.z + Math.sin(ang) * a.r * f;
          if (!w.anyFloor(x, z, a.y)) bad.push(`${f}@${i}`);
        }
      }
      expect(bad, a.id).toEqual([]);
    }
  });
  it('stands every chest, warden, bowl and lift end on something', () => {
    for (const c of GIANT.chestSpots) expect(w.anyFloor(c.x, c.z, c.y), `chest ${c.x},${c.z}`).toBe(true);
    for (const s of GIANT.wardenSpots) {
      expect(w.anyFloor(s.x, s.z, s.y, 0.05), `warden plinth ${s.x},${s.z}`).toBe(true);
      // and the floor round the plinth is there too
      for (const [ox, oz] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) expect(w.anyFloor(s.x + ox, s.z + oz, s.y - PLINTH_H) || w.anyFloor(s.x + ox, s.z + oz, s.y - PLINTH_H + 0.42, 0.1), `warden floor ${s.x},${s.z}`).toBe(true);
    }
    for (const b of GIANT.braziers) expect(w.anyFloor(b.x, b.z, b.y - BOWL_FLAME_H), `bowl ${b.x},${b.z}`).toBe(true);
    for (const l of GIANT.lifts) {
      for (const f of [l.aFoot, l.bFoot]) expect(w.anyFloor(f[0], f[2], f[1]), `${l.id} foot ${f}`).toBe(true);
      expect(l.a[1] - l.aFoot[1]).toBeCloseTo(ROPE_HANG, 5);
      expect(Math.hypot(l.a[0] - l.aFoot[0], l.a[2] - l.aFoot[2])).toBeLessThan(1.2);
      expect(Math.hypot(l.b[0] - l.bFoot[0], l.b[2] - l.bFoot[2])).toBeLessThan(1.2);
    }
    // the bowls stand in their arenas
    GIANT.braziers.forEach((b, i) => { const a = GIANT.arenas[i]; expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThanOrEqual(a.r + 1); });
  });
  it('keeps the chests off the main path', () => {
    for (const c of GIANT.chestSpots) {
      const d = Math.min(...GIANT.route.map((p) => Math.hypot(p[0] - c.x, p[1] - c.y, p[2] - c.z)));
      expect(d).toBeGreaterThan(2.5);
    }
  });
  it('rides each rope lift clear of the Giant', () => {
    for (const l of GIANT.lifts) expect(rideClear(w, l.a, l.b), l.id).toEqual([]);
  });
  it('puts the crown just below the beacon, in front of the cliff', () => {
    const [lx, , lz] = worldToGiant(GIANT.crown[0], GIANT.crown[1], GIANT.crown[2]);
    expect(lz).toBeGreaterThan(5);
    expect(Math.abs(lx)).toBeLessThan(20);
  });
  it('builds the stair tower\'s stone flights solid to the floor, and still walks up their treads', () => {
    const at = (x: number, y: number, z: number): V3 => {
      const p = giantToWorld(x, y, z);
      return y === 0 ? [p[0], H.h(p[0], p[2]), p[2]] : p;
    };
    // on the floor beside each flight's middle a body meets stone (they were drawn solid but walked through)
    for (const lx of [33.5, 38.5]) for (const lz of [9, 12, 15]) {
      const [x, y, z] = at(lx, 0, lz);
      expect(w.blocked(x, z, y + 0.55, y + 1.7, 0.3), `${lx},${lz}`).toBe(true);
    }
    // up the first flight from its foot on the floor, along the landing, and up the second to the plank deck
    const up: V3[] = [at(33.5, 0, 20.5), at(33.5, 0, 18.5), at(33.5, 8.5, 6.5), at(33.5, 8.5, 5), at(38.5, 8.5, 5),
      at(38.5, 8.5, 6.5), at(38.5, 17, 18.5), at(38.5, 17, 20)];
    expect(walk(w, up)).toEqual([]);
  });
});

/** Ride a rope from a to b: the hanging body must not pass through anything solid except at the ends. */
function rideClear(w: World, a: V3, b: V3): string[] {
  const errs: string[] = [];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.ceil(L / 0.25);
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = t * L;
    if (s < 1.2 || L - s < 1.2) continue;
    const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t - HANG, z = a[2] + (b[2] - a[2]) * t;
    if (w.blocked(x, z, y + 0.1, y + HANG, 0.3)) errs.push(`hits something at [${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}]`);
  }
  return [...new Set(errs)].slice(0, 8);
}

describe('the Quarry Run', () => {
  const c = COURSES_AT.quarryrun!;
  const gate = (i: number): V3 => [c.gates[i].x, H.h(c.gates[i].x, c.gates[i].z) + c.gates[i].y, c.gates[i].z];
  /** feet on the floor along a straight leg */
  const leg = (ax: number, az: number, bx: number, bz: number): V3[] => {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5)), out: V3[] = [];
    for (let i = 0; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; out.push([x, w.floor(x, z, H.h(x, z) + 0.3), z]); }
    return out;
  };
  const nearest = (p: V3, path: V3[]): number => {
    let best = 1e9;
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i], b = path[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.2));
      for (let k = 0; k <= n; k++) { const t = k / n; best = Math.min(best, Math.hypot(a[0] + (b[0] - a[0]) * t - p[0], a[1] + (b[1] - a[1]) * t - p[1], a[2] + (b[2] - a[2]) * t - p[2])); }
    }
    return best;
  };
  const [sx, sz] = QUARRY_RUN.startRamp;

  it('climbs the gangway from the start to the lift deck', () => {
    const up: V3[] = [[c.start[0], H.h(c.start[0], c.start[1]), c.start[1]], [sx, H.h(sx, sz) + 0.05, sz], ...QUARRY_RUN.gangway];
    expect(walk(w, up)).toEqual([]);
    expect(nearest(gate(0), up)).toBeLessThan(c.gates[0].r);
    expect(nearest(gate(1), up)).toBeLessThan(c.gates[1].r);
    // the gangway never sinks into the rock under its middle
    const gw = QUARRY_RUN.gangway;
    for (let i = 0; i < 2; i++) {
      const a = gw[i], b = gw[i + 1];
      for (let t = 0.02; t < 1; t += 0.02) { const x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t; expect(H.h(x, z)).toBeLessThan(a[1] + (b[1] - a[1]) * t); }
    }
  });
  it('rides the rope lift down the face from the deck to the floor', () => {
    const L = QUARRY_LIFT, top = QUARRY_RUN.liftTop, bot = QUARRY_RUN.liftBottom;
    expect(w.anyFloor(top[0], top[2], top[1])).toBe(true);
    expect(w.anyFloor(bot[0], bot[2], bot[1])).toBe(true);
    expect(Math.hypot(L.a[0] - top[0], L.a[2] - top[2])).toBeLessThan(2.4);
    expect(L.a[1] - top[1]).toBeCloseTo(2.5, 3);
    expect(L.b[1] - bot[1]).toBeCloseTo(2.5, 3);
    expect(rideClear(w, L.a, L.b)).toEqual([]);
    // the deck is walkable from the gangway to where you grab the rope
    expect(walk(w, [QUARRY_RUN.gangway[2], top])).toEqual([]);
  });
  it('can run the floor from the lift through gates 3 to 7 to the bucket without bumping into the dressing', () => {
    const bot = QUARRY_RUN.liftBottom, p0 = QUARRY_BUCKET.pts[0];
    const g = c.gates.map((q) => [q.x, q.z] as [number, number]);
    const pts: [number, number][] = [[bot[0], bot[2]], g[2], g[3], g[4], g[5], ...QUARRY_RUN.roundTheTip, g[6], [p0[0], p0[2]]];
    const floor: V3[] = [];
    for (let i = 0; i < pts.length - 1; i++) floor.push(...leg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]));
    expect(walk(w, floor)).toEqual([]);
    for (let k = 2; k <= 6; k++) expect(nearest(gate(k), floor), `gate ${k + 1}`).toBeLessThan(1);
    expect(Math.hypot(bot[0] - c.gates[2].x, bot[2] - c.gates[2].z)).toBeLessThan(6);
    expect(Math.hypot(p0[0] - c.gates[6].x, p0[2] - c.gates[6].z)).toBeLessThan(6);
  });
  it('lifts the bucket up the west face clear of the rock and onto the landing', () => {
    const P = QUARRY_BUCKET.pts;
    expect(w.anyFloor(P[0][0], P[0][2], P[0][1])).toBe(true);
    const path = new RailPath(P);
    const errs: string[] = [];
    const p = { x: 0, y: 0, z: 0 };
    for (let s = 1.5; s < path.length - 1.5; s += 0.25) {
      path.at(s, p);
      // the bucket is 0.7 m round its rope; its rim and the rider above it
      if (w.blocked(p.x, p.z, p.y + 0.05, p.y + 2, 0.7)) errs.push(`bucket hits at [${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}]`);
    }
    expect([...new Set(errs)].slice(0, 8)).toEqual([]);
    const T = QUARRY_RUN.bucketTop, end = P[P.length - 1];
    expect(w.anyFloor(T[0], T[2], T[1])).toBe(true);
    expect(Math.abs(end[1] - T[1])).toBeLessThan(0.3);
  });
  it('walks off the bucket landing through gates 8 and 9 back to the start', () => {
    const T = QUARRY_RUN.bucketTop, [R, E] = QUARRY_RUN.bucketExit;
    const off: V3[] = [T, R, E];
    expect(walk(w, off)).toEqual([]);
    expect(nearest(gate(7), off)).toBeLessThan(c.gates[7].r);
    const back = leg(E[0], E[2], c.gates[8].x, c.gates[8].z).concat(leg(c.gates[8].x, c.gates[8].z, c.start[0], c.start[1]));
    expect(walk(w, back)).toEqual([]);
    expect(nearest(gate(8), back)).toBeLessThan(1);
  });
});
