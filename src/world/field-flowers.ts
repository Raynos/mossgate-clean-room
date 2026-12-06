import * as THREE from 'three';
import { mulberry32 } from '../core/math';

/** A small perennial clump with one rooted crown. The sided petals and basal
 * leaves stay legible from an elevated camera after the fine grass fades. */
export function fieldFlowers(spikes: boolean): THREE.BufferGeometry {
  const pos: number[] = [],
    colors: number[] = [],
    sway: number[] = [],
    index: number[] = [];
  const ink = new THREE.Color(),
    random = mulberry32(spikes ? 321 : 217);
  const vertex = (x: number, y: number, z: number, color: number) => {
    pos.push(x, y, z);
    ink.setHex(color, THREE.SRGBColorSpace);
    colors.push(ink.r, ink.g, ink.b);
    sway.push(Math.max(0, y) * 0.48);
    return sway.length - 1;
  };
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      x = Math.cos(a),
      z = Math.sin(a),
      length = 0.32 + random() * 0.45,
      h = 0.11 + random() * 0.2;
    const root = vertex(x * 0.08, 0, z * 0.08, 0x294b36);
    vertex(x * length * 0.52 - z * 0.075, h, z * length * 0.52 + x * 0.075, 0x447345);
    vertex(x * length * 0.55, h + 0.065, z * length * 0.55, 0x8ba94e);
    vertex(x * length * 0.54 + z * 0.075, h - 0.012, z * length * 0.54 - x * 0.075, 0x51794a);
    vertex(x * length, h * 0.82, z * length, 0x9db05b);
    index.push(root, root + 1, root + 2, root + 2, root + 1, root + 4, root, root + 2, root + 3, root + 3, root + 2, root + 4);
  }
  for (let j = 0; j < (spikes ? 4 : 7); j++) {
    const a = j * 2.4 + random(),
      reach = 0.18 + random() * 0.53,
      x = Math.cos(a) * reach,
      z = Math.sin(a) * reach;
    const h = (spikes ? 0.72 : 0.34) + random() * 0.42;
    for (const [dx, dz] of [
      [0.013, 0],
      [0, 0.013],
    ]) {
      const n = vertex(x * 0.16 - dx, 0, z * 0.16 - dz, 0x365a38);
      vertex(x * 0.16 + dx, 0, z * 0.16 + dz, 0x365a38);
      vertex(x, h, z, 0x91a255);
      index.push(n, n + 1, n + 2);
    }
    if (spikes) {
      for (let k = 0; k < 6; k++) {
        const s = 0.65 + k * 0.065,
          b = k * 2.4 + a,
          dx = Math.cos(b),
          dz = Math.sin(b),
          r = 0.125 - k * 0.011;
        const cx = x * s,
          cy = h * s,
          cz = z * s;
        const n = vertex(cx, cy + r * 0.32, cz, 0xbca4df);
        vertex(cx + dx * r - dz * r * 0.52, cy - r * 0.15, cz + dz * r + dx * r * 0.52, 0xa383c7);
        vertex(cx + dx * r * 1.14, cy - r * 0.87, cz + dz * r * 1.14, 0x885396);
        vertex(cx + dx * r + dz * r * 0.52, cy - r * 0.17, cz + dz * r - dx * r * 0.52, 0xe3adeb);
        index.push(n, n + 1, n + 2, n, n + 2, n + 3);
      }
    } else {
      const center = vertex(x, h + 0.018, z, 0xf6c446),
        r = 0.11 + random() * 0.09;
      const eye: number[] = [];
      for (let k = 0; k < 7; k++) {
        const b = (k * Math.PI * 2) / 7 + a,
          dx = Math.cos(b),
          dz = Math.sin(b);
        const n = vertex(x + dx * r * 0.28, h, z + dz * r * 0.28, 0xcc9f36);
        vertex(x + (dx * 0.82 - dz * 0.25) * r, h + 0.018 - dx * 0.037, z + (dz * 0.82 + dx * 0.25) * r, 0xf6ebca);
        vertex(x + dx * r, h + 0.029 - dx * 0.041, z + dz * r, 0xfff7df);
        vertex(x + (dx * 0.84 + dz * 0.24) * r, h + 0.018 - dx * 0.037, z + (dz * 0.84 - dx * 0.24) * r, 0xf0e4d6);
        index.push(n, n + 1, n + 2, n, n + 2, n + 3);
        eye.push(n);
      }
      for (let k = 0; k < eye.length; k++) index.push(center, eye[k], eye[(k + 1) % eye.length]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setAttribute('aSway', new THREE.Float32BufferAttribute(sway, 1));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
