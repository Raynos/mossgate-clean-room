import { expect, it } from 'vitest';
import { cottage, PropSet } from './kit';

it('supplies a lighting normal for every rendered vertex of the stable turf and verge', () => {
  const parts = new PropSet();
  cottage(parts, { name: 'stable', w: 8, d: 5, h: 2.5, rise: 2, seed: 31, open: true, chimney: false });
  const roof = parts.leaf.build();
  const normals = roof.getAttribute('normal');
  let shortest = Infinity;
  for (const i of new Set(roof.getIndex()!.array)) {
    shortest = Math.min(shortest, Math.hypot(normals.getX(i), normals.getY(i), normals.getZ(i)));
  }
  expect(shortest).toBeCloseTo(1, 3);
  roof.dispose();
});
