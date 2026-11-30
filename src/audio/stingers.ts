// Short composed motifs, mostly in D, played on the score's instruments.
// Each returns its length in seconds so the engine can duck the music.
import { shimmerBuffer, swirlBuffer } from './bake';
import { bass, bellNote, drum, flute, harp, horn, pad, type Out } from './instruments';
import { Voice } from './synth';

export type StingerId =
  | 'level_up' | 'quest_complete' | 'quest_accept' | 'discover' | 'beacon' | 'morning_breaks' | 'mistfall'
  | 'boss_intro' | 'victory' | 'death' | 'medal_bronze' | 'medal_silver' | 'medal_gold' | 'pb';

export const STINGER_IDS: readonly StingerId[] = [
  'level_up', 'quest_complete', 'quest_accept', 'discover', 'beacon', 'morning_breaks', 'mistfall',
  'boss_intro', 'victory', 'death', 'medal_bronze', 'medal_silver', 'medal_gold', 'pb',
];

// [midi, start beat, length beats]
type Line = readonly (readonly [number, number, number])[];

function tune(o: Out, t: number, beat: number, line: Line, vel: number, opts: { breath?: number } = {}): void {
  for (const [m, b, len] of line) flute(o, m, t + b * beat, len * beat * 0.95, vel, opts);
}
function arp(o: Out, t: number, notes: readonly number[], gap: number, vel: number, bright = 0.6): void {
  for (let i = 0; i < notes.length; i++) harp(o, notes[i], t + i * gap, vel * (1 - i * 0.03), { bright, pan: (i / notes.length - 0.5) * 0.6, wet: 'high' });
}
function sparkle(o: Out, t: number, gain: number, rate = 1, swirl = false): void {
  const v = new Voice(o.ctx, o.dest, { at: t, pitch: rate, gain, pan: null, wet: o.wet });
  if (o.track) o.track(v);
  v.out(v.buf(swirl ? swirlBuffer(o.ctx) : shimmerBuffer(o.ctx), t));
  v.wet('high');
  v.finish();
}

const D_PENT_UP = [50, 52, 54, 57, 59, 62, 64, 66, 69, 71, 74, 76, 78, 81];

