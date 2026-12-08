// Things in the world you can touch: every brazier and beacon, the chests in
// the hills, the dewdrops, glowstones and songstones, the places worth finding.
// Also the glue between the quest log and the world: the first flame, the
// morning, the tracked quest's waypoint, the quest log's own save, and the two
// quick slots.
import { GIANT } from '../world/giant';
import * as THREE from 'three';
import { buildChest, buildDewdrop, buildGlowstone, buildSongstone, LID_OPEN, type ChestView, type PickupView } from '../art/pickups';
import { clamp, easeOutBack } from '../core/math';
import { FIRES, POIS, type FireId, type PoiId } from '../data/roster';
import { Shape } from '../render/fx';
import type { Fire } from '../world/fires';
import type { KeyValueStorage } from '../sim/sim';
import type { Waypoint } from '../sim/quests';
import { itemDef } from '../sim/data/items';
import { ICON } from '../ui/icons';
import { itemIcon } from '../ui/itemicons';
import type { MapDot } from '../ui/hud';
import { UNDER_POI } from '../world/under';
import { CHESTS, COLLECTIBLE_SPOTS, POI_AT, VISTAS, type ChestSpot, type CollectibleSpot } from './data/population';
import { UNDER_CHESTS, UNDER_COLLECTIBLE_SPOTS } from './data/underpop';
import type { Game, GameSystem } from './game';
import type { Interact, InteractHandle, InteractPrompt } from './interact';
import { Debounce, QuestStore } from './persist';
import { nextDoor } from './underway';
import { pickTarget } from './waypick';
import { WAYMARKS, surfaceVia } from './vias';
import { giantLead } from './giantway';

const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const _q = new THREE.Quaternion(), _qy = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

/** Show models within this, animate within ANIM. */
const SHOW = 110, ANIM = 60;

interface FireSlot { f: Fire; dot: MapDot; handles: InteractHandle[] }
interface Climb { f: Fire; t: number; from: THREE.Vector3; relight: boolean }

interface ChestSlot {
  def: ChestSpot; view: ChestView;
  x: number; y: number; z: number;
  open: boolean; busy: boolean;
  /** seconds since it was opened (-1: not opening) */
  t: number;
  glintT: number;
  prompt: InteractPrompt;
  dot: MapDot;
}

interface PickSlot {
  def: CollectibleSpot; view: PickupView;
  x: number; y: number; z: number;
  found: boolean;
  /** seconds since it was taken (-1: not going) */
  t: number;
  phase: number;
  fxT: number;
}

interface PoiSlot { id: PoiId; x: number; z: number; r: number; inside: boolean; vista: string | null; /** set for places under the hills: the height they are at */ y?: number }

const PICK_COLOR = { dewdrop: 0xa8f6ff, glowstone: 0xffc35a, songstone: 0x9ff5ff } as const;
/** The ground a thing sits on: the land (H.h) or, under the hills, the cave floor. */
type Base = (x: number, z: number) => number;

function shorten(text: string, max = 34): string {
  if (text.length <= max) return text;
  const cut = text.lastIndexOf(' ', max - 1);
  return `${text.slice(0, cut > 12 ? cut : max - 1)}…`;
}

export class Things implements GameSystem {
  private fires = new Map<FireId, FireSlot>();
  private climbs: Climb[] = [];
  private chests: ChestSlot[] = [];
  private picks: PickSlot[] = [];
  private pois: PoiSlot[] = [];
  private morningT = -1;
  private fireSyncT = 0;
  private slowT = 0;
  private trackT = 0;
  private lastTracked: string | null = null;
  private hintT = 0;
  private saveSoon = new Debounce(1.2, 4);
  private store: QuestStore;
  private songT = 0;
  private quick0 = { icon: ICON.food, n: 0 };
  private quick1 = { icon: ICON.glide, n: 0 };
  private food: string | null = null;
  private time = 0;
  private land: Base = (x, z) => this.g.world.H.h(x, z);

  // prompts are made once and handed out again, so nothing is allocated per frame
  private P = {
    light: { label: 'Light the brazier', icon: 'flame' } as InteractPrompt,
    lightBeacon: { label: 'Light the beacon', icon: 'flame' } as InteractPrompt,
    needBrazier: { label: 'Light the brazier', sub: 'You need a flame first', icon: 'flame' } as InteractPrompt,
    needBeacon: { label: 'Light the beacon', sub: 'You need a flame first', icon: 'flame' } as InteractPrompt,
    take: { label: 'Take the flame', icon: 'flame' } as InteractPrompt,
    nine: { label: 'The Nine Wicks', sub: 'Light all nine in one sweep of the staff', icon: 'skill' } as InteractPrompt,
  };
  private firePrompts = new Map<FireId, { light: InteractPrompt; need: InteractPrompt; take: InteractPrompt }>();

