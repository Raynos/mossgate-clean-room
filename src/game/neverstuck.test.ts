// Never stuck, round two (docs/SAVES.md): the holes an adversarial review found in the first save fix, each held
// here. The world is the browser's: snagwalk.ts builds it through the same functions the game does, the
// thistles, the course posts, the Long Stair's bar and a Thornring hedge included (placed.ts).
import { beforeAll, describe, expect, it } from 'vitest';
import { TROLLEY_HANDS } from '../art/rigprops';
import { waterAt } from '../render/water';
import { GIANT_KEY, PROGRESS_KEYS, QUESTS_KEY, SAVE_KEY, SAVE_VERSION } from '../sim/saves';
import { Sim, type KeyValueStorage } from '../sim/sim';
import { P, ROADS } from '../world/layout';
import { SHAFTS } from '../world/under';
import { RAILS, ZIPLINES } from './data/rigs';
import { NO_PROGRESS } from './neverstuck';
import { bodyClear, nearestOpenGround, openGround, settle, StuckWatch, type Spot, type StuckWhy, type StuckWorld } from './openground';
import { RAPIER } from './physics';
import { allCourses, courseStart, hedgeBoxes, RING_R } from './placed';
import { keepSpot } from './resume';
import { RIDING } from './roadback';
import { RIG_TUNE, zipFeet } from './rigs';
import { barSolid, inDoorway, STAIR_DOOR } from './stairbar';
import { buildSnagWorld, RUN, type SnagWorld } from './snagwalk';
import { Unstuck } from './unstuck';
import { UPDRAFT_FOOT, UPDRAFT_TOP, updraftAt, updraftPath, updraftSecs } from './updraftride';

class Mem implements KeyValueStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}

describe('a newer build\'s save', () => {
  const newer = () => {
    const m = new Mem();
    const env = JSON.stringify({ v: SAVE_VERSION + 1, world: 'next', savedAt: 1, level: 30, flags: ['got_first_flame'], pos: { x: 1, y: 2, z: 3 } });
    m.setItem(SAVE_KEY, env);
    m.setItem(QUESTS_KEY, '{"next":true}');
    m.setItem(GIANT_KEY, '{"next":true}');
    return { m, env };
  };

  it('is left alone: not loaded, not removed, never written over, and Start over does not drop it', () => {
    const { m, env } = newer();
    const sim = new Sim({ storage: m });
    expect(sim.load()).toBe(false);
    expect(sim.newer).toBe(true);
    expect(sim.state.level).toBe(1);
    expect(sim.where).toBeNull();
    sim.save();
    sim.tick(120);
    expect(m.getItem(SAVE_KEY)).toBe(env);
    sim.reset();
    expect(m.getItem(SAVE_KEY)).toBe(env);
    expect(m.getItem(QUESTS_KEY)).toBe('{"next":true}');
    expect(m.getItem(GIANT_KEY)).toBe('{"next":true}');
  });

  it('an older one still drops, with its side slots', () => {
    const m = new Mem();
    m.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION - 1, level: 9 }));
    m.setItem(QUESTS_KEY, '{}');
    const sim = new Sim({ storage: m });
    expect(sim.load()).toBe(false);
    expect(sim.newer).toBe(false);
    for (const k of PROGRESS_KEYS) expect(m.getItem(k)).toBeNull();
  });
});

// ---------------------------------------------------------------- the real world
let W: SnagWorld;
let w: StuckWorld;
const water = (x: number, z: number, y = 1e9) => (y < W.H.h(x, z) - 6 ? W.U.waterAt(x, z) : waterAt(W.H, x, z));
const DT = 1 / 60;

beforeAll(async () => {
  W = await buildSnagWorld();
  w = { ph: W.ph, H: W.H, water };
}, 120_000);

/**
 * Walk the hero with the game's movement (snagwalk's numbers) from `at`, the stick given each tick, and feed the
 * watch what Unstuck feeds it. Returns the first stuck state named, and how far the body got.
 */
