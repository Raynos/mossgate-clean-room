// The big fights: the bosses that wait in their lairs, Mistfall and its four
// beacons, and the Thornring on the downs.
import { GIANT } from '../world/giant';
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { Geo } from '../art/geo';
import { clamp, damp, mulberry32 } from '../core/math';
import { BEACONS, ELITES, type DungeonId, type EliteId, type FireId, type FlagId } from '../data/roster';
import { Shape } from '../render/fx';
import { G } from '../render/globals';
import { EPILOGUE_DIALOGUE } from '../sim/quests';
import { TRIALS_KEY } from '../sim/saves';
import { toon } from '../render/toon';
import { P } from '../world/layout';
import { QUAY } from '../world/mill';
import { Encounter, MISTFALL_BEACON_WAVES, THORNRING_WAVES } from './combat/encounters';
import type { Enemy } from './combat/types';
import type { Game, GameSystem } from './game';
import { showEndCard } from '../ui/endcard';
import { MORNING_SECS, morningTod } from './morning';
import { CHESTS } from './data/population';
import { UNDER_CHESTS } from './data/underpop';

const KEY = TRIALS_KEY;
const RING_R = [11, 18.5, 26.5];

interface Lair {
  elite: EliteId;
  x: number; y: number; z: number;
  /** where the player must be for the boss to stir */
  cx: number; cz: number; r: number;
  dungeon?: DungeonId;
  flag?: FlagId;
  /** sleeps until a quest step asks for it (Old Hush, curled on the hearth) */
  waits?: boolean;
  live: Enemy | null;
  entered: boolean;
}

interface Saved { beaten: string[]; rings: number; held?: string[] }

export class Trials implements GameSystem {
  private lairs: Lair[] = [];
  private saved: Saved = { beaten: [], rings: 0 };

  // Mistfall
  private mist = 0;
  private mistT = -1;
  private mistEnc = new Map<FireId, Encounter>();

  /** In the Mistfall, the beacons not yet held against their snuffers (the arrow's next stops). */
  /** A beacon held through the Mistfall stays held over a reload (the save keeps which). */
  private held(id: FireId): boolean {
    return this.mistEnc.get(id)?.state === 'done' || !!this.saved.held?.includes(id);
  }

  unheldBeacons(): FireId[] {
    if (this.g.sim.state.mistfall !== 'active') return [];
    return BEACONS.filter((id) => !this.held(id));
  }
  private mistEndT = -1;
  private wallT = 0;

  // the Thornring
  private ring: Encounter | null = null;
  private ringN = 0;
  private hedges: THREE.Mesh[] = [];
  private hedgeUp = [0, 0, 0];
  private hedgeWant = [0, 0, 0];
  private hedgeCols: RAPIER.Collider[] = [];
  private ringCool = 0;

  // the Cold Hearth catching: the end of the long dark
  private finaleT = -1;
  private dawned = false;
  // the epilogue's morning: the day clock walks to the morning the game opens on (real seconds, so it goes on under the card)
  private mornT = -1;
  private mornFrom = 0;
  private mornWalked = false;

