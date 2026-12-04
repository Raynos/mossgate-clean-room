// Each country has its own light (BORROW-R1 borrow 4).
import { describe, expect, it } from 'vitest';
import { zoneAt } from '../world/layout';
import { COUNTRY_AIR, airAt, plainAir } from './air';

describe('the air of each country', () => {
  it('is the plain day in the yard', () => {
    const a = airAt(0, 0, plainAir());
    expect(a.sun).toEqual([1, 1, 1]);
    expect(a.haze).toBe(1);
  });

  it('is its own in the heart of every surface country, and no two are alike', () => {
    const hearts: [string, number, number][] = [['meadow', 60, 100], ['thicket', -200, 5], ['bog', 170, 210], ['quarry', 150, -134], ['ridge', -118, -182], ['downs', -186, 188]];
    const seen: number[][] = [];
    for (const [id, x, z] of hearts) {
      expect(zoneAt(x, z)).toBe(id);
      const a = airAt(x, z, plainAir()), want = COUNTRY_AIR[id];
      // most of the way to that country's own air
      expect(Math.abs(a.haze - want.haze)).toBeLessThan(Math.abs(1 - want.haze) * 0.5 + 0.02);
      const key = [...a.sun, ...a.sky, ...a.fog, a.haze];
      for (const other of seen) expect(Math.max(...key.map((v, i) => Math.abs(v - other[i])))).toBeGreaterThan(0.06);
      seen.push(key);
    }
  });

  it('on the ridge the shadows are bluer and the view longer than on the meadow', () => {
    const r = airAt(-118, -182, plainAir()), m = airAt(60, 100, plainAir());
    expect(r.sky[2] / r.sky[0]).toBeGreaterThan((m.sky[2] / m.sky[0]) * 1.25);
    expect(r.haze).toBeLessThan(m.haze * 0.75);
  });

  it('changes over a walk, never at a line', () => {
    let prev = airAt(0, 0, plainAir()), most = 0;
    // out of the yard, up the north road and along the ridge trail
    for (let s = 1; s <= 400; s++) {
      const x = s < 200 ? 8 * (s / 200) : 8 - (s - 200) * 0.9, z = s < 200 ? -s : -200 + (s - 200) * 0.05;
      const a = airAt(x, z, plainAir());
      most = Math.max(most, Math.abs(a.haze - prev.haze), ...a.sky.map((v, i) => Math.abs(v - prev.sky[i])));
      prev = a;
    }
    expect(most).toBeLessThan(0.03);
  });
});