function drive(watch: StuckWatch, at: Spot, secs: number, stick: (t: number) => [number, number], jump: (t: number) => boolean = () => false): { why: StuckWhy | null; moved: number; t: number } {
  const ph = W.ph, p = { ...at };
  ph.teleportPlayer(at.x, at.y, at.z); ph.step(DT);
  let vy = -0.8, grounded = true, why: StuckWhy | null = null, moved = 0, t = 0;
  for (; t < secs && !why; t += DT) {
    const [sx, sz] = stick(t), j = jump(t) && grounded;
    if (j) { vy = 8.6; grounded = false; }
    const r = ph.movePlayer(sx * RUN * DT, vy * DT, sz * RUN * DT, grounded);
    grounded = r.grounded && vy <= 0.01;
    vy = grounded ? -0.8 : Math.max(-38, vy - 31 * DT);
    ph.step(DT); ph.playerFeet(p);
    moved = Math.max(moved, Math.hypot(p.x - at.x, p.z - at.z));
    why = watch.check(DT, { pos: { ...p }, vel: { x: sx * RUN, y: vy, z: sz * RUN }, grounded, swimming: false, pushing: Math.hypot(sx, sz) > 0.5, held: false, stick: { x: sx, z: sz }, jump: jump(t) });
  }
  return { why, moved, t };
}

/** Build solids for one test and take them away after. */
function withSolids<T>(descs: RAPIER.ColliderDesc[], fn: () => T): T {
  const made = descs.map((d) => W.ph.world.createCollider(d));
  W.ph.step(DT);
  try { return fn(); } finally { for (const c of made) W.ph.remove(c); W.ph.step(DT); }
}
const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number) => RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z);
const post = (x: number, y: number, z: number, r: number, hh: number) => RAPIER.ColliderDesc.cylinder(hh, r).setTranslation(x, y, z);

/** A flat, open patch of dry meadow with room round it (the first found, scanning out from the Hollow). */
let flat: Spot | null = null;
function flatSpot(): Spot {
  if (flat) return flat;
  for (let r = 30; r < 220; r += 6) for (let a = 0; a < 6.283; a += 0.2) {
    const x = Math.round(Math.sin(a) * r), z = Math.round(Math.cos(a) * r), y = W.H.h(x, z);
    if (water(x, z) > y - 1) continue;
    let ok = true;
    for (let dx = -4; dx <= 4 && ok; dx += 1) for (let dz = -4; dz <= 4 && ok; dz += 1) {
      const yy = W.H.h(x + dx, z + dz);
      if (Math.abs(yy - y) > 0.3 || !openGround(w, x + dx, yy + 0.05, z + dz) || W.ph.raycast(x + dx, yy + 0.5, z + dz, 0, 1, 0, 4) < 4) ok = false;
    }
    if (ok) return (flat = { x, y: y + 0.05, z });
  }
  throw new Error('no flat spot');
}

