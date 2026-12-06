// The face and its painted marks share the same curved surface, including in profile.
import * as THREE from 'three';
import { Geo, type PartOpts } from './geo';

type Surface = (u: number, v: number) => THREE.Vector3;
type Paint = (u: number, v: number) => THREE.Color;
type ShapeNormal = (p: THREE.Vector3, n: THREE.Vector3) => void;
const point = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const pigment = (hex: number) => new THREE.Color(hex);
const blend = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;

function patch(g: Geo, cols: number, rows: number, sample: Surface, opts: PartOpts, paint?: Paint, shapeNormal?: ShapeNormal): void {
  const positions: number[] = [], indices: number[] = [], colors: number[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const u = i / cols, v = j / rows;
    positions.push(...sample(u, v).toArray());
    if (paint) colors.push(...paint(u, v).toArray());
    if (i && j) {
      const d = j * (cols + 1) + i, a = d - cols - 2;
      indices.push(a, a + 1, d, a, d, d - 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  if (paint) geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  if (shapeNormal) {
    const normal = geo.getAttribute('normal'), position = geo.getAttribute('position');
    const p = new THREE.Vector3(), n = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
      shapeNormal(p.fromBufferAttribute(position, i), n.fromBufferAttribute(normal, i));
      normal.setXYZ(i, n.x, n.y, n.z);
    }
  }
  g.add(geo, { ...opts, painted: !!paint });
  geo.dispose();
}

// Height, width, depth, forward offset and optional jaw width. The hairline
// uses the original cranial width while the face tapers below the cheeks.
const skull = [
  [-0.192, 0.007, 0.011, 0.082], [-0.181, 0.076, 0.073, 0.080, 0.060],
  [-0.150, 0.147, 0.147, 0.057, 0.130], [-0.102, 0.208, 0.184, 0.042, 0.194],
  [-0.050, 0.239, 0.207, 0.025], [0.005, 0.241, 0.215, 0.015],
  [0.096, 0.228, 0.209, 0.010], [0.158, 0.191, 0.181, 0.002],
  [0.205, 0.120, 0.126, -0.006], [0.226, 0.006, 0.008, -0.008],
];

function section(y: number, face = true) {
  const hi = skull.findIndex((ring, i) => i > 0 && ring[0] >= y);
  const b = skull[hi < 0 ? skull.length - 1 : hi], a = skull[hi < 0 ? skull.length - 2 : hi - 1];
  const t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1);
  const width = (r: number[]) => face ? r[4] ?? r[1] : r[1];
  return [blend(width(a), width(b), t), blend(a[2], b[2], t), blend(a[3], b[3], t)];
}

const gaussian = (x: number, y: number) => Math.exp(-x * x - y * y);
function relief(x: number, y: number) {
  return 0.022 * gaussian((x - 0.002) / 0.021, (y + 0.044) / 0.019)
    + 0.009 * gaussian(x / 0.017, (y + 0.020) / 0.043)
    + 0.009 * gaussian((Math.abs(x) - 0.149) / 0.053, (y + 0.059) / 0.034)
    - 0.008 * gaussian((Math.abs(x) - 0.105) / 0.051, (y - 0.011) / 0.044);
}

function faceDepth(x: number, y: number) {
  const [rx, rz, center] = section(y);
  return center + rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) + relief(x, y);
}

// The iris, pupil, reflections and upper lash share one eyelid surface. Each
// texel uses the same aperture as the mesh; mip levels keep the shapes together
// when the face occupies only a few screen pixels.
const eyeHalfWidth = 0.045;

function aperture(t: number) {
  const arch = Math.max(0, Math.sin(Math.PI * t)), corner = -0.005 + 0.016 * t;
  const bottom = corner - 0.044 * arch ** 0.58 * (1.02 - 0.07 * t);
  const lash = corner + 0.052 * arch ** 0.67 * (1.08 - 0.12 * t);
  const thickness = 0.002 + 0.009 * arch ** 0.64 + 0.002 * t;
  return {bottom, lash, top: lash + thickness};
}

