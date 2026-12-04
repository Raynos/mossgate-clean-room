// Hints once (docs/REVIEW-R1.md U11): the logic half. Each tip shows once, when it first matters,
// then retires for the save (hud.ts keeps a `tip:<id>` flag in the save). A tip the player has
// already acted on retires without ever showing.

export type TipId = 'move' | 'look' | 'talk' | 'fire' | 'dodge' | 'bow' | 'mount' | 'glide';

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
}

export interface Tip { title: string; text: string }

export const TIP_ORDER: TipId[] = ['move', 'look', 'talk', 'fire', 'dodge', 'bow', 'mount', 'glide'];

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
  }
}

/** It is the moment this tip is for. */
export function tipDue(id: TipId, f: TipFacts): boolean {
  switch (id) {
    case 'move': return f.since > 2.5;
    case 'look': return f.since > 9 && f.walked > 3;
    case 'talk': return !!f.prompt && /^talk/i.test(f.prompt);
    case 'fire': return f.flame;
    case 'dodge': return f.fight;
    case 'bow': return !!f.ranged && !f.fight;
    case 'mount': return f.canMount && !f.fight;
    case 'glide': return f.seed;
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
    // in a fight only the fight's own tip may speak
    if (!due && tipDue(id, f) && (!f.fight || id === 'dodge')) due = id;
  }
  return { retire, due };
}
