// The upper shrine keeps a fractured lintel. The lower shrine is a round-
// headed niche; a surviving half of its moulding marks the last stair bend.
import * as THREE from 'three';
import { hewnStone, type PropSet } from '../art/kit';
import type { Heights } from './heights';
import type { Tunnel } from './under';

type Point = [number, number];

function slab(
  ps: PropSet,
  profile: Point[],
  front: number,
  depth: number,
  color: number,
  top: number,
): void {
  const face = new THREE.Shape();
  face.moveTo(...profile[0]);
  for (const [x, y] of profile.slice(1)) face.lineTo(x, y);
  face.closePath();
  const geo = new THREE.ExtrudeGeometry(face, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.025,
    bevelThickness: 0.024,
    bevelSegments: 1,
  });
  geo.translate(0, 0, front - depth);
  ps.stone.add(geo, { color, colorTop: top, plain: true, flat: true });
}

export function landingShrine(ps: PropSet, upper: boolean): void {
  const stone = ps.stone,
    shade = upper ? 0x585763 : 0x625951,
    light = upper ? 0xa5a1a1 : 0xb9ab92;
  // The candle shelf maintains the original height, front of the inscribed slab.
  hewnStone(stone, 0, -0.23, 0.7, 5.62, 0.43, 2.6, shade, light);
  for (const side of [-1, 1]) {
    hewnStone(stone, side * 2.38, -0.22, -0.08, 1.13, 0.52, 1.33, shade, light);
    const height = upper && side === 1 ? 2.22 : 3.54;
    hewnStone(stone, side * 2.42, 0.26, -0.11, 0.72, height, 1.01, shade, light);
    hewnStone(stone, side * 2.42, height + 0.18, -0.1, 0.92, 0.26, 1.18, shade, light);
  }
  if (upper) {
    slab(
      ps,
      [
        [-2.2, -0.2],
        [2.2, -0.2],
        [2.2, 3.94],
        [1.68, 4.18],
        [1.56, 4.47],
        [0.92, 4.5],
        [0.83, 4.84],
        [0.19, 4.87],
        [-0.03, 5.13],
        [-2.2, 5.13],
      ],
      0.13,
      0.9,
      shade,
      light,
    );
    hewnStone(stone, -1.46, 5.05, -0.3, 2.48, 0.38, 1.24, shade, light);
    hewnStone(stone, -2.4, 3.88, -0.13, 0.66, 1.25, 0.89, shade, light);
    return;
  }
  const arc = (i: number, r: number): Point => [
    r * Math.cos((Math.PI * i) / 11),
    4.06 + r * 0.64 * Math.sin((Math.PI * i) / 11),
  ];
  const top = Array.from({ length: 12 }, (_, i) => arc(i, 2.24));
  slab(ps, [[-2.24, -0.2], [2.24, -0.2], ...top], 0.13, 0.9, shade, light);
  for (let i = 0; i < 11; i++) {
    const left = i + 0.035,
      right = i + 0.965,
      key = i === 5;
    slab(
      ps,
      [arc(left, 2.18), arc(left, key ? 2.75 : 2.63), arc(right, key ? 2.75 : 2.63), arc(right, 2.18)],
      key ? 0.36 : 0.26,
      0.96,
      i % 3 === 1 ? 0x726659 : shade,
      light,
    );
  }
  // A continuous dark lip lets the small candle flames read at the turn.
  hewnStone(stone, 0, 0.07, 1.77, 4.94, 0.12, 0.27, 0x514a48, 0x938475);
}

export function lastStairBend(ps: PropSet, H: Heights, flight: Tunnel): void {
  const [a, b] = flight.pts,
    dx = b[0] - a[0],
    dz = b[1] - a[1],
    len = Math.hypot(dx, dz);
  const x = b[0] - (dx * 5.1) / len - (dz * (flight.w - 1.12)) / len;
  const z = b[1] - (dz * 5.1) / len + (dx * (flight.w - 1.12)) / len;
  const y = H.floorAt(x, z),
    head = H.ceilAt(x, z) - y;
  if (head < 1.6) return;
  const h = Math.min(3.5, head - 0.4);
  ps.at(x, y, z, Math.atan2(dz, -dx), 1, () => {
    hewnStone(ps.stone, 0, -0.38, 0, 1.5, 0.69, 1.03, 0x514e56, 0x8e8985);
    slab(
      ps,
      [
        [-0.53, 0.16],
        [0.54, 0.16],
        [0.54, h * 0.67],
        [0.17, h * 0.77],
        [-0.04, h * 0.94],
        [-0.54, h],
      ],
      0.38,
      0.79,
      0x747383,
      0xbab4a2,
    );
    hewnStone(ps.stone, 0, h * 0.42, 0.24, 1.35, 0.17, 0.79, 0x524c47, 0xb1a18b);
    // The return is buried in the bank; the open face marks the last tread.
    hewnStone(ps.stone, -.10, -.36, -.77, 1.26, .86, 1.50, 0x51515d, 0x8e8990);
  });
}
