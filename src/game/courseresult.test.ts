import { describe, expect, it } from 'vitest';
import { AIM_TIP, isNewBest, resultLine } from './courseresult';

describe('a course result (CRITIC-R1 D08)', () => {
  it('a first run is a result, not a personal best; a beaten record is', () => {
    expect(isNewBest(0, null, true)).toBe(false);
    expect(isNewBest(300, null, true)).toBe(false);
    expect(isNewBest(42, null, false)).toBe(false);
    expect(isNewBest(300, 250, true)).toBe(true);
    expect(isNewBest(0, 0, true)).toBe(false);
    expect(isNewBest(40, 42, false)).toBe(true);
  });

  it('an archery run with no hits gets one aiming line and the first medal target, not the zero again', () => {
    const line = resultLine({ archery: true, result: 0, medal: null, gain: '', toNext: '250 points to bronze' });
    expect(line).toBe(`${AIM_TIP} · 250 points to bronze`);
    expect(line).not.toMatch(/\b0\b/);
    expect(resultLine({ archery: true, result: 150, medal: null, gain: '', toNext: '100 points to bronze' })).toBe('No medal yet · 100 points to bronze');
    expect(resultLine({ archery: false, result: 0, medal: 'Gold', gain: '', toNext: '' })).toBe('Gold medal');
  });
});
