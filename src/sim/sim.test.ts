import { describe, expect, it } from 'vitest';
import type { GameEvents } from '../core/events';
import { FIRES, type FireId } from '../data/roster';
import { BOUNTIES } from './data/bounties';
import { kilnCost, PACK_TIERS, WEAPON_PRICES } from './data/shops';
import { mulberry32 } from './rng';
import { deathPenalty, xpToNext } from './rules';
import { Sim, type KeyValueStorage } from './sim';
import { migrate, newSave, SAVE_KEY } from './state';

function record<K extends keyof GameEvents>(sim: Sim, k: K): GameEvents[K][] {
  const out: GameEvents[K][] = [];
  sim.bus.on(k, (p) => out.push(p));
  return out;
}

const kill = (sim: Sim, over: Partial<GameEvents['enemyKilled']> = {}): void =>
  sim.bus.emit('enemyKilled', { kind: 'mossling', level: 1, tier: 'normal', zone: 'meadow', weapon: 'staff', onFire: false, ...over });

class MemoryStorage implements KeyValueStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null {
    return this.map.get(k) ?? null;
  }
  setItem(k: string, v: string): void {
    this.map.set(k, v);
  }
  removeItem(k: string): void {
    this.map.delete(k);
  }
}

describe('killing things', () => {
  it('grants xp, acorns, levels, a first-kill title and bounty progress', () => {
    const sim = new Sim({ rng: mulberry32(1) });
    const xp = record(sim, 'xpGained');
    const levels = record(sim, 'levelUp');
    const titles = record(sim, 'titleEarned');
    const bounties = record(sim, 'bountyDone');
    const toasts = record(sim, 'toast');
    kill(sim);
    // a title is announced once: the HUD speaks for titleEarned, the sim adds no toast of its own (CRITIC-R1 D19)
    expect(toasts.filter((t) => t.text.includes(BOUNTIES.mossling.title))).toEqual([]);
    expect(xp[0].amount).toBeGreaterThan(0);
    expect(sim.state.acorns).toBeGreaterThan(0);
    expect(titles).toEqual([{ title: BOUNTIES.mossling.title }]);
    expect(sim.state.activeTitle).toBe(BOUNTIES.mossling.title);
    for (let i = 1; i < BOUNTIES.mossling.need; i++) kill(sim);
    expect(titles).toHaveLength(1);
    expect(bounties).toEqual([{ bounty: 'mossling', title: BOUNTIES.mossling.name }]);
    expect(levels.length).toBeGreaterThan(0);
    expect(sim.state.kills.mossling).toBe(BOUNTIES.mossling.need);
    expect(sim.bountyStatus('mossling')).toMatchObject({ have: BOUNTIES.mossling.need, ready: true, claimed: false });
  });

  it('pays a bounty and hangs a trophy only once, at the board', () => {
    const sim = new Sim({ rng: mulberry32(2) });
    expect(sim.claimBounty('burrback')).toBe(false);
    for (let i = 0; i < BOUNTIES.burrback.need; i++) kill(sim, { kind: 'burrback' });
    const before = sim.state.acorns;
    expect(sim.claimBounty('burrback')).toBe(true);
    expect(sim.state.acorns).toBe(before + BOUNTIES.burrback.acorns);
    expect(sim.state.trophies).toContain('burrback');
    expect(sim.claimBounty('burrback')).toBe(false);
    kill(sim, { kind: 'burrback' });
    expect(sim.state.bountiesReady).not.toContain('burrback');
  });

  it('counts elites separately and gives their own title', () => {
    const sim = new Sim({ rng: mulberry32(3) });
    const titles = record(sim, 'titleEarned');
    kill(sim, { kind: 'mossling', level: 4, tier: 'elite', elite: 'burrbeard' });
    expect(sim.state.eliteKills.burrbeard).toBe(1);
    expect(sim.state.kills.mossling).toBeUndefined();
    expect(titles.map((t) => t.title)).toEqual([BOUNTIES.burrbeard.title]);
    expect(sim.state.bountiesReady).toContain('burrbeard');
    expect(sim.state.pack.some((s) => s.item === 'moss_tuft' || s.item === 'acorn_cap')).toBe(true);
  });

  it('gives grey mobs a tenth of the xp', () => {
    const sim = new Sim({ rng: mulberry32(4) });
    sim.cheat.setLevel(10);
    const xp = record(sim, 'xpGained');
    kill(sim, { level: 10 });
    kill(sim, { level: 3 });
    expect(xp[1].amount).toBeLessThanOrEqual(Math.ceil(xp[0].amount / 10) + 1);
  });

  it('levels through several bars at once and stops at 20', () => {
    const sim = new Sim();
    const levels = record(sim, 'levelUp');
    sim.grantXp(xpToNext(1) + xpToNext(2) + 5, 'test');
    expect(sim.level()).toBe(3);
    expect(sim.state.xp).toBe(5);
    expect(levels.map((l) => l.level)).toEqual([2, 3]);
    sim.grantXp(10_000_000, 'test');
    expect(sim.level()).toBe(20);
    expect(sim.state.xp).toBe(0);
    expect(sim.state.hp).toBe(sim.stats().maxHp);
  });
});

