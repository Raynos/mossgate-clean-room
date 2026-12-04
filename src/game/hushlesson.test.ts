import { describe, expect, it } from 'vitest';
import { HUSH_AGAIN_AFTER, HUSH_LINE, HushLessonRule } from './hushlesson';

describe('Old Hush teaches the hearth light (problem 57)', () => {
  it('says to fight in the hearth light, in plain words', () => {
    expect(HUSH_LINE).toMatch(/hearth/i);
    expect(HUSH_LINE).toMatch(/light/i);
    expect(HUSH_LINE).toMatch(/cloaked/i);
    expect(HUSH_LINE).not.toMatch(/[—–]/);
  });

  it('speaks when the fight starts, then once on the first cloaked blow after the line has gone', () => {
    const r = new HushLessonRule();
    expect(r.hit(1, true)).toBe(false); // no fight yet
    expect(r.start(10)).toBe(true);
    expect(r.hit(11, true)).toBe(false); // the first line is still up
    expect(r.hit(10 + HUSH_AGAIN_AFTER + 1, false)).toBe(false); // a bare blow teaches nothing
    expect(r.hit(10 + HUSH_AGAIN_AFTER + 2, true)).toBe(true);
    expect(r.hit(10 + HUSH_AGAIN_AFTER + 3, true)).toBe(false); // once a fight
  });

  it('a new fight (after a death or a walk away) teaches again', () => {
    const r = new HushLessonRule();
    r.start(0);
    expect(r.hit(20, true)).toBe(true);
    r.end();
    expect(r.hit(25, true)).toBe(false);
    expect(r.start(100)).toBe(true);
    expect(r.hit(120, true)).toBe(true);
  });
});