describe('the no-progress watch', () => {
  it('frees a cage of thin posts no geometric test sees, once the stick swings back', () => {
    const at = flatSpot(), n = 9, R = 0.5;
    const cage = Array.from({ length: n }, (_, i) => post(at.x + Math.sin((i / n) * 6.283) * R, at.y + 1.2, at.z + Math.cos((i / n) * 6.283) * R, 0.09, 1.3));
    withSolids(cage, () => {
      // inside the cage every test reads open ground
      expect(openGround(w, at.x, at.y, at.z)).toBe(true);
      const watch = new StuckWatch(w);
      // one way for a while: a wall, never a trap
      const one = drive(watch, at, 3, () => [1, 0]);
      expect(one.why).toBeNull();
      // and back the other way: a trap, freed in well under two seconds
      const back = drive(watch, at, 3, () => [-1, 0]);
      expect(back.why).toBe('trapped');
      expect(back.t, `${back.t}`).toBeLessThan(NO_PROGRESS.hold + 0.5);
    });
  });

  it('frees a hero under a lid by opposite dead pushes (a dead jump alone is never a trap)', () => {
    const at = flatSpot(), n = 9, R = 0.5;
    const cage = Array.from({ length: n }, (_, i) => post(at.x + Math.sin((i / n) * 6.283) * R, at.y + 1.2, at.z + Math.cos((i / n) * 6.283) * R, 0.09, 1.3));
    cage.push(box(at.x, at.y + 1.6 + 0.15, at.z, 1, 0.1, 1));
    withSolids(cage, () => {
      const watch = new StuckWatch(w);
      // one way and a jump that rises nothing under the lid: a wall, not a trap
      const one = drive(new StuckWatch(w), at, 4, () => [0, 1], (t) => t > 0.5 && t < 0.52);
      expect(one.why).toBe(null);
      // then the stick swings back the other way: a trap
      const r = drive(watch, at, 4, (t) => (t < 1 ? [0, 1] : [0, -1]), (t) => t > 0.5 && t < 0.52);
      expect(r.why).toBe('trapped');
    });
  });

  it('never moves a hero pushing into a wall, a corner (both ways), a post or one of the folk, or jumping at a wall, for 10 s', () => {
    const at = flatSpot();
    const solids = [box(at.x + 1, at.y + 1.5, at.z, 0.2, 1.5, 3), box(at.x, at.y + 1.5, at.z + 1, 3, 1.5, 0.2)];
    withSolids(solids, () => {
      for (const [name, stick, jump] of [
        ['wall', () => [1, 0]], ['wall, jumping', () => [1, 0], (t: number) => t % 1 < DT],
        ['corner', () => [0.7071, 0.7071]],
        ['corner, one wall then the other', (t: number) => (t < 5 ? [1, 0] : [0, 1])],
        ['corner, the other way round', (t: number) => (t < 5 ? [0, 1] : [1, 0])],
      ] as [string, (t: number) => [number, number], ((t: number) => boolean)?][]) {
        const watch = new StuckWatch(w);
        const r = drive(watch, at, 10, stick, jump);
        expect(r.why, name).toBeNull();
      }
    });
    // a post (a fence's, a lamp's) and one of the folk, met square on
    for (const r of [0.12, 0.3]) {
      withSolids([post(at.x + 0.8, at.y + 0.9, at.z, r, 0.9)], () => {
        expect(drive(new StuckWatch(w), at, 10, () => [1, 0]).why).toBeNull();
      });
    }
  });

  it('a spot the hero is going nowhere on is never kept: not safe, not saved', () => {
    const at = flatSpot();
    withSolids([box(at.x + 0.6, at.y + 1.5, at.z, 0.2, 1.5, 3)], () => {
      const watch = new StuckWatch(w);
      const r = drive(watch, at, 2, () => [1, 0]);
      expect(r.why).toBeNull();
      expect(watch.suspect).toBe(true);
      expect(watch.lastSafe).toBeNull();
      // the save keeps nothing from here (keepSpot: not here, and no safe spot yet)
      const p = { x: 0, y: 0, z: 0 };
      W.ph.playerFeet(p);
      expect(keepSpot(w, { pos: p, grounded: true, swimming: false, held: false, suspect: watch.suspect }, watch.lastSafe)).toBeNull();
      expect(keepSpot(w, { pos: p, grounded: true, swimming: false, held: false, suspect: false }, null)).not.toBeNull();
    });
  });
});

describe('feet sunk, chest clear (the review\'s probe)', () => {
  /** box tops big enough to stand on, a spread of them across the zone */
  const tops = () => {
    const out: { x: number; z: number; top: number }[] = [];
    for (const pr of W.props) {
      const c = pr.c as { type: string; x: number; y: number; z: number; hx: number; hy: number; hz: number };
      if (c.type === 'box' && c.hx > 0.6 && c.hz > 0.6 && c.hy > 0.25) out.push({ x: c.x, z: c.z, top: c.y + c.hy });
    }
    return out.filter((_, i) => i % Math.max(1, Math.floor(out.length / 60)) === 0).filter((q) => openGround(w, q.x, q.top + 0.02, q.z)).slice(0, 40);
  };

  it('4 cm to 50 cm into a prop: seen by the open-ground test, and never stuck (the probe: 40 unseen, 3 stuck at 4 cm)', () => {
    const list = tops();
    expect(list.length).toBeGreaterThan(20);
    let unseen = 0, stuck = 0;
    for (const d of [0.04, 0.1, 0.2, 0.35, 0.5]) {
      for (const q of list) {
        const y = q.top - d;
        if (bodyClear(w, q.x, y, q.z)) unseen++;
        // the probe's walk: half a second each of eight ways
        const watch = new StuckWatch(w);
        const ways = [[1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.7], [0, -1], [0.7, -0.7]];
        const r = drive(watch, { x: q.x, y, z: q.z }, 4, (t) => ways[Math.min(7, Math.floor(t / 0.5))] as [number, number]);
        if (!r.why && r.moved < 0.2) stuck++;
      }
    }
    expect(unseen).toBe(0);
    expect(stuck).toBe(0);
  }, 120_000);

  it('feet 4 cm and more under the land are not open ground', () => {
    let seed = 3, seen = 0, n = 0;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    while (n < 40) {
      const x = -200 + rnd() * 400, z = -200 + rnd() * 400, y = W.H.h(x, z);
      if (!openGround(w, x, y + 0.05, z)) continue;
      n++;
      if (!bodyClear(w, x, y - 0.04, z)) seen++;
      for (const d of [0.1, 0.2, 0.35, 0.5]) expect(bodyClear(w, x, y - d, z)).toBe(false);
    }
    expect(seen).toBe(40);
  });
});

