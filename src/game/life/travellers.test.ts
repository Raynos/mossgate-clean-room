// The other adventurers: met on the main road from a fresh session, never two
// on one stool, out of the hero's way, and never in the hero's fights or fires.
import { describe, expect, it } from 'vitest';
import type { FireId } from '../../data/roster';
import { waterAt } from '../../render/water';
import { FIRE_XZ } from '../../world/fires';
import { Heights } from '../../world/heights';
import { MAIN_ROAD, onMainRoad } from './paths';
import { ADVENTURERS, bandOf, lookOf } from './people';
import { buildLifeMap, MAIN_QUOTA, Travellers, type Facts } from './travellers';

const H = new Heights();
H.bakeSurface();
const dry = (x: number, z: number): boolean => waterAt(H, x, z) === -Infinity;
const level = (x: number, z: number, rx: number, rz: number): boolean => {
  const h = H.h(x, z);
  for (const [dx, dz] of [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]]) if (Math.abs(H.h(x + dx, z + dz) - h) > 1.1) return false;
  return Math.abs(h - H.h(rx, rz)) < 4 && dry(x, z) && dry((x + rx) / 2, (z + rz) / 2);
};
const fires = (Object.entries(FIRE_XZ) as [FireId, [number, number]][]).map(([id, [x, z]]) => ({ id, x, z }));
const map = buildLifeMap({ fires, level, dry });
const DT = 1 / 20;

/** A hero walking the main road: out of the yard, along the east road to the mill lane and back, at a jog. */
function walker(leaveAt: number, pace = 4.5): (t: number) => [number, number] {
  const pts: [number, number][] = [[3, 21], [15, 5], ...MAIN_ROAD.map(([, b]) => b as [number, number])];
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = cum[cum.length - 1];
  return (t) => {
    let s = Math.max(0, t - leaveAt) * pace;
    s %= 2 * len;
    if (s > len) s = 2 * len - s;
    let i = 1;
    while (i < cum.length - 1 && cum[i] < s) i++;
    const u = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u];
  };
}

