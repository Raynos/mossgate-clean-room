// The save fix (docs/SAVES.md): the old builds' saves are gone once, a save only loads whole and only
// at its own version, a saved spot is only trusted in the world it was written in, the hero is only
// ever set down on open ground, and the unstuck watch frees every stuck state. The world here is the
// zone's real one (snagwalk.ts builds it as game.ts does), in a real Rapier world.
import { beforeAll, describe, expect, it } from 'vitest';
import { waterAt } from '../render/water';
import { GIANT_KEY, LEGACY_KEYS, PROGRESS_KEYS, QUESTS_KEY, SAVE_KEY, SAVE_VERSION, SETTINGS_KEY, nukeLegacySaves, parseSpot } from '../sim/saves';
import { Sim, type KeyValueStorage } from '../sim/sim';
import { HALF } from '../world/layout';
import { stampWorld } from './game';
import { inHill, KILL_Y, nearestOpenGround, openGround, StuckWatch, type StuckBody, type StuckWorld } from './openground';
import { keepSpot, spotBy, trustSpot, wakeFireFor } from './resume';
import { RAPIER } from './physics';
import { buildSnagWorld, type SnagWorld } from './snagwalk';

class Mem implements KeyValueStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}

/** What a player of V1, V2 or V3 had in the browser (the shapes those builds wrote). */
function oldBrowser(): Mem {
  const m = new Mem();
  m.setItem('mossgate.save.v1', JSON.stringify({ version: 1, level: 9, xp: 120, acorns: 210, litFires: ['hollow_pond', 'meadow_ford'], flags: ['got_first_flame'], respawnFire: 'meadow_ford', quests: null }));
  m.setItem('mossgate.where.v1', JSON.stringify([82.4, 214.9, 113.1]));
  m.setItem('mossgate.quests.v1', JSON.stringify({ v: 1, active: {}, done: ['main_first_light'], tracked: null, snuffed: [] }));
  m.setItem('mossgate.trials.v1', JSON.stringify({ beaten: ['brindle'], rings: 2, held: [] }));
  m.setItem('mossgate.giant.v1', JSON.stringify({ reached: ['boots'], cleared: [] }));
  m.setItem('mossgate.courseSplits.v1', JSON.stringify({ drift: [3.1, 6.4] }));
  m.setItem(SETTINGS_KEY, JSON.stringify({ quality: 'low' }));
  m.setItem('driftwood-save-v1', 'another room on the same origin');
  return m;
}

describe('the old builds\' saves', () => {
  it('are removed at boot, every one of this room\'s, and nothing else', () => {
    const m = oldBrowser();
    expect(nukeLegacySaves(m).sort()).toEqual([...LEGACY_KEYS].sort());
    for (const k of LEGACY_KEYS) expect(m.getItem(k)).toBeNull();
    // a preference stays, and so does another room's save on the same origin
    expect(m.getItem(SETTINGS_KEY)).not.toBeNull();
    expect(m.getItem('driftwood-save-v1')).not.toBeNull();
  });

  it('leave no Continue behind: a fresh game, with no spot to wake at', () => {
    const m = oldBrowser();
    nukeLegacySaves(m);
    const sim = new Sim({ storage: m });
    expect(sim.load()).toBe(false);
    expect(sim.hasFlag('got_first_flame')).toBe(false);
    expect(sim.where).toBeNull();
  });

  it('an old save found under the new key (no envelope, no stamp) is dropped with its side slots', () => {
    const m = new Mem();
    m.setItem(SAVE_KEY, oldBrowser().getItem('mossgate.save.v1')!);
    m.setItem(QUESTS_KEY, JSON.stringify({ v: 1, active: {}, done: ['main_first_light'] }));
    m.setItem(GIANT_KEY, JSON.stringify({ reached: ['boots'], cleared: [] }));
    const sim = new Sim({ storage: m });
    expect(sim.load()).toBe(false);
    expect(sim.state.level).toBe(1);
    for (const k of PROGRESS_KEYS) expect(m.getItem(k)).toBeNull();
  });
});

