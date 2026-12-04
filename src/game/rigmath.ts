// The pure sums behind the rigs and the courses: rope-lift easing, rail paths,
// the swinging root, the toadstool pop, gate order and laps, medals and the
// archery tally. No three.js and no DOM, so all of it can be tested alone.

export interface P3 { x: number; y: number; z: number }
type Pt = readonly [number, number, number];

export const GRAVITY = 9.81;

// ================================================================ rope lift
export interface ZipState { /** metres along the rope */ s: number; /** m/s */ v: number }

/** How hard a rope lift gets going and pulls up at the far end (m/s²). */
export const ZIP_EASE = { grab: 1.2, accel: 5.5, brake: 7, arrive: 1.1 } as const;

/**
 * One step along a rope of length `len` toward cruising `speed`: eases in from
 * the grab, cruises, and brakes so it arrives at `arrive` m/s. Returns true on arrival.
 */
export function zipStep(st: ZipState, dt: number, len: number, speed: number, e: { accel: number; brake: number; arrive: number } = ZIP_EASE): boolean {
  const left = Math.max(0, len - st.s);
  // the fastest we may be going here and still pull up in time
  const cap = Math.sqrt(e.arrive * e.arrive + 2 * e.brake * left);
  const want = Math.min(speed, cap);
  st.v = st.v < want ? Math.min(want, st.v + e.accel * dt) : Math.max(want, st.v - e.brake * dt);
  st.s = Math.min(len, st.s + st.v * dt);
  return st.s >= len - 1e-4;
}

// ================================================================ swinging root
export interface SwingState { /** angle from hanging straight down, radians, + toward the plane's direction */ th: number; /** rad/s */ w: number }

/** Pendulum feel: `reach` is the effective length added below the root's tip (hands to the body's middle). */
export const SWING = { reach: 1.0, damping: 0.22, pump: 5.2, maxAngle: 1.35, grabRadius: 1.4, boost: 2.6 } as const;

/**
 * Advance a damped pendulum of length `len` by dt. `drive` is a horizontal
 * acceleration along the swing plane (m/s²): the stick pumping it. Stays inside
 * ±maxAngle, losing most of its speed against the stop.
 */
export function swingStep(st: SwingState, dt: number, len: number, drive: number, damping: number = SWING.damping, maxAngle: number = SWING.maxAngle): void {
  const n = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / n, k = GRAVITY / len;
  for (let i = 0; i < n; i++) {
    const acc = -k * Math.sin(st.th) - damping * st.w + (drive * Math.cos(st.th)) / len;
    st.w += acc * h; // semi-implicit Euler: velocity first
    st.th += st.w * h;
    if (st.th > maxAngle) { st.th = maxAngle; if (st.w > 0) st.w *= -0.2; }
    else if (st.th < -maxAngle) { st.th = -maxAngle; if (st.w < 0) st.w *= -0.2; }
  }
}

/** The swing's state from a body grabbing on at offset (along, down) from the pivot with velocity (vAlong, vUp). */
export function swingGrab(along: number, down: number, vAlong: number, vUp: number, len: number, out: SwingState, maxAngle: number = SWING.maxAngle): SwingState {
  const th = Math.max(-maxAngle, Math.min(maxAngle, Math.atan2(along, Math.max(0.05, down))));
  // speed along the arc: velocity · tangent, tangent = (cos th along, sin th up)
  out.th = th;
  out.w = (vAlong * Math.cos(th) + vUp * Math.sin(th)) / len;
  return out;
}

/** Velocity (along the plane, up) of a point `r` from the pivot. */
export function swingVel(st: SwingState, r: number, out: { along: number; up: number }): { along: number; up: number } {
  out.along = r * st.w * Math.cos(st.th);
  out.up = r * st.w * Math.sin(st.th);
  return out;
}

/** Small-angle period of a pendulum of length `len` (s). */
export const swingPeriod = (len: number): number => 2 * Math.PI * Math.sqrt(len / GRAVITY);

// ================================================================ toadstools
/** Holding jump as you land adds this much to a toadstool's throw. */
export const BOUNCE_HELD = 1.15;
export const bounceSpeed = (power: number, held: boolean): number => power * (held ? BOUNCE_HELD : 1);