describe('pack', () => {
  it('stacks, fills slots and sells overflow for half value', () => {
    const sim = new Sim();
    sim.state.pack = [];
    const toasts = record(sim, 'toast');
    const slots = sim.packSlots();
    expect(slots).toBe(PACK_TIERS[0].slots);
    expect(sim.addItem('moss_tuft', 20 * slots)).toBe(20 * slots);
    expect(sim.packUsed()).toBe(slots);
    const before = sim.state.acorns;
    expect(sim.addItem('wisp_glass', 4)).toBe(0);
    expect(sim.state.acorns).toBe(before + Math.floor((13 * 4) / 2));
    expect(toasts.at(-1)?.kind).toBe('warn');
    // Topping up an existing stack still works when full.
    sim.removeItem('moss_tuft', 3);
    expect(sim.addItem('moss_tuft', 5)).toBe(3);
  });

  it('a quest gift squeezes into a full pack rather than selling itself', () => {
    const sim = new Sim();
    sim.state.pack = [];
    const slots = sim.packSlots();
    sim.addItem('moss_tuft', 20 * slots);
    const before = sim.state.acorns;
    // the Long Stair's Lamp Oil, handed over with every slot taken
    expect(sim.grantItem('lamp_oil', 2)).toBe(2);
    expect(sim.countItem('lamp_oil')).toBe(2);
    expect(sim.state.acorns).toBe(before);
    expect(sim.packUsed()).toBe(slots + 1);
    // and it is still there after a reload
    const back = new Sim();
    expect(back.importJson(sim.exportJson())).toBe(true);
    expect(back.countItem('lamp_oil')).toBe(2);
  });

  it('every gift squeezed past a full pack stays over a reload, however many', () => {
    // chapter after chapter handed in with the pack full: each reward's food and oil is a stack of its own
    const sim = new Sim();
    sim.state.pack = [];
    const slots = sim.packSlots();
    sim.addItem('moss_tuft', 20 * slots);
    const gifts = ['lamp_oil', 'honey_cake', 'blackberry_tart', 'boar_treat', 'nettle_soup', 'elderflower_cordial'];
    for (const g of gifts) expect(sim.grantItem(g, 1)).toBe(1);
    expect(sim.packUsed()).toBe(slots + gifts.length);
    const back = new Sim();
    expect(back.importJson(sim.exportJson())).toBe(true);
    for (const g of gifts) expect(back.countItem(g), g).toBe(1);
  });

  it('keeps key items and trinkets off the pack', () => {
    const sim = new Sim();
    const used = sim.packUsed();
    expect(sim.grantItem('mill_key', 1)).toBe(1);
    expect(sim.grantItem('quest_mushroom_basket', 2)).toBe(2);
    expect(sim.grantItem('clover', 1)).toBe(1);
    expect(sim.packUsed()).toBe(used);
    expect(sim.countItem('quest_mushroom_basket')).toBe(2);
    expect(sim.removeItem('quest_mushroom_basket', 2)).toBe(true);
    expect(sim.countItem('quest_mushroom_basket')).toBe(0);
    expect(sim.state.trinkets).toContain('clover');
    expect(sim.sellItem('mill_key')).toBe(0);
  });

  it('uses food to heal and sorts and sells', () => {
    const sim = new Sim();
    sim.damagePlayer(80);
    const fx = sim.useItem('honey_cake');
    expect(fx?.heal).toBe(35);
    expect(sim.state.hp).toBe(55);
    expect(sim.countItem('honey_cake')).toBe(2);
    expect(sim.useItem('moss_tuft')).toBeNull();
    sim.addItem('moss_tuft', 3);
    sim.addItem('lamp_oil', 1);
    sim.sortPack();
    expect(sim.state.pack[0].item).toBe('honey_cake');
    expect(sim.sellItem('moss_tuft', 3)).toBe(9);
    expect(sim.useItem('lamp_oil')?.relight?.seconds).toBe(sim.stats().flameSeconds);
  });

  it('heals over time from regen food on tick', () => {
    const sim = new Sim();
    sim.damagePlayer(90);
    sim.addItem('nettle_soup', 1);
    const fx = sim.useItem('nettle_soup');
    expect(fx?.regen).toEqual({ amount: 60, seconds: 20 });
    sim.tick(10);
    expect(sim.state.hp).toBe(40);
    sim.tick(30);
    expect(sim.state.hp).toBe(70);
  });
});

