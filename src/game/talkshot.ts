// The maths of a talk shot, pure: where the lens stands and what it looks at so
// the speaker's face lands where the layout wants it.
import type { Layout } from './framing';

export interface TalkIn {
  /** the speaker's head */
  sx: number; sy: number; sz: number;
  /** the hero's feet (only x and z matter) */
  hx: number; hz: number;
  /** +1 or -1: which side of the line between them the lens stands */
  side: number;
  layout: Layout;
  /** width over height */
  aspect: number;
  /** how far from the head the lens really stands (after walls) */
  dist: number;
  /** the true vertical field of view in radians (only the look point needs it) */
  vfov?: number;
}

export interface TalkOut {
  /** unit direction from the head to where the lens would stand, and how far it wants to be */
  dx: number; dy: number; dz: number; reach: number;
  /** the lens */
  px: number; py: number; pz: number;
  /** the lens's right, flat */
  rx: number; rz: number;
  /** the point looked at */
  lx: number; ly: number; lz: number;
}

/** Where the face sits on the screen (from the left, from the bottom) and how the lens stands, per layout. */
export const TALK: Record<Layout, { faceX: number; faceY: number; reach: number; angle: number; lift: number }> = {
  // a phone upright: the talk box takes the lower third, so the face rides high and the body shows to the knees
  portrait: { faceX: 0.5, faceY: 0.76, reach: 3.7, angle: 0.44, lift: 0.1 },
  // a phone on its side: the box is short and wide, the face left of centre
  landscape: { faceX: 0.4, faceY: 0.74, reach: 3.3, angle: 0.58, lift: 0.06 },
  desktop: { faceX: 0.43, faceY: 0.76, reach: 3.8, angle: 0.58, lift: 0.08 },
};

/** The vertical field of view (radians) the engine really gives a base value at this aspect (see Engine.setFov). */
export function vfovFor(base: number, aspect: number): number {
  const rad = (d: number): number => (d * Math.PI) / 180;
  if (aspect >= 1) return rad(base);
  const v = 2 * Math.atan(Math.tan(rad(base * 0.74) / 2) / aspect);
  return Math.min(v, rad(base * 1.45));
}

export function talkShot(i: TalkIn): TalkOut {
  const f = TALK[i.layout];
  // from the speaker toward the hero, flat
  let ax = i.hx - i.sx, az = i.hz - i.sz;
  const al = Math.hypot(ax, az) || 1;
  ax /= al; az /= al;
  // swung round to one side: an over-the-shoulder angle that keeps the hero off the speaker
  const c = Math.cos(f.angle * i.side), s = Math.sin(f.angle * i.side);
  const fx = ax * c - az * s, fz = ax * s + az * c;
  const up = f.lift;
  const n = Math.hypot(1, up);
  const dx = fx / n, dy = up / n, dz = fz / n;
  const px = i.sx + dx * i.dist, py = i.sy + dy * i.dist, pz = i.sz + dz * i.dist;
  // the lens's right as it looks back at the speaker
  const rx = dz / Math.hypot(dx, dz), rz = -dx / Math.hypot(dx, dz);
  // look past the face so it lands off the middle: down for a face that rides high, aside for one left of centre
  const vf = i.vfov ?? 0.6;
  const halfH = Math.tan(vf / 2) * i.dist, halfW = halfH * i.aspect;
  // the hero stands on the lens's right when it is on the +1 side, so the face goes left; mirrored on the other side
  const faceX = i.side > 0 ? f.faceX : 1 - f.faceX;
  const downBy = (f.faceY * 2 - 1) * halfH, asideBy = (1 - faceX * 2) * halfW;
  return { dx, dy, dz, reach: f.reach, px, py, pz, rx, rz, lx: i.sx + rx * asideBy, ly: i.sy - downBy, lz: i.sz + rz * asideBy };
}
