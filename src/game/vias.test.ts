import { describe, expect, it } from 'vitest';
import { MILLPOND_Y, P, QUARRY_FLOOR_Y, QUARRY_RAMP, ROADS, surfaceHeight, TOR_PATH } from '../world/layout';
import { worldToGiant } from '../world/giant';
import { YARD_R } from '../world/hollow';
import { BY_ROAD, MILL_FLAG, PIT_FLOOR_WAY, SLUICE_NEAR, UP_WAYS, along, benchY, fordSide, project, surfaceVia, yardVia } from './vias';

// the quarry pit's stair tower in the Giant's frame: west face to the east edge of its deck and kerb, and to the north
// end of its two stone flights, which are solid to the floor (the plank deck past that end is 17 m up and walked under)
const crossesTower = (a: readonly number[], b: readonly number[], pad = 0) => {
  for (let i = 0; i <= 200; i++) {
    const t = i / 200, [lx, , lz] = worldToGiant(a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t);
    if (lx > 31.2 - pad && lx < 40.5 + pad && lz > 3.2 - pad && lz < 18.6 + pad) return true;
  }
  return false;
};

const FORD = ROADS.find((r) => r.pts[0][0] === 81 && r.pts[0][1] === 116)!.pts;

const flag = { x: MILL_FLAG[0], z: MILL_FLAG[1] };
const near = { x: SLUICE_NEAR[0], y: MILLPOND_Y + 1.15, z: SLUICE_NEAR[1] };

