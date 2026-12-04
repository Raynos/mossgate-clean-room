// When the Snuffer Raid on the Gate Brazier may start, and what happens to one
// nobody answers (PLAYTHROUGH-R1 problem 53: after the ending the Hollow's
// fires were found out; the raid had started as the hero came home past the
// lit Gate Brazier, and its snuffers put out hollow_gate and hollow_pond).
//
// - It starts only while the hero is in or near the Hollow and free to answer
//   it: no talk, window, scene or card up.
// - Never in the five minutes of play after the zone-complete card.
// - A raid nobody answers (the hero walks off and stays off, or falls) ends,
//   and Wren relights every fire its snuffers put out.
// Pure rules; happenings.ts drives them.
import type { FireId } from '../data/roster';

export const RAID = {
  /** the hero within this of the Gate Brazier: in or near the Hollow */
  near: 26,
  /** seconds of play after the zone-complete card with no raid */
  endHold: 300,
  /** a hero this far from the Gate Brazier is not answering */
  away: 50,
  /** for this long, and the raid ends */
  awayFor: 15,
} as const;

/** What the raid can see of the hero this frame. */
export interface RaidView {
  /** metres from the Gate Brazier */
  dist: number;
  /** no talk, window, scene or card up; not riding, gliding or under the hills */
  free: boolean;
  /** the Gate Brazier burns */
  gateLit: boolean;
  alive: boolean;
}

export class RaidWatch {
  /** seconds of play before a raid may start (the zone-complete card) */
  hold = 0;
  /** seconds the hero has been away from a running raid */
  away = 0;
  /** fires the raid's snuffers put out */
  readonly snuffed = new Set<FireId>();

  /** The last chapter is handed in: the epilogue, the card, then five minutes of play with no raid. */
  ended(): void { this.hold = RAID.endHold; }

  /** The hold counts down only in play: not under the epilogue's talk or the card. */
  tick(dt: number, v: RaidView): void {
    if (v.free && this.hold > 0) this.hold = Math.max(0, this.hold - dt);
  }

  mayStart(v: RaidView): boolean {
    return this.hold <= 0 && v.free && v.alive && v.gateLit && v.dist <= RAID.near;
  }

  begin(): void { this.away = 0; this.snuffed.clear(); }

  /** One of the raid's snuffers put a fire out. */
  snuff(id: FireId): void { this.snuffed.add(id); }

  /** True once nobody is answering a running raid: the hero fell, or has stayed away. */
  unanswered(dt: number, v: RaidView): boolean {
    if (!v.alive) return true;
    this.away = v.dist > RAID.away ? this.away + dt : 0;
    return this.away >= RAID.awayFor;
  }

  /** The fires Wren relights when a raid ends unanswered (and forgets them). */
  relight(): FireId[] {
    const ids = [...this.snuffed];
    this.snuffed.clear();
    return ids;
  }
}
