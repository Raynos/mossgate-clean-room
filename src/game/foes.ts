// Everything the fight looks, sounds and feels like. CombatWorld (pure rules)
// decides what happens; this draws the creatures, the warnings on the ground,
// the things in the air, and answers every hit with light, sound and numbers.
import * as THREE from 'three';
import { Creature } from '../art/bestiary';
import { Geo } from '../art/geo';
import type { LoopHandle, Sfx } from '../audio/audio';
import { ELITES, ENEMIES, FIRES, type FireId } from '../data/roster';
import { castShadow } from '../render/engine';
import { glow, toon } from '../render/toon';
import { FIRE_XZ } from '../world/fires';
import { zoneAt } from '../world/layout';
import { CAMPS, ELITE_SPOTS } from './data/population';
import { UNDER_CAMPS, UNDER_ELITE_SPOTS } from './data/underpop';
import { animHooks } from './combat/animhooks';
import type { AttackDef, Enemy, Marker, Projectile, ProjectileKind } from './combat/types';
import { restHeal, wakeFire } from './combat/hush';
import { LESSON_SECONDS, lessonFromHit, lessonFromOpen, lessonFromWindup, type Lesson } from './combat/lessons';
import { hitMark, hurtMark } from '../render/hitmarks';
import { inView } from './combat/blowclock';
import { sceneGuard } from './combat/sceneguard';
import { PAUSE_MS } from './combat/weight';
import { CombatWorld } from './combat/world';
import type { Game, GameSystem } from './game';
import { clearYaw, layerFireFor, spotBy } from './resume';

const _v = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3(0, 0, 1);
const _seen = new THREE.Vector3();

interface View { c: Creature; e: Enemy; popped: boolean; wasHidden: boolean; lastHp: number; emberT: number; starT: number; seen: number; lift: number }
interface Shot { mesh: THREE.Mesh; p: Projectile | null; uid: number; look: ShotLook; trailT: number }
interface ShotLook { geo: THREE.BufferGeometry; mat: THREE.Material; size: number; trail: number; trailSize: number; spin: number; light: [number, number, number] | null; point: boolean }
interface Decal { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; m: Marker | null; uid: number; key: string; fade: number }
interface Beam { mesh: THREE.Mesh; t: number; dur: number; e: Enemy; range: number; width: number }

// sounds a kind makes as it winds up and as it dies
const VOICE: Record<string, Sfx> = { mossling: 'mossling_chirp', burrback: 'enemy_alert', snuffer: 'snuffer_hiss', hound: 'enemy_alert', toad: 'toad_croak', wisp: 'wisp_zap', golem: 'golem_stomp', imp: 'enemy_alert', moth: 'spirit_coo', crow: 'crow_caw', ram: 'ram_bleat', bogle: 'ghost_ooo', warden: 'golem_stomp' };
/** The Cold Hearth's fire loop: measured to sit under ring_warn above 400 Hz (docs/COMBAT.md, M10). */
export const HEARTH_FIRE_VOLUME = 1;
// what a kind bursts into when it goes
const POP: Record<string, number> = { mossling: 0x8cc04a, burrback: 0x9a8a4a, snuffer: 0x5a6a94, hound: 0x6f9a48, toad: 0x9cbb55, wisp: 0xaef6e0, golem: 0xa9a59a, imp: 0xb0a488, moth: 0xf2ead4, crow: 0x56637f, ram: 0xf2e9d4, bogle: 0xf1ead8, warden: 0xa9aeb2 };

const decalVert = /* glsl */ `
attribute vec2 aP;
varying vec2 vP;
void main() { vP = aP; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`;
const decalFrag = /* glsl */ `
uniform float uShape; uniform float uT; uniform float uArc; uniform float uW; uniform vec3 uCol; uniform float uA; uniform float uTime;
varying vec2 vP;
void main() {
  float r = length(vP), a = 0.0, hot = 0.0;
  if (uShape < 0.5) {                       // circle: rim, faint floor, a fill that grows to the rim
    float rim = smoothstep(0.9, 0.95, r) * step(r, 1.0);
    float fill = step(r, uT);
    float lead = smoothstep(uT - 0.08, uT, r) * fill;
    a = max(rim, step(r, 1.0) * 0.16 + fill * 0.3 + lead * 0.5); hot = max(rim, lead);
  } else if (uShape < 1.5) {                // cone
    float ang = abs(atan(vP.x, vP.y));
    float inside = step(ang, uArc * 0.5) * step(r, 1.0);
    float rim = max(smoothstep(0.92, 0.96, r), smoothstep(uArc * 0.5 - 0.06, uArc * 0.5 - 0.02, ang)) * inside;
    float fill = step(r, uT) * inside;
    float lead = smoothstep(uT - 0.08, uT, r) * fill;
    a = max(rim, inside * 0.16 + fill * 0.3 + lead * 0.5); hot = max(rim, lead);
  } else if (uShape < 2.5) {                // line: a lane from the caster
    float inside = step(abs(vP.x), uW) * step(0.0, vP.y) * step(vP.y, 1.0);
    float rim = max(smoothstep(uW - 0.03, uW - 0.01, abs(vP.x)), smoothstep(0.96, 0.985, vP.y)) * inside;
    float fill = step(vP.y, uT) * inside;
    float lead = smoothstep(uT - 0.06, uT, vP.y) * fill;
    float chev = step(0.5, fract(vP.y * 6.0 - abs(vP.x) / max(uW, 0.01) * 0.5 - uTime * 2.0)) * inside * 0.14;
    a = max(rim, inside * 0.14 + chev + fill * 0.28 + lead * 0.5); hot = max(rim, lead);
  } else if (uShape < 3.5) {                // travelling ring
    float d = abs(r - uT) / max(uW, 0.01);
    a = (1.0 - smoothstep(0.55, 1.0, d)) * 0.85; hot = 1.0 - smoothstep(0.0, 0.5, d);
  } else {                                  // lingering cloud
    float n = sin(vP.x * 9.0 + uTime * 1.3) * sin(vP.y * 8.0 - uTime * 1.1);
    a = (1.0 - smoothstep(0.55, 1.0, r + n * 0.08)) * 0.42; hot = 0.0;
  }
  gl_FragColor = vec4(uCol * (1.0 + hot * 1.6), a * uA);
}`;

