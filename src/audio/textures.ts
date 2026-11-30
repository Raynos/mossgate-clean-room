// Seamless looping textures baked offline: one buffer source each at runtime.
import {
  addBlip, bandpass, cached, highpass1, loopify, lowpass1, mulberry, normalize, type Ctx,
} from './bake';

type Gen = (d: Float32Array, sr: number, ch: number, r: () => number) => void;

function texture(ctx: Ctx, key: string, seconds: number, channels: number, peak: number, gen: Gen): AudioBuffer {
  return cached(ctx, 'tex:' + key, () => {
    const sr = ctx.sampleRate;
    const len = Math.floor(seconds * sr);
    const fade = Math.floor(0.12 * sr);
    const buf = ctx.createBuffer(channels, len, sr);
    for (let c = 0; c < channels; c++) {
      const tmp = new Float32Array(len + fade);
      gen(tmp, sr, c, mulberry(key.length * 101 + c * 7 + 1));
      normalize(tmp, peak);
      buf.getChannelData(c).set(loopify(tmp, fade));
    }
    return buf;
  });
}

function noise(d: Float32Array, r: () => number, amp: number): void {
  for (let i = 0; i < d.length; i++) d[i] += (r() * 2 - 1) * amp;
}

function burst(d: Float32Array, sr: number, at: number, dur: number, amp: number, r: () => number, attack = 0.001): void {
  const s0 = Math.floor(at * sr);
  const n = Math.min(d.length - s0, Math.floor(dur * 5 * sr));
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const env = Math.min(1, t / attack) * Math.exp(-t / dur);
    d[s0 + i] += (r() * 2 - 1) * amp * env;
  }
}

function layer(d: Float32Array, sr: number, r: () => number, fn: (tmp: Float32Array) => void): void {
  const tmp = new Float32Array(d.length);
  fn(tmp);
  for (let i = 0; i < d.length; i++) d[i] += tmp[i];
  void sr; void r;
}

// Fire: a low roar with pops, snaps and a little hiss.
export function crackleTexture(ctx: Ctx): AudioBuffer {
  return texture(ctx, 'crackle', 4, 1, 0.8, (d, sr, _c, r) => {
    layer(d, sr, r, (t) => {
      noise(t, r, 1);
      lowpass1(t, sr, 260);
      lowpass1(t, sr, 400);
      for (let i = 0; i < t.length; i++) t[i] *= 2.2 * (0.75 + 0.25 * Math.sin(i / sr * 2.1 + Math.sin(i / sr * 0.7) * 2));
    });
    layer(d, sr, r, (t) => {
      const secs = t.length / sr;
      for (let k = 0; k < secs * 16; k++) {
        const big = r() < 0.12;
        burst(t, sr, r() * secs, big ? 0.006 : 0.0018, big ? 0.9 : 0.25 + r() * 0.4, r);
      }
      bandpass(t, sr, 2600, 0.6);
    });
    layer(d, sr, r, (t) => {
      noise(t, r, 0.03);
      highpass1(t, sr, 3000);
    });
  });
}

// Rain pattering on leaves: a soft bed with many tiny drips.
export function rainTexture(ctx: Ctx): AudioBuffer {
  return texture(ctx, 'rain', 4, 2, 0.7, (d, sr, _c, r) => {
    layer(d, sr, r, (t) => {
      noise(t, r, 0.5);
      lowpass1(t, sr, 2600);
      highpass1(t, sr, 300);
    });
    const secs = d.length / sr;
    for (let k = 0; k < secs * 55; k++) {
      addBlip(d, sr, r() * (secs - 0.05), 2200 + r() * 3200, 0.05 + r() * 0.12, 0.003 + r() * 0.006);
    }
    for (let k = 0; k < secs * 6; k++) {
      addBlip(d, sr, r() * (secs - 0.1), 500 + r() * 700, 0.15 + r() * 0.15, 0.012, 380);
    }
  });
}

// A chattering stream: band of noise, slow swirls and bubbles.
export function riverTexture(ctx: Ctx): AudioBuffer {
  return texture(ctx, 'river', 3.5, 2, 0.7, (d, sr, _c, r) => {
    layer(d, sr, r, (t) => {
      noise(t, r, 1);
      bandpass(t, sr, 520, 0.6);
    });
    layer(d, sr, r, (t) => {
      noise(t, r, 0.5);
      bandpass(t, sr, 1900, 0.9);
      for (let i = 0; i < t.length; i++) t[i] *= 0.5 + 0.5 * Math.sin(i / sr * 5.3 + Math.sin(i / sr * 1.3) * 3) ** 2;
    });
    const secs = d.length / sr;
    for (let k = 0; k < secs * 14; k++) {
      const f = 380 + r() * 600;
      addBlip(d, sr, r() * (secs - 0.1), f, 0.08 + r() * 0.1, 0.012, f * 1.9);
    }
  });
}

