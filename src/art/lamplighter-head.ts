// The face and its painted marks share the same curved surface, including in profile.
import * as THREE from 'three';
import { Geo, type PartOpts } from './geo';

type Surface = (u: number, v: number) => THREE.Vector3;
type Paint = (u: number, v: number) => THREE.Color;
const point = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const pigment = (hex: number) => new THREE.Color(hex);
const blend = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;

function patch(g: Geo, cols: number, rows: number, sample: Surface, opts: PartOpts, paint?: Paint): void {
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
  g.add(geo, { ...opts, painted: !!paint });
  geo.dispose();
}

// Horizontal sections carry the full cheek forward above a short rounded chin.
const skull = [
  [-0.192, 0.007, 0.011, 0.082], [-0.183, 0.083, 0.077, 0.079],
  [-0.153, 0.156, 0.144, 0.054], [-0.103, 0.211, 0.182, 0.042],
  [-0.050, 0.239, 0.207, 0.025], [0.005, 0.241, 0.215, 0.015],
  [0.096, 0.228, 0.209, 0.010], [0.158, 0.191, 0.181, 0.002],
  [0.205, 0.120, 0.126, -0.006], [0.226, 0.006, 0.008, -0.008],
];

function section(y: number) {
  const hi = skull.findIndex((ring, i) => i > 0 && ring[0] >= y);
  const b = skull[hi < 0 ? skull.length - 1 : hi], a = skull[hi < 0 ? skull.length - 2 : hi - 1];
  const t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1);
  return [blend(a[1], b[1], t), blend(a[2], b[2], t), blend(a[3], b[3], t)];
}

const gaussian = (x: number, y: number) => Math.exp(-x * x - y * y);
function relief(x: number, y: number) {
  return 0.019 * gaussian(x / 0.024, (y + 0.044) / 0.020)
    + 0.008 * gaussian(x / 0.025, (y + 0.020) / 0.048)
    + 0.009 * gaussian((Math.abs(x) - 0.148) / 0.048, (y + 0.061) / 0.035);
}

function faceDepth(x: number, y: number) {
  const [rx, rz, center] = section(y);
  return center + rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) + relief(x, y);
}