  constructor(private g: Game, private interact: Interact) {
    let storage: KeyValueStorage | null = null;
    try { storage = window.localStorage; } catch { storage = null; }
    const sim = g.sim;
    // (a newer build's save holds the slot: this session keeps no quests, sim.ts newer)
    this.store = new QuestStore(g.quests, sim.newer ? null : storage, { get quests() { return sim.state.quests; }, set quests(v) { sim.state.quests = v; } });
    this.store.boot();
    this.lastTracked = g.quests.tracked;

    this.syncFires();
    for (const def of CHESTS) this.addChest(def);
    for (const def of COLLECTIBLE_SPOTS) this.addPick(def);
    // the hoards and stones under the hills sit on the cave floor, not the land above
    const floor = (x: number, z: number) => g.world.H.floorAt(x, z);
    for (const def of UNDER_CHESTS) this.addChest(def, floor);
    // three hoards left on the Giant by the masons, off the climb's main line
    GIANT.chestSpots.forEach((c, i) => this.addChest({ id: `chest_giant_${i + 1}`, zone: 'quarry', x: c.x, z: c.z, tier: i === 1 ? 'barrow' : 'coffer', yaw: c.yaw, hint: ['On the Giant’s kneeling calf, up a mason’s plank from the pit floor.', 'At the far end of the belt ledge, over the buckle.', 'On the rough fist of the unfinished arm, off the stair tower.'][i] }, () => c.y));
    for (const def of UNDER_COLLECTIBLE_SPOTS) this.addPick(def, floor);
    const vistas = new Map(VISTAS.map((v) => [v.id, v.name]));
    for (const id of Object.keys(POI_AT) as PoiId[]) {
      const [x, z, r] = POI_AT[id]!;
      // already standing in one at boot: no fanfare until we leave and come back
      const p = g.player.pos;
      this.pois.push({ id, x, z, r, inside: (p.x - x) ** 2 + (p.z - z) ** 2 < r * r, vista: vistas.get(id) ?? null, ...(id === 'giant_crown' ? { y: GIANT.crown[1] } : id === 'giant_boots' ? { y: GIANT.entry[1] } : {}) });
    }
    // the places under the hills only count when you are down there with them
    for (const id of Object.keys(UNDER_POI) as PoiId[]) {
      const [x, z, r] = UNDER_POI[id]!;
      this.pois.push({ id, x, z, r, inside: false, vista: null, y: id === 'long_stair' ? g.world.H.h(x, z) : g.world.H.floorAt(x, z) });
    }
    this.addBoard();
    // the tracked step points at the nearest thing you can do for it, or with a flame in hand at the cold fire it wants
    g.quests.chooser = (targets) => pickTarget<Waypoint>(targets, (t) => g.locate(t), g.player.pos, g.player.flame, (t) => g.world.fires.fires.has(t as never));
    this.wire();
    this.catchUp();
  }

  /** The bounty board by the south gate: read it to see the hunts and claim what you have earned. */
  private addBoard(): void {
    const g = this.g, at = g.world.spots.get('poi:bounty_board');
    if (!at) return;
    const idle: InteractPrompt = { label: 'Read the bounty board', sub: 'Hunts and wanted notices', icon: 'note' };
    const ready: InteractPrompt = { label: 'Read the bounty board', sub: '', icon: 'trophy' };
    this.interact.add({
      id: 'board:bounty', x: at.x, y: at.y, z: at.z, radius: 2.6, priority: 0.8,
      prompt: () => {
        const n = g.sim.state.bountiesReady.length;
        if (!n) return idle;
        ready.sub = n === 1 ? 'A reward to claim' : `${n} rewards to claim`;
        return ready;
      },
      act: () => { this.interact.face(at.x, at.z, 0.5); g.windows?.bounty(); },
    });
  }

  // ================================================================ wiring
  private wire(): void {
    const g = this.g, bus = g.bus;
    bus.on('questAccepted', (e) => {
      this.store.poke();
      if (e.quest !== 'main_first_light') return;
      // after the accept has finished its own bookkeeping
      queueMicrotask(() => {
        if (!g.sim.hasFlag('got_first_flame')) bus.emit('flagSet', { flag: 'got_first_flame' });
        if (g.player.alive) g.player.takeFlame();
      });
    });
    bus.on('questProgress', () => this.store.poke());
    bus.on('questCompleted', () => { this.store.poke(); this.trackT = 0; });
    bus.on('questStepDone', (e) => {
      this.store.poke();
      this.trackT = 0;
      if (g.quests.status(e.quest) === 'ready') g.hud.markMenu('quests', true);
    });
    bus.on('saved', () => this.store.flush());
    bus.on('fireLit', (e) => this.onFireLit(e.id));
    bus.on('itemGained', () => { this.slowT = 0; });
    bus.on('itemLost', () => { this.slowT = 0; });
    // Lamp Oil: a flame on the staff anywhere, no brazier needed
    const before = g.itemFx;
    g.itemFx = (fx) => {
      before(fx);
      if (!fx.relight || !g.player.alive) return;
      g.player.takeFlame();
      g.bus.emit('toast', { text: 'The oil catches. Your flame burns again.', kind: 'good' });
    };
  }

