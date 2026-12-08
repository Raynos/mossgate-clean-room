// The snag walker: the whole zone's land and every static collider built the
// way the game builds them, in a real Rapier world, and a hero that walks a
// line with the game's own movement rules (src/game/player.ts and the
// character controller in src/game/physics.ts). It lists every place where a
// walker stops dead, slides back or is turned aside by the world.
// Used by src/game/snags.test.ts (tools/snags.sh) and src/game/wayout.test.ts.
import type { Collider } from '../art/kit';
import { segDist } from '../core/math';
import { waterAt } from '../render/water';
import { buildDressing } from '../world/dressing';
import { buildFlora } from '../world/flora';
import { buildGiant, GIANT, GIANT_FIRES } from '../world/giant';
import { Heights } from '../world/heights';
import { buildHollow, HOLLOW_NPCS } from '../world/hollow';
import { buildLandmarks } from '../world/landmarks';
import { P, type V2 } from '../world/layout';
import { buildSunkenMill } from '../world/mill';
import { buildStampedeWall } from '../world/stampede';
import { SHAFTS, Under } from '../world/under';
import { buildUndergrowth } from '../world/undergrowth';
import { FIELD_NPCS } from './data/population';
import { Physics, RAPIER } from './physics';
import { allCourses, hedgeBoxes, stairBarBox, startPost, thistleSpots, thistleStalk } from './placed';
import { STAIR_DOOR } from './stairbar';

/** The game's own numbers (player.ts). */
export const RUN = 5.7;
const GRAV_UP = 24, GRAV_DOWN = 31, DT = 1 / 60;

export interface SnagWorld {
  H: Heights;
  /** the caves (their water, for the open-ground checks) */
  U: Under;
  ph: Physics;
  /** what a collider is, by Rapier handle */
  label: Map<number, string>;
  /** every static prop collider, with its label, for the road scan */
  props: { c: Collider; label: string }[];
  /** every fire, where its prop put it (world.ts addProps), for the wake-spot audit (src/game/saves.test.ts) */
  fires: { id: string; pos: { x: number; y: number; z: number }; under: boolean }[];
}

/** What progress puts up for a while: the Long Stair's bar (barred until its chapter), a Thornring hedge (1 to 3, in a fight). */
export interface SnagOpts { bar?: boolean; hedge?: number }

/**
 * Build the land, the caves and every static collider, as World and Game do, in game.ts's order: the world's
 * props and trunks (the stamp is taken here), then what the systems place from placed.ts (the thistles, the
 * course posts, the folk), then what progress puts up (`o`) and the shafts' lid and deck.
 */
