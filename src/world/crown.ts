// Foliage grows in overlapping sprays at the ends of each broadleaf branch.
import * as THREE from 'three';
import { Geo } from '../art/geo';
import { mulberry32 } from '../core/math';

interface Surface { pos: number[]; idx: number[] }
interface Crown { leaves: THREE.BufferGeometry; lights: THREE.BufferGeometry }
const shapes = new Map<number, Crown>();

function finish(surface: Surface): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(surface.pos, 3));
  geometry.setIndex(surface.idx);
  geometry.computeVertexNormals();
  return geometry;
}

// Each tuft has its own normals and a closed underside where it overlaps its
// neighbours. The off-centre top keeps its sunlit cheek separate from theirs.
function tuft(mesh: Surface, x: number, y: number, z: number, width: number, height: number,
  depth: number, phase: number, sides: number, full: boolean): void {
  const base = mesh.pos.length / 3;
  if (full) mesh.pos.push(x, y - height * 0.87, z);
  const rings = full ? 2 : 1;
  for (let band = 0; band < rings; band++) {
    for (let j = 0; j < sides; j++) {
      const a = phase + j * 2 * Math.PI / sides + band * 0.29;
      const bulge = (1 + 0.09 * Math.sin(3 * a + phase)) * (band ? 0.77 : 1);
      const lift = y + height * (band ? 0.63 : full ? -0.10 : -0.34) + height * 0.14 * Math.cos(a * 2 + phase);
      mesh.pos.push(x + width * Math.cos(a) * bulge, lift, z + depth * Math.sin(a) * bulge);
    }
  }
  const peak = mesh.pos.length / 3;
  mesh.pos.push(x - width * 0.19, y + height * (full ? 1 : 0.82), z + depth * 0.08);
  for (let j = 0; j < sides; j++) {
    const edge = base + Number(full), a = edge + j, b = edge + (j + 1) % sides;
    if (full) mesh.idx.push(base, a, b);
    else if (j > 0 && j < sides - 1) mesh.idx.push(base, a, b);
    if (full) mesh.idx.push(a, a + sides, b, b, a + sides, b + sides);
    const last = (rings - 1) * sides;
    mesh.idx.push(a + last, peak, b + last);
  }
}

function crownShape(variant: number, near: boolean): Crown {
  const key = variant * 2 + Number(near), cached = shapes.get(key);
  if (cached) return cached;
  const rand = mulberry32(4019 + variant * 53);
  const leaves: Surface = {pos: [], idx: []}, lights: Surface = {pos: [], idx: []};
  tuft(leaves, -0.06, 0.19, 0.04, 0.77, 0.66, 0.78, rand(), 6, near);
  const lobes = 5 + variant % 2, phase = rand() * Math.PI * 2;
  for (let j = 0; j < lobes; j++) {
    const a = phase + (j + (rand() - 0.5) * 0.30) * 2 * Math.PI / lobes;
    const arm = 0.57 + 0.12 * rand(), radius = 0.45 + 0.15 * rand();
    const x = Math.cos(a) * arm, y = (rand() - 0.5) * 0.43, z = Math.sin(a) * arm;
    tuft(!near && j % 3 === 0 ? lights : leaves, x, y, z, radius, radius * 0.94, radius * 0.94, a, near ? 6 : 5, near);
    if (near) {
      // Alternate the upper leaf pairs with drooping edge growth. A broad
      // shoulder and a pointed end read as a leaf from either oblique view.
      for (const sign of [0, j % 2 ? -1 : 1]) {
        const edge = sign === 0;
        const mesh = edge ? leaves : lights;
        const direction = a + sign * 0.47, dx = Math.cos(direction), dz = Math.sin(direction);
        const offset = edge ? 0.77 : 0.09;
        const bx = x + dx * radius * offset, bz = z + dz * radius * offset;
        const by = y + radius * (edge ? 0.14 : 0.93), start = mesh.pos.length / 3;
        for (const [out, side, up] of [[0,0,0.03],[0.25,-0.26,0.02],[0.67,-0.27,-0.22],[0.54,-0.08,-0.075],[0.94,0,-0.39],[0.53,0.11,-0.075],[0.66,0.27,-0.18],[0.22,0.24,0.02],[0.30,0,0.14]]) {
          mesh.pos.push(bx + radius * (dx * out - dz * side), by + radius * up, bz + radius * (dz * out + dx * side));
        }
        for (let tip = 0; tip < 8; tip++) mesh.idx.push(start + tip, start + 8, start + (tip + 1) % 8);
      }
    }
  }
  const crown = {leaves: finish(leaves), lights: finish(lights)};
  shapes.set(key, crown);
  return crown;
}

const shade = new THREE.Color(), tint = new THREE.Color();
function mix(a: number, b: number, amount: number): number {
  return shade.setHex(a).lerp(tint.setHex(b), amount).getHex();
}

export function leafShelf(g: Geo, x: number, y: number, z: number, radius: number, squash: number, yaw: number, seed: number, bottom: number, top: number, near: boolean, sway: [number, number] = [0.18, 0.62]): void {
  const variant = Math.abs(seed | 0) % 8, crown = crownShape(variant, near);
  g.push().move(x, y, z).rot(0, yaw, 0).scale(radius, radius * squash * (0.90 + variant * 0.029), radius * (0.76 + variant * 0.032));
  g.add(crown.leaves, {color: mix(bottom, 0x183b4e, 0.64), colorTop: mix(top, 0x3b683f, 0.61), sway});
  g.add(crown.lights, {color: mix(bottom, 0x39755c, 0.48), colorTop: mix(top, 0xe1ce56, 0.21), sway});
  g.pop();
}