describe('rescues reach', () => {
  it('a hero buried in a crate in a walled yard is set down in the yard, never over the wall', () => {
    const at = flatSpot(), wall = 2.4, th = 0.25, hh = 3;
    const yard = [
      box(at.x + wall, at.y + hh / 2, at.z, th, hh / 2, wall + th), box(at.x - wall, at.y + hh / 2, at.z, th, hh / 2, wall + th),
      box(at.x, at.y + hh / 2, at.z + wall, wall + th, hh / 2, th), box(at.x, at.y + hh / 2, at.z - wall, wall + th, hh / 2, th),
      box(at.x, at.y + 0.5, at.z, 0.5, 0.5, 0.5),
    ];
    withSolids(yard, () => {
      expect(bodyClear(w, at.x, at.y, at.z)).toBe(false);
      const to = nearestOpenGround(w, at.x, at.y, at.z, { reach: true })!;
      expect(to).not.toBeNull();
      expect(Math.abs(to.x - at.x)).toBeLessThan(wall);
      expect(Math.abs(to.z - at.z)).toBeLessThan(wall);
      expect(openGround(w, to.x, to.y, to.z)).toBe(true);
      // and settle (every teleport) does the same
      const s = settle(w, at.x, at.y, at.z);
      expect(Math.abs(s.x - at.x) < wall && Math.abs(s.z - at.z) < wall).toBe(true);
      expect(bodyClear(w, s.x, s.y, s.z)).toBe(true);
    });
  });

  it('a hero with nowhere in reach is not thrown over the wall: no spot, so the safe spot or the fire', () => {
    const at = flatSpot(), wall = 0.9, th = 0.25, hh = 3;
    const pen = [
      box(at.x + wall, at.y + hh / 2, at.z, th, hh / 2, wall + th), box(at.x - wall, at.y + hh / 2, at.z, th, hh / 2, wall + th),
      box(at.x, at.y + hh / 2, at.z + wall, wall + th, hh / 2, th), box(at.x, at.y + hh / 2, at.z - wall, wall + th, hh / 2, th),
      box(at.x, at.y + 0.6, at.z, 0.7, 0.6, 0.7),
    ];
    withSolids(pen, () => {
      const to = nearestOpenGround(w, at.x, at.y, at.z, { reach: true, maxR: 6 });
      if (to) expect(Math.hypot(to.x - at.x, to.z - at.z)).toBeLessThanOrEqual(0.9 + 1e-6);
    });
  });
});

describe('the Long Stair\'s bar and the Thornring\'s hedge, in the browser\'s world', () => {
  it('next to the barred door, no rescue and no Unstuck press goes inside', async () => {
    const B = await buildSnagWorld({ bar: true });
    const bw: StuckWorld = { ph: B.ph, H: B.H, water: (x, z, y = 1e9) => (y < B.H.h(x, z) - 6 ? B.U.waterAt(x, z) : waterAt(B.H, x, z)) };
    const D = STAIR_DOOR, ground = B.H.h(D.x - 1, D.z);
    let n = 0;
    for (let dx = 0.6; dx <= 2.2; dx += 0.2) for (let dz = -1.6; dz <= 1.6; dz += 0.2) {
      const x = D.x - dx, z = D.z + dz, y = B.H.h(x, z);
      if (!openGround(bw, x, y + 0.02, z) || !barSolid(x, y, z, ground) || (inDoorway(x, z) && dx < 0.55)) continue;
      for (const o of [{ minR: 0.6, reach: true }, { reach: true }, { minR: 0.6, clear: true }]) {
        const s = nearestOpenGround(bw, x, y + 0.02, z, o);
        n++;
        if (s) expect(s.x > D.x - 0.25 && Math.abs(s.z - D.z) < 3.6, `(${x.toFixed(2)}, ${z.toFixed(2)})`).toBe(false);
      }
    }
    expect(n).toBeGreaterThan(100);
  }, 120_000);

  it('a hero inside a Thornring hedge ring is never rescued out through the hedge', async () => {
    const B = await buildSnagWorld({ hedge: 1 });
    const bw: StuckWorld = { ph: B.ph, H: B.H, water: (x, z) => waterAt(B.H, x, z) };
    expect(hedgeBoxes(B.H, 1).length).toBeGreaterThan(20);
    const [cx, cz] = P.thornring, R = RING_R[0];
    let n = 0;
    for (let a = 0; a < 6.28; a += 0.4) {
      const x = cx + Math.cos(a) * (R + 0.6), z = cz + Math.sin(a) * (R + 0.6), y = B.H.h(x, z) + 0.05;
      if (!openGround(bw, x, y, z)) continue;
      n++;
      const s = nearestOpenGround(bw, x, y, z, { minR: 0.6, reach: true });
      if (s) expect(Math.hypot(s.x - cx, s.z - cz)).toBeLessThan(R + 1.6);
    }
    expect(n).toBeGreaterThan(5);
  }, 120_000);
});

