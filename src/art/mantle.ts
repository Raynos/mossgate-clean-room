// Cut and turned cloth on the lamplighter. Each row circles the shoulders
// and follows the row above without a free seam.
import * as THREE from 'three';
import { Geo, type PartOpts } from './geo';

const tau = Math.PI * 2;
const lobe = (angle: number, centre: number, pinch: number) =>
  Math.exp((Math.cos(angle - centre) - 1) * pinch);

type Stitch = { x: number; y: number; z: number; color: THREE.Color; follow?: number };

function cloth(g: Geo, sides: number, rows: number, opts: PartOpts,
  stitch: (angle: number, row: number) => Stitch) {
  const points: number[] = [], colors: number[] = [], follow: number[] = [], faces: number[] = [];
  for (let row = 0; row < rows; row++) {
    for (let i = 0; i < sides; i++) {
      const p = stitch(i * tau / sides, row);
      points.push(p.x, p.y, p.z);
      colors.push(p.color.r, p.color.g, p.color.b);
      if (opts.bone2 !== undefined) follow.push(p.follow ?? 0);
      if (row + 1 < rows) {
        const at = row * sides + i, next = row * sides + (i + 1) % sides;
        faces.push(at, next, at + sides, next, next + sides, at + sides);
      }
    }
  }
  const mesh = new THREE.BufferGeometry();
  mesh.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  mesh.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  if (follow.length) mesh.setAttribute('aBoneBlend', new THREE.Float32BufferAttribute(follow, 1));
  mesh.setIndex(faces);
  mesh.computeVertexNormals();
  g.add(mesh, { ...opts, painted: true });
  mesh.dispose();
}

export function shoulderMantle(g: Geo, wool: number, ivory: number, spine: number, cape: number): void {
  const saffron = new THREE.Color(wool), ochre = saffron.clone().multiply(new THREE.Color(0xab8070));
  const underfold = saffron.clone().multiply(new THREE.Color(0xb58c73));
  const lit = saffron.clone().lerp(new THREE.Color(0xffcc70), 0.52);
  const cream = new THREE.Color(ivory), shadow = cream.clone().multiply(new THREE.Color(0xc8a87d));

  // Two fabric faces meet at the dart. Give each its own column so the
  // pressed fold can open out into one continuous binding at the hem.
  function clothAngle(a: number, d: number) {
    const column = Math.round(a * 72 / tau);
    if (column < 6 || column > 30) return a;
    const long = 1.43 - 0.42 * d, short = 2.02 + 0.39 * d;
    const pinch = THREE.MathUtils.smoothstep(d, 0.22, 0.64) * (1 - THREE.MathUtils.smoothstep(d, 0.74, 1));
    const marks = [[6, tau / 12], [10, long - 0.16], [12, long - 0.052],
      [13, long - 0.022], [14, long + 0.018], [16, long + 0.14],
      [19, short - 0.19], [21, short - 0.085], [22, short - 0.035 + 0.025 * pinch],
      [23, short + 0.024 - 0.021 * pinch], [25, short + 0.084], [28, short + 0.15], [30, tau * 30 / 72]];
    for (let i = 1; i < marks.length; i++) {
      if (column <= marks[i][0]) {
        const [lo, from] = marks[i - 1], [hi, to] = marks[i];
        return THREE.MathUtils.lerp(from, to, (column - lo) / (hi - lo));
      }
    }
    return a;
  }

  function cut(a: number, d: number) {
    const column = Math.round(a * 72 / tau);
    a = clothAngle(a, d);
    const side = Math.cos(a), front = Math.sin(a);
    // The handside is cut up. On the opposite shoulder the back panel drops
    // behind the sleeve, leaving the elbow visible when the arm rises.
    const lip = 0.790 + 0.076 * lobe(a, 0.43, 4.5) + 0.069 * lobe(a, 2.78, 5)
      - 0.024 * lobe(a, 1.70, 2.4) - 0.137 * lobe(a, 3.79, 5.3) - 0.060 * lobe(a, 4.75, 4.8);
    const long = 1.43 - 0.42 * d, short = 2.02 + 0.39 * d;
    const lower = THREE.MathUtils.smoothstep(d, 0.32, 0.82);
    const fold = lobe(a, long, 75) + 0.91 * lower * lobe(a, short, 68)
      + 0.70 * lobe(a, 3.58 + 0.35 * d, 38) + 0.90 * lobe(a, 4.57 - 0.29 * d, 43)
      + 0.72 * lobe(a, 5.45 + 0.21 * d, 49);
    const ridge = 0.85 * lobe(a, long - 0.19, 39) + 0.71 * lower * lobe(a, short - 0.19, 39)
      + 0.65 * lobe(a, 4.38 - 0.27 * d, 34);
    const lipRidge = lobe(a, long - 0.052, 2050) + 0.85 * lower * lobe(a, short - 0.055, 1850);
    const frontPanel = column <= 22 ? THREE.MathUtils.smoothstep(column, 13, 21) : 0;
    const press = THREE.MathUtils.smoothstep(d, 0.22, 0.68) * (1 - THREE.MathUtils.smoothstep(d, 0.76, 1));
    const lap = column >= 23 ? press * (1 - THREE.MathUtils.smoothstep(column, 23, 29)) : 0;
    const drape = 0.025 * press * frontPanel - 0.008 * lap;
    const crown = 0.68 * Math.sin(Math.PI * d * 0.5) + 0.32 * d;
    const shoulder = Math.sin(Math.PI * d) * side ** 2;
    const elbow = 0.034 * THREE.MathUtils.smoothstep(d, 0.35, 0.96) * lobe(a, 2.47, 5.5);
    const back = THREE.MathUtils.smoothstep(-front, -0.1, 0.65);
    const pleat = d * ((0.010 + 0.002 * back) * ridge + 0.013 * lipRidge - (0.022 + 0.013 * back) * fold
      + 0.005 * Math.cos(3 * a - d)) + drape;
    // The binding draws in at the valleys. Uneven bites follow the edge
    // between them, shallower on the taut face than on the hanging flap.
    const grain = 0.50 * Math.sin(13 * a + Math.sin(a - 0.7) * 1.9)
      + 0.34 * Math.sin(19 * a - 0.5) + 0.16 * Math.sin(8 * a + 0.4);
    const edge = 0.004 * fold + 0.005 * Math.sin(5 * a + 0.25) + 0.0015 * grain;
    const width = 0.035 + 0.002 * grain - 0.002 * fold + 0.0015 * ridge;
    return {
      x: side * (0.151 + 0.202 * crown + 0.053 * shoulder + elbow + pleat) - 0.006 * d,
      z: front * (0.132 + 0.123 * crown + elbow + pleat) - 0.018 * d,
      y: 1.071 + d * (lip - 1.071) + edge * d ** 2 - drape * 0.32 + 0.015 * shoulder,
      side, front, width, fold, ridge, grain, lap, back,
      follow: 0.52 * THREE.MathUtils.smoothstep(-front, -0.04, 0.84) * d ** 1.4,
    };
  }
  const mount = { bone: spine, bone2: cape };
  const sides = 72, bodyRows = 8;
  cloth(g, sides, bodyRows, mount, (a, row) => {
    const d = row / (bodyRows - 1), p = cut(a, d);
    const pigment = saffron.clone().lerp(ochre, Math.min(1, p.fold) * (0.23 + 0.31 * d + p.back * (0.09 + 0.33 * d)))
      .lerp(lit, (0.26 + 0.28 * p.back) * p.ridge * d).lerp(underfold, 0.42 * p.lap);
    return {x: p.x, y: p.y + p.width * d, z: p.z, color: pigment, follow: p.follow};
  });
  // The first row is the seam at the end of the gold. A soft lip turns
  // underneath it in one piece, so the cream keeps a warm ochre underside.
  const binding = [
    [0, 1, 0.38], [0.004, 0.94, 0.12], [0.007, 0.76, 0.02],
    [0.008, 0.17, 0.05], [0.004, -0.019, 0.34], [-0.005, 0.06, 0.71], [-0.009, 0.42, 0.80],
  ];
  cloth(g, sides, binding.length, mount, (a, row) => {
    const p = cut(a, 1), [turn, height, shade] = binding[row];
    const pigment = cream.clone().lerp(shadow, Math.min(1, shade + 0.19 * p.fold + 0.055 * p.grain));
    return {x: p.x + p.side * turn, y: p.y + p.width * height, z: p.z + p.front * turn,
      color: pigment, follow: p.follow};
  });
}