let eyeTexture: THREE.DataTexture | undefined;
function paintedEyes(): THREE.DataTexture {
  if (eyeTexture) return eyeTexture;
  const size = 128, data = new Uint8Array(2 * size * size * 4);
  const sclera = pigment(0xfff4df), shade = pigment(0xcbb3a1), upper = pigment(0x4b3430);
  const amber = pigment(0xad7350), rim = pigment(0x5b392e), pupil = pigment(0x2b2425);
  const gloss = pigment(0xfffae8), bounce = pigment(0xe9af70), ink = pigment(0x38272a);
  const c = new THREE.Color(), mask = THREE.MathUtils.smoothstep;
  const ellipse = (x: number, y: number, w: number, h: number) => Math.hypot(x / w, y / h);
  for (let j = 0; j < size; j++) for (let i = 0; i < size * 2; i++) {
    const side = i < size ? -1 : 1, t = (i % size) / (size - 1), v = j / (size - 1);
    const {bottom, lash, top} = aperture(t), x = (2 * t - 1) * eyeHalfWidth, y = blend(bottom, top, v);
    c.copy(sclera).lerp(shade, 0.67 * mask(y - lash, -0.018, 0));
    const dx = x + 0.002, iris = ellipse(dx, y - 0.006, 0.033, 0.057);
    if (iris < 1) {
      c.copy(upper).lerp(amber, 0.82 * (1 - mask(y, -0.032, 0.010)))
        .lerp(rim, mask(iris, 0.88, 1) * 0.89);
      c.lerp(pupil, 1 - mask(ellipse(dx, y - 0.010, 0.020, 0.029), 0.91, 1.04));
      c.lerp(bounce, 0.53 * (1 - mask(ellipse(dx + side * 0.012, y + 0.024, 0.0036, 0.0040), 0.62, 1.1)));
      c.lerp(gloss, 1 - mask(ellipse(dx - side * 0.009, y - 0.029, 0.0067, 0.0082), 0.64, 1.06));
    }
    c.lerp(ink, mask(y - lash, -0.0015, 0.0003));
    c.convertLinearToSRGB();
    const k = 4 * (j * size * 2 + i);
    data[k] = Math.round(255 * c.r); data[k + 1] = Math.round(255 * c.g);
    data[k + 2] = Math.round(255 * c.b); data[k + 3] = 255;
  }
  eyeTexture = new THREE.DataTexture(data, size * 2, size);
  eyeTexture.colorSpace = THREE.SRGBColorSpace;
  eyeTexture.generateMipmaps = true;
  eyeTexture.minFilter = THREE.LinearMipmapLinearFilter;
  eyeTexture.magFilter = THREE.LinearFilter;
  eyeTexture.needsUpdate = true;
  return eyeTexture;
}

export function paintLamplighterEyes(material: THREE.ShaderMaterial) {
  material.uniforms.uEyePaint = {value: paintedEyes()};
  material.fragmentShader = 'uniform sampler2D uEyePaint;\n' + material.fragmentShader.replace(
    'vec3 albedo = vCol * uTint;',
    'vec3 albedo = (vCol.b < 0.0 ? texture2D(uEyePaint, vCol.rg).rgb : vCol) * uTint;'
  );
}

