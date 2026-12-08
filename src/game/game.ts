// The game: owns every system and runs the frame.
import * as THREE from 'three';
import { AudioEngine, type Sfx } from '../audio/audio';
import { Bus, type GameBus, type GameEvents } from '../core/events';
import { Engine, QUALITY } from '../render/engine';
import { G } from '../render/globals';
import { createQuestLog, type QuestLog } from '../sim/quests';
import { Sim } from '../sim/sim';
import { ZONES, type NpcId, type ZoneId } from '../data/roster';
import type { Dialogue } from '../sim/quests/dialogue';
import { Hud } from '../ui/hud';
import { Windows } from '../ui/windows';
import { Life } from './life/life';
import { Foes } from './foes';
import { Interact } from './interact';
import { Folk } from './folk';
import { Things } from './things';
import { Courses } from './courses';
import { Rigs } from './rigs';
import { Travel } from './travel';
import { Resume, trustSpot } from './resume';
import { nukeLegacySaves } from '../sim/saves';
import { Unstuck } from './unstuck';
import { worldStamp } from './world-stamp';
import { Title } from './title';
import { Trials } from './trials';
import { GiantClimb } from './giantclimb';
import { ShopNudge } from './shopnudge';
import { HushLesson } from './hushlesson';
import { UpdraftRide } from './updraftride';
import { StairBar } from './stairbar';
import { StairRope } from './stairrope';
import { Happenings } from './happenings';
import { UnderHill } from './underhill';
import { ViewModel } from './viewmodel';
import { HALF, zoneAt } from '../world/layout';
import { CameraRig } from './camera';
import { FightCam } from './fightcam';
import { TalkCam } from './talkcam';
import type { Hit, PlayerShot, PlayerStrike } from './combat/types';
import { Input } from './input';
import { GROUP_PLAYER, GROUP_WORLD, Physics } from './physics';
import { Player, type PlayerHost } from './player';
import { World } from './world';

export type GameSystem = { update(dt: number, real: number): void };

/** What the rest of the game may ask of the menu layer. */
export interface WindowsApi {
  readonly isOpen: boolean;
  open(id: 'bag' | 'quests' | 'map' | 'char' | 'menu'): void;
  /** Open the map on a place someone named, with a ring round it. */
  showOnMap(x: number, z: number, name: string): void;
  close(): void;
  talk(npc: NpcId): void;
  shop(npc: NpcId): void;
  bounty(): void;
  trophies(): void;
  /** `ends`: the talk box closes when the scene is read (no greeting after it). */
  scene(d: Dialogue, done?: () => void, ends?: boolean): void;
  update(real: number): void;
}

export class Game implements PlayerHost {
  readonly bus: GameBus = new Bus<GameEvents>();
  readonly engine: Engine;
  readonly world: World;
  readonly input: Input;
  readonly sim: Sim;
  readonly quests: QuestLog;
  readonly audio = new AudioEngine();
  physics!: Physics;
  cam!: CameraRig;
  player!: Player;
  hud!: Hud;
  foes!: Foes;
  interact!: Interact;
  travel!: Travel;
  rigs!: Rigs;
  courses!: Courses;
  trials!: Trials;
  view!: ViewModel;
  zoo: { update(dt: number): void; list: unknown[] } | null = null;
  /** the fingerprint of the solid world just built (world-stamp.ts, docs/SAVES.md) */
  stamp = '';
  /** the unstuck watch and its button (unstuck.ts) */
  unstuck: Unstuck | null = null;
  /** the title screen, while it is up */
  title: Title | null = null;
  /** the other adventurers and the zone channel (src/game/life) */
  life: Life | null = null;
  /** gameplay seconds (stops in hitstop and pause) */
  time = 0;
  paused = false;
  /** extra systems added by later slices, run in order each frame */
  readonly systems: GameSystem[] = [];
  private stop = 0;
  private last = 0;
  zone: ZoneId = 'hollow';
  get zoneName(): string { return ZONES[this.zone].name; }

