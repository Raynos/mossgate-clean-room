// The Sim façade: owns the save, listens to world events on the bus, and is
// the only thing the world, HUD and quest engine call to change progress.
import { Bus, type GameBus, type GameEvents } from '../core/events';
import {
  COLLECTIBLES, COURSES, ELITES, ENEMIES, FIRES, MAX_LEVEL, POIS, WEAPONS, ZONES,
  type CollectibleId, type CourseId, type FireId, type FlagId, type WeaponId,
} from '../data/roster';
import { BOUNTIES, BOUNTY_IDS, type BountyDef, type BountyId } from './data/bounties';
import { isTrinket, itemDef, TRINKET_IDS, type TrinketId, type UseDef } from './data/items';
import { rollChest, rollDrops } from './data/loot';
import { KILN_TIERS, PACK_TIERS, SHOP_NPCS, upgradeCost, type Cost, type ShopNpc } from './data/shops';
import { WEAPON_DATA, WEAPON_TIER_MAX, SWING_SECONDS, type WeaponData } from './data/weapons';
import type { QuestHost } from './host';
import { addToPack, countInPack, removeFromPack, roomFor, sortPack, usesPackSlot } from './inventory';
import {
  courseReward, deathPenalty, discoveryXp, enemyStats, playerStats, rollAcorns, weaponDamage,
  xpForKill, xpToNext, zoneLevel, type DiscoveryKind, type PlayerStats,
} from './rules';
import { buildStock, canAfford, type ShopEntry } from './shop';
import { dropProgress, parseSpot, type SavedSpot } from './saves';
import { migrate, newSave, SAVE_KEY, SAVE_VERSION, type Medal, type SaveData } from './state';

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface SimOptions {
  bus?: GameBus;
  rng?: () => number;
  /** null = no persistence (tests). Defaults to none; pass window.localStorage in the browser. */
  storage?: KeyValueStorage | null;
  autosaveSeconds?: number;
}

/** What using an item did. Heals are already applied to the Sim's hp; the rest is for the world. */
export interface UseEffect {
  item: string;
  heal?: number;
  regen?: { amount: number; seconds: number };
  relight?: { seconds: number };
  glide?: number;
  boarTreat?: boolean;
  light?: number;
  buff?: NonNullable<UseDef['buff']>;
}

export interface BuyResult {
  ok: boolean;
  reason?: string;
}

export interface BountyStatus {
  def: BountyDef;
  have: number;
  ready: boolean;
  claimed: boolean;
}

export interface WeaponStats {
  id: WeaponId;
  data: WeaponData;
  owned: boolean;
  tier: number;
  /** Damage of a base hit (per pellet) before crits, fire and level difference. */
  hit: number;
  light: number[];
  heavy: number;
  skill: number;
  /** Rough light-chain damage per second (all pellets landing). */
  dps: number;
}

interface Timed { left: number }
interface Regen extends Timed { perSecond: number }
interface Buff extends Timed { stat: 'fireBonus' | 'moveSpeed' | 'power'; amount: number }

export class Sim implements QuestHost {
  state: SaveData;
  readonly bus: GameBus;
  rng: () => number;
  private storage: KeyValueStorage | null;
  private autosaveEvery: number;
  private sinceSave = 0;
  private dead = false;
  private regens: Regen[] = [];
  private buffs: Buff[] = [];
  private offs: (() => void)[] = [];
  /** Start over has wiped the save: nothing more is written until the page reloads. */
  private wiped = false;
  /**
   * The save under SAVE_KEY is a newer build's (a higher version: several builds share one origin, and an older
   * one may be cached). It is left alone: not loaded, not removed, never written over, and neither are its side
   * slots (`newer` tells their writers). This session plays a fresh game that keeps nothing.
   */
  newer = false;
  /**
   * The stamp of the world this session plays in (worldStamp, src/game/world-stamp.ts), set by the game
   * once the world is built. Every save carries it.
   */
  world: string | null = null;
  /** The stamp the loaded save was written in: its spot is only good in that same world. */
  savedWorld: string | null = null;
  /** The last open ground the hero stood on (src/game/resume.ts keeps it), saved with the progress. */
  where: SavedSpot | null = null;

