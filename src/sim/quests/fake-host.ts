// A tiny in-memory QuestHost plus "world" helpers, for quest tests.
import { Bus } from '../../core/events';
import type { GameEvents } from '../../core/events';
import { COURSES, ELITES, ENEMIES, FIRES } from '../../data/roster';
import type { CourseId, EliteId, EnemyId, FireId, FlagId, NpcId, PoiId, WeaponId, ZoneId } from '../../data/roster';
import type { QuestHost } from '../host';
import { matchingFires, objectiveNeed } from './engine';
import type { QuestLog } from './engine';
import type { ObjectiveDef } from './types';

export class FakeHost implements QuestHost {
  readonly bus = new Bus<GameEvents>();
  lvl = 1;
  xp = 0;
  acorns = 0;
  readonly items = new Map<string, number>();
  readonly weapons = new Set<WeaponId>();
  readonly flags = new Set<FlagId>();
  readonly lit = new Set<FireId>();
  readonly bests = new Map<CourseId, number>();
  readonly log: { type: keyof GameEvents; payload: unknown }[] = [];

  constructor() {
    const types: (keyof GameEvents)[] = ['questAccepted', 'questProgress', 'questStepDone', 'questCompleted', 'questAvailable', 'toast'];
    for (const t of types) this.bus.on(t, (payload) => this.log.push({ type: t, payload }));
  }

  // ---- QuestHost
  level(): number {
    return this.lvl;
  }
  grantXp(amount: number): void {
    this.xp += amount;
  }
  grantAcorns(amount: number): void {
    this.acorns += amount;
  }
  grantItem(item: string, count: number): number {
    this.items.set(item, this.countItem(item) + count);
    this.bus.emit('itemGained', { item, count, name: item });
    return count;
  }
  countItem(item: string): number {
    return this.items.get(item) ?? 0;
  }
  removeItem(item: string, count: number): boolean {
    if (this.countItem(item) < count) return false;
    this.items.set(item, this.countItem(item) - count);
    this.bus.emit('itemLost', { item, count });
    return true;
  }
  unlockWeapon(weapon: WeaponId): void {
    this.weapons.add(weapon);
  }
  hasFlag(flag: FlagId): boolean {
    return this.flags.has(flag);
  }
  isFireLit(id: FireId): boolean {
    return this.lit.has(id);
  }
  litFireCount(zone?: string): number {
    return [...this.lit].filter((f) => !zone || FIRES[f].zone === zone).length;
  }
  courseBest(course: CourseId): number | null {
    return this.bests.get(course) ?? null;
  }

  // ---- world helpers
  setLevel(level: number): void {
    if (level <= this.lvl) return;
    this.lvl = level;
    this.bus.emit('levelUp', { level });
  }
  setFlag(flag: FlagId): void {
    this.flags.add(flag);
    this.bus.emit('flagSet', { flag });
  }
  light(id: FireId, first = true): void {
    this.lit.add(id);
    this.bus.emit('fireLit', { id, first });
  }
  snuff(id: FireId): void {
    this.lit.delete(id);
    this.bus.emit('fireSnuffed', { id });
  }
  kill(kind: EnemyId, opts: { elite?: EliteId; rare?: boolean; zone?: ZoneId; onFire?: boolean } = {}): void {
    this.bus.emit('enemyKilled', {
      kind,
      level: this.lvl,
      tier: opts.elite ? 'elite' : opts.rare ? 'rare' : 'normal',
      elite: opts.elite,
      zone: opts.zone ?? ENEMIES[kind].zone,
      weapon: 'staff',
      onFire: opts.onFire ?? false,
    });
  }
  killElite(elite: EliteId): void {
    this.kill(ELITES[elite].kind, { elite, zone: ELITES[elite].zone });
  }
  talk(npc: NpcId): void {
    this.bus.emit('npcTalked', { npc });
  }
  reach(poi: PoiId): void {
    this.bus.emit('poiReached', { poi, first: true });
  }
  finishCourse(course: CourseId, result: number): void {
    const scored = 'scored' in COURSES[course];
    const best = this.bests.get(course);
    if (best === undefined || (scored ? result > best : result < best)) this.bests.set(course, result);
    this.bus.emit('courseFinished', { course, result, completed: true });
  }
  events(type: keyof GameEvents): unknown[] {
    return this.log.filter((e) => e.type === type).map((e) => e.payload);
  }
}

/** A result that earns exactly `medal` (0 = just finish) on a course. */
export function resultFor(course: CourseId, medal: 0 | 1 | 2 | 3): number {
  const c = COURSES[course];
  const scored = 'scored' in c;
  if (medal === 0) return scored ? 1 : c.medals[0] + 30;
  return c.medals[medal - 1];
}

/** Play the world's side of one objective until it is satisfied. */
export function satisfy(host: FakeHost, o: ObjectiveDef): void {
  switch (o.type) {
    case 'kill':
      for (let i = 0; i < o.count; i++) {
        if (o.elite) host.killElite(o.elite);
        else host.kill(o.enemy ?? 'mossling', { rare: o.rare, zone: o.zone, onFire: o.onFire });
      }
      return;
    case 'light': {
      const need = objectiveNeed(o);
      let done = 0;
      for (const f of matchingFires(o)) {
        if (done >= need) break;
        if (o.relight) {
          if (host.isFireLit(f)) host.snuff(f);
          host.light(f, false);
        } else if (!host.isFireLit(f)) host.light(f, true);
        done++;
      }
      return;
    }
    case 'talk':
      host.talk(o.npc);
      return;
    case 'reach':
      host.reach(o.poi);
      return;
    case 'flag':
      host.setFlag(o.flag);
      return;
    case 'collect': {
      const missing = o.count - host.countItem(o.item);
      if (missing > 0) host.grantItem(o.item, missing);
      return;
    }
    case 'course': {
      const courses = o.course ? [o.course] : (Object.keys(COURSES) as CourseId[]);
      for (const c of courses.slice(0, o.count ?? 1)) host.finishCourse(c, resultFor(c, o.medal ?? 0));
      return;
    }
    case 'arena':
      host.bus.emit('arenaCleared', { ring: o.ring });
      return;
    case 'dungeon':
      host.bus.emit('dungeonCleared', { dungeon: o.dungeon });
      return;
    case 'level':
      host.setLevel(o.level);
      return;
  }
}

/** Accepts (if needed) and plays a quest through to turn-in. Returns false if stuck. */
export function playQuest(host: FakeHost, log: QuestLog, id: string): boolean {
  const def = log.def(id);
  if (!def) return false;
  if (!log.isActive(id) && !log.accept(id)) return false;
  for (let guard = 0; guard < 100 && log.isActive(id) && !log.canTurnIn(id); guard++) {
    const q = log.describe(id);
    const step = def.steps[q.step];
    const idx = q.objectives.findIndex((p) => !p.done);
    if (!step || idx < 0) return false;
    satisfy(host, step.objectives[idx]);
  }
  if (def.kind === 'happening') return log.isDone(id);
  return log.turnIn(id) && log.isDone(id);
}
