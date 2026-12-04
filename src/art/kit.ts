// The building kit: cottages, walls, braziers, carts... everything hand-placed.
// Props are merged into a few big meshes per PropSet (stone, wood, leaf, glow).
import * as THREE from 'three';
import { mulberry32, type Rng } from '../core/math';
import { castShadow } from '../render/engine';
import { glow, toon } from '../render/toon';
import { Geo } from './geo';

/** A colour made lighter or darker by a factor (sRGB hex in and out). */
function shadeHex(c: number, k: number): number {
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return (f((c >> 16) & 255) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255);
}

export type Collider =
  | { type: 'box'; x: number; y: number; z: number; hx: number; hy: number; hz: number; ry: number }
  | { type: 'cyl'; x: number; y: number; z: number; r: number; hh: number }
  /** a walkable slab: its top face runs from A to B along the centre line, `hw` to each side, `thick` deep */
  | { type: 'ramp'; ax: number; ay: number; az: number; bx: number; by: number; bz: number; hw: number; thick: number };

export interface Spot { x: number; y: number; z: number; ry: number; }

let _mats: { stone: THREE.Material; wood: THREE.Material; leaf: THREE.Material; glow: THREE.Material } | null = null;
let _bare: THREE.Material | null = null;
function mats() {
  if (!_mats) {
    _mats = {
      stone: toon({ vertexColors: true, moss: 0.75, mossColor: 0x5a8a3c, mottle: 0.45, cracks: true, course: true }),
      wood: toon({ vertexColors: true, mottle: 0.3, grain: true }),
      leaf: toon({ vertexColors: true, wind: 0.12, rim: 0.15, dabs: true }),
      glow: glow(0xffffff, 2.4, { vertexColors: true }),
    };
  }
  return _mats;
}

export class PropSet {
  readonly stone = new Geo();
  readonly wood = new Geo();
  readonly leaf = new Geo();
  readonly glowG = new Geo();
  /** Painted as leaf is, but casts no shadow: for what hangs in the air (a ring over a tarn would lay a dark ring on it). */
  readonly air = new Geo();
  readonly colliders: Collider[] = [];
  readonly spots = new Map<string, Spot>();
  private m = new THREE.Matrix4();
  private yaw = 0;
  private stack: { m: THREE.Matrix4; yaw: number }[] = [];
  private geos = [this.stone, this.wood, this.leaf, this.glowG, this.air];

  /** Run `fn` with everything placed at (x,y,z), turned by ry, scaled by s. */
  at(x: number, y: number, z: number, ry: number, s: number, fn: () => void): void {
    this.stack.push({ m: this.m.clone(), yaw: this.yaw });
    for (const g of this.geos) g.push().move(x, y, z).rot(0, ry, 0).scale(s);
    this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(_up, ry), new THREE.Vector3(s, s, s)));
    this.yaw += ry;
    fn();
    for (const g of this.geos) g.pop();
    const top = this.stack.pop()!;
    this.m = top.m; this.yaw = top.yaw;
  }

  private world(x: number, y: number, z: number): THREE.Vector3 { return new THREE.Vector3(x, y, z).applyMatrix4(this.m); }
  private scaleNow(): number { return Math.hypot(this.m.elements[0], this.m.elements[1], this.m.elements[2]); }

  box(x: number, y: number, z: number, hx: number, hy: number, hz: number, ry = 0): void {
    const p = this.world(x, y, z), s = this.scaleNow();
    this.colliders.push({ type: 'box', x: p.x, y: p.y, z: p.z, hx: hx * s, hy: hy * s, hz: hz * s, ry: this.yaw + ry });
  }
  cyl(x: number, y: number, z: number, r: number, hh: number): void {
    const p = this.world(x, y, z), s = this.scaleNow();
    this.colliders.push({ type: 'cyl', x: p.x, y: p.y, z: p.z, r: r * s, hh: hh * s });
  }
  /** A sloping (or level) walkway collider from A to B: stairs, ramps, gangplanks, bridges. */
  ramp(ax: number, ay: number, az: number, bx: number, by: number, bz: number, hw: number, thick = 0.3): void {
    const a = this.world(ax, ay, az), b = this.world(bx, by, bz), s = this.scaleNow();
    this.colliders.push({ type: 'ramp', ax: a.x, ay: a.y, az: a.z, bx: b.x, by: b.y, bz: b.z, hw: hw * s, thick: thick * s });
  }
  spot(name: string, x: number, y: number, z: number, ry = 0): void {
    const p = this.world(x, y, z);
    this.spots.set(name, { x: p.x, y: p.y, z: p.z, ry: this.yaw + ry });
  }

  /** `bare`: stone with no moss on it (under the hills, indoors). */
  /** `cell` > 0 cuts the set into square tiles that many metres wide, so only the tiles in view are drawn. */
  build(name: string, bare = false, cell = 0): THREE.Group {
    const g = new THREE.Group();
    g.name = name;
    const m = bare ? { ...mats(), stone: (_bare ??= toon({ vertexColors: true, mottle: 0.45, cracks: true })) } : mats();
    const add = (geo: Geo, mat: THREE.Material, shadow: boolean) => {
      if (!geo.vertexCount) return;
      const bo = { grain: geo === this.wood, course: geo === this.stone };
      for (const part of cell > 0 ? splitByCell(geo.build(bo), cell) : [geo.build(bo)]) {
        const mesh = new THREE.Mesh(part, mat);
        mesh.matrixAutoUpdate = false;
        if (shadow) castShadow(mesh);
        g.add(mesh);
      }
    };
    add(this.stone, m.stone, true);
    add(this.wood, m.wood, true);
    add(this.leaf, m.leaf, true);
    add(this.glowG, m.glow, false);
    add(this.air, m.leaf, false);
    return g;
  }
}
const _up = new THREE.Vector3(0, 1, 0);

/** Cut a merged geometry into one geometry per `cell`-metre tile (by triangle centre), keeping every attribute. */
export function splitByCell(geo: THREE.BufferGeometry, cell: number): THREE.BufferGeometry[] {
  const pos = geo.getAttribute('position') as THREE.BufferAttribute, idx = geo.index;
  const tris = (idx ? idx.count : pos.count) / 3;
  const buckets = new Map<number, number[]>();
  for (let t = 0; t < tris; t++) {
    const a = idx ? idx.getX(t * 3) : t * 3, b = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, c = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    const cx = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3, cz = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
    const key = (Math.floor(cx / cell) + 2048) * 4096 + Math.floor(cz / cell) + 2048;
    let list = buckets.get(key);
    if (!list) buckets.set(key, (list = []));
    list.push(a, b, c);
  }
  if (buckets.size <= 1) { geo.computeBoundingSphere(); return [geo]; }
  const names = Object.keys(geo.attributes), out: THREE.BufferGeometry[] = [];
  for (const list of buckets.values()) {
    const remap = new Map<number, number>(), order: number[] = [], index = new Uint32Array(list.length);
    for (let i = 0; i < list.length; i++) {
      let v = remap.get(list[i]);
      if (v === undefined) { v = order.length; remap.set(list[i], v); order.push(list[i]); }
      index[i] = v;
    }
    const part = new THREE.BufferGeometry();
    for (const name of names) {
      const src = geo.getAttribute(name) as THREE.BufferAttribute, n = src.itemSize, from = src.array as unknown as ArrayLike<number>;
      const to = new (src.array.constructor as new (len: number) => THREE.TypedArray)(order.length * n);
      for (let i = 0; i < order.length; i++) for (let k = 0; k < n; k++) to[i * n + k] = from[order[i] * n + k];
      part.setAttribute(name, new THREE.BufferAttribute(to, n, src.normalized));
    }
    part.setIndex(order.length > 65535 ? new THREE.BufferAttribute(index, 1) : new THREE.BufferAttribute(new Uint16Array(index), 1));
    part.computeBoundingSphere();
    part.computeBoundingBox();
    out.push(part);
  }
  geo.dispose();
  return out;
}

