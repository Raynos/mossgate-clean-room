// Offline DSP: buffers rendered once in plain JS and cached per context.
// Baking keeps runtime node counts tiny (one buffer source per sound) and
// lets us do things Web Audio cannot do cheaply, like true Karplus–Strong.

export type Ctx = BaseAudioContext;
export type NoiseKind = 'white' | 'pink' | 'brown';

const caches = new WeakMap<Ctx, Map<string, AudioBuffer>>();

export function cached(ctx: Ctx, key: string, make: () => AudioBuffer): AudioBuffer {
  let m = caches.get(ctx);
  if (!m) caches.set(ctx, (m = new Map()));
  let b = m.get(key);
  if (!b) m.set(key, (b = make()));
  return b;
}

// Small deterministic RNG so baked buffers are the same every session.
export function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeBuffer(
  ctx: Ctx,
  seconds: number,
  channels: number,
  fill: (data: Float32Array, sr: number, ch: number) => void,
): AudioBuffer {
  const sr = ctx.sampleRate;
  const len = Math.max(1, Math.floor(seconds * sr));
  const buf = ctx.createBuffer(channels, len, sr);
  for (let c = 0; c < channels; c++) fill(buf.getChannelData(c), sr, c);
  return buf;
}

// ---------------------------------------------------------------- DSP helpers
export function lowpass1(d: Float32Array, sr: number, hz: number): void {
  const k = 1 - Math.exp((-2 * Math.PI * hz) / sr);
  let y = 0;
  for (let i = 0; i < d.length; i++) d[i] = y += k * (d[i] - y);
}

export function highpass1(d: Float32Array, sr: number, hz: number): void {
  const k = 1 - Math.exp((-2 * Math.PI * hz) / sr);
  let y = 0;
  for (let i = 0; i < d.length; i++) {
    y += k * (d[i] - y);
    d[i] -= y;
  }
}

// RBJ band-pass (constant 0 dB peak), in place.
export function bandpass(d: Float32Array, sr: number, hz: number, q: number): void {
  const w = (2 * Math.PI * hz) / sr;
  const al = Math.sin(w) / (2 * q);
  const a0 = 1 + al;
  const b0 = al / a0;
  const b2 = -al / a0;
  const a1 = (-2 * Math.cos(w)) / a0;
  const a2 = (1 - al) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < d.length; i++) {
    const x = d[i];
    const y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    d[i] = y;
  }
}

export function normalize(d: Float32Array, peak: number): void {
  let m = 0;
  for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i]));
  if (m < 1e-9) return;
  const k = peak / m;
  for (let i = 0; i < d.length; i++) d[i] *= k;
}

// Crossfade the tail into the head so a looped buffer has no seam.
export function loopify(d: Float32Array, fade: number): Float32Array {
  const n = d.length - fade;
  const out = new Float32Array(n);
  out.set(d.subarray(0, n));
  for (let i = 0; i < fade; i++) {
    const g = i / fade;
    out[i] = d[i] * Math.sqrt(g) + d[n + i] * Math.sqrt(1 - g);
  }
  return out;
}

export function fadeEdges(d: Float32Array, sr: number, inS: number, outS: number): void {
  const a = Math.floor(inS * sr);
  const b = Math.floor(outS * sr);
  for (let i = 0; i < a && i < d.length; i++) d[i] *= i / a;
  for (let i = 0; i < b && i < d.length; i++) d[d.length - 1 - i] *= i / b;
}

// Adds a decaying sine blip (a tiny bell / bubble / tick) into d.
export function addBlip(
  d: Float32Array, sr: number, at: number, hz: number, amp: number, decay: number, hz1 = hz,
): void {
  const s0 = Math.floor(at * sr);
  const n = Math.min(d.length - s0, Math.floor(decay * 6 * sr));
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const f = hz + (hz1 - hz) * Math.min(1, t / (decay * 2));
    ph += (2 * Math.PI * f) / sr;
    const env = Math.exp(-t / decay) * Math.min(1, i / (sr * 0.0015));
    d[s0 + i] += amp * env * Math.sin(ph);
  }
}

