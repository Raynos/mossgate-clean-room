import { describe, expect, it } from 'vitest';
import { RAID, RaidWatch, type RaidView } from './raidwatch';

// PLAYTHROUGH-R1 problem 53: the Snuffer Raid started as the hero came home
// after the ending and put the Hollow's fires out. happenings.ts runs these.
const at = (dist: number, o: Partial<RaidView> = {}): RaidView => ({ dist, free: true, gateLit: true, alive: true, ...o });
const run = (w: RaidWatch, secs: number, v: RaidView, step = 0.1): void => { for (let t = 0; t < secs; t += step) w.tick(step, v); };

describe('the Snuffer Raid', () => {
  it('starts only with the hero in or near the Hollow, free to answer it, the Gate Brazier lit', () => {
    const w = new RaidWatch();
    expect(w.mayStart(at(10))).toBe(true);
    expect(w.mayStart(at(RAID.near))).toBe(true);
    expect(w.mayStart(at(RAID.near + 1))).toBe(false);
    expect(w.mayStart(at(10, { free: false }))).toBe(false); // a talk, a window, a scene, the card
    expect(w.mayStart(at(10, { gateLit: false }))).toBe(false);
    expect(w.mayStart(at(10, { alive: false }))).toBe(false);
  });

  it('never in the five minutes of play after the zone-complete card', () => {
    const w = new RaidWatch();
    w.ended();
    // the epilogue's talk and the card itself (not free) do not count toward the five minutes
    run(w, 600, at(5, { free: false }));
    expect(w.mayStart(at(5))).toBe(false);
    run(w, RAID.endHold - 1, at(5));
    expect(w.mayStart(at(5))).toBe(false);
    run(w, 1.5, at(5));
    expect(w.mayStart(at(5))).toBe(true);
    expect(RAID.endHold).toBeGreaterThanOrEqual(300);
  });

  it('a hero who answers it, close by, is never taken for gone', () => {
    const w = new RaidWatch();
    w.begin();
    let gone = false;
    for (let t = 0; t < 300; t += 0.1) gone ||= w.unanswered(0.1, at(8 + 30 * Math.abs(Math.sin(t))));
    expect(gone).toBe(false);
  });

  it('one nobody answers ends, and Wren relights every fire its snuffers put out', () => {
    const w = new RaidWatch();
    w.begin();
    w.snuff('hollow_gate');
    w.snuff('hollow_pond');
    // the hero steps out past the edge and back: still answering
    let t = 0;
    for (; t < RAID.awayFor - 1; t += 0.1) expect(w.unanswered(0.1, at(RAID.away + 10))).toBe(false);
    expect(w.unanswered(0.1, at(10))).toBe(false);
    // and walks off for good
    let gone = false;
    for (t = 0; t < RAID.awayFor + 0.2 && !gone; t += 0.1) gone = w.unanswered(0.1, at(RAID.away + 10));
    expect(gone).toBe(true);
    expect(w.relight().sort()).toEqual(['hollow_gate', 'hollow_pond']);
    expect(w.relight()).toEqual([]);
  });

  it('a hero who falls has not answered it either', () => {
    const w = new RaidWatch();
    w.begin();
    w.snuff('hollow_gate');
    expect(w.unanswered(0.1, at(5, { alive: false }))).toBe(true);
    expect(w.relight()).toEqual(['hollow_gate']);
  });

  it('each raid starts with nothing to relight', () => {
    const w = new RaidWatch();
    w.snuff('hollow_gate');
    w.begin();
    expect(w.relight()).toEqual([]);
  });
});