  /** Flags the world owes the quest log from before this session. */
  private catchUp(): void {
    const g = this.g, q = g.quests, sim = g.sim;
    if ((q.isActive('main_first_light') || q.isDone('main_first_light')) && !sim.hasFlag('got_first_flame')) g.bus.emit('flagSet', { flag: 'got_first_flame' });
    if (sim.isFireLit('beacon_ridge') && !sim.hasFlag('morning_broke')) g.bus.emit('flagSet', { flag: 'morning_broke' });
  }

  // ================================================================ fires
  /** Fires can be added later (under the hills): pick up any we have not seen. */
  private syncFires(): void {
    const g = this.g, H = g.world.H, spots = g.world.spots;
    for (const f of g.world.fires.all()) {
      if (this.fires.has(f.id)) continue;
      const def = FIRES[f.id];
      const beacon = def.kind === 'beacon';
      const noun = beacon ? 'beacon' : def.kind === 'hearth' ? 'hearth' : def.kind === 'lantern' ? 'lantern' : 'brazier';
      this.firePrompts.set(f.id, {
        light: beacon ? this.P.lightBeacon : noun === 'brazier' ? { ...this.P.light, sub: def.name } : { label: `Light the ${noun}`, sub: def.name, icon: 'flame' },
        need: beacon ? this.P.needBeacon : noun === 'brazier' ? this.P.needBrazier : { label: `Light the ${noun}`, sub: 'You need a flame first', icon: 'flame' },
        take: { ...this.P.take, sub: def.name },
      });
      if (beacon) this.firePrompts.get(f.id)!.light = { ...this.P.lightBeacon, sub: def.name };
      const slot: FireSlot = { f, dot: { x: f.pos.x, z: f.pos.z, kind: f.lit ? 'fire' : 'unlit' }, handles: [] };
      const add = (x: number, y: number, z: number, radius: number, foot: boolean) => slot.handles.push(this.interact.add({
        id: `fire:${f.id}${foot ? ':foot' : ''}`, x, y, z, radius, priority: 0.6, reachY: 2.6,
        prompt: () => this.firePrompt(f),
        act: () => this.useFire(f, foot ? { x, y, z } : null),
      }));
      if (beacon) {
        const foot = spots.get(`beaconfoot:${f.id}`), top = spots.get(`beacontop:${f.id}`);
        if (foot) add(foot.x, foot.y, foot.z, 3.2, true);
        if (top) add(top.x, top.y, top.z, 4.6, false);
        if (!foot && !top) add(f.pos.x, H.h(f.pos.x, f.pos.z), f.pos.z, 3.5, true);
      } else {
        // a fire held up off the land (the Giant's bowls) is reached from the floor it stands on
        const y = f.under || f.pos.y > H.h(f.pos.x, f.pos.z) + 4 ? f.pos.y - 1.3 : H.h(f.pos.x, f.pos.z);
        add(f.pos.x, y, f.pos.z, f.id === 'thornring' ? 2.9 : def.kind === 'hearth' ? 3 : 2.4, false);
      }
      this.fires.set(f.id, slot);
    }
  }

  private hasFlame(): boolean { return this.g.sim.hasFlag('got_first_flame') || this.g.player.onFire; }

  private firePrompt(f: Fire): InteractPrompt | null {
    if (this.climbs.length && this.climbs.some((c) => c.f === f)) return null;
    const p = this.firePrompts.get(f.id)!;
    if (f.lit) return p.take;
    if (f.id === 'downs_ninewicks') return this.P.nine;
    return this.hasFlame() ? p.light : p.need;
  }

  private useFire(f: Fire, foot: { x: number; y: number; z: number } | null): void {
    const g = this.g, pl = g.player;
    this.interact.face(f.pos.x, f.pos.z, 0.7);
    if (f.lit) {
      pl.busy('kindle', 0.85, 0.5, () => {
        pl.takeFlame();
        g.sim.setRespawnFire(f.id);
        g.sfx('ui_equip', pl.pos.x, pl.pos.y + 1, pl.pos.z, 0.45);
      });
      return;
    }
    if (f.id === 'downs_ninewicks') { this.hint('Nine little wicks in a ring. One sweep of the lamplighter’s staff would catch them all.'); return; }
    if (!this.hasFlame()) {
      g.sfx('ui_error', undefined, undefined, undefined, 0.4);
      this.hint('Cold as a stone. Wren the lamplighter, in the yard, has a flame for you.');
      return;
    }
    const relight = g.sim.state.firesEverLit.includes(f.id);
    pl.busy('kindle', 1.1, 0.55, () => {
      if (foot) {
        // the flame runs up the tower and the basket catches at the top
        g.sfx('fire_ignite', foot.x, foot.y + 1, foot.z, 0.8);
        this.climbs.push({ f, t: 0, from: new THREE.Vector3(foot.x, foot.y + 1.2, foot.z), relight });
      } else this.kindle(f, relight);
    });
  }

  private kindle(f: Fire, relight: boolean): void {
    if (this.g.world.fires.light(f.id, false, relight)) this.g.sim.setRespawnFire(f.id);
  }

