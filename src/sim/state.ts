// The save file: versioned, JSON-safe, and forgiving of junk on load.
import {
  COLLECTIBLES, COURSES, ELITES, ENEMIES, FIRES, MAX_LEVEL, POIS, WEAPONS, ZONES,
  type CollectibleId, type CourseId, type EliteId, type EnemyId, type FireId, type PoiId, type WeaponId, type ZoneId,
} from '../data/roster';
import { BOUNTIES, type BountyId } from './data/bounties';
import { isTrinket, type TrinketId } from './data/items';
import { PACK_TIERS } from './data/shops';
import { WEAPON_TIER_MAX } from './data/weapons';
import { KILN_MAX, basePlayerHp } from './rules';

import { SAVE_KEY, SAVE_VERSION } from './saves';

// the key, the version and the envelope round this are in saves.ts and sim.ts (docs/SAVES.md)
export { SAVE_KEY, SAVE_VERSION };
/** No real pack comes near this many stacks; a save with more is junk past it. */
export const PACK_STACKS_MAX = 500;

export type MistfallState = 'before' | 'active' | 'done';
export type Quality = 'auto' | 'low' | 'med' | 'high';
export type Medal = 0 | 1 | 2 | 3;

export interface Settings {
  volume: { master: number; music: number; sfx: number; ambience: number };
  sensitivity: number;
  invertY: boolean;
  gyro: boolean;
  quality: Quality;
  haptics: boolean;
}

export interface PackSlot {
  item: string;
  count: number;
}

export interface CourseRecord {
  best: number;
  medal: Medal;
  runs: number;
}

export interface SaveData {
  version: typeof SAVE_VERSION;
  level: number;
  xp: number;
  acorns: number;
  hp: number;
  /** Stacks in pack order, no longer than the pack's slot count but for quest gifts squeezed in past it. */
  pack: PackSlot[];
  /** Key items and quest items: no slots, no selling. */
  keyItems: Record<string, number>;
  packTier: number;
  /** Owned weapons and their upgrade tier (0..5). */
  weapons: Partial<Record<WeaponId, number>>;
  equipped: { melee: WeaponId; ranged: WeaponId | null };
  kilnTier: number;
  trinkets: TrinketId[];
  equippedTrinkets: [TrinketId | null, TrinketId | null];
  /** Currently burning. Mistfall can snuff them. */
  litFires: FireId[];
  /** Ever lit, for discovery rewards. */
  firesEverLit: FireId[];
  mistfall: MistfallState;
  flags: string[];
  kills: Partial<Record<EnemyId, number>>;
  eliteKills: Partial<Record<EliteId, number>>;
  /** Snuffers stopped in the act of putting out a fire (the Snuffer Hunt). */
  snuffsStopped: number;
  /** Target reached, reward waiting at the board. */
  bountiesReady: BountyId[];
  bountiesClaimed: BountyId[];
  titles: string[];
  activeTitle: string | null;
  /** Bounty ids whose trophy hangs on the inn wall. */
  trophies: BountyId[];
  courses: Partial<Record<CourseId, CourseRecord>>;
  chests: string[];
  collectibles: Record<CollectibleId, string[]>;
  collectiblesSpent: Record<CollectibleId, number>;
  pois: PoiId[];
  zones: ZoneId[];
  boar: { tamed: boolean; name: string | null };
  /** Seconds. */
  playTime: number;
  respawnFire: FireId;
  settings: Settings;
  /** Owned by the quest engine; opaque here. */
  quests: unknown;
}

export function defaultSettings(): Settings {
  return {
    volume: { master: 0.8, music: 0.6, sfx: 0.8, ambience: 0.7 },
    sensitivity: 1,
    invertY: false,
    gyro: false,
    quality: 'auto',
    haptics: true,
  };
}

