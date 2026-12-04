// Every road's steepest pitch. Down the centre line and both edges (half a metre in from the painted edge, as the snag
// audit walks them) of every road and bench in ROADS, the land is sampled every 1.5 m (about one cell of its grid),
// and no step between samples may pitch steeper than the hero can walk up (56 degrees, physics.ts). The snag audit
// (snags.test.ts) walks the same lines with the game's own movement; this one gives each road's worst pitch and where,
// so a road that grows a wall is named outright. Print the table with ROADPITCH=1.
import { describe, expect, it } from 'vitest';
import { Heights } from '../world/heights';
import { ROADS } from '../world/layout';

const STEP = 1.5, MAX = 56;

describe('road pitch', () => {
  it('no road, down its centre or along either edge, pitches past what the hero can walk', () => {
    const H = new Heights();
    H.bakeSurface();
    const rows: string[] = [], bad: string[] = [];
    ROADS.forEach((r, ri) => {
      let worst = 0, at = '';
      for (const [side, off] of [['centre', 0], ['left', -(r.w - 0.5)], ['right', r.w - 0.5]] as const) {
        for (let i = 0; i < r.pts.length - 1; i++) {
          const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
          let prev = NaN;
          for (let s = 0; s <= L; s += STEP) {
            const x = ax + ux * s - uz * off, z = az + uz * s + ux * off, y = H.h(x, z);
            const p = (Math.atan(Math.abs(y - prev) / STEP) * 180) / Math.PI;
            if (p > worst) { worst = p; at = `${x.toFixed(1)},${z.toFixed(1)} (${side})`; }
            prev = y;
          }
        }
      }
      rows.push(`road ${ri} (${r.pts[0].join(',')} on): ${worst.toFixed(1)} degrees at ${at}`);
      if (worst >= MAX) bad.push(rows[rows.length - 1]);
    });
    if (import.meta.env?.ROADPITCH) console.info(rows.join('\n'));
    expect(bad).toEqual([]);
  }, 120000);
});
