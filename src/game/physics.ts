// Rapier world: the land as a trimesh, props as boxes and cylinders, and a
// kinematic character controller for the player.
import RAPIER from '@dimforge/rapier3d-compat';
import type { Collider as PropCollider } from '../art/kit';
import type { TrunkCollider } from '../world/flora';
import { CELL, GRID_N, HOLE_A, HOLE_B, Heights } from '../world/heights';
import { HALF } from '../world/layout';

export { RAPIER };

export const GROUP_WORLD = 0x0001;
export const GROUP_PLAYER = 0x0002;
export const GROUP_PROP = 0x0004; // dynamic toys: barrels, hay wheels, logs
export const GROUP_SENSOR = 0x0008;
const groups = (member: number, filter: number) => (member << 16) | filter;
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

export class Physics {
  world!: RAPIER.World;
  controller!: RAPIER.KinematicCharacterController;
  playerBody!: RAPIER.RigidBody;
  playerCollider!: RAPIER.Collider;
  private ray!: RAPIER.Ray;
  readonly capsuleHalf = 0.42;
  readonly capsuleR = 0.3;

  static async create(): Promise<Physics> {
    await RAPIER.init();
    const p = new Physics();
    p.world = new RAPIER.World({ x: 0, y: -22, z: 0 });
    p.ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
    return p;
  }