export function newSave(): SaveData {
  return {
    version: SAVE_VERSION,
    level: 1,
    xp: 0,
    acorns: 0,
    hp: basePlayerHp(1),
    pack: [{ item: 'honey_cake', count: 3 }],
    keyItems: {},
    packTier: 0,
    weapons: { staff: 0 },
    equipped: { melee: 'staff', ranged: null },
    kilnTier: 0,
    trinkets: [],
    equippedTrinkets: [null, null],
    litFires: [],
    firesEverLit: [],
    mistfall: 'before',
    flags: [],
    kills: {},
    eliteKills: {},
    snuffsStopped: 0,
    bountiesReady: [],
    bountiesClaimed: [],
    titles: [],
    activeTitle: null,
    trophies: [],
    courses: {},
    chests: [],
    collectibles: { dewdrop: [], glowstone: [], songstone: [] },
    collectiblesSpent: { dewdrop: 0, glowstone: 0, songstone: 0 },
    pois: [],
    zones: ['hollow'],
    boar: { tamed: false, name: null },
    playTime: 0,
    respawnFire: 'hollow_pond',
    settings: defaultSettings(),
    quests: null,
  };
}

// ---------------------------------------------------------------- migration
type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, def: number, lo = -Infinity, hi = Infinity): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def;
const int = (v: unknown, def: number, lo = -Infinity, hi = Infinity): number => Math.floor(num(v, def, lo, hi));
const bool = (v: unknown, def: boolean): boolean => (typeof v === 'boolean' ? v : def);
const str = (v: unknown): v is string => typeof v === 'string';
const keyOf = <T extends object>(table: T) => (v: unknown): v is keyof T & string => str(v) && Object.hasOwn(table, v);
const uniq = <T>(list: T[]): T[] => [...new Set(list)];
const listOf = <T>(v: unknown, guard: (x: unknown) => x is T): T[] => (Array.isArray(v) ? uniq(v.filter(guard)) : []);

function countsOf<K extends string>(v: unknown, guard: (x: unknown) => x is K): Partial<Record<K, number>> {
  const out: Partial<Record<K, number>> = {};
  if (!isRec(v)) return out;
  for (const [k, n] of Object.entries(v)) if (guard(k)) out[k] = int(n, 0, 0);
  return out;
}

const isWeapon = keyOf(WEAPONS);
const isFire = keyOf(FIRES);
const isEnemy = keyOf(ENEMIES);
const isElite = keyOf(ELITES);
const isBounty = keyOf(BOUNTIES);
const isCourse = keyOf(COURSES);
const isPoi = keyOf(POIS);
const isZone = keyOf(ZONES);

