// The Long Stair's door: the well-house in the Hollow opens on a stair down to the deep (levels 18 to 20), and a
// hero of level 1 who wandered in walked down it to their death (docs/PLAYTHROUGH-PHONE-R1.md, problem 1). So Wren
// bars the doorway until the chapter that sends you down the stair is in hand. The bar stops only a hero coming in
// from the Hollow: anyone inside the well-house or under the hills (up the stair from below, woken by a fire down
// there, carried up by the root lift) is never held by it, and walks out.
//
// The look of the bar (a rope and Wren's lantern across the door) is the lead's: read `STAIR_BAR.barred` each frame.
import type RAPIER from '@dimforge/rapier3d-compat';
import { WELL } from '../world/under';
import { stairBarBox } from './placed';
import type { Game, GameSystem } from './game';

/** The chapter that sends the hero down the Long Stair. */
export const STAIR_CHAPTER = 'main_long_stair';
/** The well-house doorway (buildWellHouse in world/under.ts): its plane, its middle, and half its opening. */
export const STAIR_DOOR = { x: WELL[0] - 2.4, z: WELL[1] - 0.3, half: 1.25 };
/** Read each frame: is the doorway barred right now (the rope and lantern across it)? */
export const STAIR_BAR = { barred: true };

/** Is the stair open to this hero: its chapter in hand or behind them? */
export function stairOpen(q: { isActive(id: string): boolean; isDone(id: string): boolean }): boolean {
  return q.isActive(STAIR_CHAPTER) || q.isDone(STAIR_CHAPTER);
}

/** Does the barred door stand solid for a hero at (x, y, z), the ground at the door being `ground`? Only for a hero
 * out in the Hollow: never inside the well-house, never below ground. */
export function barSolid(x: number, y: number, z: number, ground: number): boolean {
  const D = STAIR_DOOR;
  // inside the house (it runs 14 m east of the door and 3.5 m either side), or down the stair or under the hills
  if (x > D.x - 0.25 && x < D.x + 14 && Math.abs(z - D.z) < 3.6) return false;
  return y >= ground - 2.5;
}
/** Is a hero at (x, z) standing in the doorway, where the bar would close on them? */
export function inDoorway(x: number, z: number): boolean {
  return Math.abs(x - STAIR_DOOR.x) < 0.9 && Math.abs(z - STAIR_DOOR.z) < STAIR_DOOR.half + 0.5;
}

export class StairBar implements GameSystem {
  private body: RAPIER.Collider | null = null;
  private ground: number;
  private readonly text = 'Levels 18 to 20. Wren has barred it until you are ready.';
  /** just inside the doorway: what the view eases round to keep ahead of a hero held at the rope */
  private readonly lean = { x: STAIR_DOOR.x + 1.5, z: STAIR_DOOR.z };

  constructor(private g: Game) {
    const D = STAIR_DOOR;
    this.ground = g.world.H.h(D.x - 1, D.z);
    g.interact.add({
      id: 'stairbar', x: D.x - 1.0, y: this.ground, z: D.z, radius: 2.2, priority: 1,
      prompt: () => (STAIR_BAR.barred ? { label: 'The Long Stair', sub: this.text } : null),
      act: () => g.hud.toast(`The Long Stair: ${this.text}`),
    });
  }

  update(): void {
    const g = this.g, p = g.player.pos;
    STAIR_BAR.barred = !stairOpen(g.quests);
    const want = STAIR_BAR.barred && barSolid(p.x, p.y, p.z, this.ground);
    // (it closes behind a hero coming out only once they are a step clear of the doorway)
    if (want && !this.body && !inDoorway(p.x, p.z)) { const b = stairBarBox(STAIR_DOOR, this.ground); this.body = g.physics.addBox(b.x, b.y, b.z, b.hx, b.hy, b.hz); }
    else if (!want && this.body) { g.physics.remove(this.body); this.body = null; }
    // a hero held at the rope is seen from the yard, the door and the rope past him: with the view along the house's
    // front its boom ran into the doorway's bar and the lens closed in to a metre behind the hood
    const D = STAIR_DOOR;
    g.cam.lean = STAIR_BAR.barred && p.x < D.x && Math.hypot(p.x - (D.x - 1), p.z - D.z) < 2.2 && barSolid(p.x, p.y, p.z, this.ground) ? this.lean : null;
  }
}
