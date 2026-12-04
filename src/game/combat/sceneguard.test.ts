import { describe, expect, it } from 'vitest';
import { SCENE_GRACE, sceneGuard } from './sceneguard';
import { makeRig, record, run } from './testing';

describe('a scene line holds the screen: nothing hurts the hero under it', () => {
  it('the guard is full while the line is up and runs out a moment after', () => {
    let g = 0;
    g = sceneGuard(g, true, 0.1);
    expect(g).toBe(SCENE_GRACE);
    g = sceneGuard(g, false, 0.25);
    expect(g).toBeCloseTo(SCENE_GRACE - 0.25);
    g = sceneGuard(g, false, 1);
    expect(g).toBe(0);
  });

  it('a pack on the hero lands nothing while a line holds the screen, and does again after', () => {
    // PLAYTHROUGH-R1 problem 25: health went from 210 to 40 under the Sedge Tor beacon's line
    const r = makeRig(8, 4);
    for (let i = 0; i < 3; i++) r.world.spawn({ kind: 'thornhound', level: 8, x: (i - 1) * 2, y: 0, z: 3, yaw: Math.PI, instant: true, group: 'p' });
    const hits = record(r.world, 'playerHit');
    let guard = 0, under = 0, after = 0;
    run(r, 20, 1 / 60, {
      each: (t) => {
        r.sim.healPlayer(1e6);
        const holding = t > 2 && t < 10; // the line is up from 2 s to 10 s
        guard = sceneGuard(guard, holding, 1 / 60);
        r.player.invulnerable = guard > 0;
        const n = hits.length;
        if (t > 2 && t < 10 + SCENE_GRACE) under += n; else if (t > 11) after += n;
        hits.length = 0;
      },
    });
    expect(under, 'blows that landed under the line').toBe(0);
    expect(after, 'blows that landed once it was gone').toBeGreaterThan(0);
  });
});
