// The snag audit (tools/snags.sh): walk every road along its centre and both
// edges, both ways, and the straight line between every pair of neighbouring
// quest places, with the game's own movement in a real Rapier world, and list
// every point where the walker stops dead, slides back or is turned more than
// 30 degrees. With SNAGS=1 in the environment it prints the whole list.
import { beforeAll, describe, expect, it } from 'vitest';
import { FIRE_XZ } from '../world/fires';
import { ROADS } from '../world/layout';
import { POI_AT } from './data/population';
import { buildSnagWorld, foot, Line, nearestPlace, standAt, top, walkLine, type Snag, type SnagWorld } from './snagwalk';

const ROAD_NAMES = ['north road', 'south road', 'east road', 'west road', 'quarry road', 'ridge trail', 'meadow lane', 'downs track', 'oak lane', 'mill lane', 'ford path'];

/** Surface quest places: every POI and every fire out in the zone. */
function places(): [string, number, number][] {
  const out: [string, number, number][] = [];
  for (const [k, v] of Object.entries(POI_AT)) if (v && k !== 'giant_crown') out.push([k, v[0], v[1]]);
  for (const [k, v] of Object.entries(FIRE_XZ)) if (v) out.push([`fire ${k}`, v[0], v[1]]);
  return out;
}
/** Each place to its three nearest within 80 m. */
function neighbours(): [[string, number, number], [string, number, number]][] {
  const ps = places(), seen = new Set<string>(), out: [[string, number, number], [string, number, number]][] = [];
  for (const a of ps) {
    const near = ps.filter((b) => b !== a).map((b) => [b, Math.hypot(b[1] - a[1], b[2] - a[2])] as const).filter(([, d]) => d < 80 && d > 6).sort((p, q) => p[1] - q[1]).slice(0, 3);
    for (const [b] of near) {
      const key = [a[0], b[0]].sort().join('|');
      if (seen.has(key)) continue;
      seen.add(key);
      out.push([a, b]);
    }
  }
  return out;
}

/**
 * Lines between places that cross land the zone means you to go round, each
 * with the reason. Every other place line must walk clean.
 */
const AROUND: Record<string, string> = {};
void AROUND;

/** The counts this audit may not go back above. */
// (places went 104 to 105 on purpose, once: the straight line from the Bog Mill fire to the Causeway fire clips the
// Sinkhole's rim, and a rope now runs stone to stone round that rim so nobody rides into the hole by mistake
// (docs/PLAYTHROUGH-R1.md, problem 21). The walker stops at the rope at (139, 179): that is the rope doing its work.)
// (and 105 to 107, once more: the straight lines from the Sinkhole and the Bog Mill fire to Sedge Tor's top run up
// its 60 degree west face, where nobody can walk; they now also cross the Tor path, which is cut into the slope
// below the face, and the walker stops at the path's uphill bank as well as at the face. The way up is the path,
// walked as a road above, docs/PLAYTHROUGH-R1.md, problem 22.)
// (and 107 to 109, once more, when the walked world became the browser's, 2026-12-08: snagwalk.ts now lays the
// giant thistles and the course posts the game grows after the world is built (placed.ts). A thistle stands on the
// hilltop at (-130, 90) that the straight line from the Toadstool Dell to the Ninewicks fire crosses; the walker
// stops at its stalk, as a hero walking that line blind would. It was always there: the test world now sees it.)
const CEILING = { roads: 19, places: 109, props: 38 };

let w: SnagWorld;
const roadSnags: Snag[] = [];
const placeSnags: Snag[] = [];
const roadProps: string[] = [];
const report: string[] = [];

beforeAll(async () => { w = await buildSnagWorld(); }, 60_000);

