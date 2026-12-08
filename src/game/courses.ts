// The timed courses: a start post, a 3-2-1, gates in order with a rising
// chime and a split against your best, and a finish that feels like winning.
// The sim keeps bests, medals and rewards (courseFinished → personalBest);
// this runs the course in the world. The land's courses come from COURSES_AT;
// the four under the hills from underCourses() (data/underpop.ts), built on
// the cave floor once the undergrowth has planted their caps and roots.
//
//   glide    a seed head in hand at the start: leap and drift through the hoops
//   ride     a loop: laps on the stable's loaner boar; a line: a barrel (a rail)
//   archery  sixty seconds on the line; arrows through targets score
//   run / climb / hop   on foot
import * as THREE from 'three';
import { buildStartPost, buildTarget, buildTargetSlide, gateBeamGeometry, gateRingGeometry, markerGeometry, type TargetLook } from '../art/rigprops';
import { damp, dampAngle, TAU } from '../core/math';
import { COURSES, type CourseId, type NpcId } from '../data/roster';
import { Shape } from '../render/fx';
import { glow } from '../render/toon';
import type { StingerId } from '../audio/audio';
import { SPLITS_KEY } from '../sim/saves';
import type { IconId } from '../ui/icons';
import { TOAD_CAPS } from '../world/undergrowth';
import { ARCHERY_SCORE, COURSE_PACE, COURSES_AT, type CourseDef } from './data/population';
import { underCourses, type UnderCourseDef } from './data/underpop';
import type { Game, GameSystem } from './game';
import type { InteractHandle, InteractPrompt } from './interact';
import { isNewBest, resultLine } from './courseresult';
import { settle } from './openground';
import { startPost } from './placed';
import { stuckWorld } from './resume';
import type { Rigs } from './rigs';
import { distToPath, fmtClock, fmtSplit, GateSeq, inGate, MEDAL_NAME, nextMedal, pathFractions, segHits, slidePos, targetPoints, type Medal } from './rigmath';

/** Everything worth a tweak while playing. */
export const COURSE_TUNE = {
  /** seconds per count of the 3-2-1 */
  countStep: 0.85,
  /** a run ends if you stray this far (flat metres) from the line of gates */
  leaveBy: 60,
  /** hold interact this long to give up */
  giveUpHold: 1,
  /** "Run it again" stays on offer this long after a run ends */
  retryFor: 14,
  /** glide: grounded this long without a seed head before the last hoop ends the run */
  landedShort: 1.5,
  /** a run that starts further than this from its post fades you there */
  fadeFrom: 9, fadeTime: 0.65,
  /** walking onto the mark during the count */
  walkSpeed: 3.2,
  /** boar run: ride on this long past the line before hopping off */
  rideOn: 1.3,
  /** the finish line's freeze-frame (real seconds) */
  finishFreeze: 0.12,
  /** how long the final time stays up */
  resultFor: 4,
  /** archery: how fast the slides run (half-cycles per second) */
  slideSpeed: 0.45,
};

type Ride = 'foot' | 'glide' | 'boar' | 'rail' | 'archery';
type Phase = 'idle' | 'fade' | 'ready' | 'run';

interface Course {
  id: CourseId; def: CourseDef; name: string; scored: boolean; ride: Ride; laps: number;
  /** world centres of the gates */
  gx: number[]; gy: number[]; gz: number[];
  /** the line from the start through every gate in order (for straying) */
  lineX: number[]; lineZ: number[];
  sx: number; sy: number; sz: number; facing: number;
  prompt: InteractPrompt; retry: InteractPrompt; bestSig: string;
  /** the rail a ride boards by id (the reed raft), rather than the nearest one */
  railId?: string;
}

/** The ground a course stands on: the land, or the cave floor under the hills. */
type Base = (x: number, z: number) => number;

interface Target {
  t: [number, number, number, number, number];
  look: TargetLook;
  /** base on the ground, slide direction, phase */
  bx: number; by: number; bz: number; ax: number; az: number; phase: number;
  group: THREE.Group | null; face: THREE.Group | null;
  /** current centre */
  cx: number; cy: number; cz: number;
  hit: boolean; knock: number;
  marker: THREE.Mesh;
}

/** Stored splits, as far as they are lists of finite times (anything else in the slot is dropped). */
function splitsOf(v: unknown): Record<string, number[]> {
  const out: Record<string, number[]> = {};
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return out;
  for (const [k, list] of Object.entries(v)) {
    if (Array.isArray(list) && list.every((n) => typeof n === 'number' && Number.isFinite(n))) out[k] = list as number[];
  }
  return out;
}

const PENTA = [0, 2, 4, 7, 9];
const MEDAL_COL = [0xfff3d0, 0xd89a5a, 0xe8eef5, 0xffd23f];
const MEDAL_STING: StingerId[] = ['discover', 'medal_bronze', 'medal_silver', 'medal_gold'];

const RING = 0xbff7ff, FINISH = 0xffd23f;

const _c = new THREE.Color();

