import { describe, expect, it } from 'vitest';
import { lessonFromHit, lessonFromOpen, lessonFromWindup } from './lessons';

const hit = { strength: 'block' as const, onFire: false, ranged: false, exposed: false };

describe('lessons: each answer is named the moment it first matters', () => {
  it('a hard hide turning a light blow asks for a heavy', () => {
    expect(lessonFromHit('bogtoad', hit)).toBe('hide');
    expect(lessonFromHit('cobble', hit)).toBe('hide');
    expect(lessonFromHit('bogtoad', { ...hit, strength: 'light' })).toBe(null);
    expect(lessonFromHit('bogtoad', { ...hit, exposed: true })).toBe(null);
    expect(lessonFromHit('mossling', hit)).toBe(null);
  });
  it('mist shrugging off an unlit blow asks for a flame', () => {
    expect(lessonFromHit('wisp', { ...hit, strength: 'light' })).toBe('mist');
    expect(lessonFromHit('wisp', { ...hit, strength: 'light', onFire: true })).toBe(null);
  });
  it('a bogle teaches its riposte as it starts it, not as a hide', () => {
    expect(lessonFromHit('bogle', hit)).toBe(null);
    expect(lessonFromWindup('bogle', 'riposte')).toBe('riposte');
    expect(lessonFromWindup('bogle', 'slash')).toBe(null);
    expect(lessonFromWindup('mossling', 'nip')).toBe(null);
  });
  it('a foe open near the hero after its missed blow', () => {
    expect(lessonFromOpen(true, true, 3)).toBe('open');
    expect(lessonFromOpen(true, true, 12)).toBe(null);
    expect(lessonFromOpen(false, true, 3)).toBe(null);
  });
});
