// Says once when Osier's next basket or one of Maeve's weapon tiers is in reach (src/sim/nudges.ts).
import { nudgeStep } from '../sim/nudges';
import type { Game, GameSystem } from './game';

export class ShopNudge implements GameSystem {
  private t = 0;
  constructor(private g: Game) {}

  update(_dt: number, real: number): void {
    this.t -= real;
    if (this.t > 0) return;
    this.t = 1;
    const g = this.g;
    // not over a talk, a window or the end of a life: it waits for the next look
    if (g.windows?.isOpen || g.sim.isDead()) return;
    const n = nudgeStep(g.sim);
    if (n) g.bus.emit('toast', { text: n.text, kind: 'quest' });
  }
}