  readonly cheat = {
    setLevel: (n: number): void => {
      this.state.level = Math.min(MAX_LEVEL, Math.max(1, Math.floor(n)));
      this.state.xp = 0;
      this.state.hp = this.stats().maxHp;
      this.bus.emit('levelUp', { level: this.state.level });
    },
    giveAcorns: (n: number): void => this.grantAcorns(n),
    unlockAll: (): void => {
      for (const w of Object.keys(WEAPONS) as WeaponId[]) this.unlockWeapon(w);
      for (const t of TRINKET_IDS) if (!this.state.trinkets.includes(t)) this.state.trinkets.push(t);
      this.state.packTier = PACK_TIERS.length - 1;
      this.bus.emit('packUpgraded', { slots: this.packSlots() });
    },
    /** Kiln and every owned weapon to max tier. */
    maxGear: (): void => {
      this.state.kilnTier = KILN_TIERS.length;
      for (const w of Object.keys(this.state.weapons) as WeaponId[]) this.state.weapons[w] = WEAPON_TIER_MAX;
    },
    lightAll: (): void => {
      for (const id of Object.keys(FIRES) as FireId[]) {
        if (this.state.litFires.includes(id)) continue;
        // Recorded first so the listener grants no discovery xp.
        if (!this.state.firesEverLit.includes(id)) this.state.firesEverLit.push(id);
        this.bus.emit('fireLit', { id, first: true });
      }
    },
  };

  constructor(opts: SimOptions = {}) {
    this.bus = opts.bus ?? new Bus<GameEvents>();
    this.rng = opts.rng ?? Math.random;
    this.storage = opts.storage ?? null;
    this.autosaveEvery = opts.autosaveSeconds ?? 30;
    this.state = newSave();
    this.wire();
  }

  dispose(): void {
    for (const off of this.offs) off();
    this.offs = [];
  }

  // ================================================================ QuestHost
  level(): number {
    return this.state.level;
  }

  grantXp(amount: number, source: string): void {
    const n = Math.max(0, Math.round(amount));
    if (n === 0) return;
    this.bus.emit('xpGained', { amount: n, source });
    const s = this.state;
    if (s.level >= MAX_LEVEL) return;
    s.xp += n;
    while (s.level < MAX_LEVEL && s.xp >= xpToNext(s.level)) {
      s.xp -= xpToNext(s.level);
      s.level += 1;
      if (s.level >= MAX_LEVEL) s.xp = 0;
      if (!this.dead) s.hp = this.stats().maxHp;
      this.bus.emit('levelUp', { level: s.level });
      this.toast(`Level ${s.level}!`, 'good');
      for (const w of Object.keys(WEAPONS) as WeaponId[]) {
        if (WEAPONS[w].unlock === s.level && !(w in s.weapons)) this.toast(`Marigold has the ${WEAPONS[w].name} for you now.`, 'info');
      }
    }
  }

  grantAcorns(amount: number): void {
    const delta = Math.max(-this.state.acorns, Math.round(amount));
    if (delta === 0) return;
    this.state.acorns += delta;
    this.bus.emit('acornsChanged', { delta, total: this.state.acorns });
  }

  /**
   * A quest's gift or reward: never lost to a full pack (it would sell itself for a few acorns, and a
   * chapter's Lamp Oil with it). It squeezes in past the last slot; the pack is over-full until you
   * free one.
   */
  grantItem(item: string, count: number): number {
    const n = Math.floor(count);
    if (n <= 0 || isTrinket(item) || !usesPackSlot(item)) return this.addItem(item, count);
    const added = addToPack(this.state.pack, Infinity, item, n);
    if (added > 0) this.bus.emit('itemGained', { item, count: added, name: itemDef(item).name });
    return added;
  }

  countItem(item: string): number {
    if (isTrinket(item)) return this.state.trinkets.includes(item) ? 1 : 0;
    if (!usesPackSlot(item)) return this.state.keyItems[item] ?? 0;
    return countInPack(this.state.pack, item);
  }

  removeItem(item: string, count: number): boolean {
    const n = Math.floor(count);
    if (n <= 0) return true;
    let ok: boolean;
    if (usesPackSlot(item)) {
      ok = removeFromPack(this.state.pack, item, n);
    } else {
      const have = this.state.keyItems[item] ?? 0;
      ok = have >= n;
      if (ok) {
        if (have === n) delete this.state.keyItems[item];
        else this.state.keyItems[item] = have - n;
      }
    }
    if (ok) this.bus.emit('itemLost', { item, count: n });
    return ok;
  }