  private hint(text: string): void {
    if (this.time - this.hintT < 4) return;
    this.hintT = this.time;
    this.g.bus.emit('toast', { text, kind: 'info' });
  }

  private onFireLit(id: FireId): void {
    const g = this.g, f = g.world.fires.fires.get(id);
    const slot = this.fires.get(id);
    if (slot) slot.dot.kind = 'fire';
    if (!f || !f.lit) return;
    const beacon = f.kind === 'beacon';
    g.sfx(beacon ? 'beacon_light' : 'brazier_light', f.pos.x, f.pos.y, f.pos.z, beacon ? 1 : 0.85);
    if (id === 'beacon_ridge') { if (!g.sim.hasFlag('morning_broke')) this.morningT = 3.2; }
    else if (beacon) g.audio.stinger('beacon');
  }

  private updateFires(dt: number): void {
    const g = this.g, pl = g.player.pos, parts = g.world.particles;
    const below = g.world.caves.isUnder(pl.x, pl.y + 0.5, pl.z);
    for (const s of this.fires.values()) {
      s.dot.kind = s.f.lit ? 'fire' : 'unlit';
      const dx = s.f.pos.x - pl.x, dz = s.f.pos.z - pl.z;
      // on the land a tall beacon still shows from its hill's foot; under the hills only the fires of this level do
      const dyMax = s.f.under || below ? 14 : 60;
      if (dx * dx + dz * dz < 120 * 120 && Math.abs(s.f.pos.y - pl.y) < dyMax && s.f.under === below) g.hud.dots.push(s.dot);
    }
    // the ways round on the land (the sluice walk's near end), marked on the minimap
    if (!below) for (const m of WAYMARKS) if (Math.hypot(m.dot.x - pl.x, m.dot.z - pl.z) < 120) g.hud.dots.push(m.dot);
    // a flame climbing a beacon tower
    for (let i = this.climbs.length - 1; i >= 0; i--) {
      const c = this.climbs[i];
      c.t += dt;
      const u = Math.min(1, c.t / 1.4), top = c.f.pos;
      const k = u * u * (3 - 2 * u);
      const a = Math.atan2(c.from.x - top.x, c.from.z - top.z) + k * Math.PI * 3;
      const rad = Math.hypot(c.from.x - top.x, c.from.z - top.z) * (1 - k * 0.55);
      const y = c.from.y + (top.y - c.from.y) * k;
      const x = top.x + Math.sin(a) * rad, z = top.z + Math.cos(a) * rad;
      for (let n = 0; n < 3; n++) parts.ember(x, y, z, 0.5, 1.2);
      if (Math.random() < 0.5) parts.sparks(x, y, z, 1, 0xffc46b, 2, 0.12);
      g.world.lights.add(x, y, z, 9, 1.8, 0.9, 0.3);
      if (u >= 1) { this.climbs.splice(i, 1); this.kindle(c.f, c.relight); }
    }
    // the morning, a breath after the High Beacon catches
    if (this.morningT > 0) {
      this.morningT -= dt;
      if (this.morningT <= 0) {
        if (!g.sim.hasFlag('morning_broke')) g.bus.emit('flagSet', { flag: 'morning_broke' });
        g.audio.stinger('morning_breaks');
      }
    }
  }

  // ================================================================ chests
  /** Sit a model flat on the ground under its footprint, tilted to the slope (gently). */
  private seat(o: THREE.Object3D, x: number, z: number, yaw: number, w: number, d: number, sink: number, maxTilt = 0.32, base: Base = this.land): number {
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    // three samples: back middle, front left, front right
    const bx = x - fx * d / 2, bz = z - fz * d / 2;
    const lx = x + fx * d / 2 - rx * w / 2, lz = z + fz * d / 2 - rz * w / 2;
    const qx = x + fx * d / 2 + rx * w / 2, qz = z + fz * d / 2 + rz * w / 2;
    _a.set(bx, base(bx, bz), bz); _b.set(lx, base(lx, lz), lz); _c.set(qx, base(qx, qz), qz);
    _n.subVectors(_b, _a).cross(_v.subVectors(_c, _a)).normalize();
    if (_n.y < 0) _n.negate();
    const tilt = Math.acos(clamp(_n.y, -1, 1));
    if (tilt > maxTilt) _n.lerp(UP, 1 - maxTilt / tilt).normalize();
    const y = (_a.y + (_b.y + _c.y) / 2) / 2 - sink - Math.max(0, tilt - maxTilt) * Math.max(w, d) * 0.5;
    _qy.setFromAxisAngle(UP, yaw);
    _q.setFromUnitVectors(UP, _n).multiply(_qy);
    o.quaternion.copy(_q);
    o.position.set(x, y, z);
    return y;
  }

