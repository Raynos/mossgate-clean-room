// Ambience: a few always-on beds whose levels follow the scene, plus sparse
// synthesised events (birds, owls, frogs, hammers, hens, drips, creaks)
// drawn as Poisson processes. update() allocates nothing unless an event
// actually fires.
import type { ZoneId } from '../data/roster';
import { bellBuffer } from './bake';
import { EPS, Voice, clamp, pick, rand, trem, wave, type Ctx, type WetBus } from './synth';
import { cricketTexture, rainTexture, riverTexture } from './textures';

export interface AmbScene {
  zone: ZoneId;
  under: boolean;
  timeOfDay: number;
  morning: number;
  rain: number;
  wind: number;
  mist: number;
  nearWater: number;
  hub: boolean;
}

type EventKind =
  | 'bird' | 'owl' | 'frog' | 'hammer' | 'hen' | 'kettle' | 'drip' | 'creak' | 'glow' | 'chime' | 'plop';
const KINDS: readonly EventKind[] = ['bird', 'owl', 'frog', 'hammer', 'hen', 'kettle', 'drip', 'creak', 'glow', 'chime', 'plop'];

const MAX_EVENTS = 10;

export function daylight(t: number): number {
  const d = Math.abs(t - 0.5);
  return 1 - clamp((d - 0.2) / 0.12, 0, 1);
}

export class Ambience {
  private readonly ctx: Ctx;
  private readonly dest: AudioNode;
  private readonly wet: WetBus;
  private readonly windG: GainNode;
  private readonly windBp: BiquadFilterNode;
  private readonly grassG: GainNode;
  private readonly waterG: GainNode;
  private readonly rainG: GainNode;
  private readonly rainLp: BiquadFilterNode;
  private readonly cricketG: GainNode;
  private readonly caveG: GainNode;
  private readonly mistG: GainNode;
  private readonly murmurG: GainNode;
  private readonly sources: AudioScheduledSourceNode[] = [];
  private readonly rates = new Float64Array(KINDS.length);
  private readonly timers = new Float64Array(KINDS.length);
  private s: AmbScene = {
    zone: 'hollow', under: false, timeOfDay: 0.3, morning: 0, rain: 0, wind: 0.3, mist: 0, nearWater: 0, hub: true,
  };
  private readonly targets = new Map<GainNode, number>();
  private wasUnder = false;
  private windT = 0;
  private grassT = 0;
  private murmurT = 0;
  private gustIn = 0;
  private live = 0;

