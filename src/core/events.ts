// Typed event bus shared by the world (three.js side) and the sim (pure rules).
import type { CourseId, DungeonId, EliteId, EnemyId, FireId, FlagId, NpcId, PoiId, WeaponId, ZoneId, CollectibleId } from '../data/roster';

export type EnemyTier = 'normal' | 'rare' | 'elite' | 'boss';

export interface GameEvents {
  // ---- world → sim
  enemyKilled: { kind: EnemyId; level: number; tier: EnemyTier; elite?: EliteId; zone: ZoneId; weapon: WeaponId; onFire: boolean };
  fireLit: { id: FireId; first: boolean }; // first=false when relit during Mistfall
  fireSnuffed: { id: FireId };
  /** the hero's blow stopped a snuffer reaching for this fire */
  snuffStopped: { kind: EnemyId; fire: FireId };
  npcTalked: { npc: NpcId };
  zoneEntered: { zone: ZoneId; first: boolean };
  poiReached: { poi: PoiId; first: boolean };
  flagSet: { flag: FlagId };
  courseStarted: { course: CourseId };
  courseFinished: { course: CourseId; result: number; completed: boolean }; // seconds or points
  chestOpened: { id: string; zone: ZoneId; tier: 'coffer' | 'barrow' };
  collectibleFound: { kind: CollectibleId; id: string };
  arenaWave: { ring: number; wave: number };
  arenaCleared: { ring: number };
  dungeonEntered: { dungeon: DungeonId };
  dungeonCleared: { dungeon: DungeonId };
  playerDied: Record<string, never>;
  flameChanged: { lit: boolean; seconds: number };
  // ---- sim → world / ui
  xpGained: { amount: number; source: string };
  levelUp: { level: number };
  acornsChanged: { delta: number; total: number };
  itemGained: { item: string; count: number; name: string };
  itemLost: { item: string; count: number };
  weaponUnlocked: { weapon: WeaponId };
  weaponEquipped: { weapon: WeaponId; slot: 'melee' | 'ranged' };
  weaponUpgraded: { weapon: WeaponId; tier: number };
  kilnUpgraded: { tier: number };
  packUpgraded: { slots: number };
  questAvailable: { quest: string };
  questAccepted: { quest: string };
  questProgress: { quest: string; step: number; objective: number; have: number; need: number };
  questStepDone: { quest: string; step: number };
  questCompleted: { quest: string };
  bountyDone: { bounty: string; title: string };
  titleEarned: { title: string };
  personalBest: { course: CourseId; result: number; medal: 0 | 1 | 2 | 3 };
  mistfall: { phase: 'begin' | 'end' };
  saved: Record<string, never>;
  toast: { text: string; kind?: 'info' | 'good' | 'warn' | 'loot' | 'quest' | 'zone' };
}

type Handler<T> = (payload: T) => void;

export class Bus<E extends object = GameEvents> {
  private map = new Map<keyof E, Set<Handler<never>>>();

  on<K extends keyof E>(type: K, fn: Handler<E[K]>): () => void {
    let set = this.map.get(type);
    if (!set) this.map.set(type, (set = new Set()));
    set.add(fn as Handler<never>);
    return () => set!.delete(fn as Handler<never>);
  }

  emit<K extends keyof E>(type: K, payload: E[K]): void {
    const set = this.map.get(type);
    if (!set) return;
    for (const fn of [...set]) (fn as Handler<E[K]>)(payload);
  }
}

export type GameBus = Bus<GameEvents>;