  constructor(private g: Game) {
    this.load();
    const H = g.world.H, spots = g.world.spots;
    const add = (elite: EliteId, x: number, y: number, z: number, cx: number, cz: number, r: number, more: Partial<Lair> = {}): void => {
      this.lairs.push({ elite, x, y, z, cx, cz, r, live: null, entered: false, ...more });
    };
    add('grindle', QUAY.x - 2, QUAY.y + 0.1, QUAY.z + 1.5, QUAY.x, QUAY.z, 15, { dungeon: 'mill' });
    const k = spots.get('boss:barrow');
    if (k) add('sleeperking', k.x - 5, H.floorAt(k.x - 5, k.z) + 0.1, k.z, k.x - 9, k.z, 17, { dungeon: 'barrow' });
    add('oldhush', 100, H.floorAt(100, 45) + 0.1, 45, 100, 32, 27, { flag: 'old_hush_beaten', waits: true });

    const ev = g.foes.combat.events;
    ev.on('enemyDied', ({ enemy: e }) => {
      const l = this.lairs.find((q) => q.live === e);
      if (!l) return;
      l.live = null;
      if (!this.saved.beaten.includes(l.elite)) this.saved.beaten.push(l.elite);
      this.save();
      if (l.flag) g.bus.emit('flagSet', { flag: l.flag });
      if (l.dungeon) { g.bus.emit('dungeonCleared', { dungeon: l.dungeon }); g.bus.emit('toast', { text: 'The dark lets go of this place.', kind: 'good' }); }
    });
    g.bus.on('playerDied', () => this.onDeath());
    // the last chapter handed in: everyone has a word to say
    // then the zone-complete card, once the last word is said
    g.bus.on('questCompleted', (e) => {
      if (e.quest !== 'main_last_ember') return;
      this.morning();
      const card = (): void => { showEndCard(g, CHESTS.length + UNDER_CHESTS.length); };
      const d = g.quests.dialogue(EPILOGUE_DIALOGUE);
      // the talk box closes with the epilogue's last line: Wren's greeting does not type behind the card
      if (d && g.windows) g.windows.scene(d, card, true);
      else card();
    });
    // home to Wren: her hand-in says "Outside, the Hollow is gold and green ... Morning, at last", so the hour turns as she starts
    g.bus.on('questStepDone', (e) => {
      if (e.quest === 'main_last_ember' && e.step === (g.quests.def('main_last_ember')?.steps.length ?? 0) - 1) this.morning();
    });
    g.bus.on('fireLit', (e) => {
      if (e.id === 'thornring') this.startRing();
      else if (e.id === 'cold_hearth') this.dawn();
    });
    // the morning waits for Old Hush to be tucked up: a hearth lit mid-fight only dawns when he falls
    g.bus.on('flagSet', (e) => { if (e.flag === 'old_hush_beaten') this.dawn(); });

    this.buildHedges();
    if (g.sim.state.mistfall === 'active') this.mist = 1;
  }

  /** The Cold Hearth burns and Old Hush is beaten: morning, all the way down (once). */
  private dawn(): void {
    const g = this.g;
    if (this.dawned || !g.sim.hasFlag('old_hush_beaten') || !g.world.fires.isLit('cold_hearth')) return;
    this.dawned = true;
    this.finaleT = 0;
    g.audio.stinger('morning_breaks');
    g.hud.banner('The Cold Hearth burns', 'Morning, all the way down', 'Carry the news up to Wren', true);
    g.cam.shake(0.6);
  }

  /** Register a boss whose lair someone else built (the Foreman up in the Giant's head). */
  addLair(elite: EliteId, x: number, y: number, z: number, r: number, dungeon?: DungeonId): void {
    this.lairs.push({ elite, x, y, z, cx: x, cz: z, r, live: null, entered: false, ...(dungeon ? { dungeon } : {}) });
  }