describe('the inside of a closed mesh', () => {
  it('a body inside a closed trimesh is not clear, though Rapier sees only its skin', () => {
    const at = flatSpot(), s = 2, x0 = at.x - s, x1 = at.x + s, y0 = at.y - 0.5, y1 = at.y + 3, z0 = at.z - s, z1 = at.z + s;
    const v = new Float32Array([x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1, x0, y1, z0, x1, y1, z0, x1, y1, z1, x0, y1, z1]);
    const idx = new Uint32Array([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]);
    const c = W.ph.addTrimesh(v, idx, false);
    W.ph.step(DT);
    try {
      // the capsule and the feet ball overlap nothing in there
      expect(W.ph.fitsPlayer(at.x, at.y, at.z)).toBe(true);
      expect(bodyClear(w, at.x, at.y, at.z)).toBe(false);
      expect(openGround(w, at.x, at.y, at.z)).toBe(false);
      expect(bodyClear(w, at.x + 4, W.H.h(at.x + 4, at.z) + 0.05, at.z)).toBe(true);
    } finally { W.ph.remove(c); W.ph.step(DT); }
    expect(bodyClear(w, at.x, at.y, at.z)).toBe(true);
  });
});

describe('every teleport goes through open ground', () => {
  it('a spot in a solid settles to reachable open ground; a clear one (on the ground or in the air) stays put', () => {
    const trunk = W.props.find((p) => p.label.startsWith('tree trunk') && Math.hypot((p.c as Spot).x, (p.c as Spot).z) < 120)!.c as { x: number; y: number; z: number; hh: number };
    const inTrunk = { x: trunk.x, y: trunk.y - trunk.hh + 0.1, z: trunk.z };
    const s = settle(w, inTrunk.x, inTrunk.y, inTrunk.z);
    expect(openGround(w, s.x, s.y, s.z)).toBe(true);
    const start = { x: 3, y: W.H.h(3, 21) + 0.05, z: 21 };
    expect(settle(w, start.x, start.y, start.z)).toEqual(start);
    expect(settle(w, start.x, start.y + 6, start.z)).toEqual({ ...start, y: start.y + 6 });
  });

  /** feet at a designed spot: clear, and standing on open ground (or afloat where `wet`) */
  const designed = (bad: string[], name: string, x: number, y: number, z: number, wet = false, air = false) => {
    if (air ? bodyClear(w, x, y, z) : openGround(w, x, y, z) || (wet && openGround(w, x, y, z, true))) return;
    bad.push(`${name} (${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)})`);
  };

  it('every course start, at the height the fade sets you down (courses.ts: start + 0.05)', () => {
    const bad: string[] = [];
    let moved = 0;
    for (const c of allCourses(W.H)) {
      // the mark itself, and where the fade puts you (settled: the Canopy Walk's mark is under its ramp's foot)
      const m = courseStart(c.def, c.at), s = settle(w, m.x, m.y, m.z);
      if (s.x !== m.x || s.y !== m.y) moved++;
      expect(Math.hypot(s.x - m.x, s.z - m.z), c.id).toBeLessThan(2);
      designed(bad, c.id, s.x, s.y, s.z, true);
    }
    expect(bad, bad.join('\n')).toEqual([]);
    expect(moved).toBeLessThanOrEqual(1);
  });

  it('the updraft ride\'s end on the rim, the root lift\'s deck at the top and the bottom', () => {
    const bad: string[] = [], H = W.H, { x: fx, z: fz } = UPDRAFT_FOOT, { x: tx, z: tz } = UPDRAFT_TOP;
    const path = updraftPath({ floor: H.floorAt(fx, fz), roof: H.ceilAt(fx, fz), pit: H.h(fx, fz), rim: H.h(tx, tz) });
    const end = updraftAt(path, updraftSecs(path) + 1);
    expect(end.done).toBe(true);
    designed(bad, 'updraft end', end.x, end.y, end.z);
    // the root lift: you ride on the deck and step off where it stops (underhill.ts liftY + 0.02, the deck's top 0.16 over the floor)
    const lift = SHAFTS.find((s) => s.id === 'root_lift')!;
    designed(bad, 'root lift top', lift.x, H.h(lift.x, lift.z) + 0.16 + 0.02, lift.z);
    let deck: RAPIER.Collider | null = null;
    W.ph.world.forEachCollider((c) => { if (W.label.get(c.handle) === 'the root lift deck') deck = c; });
    const top = deck!.translation();
    deck!.setTranslation({ x: top.x, y: H.floorAt(lift.x, lift.z) + 0.16 - 0.14, z: top.z });
    W.ph.step(DT);
    try { designed(bad, 'root lift bottom', lift.x, H.floorAt(lift.x, lift.z) + 0.16 + 0.02, lift.z); }
    finally { deck!.setTranslation(top); W.ph.step(DT); }
    expect(bad, bad.join('\n')).toEqual([]);
  });

  it('every rope lift lets you go clear at either end, and every rail at its last point', () => {
    const bad: string[] = [], hang = TROLLEY_HANDS + RIG_TUNE.armsUp;
    expect(ZIPLINES.length).toBeGreaterThan(0);
    for (const z of ZIPLINES) {
      for (const [name, e] of [['b', z.b], ['a', z.a]] as const) {
        if (name === 'a' && !z.twoWay) continue;
        const y = zipFeet(W.ph, W.H, e[0], e[1], e[1] - hang, e[2]);
        designed(bad, `rope ${z.id} at ${name}`, e[0], y, e[2], false, true);
      }
    }
    for (const r of RAILS) {
      const e = r.pts[r.pts.length - 1];
      designed(bad, `rail ${r.id}`, e[0], e[1] + (r.kind === 'barrel' ? 0.08 : r.kind === 'raft' ? 0.22 : 0.07), e[2], true, true);
    }
    expect(bad, bad.join('\n')).toEqual([]);
  });

  it('every road point Return to the road can choose settles onto open ground', () => {
    const bad: string[] = [];
    for (const r of ROADS) for (const [x, z] of r.pts) {
      const s = settle(w, x, W.H.h(x, z) + 0.05, z);
      if (!openGround(w, s.x, s.y, s.z, true)) bad.push(`${x},${z}`);
    }
    expect(bad, bad.join('\n')).toEqual([]);
  });
});

