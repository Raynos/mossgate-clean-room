import * as THREE from 'three';
import { clamp, damp } from '../core/math';

// Leave room for the ink outline around the projected skin.
const INSET = 6;
const SHIFT = 0.15;
const vertex = new THREE.Vector3();
const viewProjection = new THREE.Matrix4();

export class FallFraming {
  private scale = 1;
  private x = 0;
  private y = 0;
  private applied = false;

  resetProjection(camera: THREE.PerspectiveCamera): void {
    if (!this.applied) return;
    camera.updateProjectionMatrix();
    this.applied = false;
  }

  clear(): void {
    this.scale = 1;
    this.x = 0;
    this.y = 0;
  }

  update(camera: THREE.PerspectiveCamera, width: number, height: number, dt: number, boss: THREE.Object3D | null, hero: THREE.Object3D): void {
    if (!boss && this.scale === 1 && this.x === 0 && this.y === 0) return;

    const safeX = Math.max(0.5, 1 - 2 * INSET / width);
    const safeY = Math.max(0.5, 1 - 2 * INSET / height);
    let left = Infinity, right = -Infinity, bottom = Infinity, top = -Infinity;
    if (boss) {
      viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      const measure = (subject: THREE.Object3D): void => {
        subject.updateWorldMatrix(true, false);
        subject.updateMatrixWorld(true);
        subject.traverseVisible(object => {
          const mesh = object as THREE.Mesh;
          if (!mesh.isMesh) return;
          const count = mesh.geometry.attributes.position.count;
          for (let i = 0; i < count; i++) {
            mesh.getVertexPosition(i, vertex).applyMatrix4(mesh.matrixWorld).applyMatrix4(viewProjection);
            if (vertex.z < -1 || vertex.z > 1) continue;
            left = Math.min(left, vertex.x); right = Math.max(right, vertex.x);
            bottom = Math.min(bottom, vertex.y); top = Math.max(top, vertex.y);
          }
        });
      };
      measure(boss);
      measure(hero);
    }
    // Widen if nudging the center alone would need to push the hero too far.
    const target = Number.isFinite(left) ? Math.min(1, 2 * safeX / (right - left), 2 * safeY / (top - bottom),
      (safeX + SHIFT) / Math.max(-left, right), (safeY + SHIFT) / Math.max(-bottom, top)) : 1;
    this.scale = Math.min(target, damp(this.scale, target, 7, dt));
    this.x = clamp(damp(this.x, 0, 7, dt), -safeX - this.scale * left, safeX - this.scale * right);
    this.y = clamp(damp(this.y, 0, 7, dt), -safeY - this.scale * bottom, safeY - this.scale * top);
    if (Math.abs(this.x) + Math.abs(this.y) + 1 - this.scale < 0.0001 && target === 1) { this.clear(); return; }

    // Recenter the image plane around the action without rotating the player's
    // aim or moving the collision-checked camera through a cave wall.
    this.applied = true;
    const p = camera.projectionMatrix.elements;
    p[0] *= this.scale;
    p[5] *= this.scale;
    p[8] = p[8] * this.scale - this.x;
    p[9] = p[9] * this.scale - this.y;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
}
