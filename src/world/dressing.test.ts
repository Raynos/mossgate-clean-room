// Proves the hills' dressing sits right on the baked land: inside the cube,
// clear of the holes the lead cuts, off the roads, off the course lines, every
// course's gates joined up, every rig it registers anchored to something solid,
// and the whole lot inside its triangle budget.
import { describe, expect, it } from 'vitest';
import type { Collider } from '../art/kit';
import { segDist } from '../core/math';
import { CHESTS, COLLECTIBLE_SPOTS, COURSES_AT, ELITE_SPOTS, FIELD_NPCS } from '../game/data/population';
import { RAILS, ZIPLINES } from '../game/data/rigs';
import { waterAt } from '../render/water';
import { STONE_TOP, SINKHOLE, steppingStones } from './dressing-bog';
import { BARROW_TRENCH } from './dressing-downs';
import { MILLRACE_RAIL } from './dressing-meadow';
import { CRAG_GOAT_PATH, CRAG_ROPES } from './dressing-ridge';
import { OAK_HOLE } from './dressing-thicket';
import { buildDressingParts } from './dressing';
import { DRESSING_CLEARINGS } from './dressing-clearings';
import { CLEARINGS } from './flora';
import { FIRE_XZ } from './fires';
import { Heights } from './heights';
import { HALF, ROADS } from './layout';

const H = new Heights();
H.bakeSurface();
const { ps, parts } = buildDressingParts(H);
const cols = ps.colliders;
const partOf = (i: number) => parts.find((p) => i >= p.colliders[0] && i < p.colliders[1])?.name ?? '?';
const GIANT = { x: 170, z: -165, r: 75 };

// ------------------------------------------------------------------ collider geometry
/** Horizontal distance from (x,z) to the collider's footprint (<= 0 inside). */
function foot(c: Collider, x: number, z: number): number {
  if (c.type === 'cyl') return Math.hypot(x - c.x, z - c.z) - c.r;
  if (c.type === 'box') {
    const dx = x - c.x, dz = z - c.z, co = Math.cos(c.ry), si = Math.sin(c.ry);
    const lx = dx * co - dz * si, lz = dx * si + dz * co;
    const ox = Math.abs(lx) - c.hx, oz = Math.abs(lz) - c.hz;
    return ox > 0 || oz > 0 ? Math.hypot(Math.max(ox, 0), Math.max(oz, 0)) : Math.max(ox, oz);
  }
  return segDist(x, z, c.ax, c.az, c.bx, c.bz)[0] - c.hw;
}
/** [bottom, top] of the collider over (x,z), assuming (x,z) is inside its footprint. */
function span(c: Collider, x: number, z: number): [number, number] {
  if (c.type === 'cyl') return [c.y - c.hh, c.y + c.hh];
  if (c.type === 'box') return [c.y - c.hy, c.y + c.hy];
  const [, t] = segDist(x, z, c.ax, c.az, c.bx, c.bz);
  const y = c.ay + (c.by - c.ay) * t;
  return [y - c.thick, y];
}
const rampSlope = (c: Collider) => (c.type === 'ramp' ? Math.atan2(Math.abs(c.by - c.ay), Math.hypot(c.bx - c.ax, c.bz - c.az)) : 0);
/** Footprint's farthest horizontal reach from its centre (for bounds checks). */
function corners(c: Collider): [number, number][] {
  if (c.type === 'cyl') return [[c.x - c.r, c.z - c.r], [c.x + c.r, c.z + c.r]];
  if (c.type === 'box') { const r = Math.hypot(c.hx, c.hz); return [[c.x - r, c.z - r], [c.x + r, c.z + r]]; }
  return [[c.ax - c.hw, c.az - c.hw], [c.bx + c.hw, c.bz + c.hw]];
}
const near = (x: number, z: number, pad = 0) => cols.map((c, i) => [c, i] as const).filter(([c]) => foot(c, x, z) <= pad);

// ------------------------------------------------------------------ a little walker
/**
 * Walk the straight line from A to B (feet at `ya` to start) and say whether a
 * hero can follow it: step up onto anything within a jump (1.3 m), walk ramps
 * no steeper than 56°, fall off edges, never pass through a collider.
 */