export class Courses implements GameSystem {
  /** the course being run (or counted down), else null */
  active: CourseId | null = null;
  phase: Phase = 'idle';
  private list: Course[] = [];
  private byId = new Map<CourseId, Course>();
  private cur: Course | null = null;
  private seq = new GateSeq(0);
  private phaseT = 0;
  private count = 0;
  /** run clock (s) */
  private runT = 0;
  private splits: number[] = [];
  private best: number[] | null = null;
  private labels: string[] = [];
  private lastSplit = ''; private splitT = 0;
  private hudT = 0; private resultT = 0;
  private holdOv = (dt: number): void => this.hold(dt);
  private rideOv: ((dt: number) => void) | null = null;
  private giveT = 0; private giving = false;
  private retryT = 0; private lastId: CourseId | null = null; private retryH: InteractHandle;
  private landedT = 0; private rideOnT = -1;
  private loaned = false;
  private points = 0; private hits = 0;
  private stored: Record<string, number[]> = {};
  private wp = { x: 0, y: 0, z: 0, label: '' };
  private giveUp: InteractPrompt = { label: 'Give up', sub: 'Hold to stop the run', icon: 'close' };

  // ---- gate looks: one ring and beam for the next gate, one dim pair for the one after
  private ringNext: THREE.Mesh; private ringAfter: THREE.Mesh; private beamNext: THREE.Mesh; private beamAfter: THREE.Mesh;
  private matNext: THREE.ShaderMaterial; private beamMat: THREE.ShaderMaterial;
  // ---- archery
  private targets: Target[] = [];
  private markerMat: THREE.ShaderMaterial;

  constructor(private g: Game, private rigs: Rigs) {
    const ring = gateRingGeometry(), beam = gateBeamGeometry();
    this.matNext = glow(RING, 2.2, { additive: true, side: THREE.DoubleSide });
    const matAfter = glow(RING, 0.9, { additive: true, opacity: 0.35, side: THREE.DoubleSide });
    this.beamMat = glow(RING, 0.9, { additive: true, opacity: 0.45, side: THREE.DoubleSide });
    const beamAfterMat = glow(RING, 0.5, { additive: true, opacity: 0.2, side: THREE.DoubleSide });
    this.ringNext = new THREE.Mesh(ring, this.matNext); this.ringAfter = new THREE.Mesh(ring, matAfter);
    this.beamNext = new THREE.Mesh(beam, this.beamMat); this.beamAfter = new THREE.Mesh(beam, beamAfterMat);
    for (const m of [this.ringNext, this.ringAfter, this.beamNext, this.beamAfter]) { m.visible = false; m.frustumCulled = false; m.renderOrder = 5; g.engine.scene.add(m); }
    this.markerMat = glow(FINISH, 2.4, { additive: true });
    this.loadSplits();
    for (const id of Object.keys(COURSES_AT) as CourseId[]) { const def = COURSES_AT[id]; if (def) this.build(id, def); }
    const floor: Base = (x, z) => g.world.H.floorAt(x, z);
    const deep = underCourses(TOAD_CAPS, floor);
    for (const id of Object.keys(deep) as CourseId[]) { const def = deep[id]; if (def && !this.byId.has(id)) this.build(id, def, floor); }
    this.retryH = g.interact.add({
      id: 'course:retry', x: 0, y: 0, z: 0, radius: 600, priority: 0, reachY: 1000,
      prompt: () => (this.retryT > 0 && !this.active && this.lastId ? this.byId.get(this.lastId)!.retry : null),
      act: () => { if (this.lastId) this.start(this.lastId); },
    });
    // a warden's "race me" starts their course
    const prev = g.service;
    g.service = (npc, job) => (job === 'course' && this.serve(npc)) || prev(npc, job);
  }