// palette
export const C = {
  stone: 0x8f8d80, stoneDark: 0x6e6f68, stoneLight: 0xb0ab98, slate: 0x5d6570,
  plaster: 0xeadfc6, plasterWarm: 0xf0d9b0, plasterShade: 0xcdbf9f,
  timber: 0x4f3826, timberLight: 0x7a5a3c, plank: 0x93704a, plankLight: 0xb08b5e,
  turf: 0x4f9038, turfLight: 0x93c552, thatch: 0xc9a85a,
  // a roof is old thatch gone to moss: deep moss at the eaves, weathered straw at the ridge, so it never reads as
  // one more piece of the hill behind it
  roofMoss: 0x3f8058, roofStraw: 0xd2b76a,
  iron: 0x4d515e, brass: 0xd0a444, rope: 0xb99a66, cloth: 0xc9493a, clothBlue: 0x3f6fae, clothGold: 0xe2b23c, clothGreen: 0x4d8a4a,
  glowWarm: 0xffc66e, glowHot: 0xffe6a8, coal: 0x2a2523,
};

// ---------------------------------------------------------------- roofs
/** Half-ellipse turf roof, ridge along X. Returns geometry centred on the ridge line's midpoint at eave height. */
function archRoof(len: number, half: number, rise: number, seg = 9, droop = 0.25, inside = false): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [];
  const a0 = -droop, a1 = Math.PI + droop;
  for (let e = 0; e < 2; e++) {
    const x = (e ? 1 : -1) * len / 2;
    for (let i = 0; i <= seg; i++) {
      const a = a0 + ((a1 - a0) * i) / seg;
      pos.push(x, Math.sin(a) * rise, Math.cos(a) * half);
    }
  }
  const n = seg + 1;
  // wound to face the sky, or the room below
  for (let i = 0; i < seg; i++) { if (inside) idx.push(i, i + 1, n + i, i + 1, n + i + 1, n + i); else idx.push(i, n + i, i + 1, i + 1, n + i, n + i + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** Flat half-ellipse (a gable end) in the YZ plane facing +X. */
function gableFan(half: number, rise: number, seg = 9): THREE.BufferGeometry {
  const pos: number[] = [0, 0, 0], idx: number[] = [];
  for (let i = 0; i <= seg; i++) { const a = (Math.PI * i) / seg; pos.push(0, Math.sin(a) * rise, Math.cos(a) * half); }
  for (let i = 1; i <= seg; i++) idx.push(0, i, i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export interface CottageOpts {
  w?: number; d?: number; h?: number; rise?: number;
  wall?: number; doorColor?: number; shutter?: number;
  chimney?: boolean; seed?: number; windows?: number; doorX?: number; name?: string;
  /** Leave the front open (stable, stall). */
  open?: boolean;
}

/** A turf-roofed cottage. Front (door) faces +Z. Origin on the ground at the centre. */
export function cottage(ps: PropSet, o: CottageOpts = {}): void {
  const w = o.w ?? 6, d = o.d ?? 4.6, h = o.h ?? 2.4, rise = o.rise ?? 2.0;
  const r = mulberry32(o.seed ?? 1);
  const base = 0.45;
  const wall = o.wall ?? C.plaster;
  const S = ps.stone, W = ps.wood, L = ps.leaf, Gl = ps.glowG;
  // footing of rough stones
  S.box(w + 0.45, base + 0.2, d + 0.45, [0, base / 2 - 0.1, 0], { color: C.stoneDark, colorTop: C.stone, lumpy: 0.06, seed: o.seed });
  for (let i = 0; i < 10; i++) {
    const side = i % 2 ? 1 : -1, along = (r() - 0.5) * w;
    S.ico(0.22 + r() * 0.16, 0, [along, 0.12, side * (d / 2 + 0.28), r(), r(), r(), 1, 0.7, 1], { color: C.stone, flat: true, lumpy: 0.05, seed: i });
  }
  // walls
  if (!o.open) W.box(w, h, d, [0, base + h / 2, 0], { color: C.plasterShade, colorTop: wall, plain: true, speckle: 0.03 });
  else {
    W.box(w, h, 0.25, [0, base + h / 2, -d / 2 + 0.12], { color: C.plasterShade, colorTop: wall, plain: true });
    W.box(0.25, h, d, [-w / 2 + 0.12, base + h / 2, 0], { color: C.plasterShade, colorTop: wall, plain: true });
    W.box(0.25, h, d, [w / 2 - 0.12, base + h / 2, 0], { color: C.plasterShade, colorTop: wall, plain: true });
  }
  // timber frame
  const post = (x: number, z: number) => W.box(0.24, h + 0.1, 0.24, [x, base + h / 2, z], { color: C.timber });
  post(-w / 2, d / 2); post(w / 2, d / 2); post(-w / 2, -d / 2); post(w / 2, -d / 2);
  W.box(w + 0.3, 0.22, 0.26, [0, base + h, d / 2], { color: C.timber });
  W.box(w + 0.3, 0.22, 0.26, [0, base + h, -d / 2], { color: C.timber });
  W.box(0.26, 0.22, d + 0.3, [w / 2, base + h, 0], { color: C.timber });
  W.box(0.26, 0.22, d + 0.3, [-w / 2, base + h, 0], { color: C.timber });
  if (!o.open) {
    W.box(w, 0.14, 0.1, [0, base + h * 0.52, d / 2 + 0.02], { color: C.timber });
    W.box(0.14, h * 0.75, 0.1, [w * 0.28, base + h * 0.6, d / 2 + 0.02, 0, 0, 0.5], { color: C.timber });
    W.box(0.14, h * 0.75, 0.1, [-w * 0.34, base + h * 0.6, d / 2 + 0.02, 0, 0, -0.5], { color: C.timber });
  }
  // the end walls are framed like the front: corner posts, a rail at shoulder height and a pair of braces under it,
  // with a small shuttered loft hatch in the gable, so a cottage seen end-on is not a blank slab of plaster
  if (!o.open) for (const sx of [-1, 1]) {
    const ex = sx * (w / 2 + 0.03);
    for (const sz of [-1, 1]) {
      W.box(0.1, h, 0.16, [ex, base + h / 2, sz * (d / 2 - 0.1)], { color: C.timber });
      W.box(0.09, h * 0.62, 0.11, [ex, base + h * 0.3, sz * d * 0.24, sz * 0.62, 0, 0], { color: C.timber });
    }
    W.box(0.1, 0.13, d - 0.1, [ex, base + h * 0.6, 0], { color: C.timber });
    W.box(0.1, 0.13, d - 0.1, [ex, base + 0.08, 0], { color: C.timber });
    W.box(0.06, 0.5, 0.46, [ex + sx * 0.02, base + h + rise * 0.2, 0], { color: o.shutter ?? C.clothGreen, flat: true });
    W.box(0.08, 0.07, 0.6, [ex + sx * 0.03, base + h + rise * 0.2 - 0.29, 0], { color: C.timber });
  }
  // gable ends
  const gz = d / 2 + 0.1;
  for (const sx of [-1, 1]) {
    W.add(gableFan(gz, rise * 0.92), { color: wall, colorTop: C.plasterWarm, plain: true }, new THREE.Matrix4().compose(new THREE.Vector3(sx * (w / 2 - 0.02), base + h, 0), new THREE.Quaternion().setFromAxisAngle(_up, sx > 0 ? 0 : Math.PI), new THREE.Vector3(1, 1, 1)));
    W.box(0.1, rise * 0.85, 0.16, [sx * (w / 2 + 0.03), base + h + rise * 0.42, 0], { color: C.timber });
    W.box(0.1, 0.14, gz * 1.5, [sx * (w / 2 + 0.03), base + h + rise * 0.4, 0], { color: C.timber });
  }
  // the turf roof, thick, with a plank fascia
  const half = d / 2 + 0.75, len = w + 1.1;
  L.add(archRoof(len, half, rise + 0.35), { color: C.roofMoss, colorTop: C.roofStraw, lumpy: 0.09, speckle: 0.08, seed: o.seed }, new THREE.Matrix4().makeTranslation(0, base + h - 0.05, 0));
  // the underside: dark boards, for anyone standing in a doorway looking up
  W.add(archRoof(len - 0.06, half - 0.05, rise + 0.3, 9, 0.25, true), { color: C.timber, colorTop: C.plank }, new THREE.Matrix4().makeTranslation(0, base + h - 0.07, 0));
  for (const sx of [-1, 1]) {
    W.add(gableFan(half, rise + 0.35), { color: 0x5b4028, colorTop: 0x7c5a3a }, new THREE.Matrix4().compose(new THREE.Vector3(sx * (len / 2), base + h - 0.05, 0), new THREE.Quaternion().setFromAxisAngle(_up, sx > 0 ? 0 : Math.PI), new THREE.Vector3(1, 1, 1)));
    W.add(gableFan(half - 0.3, rise + 0.02), { color: wall, colorTop: C.plasterWarm, plain: true }, new THREE.Matrix4().compose(new THREE.Vector3(sx * (len / 2 + 0.02), base + h - 0.02, 0), new THREE.Quaternion().setFromAxisAngle(_up, sx > 0 ? 0 : Math.PI), new THREE.Vector3(1, 1, 1)));
  }
  // the turf is laid in sods: darker and lighter patches hugging the curve, so a sunlit roof is never one flat green
  const sods = Math.round(len * 2.6);
  for (let i = 0; i < sods; i++) {
    const x0 = (r() - 0.5) * len * 0.88, a0 = 0.3 + r() * (Math.PI - 0.6);
    const dark = i % 3 !== 0;
    // moss gathers: the dark sods draw together into mats low on the roof, two or three to a side, and the straw
    // keeps the crown, so the roof reads as a few big shapes and not as a scatter of spots
    const mat = Math.round(x0 / 1.9) * 1.9;
    const x = dark ? mat + (x0 - mat) * 0.55 : x0;
    const a = dark ? (a0 < Math.PI / 2 ? 0.26 + (a0 - 0.3) * 0.5 : Math.PI - 0.26 - (Math.PI - 0.3 - a0) * 0.5) : Math.PI / 2 + (a0 - Math.PI / 2) * 0.62;
    const rr = rise + 0.35, y = base + h - 0.05 + Math.sin(a) * rr, z = Math.cos(a) * half;
    const rx = Math.atan2(Math.cos(a) / half, Math.sin(a) / rr);
    const k = dark ? 1.3 : 0.9;
    L.ico(1, 1, [x, y - 0.02, z, rx, 0, 0, (0.5 + r() * 0.65) * k, 0.06, (0.34 + r() * 0.38) * k], { color: dark ? 0x35704e : 0xb39a52, colorTop: dark ? 0x4f9160 : 0xdcc47c, lumpy: 0.12, seed: (o.seed ?? 1) + i });
  }
  // the thatch under the turf hangs out past the eave in a ragged straw fringe, front and back
  for (const sz of [-1, 1]) {
    const n = Math.round(len * 3.4), ea = -0.2, rr = rise + 0.35;
    const ey = base + h - 0.05 + Math.sin(ea) * rr, ez = Math.cos(ea) * half;
    for (let i = 0; i < n; i++) {
      const q = Math.sin((i + 1) * 12.9898 + (o.seed ?? 1) * 7.233 + sz * 3.1) * 43758.5453, f = q - Math.floor(q);
      if (f < 0.16) continue;
      const x = -len / 2 + 0.12 + ((i + f * 0.6) / n) * (len - 0.24);
      L.cone(0.1 + f * 0.05, 0.2 + f * 0.34, 4, [x, ey + 0.08, sz * (ez - 0.03), sz * (Math.PI - 0.42 - f * 0.3), 0, (f - 0.5) * 0.3], { color: 0xdcc47c, colorTop: f > 0.6 ? 0xa88e4c : 0xc4aa5e, flat: true });
    }
  }
  // a stroke of weathered straw along the crown, broken in a place or two, and tufts of bright moss low on the eave:
  // in shade the mats alone read as dark plates, and the roof needs its lightest and its greenest notes to hold a shape
  {
    const rr = rise + 0.35, n = Math.round(len * 1.5), m = Math.round(len * 1.1);
    for (let i = 0; i < n; i++) {
      const q = Math.sin((i + 1) * 78.233 + (o.seed ?? 1) * 3.71) * 43758.5453, f = q - Math.floor(q);
      if (f < 0.14) continue;
      const x = -len / 2 + 0.5 + (i / (n - 1)) * (len - 1.0), a = Math.PI / 2 + (f - 0.5) * 0.18;
      L.ico(1, 1, [x, base + h - 0.04 + Math.sin(a) * rr, Math.cos(a) * half, 0, 0, 0, 0.42 + f * 0.2, 0.07, 0.2 + f * 0.12], { color: 0xcdb568, colorTop: 0xf0dc98, lumpy: 0.1, seed: (o.seed ?? 1) + 400 + i });
    }
    for (const sz of [-1, 1]) for (let i = 0; i < m; i++) {
      const q = Math.sin((i + 1) * 39.346 + (o.seed ?? 1) * 5.13 + sz * 1.7) * 43758.5453, f = q - Math.floor(q);
      if (f < 0.35) continue;
      const x = -len / 2 + 0.4 + f * 0.5 + (i / m) * (len - 0.9), a0 = 0.1 + f * 0.14, a = sz > 0 ? a0 : Math.PI - a0;
      L.ico(1, 1, [x, base + h - 0.04 + Math.sin(a) * rr, Math.cos(a) * half * 1.01, Math.atan2(Math.cos(a) / half, Math.sin(a) / rr), 0, 0, 0.3 + f * 0.3, 0.07, 0.2 + f * 0.16], { color: 0x5f9a44, colorTop: 0x9fd060, lumpy: 0.14, seed: (o.seed ?? 1) + 600 + i });
    }
  }
  // long grass and flowers along the ridge
  for (let i = 0; i < 16; i++) {
    const x = (r() - 0.5) * len * 0.92, a = Math.PI / 2 + (r() - 0.5) * 1.5;
    const y = base + h + Math.sin(a) * (rise + 0.3), z = Math.cos(a) * half;
    L.cone(0.16, 0.42 + r() * 0.3, 4, [x, y - 0.05, z, (r() - 0.5) * 0.5, r() * 6, 0], { color: C.turf, colorTop: 0xb6d660, sway: [0, 0.9] });
    if (i % 3 === 0) L.ico(0.07, 0, [x + 0.15, y + 0.28, z + 0.05], { color: [0xffffff, 0xffd93b, 0xf58fc0][i % 3 === 0 ? Math.floor(r() * 3) : 0], sway: [0.6, 0.6] });
  }
  // door
  const dx = o.doorX ?? -w * 0.12;
  if (!o.open) {
    const dc = o.doorColor ?? 0x7d4a2a;
    W.box(1.0, 1.55, 0.14, [dx, base + 0.78, d / 2 + 0.05], { color: dc, colorTop: dc });
    W.cyl(0.5, 0.5, 0.14, 10, [dx, base + 1.55, d / 2 - 0.02, Math.PI / 2, 0, 0], { color: dc, flat: true });
    W.box(1.24, 0.12, 0.2, [dx, base + 0.02, d / 2 + 0.12], { color: C.timber });
    for (const s of [-1, 1]) W.box(0.12, 1.6, 0.2, [dx + s * 0.58, base + 0.8, d / 2 + 0.06], { color: C.timber });
    W.box(0.08, 1.4, 0.03, [dx - 0.25, base + 0.8, d / 2 + 0.13], { color: 0x5e351c });
    W.box(0.08, 1.4, 0.03, [dx + 0.25, base + 0.8, d / 2 + 0.13], { color: 0x5e351c });
    W.ico(0.06, 0, [dx + 0.32, base + 0.85, d / 2 + 0.16], { color: C.brass });
    // the door stands a finger ajar: a slender warm edge down its jamb and a slip of light on the step, so by night
    // the lit panes have a doorway beside them
    Gl.box(0.04, 1.5, 0.03, [dx + 0.5, base + 0.8, d / 2 + 0.125], { color: C.glowWarm, colorTop: C.glowHot });
    Gl.box(0.3, 0.012, 0.5, [dx + 0.42, 0.166, d / 2 + 0.5, 0, 0.25, 0], { color: C.glowWarm });
    S.box(1.5, 0.16, 0.8, [dx, 0.08, d / 2 + 0.55], { color: C.stoneLight, lumpy: 0.03 });
    ps.spot(`door:${o.name ?? o.seed}`, dx, 0, d / 2 + 1.4, 0);
    // windows, lit from inside
    const nw = o.windows ?? 2;
    const shut = o.shutter ?? C.clothGreen;
    const win = (x: number, z: number, ry: number) => {
      const mtx = new THREE.Matrix4().compose(new THREE.Vector3(x, base + 1.45, z), new THREE.Quaternion().setFromAxisAngle(_up, ry), new THREE.Vector3(1, 1, 1));
      Gl.add(new THREE.PlaneGeometry(0.74, 0.74), { color: C.glowWarm, colorTop: C.glowHot }, mtx);
      const fr = (fx: number, fy: number, fw: number, fh: number, col: number, fz = 0.03) => W.add(new THREE.BoxGeometry(fw, fh, 0.08), { color: col, flat: true }, mtx.clone().multiply(new THREE.Matrix4().makeTranslation(fx, fy, fz)));
      fr(0, 0.41, 0.9, 0.1, C.timber); fr(0, -0.41, 0.98, 0.12, C.timber); fr(-0.41, 0, 0.1, 0.8, C.timber); fr(0.41, 0, 0.1, 0.8, C.timber);
      fr(0, 0, 0.05, 0.74, C.timber, 0.02); fr(0, 0, 0.74, 0.05, C.timber, 0.02);
      fr(-0.66, 0, 0.36, 0.86, shut, 0.01); fr(0.66, 0, 0.36, 0.86, shut, 0.01);
      // window box
      fr(0, -0.58, 0.9, 0.2, C.plank, 0.14);
      for (let i = 0; i < 5; i++) {
        const p = new THREE.Vector3(-0.36 + i * 0.18, -0.4 + r() * 0.08, 0.16).applyMatrix4(mtx);
        L.ico(0.09, 0, [p.x, p.y, p.z], { color: [0xf2452e, 0xffd93b, 0xf58fc0, 0xffffff][Math.floor(r() * 4)], sway: [0.3, 0.3] });
      }
    };
    if (nw >= 1) win(dx + w * 0.38, d / 2 + 0.04, 0);
    if (nw >= 2) win(dx - w * 0.3 < -w / 2 + 0.9 ? w * 0.36 : dx - w * 0.3, d / 2 + 0.04, 0);
    if (nw >= 3) win(w * 0.1, -d / 2 - 0.04, Math.PI);
    ps.box(0, base + h / 2, 0, w / 2 + 0.15, h / 2 + base, d / 2 + 0.15);
  } else {
    ps.box(0, base + h / 2, -d / 2 + 0.12, w / 2, h / 2 + base, 0.2);
    ps.box(-w / 2 + 0.12, base + h / 2, 0, 0.2, h / 2 + base, d / 2);
    ps.box(w / 2 - 0.12, base + h / 2, 0, 0.2, h / 2 + base, d / 2);
  }
  // chimney
  if (o.chimney ?? true) {
    const cx = w / 2 - 0.9, cz = -d * 0.18, ch = h + rise + 1.3;
    S.box(0.95, ch, 0.95, [cx, ch / 2, cz], { color: C.stoneDark, colorTop: C.stoneLight, lumpy: 0.07, seed: 3 });
    S.box(1.15, 0.2, 1.15, [cx, ch, cz], { color: C.stone, lumpy: 0.04 });
    W.cyl(0.2, 0.26, 0.5, 7, [cx, ch + 0.1, cz], { color: 0xb5633c });
    ps.spot(`smoke:${o.name ?? o.seed}`, cx, ch + 0.7, cz);
  }
}

// ---------------------------------------------------------------- stone
/** Dry-stone wall from a to b (local coords), following `ground(x,z)` (world coords are resolved by the caller's `at`). */
export function stoneWall(ps: PropSet, ax: number, az: number, bx: number, bz: number, ground: (x: number, z: number) => number, r: Rng, height = 1.15, collide = true): void {
  const len = Math.hypot(bx - ax, bz - az);
  const n = Math.max(1, Math.round(len / 1.5));
  const ry = -Math.atan2(bz - az, bx - ax);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
    const y = ground(x, z);
    const hh = height * (0.85 + r() * 0.3);
    ps.stone.box(len / n + 0.12, hh, 0.62 + r() * 0.14, [x, y + hh / 2 - 0.12, z, 0, ry + (r() - 0.5) * 0.08, (r() - 0.5) * 0.04], { color: C.stoneDark, colorTop: r() > 0.5 ? C.stone : C.stoneLight, lumpy: 0.09, seed: i * 7 + Math.floor(ax * 3), speckle: 0.06 });
    // cope stones on edge along the top
    for (let k = 0; k < 2; k++) {
      const tt = (i + 0.25 + k * 0.5) / n;
      const cx = ax + (bx - ax) * tt, cz = az + (bz - az) * tt;
      ps.stone.box(0.34, 0.34 + r() * 0.12, 0.66, [cx, y + hh + 0.02, cz, 0, ry + (r() - 0.5) * 0.3, 0.2 + (r() - 0.5) * 0.3], { color: C.stone, colorTop: C.stoneLight, lumpy: 0.05, seed: i + k });
    }
  }
  if (collide) {
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    ps.box(mx, ground(mx, mz) + height / 2, mz, len / 2, height / 2 + 0.5, 0.4, ry);
  }
}

/** A standing stone, leaning a little. */
export function menhir(ps: PropSet, h: number, seed: number, lean = 0.1): void {
  const r = mulberry32(seed);
  const w = h * (0.26 + r() * 0.1);
  ps.stone.cyl(w * 0.62, w, h, 6, [0, -0.3, 0, (r() - 0.5) * lean * 2, r() * 6, (r() - 0.5) * lean * 2, 1, 1, 0.62], { color: C.stoneDark, colorTop: C.stoneLight, lumpy: h * 0.035, flat: true, seed, speckle: 0.05, megalith: true });
  ps.cyl(0, h / 2, 0, w * 0.8, h / 2);
}

/** A brazier on a stone plinth. The fire sits at the `fire:<id>` spot. */
export function brazier(ps: PropSet, id: string, scale = 1): void {
  ps.at(0, 0, 0, 0, scale, () => {
    const S = ps.stone, W = ps.wood;
    S.cyl(0.62, 0.78, 0.3, 7, [0, -0.05, 0], { color: C.stoneDark, colorTop: C.stone, lumpy: 0.04, flat: true });
    S.cyl(0.42, 0.52, 0.34, 7, [0, 0.25, 0, 0, 0.4, 0], { color: C.stone, colorTop: C.stoneLight, lumpy: 0.03, flat: true });
    for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.283 + 0.5; W.limb(Math.cos(a) * 0.3, 0.55, Math.sin(a) * 0.3, Math.cos(a) * 0.42, 1.05, Math.sin(a) * 0.42, 0.045, 0.035, 4, { color: C.iron }); }
    // the bowl is blue-black iron, not a hole in the page: seen from below it still has a form
    W.lathe([[0.0, 0.98], [0.3, 1.0], [0.5, 1.12], [0.58, 1.3], [0.55, 1.33], [0.44, 1.18], [0.0, 1.12]], 9, [0, 0, 0], { color: 0x6a6f80, colorTop: 0x969bab, flat: true });
    W.cyl(0.4, 0.4, 0.06, 8, [0, 1.17, 0], { color: C.coal });
    for (let i = 0; i < 5; i++) { const a = i * 1.3; W.limb(Math.cos(a) * 0.3, 1.2, Math.sin(a) * 0.3, -Math.cos(a) * 0.2, 1.3, -Math.sin(a) * 0.25, 0.05, 0.05, 4, { color: 0x4a3423 }); }
    ps.cyl(0, 0.6, 0, 0.55, 0.7);
    ps.spot(`fire:${id}`, 0, 1.3, 0);
  });
}

/** A lantern on a crooked post. Glows always (it is only a little light). */
export function lanternPost(ps: PropSet, h = 2.6, seed = 1): void {
  const W = ps.wood;
  W.limb(0, -0.2, 0, 0.06, h, 0.02, 0.09, 0.07, 5, { color: C.timber, colorTop: C.timberLight });
  W.limb(0.06, h - 0.1, 0.02, 0.62, h + 0.12, 0.02, 0.05, 0.04, 4, { color: C.timber });
  W.limb(0.6, h + 0.1, 0.02, 0.6, h - 0.2, 0.02, 0.012, 0.012, 3, { color: C.iron });
  W.cone(0.17, 0.14, 6, [0.6, h - 0.24, 0.02], { color: C.iron });
  ps.glowG.cyl(0.1, 0.12, 0.26, 6, [0.6, h - 0.5, 0.02], { color: C.glowHot, colorTop: C.glowWarm });
  W.cyl(0.14, 0.14, 0.04, 6, [0.6, h - 0.54, 0.02], { color: C.iron });
  ps.cyl(0, h / 2, 0, 0.14, h / 2);
  ps.spot(`lamp:${seed}`, 0.6, h - 0.4, 0.02);
}

// ---------------------------------------------------------------- wood
export function barrel(ps: PropSet, x: number, z: number, y = 0, s = 1): void {
  const W = ps.wood;
  W.lathe([[0.0, 0], [0.3, 0], [0.37, 0.25], [0.39, 0.45], [0.37, 0.65], [0.3, 0.9], [0.0, 0.9]], 9, [x, y, z, 0, 0, 0, s], { color: C.plank, colorTop: C.plankLight, flat: true });
  W.cyl(0.385 * s, 0.385 * s, 0.05 * s, 9, [x, y + 0.2 * s, z], { color: C.iron });
  W.cyl(0.385 * s, 0.385 * s, 0.05 * s, 9, [x, y + 0.66 * s, z], { color: C.iron });
  ps.cyl(x, y + 0.45 * s, z, 0.38 * s, 0.45 * s);
}
export function crate(ps: PropSet, x: number, z: number, y = 0, s = 0.7, ry = 0): void {
  const W = ps.wood;
  W.box(s, s, s, [x, y + s / 2, z, 0, ry, 0], { color: C.plank, colorTop: C.plankLight });
  for (const e of [-1, 1]) {
    W.box(s * 1.04, s * 0.12, s * 1.04, [x, y + s / 2 + e * s * 0.42, z, 0, ry, 0], { color: C.timberLight });
  }
  ps.box(x, y + s / 2, z, s / 2, s / 2, s / 2, ry);
}
export function fence(ps: PropSet, ax: number, az: number, bx: number, bz: number, ground: (x: number, z: number) => number, collide = true): void {
  const W = ps.wood;
  const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 2));
  let px = ax, pz = az, py = ground(ax, az);
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = ground(x, z);
    W.limb(x, y - 0.2, z, x + 0.03, y + 1.05, z, 0.07, 0.06, 5, { color: C.timber, colorTop: C.timberLight });
    if (i > 0) {
      W.limb(px, py + 0.85, pz, x, y + 0.9, z, 0.045, 0.045, 4, { color: C.timberLight });
      W.limb(px, py + 0.45, pz, x, y + 0.5, z, 0.045, 0.045, 4, { color: C.plank });
    }
    px = x; pz = z; py = y;
  }
  if (collide) { const mx = (ax + bx) / 2, mz = (az + bz) / 2; ps.box(mx, ground(mx, mz) + 0.5, mz, len / 2, 0.7, 0.12, -Math.atan2(bz - az, bx - ax)); }
}
export function bench(ps: PropSet): void {
  const W = ps.wood;
  W.box(1.6, 0.1, 0.42, [0, 0.46, 0], { color: C.plankLight });
  W.box(1.6, 0.36, 0.08, [0, 0.82, -0.2, -0.12, 0, 0], { color: C.plank });
  for (const s of [-1, 1]) { W.box(0.1, 0.46, 0.4, [s * 0.68, 0.23, 0], { color: C.timber }); W.box(0.08, 0.5, 0.08, [s * 0.68, 0.72, -0.2, -0.12, 0, 0], { color: C.timber }); }
  ps.box(0, 0.3, 0, 0.8, 0.3, 0.25);
}
export function signPost(ps: PropSet, color = C.plankLight, h = 2.3): void {
  const W = ps.wood;
  W.limb(0, -0.2, 0, 0.02, h, 0, 0.08, 0.06, 5, { color: C.timber });
  W.box(1.15, 0.5, 0.07, [0.1, h - 0.45, 0.06, 0, 0, -0.04], { color, colorTop: color });
  W.box(1.25, 0.07, 0.09, [0.1, h - 0.18, 0.06, 0, 0, -0.04], { color: C.timber });
  ps.cyl(0, h / 2, 0, 0.12, h / 2);
}
export function hayBale(ps: PropSet, x: number, z: number, y = 0, ry = 0): void {
  ps.wood.cyl(0.55, 0.55, 0.9, 10, [x, y + 0.55, z, 0, ry, Math.PI / 2], { color: 0xcaa64e, colorTop: 0xe6c768, flat: true });
  ps.box(x, y + 0.5, z, 0.55, 0.55, 0.55, ry);
}
export function woodPile(ps: PropSet): void {
  const W = ps.wood;
  let k = 0;
  for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++) {
    W.cyl(0.14, 0.14, 1.0, 6, [(i - (3 - row) / 2) * 0.3, 0.14 + row * 0.25, -0.5, Math.PI / 2, 0, 0], { color: k++ % 2 ? 0x7a5a3c : 0x8d6b47, flat: true });
  }
  ps.box(0, 0.4, 0, 0.7, 0.4, 0.55);
}

