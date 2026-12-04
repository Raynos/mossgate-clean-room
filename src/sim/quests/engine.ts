// The quest log: data-driven quests that progress by listening to the bus.
// Talks to the rest of the game only through QuestHost and the event bus.
import { COURSES, DUNGEONS, ELITES, ENEMIES, FIRES, NPCS, POIS, ZONES } from '../../data/roster';
import type { CourseId, EliteId, FireId, NpcId, PoiId } from '../../data/roster';
import type { GameEvents } from '../../core/events';
import type { QuestHost } from '../host';
import type { Dialogue, GreetingSet, MenuSource } from './dialogue';
import type { LightObjective, Medal, ObjectiveDef, QuestDef, QuestKind, StepDef } from './types';

export type QuestStatus = 'locked' | 'toolow' | 'available' | 'active' | 'ready' | 'done';
export type NpcMarker = 'none' | 'grey' | 'yellow' | 'turnin' | 'active';
/**
 * Where a quest points: a place, a person, a fire or a course by id, an elite
 * (`elite:<id>`) or the nearest camp of a kind (`kill:<kind>@<zone>`, either
 * part may be empty; a trailing `*` wants the rare). The game turns these into
 * positions (Game.locate) and points at the nearest.
 */
export type Waypoint = PoiId | NpcId | FireId | CourseId | `elite:${EliteId}` | `kill:${string}`;

export interface ObjectiveProgress {
  text: string;
  have: number;
  need: number;
  done: boolean;
}

export interface ActiveQuest {
  id: string;
  name: string;
  kind: QuestKind;
  /** Index of the current step. */
  step: number;
  steps: number;
  stepText: string;
  objectives: ObjectiveProgress[];
  ready: boolean;
  tracked: boolean;
  where: Waypoint | null;
}

/** Per-quest run state. JSON-safe. */
export interface QuestRun {
  /** Current step. Stays on the last step once every step is done. */
  step: number;
  /** The last step's objectives were all met once (announced). */
  ready?: boolean;
  have: number[];
  /** Objective index → ids counted so far (fires, courses). */
  sets: Record<string, string[]>;
}

export interface QuestLogState {
  v: 1;
  active: Record<string, QuestRun>;
  done: string[];
  tracked: string | null;
  /** Fires snuffed and not yet relit, for Mistfall relight counting. */
  snuffed: string[];
}

export interface QuestLogOptions {
  dialogues?: Record<string, Dialogue>;
  greetings?: Partial<Record<NpcId, GreetingSet>>;
}

export type SceneListener = (id: string, dialogue: Dialogue | undefined) => void;

const FIRE_IDS = Object.keys(FIRES) as FireId[];
const COURSE_IDS = Object.keys(COURSES) as CourseId[];

/** Highest medal a result earns on a course: 0 none, 1 bronze, 2 silver, 3 gold. */
export function medalFor(course: CourseId, result: number): 0 | Medal {
  const c = COURSES[course];
  const scored = 'scored' in c && c.scored === true;
  let m: 0 | Medal = 0;
  c.medals.forEach((t, i) => {
    if (scored ? result >= t : result <= t) m = (i + 1) as Medal;
  });
  return m;
}

export function matchingFires(o: LightObjective): FireId[] {
  if (o.fires) return o.fires;
  return FIRE_IDS.filter((f) => (!o.zone || FIRES[f].zone === o.zone) && (!o.fireKind || FIRES[f].kind === o.fireKind));
}

export function objectiveNeed(o: ObjectiveDef): number {
  switch (o.type) {
    case 'kill':
    case 'collect':
      return o.count;
    case 'light':
      return o.count ?? matchingFires(o).length;
    case 'course':
      return o.count ?? 1;
    default:
      return 1;
  }
}

const MEDAL_NAMES = ['', 'bronze', 'silver', 'gold'] as const;

