// Creature voices and UI sounds. Creatures are cartoon-soft: chirps,
// coos, snorts and poofs, never gore.
import { shimmerBuffer } from './bake';
import { growl, type Recipe } from './sfx-action';
import { hiss, jit, pick, pluck, rand, sample, tone, trem, wave, type Voice } from './synth';

// A formant-filtered voiced sound (saw-ish wave -> band-pass -> gain), 4 nodes.
function voiced(
  v: Voice, f: number, f1: number, formant: number, q: number, a: number, d: number, peak: number, at = v.t,
): { osc: OscillatorNode; gain: GainNode } {
  const osc = v.osc(wave(v.ctx, 'reed'), f, at);
  v.sweep(osc.frequency, at, f, f1, a + d);
  const bp = v.filter('bandpass', formant, q);
  const g = v.gain();
  v.env(g.gain, at, a, peak, d);
  v.out(v.chain(osc, bp, g));
  return { osc, gain: g };
}

export const creatures = {
  mossling_chirp: (v) => {
    const f = pick([1150, 1300, 1450]);
    const { osc } = tone(v, { f, f1: f * 1.5, glide: 0.05, a: 0.01, d: 0.1, peak: 0.18 });
    osc.frequency.exponentialRampToValueAtTime(f * 1.2 * v.p, v.t + 0.11);
    tone(v, { f: f * 1.1, f1: f * 1.6, at: v.t + rand(0.13, 0.17), a: 0.01, d: 0.07, peak: 0.14 });
  },
  mossling_pop: (v) => {
    hiss(v, { kind: 'pink', type: 'lowpass', f: 900, d: 0.15, peak: 0.4 });
    tone(v, { f: 200, f1: 650, glide: 0.06, d: 0.1, peak: 0.35 });
    tone(v, { f: jit(1400, 0.1), f1: 1900, at: v.t + 0.12, d: 0.09, peak: 0.15 });
  },
  enemy_alert: (v) => {
    tone(v, { type: 'triangle', f: 600, f1: 900, d: 0.08, peak: 0.2 });
    tone(v, { type: 'triangle', f: 900, f1: 1300, at: v.t + 0.09, d: 0.12, peak: 0.22 });
  },
  enemy_hurt: (v) => {
    voiced(v, jit(520, 0.12), 300, 1100, 2, 0.01, 0.14, 0.5);
    hiss(v, { kind: 'pink', type: 'lowpass', f: 1200, d: 0.06, peak: 0.15 });
  },
  enemy_die: (v) => {
    hiss(v, { kind: 'pink', type: 'lowpass', f: 2200, f1: 300, q: 0.8, a: 0.01, d: 0.4, peak: 0.45 });
    tone(v, { type: 'triangle', f: jit(700, 0.08), f1: 200, d: 0.3, peak: 0.14 });
    sample(v, shimmerBuffer(v.ctx), v.t + 0.12, 0.2, pick([1.5, 1.68]));
    v.wet('high');
  },
  snuffer_hiss: (v) => {
    hiss(v, { f: jit(4800, 0.1), q: 1.5, a: 0.1, d: 0.55, peak: 0.6 });
    hiss(v, { kind: 'pink', type: 'lowpass', f: 600, a: 0.15, d: 0.5, peak: 0.15 });
  },
  toad_croak: (v) => {
    const f = pick([105, 118, 130]);
    const { gain } = voiced(v, f * 1.15, f, 420, 3, 0.03, 0.32, 0.5);
    trem(v, gain, 'square', jit(26, 0.1), 0.45);
  },
  wisp_zap: (v) => {
    const { osc } = tone(v, { f: 1500, f1: 3000, d: 0.25, peak: 0.15 });
    v.lfo('sine', 45, 300, osc.frequency);
    hiss(v, { type: 'highpass', f: 5000, d: 0.12, peak: 0.12 });
    v.wet('high');
  },
  golem_stomp: (v) => {
    tone(v, { f: jit(62, 0.06), f1: 32, d: 0.5, peak: 0.7 });
    hiss(v, { kind: 'brown', type: 'lowpass', f: 320, d: 0.4, peak: 0.45 });
    hiss(v, { f: jit(1800, 0.15), q: 2, at: v.t + 0.01, d: 0.06, peak: 0.2 });
    v.wet('low');
  },
  crow_caw: (v) => {
    const f = jit(640, 0.08);
    const osc = v.osc(wave(v.ctx, 'reed'), f);
    v.sweep(osc.frequency, v.t, f, f * 0.85, 0.5);
    const bp = v.filter('bandpass', 1350, 2.5);
    const g = v.gain();
    const at = v.t;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(0.6, at + 0.03);
    g.gain.exponentialRampToValueAtTime(0.02, at + 0.2);
    g.gain.linearRampToValueAtTime(0.5, at + 0.26);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.5);
    v.hold(at + 0.52);
    v.out(v.chain(osc, bp, g));
  },
  ram_bleat: (v) => {
    const f = jit(380, 0.08);
    const { osc } = voiced(v, f, f * 0.92, 950, 3.5, 0.05, 0.65, 0.6);
    v.lfo('sine', jit(9, 0.1), 22, osc.frequency);
  },
  ghost_ooo: (v) => {
    const f = jit(300, 0.08);
    const o = v.osc(wave(v.ctx, 'flute'), f);
    const at = v.t;
    o.frequency.exponentialRampToValueAtTime(f * 1.4 * v.p, at + 0.5);
    o.frequency.exponentialRampToValueAtTime(f * 0.9 * v.p, at + 1.4);
    v.lfo('sine', 5, 7, o.frequency);
    const g = v.gain();
    v.env(g.gain, at, 0.3, 0.18, 1.1);
    v.out(v.chain(o, g));
    hiss(v, { kind: 'pink', f: 800, q: 2, a: 0.3, d: 1.1, peak: 0.06 });
    v.wet('high');
  },
  boar_snort: (v) => {
    hiss(v, { kind: 'pink', f: jit(420, 0.1), q: 2, a: 0.01, d: 0.12, peak: 0.9 });
    hiss(v, { kind: 'pink', f: 380, q: 2, at: v.t + rand(0.15, 0.2), a: 0.02, d: 0.18, peak: 0.8 });
    voiced(v, 90, 75, 400, 2, 0.02, 0.2, 0.2);
  },
  boar_squeal: (v) => {
    const { osc } = voiced(v, jit(900, 0.08), 1150, 1500, 2, 0.04, 0.38, 0.45);
    v.lfo('sine', 11, 40, osc.frequency);
  },
  boar_charge: (v) => {
    hiss(v, { kind: 'pink', f: 450, q: 2, a: 0.01, d: 0.15, peak: 0.35 });
    const o = v.osc('sine', 110, v.t + 0.15);
    const g = v.gain();
    for (let i = 0; i < 4; i++) {
      const at = v.t + 0.15 + i * 0.16;
      o.frequency.setValueAtTime(115 * v.p, at);
      o.frequency.exponentialRampToValueAtTime(55 * v.p, at + 0.07);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(0.5 - i * 0.04, at + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.1);
    }
    v.hold(v.t + 0.82);
    v.out(v.chain(o, g));
    voiced(v, 95, 80, 380, 2, 0.05, 0.4, 0.15, v.t + 0.1);
  },
  spirit_coo: (v) => {
    const f = pick([520, 560, 600]);
    const o = v.osc(wave(v.ctx, 'flute'), f);
    const at = v.t;
    o.frequency.exponentialRampToValueAtTime(f * 1.19 * v.p, at + 0.18);
    o.frequency.setValueAtTime(f * 1.19 * v.p, at + 0.3);
    o.frequency.exponentialRampToValueAtTime(f * 1.06 * v.p, at + 0.45);
    v.lfo('sine', 6, 6, o.frequency);
    const g = v.gain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(0.18, at + 0.08);
    g.gain.exponentialRampToValueAtTime(0.05, at + 0.27);
    g.gain.linearRampToValueAtTime(0.15, at + 0.34);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.75);
    v.hold(at + 0.77);
    v.out(v.chain(o, g));
    v.wet('high');
  },
  giant_step: (v) => {
    tone(v, { f: jit(42, 0.05), f1: 24, a: 0.06, d: 1.8, peak: 0.85 });
    hiss(v, { kind: 'brown', type: 'lowpass', f: 160, a: 0.05, d: 1.5, peak: 0.6 });
    hiss(v, { kind: 'pink', f: 900, q: 0.8, at: v.t + 0.12, a: 0.1, d: 0.9, peak: 0.12 });
    v.wet('low');
  },
  // a big ring is coming (Old Hush's hush): a pulsing tone that climbs from 880 to 1320 Hz over the windup.
  // Tonal and pulsed where the score is low and a fire's crackle is noise near 2.6 kHz, and where a phone
  // speaker is loudest; the score ducks under it (CRITIC-R1 M10, measured in docs/COMBAT.md)
  ring_warn: (v) => {
    const { gain } = tone(v, { type: 'triangle', f: 880, f1: 1320, glide: 1.3, a: 0.25, hold: 0.95, d: 0.25, peak: 0.9 });
    trem(v, gain, 'square', 8, 0.7);
    tone(v, { f: 1760, f1: 2640, glide: 1.3, a: 0.25, hold: 0.95, d: 0.25, peak: 0.15 });
  },
  boss_roar: (v) => {
    growl(v, jit(92, 0.05), 68, 0.25, 1.7, 0.5);
    hiss(v, { kind: 'pink', f: 500, q: 1.2, a: 0.25, d: 1.5, peak: 0.25 });
    v.wet('low');
  },
} satisfies Record<string, Recipe>;

