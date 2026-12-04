// A hero walking straight at something round (a brazier, a post, a trunk) slides round it and gets on past; a flat
// wall met square on, and a bank steeper than he can climb, stop him. (docs/PLAYTHROUGH-R1.md, 45: a walk from
// (-48.8, -134) toward the saddle brazier stopped 7.5 m short of it, at the foot of a 64 degree bank below the saddle,
// not at the brazier's round collider.)
import { beforeAll, describe, expect, it } from 'vitest';
import { Physics, RAPIER } from './physics';

let ph: Physics;
const DT = 1 / 60, SPEED = 5;

beforeAll(async () => {
  ph = await Physics.create();
  // a wide flat floor, top at y 0
  ph.world.createCollider(RAPIER.ColliderDesc.cuboid(60, 0.5, 60).setTranslation(0, -0.5, 0));
  ph.createPlayer(0, 0, 0);
});

/** Hold one direction (yaw, as the game has it: 0 is +z) for `secs` from (x, z); where the hero ends up. */
function hold(x: number, z: number, yaw: number, secs: number): { x: number; z: number } {
  ph.teleportPlayer(x, 0.02, z);
  ph.world.step();
  const dx = Math.sin(yaw) * SPEED * DT, dz = Math.cos(yaw) * SPEED * DT;
  for (let t = 0; t < secs; t += DT) {
    ph.movePlayer(dx, -0.3 * DT, dz, true);
    ph.world.step();
  }
  const p = ph.playerBody.translation();
  return { x: p.x, z: p.z };
}

describe('walking into things', () => {
  it('slides round a round collider met dead on and gets on past it, at every size from a post to a brazier on its plinth', () => {
    for (const r of [0.15, 0.35, 0.6, 0.9, 1.3]) {
      const c = ph.world.createCollider(RAPIER.ColliderDesc.cylinder(1, r).setTranslation(0, 1, 6));
      const end = hold(0, 0, 0, 4);
      ph.world.removeCollider(c, false);
      expect(end.z, `r ${r}`).toBeGreaterThan(6 + r + 0.5);
    }
  });

  it('a flat wall met square on stops the hero', () => {
    const c = ph.world.createCollider(RAPIER.ColliderDesc.cuboid(5, 2, 0.3).setTranslation(0, 2, 6));
    const end = hold(0, 0, 0, 3);
    ph.world.removeCollider(c, false);
    expect(end.z).toBeLessThan(6);
    expect(Math.abs(end.x)).toBeLessThan(0.5);
  });

  it('a bank of 64 degrees stops the hero (the saddle\'s bank from the north slope), and one of 45 does not', () => {
    for (const [deg, climbs] of [[64, false], [45, true]] as const) {
      const a = (deg * Math.PI) / 180, len = 12;
      // a slab tilted up toward +z, its foot at z 4
      const c = ph.world.createCollider(RAPIER.ColliderDesc.cuboid(5, 0.5, len / 2)
        .setTranslation(0, Math.sin(a) * len / 2 - Math.cos(a) * 0.5, 4 + Math.cos(a) * len / 2 + Math.sin(a) * 0.5)
        .setRotation({ x: -Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) }));
      const end = hold(0, 0, 0, 3);
      ph.world.removeCollider(c, false);
      if (climbs) expect(end.z, `${deg}`).toBeGreaterThan(6);
      else expect(end.z, `${deg}`).toBeLessThan(5);
    }
  });
});