export function objectiveText(o: ObjectiveDef): string {
  if (o.text) return o.text;
  switch (o.type) {
    case 'kill': {
      const where = o.zone ? ` in ${ZONES[o.zone].name}` : '';
      const fire = o.onFire ? ' with a burning weapon' : '';
      if (o.elite) return `Beat ${ELITES[o.elite].name}${where}${fire}`;
      if (o.enemy && o.rare) return `Hunt down ${ENEMIES[o.enemy].rare}${where}${fire}`;
      if (o.enemy) return `Beat ${o.count} ${ENEMIES[o.enemy].name}${o.count === 1 ? '' : 's'}${where}${fire}`;
      return `Beat ${o.count} foes${where}${fire}`;
    }
    case 'light': {
      const fires = matchingFires(o);
      const verb = o.relight ? 'Relight' : 'Light';
      if (fires.length === 1) return `${verb} the ${FIRES[fires[0]].name.replace(/^The /, '')}`;
      if (o.zone) return `${verb} fires in ${ZONES[o.zone].name}`;
      return `${verb} the fires`;
    }
    case 'talk':
      return `Talk to ${NPCS[o.npc].name}`;
    case 'reach':
      return `Find ${POIS[o.poi].name}`;
    case 'flag':
      return o.flag.replace(/_/g, ' ');
    case 'collect':
      return `Gather ${o.item.replace(/_/g, ' ')}`;
    case 'course': {
      const medal = o.medal ? ` for ${MEDAL_NAMES[o.medal]}` : '';
      if (o.course) return `Run ${COURSES[o.course].name}${medal}`;
      return `Earn ${o.count ?? 1} ${MEDAL_NAMES[o.medal ?? 1]} medals`;
    }
    case 'arena':
      return `Clear Thornring ${o.ring}`;
    case 'dungeon':
      return `Clear ${DUNGEONS[o.dungeon].name}`;
    case 'level':
      return `Reach level ${o.level}`;
  }
}

/**
 * The places a step can be worked on: each open objective's own targets
 * (unlit fires, folk, places, elites, camps, courses), plus the step's `where`
 * when an open objective has no place of its own (flags, dungeons, levels).
 */
export function stepTargets(step: StepDef, done: (o: ObjectiveDef, i: number) => boolean = () => false, got: (i: number) => readonly string[] = () => []): Waypoint[] {
  const out: Waypoint[] = [];
  let needWhere = false;
  step.objectives.forEach((o, i) => {
    if (done(o, i)) return;
    switch (o.type) {
      case 'talk': out.push(o.npc); break;
      case 'reach': out.push(o.poi); break;
      case 'light': for (const f of matchingFires(o)) if (!got(i).includes(f)) out.push(f); break;
      case 'kill':
        if (o.elite) out.push(`elite:${o.elite}`);
        else if (o.enemy || o.zone) out.push(`kill:${o.enemy ?? ''}@${o.zone ?? ''}${o.rare ? '*' : ''}`);
        else needWhere = true;
        break;
      case 'course':
        if (o.course) out.push(o.course);
        else needWhere = true;
        break;
      case 'collect': {
        // what you gather comes off the foes the step sends you after: their camp, even once the count is
        // met (four warts can take more than eight toads)
        const kills = step.objectives.filter((k): k is Extract<ObjectiveDef, { type: 'kill' }> => k.type === 'kill' && !k.elite && !!(k.enemy || k.zone));
        if (!kills.length) needWhere = true;
        for (const k of kills) out.push(`kill:${k.enemy ?? ''}@${k.zone ?? ''}${k.rare ? '*' : ''}`);
        break;
      }
      default:
        needWhere = true;
    }
  });
  if (step.where && (needWhere || !out.length)) out.push(step.where);
  return [...new Set(out)];
}

/** Objectives whose progress is a set of ids (fires, courses). */
function usesSet(o: ObjectiveDef): boolean {
  return o.type === 'light' || o.type === 'course';
}

