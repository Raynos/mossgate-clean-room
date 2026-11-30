// The seam between the quest engine (sim/quests) and the rest of the sim.
// The Sim façade (sim/sim.ts) implements QuestHost; the quest log only talks
// to the game through this interface and the event bus.
import type { GameBus } from '../core/events';
import type { CourseId, FireId, FlagId, WeaponId } from '../data/roster';

export interface QuestHost {
  readonly bus: GameBus;
  level(): number;
  grantXp(amount: number, source: string): void;
  grantAcorns(amount: number): void;
  /** Adds to the pack. Returns how many actually fitted. */
  grantItem(item: string, count: number): number;
  countItem(item: string): number;
  removeItem(item: string, count: number): boolean;
  unlockWeapon(weapon: WeaponId): void;
  hasFlag(flag: FlagId): boolean;
  isFireLit(id: FireId): boolean;
  litFireCount(zone?: string): number;
  courseBest(course: CourseId): number | null;
}