// ---------------------------------------------------------------- ui (non-positional)
export const ui = {
  ui_tap: (v) => {
    tone(v, { f: jit(1150, 0.03), d: 0.035, peak: 0.15 });
    tone(v, { type: 'triangle', f: 580, d: 0.05, peak: 0.1 });
  },
  ui_open: (v) => {
    pluck(v, 659, v.t, 0.3, 0.6);
    pluck(v, 988, v.t + 0.06, 0.25, 0.6);
  },
  ui_close: (v) => {
    pluck(v, 988, v.t, 0.25, 0.6);
    pluck(v, 659, v.t + 0.06, 0.25, 0.6);
  },
  ui_buy: (v) => {
    tone(v, { type: 'triangle', f: 1568, d: 0.12, peak: 0.15 });
    tone(v, { type: 'triangle', f: 2093, at: v.t + 0.07, d: 0.2, peak: 0.15 });
    pluck(v, 784, v.t, 0.3, 0.7);
  },
  ui_error: (v) => {
    tone(v, { type: 'triangle', f: 233, d: 0.1, peak: 0.25 });
    tone(v, { type: 'triangle', f: 196, at: v.t + 0.12, d: 0.16, peak: 0.25 });
  },
  ui_equip: (v) => {
    hiss(v, { f: 2800, f1: 6000, q: 1.6, a: 0.02, d: 0.14, peak: 0.18 });
    tone(v, { type: 'triangle', f: 880, at: v.t + 0.04, d: 0.2, peak: 0.12 });
    tone(v, { f: 120, f1: 80, d: 0.06, peak: 0.2 });
  },
  dialog_blip: (v) => {
    const o = v.osc(wave(v.ctx, 'soft'), 440 * pick([1, 1.059, 1.122]));
    const lp = v.filter('lowpass', 1800, 0.7);
    const g = v.gain();
    v.env(g.gain, v.t, 0.006, 0.14, 0.06);
    v.out(v.chain(o, lp, g));
  },
  toast: (v) => {
    tone(v, { type: 'triangle', f: 1047, d: 0.35, peak: 0.12 });
    tone(v, { type: 'triangle', f: 1568, at: v.t + 0.08, d: 0.4, peak: 0.1 });
  },
} satisfies Record<string, Recipe>;
