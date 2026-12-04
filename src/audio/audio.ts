// AudioEngine: the one public entry point. Owns the AudioContext, the mix
// (buses, reverb, compressor/limiter), positional one-shots with voice
// stealing, positional loops, ambience, the generative score and stingers.
import type { ZoneId } from '../data/roster';
import { Ambience } from './ambience';
import { impulseBuffer, noiseBuffer } from './bake';
import type { Out } from './instruments';
import { Music } from './music';
import { LOOP_IDS, LOOPS, RECIPES, SFX_IDS, UI_SFX, warmLoops, type LoopCtl, type LoopId, type Sfx } from './sfx';
import { playStinger, STINGER_IDS, type StingerId } from './stingers';
import { clamp, rand, Voice, type WetBus } from './synth';

export type { LoopId, Sfx, StingerId };
export { LOOP_IDS, SFX_IDS, STINGER_IDS };

export interface Volumes {
  master: number;
  music: number;
  sfx: number;
  ambience: number;
}

export interface PlayOpts {
  x?: number;
  y?: number;
  z?: number;
  volume?: number;
  pitch?: number;
  delay?: number;
}

export interface LoopOpts {
  x?: number;
  y?: number;
  z?: number;
  volume?: number;
  pitch?: number;
}

export interface LoopHandle {
  set(o: LoopOpts): void;
  stop(fadeSeconds?: number): void;
  readonly playing: boolean;
}

export interface SceneState {
  zone: ZoneId;
  under: boolean;
  timeOfDay: number;
  morning: number;
  rain: number;
  wind: number;
  mist: number;
  nearWater: number;
  combat: number;
  boss: boolean;
  hub: boolean;
}

export interface EngineOptions {
  createContext?: () => AudioContext;
  maxVoices?: number;
}

export interface EngineStats {
  state: string;
  voices: number;
  loops: number;
  loopVoices: number;
  musicVoices: number;
  ambienceEvents: number;
  musicState: string;
}

const REF_DIST = 4;
const MAX_DIST = 70;
const MAX_LOOP_VOICES = 12;

interface LoopRec {
  id: LoopId;
  x: number;
  y: number;
  z: number;
  positional: boolean;
  volume: number;
  pitch: number;
  stopped: boolean;
  voice: Voice | null;
  ctl: LoopCtl | null;
}

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

export class AudioEngine {
  ctx: AudioContext | null = null;
  private readonly opts: EngineOptions;
  private readonly maxVoices: number;
  private vol: Volumes = { master: 0.9, music: 0.6, sfx: 0.9, ambience: 0.7 };
  private scene: SceneState = {
    zone: 'hollow', under: false, timeOfDay: 0.27, morning: 0, rain: 0, wind: 0.3, mist: 0, nearWater: 0,
    combat: 0, boss: false, hub: true,
  };
  private lx = 0;
  private ly = 0;
  private lz = 0;
  private rx = 1;
  private rz = 0;
  private fx = 0;
  private fz = -1;
  // graph
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private duck: GainNode | null = null;
  private stingerBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private ambBus: GainNode | null = null;
  private verbReturn: GainNode | null = null;
  private wets: { music: WetBus; sfx: WetBus; amb: WetBus } | null = null;
  private music: Music | null = null;
  private amb: Ambience | null = null;
  private stingerOut: Out | null = null;
  // voices
  private readonly active: Voice[] = [];
  private readonly loops: LoopRec[] = [];
  private loopVoices = 0;
  private loopTick = 0;
  private readonly lastStart = new Map<string, number>();
  private readonly burst = new Map<string, number>();
  private acornAt = -10;
  private acornStreak = 0;
  private hoopAt = -100;
  private hoopStreak = 0;
  private onVis: (() => void) | null = null;

  constructor(opts: EngineOptions = {}) {
    this.opts = opts;
    this.maxVoices = opts.maxVoices ?? 24;
  }

  // ---------------------------------------------------------------- lifecycle
  unlock(): void {
    if (!this.ctx) {
      const ctx = this.create();
      if (!ctx) return;
      this.ctx = ctx;
      this.build(ctx);
      // the classic iOS unlock: play one silent sample inside the gesture
      const b = ctx.createBuffer(1, 1, ctx.sampleRate);
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.connect(ctx.destination);
      s.onended = () => s.disconnect();
      s.start(0);
      if (typeof document !== 'undefined') {
        this.onVis = () => this.visibility();
        document.addEventListener('visibilitychange', this.onVis);
      }
    }
    const st = this.ctx.state as string;
    if (st !== 'running' && st !== 'closed') {
      if (typeof document === 'undefined' || document.visibilityState !== 'hidden') void this.ctx.resume().catch(() => undefined);
    }
  }

