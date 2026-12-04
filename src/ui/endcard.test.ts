import { describe, expect, it } from 'vitest';
import { FIRES } from '../data/roster';
import { newSave } from '../sim/state';
import { endCardStats, playedFor } from './endcard';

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
    expect(Object.keys(FIRES).length).toBe(55);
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