describe('shops', () => {
  it('locks weapons by level and checks the purse', () => {
    const sim = new Sim();
    const sling = sim.shopStock('marigold').find((e) => e.id === 'sling');
    expect(sling?.locked).toBe('Reach level 2');
    expect(sim.buy('marigold', 'sling').ok).toBe(false);
    sim.cheat.setLevel(2);
    expect(sim.buy('marigold', 'sling')).toEqual({ ok: false, reason: 'You can’t afford that yet.' });
    sim.cheat.giveAcorns(WEAPON_PRICES.sling);
    const unlocked = record(sim, 'weaponUnlocked');
    expect(sim.buy('marigold', 'sling').ok).toBe(true);
    expect(unlocked).toEqual([{ weapon: 'sling' }]);
    expect(sim.state.acorns).toBe(0);
    expect(sim.state.equipped.ranged).toBe('sling');
    expect(sim.shopStock('marigold').find((e) => e.id === 'sling')?.owned).toBe(true);
    expect(sim.buy('marigold', 'sling').ok).toBe(false);
  });

  it('upgrades weapons with acorns and oddments, up to tier 5', () => {
    const sim = new Sim();
    sim.cheat.setLevel(20);
    sim.cheat.giveAcorns(100_000);
    expect(sim.upgradeWeapon('staff').reason).toBe('You can’t afford that yet.');
    for (let t = 1; t <= 5; t++) {
      const cost = sim.nextUpgradeCost('staff');
      for (const [id, n] of Object.entries(cost?.items ?? {})) sim.addItem(id, n);
      expect(sim.upgradeWeapon('staff').ok).toBe(true);
    }
    expect(sim.state.weapons.staff).toBe(5);
    expect(sim.upgradeWeapon('staff').reason).toBe('Fully upgraded');
    expect(sim.weaponStats('staff').hit).toBeCloseTo(sim.stats().power * 1.6, 1);
    expect(sim.upgradeWeapon('axe').ok).toBe(false);
  });

  it('raises the kiln and the pack', () => {
    const sim = new Sim();
    sim.cheat.giveAcorns(100_000);
    expect(sim.upgradeKiln().reason).toBe('Reach level 4');
    sim.cheat.setLevel(20);
    // at level 20 Maeve asks for the downs' drops, not the thicket's (problem 54)
    for (const [id, n] of Object.entries(kilnCost(1, 20).items ?? {})) sim.addItem(id, n!);
    const kiln = record(sim, 'kilnUpgraded');
    expect(sim.upgradeKiln().ok).toBe(true);
    expect(kiln).toEqual([{ tier: 1 }]);
    expect(sim.stats().fireBonus).toBeCloseTo(0.22);
    for (let i = 1; i < PACK_TIERS.length; i++) expect(sim.buyPack().ok).toBe(true);
    expect(sim.packSlots()).toBe(32);
    expect(sim.buyPack().ok).toBe(false);
  });

  it('trades trinkets for collectibles and equips two', () => {
    const sim = new Sim();
    expect(sim.buy('tuft', 'dew_locket').ok).toBe(false);
    for (let i = 0; i < 4; i++) sim.bus.emit('collectibleFound', { kind: 'dewdrop', id: `d${i}` });
    sim.bus.emit('collectibleFound', { kind: 'dewdrop', id: 'd0' });
    expect(sim.collectibleBalance('dewdrop')).toBe(4);
    expect(sim.buy('tuft', 'dew_locket').ok).toBe(true);
    expect(sim.collectibleBalance('dewdrop')).toBe(0);
    expect(sim.equipTrinket('dew_locket', 0)).toBe(true);
    expect(sim.equipTrinket('clover', 1)).toBe(false);
    expect(sim.stats().maxHp).toBe(108);
    expect(sim.equipTrinket('dew_locket', 1)).toBe(true);
    expect(sim.state.equippedTrinkets).toEqual([null, 'dew_locket']);
  });

  it('refuses goods when the pack is full', () => {
    const sim = new Sim();
    sim.cheat.giveAcorns(1000);
    sim.state.pack = [];
    sim.addItem('moss_tuft', 20 * sim.packSlots());
    expect(sim.buy('dunmow', 'toasted_crumpet').reason).toBe('Your pack is full.');
  });
});

