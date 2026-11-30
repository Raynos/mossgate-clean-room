// Hand-placed landmarks out in the hills: the four gates, the beacon towers,
// every brazier, the standing stones.
import { mulberry32 } from '../core/math';
import { PropSet, beaconTower, brazier, menhir, oldGate } from '../art/kit';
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
      const h = id === 'beacon_ridge' ? 34 : id === 'beacon_quarry' ? 30 : 26;
      put(x, z, Math.atan2(-x, -z), 1, () => beaconTower(ps, id, h, x | 0));
    } else if (id === 'downs_ninewicks') {
      // nine little braziers in a ring: lit in one sweep of the staff
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        put(x + Math.cos(a) * 8.5, z + Math.sin(a) * 8.5, a, 0.8, () => brazier(ps, `ninewick${i}`));
      }
      put(x, z, 0, 1, () => { menhir(ps, 3.4, 5, 0.05); ps.spot(`fire:${id}`, 0, 4.2, 0); });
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