function courseOk(o: Extract<ObjectiveDef, { type: 'course' }>, course: CourseId, result: number): boolean {
  if (o.course && o.course !== course) return false;
  return o.medal === undefined || medalFor(course, result) >= o.medal;
}

export class QuestLog implements MenuSource {
  readonly host: QuestHost;
  private readonly defs = new Map<string, QuestDef>();
  private readonly order: QuestDef[];
  private readonly dialogues: Record<string, Dialogue>;
  private readonly greetingSets: Partial<Record<NpcId, GreetingSet>>;
  private state: QuestLogState = { v: 1, active: {}, done: [], tracked: null, snuffed: [] };
  private known = new Set<string>();
  private readonly offs: (() => void)[] = [];
  private readonly sceneListeners = new Set<SceneListener>();
  /**
   * Picks one of a step's targets (the game sets this to "the nearest one that
   * exists in the world"). Without it, the first target is used.
   */
  chooser: ((targets: Waypoint[]) => Waypoint | null) | null = null;

  constructor(host: QuestHost, defs: readonly QuestDef[], opts: QuestLogOptions = {}) {
    this.host = host;
    this.order = [...defs];
    for (const d of defs) {
      if (this.defs.has(d.id)) throw new Error(`duplicate quest id ${d.id}`);
      this.defs.set(d.id, d);
    }
    this.dialogues = opts.dialogues ?? {};
    this.greetingSets = opts.greetings ?? {};
    this.known = new Set(this.available().map((q) => q.id));
    this.listen();
  }

  dispose(): void {
    for (const off of this.offs.splice(0)) off();
    this.sceneListeners.clear();
  }

  // ------------------------------------------------------------ queries

  def(id: string): QuestDef | undefined {
    return this.defs.get(id);
  }

  all(): readonly QuestDef[] {
    return this.order;
  }

  dialogue(id: string): Dialogue | undefined {
    return this.dialogues[id];
  }

  greetings(npc: NpcId): GreetingSet | undefined {
    return this.greetingSets[npc];
  }

  turnInNpc(id: string): NpcId {
    const d = this.need(id);
    return d.turnIn ?? d.giver;
  }

  isDone(id: string): boolean {
    return this.state.done.includes(id);
  }

  isActive(id: string): boolean {
    return id in this.state.active;
  }

  activeIds(): string[] {
    return Object.keys(this.state.active);
  }

  status(id: string): QuestStatus {
    const d = this.need(id);
    if (this.isDone(id)) return 'done';
    if (this.isActive(id)) return this.canTurnIn(id) ? 'ready' : 'active';
    if (!(d.requires ?? []).every((r) => this.isDone(r))) return 'locked';
    return this.host.level() >= d.minLevel ? 'available' : 'toolow';
  }

  /** Quests you could take now (happenings excluded: the world starts those). */
  available(npc?: NpcId): QuestDef[] {
    return this.sorted(this.order.filter((d) => d.kind !== 'happening' && (!npc || d.giver === npc) && this.status(d.id) === 'available'));
  }

  /** Quests whose prerequisites are met but you are too low for (grey "!"). */
  lockedFor(npc?: NpcId): QuestDef[] {
    return this.sorted(this.order.filter((d) => d.kind !== 'happening' && (!npc || d.giver === npc) && this.status(d.id) === 'toolow'));
  }

  markerFor(npc: NpcId): NpcMarker {
    let active = false;
    for (const id of this.activeIds()) {
      const d = this.need(id);
      if (d.kind === 'happening') continue;
      if (this.turnInNpc(id) === npc && this.canTurnIn(id)) return 'turnin';
      if (this.pendingTalk(id) === npc) return 'turnin';
      if (d.giver === npc || this.turnInNpc(id) === npc) active = true;
    }
    if (this.available(npc).length) return 'yellow';
    if (active) return 'active';
    if (this.lockedFor(npc).length) return 'grey';
    return 'none';
  }

  active(): ActiveQuest[] {
    return this.activeIds().map((id) => this.describe(id));
  }