export function lamplighterFace(g: Geo, hy: number, skin: number,
  bones: { head: number; lids: number; brow: number; mouth: number; eyeL: number; eyeR: number }): void {
  const {head, brow, lids, mouth} = bones;
  const step = THREE.MathUtils.smoothstep;
  const skinPaint = pigment(skin).lerp(pigment(0xffdcab), 0.37);
  const warm = pigment(0xe8a27f), coral = pigment(0xe77b67);
  const castShadow = pigment(0xc67d60);
  const sidePlane = (x: number, y: number) =>
    step(Math.abs(x) + 0.42 * Math.max(0, -y - 0.052), 0.143, 0.183);
  // Keep one light direction across the central facial plane. The cheek
  // turns toward the ear and the jaw turns underneath in narrower bands.
  // All paint sitting on the cheek receives the same incident light.
  const shapeNormal: ShapeNormal = (p, n) => {
    const y = p.y - hy, cheek = sidePlane(p.x, y), under = step(-y + 0.18 * Math.abs(p.x), 0.128, 0.183);
    const front = step(n.z, 0.02, 0.45);
    const plane = point(Math.sign(p.x) * (0.10 * Math.abs(p.x) / 0.20 + 0.70 * cheek),
      0.05 - 0.78 * under + 0.10 * step(y, 0.045, 0.17), 1 - 0.27 * cheek).normalize();
    n.lerp(plane, 0.94 * front).normalize();
  };
  const faceAngle = (u: number) => (u - 0.5) * Math.PI * (1.22 + 0.78 * (Math.abs(u - 0.5) * 2) ** 3);
  const templeEdge = (y: number) => 0.149 - 0.38 * y + 0.043 * step(-y, 0.029, 0.072);
  // Two neighbouring meridians follow the cast-shadow edge. This preserves a
  // deliberate paint boundary under both sidelocks without another surface.
  const inner = faceAngle(0.5 + 9 / 54), outer = faceAngle(0.5 + 10 / 54);
  const sampleSkin = (u: number, v: number) => {
    const y = blend(skull[0][0], skull[skull.length - 1][0], v), [rx, rz, center] = section(y);
    const angle = faceAngle(u), meridian = Math.abs(angle);
    const edge = Math.asin(clamp(templeEdge(y) / rx, 0, 1));
    const aligned = meridian <= inner ? meridian * (edge - 0.008) / inner
      : meridian <= outer ? blend(edge - 0.008, edge + 0.008, (meridian - inner) / (outer - inner))
      : blend(edge + 0.008, Math.PI / 2, (meridian - outer) / (Math.PI / 2 - outer));
    const weight = step(y, -0.084, -0.034) * (1 - step(y, 0.09, 0.16));
    const a = meridian < Math.PI / 2 ? Math.sign(angle) * blend(meridian, aligned, weight) : angle;
    const x = rx * Math.sin(a), front = Math.cos(a);
    return point(x, hy + y, center + rz * front + relief(x, y) * Math.max(front, 0) ** 0.1);
  };
  patch(g, 54, 38, sampleSkin, {bone: head}, (u, v) => {
    const p = sampleSkin(u, v), y = p.y - hy, front = Math.max(0, Math.cos(faceAngle(u)));
    // Cast paint follows the points of the swept fringe, with a wedge at
    // either temple. The mouth and lower centre keep one continuous skin tone.
    const x = p.x, cheekX = Math.abs(x);
    const fringeEdge = Math.min(0.125, 0.043 + 0.82 * Math.abs(x - 0.041),
      0.063 + 0.44 * Math.abs(x + 0.140), 0.055 + 0.60 * Math.abs(x - 0.177));
    const fringe = step(y, fringeEdge - 0.004, fringeEdge + 0.005);
    // Keep the cast edge close to the fringe. Over the rounded brow it
    // widens toward the ear and fades before reaching the blush.
    const belowBrow = 1 - step(y, 0.014, 0.078);
    const edge = templeEdge(y);
    const temple = step(cheekX, edge - 0.0012, edge + 0.0012 + 0.032 * belowBrow)
      * step(y + 0.42 * (cheekX - 0.145), -0.008, 0.069);
    const underCheek = step(cheekX - 1.24 * y, 0.287, 0.300) * (1 - step(y, -0.084, -0.054));
    const side = sidePlane(x, y);
    const cheek = gaussian((cheekX - 0.153) / 0.051, (y + 0.054) / 0.026);
    const shadow = Math.max(0.85 * fringe, 0.75 * temple, 0.62 * underCheek) * step(front, 0, 0.42);
    return skinPaint.clone().lerp(warm, 0.15 * side).lerp(castShadow, shadow)
      .lerp(coral, 0.20 * cheek * front);
  }, shapeNormal);

  // Every strip is wound across the screen from left to right. Marks remain
  // flush with the cheek, so their edges do not get a second silhouette in ink.
  function strip(x0: number, x1: number, bounds: (x: number, t: number) => [number, number],
    lift: number | ((y: number) => number), bone: number, color: number, paint?: Paint) {
    patch(g, 18, 2, (u, v) => {
      const x = blend(x0, x1, u), [lo, hi] = bounds(x, u), y = blend(lo, hi, v);
      return point(x, hy + y, faceDepth(x, y) + (typeof lift === 'number' ? lift : lift(y)));
    }, {bone, color}, paint, shapeNormal);
  }
  for (const s of [-1, 1]) {
    // The ear turns toward the cheek. Its rolled rim catches the sky, with
    // a warm hollow that remains visible between the two hooked side locks.
    const earRings = [[1, -0.009], [0.88, 0.004], [0.72, 0.009], [0.54, 0.006], [0.30, 0.004], [0, 0.004]];
    patch(g, 18, earRings.length - 1, (u, v) => {
      const a = u * 2 * Math.PI, [r, depth] = earRings[Math.round(v * (earRings.length - 1))];
      const t = Math.cos(a) * r * 0.039 + s * 0.008 * (1 - r), up = Math.sin(a) * r * 0.048 - 0.006 * (1 - r);
      return point(s * (0.240 + 0.88 * depth) + 0.49 * t, hy - 0.041 + up,
        0.070 + 0.49 * depth - s * 0.88 * t);
    }, {bone: head}, (u, v) => {
      const hollow = Math.sin(v * Math.PI) ** 1.2 * step(v, 0.28, 0.65);
      return skinPaint.clone().lerp(warm, 0.12 + 0.42 * hollow)
        .lerp(pigment(0xb67a59), hollow * (0.18 + 0.24 * Math.sin(u * 2 * Math.PI)));
    });
    patch(g, 2, 9, (u, v) => {
      const arc = Math.sin(Math.PI * v), t = s * (0.010 + 0.010 * arc - 0.019 * v)
        + (u - 0.5) * 0.005 * arc;
      return point(s * 0.249 + 0.49 * t, hy - 0.054 + 0.036 * v, 0.075 - s * 0.88 * t);
    }, {bone: head, color: 0xbf8368});
    const cheekX = s * 0.163;
    strip(cheekX - 0.023, cheekX + 0.023, (x, u) => {
      const t = s * (2 * u - 1);
      const arc = Math.sqrt(Math.max(0, 1 - t * t)), y = -0.060 + s * (x - cheekX) * 0.18;
      return [y - 0.020 * arc, y + 0.023 * arc * (0.90 - 0.10 * t)];
    }, 0.0034, head, 0xffffff, (u, v) => coral.clone().lerp(pigment(0xf3a089), 0.24 * (1 - v) + 0.10 * u));

    const eye = s > 0 ? bones.eyeL : bones.eyeR;
    const cx = s * 0.095, halfW = eyeHalfWidth;
    patch(g, 22, 8, (u, v) => {
      const t = s > 0 ? u : 1 - u, {bottom, top} = aperture(t);
      const x = cx + (2 * u - 1) * halfW, y = blend(bottom, top, v);
      return point(x, hy + y, faceDepth(x, y) + 0.003);
    }, {bone: eye}, (u, v) => {
      const t = s > 0 ? u : 1 - u;
      // Only the two eye patches use negative blue. Red and green address
      // texel centres in the shared paint, carried by the existing blink bones.
      return new THREE.Color().setRGB(((s > 0 ? 128 : 0) + 0.5 + t * 127) / 256,
        (0.5 + v * 127) / 128, -1);
    }, shapeNormal);
    strip(cx - 0.049, cx + 0.055, x => {
      const t = clamp((s * (x - cx) + 0.051) / 0.103, 0, 1), arch = Math.sin(Math.PI * t);
      const y = 0.059 + 0.013 * Math.min(1, t * 3.1) - 0.014 * Math.max(0, (t - 0.64) / 0.36);
      return [y, y + (0.019 - 0.007 * t) * arch ** 0.44];
    }, 0.005, brow, 0x503329);
    strip(cx - halfW, cx + halfW, (_, u) => {
      const arc = Math.sin(Math.PI * u), y = -0.008 - arc * 0.009;
      return [y, y + 0.0055 * arc];
    }, -0.017, lids, 0x644039);
  }

  // A single warm hook describes the turning plane of the nose.
  patch(g, 2, 9, (u, v) => {
    const arc = Math.sin(Math.PI * v), x = 0.002 + 0.011 * arc - 0.003 * v
      + (u - 0.5) * 0.0065 * arc ** 0.7, y = -0.054 + 0.026 * v;
    return point(x, hy + y, faceDepth(x, y) + 0.0028);
  }, {bone: head, color: 0xa77251}, undefined, shapeNormal);
  strip(-0.047, 0.054, (_, u) => {
    const arc = Math.sin(Math.PI * u), y = -0.088 - 0.014 * arc + 0.004 * u;
    return [y - arc ** 0.58 * 0.0065, y];
  }, 0.004, mouth, 0x89513e);
}

