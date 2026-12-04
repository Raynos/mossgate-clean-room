// The rules behind the hands: when the mouse belongs to the camera, when the
// cursor is free, when a click talks instead of swinging, and which thing on
// the screen a free cursor is pointing at. Pure, so it can be tested alone;
// src/game/hands.ts applies them to the game.

export interface HandsState {
  /** a desktop with a mouse (not a phone, not a touch screen in use) */
  desktop: boolean;
  /** a window or the talk box is up */
  open: boolean;
  /** the weapon is put away */
  sheathed: boolean;
  /** Left Alt is held */
  alt: boolean;
  /** the player is down (the lock is left as it is) */
  dead?: boolean;
}

/** The cursor is free on purpose: the weapon is away, or Alt is held, and no window is up. */
export function cursorFree(s: HandsState): boolean {
  return s.desktop && !s.open && (s.sheathed || s.alt);
}

/** The mouse belongs to the camera: a desktop, nothing open, the weapon out, no Alt. */
export function wantLock(s: HandsState): boolean {
  return s.desktop && !s.open && !s.sheathed && !s.alt && !s.dead;
}

/**
 * What to do with the lock this frame, from what was wanted last frame. The
 * lock is asked for once, on the edge (a window closed, the weapon was drawn,
 * Alt let go); a refusal leaves a "Click to return" hint, never a nag.
 */
export function lockStep(was: boolean, want: boolean, locked: boolean): 'lock' | 'unlock' | null {
  if (want && !was && !locked) return 'lock';
  if (!want && locked) return 'unlock';
  return null;
}

/** Show the small "Click to return" hint: the lock is wanted, not held, and was refused or has been missing a moment. */
export function showReturnHint(want: boolean, locked: boolean, refused: boolean, sinceAskMs: number): boolean {
  return want && !locked && (refused || sinceAskMs > 450);
}

/** A left click while the mouse is captured uses the prompt only when nothing hostile is in reach. */
export function smartClick(hasPrompt: boolean, hostileInReach: boolean): boolean {
  return hasPrompt && !hostileInReach;
}

/** Melee reach for the smart-click test: anything aggro this close wants the swing. */
export const HOSTILE_REACH = 4.5;

/** A foe that counts as hostile and in reach. */
export function isHostileNear(e: { x: number; z: number; aggro: boolean; state: string; hidden?: boolean }, px: number, pz: number, reach = HOSTILE_REACH): boolean {
  if (!e.aggro || e.state === 'dead' || e.hidden) return false;
  return (e.x - px) ** 2 + (e.z - pz) ** 2 < reach * reach;
}

/**
 * The stick that walks toward a world direction (dx, dz), given the camera's
 * flat forward (fx, fz): x right, y forward, as the input's moveX/moveY.
 */
export function stickToward(dx: number, dz: number, fx: number, fz: number): { x: number; y: number } {
  const d = Math.hypot(dx, dz);
  if (d < 1e-6) return { x: 0, y: 0 };
  const ux = dx / d, uz = dz / d;
  return { x: -ux * fz + uz * fx, y: ux * fx + uz * fz };
}

export interface ScreenPick { sx: number; sy: number; dist: number }

/** How near the cursor (px) a thing `dist` metres away must be to count as pointed at. */
export function pickRadius(dist: number): number {
  return Math.max(26, Math.min(120, 900 / Math.max(1, dist)));
}

/** The candidate the cursor points at (index), or -1: the closest on screen for its size, nearer things winning a tie. */
export function pickOnScreen(list: readonly ScreenPick[], mx: number, my: number): number {
  let best = -1, bestS = Infinity;
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    const r = pickRadius(c.dist);
    const d = Math.hypot(c.sx - mx, c.sy - my);
    if (d > r) continue;
    const s = d / r + c.dist * 0.004;
    if (s < bestS) { bestS = s; best = i; }
  }
  return best;
}

/** Entering a zone with no level band (the Hollow, the Lantern Market) puts the weapon away. */
export function sheatheOnEnter(prevSafe: boolean, nowSafe: boolean): boolean {
  return nowSafe && !prevSafe;
}

/** A click-to-walk gives up when it stops getting closer (stuck on something) or runs too long. */
export class WalkWatch {
  private best = Infinity;
  private since = 0;
  private t = 0;
  constructor(private stuckSeconds = 1.6, private maxSeconds = 14) {}
  /** Feed the distance left; true while the walk should go on. */
  step(dist: number, dt: number): boolean {
    this.t += dt;
    if (dist < this.best - 0.25) { this.best = dist; this.since = 0; } else this.since += dt;
    return this.since < this.stuckSeconds && this.t < this.maxSeconds;
  }
}
