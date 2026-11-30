// Movement, melee and ranged recipes. Each is a few filtered-noise and
// oscillator gestures with small random variation; budget <= 9 nodes.
import { hiss, jit, pick, pluck, rand, softClip, tone, trem, wave, type Voice } from './synth';

export type Recipe = (v: Voice) => void;

const V3 = [0, 1, 2] as const;

// ---------------------------------------------------------------- movement
function stepBase(v: Voice, band: number, q: number, body: number, peak: number, d: number): void {
  hiss(v, { f: jit(band, 0.12), q, d: jit(d, 0.15), peak: jit(peak, 0.15) });
  if (body > 0) tone(v, { f: jit(body, 0.08), f1: body * 0.6, d: 0.06, peak: peak * 0.5 });
}

export const movement = {
  step_grass: (v) => {
    const k = pick(V3);
    hiss(v, { f: [2600, 3200, 3900][k], q: 0.8, a: 0.006, d: jit(0.07, 0.2), peak: jit(0.4, 0.2) });
    hiss(v, { type: 'highpass', f: 5200, at: v.t + 0.018, d: 0.045, peak: 0.07 });
  },
  step_stone: (v) => stepBase(v, pick([1700, 2100, 2500]), 3, 120, 0.22, 0.03),
  step_wood: (v) => {
    tone(v, { type: 'triangle', f: jit(210, 0.08), f1: 170, d: 0.08, peak: 0.25 });
    hiss(v, { f: jit(900, 0.1), q: 4, d: 0.04, peak: 0.12 });
  },
  step_water: (v) => {
    hiss(v, { f: 800, f1: jit(2400, 0.15), q: 1.2, a: 0.01, d: 0.14, peak: 0.5 });
    tone(v, { f: jit(600, 0.2), f1: 1400, at: v.t + rand(0.03, 0.07), d: 0.04, peak: 0.05 });
  },
  step_moss: (v) => {
    hiss(v, { type: 'lowpass', f: jit(800, 0.2), q: 0.5, a: 0.01, d: jit(0.09, 0.2), peak: 0.18 });
    tone(v, { f: jit(70, 0.1), d: 0.06, peak: 0.08 });
  },
  jump: (v) => {
    hiss(v, { f: 400, f1: jit(1400, 0.1), q: 1.4, a: 0.03, d: 0.15, peak: 0.55 });
    hiss(v, { f: pick([2800, 3300]), q: 0.8, d: 0.04, peak: 0.1 });
  },
  land_soft: (v) => {
    tone(v, { f: jit(110, 0.08), f1: 50, d: 0.12, peak: 0.35 });
    hiss(v, { type: 'lowpass', f: jit(650, 0.15), d: 0.1, peak: 0.2 });
  },
  land_hard: (v) => {
    tone(v, { f: jit(90, 0.08), f1: 40, d: 0.2, peak: 0.5 });
    hiss(v, { type: 'lowpass', f: 1500, f1: 400, d: 0.15, peak: 0.3 });
    hiss(v, { f: jit(2500, 0.15), q: 1.5, d: 0.035, peak: 0.12 });
  },
  roll: (v) => {
    const { filter } = hiss(v, { kind: 'pink', f: 600, f1: 300, q: 1, a: 0.08, d: 0.32, peak: 0.25 });
    void filter;
    tone(v, { f: 95, f1: 60, d: 0.07, peak: 0.25 });
    tone(v, { f: 85, f1: 55, at: v.t + rand(0.18, 0.24), d: 0.08, peak: 0.2 });
  },
  splash: (v) => {
    hiss(v, { f: 600, f1: jit(2200, 0.1), glide: 0.08, q: 0.9, a: 0.01, d: 0.45, peak: 0.45 });
    tone(v, { f: 150, f1: 80, d: 0.12, peak: 0.3 });
    tone(v, { f: jit(500, 0.2), f1: 1500, at: v.t + 0.12, d: 0.05, peak: 0.08 });
    tone(v, { f: jit(700, 0.2), f1: 1800, at: v.t + rand(0.18, 0.26), d: 0.04, peak: 0.06 });
  },
  swim: (v) => {
    hiss(v, { f: jit(700, 0.15), f1: 1300, q: 1.1, a: 0.12, d: 0.3, peak: 0.5 });
    tone(v, { f: jit(450, 0.2), f1: 1100, at: v.t + 0.2, d: 0.04, peak: 0.05 });
  },
} satisfies Record<string, Recipe>;

