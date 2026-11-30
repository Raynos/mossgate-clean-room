import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../core/math';
import { COURSES, type CourseId } from '../data/roster';
import { Sim } from '../sim/sim';
import { ARCHERY_SCORE, COURSES_AT, COURSE_PACE } from './data/population';
import {
  bounceSpeed, distToPath, fmtClock, fmtSplit, GateSeq, inGate, landsOnCap, medalOf, nextMedal, pathFractions, RailPath,
  segHits, slidePos, steer, swingGrab, swingPeriod, swingStep, swingVel, targetPoints, zipStep, type P3,
} from './rigmath';

describe('rope lift', () => {
  it('eases in, cruises at speed and pulls up gently at the far end', () => {
    const st = { s: 0, v: 1.2 };
    let t = 0, top = 0, arrived = false;
    const vs: number[] = [];
    while (!arrived && t < 60) { arrived = zipStep(st, 1 / 60, 80, 9); t += 1 / 60; top = Math.max(top, st.v); vs.push(st.v); }
    expect(arrived).toBe(true);
    expect(top).toBeCloseTo(9, 3);
    expect(vs[5]).toBeLessThan(3); // still getting going a tenth of a second in
    expect(st.v).toBeLessThan(2); // arrives slowly
    expect(t).toBeGreaterThan(80 / 9);
    expect(t).toBeLessThan(80 / 9 + 3);
  });
  it('a short rope never reaches cruising speed but still arrives', () => {
    const st = { s: 0, v: 1.2 };
    let n = 0;
    while (!zipStep(st, 1 / 60, 4, 12) && n < 1000) n++;
    expect(n).toBeLessThan(1000);
    expect(st.s).toBe(4);
  });
});

describe('swinging root', () => {
  it('swings with the period of a pendulum', () => {
    const L = 5, st = { th: 0.1, w: 0 };
    // time to the first crossing back through the other extreme (half a period)
    let t = 0, prevW = 0, flips = 0, half = 0;
    while (t < 20 && flips < 2) { prevW = st.w; swingStep(st, 1 / 120, L, 0, 0); t += 1 / 120; if (prevW !== 0 && Math.sign(prevW) !== Math.sign(st.w)) { flips++; if (flips === 1) half = t; } }
    expect(half * 2).toBeCloseTo(swingPeriod(L), 1);
  });
  it('dies down on its own and grows when pumped in time', () => {
    const free = { th: 0.8, w: 0 }, pumped = { th: 0.8, w: 0 };
    let ampFree = 0, ampPumped = 0;
    for (let i = 0; i < 1200; i++) {
      swingStep(free, 1 / 60, 4, 0);
      swingStep(pumped, 1 / 60, 4, 4 * Math.sign(pumped.w));
      if (i > 900) { ampFree = Math.max(ampFree, Math.abs(free.th)); ampPumped = Math.max(ampPumped, Math.abs(pumped.th)); }
    }
    expect(ampFree).toBeLessThan(0.5);
    expect(ampPumped).toBeGreaterThan(0.9);
    expect(ampPumped).toBeLessThanOrEqual(1.35);
  });
  it('grabbing keeps the speed you came in with, and letting go gives it back', () => {
    const st = { th: 0, w: 0 };
    swingGrab(0, 4, 6, 0, 4, st);
    expect(st.th).toBeCloseTo(0);
    expect(st.w).toBeCloseTo(1.5);
    const v = swingVel(st, 4, { along: 0, up: 0 });
    expect(v.along).toBeCloseTo(6);
    expect(v.up).toBeCloseTo(0);
    // grabbed off to one side, moving up the arc
    swingGrab(2, 3.46, 1, 1, 4, st);
    expect(st.th).toBeCloseTo(Math.atan2(2, 3.46));
    expect(st.w).toBeGreaterThan(0);
  });
});

