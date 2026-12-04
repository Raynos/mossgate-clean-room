// The folk's rounds: clear ways, a day's loop, home when wanted, and every
// quest in the game played through without a giver or talk step ever out on a round.
import { describe, expect, it } from 'vitest';
import type { Collider } from '../../art/kit';
import { segDist } from '../../core/math';
import type { NpcId } from '../../data/roster';
import { waterAt } from '../../render/water';
import { FakeHost, satisfy } from '../../sim/quests/fake-host';
import { createQuestLog, QUESTS } from '../../sim/quests';
import { buildDressing } from '../../world/dressing';
import { Heights } from '../../world/heights';
import { buildHollow, HOLLOW_NPCS } from '../../world/hollow';
import { FIELD_NPCS } from '../data/population';
import { HOLLOW_STANDS, Path } from './paths';
import { Round, ROUNDS, wanted, WALKERS } from './rounds';

const H = new Heights();
H.bakeSurface();
const hollow = buildHollow(H), dressing = buildDressing(H);
const colliders: Collider[] = [...hollow.colliders, ...dressing.colliders];
const foot = (c: Collider, x: number, z: number): number => {
  if (c.type === 'cyl') return Math.hypot(x - c.x, z - c.z) - c.r;
  if (c.type === 'box') {
    const dx = x - c.x, dz = z - c.z, co = Math.cos(c.ry), si = Math.sin(c.ry);
    const lx = dx * co - dz * si, lz = dx * si + dz * co, ox = Math.abs(lx) - c.hx, oz = Math.abs(lz) - c.hz;
    return ox > 0 || oz > 0 ? Math.hypot(Math.max(ox, 0), Math.max(oz, 0)) : Math.max(ox, oz);
  }
  return segDist(x, z, c.ax, c.az, c.bx, c.bz)[0] - c.hw;
};
const clear = (x: number, z: number): number => { let m = Infinity; for (const c of colliders) { if (Math.abs((c.type === 'ramp' ? c.ax : c.x) - x) > 30) continue; m = Math.min(m, foot(c, x, z)); } return m; };
const posts = { ...HOLLOW_NPCS, ...FIELD_NPCS } as Record<string, [number, number, number]>;
const doors = [...hollow.spots, ...dressing.spots].filter(([k]) => k.startsWith('door:')).map(([, s]) => [s.x, s.z]);

