import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { FallFraming } from './fallframing';

const width = 402, height = 874;
const frame = 1 / 60;
const camera = () => new THREE.PerspectiveCamera(78, width / height, 0.12, 2400);

function meshAt(x: number, y: number, size: number): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size, size, size));
  mesh.position.set(x, y, -5);
  return mesh;
}

function pixels(mesh: THREE.Mesh, lens: THREE.PerspectiveCamera): number[][] {
  const points: number[][] = [];
  for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
    const p = mesh.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(mesh.matrixWorld).project(lens);
    points.push([(p.x + 1) * width / 2, (1 - p.y) * height / 2]);
  }
  return points;
}

describe('portrait boss fall framing', () => {
  it('fits the just-posed boss and keeps the hero visible without rotating or moving the camera', () => {
    const lens = camera();
    const fall = new FallFraming();
    const boss = meshAt(-2.8, -3.2, 2.5);
    const hero = meshAt(1.4, -1.3, 0.75);
    boss.updateMatrixWorld();
    expect(Math.min(...pixels(boss, lens).map(([x]) => x))).toBeLessThan(0);

    fall.update(lens, width, height, frame, boss, hero);
    for (const [x, y] of [...pixels(boss, lens), ...pixels(hero, lens)]) {
      expect(x).toBeGreaterThanOrEqual(2);
      expect(x).toBeLessThanOrEqual(width - 2);
      expect(y).toBeGreaterThanOrEqual(2);
      expect(y).toBeLessThanOrEqual(height - 2);
    }
    expect(lens.position.toArray()).toEqual([0, 0, 0]);
    expect(lens.quaternion.toArray()).toEqual([0, 0, 0, 1]);
    const p = new THREE.Vector3(0.3, -0.2, -5);
    expect(p.clone().project(lens).unproject(lens).distanceTo(p)).toBeLessThan(1e-8);
  });

  it('releases towards the ordinary projection after the visible pose ends', () => {
    const lens = camera();
    const ordinary = lens.projectionMatrix.clone();
    const fall = new FallFraming();
    const hero = meshAt(0, 0, 0.5);
    fall.update(lens, width, height, frame, meshAt(-3, 0, 2), hero);
    const fitted = lens.projectionMatrix.elements[0];
    fall.resetProjection(lens);
    expect(lens.projectionMatrix.equals(ordinary)).toBe(true);

    fall.update(lens, width, height, frame, null, hero);
    expect(lens.projectionMatrix.elements[0]).toBeGreaterThan(fitted);
    expect(lens.projectionMatrix.elements[0]).toBeLessThan(ordinary.elements[0]);
    for (let i = 0; i < 120; i++) {
      fall.resetProjection(lens);
      fall.update(lens, width, height, frame, null, hero);
    }
    expect(lens.projectionMatrix.equals(ordinary)).toBe(true);
  });
});
