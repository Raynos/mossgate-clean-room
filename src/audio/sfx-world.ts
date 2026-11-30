// Fire and world-interaction recipes.
import { shimmerBuffer, swirlBuffer } from './bake';
import type { Recipe } from './sfx-action';
import { bell, hiss, jit, pick, pluck, rand, sample, tone, trem, wave, type Voice } from './synth';
import { crackleTexture } from './textures';

// Major pentatonic, used for climbing pickups and hoop runs.
const PENTA = [0, 2, 4, 7, 9];
function pentaStep(base: number, n: number): number {
  const s = Math.max(0, Math.min(n, 14));
  return base * Math.pow(2, (PENTA[s % 5] + 12 * Math.floor(s / 5)) / 12);
}

// The "whoomp" of flame catching: low-passed noise opening up fast.
function whoomp(v: Voice, a: number, d: number, top: number, peak: number): void {
  const at = v.t;
  const { filter } = hiss(v, { kind: 'pink', type: 'lowpass', f: 150, q: 1.1, a, d, peak });
  filter.frequency.exponentialRampToValueAtTime(top * v.p, at + a);
  filter.frequency.exponentialRampToValueAtTime(500 * v.p, at + a + d);
}

function crackles(v: Voice, at: number, dur: number, peak: number): void {
  const s = v.buf(crackleTexture(v.ctx), at, jit(1, 0.1), false, false);
  const g = v.gain();
  v.env(g.gain, at, 0.02, peak, dur);
  s.connect(g);
  v.out(g);
}

export const fire = {
  fire_ignite: (v) => {
    whoomp(v, 0.06, 0.45, jit(2000, 0.1), 0.5);
    tone(v, { f: 60, f1: 110, a: 0.05, d: 0.3, peak: 0.25 });
    crackles(v, v.t + 0.05, 0.5, 0.25);
  },
  brazier_light: (v) => {
    whoomp(v, 0.12, 0.9, jit(2600, 0.08), 0.6);
    tone(v, { f: 55, f1: 92, a: 0.1, d: 0.6, peak: 0.35 });
    sample(v, shimmerBuffer(v.ctx), v.t + 0.25, 0.45, pick([1, 1.122, 0.891]));
    v.wet('high');
  },
  beacon_light: (v) => {
    whoomp(v, 0.25, 1.6, 3000, 0.7);
    tone(v, { f: 45, f1: 70, a: 0.2, d: 1.2, peak: 0.45 });
    // horn-like swell: brassy wave through an opening low-pass
    const o = v.osc(wave(v.ctx, 'horn'), 146.8, v.t + 0.2);
    const lp = v.filter('lowpass', 300, 1);
    v.sweep(lp.frequency, v.t + 0.2, 300, 1600, 1.0);
    const g = v.gain();
    v.env(g.gain, v.t + 0.2, 0.9, 0.22, 1.8, 0.4);
    v.out(v.chain(o, lp, g));
    v.buf(shimmerBuffer(v.ctx), v.t + 0.6, 0.75).connect(v.master);
    v.wet('high');
  },
  flame_snuffed: (v) => {
    hiss(v, { kind: 'pink', f: 1300, f1: 380, q: 1, a: 0.02, d: 0.35, peak: 0.8 });
    tone(v, { type: 'triangle', f: jit(520, 0.05), f1: 250, a: 0.04, d: 0.35, peak: 0.06 });
  },
  burn_tick: (v) => {
    crackles(v, v.t, 0.14, 0.4);
    tone(v, { f: jit(240, 0.2), f1: 90, d: 0.05, peak: 0.15 });
  },
} satisfies Record<string, Recipe>;