/** The pedlar's painted cart. */
export function pedlarCart(ps: PropSet): void {
  const W = ps.wood, L = ps.leaf;
  W.box(3.0, 0.18, 1.7, [0, 0.95, 0], { color: C.timberLight });
  W.box(3.0, 1.2, 0.1, [0, 1.6, -0.82], { color: C.cloth, colorTop: 0xe0604a });
  for (const s of [-1, 1]) W.box(0.1, 1.2, 1.7, [s * 1.47, 1.6, 0], { color: C.clothBlue, colorTop: 0x5a8fd0 });
  // barrel roof in stripes
  for (let i = 0; i < 6; i++) {
    W.add(archRoof(0.52, 0.98, 0.72, 7, 0.1), { color: i % 2 ? C.clothGold : C.cloth }, new THREE.Matrix4().makeTranslation(-1.3 + i * 0.52, 2.2, 0));
  }
  // spoked wheels you can see through: a worn pale felloe, eight spokes, a brass-capped hub, an axle under the bed
  for (const e of [-1, 1]) W.limb(e * 0.95, 0.52, -1.0, e * 0.95, 0.52, 1.0, 0.05, 0.05, 5, { color: C.timber });
  for (const s of [-1, 1]) for (const e of [-1, 1]) {
    const cx = e * 0.95, cz = s * 1.0;
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      W.box(0.29, 0.085, 0.1, [cx + Math.cos(a) * 0.5, 0.52 + Math.sin(a) * 0.5, cz, 0, 0, a + Math.PI / 2], { color: k % 3 ? 0xb89a68 : 0xcdb283 });
    }
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.2;
      W.limb(cx, 0.52, cz, cx + Math.cos(a) * 0.48, 0.52 + Math.sin(a) * 0.48, cz, 0.028, 0.022, 4, { color: C.timberLight });
    }
    W.cyl(0.11, 0.11, 0.2, 7, [cx, 0.52, cz, Math.PI / 2, 0, 0], { color: C.timber });
    W.cyl(0.06, 0.06, 0.24, 6, [cx, 0.52, cz, Math.PI / 2, 0, 0], { color: C.brass });
  }
  // shop shelf folded down on the front, with wares
  W.box(2.6, 0.08, 0.7, [0, 1.05, 1.15], { color: C.plankLight });
  // a lip along the shelf's front edge, and the lantern's own light lying on the boards under it and up the side panel
  W.box(2.64, 0.05, 0.045, [0, 1.105, 1.49], { color: C.timber });
  W.cyl(0.3, 0.3, 0.01, 10, [0.96, 1.096, 1.14, 0, 0, 0, 1.12, 1, 0.88], { color: 0xd4a860, plain: true });
  W.cyl(0.16, 0.16, 0.012, 8, [1.1, 1.099, 1.14, 0, 0, 0, 1.1, 1, 0.9], { color: 0xe6c07a, plain: true });
  W.box(0.012, 0.52, 0.66, [1.412, 1.52, 0.5], { color: 0xb7a67a, colorTop: 0xd9c48c, plain: true });
  for (const s of [-1, 1]) W.limb(s * 1.2, 0.0, 1.45, s * 1.2, 1.05, 1.45, 0.05, 0.05, 4, { color: C.timber });
  // the awning: sun-faded strips that sag between their two poles, more in the middle than at the ends. Its front
  // edge is folded down into a red lip that follows the sag, and the bunting hangs from the lip.
  for (let i = 0; i < 7; i++) {
    const u = (i - 3) / 3, sag = (1 - u * u) * 0.17, rx = 0.3 + sag * 0.8;
    const x = -1.35 + i * 0.45, ey = 2.36 - sag - 0.61 * Math.sin(rx), ez = 1.3 + 0.61 * Math.cos(rx);
    W.box(0.47, 0.05, 1.22, [x, 2.36 - sag, 1.3, rx, 0, Math.atan(0.25 * u)], { color: i % 2 ? 0xe9dcb4 : 0xd9a441, colorTop: i % 2 ? 0xf3ead0 : 0xe8bd5c, plain: true });
    W.box(0.49, 0.12, 0.035, [x, ey - 0.04, ez + 0.005, 0.12, 0, Math.atan(0.37 * u)], { color: 0xa83a30, colorTop: 0xd0523f, plain: true });
    W.cone(0.19, 0.2, 4, [x, ey - 0.09, ez, Math.PI, 0.78, 0], { color: i % 2 ? C.cloth : C.clothBlue });
  }
  for (const s of [-1, 1]) W.limb(s * 1.5, 1.05, 1.45, s * 1.5, 2.2, 1.85, 0.03, 0.03, 4, { color: C.timber });
  // shafts
  for (const s of [-1, 1]) W.limb(s * 0.6, 0.9, -0.85, s * 0.5, 0.45, -2.6, 0.05, 0.04, 4, { color: C.timber });
  // a framed lantern on an iron bracket at the corner of the shelf
  W.limb(1.47, 1.98, 0.86, 1.36, 2.02, 1.12, 0.022, 0.018, 4, { color: C.iron });
  W.limb(1.36, 2.02, 1.12, 1.36, 1.93, 1.12, 0.012, 0.012, 3, { color: C.iron });
  W.cone(0.12, 0.09, 4, [1.36, 1.86, 1.12, 0, 0.78, 0], { color: C.iron });
  W.box(0.19, 0.03, 0.19, [1.36, 1.645, 1.12, 0, 0.78, 0], { color: C.iron });
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.78; W.limb(1.36 + Math.cos(a) * 0.1, 1.65, 1.12 + Math.sin(a) * 0.1, 1.36 + Math.cos(a) * 0.1, 1.86, 1.12 + Math.sin(a) * 0.1, 0.012, 0.012, 3, { color: C.iron }); }
  ps.glowG.cyl(0.065, 0.075, 0.18, 6, [1.36, 1.67, 1.12], { color: C.glowHot });
  // three kinds of ware on the shelf: bolts of cloth, glazed jugs, and blades on a rack
  const bolts = [0xb8443a, 0x3f6fae, 0xe2b23c];
  bolts.forEach((c, i) => W.cyl(0.085, 0.085, 0.5, 7, [-1.05 + (i % 2) * 0.09, 1.175 + (i === 2 ? 0.15 : 0), 1.02 + (i === 2 ? 0.09 : i * 0.18), Math.PI / 2, 0, 0.1 * i], { color: c, colorTop: shadeHex(c, 1.25), plain: true }));
  for (let i = 0; i < 3; i++) {
    const x = -0.35 + i * 0.3, z = 1.27 + (i % 2) * 0.1, c = [0x4d8a7a, 0xc98a3c, 0x7a5aa6][i];
    W.lathe([[0.0, 0.0], [0.08, 0.0], [0.11, 0.1], [0.09, 0.2], [0.045, 0.25], [0.055, 0.3]], 8, [x, 1.09, z], { color: shadeHex(c, 0.8), colorTop: shadeHex(c, 1.3), plain: true });
    W.cyl(0.15, 0.15, 0.008, 8, [x - 0.04, 1.094, z + 0.03, 0, 0, 0, 1.15, 1, 0.8], { color: 0x6a4e30, plain: true });
  }
  W.box(0.9, 0.05, 0.05, [0.85, 1.42, 0.92], { color: C.timber });
  for (const sx of [0.5, 1.2]) W.limb(sx, 1.09, 0.92, sx, 1.42, 0.92, 0.022, 0.022, 4, { color: C.timber });
  for (let i = 0; i < 3; i++) {
    const x = 0.6 + i * 0.25;
    W.box(0.05, 0.36 - i * 0.04, 0.012, [x, 1.26 + i * 0.02, 0.95, 0.12, 0, 0], { color: 0xaab2bc, colorTop: 0xe4e9ee, plain: true });
    W.box(0.14, 0.025, 0.03, [x, 1.44, 0.955], { color: C.brass, plain: true });
    W.box(0.035, 0.1, 0.03, [x, 1.5, 0.955], { color: 0x5b3d24, plain: true });
  }
  for (let i = 0; i < 2; i++) { L.ico(0.09, 0, [0.44 + i * 0.2, 1.17, 1.36], { color: [0xd8344a, 0x6fae3e][i] }); W.cyl(0.11, 0.11, 0.008, 7, [0.42 + i * 0.2, 1.094, 1.38], { color: 0x6a4e30, plain: true }); }
  W.box(0.62, 0.008, 0.2, [-1.0, 1.094, 1.16], { color: 0x6a4e30, plain: true });
  ps.box(0, 1.2, 0.2, 1.55, 1.2, 1.3);
  ps.spot('pedlar', 2.1, 0, 1.4, -0.6);
}

