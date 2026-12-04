import { describe, expect, it } from 'vitest';
import type { GameEvents } from '../../core/events';
import { ENEMIES, type EnemyId } from '../../data/roster';
import { WEAPON_DATA } from '../../sim/data/weapons';
import { enemyStats } from '../../sim/rules';
import { packFight } from './bots';
import { KINDS, isRangedShape, type AttackSpec } from './kinds';
import { makeRig, record, run, strikeAt, type Rig } from './testing';
import type { Enemy } from './types';
import { TUNING } from './world';

const KIND_IDS = Object.keys(ENEMIES) as EnemyId[];
const bandMid = (k: EnemyId): number => Math.round((ENEMIES[k].band[0] + ENEMIES[k].band[1]) / 2);

function killWith(r: Rig, e: Enemy, power = 1000): void {
  for (let i = 0; i < 400 && e.state !== 'dead'; i++) {
    if (e.hidden) run(r, 0.2);
    else strikeAt(r, e, power);
  }
}

function killedEvents(r: Rig): GameEvents['enemyKilled'][] {
  const out: GameEvents['enemyKilled'][] = [];
  r.sim.bus.on('enemyKilled', (e) => out.push(e));
  return out;
}

describe('camps', () => {
  it('wake near the player, sleep far away, respawn on a timer, never pop in close', () => {
    const r = makeRig(2);
    r.world.setCamps([{ id: 'm1', zone: 'meadow', kind: 'mossling', x: 0, z: 0, radius: 5, count: 3, level: 2, respawn: 20 }], []);
    const spawned = record(r.world, 'spawned');
    r.player.x = 200;
    run(r, 1);
    expect(r.world.enemies).toHaveLength(0);

    r.player.x = 80;
    run(r, 0.5);
    expect(r.world.enemies).toHaveLength(3);
    for (const e of r.world.enemies) expect(Math.hypot(e.x - r.player.x, e.z - r.player.z)).toBeGreaterThanOrEqual(40);

    r.player.x = 150; // beyond 135: silent despawn
    run(r, 0.5);
    expect(r.world.enemies).toHaveLength(0);

    // waking with the player standing in the camp: nobody pops in
    r.player.x = 20;
    run(r, 2);
    expect(r.world.enemies).toHaveLength(0);
    r.player.x = 60;
    run(r, 0.5);
    expect(r.world.enemies).toHaveLength(3);
    expect(spawned.length).toBe(6);

    // kill one; it comes back after its timer
    const victim = r.world.enemies[0];
    killWith(r, victim);
    expect(victim.state).toBe('dead');
    run(r, 5);
    expect(r.world.enemies).toHaveLength(2);
    run(r, 14);
    expect(r.world.groupAlive('m1')).toBe(2);
    run(r, 3);
    expect(r.world.groupAlive('m1')).toBe(3);
  });

  it('elite spots spawn their elite; respawn 0 never returns; scripted ones are left to the script', () => {
    const r = makeRig(5);
    r.world.setCamps([], [
      { elite: 'burrbeard', x: 0, z: 0, respawn: 0 },
      { elite: 'oldhush', x: 10, z: 0, respawn: 0, scripted: true },
    ]);
    r.player.x = 60;
    run(r, 0.5);
    expect(r.world.enemies).toHaveLength(1);
    const b = r.world.enemies[0];
    expect(b.elite).toBe('burrbeard');
    killWith(r, b);
    run(r, 60);
    expect(r.world.enemies.filter((e) => e.elite)).toHaveLength(0);
  });
});