export const world = {
  pickup: (v) => {
    const k = pick([0, 2, 4]);
    pluck(v, pentaStep(660, k), v.t, 0.35, 0.75);
    pluck(v, pentaStep(660, k + 3), v.t + 0.07, 0.3, 0.75);
  },
  acorn: (v) => {
    const f = pentaStep(1250, v.streak);
    tone(v, { type: 'triangle', f, d: 0.16, peak: 0.22 });
    tone(v, { f: f * 2.76, d: 0.07, peak: 0.06 });
    tone(v, { f: f * 1.5, at: v.t + 0.035, d: 0.12, peak: 0.08 });
  },
  chest_open: (v) => {
    const o = v.osc('sawtooth', 190);
    v.sweep(o.frequency, v.t, 190, 330, 0.4);
    const f = v.filter('bandpass', 700, 5);
    const g = v.gain();
    v.env(g.gain, v.t, 0.05, 0.1, 0.35);
    v.out(v.chain(o, f, g));
    hiss(v, { f: 2200, q: 2, at: v.t + 0.42, d: 0.03, peak: 0.25 });
    sample(v, shimmerBuffer(v.ctx), v.t + 0.45, 0.4);
    v.wet('high');
  },
  door_stone: (v) => {
    const d = jit(1.7, 0.08);
    const { filter } = hiss(v, { kind: 'brown', f: jit(220, 0.1), q: 1.6, a: 0.25, d: 0.3, hold: d - 0.55, peak: 0.45 });
    v.lfo('square', jit(13, 0.15), 70, filter.frequency);
    tone(v, { f: 42, a: 0.3, d: 0.4, hold: d - 0.7, peak: 0.25 });
    tone(v, { f: 80, f1: 40, at: v.t + d, d: 0.3, peak: 0.45 });
    v.wet('low');
  },
  rope_creak: (v) => {
    const o = v.osc('sawtooth', jit(140, 0.1));
    const at = v.t;
    o.frequency.linearRampToValueAtTime(185 * v.p, at + 0.25);
    o.frequency.linearRampToValueAtTime(150 * v.p, at + 0.5);
    const f = v.filter('bandpass', 1100, 7);
    const g = v.gain();
    v.env(g.gain, at, 0.08, 0.45, 0.42);
    v.out(v.chain(o, f, g));
    trem(v, g, 'square', jit(42, 0.2), 0.4);
  },
  bounce: (v) => {
    const o = v.osc('triangle', 170);
    const at = v.t;
    o.frequency.exponentialRampToValueAtTime(jit(430, 0.06) * v.p, at + 0.06);
    o.frequency.exponentialRampToValueAtTime(290 * v.p, at + 0.4);
    v.lfo('sine', 13, 18, o.frequency);
    const lp = v.filter('lowpass', 1200, 0.8);
    const g = v.gain();
    v.env(g.gain, at, 0.01, 0.35, 0.4);
    v.out(v.chain(o, lp, g));
    tone(v, { f: 90, f1: 55, d: 0.08, peak: 0.3 });
  },
  thistle_grab: (v) => {
    hiss(v, { kind: 'pink', type: 'lowpass', f: jit(1500, 0.15), a: 0.02, d: 0.25, peak: 0.3 });
    hiss(v, { type: 'highpass', f: 5000, a: 0.04, d: 0.3, peak: 0.08 });
  },
  hoop: (v) => {
    const f = pentaStep(784, v.streak);
    bell(v, f, v.t, 0.4);
    bell(v, f * 1.5, v.t + 0.06, 0.2);
    hiss(v, { kind: 'pink', f: 900, f1: 2500, q: 1.2, a: 0.08, d: 0.25, peak: 0.12 });
    v.wet('high');
  },
  checkpoint: (v) => {
    bell(v, 1047, v.t, 0.35);
    bell(v, 1568, v.t + 0.11, 0.3);
    sample(v, shimmerBuffer(v.ctx), v.t + 0.15, 0.25, 1.26);
    v.wet('high');
  },
  countdown_tick: (v) => {
    tone(v, { f: 880, d: 0.07, peak: 0.3 });
    hiss(v, { f: 1800, q: 5, d: 0.03, peak: 0.15 });
  },
  countdown_go: (v) => {
    tone(v, { type: 'triangle', f: 1319, d: 0.6, peak: 0.25 });
    tone(v, { type: 'triangle', f: 1760, d: 0.55, peak: 0.18 });
    hiss(v, { kind: 'pink', f: 800, f1: 3000, q: 1, a: 0.04, d: 0.3, peak: 0.15 });
    v.wet('high');
  },
  lever: (v) => {
    hiss(v, { f: jit(800, 0.1), q: 3, d: 0.05, peak: 0.25 });
    tone(v, { f: 160, f1: 90, d: 0.12, peak: 0.35 });
    hiss(v, { f: 2600, q: 4, at: v.t + rand(0.07, 0.1), d: 0.025, peak: 0.2 });
  },
  barrel_bump: (v) => {
    tone(v, { type: 'triangle', f: jit(140, 0.08), d: 0.25, peak: 0.35 });
    tone(v, { f: 212, d: 0.18, peak: 0.15 });
    hiss(v, { f: 500, q: 2, d: 0.06, peak: 0.2 });
  },
  stone_sink: (v) => {
    tone(v, { f: 200, f1: 60, a: 0.02, d: 0.5, peak: 0.3 });
    hiss(v, { kind: 'brown', type: 'lowpass', f: 320, a: 0.1, d: 0.7, peak: 0.35 });
    tone(v, { f: jit(380, 0.2), f1: 900, at: v.t + 0.35, d: 0.05, peak: 0.08 });
  },
  root_part: (v) => {
    const o = v.osc(wave(v.ctx, 'warm'), 58);
    v.sweep(o.frequency, v.t, 58, 41, 2.2);
    v.lfo('sine', 4.5, 3, o.frequency);
    const f = v.filter('bandpass', 320, 4);
    const g = v.gain();
    v.env(g.gain, v.t, 0.35, 0.45, 1.6, 0.3);
    v.out(v.chain(o, f, g));
    hiss(v, { kind: 'brown', type: 'lowpass', f: 200, a: 0.4, d: 1.6, peak: 0.4 });
    v.wet('low');
  },
  glowworm_swirl: (v) => {
    sample(v, swirlBuffer(v.ctx), v.t, 0.7);
    hiss(v, { type: 'highpass', f: 6000, a: 1.0, d: 1.5, peak: 0.03 });
    v.wet('high');
  },
} satisfies Record<string, Recipe>;
