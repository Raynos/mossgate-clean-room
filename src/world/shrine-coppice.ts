import { Geo } from '../art/geo';
import { mulberry32 } from '../core/math';
import { foldedLeaf } from './crown';

/** The low wood above the shrine wall grows in fans from cut stools. */
export function shrineCoppice(seed: number, close: boolean) {
  const g = new Geo(), random = mulberry32(seed);
  const blade = foldedLeaf(false);
  const bark = { color: 0x394238, colorTop: 0x777450 };
  for (let rod = 0; rod < 6; rod++) {
    const a = rod * 2.4 + random() * 0.6;
    const reach = 0.8 + random() * 1.55, h = 2.0 + random() * 1.8;
    const dx = Math.cos(a), dz = Math.sin(a);
    const x = dx * reach, z = dz * reach;
    g.sweep([[0, -0.22, 0, 0.105], [x * 0.18, h * 0.47, z * 0.18, 0.077],
      [x * 0.57, h * 0.83, z * 0.57, 0.048], [x, h, z, 0.018]], 5, bark);

    for (let fork = 0; fork < 3; fork++) {
      const b = a + (fork - 1) * 0.97, riser = fork === 1;
      const length = 0.45 + random() * 0.58;
      const bx = x * (riser ? 1 : 0.64) + Math.cos(b) * length;
      const bz = z * (riser ? 1 : 0.64) + Math.sin(b) * length;
      const by = h * (riser ? 1 : 0.66 + random() * 0.15);
      const mass = 0.75 + random() * 0.62;
      g.limb(x * 0.32, by * 0.67, z * 0.32, bx, by, bz, 0.04, 0.012, 4, bark);
      // Each branch ends in a fan of pinnate sprays. The inner leaflets
      // overlap into a shaded mass; the outer ones hang free of the twigs.
      const count = close ? 7 : 5;
      for (let spray = 0; spray < count; spray++) {
        const turn = b + spray * 2.4;
        const ex = Math.cos(turn), ez = Math.sin(turn);
        const raised = Math.cos(rod + spray * 2.4) * 0.27;
        const span = mass * (0.89 + 0.21 * Math.sin(spray + rod));
        const plane = (spray % 3 - 1) * 0.24;
        for (let tier = 0; tier < (close ? 3 : 2); tier++) {
          const t = 0.14 + tier * (close ? 0.27 : 0.48);
          const y = by + mass * (0.52 * Math.sin(t * Math.PI) + raised * t - 0.32 * t * t);
          const tilt = 0.68 - t * 1.42 + raised;
          for (const side of [-1, 1]) {
            const fold = side * (0.68 - t * 0.30);
            const size = mass * (0.77 - 0.28 * t);
            g.push().move(bx + ex * span * t, y, bz + ez * span * t)
              .rot(side * 0.52 + plane, -turn + fold, tilt)
              .scale(size, size, size * (close ? 1.37 : 1.58));
            const light = riser && (spray + rod) % 4 === 0;
            g.add(blade, { color: light ? 0x496f48 : 0x23483d,
              colorTop: light ? 0x83a158 : riser ? 0x537649 : 0x456c4a,
              sway: [0.18, 0.49] });
            g.pop();
          }
        }
      }
    }
  }
  blade.dispose();
  return g.build();
}
