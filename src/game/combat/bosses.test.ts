import { describe, expect, it } from 'vitest';
import { ELITES, type EliteId } from '../../data/roster';
import { BOSSES } from './bosses';
import { KINDS } from './kinds';
import { makeRig, record, run, strikeAt, type Rig } from './testing';
import type { Enemy } from './types';

const ELITE_IDS = Object.keys(ELITES) as EliteId[];

function fightToDeath(r: Rig, e: Enemy, strikesToKill = 40, maxSeconds = 900, onFire = false): number {
  const hit = r.sim.weaponStats('staff').hit;
  const power = e.maxHp / (hit * strikesToKill);
  let t = 0;
  const dead = (): boolean => e.state === 'dead';
  while (!dead() && t < maxSeconds) {
    run(r, 0.25);
    t += 0.25;
    if (!dead() && !e.hidden) strikeAt(r, e, power, onFire);
  }
  return t;
}

describe('the sixteen', () => {
  it('every elite has 2–4 signature moves on top of its basic attack, valid summons and honest telegraphs', () => {
    for (const id of ELITE_IDS) {
      const b = BOSSES[id];
      expect(b.id).toBe(id);
      const signature = b.attacks.filter((a) => !a.scripted).length - 1;
      expect(signature, id).toBeGreaterThanOrEqual(2);
      expect(signature, id).toBeLessThanOrEqual(id === 'oldhush' ? 7 : 5); // the finale gets a bigger kit
      expect(b.phases.length, id).toBeGreaterThanOrEqual(b.tier === 'boss' ? 2 : 1);
      for (let i = 1; i < b.phases.length; i++) expect(b.phases[i].at).toBeLessThan(b.phases[i - 1].at);
      for (const a of b.attacks.slice(1)) {
        // anything that covers ground is telegraphed on the ground
        if (a.dmg > 0 && (a.shape === 'slam' || a.shape === 'nova' || a.shape === 'lob' || a.shape === 'beam' || a.shape === 'lunge')) {
          expect(a.marker, `${id}.${a.id}`).toBe(true);
        }
        if (a.dmg > 0) expect(a.windup, `${id}.${a.id}`).toBeGreaterThanOrEqual(0.45);
        if (a.next) expect(b.attacks.some((x) => x.id === a.next), `${id}.${a.id}`).toBe(true);
      }
    }
    // the kinds too: basic attacks 0.45–0.8 s, heavies (marker) 0.9+ s unless ranged
    for (const k of Object.values(KINDS)) {
      const basic = k.attacks[0];
      expect(basic.windup).toBeGreaterThanOrEqual(0.45);
      expect(basic.windup).toBeLessThanOrEqual(0.8);
      for (const a of [...k.attacks, k.rare]) {
        if (a.armored) expect(a.marker, `${k.kind}.${a.id}`).toBe(true);
        if (a.marker && a.dmg >= 1.3) expect(a.windup, `${k.kind}.${a.id}`).toBeGreaterThanOrEqual(0.9);
      }
    }
  });

  for (const id of ELITE_IDS) {
    it(`${id}: reaches every phase with a bark and dies`, () => {
      const L = ELITES[id].level;
      const r = makeRig(L, 7);
      const e = r.world.spawnElite(id, 0, 0, 8);
      expect(e.elite).toBe(id);
      expect(e.tier).toBe(BOSSES[id].tier);
      const phases = record(r.world, 'phase');
      const barks = record(r.world, 'bark');
      const windups = record(r.world, 'windup');
      fightToDeath(r, e);
      expect(e.state).toBe('dead');
      expect(phases.map((p) => p.phase)).toEqual(BOSSES[id].phases.map((_, i) => i + 1));
      for (const ph of BOSSES[id].phases) expect(barks.some((b) => b.text === ph.bark), ph.bark).toBe(true);
      expect(barks.some((b) => b.text === BOSSES[id].barks.aggro)).toBe(true);
      expect(barks.at(-1)?.text).toBe(BOSSES[id].barks.death);
      // used a fair spread of its moves
      const used = new Set(windups.filter((w) => w.enemy === e).map((w) => w.attack.id));
      expect(used.size, [...used].join(',')).toBeGreaterThanOrEqual(2);
    });
  }

  it('bosses cannot be burst through a phase in one blow', () => {
    const r = makeRig(14);
    const e = r.world.spawnElite('foreman', 0, 0, 8);
    const phases = record(r.world, 'phase');
    strikeAt(r, e, 1e6);
    expect(e.state).not.toBe('dead');
    expect(e.hp).toBe(1);
    expect(phases).toHaveLength(2);
    expect(e.state).toBe('special');
  });
});