function walk(ax: number, az: number, ya: number, bx: number, bz: number, yb: number, tol = 1.5): string | null {
  const len = Math.hypot(bx - ax, bz - az);
  const n = Math.max(2, Math.ceil(len / 0.25));
  let y = ya, lastGround = H.h(ax, az);
  for (let i = 1; i <= n; i++) {
    const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
    const g = H.h(x, z);
    const here = near(x, z);
    const surf: number[] = [g];
    for (const [c] of here) { if (rampSlope(c) <= (56 * Math.PI) / 180 + 1e-6) surf.push(span(c, x, z)[1]); }
    const reach = surf.filter((s) => s <= y + 1.3);
    if (!reach.length) return `wall of ground at ${x.toFixed(1)},${z.toFixed(1)} (${(Math.min(...surf) - y).toFixed(1)} m up)`;
    const ny = Math.max(...reach);
    if (ny === g && g - lastGround > 1.48 * 0.25 * 1.6 && g > y + 0.05) return `ground too steep at ${x.toFixed(1)},${z.toFixed(1)}`;
    for (const [c, k] of here) {
      const [b, top] = span(c, x, z);
      if (top > ny + 0.06 && b < ny + 1.45) return `blocked by ${partOf(k)} ${c.type} at ${x.toFixed(1)},${z.toFixed(1)} (feet ${ny.toFixed(1)}, top ${top.toFixed(1)})`;
    }
    y = ny; lastGround = g;
  }
  return Math.abs(y - yb) <= tol ? null : `arrives at ${y.toFixed(1)}, wanted ${yb.toFixed(1)}`;
}

// ------------------------------------------------------------------ bounds and exclusions
describe('the dressing stays where it may', () => {
  it('every collider and spot is finite and inside the cube', () => {
    const bad: string[] = [];
    cols.forEach((c, i) => {
      const nums = Object.values(c).filter((v) => typeof v === 'number') as number[];
      if (!nums.every(Number.isFinite)) bad.push(`${partOf(i)} #${i} not finite`);
      for (const [x, z] of corners(c)) if (Math.abs(x) > HALF || Math.abs(z) > HALF) bad.push(`${partOf(i)} #${i} outside`);
      const ys = c.type === 'ramp' ? [c.ay, c.by] : [c.y];
      if (ys.some((y) => y < 0 || y > 500)) bad.push(`${partOf(i)} #${i} y out of the cube`);
    });
    for (const [k, s] of ps.spots) if (![s.x, s.y, s.z].every(Number.isFinite) || Math.abs(s.x) > HALF || Math.abs(s.z) > HALF || s.y < 0 || s.y > 500) bad.push(`spot ${k}`);
    expect(bad).toEqual([]);
    expect(cols.length).toBeGreaterThan(300);
  });

  it('keeps every collider clear of the holes and the trench the lead cuts, and out of the Giant’s quarry', () => {
    const bad: string[] = [];
    const T = BARROW_TRENCH;
    cols.forEach((c, i) => {
      // sample the footprint's distance at the hole centres
      if (foot(c, OAK_HOLE.x, OAK_HOLE.z) < OAK_HOLE.keep) bad.push(`${partOf(i)} ${c.type} ${foot(c, OAK_HOLE.x, OAK_HOLE.z).toFixed(2)} m from the oak hole`);
      if (foot(c, SINKHOLE.x, SINKHOLE.z) < SINKHOLE.keep) bad.push(`${partOf(i)} ${c.type} ${foot(c, SINKHOLE.x, SINKHOLE.z).toFixed(2)} m from the sinkhole`);
      if (foot(c, GIANT.x, GIANT.z) < GIANT.r) bad.push(`${partOf(i)} ${c.type} inside the Giant's circle`);
      // the trench: sample its floor plan densely
      for (let s = 0; s <= T.len; s += 0.25) for (let t = -T.w / 2; t <= T.w / 2; t += 0.25) {
        const x = T.x + T.dx * s + T.dz * t, z = T.z + T.dz * s - T.dx * t;
        if (foot(c, x, z) < 0) { bad.push(`${partOf(i)} ${c.type} inside the barrow trench at s=${s} t=${t}`); return; }
      }
    });
    for (const [k, s] of ps.spots) {
      if (Math.hypot(s.x - GIANT.x, s.z - GIANT.z) < GIANT.r) bad.push(`spot ${k} in the Giant's circle`);
      if (Math.hypot(s.x - SINKHOLE.x, s.z - SINKHOLE.z) < SINKHOLE.r) bad.push(`spot ${k} over the sinkhole`);
      if (Math.hypot(s.x - OAK_HOLE.x, s.z - OAK_HOLE.z) < OAK_HOLE.r) bad.push(`spot ${k} over the oak hole`);
    }
    expect(bad).toEqual([]);
  });

  it('blocks no road', () => {
    const bad: string[] = [];
    cols.forEach((c, i) => {
      for (const r of ROADS) for (let k = 0; k < r.pts.length - 1; k++) {
        const [ax, az] = r.pts[k], [bx, bz] = r.pts[k + 1];
        const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5);
        for (let j = 0; j <= n; j++) {
          const x = ax + ((bx - ax) * j) / n, z = az + ((bz - az) * j) / n;
          if (foot(c, x, z) < r.w - 0.05) { const [, top] = span(c, x, z); if (top > H.h(x, z) + 0.35) { bad.push(`${partOf(i)} ${c.type} at ${x.toFixed(0)},${z.toFixed(0)}`); return; } }
        }
      }
    });
    expect(bad).toEqual([]);
  });

  it('leaves fires, chests, folk, elites and collectibles room', () => {
    const bad: string[] = [];
    const clear = (what: string, x: number, z: number, pad: number, y0 = H.h(x, z), y1 = y0 + 1.6) => {
      for (const [c, i] of near(x, z, pad)) { const [b, t] = span(c, x, z); if (t > y0 + 0.35 && b < y1) bad.push(`${what}: ${partOf(i)} ${c.type}`); }
    };
    for (const [id, p] of Object.entries(FIRE_XZ)) clear(`fire ${id}`, p![0], p![1], 1.2);
    for (const c of CHESTS) clear(`chest ${c.id}`, c.x, c.z, 0.8);
    for (const [id, p] of Object.entries(FIELD_NPCS)) clear(`npc ${id}`, p![0], p![1], 0.6);
    for (const e of ELITE_SPOTS) clear(`elite ${e.elite}`, e.x, e.z, 0.8);
    for (const s of COLLECTIBLE_SPOTS) { const y = H.h(s.x, s.z) + s.lift; clear(`collectible ${s.id}`, s.x, s.z, 0.3, y - 0.4, y + 0.4); }
    expect(bad).toEqual([]);
  });
});