  private addChest(def: ChestSpot, base: Base = this.land): void {
    const g = this.g;
    const view = buildChest(def.tier);
    const y = this.seat(view.root, def.x, def.z, def.yaw, view.w, view.d, 0.03, 0.32, base);
    const open = g.sim.state.chests.includes(def.id);
    view.lid.rotation.x = open ? LID_OPEN : 0;
    view.treasure.visible = false;
    g.engine.scene.add(view.root);
    const slot: ChestSlot = {
      def, view, x: def.x, y, z: def.z, open, busy: false, t: -1, glintT: Math.random(),
      prompt: { label: def.tier === 'coffer' ? 'Open the coffer' : 'Open the barrow chest', sub: def.note ? 'Words are scratched on its lid' : def.tier === 'coffer' ? 'A mossy coffer' : 'A bronze-bound casket', icon: 'chest' },
      dot: { x: def.x, z: def.z, kind: 'chest' },
    };
    this.chests.push(slot);
    this.interact.add({
      id: `chest:${def.id}`, x: def.x, y, z: def.z, radius: 2.1, priority: 0.4,
      prompt: () => (slot.open || slot.busy ? null : slot.prompt),
      act: () => {
        slot.busy = true;
        this.interact.face(slot.x, slot.z, 0.6);
        g.player.busy('kindle', 0.8, 0.38, () => this.openChest(slot));
      },
    });
  }

  private openChest(s: ChestSlot): void {
    const g = this.g;
    s.busy = false;
    if (s.open) return;
    s.open = true;
    s.t = 0;
    s.view.treasure.visible = true;
    s.view.treasure.scale.setScalar(1);
    const top = _v.set(0, s.view.h + 0.25, 0.1);
    s.view.root.localToWorld(top);
    const p = g.world.particles;
    g.sfx('chest_open', top.x, top.y, top.z);
    p.flash(top.x, top.y, top.z, 0xfff0c0, 2.2, 0.2, 4);
    p.sparks(top.x, top.y, top.z, 26, 0xffd27a, 4.2, 0.13);
    p.ring(top.x, s.y + 0.1, top.z, 0xffe2a0, 3.4, 0.5, 2);
    for (let i = 0; i < 10; i++) p.emit({ x: top.x + (Math.random() - 0.5) * 0.5, y: top.y, z: top.z + (Math.random() - 0.5) * 0.4, vx: (Math.random() - 0.5) * 0.8, vy: 1.6 + Math.random() * 1.6, vz: (Math.random() - 0.5) * 0.8, life: 0.9 + Math.random() * 0.6, size: 0.16, sizeEnd: 0.02, color: 0xffe9a8, glow: 3, gravity: 1.2, drag: 1.4, shape: Shape.Star, additive: true });
    g.bus.emit('chestOpened', { id: s.def.id, zone: s.def.zone, tier: s.def.tier });
    // what is scratched on the lid (the Ford path's coffer says how to reach the Millrace flag)
    if (s.def.note) g.bus.emit('toast', { text: s.def.note, kind: 'info' });
    this.saveSoon.poke();
  }

  private updateChests(dt: number): void {
    const g = this.g, pl = g.player.pos, cam = g.engine.camera.position, parts = g.world.particles;
    for (const s of this.chests) {
      const cd2 = (cam.x - s.x) ** 2 + (cam.z - s.z) ** 2;
      const vis = cd2 < SHOW * SHOW;
      if (s.view.root.visible !== vis) s.view.root.visible = vis;
      // a chest on the other layer (the caves below, the land above) is as good as far away
      const d2 = Math.abs(pl.y - s.y) < 14 ? (pl.x - s.x) ** 2 + (pl.z - s.z) ** 2 : 1e9;
      if (!s.open && d2 < 35 * 35) g.hud.dots.push(s.dot);
      if (!vis || d2 > ANIM * ANIM) continue;
      if (s.t >= 0) {
        // the lid swings up with a little bounce; the hoard glows and its gold flies to you
        s.t += dt;
        const u = Math.min(1, s.t / 0.5);
        s.view.lid.rotation.x = LID_OPEN * easeOutBack(u, 2.4);
        const k = Math.max(0, 1 - s.t / 1.6);
        if (k > 0) { _v.set(0, s.view.h + 0.3, 0); s.view.root.localToWorld(_v); g.world.lights.add(_v.x, _v.y, _v.z, 6, 2.2 * k, 1.6 * k, 0.6 * k); }
        if (s.t > 0.45 && s.t < 1.2 && Math.random() < dt * 40) {
          _v.set((Math.random() - 0.5) * 0.4, s.view.h + 0.1, (Math.random() - 0.5) * 0.3); s.view.root.localToWorld(_v);
          const tx = pl.x - _v.x, ty = pl.y + 1.1 - _v.y, tz = pl.z - _v.z;
          parts.emit({ x: _v.x, y: _v.y, z: _v.z, vx: tx * 1.6, vy: ty * 1.6 + 2.2, vz: tz * 1.6, life: 0.55, size: 0.12, sizeEnd: 0.04, color: 0xffd76a, glow: 3, gravity: 4, drag: 0.6, shape: Shape.Spark, additive: true, stretch: 0.8 });
        }
        if (s.t > 1.1) s.view.treasure.scale.setScalar(Math.max(0.001, 1 - (s.t - 1.1) / 0.35));
        if (s.t > 1.45) { s.view.treasure.visible = false; s.view.lid.rotation.x = LID_OPEN; s.t = -1; }
        continue;
      }
      if (s.open || d2 > 25 * 25) continue;
      // a faint glint along the lid now and then, so a chest catches the eye
      s.glintT -= dt;
      if (s.glintT <= 0) {
        s.glintT = 0.7 + Math.random() * 1.3;
        _v.set((Math.random() - 0.5) * s.view.w * 0.9, s.view.h + 0.12 + Math.random() * 0.14, (Math.random() - 0.3) * s.view.d * 0.8);
        s.view.root.localToWorld(_v);
        parts.emit({ x: _v.x, y: _v.y, z: _v.z, life: 0.55, size: 0.04, sizeEnd: 0.34, color: 0xfff2c0, glow: 2.6, shape: Shape.Star, additive: true, spin: 1.5 });
        if (Math.random() < 0.4) parts.emit({ x: _v.x, y: _v.y, z: _v.z, vy: 0.35, life: 1.1, size: 0.07, sizeEnd: 0.01, color: 0xffe09a, glow: 2.5, drag: 0.5, shape: Shape.Soft, additive: true });
      }
    }
  }

