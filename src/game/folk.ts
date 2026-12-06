// The folk of the Hollow and the hills, standing where their work is: breathing,
// fidgeting, getting on with their jobs, turning to look when you come close,
// and turning to face you when you talk. Also answers "where is ...?" for the
// map and the compass, and runs the services that need the world (inn rest).
import * as THREE from 'three';
import { Geo } from '../art/geo';
import { B, buildHuman, NPC_LOOKS, newAnim, poseHuman, type HumanAnim } from '../art/human';
import type { Rig } from '../art/rig';
import { angleDelta, clamp, damp, dampAngle, mulberry32 } from '../core/math';
import { walled } from './walled';
import { COURSES, FIRES, NPCS, type CourseId, type EliteId, type FireId, type NpcId, type PoiId } from '../data/roster';
import { castShadow } from '../render/engine';
import { outlineMaterial, toon } from '../render/toon';
import { SERVICE_LIVE, type NpcMarker } from '../sim/quests';
import type { MapDot, TagOpts } from '../ui/hud';
import { HOLLOW_NPCS } from '../world/hollow';
import { UNDER_POI } from '../world/under';
import { UNDER_NPCS } from '../world/undergrowth';
import { campSpec, pickCamp } from './campnear';
import type { Camp } from './combat/types';
import { CAMPS, COURSES_AT, ELITE_SPOTS, FIELD_NPCS, POI_AT } from './data/population';
import { UNDER_CAMPS, UNDER_ELITE_SPOTS } from './data/underpop';
import type { Game, GameSystem } from './game';
import type { Interact, InteractHandle, InteractPrompt } from './interact';
import { Round, ROUNDS, wanted } from './life/rounds';

type Mode = HumanAnim['mode'];

interface Person {
  id: NpcId;
  rig: Rig;
  anim: HumanAnim;
  x: number; y: number; z: number;
  /** the way they face when nobody is about */
  home: number;
  yaw: number;
  /** what they do with their hands all day */
  work: Mode;
  seated: boolean;
  size: number;
  /** height of the nameplate above their feet */
  plate: number;
  /** seconds of gladness left: a quest was just handed in to them */
  gladT: number;
  look: number;
  gestureT: number;
  gestureLeft: number;
  rng: () => number;
  marker: NpcMarker;
  tag: TagOpts;
  markOnly: TagOpts;
  dot: MapDot;
  shown: boolean;
  /** folk on a daily round (life/rounds.ts), and the talk spot that follows them */
  round: Round | null;
  ia: InteractHandle | null;
  /** their body in the physics world, moved with them (they stop while the hero is close, so it never walks into anyone) */
  body: ReturnType<Game['physics']['addKinematicBox']> | null;
  /** wanted by a quest, or night: they keep (or go back to) their post */
  held: boolean;
  /** seconds to the next small thing done at a stop (lighting a taper at the shrine) */
  doT: number;
}

/** Working folk: what they do and what they hold while they do it. */
const WORK: Partial<Record<NpcId, Mode>> = { maeve: 'hammer', dunmow: 'sweep', teasel: 'sit' };
/** Folk who talk with their hands a lot. */
const CHATTY: Partial<Record<NpcId, number>> = { marigold: 0.55, fennick: 0.15, wren: 0.3, tuft: 0.35, pip: 0.4, miller: 0.35 };

const LOOK_AT = 5, TURN_TO = 3.4, CULL = 70, PLATE = 16, MARK = 40;
/** The stable's talk-menu line for what Bryony will do. */
const STABLE_LABEL = { loaner: 'Borrow the loaner boar', saddle: 'Saddle up your boar', stable: 'Stable your boar', busy: 'Visit the stable' } as const;
const _v = new THREE.Vector3();

/** The hands of someone on a round: their own work at their post, the stop's job elsewhere, and an armful carried on from a 'carry' stop. */
function roundMode(r: Round, work: Mode): Mode {
  if (r.walking) return r.doing === 'carry' ? 'carry' : 'none';
  if (r.home) return work;
  return r.doing === 'carry' || r.doing === 'sweep' || r.doing === 'talk' ? r.doing : 'none';
}

