import * as THREE from 'three';
import { Bus, type GameEvents } from './core/events';
import { World } from './game/world';
import { Engine, QUALITY } from './render/engine';
import { G } from './render/globals';

const canvas = document.getElementById('game') as HTMLCanvasElement;
document.body.style.cssText = 'margin:0;overflow:hidden;background:#0d1512;';

const bus = new Bus<GameEvents>();
const engine = new Engine(canvas, QUALITY.high);
const world = new World(engine, bus);
const { H, sky } = world;

const cam = { x: 0, y: 0, z: 30, yaw: 0, pitch: -0.1 };
cam.y = H.h(cam.x, cam.z) + 1.7;
const playerPos = new THREE.Vector3();

window.addEventListener('resize', () => engine.resize());

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  G.uTime.value += dt;
  engine.camera.position.set(cam.x, cam.y, cam.z);
  engine.camera.rotation.set(cam.pitch, cam.yaw, 0, 'YXZ');
  engine.camera.updateMatrixWorld();
  G.uCamPos.value.copy(engine.camera.position);
  playerPos.set(cam.x, cam.y - 1.7, cam.z);
  G.uPlayer.value.set(cam.x, cam.y, cam.z, 0);
  engine.shadowFocus.copy(playerPos);
  world.update(dt, engine.camera, playerPos);
  world.endLights();
  engine.setFov(58);
  engine.render(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// debug handle for automated looks
(window as unknown as Record<string, unknown>).__mg = { engine, sky, world, H, cam, G, THREE };