describe('the save envelope', () => {
  const saved = (edit: (env: Record<string, unknown>) => void = () => {}) => {
    const a = new Sim({ storage: new Mem() });
    a.world = 'w1';
    a.state.level = 7;
    a.state.flags.push('got_first_flame');
    a.where = { x: 10, y: 236, z: 20, yaw: 1 };
    const env = JSON.parse(a.exportJson()) as Record<string, unknown>;
    edit(env);
    const m = new Mem();
    m.setItem(SAVE_KEY, JSON.stringify(env));
    return { m, b: new Sim({ storage: m }) };
  };

  it('round-trips progress, the world stamp and the spot', () => {
    const { b } = saved();
    expect(b.load()).toBe(true);
    expect(b.state.level).toBe(7);
    expect(b.savedWorld).toBe('w1');
    expect(b.where).toEqual({ x: 10, y: 236, z: 20, yaw: 1 });
  });

  it('a save of an older version (or none) is dropped, key and all, never half-loaded', () => {
    for (const v of [SAVE_VERSION - 1, 1, undefined, '2', '3']) {
      const { m, b } = saved((e) => { e.v = v; });
      m.setItem(QUESTS_KEY, '{}');
      expect(b.load()).toBe(false);
      expect(b.state.level).toBe(1);
      for (const k of PROGRESS_KEYS) expect(m.getItem(k)).toBeNull();
    }
  });

  it('a spot that is not one (NaN, strings, out of the world) is no spot; the progress still loads', () => {
    for (const pos of [{ x: NaN, y: 1, z: 1 }, { x: '1', y: 1, z: 1 }, { x: HALF + 50, y: 236, z: 0 }, [1, 2, 3], null]) {
      const { b } = saved((e) => { e.pos = pos; });
      expect(b.load()).toBe(true);
      expect(b.state.level).toBe(7);
      expect(b.where).toBeNull();
    }
    expect(parseSpot({ x: 1, y: 2, z: 3 })).toEqual({ x: 1, y: 2, z: 3, yaw: 0 });
  });

  it('a spot saved in another world is forgotten (the hero wakes by the respawn fire); in this one it is kept', () => {
    const { b } = saved();
    b.load();
    expect(trustSpot(b, 'w1')).toBe(true);
    expect(b.where).not.toBeNull();
    expect(trustSpot(b, 'w2')).toBe(false);
    expect(b.where).toBeNull();
    expect(b.state.level).toBe(7);
    expect(b.hasFlag('got_first_flame')).toBe(true);
  });

  it('Start over drops the save and every side slot, and nothing is written again on the way out', () => {
    const { m, b } = saved();
    b.load();
    m.setItem(QUESTS_KEY, '{}');
    b.reset();
    for (const k of PROGRESS_KEYS) expect(m.getItem(k)).toBeNull();
    b.save();
    expect(m.getItem(SAVE_KEY)).toBeNull();
  });
});

// ---------------------------------------------------------------- the real world
let W: SnagWorld;
let w: StuckWorld;
const water = (x: number, z: number, y = 1e9) => (y < W.H.h(x, z) - 6 ? W.U.waterAt(x, z) : waterAt(W.H, x, z));
const stampOf = (s: SnagWorld) => stampWorld({ physics: s.ph, world: { H: s.H, waterAt: (x: number, z: number, y?: number) => (y !== undefined && y < s.H.h(x, z) - 6 ? s.U.waterAt(x, z) : waterAt(s.H, x, z)) } } as never);
const fakeGame = () => ({ physics: W.ph, world: { H: W.H, waterAt: water } }) as never;
const fires = () => W.fires.map((f) => ({ ...f, lit: true }));

beforeAll(async () => {
  W = await buildSnagWorld();
  w = { ph: W.ph, H: W.H, water };
}, 120_000);

