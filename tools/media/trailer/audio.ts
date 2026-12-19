/**
 * The trailer soundtrack, rendered offline from the game's own audio code: its
 * score, its effect recipes and its mix, on an OfflineAudioContext. Nothing
 * recorded, nothing from outside the game. Copy to
 * tools/media/trailer/audio.ts. This game's mix is its AudioEngine, run on a
 * proxy of the OfflineAudioContext that says it is running and whose clock
 * (currentTime) is wound by hand: cues set the clock and play, the score is
 * scheduled bar by bar up to each state's end.
 *
 * Served by a Vite dev server as /tools/media/trailer/audio.html;
 * trailer/render.mjs calls `renderEdit('30', postUrl)` and the page posts a
 * 48 kHz 16-bit stereo WAV to serve.mjs. The edit (tempo, score states and
 * effect cues by beat) is trailer/cuts.json.
 *
 * Wall-clock code in the game's audio (setTimeout, performance.now) does not
 * run offline: schedule everything on the context's clock.
 */
import { AudioEngine, type SceneState, type Sfx, type StingerId, SFX_IDS, STINGER_IDS } from '../../../src/audio/audio';

const SR = 48000;
/** a score state takes this long to start after it is set: switch this much early */
const LEAD = 0.06;

interface Cue { at: number; sfx: string; gain?: number; pm?: number }
/**
 * `steps` pins the score to the cut's grid: seconds per step for each state, so a bar is a whole number of beats.
 * A pinned state also starts on its beat with no fade between (the game fades out, waits 1.8 s and fades in, which
 * in a trailer is a hole in the sound), and an outdoor one goes straight to its tune and never rests.
 */
interface Edit { beats: number; steps?: Record<string, number>; music: { at: number; state: string }[]; cues: Cue[] }

/** the parts of the game's score conductor the pin takes hold of (all private there) */
interface Conductor {
  base: string; zone: string; bars: string[]; secStart: number[]; nextBar: number;
  setScene(s: Partial<SceneState>): void; newPiece(base: string, zone: string): void;
  playBar(t: number, sec: string, bar: number, st: { step: number }): void; scheduleBar(t: number): void;
}

/** what the game's audio code must offer the renderer */
interface Sound {
  /** play effect `name` at `when` seconds on the context clock; false when it does not exist */
  cue(name: string, when: number, opts: { gain: number; pm: number }): boolean;
  /** switch the score to `state` now, and render it ahead until `until` seconds */
  music(state: string, until: number): void;
}

/** score states (cuts.json `music`) as the engine's scene */
const STATES: Record<string, Partial<SceneState>> = {
  hub: { zone: 'hollow', hub: true, under: false, combat: 0, boss: false, mist: 0, timeOfDay: 0.4, morning: 1 },
  explore: { zone: 'meadow', hub: false, under: false, combat: 0, boss: false, mist: 0, timeOfDay: 0.4, morning: 1 },
  // the explore score in the Hollow's key, D, which is the key of the beacon's horn call
  play: { zone: 'hollow', hub: false, under: false, combat: 0, boss: false, mist: 0, timeOfDay: 0.4, morning: 1 },
  under: { zone: 'glowworm', hub: false, under: true, combat: 0, boss: false, mist: 0, timeOfDay: 0.4 },
  night: { zone: 'meadow', hub: false, under: false, combat: 0, boss: false, mist: 0, timeOfDay: 0.95 },
  mist: { zone: 'meadow', hub: false, under: false, combat: 0, boss: false, mist: 1 },
  combat: { zone: 'meadow', hub: false, under: false, combat: 1, boss: false, mist: 0 },
  boss: { zone: 'coldhearth', hub: false, under: true, combat: 1, boss: true, mist: 0 },
};