describe('courses', () => {
  it('tracks timed personal bests (lower is better) and pays each medal once', () => {
    const sim = new Sim();
    const pbs = record(sim, 'personalBest');
    const finish = (result: number, completed = true): void => sim.bus.emit('courseFinished', { course: 'stones', result, completed });
    finish(70);
    expect(pbs).toEqual([{ course: 'stones', result: 70, medal: 0 }]);
    expect(sim.courseBest('stones')).toBe(70);
    const a0 = sim.state.acorns;
    finish(40);
    expect(pbs.at(-1)).toEqual({ course: 'stones', result: 40, medal: 2 });
    const a1 = sim.state.acorns;
    expect(a1).toBeGreaterThan(a0);
    finish(50);
    expect(pbs).toHaveLength(2);
    expect(sim.state.acorns).toBe(a1);
    finish(10, false);
    expect(sim.courseBest('stones')).toBe(40);
    finish(30);
    expect(sim.state.courses.stones).toMatchObject({ best: 30, medal: 3, runs: 4 });
  });

  it('tracks scored personal bests (higher is better)', () => {
    const sim = new Sim();
    const pbs = record(sim, 'personalBest');
    sim.bus.emit('courseFinished', { course: 'archery', result: 320, completed: true });
    sim.bus.emit('courseFinished', { course: 'archery', result: 200, completed: true });
    sim.bus.emit('courseFinished', { course: 'archery', result: 900, completed: true });
    expect(pbs.map((p) => [p.result, p.medal])).toEqual([[320, 1], [900, 3]]);
    expect(sim.medalFor('archery', 551)).toBe(2);
    expect(sim.medalFor('drift', 48)).toBe(3);
    expect(sim.medalFor('drift', 76)).toBe(0);
  });
});

describe('world events', () => {
  it('tracks fires, morning and respawn point through Mistfall', () => {
    const sim = new Sim();
    const xp = record(sim, 'xpGained');
    const mist = record(sim, 'mistfall');
    sim.bus.emit('fireLit', { id: 'meadow_stile', first: true });
    expect(sim.isFireLit('meadow_stile')).toBe(true);
    expect(sim.litFireCount('meadow')).toBe(1);
    expect(sim.respawnFire()).toBe('meadow_stile');
    expect(xp).toHaveLength(1);
    const surface = (Object.keys(FIRES) as FireId[]).filter((f) => ['hollow', 'meadow', 'thicket', 'bog', 'quarry', 'ridge', 'downs'].includes(FIRES[f].zone));
    expect(sim.morningFraction()).toBeCloseTo(1 / surface.length);
    sim.bus.emit('flagSet', { flag: 'mistfall_begun' });
    expect(sim.state.mistfall).toBe('active');
    sim.bus.emit('fireSnuffed', { id: 'meadow_stile' });
    expect(sim.respawnFire()).toBe('hollow_pond');
    sim.bus.emit('fireLit', { id: 'meadow_stile', first: false });
    expect(xp).toHaveLength(1);
    sim.bus.emit('flagSet', { flag: 'mistfall_ended' });
    expect(mist.map((m) => m.phase)).toEqual(['begin', 'end']);
    expect(sim.hasFlag('mistfall_ended')).toBe(true);
    sim.cheat.lightAll();
    expect(sim.morningFraction()).toBe(1);
  });

  it('records chests, pois, zones and collectibles once', () => {
    const sim = new Sim({ rng: mulberry32(9) });
    sim.bus.emit('chestOpened', { id: 'c1', zone: 'bog', tier: 'barrow' });
    const acorns = sim.state.acorns;
    expect(acorns).toBeGreaterThan(0);
    sim.bus.emit('chestOpened', { id: 'c1', zone: 'bog', tier: 'barrow' });
    expect(sim.state.acorns).toBe(acorns);
    const xp = record(sim, 'xpGained');
    sim.bus.emit('poiReached', { poi: 'ford', first: true });
    sim.bus.emit('poiReached', { poi: 'ford', first: true });
    sim.bus.emit('zoneEntered', { zone: 'meadow', first: true });
    sim.bus.emit('zoneEntered', { zone: 'hollow', first: true });
    expect(xp).toHaveLength(2);
    expect(sim.state.zones).toEqual(['hollow', 'meadow']);
  });

  it('dies once, charges the mending fee and respawns at full health', () => {
    const sim = new Sim();
    sim.cheat.giveAcorns(1000);
    const died = record(sim, 'playerDied');
    sim.damagePlayer(500);
    expect(sim.isDead()).toBe(true);
    expect(sim.state.acorns).toBe(1000 - deathPenalty(1000));
    sim.bus.emit('playerDied', {});
    sim.damagePlayer(10);
    expect(died).toHaveLength(2); // ours, then the test's own emit
    expect(sim.state.acorns).toBe(1000 - deathPenalty(1000));
    expect(sim.respawn()).toBe('hollow_pond');
    expect(sim.state.hp).toBe(sim.stats().maxHp);
  });
});

