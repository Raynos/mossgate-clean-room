// Soft folk instruments for the score and stingers: plucked harp
// (Karplus–Strong), wooden flute, glass bells, warm pad, frame drum,
// a mellow horn. Each note is one self-cleaning Voice.
import { bellBuffer, drumBuffer, pluckBuffer, type DrumKind } from './bake';
import { EPS, mtof, Voice, wave, type Ctx, type WetBus } from './synth';

export interface Out {
  ctx: Ctx;
  dest: AudioNode;
  wet: WetBus;
  // Called for every voice so the owner can count and cap them.
  track?: (v: Voice) => void;
}

function voice(o: Out, at: number, gain: number, pan = 0): Voice {
  const v = new Voice(o.ctx, o.dest, { at, pitch: 1, gain, pan: pan === 0 ? null : pan, wet: o.wet });
  if (o.track) o.track(v);
  return v;
}

// Plucked harp / lyre. `damp` (s) shortens the ring for staccato ostinati.
export function harp(o: Out, midi: number, at: number, vel: number, opts: { bright?: number; damp?: number; pan?: number; wet?: 'low' | 'high' } = {}): void {
  const v = voice(o, at, vel, opts.pan ?? 0);
  const m = Math.round(midi);
  const s = v.buf(pluckBuffer(o.ctx, m, opts.bright ?? 0.5), at, Math.pow(2, (midi - m) / 12));
  if (opts.damp !== undefined) {
    const g = v.gain(1);
    g.gain.setValueAtTime(1, at + opts.damp);
    g.gain.exponentialRampToValueAtTime(EPS, at + opts.damp + 0.12);
    v.end = at + opts.damp + 0.14;
    s.connect(g);
    v.out(g);
  } else {
    v.out(s);
  }
  v.wet(opts.wet ?? 'low');
  v.finish();
}

export function bellNote(o: Out, midi: number, at: number, vel: number, pan = 0): void {
  const v = voice(o, at, vel, pan);
  v.out(v.buf(bellBuffer(o.ctx, midi), at));
  v.wet('high');
  v.finish();
}

// Wooden flute / ocarina: soft wave, a small scoop into pitch, delayed
// vibrato and a breath of band-passed noise.
export function flute(o: Out, midi: number, at: number, dur: number, vel: number, opts: { breath?: number; vib?: number; pan?: number } = {}): void {
  const v = voice(o, at, 1, opts.pan ?? 0);
  const f = mtof(midi);
  const osc = v.osc(wave(o.ctx, 'flute'), f * 0.985, at);
  osc.frequency.exponentialRampToValueAtTime(f, at + 0.06);
  const depth = v.lfo('sine', 5.2, 0, osc.frequency, at);
  depth.gain.setValueAtTime(0, at);
  depth.gain.linearRampToValueAtTime(f * 0.006 * (opts.vib ?? 1), at + Math.min(0.5, dur * 0.6) + 0.05);
  const g = v.gain();
  const a = Math.min(0.08, dur * 0.3);
  const rel = 0.18;
  v.env(g.gain, at, a, vel, rel, Math.max(0, dur - a));
  v.out(v.chain(osc, g));
  const breath = opts.breath ?? 1;
  if (breath > 0) {
    const n = v.noise('pink', at);
    const bp = v.filter('bandpass', f * 1.5, 1.5);
    const bg = v.gain();
    v.env(bg.gain, at, 0.03, vel * 0.18 * breath, 0.25, Math.max(0, dur * 0.4));
    v.out(v.chain(n, bp, bg));
  }
  v.wet('high');
  v.finish();
}

// Warm pad chord: one soft wave per note, gently detuned, through a shared
// low-pass whose cutoff is `bright` (Hz).
export function pad(o: Out, midis: readonly number[], at: number, dur: number, vel: number, bright = 1400, attack = 0.8): void {
  const v = voice(o, at, 1);
  const lp = v.filter('lowpass', bright, 0.6);
  const g = v.gain();
  for (let i = 0; i < midis.length && i < 4; i++) {
    const osc = v.osc(wave(o.ctx, 'warm'), mtof(midis[i]), at);
    osc.detune.value = (i % 2 ? 1 : -1) * (4 + i * 2);
    osc.connect(lp);
  }
  lp.frequency.setValueAtTime(bright * 0.6, at);
  lp.frequency.linearRampToValueAtTime(bright, at + attack + dur * 0.3);
  const a = Math.min(attack, dur * 0.5);
  v.env(g.gain, at, a, vel / Math.sqrt(Math.max(1, midis.length)), 1.4, Math.max(0, dur - a));
  v.out(v.chain(lp, g));
  v.wet('high');
  v.finish();
}

export function drum(o: Out, kind: DrumKind, at: number, vel: number, pan = 0): void {
  const v = voice(o, at, vel, pan);
  v.out(v.buf(drumBuffer(o.ctx, kind), at));
  v.wet('low');
  v.finish();
}

// Mellow horn: brassy wave through a slowly opening low-pass.
export function horn(o: Out, midis: readonly number[], at: number, dur: number, vel: number): void {
  const v = voice(o, at, 1);
  const lp = v.filter('lowpass', 250, 0.9);
  lp.frequency.setValueAtTime(250, at);
  lp.frequency.linearRampToValueAtTime(1100, at + Math.min(1.2, dur * 0.6));
  const g = v.gain();
  for (let i = 0; i < midis.length && i < 3; i++) {
    const osc = v.osc(wave(o.ctx, 'horn'), mtof(midis[i]), at);
    osc.detune.value = i * 3 - 3;
    osc.connect(lp);
  }
  const a = Math.min(0.6, dur * 0.4);
  v.env(g.gain, at, a, vel / Math.sqrt(Math.max(1, midis.length)), 0.6, Math.max(0, dur - a));
  v.out(v.chain(lp, g));
  v.wet('high');
  v.finish();
}

// Round soft bass (sine with a whisper of second harmonic).
export function bass(o: Out, midi: number, at: number, dur: number, vel: number): void {
  const v = voice(o, at, 1);
  const osc = v.osc(wave(o.ctx, 'soft'), mtof(midi), at);
  const g = v.gain();
  v.env(g.gain, at, 0.02, vel, 0.25, Math.max(0, dur - 0.1));
  v.out(v.chain(osc, g));
  v.finish();
}
