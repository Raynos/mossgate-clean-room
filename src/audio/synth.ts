// Shared Web Audio building blocks. A Voice owns every node it creates,
// schedules a stop for every source and disconnects everything when the
// last source ends, so recipes cannot leak.
import { bellBuffer, cached, noiseBuffer, pluckBuffer, type Ctx, type NoiseKind } from './bake';

export type { Ctx, NoiseKind };

export const EPS = 0.0001;

export function rand(a: number, b: number): number {
  return a + Math.random() * (b - a);
}
export function jit(x: number, amt: number): number {
  return x * (1 + (Math.random() * 2 - 1) * amt);
}
export function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
export function mtof(m: number): number {
  return 440 * Math.pow(2, (m - 69) / 12);
}
export function clamp(x: number, a: number, b: number): number {
  return x < a ? a : x > b ? b : x;
}

// Two shared reverb sends a voice can feed without creating nodes.
export interface WetBus {
  low: AudioNode;
  high: AudioNode;
}

export interface VoiceInit {
  at: number;
  pitch: number;
  gain: number;
  pan: number | null;
  wet: WetBus | null;
  id?: string;
  streak?: number;
}

export class Voice {
  readonly ctx: Ctx;
  readonly t: number;
  readonly p: number;
  readonly id: string;
  readonly streak: number;
  readonly master: GainNode;
  readonly panner: StereoPannerNode | null = null;
  end: number;
  onDone: ((v: Voice) => void) | null = null;
  private readonly nodes: AudioNode[] = [];
  private readonly srcs: AudioScheduledSourceNode[] = [];
  private readonly wetBus: WetBus | null;
  private live = 0;
  private finished = false;
  private dead = false;

  constructor(ctx: Ctx, out: AudioNode, init: VoiceInit) {
    this.ctx = ctx;
    this.t = init.at;
    this.p = init.pitch;
    this.id = init.id ?? '';
    this.streak = init.streak ?? 0;
    this.end = init.at + 0.05;
    this.wetBus = init.wet;
    this.master = ctx.createGain();
    this.master.gain.value = init.gain;
    this.nodes.push(this.master);
    if (init.pan !== null && typeof ctx.createStereoPanner === 'function') {
      const pn = ctx.createStereoPanner();
      pn.pan.value = clamp(init.pan, -1, 1);
      this.master.connect(pn);
      pn.connect(out);
      this.panner = pn;
      this.nodes.push(pn);
    } else {
      this.master.connect(out);
    }
  }

  get nodeCount(): number {
    return this.nodes.length;
  }

  private add<T extends AudioNode>(n: T): T {
    this.nodes.push(n);
    return n;
  }
  private addSrc<T extends AudioScheduledSourceNode>(n: T): T {
    this.srcs.push(n);
    return this.add(n);
  }

  // ---- node factories (frequencies are scaled by the voice pitch)
  osc(type: OscillatorType | PeriodicWave, hz: number, at = this.t): OscillatorNode {
    const o = this.addSrc(this.ctx.createOscillator());
    if (typeof type === 'string') o.type = type as OscillatorType;
    else o.setPeriodicWave(type);
    o.frequency.setValueAtTime(hz * this.p, at);
    o.start(at);
    return o;
  }
  // Unpitched LFO driving `target` by +-depth.
  lfo(type: OscillatorType, hz: number, depth: number, target: AudioParam, at = this.t): GainNode {
    const o = this.addSrc(this.ctx.createOscillator());
    o.type = type;
    o.frequency.setValueAtTime(hz, at);
    const g = this.gain(depth);
    o.connect(g);
    g.connect(target);
    o.start(at);
    return g;
  }
  noise(kind: NoiseKind = 'white', at = this.t, rate = 1): AudioBufferSourceNode {
    const s = this.addSrc(this.ctx.createBufferSource());
    s.buffer = noiseBuffer(this.ctx, kind);
    s.loop = true;
    s.playbackRate.value = rate;
    s.start(at, Math.random() * 2);
    return s;
  }
  // A baked buffer. `whole` plays it from the top and keeps the voice alive
  // for its full length; otherwise it starts at a random point and the
  // caller's envelope decides how long it lasts (textures, crackle).
  buf(buffer: AudioBuffer, at = this.t, rate = 1, loop = false, whole = !loop): AudioBufferSourceNode {
    const s = this.addSrc(this.ctx.createBufferSource());
    s.buffer = buffer;
    s.loop = loop;
    s.playbackRate.value = rate * this.p;
    s.start(at, whole ? 0 : Math.random() * buffer.duration * 0.7);
    if (whole) this.hold(at + buffer.duration / (rate * this.p));
    return s;
  }
  gain(v = 0): GainNode {
    const g = this.add(this.ctx.createGain());
    g.gain.value = v;
    return g;
  }
  filter(type: BiquadFilterType, hz: number, q = 0.707): BiquadFilterNode {
    const f = this.add(this.ctx.createBiquadFilter());
    f.type = type;
    f.frequency.value = hz * this.p;
    f.Q.value = q;
    return f;
  }
  shaper(curve: Float32Array<ArrayBuffer>): WaveShaperNode {
    const s = this.add(this.ctx.createWaveShaper());
    s.curve = curve;
    s.oversample = 'none';
    return s;
  }