describe('floaters come down to the staff', () => {
  // a wisp used to hang 5-9 m off and a crow 5 m up: a staff (2.6 m, 140°) never touched them
  for (const kind of ['wisp', 'galecrow', 'glowmoth'] as EnemyId[]) {
    it(`${kind}: after it attacks, a standing staff can hit it while it is open`, () => {
      const r = makeRig(10, 3);
      r.player.invulnerable = true;
      const e = r.world.spawn({ kind, level: 10, x: 0, y: 0, z: 10, yaw: Math.PI, instant: true });
      const hits = record(r.world, 'enemyHit');
      let tried = -1, open = 0;
      run(r, 30, 1 / 60, {
        each: (t) => {
          if (e.state !== 'recover' || t - tried < 0.5) return;
          const yaw = Math.atan2(e.x - r.player.x, e.z - r.player.z);
          const before = hits.length;
          r.world.strike({ weapon: 'staff', x: r.player.x, y: r.player.y, z: r.player.z, yaw, range: 2.6, arc: (140 * Math.PI) / 180, power: 0.001, onFire: false });
          if (hits.length > before) { tried = t; if (e.exposed) open++; }
        },
      });
      expect(open, `${kind} hits while open`).toBeGreaterThanOrEqual(2);
    });
  }
});

describe('every flyer comes into melee reach after each attack', () => {
  // PLAYTHROUGH-R1 problem 30: glowmoths shed spores from 6 m up and away and an axe never touched them.
  // After every attack that hurts (or the follow-up that is its window: a wisp's mote, then its dip),
  // a standing staff swung at it lands before it winds up again. Packs of four with a rare, as the caves camp them.
  for (const kind of KIND_IDS.filter((k) => KINDS[k].flying)) {
    it(`${kind}: each attack of a pack and its rare`, () => {
      const L = bandMid(kind);
      const r = makeRig(L, 5);
      r.player.invulnerable = true;
      for (let i = 0; i < 4; i++) {
        const a = (i - 1.5) * 0.35;
        r.world.spawn({ kind, level: L, tier: i === 0 ? 'rare' : 'normal', x: Math.sin(a) * 9, y: 0, z: Math.cos(a) * 9, yaw: Math.PI + a, group: 'p', instant: true });
      }
      const open = new Map<Enemy, { id: string; next?: string; reached: boolean }>();
      const tally: Record<string, [number, number]> = {};
      const close = (e: Enemy): void => {
        const c = open.get(e);
        if (!c) return;
        const t = (tally[c.id] ??= [0, 0]);
        t[0]++;
        if (c.reached) t[1]++;
        open.delete(e);
      };
      run(r, 60, 1 / 60, {
        each: () => {
          r.sim.healPlayer(1e6);
          for (const e of r.world.enemies) {
            const a = e.attack as AttackSpec | null;
            if (e.state === 'dead') { close(e); continue; }
            if (e.state === 'windup' && a && open.get(e)?.next !== a.id) close(e);
            if (e.state !== 'recover' || !a) continue;
            if (!open.has(e) && a.dmg > 0) open.set(e, { id: a.id, next: a.next, reached: false });
            const c = open.get(e);
            if (!c || c.reached) continue;
            const yaw = Math.atan2(e.x - r.player.x, e.z - r.player.z);
            const hits = r.world.strike({ weapon: 'staff', x: r.player.x, y: r.player.y, z: r.player.z, yaw, range: 2.6, arc: 0.3, power: 0.001, onFire: false });
            if (hits.some((h) => h.enemy === e)) c.reached = true;
          }
        },
      });
      const ids = Object.keys(tally);
      expect(ids.length, `${kind} attacked`).toBeGreaterThanOrEqual(2);
      for (const id of ids) expect(tally[id][1] / tally[id][0], `${kind} ${id} reached ${tally[id][1]} of ${tally[id][0]}`).toBeGreaterThanOrEqual(0.9);
    });
  }

  it('a hero with a melee weapon and no sling wins a glowmoth pack, losing under a third', () => {
    for (const melee of ['staff', 'axe'] as const) {
      let lost = 0;
      for (const seed of [1, 2, 3, 4, 5, 6]) {
        const f = packFight('glowmoth', bandMid('glowmoth'), { policy: 'answer', melee, ranged: null, flame: true }, seed, 3);
        expect(f.won, `${melee} seed ${seed}`).toBe(true);
        lost += Math.min(1, f.taken);
      }
      expect(lost / 6, melee).toBeLessThan(1 / 3);
    }
  });
});

