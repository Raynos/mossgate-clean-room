import { describe, expect, it } from 'vitest';
import { AudioEngine, LOOP_IDS, SFX_IDS, STINGER_IDS, type SceneState } from './audio';
import { bellBuffer, drumBuffer, impulseBuffer, noiseBuffer, pluckBuffer, shimmerBuffer, swirlBuffer } from './bake';
import { RECIPES } from './sfx';
import { Voice } from './synth';
import { FakeContext, FakeGain, FakeNode, FakeSource, asAudioContext } from './test/fake-audio';
import {
  crackleTexture, cricketTexture, gallopTexture, raftTexture, rainTexture, riverTexture, waterwheelTexture,
} from './textures';

const SPEC_SFX = [
  'step_grass', 'step_stone', 'step_wood', 'step_water', 'step_moss', 'jump', 'land_soft', 'land_hard', 'roll', 'splash', 'swim',
  'swing_light', 'swing_heavy', 'swing_staff', 'hit_soft', 'hit_stone', 'hit_wood', 'hit_crit', 'block', 'stagger', 'slam',
  'bow_draw', 'bow_release', 'arrow_hit', 'arrow_miss', 'sling_whirl', 'sling_throw', 'ember_burst', 'kettle_fire', 'headshot',
  'fire_ignite', 'brazier_light', 'beacon_light', 'flame_snuffed', 'burn_tick',
  'pickup', 'acorn', 'chest_open', 'door_stone', 'rope_creak', 'bounce', 'thistle_grab', 'hoop', 'checkpoint', 'countdown_tick',
  'countdown_go', 'lever', 'barrel_bump', 'stone_sink', 'root_part', 'glowworm_swirl',
  'mossling_chirp', 'mossling_pop', 'enemy_alert', 'enemy_hurt', 'enemy_die', 'snuffer_hiss', 'toad_croak', 'wisp_zap',
  'golem_stomp', 'crow_caw', 'ram_bleat', 'ghost_ooo', 'boar_snort', 'boar_squeal', 'boar_charge', 'spirit_coo', 'giant_step',
  'boss_roar', 'ring_warn',
  'ui_tap', 'ui_open', 'ui_close', 'ui_buy', 'ui_error', 'ui_equip', 'dialog_blip', 'toast',
];
const SPEC_LOOPS = ['fire', 'wind_glide', 'boar_gallop', 'river', 'waterwheel', 'rain_leaf', 'updraft', 'raft'];
const SPEC_STINGERS = [
  'level_up', 'quest_complete', 'quest_accept', 'discover', 'beacon', 'morning_breaks', 'mistfall', 'boss_intro',
  'victory', 'death', 'medal_bronze', 'medal_silver', 'medal_gold', 'pb',
];

// Gain budget: no single gain stage in a voice should ever exceed this.
const GAIN_BUDGET = 1.0;

function setup(): { fake: FakeContext; audio: AudioEngine } {
  const fake = new FakeContext();
  const audio = new AudioEngine({ createContext: () => asAudioContext(fake) });
  audio.unlock();
  audio.setListener(0, 0, 0, 0);
  return { fake, audio };
}

function warnings(nodes: readonly FakeNode[]): string[] {
  const out: string[] = [];
  for (const n of nodes) for (const p of n.params) out.push(...p.warnings);
  return out;
}

function maxGain(nodes: readonly FakeNode[]): number {
  let m = 0;
  for (const n of nodes) if (n instanceof FakeGain && !n.modulates) m = Math.max(m, n.gain.max);
  return m;
}

function assertClean(fake: FakeContext, from: number, label: string): void {
  const created = fake.nodes.slice(from);
  const srcs = created.filter((n): n is FakeSource => n instanceof FakeSource);
  for (const s of srcs) {
    expect(s.startTime, `${label}: ${s.kind} started`).toBeGreaterThanOrEqual(0);
    expect(s.stopTime, `${label}: ${s.kind} has a stop`).toBeGreaterThanOrEqual(s.startTime);
  }
  fake.advance(fake.currentTime + 60);
  for (const n of created) expect(n.disconnected, `${label}: ${n.kind} disconnected`).toBe(true);
  expect(warnings(created), label).toEqual([]);
}

describe('ids', () => {
  it('implements every specified sfx, loop and stinger', () => {
    expect([...SFX_IDS].sort()).toEqual([...SPEC_SFX].sort());
    expect([...LOOP_IDS].sort()).toEqual([...SPEC_LOOPS].sort());
    expect([...STINGER_IDS].sort()).toEqual([...SPEC_STINGERS].sort());
  });
});

