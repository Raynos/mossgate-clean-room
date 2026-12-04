import { describe, expect, it } from 'vitest';
import { UNDER_FIRE_XZ } from '../../world/under';
import { RISE_SECONDS, riseOf, spentOf } from './animhooks';
import { BOSSES } from './bosses';
import { HeroBot, runFight, type BotOpts, type FightResult } from './bots';
import { HUSH, HUSH_REST, restHeal, wakeFire } from './hush';
import { TELL } from './kinds';
import { makeRig, record, run, strikeAt, type Rig } from './testing';
import type { Enemy } from './types';

// Old Hush, a fight you choose (BORROW-R1 borrow 5). The hearth stands at the
// origin; he rises 13 m north of it (as at the Cold Hearth: hearth (100, 32),
// lair spawn (100, 45)), and the hero walks in from the south-east.
function lair(seed: number, lit = false): { r: Rig; h: Enemy } {
  const r = makeRig(20, seed);
  r.env.zoneId = 'coldhearth';
  r.env.fires.push({ id: 'cold_hearth', x: 0, y: 0, z: 0, lit });
  r.player.x = 18; r.player.z = -16;
  const h = r.world.spawnElite('oldhush', 0, 0, 13);
  return { r, h };
}

/** The quest-geared level-20 hero: staff and sling (tier 0, no kiln), the flame (60 s a light), the main quest's food. */
const GEAR: BotOpts = { policy: 'answer', ranged: 'sling', flame: true, flameSeconds: 60, food: [0.35, 0.35, 0.35, 0.7, 0.7] };

type HushFight = FightResult & { snuffs: number; idle: number };

/**
 * A fight, with how often the hearth went out and the longest spell with
 * nothing to do: no foe in the open within 8 m to hit, no blow winding up to
 * answer, nothing landed.
 */
function fight(opts: BotOpts, seed: number, maxT = 600): HushFight {
  const { r, h } = lair(seed);
  const bot = new HeroBot(r, { ...opts, seed });
  let t = 0, last = -1, idle = 0, snuffs = 0;
  const mark = () => { if (last >= 0) idle = Math.max(idle, t - last); last = t; };
  r.world.events.on('enemyHit', mark);
  r.world.events.on('windup', mark);
  r.world.events.on('noticed', ({ enemy: e }) => { if (e === h && last < 0) last = t; });
  r.world.events.on('fireSnuffedBy', (e) => { if (e.fire === 'cold_hearth') snuffs++; });
  const f = runFight(r, bot, () => h.state === 'dead', maxT, 1 / 60, (tt) => {
    t = tt;
    const near = r.world.enemies.some((e) => e.state !== 'dead' && !e.hidden && Math.hypot(e.x - r.player.x, e.z - r.player.z) < 8);
    if (near && last >= 0) mark();
  });
  if (last >= 0) idle = Math.max(idle, t - last);
  return { ...f, snuffs, idle };
}