export class Folk implements GameSystem {
  readonly people = new Map<NpcId, Person>();
  private list: Person[] = [];
  private talking: Person | null = null;
  private talkAge = 0;
  private markT = 0;
  private rest: { t: number; stage: number } | null = null;
  private prompts = new Map<NpcId, InteractPrompt>();
  private propMat = toon({ vertexColors: true, rim: 0.3 });
  private propInk = outlineMaterial(0x2b2118, 0.012, true);

  constructor(private g: Game, private interact: Interact) {
    const all: [NpcId, [number, number, number]][] = [
      ...(Object.entries(HOLLOW_NPCS) as [NpcId, [number, number, number]][]),
      ...(Object.entries(FIELD_NPCS) as [NpcId, [number, number, number]][]),
      ...(Object.entries(UNDER_NPCS) as [NpcId, [number, number, number]][]),
    ];
    const H = g.world.H;
    // whoever a quest is handed in to is glad of it for a few seconds
    // (the one being spoken to: a talk opened by a press, or by the dialogue window itself in a chain of scenes)
    let spoken: NpcId | null = null;
    g.bus.on('npcTalked', (e) => { spoken = e.npc; });
    g.bus.on('questCompleted', () => {
      const p = this.talking ?? (spoken && g.windows?.isOpen ? this.people.get(spoken) : undefined);
      if (p) p.gladT = 6;
    });
    const colliders: { type: 'cyl'; x: number; y: number; z: number; r: number; hh: number }[] = [];
    all.forEach(([id, [x, z, facing]], i) => {
      const look = NPC_LOOKS[id];
      const size = look.size ?? 1;
      const rig = buildHuman(look);
      const anim = newAnim(i * 1.37 + 0.4);
      const p: Person = {
        id, rig, anim, x, y: id in UNDER_NPCS ? H.floorAt(x, z) + (id === 'rootwhistle' ? 0.3 : 0) : H.h(x, z), z, home: facing, yaw: facing, work: WORK[id] ?? 'none', seated: false, size,
        plate: 1.95 * size, gladT: 0, look: 0, gestureT: 3 + (i % 5) * 1.7, gestureLeft: 0, rng: mulberry32(101 + i * 17), marker: 'none',
        tag: { name: NPCS[id].name, sub: NPCS[id].role, marker: 'none' }, markOnly: { marker: 'none' },
        dot: { x, z, kind: 'npc' }, shown: true,
        round: ROUNDS[id] ? new Round(ROUNDS[id]!, i) : null, ia: null, body: null, held: false, doT: 2,
      };
      if (p.round) p.body = g.physics.addKinematicBox(x, p.y + 0.8 * size, z, 0.26 * size, 0.8 * size, 0.26 * size);
      if (p.work === 'sit' && !this.seat(p)) p.work = 'none';
      this.dress(p);
      rig.root.position.set(p.x, p.y, p.z);
      rig.root.rotation.y = p.yaw;
      g.engine.scene.add(rig.root);
      this.people.set(id, p);
      this.list.push(p);
      if (!p.seated && !p.round) colliders.push({ type: 'cyl', x: p.x, y: p.y + 0.8 * size, z: p.z, r: 0.3 * size * Math.max(1, (look.bulk ?? 1) * 0.9), hh: 0.8 * size });
      this.prompts.set(id, { label: 'Talk', sub: NPCS[id].name, icon: 'talk' });
      p.ia = interact.add({
        id: `npc:${id}`, x: p.x, y: p.seated && !(id in UNDER_NPCS) ? H.h(p.x, p.z) : p.y, z: p.z, radius: p.seated ? 2.4 : 2.7, priority: 1,
        prompt: () => this.prompts.get(id)!,
        act: () => this.talk(p),
      });
    });
    g.physics.addProps(colliders);

    // where things are, for the map and the compass
    const prevLocate = g.locate;
    g.locate = (id: string) => this.locate(id) ?? prevLocate(id);
    // services that need the world
    const prevService = g.service;
    g.service = (npc, job) => this.service(npc, job) || prevService(npc, job);
    SERVICE_LIVE.stable = () => STABLE_LABEL[this.stableAction()];
  }

