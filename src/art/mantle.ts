// The lamplighter's shoulder cape is cut short over the lifted arm. The
// opposite panel falls behind the elbow, opening over the teal sleeve.
import * as THREE from 'three';
import { Geo } from './geo';

export function shoulderMantle(g: Geo, wool: number, ivory: number, spine: number): void {
  const sides = 84;
  const tau = Math.PI * 2;
  const woolTint = new THREE.Color(wool);
  const cream = new THREE.Color(ivory);
  const c = new THREE.Color();
  const valley = (angle: number, centre: number, pinch: number) =>
    Math.exp((Math.cos(angle - centre) - 1) * pinch);

  // Panels fan out from the scarf. The low left-back flap is tucked under
  // the shoulder at its front edge, leaving the elbow free.
  function pattern(a: number, drop: number) {
    const side = Math.cos(a),
      front = Math.sin(a);
    const lip =
      0.796 +
      0.018 * front +
      0.07 * valley(a, 0.61, 4.7) +
      0.055 * valley(a, 2.47, 5) -
      0.155 * valley(a, 3.74, 4.3) -
      0.073 * valley(a, 4.82, 3.6);
    const spin = a + 0.12 * (1 - drop);
    const groove =
      0.98 * valley(spin, 1.08 - 0.23 * drop, 47) +
      0.76 * valley(spin, 2.05 + 0.28 * drop, 52) +
      0.67 * valley(spin, 2.85 - 0.27 * drop, 25) +
      0.86 * valley(spin, 4.23 + 0.34 * drop, 23) +
      0.73 * valley(spin, 5.52 - 0.21 * drop, 33);
    const puff = Math.sin(drop * Math.PI * 0.59) ** 0.76;
    const pleat = (0.008 + 0.013 * Math.sin(3 * a + 0.6 * drop) - 0.067 * groove) * Math.sin(drop * 1.74);
    const scallop = Math.cos(17 * a + 1.4 * Math.sin(3 * a + 0.4));
    return {
      x: side * (0.145 + 0.214 * puff + pleat) - 0.008 * drop,
      y: 1.07 + drop * (lip - 1.07),
      z: front * (0.122 + 0.112 * puff + pleat) - 0.02 * drop,
      side,
      front,
      groove,
      scallop,
    };
  }

  // The same edge is sampled by the wool, its narrow ochre seam, the convex
  // ivory fold and the tucked underside. No gaps open when the body turns.
  type Row = [drop: number, outward: number, lift: number, scallop: number, pigment: number];
  function panel(rows: Row[], fabric: 'wool' | 'ivory') {
    const points: number[] = [],
      colors: number[] = [],
      faces: number[] = [];
    for (const [drop, outward, lift, wave, pigment] of rows) {
      for (let i = 0; i < sides; i++) {
        const a = (i * tau) / sides;
        const p = pattern(a, drop);
        const turn = outward + wave * 0.29 * p.scallop;
        points.push(p.x + p.side * turn, p.y + lift + wave * p.scallop, p.z + p.front * turn);
        if (fabric === 'wool') {
          c.copy(woolTint);
          const crease = Math.min(1, p.groove) * (0.62 + 0.38 * Math.sin(drop * 2.1));
          c.r *= pigment * (1 - 0.56 * crease);
          c.g *= pigment * (1 - 0.66 * crease);
          c.b *= pigment * (1 - 0.54 * crease);
        } else {
          c.copy(cream);
          const tuck = 1 - 0.105 * p.groove * drop;
          c.r *= pigment * tuck;
          c.g *= pigment * tuck * 0.98;
          c.b *= pigment * tuck * 0.89;
        }
        colors.push(c.r, c.g, c.b);
      }
    }
    for (let row = 0; row < rows.length - 1; row++)
      for (let i = 0; i < sides; i++) {
        const v = row * sides + i,
          next = row * sides + ((i + 1) % sides);
        faces.push(v, next, v + sides, next, next + sides, v + sides);
      }
    const cloth = new THREE.BufferGeometry();
    cloth.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    cloth.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    cloth.setIndex(faces);
    cloth.computeVertexNormals();
    g.add(cloth, { painted: true, bone: spine });
    cloth.dispose();
  }
  const body: Row[] = [];
  for (let k = 0; k <= 8; k++) {
    const t = k / 8;
    body.push([t, 0, 0.037 * t, 0.002 * t, 0.97 - 0.12 * t]);
  }
  panel(body, 'wool');
  panel(
    [
      [1, 0, 0.037, 0.002, 0.78],
      [1, 0.003, 0.031, 0.002, 0.68],
    ],
    'wool',
  );
  panel(
    [
      [1, 0.003, 0.031, 0.002, 1.03],
      [1, 0.012, 0.025, 0.0035, 1.07],
      [1, 0.018, 0.009, 0.006, 1.0],
      [1, 0.015, -0.002, 0.007, 0.83],
      [1, 0.006, -0.006, 0.007, 0.65],
      [1, -0.008, -0.002, 0.006, 0.54],
      [1, -0.014, 0.012, 0.004, 0.5],
    ],
    'ivory',
  );
}