type Knot = [x: number, y: number, z: number, width: number];

// An offset ridge splits each lock into a broad face and a narrow turned
// edge. Four close columns carry one tapered stroke directly on the surface.
const lockSection = [
  [1.00, 0.00, 0.55], [0.82, 0.20, 0.86], [0.52, 0.33, 0.86],
  [0.46, 0.35, 0.87], [0.38, 0.37, 0.87], [0.32, 0.38, 0.83],
  [-0.67, 0.26, 0.66], [-1.00, -0.03, 0.35], [-0.66, -0.33, 0.09],
  [0.34, -0.30, 0.11], [0.87, -0.16, 0.24],
];

function forelock(g: Geo, hy: number, head: number, knots: Knot[], top: number, underside: number,
  glint: number, turnsAroundEar = false) {
  const path = new THREE.CatmullRomCurve3(knots.map(([x, y, z]) => point(x, hy + y, z)));
  const light = pigment(top), shadow = pigment(underside), ochre = pigment(0xe8ad6c);
  const side = Math.sign(path.getTangent(0.5).x) || 1, rows = 12, cols = lockSection.length;
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  for (let row = 0; row <= rows; row++) {
    const t = row / rows, mid = path.getPoint(t), tangent = path.getTangent(t);
    const outward = (turnsAroundEar ? 1.47 : 0.70) * THREE.MathUtils.smoothstep(Math.abs(mid.x), 0.12, 0.24);
    const across = point(Math.sign(mid.x) * outward, 0, 1).cross(tangent).normalize();
    const front = tangent.clone().cross(across).normalize();
    const k = t * (knots.length - 1), i = Math.min(knots.length - 2, Math.floor(k));
    const width = blend(knots[i][3], knots[i + 1][3], k - i);
    const stroke = Math.max(0, 1 - ((t - (0.43 + 0.17 * glint)) / (0.13 + 0.15 * glint)) ** 2);
    for (let j = 0; j < cols; j++) {
      const corner = side > 0 ? j : (cols - j) % cols;
      let [x, z, lit] = lockSection[corner];
      if (corner >= 2 && corner <= 5) {
        // The stroke narrows at both ends and sweeps across the ridge.
        const sweep = turnsAroundEar ? 1.75 : 0.76;
        x = 0.41 + (x - 0.41) * (0.24 + sweep * stroke) - 0.19 * t;
        if (turnsAroundEar) z += 0.11 * stroke;
      }
      const p = mid.clone().addScaledVector(across, side * width * x).addScaledVector(front, width * z);
      positions.push(...p.toArray());
      const c = shadow.clone().lerp(light, lit);
      if (turnsAroundEar && corner <= 5) c.lerp(ochre, 0.25 * stroke);
      if (corner === 3 || corner === 4) c.lerp(ochre, glint * stroke);
      colors.push(...c.toArray());
      if (row) {
        const a = (row - 1) * cols + j, b = (row - 1) * cols + (j + 1) % cols;
        indices.push(a, b, b + cols, a, b + cols, a + cols);
      }
    }
  }
  const lock = new THREE.BufferGeometry();
  lock.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  lock.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  lock.setIndex(indices);
  lock.computeVertexNormals();
  g.add(lock, {bone: head, painted: true});
  lock.dispose();
}

