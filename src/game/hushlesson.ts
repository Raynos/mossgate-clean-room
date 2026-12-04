// Old Hush's lesson (PLAYTHROUGH-R1 problem 57): out of the Cold Hearth's light he is cloaked and blows do 30%,
// and a fight that drifts north out of the light goes on and on with nothing saying why. One line teaches it:
// when the fight starts, and once more the first time a blow lands on him cloaked after that line has gone.
// The fight's rules are combat's (combat/hush.ts); this only speaks.
import type { Game, GameSystem } from './game';

export const HUSH_LINE = 'Light the Cold Hearth and fight Old Hush in its light. Out of it he is cloaked, and your blows barely touch him.';
/** The reminder waits this long after the first line, so the two never stand back to back. */
export const HUSH_AGAIN_AFTER = 8;

/** When the line speaks, for one fight at a time (pure: the clock is passed in). */
export class HushLessonRule {
  private startT = -1;
  private reminded = false;

  /** Old Hush rose: a new fight. True: say the line. */
  start(t: number): boolean {
    this.startT = t;
    this.reminded = false;
    return true;
  }

  /** A blow landed on him. True: say the line again (once a fight). */
  hit(t: number, cloaked: boolean): boolean {
    if (this.startT < 0 || this.reminded || !cloaked || t - this.startT < HUSH_AGAIN_AFTER) return false;
    this.reminded = true;
    return true;
  }

  /** He fell or went back to sleep. */
  end(): void { this.startT = -1; }
}

export class HushLesson implements GameSystem {
  private rule = new HushLessonRule();
  private t = 0;

  constructor(private g: Game) {
    const ev = g.foes.combat.events;
    const say = (): void => { g.bus.emit('toast', { text: HUSH_LINE, kind: 'warn' }); };
    ev.on('spawned', ({ enemy }) => { if (enemy.elite === 'oldhush' && this.rule.start(this.t)) say(); });
    // (shielded is how combat marks his cloak; it has no separate "cloaked" flag on the enemy)
    ev.on('enemyHit', ({ hit }) => { if (hit.enemy.elite === 'oldhush' && this.rule.hit(this.t, !!hit.enemy.shielded)) say(); });
    ev.on('enemyDied', ({ enemy }) => { if (enemy.elite === 'oldhush') this.rule.end(); });
    ev.on('removed', ({ enemy }) => { if (enemy.elite === 'oldhush') this.rule.end(); });
  }

  update(dt: number): void { this.t += dt; }
}