  // ================================================================ setting up
  private build(id: CourseId, def: CourseDef | UnderCourseDef, base?: Base): void {
    const g = this.g, H = g.world.H, c = COURSES[id];
    const at: Base = base ?? ((x, z) => H.h(x, z));
    const railId = 'rail' in def ? def.rail : undefined;
    const sx = def.start[0], sz = def.start[1], sy = at(sx, sz), facing = def.start[2];
    const gx: number[] = [], gy: number[] = [], gz: number[] = [];
    for (const q of def.gates) { gx.push(q.x); gz.push(q.z); gy.push(at(q.x, q.z) + q.y); }
    const n = def.gates.length;
    // a ride round a loop is laps on the boar, unless it names its rail (the raft goes round once)
    const loop = def.kind === 'ride' && !railId && n > 2 && Math.hypot(gx[0] - gx[n - 1], gz[0] - gz[n - 1]) < 45;
    const ride: Ride = def.kind === 'glide' ? 'glide' : def.kind === 'archery' ? 'archery' : def.kind === 'ride' ? (loop ? 'boar' : 'rail') : 'foot';
    const lineX = [sx, ...gx], lineZ = [sz, ...gz];
    if (loop) { lineX.push(gx[0]); lineZ.push(gz[0]); }
    const name = c.name, lower = name.replace(/^The /, 'the ');
    const verb = ride === 'glide' ? 'Fly' : ride === 'boar' || ride === 'rail' ? 'Ride' : ride === 'archery' ? 'Shoot on' : 'Run';
    const icon: IconId = ride === 'glide' ? 'glide' : ride === 'boar' ? 'boar' : ride === 'archery' ? 'longbow' : ride === 'rail' ? 'dew' : 'timer';
    const course: Course = {
      id, def, name, scored: 'scored' in c && !!c.scored, ride, laps: loop ? COURSE_PACE.laps : 1,
      gx, gy, gz, lineX, lineZ, sx, sy, sz, facing,
      prompt: { label: `${verb} ${lower}`, sub: def.blurb, icon }, retry: { label: 'Run it again', sub: name, icon: 'timer' }, bestSig: '',
      ...(railId ? { railId } : {}),
    };
    this.list.push(course); this.byId.set(id, course);

    // the start post, a step to the right of the mark, its chalk line across the start
    const post = buildStartPost();
    const sp = startPost(def, at);
    post.position.set(sp.x, sp.y, sp.z); post.rotation.y = facing;
    g.engine.scene.add(post);
    g.physics.addProps([sp.collider]);
    g.interact.add({
      id: `course:${id}`, x: sx, y: sy, z: sz, radius: 3.2, priority: 2, reachY: 3,
      prompt: () => this.postPrompt(course),
      act: () => this.start(id),
    });
    if (ride === 'archery') this.buildTargets(course);
  }

  /** A course's start mark at the height it stands (the cave floor for the ones under the hills), for map pins and the compass. */
  where(id: CourseId): { x: number; y: number; z: number } | null {
    const c = this.byId.get(id);
    return c ? { x: c.sx, y: c.sy, z: c.sz } : null;
  }

  private postPrompt(c: Course): InteractPrompt | null {
    const g = this.g;
    if (this.active || g.travel.gliding || this.rigs.mode !== 'none') return null;
    const best = g.sim.courseBest(c.id), medal = g.sim.state.courses[c.id]?.medal ?? 0;
    const sig = `${best}|${medal}`;
    if (sig !== c.bestSig) {
      c.bestSig = sig;
      c.prompt.sub = best === null ? c.def.blurb : `Best ${c.scored ? `${best} points` : fmtClock(best)}${medal ? ` · ${MEDAL_NAME[medal]}` : ''}`;
    }
    return c.prompt;
  }

  private buildTargets(c: Course): void {
    const g = this.g, H = g.world.H, geo = markerGeometry();
    (c.def.targets ?? []).forEach((t, i) => {
      const bx = t[0], bz = t[1], by = H.h(bx, bz);
      // slides run across the line of sight from the shooting line
      const lx = bx - c.sx, lz = bz - c.sz, l = Math.hypot(lx, lz) || 1;
      const ax = -lz / l, az = lx / l;
      const look: TargetLook = t[2] > 3 ? 'bird' : t[3] >= 0.8 ? 'wheel' : 'butt';
      let group: THREE.Group | null = null, face: THREE.Group | null = null;
      if (t[4]) {
        group = new THREE.Group();
        group.position.set(bx, by, bz);
        group.rotation.y = Math.atan2(-lx, -lz); // +z faces the shooting line, so local x runs along the slide
        const slide = buildTargetSlide(look, 3, t[2]);
        face = buildTarget(look);
        face.scale.setScalar(t[3]);
        face.position.y = t[2];
        face.rotation.order = 'YXZ';
        group.add(slide, face);
        g.engine.scene.add(group);
      }
      const marker = new THREE.Mesh(geo, this.markerMat);
      marker.visible = false;
      g.engine.scene.add(marker);
      this.targets.push({ t, look, bx, by, bz, ax, az, phase: i * 1.9, group, face, cx: bx, cy: by + t[2], cz: bz, hit: false, knock: 0, marker });
    });
  }