describe('the world stamp', () => {
  it('is the same for the same world built twice, and is not moved by the hero', async () => {
    const a = stampOf(W);
    const again = await buildSnagWorld();
    expect(stampOf(again)).toBe(a);
    // the hero's capsule walks about: the stamp does not follow it
    again.ph.teleportPlayer(40, again.H.h(40, 80) + 0.1, 80);
    again.ph.step(1 / 60);
    expect(stampOf(again)).toBe(a);
    // a static collider added (a remaster's new rock), then moved, then grown: each a new stamp
    const rock = again.ph.addBox(5, again.H.h(5, 25) + 1, 25, 1, 1, 1);
    const added = stampOf(again);
    expect(added).not.toBe(a);
    rock.setTranslation({ x: 6, y: again.H.h(5, 25) + 1, z: 25 });
    const moved = stampOf(again);
    expect(moved).not.toBe(added);
    rock.setHalfExtents({ x: 1.5, y: 1, z: 1 });
    expect(stampOf(again)).not.toBe(moved);
    again.ph.remove(rock);
    expect(stampOf(again)).toBe(a);
    // a solid on Rapier's default groups (a member of every group, the player's too) is still the world
    const plain = again.ph.world.createCollider(RAPIER.ColliderDesc.cuboid(1, 1, 1).setTranslation(-8, again.H.h(-8, 25) + 1, 25));
    expect(stampOf(again)).not.toBe(a);
    again.ph.remove(plain);
  }, 120_000);
});

describe('open ground', () => {
  it('every wake spot by every fire, from every side, and the Hollow start, is open ground', () => {
    const bad: string[] = [];
    let wet = 0;
    for (const f of fires()) {
      for (let k = -1; k < 12; k++) {
        const toward = k < 0 ? undefined : { x: f.pos.x + Math.sin((k * Math.PI) / 6) * 20, z: f.pos.z + Math.cos((k * Math.PI) / 6) * 20 };
        const s = spotBy(fakeGame(), f, toward);
        if (openGround(w, s.x, s.y, s.z)) continue;
        // afloat by a fire in the Drowned Places is allowed: the body clear and water under it
        if (f.under && openGround(w, s.x, s.y, s.z, true)) { wet++; continue; }
        bad.push(`${f.id}${k < 0 ? '' : `@${k * 30}`} (${s.x.toFixed(1)}, ${s.y.toFixed(1)}, ${s.z.toFixed(1)})`);
      }
    }
    expect(bad, bad.join('\n')).toEqual([]);
    // (only the fires whose foot is under water wake you afloat)
    expect(wet).toBeLessThan(13 * 4);
    expect(openGround(w, 3, W.H.h(3, 21) + 0.05, 21)).toBe(true);
  });

  it('a save whose spot is inside a solid wakes you on open ground', () => {
    // inside a tree trunk in the Hollow, and inside the hill under it
    const trunk = W.props.find((p) => p.label.startsWith('tree trunk') && p.c.type === 'cyl' && Math.hypot(p.c.x, p.c.z) < 120)!.c as { x: number; y: number; z: number; hh: number };
    for (const at of [{ x: trunk.x, y: trunk.y - trunk.hh + 0.1, z: trunk.z }, { x: 3, y: W.H.h(3, 21) - 6, z: 21 }]) {
      expect(openGround(w, at.x, at.y, at.z)).toBe(false);
      const f = wakeFireFor(fires(), at.x, at.y, at.z, false)!;
      const s = spotBy(fakeGame(), f, at);
      expect(openGround(w, s.x, s.y, s.z)).toBe(true);
      // and the unstuck search from the spot itself finds open ground within 10 m
      const near = nearestOpenGround(w, at.x, Math.max(at.y, W.H.h(at.x, at.z)), at.z)!;
      expect(near).not.toBeNull();
      expect(openGround(w, near.x, near.y, near.z)).toBe(true);
      expect(Math.hypot(near.x - at.x, near.z - at.z)).toBeLessThanOrEqual(10.01);
    }
  });

  it('the save never keeps a buried spot: it keeps the last safe one', () => {
    const trunk = W.props.find((p) => p.label.startsWith('tree trunk'))!.c as { x: number; y: number; z: number; hh: number };
    const buried = { x: trunk.x, y: trunk.y - trunk.hh + 0.1, z: trunk.z };
    const safe = { x: 3, y: W.H.h(3, 21) + 0.05, z: 21 };
    expect(keepSpot(w, { pos: buried, grounded: true, swimming: false, held: false }, safe)).toEqual(safe);
    expect(keepSpot(w, { pos: buried, grounded: true, swimming: false, held: false }, null)).toBeNull();
    expect(keepSpot(w, { pos: safe, grounded: true, swimming: false, held: false }, null)).toEqual(safe);
    // riding, gliding, on a lift: the last safe spot, not where the ride is
    expect(keepSpot(w, { pos: { x: 3, y: safe.y + 9, z: 21 }, grounded: false, swimming: false, held: true }, safe)).toEqual(safe);
  });
});