describe('sfx recipes', () => {
  for (const id of SFX_IDS) {
    it(`${id}: finite, bounded, small and leak-free`, () => {
      const { fake, audio } = setup();
      for (let k = 0; k < 6; k++) {
        fake.currentTime += 1;
        const from = fake.nodes.length;
        audio.play(id, { x: 3 - k, y: 0, z: -2, volume: 1, pitch: k === 0 ? 1.3 : undefined });
        const created = fake.nodes.slice(from);
        expect(created.length, `${id} node count`).toBeGreaterThan(1);
        expect(created.length, `${id} node count`).toBeLessThan(12);
        expect(maxGain(created), `${id} gain budget`).toBeLessThanOrEqual(GAIN_BUDGET);
        assertClean(fake, from, id);
      }
      expect(audio.stats.voices).toBe(0);
    });
  }

  it('plays non-positional and delayed sounds', () => {
    const { fake, audio } = setup();
    const from = fake.nodes.length;
    audio.play('ui_tap');
    audio.play('dialog_blip', { pitch: 0.8, delay: 0.2 });
    expect(fake.nodes.length).toBeGreaterThan(from);
    expect(fake.nodes.slice(from).some((n) => n.kind === 'panner')).toBe(false);
    assertClean(fake, from, 'ui');
  });

  it('caps polyphony and steals the oldest voice', () => {
    const { fake, audio } = setup();
    const ids = SFX_IDS.filter((s) => !s.startsWith('ui_'));
    for (let i = 0; i < 60; i++) {
      fake.currentTime += 0.05;
      audio.play(ids[i % ids.length], { x: 1, y: 0, z: 1 });
      expect(audio.stats.voices).toBeLessThanOrEqual(24);
    }
    fake.advance(fake.currentTime + 60);
    expect(audio.stats.voices).toBe(0);
  });

  it('drops piles of the same sound in one instant', () => {
    const { fake, audio } = setup();
    const from = fake.nodes.length;
    for (let i = 0; i < 10; i++) audio.play('hit_soft', { x: 0, y: 0, z: -1 });
    expect(audio.stats.voices).toBe(3);
    assertClean(fake, from, 'burst');
  });

  it('skips inaudible far sounds and pans by listener yaw', () => {
    const { fake, audio } = setup();
    const from = fake.nodes.length;
    audio.play('hit_soft', { x: 500, y: 0, z: 0 });
    expect(fake.nodes.length).toBe(from);
    audio.setListener(0, 0, 0, 0);
    audio.play('ui_tap');
    audio.play('step_grass', { x: 5, y: 0, z: 0 });
    const pans = fake.nodes.slice(from).filter((n) => n.kind === 'panner');
    expect(pans.length).toBe(1);
    expect(pans[0].params[0].value).toBeGreaterThan(0.5); // +X is to the right at yaw 0
  });

  it('climbs in pitch on rapid acorn pickups', () => {
    const { fake, audio } = setup();
    const firstFreq = (): number => {
      const from = fake.nodes.length;
      audio.play('acorn', { pitch: 1 });
      const osc = fake.nodes.slice(from).find((n) => n.kind === 'osc');
      return osc ? osc.params[0].events[0].value : 0;
    };
    const a = firstFreq();
    fake.currentTime += 0.2;
    const b = firstFreq();
    fake.currentTime += 0.2;
    const c = firstFreq();
    expect(b).toBeGreaterThan(a);
    expect(c).toBeGreaterThan(b);
    fake.currentTime += 2;
    expect(firstFreq()).toBeCloseTo(a, 5);
  });
});

describe('loops', () => {
  for (const id of LOOP_IDS) {
    it(`${id}: starts, follows, parks when far and stops cleanly`, () => {
      const { fake, audio } = setup();
      audio.update(0.016); // build ambience + music first; they are not the loop's
      const from = fake.nodes.length;
      const h = audio.loop(id, { x: 2, y: 0, z: 0, volume: 0.8 });
      expect(audio.stats.loopVoices).toBe(1);
      for (let i = 0; i < 20; i++) {
        fake.currentTime += 0.016;
        h.set({ x: 2 + i * 0.1, pitch: 0.8 + i * 0.05, volume: 0.7 });
        audio.update(0.016);
      }
      expect(maxGain(fake.nodes.slice(from))).toBeLessThanOrEqual(GAIN_BUDGET);
      h.set({ x: 400 });
      fake.currentTime += 0.1;
      audio.update(0.1);
      expect(audio.stats.loopVoices).toBe(0);
      h.set({ x: 1 });
      expect(audio.stats.loopVoices).toBe(1);
      h.stop(0.5);
      expect(h.playing).toBe(false);
      expect(audio.stats.loops).toBe(0);
      const mine = fake.nodes.slice(from);
      fake.advance(fake.currentTime + 10);
      for (const n of mine) expect(n.disconnected, `${id}: ${n.kind}`).toBe(true);
    });
  }

  it('waits for unlock before making sound', () => {
    const fake = new FakeContext();
    const audio = new AudioEngine({ createContext: () => asAudioContext(fake) });
    const h = audio.loop('fire', { x: 1, y: 0, z: 0 });
    audio.update(0.016);
    expect(fake.nodes.length).toBe(1); // destination only
    audio.unlock();
    audio.update(0.06);
    expect(audio.stats.loopVoices).toBe(1);
    h.stop();
  });
});