  // ================================================================ splits
  private loadSplits(): void {
    if (this.g.sim.newer) return; // a newer build's splits: not this one's (sim.ts)
    try { const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(SPLITS_KEY) : null; if (raw) this.stored = splitsOf(JSON.parse(raw)); } catch { this.stored = {}; }
  }
  private saveSplits(): void {
    if (this.g.sim.newer) return;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem(SPLITS_KEY, JSON.stringify(this.stored)); } catch { /* private mode: splits just won't keep */ }
  }
  /** Best splits for this course: the ones saved with the best run, else the best time shared out by distance. */
  private bestSplits(c: Course): number[] | null {
    const best = this.g.sim.courseBest(c.id);
    if (best === null || c.scored) return null;
    const s = this.stored[c.id];
    if (s && s.length === this.seq.total && Math.abs(s[s.length - 1] - best) < 0.05) return s;
    const xs = [c.sx], zs = [c.sz], ys = [c.sy];
    for (let i = 0; i < this.seq.total; i++) { const k = this.seq.gateAt(i); xs.push(c.gx[k]); zs.push(c.gz[k]); ys.push(c.gy[k]); }
    return pathFractions(xs, zs, ys).slice(1).map((f) => f * best);
  }

  // ================================================================ start and stop
  /** Start a course from wherever you are (a fade takes you to its post if you are far off). */
  start(id: CourseId): void {
    const g = this.g, p = g.player, tr = g.travel, c = this.byId.get(id);
    if (!c || !p.alive || this.active) return;
    if (tr.gliding || this.rigs.mode !== 'none') return;
    if (tr.riding) tr.dismount();
    this.active = id; this.cur = c; this.lastId = id; this.retryT = 0;
    // the last run's result card does not stand over this run's countdown
    g.hud.clearNotices(); this.resultT = 0;
    this.seq = new GateSeq(c.def.gates.length, c.laps);
    this.splits.length = 0;
    this.labels = [];
    for (let i = 0; i < this.seq.total; i++) {
      const k = this.seq.gateAt(i), lap = c.laps > 1 ? `Lap ${Math.min(c.laps, Math.floor(Math.max(0, i - 1) / c.def.gates.length) + 1)} · ` : '';
      this.labels.push(i === this.seq.total - 1 ? 'Finish' : `${lap}Gate ${k + 1}`);
    }
    this.best = this.bestSplits(c);
    this.points = 0; this.hits = 0; this.landedT = 0; this.giveT = 0; this.rideOnT = -1; this.lastSplit = ''; this.splitT = 0;
    for (const t of this.targets) { t.hit = false; t.knock = 0; }
    if (p.drawn === 'ranged' && c.ride !== 'archery') p.swap();
    p.override = this.holdOv; this.rideOv = null;
    const far = Math.hypot(p.pos.x - c.sx, p.pos.z - c.sz) > COURSE_TUNE.fadeFrom || Math.abs(p.pos.y - c.sy) > 4;
    if (far) { this.phase = 'fade'; this.phaseT = 0; g.hud.fade(true); g.sfx('ui_open'); }
    else this.countdown();
  }

  private countdown(): void {
    const g = this.g, p = g.player, tr = g.travel, c = this.cur!;
    this.phase = 'ready'; this.phaseT = 0; this.count = 3;
    g.hud.countdown('3'); g.sfx('countdown_tick');
    g.hud.course({ name: c.name, time: c.scored ? fmtClock(c.def.limit) : fmtClock(0), note: c.ride === 'archery' ? 'Arrows through the targets' : 'Get ready' });
    if (c.ride === 'glide') {
      tr.holding = true; tr.glideT = 0;
      g.sfx('thistle_grab', p.pos.x, p.pos.y + 1.6, p.pos.z);
      g.world.particles.puff(p.pos.x, p.pos.y + 1.8, p.pos.z, 6, 0xffffff, 1, 0.4, 0.6);
    } else if (c.ride === 'boar') {
      // Bryony's loaner trots up and you swing on: hold him at the line until the off
      if (p.override === this.holdOv) p.override = null;
      tr.mount(true);
      this.rideOv = p.override;
      p.override = this.holdOv;
    } else if (c.ride === 'rail') {
      const rail = c.railId ?? this.rigs.railNear(c.sx, c.sz, 25)?.id;
      if (p.override === this.holdOv) p.override = null;
      this.rigs.hold = true;
      if (!rail || !this.rigs.ride(rail)) { this.rigs.hold = false; c.ride = 'foot'; p.override = this.holdOv; }
    }
    this.faceRun(c);
  }

  /**
   * Turn the rider (on foot, on the boar, in the barrel) and the lens down the course: the first
   * gates, or the butts, ahead and the start gantry behind the camera, not across the screen
   * (CRITIC-R1 D10; the start post's facing points at the first gate, population.test.ts).
   */
  private faceRun(c: Course): void {
    const g = this.g;
    g.player.yaw = c.facing;
    g.cam.face(c.facing, -0.18);
  }

  private go(): void {
    const g = this.g, p = g.player, c = this.cur!;
    this.phase = 'run'; this.runT = 0; this.phaseT = 0;
    g.hud.countdown('Go!'); g.sfx('countdown_go');
    g.cam.shake(0.08);
    if (p.override === this.holdOv) p.override = this.rideOv;
    this.rideOv = null;
    this.rigs.hold = false;
    this.faceRun(c);
    if (c.ride === 'archery') {
      if (!p.ranged) { p.ranged = 'longbow'; this.loaned = true; g.hud.toast('Pip lends you her practice bow', 'info'); }
      if (p.drawn !== 'ranged') p.swap();
    }
    g.bus.emit('courseStarted', { course: c.id });
    this.hudT = 0;
  }

  /** Stop the run where it stands. Costs nothing: try again straight away. */
  abort(reason = 'Run abandoned'): void {
    const g = this.g, c = this.cur;
    if (!c || !this.active) return;
    const wasRun = this.phase === 'run';
    if (this.phase === 'fade') g.hud.fade(false);
    this.release(true);
    if (wasRun) g.bus.emit('courseFinished', { course: c.id, result: this.runT, completed: false });
    g.hud.course(null);
    g.hud.toast(`${reason}. Run it again whenever you like.`, 'info');
    g.sfx('ui_close');
    this.retryT = COURSE_TUNE.retryFor;
  }

  /** Hand the body back and tidy the props. */
  private release(aborted: boolean): void {
    const g = this.g, p = g.player, tr = g.travel, c = this.cur!;
    if (p.override === this.holdOv) p.override = this.rideOv;
    this.rideOv = null;
    if (c.ride === 'boar' && tr.riding && tr.loaner) { if (aborted) tr.dismount(); else this.rideOnT = COURSE_TUNE.rideOn; }
    if (c.ride === 'rail') { this.rigs.hold = false; if (aborted && this.rigs.mode === 'rail' && p.alive) this.rigs.letGo('jump'); }
    if (c.ride === 'glide' && tr.holding && !tr.gliding) tr.holding = false;
    if (this.loaned) { if (p.drawn === 'ranged') p.swap(); this.loaned = false; p.syncWeapons(); }
    if (c.def.kind === 'ride' && c.ride === 'foot') c.ride = 'rail'; // try the barrel again next time
    for (const t of this.targets) t.marker.visible = false;
    this.ringNext.visible = this.ringAfter.visible = this.beamNext.visible = this.beamAfter.visible = false;
    if (g.hud.waypoint === this.wp) g.hud.waypoint = null;
    this.active = null; this.phase = 'idle'; this.giveT = 0; this.giving = false;
  }

  private finish(): void {
    const g = this.g, p = g.player, c = this.cur!, sim = g.sim;
    const result = c.scored ? this.points : Math.round(this.runT * 100) / 100;
    const prevBest = sim.courseBest(c.id), prevMedal = sim.state.courses[c.id]?.medal ?? 0;
    const medal = sim.medalFor(c.id, result) as Medal;
    const pb = isNewBest(result, prevBest, c.scored);
    if ((pb || prevBest === null) && !c.scored) { this.splits[this.seq.total - 1] = result; this.stored[c.id] = this.splits.slice(0, this.seq.total); this.saveSplits(); }
    this.release(false);
    g.bus.emit('courseFinished', { course: c.id, result, completed: true });

    // the banner, the sting and a shower of stars
    const shown = c.scored ? `${result} points` : fmtClock(result);
    const nx = nextMedal(result, COURSES[c.id].medals, c.scored);
    const toNext = nx ? `${c.scored ? `${Math.ceil(nx.need)} points` : `${nx.need.toFixed(1)} s`} to ${MEDAL_NAME[nx.medal].toLowerCase()}` : '';
    const gain = pb && prevBest !== null ? ` (${c.scored ? `+${result - prevBest}` : fmtSplit(result - prevBest)})` : '';
    const em = resultLine({ archery: c.ride === 'archery', result, medal: medal ? MEDAL_NAME[medal] : null, gain, toNext });
    // one result card: the banner (the course panel steps aside rather than say it again)
    g.hud.banner(pb ? 'New personal best!' : c.name, shown, em, medal >= 3 || pb);
    g.audio.stinger(medal > prevMedal ? MEDAL_STING[medal] : pb ? 'pb' : MEDAL_STING[medal]);
    g.sfx('countdown_go', p.pos.x, p.pos.y, p.pos.z, 1, 0.75);
    g.hud.course(null);
    this.resultT = COURSE_TUNE.resultFor;
    g.hitstop(COURSE_TUNE.finishFreeze);
    g.cam.shake(0.3);
    const part = g.world.particles, col = MEDAL_COL[medal];
    part.flash(p.pos.x, p.pos.y + 1.2, p.pos.z, col, 3, 0.2, 4);
    part.ring(p.pos.x, p.pos.y + 0.3, p.pos.z, col, 6, 0.6, 2.5);
    for (let i = 0; i < 46; i++) {
      const a = Math.random() * TAU, s = 2 + Math.random() * 4;
      part.emit({ x: p.pos.x, y: p.pos.y + 1.4, z: p.pos.z, vx: Math.cos(a) * s, vy: 4 + Math.random() * 6, vz: Math.sin(a) * s, life: 1.4 + Math.random() * 1.2, size: 0.13, sizeEnd: 0.04, color: i % 3 ? col : 0xfff3d0, glow: 2.2, additive: true, gravity: 5, drag: 1.1, spin: 6, shape: Shape.Star });
    }
    this.retryT = COURSE_TUNE.retryFor;
  }

  private serve(npc: NpcId): boolean {
    for (const c of this.list) if (COURSES[c.id].warden === npc) { if (!this.active) this.start(c.id); return true; }
    return false;
  }

  // ================================================================ the body before the off
  /** During the fade and the count: walk onto the mark and face down the course (or sit the boar still). */
  private hold(dt: number): void {
    const g = this.g, p = g.player, c = this.cur;
    if (!c || !p.alive) { if (p.override === this.holdOv) p.override = this.rideOv; return; }
    if (this.rideOv) {
      // on the loaner: stand still at the line, turned down the course
      p.vel.x = damp(p.vel.x, 0, 8, dt); p.vel.z = damp(p.vel.z, 0, 8, dt);
      p.yaw = dampAngle(p.yaw, c.facing, 10, dt);
      p.anim.mode = 'ride';
    } else if (this.phase === 'fade') {
      p.vel.x = 0; p.vel.z = 0;
    } else {
      const dx = c.sx - p.pos.x, dz = c.sz - p.pos.z, d = Math.hypot(dx, dz);
      if (d > 0.3) {
        const v = Math.min(COURSE_TUNE.walkSpeed, d * 4);
        p.vel.x = (dx / d) * v; p.vel.z = (dz / d) * v;
        p.yaw = dampAngle(p.yaw, d > 0.8 ? Math.atan2(dx, dz) : c.facing, 10, dt);
      } else {
        p.vel.x = damp(p.vel.x, 0, 14, dt); p.vel.z = damp(p.vel.z, 0, 14, dt);
        p.yaw = dampAngle(p.yaw, c.facing, 10, dt);
      }
    }
    if (!p.grounded) { p.vel.y -= 31 * dt; p.vel.y = Math.max(p.vel.y, -38); } else p.vel.y = Math.max(p.vel.y, -3);
    p.move(dt);
    // look down the course
    g.cam.yaw = dampAngle(g.cam.yaw, c.facing, 3, dt);
  }

  // ================================================================ frame
  update(dt: number, real: number): void {
    const g = this.g, p = g.player;
    if (this.retryT > 0) { this.retryT -= real; if (!this.active) this.retryH.move(p.pos.x, p.pos.y, p.pos.z); }
    if (this.rideOnT >= 0) { this.rideOnT -= dt; if (this.rideOnT < 0 && g.travel.riding && g.travel.loaner) g.travel.dismount(); }
    if (this.resultT > 0) { this.resultT -= real; if (this.resultT <= 0 && !this.active) g.hud.course(null); }
    this.animateTargets(dt);
    const c = this.cur;
    if (!this.active || !c) return;
    this.phaseT += dt;

    if (this.phase === 'fade') {
      if (this.phaseT >= COURSE_TUNE.fadeTime && this.phaseT - dt < COURSE_TUNE.fadeTime) {
        // (the course holds the body, so teleport does not settle it: the start goes through open ground here,
        // the Canopy Walk's mark is under the foot of its ramp)
        const s = settle(stuckWorld(g), c.sx, c.sy + 0.05, c.sz);
        p.teleport(s.x, s.y, s.z, c.facing);
        g.cam.face(c.facing, -0.15);
      }
      if (this.phaseT >= COURSE_TUNE.fadeTime + 0.15) { g.hud.fade(false); this.countdown(); }
      return;
    }
    if (!p.alive) { this.abort('You were knocked down'); return; }
    if (this.giveUpHeld(real)) { this.abort('You gave up the run'); return; }

    if (this.phase === 'ready') {
      const n = 3 - Math.floor(this.phaseT / COURSE_TUNE.countStep);
      if (n !== this.count && n > 0) { this.count = n; g.hud.countdown(String(n)); g.sfx('countdown_tick', undefined, undefined, undefined, 1, 1 + (3 - n) * 0.06); }
      this.showGates(c);
      if (this.phaseT >= 3 * COURSE_TUNE.countStep) this.go();
      return;
    }

    // ---- running
    if (dt <= 0) return;
    this.runT += dt;
    if (this.splitT > 0) this.splitT -= dt;
    if (distToPath(p.pos.x, p.pos.z, c.lineX, c.lineZ) > COURSE_TUNE.leaveBy) { this.abort('You left the course'); return; }
    if (c.ride === 'archery') {
      this.scoreArrows(c, dt);
      if (this.runT >= c.def.limit || (this.targets.length > 0 && this.hits >= this.targets.length)) { this.finish(); return; }
    } else {
      if (this.runT >= c.def.limit) { this.abort('Out of time'); return; }
      if (c.ride === 'boar' && !g.travel.riding) { this.abort('You came off the boar'); return; }
      if (c.ride === 'glide') {
        const tr = g.travel;
        this.landedT = !tr.gliding && !tr.holding && p.grounded && p.inWater < 0.2 && !this.seq.last ? this.landedT + dt : 0;
        if (this.landedT > COURSE_TUNE.landedShort) { this.abort('Landed short'); return; }
      }
      const k = this.seq.next;
      if (k >= 0 && inGate(p.pos.x, p.pos.y, p.pos.z, c.gx[k], c.gy[k], c.gz[k], c.def.gates[k].r)) {
        if (this.passGate(c)) return;
      }
      this.showGates(c);
    }
    this.drawHud(c, real);
  }

  /** Hold interact for a second to stop. Shown on the prompt when nothing else is on offer. */
  private giveUpHeld(real: number): boolean {
    const g = this.g;
    if (g.interact.current || g.windows?.isOpen) { this.giveT = 0; this.giving = false; return false; }
    g.hud.setPrompt(this.giveUp);
    if (g.input.is('interact')) {
      this.giveT += real;
      if (!this.giving) { this.giving = true; g.sfx('ui_tap'); }
    } else { this.giveT = 0; this.giving = false; }
    return this.giveT >= COURSE_TUNE.giveUpHold;
  }

  /** Through a gate: chime, flash, split. Returns true if that was the finish. */
  private passGate(c: Course): boolean {
    const g = this.g, p = g.player;
    const i = this.seq.index, k = this.seq.next;
    const ev = this.seq.pass();
    this.splits[i] = this.runT;
    const x = c.gx[k], y = c.gy[k], z = c.gz[k], r = c.def.gates[k].r;
    if (ev === 'finish') { this.finish(); return true; }
    // a chime that climbs the scale across the course
    const step = Math.min(9, Math.floor((i * 10) / Math.max(1, this.seq.total - 1)));
    g.sfx('checkpoint', x, y, z, 0.9, 0.75 * 2 ** ((PENTA[step % 5] + 12 * Math.floor(step / 5)) / 12));
    if (c.ride === 'glide') g.sfx('hoop', x, y, z, 0.6);
    const part = g.world.particles, air = c.ride === 'glide';
    const fy = air ? y : p.pos.y + 1;
    part.flash(p.pos.x, fy, p.pos.z, RING, 2.2, 0.16, 3);
    part.ring(air ? x : p.pos.x, air ? y : p.pos.y + 0.2, air ? z : p.pos.z, RING, r * 2.4, 0.4, 2.2);
    part.sparks(p.pos.x, fy, p.pos.z, 12, 0xfff0c8, 5, 0.12);
    g.cam.shake(0.05);
    // the split against your best
    const b = this.best ? this.best[i] : undefined;
    if (b !== undefined) {
      const d = this.runT - b;
      this.lastSplit = fmtSplit(d);
      g.hud.number(p.pos.x, p.pos.y + 2.2, p.pos.z, this.lastSplit, d <= 0 ? 'heal' : 'me', 1.2);
    } else {
      this.lastSplit = '';
      g.hud.number(p.pos.x, p.pos.y + 2.2, p.pos.z, `${i + 1}/${this.seq.total}`, 'xp', 1);
    }
    this.splitT = 2.2; this.hudT = 0;
    if (ev === 'lap') { g.hud.countdown(this.seq.lap === c.laps ? 'Last lap!' : `Lap ${this.seq.lap}`); g.sfx('hoop', p.pos.x, p.pos.y, p.pos.z, 0.9); }
    return false;
  }

  /** The next gate bright and pulsing, the one after dim, and the compass pointing on. */
  private showGates(c: Course): void {
    const g = this.g, k = this.seq.next, k2 = this.seq.after, t = g.time;
    if (c.ride === 'archery') {
      for (const tg of this.targets) {
        const m = tg.marker;
        m.visible = !tg.hit;
        if (m.visible) { m.position.set(tg.cx, tg.cy + tg.t[3] + 0.6 + Math.sin(t * 3 + tg.phase) * 0.12, tg.cz); m.rotation.y = t * 2 + tg.phase; }
      }
      return;
    }
    const finish = this.seq.last;
    const pulse = 0.5 + 0.5 * Math.sin(t * 7);
    _c.setHex(finish ? FINISH : RING).convertSRGBToLinear().multiplyScalar(1.8 + pulse * 1.4);
    (this.matNext.uniforms.uTint.value as THREE.Color).copy(_c);
    (this.beamMat.uniforms.uTint.value as THREE.Color).copy(_c).multiplyScalar(0.4);
    this.placeGate(c, k, this.seq.index, this.ringNext, this.beamNext, 1 + pulse * 0.06);
    this.placeGate(c, k2, this.seq.index + 1, this.ringAfter, this.beamAfter, 1);
    if (k >= 0) {
      const w = this.wp;
      w.x = c.gx[k]; w.y = c.gy[k]; w.z = c.gz[k]; w.label = this.labels[this.seq.index] ?? '';
      g.hud.waypoint = w;
    }
  }

  private placeGate(c: Course, k: number, i: number, ring: THREE.Mesh, beam: THREE.Mesh, s: number): void {
    if (k < 0) { ring.visible = beam.visible = false; return; }
    const x = c.gx[k], y = c.gy[k], z = c.gz[k], r = c.def.gates[k].r;
    const air = c.ride === 'glide' && c.def.gates[k].y > 3;
    ring.visible = true;
    if (air) {
      // a hoop standing across the way in: from the gate before (or the start)
      const pk = i > 0 ? this.seq.gateAt(i - 1) : -1;
      const px = pk >= 0 ? c.gx[pk] : c.sx, pz = pk >= 0 ? c.gz[pk] : c.sz;
      ring.position.set(x, y, z); ring.rotation.set(0, Math.atan2(x - px, z - pz), 0);
      ring.scale.setScalar(r * s);
      beam.visible = false;
    } else {
      ring.position.set(x, y + 0.12, z); ring.rotation.set(Math.PI / 2, 0, 0);
      ring.scale.setScalar(r * 0.8 * s);
      beam.visible = true;
      beam.position.set(x, y, z); beam.scale.set(0.22 * s, 9, 0.22 * s);
    }
  }

  private drawHud(c: Course, real: number): void {
    const g = this.g;
    this.hudT -= real;
    if (this.hudT > 0) return;
    this.hudT = 0.05;
    if (c.ride === 'archery') {
      g.hud.course({ name: c.name, time: fmtClock(Math.max(0, c.def.limit - this.runT)), note: `${this.points} points · ${this.hits}/${this.targets.length}` });
      return;
    }
    const left = c.def.limit - this.runT;
    const gate = Math.min(this.seq.index + 1, this.seq.total);
    let note = c.laps > 1 ? `Lap ${this.seq.lap}/${c.laps} · Gate ${(this.seq.next >= 0 ? this.seq.next : 0) + 1}/${c.def.gates.length}` : `Gate ${gate}/${this.seq.total}`;
    if (this.splitT > 0 && this.lastSplit) note += ` · ${this.lastSplit}`;
    else if (left < 15) note += ` · ${Math.ceil(left)} s left`;
    g.hud.course({ name: c.name, time: fmtClock(this.runT), note });
  }

  // ================================================================ archery
  private animateTargets(dt: number): void {
    if (!this.targets.length || dt <= 0) return;
    const g = this.g, p = g.player, t = g.time;
    const near = Math.abs(this.targets[0].bx - p.pos.x) < 160 && Math.abs(this.targets[0].bz - p.pos.z) < 160;
    if (!near) return;
    for (const tg of this.targets) {
      if (!tg.t[4] || !tg.face) continue;
      const off = slidePos(t, tg.phase, COURSE_TUNE.slideSpeed);
      tg.face.position.x = off;
      tg.cx = tg.bx + tg.ax * off; tg.cz = tg.bz + tg.az * off; tg.cy = tg.by + tg.t[2];
      tg.knock = Math.max(0, tg.knock - dt);
      const wob = Math.sin(tg.knock * 30) * tg.knock * 0.8;
      if (tg.look === 'wheel') { tg.face.rotation.set(0, 0, -off / tg.t[3]); }
      else if (tg.look === 'bird') { tg.face.rotation.set(Math.sin(t * 2.2 + tg.phase) * 0.1 + wob, Math.sin(t * 1.3 + tg.phase) * 0.2, Math.sin(t * 1.7) * 0.08); tg.face.position.y = tg.t[2] + Math.sin(t * 2.6 + tg.phase) * 0.1; }
      else tg.face.rotation.set(wob, 0, 0);
    }
  }

  private scoreArrows(c: Course, dt: number): void {
    const g = this.g, shots = g.foes.combat.projectiles;
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i];
      if (!s.alive || !s.friendly) continue;
      const ax = s.x - s.vx * dt, ay = s.y - s.vy * dt, az = s.z - s.vz * dt;
      for (let j = 0; j < this.targets.length; j++) {
        const tg = this.targets[j];
        if (tg.hit || !segHits(ax, ay, az, s.x, s.y, s.z, tg.cx, tg.cy, tg.cz, tg.t[3] + s.radius * 0.5)) continue;
        this.scoreTarget(c, tg);
      }
    }
  }

  private scoreTarget(c: Course, tg: Target): void {
    const g = this.g, part = g.world.particles;
    const pts = targetPoints(tg.t, c.sx, c.sz, ARCHERY_SCORE);
    tg.hit = true; tg.knock = 0.5; tg.marker.visible = false;
    this.points += pts; this.hits++;
    const moving = !!tg.t[4];
    g.sfx('arrow_hit', tg.cx, tg.cy, tg.cz, 1);
    const step = Math.min(9, this.hits - 1);
    g.sfx('checkpoint', tg.cx, tg.cy, tg.cz, 0.8, 0.75 * 2 ** ((PENTA[step % 5] + 12 * Math.floor(step / 5)) / 12));
    g.hud.number(tg.cx, tg.cy + tg.t[3] + 0.4, tg.cz, `+${pts}`, moving ? 'crit' : 'heal', 1.2);
    part.flash(tg.cx, tg.cy, tg.cz, 0xfff0c8, 1.6 + tg.t[3], 0.14, 3);
    part.puff(tg.cx, tg.cy, tg.cz, 8, 0xe2c46a, 1.4, 0.5, 0.4);
    part.sparks(tg.cx, tg.cy, tg.cz, moving ? 16 : 8, 0xffd23f, 5, 0.12);
    g.hitstop(moving ? 0.05 : 0.03);
    g.cam.shake(moving ? 0.1 : 0.05);
    this.hudT = 0;
  }

  /** Is a course clock running right now (or counting down)? */
  get running(): boolean { return this.active !== null; }
}

