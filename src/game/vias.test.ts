import { describe, expect, it } from 'vitest';
import { MILLPOND_Y, P, ROADS, TOR_PATH } from '../world/layout';
import { BY_ROAD, MILL_FLAG, SLUICE_NEAR, fordSide, project, surfaceVia } from './vias';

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
    for (const [x, z] of [[70, 110], [118, 73], [110, 56], [116, 62]]) expect(surfaceVia({ x, z }, flag)).toEqual(near);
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

  it('on the walk, at its near end, or across the race it points at the flag', () => {
    for (const [x, z] of [[112, 53.5], [121, 53.2], [130, 53.4], [130, 62], [138, 66], [134, 70]]) expect(surfaceVia({ x, z }, flag)).toBe(null);
  });

  it('other goals are left alone', () => {
    expect(surfaceVia({ x: 80, z: 112 }, { x: 0, z: 0 })).toBe(null);
  });
});