  // ------------------------------------------------------------ setting up
  /** Granny Teasel sits on the bench by her door. Found from the door the Hollow built. */
  private seat(p: Person): boolean {
    const door = this.g.world.spots.get('door:teasel');
    if (!door) return false;
    // the bench stands at (2.6, 3.4) in the cottage's own frame, the door at (-0.744, 3.8), both scaled 1.15
    const s = 1.15, lx = (2.6 + 0.744) * s, lz = (3.4 - 3.8) * s, c = Math.cos(door.ry), sn = Math.sin(door.ry);
    const by = door.ry - 0.3;
    // sit a hand's width back from the middle of the seat
    p.x = door.x + lx * c + lz * sn - Math.sin(by) * 0.04;
    p.z = door.z - lx * sn + lz * c - Math.cos(by) * 0.04;
    const seatTop = door.y + 0.51 * s;
    p.y = seatTop - 0.36 * p.size;
    p.home = p.yaw = by;
    p.seated = true;
    p.plate = 1.5 * p.size;
    return true;
  }

  /** Tools in hand for the folk who work. */
  private dress(p: Person): void {
    const g = new Geo();
    if (p.id === 'maeve') {
      // a charcoal burner's mallet: the handle runs on from the fist, the head across it
      g.limb(0, 0.07, 0.0, 0, -0.3, 0.0, 0.022, 0.026, 6, { color: 0x6a4a2c, colorTop: 0x8a643c });
      g.cyl(0.055, 0.06, 0.17, 7, [0, -0.32, -0.085, Math.PI / 2, 0, 0], { color: 0x3c3f45, colorTop: 0x6a6e76 });
      g.cyl(0.066, 0.066, 0.025, 7, [0, -0.32, 0.07, Math.PI / 2, 0, 0], { color: 0x2c2826 });
    } else if (p.id === 'dunmow') {
      // a besom broom, reaching from his hands to the cobbles
      // (in the forearm's frame the floor lies down and behind, while he leans into the sweep)
      const dy = -0.7, dz = -0.714, L = 0.76, B0 = 0.3;
      const tilt = Math.atan2(-dz, -dy); // turns +y to point back up the handle
      g.limb(0, -dy * 0.12, -dz * 0.12, 0, dy * L, dz * L, 0.02, 0.022, 6, { color: 0x8a643c, colorTop: 0xa07a48 });
      g.cyl(0.032, 0.032, 0.06, 6, [0, dy * (L + 0.02), dz * (L + 0.02), tilt, 0, 0], { color: 0xb99a66 });
      g.cone(0.13, B0, 7, [0, dy * (L + B0), dz * (L + B0), tilt, 0, 0], { color: 0xc9a85a, colorTop: 0xa8843e });
    } else return;
    const geo = g.build({ smooth: true });
    const grp = new THREE.Group();
    grp.add(castShadow(new THREE.Mesh(geo, this.propMat)), new THREE.Mesh(geo, this.propInk));
    p.rig.bones[B.WeapR].add(grp);
  }

  // ------------------------------------------------------------ talking
  private talk(p: Person): void {
    const g = this.g;
    this.interact.face(p.x, p.z, 0.6);
    this.talking = p;
    this.talkAge = 0;
    g.windows?.talk(p.id);
  }

  // ------------------------------------------------------------ where is
  locate(id: string): { x: number; y: number; z: number } | null {
    const p = this.people.get(id as NpcId);
    if (p) return { x: p.x, y: p.y, z: p.z };
    // a fire first: a few fires share their id with the place round them (the Fallen-star Lantern stands
    // 17 m from where the roots drop you), and a step that asks for the fire wants the fire itself
    if (id in FIRES) {
      const f = this.g.world.fires.fires.get(id as FireId);
      // a beacon is lit from the foot of its tower, not reached at its flame 30 m up a cliff
      const foot = f && FIRES[id as FireId].kind === 'beacon' ? this.g.world.spots.get(`beaconfoot:${id}`) : undefined;
      if (foot) return { x: foot.x, y: foot.y, z: foot.z };
      if (f) return { x: f.pos.x, y: f.pos.y, z: f.pos.z };
    }
    const poi = POI_AT[id as PoiId];
    if (poi) return { x: poi[0], y: this.g.world.H.h(poi[0], poi[1]), z: poi[1] };
    const deep = UNDER_POI[id as PoiId];
    if (deep) return { x: deep[0], y: id === 'long_stair' ? this.g.world.H.h(deep[0], deep[1]) : this.g.world.H.floorAt(deep[0], deep[1]), z: deep[1] };
    if (id.startsWith('elite:')) return this.eliteAt(id.slice(6) as EliteId);
    if (id.startsWith('kill:')) return this.campNear(id.slice(5));
    const c = COURSES_AT[id as CourseId];
    if (c) return { x: c.start[0], y: this.g.world.H.h(c.start[0], c.start[1]), z: c.start[1] };
    // the courses under the hills are laid out by Courses (built after us), on the cave floor
    if (id in COURSES) return this.g.courses?.where(id as CourseId) ?? null;
    return null;
  }