describe('stingers', () => {
  for (const id of STINGER_IDS) {
    it(`${id}: composed, bounded and leak-free`, () => {
      const { fake, audio } = setup();
      const from = fake.nodes.length;
      audio.stinger(id);
      const created = fake.nodes.slice(from);
      expect(created.length).toBeGreaterThan(1);
      expect(maxGain(created)).toBeLessThanOrEqual(GAIN_BUDGET);
      assertClean(fake, from, id);
    });
  }
});

describe('a warning heard over the music', () => {
  it('duckMusic lowers the score for the warning, then brings it back', () => {
    const { fake, audio } = setup();
    audio.update(0.016);
    audio.duckMusic(0.35, 1.6);
    const duck = (audio as unknown as { duck: FakeGain }).duck;
    const ev = duck.gain.events.filter((e) => e.kind === 'target');
    expect(ev.map((e) => e.value)).toEqual([0.35, 1]);
    expect(ev[1].time - ev[0].time).toBeCloseTo(1.6, 6);
    expect(fake.nodes.length).toBeGreaterThan(0);
  });
});

const SCENES: Record<string, Partial<SceneState>> = {
  hub: { zone: 'hollow', hub: true, under: false, timeOfDay: 0.4, morning: 0.6 },
  meadowDawn: { zone: 'meadow', hub: false, timeOfDay: 0.26, morning: 0.2, nearWater: 0.5 },
  bogNight: { zone: 'bog', hub: false, timeOfDay: 0.95, morning: 1, nearWater: 1 },
  under: { zone: 'glowworm', hub: false, under: true, timeOfDay: 0.5 },
  rain: { zone: 'thicket', hub: false, rain: 1, wind: 0.8, timeOfDay: 0.5, morning: 1 },
  mistfall: { zone: 'ridge', hub: false, mist: 1, timeOfDay: 0.5 },
  combat: { zone: 'quarry', hub: false, combat: 0.9 },
  boss: { zone: 'coldhearth', under: true, boss: true, combat: 1 },
};

describe('scene: ambience and generative score', () => {
  for (const [name, scene] of Object.entries(SCENES)) {
    it(`${name}: runs for two minutes without leaks or bad values`, () => {
      const { fake, audio } = setup();
      audio.update(0.016); // late build of ambience + music
      audio.setScene(scene);
      const from = fake.nodes.length;
      const starts: number[] = [];
      let t = fake.currentTime;
      for (let f = 0; f < 120 * 30; f++) {
        t += 1 / 30;
        fake.advance(t);
        audio.update(1 / 30);
        if (f % 10 === 0) audio.setScene(scene);
      }
      const created = fake.nodes.slice(from);
      for (const n of created) if (n instanceof FakeSource) starts.push(n.startTime);
      expect(created.length).toBeGreaterThan(10);
      expect(warnings(created)).toEqual([]);
      expect(maxGain(created)).toBeLessThanOrEqual(GAIN_BUDGET);
      const st = audio.stats;
      expect(st.musicVoices).toBeLessThan(60);
      expect(st.ambienceEvents).toBeLessThanOrEqual(10);
      // everything that has stopped has been disconnected
      for (const n of created) if (n instanceof FakeSource && n.ended) expect(n.disconnected).toBe(true);
    });
  }

  it('leaves real silences between phrases when exploring', () => {
    const { fake, audio } = setup();
    audio.update(0.016);
    audio.setVolumes({ ambience: 0 });
    audio.setScene({ zone: 'meadow', hub: false, timeOfDay: 0.45, morning: 1 });
    const from = fake.nodes.length;
    let t = fake.currentTime;
    for (let f = 0; f < 300 * 20; f++) {
      t += 0.05;
      fake.advance(t);
      audio.update(0.05);
    }
    // music voices start a gain-carrying master on the music input; take
    // every source start and find the longest gap
    const starts = fake.nodes.slice(from)
      .filter((n): n is FakeSource => n instanceof FakeSource && n.kind === 'buffer' && n.outputs.size >= 0)
      .map((n) => n.startTime)
      .sort((a, b) => a - b);
    let gap = 0;
    for (let i = 1; i < starts.length; i++) gap = Math.max(gap, starts[i] - starts[i - 1]);
    expect(starts.length).toBeGreaterThan(50);
    expect(gap).toBeGreaterThan(3);
  });

  it('switches music state with the scene', () => {
    const { fake, audio } = setup();
    audio.update(0.016);
    const run = (s: number): void => {
      let t = fake.currentTime;
      for (let f = 0; f < s * 20; f++) {
        t += 0.05;
        fake.advance(t);
        audio.update(0.05);
      }
    };
    audio.setScene(SCENES.hub);
    run(5);
    expect(audio.stats.musicState).toBe('hub');
    audio.setScene({ ...SCENES.combat });
    run(5);
    expect(audio.stats.musicState).toBe('combat');
    audio.setScene({ combat: 0, boss: true });
    run(5);
    expect(audio.stats.musicState).toBe('boss');
  });

  it('suspends and resumes with the context', () => {
    const { fake, audio } = setup();
    void fake.suspend();
    const from = fake.nodes.length;
    audio.play('hit_soft');
    audio.update(0.016);
    expect(fake.nodes.length).toBe(from);
    audio.unlock();
    expect(fake.state).toBe('running');
  });
});

