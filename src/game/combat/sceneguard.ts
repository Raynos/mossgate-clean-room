// A scene line holds the screen: the talk box is up and the hero can only
// read it or walk out of it, so nothing may hurt him while it does
// (PLAYTHROUGH-R1 problem 25: at the Sedge Tor beacon his health went from
// 210 to 40 under the beacon's line). The guard holds a moment past the
// line too, for the player to see the fight again before it can land.

/** Seconds the hero stays untouchable after a scene line leaves the screen. */
export const SCENE_GRACE = 0.6;

/**
 * Seconds of guard left: full while a line holds the screen, then running
 * down by real time. The hero is untouchable while it is above zero.
 */
export function sceneGuard(left: number, holding: boolean, real: number): number {
  return holding ? SCENE_GRACE : Math.max(0, left - real);
}