// ---------------------------------------------------------------- melee
function whoosh(v: Voice, lo: number, hi: number, a: number, d: number, peak: number, q = 2): void {
  const at = v.t;
  const { filter } = hiss(v, { kind: 'pink', f: lo, q, a, d, peak: Math.min(1, peak * 2.6) });
  filter.frequency.exponentialRampToValueAtTime(hi * v.p, at + a);
  filter.frequency.exponentialRampToValueAtTime(lo * 1.2 * v.p, at + a + d);
}

function thump(v: Voice, f: number, d: number, peak: number): void {
  tone(v, { f: jit(f, 0.06), f1: f * 0.45, d, peak });
}

export const melee = {
  swing_light: (v) => whoosh(v, pick([650, 750, 850]), jit(2300, 0.1), 0.045, 0.14, 0.32),
  swing_heavy: (v) => {
    whoosh(v, 280, jit(950, 0.1), 0.09, 0.3, 0.45, 1.4);
    tone(v, { f: 75, a: 0.08, d: 0.25, peak: 0.18 });
  },
  swing_staff: (v) => {
    whoosh(v, 550, jit(1800, 0.1), 0.07, 0.26, 0.28, 1.6);
    // flame flutter: low-passed noise tremoloed by a fast square
    const { gain } = hiss(v, { kind: 'pink', type: 'lowpass', f: 1300, a: 0.05, d: 0.35, peak: 0.16 });
    trem(v, gain, 'square', jit(21, 0.15), 0.3);
  },
  hit_soft: (v) => {
    thump(v, pick([130, 145, 160]), 0.13, 0.55);
    hiss(v, { type: 'lowpass', f: jit(900, 0.15), d: 0.08, peak: 0.28 });
  },
  hit_stone: (v) => {
    hiss(v, { f: jit(2500, 0.15), q: 4, d: 0.06, peak: 0.3 });
    tone(v, { type: 'triangle', f: jit(420, 0.1), f1: 320, d: 0.1, peak: 0.18 });
    thump(v, 105, 0.09, 0.35);
  },
  hit_wood: (v) => {
    tone(v, { type: 'triangle', f: jit(310, 0.1), d: 0.12, peak: 0.28 });
    hiss(v, { f: jit(1200, 0.1), q: 6, d: 0.07, peak: 0.25 });
    thump(v, 150, 0.08, 0.3);
  },
  hit_crit: (v) => {
    thump(v, 140, 0.14, 0.55);
    hiss(v, { type: 'highpass', f: 3000, d: 0.045, peak: 0.35 });
    tone(v, { f: jit(1800, 0.05), f1: 2400, d: 0.25, peak: 0.1 });
    tone(v, { type: 'triangle', f: 2700, at: v.t + 0.03, d: 0.18, peak: 0.06 });
  },
  block: (v) => {
    const f = pick([520, 560, 600]);
    tone(v, { type: 'triangle', f, d: 0.3, peak: 0.25 });
    tone(v, { f: f * 2.41, d: 0.16, peak: 0.08 });
    hiss(v, { f: 3000, q: 1.5, d: 0.03, peak: 0.25 });
  },
  stagger: (v) => {
    thump(v, 120, 0.1, 0.4);
    const { osc } = tone(v, { type: 'triangle', f: 520, f1: 240, a: 0.02, d: 0.45, peak: 0.12 });
    v.lfo('sine', 8, 30, osc.frequency);
  },
  slam: (v) => {
    tone(v, { f: jit(72, 0.05), f1: 34, d: 0.8, peak: 0.75 });
    hiss(v, { kind: 'brown', type: 'lowpass', f: 450, f1: 150, d: 0.65, peak: 0.55 });
    hiss(v, { f: 1500, q: 1.2, d: 0.08, peak: 0.25 });
    v.wet('low');
  },
} satisfies Record<string, Recipe>;

