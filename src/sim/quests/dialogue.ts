// Dialogue model and the talk-menu helper the HUD uses when you talk to folk.
import { NPCS } from '../../data/roster';
import type { EliteId, FlagId, NpcId } from '../../data/roster';
import type { QuestHost } from '../host';
import type { QuestDef } from './types';

/** Folk, the odd talkative elite (Old Hush), the player, or the storyteller. */
export type Speaker = NpcId | EliteId | 'you' | 'narrator';

export interface DialogueLine {
  speaker: Speaker;
  text: string;
}

export interface Dialogue {
  id: string;
  lines: DialogueLine[];
}

/** Idle barks. The last `after` entry whose condition holds wins. */
export interface GreetingSet {
  lines: string[];
  after?: GreetingStage[];
}

export interface GreetingStage {
  flag?: FlagId;
  quest?: string;
  lines: string[];
}

export type DialogueKey = 'accept' | 'progress' | 'turnin';

/** Dialogue ids follow `<questId>.<key>`. */
export function questDialogueId(quest: string, key: DialogueKey): string {
  return `${quest}.${key}`;
}

export type ServiceKind =
  | 'shop_weapons'
  | 'shop_upgrades'
  | 'stable'
  | 'shop_packs'
  | 'inn'
  | 'shop_trinkets'
  | 'shop_market'
  | 'lift'
  | 'course';

export interface NpcService {
  job: ServiceKind;
  label: string;
}

const SERVICE_LABELS: Record<ServiceKind, string> = {
  shop_weapons: 'Browse the cart',
  shop_upgrades: 'Stoke the kiln',
  stable: 'Visit the stable',
  shop_packs: 'Look at baskets',
  inn: 'Sit by the hearth',
  shop_trinkets: 'Trade collectibles',
  shop_market: 'Browse lanterns',
  lift: 'Ride the root lift',
  course: 'Run the course',
};

/**
 * Labels for services whose action depends on the world right now (the stable
 * lends, saddles or takes in). The game fills these in; tests leave them empty.
 */
export const SERVICE_LIVE: Partial<Record<ServiceKind, () => string>> = {};

function isService(job: string): job is ServiceKind {
  return job in SERVICE_LABELS;
}

export function npcService(npc: NpcId): NpcService | null {
  const job: string = NPCS[npc].job;
  return isService(job) ? { job, label: SERVICE_LIVE[job]?.() ?? SERVICE_LABELS[job] } : null;
}

export interface NpcMenuEntry {
  kind: DialogueKey;
  quest: string;
  name: string;
  dialogue: Dialogue;
}

export interface NpcMenu {
  npc: NpcId;
  name: string;
  role: string;
  greeting: string;
  entries: NpcMenuEntry[];
  service: NpcService | null;
}

/** The slice of QuestLog the talk menu needs. */
export interface MenuSource {
  readonly host: QuestHost;
  available(npc?: NpcId): QuestDef[];
  activeIds(): string[];
  def(id: string): QuestDef | undefined;
  canTurnIn(id: string): boolean;
  isDone(id: string): boolean;
  turnInNpc(id: string): NpcId;
  dialogue(id: string): Dialogue | undefined;
  greetings(npc: NpcId): GreetingSet | undefined;
}

/** Pick the idle bark set for the current milestone. */
export function greetingLines(set: GreetingSet | undefined, src: Pick<MenuSource, 'host' | 'isDone'>): string[] {
  if (!set) return [];
  let lines = set.lines;
  for (const stage of set.after ?? []) {
    const flagOk = stage.flag === undefined || src.host.hasFlag(stage.flag);
    const questOk = stage.quest === undefined || src.isDone(stage.quest);
    if (flagOk && questOk) lines = stage.lines;
  }
  return lines;
}

function fallback(def: QuestDef, key: DialogueKey): Dialogue {
  const speaker = key === 'turnin' ? (def.turnIn ?? def.giver) : def.giver;
  const text = key === 'accept' ? def.blurb : key === 'progress' ? 'Still at it? Good. Keep going.' : 'Well done. Thank you.';
  return { id: questDialogueId(def.id, key), lines: [{ speaker, text }] };
}

/** What the talk panel should show for an NPC right now. */
export function npcMenu(npc: NpcId, log: MenuSource, rand: () => number = Math.random): NpcMenu {
  const entries: NpcMenuEntry[] = [];
  const pick = (def: QuestDef, key: DialogueKey): NpcMenuEntry => ({
    kind: key,
    quest: def.id,
    name: def.name,
    dialogue: log.dialogue(questDialogueId(def.id, key)) ?? fallback(def, key),
  });

  for (const id of log.activeIds()) {
    const def = log.def(id);
    if (!def || def.kind === 'happening') continue;
    if (log.turnInNpc(id) === npc && log.canTurnIn(id)) entries.push(pick(def, 'turnin'));
  }
  for (const def of log.available(npc)) entries.push(pick(def, 'accept'));
  for (const id of log.activeIds()) {
    const def = log.def(id);
    if (!def || def.kind === 'happening') continue;
    if (log.turnInNpc(id) === npc && log.canTurnIn(id)) continue;
    if (def.giver === npc || log.turnInNpc(id) === npc) entries.push(pick(def, 'progress'));
  }

  const lines = greetingLines(log.greetings(npc), log);
  const greeting = lines.length ? lines[Math.floor(rand() * lines.length) % lines.length] : 'Hello there.';
  return { npc, name: NPCS[npc].name, role: NPCS[npc].role, greeting, entries, service: npcService(npc) };
}