  // ---- routing
  chain(...ns: AudioNode[]): AudioNode {
    for (let i = 0; i < ns.length - 1; i++) ns[i].connect(ns[i + 1]);
    return ns[ns.length - 1];
  }
  out(n: AudioNode): void {
    n.connect(this.master);
  }
  wet(level: 'low' | 'high'): void {
    if (this.wetBus) this.master.connect(level === 'low' ? this.wetBus.low : this.wetBus.high);
  }

  // ---- automation
  hold(until: number): void {
    if (until > this.end) this.end = until;
  }
  // Percussive / swell envelope. Returns its end time.
  env(param: AudioParam, at: number, a: number, peak: number, d: number, hold = 0): number {
    const pk = Math.max(EPS * 2, peak);
    const e = at + a + hold + d;
    param.setValueAtTime(EPS, at);
    param.linearRampToValueAtTime(pk, at + a);
    if (hold > 0) param.setValueAtTime(pk, at + a + hold);
    param.exponentialRampToValueAtTime(EPS, e);
    param.setValueAtTime(0, e + 0.001);
    this.hold(e + 0.01);
    return e;
  }
  // Frequency sweep, scaled by voice pitch. Exponential unless told otherwise.
  sweep(param: AudioParam, at: number, f0: number, f1: number, dur: number, linear = false): void {
    const a = Math.max(1, f0 * this.p);
    const b = Math.max(1, f1 * this.p);
    param.setValueAtTime(a, at);
    if (linear) param.linearRampToValueAtTime(b, at + dur);
    else param.exponentialRampToValueAtTime(b, at + dur);
  }

  // ---- lifetime
  finish(): void {
    if (this.finished) return;
    this.finished = true;
    const stopAt = this.end + 0.03;
    this.live = this.srcs.length;
    if (this.live === 0) {
      this.cleanup();
      return;
    }
    for (const s of this.srcs) {
      s.onended = () => {
        this.live -= 1;
        if (this.live <= 0) this.cleanup();
      };
      s.stop(stopAt);
    }
  }
  // Fast fade and early stop (voice stealing, loop stop).
  kill(at: number, fade = 0.03): void {
    const g = this.master.gain;
    g.cancelScheduledValues(at);
    g.setValueAtTime(g.value, at);
    g.linearRampToValueAtTime(0, at + fade);
    this.end = at + fade;
    if (!this.finished) {
      this.finish();
      return;
    }
    for (const s of this.srcs) {
      try {
        s.stop(at + fade + 0.02);
      } catch {
        // already stopped: nothing to do
      }
    }
  }
  private cleanup(): void {
    if (this.dead) return;
    this.dead = true;
    for (const n of this.nodes) n.disconnect();
    if (this.onDone) this.onDone(this);
  }
  get isDead(): boolean {
    return this.dead;
  }
}

// ---------------------------------------------------------------- recipe helpers
export interface ToneOpts {
  type?: OscillatorType | PeriodicWave;
  f: number;
  f1?: number;
  glide?: number;
  at?: number;
  a?: number;
  d: number;
  hold?: number;
  peak: number;
  dest?: AudioNode;
}
// osc -> gain: 2 nodes.
export function tone(v: Voice, o: ToneOpts): { osc: OscillatorNode; gain: GainNode } {
  const at = o.at ?? v.t;
  const osc = v.osc(o.type ?? 'sine', o.f, at);
  const a = o.a ?? 0.005;
  if (o.f1 !== undefined) v.sweep(osc.frequency, at, o.f, o.f1, o.glide ?? a + (o.hold ?? 0) + o.d);
  const g = v.gain();
  v.env(g.gain, at, a, o.peak, o.d, o.hold ?? 0);
  osc.connect(g);
  if (o.dest) g.connect(o.dest);
  else v.out(g);
  return { osc, gain: g };
}

