// A minimal fake Web Audio graph for node-side tests. It records every
// node, connection and automation event, and throws where a browser would
// (non-finite values, exponential ramps to <= 0, bad time constants).

type Listener = ((ev?: unknown) => void) | null;

export interface ParamEvent {
  kind: 'set' | 'linear' | 'exp' | 'target' | 'curve' | 'cancel';
  value: number;
  time: number;
}

function finite(x: number, what: string): void {
  if (!Number.isFinite(x)) throw new TypeError(`non-finite ${what}: ${x}`);
}

export class FakeParam {
  readonly name: string;
  readonly events: ParamEvent[] = [];
  readonly warnings: string[] = [];
  private v: number;
  private last: number;
  max: number;

  constructor(name: string, v: number) {
    this.name = name;
    this.v = v;
    this.last = v;
    this.max = v;
  }
  get value(): number {
    return this.v;
  }
  set value(x: number) {
    finite(x, this.name + '.value');
    this.v = x;
    this.last = x;
    this.max = Math.max(this.max, x);
  }
  private rec(kind: ParamEvent['kind'], value: number, time: number): this {
    finite(value, this.name);
    finite(time, this.name + ' time');
    if (time < 0) throw new RangeError(`negative time on ${this.name}`);
    this.events.push({ kind, value, time });
    this.last = value;
    this.max = Math.max(this.max, value);
    return this;
  }
  setValueAtTime(v: number, t: number): this {
    return this.rec('set', v, t);
  }
  linearRampToValueAtTime(v: number, t: number): this {
    return this.rec('linear', v, t);
  }
  exponentialRampToValueAtTime(v: number, t: number): this {
    if (v <= 0) throw new RangeError(`exponential ramp to ${v} on ${this.name}`);
    if (this.last <= 0) this.warnings.push(`exponential ramp from ${this.last} on ${this.name}`);
    return this.rec('exp', v, t);
  }
  setTargetAtTime(v: number, t: number, tc: number): this {
    finite(tc, this.name + ' timeConstant');
    if (tc <= 0) throw new RangeError('timeConstant must be > 0');
    return this.rec('target', v, t);
  }
  setValueCurveAtTime(curve: ArrayLike<number>, t: number, d: number): this {
    finite(d, 'curve duration');
    for (let i = 0; i < curve.length; i++) this.rec('curve', curve[i], t + (d * i) / Math.max(1, curve.length - 1));
    return this;
  }
  cancelScheduledValues(t: number): this {
    finite(t, 'cancel time');
    this.events.push({ kind: 'cancel', value: this.v, time: t });
    return this;
  }
  cancelAndHoldAtTime(t: number): this {
    return this.cancelScheduledValues(t);
  }
}

export class FakeNode {
  readonly ctx: FakeContext;
  readonly kind: string;
  readonly outputs = new Set<FakeNode | FakeParam>();
  readonly params: FakeParam[] = [];
  connectedEver = false;
  // true when this node modulates an AudioParam (an LFO depth, not audio)
  modulates = false;
  disconnected = false;

  constructor(ctx: FakeContext, kind: string) {
    this.ctx = ctx;
    this.kind = kind;
    ctx.nodes.push(this);
  }
  protected param(name: string, v: number): FakeParam {
    const p = new FakeParam(`${this.kind}.${name}`, v);
    this.params.push(p);
    return p;
  }
  connect<T extends FakeNode | FakeParam>(dest: T): T {
    this.outputs.add(dest);
    this.connectedEver = true;
    if (dest instanceof FakeParam) this.modulates = true;
    return dest;
  }
  disconnect(): void {
    this.outputs.clear();
    this.disconnected = true;
  }
}

export class FakeSource extends FakeNode {
  startTime = -1;
  stopTime = -1;
  ended = false;
  onended: Listener = null;
  start(when = 0, offset = 0): void {
    finite(when, 'start');
    finite(offset, 'offset');
    if (when < 0 || offset < 0) throw new RangeError('negative start/offset');
    if (this.startTime >= 0) throw new Error('start called twice');
    this.startTime = when;
  }
  stop(when = 0): void {
    finite(when, 'stop');
    if (this.startTime < 0) throw new Error('stop before start');
    this.stopTime = when;
  }
  fireEnded(): void {
    if (this.ended) return;
    this.ended = true;
    if (this.onended) this.onended();
  }
}

export class FakeGain extends FakeNode {
  readonly gain: FakeParam;
  constructor(ctx: FakeContext) {
    super(ctx, 'gain');
    this.gain = this.param('gain', 1);
  }
}

export class FakeOscillator extends FakeSource {
  readonly frequency: FakeParam;
  readonly detune: FakeParam;
  type = 'sine';
  wave: FakePeriodicWave | null = null;
  constructor(ctx: FakeContext) {
    super(ctx, 'osc');
    this.frequency = this.param('frequency', 440);
    this.detune = this.param('detune', 0);
  }
  setPeriodicWave(w: FakePeriodicWave): void {
    this.wave = w;
    this.type = 'custom';
  }
}

