// The ending's morning: when the epilogue starts, the day clock walks forward
// from whatever hour it was to the fresh morning the game opens on, over a few
// seconds (not snapped). Only the clock: the sky draws whatever hour it is told.

/** The fresh morning the game opens on (sky.tod: 0 midnight, 0.25 sunrise, 0.5 noon). */
export const MORNING_TOD = 0.31;
/** How long the clock takes to reach it (real seconds). */
export const MORNING_SECS = 4.5;

const ease = (k: number): number => k * k * (3 - 2 * k);

/**
 * The hour `t` seconds into the walk from `from` to the morning. From the
 * night the clock runs forward through dawn, never back through the evening;
 * from the day it takes the short way through daylight. Once there it stays.
 */
export function morningTod(from: number, t: number, secs = MORNING_SECS): number {
  from = ((from % 1) + 1) % 1;
  let d = MORNING_TOD - from;
  if (isDay(from)) d -= Math.round(d);
  else if (d < 0) d += 1;
  const k = ease(Math.min(1, Math.max(0, t / secs)));
  return (((from + d * k) % 1) + 1) % 1;
}

/** Is this hour daytime (the sun well up, lamps out)? */
export function isDay(tod: number): boolean {
  return tod >= 0.27 && tod <= 0.72;
}