describe('Old Hush: the rules of the fight', () => {
  it('the rest brazier before the ring heals in full, stands clear of his wake ring and his cloak', () => {
    expect(restHeal(HUSH_REST.fire)).toBe(1);
    // the rule and the prop agree on where it stands
    expect(UNDER_FIRE_XZ[HUSH_REST.fire]?.slice(0, 2)).toEqual([HUSH_REST.x, HUSH_REST.z]);
    expect(restHeal('cold_hearth')).toBe(0);
    const fromHearth = Math.hypot(HUSH_REST.x - 100, HUSH_REST.z - 32);
    expect(fromHearth).toBeGreaterThan(27); // the lair wakes at 27 m
    expect(fromHearth).toBeLessThan(42); // on the Cold Hearth's floor
    expect(Math.hypot(HUSH_REST.x - 100, HUSH_REST.z - 45)).toBeGreaterThan(BOSSES.oldhush.cloak!.radius);
  });

  it('lighting the hearth mid-fight still wakes you by the rest brazier, not in his ring', () => {
    const lit = new Set(['cold_hearth', HUSH_REST.fire]);
    expect(wakeFire('cold_hearth', (id) => lit.has(id))).toBe(HUSH_REST.fire);
    lit.delete(HUSH_REST.fire);
    expect(wakeFire('cold_hearth', (id) => lit.has(id))).toBe('cold_hearth');
    expect(wakeFire('hollow_pond', () => true)).toBe('hollow_pond');
  });

  it('no snuffer ever puts out the rest brazier', () => {
    const r = makeRig(19, 5);
    r.env.fires.push({ id: 'hush_rest', x: 6, y: 0, z: 0, lit: true });
    r.player.x = -80;
    r.world.spawn({ kind: 'snuffer', level: 19, x: 0, y: 0, z: 0, instant: true });
    r.world.spawn({ kind: 'hushling', level: 19, x: 2, y: 0, z: 2, instant: true });
    const snuffed = record(r.world, 'fireSnuffedBy');
    run(r, 20);
    expect(snuffed).toHaveLength(0);
    expect(r.env.fires[0].lit).toBe(true);
  });

  it('his big blow winds up for 1.4 s along a marked lane you can step out of', () => {
    const big = BOSSES.oldhush.attacks.filter((a) => a.dmg >= 1.3);
    expect(big.length).toBeGreaterThan(0);
    for (const a of big) {
      expect(a.windup).toBeGreaterThanOrEqual(TELL.bossBig);
      expect(a.marker).toBe(true);
      expect(a.shape).toBe('lunge');
      expect(a.width ?? 0.6).toBeLessThanOrEqual(1.5);
    }
  });

  it('after his ring he stands spent and open, hit or missed: the time to step in', () => {
    const rings = BOSSES.oldhush.attacks.filter((a) => a.shape === 'nova' && (a.radius ?? 0) > 0);
    expect(rings.map((a) => a.id).sort()).toEqual(['deephush', 'hushwave']);
    for (const a of rings) { expect(a.spent).toBe(true); expect(a.recover).toBe(HUSH.spent); }
    // in a real fight: every ring, whether it caught the hero or not, is followed by HUSH.spent open seconds
    let seen = 0, caught = 0;
    for (const seed of [1, 2, 3]) {
      const { r, h } = lair(seed, true);
      r.player.x = 0; r.player.z = 3;
      const bot = new HeroBot(r, { ...GEAR, seed });
      let ringAt = -1, t = 0, hitHero = false;
      r.world.events.on('playerHit', () => { if (ringAt >= 0) hitHero = true; });
      runFight(r, bot, () => seen >= 6, 240, 1 / 60, () => {
        t += 1 / 60;
        const a = h.attack;
        if (h.state === 'attack' && a && (a.id === 'hushwave' || a.id === 'deephush') && ringAt < 0) { ringAt = t; hitHero = false; }
        if (ringAt >= 0 && h.state === 'recover') {
          // open from the recover's first frames (the flag is read at the top of a frame) to its end
          if (h.stateT > 0.05) {
            expect(h.exposed).toBe(true);
            expect(spentOf(h)).toBeCloseTo(1 - h.stateT / HUSH.spent, 1);
            // the head rises only in the last half second
            const left = HUSH.spent - h.stateT;
            if (left > RISE_SECONDS + 0.05) expect(riseOf(h)).toBe(0);
            if (left < RISE_SECONDS - 0.05) expect(riseOf(h)).toBeCloseTo(1 - left / RISE_SECONDS, 1);
          }
          if (h.stateT > HUSH.spent - 0.1) { seen++; if (hitHero) caught++; ringAt = -1; }
        } else if (ringAt >= 0 && h.state !== 'attack') ringAt = -1;
      });
    }
    expect(seen).toBeGreaterThan(2);
    // some of those rings caught the hero, and he was open after them all the same
    expect(caught).toBeGreaterThan(0);
  });

  it('never puts a fire out from afar: no snuff of his own, no phase that snuffs', () => {
    expect(BOSSES.oldhush.attacks.some((a) => a.shape === 'snuff')).toBe(false);
    expect(BOSSES.oldhush.phases.some((p) => p.snuffAll)).toBe(false);
  });

  it('lighting the hearth opens a 3 s window of double damage, then snuffers come for it, and it holds 30 s', () => {
    const { r, h } = lair(3);
    r.player.x = 0; r.player.z = -3;
    run(r, 3);
    expect(h.aggro).toBe(true);
    expect(h.shielded).toBe(true);
    let cloaked = strikeAt(r, h, 0.2)[0];
    while (cloaked.crit) cloaked = strikeAt(r, h, 0.2)[0];
    r.env.fires[0].lit = true;
    run(r, 0.6);
    expect(h.shielded).toBe(false);
    expect(h.exposed).toBe(true);
    let open = strikeAt(r, h, 0.2)[0];
    while (open.crit) open = strikeAt(r, h, 0.2)[0];
    // uncloaked (x3.3) and exposed (x2)
    expect(open.amount / cloaked.amount).toBeGreaterThan(5);
    run(r, HUSH.window - 0.6);
    // the window is shut (he may be spent after a ring, which is its own opening)
    expect(h.exposed && !(h.state === 'recover' && (h.attack as { spent?: boolean } | null)?.spent)).toBe(false);
    // within 3 s of the window shutting the keepers are up and walking at the hearth (ROUND-1-CHECK Borrow 5)
    let committed = -1;
    run(r, 3, 1 / 60, {
      each: (t) => {
        if (r.world.enemies.some((e) => e.kind === 'snuffer' && e.state !== 'dead' && (e as unknown as { fireId: string | null }).fireId === 'cold_hearth')) committed = t;
        return committed >= 0;
      },
    });
    expect(committed, 'a keeper set out for the hearth').toBeGreaterThanOrEqual(0);
    const keepers = r.world.enemies.filter((e) => e.kind === 'snuffer' && e.state !== 'dead');
    expect(keepers.length).toBe(2);
    // they wait by it while it holds: it is still lit a second before the hold gives
    const fire = r.env.fires[0];
    run(r, HUSH.hold - HUSH.window - 3 - 1);
    expect(fire.lit).toBe(true);
    for (const k of keepers) expect(Math.hypot(k.x - fire.x, k.z - fire.z), 'standing by the hearth').toBeLessThan(6);
    // left alone, they put it out once it no longer holds, and the cloak comes back
    r.player.x = 60; r.player.z = -60;
    const snuffed = record(r.world, 'fireSnuffedBy');
    run(r, 20, 1 / 60, { each: () => snuffed.length > 0 });
    expect(snuffed.map((s) => s.enemy.kind)).toEqual(['snuffer']);
    expect(r.env.fires[0].lit).toBe(false);
    run(r, 1);
    expect(h.shielded).toBe(true);
  });

  it('once lit the hearth holds, longer each time it is put out, and his little ones are never more than three', () => {
    const { r, h } = lair(6);
    r.player.x = 0; r.player.z = -3;
    run(r, 3);
    expect(h.aggro).toBe(true);
    // the hero stands off in the ring, mended every frame, and never touches a snuffer
    r.player.x = 0; r.player.z = -18;
    const snuffed = record(r.world, 'fireSnuffedBy');
    const lit: number[] = [], out: number[] = [];
    let t = 0, most = 0;
    // and relights the hearth the moment it goes out
    run(r, 300, 1 / 60, {
      each: () => {
        t += 1 / 60;
        r.sim.healPlayer(1e6);
        const fire = r.env.fires[0];
        if (!fire.lit) { fire.lit = true; lit.push(t); }
        if (snuffed.length > out.length) out.push(t);
        const adds = r.world.enemies.filter((e) => (e.kind === 'hushling' || e.kind === 'snuffer') && e.state !== 'dead').length;
        most = Math.max(most, adds);
      },
    });
    expect(most).toBeLessThanOrEqual(HUSH.adds);
    // five minutes of nothing but relighting: three snuffs at most
    expect(out.length).toBeGreaterThan(0);
    expect(out.length).toBeLessThanOrEqual(3);
    for (let i = 0; i < out.length; i++) expect(out[i] - lit[i]).toBeGreaterThanOrEqual(HUSH.hold + HUSH.holdGrow * i);
  });

  it('after a lost fight he goes home and the hearth holds as at first', () => {
    const { r, h } = lair(7);
    r.player.x = 0; r.player.z = -3;
    run(r, 3);
    r.env.fires[0].lit = true;
    run(r, 1);
    expect(r.world.fireHeld('cold_hearth')).toBeGreaterThan(HUSH.hold - 2);
    // the hero runs off; he walks home
    r.player.x = 200; r.player.z = -200;
    run(r, 20);
    expect(h.aggro).toBe(false);
    expect(r.world.fireHeld('cold_hearth')).toBe(0);
  });

  it('a snuffer that is hit lets go of the hearth for a while', () => {
    const { r, h } = lair(4);
    r.player.x = 0; r.player.z = -3;
    run(r, 3);
    r.env.fires[0].lit = true;
    run(r, HUSH.hold + 1);
    const keepers = r.world.enemies.filter((e) => e.kind === 'snuffer' && e.state !== 'dead');
    expect(keepers.length).toBe(2);
    const snuffed = record(r.world, 'fireSnuffedBy');
    r.player.x = 60; r.player.z = -60;
    // knock each one off whenever it is near the hearth
    run(r, 6, 1 / 60, { each: () => void keepers.forEach((k) => Math.hypot(k.x, k.z) < 5 && strikeAt(r, k, 0.01)) });
    expect(snuffed).toHaveLength(0);
    expect(r.env.fires[0].lit).toBe(true);
    expect(h.state).not.toBe('dead');
  });

  it('while the hearth burns he keeps to its light: his walk, his blinks and his lunges stay in the ring', () => {
    // PLAYTHROUGH-R1 problem 57: with the hero at the ring's north edge his blinks and lunges carried the fight out of it
    const R = BOSSES.oldhush.cloak!.radius;
    for (const [seed, x, z] of [[1, 0, 26], [2, 10, 24], [3, -15, 20], [4, 0, 33]]) {
      const { r, h } = lair(seed, true);
      r.player.x = x; r.player.z = z;
      const blinks = record(r.world, 'windup');
      let far = 0, hit = false;
      run(r, 150, 1 / 60, {
        each: (t) => {
          r.env.fires[0].lit = true; // the hero keeps it lit
          if (!hit && t > 2) { h.hp = Math.round(h.maxHp * 0.45); strikeAt(r, h, 1); hit = true; } // into his blinking phase
          if (!h.hidden) far = Math.max(far, Math.hypot(h.x, h.z));
        },
      });
      expect(blinks.filter((b) => b.enemy === h && b.attack.id === 'vanish').length, `seed ${seed}`).toBeGreaterThan(5);
      expect(far, `seed ${seed}: hero at (${x}, ${z})`).toBeLessThanOrEqual(R);
    }
  });

  it('says when he is cloaked (`cloaked`), and a guard is not a cloak', () => {
    const { r, h } = lair(6);
    r.player.x = 0; r.player.z = 6;
    run(r, 3);
    expect(h.cloaked).toBe(true);
    r.env.fires[0].lit = true;
    run(r, 1);
    expect(h.cloaked).toBe(false);
    r.env.fires[0].lit = false;
    run(r, 1);
    expect(h.cloaked).toBe(true);
    // a burrback's rolling armour shields it, but it wears no cloak
    const b = r.world.spawn({ kind: 'burrback', level: 20, x: 4, y: 0, z: 4, instant: true });
    expect(b.cloaked ?? false).toBe(false);
  });
});