// ---------------------------------------------------------------- noise
export function noiseBuffer(ctx: Ctx, kind: NoiseKind): AudioBuffer {
  return cached(ctx, 'noise:' + kind, () =>
    makeBuffer(ctx, 2.5, 1, (d, sr) => {
      const r = mulberry(kind === 'white' ? 1 : kind === 'pink' ? 2 : 3);
      const fade = Math.floor(sr * 0.05);
      const tmp = new Float32Array(d.length + fade);
      let b0 = 0, b1 = 0, b2 = 0, br = 0;
      for (let i = 0; i < tmp.length; i++) {
        const w = r() * 2 - 1;
        if (kind === 'white') tmp[i] = w;
        else if (kind === 'pink') {
          b0 = 0.99765 * b0 + w * 0.099046;
          b1 = 0.963 * b1 + w * 0.2965164;
          b2 = 0.57 * b2 + w * 1.0526913;
          tmp[i] = (b0 + b1 + b2 + w * 0.1848) * 0.22;
        } else {
          br = (br + 0.02 * w) / 1.02;
          tmp[i] = br * 3.5;
        }
      }
      d.set(loopify(tmp, fade));
      normalize(d, 0.9);
    }),
  );
}

// ---------------------------------------------------------------- reverb
// Stereo impulse: early taps, then a dense tail that darkens as it decays.
export function impulseBuffer(ctx: Ctx, seconds: number, tag: string): AudioBuffer {
  return cached(ctx, 'ir:' + tag + seconds, () =>
    makeBuffer(ctx, seconds, 2, (d, sr, ch) => {
      const r = mulberry(17 + ch * 31);
      const pre = Math.floor(0.018 * sr);
      let y = 0;
      for (let i = pre; i < d.length; i++) {
        const t = (i - pre) / sr;
        const env = Math.pow(1 - t / (seconds - pre / sr), 2.2) * Math.exp(-t * 1.6);
        const k = 0.55 * Math.exp(-t * 1.9) + 0.04; // brighter early, darker late
        y += k * (r() * 2 - 1 - y);
        d[i] = y * env * Math.min(1, t / 0.012);
      }
      const taps = [0.011, 0.023, 0.031, 0.047, 0.061];
      for (let j = 0; j < taps.length; j++) {
        const at = Math.floor((taps[j] + ch * 0.004) * sr);
        if (at < d.length) d[at] += (0.5 - j * 0.07) * (ch ? -1 : 1);
      }
      normalize(d, 0.6);
    }),
  );
}

// ---------------------------------------------------------------- plucked string
// Karplus–Strong with an allpass tuner and a decay set in seconds.
export function pluckBuffer(ctx: Ctx, midi: number, bright = 0.5): AudioBuffer {
  const m = Math.round(midi);
  const b = Math.round(bright * 4) / 4;
  return cached(ctx, `pluck:${m}:${b}`, () => {
    const f = 440 * Math.pow(2, (m - 69) / 12);
    const t60 = Math.max(0.7, Math.min(3.2, 3.6 - (m - 40) * 0.05));
    return makeBuffer(ctx, t60 * 0.75 + 0.1, 1, (d, sr) => {
      const r = mulberry(m * 7 + 3);
      const P = sr / f;
      const N = Math.max(2, Math.floor(P - 0.5));
      const frac = P - 0.5 - N;
      const C = (1 - frac) / (1 + frac);
      const line = new Float32Array(N);
      // excitation: soft noise blended with a triangle (a thumb, not a pick)
      let lp = 0;
      const kEx = 0.15 + b * 0.6;
      for (let i = 0; i < N; i++) {
        lp += kEx * (r() * 2 - 1 - lp);
        const tri = 1 - Math.abs((i / N) * 2 - 1) * 2;
        line[i] = lp * 0.8 + tri * 0.35;
      }
      const rho = Math.pow(0.001, 1 / (f * t60));
      let idx = 0, prev = 0, apx = 0, apy = 0, body = 0;
      for (let i = 0; i < d.length; i++) {
        const cur = line[idx];
        const avg = rho * (0.5 * (cur + prev));
        prev = cur;
        const ap = C * avg + apx - C * apy;
        apx = avg; apy = ap;
        line[idx] = ap;
        idx = idx + 1 === N ? 0 : idx + 1;
        body += 0.35 * (cur - body);
        d[i] = body;
      }
      highpass1(d, sr, 40);
      fadeEdges(d, sr, 0.001, 0.08);
      normalize(d, 0.9);
    });
  });
}