const BOSS_FALL_SECONDS = 2.4;
const BOSS_FALL_POSE_SECONDS = 1.25;
const DECAL_N = 12;
function decalGeo(): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const n = DECAL_N + 1, ap = new Float32Array(n * n * 2), idx: number[] = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { ap[(j * n + i) * 2] = (i / DECAL_N) * 2 - 1; ap[(j * n + i) * 2 + 1] = (j / DECAL_N) * 2 - 1; }
  for (let j = 0; j < DECAL_N; j++) for (let i = 0; i < DECAL_N; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx.push(a, c, b, b, c, d); }
  g.setAttribute('aP', new THREE.BufferAttribute(ap, 2));
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3));
  g.setIndex(idx);
  return g;
}

export class Foes implements GameSystem {
  readonly combat: CombatWorld;
  /** The nearest visible boss fall this frame, after applying its animated pose. */
  fallingBoss: THREE.Group | null = null;
  /** The answer this fight is asking for right now, for the hints-once tips (combat/lessons.ts). */
  lesson: Lesson | null = null;
  private lessonT = 0;
  /** the Cold Hearth's crackle while it burns, and when it was last looked at */
  private hearthFire: LoopHandle | null = null;
  private hearthT = 0;
  private views = new Map<number, View>();
  private shots: Shot[] = [];
  private decals: Decal[] = [];
  private beams: Beam[] = [];
  private looks = new Map<ProjectileKind | 'arrow_fire', ShotLook>();
  private root = new THREE.Group();
  private wakeT = -1;
  private layerT = 0;
  /** seconds the hero stays untouchable for a scene line on the screen (sceneGuard) */
  private sceneT = 0;
  private seed = 1;
  /** the elite or boss whose bar is showing */
  bossOnBar: Enemy | null = null;
  /** ground height under a point, set by the under-hills slice so fights work down there too */
  groundAt: (x: number, y: number, z: number) => number;
  /** where the player wakes after falling: set by dungeons and arenas to override the last fire */
  wakeAt: (() => { x: number; y: number; z: number; yaw: number } | null) | null = null;