describe('a foe going home', () => {
  // PLAYTHROUGH-R1 problem 35: a warden whose plinth sat off its landing was set back on the landing each time
  // it walked home, so it stood in "return" for good, whole and unhittable.
  const setup = (): { r: Rig; e: Enemy } => {
    const r = makeRig(12, 2);
    r.player.invulnerable = true;
    const e = r.world.spawn({ kind: 'stonewarden', level: 12, x: 0, y: 0, z: 0, yaw: 0, leash: 13, instant: true });
    // drawn off past its leash by the hero standing beyond
    e.x = 0; e.z = 16;
    r.player.x = 0; r.player.z = 19;
    run(r, 3, 1 / 60, { each: () => e.state === 'return' });
    expect(e.state).toBe('return');
    return { r, e };
  };

  it('gets home when nothing stops it, whole again', () => {
    const { r, e } = setup();
    e.hp = e.maxHp * 0.5;
    r.player.z = 60; // the hero has gone
    run(r, 15, 1 / 60, { each: () => e.state !== 'return' });
    expect(e.state).not.toBe('return');
    expect(Math.hypot(e.x, e.z)).toBeLessThan(1.5);
    expect(e.hp).toBe(e.maxHp);
  });

  it('gives up the way home when it gets no nearer, and fights the hero there', () => {
    const { r, e } = setup();
    // the world sets it back by the hero each time it strays (the giant's landings did this)
    const back = (): void => { if (e.z < 12) e.z = 15; };
    let returning = 0, frames = 0, hit = false;
    run(r, 12, 1 / 60, {
      each: (t) => {
        back();
        if (t < 4) return;
        frames++;
        if (e.state === 'return') returning++;
        if (!hit && e.state !== 'return' && !e.hidden) hit = strikeAt(r, e, 1).length > 0;
      },
    });
    expect(returning / frames, 'share of the last 8 s spent going home').toBeLessThan(0.1);
    expect(e.aggro).toBe(true);
    expect(hit, 'the hero can hit it').toBe(true);
  });
});

describe('every kind', () => {
  for (const kind of KIND_IDS) {
    it(`${kind}: notices, closes in, winds up, hits and can be killed`, () => {
      const L = bandMid(kind);
      const r = makeRig(L, 3);
      const near = KINDS[kind].dormant ? 4 : 10;
      const e = r.world.spawn({ kind, level: L, x: 0, y: 0, z: near, yaw: Math.PI, instant: true });
      const noticed = record(r.world, 'noticed');
      const windups = record(r.world, 'windup');
      const hits = record(r.world, 'playerHit');
      const states = new Set<string>();
      run(r, 30, 1 / 60, {
        each: () => {
          states.add(e.state);
          return hits.length >= 2;
        },
      });
      expect(noticed.length).toBeGreaterThan(0);
      expect(windups.length).toBeGreaterThan(0);
      expect(hits.length).toBeGreaterThan(0);
      expect([...states].some((s) => s === 'chase' || s === 'strafe' || s === 'flee')).toBe(true);
      for (const h of hits) expect(h.from).toBe(e);

      const died = record(r.world, 'enemyDied');
      const killed = killedEvents(r);
      killWith(r, e);
      expect(e.state).toBe('dead');
      expect(died).toHaveLength(1);
      expect(killed).toHaveLength(1);
      run(r, TUNING.corpseTime + 0.5);
      expect(r.world.enemies).toHaveLength(0);
    });
  }
});