describe('the other adventurers', () => {
  it('are ten or more, named, of every band, each dressed for the road', () => {
    expect(ADVENTURERS.length).toBeGreaterThanOrEqual(10);
    expect(new Set(ADVENTURERS.map((a) => a.name)).size).toBe(ADVENTURERS.length);
    const bands = new Set(ADVENTURERS.map((a) => bandOf(a.level)[0]));
    for (const lo of [1, 4, 7, 10, 13, 16]) expect(bands.has(lo), `band ${lo}`).toBe(true);
    const looks = ADVENTURERS.map((a) => JSON.stringify(lookOf(a)));
    expect(new Set(looks).size).toBe(looks.length);
    for (const a of ADVENTURERS) { const l = lookOf(a); expect(l.cape !== undefined || l.pack !== undefined, a.name).toBe(true); }
  });

  it('from a fresh session, a hero walking the main road meets two or more within five minutes', () => {
    const report: string[] = [];
    // (the game seeds the road with a random number: try several)
    for (const [leaveAt, seed] of [[0, 1], [30, 2], [60, 3], [120, 4], [180, 5], [240, 6], [0, 20261203], [90, 777], [200, 31337]]) {
      const sim = new Travellers(map, seed);
      const hero = walker(leaveAt);
      const met = new Set<string>();
      let firstTwo = Infinity;
      for (let t = 0; t < 300; t += DT) {
        const [px, pz] = hero(t);
        sim.tick(DT, { px, pz, night: false, rain: false });
        // only out on the road beyond the yard wall (the yard's own crowd does not count)
        if (Math.hypot(px, pz) < 34) continue;
        for (const tr of sim.list) if (tr.mode !== 'away' && Math.hypot(tr.x - px, tr.z - pz) < 25 && Math.hypot(tr.x, tr.z) > 32) met.add(tr.def.id);
        if (met.size >= 2 && firstTwo === Infinity) firstTwo = t;
      }
      report.push(`leave ${leaveAt}s: met ${met.size} (${[...met].join(', ')}), two by ${firstTwo.toFixed(0)}s`);
      expect(met.size, report.join('\n')).toBeGreaterThanOrEqual(2);
    }
    // eslint-disable-next-line no-console
    console.info(report.join('\n'));
  });

  it('keep the main road walked: two or more on it in every minute of the first fifteen', () => {
    const sim = new Travellers(map);
    const worst: string[] = [];
    let seen = new Set<string>(), low = Infinity;
    for (let t = 0; t < 900; t += DT) {
      sim.tick(DT, { px: 0, pz: 0, night: false, rain: false });
      for (const tr of sim.list) if (tr.mode !== 'away' && onMainRoad(tr.x, tr.z, 12) && Math.hypot(tr.x, tr.z) > 32) seen.add(tr.def.id);
      if (Math.floor((t + DT) / 60) > Math.floor(t / 60)) { low = Math.min(low, seen.size); worst.push(`${Math.round(t / 60)}: ${seen.size}`); seen = new Set(); }
    }
    expect(low, worst.join(', ')).toBeGreaterThanOrEqual(MAIN_QUOTA);
  });

  it('never two on one stand, and the stands are where they say', () => {
    const sim = new Travellers(map);
    const f: Facts = { px: 999, pz: 999, night: false, rain: false };
    for (let t = 0; t < 1800; t += DT) {
      f.night = t % 600 > 400;
      sim.tick(DT, f);
      const seen = new Map<string, string>();
      for (const tr of sim.list) {
        if ((tr.mode !== 'sit' && tr.mode !== 'stand') || !tr.stand) continue;
        expect(seen.get(tr.stand.id), `${tr.def.id} and ${seen.get(tr.stand.id)} both on ${tr.stand.id} at ${t.toFixed(1)}`).toBeUndefined();
        seen.set(tr.stand.id, tr.def.id);
        expect(Math.hypot(tr.x - tr.stand.x, tr.z - tr.stand.z)).toBeLessThan(1.5);
      }
    }
  });

  it('go about their business: fights won and lost, rests, travels, levels', () => {
    const sim = new Travellers(map);
    const kinds = new Map<string, number>();
    const errands = new Set<string>();
    for (let t = 0; t < 1800; t += DT) {
      sim.tick(DT, { px: 999, pz: 999, night: false, rain: false });
      for (const e of sim.events.splice(0)) kinds.set(e.kind, (kinds.get(e.kind) ?? 0) + 1);
      for (const tr of sim.list) errands.add(tr.errand);
    }
    expect(kinds.get('won') ?? 0).toBeGreaterThan(20);
    expect(kinds.get('fled') ?? 0).toBeGreaterThan(0);
    expect(kinds.get('sit') ?? 0).toBeGreaterThan(3);
    expect(kinds.get('leave') ?? 0).toBeGreaterThan(0);
    for (const e of ['hunt', 'town', 'main', 'travel', 'wander']) expect(errands.has(e), e).toBe(true);
  });

  it('at night most of them come in to the inn and the fires', () => {
    const sim = new Travellers(map);
    let inTown = 0, n = 0;
    for (let t = 0; t < 1200; t += DT) {
      sim.tick(DT, { px: 999, pz: 999, night: true, rain: false });
      sim.weather(true, false);
      if (t > 600 && Math.round(t / DT) % 20 === 0) { n++; inTown += sim.list.filter((tr) => Math.hypot(tr.x, tr.z) < 45).length; }
    }
    expect(inTown / n).toBeGreaterThan(3);
  });

  it('step aside: a hero standing on the road is passed, never walked into', () => {
    const sim = new Travellers(map);
    // stand in the middle of the east road where it leaves the yard
    const px = 40, pz = 0.8;
    let closest = Infinity, passed = 0;
    for (let t = 0; t < 600; t += DT) {
      sim.tick(DT, { px, pz, night: false, rain: false });
      for (const tr of sim.list) if (tr.mode === 'walk') {
        const d = Math.hypot(tr.x - px, tr.z - pz);
        closest = Math.min(closest, d);
        if (d < 3) passed++;
      }
    }
    expect(passed).toBeGreaterThan(0);
    expect(closest).toBeGreaterThan(0.85);
  });

  it('by rule, nothing of theirs can kill the hero’s foes or light the hero’s fires', () => {
    // the simulation and its bodies never reach the combat world, the bus's kill and fire events, or a fire's light()
    const sources = import.meta.glob<string>(['./*.ts', '!./*.test.ts', '../../ui/chat.ts'], { query: '?raw', import: 'default', eager: true });
    expect(Object.keys(sources).length).toBeGreaterThanOrEqual(8);
    for (const [f, src] of Object.entries(sources)) expect(src, f).not.toMatch(/emit\('enemyKilled'|emit\('fireLit'|fires\.light\(|kindleNear\(|combat\.(damage|hit|kill|update)|strikeFn|onHitsFn/);
  });
});