describe('the snag audit', () => {
  it('walks every road, centre and both edges, both ways', () => {
    ROADS.forEach((r, i) => {
      const name = ROAD_NAMES[i] ?? `road ${i}`;
      const centre = new Line(r.pts);
      const lines: [string, Line][] = [['centre', centre], ['left edge', centre.offset(-(r.w - 0.5))], ['right edge', centre.offset(r.w - 0.5)]];
      for (const [side, l] of lines) for (const back of [false, true]) {
        const line = back ? new Line([...l.pts].reverse()) : l;
        const walk = walkLine(w, `${name}, ${side}, ${back ? 'back' : 'out'}`, line);
        roadSnags.push(...walk.snags);
      }
    });
  }, 300_000);

  it('walks between every pair of neighbouring quest places, both ways', () => {
    for (const [a, b] of neighbours()) {
      const d = Math.hypot(b[1] - a[1], b[2] - a[2]), ux = (b[1] - a[1]) / d, uz = (b[2] - a[2]) / d;
      // start and stop a little off each place: a fire's own brazier stands on its point
      const pa: [number, number] = [a[1] + ux * 2.5, a[2] + uz * 2.5], pb: [number, number] = [b[1] - ux * 2.5, b[2] - uz * 2.5];
      for (const [from, to, p, q] of [[a, b, pa, pb], [b, a, pb, pa]] as const) {
        const name = `${from[0]} to ${to[0]}`;
        const walk = walkLine(w, name, new Line([p, q]));
        for (const s of walk.snags) placeSnags.push(s);
      }
    }
  }, 300_000);

  it('finds the colliders standing in a road', () => {
    for (const { c, label } of w.props) {
      road: for (const r of ROADS) for (let k = 0; k < r.pts.length - 1; k++) {
        const [ax, az] = r.pts[k], [bx, bz] = r.pts[k + 1];
        const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5);
        for (let j = 0; j <= n; j++) {
          const x = ax + ((bx - ax) * j) / n, z = az + ((bz - az) * j) / n;
          if (foot(c, x, z) < r.w - 0.3) {
            const g = standAt(w, x, z, 0);
            const t = top(c, x, z);
            if (t > g + 0.5 && (c.type === 'ramp' ? Math.min(c.ay, c.by) - c.thick : c.type === 'box' ? c.y - c.hy : c.y - c.hh) < g + 1.9) { roadProps.push(`${label}: ${(t - g).toFixed(1)} m tall, ${nearestPlace(x, z)}`); break road; }
          }
        }
      }
    }
  });

  it('writes the list', () => {
    const fmt = (s: Snag) => `  ${s.kind.padEnd(5)} ${s.x.toFixed(1)},${s.z.toFixed(1)} (y ${s.y.toFixed(1)}, ${nearestPlace(s.x, s.z)}): ${s.cause}`;
    const group = (list: Snag[]) => {
      const by = new Map<string, Snag[]>();
      for (const s of list) { const k = s.line; by.set(k, [...(by.get(k) ?? []), s]); }
      for (const [k, v] of by) { report.push(k); for (const s of v) report.push(fmt(s)); }
    };
    report.push('Mossgate snag audit (tools/snags.sh, src/game/snags.test.ts)', '');
    report.push(`Roads: ${roadSnags.length} snags`);
    group(roadSnags);
    report.push('', `Between neighbouring quest places: ${placeSnags.length} snags`);
    group(placeSnags);
    report.push('', `Colliders standing in a road: ${roadProps.length}`);
    for (const r of roadProps) report.push(`  ${r}`);
    report.push('', `Total: ${roadSnags.length + placeSnags.length + roadProps.length}`);
    // tools/snags.sh picks the list out of the log by this mark
    if (import.meta.env?.SNAGS) console.info(report.map((l) => `SNAG| ${l}`).join('\n'));
    console.info(`snags: roads ${roadSnags.length}, places ${placeSnags.length}, props on roads ${roadProps.length}`);
  });

  // a ratchet: each count only ever comes down
  it('has no more snags than the last count', () => {
    expect(roadSnags.length).toBeLessThanOrEqual(CEILING.roads);
    expect(placeSnags.length).toBeLessThanOrEqual(CEILING.places);
    expect(roadProps.length).toBeLessThanOrEqual(CEILING.props);
  });
});