  constructor(private g: Game) {
    const w = g.world;
    this.groundAt = (x, y, z) => w.H.ground(x, y, z);
    g.engine.scene.add(this.root);
    this.combat = new CombatWorld({
      sim: g.sim, bus: g.bus,
      env: {
        ground: (x, y, z) => this.groundAt(x, y, z),
        // the land's water, else the still water under the hills (it lies far below any surface ground, so it only matters down there)
        water: (x, z) => { const wy = w.waterAt(x, z); return wy > w.H.h(x, z) ? wy : w.caves.waterAt(x, z); },
        blocked: (ax, ay, az, bx, by, bz) => { const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz); return d > 0.01 && g.physics.raycast(ax, ay, az, dx / d, dy / d, dz / d, d) < d - 0.05; },
        zone: (x, y, z) => (w.caves.isUnder(x, y + 0.5, z) ? w.caves.zoneAt(x, z) ?? g.zone : zoneAt(x, z)),
        apart: (ax, ay, az, bx, by, bz) => w.caves.isUnder(ax, ay + 0.5, az) !== w.caves.isUnder(bx, by + 0.5, bz),
        // the Hollow, on the land (its round is the first thing zoneAt asks, so the far land costs one sum)
        safe: (x, y, z) => x * x + z * z < 40 * 40 && zoneAt(x, z) === 'hollow' && !w.caves.isUnder(x, y + 0.5, z),
        litFiresNear: (x, y, z, r) => { const out: { id: FireId; x: number; y: number; z: number }[] = []; for (const f of w.fires.all()) if (f.lit && Math.abs(f.pos.y - y) < 14 && Math.hypot(f.pos.x - x, f.pos.z - z) < r) out.push({ id: f.id as FireId, x: f.pos.x, y: f.pos.y, z: f.pos.z }); return out; },
        snuffFire: (id) => w.fires.snuff(id),
        rng: Math.random,
      },
    });
    // the land's camps sit on the surface; the ones under the hills on the cave floor below it
    const floor = <T extends { x: number; z: number }>(c: T): T & { y: number } => ({ ...c, y: w.H.floorAt(c.x, c.z) });
    this.combat.setCamps([...CAMPS, ...UNDER_CAMPS.map(floor)], [...ELITE_SPOTS, ...UNDER_ELITE_SPOTS.map(floor)]);
    this.buildLooks();
    this.wire();
    this.wireRest();
    g.strikeFn = (s) => this.combat.strike(s);
    g.shootFn = (s) => { this.combat.shoot(s); };
    g.softTargetFn = (x, y, z, yaw, range) => this.combat.nearestEnemy(x, y, z, range, { yaw, arc: 2.3, aliveOnly: true });
    g.aimDirFn = (out) => this.aim(out);
  }

  /** Rest fires (the brazier before Old Hush's ring): lighting one, or taking its flame, heals in full. */
  private wireRest(): void {
    const g = this.g;
    const rest = (id: string): void => {
      const share = restHeal(id);
      if (share > 0 && g.player.alive) g.sim.healPlayer(g.sim.stats().maxHp * share);
    };
    g.bus.on('fireLit', (e) => rest(e.id));
    // taking a flame happens at a lit fire you stand by
    g.bus.on('flameChanged', (e) => {
      if (!e.lit) return;
      const p = g.player.pos;
      for (const f of g.world.fires.all()) if (f.lit && restHeal(f.id) > 0 && Math.hypot(f.pos.x - p.x, f.pos.z - p.z) < 4 && Math.abs(f.pos.y - p.y) < 3) rest(f.id);
    });
  }

  // ------------------------------------------------------------ looks
  private buildLooks(): void {
    const ball = new THREE.IcosahedronGeometry(1, 1);
    const rock = new Geo().ico(1, 1, [0, 0, 0], { color: 0xa9a59a, lumpy: 0.2 }).build();
    const arrow = new Geo();
    arrow.cyl(0.018, 0.018, 0.8, 5, [0, 0, -0.4, Math.PI / 2, 0, 0], { color: 0xd9c08a });
    arrow.cone(0.04, 0.12, 5, [0, 0, 0.4, Math.PI / 2, 0, 0], { color: 0xc9d2dc });
    for (let i = 0; i < 3; i++) arrow.box(0.1, 0.002, 0.16, [0, 0, -0.34, 0, 0, (i / 3) * Math.PI], { color: 0x7fb548 });
    const arrowG = arrow.build();
    const thorn = new Geo().cone(0.07, 0.5, 5, [0, 0, -0.25, Math.PI / 2, 0, 0], { color: 0x3a2a22, colorTop: 0xb0503a }).build();
    const solid = toon({ vertexColors: true, rim: 0.3 });
    const L = (geo: THREE.BufferGeometry, mat: THREE.Material, size: number, trail: number, trailSize = 0.2, spin = 0, light: ShotLook['light'] = null, point = false): ShotLook => ({ geo, mat, size, trail, trailSize, spin, light, point });
    this.looks.set('pebble', L(rock, solid, 0.11, 0xd9d4c4, 0.1, 9));
    this.looks.set('scatter', L(rock, solid, 0.08, 0xd9d4c4, 0.08, 9));
    this.looks.set('rock', L(rock, solid, 0.34, 0xc9c4b4, 0.3, 4));
    this.looks.set('arrow', L(arrowG, solid, 1, 0xfff6dc, 0.07, 0, null, true));
    this.looks.set('arrow_fire', L(arrowG, solid, 1, 0xff9a3c, 0.2, 0, [1.0, 0.55, 0.2], true));
    this.looks.set('thorn', L(thorn, solid, 1, 0xb0503a, 0.08, 0, null, true));
    this.looks.set('spit', L(ball, glow(0xa8d86a, 1.1), 0.24, 0xa8d86a, 0.28, 0));
    this.looks.set('spore', L(ball, glow(0xc8a8ff, 1.3), 0.22, 0xc8a8ff, 0.3, 0));
    this.looks.set('wisp', L(ball, glow(0x9ff2d8, 2.4), 0.2, 0x9ff2d8, 0.26, 0, [0.4, 0.95, 0.8]));
    this.looks.set('hush', L(ball, glow(0x9fb4ff, 2.0), 0.26, 0x8f9fe8, 0.34, 0, [0.45, 0.55, 1.0]));
    this.looks.set('gust', L(ball, glow(0xdff2ff, 0.9, { opacity: 0.35 }), 0.55, 0xdff2ff, 0.5, 0));
    this.looks.set('ember', L(ball, glow(0xffb04a, 3.2), 0.17, 0xff9a3c, 0.3, 0, [1.0, 0.6, 0.2]));
  }

  // ------------------------------------------------------------ events
  private wire(): void {
    const ev = this.combat.events, g = this.g, fx = g.world.particles, hud = g.hud;
    ev.on('spawned', ({ enemy: e }) => {
      this.view(e);
      if (e.state === 'spawn') { fx.leaves(e.x, e.y + 0.3, e.z, 8, POP[ENEMIES[e.kind].shape] ?? 0x8cc04a, 1.6); fx.puff(e.x, e.y + 0.2, e.z, 5, 0xd9d2bc, 0.8, 0.6, 0.4); }
    });
    ev.on('removed', ({ enemy: e }) => { const v = this.views.get(e.uid); if (v) { v.c.dispose(); this.views.delete(e.uid); } if (this.bossOnBar === e) this.bossOnBar = null; });
    ev.on('noticed', ({ enemy: e }) => {
      hud.number(e.x, e.y + e.height + 0.5, e.z, '!', 'crit', 0.7);
      g.sfx(VOICE[ENEMIES[e.kind].shape] ?? 'enemy_alert', e.x, e.y, e.z, 0.6, 0.9 + Math.random() * 0.3);
    });
    const learn = (l: Lesson | null): void => { if (l) { this.lesson = l; this.lessonT = LESSON_SECONDS; } };
    ev.on('windup', ({ enemy: e, attack: a }) => {
      learn(lessonFromWindup(e.kind, a.id));
      const v = this.views.get(e.uid);
      v?.c.rig.hitFlash(1, 0.55, 0.3, a.marker ? 0.55 : 0.32, 3);
      // a big ring has its own cue, a pulsing tone apart from the score and the noise of fire (CRITIC-R1 M10),
      // and the score steps back 12 dB for the windup
      if (a.shape === 'nova' && (a.radius ?? 0) > 0 && (a as { wave?: number }).wave) { g.sfx('ring_warn', e.x, e.y, e.z, 1, 1); g.audio.duckMusic(0.25, a.windup + 0.2); }
      else if (a.windup > 0.85) g.sfx(VOICE[ENEMIES[e.kind].shape] ?? 'enemy_alert', e.x, e.y, e.z, 0.5, 0.7);
    });
    ev.on('struck', ({ enemy: e, attack: a }) => this.struck(e, a));
    ev.on('enemyHit', (h) => {
      const hit = h.hit, e = hit.enemy, v = this.views.get(e.uid);
      learn(lessonFromHit(e.kind, { strength: h.strength, onFire: h.onFire, ranged: h.ranged, exposed: !!e.exposed }));
      v?.c.rig.hitFlash(1, h.onFire ? 0.75 : 1, h.onFire ? 0.4 : 1, 0.95, 9);
      const n = Math.max(1, Math.round(hit.amount));
      hud.number(hit.x, hit.y + 0.35, hit.z, hit.crit ? `${n}!` : String(n), hit.crit ? 'crit' : h.onFire ? 'fire' : '', hit.crit ? 1.05 : 0.8);
      const big = h.heavy || h.skill || hit.crit;
      // the mark is drawn from the blow's weight (render/hitmarks.ts)
      hitMark(fx, { x: hit.x, y: hit.y, z: hit.z, dirX: h.dirX, dirZ: h.dirZ, strength: h.strength, onFire: h.onFire, ranged: h.ranged, crit: hit.crit, radius: e.radius, footY: e.y });
      if (h.onFire) for (let i = 0; i < 3; i++) fx.ember(hit.x, hit.y, hit.z, 0.4, 2);
      if (hit.staggered) g.sfx('stagger', e.x, e.y, e.z, 0.8);
      const fam = ENEMIES[e.kind].shape;
      g.sfx(hit.crit ? 'hit_crit' : fam === 'golem' || fam === 'warden' ? 'hit_stone' : fam === 'hound' || fam === 'burrback' ? 'hit_wood' : 'hit_soft', hit.x, hit.y, hit.z, big ? 1 : 0.8, 0.9 + Math.random() * 0.25);
      if (h.ranged) { hud.hitMarker(hit.killed); if (hit.crit) g.sfx('headshot', undefined, undefined, undefined, 0.7); }
      // the hit's weight (combat/weight.ts) decides the pause, for every blow, shot and kill
      if (h.pause > 0) g.hitstop(h.pause / 1000);
    });
    ev.on('enemyDied', ({ enemy: e }) => {
      g.sfx(ENEMIES[e.kind].shape === 'mossling' ? 'mossling_pop' : 'enemy_die', e.x, e.y, e.z, 0.9, 0.85 + Math.random() * 0.3);
      if (e.tier === 'elite' || e.tier === 'boss') { g.cam.shake(0.6); g.audio.stinger('victory'); hud.banner(e.tier === 'boss' ? 'Laid to rest' : 'Bested', e.name, e.elite ? ELITES[e.elite].title : '', true); }
    });
    ev.on('playerHit', (h) => {
      const p = g.player, heavy = h.strength === 'heavy';
      p.hurt(h.knockX, h.knockZ, heavy);
      g.cam.shake(heavy ? 0.6 : 0.32);
      g.hitstop(h.pause / 1000);
      hud.number(p.pos.x, p.pos.y + 1.7, p.pos.z, `-${Math.max(1, Math.round(h.amount))}`, 'me', 0.9);
      hurtMark(fx, h.x, h.y, h.z, h.knockX, h.knockZ, heavy);
      g.sfx(heavy ? 'slam' : 'enemy_hurt', undefined, undefined, undefined, 0.9);
    });
    ev.on('playerDodged', () => { hud.number(g.player.pos.x, g.player.pos.y + 1.9, g.player.pos.z, 'Dodged', 'heal', 0.8); g.hitstop(PAUSE_MS.dodge / 1000); });
    ev.on('projectileHit', ({ p, x, y, z, what }) => {
      const look = this.lookFor(p);
      if (what === 'water') { fx.puff(x, y, z, 5, 0xdff2ff, 0.6, 0.4, 1.4); g.sfx('splash', x, y, z, 0.5); }
      else { fx.sparks(x, y, z, p.friendly ? 5 : 7, look.trail, 4, 0.14); if (what === 'ground') fx.puff(x, y + 0.1, z, 3, 0xcfc7b0, 0.5, 0.4, 0.5); }
      if (p.friendly && (p.kind === 'ember' || p.onFire)) { fx.flash(x, y, z, 0xffb86a, 2, 0.14, 3.5); for (let i = 0; i < 6; i++) fx.ember(x, y, z, 0.6, 2.4); g.sfx('ember_burst', x, y, z, 0.8); }
      else if (p.friendly) g.sfx(what === 'enemy' ? 'arrow_hit' : 'arrow_miss', x, y, z, 0.7, 0.9 + Math.random() * 0.2);
    });
    ev.on('phase', ({ enemy: e }) => { fx.ring(e.x, e.y + 0.2, e.z, 0xd8c8ff, e.radius * 9, 0.7, 2.5); g.cam.shake(0.5); g.sfx('boss_roar', e.x, e.y, e.z); });
    ev.on('bark', ({ enemy: e, text }) => hud.subtitle(e.name, text, Math.min(7, 2.4 + text.length * 0.05)));
    // two snuffers at one fire are one piece of news
    let lastSnuff = '', lastSnuffT = -9;
    ev.on('fireSnuffedBy', ({ enemy: e, fire }) => { const now = performance.now() / 1000; if (fire === lastSnuff && now - lastSnuffT < 4) return; lastSnuff = fire; lastSnuffT = now; g.bus.emit('toast', { text: `${e.name} put out the ${FIRES[fire].name.replace(/^The /, '')}!`, kind: 'warn' }); g.sfx('flame_snuffed', e.x, e.y, e.z); });
  }

  private struck(e: Enemy, a: AttackDef): void {
    const g = this.g, fx = g.world.particles;
    const near = Math.hypot(e.x - g.player.pos.x, e.y - g.player.pos.y, e.z - g.player.pos.z);
    const fam = ENEMIES[e.kind].shape;
    switch (a.shape) {
      case 'slam': case 'nova': {
        const r = a.radius ?? 2;
        if (r > 0.2) {
          const x = a.shape === 'slam' ? e.aimX : e.x, z = a.shape === 'slam' ? e.aimZ : e.z, y = this.groundAt(x, e.y + 2, z);
          fx.ring(x, y + 0.12, z, fam === 'snuffer' || fam === 'bogle' ? 0xb8c8ff : 0xffe2a0, r * 2.1, 0.35, 2);
          fx.puff(x, y + 0.2, z, 8, 0xcfc7b0, r * 0.7, 0.9, 0.8);
          g.sfx('slam', x, y, z, 1, fam === 'golem' || fam === 'warden' ? 0.7 : 1);
          if (near < 14) g.cam.shake(0.45 * (1 - near / 14) + 0.1);
        }
        break;
      }
      case 'beam':
        if (a.anim === 'topple') {
          // a giant coming down full length is no beam of light: the ground jumps and dust runs out along where he fell
          const fx = Math.sin(e.yaw), fz = Math.cos(e.yaw), len = a.range ?? 8;
          for (let d = 1.5; d < len; d += 1.4) g.world.particles.puff(e.x + fx * d, e.y + 0.2, e.z + fz * d, 5, 0xd8d2bc, 1.4, 0.8, 0.5);
          g.sfx('slam', e.x + fx * len * 0.5, e.y, e.z + fz * len * 0.5, 1, 0.7);
          g.cam.shake(0.5);
        } else { this.beam(e, a); g.sfx(fam === 'toad' ? 'toad_croak' : 'wisp_zap', e.x, e.y, e.z, 0.9, 1.3); }
        break;
      case 'lunge': g.sfx(fam === 'ram' ? 'boar_charge' : 'swing_heavy', e.x, e.y, e.z, 0.8); break;
      case 'swipe': g.sfx('swing_light', e.x, e.y, e.z, 0.7, 0.8 + Math.random() * 0.2); break;
      case 'shot': case 'volley': case 'lob': g.sfx(fam === 'imp' ? 'sling_throw' : 'swing_staff', e.x, e.y, e.z, 0.7); break;
      default:
    }
  }

  private beam(e: Enemy, a: AttackDef): void {
    const tongue = ENEMIES[e.kind].shape === 'toad';
    // a tongue is a tongue; a lantern's beam is a cone of light that opens and thins as it goes, round a hot thread
    const geo = tongue ? new THREE.CylinderGeometry(1, 1, 1, 8, 1, true) : new THREE.CylinderGeometry(1, 0.26, 1, 14, 6, true);
    geo.translate(0, 0.5, 0); geo.rotateX(Math.PI / 2);
    let mesh: THREE.Mesh;
    if (tongue) mesh = new THREE.Mesh(geo, toon({ color: 0xe86a8a, rim: 0.4 }));
    else {
      const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) col.fill(Math.pow(1 - pos.getZ(i), 1.4) * 0.94 + 0.04, i * 3, i * 3 + 3);
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      mesh = new THREE.Mesh(geo, glow(0xffdf90, 1.1, { additive: true, opacity: 0.3, vertexColors: true, side: THREE.DoubleSide }));
      const cg = new THREE.CylinderGeometry(0.1, 0.16, 1, 6, 1, true);
      cg.translate(0, 0.5, 0); cg.rotateX(Math.PI / 2);
      const core = new THREE.Mesh(cg, glow(0xfff4cc, 2.6, { additive: true, opacity: 0.85 }));
      core.frustumCulled = false;
      mesh.add(core);
    }
    mesh.frustumCulled = false;
    this.root.add(mesh);
    this.beams.push({ mesh, t: 0, dur: Math.max(0.18, a.active + 0.12), e, range: a.range ?? 6, width: (a.width ?? 0.5) * (tongue ? 0.32 : 0.7) });
  }

  // ------------------------------------------------------------ aiming
  /** Where a shot should go: the camera's forward, bent a little toward whoever is under the crosshair. */
  private aim(out: THREE.Vector3): void {
    const g = this.g, cam = g.engine.camera, f = g.cam.forward;
    out.copy(f);
    const assist = g.input.settings.aimAssist;
    if (!assist) return;
    const cone = g.input.touch ? 0.987 : 0.996;
    const list = this.combat.enemiesInCone(cam.position.x, cam.position.y, cam.position.z, f.x, f.y, f.z, 60, cone);
    for (const e of list) {
      if (e.state === 'dead' || e.hidden) continue;
      _v.set(e.x - cam.position.x, e.y + e.height * 0.55 - cam.position.y, e.z - cam.position.z);
      const d = _v.length();
      if (this.combat.env.blocked(cam.position.x, cam.position.y, cam.position.z, e.x, e.y + e.height * 0.55, e.z)) continue;
      _v.multiplyScalar(1 / d);
      const k = g.input.touch ? 0.7 : 0.35;
      out.lerp(_v, k).normalize();
      return;
    }
  }
  /** True when the crosshair rests on a live enemy (the HUD reddens it). */
  crosshairOnEnemy(): boolean {
    const g = this.g, cam = g.engine.camera, f = g.cam.forward;
    const l = this.combat.enemiesInCone(cam.position.x, cam.position.y, cam.position.z, f.x, f.y, f.z, 60, 0.9985);
    return l.length > 0 && l[0].state !== 'dead';
  }

  private lookFor(p: Projectile): ShotLook { return this.looks.get(p.kind === 'arrow' && p.onFire ? 'arrow_fire' : p.kind) ?? this.looks.get('pebble')!; }

  private view(e: Enemy): View {
    let v = this.views.get(e.uid);
    if (!v) {
      const rare = e.tier === 'rare';
      const c = new Creature({ kind: e.kind, rare, elite: e.elite }, (this.seed = (this.seed * 7 + 3) % 97) + 1);
      // each its own place in the walk cycle (a golden-angle step per foe), so a pack does not step as one
      c.anim.phase = e.uid * 2.39996;
      this.root.add(c.group);
      v = { c, e, popped: false, wasHidden: false, lastHp: e.hp, emberT: 0, starT: 0, seen: 0, lift: 0 };
      this.views.set(e.uid, v);
    }
    return v;
  }

  /** The Cold Hearth crackles while it burns: under Old Hush's ring_warn by the margin measured (docs/COMBAT.md). */
  private syncHearth(): void {
    const f = this.g.world.fires.fires.get('cold_hearth');
    const lit = !!f?.lit;
    if (lit && !this.hearthFire && f) this.hearthFire = this.g.audio.loop('fire', { x: f.pos.x, y: f.pos.y + 0.8, z: f.pos.z, volume: HEARTH_FIRE_VOLUME });
    else if (!lit && this.hearthFire) { this.hearthFire.stop(0.6); this.hearthFire = null; }
  }

  // ------------------------------------------------------------ frame
  update(dt: number, real: number): void {
    const g = this.g, p = g.player, hud = g.hud, fx = g.world.particles;
    const t = p.target;
    t.level = g.sim.level();
    // a scene line holds the screen: nothing lands on the hero under it (combat/sceneguard.ts)
    this.sceneT = sceneGuard(this.sceneT, !!g.windows?.isOpen, real);
    if (this.sceneT > 0) t.invulnerable = true;
    // what the lens sees: a quick blow from off the screen waits for its edge mark (combat/blowclock.ts)
    t.seen ??= (x, y, z) => { _seen.set(x, y, z).project(g.engine.camera); return inView(_seen.x, _seen.y, _seen.z > 1); };
    if (dt > 0) this.combat.update(dt, t);
    this.hearthT -= real;
    if (this.hearthT <= 0) { this.hearthT = 0.5; this.syncHearth(); }
    this.lessonT -= real;
    if (this.lessonT <= 0) this.lesson = null;

    // ---- creatures
    let boss: Enemy | null = null, bossD = 1e9;
    const next = this.combat.nextStriker();
    const camPos = g.engine.camera.position;
    this.fallingBoss = null;
    let fallDistance = 26;
    for (const e of this.combat.enemies) {
      const v = this.view(e), c = v.c, a = c.anim;
      // a creature on the other layer (the caves below, the land above) is as good as far away
      const dist = Math.abs(e.y - p.pos.y) < 14 ? Math.hypot(e.x - p.pos.x, e.z - p.pos.z) : 1e4;
      const fam = c.familyName, dead = e.state === 'dead';
      // a swimmer floats: it stands on the bed, but it is drawn with its head and back above the water it is in,
      // so its windup can be read from the bank
      if (fam === 'toad') {
        const wy = this.combat.env.water(e.x, e.z);
        const want = Number.isFinite(wy) ? Math.max(0, wy - e.height * 0.4 - e.y) : 0;
        v.lift += (want - v.lift) * Math.min(1, real * 6);
      } else {
        // on a stair under the hills a creature is drawn on the tread it stands on: the ramp it walks is under the steps
        const up = this.g.world.caves.treadLift(e.x, e.y, e.z);
        v.lift += (up - v.lift) * Math.min(1, real * 16);
      }
      const ey = e.y + v.lift;
      if (!dead && e.exposed && !this.lesson) { const l = lessonFromOpen(true, e.aggro, dist); if (l) { this.lesson = l; this.lessonT = LESSON_SECONDS; } }
      // spawn: up out of the ground; death: a squash, then a pop of leaves
      const sp = e.state === 'spawn' ? e.spawnT : 1;
      const bossFall = e.tier === 'boss';
      let s = e.scale * c.size * (0.25 + 0.75 * (1 - (1 - sp) * (1 - sp)));
      if (dead) {
        const big = e.tier === 'elite' || bossFall;
        const popAt = bossFall ? BOSS_FALL_SECONDS : big ? 0.9 : 0.34;
        if (e.deadT > popAt && !v.popped) {
          v.popped = true;
          const col = POP[fam] ?? 0xcfc7b0, y = e.y + e.height * 0.5;
          fx.puff(e.x, y, e.z, big ? 16 : 7, col, e.radius * 1.6, big ? 1.5 : 0.8, 1.2);
          fx.leaves(e.x, y, e.z, big ? 22 : 9, col, 3);
          fx.sparks(e.x, y, e.z, big ? 26 : 10, 0xfff0c8, 5, 0.14);
          fx.flash(e.x, y, e.z, 0xfff6dc, e.radius * (big ? 6 : 3.4), 0.16, 2.5);
          if (big) { fx.ring(e.x, e.y + 0.2, e.z, 0xffe2a0, e.radius * 10, 0.6, 3); g.cam.shake(0.5); }
        }
        s *= v.popped ? 0 : 1 + 0.12 * Math.sin(Math.min(1, e.deadT / popAt) * Math.PI);
      }
      c.group.visible = !e.hidden && s > 0.001;
      if (e.hidden !== v.wasHidden) { v.wasHidden = e.hidden; fx.puff(e.x, e.y + e.height * 0.5, e.z, 8, 0x9fb4ff, 0.8, 0.9, 0.6); fx.sparks(e.x, e.y + e.height * 0.5, e.z, 6, 0xbfd0ff, 3, 0.12); }
      if (!c.group.visible) continue;
      c.group.position.set(e.x, ey - (1 - sp) * e.height * 0.7, e.z);
      c.group.rotation.y = e.yaw;
      c.group.scale.setScalar(s);
      a.speed = e.speed; a.state = e.state; a.stateT = e.stateT;
      a.stage = e.state === 'windup' ? 1 : e.state === 'attack' ? 2 : e.state === 'recover' ? 3 : 0;
      a.t = e.attackT; a.anim = a.stage && e.attack ? e.attack.anim : '';
      a.hit = e.sinceHit;
      const sy = Math.sin(e.yaw), cy = Math.cos(e.yaw);
      a.hitF = -(e.hitX * sy + e.hitZ * cy); a.hitS = -(e.hitX * cy - e.hitZ * sy);
      // Let the boss reach the ground, then hold the fallen pose before the burst.
      a.dead = dead ? e.deadT * (bossFall ? 0.3 / BOSS_FALL_POSE_SECONDS : 1) : -1;
      a.exposed = !!e.exposed; a.aggro = e.aggro;
      // lunge, spent and next (combat/animhooks.ts): rule-side values the poses are drawn against (the toad's
      // swelling throat, Old Hush bowed and spent after his ring: art/creatures-a.ts).
      Object.assign(a, animHooks(e, next));
      a.dormant = e.kind === 'stonewarden' && !e.aggro && (e.state === 'idle' || e.state === 'wander');
      // far ones pose at half rate
      if (dist < 45 || (v.seen++ & 1)) c.update(dist < 45 ? dt : dt * 2);
      if (dt > 0) {
        if (e.burning > 0 && !dead) { v.emberT -= dt; if (v.emberT <= 0) { v.emberT = 0.07; fx.ember(e.x + (Math.random() - 0.5) * e.radius, e.y + e.height * (0.3 + Math.random() * 0.6), e.z + (Math.random() - 0.5) * e.radius, 0.2, 1.8); if (Math.random() < 0.3) c.rig.hitFlash(1, 0.6, 0.2, 0.4, 5); } }
        // open to a blow: three drawn stars turn over its head for as long as the opening lasts
        if (e.exposed && !dead) { v.starT -= dt; if (v.starT <= 0) { v.starT = 0.06; fx.daze(e.x, ey + e.height + 0.3, e.z, e.radius * 0.75 + 0.2, g.time); } }
        if (e.shielded && Math.random() < dt * 8) fx.sparks(e.x + (Math.random() - 0.5) * e.radius * 2, e.y + Math.random() * e.height, e.z + (Math.random() - 0.5) * e.radius * 2, 1, 0x9fb4ff, 1, 0.14);
        if (fam === 'wisp' && !dead) g.world.lights.add(e.x, e.y + 0.6, e.z, 5, 0.3, 0.8, 0.65);
      }
      if (dead) {
        if (bossFall && dist < fallDistance) { this.fallingBoss = c.group; fallDistance = dist; }
        continue;
      }
      // name and health over its head
      const big = e.tier === 'elite' || e.tier === 'boss';
      if (big && e.aggro && dist < bossD) { boss = e; bossD = dist; }
      const hurt = e.hp < e.maxHp - 0.5;
      if (!a.dormant && dist < 34 && (e.aggro || hurt || dist < 13) && !(big && e.aggro)) {
        const dl = e.level - t.level;
        hud.tag(e.x, ey + e.height * (c.family.floats ? 1.12 : 1) + 0.3, e.z, {
          name: `${e.name}  ${e.level}`, hp: e.aggro || hurt ? e.hp / e.maxHp : undefined, cls: e.tier === 'normal' ? '' : 'elite',
          con: dl >= 4 ? 'red' : dl >= 2 ? 'orange' : dl >= -1 ? 'yellow' : dl >= -4 ? 'green' : 'grey',
          keep: e.uid === hud.focusUid || next?.enemy === e,
        });
      }
      if (dist < 80 && !a.dormant) hud.dots.push({ x: e.x, z: e.z, kind: big ? 'elite' : 'enemy' });
    }
    // whoever strikes next, when two or more are on the hero: a mark over its head (CRITIC-R1 M7), red while it
    // winds up, amber while its blow is due. Drawn after the names so it stands on top of its own.
    if (next) {
      const e = next.enemy, v = this.views.get(e.uid);
      if (v && v.c.group.visible) hud.tag(e.x, e.y + v.lift + e.height * (v.c.family.floats ? 1.12 : 1) + 0.3, e.z, { name: next.winding ? '!' : '\u25BC', con: next.winding ? 'red' : 'orange', cls: next.winding ? 'strike wind' : 'strike due' });
    }
    this.bossOnBar = boss;
    g.cam.assist = boss && bossD < 18 && g.input.touch ? boss : null;
    hud.boss(boss ? { name: boss.name, sub: boss.elite ? ELITES[boss.elite].title : '', frac: boss.hp / boss.maxHp } : null);

    // ---- things in the air
    for (const sh of this.shots) if (sh.p && (!sh.p.alive || sh.p.uid !== sh.uid)) { sh.p = null; sh.mesh.visible = false; }
    for (const pr of this.combat.projectiles) {
      if (!pr.alive) continue;
      let sh = this.shots.find((q) => q.p === pr);
      if (!sh) {
        const look = this.lookFor(pr);
        sh = this.shots.find((q) => !q.p && q.look === look);
        if (!sh) { sh = { mesh: new THREE.Mesh(look.geo, look.mat), p: null, uid: 0, look, trailT: 0 }; sh.mesh.frustumCulled = false; if (look.mat.type !== 'ShaderMaterial' || !look.light) castShadow(sh.mesh); this.root.add(sh.mesh); this.shots.push(sh); }
        sh.p = pr; sh.uid = pr.uid; sh.mesh.visible = true; sh.trailT = 0;
      }
      const look = sh.look, m = sh.mesh;
      m.position.set(pr.x, pr.y, pr.z);
      m.scale.setScalar(look.size * (look.point ? 1 : Math.max(0.6, pr.radius / 0.2) ** 0.5));
      if (look.point) { _v.set(pr.vx, pr.vy, pr.vz); if (_v.lengthSq() > 0.01) m.quaternion.setFromUnitVectors(FWD, _v.normalize()); }
      else if (look.spin) { m.rotation.x += dt * look.spin; m.rotation.z += dt * look.spin * 0.7; }
      if (look.light) { const cq = g.engine.camera.position, dq = Math.min(1, ((pr.x - cq.x) ** 2 + (pr.y - cq.y) ** 2 + (pr.z - cq.z) ** 2) / 16); g.world.lights.add(pr.x, pr.y, pr.z, 5, look.light[0] * dq, look.light[1] * dq, look.light[2] * dq); }
      sh.trailT -= dt;
      const cp = g.engine.camera.position, near = (pr.x - cp.x) ** 2 + (pr.y - cp.y) ** 2 + (pr.z - cp.z) ** 2 < 9;
      if (sh.trailT <= 0 && dt > 0 && !near) {
        sh.trailT = 0.022;
        fx.emit({ x: pr.x, y: pr.y, z: pr.z, vx: 0, vy: 0.2, vz: 0, life: pr.friendly ? 0.28 : 0.4, size: look.trailSize, sizeEnd: 0, color: look.trail, glow: look.light || pr.onFire ? 2.2 : 0.9, additive: !!look.light || pr.onFire, drag: 2 });
        if (pr.onFire) fx.ember(pr.x, pr.y, pr.z, 0.08, 0.8);
      }
    }

    // ---- warnings on the ground
    for (const d of this.decals) if (d.m && (!d.m.alive || d.m.uid !== d.uid)) d.m = null;
    for (const m of this.combat.markers) {
      if (!m.alive) continue;
      let d = this.decals.find((q) => q.m === m);
      if (!d) {
        d = this.decals.find((q) => !q.m && q.fade <= 0);
        if (!d) {
          const mat = new THREE.ShaderMaterial({ vertexShader: decalVert, fragmentShader: decalFrag, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { uShape: { value: 0 }, uT: { value: 0 }, uArc: { value: 1 }, uW: { value: 0.2 }, uCol: { value: new THREE.Color() }, uA: { value: 1 }, uTime: { value: 0 } } });
          d = { mesh: new THREE.Mesh(decalGeo(), mat), mat, m: null, uid: 0, key: '', fade: 0 };
          d.mesh.frustumCulled = false; d.mesh.renderOrder = 3;
          this.root.add(d.mesh); this.decals.push(d);
        }
        d.m = m; d.uid = m.uid; d.key = ''; d.fade = 1;
      }
      const u = d.mat.uniforms, kind = m.kind ?? 'telegraph';
      let R = m.radius;
      if (kind === 'wave') { R = m.radius + m.width; u.uShape.value = 3; u.uT.value = m.radius / R; u.uW.value = m.width / R; u.uCol.value.setHex(0xb8c8ff); }
      else if (kind === 'cloud') { u.uShape.value = 4; u.uT.value = m.t; u.uCol.value.setHex(0xb48ae0); d.fade = m.t > 0.85 ? (1 - m.t) / 0.15 : Math.min(1, m.t * 8 + 0.2); if (Math.random() < dt * 5) fx.puff(m.x + (Math.random() - 0.5) * R, m.y + 0.4, m.z + (Math.random() - 0.5) * R, 1, 0xc8a8ff, 0.3, 0.7, 0.5); }
      else { u.uShape.value = m.shape === 'circle' ? 0 : m.shape === 'cone' ? 1 : m.shape === 'line' ? 2 : 3; u.uT.value = m.t; u.uArc.value = m.width; u.uW.value = m.shape === 'ring' ? 0.12 : m.width / Math.max(0.1, R); u.uCol.value.setHex(m.t > 0.82 ? 0xff5a3c : 0xff8a3c); d.fade = 1; }
      const key = `${m.x.toFixed(1)}|${m.z.toFixed(1)}|${m.yaw.toFixed(2)}|${R.toFixed(1)}`;
      if (key !== d.key) {
        d.key = key;
        const pos = d.mesh.geometry.getAttribute('position') as THREE.BufferAttribute, ap = d.mesh.geometry.getAttribute('aP') as THREE.BufferAttribute;
        const sy = Math.sin(m.yaw), cy = Math.cos(m.yaw);
        for (let i = 0; i < pos.count; i++) {
          const lx = ap.getX(i) * R, lz = ap.getY(i) * R;
          const wx = m.x + lx * cy + lz * sy, wz = m.z - lx * sy + lz * cy;
          // (a mark lies on the floor it was cast on: where a far corner of it falls in rock or past a cave's wall the
          // ground found there is the land above, and the mark stood up as an orange blade through the whole view)
          const gy = Math.max(this.groundAt(wx, m.y + 2, wz), this.combat.env.water(wx, wz));
          pos.setXYZ(i, wx, Math.min(m.y + 2.5, Math.max(m.y - 6, gy)) + 0.07, wz);
        }
        pos.needsUpdate = true;
      }
    }
    for (const d of this.decals) {
      if (!d.m) d.fade = Math.max(0, d.fade - real * 5);
      d.mesh.visible = d.fade > 0;
      d.mat.uniforms.uA.value = d.fade; d.mat.uniforms.uTime.value = g.time;
    }

    // ---- tongues and lantern beams
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i], e = b.e;
      b.t += dt;
      const u = b.t / b.dur;
      if (u >= 1 || e.state === 'dead') { b.mesh.removeFromParent(); b.mesh.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); this.beams.splice(i, 1); continue; }
      const reach = b.range * Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.5) * (u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1);
      b.mesh.position.set(e.x + Math.sin(e.yaw) * e.radius * 0.8, e.y + this.view(e).lift + e.height * 0.55, e.z + Math.cos(e.yaw) * e.radius * 0.8);
      b.mesh.rotation.set(0, e.yaw, 0);
      b.mesh.scale.set(b.width, b.width, Math.max(0.05, reach));
    }

    this.keepRespawnOnLayer(real);
    this.wake(real);
    void camPos; void _a; void _b; void _q; void UP; void FIRE_XZ;
  }

  // ------------------------------------------------------------ falling and waking
  /**
   * The respawn fire is the last one lit; but once the player crosses to the
   * other layer (down a shaft, up the lift), or is far under the hills from
   * it, the fire Continue would pick takes over (resume.ts layerFireFor), so a
   * fall under the hills wakes them by the nearest fire there or the one over
   * their head, not a cave fire 300 m back. Checked twice a second while
   * alive, so the death toast names the right fire too.
   */
  private keepRespawnOnLayer(real: number): void {
    const g = this.g, p = g.player.pos, sim = g.sim;
    this.layerT -= real;
    if (this.layerT > 0 || !g.player.alive) return;
    this.layerT = 0.5;
    // the hearth lit mid-fight: you still wake by the rest fire outside his ring
    const at = sim.respawnFire(), wake = wakeFire(at, (id) => g.world.fires.isLit(id as FireId));
    if (wake !== at) sim.setRespawnFire(wake as FireId);
    const under = g.world.caves.isUnder(p.x, p.y + 0.5, p.z);
    const pick = layerFireFor(g.world.fires.all(), sim.respawnFire(), p.x, p.y, p.z, under);
    if (pick && pick.id !== sim.respawnFire()) sim.setRespawnFire(pick.id as FireId);
  }

  private wake(real: number): void {
    const g = this.g, p = g.player;
    if (p.alive) { this.wakeT = -1; return; }
    if (this.wakeT < 0) { this.wakeT = 0; g.audio.stinger('death'); }
    this.wakeT += real;
    if (this.wakeT > 1.7) g.hud.fade(true);
    if (this.wakeT > 2.6) {
      const fire = g.sim.respawn();
      const custom = this.wakeAt?.();
      const f = g.world.fires.fires.get(fire);
      const by = f ? spotBy(g, f) : null;
      const at = custom ?? (by ? { ...by, yaw: clearYaw(g, by, Math.PI) } : { x: 3, y: g.world.H.h(3, 21) + 0.5, z: 21, yaw: Math.PI });
      this.combat.reset();
      p.revive(at.x, at.y, at.z, at.yaw);
      g.cam.face(at.yaw, -0.15);
      g.hud.fade(false);
      this.wakeT = -1;
    }
  }
}