/** Accepts anything (old saves, hand-edited JSON, garbage) and returns a valid save. */
export function migrate(raw: unknown): SaveData {
  const s = newSave();
  if (!isRec(raw)) return s;
  // The version is checked before this (Sim.importJson drops any save of another version): this only
  // makes sure every field of a save of this version is sound, and drops ids this build does not know.

  s.level = int(raw.level, 1, 1, MAX_LEVEL);
  s.xp = int(raw.xp, 0, 0);
  s.acorns = int(raw.acorns, 0, 0);
  s.packTier = int(raw.packTier, 0, 0, PACK_TIERS.length - 1);
  s.kilnTier = int(raw.kilnTier, 0, 0, KILN_MAX);
  s.hp = num(raw.hp, basePlayerHp(s.level), 0);

  if (Array.isArray(raw.pack)) {
    s.pack = raw.pack
      .filter((p): p is Rec => isRec(p) && str(p.item) && p.item.length > 0)
      .map((p) => ({ item: p.item as string, count: int(p.count, 1, 1) }))
      // every stack is kept, past the slots too: quest gifts squeeze into a full pack (Sim.grantItem), one stack
      // per gift with no limit, and a cap at the slots plus four lost the fifth on a reload. (The bound is only
      // against a junk save.)
      .slice(0, PACK_STACKS_MAX);
  }
  if (isRec(raw.keyItems)) {
    s.keyItems = {};
    for (const [k, n] of Object.entries(raw.keyItems)) {
      const c = int(n, 0, 0);
      if (c > 0) s.keyItems[k] = c;
    }
  }

  const weapons = countsOf(raw.weapons, isWeapon);
  for (const w of Object.keys(weapons) as WeaponId[]) weapons[w] = Math.min(WEAPON_TIER_MAX, weapons[w] ?? 0);
  s.weapons = { staff: 0, ...weapons };
  if (isRec(raw.equipped)) {
    const m = raw.equipped.melee;
    const r = raw.equipped.ranged;
    if (isWeapon(m) && WEAPONS[m].kind === 'melee' && m in s.weapons) s.equipped.melee = m;
    if (isWeapon(r) && WEAPONS[r].kind === 'ranged' && r in s.weapons) s.equipped.ranged = r;
  }

  s.trinkets = listOf(raw.trinkets, (x): x is TrinketId => str(x) && isTrinket(x));
  if (Array.isArray(raw.equippedTrinkets)) {
    const eq = raw.equippedTrinkets.map((x) => (str(x) && isTrinket(x) && s.trinkets.includes(x) ? x : null));
    s.equippedTrinkets = [eq[0] ?? null, eq[1] !== eq[0] ? eq[1] ?? null : null];
  }

  s.litFires = listOf(raw.litFires, isFire);
  s.firesEverLit = uniq([...listOf(raw.firesEverLit, isFire), ...s.litFires]);
  s.mistfall = raw.mistfall === 'active' || raw.mistfall === 'done' ? raw.mistfall : 'before';
  s.flags = listOf(raw.flags, str);
  s.kills = countsOf(raw.kills, isEnemy);
  s.eliteKills = countsOf(raw.eliteKills, isElite);
  s.snuffsStopped = int(raw.snuffsStopped, 0, 0);
  s.bountiesClaimed = listOf(raw.bountiesClaimed, isBounty);
  s.bountiesReady = listOf(raw.bountiesReady, isBounty).filter((b) => !s.bountiesClaimed.includes(b));
  s.titles = listOf(raw.titles, str);
  s.activeTitle = str(raw.activeTitle) && s.titles.includes(raw.activeTitle) ? raw.activeTitle : null;
  s.trophies = listOf(raw.trophies, isBounty);

  if (isRec(raw.courses)) {
    for (const [id, rec] of Object.entries(raw.courses)) {
      if (!isCourse(id) || !isRec(rec)) continue;
      const best = num(rec.best, NaN);
      if (!Number.isFinite(best)) continue;
      s.courses[id] = { best, medal: int(rec.medal, 0, 0, 3) as Medal, runs: int(rec.runs, 1, 1) };
    }
  }

  s.chests = listOf(raw.chests, str);
  for (const c of Object.keys(COLLECTIBLES) as CollectibleId[]) {
    if (isRec(raw.collectibles)) s.collectibles[c] = listOf(raw.collectibles[c], str);
    if (isRec(raw.collectiblesSpent)) s.collectiblesSpent[c] = int(raw.collectiblesSpent[c], 0, 0, s.collectibles[c].length);
  }
  s.pois = listOf(raw.pois, isPoi);
  s.zones = uniq(['hollow' as ZoneId, ...listOf(raw.zones, isZone)]);
  if (isRec(raw.boar)) s.boar = { tamed: bool(raw.boar.tamed, false), name: str(raw.boar.name) ? raw.boar.name.slice(0, 24) : null };
  s.playTime = num(raw.playTime, 0, 0);
  if (isFire(raw.respawnFire)) s.respawnFire = raw.respawnFire;

  if (isRec(raw.settings)) {
    const r = raw.settings;
    const d = s.settings;
    const v = isRec(r.volume) ? r.volume : {};
    d.volume = {
      master: num(v.master, d.volume.master, 0, 1),
      music: num(v.music, d.volume.music, 0, 1),
      sfx: num(v.sfx, d.volume.sfx, 0, 1),
      ambience: num(v.ambience, d.volume.ambience, 0, 1),
    };
    d.sensitivity = num(r.sensitivity, d.sensitivity, 0.1, 5);
    d.invertY = bool(r.invertY, d.invertY);
    d.gyro = bool(r.gyro, d.gyro);
    d.quality = r.quality === 'low' || r.quality === 'med' || r.quality === 'high' ? r.quality : 'auto';
    d.haptics = bool(r.haptics, d.haptics);
  }
  s.quests = raw.quests === undefined ? null : raw.quests;
  return s;
}
