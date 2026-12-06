// A branch carries a broken shelf of foliage. The low-detail mesh keeps the
// broad lobes. Nearby, the upper surface folds over a serrated edge.
import * as THREE from 'three';
import { Geo } from '../art/geo';
import { mulberry32 } from '../core/math';

const shapes = new Map<number, THREE.BufferGeometry>();

function crownShape(variant: number, near: boolean): THREE.BufferGeometry {
  const key = variant * 2 + Number(near);
  const cached = shapes.get(key);
  if (cached) return cached;
  const r = mulberry32(4019 + variant * 53);
  const lobes = 7 + variant % 3, samples = near ? 4 : 2, sides = lobes * samples;
  const outline = Array.from({ length: lobes }, () => 0.74 + r() * 0.29);
  const dip = Array.from({ length: lobes }, () => 0.08 + r() * 0.30);
  const pos = [0, -0.62, 0], idx: number[] = [];
  const latitude = near ? [[0.49, -0.42], [1, -0.10], [0.86, 0.28], [0.44, 0.62]] : [[1, -0.1], [0.54, 0.52]];
  for (const [width, height] of latitude) {
    for (let i = 0; i < sides; i++) {
      const lobe = Math.floor(i / samples), u = (i % samples) / samples;
      const theta = i * Math.PI * 2 / sides + (1 - width) * 0.23;
      const scallop = Math.sin(Math.PI * u);
      const ledge = width * (outline[lobe] + 0.28 * scallop);
      const y = height + Math.cos(theta * 3 + variant) * (1 - width) * 0.13 - dip[lobe] * width * scallop + Math.sin(theta * 2 + variant) * 0.14;
      pos.push(Math.cos(theta) * ledge + height * 0.15, y, Math.sin(theta) * ledge);
    }
  }
  const peak = pos.length / 3;
  pos.push(0.25, 0.71, -0.18);
  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides;
    idx.push(0, 1 + i, 1 + next);
    for (let j = 0; j < latitude.length - 1; j++) {
      const p = 1 + j * sides;
      idx.push(p + i, p + sides + i, p + next, p + next, p + sides + i, p + sides + next);
    }
    const last = 1 + (latitude.length - 1) * sides;
    idx.push(last + i, peak, last + next);
  }
  // Broadleaf sprays fan out from the margin. Each has a folded midrib
  // and three tapered tips so light breaks over the outer contour.
  if (near) for (let l = 0; l < lobes; l++) {
    const a = (l + 0.48) * Math.PI * 2 / lobes, dx = Math.cos(a), dz = Math.sin(a);
    const edge = outline[l] + 0.19, y = -dip[l] + Math.sin(a * 2 + variant) * 0.14;
    const from = pos.length / 3;
    for (const [out, cross, lift] of [
      [-0.28, 0, 0.34], [0.02,-0.22,0.09], [0.12,-0.24,-0.11],
      [0.10,-0.06,-0.03], [0.23,0.01,-0.20], [0.09,0.09,-0.02],
      [0.14,0.24,-0.11], [-0.03,0.23,0.12], [0.03,0.0,0.15],
    ]) pos.push(dx*(edge+out)-dz*cross, y+lift, dz*(edge+out)+dx*cross);
    for (let j = 0; j < 8; j++) idx.push(from+8, from+(j+1)%8, from+j);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setIndex(idx);
  geometry.computeVertexNormals();
  // Each outer lobe cups its leaves in one direction. Bias the normals toward
  // the lobe rather than smoothing the entire crown into a ball.
  const normals = geometry.getAttribute('normal');
  const normal = new THREE.Vector3(), axis = new THREE.Vector3();
  for (let band = 0; band < latitude.length; band++) {
    for (let i = 0; i < sides; i++) {
      const index = 1 + band*sides + i;
      normal.fromBufferAttribute(normals, index);
      const lobe = Math.floor(i/samples), theta = (lobe+0.5)*Math.PI*2/lobes;
      axis.set(Math.cos(theta), normal.y*1.8, Math.sin(theta)).normalize();
      normal.lerp(axis, 0.43).normalize();
      normals.setXYZ(index, normal.x, normal.y, normal.z);
    }
  }
  shapes.set(key, geometry);
  return geometry;
}

export function leafShelf(g: Geo, x: number, y: number, z: number, radius: number, squash: number, yaw: number, seed: number, bottom: number, top: number, near: boolean, sway: [number, number] = [0.18, 0.62]): void {
  const variant = Math.abs(seed | 0) % 8;
  g.push().move(x, y, z).rot(0, yaw, 0).scale(radius, radius * squash * (0.77 + variant * 0.036), radius * (0.65 + variant * 0.043));
  g.add(crownShape(variant, near), { color: bottom, colorTop: top, sway, speckle: near ? 0.12 : 0.04, seed: variant });
  g.pop();
}
