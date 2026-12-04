// A HUD that rests (docs/BORROW-R1.md, borrow 3; docs/LOOK.md rule 10, "the page is quiet"): the
// logic half. What the HUD shows, from plain facts about the moment. hud.ts turns the answer into
// classes; nothing here touches the page.
//
// At rest (no fight, nothing changing) five things at most: the minimap, one objective line, the
// menu access, the thumb buttons on a touch screen, and the flame timer while a flame is carried.
// Health, experience and acorns come up in a fight, when they change, and for a few seconds after;
// then they fade. Health stays only while the hero is badly hurt.

export interface RestFacts {
  /** a foe is after the hero */
  fight: boolean;
  hp: number;
  hpMax: number;
  /** seconds since health last changed, or a fight ended (Infinity if never) */
  sinceHp: number;
  /** seconds since experience was gained or a level went up */
  sinceXp: number;
  /** seconds since the acorn count changed */
  sinceAcorns: number;
  /** seconds since the tracked quest moved (accepted, a step done, a count ticked) */
  sinceQuest: number;
  /** seconds since a zone was entered */
  sinceZone: number;
  /** seconds of flame left on the staff */
  flame: number;
  desktop: boolean;
}

export interface RestShow {
  /** the plate: level and health */
  plate: boolean;
  /** the experience hairline under health */
  xp: boolean;
  acorns: boolean;
  flame: boolean;
  /** the tracker: one objective line, or the card with the quest's name and every objective */
  tracker: 'line' | 'card';
  /** the zone's name under the minimap */
  zone: boolean;
}

/** Bars stay up this long after things settle. */
export const LINGER = 4;
/** Out of a fight the plate stays up only under this share of full health. */
export const LOW = 0.35;
/** Experience and acorns are news: up this long after they change. */
export const NEWS = 5;
/** The tracker opens out to the card this long after the quest moves. */
export const QUEST_OPEN = 8;
/** The zone's name stays this long after it is entered (a desktop keeps it under the minimap). */
export const ZONE_SHOW = 6;

export function restShow(f: RestFacts): RestShow {
  // (a hero who is merely scratched walks on with a clean page: the plate stayed up at 133 of 140 for as long as
  // the scratch did. It stays only when they are low enough that the next fight is a risk; food is offered either way)
  const low = f.hp < f.hpMax * LOW;
  const xp = f.fight || f.sinceXp < NEWS;
  const plate = f.fight || low || f.sinceHp < LINGER || xp;
  return {
    plate,
    xp,
    acorns: f.sinceAcorns < NEWS,
    flame: f.flame > 0,
    tracker: !f.fight && f.sinceQuest < QUEST_OPEN ? 'card' : 'line',
    zone: f.desktop || f.sinceZone < ZONE_SHOW,
  };
}

/**
 * How many elements a set of answers puts on screen: the minimap (its zone caption with it), the
 * objective line, the menu, the thumbs on a touch screen, then whatever else is up.
 */
export function restCount(s: RestShow, touch: boolean): number {
  return 3 + (touch ? 1 : 0) + (s.flame ? 1 : 0) + (s.plate ? 1 : 0) + (s.acorns ? 1 : 0);
}

/**
 * A desktop's row of hands (attack, heavy, flame, sling, jump, dodge, the two quick slots) rests when nothing has
 * called for it: `armed` is the seconds left since the last fight, foe in sight, course, drawn sling or key of its own.
 */
export function armsRest(f: { armed: number }): boolean {
  return f.armed <= 0;
}

// ---------------------------------------------------------------- the thumbs

/** What the one context seat on a phone holds (a button never moves; this one changes its icon). */
export type Seat = 'mount' | 'food' | 'seed' | null;

export interface SeatFacts {
  canMount: boolean;
  hp: number;
  hpMax: number;
  /** food in the quick slot */
  food: number;
  /** thistle seeds */
  seeds: number;
  /** off the ground (a seed opens into a glide) */
  airborne: boolean;
}

/**
 * The seat: a seed in the air, food when badly hurt, the boar when he can come, food when hurt
 * at all; else nothing. With the primary, dodge, jump, skill, swap and the left-hand fire this
 * keeps a phone to seven buttons at most.
 */
export function seatPick(f: SeatFacts): Seat {
  const frac = f.hpMax > 0 ? f.hp / f.hpMax : 1;
  if (f.airborne && f.seeds > 0) return 'seed';
  if (frac < 0.6 && f.food > 0) return 'food';
  if (f.canMount) return 'mount';
  if (frac < 0.999 && f.food > 0) return 'food';
  return null;
}

// ---------------------------------------------------------------- the middle and the overlaps

/** The middle of the screen belongs to the game: 30 to 70% across, 22 to 75% down. */
export const MIDDLE = { x0: 0.3, x1: 0.7, y0: 0.22, y1: 0.75 };

export interface Box { id: string; x: number; y: number; w: number; h: number }

/** Every pair of boxes that intersect by more than `slack` px each way. */
export function overlaps(boxes: Box[], slack = 1): [string, string][] {
  const out: [string, string][] = [];
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i];
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j];
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > slack && oy > slack) out.push([a.id, b.id]);
    }
  }
  return out;
}

/** The boxes that reach into the middle of a w x h screen. */
export function inMiddle(boxes: Box[], w: number, h: number): string[] {
  const m = { x: MIDDLE.x0 * w, y: MIDDLE.y0 * h, w: (MIDDLE.x1 - MIDDLE.x0) * w, h: (MIDDLE.y1 - MIDDLE.y0) * h, id: 'middle' };
  return boxes.filter((b) => overlaps([b, m]).length > 0).map((b) => b.id);
}