describe('toadstools', () => {
  it('throws harder when jump is held', () => {
    expect(bounceSpeed(14, false)).toBe(14);
    expect(bounceSpeed(14, true)).toBeCloseTo(16.1);
  });
  it('only catches feet coming down on the cap', () => {
    expect(landsOnCap(0.5, 0, 10.3, 10.05, true, 0, 10, 0, 1.5)).toBe(true);
    expect(landsOnCap(0.5, 0, 10.3, 10.05, false, 0, 10, 0, 1.5)).toBe(false); // rising through it
    expect(landsOnCap(2, 0, 10.3, 10.05, true, 0, 10, 0, 1.5)).toBe(false); // off the edge
    expect(landsOnCap(0, 0, 8, 7.9, true, 0, 10, 0, 1.5)).toBe(false); // underneath
  });
});

describe('rail path', () => {
  const pts: [number, number, number][] = [[0, 0, 0], [0, 0, 10], [10, 0, 20], [20, -2, 20]];
  const path = new RailPath(pts);
  const p: P3 = { x: 0, y: 0, z: 0 }, t: P3 = { x: 0, y: 0, z: 0 };
  it('starts and ends on its points and is a bit longer than the straight lines', () => {
    path.at(0, p); expect([p.x, p.y, p.z]).toEqual([0, 0, 0]);
    path.at(path.length, p); expect(p.x).toBeCloseTo(20); expect(p.y).toBeCloseTo(-2); expect(p.z).toBeCloseTo(20);
    const straight = 10 + Math.hypot(10, 10) + Math.hypot(10, 2);
    expect(path.length).toBeGreaterThan(straight * 0.98);
    expect(path.length).toBeLessThan(straight * 1.1);
  });
  it('passes through the middle points', () => {
    let best = Infinity;
    for (let s = 0; s <= path.length; s += 0.05) { path.at(s, p); best = Math.min(best, Math.hypot(p.x, p.z - 10)); }
    expect(best).toBeLessThan(0.05);
  });
  it('gives a unit tangent and turns left/right with the right sign', () => {
    path.at(1, p, t);
    expect(Math.hypot(t.x, t.y, t.z)).toBeCloseTo(1);
    expect(t.z).toBeGreaterThan(0.9);
    // heading +z then bending toward +x: yaw = atan2(x, z) grows
    expect(path.turn(12)).toBeGreaterThan(0);
  });
  it('clamps outside its ends and copes with a single point', () => {
    path.at(-5, p); expect(p.z).toBe(0);
    const one = new RailPath([[3, 4, 5]]);
    one.at(2, p, t);
    expect([p.x, p.y, p.z, one.length]).toEqual([3, 4, 5, 0]);
  });
  it('steering eases out, stays inside the sway and bumps off the edge', () => {
    const st = { o: 0, ov: 0 };
    let bumped = 0;
    for (let i = 0; i < 120; i++) bumped = Math.max(bumped, steer(st, 1, 1.5, 1 / 60));
    expect(st.o).toBeLessThanOrEqual(1.5);
    expect(st.o).toBeGreaterThan(1.2);
    expect(bumped).toBeGreaterThan(0);
    for (let i = 0; i < 400; i++) steer(st, 0, 1.5, 1 / 60);
    expect(Math.abs(st.o)).toBeLessThan(0.3);
  });
});