  describe(id: string): ActiveQuest {
    const d = this.need(id);
    const run = this.run(id);
    const ready = this.canTurnIn(id);
    const at = Math.min(run.step, d.steps.length - 1);
    const step = d.steps[at];
    const objectives = step.objectives.map((o, i) => {
      const need = objectiveNeed(o);
      const have = this.have(id, o, i);
      return { text: objectiveText(o), have, need, done: have >= need };
    });
    const stepText = ready ? `Return to ${NPCS[this.turnInNpc(id)].name}` : step.text;
    return {
      id,
      name: d.name,
      kind: d.kind,
      step: at,
      steps: d.steps.length,
      stepText,
      objectives,
      ready,
      tracked: this.state.tracked === id,
      where: this.waypointFor(id),
    };
  }

  canTurnIn(id: string): boolean {
    const run = this.state.active[id];
    if (!run) return false;
    const d = this.need(id);
    const last = d.steps.length - 1;
    if (run.step < last) return false;
    const step = d.steps[last];
    const turnIn = this.turnInNpc(id);
    return step.objectives.every((o, i) => {
      if (this.have(id, o, i) >= objectiveNeed(o)) return true;
      return o.type === 'talk' && o.npc === turnIn && !o.deliver;
    });
  }

  get tracked(): string | null {
    return this.state.tracked;
  }

  /**
   * What to do with nothing in hand: the main chain's next chapter, whether it waits on you or on your
   * level, and (when it is your level) a side quest worth taking meanwhile.
   */
  nextUp(): { def: QuestDef; low: boolean; side: QuestDef | null } | null {
    const def = this.order.find((d) => d.kind === 'main' && !this.isDone(d.id) && !this.isActive(d.id));
    if (!def) return null;
    const st = this.status(def.id);
    if (st === 'available') return { def, low: false, side: null };
    if (st !== 'toolow') return null;
    return { def, low: true, side: this.suggestSide() };
  }

  /**
   * The side quest to suggest while the next chapter is out of reach: the one
   * pitched nearest your level (it pays the most), side quests before courses
   * and happenings, the quest log's own order breaking ties.
   */
  suggestSide(): QuestDef | null {
    const lvl = this.host.level();
    const rank = (d: QuestDef): number => (d.kind === 'side' ? 0 : 1);
    let best: QuestDef | null = null;
    for (const d of this.available()) {
      if (d.kind === 'main' || d.minLevel > lvl) continue;
      if (!best || d.minLevel > best.minLevel || (d.minLevel === best.minLevel && rank(d) < rank(best))) best = d;
    }
    return best;
  }

  track(id: string | null): boolean {
    if (id !== null && !this.isActive(id)) return false;
    this.state.tracked = id;
    return true;
  }

  currentWaypoint(): Waypoint | null {
    return this.state.tracked ? this.waypointFor(this.state.tracked) : null;
  }

  /** Fraction of the main quest done, counting steps inside the current chapter. */
  mainQuestProgress(): number {
    const mains = this.order.filter((d) => d.kind === 'main');
    if (!mains.length) return 0;
    let sum = 0;
    for (const d of mains) {
      if (this.isDone(d.id)) sum += 1;
      else if (this.isActive(d.id)) {
        const run = this.run(d.id);
        sum += (run.ready ? d.steps.length : run.step) / (d.steps.length + 1);
      }
    }
    return sum / mains.length;
  }

  onScene(fn: SceneListener): () => void {
    this.sceneListeners.add(fn);
    return () => this.sceneListeners.delete(fn);
  }

  // ------------------------------------------------------------ actions