  constructor(ctx: Ctx, dest: AudioNode, wet: WetBus, noise: { pink: AudioBuffer; brown: AudioBuffer; white: AudioBuffer }) {
    this.ctx = ctx;
    this.dest = dest;
    this.wet = wet;
    const loop = (buf: AudioBuffer, ...chain: AudioNode[]): void => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.start(ctx.currentTime, Math.random() * buf.duration * 0.8);
      this.sources.push(src);
      let prev: AudioNode = src;
      for (const n of chain) {
        prev.connect(n);
        prev = n;
      }
      prev.connect(dest);
    };
    const g = (): GainNode => {
      const n = ctx.createGain();
      n.gain.value = 0;
      return n;
    };
    const f = (type: BiquadFilterType, hz: number, q: number): BiquadFilterNode => {
      const n = ctx.createBiquadFilter();
      n.type = type;
      n.frequency.value = hz;
      n.Q.value = q;
      return n;
    };
    // wind in grass: a low moving band plus a high grassy hiss
    this.windBp = f('bandpass', 420, 0.8);
    this.windG = g();
    loop(noise.pink, this.windBp, this.windG);
    this.grassG = g();
    loop(noise.white, f('highpass', 4200, 0.5), this.grassG);
    this.waterG = g();
    loop(riverTexture(ctx), this.waterG);
    this.rainLp = f('lowpass', 7000, 0.5);
    this.rainG = g();
    loop(rainTexture(ctx), this.rainLp, this.rainG);
    this.cricketG = g();
    loop(cricketTexture(ctx), this.cricketG);
    // cave air: deep filtered rumble with a faint low hum
    this.caveG = g();
    loop(noise.brown, f('lowpass', 170, 0.7), this.caveG);
    const hum = ctx.createOscillator();
    hum.frequency.value = 49;
    const humG = ctx.createGain();
    humG.gain.value = 0.12;
    hum.connect(humG);
    humG.connect(this.caveG);
    hum.start();
    this.sources.push(hum);
    // Mistfall: a cold, hollow fifth with a grey whoosh
    this.mistG = g();
    const mistLp = f('lowpass', 380, 0.6);
    mistLp.connect(this.mistG);
    this.mistG.connect(dest);
    for (const hz of [55, 82.6, 110.4]) {
      const o = ctx.createOscillator();
      o.setPeriodicWave(wave(ctx, 'warm'));
      o.frequency.value = hz;
      o.connect(mistLp);
      o.start();
      this.sources.push(o);
    }
    loop(noise.pink, f('bandpass', 300, 0.7), this.mistG);
    // the Hollow / market murmur: voices through a band, gently swelling
    this.murmurG = g();
    loop(noise.brown, f('bandpass', 480, 1.4), f('peaking', 1100, 2), this.murmurG);
    this.timers.fill(1);
  }

  setScene(s: AmbScene): void {
    this.s = s;
    const now = this.ctx.currentTime;
    const surf = s.under ? 0 : 1;
    const day = daylight(s.timeOfDay);
    const night = 1 - day;
    const quiet = (1 - s.mist) * (1 - 0.7 * s.rain);
    const town = (s.zone === 'hollow' && !s.under) || s.zone === 'market' ? 1 : 0;
    const windT = surf * (0.22 + 0.7 * s.wind) * (1 - 0.3 * s.mist) * 0.55;
    // a big change (going underground, a storm rising) shouldn't wait for the next gust
    if (Math.abs(windT - this.windT) > 0.04) this.gustIn = 0;
    this.windT = windT;
    this.grassT = surf * (0.12 + 0.5 * s.wind) * (1 - 0.6 * s.rain) * 0.18;
    this.murmurT = town * (0.35 + 0.65 * day) * 0.22;
    // only touch a param when its target really moves
    const set = (gn: GainNode, v: number, tc = 0.6): void => {
      const prev = this.targets.get(gn);
      if (prev !== undefined && Math.abs(prev - v) < 0.002) return;
      this.targets.set(gn, v);
      gn.gain.setTargetAtTime(v, now, tc);
    };
    set(this.waterG, s.nearWater * (s.under ? 0.3 : 0.35));
    set(this.rainG, s.rain * (s.under ? 0.08 : 0.4), 1);
    if (s.under !== this.wasUnder) this.rainLp.frequency.setTargetAtTime(s.under ? 450 : 7000, now, 0.5);
    this.wasUnder = s.under;
    set(this.cricketG, surf * night * (1 - s.rain) * (1 - s.mist) * 0.16, 1.2);
    set(this.caveG, s.under ? 0.22 : 0, 0.8);
    set(this.mistG, s.mist * 0.065, 1);
    // event rates, per second
    const r = this.rates;
    const birds = surf * quiet * day * (0.06 + 0.9 * s.morning * s.morning);
    r[0] = birds * (town ? 0.8 : 1.3);
    r[1] = surf * night * (1 - s.mist) * 0.05;
    r[2] = s.nearWater * (s.zone === 'bog' || s.zone === 'drowned' ? 0.9 : 0.15) * (0.5 + 0.5 * night);
    r[3] = (s.zone === 'hollow' || s.zone === 'market') ? 0.05 * (0.3 + day) : s.zone === 'quarry' ? 0.02 : 0;
    r[4] = s.zone === 'hollow' && !s.under ? 0.035 * day : 0;
    r[5] = s.zone === 'hollow' && !s.under ? 1 / 70 : 0;
    r[6] = s.under ? (s.zone === 'drowned' ? 0.7 : 0.4) : 0;
    r[7] = s.under ? 0.035 : 0;
    r[8] = s.under ? (s.zone === 'glowworm' ? 0.45 : 0.06) : 0;
    r[9] = s.zone === 'market' ? 0.12 : 0;
    r[10] = s.nearWater * 0.12;
  }

  update(dt: number): void {
    const now = this.ctx.currentTime;
    this.gustIn -= dt;
    if (this.gustIn <= 0) {
      const g = rand(0.55, 1.35);
      this.gustIn = rand(2, 6);
      const tc = this.gustIn * 0.35;
      this.windG.gain.setTargetAtTime(this.windT * g, now, tc);
      this.windBp.frequency.setTargetAtTime(300 + 330 * g * (0.6 + this.s.wind), now, tc);
      this.grassG.gain.setTargetAtTime(this.grassT * g * g, now, tc);
      this.murmurG.gain.setTargetAtTime(this.murmurT * rand(0.6, 1.2), now, 1.5);
    }
    for (let i = 0; i < KINDS.length; i++) {
      this.timers[i] -= dt;
      if (this.timers[i] > 0) continue;
      const rate = this.rates[i];
      if (rate > 0.0001) {
        this.timers[i] = -Math.log(1 - Math.random() * 0.999) / rate;
        if (this.live < MAX_EVENTS) this.fire(KINDS[i], now + 0.05);
      } else {
        this.timers[i] = 0.5;
      }
    }
  }

  private voice(at: number, gain: number, pitch = 1): Voice {
    const v = new Voice(this.ctx, this.dest, { at, pitch, gain, pan: rand(-0.85, 0.85), wet: this.wet });
    this.live += 1;
    v.onDone = () => { this.live -= 1; };
    return v;
  }

  // An oscillator with a list of syllables: [start, dur, f0, f1, amp].
  private syllables(v: Voice, type: OscillatorType | PeriodicWave, syl: readonly (readonly [number, number, number, number, number])[]): void {
    const o = v.osc(type, syl[0][2], v.t);
    const g = v.gain();
    g.gain.setValueAtTime(EPS, v.t);
    for (const [s, d, f0, f1, a] of syl) {
      const t = v.t + s;
      o.frequency.setValueAtTime(f0 * v.p, t);
      o.frequency.exponentialRampToValueAtTime(f1 * v.p, t + d);
      g.gain.setValueAtTime(EPS, t);
      g.gain.linearRampToValueAtTime(a, t + Math.min(0.012, d * 0.3));
      g.gain.exponentialRampToValueAtTime(EPS, t + d);
      v.hold(t + d + 0.02);
    }
    v.out(v.chain(o, g));
  }

  fire(kind: EventKind, at: number): void {
    switch (kind) {
      case 'bird': return this.bird(at);
      case 'owl': {
        const v = this.voice(at, rand(0.05, 0.08), rand(0.95, 1.05));
        const f = 390;
        this.syllables(v, wave(this.ctx, 'flute'), [[0, 0.45, f, f * 0.94, 1], [0.75, 0.16, f * 1.02, f * 0.96, 0.7], [0.98, 0.6, f, f * 0.92, 0.9]]);
        v.wet('high');
        return v.finish();
      }
      case 'frog': {
        const v = this.voice(at, rand(0.04, 0.08), rand(0.85, 1.2));
        if (Math.random() < 0.5) {
          this.syllables(v, 'sine', [[0, 0.08, 2600, 3300, 0.6], [0.35, 0.08, 2600, 3300, 0.5]]);
        } else {
          const o = v.osc(wave(this.ctx, 'reed'), 140);
          const bp = v.filter('bandpass', 700, 3);
          const g = v.gain();
          for (let k = 0; k < 3; k++) v.env(g.gain, v.t + k * 0.06, 0.008, 0.9, 0.04);
          v.out(v.chain(o, bp, g));
        }
        return v.finish();
      }
      case 'hammer': {
        const v = this.voice(at, rand(0.03, 0.05), rand(0.95, 1.05));
        const n = 2 + Math.floor(Math.random() * 3);
        const syl: [number, number, number, number, number][] = [];
        for (let k = 0; k < n; k++) syl.push([k * rand(0.42, 0.5), 0.18, 1850, 1840, k === n - 1 ? 1 : 0.8]);
        this.syllables(v, 'triangle', syl);
        v.wet('low');
        return v.finish();
      }
      case 'hen': {
        const v = this.voice(at, rand(0.03, 0.05), rand(0.9, 1.1));
        const o = v.osc(wave(this.ctx, 'reed'), 520);
        const bp = v.filter('bandpass', 1250, 2.5);
        const g = v.gain();
        const n = 2 + Math.floor(Math.random() * 3);
        for (let k = 0; k < n; k++) {
          const t = v.t + k * 0.16;
          o.frequency.setValueAtTime(520, t);
          v.env(g.gain, t, 0.01, 0.6, 0.07);
        }
        const tl = v.t + n * 0.16 + 0.05;
        o.frequency.setValueAtTime(600, tl);
        o.frequency.exponentialRampToValueAtTime(780, tl + 0.12);
        v.env(g.gain, tl, 0.02, 0.9, 0.25);
        v.out(v.chain(o, bp, g));
        return v.finish();
      }
      case 'kettle': {
        const v = this.voice(at, 0.035, rand(0.97, 1.03));
        const o = v.osc('sine', 1900);
        o.frequency.linearRampToValueAtTime(2350, v.t + 2.4);
        const g = v.gain();
        v.env(g.gain, v.t, 1.4, 0.7, 0.8, 0.6);
        v.lfo('sine', 6, 12, o.frequency);
        v.out(v.chain(o, g));
        v.wet('low');
        return v.finish();
      }
      case 'drip': {
        const v = this.voice(at, rand(0.05, 0.11), 1);
        const f = rand(900, 2100);
        this.syllables(v, 'sine', [[0, 0.07, f, f * 1.7, 1]]);
        v.wet('high');
        return v.finish();
      }
      case 'creak': {
        const v = this.voice(at, rand(0.05, 0.09), rand(0.8, 1.1));
        const o = v.osc('sawtooth', 72);
        v.sweep(o.frequency, v.t, 72, 58, 1.3);
        const bp = v.filter('bandpass', 420, 6);
        const g = v.gain();
        v.env(g.gain, v.t, 0.3, 0.7, 0.9, 0.2);
        v.out(v.chain(o, bp, g));
        trem(v, g, 'square', 17, 0.4);
        v.wet('high');
        return v.finish();
      }
      case 'glow':
      case 'chime': {
        const v = this.voice(at, kind === 'glow' ? rand(0.02, 0.04) : rand(0.03, 0.05), 1);
        const base = kind === 'glow' ? 96 : 84;
        const n = kind === 'glow' ? 3 : 2;
        for (let k = 0; k < n; k++) {
          v.out(v.buf(bellBuffer(this.ctx, base + pick([0, 2, 4, 7, 9, 12])), v.t + k * rand(0.08, 0.2)));
        }
        v.wet('high');
        return v.finish();
      }
      case 'plop': {
        const v = this.voice(at, rand(0.03, 0.06), 1);
        const f = rand(280, 420);
        this.syllables(v, 'sine', [[0, 0.05, f, f * 2.6, 1]]);
        return v.finish();
      }
    }
  }

  private bird(at: number): void {
    const v = this.voice(at, rand(0.025, 0.07), rand(0.92, 1.08));
    const sp = Math.floor(Math.random() * 5);
    const syl: [number, number, number, number, number][] = [];
    if (sp === 0) {
      // robin-ish warble
      let t = 0;
      const n = 4 + Math.floor(Math.random() * 4);
      for (let k = 0; k < n; k++) {
        const f = rand(2600, 4600);
        const d = rand(0.05, 0.11);
        syl.push([t, d, f, f * rand(0.8, 1.25), rand(0.6, 1)]);
        t += d + rand(0.025, 0.06);
      }
      this.syllables(v, 'sine', syl);
    } else if (sp === 1) {
      // blackbird: mellow fluty slides
      let t = 0;
      for (let k = 0; k < 3 + Math.floor(Math.random() * 3); k++) {
        const f = rand(1500, 2500);
        const d = rand(0.12, 0.24);
        syl.push([t, d, f, f * rand(0.85, 1.2), rand(0.7, 1)]);
        t += d + rand(0.03, 0.08);
      }
      this.syllables(v, wave(this.ctx, 'flute'), syl);
    } else if (sp === 2) {
      // wren: a fast bright trill
      const n = 10 + Math.floor(Math.random() * 10);
      const base = rand(4200, 5400);
      for (let k = 0; k < n; k++) syl.push([k * 0.032, 0.024, base * (k % 2 ? 1.08 : 1), base * (k % 2 ? 1.02 : 1.1), 0.8]);
      this.syllables(v, 'sine', syl);
    } else if (sp === 3) {
      // great tit: "tea-cher, tea-cher"
      const hi = rand(3600, 4100);
      for (let k = 0; k < 3; k++) {
        syl.push([k * 0.34, 0.09, hi, hi * 0.98, 1]);
        syl.push([k * 0.34 + 0.13, 0.1, hi * 0.75, hi * 0.72, 0.8]);
      }
      this.syllables(v, 'sine', syl);
    } else {
      // wood pigeon: a sleepy coo, lower and softer
      const f = rand(480, 560);
      this.syllables(v, wave(this.ctx, 'flute'), [[0, 0.3, f, f * 1.08, 0.7], [0.4, 0.45, f * 1.1, f, 1], [0.95, 0.25, f, f * 0.95, 0.6]]);
    }
    v.wet('low');
    v.finish();
  }

  get activeEvents(): number {
    return this.live;
  }
}