  /** Where an elite keeps: its spot on the land or under it (lair bosses fall back to their step's place). */
  private eliteAt(id: EliteId): { x: number; y: number; z: number } | null {
    const H = this.g.world.H;
    const up = ELITE_SPOTS.find((e) => e.elite === id && !e.scripted);
    if (up) return { x: up.x, y: H.h(up.x, up.z), z: up.z };
    const down = UNDER_ELITE_SPOTS.find((e) => e.elite === id);
    return down ? { x: down.x, y: H.floorAt(down.x, down.z), z: down.z } : null;
  }

  /** The nearest camp for a kill objective: `kind@zone`, either may be empty, `*` for the rare's hideout. */
  private campNear(spec: string): { x: number; y: number; z: number } | null {
    const g = this.g, H = g.world.H, p = g.player.pos, foes = g.foes?.combat.enemies ?? [];
    const yOf = (c: Camp, under: boolean): number => (under ? H.floorAt(c.x, c.z) : H.h(c.x, c.z));
    // a camp near enough to be awake (combat/world.ts wakes them within 95 m) with nobody standing in it was just emptied
    const live = (c: Camp, under: boolean): number | null => {
      if (Math.hypot(c.x - p.x, yOf(c, under) - p.y, c.z - p.z) > 80) return null;
      let n = 0;
      for (const e of foes) if (e.group === c.id && e.state !== 'dead') n++;
      return n;
    };
    const pick = pickCamp([{ camps: CAMPS, under: false }, { camps: UNDER_CAMPS, under: true }], campSpec(spec), p, g.sim.level(), yOf, live);
    return pick ? { x: pick.camp.x, y: pick.y, z: pick.camp.z } : null;
  }

  // ------------------------------------------------------------ services
  service(npc: NpcId, job: string): boolean {
    if (job === 'inn') {
      if (!this.rest) { this.rest = { t: 0, stage: 0 }; this.g.hud.fade(true); }
      return true;
    }
    if (job === 'stable') { this.stable(); return true; }
    return false;
  }

  /** What Bryony's stable does for you right now (the talk menu shows it as the service's label). */
  stableAction(): 'loaner' | 'saddle' | 'stable' | 'busy' {
    const tr = this.g.travel;
    if (!tr) return 'loaner';
    if (tr.riding && tr.loaner) return 'busy';
    if (tr.boarAway) return 'stable';
    return this.g.sim.state.boar.tamed ? 'saddle' : 'loaner';
  }

  /** Bryony's stable: lend the loaner, saddle up your own boar, or take him in for the night. */
  private stable(): void {
    const g = this.g, tr = g.travel;
    const say = (text: string, then?: () => void): void => {
      if (g.windows) g.windows.scene({ id: 'bryony.stable', lines: [{ speaker: 'bryony', text }] }, then);
      else then?.();
    };
    const name = g.sim.state.boar.name ?? 'your boar';
    switch (this.stableAction()) {
      case 'busy':
        say('Finish your laps first, love. Turnip hates to stop halfway.');
        return;
      case 'stable':
        tr.stableBoar();
        say(`In he goes. A brush, a bucket of turnips and a nap, and ${name === 'your boar' ? 'he' : name}’ll come running when you whistle.`);
        return;
      case 'saddle':
        say('He’s been waiting by the gate all morning. Up you get!', () => tr.summon());
        return;
      case 'loaner': {
        const gift = g.sim.countItem('boar_treat') < 1;
        if (gift) g.sim.addItem('boar_treat', 1);
        say(gift
          ? 'Take old Turnip for a trot. He knows his own way home. And here, a treat: the wild one in the paddock can be won over, if you stand your ground.'
          : 'Take old Turnip for a trot. He knows his own way home when you hop off.', () => tr.summon());
      }
    }
  }

