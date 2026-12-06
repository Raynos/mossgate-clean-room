// The land's own happenings: things the world starts without being asked.
//   Rain at the Shrine: soft rain over the Hollow, and someone small to share a leaf with.
//   The Stampede: the wild boars gather on the downs, and clear the old wall as one.
//   The Walking Hill: a spirit as big as a hill, striding the east of the zone. Climb on.
//   The long drift: little spirits fall in beside you on a long glide.
//   Morning breaks: the High Beacon catches, and the morning rolls out over the whole zone.
// It also tells the music and the ambience where you are and what is going on.
import * as THREE from 'three';
import { B } from '../art/human';
import { Geo } from '../art/geo';
import { mossSpirit, shelterLeaf, shelterSurface, shrinePlanting, shrinePuddles, shrineRain } from '../art/shrine-garden';
import { reflectScenery } from '../render/water';
import { Boar } from '../art/mounts';
import { clamp, damp, dampAngle, lerp, mulberry32 } from '../core/math';
import { Shape } from '../render/fx';
import { G } from '../render/globals';
import { BODIES } from '../render/contact';
import { toon } from '../render/toon';
import { STAMPEDE_RUN, STAMPEDE_WALL } from '../world/stampede';
import { Encounter, snufferRaidWaves } from './combat/encounters';
import { RaidWatch, type RaidView } from './raidwatch';
import type { Game, GameSystem } from './game';
import type { InteractHandle } from './interact';
import { SkipGate } from './skipgate';
import type { WakeSource } from '../world/maps';

const TAU = Math.PI * 2;
const ease = (t: number): number => t * t * (3 - 2 * t);
const smooth = (a: number, b: number, x: number): number => ease(clamp((x - a) / (b - a), 0, 1));
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion();

// ---------------------------------------------------------------- a little spirit
const spiritGeo: Partial<Record<'shrine' | 'drift', THREE.BufferGeometry>> = {};
let spiritMat: THREE.Material | null = null;
function makeSpirit(home: 'shrine' | 'drift'): THREE.Mesh {
  if (!spiritGeo[home]) { const g = new Geo(); mossSpirit(g, 1, home === 'shrine'); spiritGeo[home] = g.build({ smooth: true }); }
  if (!spiritMat) {
    const mat = toon({ vertexColors: true, rim: 0.32, side: THREE.DoubleSide });
    mat.defines.ALIVE = '';
    spiritMat = mat;
  }
  const m = new THREE.Mesh(spiritGeo[home], spiritMat);
  m.castShadow = true;
  return m;
}

// ---------------------------------------------------------------- the walking hill
/** His round: the high east meadow, over the east road and round the mill pond, where the ground lies easy. */
const HILL_PATH: [number, number][] = [[112, -22], [165, -24], [214, -10], [212, 40], [172, 50], [138, 42], [126, 16]];
const HIP_Y = 17.5, L1 = 11.5, L2 = 12.5, SEAT = new THREE.Vector3(0, 8.1, 7.5);
interface Leg { hip: THREE.Vector3; rest: THREE.Vector3; foot: THREE.Vector3; from: THREE.Vector3; to: THREE.Vector3; t: number; upper: THREE.Mesh; lower: THREE.Mesh; pad: THREE.Mesh; pair: number; side: number }

