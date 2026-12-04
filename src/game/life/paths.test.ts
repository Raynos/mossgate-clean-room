// The other adventurers' ways: through the Hollow clear of its props, its folk
// and its doors; every stand reachable and out of the way; the roads one
// connected graph; foes by the road on dry, walkable land, away from the camps.
import { describe, expect, it } from 'vitest';
import type { Collider } from '../../art/kit';
import { segDist } from '../../core/math';
import type { FireId } from '../../data/roster';
import { waterAt } from '../../render/water';
import { FIRE_XZ } from '../../world/fires';
import { Heights } from '../../world/heights';
import { buildHollow, HOLLOW_NPCS } from '../../world/hollow';
import { CAMPS } from '../data/population';
import { buildGraph, fightSpots, fireStands, HOLLOW_LINKS, HOLLOW_RING, HOLLOW_STANDS, MAIN_ROAD, Path, PLACES, type Stand } from './paths';

const H = new Heights();
H.bakeSurface();
const ps = buildHollow(H);
const g = buildGraph();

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
const clear = (x: number, z: number): number => Math.min(...ps.colliders.map((c) => foot(c, x, z)));

// where the yard's folk stand (Teasel sits on the bench by her door, as folk.ts seats her)
const posts: [string, number, number][] = Object.entries(HOLLOW_NPCS).map(([id, v]) => [id, v![0], v![1]]);
{
  const door = ps.spots.get('door:teasel')!, s = 1.15, lx = (2.6 + 0.744) * s, lz = (3.4 - 3.8) * s, c = Math.cos(door.ry), sn = Math.sin(door.ry);
  const t = posts.find((p) => p[0] === 'teasel')!;
  t[1] = door.x + lx * c + lz * sn; t[2] = door.z - lx * sn + lz * c;
}
const doors = [...ps.spots].filter(([k]) => k.startsWith('door:')).map(([k, s]) => [k, s.x, s.z] as const);
const postDist = (x: number, z: number, except?: string): [number, string] => {
  let best = Infinity, who = '';
  for (const [id, px, pz] of posts) { if (id === except) continue; const d = Math.hypot(px - x, pz - z); if (d < best) { best = d; who = id; } }
  return [best, who];
};
const doorDist = (x: number, z: number): number => Math.min(...doors.map(([, dx, dz]) => Math.hypot(dx - x, dz - z)));
/** Outside the pond and its ring of bank stones. */
const offPond = (x: number, z: number): boolean => (x / 11.8) ** 2 + ((z - 7) / 10.4) ** 2 > 1;

/** Sample a polyline every 25 cm, in each lane. */
function samples(pts: [number, number][], lanes = [-0.7, 0, 0.7]): [number, number][] {
  const p = new Path(pts), out: [number, number][] = [], o = { x: 0, z: 0, yaw: 0 };
  for (const lane of lanes) for (let s = 0; s <= p.len; s += 0.25) { p.at(s, lane, o); out.push([o.x, o.z]); }
  return out;
}