// ------------------------------------------------------------------ the courses
describe('every course’s gates are joined up', () => {
  const legs = (id: 'boarrun' | 'tumbledown' | 'canopy') => {
    const c = COURSES_AT[id]!;
    const pts = [{ x: c.start[0], z: c.start[1], y: 0 }, ...c.gates];
    if (id === 'boarrun') pts.push(c.gates[0]);
    return pts.slice(0, -1).map((p, i) => [p, pts[i + 1]] as const);
  };
  for (const id of ['boarrun', 'tumbledown', 'canopy'] as const) {
    it(`${id}: each leg is runnable, climbable and jumpable on the ideal line`, () => {
      const bad: string[] = [];
      legs(id).forEach(([p, q], i) => {
        const why = walk(p.x, p.z, H.h(p.x, p.z) + p.y, q.x, q.z, H.h(q.x, q.z) + q.y);
        if (why) bad.push(`leg ${i}: ${why}`);
      });
      expect(bad).toEqual([]);
    });
  }

  it('canopy: the bridges, ladders and nets are no steeper than a hero can climb', () => {
    const steep = parts.find((p) => p.name === 'canopy_walk')!;
    for (let i = steep.colliders[0]; i < steep.colliders[1]; i++) expect(rampSlope(cols[i])).toBeLessThanOrEqual((56 * Math.PI) / 180);
  });

  it('crag: ground, ropes and the goat path join start to bench', () => {
    const c = COURSES_AT.crag!;
    const g = c.gates;
    const at = (q: { x: number; z: number }) => H.h(q.x, q.z);
    expect(walk(c.start[0], c.start[1], H.h(c.start[0], c.start[1]), g[0].x, g[0].z, at(g[0]) + 0.2)).toBeNull();
    // gate 1 → 2 and 3 → 4 by rope: each rope's ends hang over the ledges at those gates
    for (const [rope, from, to] of [[CRAG_ROPES[0], g[0], g[1]], [CRAG_ROPES[1], g[2], g[3]]] as const) {
      expect(Math.hypot(rope.a[0] - from.x, rope.a[2] - from.z)).toBeLessThan(from.r);
      expect(Math.hypot(rope.b[0] - to.x, rope.b[2] - to.z)).toBeLessThan(to.r);
      expect(rope.a[1] - (at(from) + 0.2)).toBeGreaterThan(0.3);
      expect(rope.a[1] - (at(from) + 0.2)).toBeLessThan(1.6);
      expect(rope.b[1] - (at(to) + 0.2)).toBeGreaterThan(0.3);
      expect(rope.b[1] - (at(to) + 0.2)).toBeLessThan(1.6);
    }
    // gate 2 → 3 along the goat path's zig-zag
    const gp = CRAG_GOAT_PATH;
    expect(Math.hypot(gp[0][0] - g[1].x, gp[0][1] - g[1].z)).toBeLessThan(g[1].r);
    expect(Math.hypot(gp[gp.length - 1][0] - g[2].x, gp[gp.length - 1][1] - g[2].z)).toBeLessThan(g[2].r);
    for (let i = 0; i < gp.length - 1; i++) {
      const [ax, az] = gp[i], [bx, bz] = gp[i + 1];
      expect(walk(ax, az, H.h(ax, az) + 0.2, bx, bz, H.h(bx, bz) + 0.2), `goat path ${i}`).toBeNull();
    }
    // gate 4 → 5 across the top
    expect(walk(g[3].x, g[3].z, at(g[3]) + 0.2, g[4].x, g[4].z, at(g[4]))).toBeNull();
  });

  it('stones: a stone (tops 0.35 m above the water) or dry land every 2.5–3.8 m along the line', () => {
    const c = COURSES_AT.stones!;
    const st = steppingStones(H);
    let px = c.start[0], pz = c.start[1];
    const bad: string[] = [];
    for (const s of st) {
      const d = Math.hypot(s.x - px, s.z - pz);
      if (d < 2.5 || d > 3.8) bad.push(`hop of ${d.toFixed(2)} m to ${s.x.toFixed(1)},${s.z.toFixed(1)}`);
      if (s.wet) {
        const top = near(s.x, s.z).map(([k]) => span(k, s.x, s.z)[1]).filter((y) => Math.abs(y - STONE_TOP) < 0.01);
        if (!top.length) bad.push(`no stone collider at ${s.x.toFixed(1)},${s.z.toFixed(1)}`);
      }
      px = s.x; pz = s.z;
    }
    for (const q of c.gates) if (!st.some((s) => Math.hypot(s.x - q.x, s.z - q.z) < 0.01)) bad.push(`no stone at gate ${q.x},${q.z}`);
    expect(bad).toEqual([]);
    expect(st.filter((s) => s.wet).length).toBeGreaterThan(35);
  });

  it('archery: every target can be seen from the shooting line, and nothing stands in a lane', () => {
    const c = COURSES_AT.archery!;
    const [sx, sz] = [c.start[0], c.start[1]];
    const sy = H.h(sx, sz) + 1.4;
    const bad: string[] = [];
    for (const [tx, tz, ty] of c.targets!) {
      const ey = H.h(tx, tz) + ty;
      const len = Math.hypot(tx - sx, tz - sz);
      for (let d = 1; d < len - 1.6; d += 0.25) {
        const t = d / len, x = sx + (tx - sx) * t, z = sz + (tz - sz) * t, y = sy + (ey - sy) * t;
        for (const [k, i] of near(x, z)) { const [b, top] = span(k, x, z); if (b < y && top > y) { bad.push(`target ${tx},${tz}: ${partOf(i)} ${k.type} at ${x.toFixed(1)},${z.toFixed(1)}`); break; } }
      }
    }
    expect([...new Set(bad)]).toEqual([]);
  });

  it('millrace: nothing solid in the barrel’s way', () => {
    const p = MILLRACE_RAIL.pts;
    const bad: string[] = [];
    for (let i = 0; i < p.length - 1; i++) {
      const n = Math.ceil(Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][2] - p[i][2]) / 0.4);
      for (let j = 0; j <= n; j++) {
        const t = j / n, x = p[i][0] + (p[i + 1][0] - p[i][0]) * t, z = p[i][2] + (p[i + 1][2] - p[i][2]) * t, y = p[i][1] + (p[i + 1][1] - p[i][1]) * t;
        for (const [k, ci] of near(x, z, 0.4)) { const [b, top] = span(k, x, z); if (b < y + 1.6 && top > y + 0.2) bad.push(`${partOf(ci)} ${k.type} at ${x.toFixed(1)},${z.toFixed(1)}`); }
      }
    }
    expect([...new Set(bad)]).toEqual([]);
  });

  it('millrace: the barrel rail passes through every gate at the water line', () => {
    const c = COURSES_AT.millrace!;
    const p = MILLRACE_RAIL.pts;
    expect(Math.hypot(p[0][0] - c.start[0], p[0][2] - c.start[1])).toBeLessThan(1);
    for (const q of c.gates) {
      let best = 1e9;
      for (let i = 0; i < p.length - 1; i++) best = Math.min(best, segDist(q.x, q.z, p[i][0], p[i][2], p[i + 1][0], p[i + 1][2])[0]);
      expect(best, `gate ${q.x},${q.z}`).toBeLessThan(q.r);
    }
    for (let i = 2; i < p.length; i++) {
      const w = waterAt(H, p[i][0], p[i][2]);
      expect(Math.abs(w - p[i][1]), `rail point ${i}`).toBeLessThan(0.3);
      if (i > 0) expect(Math.hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2])).toBeLessThan(9);
    }
  });
});