export function wrappedScarf(g: Geo, red: number, spine: number) {
  const vermilion = new THREE.Color(red), wine = vermilion.clone().multiply(new THREE.Color(0x965e77));
  const light = vermilion.clone().lerp(new THREE.Color(0xfb796b), 0.17);
  // Two turns of a single strip. Their visible edges cross diagonally in
  // front and pinch into the tie beside the trailing ends at the nape.
  const rows = [
    // height, width, depth, diagonal offset, shadow
    [1.111, 0.143, 0.131, 0.001, 0.09], [1.105, 0.184, 0.155, 0.005, 0.02],
    [1.090, 0.209, 0.178, 0.012, 0.00], [1.068, 0.217, 0.191, 0.022, 0.05],
    [1.059, 0.212, 0.188, 0.023, 0.22], [1.053, 0.193, 0.170, 0.022, 0.89],
    [1.049, 0.205, 0.181, 0.021, 0.54], [1.034, 0.218, 0.193, 0.014, 0.13],
    [1.015, 0.205, 0.182, 0.003, 0.25], [1.003, 0.176, 0.153, -0.004, 0.70],
  ];
  cloth(g, 38, rows.length, {bone: spine}, (a, i) => {
    const [y, rx, rz, tilt, shade] = rows[i], side = Math.cos(a), front = Math.sin(a);
    const pinch = lobe(a, 3.92, 8), face = lobe(a, 1.49, 2);
    const turn = Math.sin(Math.PI * i / (rows.length - 1));
    const overlap = lobe(a, 1.94 - turn * 0.33, 3.6);
    const tuck = lobe(a, 2.32 - 0.17 * i, 23) * Math.exp(-(((i - 2.1) / 1.4) ** 2));
    const seam = Math.exp(-(((i - 5) / 0.84) ** 2));
    const radius = 1 - 0.13 * pinch - 0.047 * tuck + 0.059 * seam * (1 - overlap);
    const c = light.clone().lerp(wine, Math.min(1, shade * (1 - 0.48 * seam * (1 - overlap)) + 0.14 * pinch + 0.41 * tuck));
    return {x: side * rx * radius - 0.004, z: front * rz * radius + 0.011,
      y: y - tilt * Math.cos(a - 0.18) + 0.007 * pinch - 0.006 * face
        + turn * (0.010 * lobe(a, 2.55, 7) - 0.012 * lobe(a, 1.29, 8)), color: c};
  });
}
