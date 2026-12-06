import * as THREE from 'three';
import { expect, it } from 'vitest';
import { CELL, GRID_N, Heights } from './heights';
import { HALF } from './layout';
import { buildMaps } from './maps';
import { buildTerrain } from './terrainMesh';

it('joins every playable edge segment to a front-facing outer hillside', () => {
  const ground = new Heights();
  ground.bakeSurface();
  const terrain = buildTerrain(ground, buildMaps(ground));
  const far = terrain.getObjectByName('far-country') as THREE.Mesh;
  const points = far.geometry.getAttribute('position');
  const faces = far.geometry.getIndex()!;
  const perimeter = new Map<string, number>();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let flipped = 0;
  const vertex = (x: number, z: number) => (z + HALF) / CELL * GRID_N + (x + HALF) / CELL;
  const key = (i: number, j: number) => i < j ? i + '/' + j : j + '/' + i;
  for (let i = 0; i < faces.count; i += 3) {
    a.fromBufferAttribute(points, faces.getX(i));
    b.fromBufferAttribute(points, faces.getX(i+1));
    c.fromBufferAttribute(points, faces.getX(i+2));
    if ((b.z-a.z)*(c.x-a.x) - (b.x-a.x)*(c.z-a.z) <= 0) flipped++;
    for (const [p,q] of [[a,b],[b,c],[c,a]]) {
      if (Math.max(Math.abs(p.x),Math.abs(p.z)) !== HALF || Math.max(Math.abs(q.x),Math.abs(q.z)) !== HALF) continue;
      const first = vertex(p.x,p.z), second = vertex(q.x,q.z);
      expect(p.y).toBe(ground.surf[first]);
      expect(q.y).toBe(ground.surf[second]);
      const edge = key(first,second);
      perimeter.set(edge, (perimeter.get(edge) ?? 0)+1);
    }
  }
  expect(flipped).toBe(0);
  const n = GRID_N, last = n-1;
  expect(perimeter.size).toBe(4*last);
  for (let i = 0; i < last; i++) {
    for (const [start,step] of [[i,1],[last*n+i,1],[i*n,n],[i*n+last,n]]) {
      expect(perimeter.get(key(start,start+step))).toBe(1);
    }
  }
});

it('culls terrain for the current camera and keeps the whole mesh available afterward', () => {
  const ground = new Heights();
  ground.bakeSurface();
  const scene = new THREE.Scene();
  scene.add(buildTerrain(ground, buildMaps(ground)));
  const far = scene.getObjectByName('far-country') as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
  const { geometry, material } = far;
  const camera = new THREE.PerspectiveCamera(44, 1.6, 0.1, 2200);
  const renderer = {} as THREE.WebGLRenderer;
  const group = new THREE.Group();
  const fullCount = geometry.getIndex()!.count;
  const cameraRange = (z: number) => {
    camera.position.set(0, 45, 0);
    camera.lookAt(0, 45, z);
    camera.updateMatrixWorld();
    far.onBeforeRender(renderer, scene, camera, geometry, material, group);
    const { start, count } = geometry.drawRange;
    expect(count).toBeGreaterThan(0);
    expect(count).toBeLessThan(fullCount);
    far.onAfterRender(renderer, scene, camera, geometry, material, group);
    expect(geometry.drawRange).toEqual({ start: 0, count: fullCount });
    return start;
  };
  expect(cameraRange(1)).not.toBe(cameraRange(-1));
});