  accept(id: string): boolean {
    const d = this.defs.get(id);
    if (!d || this.status(id) !== 'available') return false;
    this.state.active[id] = { step: 0, have: [], sets: {} };
    this.known.delete(id);
    for (const s of d.startItems ?? []) this.host.grantItem(s.item, s.count);
    this.emit('questAccepted', { quest: id });
    if (d.kind !== 'happening') this.toast(`Quest accepted: ${d.name}`, 'quest');
    // what you just asked someone for is what you want to follow, over a happening the world took up for you;
    // and a happening the world takes up (rain at the shrine, a raid on the gate) does not take the tracker from
    // a next chapter waiting on you: nothing tracked there means "go to its giver" (pickTracked)
    const was = this.state.tracked ? this.defs.get(this.state.tracked) : undefined;
    const waiting = d.kind === 'happening' && !was && this.nextUp()?.low === false;
    if ((!was && !waiting) || d.kind === 'main' || (was?.kind === 'happening' && d.kind !== 'happening')) this.state.tracked = id;
    this.startStep(id);
    this.advance(id);
    return true;
  }

  /** Drop an active quest (e.g. a happening the world called off). */
  abandon(id: string): boolean {
    if (!this.isActive(id)) return false;
    delete this.state.active[id];
    if (this.state.tracked === id) this.state.tracked = this.pickTracked();
    this.refreshAvailable();
    return true;
  }

  turnIn(id: string): boolean {
    if (!this.canTurnIn(id)) return false;
    const d = this.need(id);
    const last = d.steps[d.steps.length - 1];
    this.consume(last);
    delete this.state.active[id];
    this.state.done.push(id);
    if (this.state.tracked === id) this.state.tracked = this.pickTracked();

    const r = d.rewards;
    if (r.xp > 0) this.host.grantXp(r.xp, `quest:${id}`);
    if (r.acorns > 0) this.host.grantAcorns(r.acorns);
    for (const s of r.items ?? []) this.host.grantItem(s.item, s.count);
    if (r.weapon) this.host.unlockWeapon(r.weapon);

    this.emit('questCompleted', { quest: id });
    this.toast(`${d.kind === 'main' ? 'Chapter complete' : 'Quest complete'}: ${d.name}`, 'good');
    this.refreshAvailable();
    return true;
  }

  // ------------------------------------------------------------ save

  serialize(): QuestLogState {
    return JSON.parse(JSON.stringify(this.state)) as QuestLogState;
  }

  restore(raw: unknown): void {
    const next: QuestLogState = { v: 1, active: {}, done: [], tracked: null, snuffed: [] };
    if (raw && typeof raw === 'object') {
      const r = raw as Partial<Record<keyof QuestLogState, unknown>>;
      if (Array.isArray(r.done)) next.done = r.done.filter((x): x is string => typeof x === 'string' && this.defs.has(x));
      if (Array.isArray(r.snuffed)) next.snuffed = r.snuffed.filter((x): x is string => typeof x === 'string' && x in FIRES);
      if (r.active && typeof r.active === 'object') {
        for (const [id, v] of Object.entries(r.active as Record<string, unknown>)) {
          const d = this.defs.get(id);
          if (!d || !v || typeof v !== 'object' || next.done.includes(id)) continue;
          const run = v as Partial<QuestRun>;
          const step = typeof run.step === 'number' ? Math.max(0, Math.min(d.steps.length - 1, Math.floor(run.step))) : 0;
          const have = Array.isArray(run.have) ? run.have.map((n) => (typeof n === 'number' ? n : 0)) : [];
          const sets: Record<string, string[]> = {};
          if (run.sets && typeof run.sets === 'object') {
            for (const [k, list] of Object.entries(run.sets)) {
              if (Array.isArray(list)) sets[k] = list.filter((x): x is string => typeof x === 'string');
            }
          }
          next.active[id] = { step, have, sets, ...(run.ready === true ? { ready: true } : {}) };
        }
      }
      if (typeof r.tracked === 'string' && r.tracked in next.active) next.tracked = r.tracked;
    }
    this.state = next;
    if (!this.state.tracked) this.state.tracked = this.pickTracked();
    // Live objectives (flags, fires, levels) may have moved while saved.
    for (const id of this.activeIds()) {
      this.refreshLive(id);
      this.advance(id);
    }
    this.known = new Set(this.available().map((q) => q.id));
  }