describe('the unstuck watch', () => {
  const body = (o: Partial<StuckBody> = {}): StuckBody => ({ pos: { x: 3, y: W.H.h(3, 21) + 0.05, z: 21 }, vel: { x: 0, y: 0, z: 0 }, grounded: true, swimming: false, pushing: false, held: false, ...o });
  const run = (watch: StuckWatch, b: StuckBody, secs: number) => {
    let why = null;
    for (let t = 0; t < secs && !why; t += 1 / 60) why = watch.check(1 / 60, b);
    return why;
  };

  it('standing on open ground is not stuck, and is kept as the last safe spot once walked off', () => {
    const watch = new StuckWatch(w);
    expect(run(watch, body(), 3)).toBeNull();
    // (not yet: a spot is kept only once the hero has walked off it, so a trap is never kept)
    expect(watch.lastSafe).toBeNull();
    const here = watch.pending!;
    expect(here).not.toBeNull();
    expect(run(watch, body({ pos: { x: 4, y: W.H.h(4, 21) + 0.05, z: 21 } }), 0.5)).toBeNull();
    expect(watch.lastSafe).toEqual(here);
    // put somewhere (a wake, a rescue): nothing is safe until walked again
    watch.moved();
    expect(watch.lastSafe).toBeNull();
    expect(watch.pending).toBeNull();
  });

  it('buried in a solid, pushing or not, for half a second: freed to open ground', () => {
    const trunk = W.props.find((p) => p.label.startsWith('tree trunk'))!.c as { x: number; y: number; z: number; hh: number };
    const pos = { x: trunk.x, y: trunk.y - trunk.hh + 0.1, z: trunk.z };
    for (const pushing of [false, true]) {
      const watch = new StuckWatch(w);
      expect(run(watch, body({ pos, pushing }), 0.4)).toBeNull();
      expect(run(watch, body({ pos, pushing }), 0.2)).toBe('buried');
    }
    const to = nearestOpenGround(w, pos.x, pos.y, pos.z)!;
    expect(openGround(w, to.x, to.y, to.z)).toBe(true);
  });

  it('wedged: pushing, off the ground and going nowhere', () => {
    const watch = new StuckWatch(w);
    const b = body({ grounded: false, pushing: true });
    expect(run(watch, b, 0.6)).toBe('wedged');
  });

  it('a V-notch the stick cannot move: the capsule hangs between two faces, flagged, and set down beside it', () => {
    // two steep slabs meeting in a V on open land east of the Hollow
    const cx = 30, cz = 40, gy = W.H.h(cx, cz);
    const ph = W.ph, tilt = 0.45;
    const a = ph.world.createCollider(slab(cx - 0.9, gy + 1.2, cz, tilt));
    const c = ph.world.createCollider(slab(cx + 0.9, gy + 1.2, cz, -tilt));
    try {
      ph.teleportPlayer(cx, gy + 2.2, cz);
      ph.step(1 / 60);
      const watch = new StuckWatch(w), p = { x: 0, y: 0, z: 0 };
      let vy = 0, why = null, grounded = false;
      for (let i = 0; i < 180 && !why; i++) {
        const r = ph.movePlayer(0.05, vy / 60, 0, grounded);
        grounded = r.grounded && vy <= 0.01;
        vy = grounded ? -0.8 : Math.max(-38, vy - 31 / 60);
        ph.step(1 / 60);
        ph.playerFeet(p);
        why = watch.check(1 / 60, { pos: p, vel: { x: 3, y: vy, z: 0 }, grounded, swimming: false, pushing: true, held: false });
      }
      expect(['crease', 'wedged', 'buried']).toContain(why);
      const to = nearestOpenGround(w, p.x, p.y, p.z, { minR: 0.6 });
      expect(to).not.toBeNull();
      expect(openGround(w, to!.x, to!.y, to!.z)).toBe(true);
    } finally {
      ph.remove(a); ph.remove(c);
    }
  });

  it('out of the world, fallen through the land, NaN: named at once (or in a quarter second)', () => {
    expect(run(new StuckWatch(w), body({ pos: { x: HALF + 3, y: 240, z: 0 } }), 0.1)).toBe('bounds');
    expect(run(new StuckWatch(w), body({ pos: { x: 3, y: KILL_Y - 5, z: 21 } }), 0.1)).toBe('bounds');
    const under = { x: 3, y: W.H.h(3, 21) - 5, z: 21 };
    expect(inHill(W.H, under.x, under.y, under.z)).toBe(true);
    expect(run(new StuckWatch(w), body({ pos: under, grounded: false }), 0.4)).toBe('fell');
    expect(run(new StuckWatch(w), body({ pos: { x: NaN, y: 0, z: 0 } }), 0.1)).toBe('nan');
    expect(run(new StuckWatch(w), body({ vel: { x: 0, y: Infinity, z: 0 } }), 0.1)).toBe('nan');
  });

  it('held under the water with no way up: out after three seconds', () => {
    const flooded: StuckWorld = { ...w, water: (x, z, y) => y + 3 };
    const watch = new StuckWatch(flooded);
    expect(run(watch, body(), 2.5)).toBeNull();
    expect(run(watch, body(), 1)).toBe('drowned');
  });

  it('a ride or a scene owns the body: only NaN and the bounds count', () => {
    const watch = new StuckWatch(w);
    expect(run(watch, body({ held: true, grounded: false, pushing: true, pos: { x: 3, y: W.H.h(3, 21) - 5, z: 21 } }), 2)).toBeNull();
    expect(run(watch, body({ held: true, pos: { x: NaN, y: 0, z: 0 } }), 0.1)).toBe('nan');
  });

  it('the last safe spot is never in a solid, under water or afloat', () => {
    const watch = new StuckWatch(w);
    run(watch, body(), 1);
    run(watch, body({ pos: { x: 4, y: W.H.h(4, 21) + 0.05, z: 21 } }), 1);
    const safe = watch.lastSafe;
    expect(safe).not.toBeNull();
    const trunk = W.props.find((p) => p.label.startsWith('tree trunk'))!.c as { x: number; y: number; z: number; hh: number };
    const inTrunk = { x: trunk.x, y: trunk.y - trunk.hh + 0.1, z: trunk.z }, afloat = { x: 40, y: 230, z: 80 };
    run(watch, body({ pos: inTrunk }), 0.4);
    run(watch, body({ swimming: true, pos: afloat }), 1);
    run(watch, body({ pos: { x: 3, y: W.H.h(3, 21) + 0.05, z: 21 } }), 1);
    for (const s of [watch.lastSafe, watch.pending]) {
      if (!s) continue;
      expect(s).not.toEqual(inTrunk);
      expect(s).not.toEqual(afloat);
      expect(openGround(w, s.x, s.y, s.z)).toBe(true);
    }
  });
});

/** A thin slab leaning by `tilt` radians off the upright, about the z axis. */
function slab(x: number, y: number, z: number, tilt: number) {
  return RAPIER.ColliderDesc.cuboid(0.15, 1.6, 4).setTranslation(x, y, z).setRotation({ x: 0, y: 0, z: Math.sin(tilt / 2), w: Math.cos(tilt / 2) });
}