export class FakeBufferSource extends FakeSource {
  readonly playbackRate: FakeParam;
  readonly detune: FakeParam;
  buffer: FakeBuffer | null = null;
  loop = false;
  constructor(ctx: FakeContext) {
    super(ctx, 'buffer');
    this.playbackRate = this.param('playbackRate', 1);
    this.detune = this.param('detune', 0);
  }
}

export class FakeBiquad extends FakeNode {
  readonly frequency: FakeParam;
  readonly Q: FakeParam;
  readonly gain: FakeParam;
  readonly detune: FakeParam;
  type = 'lowpass';
  constructor(ctx: FakeContext) {
    super(ctx, 'biquad');
    this.frequency = this.param('frequency', 350);
    this.Q = this.param('Q', 1);
    this.gain = this.param('filterGain', 0);
    this.detune = this.param('detune', 0);
  }
}

export class FakePanner extends FakeNode {
  readonly pan: FakeParam;
  constructor(ctx: FakeContext) {
    super(ctx, 'panner');
    this.pan = this.param('pan', 0);
  }
}

export class FakeShaper extends FakeNode {
  curve: Float32Array | null = null;
  oversample = 'none';
  constructor(ctx: FakeContext) {
    super(ctx, 'shaper');
  }
}

export class FakeDelay extends FakeNode {
  readonly delayTime: FakeParam;
  constructor(ctx: FakeContext) {
    super(ctx, 'delay');
    this.delayTime = this.param('delayTime', 0);
  }
}

export class FakeConvolver extends FakeNode {
  buffer: FakeBuffer | null = null;
  normalize = true;
  constructor(ctx: FakeContext) {
    super(ctx, 'convolver');
  }
}

export class FakeCompressor extends FakeNode {
  readonly threshold: FakeParam;
  readonly knee: FakeParam;
  readonly ratio: FakeParam;
  readonly attack: FakeParam;
  readonly release: FakeParam;
  constructor(ctx: FakeContext) {
    super(ctx, 'compressor');
    this.threshold = this.param('threshold', -24);
    this.knee = this.param('knee', 30);
    this.ratio = this.param('ratio', 12);
    this.attack = this.param('attack', 0.003);
    this.release = this.param('release', 0.25);
  }
}

export class FakeBuffer {
  readonly numberOfChannels: number;
  readonly length: number;
  readonly sampleRate: number;
  private readonly data: Float32Array[];
  constructor(channels: number, length: number, sampleRate: number) {
    if (channels < 1 || length < 1) throw new RangeError('bad buffer size');
    this.numberOfChannels = channels;
    this.length = length;
    this.sampleRate = sampleRate;
    this.data = [];
    for (let c = 0; c < channels; c++) this.data.push(new Float32Array(length));
  }
  get duration(): number {
    return this.length / this.sampleRate;
  }
  getChannelData(c: number): Float32Array {
    return this.data[c];
  }
}

export class FakePeriodicWave {
  constructor(readonly real: Float32Array, readonly imag: Float32Array) {}
}

export class FakeContext {
  readonly nodes: FakeNode[] = [];
  readonly sampleRate: number;
  readonly destination: FakeNode;
  currentTime = 0;
  state: 'running' | 'suspended' | 'closed' = 'suspended';

  constructor(sampleRate = 22050) {
    this.sampleRate = sampleRate;
    this.destination = new FakeNode(this, 'destination');
  }
  resume(): Promise<void> {
    this.state = 'running';
    return Promise.resolve();
  }
  suspend(): Promise<void> {
    this.state = 'suspended';
    return Promise.resolve();
  }
  close(): Promise<void> {
    this.state = 'closed';
    return Promise.resolve();
  }
  createGain(): FakeGain {
    return new FakeGain(this);
  }
  createOscillator(): FakeOscillator {
    return new FakeOscillator(this);
  }
  createBufferSource(): FakeBufferSource {
    return new FakeBufferSource(this);
  }
  createBiquadFilter(): FakeBiquad {
    return new FakeBiquad(this);
  }
  createStereoPanner(): FakePanner {
    return new FakePanner(this);
  }
  createWaveShaper(): FakeShaper {
    return new FakeShaper(this);
  }
  createDelay(): FakeDelay {
    return new FakeDelay(this);
  }
  createConvolver(): FakeConvolver {
    return new FakeConvolver(this);
  }
  createDynamicsCompressor(): FakeCompressor {
    return new FakeCompressor(this);
  }
  createBuffer(channels: number, length: number, sampleRate: number): FakeBuffer {
    return new FakeBuffer(channels, length, sampleRate);
  }
  createPeriodicWave(real: Float32Array, imag: Float32Array): FakePeriodicWave {
    if (real.length !== imag.length) throw new Error('periodic wave length mismatch');
    return new FakePeriodicWave(real, imag);
  }

  // ---- test helpers
  sources(from = 0): FakeSource[] {
    const out: FakeSource[] = [];
    for (let i = from; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      if (n instanceof FakeSource) out.push(n);
    }
    return out;
  }
  // Fire `onended` for every source whose stop time has passed.
  advance(to: number): void {
    this.currentTime = to;
    for (const s of this.sources()) if (!s.ended && s.stopTime >= 0 && s.stopTime <= to) s.fireEnded();
  }
}

export function asAudioContext(f: FakeContext): AudioContext {
  return f as unknown as AudioContext;
}
