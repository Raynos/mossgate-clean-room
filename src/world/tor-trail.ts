import * as THREE from 'three';
import type { PropSet } from '../art/kit';
import type { Heights } from './heights';

/** Remnants of pitched trail stone at the switchback below the beacon.
 * The joints follow the old climb, with dirt showing where stones are gone. */
export function torSummitTrail(ps: PropSet, h: Heights): void {
  const shape = [[-0.53, 0.19], [-0.34, 0.48], [0.28, 0.50], [0.50, 0.27],
    [0.51, -0.32], [0.31, -0.48], [-0.32, -0.43], [-0.50, -0.24]];
  const faces = [0x777a79, 0x827e72, 0x69747a, 0x777467];
  const crowns = [0x9a9790, 0x9a8d75, 0x929692, 0xa39a81];

  // Each cluster lies on a distinct leg of the surveyed upper trail.
  for (const [cx, cz, dx, dz, count] of [
    [215.6, 220.50, -0.991, -0.134, 4],
    [208.5, 219.54, -0.991, -0.134, 3],
    [205.40, 215.1, 0.493, -0.870, 4],
  ]) {
    for (let row = 0; row < count; row++) {
      const run = (row - (count - 1) / 2) * 0.83;
      for (let col = 0; col < 3; col++) {
        const seed = Math.round(cx * 5) + row * 13 + col * 3;
        if (seed % 7 === 0 || (row === 0 && col === 0)) continue;
        const side = (col - 1) * 0.96 + 0.1 * Math.sin(seed);
        const width = 0.84 + 0.25 * Math.sin(seed * 0.41);
        const length = 0.67 + 0.17 * Math.cos(seed * 1.3);
        const lift = 0.026 + 0.028 * Math.sin(seed);
        const p: number[] = [], idx: number[] = [];
        for (const [rise, spread] of [[-0.19, 1], [lift * 0.42, 1], [lift, 0.90]]) {
          for (const [u, v] of shape) {
            const across = side + (u + 0.18 * v) * width * spread;
            const along = run + v * length * spread + 0.12 * Math.sin(seed * 0.37);
            const x = cx + dx * along - dz * across, z = cz + dz * along + dx * across;
            p.push(x, h.h(x, z) + rise + 0.09 * v + 0.022 * u * Math.sin(seed), z);
          }
        }
        for (let i = 0; i < 8; i++) {
          const j = (i + 1) % 8;
          for (const k of [0, 8]) idx.push(k+i, k+i+8, k+j, k+j, k+i+8, k+j+8);
          if (i > 0 && i < 7) idx.push(16, 17+i, 16+i);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
        g.setIndex(idx);
        // Plain paint keeps the worn trail faces clear of the standing stones’ moss.
        ps.wood.add(g, { color: faces[seed % 4], colorTop: crowns[seed % 4], flat: true, plain: true });
        g.dispose();
      }
    }
  }
}
