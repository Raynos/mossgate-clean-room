// The unstuck facility (docs/SAVES.md): the hero is never left stuck in the land.
//
// Every frame the watch (openground.ts StuckWatch) looks for a stuck state and, once it has
// lasted, sets the hero down: buried in a solid, wedged, caught in a crease, held under
// water or trapped (pushed and going nowhere, neverstuck.ts) -> the nearest open ground the
// hero can reach (out to 10 m, never through a wall or a gate), else the last safe spot,
// else the respawn fire; out of the world or fallen through the land -> the last safe
// spot, else the respawn fire; a NaN position -> the respawn fire. A safe spot is used only
// if it is still open ground. (player.ts keeps its own gentler rule for a walker held two
// seconds against a post or a bank; this is the net under it.)
//
// The Unstuck button in the menu (win-menu.ts) asks for the same: the nearest open ground
// with a clear way to it, then any it can reach; pressed again within a few seconds, or
// with nowhere near to go, the respawn fire. On the boar or a glide it lets go first; on a
// lift, a rail, a course or in a scene it answers "Not now" (the ride would undo it).
import type { Game, GameSystem } from './game';
import { nearestOpenGround, openGround, StuckWatch, type Spot, type StuckWhy } from './openground';
import { respawnSpot, stuckWorld } from './resume';
import { FIGHT_RANGE, RIDING } from './roadback';

/** A second press within this many seconds goes to the fire. */
export const AGAIN_SECS = 8;

const SAY: Record<StuckWhy, string> = {
  nan: 'Lost your footing: you wake by the fire',
  bounds: 'Back from the edge of the world',
  fell: 'Back up out of the ground',
  buried: 'Out of the rock',
  wedged: 'Out of the gap',
  crease: 'Out of the crease',
  drowned: 'Up out of the water',
  trapped: 'Out of the snag',
};

export class Unstuck implements GameSystem {
  readonly watch: StuckWatch;
  private lastPress = -1e9;
  private clock = 0;
  private placed = 0;

  constructor(private g: Game) {
    this.watch = new StuckWatch(stuckWorld(g));
  }

  update(dt: number, real: number): void {
    this.clock += real;
    const g = this.g, p = g.player;
    if (!p || dt <= 0) return;
    // put somewhere by anything (a wake, a respawn, the road, a ride let go): nothing near here is safe yet
    if (p.placed !== this.placed) { this.placed = p.placed; this.watch.moved(); }
    const why = this.watch.check(dt, {
      pos: p.pos, vel: p.vel, grounded: p.grounded, swimming: p.swimming, pushing: p.pushing,
      held: !!p.override || p.frozen || !p.alive || g.paused, stick: p.stick, jump: p.jumped,
    });
    if (why) this.free(why);
  }

  /** Where the hero goes for a stuck state, by the rules above. */
  target(why: StuckWhy): { at: Spot & { yaw?: number }; how: 'near' | 'safe' | 'fire' } {
    const g = this.g, p = g.player.pos, w = stuckWorld(g);
    if (why === 'buried' || why === 'wedged' || why === 'crease' || why === 'drowned' || why === 'trapped') {
      // (wedged, in a crease or trapped, the spot itself may test open: look round it, not at it; and only
      // where the hero could get to, never through a wall or a gate)
      const near = nearestOpenGround(w, p.x, p.y, p.z, { minR: why === 'buried' || why === 'drowned' ? 0 : 0.6, reach: true });
      if (near) return { at: near, how: 'near' };
      // wedged in the air: back on the ground the hero last stood on
      const back = this.watch.pending;
      if (why === 'wedged' && back && openGround(w, back.x, back.y, back.z)) return { at: back, how: 'safe' };
    }
    // (still open ground now: a lid that opened, a bar that closed since)
    const safe = this.watch.lastSafe;
    if (why !== 'nan' && safe && openGround(w, safe.x, safe.y, safe.z)) return { at: safe, how: 'safe' };
    return { at: respawnSpot(g), how: 'fire' };
  }

  private free(why: StuckWhy): void {
    const g = this.g, from = fmt(g.player.pos), { at, how } = this.target(why);
    this.put(at);
    console.info(`unstuck: ${why} at ${from} -> ${how} ${fmt(at)}`);
    g.bus.emit('toast', { text: how === 'fire' ? 'You wake by the fire' : SAY[why], kind: 'info' });
  }

  private put(at: Spot & { yaw?: number }): void {
    const p = this.g.player;
    p.teleport(at.x, at.y, at.z, at.yaw ?? p.yaw);
    this.watch.reset();
  }

  /**
   * The menu's Unstuck button. Null when the hero was moved; otherwise why not. The first press sets you
   * on the nearest open ground (a clear way to it first, then any); a second press within AGAIN_SECS, or
   * nowhere near, wakes you by your respawn fire (not in the middle of a fight, unless there is nowhere else).
   */
  press(): string | null {
    const g = this.g, p = g.player;
    if (!p.alive) return 'Not now.';
    // a ride holds the body and would carry it straight back: the boar and the thistledown let go (and the hero
    // is set down below); a lift, a rail, a course or a scene does not, so the menu says so instead of moving you
    if (p.override) g.travel?.release();
    if (p.override) return RIDING;
    const again = this.clock - this.lastPress < AGAIN_SECS;
    this.lastPress = this.clock;
    const w = stuckWorld(g), x = p.pos.x, y = p.pos.y, z = p.pos.z;
    const near = again ? null
      : nearestOpenGround(w, x, y, z, { minR: 0.6, clear: true }) ?? nearestOpenGround(w, x, y, z, { minR: 0.6, reach: true });
    if (near) { this.put(near); return null; }
    if (again) {
      for (const e of g.foes.combat.enemies) {
        if (e.state !== 'dead' && e.aggro && Math.hypot(e.x - x, e.z - z) < FIGHT_RANGE) return 'Not in the middle of a fight.';
      }
    }
    this.put(respawnSpot(g));
    g.bus.emit('toast', { text: 'You wake by the fire', kind: 'info' });
    return null;
  }
}

const fmt = (p: Spot) => `(${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)})`;