// A thin scalp follows the section of the underlying head. Its hairline rises
// over the eyes and drops at the nape so skin only shows at the cheek and ear.
export function lamplighterHairline(g: Geo, hy: number, head: number, hair: number) {
  patch(g, 22, 5, (u, v) => {
    const a = u * Math.PI * 2, front = Math.cos(a);
    const edge = -0.125 + 0.272 * THREE.MathUtils.smoothstep(front, -0.36, 0.73);
    const y = blend(edge, 0.207, v), [rx, rz, center] = section(y, false);
    return point((rx + 0.015) * Math.sin(a), hy + y, center + (rz + 0.016) * front);
  }, {bone: head, color: pigment(hair).multiplyScalar(0.68).getHex(), colorTop: hair});
}

export function lamplighterFringe(g: Geo, hy: number, head: number) {
  for (const s of [-1, 1]) {
    const lift = s > 0 ? 0.016 : -0.010;
    const temple: Knot[] = [[0.12, 0.164, 0.122, 0.012], [0.176, 0.107, 0.153, 0.046],
      [0.218, 0.063, 0.144, 0.039], [0.283, 0.040, 0.118, 0.023], [0.351, 0.087, 0.063, 0.001]];
    // On the left the curl opens back toward the ear. Its lit face turns
    // outward through the bend, leaving the cheek clear in profile.
    const curledLeft = s > 0;
    const curl: Knot[] = curledLeft
      ? [[0.188, 0.075, 0.116, 0.040], [0.212, 0.018, 0.139, 0.034], [0.224, -0.039, 0.145, 0.029],
        [0.239, -0.088, 0.134, 0.020], [0.267, -0.116, 0.107, 0.010], [0.283, -0.102, 0.073, 0.001]]
      : [[0.188, 0.075, 0.116, 0.040], [0.209, 0.014, 0.139, 0.037], [0.208, -0.037, 0.149, 0.029],
        [0.196, -0.061, 0.162, 0.017], [0.164, -0.065, 0.186, 0.001]];
    const place = (lock: Knot[]): Knot[] => lock.map(([x,y,z,w]) => [s*x,y+lift,z,w]);
    forelock(g, hy, head, place(curl), curledLeft ? 0xb37a52 : 0x89513c, 0x4b3030,
      curledLeft ? 0.79 : 0.26, curledLeft);
    forelock(g, hy, head, place(temple), 0xa66b47, 0x4b3030, 0.63);
  }
  forelock(g, hy, head, [[0.075, 0.198, 0.140, 0.022], [0.032, 0.163, 0.199, 0.043],
    [-0.024, 0.142, 0.211, 0.038], [-0.091, 0.119, 0.215, 0.041],
    [-0.158, 0.094, 0.207, 0.030], [-0.253, 0.104, 0.159, 0.001]], 0xae7151, 0x573534, 0.74);
  forelock(g, hy, head, [[0.078, 0.194, 0.144, 0.023], [0.123, 0.162, 0.190, 0.047],
    [0.172, 0.130, 0.191, 0.039], [0.225, 0.111, 0.16, 0.020], [0.296, 0.153, 0.113, 0.001]],
    0x9d6144, 0x4e3030, 0.43);
  forelock(g, hy, head, [[-0.035, 0.180, 0.171, 0.020], [-0.030, 0.154, 0.220, 0.040],
    [-0.012, 0.131, 0.240, 0.047], [0.016, 0.098, 0.248, 0.030], [0.048, 0.065, 0.245, 0.001]],
    0x955c41, 0x523130, 0.57);
}

