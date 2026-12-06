// Botanical meshes for the moss shrine. The blade is shared by the tiny sprout,
// flower leaves and daisies, so the curl stays legible at three different scales.
import * as THREE from 'three';
import { Geo } from './geo';
import { mulberry32 } from '../core/math';
import { toon } from '../render/toon';
import { G } from '../render/globals';
import { veilBlend } from '../render/look';
import type { Heights } from '../world/heights';

const circle = Math.PI * 2;

function foldedBlade(): THREE.BufferGeometry {
  const positions: number[] = [],
    indices: number[] = [];
  for (let row = 0; row <= 5; row++) {
    const t = row / 5;
    const width = 0.008 + Math.pow(Math.sin(t * Math.PI), 0.73) * (1.2 - 0.38 * t);
    const y = 0.5 * Math.sin(t * Math.PI) - 0.25 * t;
    positions.push(-width, y, t, 0, y + 0.17 * width, t, width, y, t);
    if (row < 5) {
      for (let j = row * 3; j < row * 3 + 2; j++) indices.push(j, j + 3, j + 1, j + 1, j + 3, j + 4);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const blade = foldedBlade();

export function mossSpirit(g: Geo, scale = 1): void {
  g.push().scale(scale);
  // The cream belly shares the body's curved silhouette and has three soft points.
  const body = new THREE.SphereGeometry(1, 24, 15);
  const pos = body.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const girth = 1 - 0.095 * y;
    pos.setXYZ(i, x * 0.405 * girth, 0.395 + y * 0.38, z * 0.345 * girth);
  }
  body.computeVertexNormals();
  g.add(body, { color: 0x89aa44, colorTop: 0xb9d565 });
  body.dispose();

  // A conforming bib on the same pear-shaped surface gives the three points
  // their own outline, independent of the spacing of the body's triangles.
  const bibPos: number[] = [],
    bibIndex: number[] = [];
  const cols = 18,
    rows = 6;
  for (let row = 0; row <= rows; row++)
    for (let col = 0; col <= cols; col++) {
      const u = (col / cols - 0.5) * 2,
        t = row / rows;
      const top = -0.15 + 0.12 * Math.cos(u * Math.PI * 3) - 0.27 * Math.pow(Math.abs(u), 5);
      const latitude = -1.38 + (top + 1.38) * t;
      const angle = u * (0.87 + 0.17 * Math.sin(t * Math.PI)),
        y = Math.sin(latitude);
      const radius = Math.cos(latitude) * (1 - 0.095 * y);
      bibPos.push(0.409 * radius * Math.sin(angle), 0.395 + y * 0.381, 0.349 * radius * Math.cos(angle));
      if (col < cols && row < rows) {
        const v = row * (cols + 1) + col;
        bibIndex.push(v, v + 1, v + cols + 1, v + 1, v + cols + 2, v + cols + 1);
      }
    }
  const bib = new THREE.BufferGeometry();
  bib.setAttribute('position', new THREE.Float32BufferAttribute(bibPos, 3));
  bib.setIndex(bibIndex);
  bib.computeVertexNormals();
  g.add(bib, { color: 0xe4d399, colorTop: 0xffe9b2 });
  bib.dispose();
  for (const side of [-1, 1]) {
    g.sphere(1, [side * 0.147, 0.482, 0.317, 0, side * 0.28, 0, 0.049, 0.057, 0.028], { color: 0x33231f }, 10, 7);
    g.sphere(0.012, [side * 0.147 - 0.009, 0.504, 0.34], { color: 0xfff4d9 }, 6, 4);
    g.sphere(1, [side * 0.249, 0.397, 0.269, 0, side * 0.57, 0, 0.056, 0.032, 0.016], { color: 0xef9282 }, 9, 5);
    g.sphere(1, [side * 0.169, 0.057, 0.056, 0, side * 0.17, 0, 0.088, 0.05, 0.102], { color: 0x648448 }, 9, 5);
    g.sphere(1, [side * 0.37, 0.321, 0.021, 0, 0, side * 0.14, 0.062, 0.107, 0.056], { color: 0x89ad48 }, 9, 6);
    g.limb(0, 0.418, 0.346, side * 0.029, 0.431, 0.344, 0.009, 0.006, 5, { color: 0x524733 });
  }
  g.limb(0, 0.73, 0, 0.015, 0.93, -0.018, 0.019, 0.012, 6, { color: 0x738d37 });
  for (const side of [-1, 1]) {
    g.push()
      .move(0.015, 0.93, -0.018)
      .rot(0, side * 1.29, 0)
      .scale(0.081, 0.19, 0.214);
    g.add(blade, { color: side < 0 ? 0x779b37 : 0x91b93e, colorTop: 0xbad560 });
    g.pop();
  }
  g.pop();
}

export function shelterLeaf(): THREE.Mesh {
  const g = new Geo();
  const rings = 4,
    sectors = 32;
  const positions: number[] = [],
    indices: number[] = [];
  // Shield-shaped leaf: a central cup, raised radial ribs and pointed drip tips.
  const edge = (a: number) => 1 + 0.055 * Math.cos(8 * a) + 0.035 * Math.sin(3 * a + 0.5);
  function point(a: number, t: number): [number, number, number] {
    const radius = t * edge(a);
    const x = -0.09 + Math.cos(a) * radius * 1.53;
    const z = Math.sin(a) * radius * 1.12;
    const fold = Math.cos(8 * a) * 0.077 * t;
    return [x, 2.59 + 0.22 * Math.sin(Math.PI * t) - 0.16 * t * t - 0.07 * x + fold, z];
  }
  positions.push(...point(0, 0));
  for (let ring = 1; ring <= rings; ring++)
    for (let s = 0; s < sectors; s++) {
      positions.push(...point((circle * s) / sectors, ring / rings));
      const a = 1 + (ring - 1) * sectors + s,
        b = 1 + (ring - 1) * sectors + ((s + 1) % sectors);
      if (ring === 1) indices.push(0, b, a);
      else indices.push(a - sectors, b, a, b - sectors, b, a - sectors);
    }
  const canopy = new THREE.BufferGeometry();
  canopy.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  canopy.setIndex(indices);
  canopy.computeVertexNormals();
  g.add(canopy, { color: 0x477b31, colorTop: 0x92bb42 });
  canopy.dispose();
  g.limb(0.1, 0, -0.045, -0.025, 1.21, 0.032, 0.038, 0.032, 8, { color: 0x50752e });
  g.limb(-0.025, 1.21, 0.032, -0.09, 2.59, 0, 0.032, 0.043, 8, { color: 0x719635 });
  for (let s = 0; s < 8; s++) {
    const a = (s * circle) / 8;
    for (let ring = 0; ring < rings; ring++) {
      const t = ring / rings,
        start = point(a, t),
        end = point(a, (ring + 1) / rings);
      g.limb(
        start[0],
        start[1] - 0.012,
        start[2],
        end[0],
        end[1] - 0.012,
        end[2],
        0.025 - 0.018 * t,
        0.022 - 0.02 * t,
        5,
        { color: 0x9aba59 },
      );
      if (ring === 2)
        for (const side of [-1, 1]) {
          const fork = point(a + side * 0.28, 0.86);
          g.limb(start[0], start[1] - 0.012, start[2], fork[0], fork[1] - 0.016, fork[2], 0.011, 0.003, 4, {
            color: 0x91ac52,
          });
        }
    }
    if (s % 3 !== 1) {
      const [x, y, z] = point(a, 1);
      g.sphere(1, [x, y - 0.041, z, 0, 0, 0, 0.028, 0.05, 0.028], { color: 0xa5d5bd, colorTop: 0xeff4c8 }, 8, 6);
    }
  }
  const mesh = new THREE.Mesh(g.build(), toon({ vertexColors: true, side: THREE.DoubleSide, rim: 0.22 }));
  mesh.castShadow = true;
  return mesh;
}

function foxglove(g: Geo, height: number, hue: number, rand: () => number): void {
  const lean = 0.12 * height;
  g.limb(0, 0, 0, lean, height, 0, 0.016, 0.006, 5, { color: 0x49723e });
  for (let i = 0; i < 6; i++) {
    const y = height * (0.38 + i * 0.104),
      side = i * 0.93,
      petals = 0.1 - i * 0.007;
    g.push()
      .move((lean * y) / height, y, 0)
      .rot(0, side, 0);
    g.limb(0, 0, 0, 0, 0.025, 0.075, 0.011, 0.009, 4, { color: 0x628942 });
    g.push()
      .move(0, 0.024, 0.073)
      .rot(0.58, 0, 0.12 * (rand() - 0.5));
    g.lathe(
      [
        [0.008, 0],
        [petals * 0.59, -0.014],
        [petals * 0.64, -0.084],
        [petals, -0.156],
        [petals * 0.73, -0.15],
      ],
      8,
      [0, 0, 0],
      { color: hue, colorTop: 0xf1b7ec },
    );
    g.sphere(1, [0, -0.119, 0.011, 0, 0, 0, petals * 0.67, 0.022, petals * 0.67], { color: 0x7f3e83 }, 7, 4);
    g.pop().pop();
  }
}

function flowers(g: Geo, rand: () => number, daisy: boolean): void {
  const h = (daisy ? 0.22 : 0.33) + rand() * 0.23;
  for (let i = 0; i < 5; i++) {
    const s = 0.16 + rand() * 0.12;
    g.push()
      .rot(-0.48 - rand() * 0.46, i * 2.4, 0)
      .scale(s * 0.28, s * 0.79, s);
    g.add(blade, { color: 0x487d40, colorTop: 0x89a749, sway: [0, 0.3] });
    g.pop();
  }
  if (!daisy) {
    foxglove(g, h, rand() > 0.45 ? 0xae579a : 0x7864b0, rand);
    return;
  }
  g.limb(0, 0, 0, 0.04, h, 0.01, 0.012, 0.007, 5, { color: 0x567b39 });
  g.push()
    .move(0.04, h, 0.01)
    .rot(0.29, rand() * circle, -0.14);
  for (let i = 0; i < 8; i++) {
    g.push()
      .rot(0, (i * circle) / 8, 0)
      .scale(0.032, 0.035, 0.136);
    g.add(blade, { color: 0xffeacd, colorTop: 0xfff8e7 });
    g.pop();
  }
  g.sphere(1, [0, 0.014, 0, 0, 0, 0, 0.035, 0.025, 0.035], { color: 0xe9ad38 }, 7, 4);
  g.pop();
}

export function shrinePlanting(heights: Heights, spirit: THREE.Vector3): THREE.Mesh {
  const g = new Geo(),
    rand = mulberry32(0x3712);
  // Keep a lane open from the spirit to the pond. Plant in drifts along the
  // two banks rather than distributing the same mixed flowers everywhere.
  const forward = Math.atan2(-spirit.x, -spirit.z);
  for (const side of [-1, 1])
    for (let bed = 0; bed < 5; bed++) {
      const along = -4.0 + bed * 1.7,
        across = side * (1.76 + rand() * 1.05);
      const cx = spirit.x + Math.sin(forward) * along + Math.cos(forward) * across;
      const cz = spirit.z + Math.cos(forward) * along - Math.sin(forward) * across;
      for (let i = 0; i < 5; i++) {
        const x = cx + (rand() - 0.5) * 1.35,
          z = cz + (rand() - 0.5) * 1.4;
        g.push()
          .move(x - spirit.x, heights.h(x, z) - spirit.y, z - spirit.z)
          .rot(0, rand() * circle, 0)
          .scale(0.72 + rand() * 0.45);
        flowers(g, rand, bed % 3 !== 0);
        g.pop();
      }
    }
  const mesh = new THREE.Mesh(g.build(), toon({ vertexColors: true, side: THREE.DoubleSide, wind: 0.045 }));
  mesh.position.copy(spirit);
  return mesh;
}

/** A single wet-ground draw with world-space reflected sky and expanding rings.
 * The rims follow the same height samples as the playable ground. */
export function shrinePuddles(heights: Heights, spirit: THREE.Vector3): THREE.Mesh {
  const pos: number[] = [],
    indices: number[] = [],
    rim: number[] = [];
  const rand = mulberry32(8962);
  for (let patch = 0; patch < 10; patch++) {
    const a = rand() * circle,
      dist = 2.1 + rand() * 7.7;
    const cx = spirit.x + Math.cos(a) * dist,
      cz = spirit.z + Math.sin(a) * dist;
    if (heights.slope(cx, cz) > 0.075) continue;
    const base = pos.length / 3,
      rx = 0.48 + rand() * 1.08,
      rz = 0.26 + rand() * 0.48;
    const phase = rand() * circle;
    for (let ring = 0; ring <= 2; ring++)
      for (let i = 0; i < 14; i++) {
        const th = (i * circle) / 14,
          t = ring / 2;
        const d = t * (1 + 0.14 * Math.cos(th * 3 + phase) + 0.09 * Math.sin(th * 5));
        const x = cx + rx * d * Math.cos(th),
          z = cz + rz * d * Math.sin(th);
        pos.push(x - spirit.x, heights.h(x, z) - spirit.y + 0.032, z - spirit.z);
        rim.push(1 - t);
        if (ring > 0) {
          const p = base + ring * 14 + i,
            q = base + ring * 14 + ((i + 1) % 14);
          indices.push(p - 14, q, p, q - 14, q, p - 14);
        }
      }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('rim', new THREE.Float32BufferAttribute(rim, 1));
  geo.setIndex(indices);
  const mat = new THREE.ShaderMaterial({
    uniforms: G,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `attribute float rim; varying float shore; varying vec3 wp; void main(){shore=rim; wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader: `varying vec3 wp; varying float shore;uniform float uTime;uniform vec4 uFog;uniform vec3 uSkyColor,uSunColor,uCamPos;uniform sampler2D uNoiseTex;
    void main(){
      vec2 field=wp.xz*1.75;
      float seed=texture2D(uNoiseTex,(floor(field)+.5)/69.).r;
      vec2 p=fract(field)-.5+vec2(sin(seed*34.),cos(seed*21.))*.13;
      float age=fract(uTime*.9+seed*9.);
      float d=length(p)-age*.40;
      float ring=(1.-smoothstep(.009,.035,abs(d)))*(1.-age)*smoothstep(0.,.06,age);
      float grazing=1.-abs(normalize(uCamPos-wp).y);
      float fleck=texture2D(uNoiseTex,wp.xz*vec2(.043,.17)+vec2(uTime*.004,0.)).g;
      vec3 water=mix(vec3(.048,.075,.068),uSkyColor*(.32+grazing*.38),smoothstep(.21,.70,fleck));
      water+=ring*(uSkyColor*.9+uSunColor*.18);
      gl_FragColor=vec4(water,smoothstep(.02,.27,uFog.w)*smoothstep(0.,.18,shore)*(.44+grazing*.25));}`,
  });
  veilBlend(mat, false);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(spirit);
  mesh.renderOrder = 1;
  return mesh;
}