describe('save', () => {
  it('round-trips through storage', () => {
    const storage = new MemoryStorage();
    const a = new Sim({ storage, rng: mulberry32(5) });
    for (let i = 0; i < 20; i++) kill(a, { kind: 'burrback' });
    a.bus.emit('courseFinished', { course: 'drift', result: 50, completed: true });
    a.cheat.unlockAll();
    a.equipTrinket('whetstone', 0);
    a.state.quests = { log: [{ id: 'q1', step: 2 }] };
    a.state.settings.quality = 'low';
    a.save();
    expect(storage.getItem(SAVE_KEY)).not.toBeNull();
    const b = new Sim({ storage });
    expect(b.load()).toBe(true);
    expect(b.state).toEqual(a.state);
  });

  it('autosaves from tick', () => {
    const storage = new MemoryStorage();
    const sim = new Sim({ storage, autosaveSeconds: 10 });
    const saved = record(sim, 'saved');
    sim.tick(4);
    sim.tick(7);
    expect(saved).toHaveLength(1);
    expect(sim.state.playTime).toBe(11);
  });

  it('survives junk and resets', () => {
    for (const junk of [null, 42, 'x', [], { level: 'nine', pack: [{ item: 5 }], weapons: { laser: 3 } }]) {
      const s = migrate(junk);
      expect(s.level).toBe(1);
      expect(s.weapons).toEqual({ staff: 0 });
    }
    const s = migrate({
      level: 99, acorns: -5, hp: 'lots', packTier: 9, weapons: { axe: 12 }, equipped: { melee: 'axe', ranged: 'axe' },
      litFires: ['meadow_stile', 'nowhere', 'meadow_stile'], trinkets: ['clover', 'bogus'], equippedTrinkets: ['clover', 'clover'],
      courses: { drift: { best: 40, medal: 9 }, nope: { best: 1 } }, settings: { quality: 'ultra', volume: { music: 4 } },
      bountiesReady: ['mossling', 'nobody'], quests: { anything: true },
    });
    expect(s.level).toBe(20);
    expect(s.acorns).toBe(0);
    expect(s.packTier).toBe(PACK_TIERS.length - 1);
    expect(s.weapons).toEqual({ staff: 0, axe: 5 });
    expect(s.equipped).toEqual({ melee: 'axe', ranged: null });
    expect(s.litFires).toEqual(['meadow_stile']);
    expect(s.equippedTrinkets).toEqual(['clover', null]);
    expect(s.courses).toEqual({ drift: { best: 40, medal: 3, runs: 1 } });
    expect(s.settings.quality).toBe('auto');
    expect(s.settings.volume.music).toBe(1);
    expect(s.bountiesReady).toEqual(['mossling']);
    expect(s.quests).toEqual({ anything: true });

    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, '{not json');
    const sim = new Sim({ storage });
    expect(sim.load()).toBe(false);
    sim.cheat.giveAcorns(5);
    sim.save();
    sim.reset();
    expect(sim.state).toEqual(newSave());
    expect(storage.getItem(SAVE_KEY)).toBeNull();
  });
});