describe('fairness', () => {
  it('attack tokens: at most 2 normal melee attackers (3 from the bog up) and 2 ranged at once', () => {
    const r = makeRig(11, 5);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      r.world.spawn({ kind: 'mossling', level: 11, x: Math.sin(a) * 6, y: 0, z: Math.cos(a) * 6, instant: true });
    }
    for (let i = 0; i < 3; i++) r.world.spawn({ kind: 'pelter', level: 11, x: -12 + i * 6, y: 0, z: 14, instant: true });
    let maxMelee = 0, maxRanged = 0, attacks = 0;
    run(r, 30, 1 / 60, {
      each: () => {
        let melee = 0, ranged = 0;
        for (const e of r.world.enemies) {
          if (e.state !== 'windup' && e.state !== 'attack') continue;
          const a = e.attack as AttackSpec;
          if (a.dmg <= 0) continue;
          if (isRangedShape(a.shape)) ranged++;
          else melee++;
        }
        attacks += melee + ranged;
        maxMelee = Math.max(maxMelee, melee);
        maxRanged = Math.max(maxRanged, ranged);
      },
    });
    expect(attacks).toBeGreaterThan(0);
    expect(maxMelee).toBeGreaterThanOrEqual(1);
    expect(maxMelee).toBeLessThanOrEqual(TUNING.maxMeleeTokens + 1);
    expect(maxRanged).toBeLessThanOrEqual(TUNING.maxRangedTokens);
  });

  it('the meadow keeps two melee attackers at once', () => {
    const r = makeRig(2, 5);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      r.world.spawn({ kind: 'mossling', level: 2, x: Math.sin(a) * 5, y: 0, z: Math.cos(a) * 5, instant: true });
    }
    let maxMelee = 0;
    run(r, 30, 1 / 60, {
      each: () => {
        let melee = 0;
        for (const e of r.world.enemies) if ((e.state === 'windup' || e.state === 'attack') && !isRangedShape((e.attack as AttackSpec).shape) && (e.attack as AttackSpec).dmg > 0) melee++;
        maxMelee = Math.max(maxMelee, melee);
      },
    });
    expect(maxMelee).toBe(TUNING.maxMeleeTokens);
  });

  it('separation keeps a pack from stacking', () => {
    const r = makeRig(2, 9);
    for (let i = 0; i < 8; i++) r.world.spawn({ kind: 'mossling', level: 2, x: 0.01 * i, y: 0, z: 8, instant: true });
    run(r, 6);
    const es = r.world.enemies;
    let minD = Infinity;
    for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) minD = Math.min(minD, Math.hypot(es[i].x - es[j].x, es[i].z - es[j].z));
    expect(minD).toBeGreaterThan(0.5);
  });

  it('i-frames turn a hit into playerDodged, once per attack', () => {
    const r = makeRig(5);
    r.player.invulnerable = true;
    r.world.spawn({ kind: 'thornhound', level: 5, x: 0, y: 0, z: 3, yaw: Math.PI, instant: true });
    const dodged = record(r.world, 'playerDodged');
    const hits = record(r.world, 'playerHit');
    const struck = record(r.world, 'struck');
    run(r, 15);
    expect(hits).toHaveLength(0);
    expect(dodged.length).toBeGreaterThan(0);
    expect(dodged.length).toBeLessThanOrEqual(struck.length);
  });

  it('jumping a hush wave or rolling through it dodges it', () => {
    const r = makeRig(20);
    r.player.airborne = true;
    const w = r.world.spawn({ kind: 'stonewarden', tier: 'rare', level: 18, x: 0, y: 0, z: 5, yaw: Math.PI, instant: true });
    const dodged = record(r.world, 'playerDodged');
    let sawWave = false;
    run(r, 30, 1 / 60, {
      each: () => {
        if (r.world.markers.some((m) => m.kind === 'wave')) sawWave = true;
        return sawWave && dodged.length > 0;
      },
    });
    expect(sawWave).toBe(true);
    expect(dodged.some((d) => d.from === w)).toBe(true);
  });

  it('leashes: chases, gives up past the leash, walks home and heals', () => {
    const r = makeRig(3);
    const e = r.world.spawn({ kind: 'mossling', level: 3, x: 0, y: 0, z: 6, yaw: Math.PI, instant: true });
    run(r, 2);
    expect(e.aggro).toBe(true);
    strikeAt(r, e, 0.5);
    expect(e.hp).toBeLessThan(e.maxHp);
    r.player.x = 90;
    let sawReturn = false;
    run(r, 20, 1 / 60, { each: () => void (sawReturn ||= e.state === 'return') });
    expect(sawReturn).toBe(true);
    expect(e.hp).toBe(e.maxHp);
    expect(e.aggro).toBe(false);
    expect(Math.hypot(e.x - 0, e.z - 6)).toBeLessThan(5);
  });

  it('torrams charge in a line; dodge sideways and they hit the wall, stunned and exposed', () => {
    const r = makeRig(14, 2);
    r.env.walls.push({ x0: -10, z0: -4, x1: 10, z1: -2 });
    const t = r.world.spawn({ kind: 'torram', level: 14, x: 0, y: 0, z: 10, yaw: Math.PI, instant: true });
    let sidestepped = false;
    let stunned = false;
    run(r, 30, 1 / 60, {
      each: () => {
        if (t.state === 'windup' && t.attack?.id === 'charge' && t.attackT > 0.8 && !sidestepped) {
          r.player.x = 4;
          sidestepped = true;
        }
        if (t.state === 'attack' && t.attack?.id !== 'charge') {
          r.player.x = 0;
          sidestepped = false;
        }
        if (t.state === 'stagger' && t.exposed) stunned = true;
        return stunned;
      },
    });
    expect(stunned).toBe(true);
  });

  it('snuffers go for a lit fire and snuff it, unless pulled off', () => {
    const r = makeRig(5);
    r.env.fires.push({ id: 'thicket_oak', x: 12, y: 0, z: 0, lit: true });
    r.player.x = -60;
    const s = r.world.spawn({ kind: 'snuffer', level: 5, x: 0, y: 0, z: 0, instant: true });
    const snuffed = record(r.world, 'fireSnuffedBy');
    run(r, 15, 1 / 60, { each: () => snuffed.length > 0 });
    expect(snuffed).toHaveLength(1);
    expect(r.env.fires[0].lit).toBe(false);

    // pull-off
    const r2 = makeRig(5);
    r2.env.fires.push({ id: 'thicket_oak', x: 12, y: 0, z: 0, lit: true });
    r2.player.x = 6; r2.player.z = 8;
    const s2 = r2.world.spawn({ kind: 'snuffer', level: 5, x: 0, y: 0, z: 0, instant: true });
    run(r2, 15, 1 / 60, { each: () => s2.state === 'windup' && s2.attack?.shape === 'snuff' });
    expect(s2.attack?.shape).toBe('snuff');
    strikeAt(r2, s2, 0.3);
    expect(s2.state).not.toBe('windup');
    run(r2, 4);
    expect(r2.env.fires[0].lit).toBe(true);
    expect(s2.aggro).toBe(true);
    void s;
  });

  it('a burrback is armoured while rolling and open after a miss', () => {
    const r = makeRig(2, 4);
    const b = r.world.spawn({ kind: 'burrback', level: 2, x: 0, y: 0, z: 9, yaw: Math.PI, instant: true });
    let guarded = 0, open = 0, ref = 0;
    run(r, 40, 1 / 60, {
      each: () => {
        if (!ref && b.state === 'chase') {
          ref = strikeAt(r, b, 0.2)[0]?.amount ?? 0;
          b.hp = b.maxHp;
        }
        // the hero rolls through it: a roll that lands leaves no opening
        r.player.invulnerable = b.state === 'attack' && b.attack?.id === 'roll';
        if (!guarded && b.state === 'attack' && b.attack?.id === 'roll') {
          guarded = strikeAt(r, b, 2)[0]?.amount ?? 0;
          b.hp = b.maxHp;
        }
        if (!open && b.exposed && b.state === 'recover') {
          open = strikeAt(r, b, 2)[0]?.amount ?? 0;
          b.hp = b.maxHp;
        }
        return !!guarded && !!open;
      },
    });
    expect(guarded).toBeGreaterThan(0);
    expect(open).toBeGreaterThan(guarded * 3);
  });
});

