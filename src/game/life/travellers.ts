// The other adventurers, simulated cheaply everywhere: each one is a place on a
// walk and a state (walking, sat at the inn, warming their hands, in a fight by
// the road, gone out of a gate). Pure: no three.js, no DOM, no combat, no fires.
// They never touch the hero's foes or braziers: their foes are their own, staged
// beside the road, and nothing here can light a fire. life.ts gives the nearest
// a body.
//
// The main-road rule: from a fresh session there are always two or more of the
// low-level ones out on the east road between the yard and the mill, so someone
// walking it meets at least two in five minutes (travellers.test.ts measures it).
import { mulberry32, rpick, type Rng } from '../../core/math';
import type { EnemyId, FireId, ZoneId } from '../../data/roster';
import { zoneAt, type V2 } from '../../world/layout';
import { ADVENTURERS, type AdvDef } from './people';
import { buildGraph, fightSpots, fireStands, GATES, Graph, HOLLOW_STANDS, onMainRoad, Path, PLACES, type FightSpot, type Stand } from './paths';

export interface LifeMap { graph: Graph; stands: Stand[]; fights: FightSpot[] }

/** The walk network and its stops. `level` and `dry` judge the land (life.ts passes the baked heights; tests may too). */
export function buildLifeMap(o: { fires: { id: FireId; x: number; z: number }[]; level?: (x: number, z: number, rx: number, rz: number) => boolean; dry?: (x: number, z: number) => boolean }): LifeMap {
  const graph = buildGraph();
  return { graph, fights: fightSpots(graph, o.level), stands: [...HOLLOW_STANDS, ...fireStands(graph, o.fires, o.dry)] };
}

export type Step =
  | { k: 'go'; node: number; run?: boolean; look?: number }
  | { k: 'use'; stand: Stand; secs: number }
  | { k: 'fight'; spot: FightSpot }
  | { k: 'away'; gate: number; secs: number };

export type Mode = 'walk' | 'stand' | 'sit' | 'fight' | 'away';

/** A staged foe: only ever the traveller's own, never one of the hero's. */
export interface StagedFoe {
  kind: EnemyId;
  x: number; z: number;
  /** 0..1 health left */
  hp: number;
  /** seconds since it appeared; seconds dead (-1 alive) */
  age: number; dead: number;
  /** counts up on each blow it throws (bodies watch the count) */
  blows: number;
  won: boolean;
}

export interface Traveller {
  readonly i: number;
  readonly def: AdvDef;
  level: number;
  x: number; z: number; yaw: number;
  /** m/s now (for the walk cycle) */
  speed: number;
  mode: Mode;
  /** what they are about, for chat ("hunt", "town", "main", "travel", "wander") */
  errand: string;
  /** on the main-road errand */
  main: boolean;
  /** the stand they hold (a stool, a place in a queue) */
  stand: Stand | null;
  foe: StagedFoe | null;
  /** counts up on each swing and each flinch (bodies watch the counts) */
  swings: number; hurts: number;
  /** seconds of a cheer still to play */
  cheer: number;
  /** wins since their last level */
  wins: number;
  /** the country they are in (life.ts keeps it current) */
  zone: ZoneId;
  // ---- inside
  plan: Step[];
  step: Step | null;
  path: Path | null;
  s: number;
  t: number;
  run: boolean;
  /** off the road: the way back to it */
  exit: { node: number; via: V2[] } | null;
  side: number;
  nudge: [number, number];
  fight: { phase: 'square' | 'swing' | 'won' | 'flee'; t: number; left: number; win: boolean; next: number; foeNext: number } | null;
}

export interface LifeEvent {
  kind: 'won' | 'fled' | 'ding' | 'leave' | 'back' | 'sit';
  who: Traveller;
  foe?: EnemyId;
  zone?: ZoneId;
}

export interface Facts {
  /** the hero, for stepping aside */
  px: number; pz: number;
  night: boolean;
  rain: boolean;
}

/** Where each band hunts: zones in order of preference. */
const HUNT: [number, ZoneId[]][] = [[3, ['meadow']], [6, ['thicket', 'meadow']], [9, ['bog', 'meadow', 'thicket']], [12, ['quarry']], [15, ['ridge']], [20, ['downs', 'ridge']]];
const huntZones = (level: number): ZoneId[] => HUNT.find(([top]) => level <= top)![1];
/** Scenic places each band wanders to. */
const VIEWS: [number, string[]][] = [[6, ['stile', 'millpond', 'ford', 'thicket']], [12, ['ford', 'causeway', 'quarry_road', 'quarry']], [20, ['pass', 'saddle', 'tarn', 'downs', 'thornring']]];
/** How many must be on the main road at once, and who may be sent (their level at most). */
export const MAIN_QUOTA = 2;
const MAIN_MAX_LEVEL = 9;