export async function buildSnagWorld(o: SnagOpts = {}): Promise<SnagWorld> {
  const H = new Heights();
  H.bakeSurface();
  const U = new Under(H);
  const cv = U.build();
  const ph = await Physics.create();
  const label = new Map<number, string>();
  const props: SnagWorld['props'] = [];
  const claim = (name: (i: number) => string) => {
    const fresh: number[] = [];
    ph.world.forEachCollider((c) => { if (!label.has(c.handle)) fresh.push(c.handle); });
    fresh.sort((a, b) => a - b).forEach((h, i) => label.set(h, name(i)));
  };
  ph.addTerrain(H); claim((i) => (i === 0 ? 'terrain' : 'world edge'));
  for (const c of cv.colliders) ph.addTrimesh(c.verts, c.idx);
  claim(() => 'cave rock');
  const fires: SnagWorld['fires'] = [];
  const keep = (ps: { colliders: Collider[]; spots: Map<string, { x: number; y: number; z: number }> }): Collider[] => {
    for (const [k, s] of ps.spots) {
      if (k.startsWith('fire:') && !k.startsWith('fire:ninewick')) fires.push({ id: k.slice(5), pos: { x: s.x, y: s.y, z: s.z }, under: false });
      else if (k.startsWith('ufire:')) fires.push({ id: k.slice(6), pos: { x: s.x, y: s.y, z: s.z }, under: true });
    }
    return ps.colliders;
  };
  const sets: [string, Collider[]][] = [
    ['hollow', keep(buildHollow(H))], ['landmarks', keep(buildLandmarks(H))], ['dressing', keep(buildDressing(H))],
    ['giant', keep(buildGiant(H))], ['stampede', keep(buildStampedeWall(H))], ['underfires', keep(U.buildProps())],
    ['wellhouse', keep(U.buildWellHouse())],
  ];
  GIANT_FIRES.forEach((id, i) => { const b = GIANT.braziers[i]; fires.push({ id, pos: { x: b.x, y: b.y, z: b.z }, under: false }); });
  for (const [zone, ps] of buildUndergrowth(H, U).sets) sets.push([`under:${zone}`, keep(ps)]);
  sets.push(['under:mill', keep(buildSunkenMill(H).ps)]);
  // folk stand where they stand (folk.ts): a body-sized post each
  const folk: Collider[] = [];
  for (const [, [x, z]] of [...Object.entries(HOLLOW_NPCS), ...Object.entries(FIELD_NPCS)] as [string, number[]][]) folk.push({ type: 'cyl', x, y: H.h(x, z) + 0.8, z, r: 0.3, hh: 0.8 });
  sets.push(['folk', folk]);
  for (const [name, list] of sets) {
    ph.addProps(list);
    // a ramp shorter than a centimetre is skipped by addProps: keep the labels in step
    const kept = list.filter((c) => c.type !== 'ramp' || Math.hypot(c.bx - c.ax, c.by - c.ay, c.bz - c.az) >= 0.01);
    claim((i) => `${name} ${kept[i].type} #${list.indexOf(kept[i])} at ${xz(kept[i])}`);
    for (const c of kept) props.push({ c, label: `${name} ${c.type} #${list.indexOf(c)} at ${xz(c)}` });
  }
  const trunks = buildFlora(H).trunks;
  ph.addTrunks(trunks);
  claim((i) => `tree trunk at ${trunks[i].x.toFixed(1)},${trunks[i].z.toFixed(1)}`);
  for (const t of trunks) props.push({ c: { type: 'cyl', x: t.x, y: t.y + t.h / 2, z: t.z, r: t.r, hh: t.h / 2 }, label: `tree trunk at ${t.x.toFixed(1)},${t.z.toFixed(1)}` });
  // what the systems place once the world is built (travel.ts, courses.ts), from the same functions
  const placed: [string, Collider[]][] = [
    ['thistle', thistleSpots(H, (x, z) => waterAt(H, x, z)).map((c) => thistleStalk(c.x, H.h(c.x, c.z), c.z))],
    ['course post', allCourses(H).map((c) => startPost(c.def, c.at).collider)],
  ];
  if (o.bar) placed.push(['stair bar', [stairBarBox(STAIR_DOOR, H.h(STAIR_DOOR.x - 1, STAIR_DOOR.z))]]);
  if (o.hedge) placed.push(['hedge', hedgeBoxes(H, o.hedge)]);
  for (const [name, list] of placed) {
    ph.addProps(list);
    claim((i) => `${name} #${i} at ${xz(list[i])}`);
    for (const [i, c] of list.entries()) props.push({ c, label: `${name} #${i} at ${xz(c)}` });
  }
  // what underhill.ts lays over its two shafts before the quests open them: the root lid over the Way Down
  // at the Great Oak, and the root lift's deck waiting at the top
  {
    const way = SHAFTS.find((s) => s.id === 'way_down')!, wx = way.x, wz = way.z;
    let lid = -1e9;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; lid = Math.max(lid, H.h(wx + Math.cos(a) * 5.4, wz + Math.sin(a) * 5.4)); }
    ph.addBox(wx, lid + 0.05 - 0.2, wz, 4.9, 0.3, 4.9);
    const lift = SHAFTS.find((s) => s.id === 'root_lift')!;
    ph.addBox(lift.x, H.h(lift.x, lift.z) + 0.16 - 0.14, lift.z, 1.85, 0.12, 1.85);
    claim((i) => (i === 0 ? 'the root lid over the Way Down' : 'the root lift deck'));
  }
  ph.createPlayer(0, H.h(0, 0), 0);
  ph.step(DT);
  return { H, U, ph, label, props, fires };
}

const xz = (c: Collider) => (c.type === 'ramp' ? `${c.ax.toFixed(1)},${c.az.toFixed(1)}` : `${c.x.toFixed(1)},${c.z.toFixed(1)}`);

/** The nearest named place, for reading a list. */
export function nearestPlace(x: number, z: number): string {
  let best = '', bd = 1e9;
  for (const [k, [px, pz]] of Object.entries(P)) { const d = Math.hypot(x - px, z - pz); if (d < bd) { bd = d; best = k; } }
  return `${Math.round(bd)} m from ${best}`;
}