describe('balance', () => {
  // A band-appropriate player: on-level, staff upgraded about as far as the shop allows by then.
  const tierFor = (L: number): number => Math.min(5, Math.floor(L / 3.5));

  it('an on-level player kills each band’s mobs in roughly 3–6 light hits (given its answer)', () => {
    const counts: Record<string, number> = {};
    for (const kind of KIND_IDS) {
      const L = bandMid(kind);
      const r = makeRig(L, 11);
      r.sim.state.weapons.staff = tierFor(L);
      const e = r.world.spawn({ kind, level: L, x: 0, y: 0, z: 30, instant: true });
      // a hide is struck when it is open (a heavy's flag stands in for that); mist with a lit staff
      const hide = KINDS[kind].hide !== undefined;
      let hits = 0;
      while (e.state !== 'dead' && hits < 30) {
        const power = WEAPON_DATA.staff.light[hits % WEAPON_DATA.staff.light.length].mult;
        r.world.strike({ weapon: 'staff', x: e.x, y: e.y, z: e.z, yaw: 0, range: 0.3, arc: Math.PI * 2, reach: 3, power, heavy: hide, onFire: !!KINDS[kind].mist, maxTargets: 1, poise: 0 });
        hits++;
      }
      counts[kind] = hits;
    }
    const vals = Object.values(counts);
    for (const [k, n] of Object.entries(counts)) {
      expect(n, k).toBeGreaterThanOrEqual(2);
      expect(n, k).toBeLessThanOrEqual(8);
    }
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    expect(mean).toBeGreaterThanOrEqual(3);
    expect(mean).toBeLessThanOrEqual(6);
  });

  it('an on-level player dies to roughly 10–14 unblocked basic hits', () => {
    for (const kind of KIND_IDS) {
      const L = bandMid(kind);
      const r = makeRig(L, 12);
      const hits = record(r.world, 'playerHit');
      const basic = KINDS[kind].attacks[0];
      const expected = Math.max(1, Math.round(enemyStats(kind, L, 'normal').damage * basic.dmg));
      const maxHp = r.sim.stats().maxHp;
      const n = Math.ceil(maxHp / expected);
      expect(n, kind).toBeGreaterThanOrEqual(10);
      expect(n, kind).toBeLessThanOrEqual(14);
      // and the world deals exactly that for the basic attack
      r.world.spawn({ kind, level: L, x: 0, y: 0, z: KINDS[kind].dormant ? 4 : 2, yaw: Math.PI, instant: true });
      run(r, 30, 1 / 60, { each: () => hits.some((h) => h.attack?.id === basic.id) });
      const h = hits.find((x) => x.attack?.id === basic.id);
      expect(h, kind).toBeDefined();
      expect(h!.amount, kind).toBe(expected);
    }
  });
});

