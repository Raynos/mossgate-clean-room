// Builds and owns the scenery: land, sky, water, plants, the Hollow, the fires.
import * as THREE from 'three';
import type { GameBus } from '../core/events';
import type { FireId } from '../data/roster';
import type { Collider, PropSet, Spot } from '../art/kit';
import { Engine } from '../render/engine';
import { Flames, Particles } from '../render/fx';
import { G, LightPool } from '../render/globals';
import { Grass } from '../render/grass';
import { Sky } from '../render/sky';
import { buildWater, waterAt } from '../render/water';
import { FireSystem } from '../world/fires';
import { buildFlora, type TrunkCollider } from '../world/flora';
import { Heights } from '../world/heights';
import { buildHollow } from '../world/hollow';
import { buildLandmarks } from '../world/landmarks';
import { buildMaps, WorldMap, type Maps } from '../world/maps';
import { buildTerrain } from '../world/terrainMesh';

export class World {
  readonly H = new Heights();
  readonly maps: Maps;
  readonly map: WorldMap;
  readonly sky = new Sky();
  readonly grass: Grass;
  readonly particles = new Particles();
  readonly flames = new Flames();
  readonly lights = new LightPool();
  readonly fires: FireSystem;
  readonly colliders: Collider[] = [];
  readonly trunks: TrunkCollider[];
  readonly spots = new Map<string, Spot>();
  private flora: ReturnType<typeof buildFlora>;
  private smokeSpots: Spot[] = [];
  private smokeT = 0;
  /** True while the camera is under the hills. */
  under = false;

  constructor(readonly engine: Engine, readonly bus: GameBus) {
    const t0 = performance.now();
    this.H.bakeSurface();
    this.maps = buildMaps(this.H);
    this.map = new WorldMap();
    const scene = engine.scene;
    scene.add(this.sky.mesh);
    scene.add(buildTerrain(this.H, this.maps));
    this.grass = new Grass(this.H, this.maps, engine.quality.grassDensity);
    scene.add(this.grass.group);
    scene.add(buildWater(this.H, this.grass.groundTex));
    this.flora = buildFlora(this.H);
    this.trunks = this.flora.trunks;
    scene.add(this.flora.field.group);

    this.fires = new FireSystem(this.flames, this.particles, this.map, bus);
    this.addProps(buildHollow(this.H), 'hollow');
    this.addProps(buildLandmarks(this.H), 'landmarks');
    scene.add(this.flames.mesh, this.particles.group);
    console.log(`world built in ${(performance.now() - t0).toFixed(0)}ms`);
  }

  private addProps(ps: PropSet, name: string): void {
    this.engine.scene.add(ps.build(name));
    this.colliders.push(...ps.colliders);
    for (const [k, s] of ps.spots) {
      this.spots.set(k, s);
      if (k.startsWith('fire:')) {
        const id = k.slice(5);
        if (id.startsWith('ninewick')) this.flames.list.push(this.wick(s));
        else this.fires.add(id as FireId, s.x, s.y, s.z);
      } else if (k.startsWith('smoke:')) this.smokeSpots.push(s);
    }
  }

  /** The nine little wicks burn with the Nine Wicks fire. */
  readonly wicks: ReturnType<Flames['add']>[] = [];
  private wick(s: Spot) {
    const f = { x: s.x, y: s.y, z: s.z, size: 0.9, heat: 0, tint: 0, lean: 0, phase: Math.random() * 10, on: false };
    this.wicks.push(f);
    return f;
  }

  update(dt: number, cam: THREE.Camera, playerPos: THREE.Vector3): void {
    const c = cam.position;
    this.sky.update(dt);
    // gusts come and go
    const t = G.uTime.value;
    G.uWind.value.z = 0.75 + 0.35 * Math.sin(t * 0.21) + 0.2 * Math.sin(t * 0.53 + 1.3) + this.sky.overcast * 0.5;
    this.under = c.y < this.H.h(c.x, c.z) - 9 && Math.abs(c.x) < 250 && Math.abs(c.z) < 250;
    this.sky.cave += ((this.under ? 1 : 0) - this.sky.cave) * Math.min(1, dt * 3);
    this.sky.veil += ((1 - this.map.wakeAt(c.x, c.z)) * 0.9 - this.sky.veil) * Math.min(1, dt * 0.8);
    this.engine.shadowsOn = !this.under;

    this.lights.begin();
    this.fires.update(dt, c, this.lights, G.uWind.value, t);
    const nine = this.fires.isLit('downs_ninewicks');
    for (const w of this.wicks) w.on = nine;

    // chimneys
    this.smokeT -= dt;
    if (this.smokeT <= 0) {
      this.smokeT = 0.22;
      for (const s of this.smokeSpots) {
        if ((s.x - c.x) ** 2 + (s.z - c.z) ** 2 > 130 * 130) continue;
        if (Math.random() < 0.6) this.particles.smoke(s.x, s.y, s.z, G.uWind.value.x * G.uWind.value.z, G.uWind.value.y * G.uWind.value.z, 0.75, 0xcfcac2);
      }
    }
    this.map.update();
    this.grass.update(cam, !this.under);
    this.flora.field.update(c, this.engine.quality.drawDistance);
    this.flames.update(dt, c);
    this.particles.update(dt);
  }

  /** Water surface height at a point, or -Infinity. */
  waterAt(x: number, z: number): number { return waterAt(this.H, x, z); }

  /** Call after gameplay has added its own lights for the frame. */
  endLights(): void { this.lights.end(); }
}
