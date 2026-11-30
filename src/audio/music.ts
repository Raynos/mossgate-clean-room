// Generative folk score. A conductor schedules one bar at a time, a little
// ahead of the clock. Pieces are built from seeded motifs and answers in a
// zone's mode, laid out in sections with real rests between phrases, so it
// breathes like a hand-played tune rather than a random-note generator.
import type { ZoneId } from '../data/roster';
import { mulberry } from './bake';
import { bass, bellNote, drum, flute, harp, horn, pad, type Out } from './instruments';
import { clamp, type Ctx, type Voice, type WetBus } from './synth';

export interface MusicScene {
  zone: ZoneId;
  under: boolean;
  timeOfDay: number;
  morning: number;
  rain: number;
  mist: number;
  combat: number;
  boss: boolean;
  hub: boolean;
}

const MODES = {
  ionian: [0, 2, 4, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  aeolian: [0, 2, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
} as const;
type ModeName = keyof typeof MODES;

// Root pitch class (0 = C) and mode per zone.
const ZONE_KEYS: Record<ZoneId, { root: number; mode: ModeName }> = {
  hollow: { root: 2, mode: 'ionian' },
  meadow: { root: 7, mode: 'ionian' },
  thicket: { root: 9, mode: 'dorian' },
  bog: { root: 4, mode: 'aeolian' },
  quarry: { root: 0, mode: 'mixolydian' },
  ridge: { root: 2, mode: 'mixolydian' },
  downs: { root: 9, mode: 'dorian' },
  roothalls: { root: 5, mode: 'lydian' },
  market: { root: 7, mode: 'ionian' },
  drowned: { root: 4, mode: 'dorian' },
  glowworm: { root: 9, mode: 'lydian' },
  barrowroads: { root: 2, mode: 'dorian' },
  deep: { root: 0, mode: 'aeolian' },
  coldhearth: { root: 2, mode: 'phrygian' },
};

export type Base = 'hub' | 'explore' | 'under' | 'night' | 'mist' | 'combat' | 'boss';
type Lead = 'flute' | 'bell' | 'harp';
type Accomp = 'lilt' | 'broken' | 'bells' | 'sparse' | 'ostinato' | 'drive';

interface Style {
  steps: number; // steps per bar
  step: number; // seconds per step
  lead: Lead;
  accomp: Accomp;
  pad: number; // pad level, 0 = none
  padBright: number;
  leadOct: number; // midi octave base for the tune
  plan: readonly (readonly [Sec, number])[];
  rest: readonly [number, number]; // bars of silence after a piece
}
type Sec = 'intro' | 'A' | 'A2' | 'B' | 'tail' | 'rest';

const STYLES: Record<Base, Style> = {
  hub: { steps: 6, step: 0.27, lead: 'flute', accomp: 'lilt', pad: 0.07, padBright: 1500, leadOct: 72,
    plan: [['intro', 2], ['A', 4], ['A2', 4], ['tail', 1], ['B', 4], ['A', 4], ['tail', 2]], rest: [2, 4] },
  explore: { steps: 8, step: 0.36, lead: 'flute', accomp: 'broken', pad: 0.07, padBright: 1300, leadOct: 72,
    plan: [['intro', 2], ['A', 4], ['tail', 2], ['B', 4], ['A2', 4], ['tail', 2]], rest: [4, 8] },
  under: { steps: 6, step: 0.46, lead: 'bell', accomp: 'bells', pad: 0.08, padBright: 800, leadOct: 72,
    plan: [['intro', 2], ['A', 4], ['rest', 2], ['B', 4], ['tail', 2]], rest: [4, 7] },
  night: { steps: 6, step: 0.5, lead: 'harp', accomp: 'sparse', pad: 0.035, padBright: 700, leadOct: 67,
    plan: [['rest', 2], ['A', 4], ['tail', 2]], rest: [6, 10] },
  mist: { steps: 8, step: 0.42, lead: 'flute', accomp: 'sparse', pad: 0.09, padBright: 600, leadOct: 67,
    plan: [['intro', 2], ['A', 4], ['tail', 2], ['B', 4], ['rest', 2]], rest: [3, 5] },
  combat: { steps: 8, step: 0.26, lead: 'flute', accomp: 'ostinato', pad: 0.05, padBright: 1200, leadOct: 72,
    plan: [['intro', 1], ['A', 4], ['A2', 4], ['B', 4], ['A2', 4]], rest: [0, 0] },
  boss: { steps: 8, step: 0.24, lead: 'flute', accomp: 'drive', pad: 0, padBright: 1000, leadOct: 74,
    plan: [['intro', 2], ['A', 4], ['B', 4], ['A2', 4], ['B', 4]], rest: [0, 0] },
};

const RHYTHM6 = [[2, 1, 2, 1], [3, 1, 2], [1, 1, 1, 3], [2, 1, 3], [3, 3], [1, 2, 1, 2]] as const;
const RHYTHM8 = [[2, 2, 4], [3, 1, 2, 2], [2, 1, 1, 4], [4, 2, 2], [1, 1, 2, 4], [2, 2, 2, 2], [3, 3, 2], [6, 2]] as const;
const PROGS_BRIGHT = [[0, 3, 4, 0], [0, 5, 3, 4], [0, 3, 0, 4], [0, 4, 5, 3]] as const;
const PROGS_MODAL = [[0, 6, 3, 0], [0, 3, 6, 0], [0, 6, 5, 6], [0, 2, 3, 0]] as const;

interface Note { step: number; len: number; idx: number; }

const LOOKAHEAD = 0.6;

export class Music {
  private readonly ctx: Ctx;
  private readonly out: Out;
  private readonly fade: GainNode;
  private scene: MusicScene = {
    zone: 'hollow', under: false, timeOfDay: 0.3, morning: 0, rain: 0, mist: 0, combat: 0, boss: false, hub: true,
  };
  private base: Base = 'hub';
  private zone: ZoneId = 'hollow';
  private bars: Sec[] = [];
  private secStart: number[] = [];
  private barIdx = 0;
  private nextBar = -1;
  private seed = 1;
  private rnd: () => number = Math.random;
  private motifA: Note[] = [];
  private motifB: Note[] = [];
  private phrase: Note[] = [];
  private progA: readonly number[] = PROGS_BRIGHT[0];
  private progB: readonly number[] = PROGS_BRIGHT[1];
  private inCombat = false;
  private voices = 0;
  enabled = true;

  constructor(ctx: Ctx, dest: AudioNode, wet: WetBus) {
    this.ctx = ctx;
    this.fade = ctx.createGain();
    this.fade.connect(dest);
    // a soft dotted-eighth echo gives the flute and harp some air
    const send = ctx.createGain();
    send.gain.value = 0.16;
    const delay = ctx.createDelay(1.5);
    delay.delayTime.value = 0.405;
    const fb = ctx.createGain();
    fb.gain.value = 0.32;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2200;
    const input = ctx.createGain();
    input.connect(this.fade);
    input.connect(send);
    send.connect(delay);
    delay.connect(lp);
    lp.connect(fb);
    fb.connect(delay);
    lp.connect(this.fade);
    this.out = {
      ctx, dest: input, wet,
      track: (v: Voice) => {
        this.voices += 1;
        v.onDone = () => { this.voices -= 1; };
      },
    };
  }

  get activeVoices(): number {
    return this.voices;
  }
  get state(): Base {
    return this.base;
  }

  setScene(s: MusicScene): void {
    this.scene = s;
  }

  private desired(): Base {
    const s = this.scene;
    if (s.boss) return 'boss';
    const hot = this.inCombat ? s.combat > 0.15 : s.combat > 0.35;
    this.inCombat = hot;
    if (hot) return 'combat';
    if (s.mist > 0.5) return 'mist';
    if (s.hub) return 'hub';
    if (s.under) return 'under';
    const d = Math.abs(s.timeOfDay - 0.5);
    if (d > 0.31) return 'night';
    return 'explore';
  }

  // Called every frame; only does work when a bar is due.
  update(now: number): void {
    if (!this.enabled) return;
    if (this.nextBar < now) this.nextBar = now + 0.1;
    while (this.nextBar < now + LOOKAHEAD) this.scheduleBar(this.nextBar);
  }

  private newPiece(base: Base, zone: ZoneId): void {
    this.base = base;
    this.zone = zone;
    this.seed = (this.seed * 48271 + zone.length * 977 + base.length * 131) % 2147483647;
    this.rnd = mulberry(this.seed);
    const st = STYLES[base];
    this.bars = [];
    this.secStart = [];
    for (const [sec, n] of st.plan) {
      for (let i = 0; i < n; i++) {
        this.bars.push(sec);
        this.secStart.push(i === 0 ? 1 : 0);
      }
    }
    const rest = st.rest[0] + Math.floor(this.rnd() * (st.rest[1] - st.rest[0] + 1));
    for (let i = 0; i < rest; i++) {
      this.bars.push('rest');
      this.secStart.push(0);
    }
    this.barIdx = 0;
    const modal = this.mode !== 'ionian' && this.mode !== 'lydian';
    const progs = modal ? PROGS_MODAL : PROGS_BRIGHT;
    this.progA = progs[Math.floor(this.rnd() * progs.length)];
    this.progB = progs[Math.floor(this.rnd() * progs.length)];
    this.motifA = this.motif(3);
    this.motifB = this.motif(this.rnd() < 0.5 ? 5 : 4);
  }

  private get key(): { root: number; mode: ModeName } {
    const k = ZONE_KEYS[this.zone];
    if (this.base === 'mist') return { root: k.root, mode: 'aeolian' };
    if (this.base === 'boss') return { root: k.root, mode: k.mode === 'phrygian' ? 'phrygian' : 'aeolian' };
    return k;
  }
  private get mode(): ModeName {
    return this.key.mode;
  }

  // Two bars of tune: a stepwise walk over pentatonic indices, with leaps
  // recovered by a step back, starting near `start`.
  private motif(start: number): Note[] {
    const st = STYLES[this.base];
    const lib = st.steps === 6 ? RHYTHM6 : RHYTHM8;
    const notes: Note[] = [];
    let idx = start;
    let last = 0;
    for (let b = 0; b < 2; b++) {
      const r = lib[Math.floor(this.rnd() * lib.length)];
      let s = b * st.steps;
      for (const len of r) {
        notes.push({ step: s, len, idx });
        s += len;
        let mv: number;
        if (Math.abs(last) >= 2 && this.rnd() < 0.7) mv = -Math.sign(last);
        else {
          const x = this.rnd();
          mv = x < 0.3 ? -1 : x < 0.6 ? 1 : x < 0.7 ? -2 : x < 0.82 ? 2 : x < 0.9 ? 0 : this.rnd() < 0.5 ? 3 : -3;
        }
        idx = clamp(idx + mv, 0, 8);
        last = mv;
      }
    }
    // the motif ends open: on the 2nd or 5th
    notes[notes.length - 1].idx = this.nearest(notes[notes.length - 1].idx, [1, 3, 6]);
    return notes;
  }

  private nearest(idx: number, targets: readonly number[]): number {
    let best = targets[0];
    for (const t of targets) if (Math.abs(t - idx) < Math.abs(best - idx)) best = t;
    return best;
  }

  // A four-bar phrase: motif, then an answer that echoes its first bar and
  // comes home to the tonic.
  private buildPhrase(sec: Sec): void {
    const st = STYLES[this.base];
    const src = sec === 'B' ? this.motifB : this.motifA;
    const shift = sec === 'A2' ? (this.rnd() < 0.5 ? 1 : -1) : 0;
    const out: Note[] = [];
    for (const n of src) out.push({ step: n.step, len: n.len, idx: clamp(n.idx + shift, 0, 8) });
    for (const n of src) {
      if (n.step >= st.steps) break;
      out.push({ step: n.step + st.steps * 2, len: n.len, idx: clamp(n.idx + (sec === 'B' ? -1 : 1), 0, 8) });
    }
    const lib = st.steps === 6 ? RHYTHM6 : RHYTHM8;
    const endings = lib.filter((r) => r[r.length - 1] >= 3);
    const r = endings[Math.floor(this.rnd() * endings.length)];
    let s = st.steps * 3;
    let idx = out[out.length - 1].idx;
    for (let i = 0; i < r.length; i++) {
      idx = i === r.length - 1 ? this.nearest(idx, [0, 5]) : clamp(idx + (this.rnd() < 0.6 ? -1 : 1), 0, 8);
      out.push({ step: s, len: r[i], idx });
      s += r[i];
    }
    // breathe: occasionally drop a short inner note
    this.phrase = out.filter((n, i) => i === 0 || n.len > 1 || this.rnd() > 0.25);
  }

  private pentaDegrees(): readonly number[] {
    const m = this.mode;
    if (m === 'ionian' || m === 'mixolydian' || m === 'lydian') return [0, 1, 2, 4, 5];
    if (m === 'phrygian') return [0, 1, 2, 4, 6];
    return [0, 2, 3, 4, 6];
  }
  private degToMidi(deg: number, base: number): number {
    const k = this.key;
    const sc = MODES[k.mode];
    const o = Math.floor(deg / 7);
    const d = ((deg % 7) + 7) % 7;
    return base + k.root + sc[d] + 12 * o;
  }
  private idxToMidi(idx: number, base: number): number {
    const pd = this.pentaDegrees();
    return this.degToMidi(pd[idx % 5] + 7 * Math.floor(idx / 5), base);
  }
  private chordMidis(deg: number, base: number): number[] {
    return [this.degToMidi(deg, base), this.degToMidi(deg + 2, base), this.degToMidi(deg + 4, base)];
  }

  private scheduleBar(t: number): void {
    const want = this.desired();
    const zone = this.scene.zone;
    const st0 = STYLES[this.base];
    const sec0 = this.bars[this.barIdx];
    const changed = want !== this.base || (zone !== this.zone && want !== 'combat' && want !== 'boss');
    if (changed || this.nextBarPieceDone()) {
      const urgent = want === 'combat' || want === 'boss' || this.base === 'combat' || this.base === 'boss';
      const atBoundary = sec0 === undefined || sec0 === 'rest' || this.secStart[this.barIdx] === 1;
      if (!changed || urgent || atBoundary) {
        if (changed && !urgent) {
          // fade the old piece out, leave a breath, fade the new one in
          this.fade.gain.setTargetAtTime(0, t, 0.45);
          this.fade.gain.setTargetAtTime(1, t + 1.8, 0.4);
          this.newPiece(want, zone);
          this.nextBar = t + 1.8;
          return;
        }
        this.fade.gain.setTargetAtTime(1, t, 0.3);
        this.newPiece(want, zone);
      }
    }
    const st = STYLES[this.base];
    void st0;
    const barDur = st.steps * st.step;
    const sec = this.bars[this.barIdx];
    const secBar = this.barInSection();
    if ((sec === 'A' || sec === 'A2' || sec === 'B') && secBar === 0) this.buildPhrase(sec);
    if (this.voices < 40) this.playBar(t, sec, secBar, st);
    this.barIdx += 1;
    this.nextBar = t + barDur;
  }

  private nextBarPieceDone(): boolean {
    return this.barIdx >= this.bars.length;
  }

  private barInSection(): number {
    let i = this.barIdx;
    let n = 0;
    while (i > 0 && this.secStart[i] !== 1) {
      i -= 1;
      n += 1;
    }
    return n;
  }

  private playBar(t: number, sec: Sec, secBar: number, st: Style): void {
    const s = this.scene;
    const r = this.rnd;
    const prog = sec === 'B' ? this.progB : this.progA;
    const chord = prog[secBar % 4];
    const awake = 0.55 + 0.45 * s.morning;
    const hum = (x: number): number => x + (r() - 0.5) * 0.016;
    const accLo = 48;
    const c = this.chordMidis(chord, accLo);
    const barDur = st.steps * st.step;
    const intensity = this.base === 'boss' ? 1 : clamp(s.combat, 0.3, 1);

    // ---- pad / drone
    if (sec !== 'rest' || this.base === 'mist' || this.base === 'under') {
      const lvl = sec === 'rest' ? st.pad * 0.6 : st.pad;
      if (lvl > 0 && (secBar % 2 === 0 || this.base === 'combat')) {
        const span = this.base === 'combat' ? barDur : barDur * 2;
        const v = this.base === 'mist' || sec === 'rest' ? [c[0] - 12, c[2] - 12] : [c[0], c[1] + 12, c[2]];
        pad(this.out, v, t, span, lvl, st.padBright * (0.7 + 0.3 * awake), 0.9);
      }
    }
    if (sec === 'rest') return;

    // ---- accompaniment
    const harpVel = 0.2 * awake;
    switch (st.accomp) {
      case 'lilt': {
        const pat = [c[0], -1, c[2], c[0] + 12, c[1] + 12, c[2]];
        for (let i = 0; i < 6; i++) {
          if (pat[i] < 0 || (i > 0 && r() > 0.55 + 0.4 * awake)) continue;
          harp(this.out, pat[i], hum(t + i * st.step), harpVel * (i === 0 ? 1 : 0.7), { pan: (i % 2 ? 0.25 : -0.2) });
        }
        break;
      }
      case 'broken': {
        const pat = [[0, c[0]], [2, c[2]], [4, c[1] + 12], [6, c[2]]] as const;
        for (const [step, m] of pat) {
          if (step > 0 && r() > 0.35 + 0.5 * awake) continue;
          harp(this.out, m, hum(t + step * st.step), harpVel * (step === 0 ? 1 : 0.75), { pan: step === 0 ? -0.2 : 0.2 });
        }
        break;
      }
      case 'bells': {
        harp(this.out, c[0] - 12, hum(t), 0.16, { bright: 0.25, wet: 'high' });
        if (r() < 0.6) bellNote(this.out, c[1] + 24, hum(t + st.step * 3), 0.07, 0.3);
        break;
      }
      case 'sparse': {
        if (r() < 0.6) harp(this.out, c[0], hum(t), 0.13, { bright: 0.3, wet: 'high' });
        if (r() < 0.35) harp(this.out, c[2] + 12, hum(t + st.step * Math.floor(st.steps / 2)), 0.09, { bright: 0.3, wet: 'high' });
        break;
      }
      case 'ostinato': {
        const pat = [c[0], c[0], c[2], c[0], c[0] + 12, c[0], c[2], c[1]];
        for (let i = 0; i < 8; i++) {
          harp(this.out, pat[i] - 12, hum(t + i * st.step), (0.1 + 0.12 * intensity) * (i % 4 === 0 ? 1 : 0.7), { bright: 0.7, damp: st.step * 0.8 });
        }
        this.drums(t, st, intensity, false);
        break;
      }
      case 'drive': {
        const pat = [c[0], c[0], c[0] + 12, c[0], c[2], c[0], c[0] + 12, c[2]];
        for (let i = 0; i < 8; i++) {
          harp(this.out, pat[i] - 12, hum(t + i * st.step), 0.2 * (i % 2 === 0 ? 1 : 0.65), { bright: 0.8, damp: st.step * 0.7 });
        }
        if (secBar % 2 === 0) horn(this.out, [c[0], c[2], c[0] + 12], t, barDur * 2, 0.13);
        bass(this.out, c[0] - 12, t, barDur * 0.45, 0.25);
        bass(this.out, c[0] - 12, t + barDur * 0.5, barDur * 0.4, 0.2);
        this.drums(t, st, 1, true);
        break;
      }
    }

    // ---- tune
    if (sec === 'A' || sec === 'A2' || sec === 'B') {
      const from = secBar * st.steps;
      const to = from + st.steps;
      const leadVel = this.base === 'combat' ? 0.15 + 0.06 * intensity : 0.17 * (0.8 + 0.2 * awake);
      for (const n of this.phrase) {
        if (n.step < from || n.step >= to) continue;
        const at = hum(t + (n.step - from) * st.step);
        const m = this.idxToMidi(n.idx, st.leadOct - (this.key.root >= 7 ? 12 : 0));
        const dur = n.len * st.step * 0.94;
        const accent = n.step % st.steps === 0 ? 1 : 0.85;
        if (st.lead === 'flute') flute(this.out, m, at, dur, leadVel * accent, { breath: this.base === 'mist' ? 2 : 1 });
        else if (st.lead === 'bell') bellNote(this.out, m, at, 0.16 * accent, (r() - 0.5) * 0.5);
        else harp(this.out, m, at, 0.16 * accent, { bright: 0.6, wet: 'high' });
      }
    }
  }

  private drums(t: number, st: Style, intensity: number, boss: boolean): void {
    const r = this.rnd;
    for (let i = 0; i < 8; i++) {
      const at = t + i * st.step + (r() - 0.5) * 0.01;
      if (i === 0 || i === 4) drum(this.out, boss ? 'low' : 'dum', at, 0.35 + 0.3 * intensity);
      else if (i === 2 || i === 6) drum(this.out, 'tek', at, 0.2 + 0.2 * intensity, 0.2);
      else if (i === 5 && boss) drum(this.out, 'dum', at, 0.35);
      else if (r() < intensity * 0.6) drum(this.out, 'ghost', at, 0.12 + 0.12 * intensity, -0.2);
    }
  }

  stop(): void {
    this.fade.gain.setTargetAtTime(0, this.ctx.currentTime, 0.3);
    this.enabled = false;
  }
  start(): void {
    this.enabled = true;
    this.nextBar = -1;
    this.fade.gain.setTargetAtTime(1, this.ctx.currentTime, 0.3);
  }
}