describe('kills', () => {
  it('emits enemyKilled on the GameBus with kind, level, tier, zone, weapon and fire', () => {
    const r = makeRig(17);
    r.env.zoneId = 'downs';
    const killed = killedEvents(r);
    const e = r.world.spawn({ kind: 'bogle', level: 17, tier: 'rare', x: 0, y: 0, z: 20, instant: true });
    expect(e.name).toBe(ENEMIES.bogle.rare);
    strikeAt(r, e, 1000, true, 'axe');
    expect(killed).toEqual([{ kind: 'bogle', level: 17, tier: 'rare', zone: 'downs', weapon: 'axe', onFire: true }]);

    const b = r.world.spawnElite('brindle', 0, 0, 30);
    killWith(r, b);
    expect(killed[1]).toMatchObject({ kind: 'thornhound', level: 7, tier: 'elite', elite: 'brindle', zone: 'downs', weapon: 'staff', onFire: false });
  });

  it('burning weapons set enemies alight; a burn can finish them, credited to the weapon; mist-kind burn hotter', () => {
    const r = makeRig(6);
    const killed = killedEvents(r);
    const m = r.world.spawn({ kind: 'thornhound', level: 6, x: 0, y: 0, z: 4, instant: true });
    const s = r.world.spawn({ kind: 'snuffer', level: 6, x: 0, y: 0, z: -4, instant: true });
    const hm = strikeAt(r, m, 1, true, 'axe')[0];
    const hs = strikeAt(r, s, 1, true, 'axe')[0];
    expect(m.burning).toBeGreaterThan(0);
    // +50% on the hit for the mist-kind (allow for crits)
    if (!hm.crit && !hs.crit) expect(hs.amount / hm.amount).toBeGreaterThan(1.35);
    const hp0 = m.hp;
    run(r, 3.5);
    expect(m.burning).toBe(0);
    const burnt = hp0 - m.hp;
    expect(burnt).toBeGreaterThan(hm.amount * 0.12 * 3 * 0.6);
    expect(burnt).toBeLessThan(hm.amount * 0.12 * 3 * 1.6);
    // finish by burning
    m.hp = m.maxHp;
    strikeAt(r, m, 1, true, 'axe');
    m.hp = 1;
    run(r, 3.5);
    expect(m.state).toBe('dead');
    expect(killed.at(-1)).toMatchObject({ kind: 'thornhound', weapon: 'axe', onFire: true });
  });

  it('player projectiles fly, hit, pierce and splash', () => {
    const r = makeRig(8);
    const a = r.world.spawn({ kind: 'bogtoad', level: 8, x: 0, y: 0, z: 10, instant: true });
    const b = r.world.spawn({ kind: 'bogtoad', level: 8, x: 0, y: 0, z: 14, instant: true });
    const pHits = record(r.world, 'projectileHit');
    const p = r.world.shoot({ weapon: 'longbow', kind: 'arrow', x: 0, y: 0.6, z: 0, dx: 0, dy: 0, dz: 1, speed: 40, gravity: 0, power: 0.5, onFire: false, pierce: 1 });
    const uid = p.uid;
    expect(r.world.projectiles).toContain(p);
    run(r, 1.5);
    expect(a.hp).toBeLessThan(a.maxHp);
    expect(b.hp).toBeLessThan(b.maxHp);
    expect(r.world.projectiles.some((q) => q.uid === uid)).toBe(false);

    const c = r.world.spawn({ kind: 'mossling', level: 8, x: 20, y: 0, z: 0, instant: true });
    const d = r.world.spawn({ kind: 'mossling', level: 8, x: 21.2, y: 0, z: 0, instant: true });
    r.world.shoot({ weapon: 'sling', kind: 'ember', x: 15, y: 0.4, z: 0, dx: 1, dy: 0, dz: 0, speed: 20, gravity: 0, power: 0.5, onFire: true, splash: 1.5 });
    run(r, 1);
    expect(c.hp).toBeLessThan(c.maxHp);
    expect(d.hp).toBeLessThan(d.maxHp);
    expect(pHits.some((h) => h.what === 'enemy')).toBe(true);
  });

  it('aim helpers find the right enemy', () => {
    const r = makeRig(3);
    const front = r.world.spawn({ kind: 'mossling', level: 3, x: 0, y: 0, z: 6, instant: true });
    const back = r.world.spawn({ kind: 'mossling', level: 3, x: 0, y: 0, z: -3, instant: true });
    expect(r.world.nearestEnemy(0, 0, 0, 20)).toBe(back);
    expect(r.world.nearestEnemy(0, 0, 0, 20, { yaw: 0, arc: 1 })).toBe(front);
    const cone = r.world.enemiesInCone(0, 1, 0, 0, 0, 1, 20, Math.cos(0.3));
    expect(cone).toEqual([front]);
    killWith(r, front);
    expect(r.world.nearestEnemy(0, 0, 0, 20, { yaw: 0, arc: 1 })).toBeNull();
    expect(r.world.nearestEnemy(0, 0, 0, 20, { yaw: 0, arc: 1, aliveOnly: false })).toBe(front);
  });

  it('reset sends everything home at full hp and clears the air', () => {
    const r = makeRig(10);
    const e = r.world.spawn({ kind: 'pelter', level: 10, x: 0, y: 0, z: 12, instant: true });
    run(r, 6);
    strikeAt(r, e, 0.5);
    r.world.reset();
    expect(e.hp).toBe(e.maxHp);
    expect(e.state).toBe('idle');
    expect(e.aggro).toBe(false);
    expect(r.world.projectiles).toHaveLength(0);
    expect(r.world.markers).toHaveLength(0);
  });
});