  private create(): AudioContext | null {
    if (this.opts.createContext) return this.opts.createContext();
    if (typeof window === 'undefined') return null;
    const w = window as WebkitWindow;
    const C = window.AudioContext ?? w.webkitAudioContext;
    if (!C) return null;
    try {
      return new C({ latencyHint: 'interactive' });
    } catch {
      return new C();
    }
  }

  private visibility(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    if (document.visibilityState === 'hidden') void ctx.suspend().catch(() => undefined);
    else void ctx.resume().catch(() => undefined);
  }

  private build(ctx: AudioContext): void {
    const gain = (v: number, to: AudioNode): GainNode => {
      const g = ctx.createGain();
      g.gain.value = v;
      g.connect(to);
      return g;
    };
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -2;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.12;
    limiter.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 12;
    comp.ratio.value = 3;
    comp.attack.value = 0.006;
    comp.release.value = 0.25;
    comp.connect(limiter);
    // a gentle top shelf keeps everything soft rather than fizzy
    const shelf = ctx.createBiquadFilter();
    shelf.type = 'highshelf';
    shelf.frequency.value = 7500;
    shelf.gain.value = -3;
    shelf.connect(comp);
    this.master = gain(1, shelf);
    this.duck = gain(1, this.master);
    this.musicBus = gain(1, this.duck);
    this.stingerBus = gain(1, this.master);
    this.sfxBus = gain(1, this.master);
    this.ambBus = gain(1, this.master);
    const verb = ctx.createConvolver();
    verb.buffer = impulseBuffer(ctx, 3.2, 'hall');
    this.verbReturn = gain(0.55, this.master);
    verb.connect(this.verbReturn);
    const wb = (): WetBus => ({ low: gain(0, verb), high: gain(0, verb) });
    this.wets = { music: wb(), sfx: wb(), amb: wb() };
    this.stingerOut = { ctx, dest: this.stingerBus, wet: this.wets.music };
    this.applyVolumes();
    noiseBuffer(ctx, 'white');
    warmLoops(ctx);
  }

  // Ambience and music bake a few seconds of texture; do it on the first
  // update after unlock instead of inside the gesture handler.
  private lateBuild(ctx: AudioContext): void {
    if (!this.ambBus || !this.musicBus || !this.wets) return;
    this.amb = new Ambience(ctx, this.ambBus, this.wets.amb, {
      pink: noiseBuffer(ctx, 'pink'), brown: noiseBuffer(ctx, 'brown'), white: noiseBuffer(ctx, 'white'),
    });
    this.music = new Music(ctx, this.musicBus, this.wets.music);
    this.amb.setScene(this.scene);
    this.music.setScene(this.scene);
  }

  dispose(): void {
    if (this.onVis && typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.onVis);
    void this.ctx?.close().catch(() => undefined);
    this.ctx = null;
  }

  // ---------------------------------------------------------------- mix
  setVolumes(v: Partial<Volumes>): void {
    this.vol = { ...this.vol, ...v };
    this.applyVolumes();
  }

