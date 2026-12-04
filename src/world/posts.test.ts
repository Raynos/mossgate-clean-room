// A fingerpost with levels at every fork (BORROW-R1 borrow 4).
import { describe, expect, it } from 'vitest';
import { ZONES } from '../data/roster';
import { ROADS, roadDist } from './layout';
import { POSTS, armLevels, roadForks } from './posts';

describe('fingerposts', () => {
  const forks = roadForks();

  it('finds the forks of the roads: the yard and every place three legs meet', () => {
    expect(forks[0]).toEqual([0, 7]);
    // the east road and the quarry road; the south road, the lane and the downs track
    for (const [x, z] of [[84, 8], [10, 84], [16, -128], [-128, 18], [128, 4], [81, 116], [113, -81]]) {
      expect(forks.some((f) => Math.hypot(f[0] - x, f[1] - z) < 4), `fork at ${x},${z}`).toBe(true);
    }
    // a road that only bends, or ends in the open, is no fork
    expect(roadForks([{ pts: [[100, 100], [140, 100], [140, 140]] }, { pts: [[140, 140], [180, 150]] }])).toEqual([]);
    expect(roadForks([{ pts: [[100, 100], [140, 100], [180, 100]] }, { pts: [[140, 100], [140, 150]] }])).toEqual([[140, 100]]);
  });

  it('stands a post at every fork', () => {
    forks.forEach((f, i) => {
      const near = POSTS.filter((p) => Math.hypot(p.x - f[0], p.z - f[1]) < (i === 0 ? 30 : 12));
      expect(near.length, `a post at the fork ${f[0]},${f[1]}`).toBeGreaterThan(0);
      // with an arm for each leg that leaves it
      expect(near[0].arms.length).toBeGreaterThanOrEqual(3);
    });
  });

  it('stands each post beside a road, not in one', () => {
    for (const p of POSTS) {
      let w = 0, d = 1e9;
      for (const R of ROADS) {
        for (let q = 0; q < R.pts.length - 1; q++) {
          const a = R.pts[q], b = R.pts[q + 1], ex = b[0] - a[0], ez = b[1] - a[1];
          const t = Math.max(0, Math.min(1, ((p.x - a[0]) * ex + (p.z - a[1]) * ez) / (ex * ex + ez * ez)));
          const dd = Math.hypot(a[0] + ex * t - p.x, a[1] + ez * t - p.z);
          if (dd < d) { d = dd; w = R.w; }
        }
      }
      if (p.id !== 'yard') expect(d, `${p.id} is beside a road`).toBeLessThan(12);
      expect(d, `${p.id} is off the road it is nearest`).toBeGreaterThan(w + 0.4);
      expect(roadDist(p.x, p.z), `${p.id} is off every road`).toBeGreaterThan(0.4);
    }
  });

  it('names a surface country and its levels on every arm, and no two arms of a post lie on one another', () => {
    const ids = new Set<string>();
    for (const p of POSTS) {
      expect(ids.has(p.id)).toBe(false);
      ids.add(p.id);
      p.arms.forEach((a, i) => {
        expect(ZONES[a.zone].layer).toBe('over');
        expect(Math.hypot(a.dx, a.dz)).toBeCloseTo(1, 6);
        expect(a.to.length).toBeGreaterThan(3);
        expect(a.to.length, `${p.id}: "${a.to}" fits a phone's plate`).toBeLessThanOrEqual(30);
        const says = armLevels(a);
        if (ZONES[a.zone].band) expect(says).toMatch(/evels \d+ to \d+$/); else expect(says).toMatch(/ safe place$/);
        for (let k = 0; k < i; k++) {
          const b = p.arms[k], ang = Math.acos(Math.max(-1, Math.min(1, a.dx * b.dx + a.dz * b.dz)));
          expect(ang, `${p.id}: arms ${k} and ${i}`).toBeGreaterThan(0.4);
        }
      });
    }
  });
});
