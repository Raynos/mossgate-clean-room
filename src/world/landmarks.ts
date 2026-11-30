// Hand-placed landmarks out in the hills: the four gates, the beacon towers,
// every brazier, the standing stones.
import { mulberry32 } from '../core/math';
import { C, PropSet, beaconTower, brazier, menhir, oldGate } from '../art/kit';
import { FIRES, type FireId } from '../data/roster';
import { FIRE_XZ } from './fires';
import { Heights } from './heights';
import { P } from './layout';

export function buildLandmarks(H: Heights): PropSet {
  const ps = new PropSet();
  const r = mulberry32(909);
  const put = (x: number, z: number, ry: number, s: number, fn: () => void) => ps.at(x, H.h(x, z), z, ry, s, fn);

  // the four old gates, each facing in toward the Hollow
  put(P.gate_north[0], P.gate_north[1], 0, 1, () => oldGate(ps, 1));
  put(P.gate_south[0], P.gate_south[1], Math.PI, 1, () => oldGate(ps, 2));
  put(P.gate_east[0], P.gate_east[1], Math.PI / 2, 1, () => oldGate(ps, 3));
  put(P.gate_west[0], P.gate_west[1], -Math.PI / 2, 1, () => oldGate(ps, 4));

  // fires out in the hills (the Hollow builds its own three)
  for (const key in FIRE_XZ) {
    const id = key as FireId;
    if (id.startsWith('hollow_')) continue;
    const [x, z] = FIRE_XZ[id]!;
    const def = FIRES[id];
    if (def.kind === 'beacon') {
      const h = id === 'beacon_ridge' ? 34 : 26;
      put(x, z, Math.atan2(-x, -z), 1, () => beaconTower(ps, id, h, x | 0));
    } else if (id === 'downs_ninewicks') {
      // nine little braziers in a ring: lit in one sweep of the staff
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        put(x + Math.cos(a) * 8.5, z + Math.sin(a) * 8.5, a, 0.8, () => brazier(ps, `ninewick${i}`));
      }
      put(x, z, 0, 1, () => {
        const S = ps.stone, W = ps.wood;
        // the wick stone: a tall six-sided tooth of the downs, squared off enough to carve
        S.cyl(0.62, 1.0, 3.4, 6, [0, -0.3, 0, 0, 0, 0, 1, 1, 0.66], { color: C.stoneDark, colorTop: C.stoneLight, lumpy: 0.05, flat: true, seed: 5, speckle: 0.05 });
        ps.cyl(0, 1.7, 0, 0.85, 1.7);
        // nine tallies cut up each narrow face, one for every wick, still holding a little of the old light
        for (const side of [1, -1]) for (let i = 0; i < 9; i++) {
          const y = 0.5 + i * 0.25, rr = (1.0 - 0.38 * ((y + 0.3) / 3.4)) * 0.866;
          S.box(0.07, 0.055, 0.34 - i * 0.012, [side * (rr + 0.005), y, 0, 0, 0, side * 0.097], { color: 0xffc46a, glow: 0.55 });
        }
        // an iron cup let into the wick stone's crown: the tenth flame stands in it
        W.lathe([[0, 2.98], [0.3, 3.02], [0.5, 3.24], [0.56, 3.46], [0.5, 3.48], [0.4, 3.28], [0, 3.22]], 8, [0, 0, 0], { color: 0x2d2f35, colorTop: 0x55585f, flat: true });
        for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; W.limb(Math.cos(a) * 0.5, 3.26, Math.sin(a) * 0.5, Math.cos(a) * 0.34, 2.5, Math.sin(a) * 0.24, 0.04, 0.03, 4, { color: 0x2d2f35 }); }
        // a kerb of nine set stones round its foot, one for each wick, and the stubs of old candles between them
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * 6.2832 + 0.2, c = Math.cos(a), n = Math.sin(a);
          S.ico(0.34, 0, [c * 1.75, 0.12, n * 1.75, 0, a, 0, 1.15, 0.7 + (i % 3) * 0.14, 0.85], { color: 0x6f7069, colorTop: 0xa9a892, lumpy: 0.1, flat: true, seed: 420 + i });
          const b = a + 0.35, r2 = 1.5 + (i % 2) * 0.28, hh = 0.14 + (i % 3) * 0.07;
          W.cyl(0.055, 0.07, hh, 6, [Math.cos(b) * r2, 0.02, Math.sin(b) * r2], { color: 0xd9cfae, colorTop: 0xf1ead0 });
          W.cyl(0.01, 0.01, 0.05, 3, [Math.cos(b) * r2, 0.02 + hh, Math.sin(b) * r2], { color: 0x2a241c });
        }
        // moss up its weather side and a cap of lichen
        ps.leaf.ico(0.5, 1, [-0.32, 1.0, 0.3, 0, 0.6, 0, 0.9, 1.5, 0.5], { color: 0x4d7a36, colorTop: 0x8cb850, lumpy: 0.2, seed: 431 });
        ps.leaf.ico(0.36, 1, [0.3, 2.1, -0.26, 0, 2.1, 0, 0.8, 1.2, 0.45], { color: 0x4d7a36, colorTop: 0x8cb850, lumpy: 0.2, seed: 432 });
        ps.spot(`fire:${id}`, 0, 3.4, 0);
      });
    } else if (id === 'thornring') {
      put(x, z, 0, 1.5, () => brazier(ps, id));
    } else {
      put(x, z, r() * 6.28, 1.15, () => brazier(ps, id));
    }
  }

  // the Thornring: three rings of standing stones on the downs
  {
    const [cx, cz] = P.thornring;
    const rings: [number, number, number][] = [[11, 9, 3.2], [18.5, 13, 4.2], [26.5, 17, 5.2]];
    rings.forEach(([rad, n, h], k) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + k * 0.4;
        put(cx + Math.cos(a) * rad, cz + Math.sin(a) * rad, a, 1, () => menhir(ps, h * (0.85 + r() * 0.3), k * 40 + i, 0.08));
      }
    });
  }
  // lone stones and little rows on the downs and the ridge
  const stones: [number, number, number][] = [
    [-88, 178, 3.6], [-92, 184, 2.4], [-150, 128, 4.2], [-200, 150, 3.0], [-206, 156, 2.2], [-44, 196, 2.8], [-128, 206, 3.4], [-170, 232, 2.6],
    [-34, 116, 2.4], [-96, -128, 3.0], [-140, -160, 2.6], [-180, -150, 3.8], [40, -150, 2.6], [-232, 190, 3.2], [-160, 60, 2.8], [-120, 124, 2.2],
  ];
  stones.forEach(([x, z, h], i) => put(x, z, r() * 6.28, 1, () => menhir(ps, h, 300 + i, 0.14)));
  return ps;
}
