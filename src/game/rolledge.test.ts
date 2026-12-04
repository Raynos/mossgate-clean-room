import { beforeAll, describe, expect, it } from 'vitest';
import { Physics, RAPIER } from './physics';
import { ROLL_DROP, rollOverEdge } from './rolledge';

let ph: Physics;
const down = (x: number, y: number, z: number, max: number) => ph.raycast(x, y, z, 0, -1, 0, max);

beforeAll(async () => {
  ph = await Physics.create();
  // a crown: a flat top 8 m across, 40 m up, with a ledge 1.5 m down on its east side and a sheer fall elsewhere
  ph.world.createCollider(RAPIER.ColliderDesc.cuboid(4, 0.5, 4).setTranslation(0, 39.5, 0));
  ph.world.createCollider(RAPIER.ColliderDesc.cuboid(2, 0.5, 4).setTranslation(6, 38, 0));
  ph.world.createCollider(RAPIER.ColliderDesc.cuboid(60, 0.5, 60).setTranslation(0, -0.5, 0));
  ph.world.step();
});

describe('a roll in a fight at an edge', () => {
  const step = 11 / 60;
  it('stops short of a sheer fall, whichever way it heads', () => {
    for (const [x, z, dx, dz] of [[-3.7, 0, -1, 0], [0, 3.6, 0, 1], [0, -3.7, 0, -1], [-3.75, 3.75, -1, 1]]) {
      expect(rollOverEdge(down, x, 40, z, dx, dz, step), `${x},${z}`).toBe(true);
    }
  });
  it('goes on across the top, along the rim, and down a step of less than the set drop', () => {
    expect(rollOverEdge(down, 0, 40, 0, 1, 0, step)).toBe(false);
    expect(rollOverEdge(down, -3.7, 40, 0, 0, 1, step)).toBe(false);
    // the ledge on the east side is 1.5 m down, under ROLL_DROP
    expect(ROLL_DROP).toBeGreaterThan(1.5);
    expect(rollOverEdge(down, 3.7, 40, 0, 1, 0, step)).toBe(false);
  });
  it('stops a long way short of nothing only by its look ahead: mid-floor it never stops', () => {
    for (let a = 0; a < 6.28; a += 0.5) expect(rollOverEdge(down, 10, 0, 10, Math.sin(a), Math.cos(a), step)).toBe(false);
  });
});
