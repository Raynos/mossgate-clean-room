// Public surface of the quest system.
import type { QuestHost } from '../host';
import { DIALOGUES, GREETINGS, QUESTS } from './content';
import { QuestLog } from './engine';

export { QuestLog, medalFor, objectiveNeed, objectiveText, stepTargets } from './engine';
export type { ActiveQuest, NpcMarker, ObjectiveProgress, QuestLogState, QuestStatus, SceneListener, Waypoint } from './engine';
export { npcMenu, npcService, greetingLines, questDialogueId, SERVICE_LIVE } from './dialogue';
export type { Dialogue, DialogueKey, DialogueLine, GreetingSet, NpcMenu, NpcMenuEntry, NpcService, Speaker } from './dialogue';
export type * from './types';
export { DIALOGUES, EPILOGUE_DIALOGUE, GREETINGS, MAIN_QUEST_IDS, QUEST_ITEMS, QUESTS } from './content';

/** The quest log with all of Mossgate Hollow's quests and dialogue loaded. */
export function createQuestLog(host: QuestHost): QuestLog {
  return new QuestLog(host, QUESTS, { dialogues: DIALOGUES, greetings: GREETINGS });
}