function buildHillBody(): { body: THREE.BufferGeometry; head: THREE.BufferGeometry; upper: THREE.BufferGeometry; lower: THREE.BufferGeometry; pad: THREE.BufferGeometry } {
  const r = mulberry32(4411);
  const g = new Geo();
  const turf = { color: 0x4a8a36, colorTop: 0x9ccc58, lumpy: 0.045, seed: 3 };
  // the hill: a long green back over an earthen belly hung with roots
  g.sphere(1, [0, 0.4, 0, 0, 0, 0, 12.5, 8, 17], turf, 20, 12);
  g.sphere(1, [0, -0.6, 0, 0, 0, 0, 11.6, 4.2, 16], { color: 0x4d3b2a, colorTop: 0x7a6242, lumpy: 0.05, seed: 5 }, 16, 8);
  for (let i = 0; i < 18; i++) {
    const a = r() * TAU, d = Math.sqrt(r()), x = Math.cos(a) * d * 9, z = Math.sin(a) * d * 13, len = 1.2 + r() * 2.6;
    g.cone(0.2 + r() * 0.2, len, 5, [x, -4.0 + (d * d) * 2.6, z, Math.PI + (r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3], { color: 0x9a7c52, colorTop: 0x6a5238, sway: [0, 1.2] });
  }
  // the tail: a low spur of turf
  g.sphere(1, [0, 0.6, -17.5, 0.2, 0, 0, 4.2, 3, 7], turf, 10, 7);
  // what grows on a hill grows on this one
  const top = (x: number, z: number): number => 0.4 + 8 * Math.sqrt(Math.max(0, 1 - (x / 12.5) ** 2 - (z / 17) ** 2));
  const trees: [number, number, number][] = [[-5, -8, 6.5], [4.5, -10.5, 5.2], [-2, -3, 7.6], [6, -2.5, 5.6], [-7, 1.5, 4.8], [2.5, -13.5, 4.2], [7.5, 3.5, 4.4]];
  for (const [x, z, h] of trees) {
    const y = top(x, z) - 0.4;
    g.cyl(0.22, 0.36, h * 0.66, 6, [x, y, z, 0, r() * 6, (r() - 0.5) * 0.12], { color: 0x4f3826, colorTop: 0x7a5a3c });
    for (let k = 0; k < 3; k++) g.ico(h * (0.3 - k * 0.04), 1, [x + (r() - 0.5) * h * 0.24, y + h * (0.62 + k * 0.17), z + (r() - 0.5) * h * 0.24, 0, r() * 6, 0, 1, 0.82, 1], { color: [0x3f8a3a, 0x58a544, 0x7cc04a][k], colorTop: 0xb4dc66, lumpy: 0.12, seed: k + 1, sway: [0.3, 1] });
  }
  for (const [x, z, h] of [[3, 3, 2.6], [-3.5, 4.5, 2.0], [0.5, -7, 3.2]] as [number, number, number][]) {
    g.box(0.9, h, 0.55, [x, top(x, z) + h / 2 - 0.5, z, 0.05, r() * 6, 0.07], { color: 0x8f8d80, colorTop: 0xb8b3a0, lumpy: 0.08, seed: h * 10 | 0 });
  }
  // a wayside lantern on a crooked post, and three small passengers
  { const x = -1.5, z = 8.5, y = top(x, z) - 0.3; g.cyl(0.07, 0.09, 2.6, 5, [x, y, z, 0, 0, 0.04], { color: 0x4f3826 }); g.box(0.7, 0.07, 0.07, [x + 0.2, y + 2.55, z], { color: 0x4f3826 }); g.cyl(0.14, 0.16, 0.34, 6, [x + 0.5, y + 2.1, z], { color: 0xffc66e, glow: 1.6 }); }
  for (const [x, z, ry] of [[3.4, 9.5, 0.4], [-4.2, 8.2, -0.5], [1.2, 12.2, 0.1]] as [number, number, number][]) { g.push().move(x, top(x, z) - 0.25, z).rot(0, ry, 0); mossSpirit(g, 1.5); g.pop(); }
  for (let i = 0; i < 40; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * 0.92, x = Math.cos(a) * d * 12, z = Math.sin(a) * d * 16.5;
    g.cone(0.14, 0.5 + r() * 0.5, 4, [x, top(x, z) - 0.1, z, 0, r() * 6, 0], { color: 0x4f9038, colorTop: [0xb4dc66, 0xf2e27a, 0xf0a8c8][i % 3], sway: [0.2, 1] });
  }
  const body = g.build({ smooth: true });

  // the head: an old kind face of mossy stone, with lamps for eyes
  const hd = new Geo();
  hd.sphere(1, [0, 0, 0, 0, 0, 0, 5.2, 4.3, 5], { color: 0x7d7b70, colorTop: 0xb5b09c, lumpy: 0.05, seed: 9 }, 14, 10);
  hd.sphere(1, [0, 2.2, -0.6, 0, 0, 0, 5.4, 2.6, 5.2], { color: 0x4a8a36, colorTop: 0x9ccc58, lumpy: 0.06, seed: 11 }, 12, 6);
  for (const sx of [-1, 1]) {
    hd.sphere(0.85, [sx * 2.1, 0.5, 4.25, 0, 0, 0, 1, 1, 0.5], { color: 0xffd98a, glow: 1.8 });
    hd.sphere(0.36, [sx * 2.1, 0.45, 4.7, 0, 0, 0, 1, 1.25, 0.5], { color: 0x2a2018 });
    hd.box(2.3, 0.5, 0.9, [sx * 2.1, 1.55, 4.2, 0.25, 0, sx * -0.12], { color: 0x6e6f68, colorTop: 0x8f8d80, lumpy: 0.1, seed: 13 + sx });
    hd.box(0.8, 2.6, 0.7, [sx * 3.7, 4.2, -0.4, 0, 0, sx * -0.28], { color: 0x8f8d80, colorTop: 0xc0bba8, lumpy: 0.1, seed: 17 + sx });
    hd.sphere(0.7, [sx * 3.4, -0.9, 3.6, 0, 0, 0, 1, 0.6, 0.5], { color: 0xd9a090 });
  }
  hd.sphere(1, [0, -0.2, 4.6, 0, 0, 0, 1.1, 0.9, 0.9], { color: 0x8f8d80, colorTop: 0xa8a493, lumpy: 0.05, seed: 21 });
  for (let i = -3; i <= 3; i++) hd.box(0.5, 0.2, 0.3, [i * 0.5, -1.9 - Math.cos(i * 0.5) * 0.35 + 0.35, 4.55 - Math.abs(i) * 0.12, 0, 0, i * -0.14], { color: 0x3a3630 });
  for (let i = 0; i < 9; i++) hd.cone(0.3, 1.6 + r() * 1.6, 5, [(r() - 0.5) * 6, -3.4 - r() * 0.8, 2.2 + r() * 1.6, Math.PI, 0, 0], { color: 0x4d8436, colorTop: 0xa3cf62, sway: [0, 1] });
  const head = hd.build({ smooth: true });

  const limb = (len: number, r0: number, r1: number, seed: number): THREE.BufferGeometry => {
    const l = new Geo();
    l.cyl(r1, r0, len, 9, [0, 0, 0], { color: 0x5d5346, colorTop: 0x8a8573, lumpy: 0.16, seed });
    l.sphere(r0 * 1.25, [0, 0, 0], { color: 0x4a8a36, colorTop: 0x8cc050, lumpy: 0.12, seed: seed + 1 }, 9, 7);
    for (let i = 0; i < 5; i++) { const a = i * 1.9 + seed; l.sphere(r0 * 0.5, [Math.cos(a) * r0 * 0.8, len * (0.2 + 0.15 * i), Math.sin(a) * r0 * 0.8, 0, 0, 0, 1, 1.4, 1], { color: 0x4a8a36, colorTop: 0x9ccc58, lumpy: 0.08, seed: seed + i }); }
    return l.build({ smooth: true });
  };
  const pg = new Geo();
  pg.cyl(2.3, 2.9, 1.6, 10, [0, 0, 0], { color: 0x6e6f68, colorTop: 0x9a9686, lumpy: 0.25, seed: 31 });
  for (let i = 0; i < 4; i++) { const a = -0.9 + i * 0.6; pg.sphere(0.8, [Math.sin(a) * 2.5, 0.5, Math.cos(a) * 2.5, 0, 0, 0, 1, 0.8, 1.2], { color: 0x8f8d80, colorTop: 0xb5b09c, lumpy: 0.1, seed: 33 + i }); }
  pg.sphere(2.4, [0, 1.6, 0, 0, 0, 0, 1, 0.35, 1], { color: 0x4a8a36, colorTop: 0x8cc050, lumpy: 0.04, seed: 37 });
  return { body, head, upper: limb(L1, 2.5, 1.9, 41), lower: limb(L2, 1.9, 2.3, 51), pad: pg.build({ smooth: true }) };
}

// ================================================================ the system
export class Happenings implements GameSystem {
  private t = 0;
  private audioT = 0;
  private checkT = 2;

  // rain at the shrine
  private rainOn = false; private rain = 0; private rainT = 0; private rainCool = 70;
  private shrine = new THREE.Vector3(); private spiritHome = new THREE.Vector3();
  private spirit: THREE.Mesh | null = null; private spiritIn = 0;
  private leaf: THREE.Mesh | null = null;
  private garden: THREE.Mesh;
  private puddles: THREE.Mesh;
  /** a fresh walk gives the hero back from a wonder once its beat has played */
  private skip = new SkipGate();
  private shelterT = -1; private shelterAt = new THREE.Vector3(); private shelterYaw = 0;

  // morning breaks
  private clearAir = 0;
  private mornT = -1; private mornAt = new THREE.Vector3(); private mornWake: WakeSource | null = null; private mornTod = 0;

  // the snuffer raid on the Gate Brazier
  private raid: Encounter | null = null; private raidCool = 45;
  /** when a raid may start, and Wren's relighting after one nobody answers (raidwatch.ts) */
  private watch = new RaidWatch();

  // the long drift
  private drift: { m: THREE.Mesh; puff: THREE.Mesh; k: number; a: number; r: number; h: number; ph: number }[] = [];
  private driftK = 0;

  // the stampede
  private herd: { b: Boar; lat: number; lag: number; ph: number; y: number }[] = [];
  private herdState: 'none' | 'gather' | 'paw' | 'run' | 'scatter' = 'none';
  private herdU = 0; private herdT = 0; private herdCool = 40; private herdV = 0; private herdRode = false; private herdCine = 0; private herdHint = 0; private herdDrum = 0;
  private herdDir = new THREE.Vector3(); private herdMid = new THREE.Vector3();
  private runLen: number[] = []; private runTotal = 0; private wallU = 0;

  // the walking hill
  private hill: THREE.Group | null = null; private hillHead!: THREE.Mesh; private legs: Leg[] = [];
  private hillPos = new THREE.Vector3(); private hillYaw = 0; private hillU = 0; private hillLen: number[] = []; private hillTotal = 0; private hillDrop = 0;
  private hillRide: 'no' | 'up' | 'ride' | 'down' = 'no'; private hillT = 0; private hillFrom = new THREE.Vector3(); private hillHandle: InteractHandle | null = null; private hillAt = new THREE.Vector3(1e9, 0, 0);
  private hillStop = 0;

  constructor(private g: Game) {
    const H = g.world.H;
    const s = g.world.spots.get('poi:shrine');
    this.shrine.set(s ? s.x : -24, s ? s.y : H.h(-24, -20), s ? s.z : -20);
    // the small one waits a few steps out from the shrine, on open moss
    { const a = Math.atan2(-this.shrine.x, -this.shrine.z) - 1.25, x = this.shrine.x + Math.sin(a) * 3.6, z = this.shrine.z + Math.cos(a) * 3.6; this.spiritHome.set(x, H.h(x, z), z); }
    this.garden = shrinePlanting(H, this.spiritHome);
    const pools = shrinePuddles(H, this.spiritHome);
    this.puddles = pools.mesh;
    g.world.grass.setWetSoil(pools.wetSoil, this.spiritHome, pools.span);
    this.puddles.add(shrineRain(H, this.spiritHome));
    this.puddles.visible = false;
    g.world.registerReflectingPatch?.(this.puddles, new THREE.Sphere(this.spiritHome.clone(), 9.7));
    reflectScenery(this.garden);
    reflectScenery(g.player.rig.root);
    g.engine.scene.add(this.garden, this.puddles);
    g.interact.add({
      id: 'happening:rain', x: this.spiritHome.x, y: this.spiritHome.y, z: this.spiritHome.z, radius: 3, priority: 2.5, reachY: 3,
      prompt: () => (this.rainOn && this.shelterT < 0 && this.spiritIn > 0.9 && !g.player.override ? { label: 'Share your leaf', sub: 'Someone small is getting wet', icon: 'talk' } : null),
      act: () => this.startShelter(),
    });

    // the stampede's line
    let acc = 0;
    for (let i = 0; i < STAMPEDE_RUN.length; i++) { if (i) acc += Math.hypot(STAMPEDE_RUN[i][0] - STAMPEDE_RUN[i - 1][0], STAMPEDE_RUN[i][1] - STAMPEDE_RUN[i - 1][1]); this.runLen.push(acc); }
    this.runTotal = acc;
    { let best = 1e9; for (let u = 0; u < acc; u += 0.5) { const p = this.runAt(u, _a); const d = Math.hypot(p.x - STAMPEDE_WALL.x, p.z - STAMPEDE_WALL.z); if (d < best) { best = d; this.wallU = u; } } }

    // the walking hill's round
    acc = 0;
    for (let i = 0; i <= HILL_PATH.length; i++) { const a = HILL_PATH[(i + HILL_PATH.length - 1) % HILL_PATH.length], b = HILL_PATH[i % HILL_PATH.length]; if (i) acc += Math.hypot(b[0] - a[0], b[1] - a[1]); this.hillLen.push(acc); }
    this.hillTotal = acc;
    this.hillU = (Date.now() / 1000 * 3.2) % this.hillTotal;

    // once the morning has broken it stays broken
    if (g.sim.hasFlag('morning_broke')) { g.world.map.baseWake = 1; g.world.map.dirty = true; }
    g.bus.on('fireLit', (e) => { if (e.id === 'beacon_ridge' && e.first && !g.sim.hasFlag('morning_broke') && this.mornT < 0) this.startMorning(); });

    g.bus.on('playerDied', () => { if (this.shelterT >= 0) this.endShelter(false); if (this.hillRide !== 'no') this.leaveHill(); });

    // the raid: none for five minutes of play after the zone-complete card; what its snuffers put out, Wren relights if nobody answers
    g.bus.on('questCompleted', (e) => { if (e.quest === 'main_last_ember') this.watch.ended(); });
    g.foes.combat.events.on('fireSnuffedBy', ({ enemy, fire }) => { if (this.raid && enemy.group === this.raid.group) this.watch.snuff(fire); });
  }

  // ------------------------------------------------------------ what the music hears
  private feedAudio(real: number): void {
    this.audioT -= real;
    if (this.audioT > 0) return;
    this.audioT = 0.25;
    const g = this.g, w = g.world, p = g.player.pos;
    let fight = 0;
    for (const e of g.foes.combat.enemies) if (e.aggro && e.state !== 'dead' && Math.abs(e.y - p.y) < 14 && (e.x - p.x) ** 2 + (e.z - p.z) ** 2 < 1600) fight++;
    let wet = 0;
    for (let i = 0; i < 5; i++) {
      const x = p.x + (i ? Math.cos(i * 1.57) * 9 : 0), z = p.z + (i ? Math.sin(i * 1.57) * 9 : 0);
      const lvl = w.under ? w.caves.waterAt(x, z) : w.waterAt(x, z), floor = w.under ? w.H.floorAt(x, z) : w.H.h(x, z);
      if (lvl > floor + 0.05 && Math.abs(lvl - p.y) < 8) wet++;
    }
    const asleep = w.under ? 0 : 1 - w.map.wakeAt(p.x, p.z);
    g.audio.setScene({
      zone: g.zone, under: w.under, timeOfDay: w.sky.tod, morning: w.under ? 0.5 : 1 - asleep, rain: this.rain,
      wind: clamp(0.22 + (p.y - 236) / 320 + this.rain * 0.2, 0.1, 0.95), mist: Math.max(w.sky.mistfall, asleep * 0.4),
      nearWater: wet / 5, combat: Math.min(1, fight / 2), boss: !!g.foes.bossOnBar, hub: g.zone === 'hollow',
    });
  }

  // ------------------------------------------------------------ rain at the shrine
  private updateRain(dt: number, real: number): void {
    const g = this.g, w = g.world, p = g.player.pos, q = g.quests;
    this.rainCool -= dt;
    if (!this.rainOn) {
      const near = Math.hypot(p.x - this.shrine.x, p.z - this.shrine.z) < 170;
      const st = q.status('happening_rain_shrine');
      if (this.rainCool <= 0 && near && !w.under && (st === 'available' || st === 'active') && g.sim.hasFlag('got_first_flame') && g.sim.state.mistfall !== 'active' && !g.player.override && g.player.alive) {
        this.rainOn = true; this.rainT = 0;
        if (st === 'available') q.accept('happening_rain_shrine');
        g.bus.emit('toast', { text: 'Soft rain is falling on the Moss Shrine.', kind: 'quest' });
      }
    } else {
      this.rainT += dt;
      // nobody came: the shower passes, and comes round again another day
      if (this.shelterT < 0 && (this.rainT > 260 || w.under && this.rainT > 30)) { this.rainOn = false; this.rainCool = 300; }
    }
    this.rain = damp(this.rain, this.rainOn ? 1 : 0, this.rainOn ? 0.35 : 0.5, dt);
    w.sky.overcast = this.rain;
    const nearGarden = !w.under && p.distanceToSquared(this.spiritHome) < 70 * 70;
    this.garden.visible = nearGarden;
    this.puddles.visible = nearGarden && this.rain > .025;
    if (this.rain > 0.02 && !w.under) {
      // (a shower, not a few drops: at 420 a second a phone's narrow frame held three or four streaks. One in three
      // falls close to the lens and is drawn fatter, so there is rain in front of the hero as well as behind)
      const c = g.cam.pos, fx = w.particles, n = this.rain * real * 1050;
      for (let i = Math.floor(n + Math.random()); i > 0; i--) {
        const near = i % 3 === 0;
        const a = Math.random() * TAU, r = near ? 1.5 + Math.random() * 5 : Math.sqrt(Math.random()) * 17, sz = near ? 0.046 : 0.062 + Math.random() * 0.04;
        fx.emit({ x: c.x + Math.cos(a) * r, y: c.y + 7 + Math.random() * 5, z: c.z + Math.sin(a) * r, vx: 1.6, vy: -21, vz: 0.6, life: 0.62, size: sz, sizeEnd: sz, color: 0xdce9ff, alpha: near ? 0.32 : 0.46 + Math.random() * 0.15, gravity: 0, drag: 0, shape: Shape.Rain, stretch: 9, lit: false });
      }
      for (let i = Math.floor(this.rain * real * 64 + Math.random()); i > 0; i--) {
        const a = Math.random() * TAU, r = 1.5 + Math.sqrt(Math.random()) * 11, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
        fx.emit({ x, y: w.H.h(x, z) + 0.08, z, vx: 0, vy: 0, vz: 0, life: 0.34, size: 0.05, sizeEnd: 0.55, color: 0xe6f0ff, alpha: 0.5, gravity: 0, drag: 0, shape: Shape.Ring, lit: false, flat: true });
      }
    }

    // the small one, out in the wet
    const want = this.rainOn || this.shelterT >= 0 ? 1 : 0;
    this.spiritIn = damp(this.spiritIn, want, 3, dt);
    if (this.spiritIn > 0.01 && !this.spirit) {
      this.spirit = makeSpirit('shrine');
      reflectScenery(this.spirit);
      const body = { root: this.spirit, girth: 0.39 };
      this.spirit.addEventListener('added', () => BODIES.add(body));
      this.spirit.addEventListener('removed', () => BODIES.delete(body));
      this.spirit.position.copy(this.spiritHome);
      g.engine.scene.add(this.spirit);
    }
    if (this.spirit) {
      this.spirit.visible = this.spiritIn > 0.01;
      if (this.shelterT < 0) {
        const s = this.spirit, k = ease(clamp(this.spiritIn, 0, 1));
        const shiver = Math.sin(this.t * 31) * 0.02;
        s.position.set(this.spiritHome.x + shiver, this.spiritHome.y, this.spiritHome.z);
        s.scale.set(k * (1 + shiver * 2), k * (0.92 + Math.sin(this.t * 2.2) * 0.04), k);
        s.rotation.y = Math.atan2(p.x - s.position.x, p.z - s.position.z);
        if (this.rainOn && this.spiritIn > 0.9 && Math.hypot(p.x - s.position.x, p.z - s.position.z) < 26) g.hud.tag(s.position.x, s.position.y + 1.05, s.position.z, { name: 'A small wet spirit', cls: '', con: 'green' });
        if (this.rainOn) g.hud.dots.push({ x: this.spiritHome.x, z: this.spiritHome.z, kind: 'quest' });
      }
    }
    if (this.shelterT >= 0) this.updateShelter(dt);
  }

  private startShelter(): void {
    const g = this.g, p = g.player;
    if (this.shelterT >= 0 || !this.spirit) return;
    this.shelterT = 0; this.skip.reset();
    // stand a step from the small one, facing out over the Hollow
    const dx = -this.spiritHome.x, dz = -this.spiritHome.z, d = Math.hypot(dx, dz) || 1;
    this.shelterYaw = Math.atan2(dx, dz);
    const sx = this.spiritHome.x - (dz / d) * 0.95, sz = this.spiritHome.z + (dx / d) * 0.95;
    this.shelterAt.set(sx, g.world.H.h(sx, sz), sz);
    const from = p.pos.clone();
    let t = 0;
    // held in the scene, so nothing lands on a hero who cannot move (Player.frozen: no harm, no prompts)
    p.frozen = true;
    p.override = (dt) => {
      t += dt;
      const k = ease(clamp(t / 0.7, 0, 1));
      const x = lerp(from.x, this.shelterAt.x, k), z = lerp(from.z, this.shelterAt.z, k), y = g.world.H.h(x, z);
      p.vel.set(0, 0, 0); p.pos.set(x, y, z); p.yaw = dampAngle(p.yaw, this.shelterYaw, 8, dt);
      g.physics.teleportPlayer(x, y, z); g.physics.step(dt);
      p.grounded = true;
    };
    if (!this.leaf) {
      this.leaf = shelterLeaf();
      reflectScenery(this.leaf);
      g.engine.scene.add(this.leaf);
    }
    g.player.rig.bones[B.WeapL].getWorldPosition(this.leaf.position);
    this.leaf.rotation.y = this.shelterYaw;
    this.leaf.scale.setScalar(0.001);
    this.leaf.visible = true;
    g.hud.hidden(true);
    this.shelterLens(0);
    g.cam.cineShot(_a, _b, 38, 1.4);
    g.sfx('ui_open');
  }

  private updateShelter(dt: number): void {
    const g = this.g, t = (this.shelterT += dt), s = this.spirit!, leaf = this.leaf!;
    const dx = -this.spiritHome.x, dz = -this.spiritHome.z, d = Math.hypot(dx, dz) || 1;
    leaf.scale.setScalar(clamp(t < 8.6 ? (t - 0.5) / 0.7 : 1 - (t - 8.6) / 0.5, 0.001, 1) * (1 + Math.sin(clamp((t - 0.5) / 0.7, 0, 1) * Math.PI) * 0.15));
    g.player.anim.shelter = clamp((t - 0.26) / 0.7, 0, 1) * clamp((9.05 - t) / 0.55, 0, 1);
    g.player.rig.bones[B.WeapL].getWorldPosition(leaf.position);
    // three small hops in under the leaf, then a contented settle
    const hop = clamp((t - 1.3) / 1.5, 0, 1), tx = this.spiritHome.x - (dz / d) * 0.32, tz = this.spiritHome.z + (dx / d) * 0.32;
    const settle = clamp((t - 2.9) / 0.6, 0, 1);
    const x = lerp(this.spiritHome.x, tx, ease(hop)), z = lerp(this.spiritHome.z, tz, ease(hop));
    s.position.set(x, g.world.H.h(x, z) + Math.abs(Math.sin(hop * Math.PI * 3)) * 0.28 * (1 - settle), z);
    s.rotation.y = dampAngle(s.rotation.y, this.shelterYaw + Math.sin(t * 0.9) * 0.25 * settle, 5, dt);
    const sq = 1 + Math.sin(t * 2.4) * 0.05 * settle;
    s.scale.set(1 / sq, sq, 1 / sq);
    // rain on the leaf
    const fx = g.world.particles;
    if (this.rain > 0.2 && leaf.scale.x > 0.6) for (let i = Math.floor(dt * 27 + Math.random()); i > 0; i--) {
      const spill = Math.random() < 0.38;
      const angle = spill ? Math.floor(Math.random() * 8) * TAU / 8 : Math.random() * TAU;
      const sample = shelterSurface(angle, spill ? 1 : Math.sqrt(Math.random()));
      const drop = leaf.localToWorld(_c.set(...sample));
      fx.emit({ x: drop.x, y: drop.y + (spill ? -0.04 : 0.02), z: drop.z,
        vx: spill ? 0.04 : Math.cos(angle) * 0.55, vy: spill ? -0.9 : 0.65, vz: spill ? 0 : Math.sin(angle) * 0.55,
        life: spill ? 0.55 : 0.22, size: spill ? 0.033 : 0.024, sizeEnd: 0.014, color: 0xdaf2ee,
        alpha: 0.68, gravity: 10, drag: 0, shape: spill ? Shape.Drop : Shape.Soft, lit: false });
    }
    if (settle > 0.9 && Math.random() < dt * 1.6) fx.emit({ x: s.position.x, y: s.position.y + 0.9, z: s.position.z, vx: (Math.random() - 0.5) * 0.3, vy: 0.7, vz: (Math.random() - 0.5) * 0.3, life: 1.1, size: 0.16, sizeEnd: 0.05, color: 0xffe9a0, glow: 2, alpha: 0.9, gravity: -0.2, drag: 1, shape: Shape.Star, additive: true });
    // a slow push in
    this.shelterLens(t);
    g.cam.cineMove(_a, _b);
    if (t > 2.6 && t - dt <= 2.6) g.hud.banner('A wonder', 'Rain at the Shrine', '', true);
    if (t > 5.6 && this.rainOn) { this.rainOn = false; this.rainCool = 1e9; }
    if (t > 9.1 || this.skip.update(dt, g.input.moving)) this.endShelter(true);
  }

  private shelterLens(t: number): void {
    const x = (this.shelterAt.x + this.spiritHome.x) / 2, z = (this.shelterAt.z + this.spiritHome.z) / 2;
    const forwardX = Math.sin(this.shelterYaw), forwardZ = Math.cos(this.shelterYaw);
    const narrow = 1 - smooth(0.46, 0.88, this.g.engine.camera.aspect);
    const back = 4.52 - Math.min(t, 8) * 0.08 + narrow * 0.40, aim = 0.22 - narrow * 0.24;
    _a.set(x + forwardX * back - forwardZ * 1.3, this.shelterAt.y + 1.0 + t * 0.03, z + forwardZ * back + forwardX * 1.3);
    _b.set(x + forwardZ * aim, this.shelterAt.y + 1.24, z - forwardX * aim);
  }

  private endShelter(done: boolean): void {
    const g = this.g;
    this.shelterT = -1;
    g.player.anim.shelter = 0;
    if (this.leaf) this.leaf.visible = false;
    g.player.override = null; g.player.frozen = false;
    g.hud.hidden(false);
    g.cam.cineEnd(1.3);
    if (done) {
      this.rainOn = false; this.rainCool = 1e9;
      g.world.particles.leaves(this.spiritHome.x, this.spiritHome.y + 0.6, this.spiritHome.z, 14, 0x9ccc58);
      g.audio.stinger('discover');
      if (!g.sim.hasFlag('rain_at_shrine')) g.bus.emit('flagSet', { flag: 'rain_at_shrine' });
    }
  }

  // ------------------------------------------------------------ morning breaks
  private startMorning(): void {
    const g = this.g, p = g.player, f = g.world.fires.fires.get('beacon_ridge');
    if (!f) return;
    this.mornAt.copy(f.pos); this.mornT = 0; this.mornTod = g.world.sky.tod; this.skip.reset();
    const at = p.pos.clone();
    // pinned at the beacon for the whole shot: the gale crows round the High Beacon killed a hero who could not
    // dodge, and he woke still pinned there. Frozen, nothing lands on him (Player.frozen)
    p.frozen = true;
    p.override = (dt) => { p.vel.set(0, 0, 0); p.pos.copy(at); g.physics.teleportPlayer(at.x, at.y, at.z); g.physics.step(dt); p.grounded = true; };
    g.hud.hidden(true);
  }

  private updateMorning(dt: number): void {
    // clear air lingers a minute after the morning, then the day's own haze comes back
    if (this.clearAir > 0) { if (this.mornT < 0) this.clearAir = Math.max(0, this.clearAir - dt / 70); G.uFog.value.x = lerp(0.0015, 0.00085, this.clearAir); }
    if (this.mornT < 0) return;
    const g = this.g, w = g.world, f = this.mornAt, t = (this.mornT += dt);
    // the morning itself: one great light walking out from the beacon to every wall of the zone
    if (t > 1.2 && !this.mornWake) { this.mornWake = { x: f.x, z: f.z, radius: 780, grow: 0 }; w.map.wake.push(this.mornWake); }
    if (this.mornWake) {
      const k = clamp((t - 1.2) / 9, 0, 1);
      this.mornWake.grow = k * k * (3 - 2 * k) * 0.94 + k * 0.06; w.map.dirty = true;
      G.uWave.value.set(f.x, f.z, this.mornWake.radius * this.mornWake.grow * 0.8, Math.min(1, k * 6) * (1 - smooth(0.78, 1, k)));
      // and behind it the air is washed clean
      this.clearAir = Math.max(this.clearAir, smooth(0.15, 0.8, k));
    }
    // whatever the hour was, it is first light now
    { const k = ease(clamp((t - 0.6) / 7, 0, 1)); let d = 0.287 - this.mornTod; d -= Math.round(d); w.sky.tod = (((this.mornTod + d * k) % 1) + 1) % 1; }
    // from behind the fire, rising, looking past it down over everything
    const dl = Math.hypot(f.x, f.z) || 1, dx = -f.x / dl, dz = -f.z / dl, k = ease(clamp(t / 10.5, 0, 1)), sw = Math.sin(k * 1.5) * 11;
    _a.set(f.x - dx * (11 + k * 24) - dz * sw, f.y + 2.5 + k * 15, f.z - dz * (11 + k * 24) + dx * sw);
    _b.set(f.x + dx * (40 + k * 150), f.y - 16 - k * 95, f.z + dz * (40 + k * 150));
    if (t - dt <= 0) g.cam.cineShot(_a, _b, 56, 1.3); else g.cam.cineMove(_a, _b);
    if (t > 2.4 && t - dt <= 2.4) { g.hud.banner('A wonder', 'Morning Breaks', '', true); g.cam.shake(0.25); }
    // sparks off the beacon, carried out over the land
    if (Math.random() < dt * 26) w.particles.emit({ x: f.x + (Math.random() - 0.5) * 2, y: f.y + 1 + Math.random() * 2, z: f.z + (Math.random() - 0.5) * 2, vx: dx * (5 + Math.random() * 6), vy: 1.5 + Math.random() * 2.5, vz: dz * (5 + Math.random() * 6), life: 2.2, size: 0.3, sizeEnd: 0.04, color: 0xffd98a, glow: 2.5, alpha: 0.95, gravity: -0.4, drag: 0.4, shape: Shape.Star, additive: true });
    const walk = this.skip.update(dt, g.input.moving) && t > 3;
    if (t > 11.2 || walk || (t > 3 && g.input.pressed('jump'))) {
      this.mornT = -1;
      if (this.mornWake) { const i = w.map.wake.indexOf(this.mornWake); if (i >= 0) w.map.wake.splice(i, 1); this.mornWake = null; }
      w.map.baseWake = 1; w.map.dirty = true; G.uWave.value.w = 0;
      g.cam.cineEnd(1.6); g.hud.hidden(false); g.player.override = null; g.player.frozen = false;
    }
  }

  // ------------------------------------------------------------ the snuffer raid
  /** What the raid sees of the hero: how far from the Gate Brazier, and free to answer it. */
  private raidView(): RaidView {
    const g = this.g, p = g.player, f = g.world.fires.fires.get('hollow_gate');
    return {
      dist: f ? Math.hypot(p.pos.x - f.pos.x, p.pos.z - f.pos.z) : 1e9,
      free: !g.paused && !g.input.blocked && !g.windows?.isOpen && !p.override && !g.world.under && !g.travel.riding && !g.travel.gliding,
      gateLit: !!f?.lit,
      alive: p.alive && !g.sim.isDead(),
    };
  }

  /** A raid nobody answered is over: Wren puts back every fire its snuffers put out. */
  private wrenRelights(): void {
    const g = this.g, ids = this.watch.relight().filter((id) => g.world.fires.light(id, false, true));
    if (ids.length) g.hud.subtitle('Wren', ids.length > 1 ? 'Snuffers at the braziers again. I’ve relit them; they don’t like a broom.' : 'Snuffers at the brazier again. I’ve relit it; they don’t like a broom.', 5);
  }

  private updateRaid(dt: number): void {
    const g = this.g, p = g.player, v = this.raidView();
    this.watch.tick(dt, v);
    if (this.raid) {
      this.raid.update(dt, p.target);
      if (this.raid.state === 'running' && this.watch.unanswered(dt, v)) {
        // the hero has gone and stayed gone: the raiders go too
        this.raid.abort();
        this.raidCool = 150;
        this.wrenRelights();
      }
      if (this.raid.state !== 'running') this.raid = null;
      return;
    }
    this.raidCool -= dt;
    if (this.raidCool > 0) return;
    this.raidCool = 4;
    const st = g.quests.status('happening_snuffer_raid');
    if (st !== 'available' && st !== 'active') return;
    if (g.world.sky.mistfall > 0.05 || this.rain > 0.05) return;
    if (!this.watch.mayStart(v)) return;
    const f = g.world.fires.fires.get('hollow_gate')!;
    // not on top of another fight
    for (const e of g.foes.combat.enemies) if (e.state !== 'dead' && e.state !== 'idle' && e.state !== 'wander' && (e.x - p.pos.x) ** 2 + (e.z - p.pos.z) ** 2 < 900) return;
    if (st === 'available') g.quests.accept('happening_snuffer_raid');
    const x = f.pos.x, z = f.pos.z, y = g.world.H.h(x, z);
    const enc = new Encounter(g.foes.combat, { waves: snufferRaidWaves(g.sim.state.level), x, y, z, radius: 18, group: 'raid', delay: 2.5 });
    enc.events.on('waveStarted', (e) => {
      if (e.bark) g.hud.subtitle('', e.bark, 4.5);
      g.sfx('countdown_go', x, y, z, 0.7, 0.7);
      g.world.particles.ring(x, y + 0.3, z, 0xb49cff, 20, 0.8, 1.6);
    });
    enc.events.on('waveCleared', () => { g.world.particles.ring(x, y + 0.3, z, 0xffc66e, 16, 0.7, 2.2); });
    enc.events.on('done', () => {
      g.audio.stinger('victory');
      g.hud.banner('A happening', 'The Gate Brazier holds', 'Wren will want to hear of it', true);
      this.raidCool = 240;
    });
    enc.events.on('failed', () => { this.raidCool = 150; this.wrenRelights(); });
    this.watch.begin();
    this.raid = enc;
    g.hud.banner('A happening', 'Snuffer Raid', 'Drive them off the Gate Brazier', false);
    g.audio.stinger('mistfall');
    g.cam.shake(0.2);
    enc.start();
  }

  // ------------------------------------------------------------ the long drift
  private updateDrift(dt: number): void {
    const g = this.g, tr = g.travel, p = g.player.pos;
    const want = tr.gliding && tr.glideT > 1.4 ? 1 : 0;
    this.driftK = damp(this.driftK, want, want ? 1.2 : 3, dt);
    if (this.driftK < 0.01) { for (const d of this.drift) { d.m.visible = false; d.puff.visible = false; } return; }
    if (!this.drift.length) {
      const pg = new Geo();
      pg.cyl(0.012, 0.012, 0.75, 4, [0, 0.12, 0], { color: 0xd8d0b8 });
      for (let i = 0; i < 14; i++) { const a = i * 2.4, e = 0.25 + (i % 5) * 0.14; pg.cone(0.05, 0.4, 4, [Math.cos(a) * 0.14 * e * 3, 0.85 + Math.sin(e * 3) * 0.1, Math.sin(a) * 0.14 * e * 3, Math.sin(a) * e * 1.6, 0, -Math.cos(a) * e * 1.6], { color: 0xfff8e6, colorTop: 0xffffff, glow: 0.5 }); }
      const puffGeo = pg.build(), puffMat = toon({ vertexColors: true, rim: 0.7, side: THREE.DoubleSide, noShadow: true });
      for (let i = 0; i < 6; i++) {
        const m = makeSpirit('drift'), puff = new THREE.Mesh(puffGeo, puffMat);
        g.engine.scene.add(m, puff);
        this.drift.push({ m, puff, k: 0, a: (i / 6) * TAU + 0.5, r: 1.9 + (i % 3) * 0.95, h: -0.9 + (i % 4) * 0.7, ph: i * 1.7 });
      }
    }
    const yaw = g.player.yaw, fx = g.world.particles;
    this.drift.forEach((d, i) => {
      d.k = damp(d.k, this.driftK > 0.5 && this.t % 60 > -1 ? clamp(this.driftK * 2 - i * 0.12, 0, 1) : 0, 2.5, dt);
      const a = d.a + Math.sin(this.t * 0.4 + d.ph) * 0.35 + yaw;
      const x = p.x + Math.sin(a) * d.r, z = p.z + Math.cos(a) * d.r, y = p.y + 1.1 + d.h + Math.sin(this.t * 1.3 + d.ph) * 0.35;
      d.m.visible = d.puff.visible = d.k > 0.01;
      const s = 0.8 * ease(d.k);
      d.m.position.set(x, y, z); d.m.scale.setScalar(s); d.m.rotation.set(Math.sin(this.t * 1.1 + d.ph) * 0.2, yaw + Math.sin(this.t * 0.7 + d.ph) * 0.6, Math.sin(this.t * 0.9 + d.ph) * 0.2);
      d.puff.position.set(x, y + 0.62 * s, z); d.puff.scale.setScalar(s * 1.5); d.puff.rotation.y = this.t * 0.6 + d.ph;
      if (d.k > 0.8 && Math.random() < dt * 2.2) fx.emit({ x, y: y + 0.3, z, vx: 0, vy: -0.3, vz: 0, life: 1.1, size: 0.14, sizeEnd: 0.02, color: 0xfff2c0, glow: 2, alpha: 0.9, gravity: 0, drag: 1, shape: Shape.Star, additive: true });
    });
  }

  // ------------------------------------------------------------ the stampede
  private runAt(u: number, out: THREE.Vector3): THREE.Vector3 {
    const R = STAMPEDE_RUN, L = this.runLen;
    if (u <= 0) { const dx = R[1][0] - R[0][0], dz = R[1][1] - R[0][1], d = Math.hypot(dx, dz); return out.set(R[0][0] + (dx / d) * u, 0, R[0][1] + (dz / d) * u); }
    if (u >= this.runTotal) { const n = R.length - 1, dx = R[n][0] - R[n - 1][0], dz = R[n][1] - R[n - 1][1], d = Math.hypot(dx, dz), e = u - this.runTotal; return out.set(R[n][0] + (dx / d) * e, 0, R[n][1] + (dz / d) * e); }
    let i = 1;
    while (L[i] < u) i++;
    const k = (u - L[i - 1]) / (L[i] - L[i - 1]);
    return out.set(lerp(R[i - 1][0], R[i][0], k), 0, lerp(R[i - 1][1], R[i][1], k));
  }

  private updateStampede(dt: number): void {
    const g = this.g, p = g.player, w = g.world, H = w.H, tr = g.travel;
    this.herdCool -= dt; this.herdHint -= dt;
    const start = this.runAt(0, _c), dStart = Math.hypot(p.pos.x - start.x, p.pos.z - start.z);
    if (this.herdState === 'none') {
      const st = g.quests.status('happening_stampede');
      const ok = g.sim.state.boar.tamed && (st === 'available' || st === 'active' || st === 'done') && this.herdCool <= 0 && !w.under && g.sim.state.mistfall !== 'active';
      if (ok && dStart < 260 && dStart > 40 && Math.abs(p.pos.y - H.h(p.pos.x, p.pos.z)) < 30) {
        if (st === 'available') g.quests.accept('happening_stampede');
        g.bus.emit('toast', { text: 'The wild boars are gathering on the Barrow Downs.', kind: 'quest' });
        const r = mulberry32(51 + (this.t | 0));
        for (let i = 0; i < 13; i++) {
          const b = new Boar(false, i + 2);
          b.group.scale.setScalar(0.86 + r() * 0.3);
          g.engine.scene.add(b.group);
          this.herd.push({ b, lat: (i - 6) * 1.55 + (r() - 0.5) * 0.6, lag: (r() - 0.5) * 13, ph: r() * 6, y: 0 });
        }
        this.herdState = 'gather'; this.herdT = 0; this.herdU = 0; this.herdV = 0; this.herdRode = false; this.herdCine = 0;
      }
      return;
    }
    this.herdT += dt;
    const fxp = w.particles;
    const dir = this.runAt(this.herdU + 1, this.herdDir).sub(this.runAt(this.herdU, _b)).normalize(), yaw = Math.atan2(dir.x, dir.z);
    const centre = this.runAt(this.herdU, this.herdMid);
    const dCentre = Math.hypot(p.pos.x - centre.x, p.pos.z - centre.z);
    if (this.herdState === 'gather') {
      g.hud.dots.push({ x: start.x, z: start.z, kind: 'quest' });
      if (dCentre < 17) {
        if (tr.riding) { this.herdState = 'paw'; this.herdT = 0; g.sfx('boar_snort', centre.x, H.h(centre.x, centre.z), centre.z, 1, 0.8); g.hud.banner('Hold on', 'The Stampede', '', false); }
        else if (this.herdHint <= 0) { this.herdHint = 14; g.hud.toast('Whistle up your boar and ride in among them', 'info'); }
      }
      if (this.herdT > 420 || dStart > 330) { this.disperse(); this.herdCool = 200; return; }
    } else if (this.herdState === 'paw') {
      if (this.herdT > 1.7) { this.herdState = 'run'; this.herdT = 0; g.cam.shake(0.4); g.sfx('boar_snort', centre.x, H.h(centre.x, centre.z), centre.z, 1, 1.1); }
    } else if (this.herdState === 'run') {
      this.herdV = Math.min(11.8, this.herdV + 7.5 * dt);
      this.herdU += this.herdV * dt;
      // the ground drums
      this.herdDrum -= dt;
      if (this.herdDrum <= 0) { this.herdDrum = 0.19; g.sfx('step_grass', centre.x, H.h(centre.x, centre.z), centre.z, 0.9, 0.6 + Math.random() * 0.2); if (dCentre < 30) g.cam.shake(0.09); }
      // riders in the thick of it are carried over the wall with the rest
      const toWall = this.wallU - this.herdU;
      if (tr.riding && dCentre < 17 && p.grounded) {
        const pu = (p.pos.x - centre.x) * dir.x + (p.pos.z - centre.z) * dir.z;
        if (toWall - pu < 4.6 && toWall - pu > 1.5 && p.vel.x * dir.x + p.vel.z * dir.z > 4) { p.vel.y = 10.8; p.grounded = false; g.sfx('jump', p.pos.x, p.pos.y, p.pos.z, 0.8, 0.7); }
      }
      if (toWall < 17 && !this.herdCine && tr.riding && dCentre < 20) {
        // the clip: low by the wall's end as the whole herd comes over
        this.herdCine = 0.01; this.herdRode = true;
        this.stampedeCam(_a, _c);
        g.cam.cineShot(_a, _c, 50, 0.45);
        g.hud.hidden(true);
      }
      if (this.herdCine > 0) {
        this.herdCine += dt;
        if (this.herdCine < 50) { this.stampedeCam(_a, _c); g.cam.cineMove(_a, _c); }
        if (this.herdCine > 0.9 && this.herdCine - dt <= 0.9) { g.hud.banner('A wonder', 'The Stampede', '', true); g.cam.shake(0.6); g.audio.stinger('discover'); }
        if (this.herdCine > 2.7 && this.herdCine < 50) { this.herdCine = 99; g.cam.cineEnd(0.9); g.hud.hidden(false); }
      }
      if (this.herdU > this.runTotal - 6) {
        this.herdState = 'scatter'; this.herdT = 0;
        if (this.herdCine > 0 && this.herdCine < 50) { g.cam.cineEnd(0.9); g.hud.hidden(false); }
        if (this.herdRode && !g.sim.hasFlag('rode_stampede')) g.bus.emit('flagSet', { flag: 'rode_stampede' });
        if (!this.herdRode && tr.riding === false) g.hud.toast('The herd thunders off without you. They will gather again.', 'info');
      }
    } else if (this.herdState === 'scatter') {
      this.herdV = Math.max(4, this.herdV - 3 * dt);
      this.herdU += this.herdV * dt;
      if (this.herdT > 4.5) { this.disperse(); this.herdCool = this.herdRode ? 540 : 150; return; }
    }
    // every boar in its place
    const nx = dir.z, nz = -dir.x, running = this.herdState === 'run' || this.herdState === 'scatter';
    for (const h of this.herd) {
      const a = h.b.anim;
      // shoulder to shoulder at the wall, strung out before and after it
      const tight = running ? 0.22 + 0.78 * clamp(Math.abs(this.wallU - this.herdU) / 34, 0, 1) : 1;
      const spread = this.herdState === 'scatter' ? 1 + this.herdT * 0.5 : 1;
      const u = this.herdU + h.lag * tight * (running ? 1 : 0.7) + (running ? Math.sin(this.t * 0.9 + h.ph) * 0.6 : 0);
      const lat = h.lat * spread + (running ? Math.sin(this.t * 1.3 + h.ph) * 0.35 : Math.sin(h.ph * 3) * 2.2);
      const c = this.runAt(u, _a);
      const x = c.x + nx * lat, z = c.z + nz * lat;
      let y = H.h(x, z), air = 0, vy = 0;
      const k = (u - (this.wallU - 4.4)) / 9.2;
      if (running && k > 0 && k < 1) { y += Math.sin(k * Math.PI) * 2.3; air = 1; vy = Math.cos(k * Math.PI) * 8; if (k - (this.herdV * dt) / 9.2 <= 0) fxp.puff(x, y + 0.1, z, 3, 0xd8d2bc, 1.2, 0.6, 0.3); }
      else if (running && k >= 1 && k - (this.herdV * dt) / 9.2 < 1) { fxp.puff(x, y + 0.1, z, 5, 0xd8d2bc, 1.4, 0.7, 0.3); }
      h.b.group.position.set(x, y, z);
      h.b.group.rotation.y = running ? yaw + Math.sin(this.t * 1.1 + h.ph) * 0.06 + (this.herdState === 'scatter' ? Math.sign(h.lat) * this.herdT * 0.12 : 0) : yaw + Math.sin(h.ph * 5) * 0.5;
      a.speed = running ? this.herdV * (0.94 + Math.sin(h.ph) * 0.05) : 0;
      a.air = damp(a.air, air, 14, dt); a.vy = vy;
      a.mode = this.herdState === 'paw' ? 'paw' : running ? 'idle' : (h.ph * 10 | 0) % 3 === 0 ? 'sniff' : 'graze';
      a.t += dt;
      if (this.herdState === 'scatter') h.b.group.scale.setScalar(Math.max(0.01, h.b.group.scale.x * (1 - dt * Math.max(0, this.herdT - 3) * 1.6)));
      h.b.update(dt);
      if (running && !air && Math.random() < dt * 7) fxp.puff(x - dir.x * 0.8, y + 0.15, z - dir.z * 0.8, 1, 0xcbbf9c, 0.5, 0.55, 0.5);
    }
  }

  /** The clip's camera: low on the fall of the ground beyond the wall, looking back up as they come over against the sky. */
  private stampedeCam(pos: THREE.Vector3, look: THREE.Vector3): void {
    const H = this.g.world.H, d = this.runAt(this.wallU + 1, pos).sub(this.runAt(this.wallU, look)).normalize(), dx = d.x, dz = d.z;
    const cx = STAMPEDE_WALL.x + dx * 17 + dz * -13, cz = STAMPEDE_WALL.z + dz * 17 + dx * 13;
    this.runAt(clamp(this.herdU, this.wallU - 7, this.wallU + 9), look);
    look.y = H.h(look.x, look.z) + 1.9;
    pos.set(cx, H.h(cx, cz) + 1.15, cz);
  }

  private disperse(): void {
    for (const h of this.herd) { this.g.world.particles.puff(h.b.group.position.x, h.b.group.position.y + 0.5, h.b.group.position.z, 4, 0xd8d2bc, 1, 0.7, 0.5); h.b.dispose(); }
    this.herd.length = 0;
    this.herdState = 'none';
  }

  // ------------------------------------------------------------ the walking hill
  private hillAtU(u: number, out: THREE.Vector3): THREE.Vector3 {
    const n = HILL_PATH.length, L = this.hillLen;
    u = ((u % this.hillTotal) + this.hillTotal) % this.hillTotal;
    let i = 1;
    while (L[i] < u) i++;
    // a rounded corner: Catmull-Rom through the four posts about this leg
    const p0 = HILL_PATH[(i - 2 + n) % n], p1 = HILL_PATH[(i - 1 + n) % n], p2 = HILL_PATH[i % n], p3 = HILL_PATH[(i + 1) % n], k = (u - L[i - 1]) / (L[i] - L[i - 1]);
    const cr = (a: number, b: number, c: number, d: number): number => 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k * k * k);
    return out.set(cr(p0[0], p1[0], p2[0], p3[0]), 0, cr(p0[1], p1[1], p2[1], p3[1]));
  }

  private groundY(x: number, z: number): number { const w = this.g.world; return Math.max(w.H.h(x, z), w.waterAt(x, z) - 1.2); }

  private buildHill(): void {
    const g = this.g, geo = buildHillBody();
    const mat = toon({ vertexColors: true, rim: 0.35, wind: 0.12 });
    const grp = new THREE.Group();
    const body = new THREE.Mesh(geo.body, mat);
    body.castShadow = true;
    this.hillHead = new THREE.Mesh(geo.head, mat);
    this.hillHead.castShadow = true;
    this.hillHead.position.set(0, 1.5, 17.5);
    grp.add(body, this.hillHead);
    g.engine.scene.add(grp);
    this.hill = grp;
    const lm = toon({ vertexColors: true, rim: 0.3 });
    const hips: [number, number][] = [[-8.5, 9.5], [8.5, 9.5], [-8.5, -9.5], [8.5, -9.5]];
    hips.forEach(([x, z], i) => {
      const upper = new THREE.Mesh(geo.upper, lm), lower = new THREE.Mesh(geo.lower, lm), pad = new THREE.Mesh(geo.pad, lm);
      upper.castShadow = lower.castShadow = pad.castShadow = true;
      g.engine.scene.add(upper, lower, pad);
      this.legs.push({ hip: new THREE.Vector3(x, -1.5, z), rest: new THREE.Vector3(x * 1.75, 0, z * 1.1), foot: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3(), t: -1, upper, lower, pad, pair: i === 0 || i === 3 ? 0 : 1, side: Math.sign(x) });
    });
    this.hillAtU(this.hillU, this.hillPos);
    const ahead = this.hillAtU(this.hillU + 2, _a);
    this.hillYaw = Math.atan2(ahead.x - this.hillPos.x, ahead.z - this.hillPos.z);
    for (const l of this.legs) { this.restSpot(l, 0, l.foot); l.foot.y = this.groundY(l.foot.x, l.foot.z); }
  }

  private restSpot(l: Leg, lead: number, out: THREE.Vector3): THREE.Vector3 {
    const s = Math.sin(this.hillYaw), c = Math.cos(this.hillYaw);
    return out.set(this.hillPos.x + l.rest.x * c + (l.rest.z + lead) * s, 0, this.hillPos.z - l.rest.x * s + (l.rest.z + lead) * c);
  }

  private updateHill(dt: number): void {
    const g = this.g, p = g.player, w = g.world;
    const near = Math.hypot(p.pos.x - this.hillPos.x, p.pos.z - this.hillPos.z);
    if (!this.hill) {
      // he is only raised once you could see him
      this.hillU += 3.2 * dt;
      this.hillAtU(this.hillU, this.hillPos);
      if (near < 330 && !w.under) this.buildHill();
      return;
    }
    const show = !w.under || this.hillRide !== 'no';
    this.hill.visible = show;
    for (const l of this.legs) l.upper.visible = l.lower.visible = l.pad.visible = show;
    if (!show) { this.hillU += 3.2 * dt; this.hillAtU(this.hillU, this.hillPos); for (const l of this.legs) { this.restSpot(l, 0, l.foot); l.foot.y = this.groundY(l.foot.x, l.foot.z); } return; }

    // he stops for a passenger, and kneels to set one down
    const kneel = this.hillRide === 'up' || this.hillRide === 'down';
    this.hillStop = damp(this.hillStop, kneel ? 1 : 0, 2.2, dt);
    this.hillDrop = damp(this.hillDrop, kneel ? 9.5 : 0, kneel ? 1.6 : 1.1, dt);
    const speed = 3.3 * (1 - this.hillStop);
    this.hillU += speed * dt;
    this.hillAtU(this.hillU, this.hillPos);
    const ahead = this.hillAtU(this.hillU + 6, _a);
    this.hillYaw = dampAngle(this.hillYaw, Math.atan2(ahead.x - this.hillPos.x, ahead.z - this.hillPos.z), 0.8, dt);

    // feet: a pair lifts only while the other pair stands
    const stepping = [false, false];
    for (const l of this.legs) if (l.t >= 0) stepping[l.pair] = true;
    for (const l of this.legs) {
      if (l.t >= 0) {
        l.t += dt / 1.55;
        const k = ease(Math.min(1, l.t));
        l.foot.lerpVectors(l.from, l.to, k);
        l.foot.y += Math.sin(Math.min(1, l.t) * Math.PI) * 5.5;
        if (l.t >= 1) {
          l.t = -1; l.foot.copy(l.to);
          const d = Math.hypot(p.pos.x - l.foot.x, p.pos.z - l.foot.z);
          if (d < 160) g.sfx('giant_step', l.foot.x, l.foot.y, l.foot.z, 1, 0.75);
          if (d < 70 || this.hillRide === 'ride') g.cam.shake(this.hillRide === 'ride' ? 0.14 : 0.5 * (1 - d / 70));
          w.particles.puff(l.foot.x, l.foot.y + 0.4, l.foot.z, 10, 0xc9c0a2, 3.2, 1.5, 0.5);
          w.particles.ring(l.foot.x, l.foot.y + 0.2, l.foot.z, 0xe8e0c4, 7, 0.6, 0.5);
        }
      } else if (speed > 0.4 && !stepping[1 - l.pair]) {
        const rest = this.restSpot(l, 0, _b);
        if (Math.hypot(rest.x - l.foot.x, rest.z - l.foot.z) > 6.5) {
          l.from.copy(l.foot);
          this.restSpot(l, 8.5, l.to); l.to.y = this.groundY(l.to.x, l.to.z);
          l.t = 0; stepping[l.pair] = true;
        }
      }
    }
    // the body rides above its feet
    let fy = 0;
    for (const l of this.legs) fy += l.t >= 0 ? lerp(l.from.y, l.to.y, Math.min(1, l.t)) : l.foot.y;
    const by = fy / 4 + HIP_Y - this.hillDrop + Math.sin(this.t * 0.9) * 0.35 + (stepping[0] || stepping[1] ? Math.sin(this.t * 2) * 0.25 : 0);
    this.hillPos.y = damp(this.hillPos.y || by, by, 2.5, dt);
    const grp = this.hill;
    grp.position.copy(this.hillPos);
    grp.rotation.set(Math.sin(this.t * 0.45) * 0.02, this.hillYaw, Math.sin(this.t * 0.62) * 0.035 + (stepping[0] ? 0.02 : stepping[1] ? -0.02 : 0));
    grp.updateMatrixWorld();
    this.hillHead.rotation.set(0.12 + Math.sin(this.t * 0.5) * 0.06, Math.sin(this.t * 0.23) * 0.25, 0);
    // legs: hip, knee and foot
    for (const l of this.legs) {
      const hip = _a.copy(l.hip).applyMatrix4(grp.matrixWorld), foot = l.foot;
      const d = _b.subVectors(foot, hip), len = Math.min(d.length(), L1 + L2 - 0.2);
      d.normalize();
      const a = (L1 * L1 - L2 * L2 + len * len) / (2 * len), hgt = Math.sqrt(Math.max(0, L1 * L1 - a * a));
      // knees bend out and a little up
      const out = _c.set(Math.cos(this.hillYaw) * l.side, 0.55, -Math.sin(this.hillYaw) * l.side);
      out.addScaledVector(d, -out.dot(d)).normalize();
      const kx = hip.x + d.x * a + out.x * hgt, ky = hip.y + d.y * a + out.y * hgt, kz = hip.z + d.z * a + out.z * hgt;
      l.upper.position.copy(hip);
      _b.set(kx - hip.x, ky - hip.y, kz - hip.z).normalize();
      l.upper.quaternion.setFromUnitVectors(_up, _b);
      l.lower.position.set(kx, ky, kz);
      _b.set(foot.x - kx, foot.y + 1.2 - ky, foot.z - kz).normalize();
      l.lower.quaternion.setFromUnitVectors(_up, _b);
      l.pad.position.copy(foot);
      l.pad.rotation.y = this.hillYaw;
    }
    void _q;

    // a way on: stand under him and he will stop for you
    if (this.hillRide === 'no') {
      if (near < 60 && this.hillAt.distanceToSquared(this.hillPos) > 36) {
        this.hillHandle?.remove();
        this.hillAt.copy(this.hillPos);
        const gy = w.H.h(this.hillPos.x, this.hillPos.z);
        this.hillHandle = g.interact.add({
          id: 'happening:hill', x: this.hillPos.x, y: gy, z: this.hillPos.z, radius: 20, priority: 2.2, reachY: 12,
          prompt: () => (this.hillRide === 'no' && !g.player.override && !g.travel.riding && !g.travel.gliding && Math.hypot(g.player.pos.x - this.hillPos.x, g.player.pos.z - this.hillPos.z) < 21 ? { label: 'Climb onto the walking hill', sub: 'He is going your way, more or less', icon: 'jump' } : null),
          act: () => this.boardHill(),
        });
      } else if (near > 90 && this.hillHandle) { this.hillHandle.remove(); this.hillHandle = null; this.hillAt.set(1e9, 0, 0); }
      if (near < 140 && this.hillPos.y > 0) g.hud.dots.push({ x: this.hillPos.x, z: this.hillPos.z, kind: 'poi' });
    } else this.updateHillRide(dt);
  }

  private seatWorld(out: THREE.Vector3): THREE.Vector3 { return out.copy(SEAT).applyMatrix4(this.hill!.matrixWorld); }

  private boardHill(): void {
    const g = this.g, p = g.player;
    if (this.hillRide !== 'no' || !this.hill) return;
    this.hillRide = 'up'; this.hillT = 0;
    this.hillFrom.copy(p.pos);
    this.hillHandle?.remove(); this.hillHandle = null; this.hillAt.set(1e9, 0, 0);
    if (g.quests.status('happening_walking_hill') === 'available') g.quests.accept('happening_walking_hill');
    p.stow(true);
    g.sfx('giant_step', this.hillPos.x, this.hillPos.y, this.hillPos.z, 0.8, 0.6);
    // carried and held on his back: nothing lands on a hero who cannot dodge (Player.frozen)
    p.frozen = true;
    p.override = (dt) => {
      const seat = this.seatWorld(_a);
      let x = seat.x, y = seat.y, z = seat.z;
      if (this.hillRide === 'up') {
        const k = ease(clamp((this.hillT - 0.9) / 2.2, 0, 1));
        x = lerp(this.hillFrom.x, seat.x, k); z = lerp(this.hillFrom.z, seat.z, k); y = lerp(this.hillFrom.y, seat.y, k) + Math.sin(k * Math.PI) * 5;
        if (k > 0 && k < 1 && Math.random() < dt * 30) g.world.particles.leaves(x, y + 0.5, z, 1, 0x9ccc58, 1.2);
      } else if (this.hillRide === 'down') {
        const k = ease(clamp((this.hillT - 1.6) / 1.8, 0, 1));
        const sx = this.hillPos.x + Math.cos(this.hillYaw) * 17, sz = this.hillPos.z - Math.sin(this.hillYaw) * 17, sy = g.world.H.h(sx, sz) + 0.05;
        x = lerp(seat.x, sx, k); z = lerp(seat.z, sz, k); y = lerp(seat.y, sy, k) + Math.sin(k * Math.PI) * 3;
      }
      if (dt > 1e-4) p.vel.set(0, 0, 0);
      p.pos.set(x, y, z); p.yaw = dampAngle(p.yaw, this.hillYaw, 4, dt);
      g.physics.teleportPlayer(x, y, z); g.physics.step(dt);
      p.grounded = true;
    };
  }

  private updateHillRide(dt: number): void {
    const g = this.g, t = (this.hillT += dt);
    if (this.hillRide === 'up') {
      if (t > 3.2) {
        this.hillRide = 'ride'; this.hillT = 0; this.skip.reset();
        g.hud.banner('A wonder', 'The Walking Hill', '', true);
        g.audio.stinger('discover');
        g.hud.hidden(true);
      }
    } else if (this.hillRide === 'ride') {
      // the clip: a long look at him striding, with you small on his back
      // walking cuts the long look short: the camera comes home and jump climbs down
      if (t < 10.5 && this.skip.update(dt, g.input.moving)) { this.hillT = 10.5 - dt * 0.5; return; }
      if (t < 10.5) {
        const a = this.hillYaw + 1.15 - t * 0.05, r = 58 - t * 1.2;
        _a.set(this.hillPos.x + Math.sin(a) * r, this.hillPos.y - 6 + t * 0.6, this.hillPos.z + Math.cos(a) * r);
        _a.y = Math.max(_a.y, g.world.H.h(_a.x, _a.z) + 2.5);
        _b.set(this.hillPos.x, this.hillPos.y + 2, this.hillPos.z);
        if (t - dt <= 0) g.cam.cineShot(_a, _b, 50, 1.6); else g.cam.cineMove(_a, _b);
      } else if (t - dt < 10.5) { g.cam.cineEnd(1.6); g.hud.hidden(false); g.hud.toast(g.input.touch ? 'Tap jump to climb down' : 'Press jump to climb down', 'info'); }
      if ((t > 11.5 && g.input.pressed('jump')) || t > 46) { this.hillRide = 'down'; this.hillT = 0; if (t < 10.5) { g.cam.cineEnd(1); g.hud.hidden(false); } }
    } else if (this.hillRide === 'down') {
      if (t > 3.5) {
        this.leaveHill();
        if (!g.sim.hasFlag('walking_hill_ridden')) g.bus.emit('flagSet', { flag: 'walking_hill_ridden' });
      }
    }
  }

  private leaveHill(): void {
    const g = this.g;
    if (this.hillRide === 'ride' && this.hillT < 10.5) { g.cam.cineEnd(0.8); g.hud.hidden(false); }
    this.hillRide = 'no';
    g.player.override = null; g.player.frozen = false;
    g.player.stow(false);
  }

  // ------------------------------------------------------------
  update(dt: number, real: number): void {
    this.t += dt;
    this.feedAudio(real);
    this.updateRain(dt, real);
    this.updateMorning(dt);
    this.updateDrift(dt);
    this.updateStampede(dt);
    this.updateHill(dt);
    this.updateRaid(dt);
    // a happening whose wonder you saw before it was offered still counts
    this.checkT -= dt;
    if (this.checkT <= 0) {
      this.checkT = 3;
      const q = this.g.quests, sim = this.g.sim;
      if (sim.hasFlag('walking_hill_ridden') && q.status('happening_walking_hill') === 'available') q.accept('happening_walking_hill');
      if (sim.hasFlag('rode_stampede') && q.status('happening_stampede') === 'available') q.accept('happening_stampede');
    }
  }
}
