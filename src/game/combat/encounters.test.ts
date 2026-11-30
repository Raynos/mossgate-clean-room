import { describe, expect, it } from 'vitest';
import { THORNRING } from '../../data/roster';
import { Encounter, MISTFALL_BEACON_WAVES, SNUFFER_RAID_WAVES, snufferRaidWaves, THORNRING_WAVES } from './encounters';
import { makeRig, run, strikeAt, type Rig } from './testing';
import type { Wave } from './types';

function play(r: Rig, enc: Encounter, maxSeconds = 900): number {
  enc.start();
  let t = 0;
  while (enc.state === 'running' && t < maxSeconds) {
    run(r, 0.2, 1 / 60, { each: () => void enc.update(1 / 60, r.player) });
    t += 0.2;
    for (const e of [...r.world.enemies]) if (e.state !== 'dead' && !e.hidden) strikeAt(r, e, 1000);
  }
  return t;
}

function record(enc: Encounter) {
  const log: string[] = [];
  enc.events.on('waveStarted', (e) => log.push(`start ${e.index}/${e.total}`));
  enc.events.on('waveCleared', (e) => log.push(`clear ${e.index}`));
  enc.events.on('done', () => log.push('done'));
  enc.events.on('failed', () => log.push('failed'));
  return log;
}

describe('wave tables', () => {
  it('the Thornring: three rings of five, levels from the roster, an elite on each fifth wave, the Thorn Queen last', () => {
    expect(THORNRING_WAVES).toHaveLength(THORNRING.rings);
    THORNRING_WAVES.forEach((ring, i) => {
      expect(ring).toHaveLength(THORNRING.waves);
      const lv = THORNRING.levels[i];
      for (const w of ring) for (const s of w.spawns) expect(Math.abs(s.level - lv)).toBeLessThanOrEqual(1);
      expect(ring[4].spawns.some((s) => s.elite)).toBe(true);
      // escalating: later waves bring at least as much
      const weight = (w: Wave): number => w.spawns.reduce((a, s) => a + s.count * (s.elite ? 6 : 1), 0);
      expect(weight(ring[4])).toBeGreaterThan(weight(ring[0]));
    });
    expect(THORNRING_WAVES[2][4].spawns.some((s) => s.elite === 'thornqueen')).toBe(true);
  });

  it('Mistfall beacons are snuffer-heavy at 17–18; the raid scales with the player', () => {
    for (const [id, waves] of Object.entries(MISTFALL_BEACON_WAVES)) {
      let snuffers = 0, total = 0;
      for (const w of waves!) for (const s of w.spawns) {
        total += s.count;
        if (s.kind === 'snuffer' || s.kind === 'hushling') snuffers += s.count;
        expect(s.level, id).toBeGreaterThanOrEqual(17);
        expect(s.level, id).toBeLessThanOrEqual(18);
      }
      expect(snuffers / total, id).toBeGreaterThan(0.6);
    }
    expect(SNUFFER_RAID_WAVES[0].spawns[0].level).toBe(3);
    expect(snufferRaidWaves(12)[0].spawns[0].level).toBe(11);
    expect(snufferRaidWaves(1)[0].spawns[0].level).toBe(3);
  });
});

describe('Encounter', () => {
  THORNRING_WAVES.forEach((waves, ring) => {
    it(`runs Thornring ring ${ring + 1} to done`, () => {
      const r = makeRig(THORNRING.levels[ring], 30 + ring);
      r.env.zoneId = 'downs';
      const enc = new Encounter(r.world, { waves, x: 0, y: 0, z: 0, radius: 12 });
      const log = record(enc);
      play(r, enc);
      expect(enc.state).toBe('done');
      expect(log.filter((l) => l.startsWith('start'))).toHaveLength(5);
      expect(log.at(-1)).toBe('done');
      expect(r.world.groupAlive(enc.group)).toBe(0);
    });
  });

  it('runs every Mistfall beacon defence and the snuffer raid to done', () => {
    const sets: [string, Wave[], number][] = [
      ...Object.entries(MISTFALL_BEACON_WAVES).map(([k, w]) => [k, w!, 18] as [string, Wave[], number]),
      ['raid', SNUFFER_RAID_WAVES, 4],
      ['raid12', snufferRaidWaves(12), 12],
    ];
    for (const [name, waves, level] of sets) {
      const r = makeRig(level, 40);
      r.env.fires.push({ id: 'beacon_ridge', x: 0, y: 0, z: 0, lit: true });
      const enc = new Encounter(r.world, { waves, x: 0, y: 0, z: 0 });
      const log = record(enc);
      play(r, enc);
      expect(enc.state, name).toBe('done');
      expect(log.filter((l) => l.startsWith('start')), name).toHaveLength(waves.length);
    }
  });

  it('waits for the clear and the delay before the next wave', () => {
    const r = makeRig(5);
    const waves: Wave[] = [{ spawns: [{ kind: 'mossling', count: 2, level: 4 }] }, { spawns: [{ kind: 'mossling', count: 1, level: 4 }], delay: 2 }];
    const enc = new Encounter(r.world, { waves, x: 0, y: 0, z: 0 });
    const log = record(enc);
    enc.start();
    expect(r.world.enemies).toHaveLength(2);
    for (const e of r.world.enemies) expect(Math.hypot(e.x, e.z)).toBeGreaterThan(8);
    run(r, 3, 1 / 60, { each: () => void enc.update(1 / 60, r.player) });
    expect(log).toEqual(['start 0/2']);
    for (const e of [...r.world.enemies]) strikeAt(r, e, 1000);
    expect(log).toEqual(['start 0/2', 'clear 0']);
    run(r, 1.5, 1 / 60, { each: () => void enc.update(1 / 60, r.player) });
    expect(enc.index).toBe(1);
    expect(log).toHaveLength(2);
    run(r, 1, 1 / 60, { each: () => void enc.update(1 / 60, r.player) });
    expect(log).toEqual(['start 0/2', 'clear 0', 'start 1/2']);
  });

  it('fails when the player dies and clears the field', () => {
    const r = makeRig(12, 3);
    const enc = new Encounter(r.world, { waves: THORNRING_WAVES[0], x: 0, y: 0, z: 0 });
    const log = record(enc);
    enc.start();
    const t = run(r, 240, 1 / 60, { mortal: true, each: () => (enc.update(1 / 60, r.player), enc.state !== 'running') });
    expect(t).toBeLessThan(240);
    expect(enc.state).toBe('failed');
    expect(log.at(-1)).toBe('failed');
    expect(r.world.groupAlive(enc.group)).toBe(0);
  });
});