/** Did the feet come down onto a cap of radius r at height capY this frame? */
export function landsOnCap(fx: number, fz: number, prevY: number, nowY: number, falling: boolean, cx: number, cy: number, cz: number, r: number): boolean {
  if (!falling) return false;
  const dx = fx - cx, dz = fz - cz;
  if (dx * dx + dz * dz > r * r) return false;
  // came from above (or just about level), and are now on or just through the cap
  return prevY > cy - 0.25 && nowY < cy + 0.35 && nowY > cy - 0.9;
}

// ================================================================ rail path
/**
 * A Catmull-Rom spline through points, sampled by arc length so a rider moves
 * at a steady speed. Allocation-free after construction.
 */
export class RailPath {
  readonly length: number;
  private xs: Float32Array; private ys: Float32Array; private zs: Float32Array; private ss: Float32Array;
  private n: number;

  constructor(pts: readonly Pt[], perSpan = 12) {
    const m = pts.length;
    const count = m < 2 ? 1 : (m - 1) * perSpan + 1;
    this.n = count;
    this.xs = new Float32Array(count); this.ys = new Float32Array(count); this.zs = new Float32Array(count); this.ss = new Float32Array(count);
    const o: P3 = { x: 0, y: 0, z: 0 };
    let k = 0, s = 0;
    const put = () => {
      if (k > 0) s += Math.hypot(o.x - this.xs[k - 1], o.y - this.ys[k - 1], o.z - this.zs[k - 1]);
      this.xs[k] = o.x; this.ys[k] = o.y; this.zs[k] = o.z; this.ss[k] = s;
      k++;
    };
    if (m < 2) { o.x = pts[0]?.[0] ?? 0; o.y = pts[0]?.[1] ?? 0; o.z = pts[0]?.[2] ?? 0; put(); }
    for (let i = 0; i < m - 1; i++) {
      const steps = perSpan + (i === m - 2 ? 1 : 0);
      for (let j = 0; j < steps; j++) { catmull(pts, i, j / perSpan, o); put(); }
    }
    this.length = s;
  }

  /** Position and unit tangent `s` metres along (clamped to the ends). */
  at(s: number, pos: P3, tan?: P3): void {
    const n = this.n, ss = this.ss;
    if (n < 2) { pos.x = this.xs[0]; pos.y = this.ys[0]; pos.z = this.zs[0]; if (tan) { tan.x = 0; tan.y = 0; tan.z = 1; } return; }
    s = Math.max(0, Math.min(this.length, s));
    // binary search for the sample span
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (ss[mid] <= s) lo = mid; else hi = mid; }
    const span = ss[hi] - ss[lo], u = span > 1e-6 ? (s - ss[lo]) / span : 0;
    pos.x = this.xs[lo] + (this.xs[hi] - this.xs[lo]) * u;
    pos.y = this.ys[lo] + (this.ys[hi] - this.ys[lo]) * u;
    pos.z = this.zs[lo] + (this.zs[hi] - this.zs[lo]) * u;
    if (tan) {
      const dx = this.xs[hi] - this.xs[lo], dy = this.ys[hi] - this.ys[lo], dz = this.zs[hi] - this.zs[lo];
      const l = Math.hypot(dx, dy, dz) || 1;
      tan.x = dx / l; tan.y = dy / l; tan.z = dz / l;
    }
  }

  /** Signed turn rate of the flat heading at s (radians per metre, + turning left). */
  turn(s: number, ds = 1.5): number {
    this.at(s - ds, _a, _ta); this.at(s + ds, _b, _tb);
    const y0 = Math.atan2(_ta.x, _ta.z), y1 = Math.atan2(_tb.x, _tb.z);
    let d = y1 - y0;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    return d / (2 * ds);
  }
}
const _a: P3 = { x: 0, y: 0, z: 0 }, _b: P3 = { x: 0, y: 0, z: 0 }, _ta: P3 = { x: 0, y: 0, z: 0 }, _tb: P3 = { x: 0, y: 0, z: 0 };

/** Uniform Catmull-Rom on span i (pts[i] → pts[i+1]) at t in [0,1]; the ends repeat. */
export function catmull(pts: readonly Pt[], i: number, t: number, out: P3): P3 {
  const m = pts.length;
  const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[Math.min(m - 1, i + 1)], p3 = pts[Math.min(m - 1, i + 2)];
  const t2 = t * t, t3 = t2 * t;
  const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  out.x = f(p0[0], p1[0], p2[0], p3[0]);
  out.y = f(p0[1], p1[1], p2[1], p3[1]);
  out.z = f(p0[2], p1[2], p2[2], p3[2]);
  return out;
}