// Each ring spans the tucked inner edge to the outside ridge. At the elbow
// the inner edges almost meet while the outside cloth continues over them.
function foldedBrim(g: Geo, hy: number, color: number, head: number, underfoldColor: number): void {
  // A turned welt follows the skull. Its rolled edge rises over the part and
  // a shallow dart pinches the brim at the far temple.
  const welt: number[] = [], faces: number[] = [], colors: number[] = [], sides = 30;
  const gold = pigment(color), underfold = pigment(underfoldColor);
  const sections = [
    [0.231, 0.215, 0.148], [0.278, 0.247, 0.139], [0.288, 0.256, 0.153],
    [0.279, 0.243, 0.178], [0.258, 0.228, 0.201], [0.233, 0.216, 0.224],
  ];
  for (const [row, [rx, rz, height]] of sections.entries()) {
    const t = row / (sections.length - 1);
    for (let i = 0; i < sides; i++) {
      const a = i * Math.PI * 2 / sides, x = Math.cos(a), z = Math.sin(a);
      const rearGather = Math.max(0, Math.cos(a + 1.69 - t * 0.35)) ** 10;
      const temple = Math.max(0, Math.cos(a - 0.51 - t * 0.46)) ** 14;
      const pinch = Math.max(0, Math.cos(a - 2.34 + t * 0.32)) ** 12;
      const roll = Math.sin(Math.PI * t), breadth = 1 + (0.13 * temple - 0.13 * pinch - 0.09 * rearGather) * roll;
      welt.push(x * rx * breadth + 0.005, hy + height + 0.072 * x + 0.015 * z
        + (0.009 - t * 0.017) * Math.cos(3 * a)
        + 0.035 * temple * (1 - t) - 0.025 * rearGather * (1 - t) + 0.022 * pinch * t,
        z * rz * breadth + 0.002);
      const turned = row === 0 ? 0.82 : row === 1 ? 0.43 : 0.09;
      const c = gold.clone().lerp(underfold, Math.min(1, turned + roll * (0.55 * pinch + 0.46 * rearGather)));
      colors.push(...c.toArray());
      if (row) {
        const lo = (row - 1) * sides + i, next = (row - 1) * sides + (i + 1) % sides;
        faces.push(lo, lo + sides, next, next, lo + sides, next + sides);
      }
    }
  }
  // Close the turned-under lip against the hair and the top against the crown.
  for (const row of [0, sections.length - 1]) {
    const center = welt.length / 3;
    welt.push(0.005, hy + sections[row][2], 0.002);
    colors.push(...(row === 0 ? underfold : gold).toArray());
    for (let i = 0; i < sides; i++) {
      const a = row * sides + i, b = row * sides + (i + 1) % sides;
      if (row === 0) faces.push(center, a, b);
      else faces.push(center, b, a);
    }
  }
  const brim = new THREE.BufferGeometry();
  brim.setAttribute('position', new THREE.Float32BufferAttribute(welt, 3));
  brim.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  brim.setIndex(faces);
  brim.computeVertexNormals();
  g.add(brim, { painted: true, bone: head });
  brim.dispose();
}