const LANE = 0.7;
const _o = { x: 0, z: 0, yaw: 0 };

export class Travellers {
  readonly list: Traveller[] = [];
  readonly events: LifeEvent[] = [];
  private rng: Rng;
  /** stands spoken for, from the moment someone plans to use one until they walk off it */
  private held = new Map<string, Traveller>();
  time = 0;

  constructor(readonly map: LifeMap, readonly seed = 20261203, defs: readonly AdvDef[] = ADVENTURERS) {
    this.rng = mulberry32(seed);
    defs.forEach((def, i) => this.list.push({
      i, def, level: def.level, x: 0, z: 0, yaw: 0, speed: 0, mode: 'stand', errand: '', main: false, stand: null, foe: null, swings: 0, hurts: 0, cheer: 0, wins: 0, zone: 'hollow',
      plan: [], step: null, path: null, s: 0, t: 0, run: false, exit: null, side: 0, nudge: [0, 0], fight: null,
    }));
    this.start();
  }

  private get g(): Graph { return this.map.graph; }
  private node(name: string): number { return this.g.nearest(PLACES[name]?.[0] ?? 0, PLACES[name]?.[1] ?? 0); }

  // ------------------------------------------------------------ a fresh session
  /** Everyone somewhere sensible at the first frame, two of them already on the main road. */
  private start(): void {
    const g = this.g, at = (tr: Traveller, name: string): void => { const n = g.nodes[name in PLACES ? this.node(name) : g.id(name)]; tr.x = n.x; tr.z = n.z; };
    const mains = this.map.fights.filter((f) => f.main);
    for (const tr of this.list) {
      const id = tr.def.id;
      // the first two: walking the main road, one going out and one coming back
      if (id === 'wilf') { at(tr, 'hE'); tr.main = true; tr.errand = 'main'; this.begin(tr, this.mainErrand(tr, mains[0])); this.ahead(tr, 18); continue; }
      if (id === 'hazel') { at(tr, 'millpond'); tr.main = true; tr.errand = 'main'; this.begin(tr, [{ k: 'go', node: g.id('hE') }, ...this.townSteps(tr, 1)]); this.ahead(tr, 22); continue; }
      if (id === 'bramwell') { at(tr, 'hE'); tr.main = true; tr.errand = 'main'; this.begin(tr, this.mainErrand(tr, mains[Math.min(1, mains.length - 1)])); this.ahead(tr, 52); continue; }
      at(tr, 'hN');
      tr.errand = 'town';
      if (id === 'rosalind') this.begin(tr, [this.useStand(tr, 'inn1', 70)].filter(Boolean) as Step[]);
      else if (id === 'tobias') this.begin(tr, [this.useStand(tr, 'board1', 25)].filter(Boolean) as Step[]);
      else if (id === 'mabyn') this.begin(tr, [this.useStand(tr, 'shopM1', 30)].filter(Boolean) as Step[]);
      else if (id === 'pell') this.begin(tr, [this.useStand(tr, 'warm1', 40)].filter(Boolean) as Step[]);
      else if (id === 'sorrel') { at(tr, 'gate_west'); tr.errand = 'travel'; this.begin(tr, [{ k: 'away', gate: this.node('gate_west'), secs: 95 }]); }
      else { tr.errand = 'hunt'; this.begin(tr, this.hunt(tr)); this.ahead(tr, 30 + this.rng() * 120); }
      // the ones sat or stood in the Hollow are there already
      if (tr.step?.k === 'use') this.arrive(tr);
    }
  }

  /** Skip someone `m` metres along their first walk (so the session opens mid-stride). */
  private ahead(tr: Traveller, m: number): void {
    if (tr.path && tr.mode === 'walk') { tr.s = Math.min(tr.path.len - 0.5, m); tr.path.at(tr.s, LANE, _o); tr.x = _o.x; tr.z = _o.z; tr.yaw = _o.yaw; }
  }