/** The charcoal burner's kiln: a turf-covered dome that always smokes. */
export function kiln(ps: PropSet): void {
  const S = ps.stone, W = ps.wood, L = ps.leaf;
  S.lathe([[1.9, 0], [1.95, 0.5], [1.7, 1.3], [1.15, 2.0], [0.5, 2.35], [0.28, 2.45], [0.28, 2.7], [0.2, 2.7]], 10, [0, 0, 0], { color: 0x6b5a4a, colorTop: 0x8c7b66, lumpy: 0.08, flat: true, seed: 4 });
  L.lathe([[1.98, 0.35], [1.76, 1.3], [1.2, 2.02], [0.7, 2.3]], 10, [0, 0.02, 0], { color: C.roofMoss, colorTop: 0x8fae5c, lumpy: 0.07, speckle: 0.08 });
  // the fire mouth
  W.box(0.9, 0.8, 0.3, [0, 0.4, 1.8], { color: 0x241a16 });
  ps.glowG.box(0.62, 0.42, 0.06, [0, 0.36, 1.96], { color: 0xff7a2a, colorTop: 0xffc66e });
  S.box(1.15, 0.2, 0.4, [0, 0.9, 1.85], { color: C.stoneDark, lumpy: 0.05 });
  for (const s of [-1, 1]) S.box(0.2, 0.9, 0.4, [s * 0.55, 0.45, 1.85], { color: C.stone, lumpy: 0.05 });
  ps.cyl(0, 1.2, 0, 1.95, 1.3);
  ps.spot('smoke:kiln', 0, 2.9, 0);
  ps.spot('kilnmouth', 0, 0.4, 2.0);
}