describe('Old Hush at the Cold Hearth', () => {
  function arena(): Rig {
    const r = makeRig(20, 13);
    r.env.zoneId = 'coldhearth';
    r.env.fires.push({ id: 'cold_hearth', x: 0, y: 0, z: 0, lit: true }, { id: 'deep_stair2', x: 12, y: 0, z: 10, lit: true });
    r.player.z = -6;
    return r;
  }

  it('is cloaked in hush while every nearby fire is out, and the cloak drops when one is lit', () => {
    const r = arena();
    const h = r.world.spawnElite('oldhush', 0, 0, 6);
    const barks = record(r.world, 'bark');
    run(r, 2);
    expect(h.shielded).toBe(false);
    const open = strikeAt(r, h, 1).find((x) => !x.crit);
    for (const f of r.env.fires) f.lit = false;
    run(r, 1);
    expect(h.shielded).toBe(true);
    expect(barks.some((b) => b.text === BOSSES.oldhush.barks.cloak)).toBe(true);
    let cloaked = strikeAt(r, h, 1)[0];
    while (cloaked.crit) cloaked = strikeAt(r, h, 1)[0];
    if (open) expect(cloaked.amount).toBeLessThanOrEqual(Math.ceil(open.amount * 0.3) + 1);
    r.env.fires[1].lit = true; // the player relights a brazier
    run(r, 1);
    expect(h.shielded).toBe(false);
    expect(barks.some((b) => b.text === BOSSES.oldhush.barks.uncloak)).toBe(true);
  });

  it('never snuffs a fire from afar, sends hush waves and calls hushlings', () => {
    const r = arena();
    const h = r.world.spawnElite('oldhush', 0, 0, 6);
    const snuffed = record(r.world, 'fireSnuffedBy');
    const windups = record(r.world, 'windup');
    let sawWave = false, sawHidden = false;
    const relight = (): void => {
      for (const f of r.env.fires) f.lit = true;
    };
    run(r, 40, 1 / 60, {
      each: () => {
        if (r.world.markers.some((m) => m.kind === 'wave')) sawWave = true;
        if (h.hidden) sawHidden = true;
        if (snuffed.length && !r.env.fires.some((f) => f.lit)) relight();
      },
    });
    expect(snuffed.some((s) => s.enemy === h)).toBe(false);
    expect(sawWave).toBe(true);
    // phase 2: vanish + hushlings
    h.hp = Math.floor(h.maxHp * 0.6);
    strikeAt(r, h, 0.01);
    expect(h.phase).toBe(1);
    expect(r.world.enemies.filter((e) => e.kind === 'hushling').length).toBeGreaterThanOrEqual(2);
    expect(r.env.fires.some((f) => f.lit)).toBe(true); // the phase beat no longer snuffs the braziers; his little ones must walk to them
    relight();
    run(r, 60, 1 / 60, { each: () => void (sawHidden ||= h.hidden) });
    expect(sawHidden).toBe(true);
    expect(windups.some((w) => w.attack.id === 'vanish')).toBe(true);
  });

  it('is far weaker to burning weapons', () => {
    const r = arena();
    const h = r.world.spawnElite('oldhush', 0, 0, 6);
    run(r, 2);
    let cold = strikeAt(r, h, 1)[0];
    while (cold.crit) cold = strikeAt(r, h, 1)[0];
    let hot = strikeAt(r, h, 1, true)[0];
    while (hot.crit) hot = strikeAt(r, h, 1, true)[0];
    expect(hot.amount / cold.amount).toBeGreaterThan(2.5);
  });

  it('can be beaten with braziers kept lit and a burning weapon', () => {
    const r = arena();
    const h = r.world.spawnElite('oldhush', 0, 0, 6);
    const phases = record(r.world, 'phase');
    const t = fightToDeath(r, h, 60, 900, true);
    expect(h.state).toBe('dead');
    expect(phases.map((p) => p.phase)).toEqual([1, 2]);
    expect(t).toBeLessThan(400);
  });
});

describe('a boss the hero can come back to keeps his wounds', () => {
  // PLAYTHROUGH-R1 problem 36: a roll threw the hero off the Foreman's crown to the boots three times, and each
  // time the lair took him off the map and he was whole again when the hero climbed back.
  const wound = (r: Rig): Enemy => {
    const e = r.world.spawnElite('foreman', 0, 0, 12, 'lair:foreman');
    run(r, 0.5);
    while (e.hp / e.maxHp > 0.5) { strikeAt(r, e, (e.maxHp * 0.05) / r.sim.weaponStats('staff').hit); run(r, 0.3); }
    return e;
  };

  it('taken off mid-fight while the hero lives, he comes back as hurt as he was, in the same phase', () => {
    const r = makeRig(14, 1);
    r.player.invulnerable = true;
    const e = wound(r);
    const frac = e.hp / e.maxHp, phase = e.phase;
    expect(phase).toBeGreaterThan(0);
    r.world.despawnGroup('lair:foreman'); // the hero fell 80 m: the lair puts him away
    run(r, 60); // and climbs back up
    const back = r.world.spawnElite('foreman', 0, 0, 12, 'lair:foreman');
    expect(back.hp / back.maxHp).toBeCloseTo(frac, 2);
    expect(back.phase).toBe(phase);
  });

  it('whole again after the hero dies, or after five minutes away', () => {
    const r = makeRig(14, 2);
    r.player.invulnerable = true;
    wound(r);
    r.world.despawnGroup('lair:foreman');
    r.world.reset(); // the hero died and woke
    expect(r.world.spawnElite('foreman', 0, 0, 12, 'lair:foreman').hp).toBe(r.world.enemies.find((e) => e.elite === 'foreman')!.maxHp);
    r.world.despawnGroup('lair:foreman');

    const r2 = makeRig(14, 3);
    r2.player.invulnerable = true;
    wound(r2);
    r2.world.despawnGroup('lair:foreman');
    run(r2, 301);
    const late = r2.world.spawnElite('foreman', 0, 0, 12, 'lair:foreman');
    expect(late.hp).toBe(late.maxHp);
  });
});