  unlockWeapon(weapon: WeaponId): void {
    const s = this.state;
    if (weapon in s.weapons) return;
    s.weapons[weapon] = 0;
    this.bus.emit('weaponUnlocked', { weapon });
    this.toast(`New weapon: ${WEAPONS[weapon].name}`, 'loot');
    if (WEAPONS[weapon].kind === 'ranged' && !s.equipped.ranged) this.equip(weapon);
  }

  hasFlag(flag: FlagId): boolean {
    return this.state.flags.includes(flag);
  }

  isFireLit(id: FireId): boolean {
    return this.state.litFires.includes(id);
  }

  litFireCount(zone?: string): number {
    return this.state.litFires.filter((f) => !zone || FIRES[f].zone === zone).length;
  }

  courseBest(course: CourseId): number | null {
    return this.state.courses[course]?.best ?? null;
  }

  // ================================================================ progress
  xpToNext(): number {
    return xpToNext(this.state.level);
  }

  /** 0..1 progress through the current level (1 at max level). */
  xpFraction(): number {
    const need = this.xpToNext();
    return need > 0 ? this.state.xp / need : 1;
  }

  stats(): PlayerStats {
    const s = this.state;
    const st = playerStats(s.level, { kilnTier: s.kilnTier, trinkets: s.equippedTrinkets });
    for (const b of this.buffs) {
      if (b.stat === 'fireBonus') st.fireBonus += b.amount;
      else if (b.stat === 'moveSpeed') st.moveSpeedMult += b.amount;
      else st.power = Math.round(st.power * (1 + b.amount) * 10) / 10;
    }
    return st;
  }

  weaponStats(id: WeaponId): WeaponStats {
    const data = WEAPON_DATA[id];
    const tier = this.state.weapons[id] ?? 0;
    const hit = weaponDamage(id, tier, this.stats().power);
    const r = (m: number): number => Math.round(hit * m);
    const pellets = data.ranged?.pellets ?? 1;
    const avgLight = data.light.reduce((a, m) => a + m.mult, 0) / data.light.length;
    return {
      id, data, owned: id in this.state.weapons, tier, hit: Math.round(hit * 10) / 10,
      light: data.light.map((m) => r(m.mult)), heavy: r(data.heavy.mult), skill: r(data.skill.mult),
      dps: Math.round((hit * avgLight * pellets) / SWING_SECONDS[data.speed]),
    };
  }

  // ================================================================ hp
  damagePlayer(amount: number): void {
    if (this.dead || amount <= 0) return;
    this.state.hp = Math.max(0, this.state.hp - amount);
    if (this.state.hp <= 0) this.die();
  }

  healPlayer(amount: number): void {
    if (this.dead || amount <= 0) return;
    this.state.hp = Math.min(this.stats().maxHp, this.state.hp + amount);
  }

  isDead(): boolean {
    return this.dead;
  }

  /** Brings the player back at full health. Returns the fire to respawn at. */
  respawn(): FireId {
    this.dead = false;
    this.state.hp = this.stats().maxHp;
    return this.respawnFire();
  }

  private die(announce = true): void {
    if (this.dead) return;
    this.dead = true;
    this.state.hp = 0;
    this.regens = [];
    this.buffs = [];
    const fee = deathPenalty(this.state.acorns);
    if (fee > 0) this.grantAcorns(-fee);
    const where = FIRES[this.respawnFire()].name;
    const by = where.replace(/^The /, '');
    this.toast(fee > 0 ? `You wake by the ${by}. The mending cost ${fee} acorns.` : `You wake by the ${by}, a little singed.`, 'warn');
    if (announce) this.bus.emit('playerDied', {});
  }

  // ================================================================ fires
  /** Share of surface fires burning: how far the morning has spread (0..1). */
  morningFraction(): number {
    const surface = (Object.keys(FIRES) as FireId[]).filter((f) => ZONES[FIRES[f].zone].layer === 'over');
    return surface.filter((f) => this.state.litFires.includes(f)).length / surface.length;
  }