// ---------------------------------------------------------------- bell / kalimba
export function bellBuffer(ctx: Ctx, midi: number): AudioBuffer {
  const m = Math.round(midi);
  return cached(ctx, 'bell:' + m, () => {
    const f = 440 * Math.pow(2, (m - 69) / 12);
    const len = Math.max(1.2, 3.4 - (m - 60) * 0.06);
    return makeBuffer(ctx, len, 1, (d, sr) => {
      const ratios = [1, 2.01, 3.0, 4.18, 5.43];
      const amps = [1, 0.32, 0.22, 0.12, 0.06];
      const decs = [1, 0.55, 0.38, 0.22, 0.12];
      for (let p = 0; p < ratios.length; p++) {
        if (f * ratios[p] > sr * 0.45) continue;
        addBlip(d, sr, 0, f * ratios[p], amps[p], (len / 4) * decs[p]);
      }
      fadeEdges(d, sr, 0.002, 0.05);
      normalize(d, 0.8);
    });
  });
}

// ---------------------------------------------------------------- hand drum
export type DrumKind = 'dum' | 'tek' | 'ghost' | 'low';

export function drumBuffer(ctx: Ctx, kind: DrumKind): AudioBuffer {
  return cached(ctx, 'drum:' + kind, () =>
    makeBuffer(ctx, kind === 'low' ? 1.2 : 0.6, 1, (d, sr) => {
      const r = mulberry(kind.length * 13);
      const lowF = kind === 'low' ? 58 : kind === 'dum' ? 92 : 210;
      const lowA = kind === 'tek' || kind === 'ghost' ? 0.35 : 1;
      const dec = kind === 'low' ? 0.32 : kind === 'dum' ? 0.18 : 0.06;
      let ph = 0;
      for (let i = 0; i < d.length; i++) {
        const t = i / sr;
        const f = lowF * (1 + 0.6 * Math.exp(-t * 40));
        ph += (2 * Math.PI * f) / sr;
        d[i] = lowA * Math.sin(ph) * Math.exp(-t / dec);
      }
      // skin slap: band-passed noise burst
      const slap = new Float32Array(d.length);
      const sdec = kind === 'dum' || kind === 'low' ? 0.02 : 0.045;
      for (let i = 0; i < d.length; i++) slap[i] = (r() * 2 - 1) * Math.exp(-(i / sr) / sdec);
      bandpass(slap, sr, kind === 'tek' || kind === 'ghost' ? 1800 : 900, 1.2);
      const sa = kind === 'tek' ? 1.4 : kind === 'ghost' ? 0.8 : 0.6;
      for (let i = 0; i < d.length; i++) d[i] += slap[i] * sa;
      fadeEdges(d, sr, 0.0005, 0.05);
      normalize(d, kind === 'ghost' ? 0.45 : 0.9);
    }),
  );
}

// ---------------------------------------------------------------- sparkles
const PENTA = [0, 2, 4, 7, 9];

// A rising run of tiny bells: the glow after something good happens.
export function shimmerBuffer(ctx: Ctx): AudioBuffer {
  return cached(ctx, 'shimmer', () =>
    makeBuffer(ctx, 2.0, 2, (d, sr, ch) => {
      const r = mulberry(99 + ch);
      for (let i = 0; i < 12; i++) {
        const deg = PENTA[i % 5] + 12 * Math.floor(i / 5);
        const hz = 880 * Math.pow(2, deg / 12) * (1 + (r() - 0.5) * 0.004);
        addBlip(d, sr, 0.02 + i * 0.065 + r() * 0.01, hz, 0.5 - i * 0.025, 0.18);
        addBlip(d, sr, 0.03 + i * 0.065, hz * 2.01, 0.1, 0.08);
      }
      normalize(d, 0.7);
    }),
  );
}

// A swirling cloud of glowworm bells, rising and spreading in stereo.
export function swirlBuffer(ctx: Ctx): AudioBuffer {
  return cached(ctx, 'swirl', () =>
    makeBuffer(ctx, 3.4, 2, (d, sr, ch) => {
      const r = mulberry(7 + ch * 5);
      const count = 70;
      for (let i = 0; i < count; i++) {
        const u = i / count;
        const at = u * 2.6 + r() * 0.08;
        const swell = Math.sin(Math.PI * Math.min(1, u * 1.15));
        const deg = PENTA[Math.floor(r() * 5)] + 12 * Math.floor(u * 2.2 + r() * 0.8);
        const hz = 1046 * Math.pow(2, deg / 12);
        addBlip(d, sr, at, hz, 0.12 + swell * 0.3, 0.09 + r() * 0.12, hz * 1.004);
      }
      normalize(d, 0.7);
    }),
  );
}