  private restUpdate(real: number): void {
    const r = this.rest;
    if (!r) return;
    const g = this.g;
    r.t += real;
    if (r.stage === 0 && r.t > 1.0) {
      r.stage = 1;
      g.sim.healPlayer(g.sim.stats().maxHp);
      const sky = g.world.sky;
      // sleep through to morning, unless it is morning already
      if (sky.tod < 0.255 || sky.tod > 0.42) sky.tod = 0.285;
      g.sim.save();
      g.bus.emit('toast', { text: 'You doze by the Kettle and Wick’s hearth and wake to the smell of toast. Fully rested.', kind: 'good' });
    } else if (r.stage === 1 && r.t > 1.9) {
      g.hud.fade(false);
      g.sfx('ui_equip', undefined, undefined, undefined, 0.5);
      this.rest = null;
    }
  }

  // ------------------------------------------------------------ frame
  update(dt: number, real: number): void {
    const g = this.g, pl = g.player.pos, cam = g.engine.camera.position, hud = g.hud;
    this.restUpdate(real);
    // the world holds still behind a pause menu, but whoever you are talking to keeps breathing
    const step = Math.min(dt > 0 ? dt : this.talking ? real : 0, 0.05);

    // who we are talking to stays turned to us while the window is up
    if (this.talking) {
      this.talkAge += real;
      if (!g.windows?.isOpen && this.talkAge > 0.6) this.talking = null;
    }

    // markers change rarely: a few times a second is plenty
    this.markT -= real;
    const refresh = this.markT <= 0;
    if (refresh) this.markT = 0.25;

    for (const p of this.list) {
      if (refresh) {
        p.marker = g.quests.markerFor(p.id);
        p.tag.marker = p.marker; p.markOnly.marker = p.marker;
        p.dot.kind = p.marker === 'yellow' ? 'quest' : p.marker === 'turnin' ? 'turnin' : 'npc';
        // on a round: home and stay when a quest wants them, at night, or (Pip) while his course is run
        if (p.round) p.held = g.world.sky.daylight < 0.3 || wanted(g.quests, p.id) || (p.id === 'pip' && !!g.courses?.active);
      }
      // folk on the other layer (the market under the Hollow, say) are as good as far away: no plate, no turning to look
      const d0 = Math.abs(pl.y - p.y) < 14 ? Math.hypot(pl.x - p.x, pl.z - p.z) : 1e4;
      if (p.round) this.walk(p, step, d0);
      const dx = pl.x - p.x, dz = pl.z - p.z;
      const d = Math.abs(pl.y - p.y) < 14 ? Math.hypot(dx, dz) : 1e4;
      // the minimap: folk nearby, and quest givers from anywhere (pinned to the rim)
      if (d < 120 || p.dot.kind !== 'npc') hud.dots.push(p.dot);

      const cd2 = (cam.x - p.x) ** 2 + (cam.z - p.z) ** 2;
      const show = cd2 < CULL * CULL;
      if (show !== p.shown) { p.shown = show; p.rig.root.visible = show; if (show) p.rig.snap(); }
      if (!show) continue;

      // ---- what to do
      const talking = this.talking === p;
      const toPlayer = Math.atan2(dx, dz);
      const near = d < LOOK_AT && g.player.alive;
      const rd = p.round, walking = !!rd?.walking;
      let mode: Mode = rd ? roundMode(rd, p.work) : p.work;
      if (talking) mode = p.seated ? 'sit' : 'talk';
      else if (mode !== 'sit' && mode !== 'none' && d < TURN_TO) mode = 'none'; // down tools to greet you
      if (mode === 'none' && !talking && !walking) {
        p.gestureT -= step;
        if (p.gestureT <= 0) {
          p.gestureLeft = 1.4 + p.rng() * 1.4;
          p.gestureT = p.gestureLeft + 5 + p.rng() * 9 * (1 - (CHATTY[p.id] ?? 0));
        }
        if (p.gestureLeft > 0) { p.gestureLeft -= step; mode = 'talk'; }
      }
      // ---- turning: the body to you when talking or close by, back home when you leave
      if (walking) p.yaw = dampAngle(p.yaw, rd!.yaw, 9, step);
      else if (!p.seated) {
        const want = talking || (near && d < TURN_TO) ? toPlayer : p.home;
        p.yaw = dampAngle(p.yaw, want, talking ? 6 : near ? 2.6 : 1.2, step);
      }
      // (stopped to take in a view, they look slowly about)
      const idleLook = rd && !walking && rd.doing === 'look' ? Math.sin(p.anim.time * 0.4 + p.anim.seed) * 0.7 : 0;
      const headWant = talking || near ? clamp(angleDelta(p.yaw, toPlayer), -1.1, 1.1) : idleLook;
      p.look = damp(p.look, headWant, 5, step);

      // ---- pose
      const a = p.anim;
      a.time += step;
      a.mode = mode;
      a.speaking = talking;
      // glad for a few seconds after a hand-in: the smile eases in and out
      p.gladT = Math.max(0, p.gladT - step);
      a.glad = damp(a.glad ?? 0, p.gladT > 0 ? 1 : 0, 7, step);
      a.speed = rd?.speed ?? 0;
      if (walking) a.phase += (a.speed / 0.6) * step;
      // a small thing done at a stop: a taper lit at the shrine now and then
      if (rd && !walking && rd.doing === 'kindle' && !talking && !near) {
        if (!a.action && (p.doT -= step) <= 0) { a.action = 'kindle'; a.actionT = 0; p.doT = 3.5 + p.rng() * 3; }
      }
      if (a.action === 'kindle') { a.actionT += step / 1.2; if (a.actionT >= 1) { a.action = ''; a.actionT = 0; } }
      const rate = poseHuman(p.rig, a);
      const r = p.rig;
      // a slow shift of weight from foot to foot, and the head turned toward you
      if (!p.seated && !walking) { const sway = Math.sin(a.time * 0.45 + a.seed) * 0.03; r.r(B.Hips, 0, 0, sway); r.r(B.Spine, 0, 0, -sway * 0.8); }
      r.r(B.Head, -0.05 * Math.min(1, Math.abs(p.look)), p.look * 0.78, 0);
      if (p.id === 'wren') {
        const gaze = p.look * 0.13;
        r.r(B.EyeL, 0, gaze);
        r.r(B.EyeR, 0, gaze);
      }
      r.r(B.Spine, 0, p.look * 0.22, 0);
      r.apply(step, rate);
      r.root.position.set(p.x, p.y, p.z);
      r.root.rotation.y = p.yaw;

      // ---- names over heads
      // A name is not read through a house: with a wall between the lens and their head only the quest mark shows
      // (that one is for finding them). Not asked of whoever is being spoken to, or anyone within arm's reach.
      const cameraDistance2 = cd2 + (cam.y - p.y - p.plate) ** 2;
      const fullName = d < PLATE && (talking || cameraDistance2 < 30 ** 2);
      const hid = fullName && d > 3 && !talking && walled(p, g.physics, cam, p.x, p.y + p.plate - 0.35, p.z, g.time);
      if (fullName && !hid) hud.tag(p.x, p.y + p.plate, p.z, p.tag);
      else if (d < MARK && cameraDistance2 < 46 ** 2 && p.marker !== 'none') hud.tag(p.x, p.y + p.plate, p.z, p.markOnly);
    }
  }