  setRespawnFire(id: FireId): void {
    this.state.respawnFire = id;
  }

  /** Last fire set as respawn point if it still burns, otherwise the Hollow pond. */
  respawnFire(): FireId {
    const f = this.state.respawnFire;
    return this.state.litFires.includes(f) ? f : 'hollow_pond';
  }

  // ================================================================ inventory
  packSlots(): number {
    return PACK_TIERS[this.state.packTier].slots;
  }

  packUsed(): number {
    return this.state.pack.length;
  }

  /**
   * Adds items. Pack items that do not fit are sold on the spot for half value
   * rather than lost. Trinkets and key items never take slots. Returns how many fitted.
   */
  addItem(item: string, count: number): number {
    const n = Math.floor(count);
    if (n <= 0) return 0;
    const def = itemDef(item);
    const s = this.state;
    if (isTrinket(item)) {
      if (!s.trinkets.includes(item)) s.trinkets.push(item);
      this.bus.emit('itemGained', { item, count: 1, name: def.name });
      return 1;
    }
    if (!usesPackSlot(item)) {
      s.keyItems[item] = (s.keyItems[item] ?? 0) + n;
      this.bus.emit('itemGained', { item, count: n, name: def.name });
      return n;
    }
    const added = addToPack(s.pack, this.packSlots(), item, n);
    if (added > 0) this.bus.emit('itemGained', { item, count: added, name: def.name });
    const over = n - added;
    if (over > 0) {
      const value = Math.floor((def.sell * over) / 2);
      if (value > 0) this.grantAcorns(value);
      this.toast(`Pack full! Sold ${over} ${def.name} on the spot for ${value} acorns.`, 'warn');
    }
    return added;
  }

  /** Room left for an item (0 when the pack cannot take it). */
  roomFor(item: string, count = 1): number {
    if (!usesPackSlot(item)) return count;
    return roomFor(this.state.pack, this.packSlots(), item, count);
  }

  useItem(item: string): UseEffect | null {
    const use = itemDef(item).use;
    if (!use || this.dead || this.countItem(item) < 1) return null;
    this.removeItem(item, 1);
    const st = this.stats();
    const fx: UseEffect = { item };
    if (use.heal) {
      fx.heal = Math.round(st.maxHp * use.heal * st.healMult);
      this.healPlayer(fx.heal);
    }
    if (use.regen) {
      const amount = Math.round(st.maxHp * use.regen.fraction * st.healMult);
      fx.regen = { amount, seconds: use.regen.seconds };
      this.regens.push({ left: use.regen.seconds, perSecond: amount / use.regen.seconds });
    }
    if (use.relight) fx.relight = { seconds: st.flameSeconds };
    if (use.glide) fx.glide = use.glide;
    if (use.boarTreat) fx.boarTreat = true;
    if (use.light) fx.light = use.light;
    if (use.buff) {
      fx.buff = use.buff;
      this.buffs = this.buffs.filter((b) => b.stat !== use.buff?.stat);
      this.buffs.push({ stat: use.buff.stat, amount: use.buff.amount, left: use.buff.seconds });
    }
    return fx;
  }

  /** Sells from the pack. Returns acorns gained (0 if it could not be sold). */
  sellItem(item: string, count = 1): number {
    const def = itemDef(item);
    const n = Math.floor(count);
    if (def.sell <= 0 || n <= 0 || !usesPackSlot(item)) return 0;
    if (!this.removeItem(item, n)) return 0;
    this.grantAcorns(def.sell * n);
    return def.sell * n;
  }

  sortPack(): void {
    sortPack(this.state.pack);
  }

  /** Collectibles found and not yet spent at Tuft. */
  collectibleBalance(kind: CollectibleId): number {
    return this.state.collectibles[kind].length - this.state.collectiblesSpent[kind];
  }

  // ================================================================ shops
  shopStock(npc: ShopNpc): ShopEntry[] {
    return buildStock(this, npc);
  }