/** Market stall with a striped awning. */
export function stall(ps: PropSet, c1 = C.clothGreen, c2 = 0xf2ead8): void {
  const W = ps.wood;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) W.limb(sx * 1.1, -0.1, sz * 0.7, sx * 1.1, sz > 0 ? 2.0 : 2.5, sz * 0.7, 0.06, 0.05, 4, { color: C.timber });
  W.box(2.3, 0.1, 1.3, [0, 0.95, 0], { color: C.plankLight });
  W.box(2.3, 0.6, 0.08, [0, 0.62, 0.62], { color: C.plank });
  for (let i = 0; i < 6; i++) W.box(0.41, 0.05, 1.75, [-1.02 + i * 0.41, 2.27, 0, 0.3, 0, 0], { color: i % 2 ? c1 : c2 });
  ps.box(0, 0.6, 0, 1.2, 0.6, 0.7);
}

/** A woven basket. */
export function basket(ps: PropSet, x: number, z: number, y = 0, s = 1): void {
  ps.wood.lathe([[0.0, 0], [0.22, 0], [0.32, 0.3], [0.3, 0.34], [0.26, 0.3], [0.0, 0.06]], 8, [x, y, z, 0, 0, 0, s], { color: 0xb08a4e, colorTop: 0xd9b775, flat: true });
}