// ------------------------------------------------------------------ rigs
describe('the rigs this dressing registers', () => {
  const mine = [...ZIPLINES.filter((z) => z.id.startsWith('crag_')), ...RAILS.filter((r) => r.id === 'millrace_barrel')];
  it('are registered once each, with finite coordinates', () => {
    expect(ZIPLINES.filter((z) => z.id.startsWith('crag_')).length).toBe(CRAG_ROPES.length);
    expect(RAILS.filter((r) => r.id === 'millrace_barrel').length).toBe(1);
    for (const r of mine) {
      const pts = 'pts' in r ? r.pts : [r.a, r.b];
      for (const p of pts) expect(p.every(Number.isFinite)).toBe(true);
      expect(r.speed).toBeGreaterThan(0);
    }
    for (const z of CRAG_ROPES) { expect(z.speed).toBe(6); expect(z.twoWay).toBe(false); expect(z.label).toBe('Climb the rope'); }
    expect(MILLRACE_RAIL.speed).toBeCloseTo(3.6 * 1.6);
    expect(MILLRACE_RAIL.sway).toBe(1.6);
  });
  it('start within 3 m of walkable ground or a platform of ours', () => {
    for (const r of mine) {
      const [x, y, z] = 'pts' in r ? r.pts[0] : r.a;
      const tops = [H.h(x, z), ...near(x, z).map(([c]) => span(c, x, z)[1])];
      const d = Math.min(...tops.map((t) => Math.abs(y - t)));
      expect(d, r.id).toBeLessThan(3);
    }
  });
});