  buy(npc: ShopNpc, id: string): BuyResult {
    if (!SHOP_NPCS.includes(npc)) return { ok: false, reason: 'Nobody sells that here.' };
    const e = this.shopStock(npc).find((x) => x.id === id);
    if (!e) return { ok: false, reason: 'Not for sale here.' };
    if (e.locked) return { ok: false, reason: e.locked };
    if (!e.affordable) return { ok: false, reason: 'You can’t afford that yet.' };
    if (e.type === 'goods' && this.roomFor(e.id) < 1) return { ok: false, reason: 'Your pack is full.' };
    this.pay(e.cost);
    const s = this.state;
    switch (e.type) {
      case 'weapon':
        this.unlockWeapon(e.id as WeaponId);
        break;
      case 'goods':
        this.addItem(e.id, 1);
        break;
      case 'trinket':
        this.addItem(e.id, 1);
        this.toast(`Tuft hands you the ${e.name}.`, 'loot');
        break;
      case 'upgrade': {
        const w = e.id.slice('upgrade:'.length) as WeaponId;
        s.weapons[w] = (s.weapons[w] ?? 0) + 1;
        this.bus.emit('weaponUpgraded', { weapon: w, tier: s.weapons[w] ?? 0 });
        this.toast(`${WEAPONS[w].name} is now +${s.weapons[w]}.`, 'good');
        break;
      }
      case 'kiln':
        s.kilnTier += 1;
        this.bus.emit('kilnUpgraded', { tier: s.kilnTier });
        this.toast(`Maeve’s kiln roars. Every weapon burns hotter (tier ${s.kilnTier}).`, 'good');
        break;
      case 'pack':
        s.packTier += 1;
        this.bus.emit('packUpgraded', { slots: this.packSlots() });
        this.toast(`New basket: ${PACK_TIERS[s.packTier].name}, ${this.packSlots()} slots.`, 'good');
        break;
    }
    return { ok: true };
  }

  upgradeWeapon(weapon: WeaponId): BuyResult {
    return this.buy('maeve', `upgrade:${weapon}`);
  }

  upgradeKiln(): BuyResult {
    return this.buy('maeve', 'kiln');
  }

  buyPack(): BuyResult {
    return this.buy('osier', 'pack');
  }

  /** Cost of the next upgrade of a weapon, or null at max tier. */
  nextUpgradeCost(weapon: WeaponId): (Cost & { minLevel: number }) | null {
    const tier = this.state.weapons[weapon] ?? 0;
    return tier >= WEAPON_TIER_MAX ? null : upgradeCost(weapon, tier + 1, this.level());
  }

  canAfford(cost: Cost): boolean {
    return canAfford(this, cost);
  }

  private pay(cost: Cost): void {
    if (cost.acorns > 0) this.grantAcorns(-cost.acorns);
    for (const [id, n] of Object.entries(cost.items ?? {})) if (n) this.removeItem(id, n);
    for (const [id, n] of Object.entries(cost.collectibles ?? {}) as [CollectibleId, number][]) this.state.collectiblesSpent[id] += n;
  }

  equip(weapon: WeaponId): boolean {
    if (!(weapon in this.state.weapons)) return false;
    const slot = WEAPONS[weapon].kind;
    if (slot === 'melee') this.state.equipped.melee = weapon;
    else this.state.equipped.ranged = weapon;
    this.bus.emit('weaponEquipped', { weapon, slot });
    return true;
  }

  /** Puts a trinket in slot 0 or 1 (null empties the slot). Moves it if already worn. */
  equipTrinket(id: TrinketId | null, slot: 0 | 1): boolean {
    const eq = this.state.equippedTrinkets;
    if (id !== null) {
      if (!this.state.trinkets.includes(id)) return false;
      const other = slot === 0 ? 1 : 0;
      if (eq[other] === id) eq[other] = null;
    }
    eq[slot] = id;
    this.state.hp = Math.min(this.state.hp, this.stats().maxHp);
    return true;
  }

  // ================================================================ bounties & titles
  bountyStatus(id: BountyId): BountyStatus {
    const def = BOUNTIES[id];
    const s = this.state;
    const have = def.caught ? s.snuffsStopped : def.type === 'elite' ? s.eliteKills[id as keyof typeof ELITES] ?? 0 : s.kills[id as keyof typeof ENEMIES] ?? 0;
    return { def, have: Math.min(have, def.need), ready: s.bountiesReady.includes(id), claimed: s.bountiesClaimed.includes(id) };
  }