/** One of the four old gates on the edge of the zone. Road runs through along Z. */
export function oldGate(ps: PropSet, seed: number): void {
  const S = ps.stone, W = ps.wood;
  const r = mulberry32(seed);
  for (const s of [-1, 1]) {
    // a squat tower each side, built of big blocks
    for (let i = 0; i < 7; i++) {
      const y = i * 1.25, k = 1 - i * 0.035;
      S.box(3.6 * k, 1.3, 3.6 * k, [s * 4.6, y + 0.5, 0, 0, (r() - 0.5) * 0.08, 0], { color: C.stoneDark, colorTop: i % 2 ? C.stone : C.stoneLight, lumpy: 0.12, seed: seed * 10 + i, speckle: 0.05 });
    }
    S.box(4.1, 0.5, 4.1, [s * 4.6, 9.0, 0], { color: C.stone, lumpy: 0.08 });
    for (let c = 0; c < 4; c++) S.box(1.0, 0.9, 1.0, [s * 4.6 + (c % 2 ? 1.5 : -1.5), 9.7, c < 2 ? 1.5 : -1.5], { color: C.stoneLight, lumpy: 0.07 });
    ps.box(s * 4.6, 4.5, 0, 1.85, 5.2, 1.85);
    ps.glowG.box(0.5, 0.9, 0.1, [s * 4.6, 6.2, 1.82], { color: C.glowWarm, colorTop: C.glowHot });
  }
  // the arch
  const seg = 9;
  for (let i = 0; i <= seg; i++) {
    const a = (Math.PI * i) / seg;
    S.box(1.25, 1.1, 2.6, [Math.cos(a) * 3.1, 5.6 + Math.sin(a) * 2.5, 0, 0, 0, a - Math.PI / 2], { color: C.stone, colorTop: C.stoneLight, lumpy: 0.1, seed: i + seed });
  }
  S.box(7.2, 1.3, 2.9, [0, 8.9, 0], { color: C.stoneDark, colorTop: C.stone, lumpy: 0.1 });
  S.box(1.3, 1.5, 3.0, [0, 8.3, 0, 0, 0, 0], { color: C.stoneLight, lumpy: 0.08 });
  // old oak doors, standing open
  for (const s of [-1, 1]) W.box(0.25, 5.4, 2.6, [s * 2.75, 2.7, 1.9, 0, s * 0.35, 0], { color: C.timber, colorTop: C.timberLight });
}