  private load(): void {
    try {
      const fresh = this.g.sim.level() <= 1 && !this.g.sim.hasFlag('got_first_flame');
      const raw = fresh ? null : localStorage.getItem(KEY);
      if (raw) { const s = JSON.parse(raw) as Partial<Saved> | null; const ids = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []); this.saved = { beaten: ids(s?.beaten) as Saved['beaten'], rings: Math.max(0, Math.min(3, (s?.rings ?? 0) | 0)), held: ids(s?.held) as NonNullable<Saved['held']> }; }
      else if (fresh) localStorage.removeItem(KEY);
    } catch { /* private mode: nothing is kept */ }
  }

  private save(): void {
    try { localStorage.setItem(KEY, JSON.stringify(this.saved)); } catch { /* private mode */ }
  }

  private onDeath(): void {
    const c = this.g.foes.combat;
    for (const l of this.lairs) if (l.live) { c.despawnGroup(`lair:${l.elite}`); l.live = null; }
    for (const e of this.mistEnc.values()) if (e.state === 'running') e.abort();
    if (this.ring) this.endRing(false);
  }

  // ------------------------------------------------------------ lairs
  private updateLairs(): void {
    const g = this.g, p = g.player.pos, c = g.foes.combat;
    for (const l of this.lairs) {
      const d = Math.hypot(p.x - l.cx, p.z - l.cz), near = Math.abs(p.y - l.y) < 9;
      if (!l.live) {
        if (d < l.r && near && g.player.alive && this.stirs(l)) {
          l.live = c.spawnElite(l.elite, l.x, l.y, l.z, `lair:${l.elite}`);
          const def = ELITES[l.elite];
          g.audio.stinger('boss_intro');
          g.hud.banner(def.title, def.name, '', false);
          g.cam.shake(0.5);
          if (l.dungeon && !l.entered) { l.entered = true; g.bus.emit('dungeonEntered', { dungeon: l.dungeon }); }
        }
      } else if (d > l.r + 46 || !near && Math.abs(p.y - l.y) > 30) {
        // you walked away: it goes back to sleep, whole again
        c.despawnGroup(`lair:${l.elite}`);
        l.live = null;
      }
    }
  }

  /** A beaten boss stays down, unless a quest step still needs it beaten (it was beaten before the step came round). */
  private stirs(l: Lair): boolean {
    const want = this.wanted(l);
    return l.waits ? want : want || !this.saved.beaten.includes(l.elite);
  }

  private wanted(l: Lair): boolean {
    const q = this.g.quests;
    return q.activeIds().some((id) => {
      const at = q.describe(id), step = q.def(id)?.steps[at.step];
      return !!step && step.objectives.some((o, i) => !at.objectives[i].done && (o.type === 'dungeon' ? o.dungeon === l.dungeon : o.type === 'kill' && o.elite === l.elite));
    });
  }

  // ------------------------------------------------------------ Mistfall
  private beaconFoot(id: FireId): { x: number; y: number; z: number } {
    const g = this.g, s = g.world.spots.get(`beaconfoot:${id}`) ?? g.world.spots.get(`beacontop:${id}`), f = g.world.fires.fires.get(id)!;
    // the Giant's Head beacon burns on his crown, not on the land
    if (id === 'beacon_quarry') return { x: GIANT.crown[0], y: GIANT.crown[1], z: GIANT.crown[2] };
    const x = s ? s.x : f.pos.x, z = s ? s.z : f.pos.z;
    return { x, y: g.world.H.h(x, z), z };
  }

  private updateMistfall(dt: number): void {
    const g = this.g, sim = g.sim, fires = g.world.fires, pl = g.player;
    const state = sim.state.mistfall;
    // the quest calls it down
    if (state === 'before' && this.mistT < 0 && g.quests.isActive('main_mistfall') && g.quests.describe('main_mistfall').step >= 1) {
      this.mistT = 0;
      g.audio.stinger('mistfall');
      g.hud.banner('The mist comes back', 'Mistfall', 'Relight the four old beacons', false);
      g.cam.shake(0.4);
    }
    if (this.mistT >= 0) {
      const was = this.mistT;
      this.mistT += dt;
      this.wall(dt, this.mistT);
      if (was < 3.6 && this.mistT >= 3.6) {
        for (const id of BEACONS) fires.snuff(id);
        g.sfx('flame_snuffed', pl.pos.x, pl.pos.y, pl.pos.z, 1);
        g.cam.shake(0.3);
      }
      if (was < 5 && this.mistT >= 5) g.bus.emit('flagSet', { flag: 'mistfall_begun' });
      if (this.mistT > 9) this.mistT = -1;
    }
    // the world stays bright until the wall reaches you, then it closes over
    const opening = this.mistT >= 0 ? clamp((this.mistT - 3.5) / 1.3, 0, 1) : 0;
    const want = this.mistEndT >= 0 ? 0 : state === 'active' ? (this.mistT >= 0 ? opening : 1) : opening;
    this.mist = damp(this.mist, want, want > this.mist ? 5 : 0.3, dt);
    g.world.sky.mistfall = this.mist;
    G.uFog.value.z = this.mist * 0.9;
    if (state !== 'active') return;

    // every dark beacon is held against you when you come near it
    let lit = 0, held = 0;
    for (const id of BEACONS) {
      if (fires.isLit(id)) lit++;
      let enc = this.mistEnc.get(id);
      if (this.held(id)) { held++; continue; }
      const foot = this.beaconFoot(id);
      const d = Math.hypot(pl.pos.x - foot.x, pl.pos.z - foot.z);
      if ((!enc || enc.state === 'ready' || enc.state === 'failed') && d < 42 && pl.alive) {
        enc = new Encounter(g.foes.combat, { waves: MISTFALL_BEACON_WAVES[id as 'beacon_bog'], x: foot.x, y: foot.y, z: foot.z, radius: 15, group: `mist:${id}` });
        this.mistEnc.set(id, enc);
        enc.events.on('waveStarted', (e) => { if (e.bark) g.hud.subtitle('', e.bark, 4.5); g.bus.emit('toast', { text: `Snuffers at the beacon: wave ${e.index + 1} of ${e.total}`, kind: 'warn' }); });
        enc.events.on('done', () => { (this.saved.held ??= []).push(id); this.save(); g.audio.stinger('victory'); g.bus.emit('toast', { text: 'The beacon is yours. Keep it lit.', kind: 'good' }); });
        enc.start();
      }
      if (enc?.state === 'running') {
        enc.update(dt, pl.target);
        if (d > 90) enc.abort();
      }
    }
    if (lit === BEACONS.length && held === BEACONS.length && this.mistEndT < 0) {
      this.mistEndT = 0;
      g.audio.stinger('morning_breaks');
      g.hud.banner('The four beacons burn', 'The morning floods back', '', true);
      g.cam.shake(0.3);
    }
    if (this.mistEndT >= 0) {
      this.mistEndT += dt;
      if (this.mistEndT > 2.5) { this.mistEndT = -1; g.bus.emit('flagSet', { flag: 'mistfall_ended' }); }
    }
  }

  /** The wall of mist: a grey front rolls down off the ridge and over you. */
  private wall(dt: number, t: number): void {
    if (dt <= 0 || t > 7.5) return;
    const g = this.g, p = g.player.pos, parts = g.world.particles;
    const front = 175 - t * 36; // metres north of the player, sweeping south past them
    this.wallT += dt * 110;
    while (this.wallT > 1) {
      this.wallT -= 1;
      const x = p.x + (Math.random() - 0.5) * 240, z = p.z - front - Math.random() * 26;
      if (Math.abs(x) > 262 || Math.abs(z) > 262) continue;
      const up = Math.random(), y = g.world.H.h(clamp(x, -249, 249), clamp(z, -249, 249)) + 2 + up * up * 52;
      // a shadowed foot, a grey body and a bright rolling crest, so it reads as a wall and not a haze
      const shade = up > 0.6 ? 0xf1f2f0 : up > 0.28 ? 0xb9c2cf : 0x8792a8;
      parts.emit({ x, y, z, vx: (Math.random() - 0.5) * 3, vy: 0.6 + up, vz: 34 + Math.random() * 6, life: 2.4 + Math.random(), size: 20 + Math.random() * 16, sizeEnd: 44, color: shade, colorEnd: 0xaab2c0, alpha: 0.62, shape: Shape.Puff, drag: 0.05 });
    }
  }

  // ------------------------------------------------------------ the Thornring
  private buildHedges(): void {
    const g = this.g, [cx, cz] = P.thornring, H = g.world.H;
    const mat = toon({ vertexColors: true, rim: 0.3, wind: 0.25 });
    RING_R.forEach((R, k) => {
      const geo = new Geo(), r = mulberry32(900 + k);
      const n = Math.round((Math.PI * 2 * (R + 1.6)) / 1.5), rad = R + 1.6;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + r() * 0.1, x = Math.cos(a) * rad, z = Math.sin(a) * rad;
        const y = H.h(cx + x, cz + z) - H.h(cx, cz) - 0.3;
        const tx = -Math.sin(a), tz = Math.cos(a), h = 2.6 + r() * 1.4 + k * 0.5;
        // two briars arching along the ring, crossing their neighbours
        for (const s of [-1, 1]) {
          const lean = s * (1.2 + r() * 0.9), out = (r() - 0.5) * 0.8;
          const mx = x + tx * lean * 0.5 + Math.cos(a) * out, mz = z + tz * lean * 0.5 + Math.sin(a) * out;
          const ex = x + tx * lean * 1.5, ez = z + tz * lean * 1.5;
          geo.limb(x, y, z, mx, y + h * 0.62, mz, 0.2, 0.14, 5, { color: 0x3a2a22, colorTop: 0x5c3d2a, lumpy: 0.04 });
          geo.limb(mx, y + h * 0.62, mz, ex, y + h, ez, 0.14, 0.05, 5, { color: 0x5c3d2a, colorTop: 0x7a4a34 });
          for (let q = 0; q < 4; q++) {
            const u = 0.2 + q * 0.2 + r() * 0.1, px = x + (mx - x) * u * 1.4, pz = z + (mz - z) * u * 1.4, py = y + h * 0.62 * u * 1.4;
            geo.cone(0.07, 0.55, 4, [px, py, pz, r() * 6.28, r() * 6.28, 1.2 + r() * 0.8], { color: 0x3a2a22, colorTop: 0xc0503a });
          }
        }
        geo.ico(0.75 + r() * 0.35, 1, [x + (r() - 0.5) * 0.6, y + h * (0.45 + r() * 0.3), z + (r() - 0.5) * 0.6, 0, r() * 6.28, 0, 1.2, 0.8, 1.2], { color: 0x2c5a34, colorTop: 0x5c9a48, lumpy: 0.22, sway: [0.2, 0.6], seed: i });
        if (i % 3 === 0) geo.ico(0.16, 0, [x + (r() - 0.5) * 0.9, y + h * 0.7, z + (r() - 0.5) * 0.9], { color: 0xd8405a, colorTop: 0xff8aa0, glow: 0.4 });
      }
      const m = new THREE.Mesh(geo.build(), mat);
      m.position.set(cx, H.h(cx, cz), cz);
      m.scale.y = 0.001; m.visible = false; m.castShadow = true;
      g.engine.scene.add(m);
      this.hedges.push(m);
    });
  }

  private startRing(): void {
    const g = this.g;
    if (this.ring || this.ringCool > 0) return;
    const n = Math.min(3, this.saved.rings + 1), R = RING_R[n - 1];
    const [cx, cz] = P.thornring, y = g.world.H.h(cx, cz);
    this.ringN = n;
    this.hedgeWant[n - 1] = 1;
    g.sfx('root_part', cx, y, cz, 1, 0.8);
    g.cam.shake(0.45);
    g.hud.banner(['The first ring', 'The second ring', 'The last ring'][n - 1], 'The Thornring', 'Hold the flame through five waves', false);
    // the hedge is a wall while the fight lasts
    const seg = Math.ceil((Math.PI * 2 * (R + 1.6)) / 2.6);
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2, x = cx + Math.cos(a) * (R + 1.6), z = cz + Math.sin(a) * (R + 1.6);
      this.hedgeCols.push(g.physics.addBox(x, g.world.H.h(x, z) + 2.4, z, 0.5, 3.4, 1.5, -a));
    }
    const enc = new Encounter(g.foes.combat, { waves: THORNRING_WAVES[n - 1], x: cx, y, z: cz, radius: R - 2.2, group: `thornring:${n}` });
    enc.events.on('waveStarted', (e) => {
      if (e.bark) g.hud.subtitle('', e.bark, 4.5);
      g.bus.emit('toast', { text: `Wave ${e.index + 1} of ${e.total}`, kind: 'warn' });
      g.sfx('countdown_go', cx, y, cz, 0.7, 0.7);
    });
    enc.events.on('waveCleared', () => { g.world.particles.ring(cx, y + 0.3, cz, 0xffc66e, R * 1.6, 0.7, 2.2); });
    enc.events.on('done', () => {
      this.saved.rings = Math.max(this.saved.rings, n);
      this.save();
      g.bus.emit('arenaCleared', { ring: n });
      g.audio.stinger('victory');
      g.hud.banner('The Thornring', n === 3 ? 'The Thorn Queen bows' : `Ring ${n} held`, n < 3 ? 'Light the heart again for a wider ring' : 'The heart-fire is yours', true);
      this.endRing(true);
    });
    this.ring = enc;
    enc.start();
  }

  private endRing(won: boolean): void {
    const g = this.g;
    if (this.ring && this.ring.state === 'running') this.ring.abort();
    this.ring = null;
    this.hedgeWant = [0, 0, 0];
    for (const c of this.hedgeCols) g.physics.remove(c);
    this.hedgeCols.length = 0;
    // the heart goes cold so it can be lit for the next ring
    this.ringCool = won ? 4 : 1.5;
  }

  private updateRing(dt: number): void {
    const g = this.g;
    if (this.ring) {
      this.ring.update(dt, g.player.target);
      if (this.ring?.state === 'failed') this.endRing(false);
      // step outside and the thorns let go
      const [cx, cz] = P.thornring;
      if (this.ring && Math.hypot(g.player.pos.x - cx, g.player.pos.z - cz) > RING_R[this.ringN - 1] + 14) this.endRing(false);
    }
    if (this.ringCool > 0) {
      this.ringCool -= dt;
      if (this.ringCool <= 0 && (this.saved.rings < 3 || !this.ring)) g.world.fires.snuff('thornring');
    }
    for (let k = 0; k < 3; k++) {
      const m = this.hedges[k];
      this.hedgeUp[k] = clamp(this.hedgeUp[k] + (this.hedgeWant[k] > this.hedgeUp[k] ? dt / 1.1 : -dt / 1.6), 0, 1);
      const u = this.hedgeUp[k], e = 1 - (1 - u) * (1 - u);
      m.visible = u > 0.001;
      // the briars shoot up with a little overshoot
      m.scale.set(1, Math.max(0.001, e * (1 + 0.12 * Math.sin(u * Math.PI))), 1);
      if (u > 0 && u < 1 && this.hedgeWant[k] === 1 && dt > 0 && Math.random() < 0.7) {
        const a = Math.random() * Math.PI * 2, R = RING_R[k] + 1.6;
        g.world.particles.leaves(m.position.x + Math.cos(a) * R, m.position.y + 0.6, m.position.z + Math.sin(a) * R, 3, 0x5c9a48, 1.6);
        g.world.particles.puff(m.position.x + Math.cos(a) * R, m.position.y + 0.2, m.position.z + Math.sin(a) * R, 1, 0x8a7458, 0.8, 0.9, 0.8);
      }
    }
  }

  private updateFinale(dt: number): void {
    if (this.finaleT < 0 || dt <= 0) return;
    const g = this.g, f = g.world.fires.fires.get('cold_hearth');
    if (!f) { this.finaleT = -1; return; }
    const was = this.finaleT, t = (this.finaleT += dt), parts = g.world.particles, { x, y, z } = f.pos;
    const k = Math.min(1, t / 2.5) * clamp((12 - t) / 3, 0, 1);
    // a column of embers climbs to the roof and rings of light roll out across the floor
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * 6.28, r = Math.random() * (2 + t * 2.4);
      parts.emit({ x: x + Math.cos(a) * r, y: y + Math.random() * 2, z: z + Math.sin(a) * r, vx: Math.cos(a) * 0.6, vy: 5 + Math.random() * 9, vz: Math.sin(a) * 0.6, life: 2.4 + Math.random() * 1.6, size: 0.16 + Math.random() * 0.2, sizeEnd: 0.04, color: 0xffd27a, colorEnd: 0xff7a2a, glow: 3, shape: Shape.Soft, additive: true, drag: 0.4 });
    }
    for (const at of [0.2, 1.1, 2.2, 3.6]) if (was < at && t >= at) parts.ring(x, y + 0.3, z, 0xffc66e, 30 + at * 22, 1.6, 2.6);
    g.world.lights.add(x, y + 6, z, 70, 2.4 * k, 1.5 * k, 0.7 * k);
    g.world.lights.add(x, y + 30, z, 90, 1.1 * k, 0.8 * k, 0.45 * k);
    if (t > 12) this.finaleT = -1;
  }

  /** Walk the day clock to the morning (once per ending): it is morning by the time the card comes up. */
  private morning(): void {
    if (this.mornT >= 0 || this.mornWalked) return;
    this.mornWalked = true;
    this.mornFrom = this.g.world.sky.tod;
    this.mornT = 0;
  }

  private updateMorning(real: number): void {
    if (this.mornT < 0) return;
    this.mornT += real;
    this.g.world.sky.tod = morningTod(this.mornFrom, this.mornT);
    if (this.mornT >= MORNING_SECS) this.mornT = -1;
  }

  update(dt: number, real = dt): void {
    this.updateMorning(real);
    this.updateFinale(dt);
    this.updateLairs();
    this.updateMistfall(dt);
    this.updateRing(dt);
  }
}