describe('gates', () => {
  it('a point counts when inside the sphere', () => {
    expect(inGate(1, 0.5, 1, 0, 0, 0, 2)).toBe(true);
    expect(inGate(1, 3, 1, 0, 0, 0, 2)).toBe(false);
  });
  it('runs a course in order', () => {
    const q = new GateSeq(5);
    expect(q.total).toBe(5);
    const seen: string[] = [];
    while (!q.done) { seen.push(`${q.next}${q.last ? '!' : ''}`); q.pass(); }
    expect(seen).toEqual(['0', '1', '2', '3', '4!']);
    expect(q.next).toBe(-1);
  });
  it('counts laps on a loop and finishes back at the first gate', () => {
    const n = COURSES_AT.boarrun!.gates.length;
    const q = new GateSeq(n, COURSE_PACE.laps);
    expect(q.total).toBe(n * 3 + 1);
    const events: [number, string][] = [];
    while (!q.done) { const before = q.lap; const e = q.pass(); if (e !== 'gate') events.push([before, e]); }
    expect(events).toEqual([[1, 'lap'], [2, 'lap'], [3, 'finish']]);
    expect(q.gateAt(q.total - 1)).toBe(0);
    expect(q.lap).toBe(3);
    q.reset();
    expect(q.lap).toBe(1);
    expect(q.after).toBe(1);
  });
  it('a course without gates is done at once', () => {
    const q = new GateSeq(0);
    expect(q.done).toBe(true);
    expect(q.next).toBe(-1);
  });
  it('splits read like a stopwatch', () => {
    expect(fmtSplit(-1.42)).toBe('−1.4 s');
    expect(fmtSplit(0.3)).toBe('+0.3 s');
    expect(fmtClock(61.5)).toBe('1:01.50');
    expect(pathFractions([0, 3, 3], [0, 0, 4])).toEqual([0, 3 / 7, 1]);
    expect(distToPath(5, 3, [0, 10], [0, 0])).toBeCloseTo(3);
  });
});

describe('medals', () => {
  it('lower is better for times', () => {
    const m = COURSES.stones.medals; // [60, 45, 34]
    expect(medalOf(61, m, false)).toBe(0);
    expect(medalOf(60, m, false)).toBe(1);
    expect(medalOf(45, m, false)).toBe(2);
    expect(medalOf(33.9, m, false)).toBe(3);
    expect(nextMedal(50, m, false)).toEqual({ medal: 2, need: 5 });
    expect(nextMedal(30, m, false)).toBeNull();
  });
  it('higher is better for points', () => {
    const m = COURSES.archery.medals; // [300, 550, 800]
    expect(medalOf(250, m, true)).toBe(0);
    expect(medalOf(300, m, true)).toBe(1);
    expect(medalOf(799, m, true)).toBe(2);
    expect(medalOf(1075, m, true)).toBe(3);
    expect(nextMedal(600, m, true)).toEqual({ medal: 3, need: 200 });
  });
  it('agrees with the sim on every course', () => {
    const sim = new Sim({ rng: mulberry32(3) });
    for (const id of Object.keys(COURSES) as CourseId[]) {
      const c = COURSES[id], scored = 'scored' in c && c.scored;
      for (const t of c.medals) for (const d of [-0.01, 0, 0.01]) expect(medalOf(t + d, c.medals, scored)).toBe(sim.medalFor(id, t + d));
    }
  });
});

describe('archery', () => {
  const def = COURSES_AT.archery!;
  it('a clean sweep of the green is the 1075 it was laid out for', () => {
    const total = def.targets!.reduce((a, t) => a + targetPoints(t, def.start[0], def.start[1], ARCHERY_SCORE), 0);
    expect(total).toBe(1075);
  });
  it('moving targets score double, far ones a bonus', () => {
    expect(targetPoints([0, 10, 1, 0.5, 0], 0, 0, ARCHERY_SCORE)).toBe(50);
    expect(targetPoints([0, 10, 1, 0.5, 1], 0, 0, ARCHERY_SCORE)).toBe(100);
    expect(targetPoints([0, 40, 1, 0.5, 0], 0, 0, ARCHERY_SCORE)).toBe(75);
  });
  it('an arrow step through a target counts, a near miss does not', () => {
    expect(segHits(0, 1, -1, 0, 1, 1, 0.2, 1.1, 0, 0.5)).toBe(true);
    expect(segHits(0, 1, -1, 0, 1, 1, 0.8, 1.1, 0, 0.5)).toBe(false);
    expect(segHits(0, 1, -3, 0, 1, -1, 0, 1, 0, 0.5)).toBe(false); // has not reached it yet
  });
  it('sliding targets stay on their 6 m rail', () => {
    for (let t = 0; t < 20; t += 0.1) expect(Math.abs(slidePos(t, 1.3))).toBeLessThanOrEqual(3);
  });
});
