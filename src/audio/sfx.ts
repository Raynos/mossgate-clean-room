// The sfx table (id -> recipe) and the looped-sound recipes.
import { noiseBuffer } from './bake';
import { melee, movement, ranged, type Recipe } from './sfx-action';
import { creatures, ui } from './sfx-creature';
import { fire, world } from './sfx-world';
import type { Voice } from './synth';
import {
  crackleTexture, gallopTexture, raftTexture, rainTexture, riverTexture, waterwheelTexture,
} from './textures';

export type { Recipe };

export const RECIPES = { ...movement, ...melee, ...ranged, ...fire, ...world, ...creatures, ...ui };
export type Sfx = keyof typeof RECIPES;
export const SFX_IDS = Object.keys(RECIPES) as Sfx[];

export const UI_SFX: ReadonlySet<string> = new Set(Object.keys(ui));

// ---------------------------------------------------------------- loops
// A loop recipe builds a persistent graph on a voice and returns a control
// for live pitch changes. The engine owns volume and position.
export interface LoopCtl {
  pitch(p: number, at: number): void;
}
export type LoopRecipe = (v: Voice) => LoopCtl;

function bufLoop(v: Voice, buffer: AudioBuffer, level: number): AudioBufferSourceNode {
  const s = v.buf(buffer, v.t, 1, true);
  const g = v.gain(level);
  s.connect(g);
  v.out(g);
  return s;
}

function rateCtl(src: AudioBufferSourceNode, lo: number, hi: number): LoopCtl {
  return {
    pitch(p, at) {
      src.playbackRate.setTargetAtTime(Math.max(lo, Math.min(hi, p)), at, 0.08);
    },
  };
}

function rumble(v: Voice, hz: number, level: number): BiquadFilterNode {
  const n = v.noise('brown');
  const lp = v.filter('lowpass', hz, 0.7);
  const g = v.gain(level);
  v.out(v.chain(n, lp, g));
  return lp;
}

export const LOOPS = {
  fire: (v) => {
    const s = bufLoop(v, crackleTexture(v.ctx), 0.7);
    rumble(v, 320, 0.25);
    return rateCtl(s, 0.5, 2);
  },
  wind_glide: (v) => {
    const n = v.noise('pink');
    const bp = v.filter('bandpass', 600, 1.1);
    const g = v.gain(0.45);
    v.out(v.chain(n, bp, g));
    const w = v.noise('white');
    const hp = v.filter('bandpass', 2600, 4);
    const wg = v.gain(0.05);
    v.out(v.chain(w, hp, wg));
    return {
      pitch(p, at) {
        const s = Math.max(0.2, Math.min(3, p));
        bp.frequency.setTargetAtTime(300 + 520 * s, at, 0.15);
        hp.frequency.setTargetAtTime(1600 + 1500 * s, at, 0.15);
        wg.gain.setTargetAtTime(0.02 + 0.05 * s, at, 0.2);
        g.gain.setTargetAtTime(0.25 + 0.15 * s, at, 0.2);
      },
    };
  },
  boar_gallop: (v) => rateCtl(bufLoop(v, gallopTexture(v.ctx), 0.8), 0.6, 1.8),
  river: (v) => {
    const s = bufLoop(v, riverTexture(v.ctx), 0.6);
    rumble(v, 400, 0.2);
    return rateCtl(s, 0.7, 1.4);
  },
  waterwheel: (v) => rateCtl(bufLoop(v, waterwheelTexture(v.ctx), 0.75), 0.5, 1.6),
  rain_leaf: (v) => rateCtl(bufLoop(v, rainTexture(v.ctx), 0.6), 0.8, 1.25),
  updraft: (v) => {
    const lp = rumble(v, 260, 0.45);
    v.lfo('sine', 0.23, 120, lp.frequency);
    const n = v.noise('pink');
    const bp = v.filter('bandpass', 1100, 3);
    const g = v.gain(0.12);
    v.out(v.chain(n, bp, g));
    v.lfo('sine', 0.31, 300, bp.frequency);
    return {
      pitch(p, at) {
        lp.frequency.setTargetAtTime(200 * Math.max(0.5, Math.min(2, p)), at, 0.3);
      },
    };
  },
  raft: (v) => rateCtl(bufLoop(v, raftTexture(v.ctx), 0.7), 0.6, 1.6),
} satisfies Record<string, LoopRecipe>;

export type LoopId = keyof typeof LOOPS;
export const LOOP_IDS = Object.keys(LOOPS) as LoopId[];

// keep the noise cache warm for loops created mid-frame
export function warmLoops(ctx: BaseAudioContext): void {
  noiseBuffer(ctx, 'pink');
  noiseBuffer(ctx, 'brown');
  noiseBuffer(ctx, 'white');
}