  private applyVolumes(): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.wets) return;
    const now = ctx.currentTime;
    const set = (p: AudioParam, x: number): void => {
      p.setTargetAtTime(clamp(x, 0, 1.5), now, 0.05);
    };
    const v = this.vol;
    set(this.master.gain, v.master);
    set(this.musicBus!.gain, 0.55 * v.music);
    set(this.stingerBus!.gain, 0.75 * Math.max(v.music, v.sfx * 0.5));
    set(this.sfxBus!.gain, 0.9 * v.sfx);
    set(this.ambBus!.gain, 0.85 * v.ambience);
    const under = this.scene.under ? 1.6 : 1;
    const w = (b: WetBus, x: number): void => {
      set((b.low as GainNode).gain, 0.12 * x * under);
      set((b.high as GainNode).gain, 0.35 * x * under);
    };
    w(this.wets.music, 0.55 * Math.max(v.music, v.sfx * 0.5));
    w(this.wets.sfx, 0.9 * v.sfx);
    w(this.wets.amb, 0.85 * v.ambience);
    set(this.verbReturn!.gain, this.scene.under ? 0.9 : 0.55);
  }

  // ---------------------------------------------------------------- listener
  setListener(x: number, y: number, z: number, yaw: number): void {
    this.lx = x;
    this.ly = y;
    this.lz = z;
    // three.js convention: yaw about +Y, forward is -Z at yaw 0
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    this.rx = c;
    this.rz = -s;
    this.fx = -s;
    this.fz = -c;
  }

  // Writes gain and pan for a world point into `out` (no allocation).
  private spatial(x: number, y: number, z: number, out: Float64Array): void {
    const dx = x - this.lx;
    const dy = y - this.ly;
    const dz = z - this.lz;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    let g = d <= REF_DIST ? 1 : REF_DIST / (REF_DIST + (d - REF_DIST) * 0.9);
    if (d > MAX_DIST * 0.75) g *= clamp((MAX_DIST - d) / (MAX_DIST * 0.25), 0, 1);
    const hd = Math.sqrt(dx * dx + dz * dz);
    let pan = 0;
    if (hd > 0.01) {
      const ux = dx / hd;
      const uz = dz / hd;
      pan = (ux * this.rx + uz * this.rz) * 0.85 * clamp(hd / 2, 0, 1);
      const front = ux * this.fx + uz * this.fz;
      if (front < 0) g *= 1 + front * 0.15; // a touch quieter behind
    }
    out[0] = g;
    out[1] = pan;
  }
  private readonly tmp = new Float64Array(2);

  // ---------------------------------------------------------------- one-shots
  play(id: Sfx, opts: PlayOpts = {}): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.sfxBus || !this.wets) return;
    const recipe = RECIPES[id];
    if (!recipe) return;
    const positional = opts.x !== undefined && opts.z !== undefined && !UI_SFX.has(id);
    let gain = clamp(opts.volume ?? 1, 0, 1);
    let pan: number | null = null;
    if (positional) {
      this.spatial(opts.x ?? 0, opts.y ?? this.ly, opts.z ?? 0, this.tmp);
      gain *= this.tmp[0];
      pan = this.tmp[1];
    }
    if (gain < 0.004) return;
    const now = ctx.currentTime;
    // the same sound piling up in one instant: allow three, drop the rest
    const last = this.lastStart.get(id) ?? -1;
    const n = now - last < 0.03 ? (this.burst.get(id) ?? 0) + 1 : 0;
    this.burst.set(id, n);
    this.lastStart.set(id, now);
    if (n >= 3) return;
    if (n > 0) gain *= 0.8;
    let streak = 0;
    if (id === 'acorn') {
      this.acornStreak = now - this.acornAt < 0.9 ? this.acornStreak + 1 : 0;
      this.acornAt = now;
      streak = this.acornStreak;
    } else if (id === 'hoop') {
      this.hoopStreak = now - this.hoopAt < 12 ? this.hoopStreak + 1 : 0;
      this.hoopAt = now;
      streak = this.hoopStreak;
    }
    while (this.active.length >= this.maxVoices) {
      const old = this.active.shift();
      if (old) old.kill(now);
    }
    const v = new Voice(ctx, this.sfxBus, {
      at: now + 0.005 + Math.max(0, opts.delay ?? 0),
      pitch: opts.pitch ?? rand(0.96, 1.04),
      gain,
      pan,
      wet: UI_SFX.has(id) ? null : this.wets.sfx,
      id,
      streak,
    });
    this.active.push(v);
    v.onDone = (dv) => {
      const i = this.active.indexOf(dv);
      if (i >= 0) this.active.splice(i, 1);
    };
    try {
      recipe(v);
    } finally {
      v.finish();
    }
  }

  // ---------------------------------------------------------------- loops
  loop(id: LoopId, opts: LoopOpts = {}): LoopHandle {
    const rec: LoopRec = {
      id,
      x: opts.x ?? 0,
      y: opts.y ?? 0,
      z: opts.z ?? 0,
      positional: opts.x !== undefined && opts.z !== undefined,
      volume: opts.volume ?? 1,
      pitch: opts.pitch ?? 1,
      stopped: false,
      voice: null,
      ctl: null,
    };
    this.loops.push(rec);
    this.refreshLoop(rec, true);
    const self = this;
    return {
      set(o: LoopOpts): void {
        if (rec.stopped) return;
        if (o.x !== undefined) rec.x = o.x;
        if (o.y !== undefined) rec.y = o.y;
        if (o.z !== undefined) rec.z = o.z;
        if (o.volume !== undefined) rec.volume = o.volume;
        if (o.pitch !== undefined && o.pitch !== rec.pitch) {
          rec.pitch = o.pitch;
          if (rec.ctl && self.ctx) rec.ctl.pitch(rec.pitch, self.ctx.currentTime);
        }
        self.refreshLoop(rec, false);
      },
      stop(fade = 0.4): void {
        if (rec.stopped) return;
        rec.stopped = true;
        self.releaseLoop(rec, fade);
        const i = self.loops.indexOf(rec);
        if (i >= 0) self.loops.splice(i, 1);
      },
      get playing(): boolean {
        return !rec.stopped;
      },
    };
  }

  private releaseLoop(rec: LoopRec, fade: number): void {
    if (!rec.voice || !this.ctx) return;
    rec.voice.kill(this.ctx.currentTime, Math.max(0.02, fade));
    rec.voice = null;
    rec.ctl = null;
    this.loopVoices -= 1;
  }

  // Starts, updates or parks a loop's voice depending on how audible it is.
  private refreshLoop(rec: LoopRec, fresh: boolean): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.sfxBus || !this.wets || rec.stopped) return;
    let g = clamp(rec.volume, 0, 1);
    let pan = 0;
    if (rec.positional) {
      this.spatial(rec.x, rec.y, rec.z, this.tmp);
      g *= this.tmp[0];
      pan = this.tmp[1];
    }
    const now = ctx.currentTime;
    if (!rec.voice) {
      if (g < 0.01 || this.loopVoices >= MAX_LOOP_VOICES) return;
      const v = new Voice(ctx, this.sfxBus, { at: now + 0.01, pitch: 1, gain: 0, pan: rec.positional ? pan : null, wet: this.wets.sfx, id: rec.id });
      rec.voice = v;
      rec.ctl = LOOPS[rec.id](v);
      rec.ctl.pitch(rec.pitch, now);
      v.wet('low');
      v.master.gain.setTargetAtTime(g, now, fresh ? 0.12 : 0.3);
      this.loopVoices += 1;
      return;
    }
    if (g < 0.003) {
      this.releaseLoop(rec, 0.3);
      return;
    }
    rec.voice.master.gain.setTargetAtTime(g, now, 0.06);
    if (rec.voice.panner) rec.voice.panner.pan.setTargetAtTime(clamp(pan, -1, 1), now, 0.06);
  }

  // ---------------------------------------------------------------- scene
  setScene(s: Partial<SceneState>): void {
    const sc = this.scene;
    const wasUnder = sc.under;
    if (s.zone !== undefined) sc.zone = s.zone;
    if (s.under !== undefined) sc.under = s.under;
    if (s.timeOfDay !== undefined) sc.timeOfDay = ((s.timeOfDay % 1) + 1) % 1;
    if (s.morning !== undefined) sc.morning = clamp(s.morning, 0, 1);
    if (s.rain !== undefined) sc.rain = clamp(s.rain, 0, 1);
    if (s.wind !== undefined) sc.wind = clamp(s.wind, 0, 1);
    if (s.mist !== undefined) sc.mist = clamp(s.mist, 0, 1);
    if (s.nearWater !== undefined) sc.nearWater = clamp(s.nearWater, 0, 1);
    if (s.combat !== undefined) sc.combat = clamp(s.combat, 0, 1);
    if (s.boss !== undefined) sc.boss = s.boss;
    if (s.hub !== undefined) sc.hub = s.hub;
    if (this.amb) this.amb.setScene(sc);
    if (this.music) this.music.setScene(sc);
    if (wasUnder !== sc.under) this.applyVolumes();
  }

  getScene(): Readonly<SceneState> {
    return this.scene;
  }

  // ---------------------------------------------------------------- stingers
  stinger(id: StingerId): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.stingerOut || !this.duck) return;
    const now = ctx.currentTime;
    const dur = playStinger(this.stingerOut, id, now + 0.03);
    const deep = id === 'morning_breaks' || id === 'mistfall' || id === 'boss_intro' || id === 'beacon';
    const g = this.duck.gain;
    g.cancelScheduledValues(now);
    g.setTargetAtTime(deep ? 0.12 : 0.4, now, 0.08);
    g.setTargetAtTime(1, now + dur * 0.85, 0.9);
  }

  /** Lower the music to `level` for `seconds`, then bring it back: a warning that must be heard over the score. */
  duckMusic(level: number, seconds: number): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.duck) return;
    const now = ctx.currentTime, g = this.duck.gain;
    g.cancelScheduledValues(now);
    g.setTargetAtTime(clamp(level, 0, 1), now, 0.06);
    g.setTargetAtTime(1, now + Math.max(0, seconds), 0.4);
  }

  // ---------------------------------------------------------------- frame
  update(dt: number): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    if (!this.music) this.lateBuild(ctx);
    const step = Math.min(0.25, Math.max(0, dt));
    this.music?.update(ctx.currentTime);
    this.amb?.update(step);
    this.loopTick -= step;
    if (this.loopTick <= 0) {
      this.loopTick = 0.05;
      for (let i = 0; i < this.loops.length; i++) this.refreshLoop(this.loops[i], false);
    }
  }

  get stats(): EngineStats {
    return {
      state: this.ctx ? (this.ctx.state as string) : 'locked',
      voices: this.active.length,
      loops: this.loops.length,
      loopVoices: this.loopVoices,
      musicVoices: this.music?.activeVoices ?? 0,
      ambienceEvents: this.amb?.activeEvents ?? 0,
      musicState: this.music?.state ?? 'none',
    };
  }
}