  // ------------------------------------------------------------ the frame
  tick(dt: number, f: Facts): void {
    if (dt <= 0) return;
    this.time += dt;
    // which country each is in, a few times a second between them
    const k = Math.floor(this.time * 6) % this.list.length, z = this.list[k];
    z.zone = zoneAt(z.x, z.z);
    for (const tr of this.list) this.step(tr, dt, f);
  }

  private step(tr: Traveller, dt: number, f: Facts): void {
    tr.cheer = Math.max(0, tr.cheer - dt);
    // a foe left behind (fled from, or fallen) goes after a few seconds
    if (tr.foe && tr.mode !== 'fight') { tr.foe.age += dt; if (tr.foe.dead >= 0) tr.foe.dead += dt; if (tr.foe.dead > 3.5 || tr.foe.dead < 0) tr.foe = null; }
    if (!tr.step) this.next(tr);
    const st = tr.step;
    if (!st) return;
    switch (tr.mode) {
      case 'walk': this.walk(tr, dt, f); break;
      case 'stand': case 'sit':
        tr.speed = 0;
        this.makeRoom(tr, dt, f);
        if ((tr.t -= dt) <= 0) this.done(tr);
        break;
      case 'fight': this.fightStep(tr, dt); break;
      case 'away':
        tr.speed = 0;
        if ((tr.t -= dt) <= 0) {
          // back into the zone by a gate (often another one)
          const gate = this.node(rpick(this.rng, GATES));
          const n = this.g.nodes[gate];
          tr.x = n.x; tr.z = n.z; tr.exit = null;
          this.events.push({ kind: 'back', who: tr });
          this.done(tr);
        }
        break;
    }
  }

  private walk(tr: Traveller, dt: number, f: Facts): void {
    const p = tr.path!;
    // step aside for the hero: to the far side of the way, and slow right down when very close
    const dx = f.px - tr.x, dz = f.pz - tr.z, d = Math.hypot(dx, dz);
    const fx = Math.sin(tr.yaw), fz = Math.cos(tr.yaw);
    let want = 0, slow = 1;
    if (d < 3.4 && (fx * dx + fz * dz) / Math.max(0.01, d) > -0.4) {
      const onLane = -fz * dx + fx * dz; // + when the hero is on the lane side
      want = onLane > 0 ? -1.3 - LANE : 1.3;
      if (d < 1.4) slow = 0.25;
    }
    tr.side += (want - tr.side) * Math.min(1, dt * 3.5);
    const pace = tr.def.pace * (tr.run ? 1.9 : 1) * slow;
    tr.speed = pace;
    tr.s += pace * dt;
    p.at(tr.s, LANE + tr.side, _o);
    tr.x = _o.x; tr.z = _o.z;
    tr.yaw = _o.yaw;
    if (tr.s >= p.len - 0.02) this.arrive(tr);
  }

  /** Standing or sitting: shuffle out of the hero's way, and back when they have gone. */
  private makeRoom(tr: Traveller, dt: number, f: Facts): void {
    const bx = tr.x - tr.nudge[0], bz = tr.z - tr.nudge[1];
    const dx = bx - f.px, dz = bz - f.pz, d = Math.hypot(dx, dz);
    let nx = 0, nz = 0;
    if (tr.mode === 'stand' && d < 1.3 && d > 0.01) { nx = (dx / d) * (1.3 - d); nz = (dz / d) * (1.3 - d); }
    const k = Math.min(1, dt * 4);
    tr.nudge[0] += (nx - tr.nudge[0]) * k; tr.nudge[1] += (nz - tr.nudge[1]) * k;
    tr.x = bx + tr.nudge[0]; tr.z = bz + tr.nudge[1];
  }