  // hooks filled in by the combat slice
  strikeFn: (s: PlayerStrike) => Hit[] = () => [];
  shootFn: (s: PlayerShot) => void = () => {};
  softTargetFn: (x: number, y: number, z: number, yaw: number, range: number) => { x: number; y: number; z: number } | null = () => null;
  aimDirFn: ((out: THREE.Vector3) => void) | null = null;
  onHitsFn: (hits: Hit[], heavy: boolean, onFire: boolean) => void = () => {};
  skillFn: (name: string) => void = () => {};

  private constructor(readonly canvas: HTMLCanvasElement, readonly ui: HTMLElement) {
    const touch = matchMedia('(pointer: coarse)').matches;
    this.engine = new Engine(canvas, touch ? QUALITY.med : QUALITY.high);
    let storage: Storage | null = null;
    try { storage = window.localStorage; } catch { storage = null; }
    // the builds before the save fix kept raw positions and no world stamp: their saves go, once, before
    // anything reads one (only this room's own keys; the settings stay)
    const gone = nukeLegacySaves(storage);
    if (gone.length) console.info(`saves: removed the old build's ${gone.join(', ')}`);
    this.sim = new Sim({ bus: this.bus, storage });
    this.sim.load();
    this.quests = createQuestLog(this.sim);
    this.world = new World(this.engine, this.bus);
    this.input = new Input(document.body, canvas);
    const unlock = () => this.audio.unlock();
    window.addEventListener('pointerdown', unlock); window.addEventListener('keydown', unlock);
    window.addEventListener('resize', () => this.engine.resize());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.sim.save(); });
  }

  /** `stage` is told before each step of the build, so the loading screen can say it and paint (src/ui/loading.ts). */
  static async create(canvas: HTMLCanvasElement, ui: HTMLElement,
    stage: (id: 'world' | 'physics' | 'folk') => Promise<void> = async () => {},
    lifeSeed = crypto.getRandomValues(new Uint32Array(1))[0]): Promise<Game> {
    await stage('world');
    const g = new Game(canvas, ui);
    await stage('physics');
    g.physics = await Physics.create();
    g.physics.addTerrain(g.world.H);
    for (const c of g.world.caveColliders) g.physics.addTrimesh(c.verts, c.idx);
    g.physics.addProps(g.world.colliders);
    g.physics.addTrunks(g.world.trunks);
    // The world is built (every static collider the world and its props make): stamp it, before anything
    // placed by progress (the root lid, the stair bar, the folk) and before the save's spot is trusted.
    g.stamp = stampWorld(g);
    g.sim.world = g.stamp;
    const had = g.sim.where !== null;
    if (!trustSpot(g.sim, g.stamp) && had) console.info(`saves: the save's spot was kept in world ${g.sim.savedWorld}, this is ${g.stamp}; waking by the respawn fire`);
    g.cam = new CameraRig(g.engine, g.physics);
    g.cam.cave = g.world.H;
    g.cam.water = (x, z, y) => g.world.waterAt(x, z, y);
    const sx = 3, sz = 21;
    g.physics.createPlayer(sx, g.world.H.h(sx, sz), sz);
    g.player = new Player(g);
    g.player.teleport(sx, g.world.H.h(sx, sz) + 0.05, sz, Math.PI);
    g.cam.face(Math.PI, -0.12);
    await stage('folk');
    g.hud = new Hud(g);
    g.interact = new Interact(g);
    g.systems.push(g.interact);
    g.systems.push(new Folk(g, g.interact));
    g.systems.push(new Things(g, g.interact));
    g.foes = new Foes(g);
    g.systems.push(g.foes);
    g.travel = new Travel(g);
    g.systems.push(g.travel);
    g.rigs = new Rigs(g);
    g.courses = new Courses(g, g.rigs);
    g.trials = new Trials(g);
    g.systems.push(g.rigs, g.courses, new UnderHill(g), g.trials, new GiantClimb(g), new Happenings(g), new ShopNudge(g), new HushLesson(g), new UpdraftRide(g), new StairBar(g), new StairRope(g));
    g.view = new ViewModel(g);
    g.systems.push(g.view);
    const win = new Windows(g);
    g.windows = win;
    g.hud.onMenu = (id) => win.open(id);
    g.systems.push({ update: (_dt, real) => win.update(real) });
    // the zone's other adventurers, the folk's talk and the zone channel (after the windows: its keys come second)
    g.systems.push((g.life = new Life(g, lifeSeed)));
    g.systems.push(new TalkCam(g), new FightCam(g));
    if (location.search.includes('zoo=')) void import('./zoo').then((m) => { g.zoo = m.buildZoo(g); });
    // fires that were burning when we last played
    for (const id of g.sim.state.litFires) g.world.fires.light(id, true);
    const resume = new Resume(g);
    g.unstuck = new Unstuck(g);
    g.title = new Title(g, resume);
    g.systems.push(g.unstuck, resume, g.title);
    return g;
  }

  start(): void {
    this.last = performance.now();
    const frame = (now: number) => {
      const real = Math.min((now - this.last) / 1000, 0.1);
      this.last = now;
      // the next frame is asked for first: one throw in a frame must not stop the clock
      requestAnimationFrame(frame);
      this.frame(real);
    };
    requestAnimationFrame(frame);
  }

  /** One frame. `real` is wall-clock seconds; gameplay may run slower (hitstop) or not at all (pause). */
  frame(real: number): void {
    const inp = this.input;
    inp.beginFrame(real);
    this.stop = Math.max(0, this.stop - real);
    const dt = this.paused ? 0 : this.stop > 0 ? real * 0.04 : real;
    this.time += dt;
    G.uTime.value += real;

    const p = this.player;
    inp.aiming = p.drawn === 'ranged';
    if (dt > 0) p.update(dt);
    const sp = Math.hypot(p.vel.x, p.vel.z);
    if (inp.wheel) this.cam.zoom = Math.min(1.7, Math.max(0.55, this.cam.zoom + inp.wheel * 0.08));
    this.cam.update(real, p.pos, { height: p.height, lookX: this.paused ? 0 : inp.lookX, lookY: this.paused ? 0 : inp.lookY, speed: sp, grounded: p.grounded, mounted: p.target.mounted, sprint: p.sprinting ? 1 : 0, under: this.world.under });

    G.uCamPos.value.copy(this.engine.camera.position);
    G.uPlayer.value.set(p.pos.x, p.pos.y, p.pos.z, 1);
    this.engine.shadowFocus.copy(p.pos);
    this.world.update(dt, this.engine.camera, p.pos);
    this.hud.dots.length = 0;
    for (const s of this.systems) this.guard(s, () => s.update(dt, real));
    this.cam.frameFall(real, this.foes.fallingBoss, p.rig.root, this.paused || !p.alive || inp.looking || inp.dragging || inp.wheel !== 0);
    this.world.endLights();
    this.sim.tick(dt);

    // where are we?
    const below = this.world.caves.isUnder(p.pos.x, p.pos.y, p.pos.z);
    const z = below ? this.world.caves.zoneAt(p.pos.x, p.pos.z) ?? this.zone : zoneAt(p.pos.x, p.pos.z);
    if (z !== this.zone && (below || p.pos.y > this.world.H.h(p.pos.x, p.pos.z) - 3) && this.time > 0.5) { this.zone = z; this.bus.emit('zoneEntered', { zone: z, first: !this.sim.state.zones.includes(z) }); }
    this.audio.setListener(this.cam.pos.x, this.cam.pos.y, this.cam.pos.z, this.cam.yaw + Math.PI);
    this.audio.update(real);
    this.zoo?.update(dt);
    this.guard(this.hud, () => this.hud.update(real));
    this.engine.render(real);
    inp.endFrame();
  }

  private faulted = new WeakSet<object>();
  /** Runs one system's frame; a throw is logged once for that system, and the rest of the frame goes on. */
  private guard(who: object, fn: () => void): void {
    try {
      fn();
    } catch (e) {
      if (this.faulted.has(who)) return;
      this.faulted.add(who);
      console.error(`frame: ${who.constructor?.name ?? 'system'} threw, the game goes on`, e);
    }
  }

  // ------------------------------------------------------------ for the UI
  /** the menu and dialogue layer (src/ui/windows.ts), once it is mounted */
  windows: WindowsApi | null = null;
  /** World position of an npc, poi, fire or course by id (for map pins and the compass), or null. */
  locate: (id: string) => { x: number; y: number; z: number } | null = () => null;
  /** An NPC's job was chosen in their talk menu and it needs the world (stable, lift, course, inn rest). True if handled. */
  service: (npc: NpcId, job: string) => boolean = () => false;
  /** Use a pack item on the player (the Sim applies healing; this adds the world's side of it). */
  useItem(id: string): boolean {
    const fx = this.sim.useItem(id);
    if (!fx) { this.sfx('ui_error'); return false; }
    this.itemFx(fx);
    return true;
  }
  itemFx: (fx: NonNullable<ReturnType<Sim['useItem']>>) => void = () => {};

  // ------------------------------------------------------------ PlayerHost
  strike(s: PlayerStrike): Hit[] { return this.strikeFn(s); }
  shoot(s: PlayerShot): void { this.shootFn(s); }
  softTarget(x: number, y: number, z: number, yaw: number, range: number) { return this.softTargetFn(x, y, z, yaw, range); }
  aimDir(out: THREE.Vector3): void { if (this.aimDirFn) this.aimDirFn(out); else out.copy(this.cam.forward); }
  hitstop(seconds: number): void { this.stop = Math.max(this.stop, seconds); }
  sfx(id: Sfx, x?: number, y?: number, z?: number, volume = 1, pitch = 1): void { this.audio.play(id, { x, y, z, volume, pitch }); }
  onHits(hits: Hit[], heavy: boolean, onFire: boolean): void { this.onHitsFn(hits, heavy, onFire); }
  skillCalled(name: string): void { this.skillFn(name); }
  kindleNear(x: number, y: number, z: number, r: number): number {
    let n = 0;
    for (const f of this.world.fires.all()) {
      if (f.lit || f.kind === 'beacon') continue;
      // the Nine Wicks are one fire but nine flames: catching them all in a sweep counts as nine
      if ((f.pos.x - x) ** 2 + (f.pos.z - z) ** 2 < r * r && Math.abs(f.pos.y - y) < 6 && this.world.fires.light(f.id)) n += f.id === 'downs_ninewicks' ? 9 : 1;
    }
    return n;
  }
}

/**
 * The world stamp of the world just built (docs/SAVES.md): every fixed collider (the land, the cave shells,
 * every prop, every trunk), and the water that decides swimming, on the land and under it, sampled over
 * the whole zone. The hero's own capsule is never part of it.
 */
export function stampWorld(g: Pick<Game, 'physics' | 'world'>): string {
  const H = g.world.H, edge = { minX: -HALF, maxX: HALF, minZ: -HALF, maxZ: HALF, n: 96 };
  return worldStamp(g.physics.world, {
    // (a member of the player's group and not of the world's: a default-group collider is a member of every
    // group, and is world)
    skip: (c) => { const m = c.collisionGroups() >>> 16; return (m & GROUP_PLAYER) !== 0 && (m & GROUP_WORLD) === 0; },
    fields: [
      { ...edge, sample: (x, z) => g.world.waterAt(x, z) },
      { ...edge, sample: (x, z) => g.world.waterAt(x, z, H.floorAt(x, z) + 0.5) },
    ],
  });
}