  // ------------------------------------------------------------ internals

  private need(id: string): QuestDef {
    const d = this.defs.get(id);
    if (!d) throw new Error(`unknown quest ${id}`);
    return d;
  }

  private run(id: string): QuestRun {
    const r = this.state.active[id];
    if (!r) throw new Error(`quest ${id} is not active`);
    return r;
  }

  private sorted(list: QuestDef[]): QuestDef[] {
    const rank = (d: QuestDef): number => (d.kind === 'main' ? 0 : 1);
    return list.sort((a, b) => rank(a) - rank(b) || a.minLevel - b.minLevel);
  }

  private emit<K extends keyof GameEvents>(type: K, payload: GameEvents[K]): void {
    this.host.bus.emit(type, payload);
  }

  private toast(text: string, kind: GameEvents['toast']['kind']): void {
    this.emit('toast', { text, kind });
  }

  private scene(id: string | undefined): void {
    if (!id) return;
    const dlg = this.dialogues[id];
    for (const fn of [...this.sceneListeners]) fn(id, dlg);
  }

  private pickTracked(): string | null {
    const ids = this.activeIds().filter((id) => this.need(id).kind !== 'happening');
    const main = ids.find((id) => this.need(id).kind === 'main');
    if (main) return main;
    // the next chapter waits on you: track nothing, so the tracker and the arrow name its giver, not an old errand
    const up = this.nextUp();
    if (up && !up.low) return null;
    return ids[0] ?? null;
  }

  private currentStep(id: string): StepDef | null {
    const d = this.need(id);
    const run = this.run(id);
    // (a step index past the end reads as the last step: the quest stays readable)
    return d.steps[Math.min(run.step, d.steps.length - 1)] ?? null;
  }

  private pendingTalk(id: string): NpcId | null {
    const step = this.currentStep(id);
    if (!step) return null;
    for (let i = 0; i < step.objectives.length; i++) {
      const o = step.objectives[i];
      if (o.type === 'talk' && this.have(id, o, i) < 1) return o.npc;
    }
    return null;
  }

  /**
   * Every place the current step can be worked on right now: the open
   * objectives' own targets (unlit fires, folk to talk to, places to find,
   * elites and camps to fight, courses), plus the step's `where` for open
   * objectives that have no place of their own (flags, dungeons, levels).
   */
  targets(id: string): Waypoint[] {
    if (!this.isActive(id) || this.canTurnIn(id)) return [];
    const step = this.currentStep(id);
    if (!step) return [];
    const run = this.run(id);
    return stepTargets(step, (o, i) => this.have(id, o, i) >= objectiveNeed(o), (i) => run.sets[i] ?? []);
  }

  private waypointFor(id: string): Waypoint | null {
    if (this.canTurnIn(id)) return this.turnInNpc(id);
    const step = this.currentStep(id);
    if (!step) return this.turnInNpc(id);
    const all = this.targets(id);
    const picked = all.length && this.chooser ? this.chooser(all) : null;
    return picked ?? step.where ?? all[0] ?? this.pendingTalk(id);
  }

  private have(id: string, o: ObjectiveDef, i: number): number {
    const run = this.run(id);
    const need = objectiveNeed(o);
    if (o.type === 'collect') return Math.min(need, this.host.countItem(o.item));
    if (usesSet(o)) return Math.min(need, (run.sets[i] ?? []).length);
    return Math.min(need, run.have[i] ?? 0);
  }

  private addToSet(run: QuestRun, i: number, value: string): boolean {
    const set = (run.sets[i] ??= []);
    if (set.includes(value)) return false;
    set.push(value);
    return true;
  }

  private startStep(id: string): void {
    const step = this.currentStep(id);
    if (!step) return;
    const run = this.run(id);
    run.have = step.objectives.map(() => 0);
    run.sets = {};
    this.refreshLive(id);
    this.scene(step.onStart);
  }