describe('robustness', () => {
  for (const dt of [1 / 30, 1 / 120]) {
    it(`no NaN over a 60 s brawl at dt=${dt.toFixed(4)}`, () => {
      const r = makeRig(14, 21);
      r.env.fires.push({ id: 'ridge_pass', x: 6, y: 0, z: 6, lit: true });
      KIND_IDS.forEach((kind, i) => {
        const a = (i / KIND_IDS.length) * Math.PI * 2;
        r.world.spawn({ kind, level: bandMid(kind), tier: i % 4 === 0 ? 'rare' : 'normal', x: Math.sin(a) * 12, y: 0, z: Math.cos(a) * 12 });
      });
      r.world.spawnElite('gulper', 0, 0, -20);
      r.world.spawnElite('stormcaller', 20, 0, 0);
      let t = 0, nextStrike = 0, nextShot = 0;
      const bad: string[] = [];
      run(r, 60, dt, {
        each: () => {
          t += dt;
          r.player.x = Math.sin(t * 0.4) * 8;
          r.player.z = Math.cos(t * 0.4) * 8;
          r.player.airborne = Math.sin(t * 3) > 0.9;
          r.player.invulnerable = Math.sin(t * 2.1) > 0.92;
          if (t > nextStrike) {
            nextStrike = t + 0.5;
            r.world.strike({ weapon: 'axe', x: r.player.x, y: 0, z: r.player.z, yaw: t, range: 2.5, arc: 2, power: 0.4, onFire: t % 4 < 1 });
          }
          if (t > nextShot) {
            nextShot = t + 0.7;
            r.world.shoot({ weapon: 'sling', kind: 'ember', x: r.player.x, y: 1.2, z: r.player.z, dx: Math.sin(t), dy: 0.2, dz: Math.cos(t), speed: 18, gravity: 9.8, power: 0.3, onFire: true, splash: 1.5 });
          }
          if (t > 30 && r.env.fires[0].lit === false) r.env.fires[0].lit = true;
          for (const e of r.world.enemies) {
            for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'yaw', 'hp', 'attackT', 'speed', 'stateT', 'aimX', 'aimY', 'aimZ'] as const) {
              if (!Number.isFinite(e[k])) bad.push(`${e.kind}.${k}=${e[k]}`);
            }
          }
          for (const p of r.world.projectiles) for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz'] as const) if (!Number.isFinite(p[k])) bad.push(`proj.${k}`);
          for (const m of r.world.markers) for (const k of ['x', 'y', 'z', 'radius', 't', 'yaw', 'width'] as const) if (!Number.isFinite(m[k])) bad.push(`marker.${k}`);
          return bad.length > 0;
        },
      });
      expect(bad).toEqual([]);
    });
  }

  it('is deterministic given env.rng', () => {
    const sim = (): string => {
      const r = makeRig(9, 77);
      for (const kind of ['mossling', 'bogtoad', 'wisp', 'pelter', 'thornhound'] as EnemyId[]) r.world.spawn({ kind, level: 9, x: kind.length * 2 - 10, y: 0, z: 9, instant: true });
      r.world.spawnElite('gulper', 0, 0, -12);
      run(r, 20, 1 / 60, { each: (t) => void (t % 1 < 1 / 60 && r.world.strike({ weapon: 'staff', x: 0, y: 0, z: 0, yaw: t, range: 3, arc: 2, power: 0.5, onFire: true })) });
      return r.world.enemies.map((e) => `${e.uid}:${e.state}:${e.x.toFixed(4)},${e.z.toFixed(4)}:${e.hp}`).join('|');
    };
    expect(sim()).toBe(sim());
  });

  it('40 awake enemies update well under a millisecond', () => {
    const r = makeRig(12, 8);
    const kinds: EnemyId[] = ['mossling', 'thornhound', 'pelter', 'cobble', 'wisp', 'bogle', 'snuffer', 'galecrow'];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      r.world.spawn({ kind: kinds[i % kinds.length], level: 12, x: Math.sin(a) * (8 + (i % 5) * 3), y: 0, z: Math.cos(a) * (8 + (i % 5) * 3), instant: true });
    }
    run(r, 3);
    const t0 = performance.now();
    const frames = 600;
    run(r, frames / 60);
    const ms = (performance.now() - t0) / frames;
    expect(ms).toBeLessThan(1);
  });
});