/** Ease a rider's sideways offset toward where the stick asks, bumping off the edges. Returns the speed it hit an edge at (0 if not). */
export function steer(st: { o: number; ov: number }, input: number, sway: number, dt: number, rate = 5): number {
  const want = input * sway * 1.8;
  st.ov += (want - st.ov) * (1 - Math.exp(-rate * dt));
  // drift back toward the line when let go
  if (Math.abs(input) < 0.1) st.ov -= st.o * 1.2 * dt;
  st.o += st.ov * dt;
  if (st.o > sway) { const hit = st.ov; st.o = sway; st.ov = -Math.abs(st.ov) * 0.35; return hit; }
  if (st.o < -sway) { const hit = -st.ov; st.o = -sway; st.ov = Math.abs(st.ov) * 0.35; return hit; }
  return 0;
}

// ================================================================ riding a rail
/**
 * A rail ride: ease in, quicker downhill, held while a course counts down.
 * On the water (`current`) the stream flings the barrel toward the outside of
 * every bend, harder the faster it goes, and a barrel against the bank
 * scrapes and slows: steer into the bend to keep the fast water (CRITIC-R1
 * D09, so a hands-off ride is no longer a clean one).
 */
export const RIDE = {
  /** seconds to get up to speed; extra speed per unit of downhill slope */
  easeIn: 1.6, slope: 2.0,
  /** sideways push (m/s per s) per (rad/m of bend) per (m/s)^2 */
  fling: 4,
  /** speed kept while scraping the bank */
  scrape: 0.45,
} as const;

export interface RideState { /** metres along */ s: number; /** m/s */ v: number }

const _rp: P3 = { x: 0, y: 0, z: 0 }, _rt: P3 = { x: 0, y: 0, z: 0 };

/** One step of a rail ride. `lateral` is the steer input (-1..1); returns the bump off a bank (see steer). */
export function rideStep(rs: RideState, st: { o: number; ov: number }, path: RailPath, speed: number, sway: number, lateral: number, hold: boolean, current: boolean, dt: number): number {
  path.at(rs.s, _rp, _rt);
  const slope = -_rt.y;
  let want = hold ? 0 : speed * (1 + Math.min(0.8, Math.max(-0.3, slope * RIDE.slope)));
  if (current && sway > 0.01 && Math.abs(st.o) >= sway - 0.05) want *= RIDE.scrape;
  const rate = hold ? 6 : rs.v < want ? 3 / RIDE.easeIn : 2;
  rs.v += (want - rs.v) * (1 - Math.exp(-rate * dt));
  rs.s = Math.min(path.length, rs.s + rs.v * dt);
  if (current && !hold) st.ov += path.turn(rs.s) * rs.v * rs.v * RIDE.fling * dt;
  return sway > 0.01 ? steer(st, lateral, sway, dt) : 0;
}

// ================================================================ gates and laps
/** Is a point inside a gate's sphere? */
export function inGate(x: number, y: number, z: number, cx: number, cy: number, cz: number, r: number): boolean {
  const dx = x - cx, dy = y - cy, dz = z - cz;
  return dx * dx + dy * dy + dz * dz <= r * r;
}

/**
 * The order of a course's gates. With laps > 1 the course is a loop: every
 * gate once per lap, then the first gate again as the finish line.
 */
export class GateSeq {
  /** passes it takes to finish */
  readonly total: number;
  /** the next pass in the sequence (== total when finished) */
  index = 0;
  constructor(readonly gates: number, readonly laps = 1) {
    this.total = gates <= 0 ? 0 : laps > 1 ? gates * laps + 1 : gates;
  }
  get done(): boolean { return this.index >= this.total; }
  /** which gate a sequence position is (-1 past the end) */
  gateAt(i: number): number { return i >= this.total || this.gates <= 0 ? -1 : i % this.gates; }
  get next(): number { return this.gateAt(this.index); }
  get after(): number { return this.gateAt(this.index + 1); }
  /** the lap you are on, 1-based (a lap ends crossing the first gate again) */
  get lap(): number { return Math.min(this.laps, Math.floor(Math.max(0, this.index - 1) / Math.max(1, this.gates)) + 1); }
  /** the next gate is the finish line */
  get last(): boolean { return this.index === this.total - 1; }
  pass(): 'gate' | 'lap' | 'finish' {
    if (this.done) return 'finish';
    const i = this.index++;
    if (this.done) return 'finish';
    return this.laps > 1 && i > 0 && i % this.gates === 0 ? 'lap' : 'gate';
  }
  reset(): void { this.index = 0; }
}

