// The look of the bar across the Long Stair's door (src/game/stairbar.ts holds the rule): a rope, a board and
// Wren's lantern stand in the well-house doorway while the stair is barred, and are taken down when it opens.
import { buildStairRope } from '../art/rigprops';
import type { Game, GameSystem } from './game';
import { STAIR_BAR, STAIR_DOOR } from './stairbar';

export class StairRope implements GameSystem {
  private model = buildStairRope();

  constructor(g: Game) {
    const D = STAIR_DOOR;
    // a step outside the door's plane, its face to the yard (the hero comes at it from the west)
    this.model.position.set(D.x - 0.35, g.world.H.h(D.x - 0.35, D.z), D.z);
    this.model.rotation.y = -Math.PI / 2;
    g.engine.scene.add(this.model);
  }

  update(): void {
    this.model.visible = STAIR_BAR.barred;
  }
}
