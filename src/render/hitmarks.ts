// What a blow looks like in this book: not sparks but brush marks. A stroke where the staff crossed,
// short strokes flying out where it landed hard, flecks off the brush, and ink when a foe is unmade.
// The mark is chosen by the blow's weight (game/combat/weight.ts), so the eye and the hit-pause agree.
import type { Particles } from './fx';

export interface Blow {
  x: number; y: number; z: number;
  /** the way the blow travelled, on the ground */
  dirX: number; dirZ: number;
  strength: 'kill' | 'stagger' | 'block' | 'heavy' | 'light';
  onFire?: boolean;
  ranged?: boolean;
  crit?: boolean;
  /** the struck body's radius, and its feet */
  radius?: number;
  footY?: number;
}

const PAINT = 0xfff4d6, FIRE = 0xffb45a, COLD = 0xbcd2e8, INK = 0x2b2118, SCRAP = 0xf0e4c4, HURT = 0xd8443a;

/** A blow landing on a foe. */
export function hitMark(fx: Particles, b: Blow): void {
  const l = Math.hypot(b.dirX, b.dirZ) || 1, dx = b.dirX / l, dz = b.dirZ / l;
  // the stroke lies across the blow, tilted as a swing is
  const px = -dz, pz = dx, tilt = (Math.random() - 0.5) * 1.5, side = Math.random() < 0.5 ? 1 : -1;
  const col = b.onFire ? FIRE : PAINT;
  const cut = (size: number, t: number, life?: number): void => fx.slash(b.x, b.y, b.z, px * side * Math.cos(t), Math.sin(t), pz * side * Math.cos(t), size, col, life);
  switch (b.strength) {
    case 'block':
      // turned: a small cold mark and flecks thrown back at you, so it reads as "that did nothing"
      fx.burst(b.x, b.y, b.z, 0.95, COLD, 0.16);
      fx.flecks(b.x, b.y, b.z, -dx, -dz, 4, COLD, 4);
      return;
    case 'light':
      if (b.ranged) fx.burst(b.x, b.y, b.z, 0.8, col, 0.15); else cut(1.15, tilt);
      fx.flecks(b.x, b.y, b.z, dx, dz, 3, col, 4);
      break;
    case 'heavy':
      cut(2.0, tilt, 0.26); cut(1.3, tilt + 1.3);
      fx.burst(b.x, b.y, b.z, 1.7, col);
      fx.flecks(b.x, b.y, b.z, dx, dz, 7, col, 6);
      break;
    case 'stagger':
      cut(1.7, tilt, 0.26);
      fx.burst(b.x, b.y, b.z, 2.5, col, 0.26);
      fx.flecks(b.x, b.y, b.z, dx, dz, 8, col, 6.5);
      fx.ring(b.x, (b.footY ?? b.y - 0.6) + 0.1, b.z, 0xfff0c8, (b.radius ?? 0.5) * 4.5, 0.3, 2);
      break;
    case 'kill':
      // unmade: it goes back to ink and scraps of the page
      cut(2.1, tilt, 0.28);
      fx.burst(b.x, b.y, b.z, 2.1, col, 0.24);
      fx.blots(b.x, b.y, b.z, dx, dz, 9, INK, 0.2 + (b.radius ?? 0.5) * 0.35);
      fx.blots(b.x, b.y, b.z, dx, dz, 4, SCRAP, 0.16, 3.2);
      break;
  }
  if (b.crit) fx.burst(b.x, b.y, b.z, 2.6, col, 0.22);
  // a quick light under the paint, so the mark reads against bright ground and dark
  fx.flash(b.x, b.y, b.z, b.onFire ? 0xffb86a : 0xfff6dc, b.strength === 'light' ? 0.7 : 1.2, 0.09, 2);
}

/** A blow landing on the hero: the scarf's red, never the foe's paint. */
export function hurtMark(fx: Particles, x: number, y: number, z: number, dirX: number, dirZ: number, heavy: boolean): void {
  fx.burst(x, y, z, heavy ? 2.2 : 1.3, HURT, heavy ? 0.24 : 0.18);
  fx.flecks(x, y, z, dirX, dirZ, heavy ? 8 : 4, HURT, heavy ? 6 : 4.5);
  if (heavy) fx.slash(x, y, z, -dirZ, 0.4, dirX, 1.8, HURT, 0.24);
}
