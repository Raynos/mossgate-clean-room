import { describe, expect, it } from 'vitest';
import { SCENE_BEAT, SkipGate, sceneLetsGo } from './skipgate';

describe('walking out of a scene', () => {
  it('waits for the beat, then a fresh walk ends it', () => {
    const g = new SkipGate();
    expect(g.update(0.5, false)).toBe(false);
    // pressed early and held: ends as the beat is reached, not before
    let t = 0.5, out = false;
    while (!out && t < 10) { out = g.update(0.1, true); t += 0.1; }
    expect(out).toBe(true);
    expect(t).toBeGreaterThanOrEqual(SCENE_BEAT - 1e-6);
    expect(t).toBeLessThan(SCENE_BEAT + 0.2);
  });

  it('a walk already under way when the scene began does not end it', () => {
    const g = new SkipGate();
    for (let i = 0; i < 100; i++) expect(g.update(0.1, true)).toBe(false);
    expect(g.update(0.1, false)).toBe(false);
    expect(g.update(0.1, true)).toBe(true);
  });

  it('in the talk box: walking after the beat ends a scene the world played', () => {
    expect(sceneLetsGo(1, true)).toBe(false);
    expect(sceneLetsGo(SCENE_BEAT, true)).toBe(true);
    expect(sceneLetsGo(30, false)).toBe(false);
  });
});