/** A stone beacon tower. The fire basket sits at `fire:<id>`. */
export function beaconTower(ps: PropSet, id: string, h = 34, seed = 1): void {
  const S = ps.stone, W = ps.wood;
  const r = mulberry32(seed);
  const tiers = Math.round(h / 3.4);
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers, rad = 4.6 - t * 1.7, y = i * (h / tiers);
    // (laid in courses like every other built wall: as plain drums the tower was a blank prism with a door stuck on)
    S.cyl(rad - 0.12, rad, h / tiers + 0.1, 9, [0, y, 0, 0, r() * 0.5, 0], { color: i % 2 ? C.stoneDark : C.stone, colorTop: i % 2 ? C.stone : C.stoneLight, lumpy: 0.07, flat: true, built: true, seed: seed * 20 + i, speckle: 0.06 });
    // a string course where one drum sits on the next
    if (i > 0) S.cyl(rad + 0.14, rad + 0.2, 0.32, 9, [0, y - 0.16, 0, 0, r() * 0.5, 0], { color: C.stoneLight, colorTop: C.stoneLight, lumpy: 0.05, flat: true, seed: seed * 20 + i + 50 });
    if (i > 0 && i % 2 === 0) { const a = i * 1.9; ps.glowG.box(0.5, 1.0, 0.12, [Math.cos(a) * (rad - 0.1), y + 1.5, Math.sin(a) * (rad - 0.1), 0, -a + Math.PI / 2, 0], { color: 0x30343c, colorTop: 0x30343c }); }
  }
  // a battered foot of big blocks
  S.cyl(4.75, 5.15, 1.1, 9, [0, -0.2, 0, 0, 0.17, 0], { color: C.stoneDark, colorTop: C.stone, lumpy: 0.08, flat: true, built: true, seed: seed * 20 + 90 });
  // the door: set back in a porch of dressed stone under a lintel with a keystone, iron straps, a worn step
  W.box(1.5, 2.6, 0.24, [0, 1.3, 4.42], { color: 0x4a3423, colorTop: C.timber });
  for (const y of [0.62, 1.95]) W.box(1.42, 0.1, 0.27, [0, y, 4.43], { color: C.iron, colorTop: C.iron, plain: true });
  W.cyl(0.09, 0.09, 0.05, 8, [0.5, 1.3, 4.57, Math.PI / 2, 0, 0], { color: C.brass, flat: true });
  for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) S.box(0.62 + (k % 2) * 0.16, 0.74, 0.86, [sx * (1.08 + (k % 2) * 0.08), 0.37 + k * 0.74, 4.62], { color: k % 2 ? C.stone : C.stoneLight, colorTop: C.stoneLight, lumpy: 0.04, plain: true, seed: seed + k });
  S.box(3.1, 0.6, 0.95, [0, 3.2, 4.64], { color: C.stoneLight, colorTop: C.stoneLight, lumpy: 0.04, plain: true });
  S.box(0.6, 0.86, 1.02, [0, 3.26, 4.66, 0, 0, 0], { color: C.stone, colorTop: C.stoneLight, lumpy: 0.04, plain: true });
  // (the step in the plain paint: the stone paint mosses whatever faces up, and a step is all top)
  ps.wood.box(2.7, 0.22, 1.3, [0, 0.05, 5.15], { color: C.stone, colorTop: C.stoneLight, lumpy: 0.05, plain: true });
  // gallery
  S.cyl(4.3, 3.2, 0.9, 10, [0, h - 0.2, 0], { color: C.stone, colorTop: C.stoneLight, lumpy: 0.1, flat: true });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; S.box(1.0, 1.1, 0.6, [Math.cos(a) * 3.95, h + 1.2, Math.sin(a) * 3.95, 0, -a + Math.PI / 2, 0], { color: i % 2 ? C.stone : C.stoneLight, lumpy: 0.08, seed: i }); }
  // the fire basket on its iron tripod
  for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.283 + 0.4; W.limb(Math.cos(a) * 1.6, h + 0.6, Math.sin(a) * 1.6, Math.cos(a) * 0.9, h + 3.0, Math.sin(a) * 0.9, 0.12, 0.09, 5, { color: C.iron }); }
  W.lathe([[0.0, 2.7], [0.8, 2.75], [1.4, 3.1], [1.6, 3.7], [1.5, 3.75], [1.2, 3.3], [0.0, 3.1]], 10, [0, h, 0], { color: 0x2d2f35, colorTop: 0x55585f, flat: true });
  for (let i = 0; i < 7; i++) { const a = i * 0.9; W.limb(Math.cos(a) * 0.9, h + 3.3, Math.sin(a) * 0.9, -Math.cos(a) * 0.7, h + 3.7, -Math.sin(a) * 0.8, 0.13, 0.13, 5, { color: 0x4a3423 }); }
  ps.cyl(0, h / 2, 0, 4.4, h / 2);
  ps.spot(`fire:${id}`, 0, h + 3.7, 0);
  ps.spot(`beaconfoot:${id}`, 0, 0, 6.2);
  ps.spot(`beacontop:${id}`, 0, h + 0.7, 2.6);
}