// ------------------------------------------------------------------ seats, budget, determinism
describe('the dressing as a whole', () => {
  it('asks flora to keep clear of every set piece', () => {
    const pieces = ['great_oak', 'canopy_walk', 'mill', 'archery', 'boar_run', 'tumbledown', 'crag', 'drift', 'sinkhole', 'barrow_door', 'ridge_shelter'];
    const clear = [...CLEARINGS, ...DRESSING_CLEARINGS];
    const bad: string[] = [];
    for (const p of parts) {
      if (!pieces.includes(p.name)) continue;
      for (let i = p.colliders[0]; i < p.colliders[1]; i++) {
        const c = cols[i];
        const pts: [number, number][] = c.type === 'ramp' ? [[c.ax, c.az], [c.bx, c.bz]] : [[c.x, c.z]];
        for (const [x, z] of pts) if (!clear.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r - 1)) bad.push(`${p.name} ${c.type} at ${x.toFixed(0)},${z.toFixed(0)}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('has seats for villagers, each on something solid', () => {
    const seats = [...ps.spots].filter(([k]) => k.startsWith('seat:'));
    expect(seats.length).toBeGreaterThanOrEqual(20);
    for (const [k, s] of seats) {
      const tops = [H.h(s.x, s.z), ...near(s.x, s.z, 0.3).map(([c]) => span(c, s.x, s.z)[1])];
      expect(Math.min(...tops.map((t) => Math.abs(s.y - t))), k).toBeLessThan(1.3);
    }
  });
  it('stays under its triangle budget', () => {
    let tris = 0;
    for (const g of [ps.stone, ps.wood, ps.leaf, ps.oldOak, ps.turf, ps.glowG]) { const b = g.build(); tris += (b.index ? b.index.count : b.getAttribute('position').count) / 3; }
    console.info(`dressing: ${tris} triangles, ${cols.length} colliders, ${ps.spots.size} spots`);
    expect(tris).toBeLessThan(450_000);
  });
  it('is deterministic', () => {
    const again = buildDressingParts(H).ps;
    expect(JSON.stringify(again.colliders)).toBe(JSON.stringify(cols));
    expect(again.wood.vertexCount).toBe(ps.wood.vertexCount);
  });
});
