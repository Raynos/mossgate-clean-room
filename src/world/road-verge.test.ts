import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Heights } from './heights';
import { HALF } from './layout';
import { MASK_N } from './maps';
import { roadVerge } from './road-verge';

describe('road verge support', () => {
  it('roots every stone and tuft on the sloping surface and leaves shafts clear', () => {
    const ground = new Heights();
    for (let z = 0; z < ground.n; z++) {
      for (let x = 0; x < ground.n; x++) ground.surf[z * ground.n + x] = 360 + 0.25 * x;
    }
    const mask = new Uint8Array(MASK_N * MASK_N * 4);
    for (let x = 50; x < 185; x++) {
      for (let z = 162; z < 176; z++) mask[(z * MASK_N + x) * 4] = z === 162 || z === 175 ? 165 : 255;
    }
    for (let z = 93; z < 115; z++) {
      for (let x = 50; x < 57; x++) ground.hole[z * (ground.n - 1) + x] = 3;
    }
    const result = roadVerge(ground, { mask });
    result.updateMatrixWorld(true);
    const point = new THREE.Vector3();
    let count = 0, unsupported = 0, maxHeight = -Infinity, minHeight = Infinity;
    for (const child of result.children) {
      const lod = child as THREE.LOD;
      const mesh = lod.levels[0].object as THREE.Mesh;
      const positions = mesh.geometry.getAttribute('position');
      for (let i = 0; i < positions.count; i++) {
        point.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld);
        const height = point.y - ground.h(point.x, point.z);
        minHeight = Math.min(minHeight, height);
        maxHeight = Math.max(maxHeight, height);
        if (ground.isHole(point.x, point.z) || Math.abs(point.x) > HALF || Math.abs(point.z) > HALF) unsupported++;
        count++;
      }
    }
    expect(count).toBeGreaterThan(100);
    expect(unsupported).toBe(0);
    expect(minHeight).toBeGreaterThan(-0.04);
    expect(maxHeight).toBeLessThan(0.325);
  });
});
