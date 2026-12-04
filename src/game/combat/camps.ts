// One fight at a time in the first hour. A playtester at level 1 killed two
// mosslings, then a burrback camp 16 m away noticed the hero and finished
// them. The rules that keep a first fight from chaining into a second kind:
//  - a pack only ever calls its own camp (alerts spread by group: world.ts);
//  - a hero already fighting another camp is noticed only up close
//    (BUSY_NOTICE), and never by a foe more than JOIN_LEVELS above them;
//  - starter camps (level 1 to STARTER_LEVEL) keep a clear gap, edge to
//    edge, of the larger notice range plus GAP_SPARE (population.ts);
//  - an elite more than ELITE_LEVELS above the hero waits to be walked into
//    (BUSY_NOTICE): a level 1, then a level 2 hero on the west road was taken
//    by Burrbeard, level 4, on the walk between the first mossling camps.

/** Camps at or below this level are the first hour's. */
export const STARTER_LEVEL = 3;
/** Metres of open ground past the larger notice range between two starter camps. */
export const GAP_SPARE = 6;
/** How near a hero busy with another camp must come before a foe notices. */
export const BUSY_NOTICE = 6;
/** A foe this many levels above the hero, or fewer, may join another camp's fight. */
export const JOIN_LEVELS = 2;
/** An elite more than this many levels above the hero waits to be walked into: a gate is a fight you choose. */
export const ELITE_LEVELS = 1;

/** The centre-to-centre distance two starter camps must keep. */
export function starterGap(a: { radius: number; notice: number }, b: { radius: number; notice: number }): number {
  return a.radius + b.radius + Math.max(a.notice, b.notice) + GAP_SPARE;
}

/**
 * How far a foe not yet in the fight notices the hero: its own range, cut to
 * BUSY_NOTICE while the hero fights another camp (0 then for a foe too far
 * above them), and cut to BUSY_NOTICE for an elite more than ELITE_LEVELS above.
 */
export function noticeRange(range: number, busyElsewhere: boolean, foeLevel: number, heroLevel: number, elite = false): number {
  const above = foeLevel > heroLevel + JOIN_LEVELS;
  if (!busyElsewhere) return elite && foeLevel > heroLevel + ELITE_LEVELS ? Math.min(range, BUSY_NOTICE) : range;
  if (above) return 0;
  return Math.min(range, BUSY_NOTICE);
}
