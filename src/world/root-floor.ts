import * as THREE from 'three';
import type { PropSet } from '../art/kit';
import type { Heights } from './heights';

// Outcrops follow the grain of the passage at the feet of existing pillars.
// Lay each facet against the sampled floor so a tilted bank cannot lift its toe.
export function rootFloorStrata(ps: PropSet, h: Heights): void {
  const outline = [[-0.54, 0.16], [-0.37, 0.49], [0.14, 0.44], [0.48, 0.27],
    [0.54, -0.21], [0.29, -0.46], [-0.19, -0.52], [-0.48, -0.34]];
  for (const [cx, cz, yaw, damp] of [
    [-182.48, 26.47, 0.24, false], [-176.89, 35.70, 0.27, false],
    [-150.49, 43.44, 0.17, true], [-144.58, 52.09, -0.34, true],
  ] as const) {
    const point = (along: number, across: number) => [
      cx + Math.cos(yaw) * along - Math.sin(yaw) * across,
      cz + Math.sin(yaw) * along + Math.cos(yaw) * across,
    ];
    for (const [along, across, width, depth, rise] of [
      [-2.02, 0.30, 2.75, 1.85, 0.37], [0.56, 0.54, 2.88, 2.10, 0.52],
      [2.62, 0.20, 1.75, 1.43, 0.32], [-0.36, -0.71, 2.82, 1.55, 0.28],
    ]) {
      // A projecting upper bed catches a thin lip of light over a damp cleft.
      const bands = [[-0.23, 0.99], [rise * 0.36, 0.99], [rise * 0.49, 0.87],
        [rise * 0.57, 0.96], [rise, 0.78]];
      for (let band = 1; band < bands.length; band++) {
        const vertices: number[] = [], indices: number[] = [];
        for (const [lift, spread] of bands.slice(band - 1, band + 1)) {
          for (const [u, v] of outline) {
            const skew = 0.44 * u + 0.10 * Math.sin(along + v * 4);
            const [x, z] = point(along + (u + 0.22 * v) * width * spread, across + (v + skew) * depth * spread);
            vertices.push(x, h.floorAt(x, z) + lift * (0.82 - 0.72 * u - 0.42 * v) - 0.13 - 0.18 * u, z);
          }
        }
        for (let i = 0; i < 8; i++) {
          const j = (i + 1) % 8;
          indices.push(i, j, i + 8, j, j + 8, i + 8);
          if (band === 4 && i > 0 && i < 7) indices.push(8, 8 + i, 9 + i);
        }
        const mesh = new THREE.BufferGeometry();
        mesh.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
        mesh.setIndex(indices);
        const face = band === 3 ? 0x474f48 : damp ? 0x506863 : 0x766b55;
        ps.stone.add(mesh, { color: face, colorTop: damp ? 0x91a69a : 0xa99c7d, flat: true, plain: true });
        mesh.dispose();
      }
    }
    for (const [along, across, s] of [[-1.98, -0.80, 0.75], [-2.41, -0.92, 0.55], [-2.69, -0.88, 0.40]]) {
      const [x, z] = point(along, across);
      const floor = h.floorAt(x, z);
      // Cups grow only on the flatter shelves of this broken bank.
      if (Math.max(...[-0.4, 0.4].flatMap(dx => [-0.4, 0.4].map(dz =>
        Math.abs(h.floorAt(x + dx, z + dz) - floor)))) > 0.27) continue;
      ps.leaf.lathe([[0.12, -0.12], [0.1, 0.22], [0.17, 0.33], [0.49, 0.44],
        [0.46, 0.5], [0.21, 0.45], [0, 0.36]], 9,
        [x, floor, z, 0, yaw + along, 0.07, s, s, s],
        { color: 0x925635, colorTop: 0xe4a657, plain: true });
    }
  }
}
