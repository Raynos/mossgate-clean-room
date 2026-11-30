// Authoring helper: a quest and its dialogue written side by side.
import type { Dialogue, DialogueLine, Speaker } from '../dialogue';
import type { QuestDef } from '../types';

/** A plain string is spoken by the quest's giver (turn-in NPC for `turnin`). */
export type Line = string | readonly [Speaker, string];

export interface QuestScript {
  accept: Line[];
  progress: Line[];
  turnin: Line[];
  /** Extra scenes, registered as `<questId>.<key>`. Default speaker: narrator. */
  scenes?: Record<string, Line[]>;
}

export interface QuestEntry extends QuestDef {
  talk: QuestScript;
}

function lines(list: Line[], speaker: Speaker): DialogueLine[] {
  return list.map((l) => (typeof l === 'string' ? { speaker, text: l } : { speaker: l[0], text: l[1] }));
}

/**
 * Split entries into quest defs and dialogues. Step `onStart` / `onDone`
 * ids that begin with '.' are relative to the quest (".fall" → "q.fall").
 */
export function build(entries: QuestEntry[]): { quests: QuestDef[]; dialogues: Record<string, Dialogue> } {
  const quests: QuestDef[] = [];
  const dialogues: Record<string, Dialogue> = {};
  const add = (id: string, list: Line[], speaker: Speaker): void => {
    dialogues[id] = { id, lines: lines(list, speaker) };
  };
  for (const { talk, ...def } of entries) {
    const rel = (s: string | undefined): string | undefined => (s && s.startsWith('.') ? `${def.id}${s}` : s);
    quests.push({ ...def, steps: def.steps.map((s) => ({ ...s, onStart: rel(s.onStart), onDone: rel(s.onDone) })) });
    if (talk.accept.length) add(`${def.id}.accept`, talk.accept, def.giver);
    if (talk.progress.length) add(`${def.id}.progress`, talk.progress, def.giver);
    if (talk.turnin.length) add(`${def.id}.turnin`, talk.turnin, def.turnIn ?? def.giver);
    for (const [key, list] of Object.entries(talk.scenes ?? {})) add(`${def.id}.${key}`, list, 'narrator');
  }
  return { quests, dialogues };
}