  private fightStep(tr: Traveller, dt: number): void {
    const fs = tr.fight!, foe = tr.foe!;
    tr.speed = 0;
    fs.t += dt;
    foe.age += dt;
    if (foe.dead >= 0) foe.dead += dt;
    switch (fs.phase) {
      case 'square':
        if (fs.t > 0.8) { fs.phase = 'swing'; fs.t = 0; fs.next = 0; fs.foeNext = 1.1 + this.rng() * 0.6; }
        break;
      case 'swing':
        if (fs.t >= fs.next && fs.left > 0) {
          tr.swings++; fs.left--; fs.next = fs.t + 0.85 + this.rng() * 0.35;
          foe.hp = Math.max(fs.win ? 0 : 0.35, foe.hp - (fs.win ? 1 / (fs.left + 1) : 0.15));
        }
        if (fs.t >= fs.foeNext) {
          foe.blows++; fs.foeNext = fs.t + 1.5 + this.rng() * 0.8;
          if (this.rng() < (fs.win ? 0.35 : 0.7)) { tr.hurts++; }
        }
        if (fs.left <= 0 && fs.t > fs.next - 0.3) {
          if (fs.win) {
            foe.dead = 0; foe.won = true; fs.phase = 'won'; fs.t = 0;
            tr.wins++;
            this.events.push({ kind: 'won', who: tr, foe: foe.kind, zone: tr.zone });
            if (tr.wins >= 3 && tr.level < 20 && this.rng() < 0.4) { tr.level++; tr.wins = 0; this.events.push({ kind: 'ding', who: tr }); tr.cheer = 1.4; }
            else if (tr.def.temper === 'cheery' || tr.def.temper === 'loud' || tr.def.temper === 'boastful') tr.cheer = 1.2;
          } else {
            fs.phase = 'flee'; fs.t = 0;
            this.events.push({ kind: 'fled', who: tr, foe: foe.kind, zone: tr.zone });
          }
        }
        break;
      case 'won':
        if (fs.t > 2.6) { tr.foe = null; tr.fight = null; this.done(tr); }
        break;
      case 'flee':
        if (fs.t > 0.4) {
          // off at a run, back to the road and on to a rest; the foe stays a moment, then goes (it was only ever theirs)
          tr.fight = null;
          if (tr.foe) tr.foe.dead = 0;
          tr.plan = this.restSteps(tr);
          this.sweep(tr);
          tr.step = null; tr.mode = 'walk';
          this.next(tr);
          tr.run = true;
        }
        break;
    }
  }

  // ------------------------------------------------------------ steps
  private begin(tr: Traveller, steps: Step[]): void {
    tr.plan = steps;
    tr.step = null;
    this.next(tr);
  }

  private next(tr: Traveller): void {
    let st = tr.plan.shift();
    // a stand someone else got to first is skipped
    while (st?.k === 'use' && this.held.has(st.stand.id) && this.held.get(st.stand.id) !== tr) st = tr.plan.shift();
    if (!st) { tr.main = false; this.sweep(tr); tr.plan = this.planFor(tr); st = tr.plan.shift(); }
    tr.step = st ?? null;
    if (!st) return;
    tr.t = 0; tr.run = false;
    switch (st.k) {
      case 'go': this.walkTo(tr, st.node, undefined, []); tr.run = !!st.run; break;
      case 'use': {
        const n = this.g.id(st.stand.from);
        this.walkTo(tr, n, [st.stand.x, st.stand.z], st.stand.via ?? []);
        this.held.set(st.stand.id, tr);
        break;
      }
      case 'fight': {
        const sp = st.spot, n = this.g.nodes[sp.node], d = Math.hypot(sp.x - n.x, sp.z - n.z) || 1;
        // stop a sword's length short of the foe
        const ux = (sp.x - n.x) / d, uz = (sp.z - n.z) / d;
        this.walkTo(tr, sp.node, [sp.x - ux * 1.7, sp.z - uz * 1.7], []);
        break;
      }
      case 'away': this.walkTo(tr, st.gate, undefined, []); break;
    }
  }

  /** Set off for a node (and on to a point off the road, by `via`). */
  private walkTo(tr: Traveller, node: number, end: V2 | undefined, via: V2[]): void {
    const g = this.g;
    const from = tr.exit?.node ?? g.nearest(tr.x, tr.z);
    const route = g.route(from, node);
    const pts: V2[] = [[tr.x, tr.z], ...(tr.exit?.via ?? []).slice().reverse()];
    for (const i of route) pts.push([g.nodes[i].x, g.nodes[i].z]);
    if (end) pts.push(...via, end);
    // leaving a stand frees it
    if (tr.stand) { if (this.held.get(tr.stand.id) === tr) this.held.delete(tr.stand.id); tr.stand = null; }
    tr.exit = null;
    tr.nudge = [0, 0];
    tr.path = new Path(pts);
    tr.s = 0;
    tr.mode = 'walk';
    if (end) tr.exit = { node, via };
  }

