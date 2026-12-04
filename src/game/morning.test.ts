import { describe, expect, it } from 'vitest';
import { isDay, MORNING_SECS, MORNING_TOD, morningTod } from './morning';

describe('the ending brings the morning (problem 58)', () => {
  it('a night ending is morning by the end of the walk, and day from there on', () => {
    for (const night of [0.85, 0.95, 0.02, 0.15, 0.22]) {
      expect(isDay(night)).toBe(false);
      expect(morningTod(night, MORNING_SECS)).toBeCloseTo(MORNING_TOD, 6);
      expect(morningTod(night, MORNING_SECS * 10)).toBeCloseTo(MORNING_TOD, 6);
      expect(isDay(morningTod(night, MORNING_SECS))).toBe(true);
    }
  });

  it('is not snapped: it starts at the hour it was and moves a little each frame', () => {
    const from = 0.9;
    expect(morningTod(from, 0)).toBeCloseTo(from, 6);
    let last = from, most = 0;
    for (let t = 1 / 60; t <= MORNING_SECS; t += 1 / 60) {
      const now = morningTod(from, t);
      let step = now - last;
      step -= Math.round(step);
      // from the night the clock only goes forward, through dawn
      expect(step).toBeGreaterThanOrEqual(-1e-9);
      most = Math.max(most, step);
      last = now;
    }
    expect(MORNING_SECS).toBeGreaterThanOrEqual(3);
    // no frame jumps more than about an hour of the dial
    expect(most).toBeLessThan(1 / 24);
  });

  it('from the evening it runs on through the night, not back through the afternoon', () => {
    const mid = morningTod(0.8, MORNING_SECS / 2);
    expect(mid > 0.8 || mid < MORNING_TOD).toBe(true);
  });

  it('from the day it takes the short way through daylight', () => {
    for (let t = 0; t <= MORNING_SECS; t += 0.25) expect(isDay(morningTod(0.5, t))).toBe(true);
    expect(morningTod(0.5, MORNING_SECS)).toBeCloseTo(MORNING_TOD, 6);
  });
});