  // ================================================================ collectibles
  private addPick(def: CollectibleSpot, base: Base = this.land): void {
    const g = this.g;
    const view = def.kind === 'dewdrop' ? buildDewdrop() : def.kind === 'glowstone' ? buildGlowstone() : buildSongstone();
    const ground = def.y ?? base(def.x, def.z);
    let y: number;
    if (def.kind === 'dewdrop') { y = ground + def.lift; view.root.position.set(def.x, y, def.z); }
    else {
      // stones stand on the ground: songstones turn their song to the Hollow
      const yaw = def.kind === 'songstone' ? Math.atan2(-def.x, -def.z) : (def.x * 7.13 + def.z * 3.7) % (Math.PI * 2);
      y = this.seat(view.root, def.x, def.z, yaw, 0.5, 0.45, 0.05, 0.22, base);
    }
    const found = g.sim.state.collectibles[def.kind].includes(def.id);
    if (found) view.take.visible = false;
    g.engine.scene.add(view.root);
    this.picks.push({ def, view, x: def.x, y, z: def.z, found, t: -1, phase: (def.x * 0.37 + def.z * 0.11) % 6.28, fxT: Math.random() });
  }

  private take(s: PickSlot): void {
    const g = this.g, p = g.world.particles;
    s.found = true;
    s.t = 0;
    const hy = s.y + s.view.heart;
    const col = PICK_COLOR[s.def.kind];
    g.sfx('pickup', s.x, hy, s.z);
    if (s.def.kind === 'songstone') g.sfx('glowworm_swirl', s.x, hy, s.z, 0.7, 1.2);
    p.flash(s.x, hy, s.z, col, 1.6, 0.18, 3.5);
    p.ring(s.x, hy, s.z, col, 2.2, 0.45, 2.2);
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2, r = 0.15 + Math.random() * 0.35;
      p.emit({ x: s.x + Math.cos(a) * r, y: hy + Math.random() * 0.3, z: s.z + Math.sin(a) * r, vx: Math.cos(a) * 0.4, vy: 1.4 + Math.random() * 2.2, vz: Math.sin(a) * 0.4, life: 0.8 + Math.random() * 0.7, size: 0.15, sizeEnd: 0.02, color: col, colorEnd: 0xffffff, glow: 3, drag: 1.1, shape: Shape.Star, additive: true, spin: 3 });
    }
    g.bus.emit('collectibleFound', { kind: s.def.kind, id: s.def.id });
    this.saveSoon.poke();
  }

  private updatePicks(dt: number): void {
    const g = this.g, pl = g.player, pp = pl.pos, cam = g.engine.camera.position, parts = g.world.particles, t = this.time;
    let lightD = 16 * 16, lightS: PickSlot | null = null;
    let songNear = false;
    for (const s of this.picks) {
      const cd2 = (cam.x - s.x) ** 2 + (cam.z - s.z) ** 2;
      const vis = cd2 < SHOW * SHOW;
      if (s.view.root.visible !== vis) s.view.root.visible = vis;
      // one on the other layer is as good as far away: no glint, no light, no song
      const dx = pp.x - s.x, dz = pp.z - s.z, d2 = Math.abs(pp.y - s.y) < 14 ? dx * dx + dz * dz : 1e9;
      if (!vis || d2 > ANIM * ANIM) continue;
      const v = s.view;
      const hy = s.y + v.heart;
      if (s.t >= 0) {
        // taken: a swell, then gone in a twinkle
        s.t += dt;
        const u = Math.min(1, s.t / 0.38);
        const k = u < 0.3 ? 1 + u * 0.8 : Math.max(0.001, 1.24 * (1 - (u - 0.3) / 0.7));
        v.take.scale.setScalar(k);
        if (s.def.kind === 'dewdrop') v.take.position.y = u * 0.5;
        if (u >= 1) { v.take.visible = false; s.t = -1; }
        continue;
      }
      if (s.found) continue;
      // ---- alive: a slow bob and turn, a pulse, a sparkle
      if (s.def.kind === 'dewdrop') {
        v.take.position.y = Math.sin(t * 1.6 + s.phase) * 0.1;
        v.spin.rotation.y += dt * 0.7;
        v.spin.rotation.z = Math.sin(t * 1.1 + s.phase) * 0.12;
      } else if (s.def.kind === 'glowstone') {
        v.spin.scale.setScalar(1 + Math.sin(t * 2.2 + s.phase) * 0.035);
        if (d2 < lightD) { lightD = d2; lightS = s; }
      }
      s.fxT -= dt;
      if (s.fxT <= 0 && d2 < 30 * 30) {
        const col = PICK_COLOR[s.def.kind];
        if (s.def.kind === 'dewdrop') {
          s.fxT = 0.35 + Math.random() * 0.4;
          const a = Math.random() * 6.28;
          parts.emit({ x: s.x + Math.cos(a) * 0.3, y: s.y + v.take.position.y + (Math.random() - 0.3) * 0.4, z: s.z + Math.sin(a) * 0.3, vy: 0.15, life: 0.9, size: 0.06, sizeEnd: 0.0, color: col, glow: 2.6, shape: Shape.Star, additive: true, spin: 2 });
        } else if (s.def.kind === 'glowstone') {
          s.fxT = 0.5 + Math.random() * 0.5;
          parts.ember(s.x + (Math.random() - 0.5) * 0.3, hy, s.z + (Math.random() - 0.5) * 0.3, 0.2, 0.5);
        } else {
          // notes drifting up off the rune
          s.fxT = d2 < 12 * 12 ? 0.45 + Math.random() * 0.4 : 1.2;
          _v.set((Math.random() - 0.5) * 0.15, 0.5, 0.25); v.root.localToWorld(_v);
          parts.emit({ x: _v.x, y: _v.y, z: _v.z, vx: (Math.random() - 0.5) * 0.3, vy: 0.45 + Math.random() * 0.3, vz: (Math.random() - 0.5) * 0.3, life: 1.8, size: 0.09, sizeEnd: 0.02, color: col, glow: 2.4, drag: 0.3, gravity: -0.1, shape: Shape.Soft, additive: true });
        }
      }
      if (s.def.kind === 'songstone' && d2 < 12 * 12) songNear = true;
      // ---- walk into it to take it
      if (pl.alive) {
        const reach = s.def.kind === 'songstone' ? 1.5 : 1.3;
        const cy = s.def.kind === 'dewdrop' ? s.y + v.take.position.y : hy;
        const py = clamp(cy, pp.y, pp.y + 1.6);
        if (d2 + (cy - py) ** 2 < reach * reach) this.take(s);
      }
    }
    // the nearest glowstone lights its hollow
    if (lightS) {
      const k = 0.75 + Math.sin(t * 2.2 + lightS.phase) * 0.25;
      g.world.lights.add(lightS.x, lightS.y + 0.6, lightS.z, 5.5, 1.6 * k, 0.95 * k, 0.35 * k);
    }
    // songstones hum to you when you are close
    this.songT -= dt;
    if (songNear && this.songT <= 0) {
      const s = this.picks.find((q) => q.def.kind === 'songstone' && !q.found && Math.abs(pp.y - q.y) < 14 && (pp.x - q.x) ** 2 + (pp.z - q.z) ** 2 < 144);
      this.songT = 3.5 + Math.random() * 3;
      if (s) g.sfx(Math.random() < 0.5 ? 'glowworm_swirl' : 'spirit_coo', s.x, s.y + 0.6, s.z, 0.35, 0.9 + Math.random() * 0.25);
    }
  }

  // ================================================================ places
  private updatePois(): void {
    const g = this.g, p = g.player.pos;
    const surface = !g.world.under && p.y > g.world.H.h(p.x, p.z) - 4;
    for (const s of this.pois) {
      const d2 = (p.x - s.x) ** 2 + (p.z - s.z) ** 2;
      const here = s.y === undefined ? surface : p.y > s.y - 3 && p.y < s.y + 14;
      if (s.inside) { if (d2 > (s.r + 3) ** 2 || !here) s.inside = false; continue; }
      if (d2 > s.r * s.r || !here) continue;
      s.inside = true;
      const first = !g.sim.state.pois.includes(s.id);
      g.bus.emit('poiReached', { poi: s.id, first });
      if (first) {
        g.hud.banner(s.vista ? 'A lookout' : 'Discovered', s.vista ?? POIS[s.id].name, '', false);
        g.audio.stinger('discover');
      }
    }
  }

  // ================================================================ quest glue
  private updateQuests(real: number): void {
    const g = this.g, q = g.quests;
    this.store.tick(real);
    this.trackT -= real;
    if (this.trackT > 0) return;
    this.trackT = 0.25;
    if (q.tracked !== this.lastTracked) { this.lastTracked = q.tracked; this.store.poke(); }
    // the Mistfall's last step has no place of its own: point at the nearest beacon still to be held
    const where = q.currentWaypoint() ?? (q.tracked === 'main_mistfall' ? pickTarget<string>(g.trials.unheldBeacons(), (t) => g.locate(t), g.player.pos, 0, () => false) : null);
    const at = where ? this.onGiant(where) ?? this.wayTo(g.locate(where)) : null;
    if (!q.tracked) {
      // nothing in hand: point at whoever has the next chapter, or a side quest while your level catches up
      const up = q.nextUp(), who = up ? (up.low ? up.side?.giver : up.def.giver) : undefined, to = who ? this.wayTo(g.locate(who)) : null;
      if (!up || !who || !to) { g.hud.waypoint = null; return; }
      const w = g.hud.waypoint ?? { x: 0, y: 0, z: 0, label: '' };
      w.x = to.x; w.y = to.y; w.z = to.z; w.label = shorten(up.low ? up.side!.name : up.def.name);
      g.hud.waypoint = w;
      return;
    }
    if (!where || !at) { g.hud.waypoint = null; return; }
    const w = g.hud.waypoint ?? { x: 0, y: 0, z: 0, label: '' };
    w.x = at.x; w.y = at.y; w.z = at.z;
    w.label = shorten(q.describe(q.tracked).stepText);
    g.hud.waypoint = w;
  }

  /**
   * Up on the Unfinished Giant the arrow leads along the climb, landing by landing (giantway.ts). The climb's own
   * step names the boots as its place, but its goal is the crown: once you are on him it leads up, not back down.
   */
  private onGiant(where: string): { x: number; y: number; z: number } | null {
    const g = this.g, q = g.quests, id = q.tracked;
    if (!id) return null;
    const step = q.def(id)?.steps[q.describe(id).step];
    const climb = !!step?.objectives.some((o) => o.type === 'dungeon' && o.dungeon === 'giant');
    const to = climb ? { x: GIANT.crown[0], y: GIANT.crown[1], z: GIANT.crown[2] } : g.locate(where);
    return to ? giantLead(GIANT.route, g.player.pos, to) : null;
  }

  /** Under the hills (or out of them) the arrow points at the next doorway on the way, not through the rock. */
  private wayTo(at: { x: number; y: number; z: number } | null): { x: number; y: number; z: number } | null {
    if (!at) return null;
    const g = this.g, caves = g.world.caves;
    const d = nextDoor(g.player.pos, at, (p) => caves.isUnder(p.x, p.y + 0.5, p.z));
    if (!d) {
      // on the land, a goal behind something you cannot pass points first at where the way round starts (vias.ts)
      const v = surfaceVia(g.player.pos, at);
      return v ?? at;
    }
    return { x: d.x, y: d.land ? g.world.H.h(d.x, d.z) : d.y, z: d.z };
  }

  // ================================================================ quick slots
  private bestFood(): string | null {
    let best: string | null = null, score = 0;
    for (const s of this.g.sim.state.pack) {
      const use = itemDef(s.item).use;
      if (!use || s.count <= 0) continue;
      const k = (use.heal ?? 0) + (use.regen ? use.regen.fraction * 0.8 : 0);
      if (k > score) { score = k; best = s.item; }
    }
    return best;
  }

  private updateQuick(real: number): void {
    const g = this.g, hud = g.hud, sim = g.sim;
    this.slowT -= real;
    if (this.slowT <= 0) {
      this.slowT = 0.25;
      this.food = this.bestFood();
      this.quick0.icon = this.food ? itemIcon(this.food) : ICON.food;
      this.quick0.n = this.food ? sim.countItem(this.food) : 0;
      this.quick1.icon = itemIcon('thistle_seed');
      this.quick1.n = sim.countItem('thistle_seed');
      hud.quick[0] = this.quick0;
      hud.quick[1] = this.quick1;
    }
    if (g.input.pressed('use1')) {
      const pl = g.player;
      if (!this.food || !pl.alive) { g.sfx('ui_error', undefined, undefined, undefined, 0.5); return; }
      if (sim.state.hp >= sim.stats().maxHp - 0.5) { g.sfx('ui_error', undefined, undefined, undefined, 0.4); this.hint('You’re full of beans. Save it for later.'); return; }
      if (g.useItem(this.food)) this.slowT = 0;
    }
  }

  // ================================================================ frame
  update(dt: number, real: number): void {
    this.time += real;
    this.updateQuests(real);
    if (this.saveSoon.tick(real)) this.g.sim.save();
    this.fireSyncT -= real;
    if (this.fireSyncT <= 0) { this.fireSyncT = 1; this.syncFires(); }
    this.updateFires(dt);
    if (dt <= 0) return;
    this.updateChests(dt);
    this.updatePicks(dt);
    this.updatePois();
    this.updateQuick(real);
  }
}