  bountyBoard(): BountyStatus[] {
    return BOUNTY_IDS.map((id) => this.bountyStatus(id));
  }

  /** Collect a finished bounty at the board: acorns, xp and a trophy for the inn wall. */
  claimBounty(id: BountyId): boolean {
    const s = this.state;
    if (!s.bountiesReady.includes(id) || s.bountiesClaimed.includes(id)) return false;
    const def = BOUNTIES[id];
    s.bountiesReady = s.bountiesReady.filter((b) => b !== id);
    s.bountiesClaimed.push(id);
    if (!s.trophies.includes(id)) s.trophies.push(id);
    this.grantAcorns(def.acorns);
    this.grantXp(def.xp, `bounty:${id}`);
    this.toast(`Bounty paid: ${def.acorns} acorns. Dunmow hangs ${def.trophy} on the inn wall.`, 'good');
    return true;
  }

  setTitle(title: string | null): boolean {
    if (title !== null && !this.state.titles.includes(title)) return false;
    this.state.activeTitle = title;
    return true;
  }

  // ================================================================ courses
  medalFor(course: CourseId, result: number): Medal {
    const c = COURSES[course];
    const scored = 'scored' in c && c.scored;
    let m: Medal = 0;
    c.medals.forEach((t, i) => {
      if (scored ? result >= t : result <= t) m = (i + 1) as Medal;
    });
    return m;
  }

  // ================================================================ save
  save(): void {
    this.sinceSave = 0;
    if (!this.storage || this.wiped) return;
    try {
      this.storage.setItem(SAVE_KEY, this.exportJson());
      this.bus.emit('saved', {});
    } catch {
      // Storage full or blocked: keep playing, the next autosave will retry.
    }
  }

  /**
   * Loads from storage. Returns false (keeping a fresh save) if nothing usable is stored; a save that is
   * there but not of this version (or not JSON) is dropped, with every side slot of its progress, so
   * nothing is ever half-loaded.
   */
  load(): boolean {
    let raw: string | null = null;
    try {
      raw = this.storage?.getItem(SAVE_KEY) ?? null;
    } catch {
      raw = null;
    }
    if (raw !== null && newerSave(raw)) { this.newer = true; this.wiped = true; return false; }
    if (raw !== null && this.importJson(raw)) return true;
    // no save, or one we will not read: the side slots (the quest log's own, the trials', the Giant's,
    // the course splits) cannot stand alone
    dropProgress(this.storage);
    return false;
  }

  /** Reads a save envelope ({ v, world, savedAt, ...progress, pos }). False, changing nothing, for any other version. */
  importJson(json: string): boolean {
    let parsed: unknown;
    try {
      parsed = JSON.parse(json);
    } catch {
      return false;
    }
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return false;
    const env = parsed as Record<string, unknown>;
    if (env.v !== SAVE_VERSION) return false;
    this.state = migrate(env);
    this.savedWorld = typeof env.world === 'string' ? env.world : null;
    this.where = parseSpot(env.pos);
    this.state.hp = Math.min(this.state.hp, this.stats().maxHp);
    this.dead = this.state.hp <= 0;
    if (this.dead) this.respawn();
    this.regens = [];
    this.buffs = [];
    return true;
  }

  /** Start over: a new game, and the save and its side slots gone. Nothing is written again this page. */
  reset(): void {
    this.state = newSave();
    this.dead = false;
    this.regens = [];
    this.buffs = [];
    this.where = null;
    this.savedWorld = null;
    this.wiped = true;
    // (a newer build's save is not this one's to drop)
    if (!this.newer) dropProgress(this.storage);
  }

  exportJson(): string {
    return JSON.stringify({ v: SAVE_VERSION, world: this.world, savedAt: Date.now(), ...this.state, pos: this.where });
  }

  /** Call every frame (or a few times a second) with seconds elapsed. */
  tick(dt: number): void {
    if (!(dt > 0)) return;
    this.state.playTime += dt;
    if (this.regens.length) {
      let heal = 0;
      for (const r of this.regens) {
        const t = Math.min(dt, r.left);
        heal += r.perSecond * t;
        r.left -= t;
      }
      this.regens = this.regens.filter((r) => r.left > 0);
      this.healPlayer(heal);
    }
    if (this.buffs.length) {
      for (const b of this.buffs) b.left -= dt;
      this.buffs = this.buffs.filter((b) => b.left > 0);
    }
    this.sinceSave += dt;
    if (this.sinceSave >= this.autosaveEvery) this.save();
  }