  private arrive(tr: Traveller): void {
    const st = tr.step!;
    tr.speed = 0; tr.side = 0; tr.run = false;
    switch (st.k) {
      case 'go':
        if (st.look) { tr.mode = 'stand'; tr.t = st.look; tr.yaw += (this.rng() - 0.5) * 2.4; } else this.done(tr);
        return;
      case 'use': {
        const s = st.stand;
        tr.x = s.x; tr.z = s.z; tr.yaw = s.face;
        tr.stand = s; this.held.set(s.id, tr);
        tr.mode = s.kind === 'seat' ? 'sit' : 'stand';
        tr.t = st.secs;
        if (s.kind === 'seat') this.events.push({ kind: 'sit', who: tr });
        return;
      }
      case 'fight': {
        const sp = st.spot;
        tr.yaw = Math.atan2(sp.x - tr.x, sp.z - tr.z);
        tr.mode = 'fight';
        const lv = tr.level, hard = sp.band[0] > lv ? 0.3 : 0;
        tr.fight = { phase: 'square', t: 0, left: 3 + Math.floor(this.rng() * 4), win: this.rng() > 0.14 + hard, next: 0, foeNext: 0 };
        tr.foe = { kind: sp.foe, x: sp.x, z: sp.z, hp: 1, age: 0, dead: -1, blows: 0, won: false };
        return;
      }
      case 'away':
        tr.mode = 'away'; tr.t = st.secs; tr.exit = null;
        this.events.push({ kind: 'leave', who: tr });
        return;
    }
  }

  /** A step is over; on to the next (a stand stays theirs until they walk off it). */
  private done(tr: Traveller): void {
    tr.step = null;
    if (tr.mode === 'away') tr.mode = 'stand';
    this.next(tr);
  }

  /** Let go of every stand they spoke for and no longer mean to use. */
  private sweep(tr: Traveller): void {
    const keep = new Set<string>();
    if (tr.stand) keep.add(tr.stand.id);
    for (const s of [tr.step, ...tr.plan]) if (s?.k === 'use') keep.add(s.stand.id);
    for (const [id, who] of this.held) if (who === tr && !keep.has(id)) this.held.delete(id);
  }

  /** Speak for a stand while planning. */
  private claim(tr: Traveller, s: Stand): void { this.held.set(s.id, tr); }
  private free(s: Stand): boolean { return !this.held.has(s.id); }

  // ------------------------------------------------------------ the planner
  /** What someone does next. */
  private planFor(tr: Traveller): Step[] {
    const r = this.rng;
    // the main road first: keep it walked
    if (tr.level <= MAIN_MAX_LEVEL && this.onMain() < MAIN_QUOTA) {
      const mains = this.map.fights.filter((f) => f.main);
      if (mains.length) { tr.main = true; tr.errand = 'main'; return this.mainErrand(tr, rpick(r, mains)); }
    }
    const inHollow = Math.hypot(tr.x, tr.z) < 40;
    const night = this.night, rain = this.rain;
    const roll = r();
    if ((night || rain) && roll < 0.6) { tr.errand = 'town'; return this.townSteps(tr, 1 + Math.floor(r() * 2), true); }
    if (inHollow) {
      if (roll < 0.62) { tr.errand = 'hunt'; return this.hunt(tr); }
      if (roll < 0.75) { tr.errand = 'travel'; return [{ k: 'away', gate: this.node(rpick(r, GATES)), secs: 60 + r() * 120 }]; }
      if (roll < 0.87) { tr.errand = 'wander'; return this.wander(tr); }
      tr.errand = 'town'; return this.townSteps(tr, 1 + Math.floor(r() * 2));
    }
    if (roll < 0.45) { tr.errand = 'hunt'; return this.hunt(tr); }
    if (roll < 0.75) { tr.errand = 'town'; return this.townSteps(tr, 1 + Math.floor(r() * 3)); }
    if (roll < 0.87) { tr.errand = 'wander'; return this.wander(tr); }
    tr.errand = 'travel'; return [{ k: 'away', gate: this.node(rpick(r, GATES)), secs: 60 + r() * 120 }];
  }

  night = false;
  rain = false;
  /** Feed the world's weather and hour in (they shape the next errands). */
  weather(night: boolean, rain: boolean): void { this.night = night; this.rain = rain; }

  /** Travellers out on the main road (or setting off for it from the yard) just now. */
  onMain(): number { return this.list.filter((t) => t.main && t.mode !== 'away' && (onMainRoad(t.x, t.z) || Math.hypot(t.x, t.z) < 40)).length; }