describe('the Unstuck button during a ride', () => {
  /** the slice of a game Unstuck reads, with a hero who may be on a ride */
  const fakeGame = (o: { override: boolean; boar?: boolean }) => {
    const at = { x: 3, y: W.H.h(3, 21) + 0.05, z: 21 };
    const moves: Spot[] = [];
    const player = {
      alive: true, pos: { ...at }, vel: { x: 0, y: 0, z: 0 }, yaw: 0, grounded: true, swimming: false, pushing: false, frozen: false,
      stick: { x: 0, z: 0 }, jumped: false, placed: 0,
      override: o.override ? (() => {}) as ((dt: number) => void) | null : null,
      teleport(x: number, y: number, z: number) { moves.push({ x, y, z }); this.pos = { x, y, z }; },
    };
    const travel = { released: 0, release() { if (o.boar && player.override) { player.override = null; this.released++; return true; } return false; } };
    const g = { physics: W.ph, world: { H: W.H, waterAt: water }, player, travel, foes: { combat: { enemies: [] } }, sim: { respawnFire: () => 'hollow_pond' }, bus: { emit() {} }, paused: false };
    return { g, moves, travel, player };
  };

  it('on a lift, a rail, a course or in a scene: says "Not now" and moves nothing (the ride would undo it)', () => {
    const { g, moves } = fakeGame({ override: true });
    const u = new Unstuck(g as never);
    expect(u.press()).toBe(RIDING);
    expect(moves).toEqual([]);
  });

  it('on the boar: gets off him, then sets the hero down on open ground', () => {
    const { g, moves, travel, player } = fakeGame({ override: true, boar: true });
    const u = new Unstuck(g as never);
    expect(u.press()).toBeNull();
    expect(travel.released).toBe(1);
    expect(player.override).toBeNull();
    expect(moves.length).toBe(1);
    expect(openGround(w, moves[0].x, moves[0].y, moves[0].z)).toBe(true);
  });
});
