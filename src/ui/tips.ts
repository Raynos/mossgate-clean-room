// Hints once (docs/REVIEW-R1.md U11): the logic half. Each tip shows once, when it first matters,
// then retires for the save (hud.ts keeps a `tip:<id>` flag in the save). A tip the player has
// already acted on retires without ever showing.

export type TipId = 'move' | 'look' | 'talk' | 'fire' | 'dodge' | 'bow' | 'mount' | 'glide' | 'hide' | 'mist' | 'riposte' | 'open' | 'arc';

export interface TipFacts {
  touch: boolean;
  /** seconds of play since the HUD came up */
  since: number;
  /** metres walked since the HUD came up */
  walked: number;
  /** the camera has been turned by hand */
  looked: boolean;
  /** the act prompt's label, if one shows */
  prompt: string | null;
  flame: boolean;
  fight: boolean;
  /** a dodge was pressed */
  dodged: boolean;
  /** the ranged weapon owned, if any, and whether it is drawn */
  ranged: string | null;
  drawn: boolean;
  canMount: boolean;
  riding: boolean;
  /** a thistle head held, and gliding under it */
  seed: boolean;
  gliding: boolean;
  /** a course is running (and with it any weapon lent for it): only the course's own tips speak */
  course?: boolean;
  /** the answer the fight asks for right now (Foes.lesson, src/game/combat/lessons.ts) */
  answer?: 'hide' | 'mist' | 'riposte' | 'open' | null;
  /** standing in the Nine Wicks with the Great Barrow's one sweep still to do */
  arc?: boolean;
}

export interface Tip { title: string; text: string }

export const TIP_ORDER: TipId[] = ['move', 'look', 'talk', 'fire', 'dodge', 'bow', 'mount', 'glide', 'hide', 'mist', 'riposte', 'open', 'arc'];

/** Tips that may speak on a course: drawing the bow (the archery green lends one) and drifting. */
export const COURSE_TIPS: ReadonlySet<TipId> = new Set<TipId>(['bow', 'glide']);

/** Tips that may speak in a fight: the roll, and each answer a foe asks for. */
export const FIGHT_TIPS: ReadonlySet<TipId> = new Set<TipId>(['dodge', 'hide', 'mist', 'riposte', 'open']);

export function tipText(id: TipId, f: Pick<TipFacts, 'touch' | 'ranged'>): Tip {
  const t = f.touch, w = (f.ranged ?? 'bow').replace(/^long/, '');
  switch (id) {
    case 'move': return { title: 'Walk', text: t ? 'Put a thumb down on the left and drag to walk.' : '<b>W A S D</b> to walk.' };
    case 'look': return { title: 'Look', text: t ? 'Drag on the right of the screen to look round.' : 'Move the mouse to look round.' };
    case 'talk': return { title: 'Talk', text: t ? 'Tap the prompt to talk.' : 'Press <b>E</b> to talk.' };
    case 'fire': return { title: 'The flame', text: 'Your staff carries the flame for a while. Take it to a cold brazier and light it.' };
    case 'dodge': return { title: 'Roll', text: t ? 'Tap the roll button to tumble out of a blow.' : '<b>Shift</b> rolls you out of a blow.' };
    case 'bow': return { title: 'Draw', text: t ? `Tap the swap button to draw your ${w}; drag the fire button to aim.` : `<b>R</b> draws your ${w}. Hold the left button to draw, let go to loose.` };
    case 'mount': return { title: 'The boar', text: t ? 'Tap the boar button to whistle him up.' : 'Press <b>F</b> to whistle up your boar.' };
    case 'glide': return { title: 'Thistledown', text: t ? 'Jump, then tap jump again in the air to drift.' : 'Jump, then press <b>Space</b> again in the air to drift.' };
    case 'hide': return { title: 'Hard hide', text: t ? 'Light blows glance off. Hold the attack button for a heavy, or hit it while it is open.' : 'Light blows glance off. Hold the left button for a heavy, or hit it while it is open.' };
    case 'mist': return { title: 'Mist', text: 'Mist shrugs off a cold staff. Take a flame from a lit brazier and it burns.' };
    case 'riposte': return { title: 'Riposte', text: t ? 'Its blade turns a light blow and cuts back. Roll, then break its guard with a held heavy.' : 'Its blade turns a light blow and cuts back. <b>Shift</b> out, then break its guard with a held heavy.' };
    case 'open': return { title: 'Open', text: 'It missed and is open: every blow lands double. Hit it now.' };
    case 'arc': return { title: 'Burning Arc', text: t ? 'The staff’s skill button spins its Burning Arc, lighting every brazier it sweeps. Holding another weapon? Take up the staff under Character, Weapons.' : 'The staff’s skill, <b>Q</b>, spins its Burning Arc, lighting every brazier it sweeps. Holding another weapon? Take up the staff under <b>C</b>, Weapons.' };
  }
}

/** It is the moment this tip is for. */
export function tipDue(id: TipId, f: TipFacts): boolean {
  switch (id) {
    case 'move': return f.since > 2.5;
    // (never over a prompt: at a course flag or a door the thing in front of you has the floor, not the camera)
    case 'look': return f.since > 9 && f.walked > 3 && !f.prompt;
    case 'talk': return !!f.prompt && /^talk/i.test(f.prompt);
    case 'fire': return f.flame;
    case 'dodge': return f.fight;
    case 'bow': return !!f.ranged && !f.fight;
    case 'mount': return f.canMount && !f.fight;
    case 'glide': return f.seed;
    case 'hide': case 'mist': case 'riposte': case 'open': return f.answer === id;
    case 'arc': return !!f.arc;
  }
}

/** The player has already done what the tip would teach: it retires unseen. */
export function tipKnown(id: TipId, f: TipFacts): boolean {
  switch (id) {
    case 'move': return f.walked > 3;
    case 'look': return f.looked;
    case 'dodge': return f.dodged;
    case 'bow': return f.drawn;
    case 'mount': return f.riding;
    case 'glide': return f.gliding;
    default: return false;
  }
}

/**
 * Each frame: which tips retire unseen, and the one tip due now (the first in order), if any.
 * `done` holds the retired ones; the caller adds to it and keeps it in the save.
 */
export function tipStep(done: ReadonlySet<TipId>, f: TipFacts): { retire: TipId[]; due: TipId | null } {
  const retire: TipId[] = [];
  let due: TipId | null = null;
  for (const id of TIP_ORDER) {
    if (done.has(id)) continue;
    if (tipKnown(id, f)) { retire.push(id); continue; }
    // in a fight only the fight's own tip may speak, and on a course only the course's
    if (!due && tipDue(id, f) && (!f.fight || FIGHT_TIPS.has(id)) && (!f.course || COURSE_TIPS.has(id))) due = id;
  }
  return { retire, due };
}
