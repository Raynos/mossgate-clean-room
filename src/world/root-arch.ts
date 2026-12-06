// Exposed oak roots follow the bedrock where the old passage leaves the
// Root Arch and opens onto the Still Pool. All positions follow its axis.
import type { PropSet } from '../art/kit';
import type { Heights } from './heights';
import type { Tunnel } from './under';

type Knot = [number, number, number, number];

export function rootArchBanks(ps: PropSet, H: Heights, passage: Tunnel): void {
  const [a, b] = passage.pts;
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const dx = (b[0] - a[0]) / length,
    dz = (b[1] - a[1]) / length;
  const point = (along: number, across: number) =>
    [a[0] + dx * along - dz * across, a[1] + dz * along + dx * across] as const;
  for (const [along, side] of [
    [-3.1, -1],
    [length - 0.7, 1],
  ]) {
    const [x, z] = point(along, 0);
    const base = H.floorAt(x, z);
    const crown = Math.min(H.ceilAt(x, z) - base - 0.3, 7.8);
    const knot = (across: number, run: number, rise: number, radius: number): Knot => {
      const [px, pz] = point(along + run, across * side);
      return [px, base + rise, pz, radius];
    };
    const foot = (across: number, run: number, radius: number): Knot => {
      const [px, pz] = point(along + run, across * side);
      return [px, H.floorAt(px, pz) - 0.22, pz, radius];
    };
    const bark = { color: 0x68513f, colorTop: 0xb79968 };
    // The wide toe divides around the mineral seam and narrows at the
    // shoulder. The rib turns up into the side of the vault over its own bank.
    const [vaultX, vaultZ] = point(along + 2.65, 2.42 * side);
    const vaultY = H.ceilAt(vaultX, vaultZ) + 0.55;
    const bole = [
      foot(5.0, -2.6, 0.52),
      knot(4.52, -1.4, 1.05, 0.79),
      knot(4.13, -0.25, 2.5, 0.69),
      knot(3.81, 0.34, crown * 0.57, 0.58),
      knot(3.34, 0.70, crown * 0.83, 0.45),
      knot(2.97, 1.25, crown * 0.98, 0.36),
      knot(2.69, 1.93, crown + 0.15, 0.29),
      knot(2.50, 2.21, crown + 0.32 * (vaultY - base - crown), 0.25),
      [vaultX, vaultY, vaultZ, 0.46] as Knot,
    ];
    ps.wood.sweep(bole, 10, bark, 0.84, (t, angle) => 1 + 0.11 * Math.cos(3 * angle + t * 2.8));
    ps.wood.sweep(
      [
        foot(5.25, 2.35, 0.25),
        knot(4.55, 1.1, 0.86, 0.37),
        knot(4.12, 0.2, 2.32, 0.34),
        knot(4.08, -0.22, 3.04, 0.2),
      ],
      7,
      bark,
      0.8,
    );
    // A paler length of exposed grain twists out of the dark outer bark.
    ps.wood.sweep(
      [
        knot(4.18, -1.48, 0.99, 0.2),
        knot(3.65, -0.29, 2.58, 0.24),
        knot(3.45, 0.1, crown * 0.59, 0.19),
        knot(3.07, 0.49, crown * 0.8, 0.12),
        knot(2.78, 1.06, crown * 0.96, 0.042),
      ],
      7,
      { color: 0x886942, colorTop: 0xc8aa78 },
      0.64,
    );

    // A thin mineral bed runs continuously through the root foot. Both
    // ends sink into the bank, with a pale exposed seam along its edge.
    const bed: Knot[] = [],
      seam: Knot[] = [];
    for (let i = 0; i < 8; i++) {
      const run = -3.6 + i * 1.04;
      const rise = Math.sin((Math.PI * i) / 7);
      const across = 4.85 + 0.21 * Math.sin(i * 1.7);
      const [sx, sz] = point(along + run, across * side);
      bed.push([sx, H.floorAt(sx, sz) - 0.17 + 0.27 * rise, sz, 0.35 + 0.68 * rise]);
      const [ex, ez] = point(along + run, (across - 0.57 * rise) * side);
      seam.push([ex, H.floorAt(ex, ez) - 0.16 + 0.44 * rise, ez, 0.06 + 0.16 * rise]);
    }
    ps.stone.sweep(bed, 7, { color: 0x59584c, colorTop: 0x878972, flat: true }, 0.54);
    ps.stone.sweep(seam, 5, { color: 0x92917e, colorTop: 0xb5ac89, flat: true }, 0.4);
    for (const [run, across, scale] of [
      [-2.3, 3.87, 0.74],
      [-1.8, 3.78, 0.4],
      [-2.65, 4.02, 0.49],
      [1.44, 4.03, 0.56],
      [1.76, 3.85, 0.35],
    ]) {
      const [fx, fz] = point(along + run, across * side);
      const fy = H.floorAt(fx, fz) - 0.06;
      ps.leaf.lathe(
        [
          [0.16, 0],
          [0.11, 0.29],
          [0.14, 0.49],
          [0.26, 0.59],
          [0.5, 0.74],
          [0.55, 0.83],
          [0.43, 0.85],
          [0.22, 0.73],
          [0.08, 0.71],
          [0, 0.72],
        ],
        9,
        [fx, fy, fz, 0.08, run, 0.1, scale, scale, scale],
        {
          color: 0xb97137,
          colorTop: 0xf3be6b,
          plain: true,
          lumpy: 0.035,
          seed: Math.round(80 + run * 10),
        },
      );
    }
  }
}
