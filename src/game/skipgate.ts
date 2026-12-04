// A scripted scene gives the hero back once its beat has played, as soon as the
// player asks to walk. A walk already under way when the scene began does not
// count: only a fresh one, so nobody is thrown out of a scene by the key they
// were holding as it started.

/** How long every scene keeps the hero, at least (seconds). */
export const SCENE_BEAT = 2.5;

/** The keys that mean "let me walk". */
export const WALK_KEYS: ReadonlySet<string> = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

/** Frame by frame: is the player asking to walk out of the scene? */
export class SkipGate {
  private t = 0;
  private idle = false;
  constructor(readonly beat = SCENE_BEAT) {}

  reset(): void { this.t = 0; this.idle = false; }

  /** True once the beat has played and a walk began after the scene did. */
  update(dt: number, moving: boolean): boolean {
    this.t += dt;
    if (!moving) { this.idle = true; return false; }
    return this.idle && this.t >= this.beat;
  }
}

/**
 * A scene the world plays in the talk box (no one was talked to): the player
 * walking, by key or stick, ends it once the beat has played. A key held from
 * before counts here: lighting a fire and steering away at once is the point.
 */
export function sceneLetsGo(age: number, walking: boolean, beat = SCENE_BEAT): boolean {
  return walking && age >= beat;
}