export function lamplighterFace(g: Geo, hy: number, skin: number,
  bones: { head: number; lids: number; brow: number; mouth: number; eyeL: number; eyeR: number }): void {
  const {head, brow, lids, mouth} = bones;
  const skinPaint = pigment(skin), flush = pigment(0xf39280), rose = pigment(0xe77969);
  const sampleSkin = (u: number, v: number) => {
    // Concentrate the samples at the eyes and nose. The back of the skull sits under hair.
    const angle = (u - 0.5) * Math.PI * (1.22 + 0.78 * (Math.abs(u - 0.5) * 2) ** 3), y = blend(skull[0][0], skull[skull.length - 1][0], v);
    const [rx, rz, center] = section(y), x = rx * Math.sin(angle), front = Math.cos(angle);
    return point(x, hy + y, center + rz * front + relief(x, y) * Math.max(front, 0) ** 0.1);
  };
  patch(g, 54, 38, sampleSkin, {bone: head}, (u, v) => {
    const p = sampleSkin(u, v), y = p.y - hy;
    const cheek = gaussian((Math.abs(p.x) - 0.159) / 0.039, (y + 0.065) / 0.025);
    const nose = gaussian(p.x / 0.024, (y + 0.048) / 0.015);
    const front = Math.max(0, Math.cos((u - 0.5) * 2 * Math.PI));
    return skinPaint.clone().lerp(flush, front * (0.52 * cheek + 0.56 * nose))
      .lerp(rose, front * THREE.MathUtils.smoothstep(cheek, 0.43, 0.77) * 0.85);
  });

  // Every strip is wound across the screen from left to right. Marks remain
  // flush with the cheek, so their edges do not get a second silhouette in ink.
  function strip(x0: number, x1: number, bounds: (x: number, t: number) => [number, number],
    lift: number | ((y: number) => number), bone: number, color: number, paint?: Paint) {
    patch(g, 18, 2, (u, v) => {
      const x = blend(x0, x1, u), [lo, hi] = bounds(x, u), y = blend(lo, hi, v);
      return point(x, hy + y, faceDepth(x, y) + (typeof lift === 'number' ? lift : lift(y)));
    }, {bone, color}, paint);
  }
  function oval(bone: number, cx: number, cy: number, w: number, h: number, z: number, color: number) {
    strip(cx - w, cx + w, (_, u) => {
      const span = h * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2));
      return [cy - span, cy + span];
    }, z, bone, color);
  }

  for (const s of [-1, 1]) {
    const cheekX = s * 0.161;
    strip(cheekX - 0.027, cheekX + 0.027, (x, u) => {
      const arc = 0.020 * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)), y = -0.064 + s * (x - cheekX) * 0.09;
      return [y - arc, y + arc];
    }, 0.002, head, 0xe98779);
    const eye = s > 0 ? bones.eyeL : bones.eyeR;
    const cx = s * 0.093, cy = 0.001, halfW = 0.048;
    const outline = (x: number): [number, number] => {
      const t = (x - cx) / halfW, arc = Math.sqrt(Math.max(0, 1 - t * t));
      const tilt = s * t * 0.006;
      return [cy + tilt - 0.044 * arc, cy + tilt + 0.052 * arc];
    };
    strip(cx - halfW, cx + halfW, outline, 0.0028, eye, 0xfff0d9);
    const ink = pigment(0x38252b), honey = pigment(0x8c583e);
    const irisX = cx - s * 0.003, irisW = 0.034;
    strip(irisX - irisW, irisX + irisW, (x, u) => {
      const arc = Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)), [lo, hi] = outline(x);
      return [Math.max(lo + 0.001, cy + 0.006 - 0.047 * arc), Math.min(hi, cy + 0.006 + 0.056 * arc)];
    }, 0.0039, eye, 0xffffff, (_, v) => honey.clone().lerp(ink, THREE.MathUtils.smoothstep(v, 0.12, 0.72)));
    oval(eye, irisX, cy + 0.011, 0.021, 0.032, 0.0051, 0x33232a);
    oval(eye, irisX - 0.010, cy + 0.029, 0.0090, 0.0105, 0.0065, 0xfff6dc);
    oval(eye, irisX + 0.013, cy - 0.017, 0.0031, 0.0038, 0.0065, 0xffdc97);
    strip(cx - halfW, cx + halfW, (x, u) => {
      const hi = outline(x)[1], outer = s > 0 ? u : 1 - u;
      const width = Math.sin(Math.PI * u) ** 0.54 * (0.008 + 0.009 * outer);
      return [hi - width * 0.6, hi + width * 0.4];
    }, 0.007, eye, 0x38242b);
    strip(cx - halfW, cx + halfW, (x, u) => {
      const arc = Math.sin(Math.PI * u), y = 0.061 + arc * 0.015 + s * (x - cx) * 0.11;
      return [y, y + 0.015 * arc ** 0.65];
    }, 0.005, brow, 0x65402e);

    // At full closure the compressed eye meets this upturned lower lash.
    strip(cx - halfW, cx + halfW, (_, u) => {
      const arc = Math.sin(Math.PI * u), y = -0.008 - arc * 0.009;
      return [y, y + 0.0055 * arc];
    }, -0.017, lids, 0x644039);
  }
  strip(-0.043, 0.054, (_, u) => {
    const arc = Math.sin(Math.PI * u), y = -0.088 - 0.017 * arc + 0.006 * u;
    return [y - arc * 0.0075, y];
  }, 0.004, mouth, 0x994f48);
}

type Knot = [x: number, y: number, z: number, width: number];