  /** Pull in progress the host can tell us about directly. */
  private refreshLive(id: string): void {
    const step = this.currentStep(id);
    if (!step) return;
    const run = this.run(id);
    step.objectives.forEach((o, i) => {
      switch (o.type) {
        case 'flag':
          if (this.host.hasFlag(o.flag)) run.have[i] = 1;
          break;
        case 'level':
          if (this.host.level() >= o.level) run.have[i] = 1;
          break;
        case 'light':
          if (o.relight) break;
          for (const f of matchingFires(o)) if (this.host.isFireLit(f)) this.addToSet(run, i, f);
          break;
        case 'collect':
          run.have[i] = this.have(id, o, i);
          break;
        case 'course':
          for (const c of o.course ? [o.course] : COURSE_IDS) {
            const best = this.host.courseBest(c);
            if (best !== null && courseOk(o, c, best)) this.addToSet(run, i, c);
          }
          break;
        default:
          break;
      }
    });
  }

  private consume(step: StepDef): void {
    for (const o of step.objectives) {
      if (o.type === 'collect' && o.consume) this.host.removeItem(o.item, o.count);
    }
  }

  /** Quests whose steps are being advanced right now (advance is not re-entered for them). */
  private advancing = new Set<string>();

  /**
   * Complete steps whose objectives are all done, cascading. Taking a step's
   * items fires itemLost, which lands back here: that inner call is dropped,
   * as the loop below looks at the quest again after every step. (Entered
   * twice, one step was finished twice and the index ran past the last step.)
   */
  private advance(id: string): void {
    if (this.advancing.has(id)) return;
    this.advancing.add(id);
    try {
      this.advanceSteps(id);
    } finally {
      this.advancing.delete(id);
    }
  }

  private advanceSteps(id: string): void {
    for (;;) {
      if (!this.isActive(id)) return;
      const d = this.need(id);
      const run = this.run(id);
      const last = d.steps.length - 1;
      // never past the last step, whatever got us here
      if (run.step > last) run.step = last;
      const finished = run.step;
      const step = d.steps[finished];
      const done = step.objectives.every((o, i) => this.have(id, o, i) >= objectiveNeed(o));
      if (!done) return;
      const isLast = finished === last;
      // The last step stays current (so collect counts stay live); announce once.
      if (isLast && run.ready) return;
      if (!isLast) this.consume(step);
      if (isLast) run.ready = true;
      else run.step = finished + 1;
      this.emit('questStepDone', { quest: id, step: finished });
      this.scene(step.onDone);
      if (isLast) {
        if (d.kind === 'happening') {
          this.turnIn(id);
          return;
        }
        this.toast(`${d.name}: return to ${NPCS[this.turnInNpc(id)].name}`, 'quest');
        return;
      }
      this.toast(`${d.name}: ${d.steps[run.step].text}`, 'quest');
      this.startStep(id);
    }
  }

  /** Visit each active quest's current objectives of one type. */
  private each<T extends ObjectiveDef['type']>(
    type: T,
    fn: (id: string, o: Extract<ObjectiveDef, { type: T }>, i: number, run: QuestRun) => boolean,
  ): void {
    for (const id of this.activeIds()) {
      if (!this.isActive(id)) continue;
      const step = this.currentStep(id);
      if (!step) continue;
      const run = this.run(id);
      let changed = false;
      step.objectives.forEach((o, i) => {
        if (o.type !== type) return;
        // Collect is counted live, so compare against the last snapshot.
        const before = o.type === 'collect' ? (run.have[i] ?? 0) : this.have(id, o, i);
        if (!fn(id, o as Extract<ObjectiveDef, { type: T }>, i, run)) return;
        const after = this.have(id, o, i);
        if (o.type === 'collect') run.have[i] = after;
        if (after !== before) {
          changed = true;
          this.emit('questProgress', { quest: id, step: run.step, objective: i, have: after, need: objectiveNeed(o) });
        }
      });
      if (changed || type === 'collect') this.advance(id);
    }
  }

