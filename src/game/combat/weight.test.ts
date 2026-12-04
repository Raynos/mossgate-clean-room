import { describe, expect, it } from 'vitest';
import { makeRig, record, run, strikeAt } from './testing';
import { PAUSE_MS } from './weight';

describe('hit weight: every landed blow says how hard it was', () => {
  it('light, heavy, stagger, kill on the enemy, with a pause to match', () => {
    const r = makeRig(8, 3);
    const hits = record(r.world, 'enemyHit');
    const e = r.world.spawn({ kind: 'gloomling', level: 8, x: 0, y: 0, z: 2, instant: true });
    r.world.strike({ weapon: 'staff', x: 0, y: 0, z: 0, yaw: 0, range: 3, arc: 2, power: 0.05, onFire: false, poise: 0 });
    expect(hits.at(-1)).toMatchObject({ strength: 'light', pause: PAUSE_MS.light });
    r.world.strike({ weapon: 'staff', x: 0, y: 0, z: 0, yaw: 0, range: 3, arc: 2, power: 0.05, heavy: true, onFire: false, poise: 0 });
    expect(hits.at(-1)).toMatchObject({ strength: 'heavy', pause: PAUSE_MS.heavy });
    r.world.strike({ weapon: 'staff', x: 0, y: 0, z: 0, yaw: 0, range: 3, arc: 2, power: 0.05, heavy: true, onFire: false, poise: 50 });
    expect(hits.at(-1)).toMatchObject({ strength: 'stagger', pause: PAUSE_MS.stagger });
    strikeAt(r, e, 1e4);
    expect(hits.at(-1)).toMatchObject({ strength: 'kill', pause: PAUSE_MS.kill.normal });
    for (const h of hits) expect(Math.hypot(h.dirX, h.dirZ)).toBeCloseTo(1, 3);
  });

  it('a light blow on a cobble’s shut shell glances off: block', () => {
    const r = makeRig(11, 3);
    const hits = record(r.world, 'enemyHit');
    r.world.spawn({ kind: 'cobble', level: 11, x: 0, y: 0, z: 2, instant: true });
    r.world.strike({ weapon: 'staff', x: 0, y: 0, z: 0, yaw: 0, range: 3, arc: 2, power: 0.05, onFire: false, poise: 0 });
    expect(hits.at(-1)).toMatchObject({ strength: 'block', pause: PAUSE_MS.block });
  });

  it('a blow on a rolling burrback glances off: block', () => {
    const r = makeRig(2, 5);
    const hits = record(r.world, 'enemyHit');
    const e = r.world.spawn({ kind: 'burrback', level: 2, x: 0, y: 0, z: 7, yaw: Math.PI, instant: true });
    let blocked = false;
    run(r, 20, 1 / 60, {
      each: () => {
        if (e.state === 'attack' && e.attack?.id === 'roll' && !blocked) {
          strikeAt(r, e, 0.1);
          blocked = hits.at(-1)?.strength === 'block';
        }
      },
    });
    expect(blocked).toBe(true);
  });

  it('a blow on the hero: light, or heavy when it takes a big bite or was marked on the ground', () => {
    const r = makeRig(5, 2);
    const hurts = record(r.world, 'playerHit');
    r.world.spawn({ kind: 'mossling', level: 5, x: 0, y: 0, z: 1.5, yaw: Math.PI, instant: true });
    run(r, 6);
    expect(hurts.length).toBeGreaterThan(0);
    for (const h of hurts) expect(h.strength === 'heavy' ? h.pause === PAUSE_MS.hurtHeavy : h.pause === PAUSE_MS.hurt).toBe(true);
    expect(hurts.some((h) => h.strength === 'light')).toBe(true);
  });
});
