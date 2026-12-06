import { hewnStone, type PropSet } from '../art/kit';
import type { Heights } from './heights';

/** Burdock's brake wheel and the worn sill around the moving root lift. */
export function marketLiftDock(ps: PropSet, h: Heights, x: number, z: number): void {
  // The deck rail opens to the east. Keep the sill outside its sweep and
  // bed each stone separately where the level of the market floor changes.
  const heading = 0.85;
  for (let row = 0; row < 4; row++) {
    const radius = 2.8 + row * 0.82;
    for (const side of [-1, 1]) {
      const offset = side * (0.65 + row * 0.09);
      const px = x + Math.cos(heading) * radius - Math.sin(heading) * offset;
      const pz = z + Math.sin(heading) * radius + Math.cos(heading) * offset;
      hewnStone(ps.stone, px, h.floorAt(px, pz) - 0.13, pz, 1.24 + row * 0.17,
        0.20, 0.76, side < 0 ? 0x65564f : 0x716052, 0xb09a79, Math.PI / 2 - heading);
    }
  }

  // Seat the brake in the existing collidable northeast root, facing the sill.
  const angle = 0.3;
  const px = x + Math.cos(angle) * 3.2, pz = z + Math.sin(angle) * 3.2;
  ps.at(px, h.floorAt(px, pz), pz, -angle, 1, () => {
    const timber = { color: 0x5e3b2d, colorTop: 0xa97646 };
    const rim = { color: 0x8d5938, colorTop: 0xc99a61 };
    hewnStone(ps.stone, 0, -0.24, 0, 1.18, 0.68, 1.32, 0x544c49, 0x99846a);
    ps.wood.box(0.52, 1.7, 0.48, [0, 1.14, 0.03], timber);
    ps.wood.limb(0, 1.95, -0.36, 0, 1.95, 0.62, 0.22, 0.18, 8, timber);
    const wheelY = 1.95, wheelZ = 0.57, radius = 0.84;
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5, b = (i + 1) * Math.PI / 5;
      const ax = Math.cos(a) * radius, ay = Math.sin(a) * radius;
      ps.wood.limb(ax, wheelY + ay, wheelZ, Math.cos(b) * radius, wheelY + Math.sin(b) * radius,
        wheelZ, 0.095, 0.095, 6, rim);
      if (i % 2 === 0) ps.wood.limb(0, wheelY, wheelZ, ax, wheelY + ay, wheelZ, 0.075, 0.06, 5, timber);
    }
    ps.wood.limb(0, wheelY, wheelZ, 0, wheelY, 0.71, 0.19, 0.14, 8, rim);
  });
}