describe('Old Hush: a level-20 hero in quest gear', () => {
  const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];

  it('who plays like a person (250 ms late, one dodge in five missed) and keeps the hearth wins in 3 to 5 minutes', () => {
    const runs = SEEDS.map((s) => fight({ ...GEAR, hearth: 'cold_hearth' }, s));
    // it reads as a fight, not a slog: the hearth goes out three times at most, and
    // there is always something to hit or step out of within 15 s
    for (const f of runs) {
      expect(f.snuffs).toBeLessThanOrEqual(3);
      expect(f.idle).toBeLessThanOrEqual(15);
    }
    const wins = runs.filter((f) => f.won).map((f) => f.time).sort((a, b) => a - b);
    expect(wins.length).toBeGreaterThanOrEqual(6);
    const median = wins[Math.floor(wins.length / 2)];
    expect(median).toBeGreaterThanOrEqual(180);
    expect(median).toBeLessThanOrEqual(300);
    for (const t of wins) {
      expect(t).toBeGreaterThan(150);
      expect(t).toBeLessThan(330);
    }
  });

  it('who fights well but never lights the hearth loses', () => {
    for (const s of SEEDS.slice(0, 4)) expect(fight(GEAR, s).won).toBe(false);
  });

  it('who mashes loses fast', () => {
    for (const s of SEEDS.slice(0, 4)) {
      const f = fight({ policy: 'masher' }, s);
      expect(f.died).toBe(true);
      expect(f.time).toBeLessThan(90);
    }
  });
});