/** Fraction of the way along a run of points each point sits (0 at the first, 1 at the last). */
export function pathFractions(xs: readonly number[], zs: readonly number[], ys?: readonly number[]): number[] {
  const out = [0];
  let s = 0;
  for (let i = 1; i < xs.length; i++) { s += Math.hypot(xs[i] - xs[i - 1], zs[i] - zs[i - 1], ys ? ys[i] - ys[i - 1] : 0); out.push(s); }
  return out.map((v) => (s > 0 ? v / s : 0));
}

/** "−1.4 s" / "+0.3 s" (a real minus sign). */
export function fmtSplit(delta: number): string {
  const a = Math.abs(delta);
  return `${delta < 0 ? '−' : '+'}${a < 10 ? a.toFixed(1) : a.toFixed(0)} s`;
}

/** m:ss.cc */
export function fmtClock(sec: number): string {
  const t = Math.max(0, sec);
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`;
}

// ================================================================ medals
export type Medal = 0 | 1 | 2 | 3;
export const MEDAL_NAME = ['', 'Bronze', 'Silver', 'Gold'] as const;

/** Medal for a result; medals = [bronze, silver, gold]. Times: lower is better. Points: higher. */
export function medalOf(result: number, medals: readonly [number, number, number], scored: boolean): Medal {
  let m: Medal = 0;
  for (let i = 0; i < 3; i++) if (scored ? result >= medals[i] : result <= medals[i]) m = (i + 1) as Medal;
  return m;
}

/** The next medal up from a result, and how far off it is (seconds to cut or points to add), or null at gold. */
export function nextMedal(result: number, medals: readonly [number, number, number], scored: boolean): { medal: Medal; need: number } | null {
  const have = medalOf(result, medals, scored);
  if (have >= 3) return null;
  const t = medals[have as 0 | 1 | 2];
  return { medal: (have + 1) as Medal, need: scored ? t - result : result - t };
}

// ================================================================ archery
export interface ArcheryRules { readonly still: number; readonly moving: number; readonly longBonus: number; readonly longFrom: number }

/** Points for a target [x, z, h, r, moving] shot from (fx, fz). */
export function targetPoints(t: readonly [number, number, number, number, number], fx: number, fz: number, rules: ArcheryRules): number {
  const far = Math.hypot(t[0] - fx, t[1] - fz) >= rules.longFrom;
  return (t[4] ? rules.moving : rules.still) + (far ? rules.longBonus : 0);
}

/** Where a sliding target is: ±3 m along its rail (unit dir dx, dz), a slow sine with its own phase. */
export function slidePos(t: number, phase: number, speed = 0.55, half = 3): number {
  return Math.sin(t * speed * Math.PI + phase) * half;
}

/** Does the segment a→b pass within r of c? (an arrow's last step through a target) */
export function segHits(ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, r: number): boolean {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const l2 = dx * dx + dy * dy + dz * dz;
  let t = l2 > 1e-9 ? ((cx - ax) * dx + (cy - ay) * dy + (cz - az) * dz) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = ax + dx * t - cx, ey = ay + dy * t - cy, ez = az + dz * t - cz;
  return ex * ex + ey * ey + ez * ez <= r * r;
}

/** Shortest flat distance from a point to a polyline (for "have you left the course?"). */
export function distToPath(px: number, pz: number, xs: readonly number[], zs: readonly number[]): number {
  if (!xs.length) return Infinity;
  let best = Math.hypot(px - xs[0], pz - zs[0]);
  for (let i = 1; i < xs.length; i++) {
    const ax = xs[i - 1], az = zs[i - 1], dx = xs[i] - ax, dz = zs[i] - az;
    const l2 = dx * dx + dz * dz;
    let t = l2 > 0 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const d = Math.hypot(px - ax - dx * t, pz - az - dz * t);
    if (d < best) best = d;
  }
  return best;
}