// The width axis stays in the picture plane while the ridge comes towards
// the viewer. The darker underside closes each lock as it curls past the ear.
function forelock(g: Geo, hy: number, head: number, knots: Knot[], top: number, underside: number) {
  const path = new THREE.CatmullRomCurve3(knots.map(([x, y, z]) => point(x, hy + y, z)));
  const light = pigment(top), shadow = pigment(underside), gloss = pigment(0xe7ab78);
  const upSide = Math.sign(path.getTangent(0.5).x) || 1;
  const surface = (u: number, v: number) => {
    const p = path.getPoint(v), dir = path.getTangent(v);
    const widthAxis = point(-dir.y, dir.x, 0).normalize(), k = v * (knots.length - 1);
    const i = Math.min(knots.length - 2, Math.floor(k)), width = blend(knots[i][3], knots[i + 1][3], k - i);
    const a = u * Math.PI * 2;
    p.addScaledVector(widthAxis, width * Math.cos(a));
    p.z += width * 0.48 * Math.sin(a);
    return p;
  };
  patch(g, 10, 12, surface, {bone: head}, u => {
    const a = u * Math.PI * 2, flank = upSide * Math.cos(a);
    const lit = THREE.MathUtils.smoothstep(flank + 0.55 * Math.sin(a), -0.25, 0.68);
    return shadow.clone().lerp(light, 0.18 + 0.82 * lit);
  });
  // A tapered reflected stroke curls along the upper facet of the lock.
  patch(g, 2, 9, (w, l) => {
    const v = 0.22 + 0.55 * l, crest = (upSide > 0 ? 0.16 : 0.34) + 0.018 * Math.sin(l * Math.PI);
    const p = surface(crest + (w - 0.5) * 0.064 * Math.sin(l * Math.PI), v);
    p.z += 0.0022;
    return p;
  }, {bone: head}, (_, v) => light.clone().lerp(gloss, 0.50 * Math.sin(v * Math.PI)));
}

// A thin scalp follows the section of the underlying head. Its hairline rises
// over the eyes and drops at the nape so skin only shows at the cheek and ear.
export function lamplighterHairline(g: Geo, hy: number, head: number, hair: number) {
  patch(g, 22, 5, (u, v) => {
    const a = u * Math.PI * 2, front = Math.cos(a);
    const edge = -0.125 + 0.272 * THREE.MathUtils.smoothstep(front, -0.36, 0.73);
    const y = blend(edge, 0.207, v), [rx, rz, center] = section(y);
    return point((rx + 0.015) * Math.sin(a), hy + y, center + (rz + 0.016) * front);
  }, {bone: head, color: pigment(hair).multiplyScalar(0.68).getHex(), colorTop: hair});
}

export function lamplighterFringe(g: Geo, hy: number, head: number) {
  for (const s of [-1, 1]) {
    const lift = s > 0 ? 0.016 : -0.010;
    const temple: Knot[] = [[0.12, 0.164, 0.122, 0.012], [0.176, 0.107, 0.153, 0.046],
      [0.218, 0.063, 0.144, 0.039], [0.283, 0.040, 0.118, 0.023], [0.351, 0.087, 0.063, 0.001]];
    const curl: Knot[] = [[0.188, 0.075, 0.116, 0.040], [0.211, 0.014, 0.137, 0.041],
      [0.206, -0.048, 0.146, 0.030], [0.238, -0.084, 0.112, 0.016], [0.279, -0.066, 0.068, 0.001]];
    for (const lock of [curl, temple]) {
      forelock(g, hy, head, lock.map(([x,y,z,w]) => [s*x,y+lift,z,w]), lock === curl ? 0x89513c : 0xa66b47, 0x422a30);
    }
  }
  forelock(g, hy, head, [[0.075, 0.198, 0.140, 0.022], [0.032, 0.163, 0.199, 0.043],
    [-0.024, 0.148, 0.221, 0.035], [-0.091, 0.126, 0.220, 0.038],
    [-0.154, 0.096, 0.204, 0.026], [-0.236, 0.103, 0.157, 0.001]], 0xae7151, 0x512f30);
  forelock(g, hy, head, [[0.078, 0.194, 0.144, 0.023], [0.123, 0.162, 0.190, 0.047],
    [0.172, 0.130, 0.191, 0.039], [0.225, 0.111, 0.16, 0.020], [0.296, 0.153, 0.113, 0.001]],
    0x9d6144, 0x49282c);
  forelock(g, hy, head, [[0.092, 0.186, 0.162, 0.020], [0.069, 0.161, 0.211, 0.040],
    [0.023, 0.129, 0.233, 0.042], [0.020, 0.102, 0.244, 0.031], [0.041, 0.066, 0.245, 0.001]],
    0x955c41, 0x4b2c2f);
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