export function playStinger(o: Out, id: StingerId, t: number): number {
  switch (id) {
    case 'level_up': {
      arp(o, t, [62, 66, 69, 74, 78], 0.07, 0.3, 0.8);
      bellNote(o, 86, t + 0.38, 0.2);
      tune(o, t + 0.35, 0.3, [[81, 0, 1], [86, 1, 4]], 0.2);
      pad(o, [62, 66, 69, 74], t, 1.8, 0.1, 1800, 0.3);
      sparkle(o, t + 0.4, 0.3, 1.26);
      return 2.6;
    }
    case 'quest_complete': {
      const b = 0.28;
      tune(o, t, b, [[69, 0, 1], [71, 1, 1], [74, 2, 2], [76, 4, 1], [78, 5, 1], [74, 6, 4]], 0.19);
      harp(o, 50, t, 0.3);
      harp(o, 57, t + b * 2, 0.22);
      harp(o, 55, t + b * 4, 0.24);
      harp(o, 62, t + b * 6, 0.28);
      pad(o, [62, 66, 69], t + b * 6, 1.6, 0.1, 1600, 0.2);
      sparkle(o, t + b * 6, 0.25);
      return 3.3;
    }
    case 'quest_accept': {
      bellNote(o, 74, t, 0.2);
      bellNote(o, 79, t + 0.16, 0.18);
      harp(o, 55, t, 0.22);
      return 1.2;
    }
    case 'discover': {
      // lydian lift: a G chord with a raised fourth floating above
      pad(o, [55, 62, 66, 73], t, 2.4, 0.12, 2000, 0.6);
      bellNote(o, 79, t + 0.2, 0.14, -0.3);
      bellNote(o, 83, t + 0.45, 0.13, 0.3);
      bellNote(o, 85, t + 0.7, 0.12, -0.1);
      bellNote(o, 90, t + 1.0, 0.1, 0.2);
      sparkle(o, t + 0.3, 0.22, 0.9);
      return 3.4;
    }
    case 'beacon': {
      horn(o, [50, 57, 62], t, 2.6, 0.22);
      const b = 0.3;
      tune(o, t + 0.4, b, [[74, 0, 1], [81, 1, 1.5], [78, 2.5, 0.5], [81, 3, 1], [86, 4, 5]], 0.2);
      drum(o, 'low', t, 0.5);
      drum(o, 'low', t + 0.4 + b * 4, 0.45);
      sparkle(o, t + 0.4 + b * 4, 0.35);
      return 3.8;
    }
    case 'morning_breaks': {
      // The big tune. I - IV/I - vi - V - I, a harp sweep up the hills,
      // the flute singing over the top, a long glowing D at the summit.
      const b = 0.42;
      const bar = b * 4;
      arp(o, t, D_PENT_UP, 0.075, 0.22, 0.7);
      pad(o, [50, 57, 62, 66], t, bar + 0.2, 0.14, 1400, 1.0);
      pad(o, [55, 62, 67, 71], t + bar, bar + 0.2, 0.15, 1700, 0.6);
      pad(o, [47, 59, 62, 66], t + bar * 2, bar * 0.5 + 0.1, 0.15, 1800, 0.4);
      pad(o, [45, 57, 61, 64], t + bar * 2.5, bar * 0.5 + 0.2, 0.15, 1900, 0.4);
      pad(o, [50, 62, 66, 69], t + bar * 3, bar * 1.6, 0.17, 2400, 0.6);
      tune(o, t + b * 1, b, [
        [69, 0, 1], [74, 1, 1], [76, 2, 1], [78, 3, 2], [76, 5, 0.5], [74, 5.5, 0.5], [71, 6, 1],
        [74, 7, 1], [78, 8, 1], [81, 9, 2], [83, 11, 0.5], [81, 11.5, 0.5],
        [78, 12, 0.5], [81, 12.5, 0.5], [86, 13, 6],
      ], 0.21, { breath: 0.8 });
      bass(o, 38, t, bar, 0.18);
      bass(o, 43, t + bar, bar, 0.18);
      bass(o, 47, t + bar * 2, bar * 0.5, 0.16);
      bass(o, 45, t + bar * 2.5, bar * 0.5, 0.16);
      bass(o, 38, t + bar * 3, bar * 1.5, 0.2);
      horn(o, [50, 57, 62], t + bar * 3 - 0.3, bar * 1.4, 0.16);
      drum(o, 'low', t + b * 14, 0.5);
      arp(o, t + b * 14, [74, 78, 81, 86, 90], 0.08, 0.16, 0.9);
      sparkle(o, t + b * 14, 0.35, 1);
      sparkle(o, t + b * 14.6, 0.3, 1.5, true);
      return 8.4;
    }
    case 'mistfall': {
      pad(o, [38, 45, 53], t, 3.8, 0.16, 500, 1.2);
      tune(o, t + 0.5, 0.45, [[69, 0, 1.5], [67, 1.5, 0.5], [65, 2, 1], [63, 3, 1], [62, 4, 4]], 0.15, { breath: 2.5 });
      bellNote(o, 50, t + 0.1, 0.18);
      bellNote(o, 51, t + 2.3, 0.12);
      return 4.4;
    }
    case 'boss_intro': {
      drum(o, 'low', t, 0.55);
      drum(o, 'low', t + 0.6, 0.55);
      drum(o, 'low', t + 1.0, 0.6);
      drum(o, 'low', t + 1.25, 0.6);
      drum(o, 'dum', t + 1.45, 0.5);
      horn(o, [38, 45, 51], t + 0.2, 2.4, 0.26);
      bass(o, 26, t + 1.5, 1.4, 0.3);
      harp(o, 50, t + 1.5, 0.3, { bright: 0.9 });
      harp(o, 51, t + 1.75, 0.3, { bright: 0.9 });
      return 3.2;
    }
    case 'victory': {
      const b = 0.22;
      drum(o, 'dum', t, 0.45);
      drum(o, 'tek', t + b, 0.3);
      drum(o, 'dum', t + b * 2, 0.45);
      tune(o, t, b, [[74, 0, 1], [78, 1, 1], [81, 2, 1], [86, 3, 2], [83, 5, 1], [86, 6, 5]], 0.21);
      arp(o, t + b * 6, [62, 66, 69, 74, 78, 81], 0.06, 0.22, 0.8);
      pad(o, [50, 62, 66, 69], t + b * 6, 1.8, 0.15, 2000, 0.2);
      sparkle(o, t + b * 6, 0.3);
      return 3.4;
    }
    case 'death': {
      harp(o, 69, t, 0.22, { bright: 0.3, wet: 'high' });
      harp(o, 65, t + 0.45, 0.2, { bright: 0.3, wet: 'high' });
      harp(o, 62, t + 0.9, 0.22, { bright: 0.3, wet: 'high' });
      pad(o, [50, 57, 65], t + 0.2, 2.4, 0.1, 700, 1.2);
      bellNote(o, 74, t + 1.6, 0.08);
      return 3.6;
    }
    case 'medal_bronze': {
      bellNote(o, 74, t, 0.18);
      bellNote(o, 81, t + 0.18, 0.18);
      return 1.6;
    }
    case 'medal_silver': {
      bellNote(o, 74, t, 0.18);
      bellNote(o, 78, t + 0.15, 0.17);
      bellNote(o, 81, t + 0.3, 0.18);
      sparkle(o, t + 0.3, 0.2);
      return 2;
    }
    case 'medal_gold': {
      arp(o, t, [62, 66, 69, 74], 0.05, 0.2, 0.8);
      bellNote(o, 74, t + 0.1, 0.18);
      bellNote(o, 78, t + 0.24, 0.18);
      bellNote(o, 81, t + 0.38, 0.18);
      bellNote(o, 86, t + 0.52, 0.2);
      pad(o, [62, 66, 69, 74], t + 0.5, 1.4, 0.1, 2200, 0.2);
      sparkle(o, t + 0.5, 0.3, 1.26);
      return 2.6;
    }
    case 'pb': {
      bellNote(o, 81, t, 0.15);
      bellNote(o, 81, t + 0.12, 0.13);
      bellNote(o, 86, t + 0.24, 0.17);
      harp(o, 74, t + 0.24, 0.2, { bright: 0.8 });
      return 1.4;
    }
  }
}