// The mill wheel: paddle slaps, sloshing, a woody creak each turn.
export function waterwheelTexture(ctx: Ctx): AudioBuffer {
  return texture(ctx, 'wheel', 4.8, 1, 0.8, (d, sr, _c, r) => {
    for (let k = 0; k < 4; k++) {
      layer(d, sr, r, (t) => {
        burst(t, sr, k * 1.2 + 0.05, 0.09, 1, r, 0.004);
        burst(t, sr, k * 1.2 + 0.2, 0.25, 0.4, r, 0.06);
        lowpass1(t, sr, 1300);
      });
    }
    for (let k = 0; k < 2; k++) {
      layer(d, sr, r, (t) => {
        const s0 = Math.floor((k * 2.4 + 0.6) * sr);
        const n = Math.floor(0.7 * sr);
        let ph = 0;
        for (let i = 0; i < n && s0 + i < t.length; i++) {
          const u = i / n;
          const f = 105 - 14 * u + 6 * Math.sin(u * 40);
          ph += f / sr;
          const saw = (ph % 1) * 2 - 1;
          const slip = (Math.sin(i / sr * 2 * Math.PI * 23) > 0.2 ? 1 : 0.35);
          t[s0 + i] = saw * slip * Math.sin(Math.PI * u) * 0.6;
        }
        bandpass(t, sr, 650, 2.5);
      });
    }
    layer(d, sr, r, (t) => {
      noise(t, r, 0.07);
      highpass1(t, sr, 1800);
    });
  });
}

// Boar at full tilt: a three-beat gallop with a snort every other stride.
export function gallopTexture(ctx: Ctx): AudioBuffer {
  return texture(ctx, 'gallop', 1.5, 1, 0.85, (d, sr, _c, r) => {
    const stride = 0.375;
    for (let s = 0; s < 5; s++) {
      const t0 = s * stride;
      const hits = [0, 0.085, 0.18];
      for (let h = 0; h < hits.length; h++) {
        const at = t0 + hits[h] + (r() - 0.5) * 0.008;
        addBlip(d, sr, at, 120 - h * 12, 0.9, 0.045, 55);
        layer(d, sr, r, (t) => {
          burst(t, sr, at, 0.03, 0.35, r);
          lowpass1(t, sr, 1600);
        });
      }
      if (s % 2 === 1) {
        layer(d, sr, r, (t) => {
          burst(t, sr, t0 + 0.24, 0.07, 0.35, r, 0.02);
          bandpass(t, sr, 520, 1.6);
        });
      }
    }
  });
}

// Reed raft: water lapping at the bundles and a creak of lashings.
export function raftTexture(ctx: Ctx): AudioBuffer {
  return texture(ctx, 'raft', 4, 2, 0.7, (d, sr, c, r) => {
    let at = 0.1 + c * 0.3;
    while (at < 3.9) {
      const a = at;
      layer(d, sr, r, (t) => {
        burst(t, sr, a, 0.28, 0.8, r, 0.18);
        lowpass1(t, sr, 700);
        highpass1(t, sr, 120);
      });
      addBlip(d, sr, a + 0.2, 420 + r() * 300, 0.06, 0.01, 900);
      at += 0.7 + r() * 0.5;
    }
    layer(d, sr, r, (t) => {
      const s0 = Math.floor((1.7 + c * 0.4) * sr);
      const n = Math.floor(0.45 * sr);
      let ph = 0;
      for (let i = 0; i < n; i++) {
        const u = i / n;
        ph += (180 + 40 * u) / sr;
        t[s0 + i] = ((ph % 1) * 2 - 1) * Math.sin(Math.PI * u) * 0.25 * (Math.sin(i / sr * 190) > 0 ? 1 : 0.4);
      }
      bandpass(t, sr, 1100, 4);
    });
  });
}

// Crickets: two insects trilling in slightly different rhythms.
export function cricketTexture(ctx: Ctx): AudioBuffer {
  return texture(ctx, 'crickets', 3.6, 2, 0.6, (d, sr, c, r) => {
    const voices = c === 0 ? [4650, 4180] : [4420, 3950];
    for (let v = 0; v < voices.length; v++) {
      const hz = voices[v];
      let at = r() * 0.4;
      while (at < 3.6) {
        for (let p = 0; p < 3; p++) addBlip(d, sr, at + p * 0.034, hz, 0.3 - v * 0.1, 0.006);
        at += 0.48 + v * 0.11 + r() * 0.06;
      }
    }
  });
}