describe('ways round on the land', () => {
  it('the Ford path and the bowl are on one side of the race, the mill and the flag on the other', () => {
    for (const [x, z] of [[80, 112], [100, 90], [115.5, 69.5], [110, 56]]) expect(fordSide(x, z)).toBeGreaterThan(0);
    for (const [x, z] of [[130, 62], [134, 56], [138, 66]]) expect(fordSide(x, z)).toBeLessThan(0);
  });

  it('from the Ford, the climb and the west bank the arrow for the Millrace flag points at the plank walk first', () => {
    // (off the Ford path below its bend; on it, see the next)
    // ((70, 110), on the meadow lane up the ford's west bank, is led up the lane first: the straight line from it climbs
    // the hill north of the ford; see the ford's bowl, below)
    for (const [x, z] of [[118, 73], [110, 56], [116, 62]]) expect(surfaceVia({ x, z }, flag)).toEqual(near);
  });

  it('on the Ford path below its bend it leads along the path, round the bend by the fingerpost, not up the bank inside it', () => {
    const bend = project(FORD, 115.5, 69.5).s;
    for (const [x, z] of [[80, 112], [88, 107], [95, 98], [104, 85.5], [110, 77]]) {
      const v = surfaceVia({ x, z }, flag)!;
      const p = project(FORD, v.x, v.z);
      // on the path, ahead of you, and never past the bend
      expect(p.off).toBeLessThan(0.01);
      expect(p.s).toBeGreaterThan(project(FORD, x, z).s);
      expect(p.s).toBeLessThanOrEqual(bend + 2.01);
    }
  });

  it('round Sedge Tor it leads onto the Tor path and up it, and on the top at the beacon', () => {
    const beacon = { x: P.sedge_tor[0], z: P.sedge_tor[1] };
    const end = project(TOR_PATH.pts, ...(TOR_PATH.pts.at(-1) as [number, number])).s;
    // where a playtester was held on the west and north faces, at the causeway's end, and along the path
    for (const [x, z] of [[184, 203], [172, 206], [150, 152], [168, 190], [190, 236], [220, 230], [205, 225], [219, 214]]) {
      const v = surfaceVia({ x, z }, beacon)!;
      expect(v, `${x},${z}`).not.toBe(null);
      expect(project(TOR_PATH.pts, v.x, v.z).off).toBeLessThan(0.01);
      const here = project(TOR_PATH.pts, x, z);
      if (here.off < 5) expect(project(TOR_PATH.pts, v.x, v.z).s).toBeGreaterThan(Math.min(end - 0.01, here.s));
    }
    expect(surfaceVia({ x: 205, z: 207 }, beacon)).toBe(null);
    // on the south face below the path's built-up edge: back along it to where it is at your height, not up at it
    for (const [x, z] of [[215, 240], [222, 238]]) {
      const y = surfaceHeight(x, z), v = surfaceVia({ x, y, z }, beacon)!, q = project(TOR_PATH.pts, v.x, v.z);
      expect(q.off, `${x},${z}`).toBeLessThan(0.01);
      expect(Math.abs(benchY(TOR_PATH, q.s) - y), `${x},${z}`).toBeLessThan(1.5);
      expect(q.s).toBeLessThan(project(TOR_PATH.pts, x, z).s);
    }
  });

  it('for the High Pass brazier it leads up the north road, and from under the road\'s edge back to where you can get on', () => {
    const fire = { x: 17, z: -181 }, north = BY_ROAD[0].road;
    // on the road: along it, ahead of you
    for (const [x, z] of [[0, -40], [3, -60], [6, -84], [12, -110], [16, -128], [15.5, -145]]) {
      const v = surfaceVia({ x, z }, fire)!;
      expect(v, `${x},${z}`).not.toBe(null);
      expect(project(north, v.x, v.z).off).toBeLessThan(0.5);
      expect(project(north, v.x, v.z).s).toBeGreaterThan(project(north, x, z).s);
    }
    // where a playtester was held, on the slope below the road's east edge: back to the gate
    const gate = BY_ROAD[0].gate;
    for (const [x, y, z] of [[21.6, 277, -186], [22, 279, -170]]) {
      const v = surfaceVia({ x, y, z }, fire)!;
      expect(Math.hypot(v.x - gate[0], v.z - gate[1]), `${x},${z}`).toBeLessThan(0.5);
    }
    // from the saddle, by the ridge trail: toward its foot on the north road, not over the cliff
    const v = surfaceVia({ x: -28, z: -172 }, fire)!;
    expect(v).not.toBe(null);
    expect(v.x).toBeGreaterThan(-28);
    expect(v.z).toBeGreaterThan(-172);
    // at the top, on the road: the brazier itself
    expect(surfaceVia({ x: 14, z: -170 }, fire)).toBe(null);
  });

  it('for a goal on the quarry pit\'s floor it leads down the ramp and round the stair tower, never off the rim', () => {
    // a thumb on the arrow, a pace at a time, on the land's own heights: from Flint at the ramp's top, from the
    // quarry road and from out by the High Pass, to the floor's fire, the Giant's boots, a camp east of the tower, the far west
    const goals: [number, number][] = [[150.5, -149.5], [170, -136], [190, -126], [120, -116]];
    for (const [x0, z0] of [[114, -96], [100, -60], [16, -150]]) for (const [gx, gz] of goals) {
      let x = x0, z = z0, k = 0, worst = 0, at = '';
      const to = { x: gx, y: surfaceHeight(gx, gz), z: gz };
      for (; k < 900 && Math.hypot(gx - x, gz - z) > 2; k++) {
        const v = surfaceVia({ x, y: surfaceHeight(x, z), z }, to) ?? to;
        const d = Math.hypot(v.x - x, v.z - z), nx = x + ((v.x - x) / d) * Math.min(0.8, d), nz = z + ((v.z - z) / d) * Math.min(0.8, d);
        const drop = surfaceHeight(x, z) - surfaceHeight(nx, nz);
        if (drop > worst) { worst = drop; at = `${nx.toFixed(1)},${nz.toFixed(1)}`; }
        x = nx; z = nz;
      }
      const leg = `${x0},${z0} to ${gx},${gz}`;
      expect(Math.hypot(gx - x, gz - z), leg).toBeLessThan(2.01);
      // no step of a pace drops 2 m (the rim is a 40 to 60 m wall; cutting the ramp's bends steps down its bench 1.3 m)
      expect(worst, `${leg}: ${worst.toFixed(1)} m down at ${at}`).toBeLessThan(2);
    }
  });

  it('in and out of the Hollow\'s yard it leads through a gap in the wall, never at the stones', () => {
    // the gaps where the roads leave the yard, and the stile (hollow.ts), and how far either side of each is clear
    const ways: [number, number][] = [];
    for (const rd of ROADS) {
      if (Math.hypot(rd.pts[0][0], rd.pts[0][1]) >= YARD_R) continue;
      const i = rd.pts.findIndex((p) => Math.hypot(p[0], p[1]) >= YARD_R), [ax, az] = rd.pts[i - 1], [bx, bz] = rd.pts[i];
      let lo = 0, hi = 1;
      for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (Math.hypot(ax + (bx - ax) * m, az + (bz - az) * m) < YARD_R) lo = m; else hi = m; }
      ways.push([Math.atan2(az + (bz - az) * lo, ax + (bx - ax) * lo), 0.175 * YARD_R]);
    }
    ways.push([Math.atan2(26.8, 17.4), 1.4]);
    const clear = (a: number) => ways.some(([g, h]) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) * YARD_R < h);
    // a thumb on the arrow, a pace at a time: from Wren, Teasel and the shrine out to the meadow ford, the Great Oak and
    // the moss camp, and back in; every time it crosses the wall's line it is in a gap, and it gets there
    const legs: [number, number, number, number][] = [[9.2, -7, 80, 112], [9.2, -7, -170, -28], [-19.6, 7.8, -33, 75], [-18, -14, 66, -22],
      [80, 112, 9.2, -7], [-33, 75, -19.6, 7.8], [-170, -28, 9.2, -7]];
    for (const [x0, z0, gx, gz] of legs) {
      let x = x0, z = z0, crossed = 0, k = 0;
      for (; k < 400 && Math.hypot(gx - x, gz - z) > 2; k++) {
        const v = surfaceVia({ x, y: surfaceHeight(x, z), z }, { x: gx, z: gz }) ?? { x: gx, z: gz };
        const d = Math.hypot(v.x - x, v.z - z), nx = x + ((v.x - x) / d) * Math.min(0.8, d), nz = z + ((v.z - z) / d) * Math.min(0.8, d);
        if ((Math.hypot(x, z) - YARD_R) * (Math.hypot(nx, nz) - YARD_R) <= 0) {
          crossed++;
          expect(clear(Math.atan2(nz, nx)), `${x0},${z0} to ${gx},${gz}: through the wall at ${nx.toFixed(1)},${nz.toFixed(1)}`).toBe(true);
        }
        x = nx; z = nz;
        if (Math.hypot(gx - x, gz - z) < 30 && (Math.hypot(gx, gz) - YARD_R) * (Math.hypot(x, z) - YARD_R) > 0 && crossed) break;
      }
      expect(crossed, `${x0},${z0} to ${gx},${gz}`).toBeGreaterThan(0);
      // (and on through: at the stile it once sent him out and in by turns for good)
      expect(Math.hypot(gx - x, gz - z), `${x0},${z0} to ${gx},${gz}: stuck at ${x.toFixed(1)},${z.toFixed(1)}`).toBeLessThan(30);
    }
    // in the yard it keeps to the road that leaves by the gap: east of Wren a fenced garden (x 16 to 30, z -12 to -1.5)
    // held a hero led straight from her at the east gap for the Meadow Green, in the game at (15.5, -3.2)
    for (const [x0, z0, gx, gz] of [[9.2, -7, 66, -22], [9.2, -7, 100, 20], [70, -20, 9.2, -7]]) {
      let x = x0, z = z0;
      for (let k = 0; k < 200 && Math.hypot(gx - x, gz - z) > 2; k++) {
        const v = surfaceVia({ x, y: surfaceHeight(x, z), z }, { x: gx, z: gz }) ?? { x: gx, z: gz };
        const d = Math.hypot(v.x - x, v.z - z);
        x += ((v.x - x) / d) * Math.min(0.8, d); z += ((v.z - z) / d) * Math.min(0.8, d);
        expect(x > 15.5 && x < 30.5 && z > -12.5 && z < -1, `${x0},${z0} to ${gx},${gz}: in the garden at ${x.toFixed(1)},${z.toFixed(1)}`).toBe(false);
        if (Math.hypot(x, z) > YARD_R + 6 && Math.hypot(gx, gz) > YARD_R) break;
      }
    }
    // and never over the stile (south-east, atan2(26.8, 17.4)): from Teasel for the mill pond, led over it, the hero stood
    // at (10.9, 20.1) in the game
    const st = Math.atan2(26.8, 17.4);
    for (const [x0, z0] of [[-19.56, 7.78], [10.9, 20.1]]) {
      let x = x0, z = z0;
      for (let k = 0; k < 200; k++) {
        const v = surfaceVia({ x, y: surfaceHeight(x, z), z }, { x: 138, z: 50 }) ?? { x: 138, z: 50 };
        const d = Math.hypot(v.x - x, v.z - z), nx = x + ((v.x - x) / d) * Math.min(0.8, d), nz = z + ((v.z - z) / d) * Math.min(0.8, d);
        if ((Math.hypot(x, z) - YARD_R) * (Math.hypot(nx, nz) - YARD_R) <= 0) {
          expect(Math.abs(Math.atan2(Math.sin(Math.atan2(nz, nx) - st), Math.cos(Math.atan2(nz, nx) - st))) * YARD_R, `${x0},${z0}: out over the stile`).toBeGreaterThan(3);
          break;
        }
        x = nx; z = nz;
      }
    }
    // inside to inside, and outside to outside: left alone
    expect(yardVia({ x: 9.2, z: -7 }, { x: -19.6, z: 7.8 })).toBe(null);
    expect(yardVia({ x: 80, z: 112 }, { x: -33, z: 75 })).toBe(null);
  });

  it('down the ridge trail onto the north road it swings for the road early, so a rider turns inside the hairpin', () => {
    const fire = { x: 17, z: -181 }, north = BY_ROAD[0].road, foot = project(north, 16, -128).s;
    // 20 and 10 m up the trail from its foot: already at the north road past the turn, not at the foot
    for (const d of [20, 10]) {
      const x = 16 - d * Math.SQRT1_2, z = -128 - d * Math.SQRT1_2;
      const v = surfaceVia({ x, y: surfaceHeight(x, z), z }, fire)!, q = project(north, v.x, v.z);
      expect(q.off, `${d}`).toBeLessThan(0.5);
      expect(q.s, `${d}`).toBeGreaterThan(foot + 3);
    }
    // up the north road from the Hollow past the trail's foot: the plain lead
    const v = surfaceVia({ x: 13, y: surfaceHeight(13, -115), z: -115 }, fire)!;
    expect(Math.hypot(v.x - 13, v.z + 115)).toBeLessThan(12);
  });

  it('for the High Beacon it leads along the ridge trail, from the Hollow end of it to the beacon', () => {
    const fire = { x: -210, z: -197 }, ridge = BY_ROAD[1].road;
    // on the trail: along it, ahead of you; and from the north road below its foot, up onto it
    for (const [x, z] of [[16, -128], [0, -144], [-28, -172], [-74, -192], [-118, -182], [-152, -180], [-184, -192], [-189.1, -195.1], [-193.1, -197.4], [6, -100]]) {
      const v = surfaceVia({ x, y: surfaceHeight(x, z), z }, fire)!;
      expect(v, `${x},${z}`).not.toBe(null);
      const q = project(ridge, v.x, v.z);
      if (project(ridge, x, z).off < 4) {
        expect(q.off, `${x},${z}`).toBeLessThan(0.5);
        expect(q.s, `${x},${z}`).toBeGreaterThan(project(ridge, x, z).s);
      }
    }
    // where a hero steering by the arrow was held, on the slope off the trail's first leg: back onto the trail
    const v = surfaceVia({ x: -8.3, y: 287.2, z: -133.5 }, fire)!;
    expect(project(ridge, v.x, v.z).off).toBeLessThan(0.5);
    // at the top: the beacon itself
    expect(surfaceVia({ x: -200, y: surfaceHeight(-200, -200), z: -200 }, fire)).toBe(null);
  });

  it('from the quarry pit\'s floor it leads along the floor to the ramp\'s foot and up the ramp, for a goal above', () => {
    const flint = { x: 114, y: 249.6, z: -96 }, ramp = QUARRY_RAMP.pts;
    const top = project(ramp, ...(ramp[0] as [number, number])).s, foot = project(ramp, 207.8, -138.4).s;
    // the floor, where a playtester was held and round it: ahead along the floor way, toward the ramp's foot
    for (const [x, z] of [[116, -112], [134, -152], [156, -128], [176, -160], [184, -122], [196, -146], [193, -141.5], [201, -132.2]]) {
      const v = surfaceVia({ x, y: surfaceHeight(x, z), z }, flint)!;
      expect(v, `${x},${z}`).not.toBe(null);
      expect(project(PIT_FLOOR_WAY, v.x, v.z).off).toBeLessThan(0.01);
      // and never through the stair tower: the straight line from you to it keeps out of the tower's footprint
      expect(crossesTower([x, z], [v.x, v.z]), `${x},${z}`).toBe(false);
    }
    // the way itself keeps half a metre clear of the tower all round (the strip east of it, to the fence, is under 2 m wide)
    for (let i = 0; i < PIT_FLOOR_WAY.length - 1; i++) expect(crossesTower(PIT_FLOOR_WAY[i], PIT_FLOOR_WAY[i + 1], 0.5), `leg ${i}`).toBe(false);
    // west of the tower it leads round its north end, not at the strip behind it
    const w = surfaceVia({ x: 196, y: surfaceHeight(196, -146), z: -146 }, flint)!;
    expect(worldToGiant(w.x, 0, w.z)[0]).toBeLessThan(31.2);
    // at the ramp's foot: onto the ramp
    const v0 = surfaceVia({ x: 205, y: QUARRY_FLOOR_Y + 0.5, z: -139 }, flint)!;
    expect(project(ramp, v0.x, v0.z).off).toBeLessThan(0.01);
    expect(project(ramp, v0.x, v0.z).s).toBeLessThan(foot);
    // up the ramp (at its own height): up it, never back down; near the top, Flint
    for (const t of [0.95, 0.7, 0.5, 0.3]) {
      const s = top + (foot - top) * t;
      const [x, z] = along(ramp, s), hy = surfaceHeight(x, z);
      const v = surfaceVia({ x, y: hy, z }, flint)!;
      expect(v, `${t}`).not.toBe(null);
      expect(project(ramp, v.x, v.z).s).toBeLessThan(s);
    }
    const [tx, tz] = along(ramp, 5);
    expect(surfaceVia({ x: tx, y: surfaceHeight(tx, tz), z: tz }, flint)).toBe(null);
    // a goal on the floor (the Giant's boots) is left alone, and so is a hero on the rim
    expect(surfaceVia({ x: 116, y: QUARRY_FLOOR_Y + 0.5, z: -112 }, { x: 150, z: -134 })).toBe(null);
    expect(surfaceVia({ x: 100, y: 255, z: -70 }, flint)).toBe(null);
    // under the pit, in the Glowworm caves, the pit's ways are not yours: the caves lead (underway.ts)
    expect(surfaceVia({ x: 148.5, y: 98.6, z: -104.4 }, { x: 112, z: -84 })).toBe(null);
    expect(surfaceVia({ x: 148.5, y: 98.6, z: -104.4 }, flint)).toBe(null);
  });

  it('round the stair tower a thumb on the arrow for Flint never walks into it, shoved about as in a fight', () => {
    // from (196.1, -132.6), off the way by the tower's north-east corner, the lead cut the corner to (200.5, -131.1) and a
    // hero on a phone pushed into the stones under a Geode Cobble's blows; in its lee south of it, (202.8, -146), the lead
    // up the ramp's foot ran into the base of its south flight; and from every spot of floor round the tower
    const flint = { x: 114, z: -96 }, inTower = (x: number, z: number, pad: number) => crossesTower([x, z], [x, z], pad);
    const starts: [number, number][] = [[196.1, -132.6], [202.8, -146], [202, -147.5]];
    for (let x = 184; x <= 208; x += 1.5) for (let z = -152; z <= -122; z += 1.5)
      if (!inTower(x, z, 0.6) && inTower(x, z, 4) && surfaceHeight(x, z) < QUARRY_FLOOR_Y + 3) starts.push([x, z]);
    expect(starts.length).toBeGreaterThan(20);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
    for (const [x0, z0] of starts) {
      // (the buddy's spot is inside the footprint drawn here, which is the flights' widest: there it must lead you out of
      // it at once, not on along its edge; against a face, it may slide you along it, up the strip east of it, to the end)
      let x = x0, z = z0, k = 0, out = !inTower(x0, z0, 0.35);
      for (; k < 600 && Math.hypot(flint.x - x, flint.z - z) > 3; k++) {
        const v = surfaceVia({ x, y: surfaceHeight(x, z), z }, flint) ?? flint;
        const d = Math.hypot(v.x - x, v.z - z);
        let nx = x + ((v.x - x) / d) * Math.min(0.8, d), nz = z + ((v.z - z) / d) * Math.min(0.8, d);
        // a blow every few paces knocks you up to a metre any way (not into the stones: they stop you)
        if (out && k % 5 === 4) { const bx = nx + rnd(), bz = nz + rnd(); if (!inTower(bx, bz, 0.35)) { nx = bx; nz = bz; } }
        if (!out && !inTower(nx, nz, 0.35)) out = true;
        if (!out) expect(k, `${x0.toFixed(1)},${z0.toFixed(1)}: on along the tower at ${nx.toFixed(1)},${nz.toFixed(1)}`).toBeLessThan(inTower(x0, z0, 0) ? 3 : 20);
        else expect(inTower(nx, nz, 0.35), `${x0.toFixed(1)},${z0.toFixed(1)}: into the tower at ${nx.toFixed(1)},${nz.toFixed(1)}`).toBe(false);
        x = nx; z = nz;
      }
      expect(Math.hypot(flint.x - x, flint.z - z), `${x0.toFixed(1)},${z0.toFixed(1)}: stopped at ${x.toFixed(1)},${z.toFixed(1)}`).toBeLessThanOrEqual(3);
    }
  });

  it('for the Meadow Green brazier it leads a hero below the green round to the way up from the east', () => {
    const fire = { x: 66, z: -22 }, foot = UP_WAYS[0].foot;
    // below the 60 degree west bank, where a playtester was held, and further out toward the Hollow
    for (const [x, z] of [[52.4, -16.2], [40, -10], [50, -30]]) {
      const v = surfaceVia({ x, y: surfaceHeight(x, z), z }, fire)!;
      expect(v, `${x},${z}`).not.toBe(null);
      expect(Math.hypot(v.x - foot[0], v.z - foot[1])).toBeLessThan(0.01);
    }
    // at the foot of the way up, and on the green: the brazier itself
    expect(surfaceVia({ x: 79, y: surfaceHeight(79, 4), z: 4 }, fire)).toBe(null);
    expect(surfaceVia({ x: 70, y: surfaceHeight(70, -20), z: -20 }, fire)).toBe(null);
  });
  it('for the Barrow Door Brazier it leads round to the mound\'s gentle east side, not up over the door', () => {
    const fire = { x: -178, z: 181 }, foot = UP_WAYS.find((u) => u.name === 'the Barrow Door Brazier')!.foot;
    // by the door's jamb, where the hero from Nine Wicks was held, south of it, and out toward Nine Wicks
    for (const [x, z] of [[-178.3, 176.4], [-176, 166], [-170, 170], [-150, 130]]) {
      const v = surfaceVia({ x, y: surfaceHeight(x, z), z }, fire);
      expect(v, `${x},${z}`).not.toBe(null);
      expect(Math.hypot(v!.x - foot[0], v!.z - foot[1]), `${x},${z}`).toBeLessThan(0.01);
    }
    // from the east side: the brazier itself
    expect(surfaceVia({ x: -166, y: surfaceHeight(-166, 178), z: 178 }, fire)).toBe(null);
  });

  it('on the walk, at its near end, or across the race it points at the flag', () => {
    for (const [x, z] of [[112, 53.5], [121, 53.2], [130, 53.4], [130, 62], [138, 66], [134, 70]]) expect(surfaceVia({ x, z }, flag)).toBe(null);
  });

  it('out of the ford\'s bowl it leads up a road, never at the hill\'s face', () => {
    // a thumb on the arrow that cannot climb past what a body climbs (56 degrees, physics.ts): from the Ford Brazier and
    // from its apron, where the game set a hero down, to the Hollow, the green, the High Pass, the Great Oak, the barrow
    // road and the Millrace flag. Straight at the Hollow he stood at (78.3, 109.6) under the hill north of the ford.
    const legs: [number, number, number, number][] = [[70, 110, 134, 56]];
    // and from a ring of thistledown landings in the cut the Ford path climbs, round (97.7, 87.9), to Bryony in the Hollow
    for (const r of [0, 3, 6, 10]) for (let a = 0; a < (r ? 8 : 1); a++) legs.push([97.7 + r * Math.cos((a * Math.PI) / 4), 87.9 + r * Math.sin((a * Math.PI) / 4), 19.26, 13.08]);
    for (const [x0, z0] of [[80, 112], [78.3, 109.6], [82, 117]])
      for (const [gx, gz] of [[9.2, -7], [-18, -14], [66, -22], [0, -150], [-170, -28], [10, 84], [150, 152], [134, 56]]) legs.push([x0, z0, gx, gz]);
    for (const [x0, z0, gx, gz] of legs) {
      let x = x0, z = z0, held = 0;
      for (let k = 0; k < 900 && Math.hypot(gx - x, gz - z) > 3 && held < 20; k++) {
        const v = surfaceVia({ x, y: surfaceHeight(x, z), z }, { x: gx, z: gz }) ?? { x: gx, z: gz };
        const d = Math.hypot(v.x - x, v.z - z), st = Math.min(0.8, d), nx = x + ((v.x - x) / d) * st, nz = z + ((v.z - z) / d) * st;
        if (surfaceHeight(nx, nz) - surfaceHeight(x, z) > Math.tan((56 * Math.PI) / 180) * st) { held++; continue; }
        x = nx; z = nz;
      }
      expect(Math.hypot(gx - x, gz - z), `${x0},${z0} to ${gx},${gz}: held at ${x.toFixed(1)},${z.toFixed(1)}`).toBeLessThanOrEqual(3);
    }
  });
  it('other goals are left alone', () => {
    expect(surfaceVia({ x: 60, z: 140 }, { x: 100, z: 160 })).toBe(null);
    // (and up out of the ford where the line can be climbed: east across it, onto the causeway)
    expect(surfaceVia({ x: 80, z: 112 }, { x: 106, z: 149 })).toBe(null);
  });
});