  /** The surface of the land (minus its holes) as one static trimesh. */
  addTerrain(H: Heights): void {
    const n = GRID_N;
    const verts = new Float32Array(n * n * 3);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = (j * n + i) * 3;
      verts[k] = -HALF + i * CELL; verts[k + 1] = H.surf[j * n + i]; verts[k + 2] = -HALF + j * CELL;
    }
    const idx: number[] = [];
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
      const cut = H.hole[j * (n - 1) + i];
      const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
      // (a hole is cut a half-cell at a time, as the land is drawn)
      if (!(cut & HOLE_A)) idx.push(a, c, b);
      if (!(cut & HOLE_B)) idx.push(b, c, d);
    }
    const desc = RAPIER.ColliderDesc.trimesh(verts, new Uint32Array(idx)).setCollisionGroups(groups(GROUP_WORLD, 0xffff)).setFriction(0.9);
    this.world.createCollider(desc);
    // the edge of the world: four tall soft walls just inside the cube
    const wall = (x: number, z: number, hx: number, hz: number) => this.world.createCollider(RAPIER.ColliderDesc.cuboid(hx, 300, hz).setTranslation(x, 250, z).setCollisionGroups(groups(GROUP_WORLD, 0xffff)));
    wall(0, -HALF - 1, HALF + 4, 2); wall(0, HALF + 1, HALF + 4, 2); wall(-HALF - 1, 0, 2, HALF + 4); wall(HALF + 1, 0, 2, HALF + 4);
  }

  addTrimesh(verts: Float32Array, idx: Uint32Array): RAPIER.Collider {
    return this.world.createCollider(RAPIER.ColliderDesc.trimesh(verts, idx).setCollisionGroups(groups(GROUP_WORLD, 0xffff)).setFriction(0.9));
  }

  addProps(list: PropCollider[]): void {
    for (const c of list) {
      if (c.type === 'box') {
        const h = Math.sin(c.ry / 2), w = Math.cos(c.ry / 2);
        this.world.createCollider(RAPIER.ColliderDesc.cuboid(c.hx, c.hy, c.hz).setTranslation(c.x, c.y, c.z).setRotation({ x: 0, y: h, z: 0, w }).setCollisionGroups(groups(GROUP_WORLD, 0xffff)));
      } else if (c.type === 'ramp') {
        const dx = c.bx - c.ax, dy = c.by - c.ay, dz = c.bz - c.az, run = Math.hypot(dx, dz), len = Math.hypot(run, dy);
        if (len < 0.01) continue;
        const yaw = Math.atan2(dx, dz), pit = -Math.atan2(dy, run);
        const sy = Math.sin(yaw / 2), cy = Math.cos(yaw / 2), sx = Math.sin(pit / 2), cx = Math.cos(pit / 2);
        const ux = Math.sin(yaw) * Math.sin(pit), uy = Math.cos(pit), uz = Math.cos(yaw) * Math.sin(pit), t = c.thick / 2;
        this.world.createCollider(RAPIER.ColliderDesc.cuboid(c.hw, t, len / 2)
          .setTranslation((c.ax + c.bx) / 2 - ux * t, (c.ay + c.by) / 2 - uy * t, (c.az + c.bz) / 2 - uz * t)
          .setRotation({ x: cy * sx, y: sy * cx, z: -sy * sx, w: cy * cx }).setCollisionGroups(groups(GROUP_WORLD, 0xffff)).setFriction(0.9));
      } else {
        this.world.createCollider(RAPIER.ColliderDesc.cylinder(c.hh, c.r).setTranslation(c.x, c.y, c.z).setCollisionGroups(groups(GROUP_WORLD, 0xffff)));
      }
    }
  }

  addTrunks(list: TrunkCollider[]): void {
    for (const t of list) {
      this.world.createCollider(RAPIER.ColliderDesc.cylinder(t.h / 2, t.r).setTranslation(t.x, t.y + t.h / 2, t.z).setCollisionGroups(groups(GROUP_WORLD, 0xffff)));
    }
  }

  /** A static box you can stand on (platforms, ledges). Returns the collider so it can be moved or removed. */
  addBox(x: number, y: number, z: number, hx: number, hy: number, hz: number, ry = 0): RAPIER.Collider {
    return this.world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) }).setCollisionGroups(groups(GROUP_WORLD, 0xffff)));
  }

  /** Take a collider back out of the world (a lid that opens, a gate that falls). */
  remove(c: RAPIER.Collider): void { this.world.removeCollider(c, false); }

  /** A kinematic platform body (lifts, rafts, sinking stones). */
  addKinematicBox(x: number, y: number, z: number, hx: number, hy: number, hz: number): RAPIER.RigidBody {
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y, z));
    this.world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setCollisionGroups(groups(GROUP_WORLD, 0xffff)).setFriction(1), body);
    return body;
  }

  createPlayer(x: number, y: number, z: number): void {
    this.playerBody = this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y + this.capsuleHalf + this.capsuleR, z));
    this.playerCollider = this.world.createCollider(
      RAPIER.ColliderDesc.capsule(this.capsuleHalf, this.capsuleR).setCollisionGroups(groups(GROUP_PLAYER, GROUP_WORLD | GROUP_PROP)),
      this.playerBody,
    );
    const c = (this.controller = this.world.createCharacterController(0.04));
    c.setUp({ x: 0, y: 1, z: 0 });
    c.setMaxSlopeClimbAngle((56 * Math.PI) / 180);
    c.setMinSlopeSlideAngle((60 * Math.PI) / 180);
    c.enableAutostep(0.5, 0.15, true);
    c.enableSnapToGround(0.45);
    c.setApplyImpulsesToDynamicBodies(true);
    c.setCharacterMass(40);
    c.setSlideEnabled(true);
  }

  /** Move the player's capsule by (dx,dy,dz), sliding along whatever it meets. Returns the movement actually made. */
  movePlayer(dx: number, dy: number, dz: number, snap: boolean): { x: number; y: number; z: number; grounded: boolean } {
    const c = this.controller;
    if (snap) c.enableSnapToGround(0.45); else c.disableSnapToGround();
    const filter = groups(GROUP_PLAYER, GROUP_WORLD | GROUP_PROP);
    c.computeColliderMovement(this.playerCollider, { x: dx, y: dy, z: dz }, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, filter);
    let m = c.computedMovement(), mx = m.x, my = m.y, mz = m.z, grounded = c.computedGrounded();
    // Pressed into a round post, or a post and the ground at once, the controller can give back nothing at all though
    // there is room to one side. Then try the move turned 35 and then 65 degrees either way (as long as the turn still
    // gets on in the asked direction): the hero slides round it instead of stopping dead. A flat wall met square on
    // gives no progress either way and stays a stop.
    const ask = Math.hypot(dx, dz);
    if (ask > 1e-4 && Math.hypot(mx, mz) < ask * 0.2) {
      let best = (mx * dx + mz * dz) / ask;
      for (const a of [0.61, -0.61, 1.13, -1.13]) {
        const co = Math.cos(a), s = Math.sin(a), rx = dx * co - dz * s, rz = dx * s + dz * co;
        c.computeColliderMovement(this.playerCollider, { x: rx, y: dy, z: rz }, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, filter);
        m = c.computedMovement();
        const got = (m.x * dx + m.z * dz) / ask;
        if (got > best + ask * 0.05 && got > ask * 0.15) { best = got; mx = m.x; my = m.y; mz = m.z; grounded = c.computedGrounded(); }
        if (best > ask * 0.5) break;
      }
    }
    const t = this.playerBody.translation();
    this.playerBody.setNextKinematicTranslation({ x: t.x + mx, y: t.y + my, z: t.z + mz });
    return { x: mx, y: my, z: mz, grounded };
  }

  private fitShape: RAPIER.Capsule | null = null;
  /** Whether the player's capsule, feet at (x, y, z), would stand clear of everything solid. */
  fitsPlayer(x: number, y: number, z: number): boolean {
    this.fitShape ??= new RAPIER.Capsule(this.capsuleHalf, this.capsuleR - 0.02);
    const at = { x, y: y + this.capsuleHalf + this.capsuleR + 0.03, z };
    return !this.world.intersectionWithShape(at, IDENTITY, this.fitShape, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, groups(GROUP_PLAYER, GROUP_WORLD | GROUP_PROP), this.playerCollider);
  }

  /**
   * Whether the ground under feet at (x, y, z), within `max` below, is part of the fixed world (not a lift deck,
   * a raft or a rolling barrel). False with no ground there at all.
   */
  groundIsFixed(x: number, y: number, z: number, max = 1.2): boolean {
    this.ray.origin.x = x; this.ray.origin.y = y + 0.3; this.ray.origin.z = z;
    this.ray.dir.x = 0; this.ray.dir.y = -1; this.ray.dir.z = 0;
    const hit = this.world.castRay(this.ray, max + 0.3, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, groups(GROUP_SENSOR, GROUP_WORLD | GROUP_PROP));
    if (!hit) return false;
    const body = hit.collider.parent();
    return !body || body.isFixed();
  }

  teleportPlayer(x: number, y: number, z: number): void {
    const p = { x, y: y + this.capsuleHalf + this.capsuleR, z };
    this.playerBody.setTranslation(p, true);
    this.playerBody.setNextKinematicTranslation(p);
  }

  /** Feet position of the player. */
  playerFeet(out: { x: number; y: number; z: number }): void {
    const t = this.playerBody.translation();
    out.x = t.x; out.y = t.y - this.capsuleHalf - this.capsuleR; out.z = t.z;
  }

  /** Distance to the first solid thing along a ray, or `max` if nothing is hit. */
  raycast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, includePlayer = false): number {
    this.ray.origin.x = ox; this.ray.origin.y = oy; this.ray.origin.z = oz;
    this.ray.dir.x = dx; this.ray.dir.y = dy; this.ray.dir.z = dz;
    const hit = this.world.castRay(this.ray, max, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, groups(includePlayer ? 0xffff : GROUP_SENSOR, GROUP_WORLD | GROUP_PROP));
    return hit ? hit.timeOfImpact : max;
  }

  private ball: RAPIER.Ball | null = null;
  private ballR = 0;
  private sweepFrom = { x: 0, y: 0, z: 0 };
  private sweepDir = { x: 0, y: 0, z: 0 };
  private thin = 0;
  private notThin = (c: RAPIER.Collider): boolean => !(c.shapeType() === RAPIER.ShapeType.Cylinder && c.radius() < this.thin);
  /**
   * How far a ball of radius `r` travels along a ray before it touches something solid, or `max`.
   * Cylinders thinner than `thin` (posts, saplings, folk) are passed through: a lens fades those, it does not flinch from them.
   * `leaving`: a ball that starts touching something and moves away from it is not stopped by it (a camera boom set
   * against a wall it then swings back from). Otherwise a ball that starts in contact stops at once.
   */
  sweep(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, r: number, thin = 0, leaving = false): number {
    if (!this.ball || this.ballR !== r) { this.ball = new RAPIER.Ball(r); this.ballR = r; }
    this.sweepFrom.x = ox; this.sweepFrom.y = oy; this.sweepFrom.z = oz;
    this.sweepDir.x = dx; this.sweepDir.y = dy; this.sweepDir.z = dz;
    this.thin = thin;
    const hit = this.world.castShape(this.sweepFrom, IDENTITY, this.sweepDir, this.ball, 0, max, !leaving, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, groups(GROUP_SENSOR, GROUP_WORLD | GROUP_PROP), undefined, undefined, thin > 0 ? this.notThin : undefined);
    return hit ? hit.time_of_impact : max;
  }

  step(dt: number): void {
    this.world.timestep = Math.min(Math.max(dt, 1 / 240), 1 / 30);
    this.world.step();
  }
}
