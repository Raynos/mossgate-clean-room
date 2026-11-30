// Quest data model. Pure data: no three.js, no DOM, no sim internals.
import type {
  CourseId,
  DungeonId,
  EliteId,
  EnemyId,
  FireId,
  FireKind,
  FlagId,
  NpcId,
  PoiId,
  WeaponId,
  ZoneId,
} from '../../data/roster';

export type QuestKind = 'main' | 'side' | 'course' | 'happening';

/** 1 = bronze, 2 = silver, 3 = gold. */
export type Medal = 1 | 2 | 3;

interface ObjectiveBase {
  /** Tracker text. When omitted the engine writes one from the roster. */
  text?: string;
}

/**
 * Kill enemies. With `elite` only that elite counts. With `enemy` only that
 * kind counts (elites of that kind included). With neither, any kill counts.
 */
export interface KillObjective extends ObjectiveBase {
  type: 'kill';
  enemy?: EnemyId;
  elite?: EliteId;
  count: number;
  zone?: ZoneId;
  /** Only kills made with a burning weapon count. */
  onFire?: boolean;
  /** Only the rare variant counts. */
  rare?: boolean;
}

/**
 * Light fires. Matching fires are `fires` if given, else every fire in `zone`
 * and/or of `fireKind`, else every fire in the zone cube. `count` defaults to
 * the number of matching fires. Fires already lit count at step start.
 *
 * `relight: true` is for Mistfall: only fires relit during the step count
 * (a `fireLit` with `first: false`, or any `fireLit` after a `fireSnuffed`),
 * and a counted fire that is snuffed again stops counting.
 */
export interface LightObjective extends ObjectiveBase {
  type: 'light';
  fires?: FireId[];
  zone?: ZoneId;
  fireKind?: FireKind;
  count?: number;
  relight?: boolean;
}

/** Talk to an NPC. `deliver` items are taken from the pack when they talk. */
export interface TalkObjective extends ObjectiveBase {
  type: 'talk';
  npc: NpcId;
  deliver?: ItemStack;
}

export interface ReachObjective extends ObjectiveBase {
  type: 'reach';
  poi: PoiId;
}

export interface FlagObjective extends ObjectiveBase {
  type: 'flag';
  flag: FlagId;
}

/**
 * Hold `count` of an item, counted live through the host. With `consume`
 * the items are taken when the step completes (at turn-in for the last step).
 */
export interface CollectObjective extends ObjectiveBase {
  type: 'collect';
  item: string;
  count: number;
  consume?: boolean;
}

/**
 * Finish a course (optionally at a medal). Without `course`, counts how many
 * different courses meet `medal`; `count` (default 1) is how many are needed.
 */
export interface CourseObjective extends ObjectiveBase {
  type: 'course';
  course?: CourseId;
  medal?: Medal;
  count?: number;
}

export interface ArenaObjective extends ObjectiveBase {
  type: 'arena';
  ring: number;
}

export interface DungeonObjective extends ObjectiveBase {
  type: 'dungeon';
  dungeon: DungeonId;
}

export interface LevelObjective extends ObjectiveBase {
  type: 'level';
  level: number;
}

export type ObjectiveDef =
  | KillObjective
  | LightObjective
  | TalkObjective
  | ReachObjective
  | FlagObjective
  | CollectObjective
  | CourseObjective
  | ArenaObjective
  | DungeonObjective
  | LevelObjective;

export type ObjectiveType = ObjectiveDef['type'];

export interface StepDef {
  /** Tracker line for the step. */
  text: string;
  /** Map / compass target. Falls back to the NPC of a pending talk objective. */
  where?: PoiId;
  objectives: ObjectiveDef[];
  /** Dialogue id played when the step starts. */
  onStart?: string;
  /** Dialogue id played when the step is done. */
  onDone?: string;
}

export interface ItemStack {
  item: string;
  count: number;
}

export interface QuestRewards {
  xp: number;
  acorns: number;
  items?: ItemStack[];
  weapon?: WeaponId;
}

export interface QuestDef {
  id: string;
  name: string;
  giver: NpcId;
  /** Defaults to the giver. */
  turnIn?: NpcId;
  kind: QuestKind;
  minLevel: number;
  requires?: string[];
  steps: StepDef[];
  rewards: QuestRewards;
  /** One or two sentences for the quest log. */
  blurb: string;
  /** Items handed over when the quest is accepted (letters, parcels...). */
  startItems?: ItemStack[];
}

/** A key item invented by quest content, for the sim's item table. */
export interface QuestItemDef {
  name: string;
  blurb: string;
  /** Key items cannot be sold or dropped. */
  key: boolean;
  /** Where it comes from. */
  source: string;
}