export interface HissOpts {
  kind?: NoiseKind;
  type?: BiquadFilterType;
  f: number;
  f1?: number;
  glide?: number;
  q?: number;
  at?: number;
  a?: number;
  d: number;
  hold?: number;
  peak: number;
  rate?: number;
  dest?: AudioNode;
}
// noise -> filter -> gain: 3 nodes.
export function hiss(v: Voice, o: HissOpts): { filter: BiquadFilterNode; gain: GainNode } {
  const at = o.at ?? v.t;
  const src = v.noise(o.kind ?? 'white', at, o.rate ?? 1);
  const f = v.filter(o.type ?? 'bandpass', o.f, o.q ?? 0.9);
  const a = o.a ?? 0.004;
  if (o.f1 !== undefined) v.sweep(f.frequency, at, o.f, o.f1, o.glide ?? a + (o.hold ?? 0) + o.d);
  const g = v.gain();
  v.env(g.gain, at, a, o.peak, o.d, o.hold ?? 0);
  src.connect(f);
  f.connect(g);
  if (o.dest) g.connect(o.dest);
  else v.out(g);
  return { filter: f, gain: g };
}

// Series tremolo after `node` (usually an envelope gain): the stage swings
// between 1 - 2*depth and 1, so it can never outlive the envelope. 3 nodes.
export function trem(v: Voice, node: AudioNode, type: OscillatorType, rate: number, depth: number): GainNode {
  const t = v.gain(1 - depth);
  v.lfo(type, rate, depth, t.gain);
  node.disconnect();
  node.connect(t);
  v.out(t);
  return t;
}

// Baked buffer through a gain (2 nodes); `peak` scales the whole buffer.
export function sample(v: Voice, buffer: AudioBuffer, at: number, peak: number, rate = 1): GainNode {
  const s = v.buf(buffer, at, rate);
  const g = v.gain(peak);
  s.connect(g);
  v.out(g);
  return g;
}

// Plucked string at a frequency (Hz, before voice pitch), 2 nodes.
// `ring` (s) damps the string early instead of letting it sound out.
export function pluck(v: Voice, hz: number, at: number, peak: number, bright = 0.5, ring?: number): GainNode {
  const midi = 69 + 12 * Math.log2(hz / 440);
  const m = Math.round(midi);
  const before = v.end;
  const g = sample(v, pluckBuffer(v.ctx, m, bright), at, peak, Math.pow(2, (midi - m) / 12));
  if (ring !== undefined) {
    g.gain.setValueAtTime(peak, at + ring * 0.4);
    g.gain.exponentialRampToValueAtTime(EPS, at + ring);
    v.end = Math.max(before, at + ring + 0.02);
  }
  return g;
}

export function bell(v: Voice, hz: number, at: number, peak: number): GainNode {
  const midi = 69 + 12 * Math.log2(hz / 440);
  const m = Math.round(midi);
  return sample(v, bellBuffer(v.ctx, m), at, peak, Math.pow(2, (midi - m) / 12));
}

// ---------------------------------------------------------------- cached shapes
const waveCache = new WeakMap<Ctx, Map<string, PeriodicWave>>();

export type WaveName = 'soft' | 'horn' | 'reed' | 'flute' | 'warm';

const WAVES: Record<WaveName, number[]> = {
  soft: [0, 1, 0.25, 0.08, 0.03],
  horn: [0, 1, 0.7, 0.5, 0.35, 0.22, 0.14, 0.08, 0.05],
  reed: [0, 1, 0.1, 0.45, 0.05, 0.25, 0.03, 0.12],
  flute: [0, 1, 0.12, 0.05, 0.02],
  warm: [0, 1, 0.5, 0.33, 0.25, 0.2, 0.16, 0.12, 0.09, 0.07, 0.05],
};

export function wave(ctx: Ctx, name: WaveName): PeriodicWave {
  let m = waveCache.get(ctx);
  if (!m) waveCache.set(ctx, (m = new Map()));
  let w = m.get(name);
  if (!w) {
    const re = new Float32Array(WAVES[name]);
    const im = new Float32Array(re.length);
    m.set(name, (w = ctx.createPeriodicWave(im, re.map((x, i) => (i === 0 ? 0 : x)), { disableNormalization: false })));
  }
  return w;
}

const curveCache = new Map<string, Float32Array<ArrayBuffer>>();
// Soft saturation curve (tanh) for gentle grit, never harsh clipping.
export function softClip(drive: number): Float32Array<ArrayBuffer> {
  const key = 'tanh' + drive;
  let c = curveCache.get(key);
  if (!c) {
    c = new Float32Array(1024);
    const norm = Math.tanh(drive);
    for (let i = 0; i < c.length; i++) {
      const x = (i / (c.length - 1)) * 2 - 1;
      c[i] = Math.tanh(x * drive) / norm;
    }
    curveCache.set(key, c);
  }
  return c;
}

export { cached };