describe('the folk’s rounds', () => {
  it('six or more walk: four or more in the Hollow, two out in the country', () => {
    expect(WALKERS.filter((id) => id in HOLLOW_NPCS).length).toBeGreaterThanOrEqual(4);
    expect(WALKERS.filter((id) => id in FIELD_NPCS).length).toBeGreaterThanOrEqual(2);
    for (const id of WALKERS) {
      const r = ROUNDS[id]!;
      expect(r.stops.length, id).toBeGreaterThanOrEqual(2);
      expect(r.stops.length, id).toBeLessThanOrEqual(4);
      expect(r.via.length, id).toBe(r.stops.length);
      // the post is where the world puts them
      expect(Math.hypot(r.stops[0].x - posts[id][0], r.stops[0].z - posts[id][1]), id).toBeLessThan(0.05);
    }
  });

  it('every way keeps clear of props, water, doorsteps and the other folk', () => {
    const bad: string[] = [];
    for (const id of WALKERS) {
      const r = ROUNDS[id]!, n = r.stops.length;
      for (let i = 0; i < n; i++) {
        const a = r.stops[i], b = r.stops[(i + 1) % n];
        const p = new Path([[a.x, a.z], ...r.via[i], [b.x, b.z]]), o = { x: 0, z: 0, yaw: 0 };
        let worst = Infinity, wat = '';
        for (let s = 0; s <= p.len; s += 0.25) {
          p.at(s, 0, o);
          const c = clear(o.x, o.z);
          if (c < worst) { worst = c; wat = `${o.x.toFixed(1)},${o.z.toFixed(1)}`; }
          if (waterAt(H, o.x, o.z) !== -Infinity) bad.push(`${id} leg ${i} wades at ${o.x.toFixed(1)},${o.z.toFixed(1)}`);
          if (Math.hypot(o.x, o.z) < 34 && (o.x / 11.8) ** 2 + ((o.z - 7) / 10.4) ** 2 < 1) bad.push(`${id} leg ${i} in the pond at ${o.x.toFixed(1)},${o.z.toFixed(1)}`);
          for (const [oid, [px, pz]] of Object.entries(posts)) if (oid !== id && oid !== 'teasel' && Math.hypot(px - o.x, pz - o.z) < 2.0) bad.push(`${id} leg ${i} walks into ${oid}`);
        }
        if (worst < 0.35) bad.push(`${id} leg ${i} brushes a prop (${worst.toFixed(2)} at ${wat})`);
      }
      for (const s of r.stops.slice(1)) {
        for (const [dx, dz] of doors) if (Math.hypot(dx - s.x, dz - s.z) < 1.5) bad.push(`${id} stops in a doorway at ${s.x},${s.z}`);
        for (const st of HOLLOW_STANDS) if (Math.hypot(st.x - s.x, st.z - s.z) < 1.2) bad.push(`${id} stops on the adventurers’ ${st.id}`);
      }
    }
    expect([...new Set(bad)]).toEqual([]);
  });

  it('walk the whole loop through the day and come home', () => {
    for (const id of WALKERS) {
      const r = new Round(ROUNDS[id]!, 1);
      const seen = new Set<number>();
      for (let t = 0; t < 900; t += 0.1) { r.tick(0.1, { hold: false, stay: false }); if (r.at >= 0) seen.add(r.at); }
      expect(seen.size, id).toBe(ROUNDS[id]!.stops.length);
    }
  });

  it('when wanted, go straight home and wait; when the hero is close, stop', () => {
    for (const id of WALKERS) {
      const def = ROUNDS[id]!;
      // from every moment of a loop, wanted at once: home within the longest way home at walking pace
      for (let start = 5; start < 400; start += 23) {
        const r = new Round(def, 2);
        for (let t = 0; t < start; t += 0.1) r.tick(0.1, { hold: false, stay: false });
        let t = 0;
        while (!r.home && t < 120) { r.tick(0.1, { hold: true, stay: false }); t += 0.1; }
        expect(r.home, `${id} from ${start}s`).toBe(true);
        for (let k = 0; k < 600; k++) r.tick(0.1, { hold: true, stay: false });
        expect(r.home, `${id} stays`).toBe(true);
      }
      const r = new Round(def, 3);
      while (!r.walking) r.tick(0.1, { hold: false, stay: false });
      const x = r.x, z = r.z;
      for (let k = 0; k < 100; k++) r.tick(0.1, { hold: false, stay: true });
      expect(Math.hypot(r.x - x, r.z - z), id).toBeLessThan(0.01);
    }
  });

  it('no quest step is ever blocked: every giver, talk step and hand-in finds them at home', () => {
    const host = new FakeHost();
    const log = createQuestLog(host);
    host.setLevel(20);
    const walk = new Set<string>(WALKERS);
    const misses: string[] = [];
    const check = (npc: NpcId, what: string): void => { if (walk.has(npc) && !wanted(log, npc)) misses.push(`${what}: ${npc}`); };
    let played = 0;
    for (let pass = 0; pass < 12; pass++) {
      let moved = false;
      for (const def of QUESTS) {
        if (log.isDone(def.id) || log.status(def.id) !== 'available') continue;
        if (def.kind !== 'happening') check(def.giver, `${def.id} offered`);
        if (!log.accept(def.id)) continue;
        moved = true; played++;
        for (let guard = 0; guard < 100 && log.isActive(def.id) && !log.canTurnIn(def.id); guard++) {
          const q = log.describe(def.id), step = def.steps[q.step], idx = q.objectives.findIndex((p) => !p.done);
          if (!step || idx < 0) break;
          const o = step.objectives[idx];
          if (o.type === 'talk') check(o.npc, `${def.id} step ${q.step} talk`);
          satisfy(host, o);
        }
        if (def.kind !== 'happening' && log.isActive(def.id)) { check(log.turnInNpc(def.id), `${def.id} hand-in`); log.turnIn(def.id); }
      }
      if (!moved) break;
    }
    expect(played).toBeGreaterThan(30);
    expect(misses).toEqual([]);
  });
});