  // ================================================================ event wiring
  private wire(): void {
    const on = <K extends keyof GameEvents>(k: K, fn: (p: GameEvents[K]) => void): void => {
      this.offs.push(this.bus.on(k, fn));
    };
    on('enemyKilled', (e) => this.onEnemyKilled(e));
    on('snuffStopped', (e) => this.onSnuffStopped(e));
    on('fireLit', (e) => this.onFireLit(e.id));
    on('fireSnuffed', (e) => {
      this.state.litFires = this.state.litFires.filter((f) => f !== e.id);
    });
    on('flagSet', (e) => this.onFlag(e.flag));
    on('courseFinished', (e) => this.onCourseFinished(e.course, e.result, e.completed));
    on('chestOpened', (e) => this.onChest(e.id, e.zone, e.tier));
    on('collectibleFound', (e) => this.onCollectible(e.kind, e.id));
    on('poiReached', (e) => {
      if (this.state.pois.includes(e.poi)) return;
      this.state.pois.push(e.poi);
      this.discover('poi', `Discovered: ${POIS[e.poi].name}`);
    });
    on('zoneEntered', (e) => {
      if (this.state.zones.includes(e.zone)) return;
      this.state.zones.push(e.zone);
      this.discover('zone', ZONES[e.zone].name, 'zone');
    });
    on('playerDied', () => this.die(false));
  }

  private discover(kind: DiscoveryKind, text: string, toastKind: GameEvents['toast']['kind'] = 'info'): void {
    this.grantXp(discoveryXp(kind, this.state.level), `discover:${kind}`);
    this.toast(text, toastKind);
  }

  private onEnemyKilled(e: GameEvents['enemyKilled']): void {
    const s = this.state;
    const st = this.stats();
    const base = enemyStats(e.kind, e.level, e.tier);
    this.grantXp(xpForKill(e.level, s.level, base.xp) * st.xpMult, `kill:${e.elite ?? e.kind}`);
    this.grantAcorns(rollAcorns(base.acorns, this.rng) * st.acornMult);
    for (const d of rollDrops(e.kind, e.level, e.tier, this.rng)) this.addItem(d.item, d.count);

    let bounty: BountyId;
    let count: number;
    if (e.elite) {
      count = s.eliteKills[e.elite] = (s.eliteKills[e.elite] ?? 0) + 1;
      bounty = e.elite;
    } else {
      count = s.kills[e.kind] = (s.kills[e.kind] ?? 0) + 1;
      bounty = e.kind;
    }
    const def = BOUNTIES[bounty];
    if (count === 1) this.earnTitle(def.title);
    if (!def.caught) this.bountyReached(bounty, count);
  }

  /** A snuffer stopped as it reached for a fire: the Snuffer Hunt counts these, not bodies. */
  private onSnuffStopped(e: GameEvents['snuffStopped']): void {
    const s = this.state;
    // only the hunt's own kind counts (a hushling caught at a lantern is not a snuffer)
    const hunt = (Object.values(BOUNTIES) as BountyDef[]).find((b) => b.caught && b.target === e.kind);
    if (!hunt) return;
    const n = ++s.snuffsStopped;
    if (s.bountiesClaimed.includes(hunt.id) || s.bountiesReady.includes(hunt.id)) return;
    if (n < hunt.need) this.toast(`Caught a ${ENEMIES[e.kind].name.toLowerCase()} at the ${FIRES[e.fire].name}! ${n} of ${hunt.need} for the ${hunt.name}.`, 'quest');
    this.bountyReached(hunt.id, n);
  }

  private bountyReached(bounty: BountyId, count: number): void {
    const s = this.state, def = BOUNTIES[bounty];
    if (count >= def.need && !s.bountiesReady.includes(bounty) && !s.bountiesClaimed.includes(bounty)) {
      s.bountiesReady.push(bounty);
      this.bus.emit('bountyDone', { bounty, title: def.name });
      this.toast(`${def.name} done! Claim it at the bounty board.`, 'quest');
    }
  }