describe('offline render', () => {
  const Offline = (globalThis as { OfflineAudioContext?: typeof OfflineAudioContext }).OfflineAudioContext;
  it.skipIf(!Offline)('renders key sounds without clipping', async () => {
    if (!Offline) return;
    const ctx = new Offline(2, 44100 * 3, 44100);
    const comp = ctx.createDynamicsCompressor();
    comp.connect(ctx.destination);
    for (const id of ['brazier_light', 'hit_crit', 'slam', 'acorn'] as const) {
      const v = new Voice(ctx, comp, { at: 0.01, pitch: 1, gain: 0.8, pan: 0, wet: null });
      RECIPES[id](v);
      v.finish();
    }
    const buf = await ctx.startRendering();
    let peak = 0;
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
    }
    expect(peak).toBeGreaterThan(0.01);
    expect(peak).toBeLessThanOrEqual(1);
  });
});

describe('baked buffers', () => {
  it('are finite, audible and below full scale', () => {
    const fake = new FakeContext();
    const ctx = asAudioContext(fake);
    const bufs: [string, AudioBuffer][] = [
      ['noise white', noiseBuffer(ctx, 'white')], ['noise pink', noiseBuffer(ctx, 'pink')], ['noise brown', noiseBuffer(ctx, 'brown')],
      ['ir', impulseBuffer(ctx, 3.2, 'hall')], ['shimmer', shimmerBuffer(ctx)], ['swirl', swirlBuffer(ctx)],
      ['crackle', crackleTexture(ctx)], ['rain', rainTexture(ctx)], ['river', riverTexture(ctx)], ['wheel', waterwheelTexture(ctx)],
      ['gallop', gallopTexture(ctx)], ['raft', raftTexture(ctx)], ['crickets', cricketTexture(ctx)],
    ];
    for (const m of [36, 48, 60, 72, 84, 96]) bufs.push([`pluck ${m}`, pluckBuffer(ctx, m)], [`bell ${m}`, bellBuffer(ctx, m)]);
    for (const k of ['dum', 'tek', 'ghost', 'low'] as const) bufs.push([`drum ${k}`, drumBuffer(ctx, k)]);
    for (const [name, b] of bufs) {
      let peak = 0;
      for (let c = 0; c < b.numberOfChannels; c++) {
        const d = b.getChannelData(c);
        for (let i = 0; i < d.length; i++) {
          if (!Number.isFinite(d[i])) throw new Error(`${name}: non-finite sample at ${i}`);
          peak = Math.max(peak, Math.abs(d[i]));
        }
      }
      expect(peak, name).toBeGreaterThan(0.05);
      expect(peak, name).toBeLessThanOrEqual(1);
    }
  });

  it('plucks are in tune', () => {
    const ctx = asAudioContext(new FakeContext(44100));
    for (const m of [45, 57, 69, 81]) {
      const d = pluckBuffer(ctx, m).getChannelData(0);
      // autocorrelation peak over a steady stretch gives the period
      const a = Math.floor(0.05 * 44100);
      const n = 4096;
      const want = 440 * Math.pow(2, (m - 69) / 12);
      const p0 = 44100 / want;
      let best = 0;
      let bestLag = 0;
      for (let lag = Math.floor(p0 * 0.6); lag <= Math.ceil(p0 * 1.6); lag++) {
        let acc = 0;
        for (let i = 0; i < n; i++) acc += d[a + i] * d[a + i + lag];
        if (acc > best) {
          best = acc;
          bestLag = lag;
        }
      }
      const hz = 44100 / bestLag;
      expect(Math.abs(1200 * Math.log2(hz / want)), `midi ${m}`).toBeLessThan(40); // integer-lag resolution
    }
  });
});
