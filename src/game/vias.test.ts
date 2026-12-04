import { describe, expect, it } from 'vitest';
import { MILLPOND_Y, ROADS } from '../world/layout';
import { MILL_FLAG, SLUICE_NEAR, fordSide, project, surfaceVia } from './vias';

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

  it('on the walk, at its near end, or across the race it points at the flag', () => {
    for (const [x, z] of [[112, 53.5], [121, 53.2], [130, 53.4], [130, 62], [138, 66], [134, 70]]) expect(surfaceVia({ x, z }, flag)).toBe(null);
  });

  it('other goals are left alone', () => {
    expect(surfaceVia({ x: 80, z: 112 }, { x: 0, z: 0 })).toBe(null);
  });
});
