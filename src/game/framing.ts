// Where the hero stands in the picture, as numbers: pure, so the framing can
// be tested without a renderer. The camera rig (camera.ts) and the talk and
// fight shots read these.

export type Layout = 'portrait' | 'landscape' | 'desktop';

export interface TravelFrame {
  /** boom length in metres at zoom 1 */
  depth: number;
  /** where the hero's feet sit, as a share of screen height from the bottom */
  feet: number;
  /** how far the lens stands to the hero's right, in metres */
  side: number;
}

/**
 * The travel shot per layout: the hero in the lower third and small enough that
 * whoever you meet is seen over the hood (a fifth of a portrait screen at most).
 */
export const TRAVEL: Record<Layout, TravelFrame> = {
  portrait: { depth: 6.6, feet: 0.15, side: 0.5 },
  landscape: { depth: 5.7, feet: 0.13, side: 0.6 },
  desktop: { depth: 6.1, feet: 0.2, side: 0.7 },
};

/** A phone on its side is much wider than a desktop window. */
export function layoutOf(width: number, height: number): Layout {
  if (height > width) return 'portrait';
  return width / height > 1.9 ? 'landscape' : 'desktop';
}

/**
 * How far the boom is tipped above the line of sight (radians) so the feet hold
 * one height on the screen whatever the zoom. `anchor` is how far the boom's
 * pivot stands above the feet. Close in, the answer falls to nothing: a lens
 * squeezed against a wall looks straight along the boom again.
 */
export function tiltFor(feet: number, vfov: number, anchor: number, depth: number): number {
  const ndc = feet * 2 - 1;
  return Math.max(0, Math.min(0.6, Math.atan(-(ndc * Math.tan(vfov / 2) + anchor / Math.max(depth, 0.01)))));
}

/** The share of screen height a thing `tall` metres high takes at `depth` metres. */
export function shareOfHeight(tall: number, depth: number, vfov: number): number {
  return tall / (2 * Math.max(depth, 0.01) * Math.tan(vfov / 2));
}

/** 1 where the lens has room, falling to 0 as it is squeezed up against the hero: the body is dithered away by this. */
export function bodyShown(dist: number): number {
  const t = Math.max(0, Math.min(1, (dist - 0.75) / (1.7 - 0.75)));
  return t * t * (3 - 2 * t);
}
