import { describe, expect, it } from 'vitest';
import { FIRES } from '../data/roster';
import { newSave } from '../sim/state';
import { END_CARD, END_CARD_HOLD_MS, afterCard, endCardCloses, endCardStats, playedFor } from './endcard';
import { afterScene } from './win-dialogue';

describe('the zone-complete card', () => {
  it('reads time played like a person would say it', () => {
    expect(playedFor(45)).toBe('45 s');
    expect(playedFor(38 * 60 + 5)).toBe('38 min');
    expect(playedFor(2 * 3600 + 14 * 60)).toBe('2 h 14 min');
  });

  it('sums the run up from the save: level, fires of all, medals, bounties, secrets', () => {
    const s = newSave();
    s.level = 20;
    s.playTime = 3 * 3600 + 60;
    s.firesEverLit = ['hollow_pond', 'hollow_gate', 'cold_hearth'];
    s.courses = { archery: { best: 812, medal: 3, runs: 4 }, millrace: { best: 47.25, medal: 2, runs: 2 }, boarrun: { best: 130, medal: 0, runs: 1 } };
    s.bountiesClaimed = ['burrback'];
    s.chests = ['c1', 'c2'];
    s.collectibles.dewdrop = ['d1'];
    const st = endCardStats(s, 40);
    const row = (l: string): string => st.rows.find((r) => r.label === l)!.value;
    expect(st.zone).toBe('Mossgate Hollow');
    expect(row('Time played')).toBe('3 h 1 min');
    expect(row('Level')).toBe('20');
    expect(row('Fires lit')).toBe(`3 / ${Object.keys(FIRES).length}`);
    expect(Object.keys(FIRES).length).toBe(56);
    expect(row('Course medals')).toMatch(/^2 \/ \d+$/);
    expect(row('Bounties claimed')).toMatch(/^1 \/ \d+$/);
    expect(row('Secrets found')).toBe('3 / 99');
    const c = (n: string) => st.courses.find((x) => x.name.includes(n))!;
    expect(c('Archery')).toMatchObject({ medal: 'Gold', best: '812 pts' });
    expect(c('Millrace')).toMatchObject({ medal: 'Silver', best: '47.3 s' });
    expect(c('Boar Run')).toMatchObject({ medal: 'No medal' });
    expect(c('Drift')).toMatchObject({ medal: 'Not run', best: '' });
  });
});

describe('putting the zone-complete card away (problem 59)', () => {
  it('the press that read the last line cannot close it: nothing closes it in its first second', () => {
    expect(END_CARD_HOLD_MS).toBeGreaterThanOrEqual(1000);
    for (const k of ['Enter', ' ', 'Escape', null]) {
      expect(endCardCloses(0, k)).toBe(false);
      expect(endCardCloses(16, k)).toBe(false);
      expect(endCardCloses(999, k)).toBe(false);
      expect(endCardCloses(1000, k)).toBe(true);
    }
  });

  it('a held key repeating is not a press, nor are other keys', () => {
    expect(endCardCloses(5000, 'Enter', true)).toBe(false);
    expect(endCardCloses(5000, ' ', true)).toBe(false);
    expect(endCardCloses(5000, 'e')).toBe(false);
    expect(endCardCloses(5000, 'w')).toBe(false);
    expect(endCardCloses(5000, 'Enter', false)).toBe(true);
  });

  it('the epilogue closes the talk box: no greeting types behind the card', () => {
    // the epilogue plays inside Wren's hand-in, so someone is being talked to
    expect(afterScene({ ends: true, queued: false, npc: true, busy: false })).toBe('close');
    expect(afterScene({ ends: true, queued: true, npc: true, busy: false })).toBe('close');
    // any other scene goes back to the talk as before
    expect(afterScene({ ends: false, queued: false, npc: true, busy: false })).toBe('greet');
    expect(afterScene({ ends: false, queued: true, npc: true, busy: true })).toBe('next');
    expect(afterScene({ ends: false, queued: true, npc: false, busy: true })).toBe('close');
    expect(afterScene({ ends: false, queued: false, npc: false, busy: false })).toBe('close');
  });
});

describe('what the zone-complete card leaves behind', () => {
  it('a game that runs and a hero who can move, whatever was blocked when the card came up', () => {
    // the card came up over Wren's talk (input blocked); the talk closed under it. Putting back the old block
    // left the hero frozen with no window on the screen
    expect(afterCard(false)).toEqual({ paused: false, blocked: false, hidden: false });
    // the talk box still up under the card keeps the input it owns (and the windows keep the HUD hidden under it)
    expect(afterCard(true)).toEqual({ paused: false, blocked: true, hidden: false });
  });

  it('is down until shown, so the windows open as ever', () => {
    expect(END_CARD.up).toBe(false);
  });
});