  private bump(run: QuestRun, i: number, need: number): boolean {
    const cur = run.have[i] ?? 0;
    if (cur >= need) return false;
    run.have[i] = cur + 1;
    return true;
  }

  private refreshAvailable(): void {
    const now = this.available();
    for (const d of now) {
      if (this.known.has(d.id)) continue;
      this.known.add(d.id);
      this.emit('questAvailable', { quest: d.id });
      if (d.kind === 'main') this.toast(`New chapter: ${d.name}. See ${NPCS[d.giver].name}.`, 'quest');
    }
    this.known = new Set(now.map((d) => d.id));
  }

  private listen(): void {
    const bus = this.host.bus;
    const on = <K extends keyof GameEvents>(type: K, fn: (p: GameEvents[K]) => void): void => {
      this.offs.push(bus.on(type, fn));
    };

    on('enemyKilled', (p) =>
      this.each('kill', (_id, o, i, run) => {
        if (o.elite && p.elite !== o.elite) return false;
        if (o.enemy && p.kind !== o.enemy) return false;
        if (o.rare && p.tier !== 'rare') return false;
        if (o.zone && p.zone !== o.zone) return false;
        if (o.onFire && !p.onFire) return false;
        return this.bump(run, i, o.count);
      }),
    );

    on('fireLit', (p) => {
      const wasSnuffed = this.state.snuffed.includes(p.id);
      this.state.snuffed = this.state.snuffed.filter((f) => f !== p.id);
      this.each('light', (_id, o, i, run) => {
        if (!matchingFires(o).includes(p.id)) return false;
        if (o.relight && p.first && !wasSnuffed) return false;
        return this.addToSet(run, i, p.id);
      });
    });

    on('fireSnuffed', (p) => {
      if (!this.state.snuffed.includes(p.id)) this.state.snuffed.push(p.id);
      this.each('light', (_id, o, i, run) => {
        if (!o.relight) return false;
        const set = run.sets[i];
        if (!set || !set.includes(p.id)) return false;
        run.sets[i] = set.filter((f) => f !== p.id);
        return true;
      });
    });

    on('npcTalked', (p) =>
      this.each('talk', (_id, o, i, run) => {
        if (o.npc !== p.npc || (run.have[i] ?? 0) >= 1) return false;
        if (o.deliver) {
          if (this.host.countItem(o.deliver.item) < o.deliver.count) {
            this.toast(`You need ${o.deliver.count} × ${o.deliver.item.replace(/_/g, ' ')} for ${NPCS[o.npc].name}.`, 'warn');
            return false;
          }
          this.host.removeItem(o.deliver.item, o.deliver.count);
        }
        run.have[i] = 1;
        return true;
      }),
    );

    on('poiReached', (p) => this.each('reach', (_id, o, i, run) => o.poi === p.poi && this.bump(run, i, 1)));
    on('flagSet', (p) => this.each('flag', (_id, o, i, run) => o.flag === p.flag && this.bump(run, i, 1)));
    on('arenaCleared', (p) => this.each('arena', (_id, o, i, run) => o.ring === p.ring && this.bump(run, i, 1)));
    on('dungeonCleared', (p) => this.each('dungeon', (_id, o, i, run) => o.dungeon === p.dungeon && this.bump(run, i, 1)));

    const courseDone = (course: CourseId, result: number): void =>
      this.each('course', (_id, o, i, run) => courseOk(o, course, result) && this.addToSet(run, i, course));
    on('courseFinished', (p) => {
      if (p.completed) courseDone(p.course, p.result);
    });
    on('personalBest', (p) => courseDone(p.course, p.result));

    on('levelUp', (p) => {
      this.each('level', (_id, o, i, run) => p.level >= o.level && this.bump(run, i, 1));
      this.refreshAvailable();
    });

    on('itemGained', () => this.each('collect', () => true));
    on('itemLost', () => this.each('collect', () => true));
  }
}