export function foldedCap(g: Geo, hy: number, color: number, head: number, hat: number, underfoldColor: number): void {
  foldedBrim(g, hy, color, head, underfoldColor);
  // inner x/y, outer x/y, centre z, front-to-back radius
  const rings = [
    [-0.182, 0.146, 0.190, 0.263, -0.009, 0.178],
    [-0.207, 0.205, 0.204, 0.290, -0.019, 0.198],
    [-0.188, 0.289, 0.159, 0.336, -0.040, 0.177],
    [-0.166, 0.353, 0.080, 0.421, -0.053, 0.142],
    [-0.172, 0.395, -0.017, 0.500, -0.067, 0.110],
    [-0.178, 0.387, -0.109, 0.535, -0.084, 0.082],
    [-0.204, 0.395, -0.171, 0.523, -0.095, 0.068],
    [-0.249, 0.384, -0.242, 0.488, -0.103, 0.050],
    [-0.289, 0.355, -0.296, 0.437, -0.108, 0.035],
    [-0.309, 0.325, -0.327, 0.377, -0.110, 0.021],
    [-0.317, 0.305, -0.340, 0.322, -0.110, 0.012],
    [-0.317, 0.306, -0.338, 0.310, -0.110, 0.010],
    // A narrow neck and a rounder weight terminate the same animated mesh.
    [-0.307, 0.308, -0.349, 0.308, -0.110, 0.023],
    [-0.288, 0.285, -0.371, 0.285, -0.110, 0.040],
    [-0.287, 0.265, -0.373, 0.265, -0.110, 0.042],
    [-0.304, 0.240, -0.353, 0.240, -0.110, 0.024],
    [-0.326, 0.236, -0.332, 0.236, -0.110, 0.003],
  ];
  const sides = 22, positions: number[] = [], colors: number[] = [], indices: number[] = [];
  const gold = pigment(color), ochre = gold.clone().multiply(pigment(0xb78c73));
  const edge = gold.clone().lerp(pigment(0xffe99e), 0.39);
  for (const [i, [ix, iy, ox, oy, cz, depth]] of rings.entries()) {
    const t = i / 10;
    for (let j = 0; j < sides; j++) {
      // Put adjacent columns on the lip and in the hollow of a diagonal fold.
      // It stays continuous as the crown narrows, even with just 22 sides.
      const step = Math.min(j, sides - j), regular = step * 2 * Math.PI / sides;
      const crease = Math.acos(0.78 - 1.44 * Math.min(t, 0.8));
      const angle = step < 4 ? step / 4 * (crease - 0.18) :
        step < 6 ? crease - 0.18 + (step - 4) * 0.18 :
        blend(crease + 0.18, Math.PI, (step - 6) / 5);
      const a = blend(angle, regular, THREE.MathUtils.smoothstep(t, 0.62, 0.96));
      const cross = Math.cos(a), z = Math.sin(a) * (j > sides / 2 ? -1 : 1);
      const gather = Math.exp(-(((t - 0.27) / 0.22) ** 2));
      const tuck = Math.exp(-(((a - crease) / 0.11) ** 2)) * gather;
      const ridge = Math.exp(-(((a - crease + 0.18) / 0.20) ** 2)) * gather;
      const hem = gaussian((cross + 0.72 - 0.48 * t) / 0.24, (t - 0.54) / 0.19);
      const k = (1 + cross) / 2;
      positions.push(blend(ix, ox, k), hy + blend(iy, oy, k),
        cz + depth * z * (1 - 0.29 * tuck - 0.29 * hem + 0.085 * ridge));
      const underside = Math.max(0, -cross) * Math.exp(-((t - 0.68) ** 2) / 0.13);
      const tone = gold.clone().lerp(ochre, Math.min(1, 0.78 * tuck + 0.55 * hem + 0.71 * underside))
        .lerp(edge, 0.56 * ridge + (i >= 12 ? 0.35 : 0));
      colors.push(...tone.toArray());
      if (i) {
        const lo = (i - 1) * sides + j, next = (i - 1) * sides + (j + 1) % sides;
        indices.push(lo, lo + sides, next, next, lo + sides, next + sides);
      }
    }
  }
  const tip = (rings.length - 1) * sides;
  for (let j = 1; j < sides - 1; j++) indices.push(0, j, j + 1, tip, tip + j + 1, tip + j);
  const cloth = new THREE.BufferGeometry();
  cloth.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  cloth.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  cloth.setIndex(indices);
  cloth.computeVertexNormals();
  g.add(cloth, {bone: head, bone2: hat, painted: true});
  cloth.dispose();
}