  /** Out the east road to a foe by it, warm at the Millpond Brazier, and back to the yard. */
  private mainErrand(tr: Traveller, spot: FightSpot | undefined): Step[] {
    const out: Step[] = [];
    if (spot) out.push({ k: 'fight', spot });
    const warm = this.map.stands.find((s) => s.fire === 'meadow_mill' && this.free(s));
    if (warm) { this.claim(tr, warm); out.push({ k: 'use', stand: warm, secs: 12 + this.rng() * 14 }); }
    else out.push({ k: 'go', node: this.node('millpond'), look: 8 });
    out.push({ k: 'go', node: this.g.id('hE') });
    return out;
  }

  private hunt(tr: Traveller): Step[] {
    const r = this.rng, zones = huntZones(tr.level);
    const pool = this.map.fights.filter((f) => f.zone === zones[0]);
    const spots = pool.length ? pool : this.map.fights.filter((f) => zones.includes(f.zone));
    if (!spots.length) return this.wander(tr);
    const a = rpick(r, spots);
    const out: Step[] = [{ k: 'fight', spot: a }];
    const more = spots.filter((f) => f !== a && Math.hypot(f.x - a.x, f.z - a.z) < 90);
    for (let i = 0, n = Math.floor(r() * 3); i < n && more.length; i++) out.push({ k: 'fight', spot: more.splice(Math.floor(r() * more.length), 1)[0] });
    const fire = this.map.stands.filter((s) => s.kind === 'fire' && !s.id.startsWith('warm') && Math.hypot(s.x - a.x, s.z - a.z) < 140 && this.free(s));
    if (fire.length && r() < 0.6) { const s = rpick(r, fire); this.claim(tr, s); out.push({ k: 'use', stand: s, secs: 14 + r() * 22 }); }
    if (r() < 0.5) out.push(...this.townSteps(tr, 1));
    return out;
  }

  private wander(tr: Traveller): Step[] {
    const r = this.rng, views = VIEWS.find(([top]) => tr.level <= top)![1];
    return [{ k: 'go', node: this.node(rpick(r, views)), look: 8 + r() * 10 }];
  }

  /** The Hollow: a stool at the inn, the bounty board, a shop's queue, the pond brazier. */
  private townSteps(tr: Traveller, n: number, cosy = false): Step[] {
    const r = this.rng, out: Step[] = [];
    const kinds = cosy ? ['seat', 'seat', 'fire', 'board'] : ['seat', 'board', 'queue', 'fire', 'queue'];
    for (let i = 0; i < n; i++) {
      const kind = rpick(r, kinds);
      const free = HOLLOW_STANDS.filter((s) => s.kind === kind && this.free(s));
      if (!free.length) continue;
      const s = rpick(r, free);
      this.claim(tr, s);
      out.push({ k: 'use', stand: s, secs: kind === 'seat' ? 40 + r() * 50 : kind === 'board' ? 8 + r() * 12 : 12 + r() * 18 });
    }
    if (!out.length) out.push({ k: 'go', node: this.g.id(rpick(r, ['hS', 'hW', 'hNW', 'hSE'])), look: 6 + r() * 6 });
    return out;
  }

  private restSteps(tr: Traveller): Step[] {
    const fire = this.map.stands.filter((s) => s.kind === 'fire' && this.free(s)).sort((a, b) => Math.hypot(a.x - tr.x, a.z - tr.z) - Math.hypot(b.x - tr.x, b.z - tr.z))[0];
    if (fire && Math.hypot(fire.x - tr.x, fire.z - tr.z) < 160) { this.claim(tr, fire); return [{ k: 'use', stand: fire, secs: 20 + this.rng() * 15 }]; }
    return this.townSteps(tr, 1, true);
  }

  private useStand(tr: Traveller, id: string, secs: number): Step | null {
    const s = this.map.stands.find((q) => q.id === id);
    if (!s || !this.free(s)) return null;
    this.claim(tr, s);
    return { k: 'use', stand: s, secs };
  }

  // ------------------------------------------------------------ for the world
  /** A brazier caught near them: a cheer from anyone within `r` who is not in a fight. */
  cheerNear(x: number, z: number, r: number): Traveller[] {
    const out: Traveller[] = [];
    for (const tr of this.list) if (tr.mode !== 'away' && tr.mode !== 'fight' && Math.hypot(tr.x - x, tr.z - z) < r) { tr.cheer = 1.3; out.push(tr); }
    return out;
  }
  /** Who holds a stand, if anyone (tests ask). */
  holder(id: string): Traveller | null { return this.held.get(id) ?? null; }
}