// ---------------------------------------------------------------- ranged
export const ranged = {
  bow_draw: (v) => {
    const d = jit(0.55, 0.1);
    const osc = v.osc(wave(v.ctx, 'warm'), 85);
    v.sweep(osc.frequency, v.t, 85, 140, d);
    const f = v.filter('bandpass', jit(950, 0.1), 6);
    const g = v.gain();
    v.env(g.gain, v.t, 0.15, 0.5, 0.1, d - 0.15);
    v.out(v.chain(osc, f, g));
    trem(v, g, 'square', jit(32, 0.2), 0.4);
  },
  bow_release: (v) => {
    pluck(v, jit(98, 0.04), v.t, 0.5, 0.25, 0.45);
    hiss(v, { f: 2500, f1: 5200, q: 1.4, d: 0.09, peak: 0.25 });
  },
  arrow_hit: (v) => {
    hiss(v, { f: jit(1500, 0.15), q: 3, d: 0.05, peak: 0.3 });
    thump(v, 280, 0.08, 0.35);
    const { osc } = tone(v, { type: 'triangle', f: 190, at: v.t + 0.01, d: 0.22, peak: 0.07 });
    v.lfo('sine', 24, 14, osc.frequency);
  },
  arrow_miss: (v) => {
    hiss(v, { type: 'lowpass', f: jit(700, 0.15), d: 0.1, peak: 0.25 });
    thump(v, pick([150, 165, 180]), 0.07, 0.25);
  },
  sling_whirl: (v) => {
    const { gain } = hiss(v, { f: jit(700, 0.1), q: 3, a: 0.15, d: 0.2, hold: 0.35, peak: 0.4 });
    trem(v, gain, 'sine', jit(7, 0.1), 0.4);
  },
  sling_throw: (v) => {
    whoosh(v, 900, jit(2600, 0.1), 0.03, 0.11, 0.3);
    hiss(v, { type: 'highpass', f: 4000, d: 0.02, peak: 0.12 });
  },
  ember_burst: (v) => {
    tone(v, { f: jit(300, 0.1), f1: 80, d: 0.09, peak: 0.5 });
    const { gain } = hiss(v, { type: 'highpass', f: 4200, at: v.t + 0.03, a: 0.02, d: 0.55, peak: 0.14 });
    trem(v, gain, 'square', jit(38, 0.2), 0.4);
  },
  kettle_fire: (v) => {
    hiss(v, { kind: 'pink', f: 400, f1: 1500, glide: 0.08, q: 0.8, a: 0.01, d: 0.35, peak: 0.55 });
    tone(v, { f: 90, f1: 45, d: 0.25, peak: 0.45 });
    hiss(v, { type: 'highpass', f: 3800, at: v.t + 0.05, a: 0.01, d: 0.45, peak: 0.12 });
  },
  headshot: (v) => {
    hiss(v, { type: 'highpass', f: 2800, d: 0.04, peak: 0.35 });
    thump(v, 240, 0.07, 0.35);
    tone(v, { type: 'triangle', f: 1320, at: v.t + 0.02, d: 0.5, peak: 0.12 });
    tone(v, { f: 1980, at: v.t + 0.02, d: 0.35, peak: 0.07 });
  },
} satisfies Record<string, Recipe>;

// Used by boss / heavy creature recipes for a warm growl.
export function growl(v: Voice, f: number, f1: number, a: number, d: number, peak: number): void {
  const osc = v.osc(wave(v.ctx, 'horn'), f);
  v.sweep(osc.frequency, v.t, f, f1, a + d);
  v.lfo('sine', jit(6, 0.2), f * 0.04, osc.frequency);
  const sh = v.shaper(softClip(2.2));
  const lp = v.filter('lowpass', 700, 1.2);
  const g = v.gain();
  v.env(g.gain, v.t, a, peak, d);
  v.out(v.chain(osc, sh, lp, g));
}