  private earnTitle(title: string): void {
    const s = this.state;
    if (s.titles.includes(title)) return;
    s.titles.push(title);
    if (!s.activeTitle) s.activeTitle = title;
    // one producer: the HUD announces the title from this event (hud.ts), so no toast here as well
    this.bus.emit('titleEarned', { title });
  }

  private onFireLit(id: FireId): void {
    const s = this.state;
    if (!s.litFires.includes(id)) s.litFires.push(id);
    s.respawnFire = id;
    if (s.firesEverLit.includes(id)) return;
    s.firesEverLit.push(id);
    this.discover('fire', `${FIRES[id].name} lit. The morning spreads.`, 'good');
  }

  private onFlag(flag: FlagId): void {
    const s = this.state;
    if (!s.flags.includes(flag)) s.flags.push(flag);
    if (flag === 'mistfall_begun' && s.mistfall === 'before') {
      s.mistfall = 'active';
      this.bus.emit('mistfall', { phase: 'begin' });
    } else if (flag === 'mistfall_ended' && s.mistfall !== 'done') {
      s.mistfall = 'done';
      this.bus.emit('mistfall', { phase: 'end' });
    } else if (flag === 'boar_tamed') {
      s.boar.tamed = true;
    }
  }

  /** Names the tamed boar (shown on the sty). */
  nameBoar(name: string): void {
    this.state.boar.name = name.trim().slice(0, 24) || null;
  }

  private onCourseFinished(course: CourseId, result: number, completed: boolean): void {
    if (!completed || !Number.isFinite(result)) return;
    const s = this.state;
    const c = COURSES[course];
    const scored = 'scored' in c && c.scored;
    const medal = this.medalFor(course, result);
    const rec = s.courses[course];
    const improved = !rec || (scored ? result > rec.best : result < rec.best);
    const prevMedal = rec?.medal ?? 0;
    s.courses[course] = {
      best: improved ? result : rec.best,
      medal: Math.max(prevMedal, medal) as Medal,
      runs: (rec?.runs ?? 0) + 1,
    };
    if (improved) {
      this.bus.emit('personalBest', { course, result, medal });
      // a first run is a result, not a best: the course's own card says how it went
      if (rec) this.toast(`${c.name}: new personal best!`, 'good');
    }
    const level = zoneLevel(c.zone);
    for (let m = prevMedal + 1; m <= medal; m++) {
      const r = courseReward(level, m as 1 | 2 | 3);
      this.grantAcorns(r.acorns);
      this.grantXp(r.xp, `course:${course}`);
      this.toast(`${['Bronze', 'Silver', 'Gold'][m - 1]} medal on ${c.name}! +${r.acorns} acorns`, 'good');
    }
  }

  private onChest(id: string, zone: GameEvents['chestOpened']['zone'], tier: 'coffer' | 'barrow'): void {
    const s = this.state;
    if (s.chests.includes(id)) return;
    s.chests.push(id);
    const loot = rollChest(tier, Math.max(zoneLevel(zone), 1), this.rng);
    this.grantAcorns(loot.acorns);
    for (const it of loot.items) this.addItem(it.item, it.count);
    const names = loot.items.map((it) => `${it.count}× ${itemDef(it.item).name}`);
    this.toast(`${tier === 'coffer' ? 'Mossy coffer' : 'Barrow chest'}: ${[`${loot.acorns} acorns`, ...names].join(', ')}`, 'loot');
  }

  private onCollectible(kind: CollectibleId, id: string): void {
    const found = this.state.collectibles[kind];
    if (found.includes(id)) return;
    found.push(id);
    const c = COLLECTIBLES[kind];
    this.discover('collectible', `${c.name} ${found.length}/${c.total}`, 'loot');
  }

  private toast(text: string, kind: GameEvents['toast']['kind'] = 'info'): void {
    this.bus.emit('toast', { text, kind });
  }
}

/** A save written by a newer build: an envelope whose version is a number above SAVE_VERSION. */
export function newerSave(raw: string): boolean {
  try {
    const v = (JSON.parse(raw) as { v?: unknown } | null)?.v;
    return typeof v === 'number' && v > SAVE_VERSION;
  } catch { return false; }
}