  /** On their round: step along it, and take their talk spot, map dot and body with them. */
  private walk(p: Person, step: number, d: number): void {
    const r = p.round!, g = this.g;
    r.tick(step, { hold: p.held, stay: this.talking === p || (d < 4.5 && g.player.alive) });
    if (r.x !== p.x || r.z !== p.z) {
      p.x = r.x; p.z = r.z; p.y = g.world.H.h(p.x, p.z);
      p.dot.x = p.x; p.dot.z = p.z;
      p.ia?.move(p.x, p.y, p.z);
      p.body?.setNextKinematicTranslation({ x: p.x, y: p.y + 0.8 * p.size, z: p.z });
    }
    if (!r.walking) p.home = r.yaw;
  }

  /** Who is out on their round just now (for the map and tests). */
  roundState(id: NpcId): { x: number; z: number; walking: boolean; at: number; held: boolean } | null {
    const p = this.people.get(id);
    return p?.round ? { x: p.x, z: p.z, walking: p.round.walking, at: p.round.at, held: p.held } : null;
  }

  /** World position of a folk's head, for cameras that want to frame them. */
  headOf(id: NpcId, out: THREE.Vector3 = _v): THREE.Vector3 | null {
    const p = this.people.get(id);
    return p ? out.set(p.x, p.y + p.plate - 0.35, p.z) : null;
  }
}