/** the game's AudioEngine on the offline context, its clock wound by hand */
function buildSound(ctx: OfflineAudioContext, steps?: Record<string, number>): Sound {
  let now = 0;
  const proxy = new Proxy(ctx, {
    get(t, k) {
      if (k === 'state') return 'running';
      if (k === 'currentTime') return now;
      if (k === 'resume' || k === 'suspend' || k === 'close') return () => Promise.resolve();
      const v = Reflect.get(t, k, t);
      return typeof v === 'function' ? v.bind(t) : v;
    },
  }) as unknown as AudioContext;
  const eng = new AudioEngine({ createContext: () => proxy, maxVoices: 32 });
  eng.unlock();
  eng.setVolumes({ master: 1, music: 0.75, sfx: 0.9, ambience: 0.35 });
  eng.setScene(STATES.hub);
  let scoreAt = 0;
  const base = (state: string): string => (state === 'play' ? 'explore' : state);
  const pin = (state: string): void => {
    const m = (eng as unknown as { music: Conductor }).music, zone = STATES[state].zone as string;
    m.newPiece(base(state), zone);
    if (base(state) === 'explore') {
      const on = m.bars.map((b, i) => [b, m.secStart[i]] as const).filter(([b]) => b !== 'intro' && b !== 'tail' && b !== 'rest');
      m.bars = on.map(([b]) => b); m.secStart = on.map(([, n]) => n);
    }
    m.nextBar = scoreAt + LEAD;
  };
  if (steps) {
    // the style is handed to playBar: one silent bar of each state sets its step before anything sounds
    const late = eng as unknown as { lateBuild(c: AudioContext): void; music: Conductor };
    late.lateBuild(proxy);
    const m = late.music, play = m.playBar;
    for (const [state, step] of Object.entries(steps)) {
      m.playBar = (_t, _sec, _bar, st) => { st.step = step; };
      m.setScene({ ...(m as unknown as { scene: object }).scene, ...STATES[state] }); m.newPiece(base(state), STATES[state].zone as string);
      m.scheduleBar(0);
    }
    m.playBar = play; eng.setScene(STATES.hub);
  }
  return {
    cue(name, when, o) {
      const prev = now; now = when;
      try {
        if (name.startsWith('stinger:')) { const id = name.slice(8) as StingerId; if (!STINGER_IDS.includes(id)) return false; eng.stinger(id);
          // the beacon's call drops the score by 18 dB until well after its own last note: here the score plays on under it
          if (steps && id === 'beacon') eng.duckMusic(0.5, 2.6); }
        else { if (!SFX_IDS.includes(name as Sfx)) return false; eng.play(name as Sfx, { volume: o.gain, pitch: o.pm }); }
        return true;
      } finally { now = prev; }
    },
    music(state, until) {
      eng.setScene(STATES[state] ?? STATES.explore);
      if (steps) pin(state);
      const prev = now;
      for (now = scoreAt; now < until; now += 0.05) eng.update(0.05);
      scoreAt = until; now = prev;
    },
  };
}

async function renderEdit(id: string, post: string): Promise<string> {
  const cuts = await (await fetch('./cuts.json')).json();
  const e: Edit = cuts.edits[id], beat = 60 / cuts.bpm, len = e.beats * beat;
  const ctx = new OfflineAudioContext(2, Math.ceil(SR * len), SR);
  const snd = buildSound(ctx, e.steps);
  const missing: string[] = [];
  for (const c of e.cues) if (!snd.cue(c.sfx, Math.max(0, c.at * beat), { gain: c.gain ?? 1, pm: c.pm ?? 1 })) missing.push(c.sfx);
  // the score: each state from its beat to the next, switched on the audio clock
  const music = [...e.music].sort((a, b) => a.at - b.at);
  for (let i = 0; i < music.length; i++) {
    const m = music[i], at = Math.max(0, m.at * beat - LEAD), until = i + 1 < music.length ? music[i + 1].at * beat - LEAD : len;
    const go = (): void => snd.music(m.state, Math.max(until, at + 0.01));
    if (at <= 0) go();
    else void ctx.suspend((Math.round((at * SR) / 128) * 128) / SR).then(() => { go(); void ctx.resume(); });
  }
  const buf = await ctx.startRendering();
  // 16-bit PCM WAV
  const n = buf.length, L = buf.getChannelData(0), R = buf.getChannelData(1);
  const out = new DataView(new ArrayBuffer(44 + n * 4));
  const str = (o: number, s: string): void => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); out.setUint32(4, 36 + n * 4, true); str(8, 'WAVE'); str(12, 'fmt ');
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 2, true); out.setUint32(24, SR, true);
  out.setUint32(28, SR * 4, true); out.setUint16(32, 4, true); out.setUint16(34, 16, true); str(36, 'data'); out.setUint32(40, n * 4, true);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const l = Math.max(-1, Math.min(1, L[i])), r = Math.max(-1, Math.min(1, R[i]));
    peak = Math.max(peak, Math.abs(l), Math.abs(r));
    out.setInt16(44 + i * 4, l * 32767, true); out.setInt16(46 + i * 4, r * 32767, true);
  }
  await fetch(post, { method: 'POST', body: new Blob([out.buffer]) });
  return JSON.stringify({ seconds: len, peakDb: Math.round(200 * Math.log10(peak + 1e-9)) / 10, missing });
}

(window as unknown as { renderEdit: typeof renderEdit }).renderEdit = renderEdit;
