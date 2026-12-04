import { describe, expect, it } from 'vitest';
import { animHooks, lungeOf } from './animhooks';
import { makeRig, run } from './testing';

describe('what a pose can be drawn against', () => {
  it('lunge: a toad about to hop swells from 0 to 1 through its windup, and only then', () => {
    let rising = 0, top = 0, outside = 0;
    for (const seed of [1, 2, 3, 4]) {
      const r = makeRig(8, seed);
      r.player.x = 0; r.player.z = 0;
      r.world.spawn({ kind: 'bogtoad', level: 8, x: 0, y: 0, z: 6, yaw: Math.PI, instant: true });
      const e = r.world.enemies[0];
      let last = 0;
      run(r, 30, 1 / 60, {
        each: () => {
          r.sim.healPlayer(1e6);
          const v = lungeOf(e);
          const hop = e.state === 'windup' && e.attack?.id === 'hop';
          if (!hop) { if (v !== 0) outside++; last = 0; return; }
          if (v > last) rising++;
          top = Math.max(top, v);
          last = v;
        },
      });
    }
    expect(outside).toBe(0);
    expect(rising).toBeGreaterThan(30);
    expect(top).toBeGreaterThan(0.95);
  });

  it('next: 1 on the foe winding up that strikes first, 0.5 on one whose blow is due, 0 on the rest', () => {
    const r = makeRig(8, 1);
    for (let i = 0; i < 3; i++) r.world.spawn({ kind: 'bogtoad', level: 8, x: -3 + i * 3, y: 0, z: 6, yaw: Math.PI, instant: true, group: 'pack' });
    let ones = 0, halves = 0;
    run(r, 20, 1 / 60, {
      each: () => {
        r.sim.healPlayer(1e6);
        const n = r.world.nextStriker();
        const hooks = r.world.enemies.map((e) => animHooks(e, n).next);
        expect(hooks.filter((v) => v > 0).length).toBe(n ? 1 : 0);
        if (hooks.includes(1)) ones++;
        if (hooks.includes(0.5)) halves++;
      },
    });
    expect(ones).toBeGreaterThan(30);
    expect(halves).toBeGreaterThan(30);
  });
});