describe('the ways through the Hollow', () => {
  it('keep clear of the yard’s props, the pond, the folk at their posts and the doors', () => {
    const bad: string[] = [];
    const legs: [string, [number, number][]][] = HOLLOW_LINKS.map(([a, b]) => [`${a}-${b}`, [HOLLOW_RING[a] as [number, number], HOLLOW_RING[b] as [number, number]]]);
    // and the roads, wherever they run inside the yard wall
    for (const n of g.nodes) for (const e of n.edges) {
      const m = g.nodes[e.to];
      if (n.i < m.i && (Math.hypot(n.x, n.z) < 36 || Math.hypot(m.x, m.z) < 36) && !(n.road < 0 && m.road < 0)) legs.push([`${n.id}-${m.id}`, [[n.x, n.z], [m.x, m.z]]]);
    }
    for (const [name, pts] of legs) {
      let worst = Infinity, at = '', near = Infinity, who = '';
      for (const [x, z] of samples(pts)) {
        if (Math.hypot(x, z) > 36) continue;
        const c = clear(x, z);
        if (c < worst) { worst = c; at = `${x.toFixed(1)},${z.toFixed(1)}`; }
        const [d, w] = postDist(x, z);
        if (d < near) { near = d; who = w; }
        if (!offPond(x, z)) bad.push(`${name} wades into the pond at ${x.toFixed(1)},${z.toFixed(1)}`);
        if (doorDist(x, z) < 1.8) bad.push(`${name} crosses a doorstep at ${x.toFixed(1)},${z.toFixed(1)}`);
      }
      if (worst < 0.42) bad.push(`${name} brushes a prop (${worst.toFixed(2)} m at ${at})`);
      if (near < 2.4) bad.push(`${name} passes ${who} at ${near.toFixed(2)} m`);
    }
    expect([...new Set(bad)]).toEqual([]);
  });

  it('every stand is reachable, out of a doorway and three metres from anyone’s post', () => {
    const bad: string[] = [];
    for (const s of HOLLOW_STANDS) {
      const from = HOLLOW_RING[s.from] as [number, number];
      const leg: [number, number][] = [from, ...((s.via ?? []) as [number, number][]), [s.x, s.z]];
      let worst = Infinity;
      for (const [x, z] of samples(leg, [0])) worst = Math.min(worst, clear(x, z));
      if (worst < (s.kind === 'seat' ? 0.32 : 0.42)) bad.push(`${s.id}: the way in brushes a prop (${worst.toFixed(2)} m)`);
      const [d, who] = postDist(s.x, s.z, s.shop);
      if (d < 3) bad.push(`${s.id}: ${d.toFixed(2)} m from ${who}`);
      if (s.shop) { const p = posts.find((q) => q[0] === s.shop)!; const ds = Math.hypot(p[1] - s.x, p[2] - s.z); if (ds < 2.9 || ds > 5.5) bad.push(`${s.id}: ${ds.toFixed(2)} m from ${s.shop}`); }
      if (doorDist(s.x, s.z) < 2.2) bad.push(`${s.id}: in a doorway`);
      if (!offPond(s.x, s.z)) bad.push(`${s.id}: in the pond`);
      for (const o of HOLLOW_STANDS) if (o !== s && Math.hypot(o.x - s.x, o.z - s.z) < 1.0) bad.push(`${s.id} and ${o.id} stand on each other`);
    }
    expect(bad).toEqual([]);
  });

  it('the inn’s stools are where hollow.ts puts its tables', () => {
    const tables = ps.colliders.filter((c) => c.type === 'cyl' && Math.abs(c.r - 0.672) < 0.01);
    for (const s of HOLLOW_STANDS.filter((q) => q.kind === 'seat')) {
      const t = tables.find((c) => c.type === 'cyl' && Math.abs(Math.hypot(c.x - s.x, c.z - s.z) - 1.12) < 0.15);
      expect(t, s.id).toBeTruthy();
    }
  });
});

describe('the roads as a graph', () => {
  it('is one piece: every node can be reached from the yard', () => {
    const start = g.id('hN');
    for (const n of g.nodes) expect(g.route(start, n.i).at(-1), n.id).toBe(n.i);
  });
  it('knows every named place, and every place is on a road', () => {
    for (const [name, [x, z]] of Object.entries(PLACES)) {
      const n = g.nodes[g.nearest(x, z)];
      expect(Math.hypot(n.x - x, n.z - z), name).toBeLessThan(2);
    }
  });
  it('the main road runs from the yard to the mill lane', () => {
    expect(MAIN_ROAD[0][0]).toEqual([15, 5]);
    expect(MAIN_ROAD.at(-1)![1]).toEqual([126, 14]);
  });
});

describe('foes by the road and fires to stop at', () => {
  const dry = (x: number, z: number): boolean => waterAt(H, x, z) === -Infinity;
  const level = (x: number, z: number, rx: number, rz: number): boolean => {
    const h = H.h(x, z);
    for (const [dx, dz] of [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]]) if (Math.abs(H.h(x + dx, z + dz) - h) > 1.1) return false;
    return Math.abs(h - H.h(rx, rz)) < 4 && dry(x, z) && dry((x + rx) / 2, (z + rz) / 2);
  };
  const spots = fightSpots(g, level);

  it('every country with a band has a few, and the main road has its own', () => {
    const per = new Map<string, number>();
    for (const s of spots) per.set(s.zone, (per.get(s.zone) ?? 0) + 1);
    // (the bog's one road is a causeway over water: it has room for one)
    for (const z of ['meadow', 'thicket', 'bog', 'quarry', 'ridge', 'downs']) expect(per.get(z) ?? 0, z).toBeGreaterThanOrEqual(z === 'bog' ? 1 : 2);
    expect(spots.filter((s) => s.main).length).toBeGreaterThanOrEqual(3);
  });
  it('none sits in a camp, in water or on a slope', () => {
    for (const s of spots) {
      expect(CAMPS.every((c) => Math.hypot(c.x - s.x, c.z - s.z) > c.radius + 10), s.id).toBe(true);
      expect(dry(s.x, s.z), s.id).toBe(true);
    }
  });
  it('fires by the road get a stand or two', () => {
    const fires = (Object.entries(FIRE_XZ) as [FireId, [number, number]][]).map(([id, [x, z]]) => ({ id, x, z }));
    const stands: Stand[] = fireStands(g, fires, (x, z) => dry(x, z));
    expect(stands.length).toBeGreaterThanOrEqual(10);
    expect(stands.some((s) => s.fire === 'meadow_mill')).toBe(true);
  });
});
