import * as THREE from 'three';
import { Engine, QUALITY } from './render/engine';
import { G } from './render/globals';
import { Sky } from './render/sky';
import { Heights } from './world/heights';
import { buildMaps, WorldMap } from './world/maps';
import { buildTerrain } from './world/terrainMesh';
import { Grass } from './render/grass';
import { buildWater } from './render/water';
import { buildFlora } from './world/flora';

const canvas = document.getElementById('game') as HTMLCanvasElement;
document.body.style.cssText = 'margin:0;overflow:hidden;background:#0d1512;';

const t0 = performance.now();
const H = new Heights();
H.bakeSurface();
const maps = buildMaps(H);
const world = new WorldMap();
console.log(`bake ${(performance.now() - t0).toFixed(0)}ms  h=[${H.min.toFixed(0)}, ${H.max.toFixed(0)}]`);

const engine = new Engine(canvas, QUALITY.high);
const sky = new Sky();
engine.scene.add(sky.mesh);
engine.scene.add(buildTerrain(H, maps));
const grass = new Grass(H, maps, engine.quality.grassDensity);
engine.scene.add(grass.group);
engine.scene.add(buildWater(H, grass.groundTex));
const t1 = performance.now();
const flora = buildFlora(H);
engine.scene.add(flora.field.group);
console.log(`flora ${(performance.now() - t1).toFixed(0)}ms trunks=${flora.trunks.length}`);

const cam = { x: 0, y: 0, z: 30, yaw: 0, pitch: -0.1 };
cam.y = H.h(cam.x, cam.z) + 1.7;

window.addEventListener('resize', () => engine.resize());

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  G.uTime.value += dt;
  sky.update(dt);
  world.update();
  engine.camera.position.set(cam.x, cam.y, cam.z);
  engine.camera.rotation.set(cam.pitch, cam.yaw, 0, 'YXZ');
  engine.camera.updateMatrixWorld();
  G.uCamPos.value.copy(engine.camera.position);
  G.uPlayer.value.set(cam.x, cam.y, cam.z, 0);
  engine.shadowFocus.set(cam.x, cam.y, cam.z);
  grass.update(engine.camera, true);
  flora.field.update(engine.camera.position);
  engine.setFov(58);
  engine.render(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// debug handle for automated looks
(window as unknown as Record<string, unknown>).__mg = { engine, sky, world, H, cam, G, THREE, flora };