// ------------------------------------------------------------------ geometry of a line
export class Line {
  readonly len: number;
  private cum: number[] = [0];
  constructor(readonly pts: V2[]) {
    for (let i = 1; i < pts.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    this.len = this.cum[this.cum.length - 1];
  }
  at(s: number): [number, number] {
    s = Math.max(0, Math.min(this.len, s));
    let i = 0;
    while (i < this.pts.length - 2 && this.cum[i + 1] < s) i++;
    const seg = this.cum[i + 1] - this.cum[i], t = seg > 0 ? (s - this.cum[i]) / seg : 0;
    const a = this.pts[i], b = this.pts[i + 1];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
  /** Where along the line (x,z) is, looking only within `win` metres of `near`. */
  project(x: number, z: number, near: number, win = 12): number {
    let best = near, bd = 1e9;
    for (let i = 0; i < this.pts.length - 1; i++) {
      if (this.cum[i] > near + win || this.cum[i + 1] < near - win) continue;
      const a = this.pts[i], b = this.pts[i + 1];
      const [d, t] = segDist(x, z, a[0], a[1], b[0], b[1]);
      if (d < bd) { bd = d; best = this.cum[i] + t * (this.cum[i + 1] - this.cum[i]); }
    }
    return best;
  }
  /** The same line pushed `off` metres to its right (looking along it). */
  offset(off: number): Line {
    const n = this.pts.length, out: V2[] = [];
    for (let i = 0; i < n; i++) {
      let nx = 0, nz = 0;
      for (const [a, b] of [[i - 1, i], [i, i + 1]]) {
        if (a < 0 || b >= n) continue;
        const dx = this.pts[b][0] - this.pts[a][0], dz = this.pts[b][1] - this.pts[a][1], l = Math.hypot(dx, dz) || 1;
        nx += -dz / l; nz += dx / l;
      }
      const l = Math.hypot(nx, nz) || 1;
      // keep the offset true at a bend (a miter, capped)
      let k = 1;
      if (i > 0 && i < n - 1) {
        const dx = this.pts[i + 1][0] - this.pts[i][0], dz = this.pts[i + 1][1] - this.pts[i][1], m = Math.hypot(dx, dz) || 1;
        k = Math.min(2, 1 / Math.max(0.3, Math.abs((nx / l) * (-dz / m) + (nz / l) * (dx / m))));
      }
      out.push([this.pts[i][0] + (nx / l) * off * k, this.pts[i][1] + (nz / l) * off * k]);
    }
    return new Line(out);
  }
}

// ------------------------------------------------------------------ the walker
export interface Snag {
  kind: 'stop' | 'slide' | 'turn' | 'drop';
  line: string;
  x: number; y: number; z: number;
  /** what is in the way */
  cause: string;
}

export interface Walk { snags: Snag[]; arrived: boolean; seconds: number; skips: number; path: [number, number, number][] }

/** Standing height at (x,z): the land, or a deck within a step or two above it. */
export function standAt(w: SnagWorld, x: number, z: number, above = 2.4): number {
  const g = w.H.h(x, z);
  const d = w.ph.raycast(x, g + above, z, 0, -1, 0, above + 0.5);
  return d < above + 0.5 ? g + above - d : g;
}

/**
 * Walk `line` with the game's movement and say where it fights back.
 * `skip`: after a snag, put the walker this far on along the line and carry on (0: give up at the first).
 */
export function walkLine(w: SnagWorld, name: string, line: Line, o: { skip?: number; startY?: number; maxSeconds?: number; record?: boolean; arrive?: number; judge?: boolean } = {}): Walk {
  const { H, ph } = w;
  const skip = o.skip ?? 3;
  const snags: Snag[] = [];
  const path: [number, number, number][] = [];
  const pos = { x: 0, y: 0, z: 0 };
  const vel = { x: 0, y: 0, z: 0 };
  let grounded = true, s = 0, skips = 0;
  const place = (at: number, y?: number) => {
    // on along the line to the first spot a body fits: not over a hole, not inside anything
    let x = 0, z = 0, yy = 0;
    for (let k = 0; k < 40; k++, at += 0.5) {
      [x, z] = line.at(at);
      yy = y ?? standAt(w, x, z);
      if (y !== undefined || (!H.isHole(x, z) && !blocked(w, x, yy, z))) break;
    }
    ph.teleportPlayer(x, yy + 0.02, z);
    ph.step(DT);
    vel.x = vel.y = vel.z = 0; grounded = true; s = at;
    hist.length = 0;
  };
  // the last half second: where we were, how far along, what we asked and what we got, on the ground or not
  type F = { x: number; z: number; s: number; ax: number; az: number; rx: number; rz: number; ok: boolean };
  const hist: F[] = [];
  const WIN = 30, TURN_WIN = 15;
  place(0, o.startY);
  let t = 0;
  const maxT = o.maxSeconds ?? (line.len / RUN) * 4 + 20;
  let lastSnag = -1e9;
  while (t < maxT) {
    t += DT;
    ph.playerFeet(pos);
    s = line.project(pos.x, pos.z, s);
    // the end of a line is a place: its gate, fire or beacon stands on the point, so arriving is coming up to it
    if (s >= line.len - (o.arrive ?? 2.5)) return { snags, arrived: true, seconds: t, skips, path };
    // steer for a point a little ahead on the line
    const [cx, cz] = line.at(s + 2.2);
    let mx = cx - pos.x, mz = cz - pos.z;
    const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
    // water, as player.ts has it
    const wy = waterAt(H, pos.x, pos.z), depth = wy - pos.y;
    const inWater = depth > 0.15 ? Math.min(1, depth / 0.9) : 0;
    const afloat = depth > 0.98 && wy > -1e8;
    const speed = RUN * (1 - inWater * 0.42);
    const acc = grounded ? 38 : 11;
    {
      const tx = mx * speed, tz = mz * speed, dx = tx - vel.x, dz = tz - vel.z, d = Math.hypot(dx, dz), st = acc * DT;
      if (d <= st) { vel.x = tx; vel.z = tz; } else { vel.x += (dx / d) * st; vel.z += (dz / d) * st; }
    }
    if (afloat) {
      if (vel.y < 6) vel.y += (Math.max(-2.5, Math.min(3.2, (depth - 1.04) * 6)) - vel.y) * (1 - Math.exp(-(vel.y < -3 ? 6 : 10) * DT));
      else vel.y -= GRAV_UP * DT;
    } else if (!grounded) {
      vel.y -= (vel.y > 0 ? GRAV_UP : GRAV_DOWN) * DT;
      vel.y = Math.max(vel.y, -38);
    } else vel.y = Math.max(vel.y, -0.8);
    const ax = vel.x * DT, az = vel.z * DT;
    const r = ph.movePlayer(ax, vel.y * DT, az, grounded && vel.y <= 0);
    ph.step(DT);
    {
      const hz = Math.hypot(r.x, r.z), asked = Math.hypot(vel.x, vel.z) * DT;
      if (Math.hypot(hz, Math.max(0, r.y)) < asked * 0.5) {
        const vx = r.x / DT, vz = r.z / DT;
        if (Math.abs(vx) < Math.abs(vel.x)) vel.x += (vx - vel.x) * 0.6;
        if (Math.abs(vz) < Math.abs(vel.z)) vel.z += (vz - vel.z) * 0.6;
      }
      if (vel.y > 0 && r.y < vel.y * DT * 0.5) vel.y = 0;
    }
    grounded = r.grounded && vel.y <= 0.01;
    ph.playerFeet(pos);
    if (o.record && Math.round(t / DT) % 15 === 0) path.push([pos.x, pos.y, pos.z]);
    hist.push({ x: pos.x, z: pos.z, s: line.project(pos.x, pos.z, s), ax, az, rx: r.x, rz: r.z, ok: grounded || afloat });
    if (hist.length > WIN) hist.shift();
    if (hist.length < WIN || o.judge === false) continue;

    // ---- is the world fighting us?
    const a = hist[0], b = hist[WIN - 1];
    const allOk = hist.every((f) => f.ok);
    let kind: Snag['kind'] | null = null;
    if (allOk && Math.hypot(b.x - a.x, b.z - a.z) < 0.5) kind = 'stop';
    else if (allOk && b.s < a.s - 0.25) kind = 'slide';
    else {
      let sax = 0, saz = 0, srx = 0, srz = 0, ok = true;
      for (let i = WIN - TURN_WIN; i < WIN; i++) { const f = hist[i]; sax += f.ax; saz += f.az; srx += f.rx; srz += f.rz; ok &&= f.ok; }
      const la = Math.hypot(sax, saz), lr = Math.hypot(srx, srz);
      if (ok && la > 0.5 && lr > 0.2) {
        const cos = (sax * srx + saz * srz) / (la * lr);
        if (cos < Math.cos((30 * Math.PI) / 180)) kind = 'turn';
      }
    }
    // fallen off the line into something it does not mean you to fall into
    if (!kind && grounded) {
      const [lx, lz] = line.at(s);
      if (pos.y < standAt(w, lx, lz) - 2.5 && Math.hypot(pos.x - lx, pos.z - lz) < 3) kind = 'drop';
    }
    if (!kind) continue;
    if (s - lastSnag > 4) {
      snags.push({ kind, line: name, x: pos.x, y: pos.y, z: pos.z, cause: cause(w, pos.x, pos.y, pos.z, mx, mz) });
    }
    lastSnag = s;
    if (!skip) return { snags, arrived: false, seconds: t, skips, path };
    skips++;
    place(s + skip);
  }
  return { snags, arrived: false, seconds: t, skips, path };
}

let _capsule: RAPIER.Capsule | null = null;
/** Would the hero's capsule, feet at (x,y,z), overlap anything solid? */
export function blocked(w: SnagWorld, x: number, y: number, z: number): boolean {
  const ph = w.ph;
  _capsule ??= new RAPIER.Capsule(ph.capsuleHalf, ph.capsuleR);
  return ph.world.intersectionWithShape({ x, y: y + ph.capsuleHalf + ph.capsuleR + 0.05, z }, { x: 0, y: 0, z: 0, w: 1 }, _capsule, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, (0x0008 << 16) | 0x0001 | 0x0004) !== null;
}

const _ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 });
/** What a walker at (x,y,z) heading (dx,dz) has run into. */
export function cause(w: SnagWorld, x: number, y: number, z: number, dx: number, dz: number): string {
  const { H, ph } = w;
  // a prop: feel ahead at shin, knee, hip and chest, straight on and a little to each side
  for (const h of [0.2, 0.45, 0.8, 1.2]) for (const turn of [0, 0.5, -0.5]) {
    const c = Math.cos(turn), sn = Math.sin(turn);
    _ray.origin = { x, y: y + h, z };
    _ray.dir = { x: dx * c - dz * sn, y: 0, z: dx * sn + dz * c };
    const hit = ph.world.castRay(_ray, 0.9, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, (0x0008 << 16) | 0x0001 | 0x0004);
    if (!hit) continue;
    const what = w.label.get(hit.collider.handle) ?? '?';
    if (what === 'terrain' || what === 'cave rock') continue;
    return `${what} (hit ${h.toFixed(2)} m up)`;
  }
  // the land: the biggest rise in the next 1.5 m, and the steepest pitch along the way
  let rise = 0, pitch = 0, prev = H.h(x, z);
  for (let d = 0.25; d <= 1.5; d += 0.25) {
    const g = H.h(x + dx * d, z + dz * d);
    rise = Math.max(rise, g - y);
    pitch = Math.max(pitch, Math.atan2(g - prev, 0.25));
    prev = g;
  }
  const deg = (pitch * 180) / Math.PI;
  const wy = waterAt(H, x, z);
  const wet = wy - y > 0.98 ? `, afloat in ${(wy - y).toFixed(1)} m of water` : '';
  return `land: ${deg.toFixed(0)}° pitch, rises ${rise.toFixed(1)} m in 1.5 m${wet}`;
}

// ------------------------------------------------------------------ colliders on roads
/** Horizontal distance from (x,z) to a collider's footprint (<= 0 inside). */
export function foot(c: Collider, x: number, z: number): number {
  if (c.type === 'cyl') return Math.hypot(x - c.x, z - c.z) - c.r;
  if (c.type === 'box') {
    const dx = x - c.x, dz = z - c.z, co = Math.cos(c.ry), si = Math.sin(c.ry);
    const lx = dx * co - dz * si, lz = dx * si + dz * co;
    const ox = Math.abs(lx) - c.hx, oz = Math.abs(lz) - c.hz;
    return ox > 0 || oz > 0 ? Math.hypot(Math.max(ox, 0), Math.max(oz, 0)) : Math.max(ox, oz);
  }
  return segDist(x, z, c.ax, c.az, c.bx, c.bz)[0] - c.hw;
}
/** Top of a collider over (x,z) inside its footprint. */
export function top(c: Collider, x: number, z: number): number {
  if (c.type === 'cyl') return c.y + c.hh;
  if (c.type === 'box') return c.y + c.hy;
  const [, t] = segDist(x, z, c.ax, c.az, c.bx, c.bz);
  return c.ay + (c.by - c.ay) * t;
}
