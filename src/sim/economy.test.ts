import { describe, expect, it } from 'vitest';
import { ELITES, ENEMIES, WEAPONS, type EliteId, type EnemyId, type OddmentId, type WeaponId } from '../data/roster';
import { ITEMS } from './data/items';
import { kindsNearLevel } from './data/loot';
import { GOODS, KILN_TIERS, kilnCost, PACK_TIERS, WEAPON_PRICES } from './data/shops';
import { MAIN } from './quests/content/main';
import { mulberry32 } from './rng';
import { KILLS_PER_MINUTE, MAX_LEVEL, QUEST_ACORN_RATIO, xpToNext } from './rules';
import { Sim } from './sim';

interface Run {
  minutes: number;
  /** Minutes spent on each level, index = level. */
  perLevel: number[];
  kills: number;
  /** Acorns in hand as each level is reached, index = level. */
  heldAt: number[];
  /** Oakheart Stews bought (the late repeatable sink). */
  stews: number;
  weaponBoughtAt: Partial<Record<WeaponId, number>>;
  kilnAt: number[];
  packAt: number[];
  upgradesAt: number[];
  killAcorns: number;
  questAcorns: number;
  sellAcorns: number;
  bountyAcorns: number;
  log: string[];
}

/**
 * A plain player: fights on-level mobs in the right country, turns in a
 * quest every few kills (quests match kill xp and pay 40% of acorns), kills
 * each elite once at its level, sells spare oddments, and shops in the order
 * weapons > kiln > pack > upgrades for the equipped melee weapon.
 */
function playthrough(seed: number): Run {
  const rng = mulberry32(seed);
  const sim = new Sim({ rng: mulberry32(seed + 1) });
  const run: Run = { minutes: 0, perLevel: [], kills: 0, heldAt: [], stews: 0, weaponBoughtAt: {}, kilnAt: [], packAt: [], upgradesAt: [], killAcorns: 0, questAcorns: 0, sellAcorns: 0, bountyAcorns: 0, log: [] };
  let questXpOwed = 0;
  let questAcornsOwed = 0;
  const elitesDone = new Set<EliteId>();

  const needed = (): Map<OddmentId, number> => {
    const need = new Map<OddmentId, number>();
    const want = (items: Partial<Record<OddmentId, number>> | undefined): void => {
      for (const [k, n] of Object.entries(items ?? {}) as [OddmentId, number][]) need.set(k, Math.max(need.get(k) ?? 0, n));
    };
    const k = sim.state.kilnTier;
    for (let t = k; t < Math.min(k + 2, KILN_TIERS.length); t++) want(kilnCost(t + 1, sim.level()).items);
    want(sim.nextUpgradeCost(sim.state.equipped.melee)?.items);
    return need;
  };

  const sellSpare = (): void => {
    const need = needed();
    for (const slot of [...sim.state.pack]) {
      const def = ITEMS[slot.item];
      if (!def) continue;
      const keep = def.kind === 'oddment' ? need.get(slot.item as OddmentId) ?? 0 : 5;
      const spare = sim.countItem(slot.item) - keep;
      if (spare > 0) run.sellAcorns += sim.sellItem(slot.item, spare);
    }
  };

  const shop = (): void => {
    const L = sim.level();
    for (const w of Object.keys(WEAPONS) as WeaponId[]) {
      if (sim.buy('marigold', w).ok) run.weaponBoughtAt[w] = L;
    }
    // Save for a weapon that unlocks next level rather than spending it all.
    const upcoming = (Object.keys(WEAPONS) as WeaponId[]).find((w) => !(w in sim.state.weapons) && WEAPONS[w].unlock <= L + 1);
    const reserve = upcoming ? WEAPON_PRICES[upcoming] : 0;
    const spendable = (price: number): boolean => sim.state.acorns - price >= reserve;
    const kilnNext = KILN_TIERS[sim.state.kilnTier];
    if (kilnNext && spendable(kilnNext.acorns) && sim.upgradeKiln().ok) run.kilnAt.push(L);
    const packNext = PACK_TIERS[sim.state.packTier + 1];
    if (packNext && spendable(packNext.acorns + (kilnNext?.acorns ?? 0) * 0.5) && sim.buyPack().ok) run.packAt.push(L);
    const up = sim.nextUpgradeCost(sim.state.equipped.melee);
    if (up && spendable(up.acorns + (kilnNext?.acorns ?? 0)) && sim.upgradeWeapon(sim.state.equipped.melee).ok) run.upgradesAt.push(L);
    // From the downs on, keep a few stews for the hard fights (bought with what is left over),
    // and drink one every other trip to town: the late country is all hard fights.
    if (L >= 15 && (visits++ & 1) && sim.countItem('oakheart_stew') > 0) sim.useItem('oakheart_stew');
    if (L >= 15) for (let i = sim.countItem('oakheart_stew'); i < 3 && spendable(140 + (kilnNext?.acorns ?? 0)); i++) if (sim.buy('dunmow', 'oakheart_stew').ok) run.stews++;
    // Use the best melee weapon owned.
    const best = (Object.keys(sim.state.weapons) as WeaponId[]).filter((w) => WEAPONS[w].kind === 'melee').sort((a, b) => WEAPONS[b].unlock - WEAPONS[a].unlock)[0];
    if (best && best !== sim.state.equipped.melee) sim.equip(best);
  };

  let visits = 0;
  let lastLevel = 1;
  let sinceQuest = 0;
  let killsAtLevelStart = 0;
  while (sim.level() < MAX_LEVEL && run.kills < 5000) {
    const L = sim.level();
    // Elites at their level, once each.
    for (const id of Object.keys(ELITES) as EliteId[]) {
      const e = ELITES[id];
      if (e.level === L && !elitesDone.has(id) && e.role !== 'final' && e.role !== 'endgame') {
        elitesDone.add(id);
        const before = sim.state.acorns;
        if (sim.countItem('oakheart_stew') > 0) sim.useItem('oakheart_stew');
        sim.bus.emit('enemyKilled', { kind: e.kind, level: e.level, tier: e.role === 'boss' ? 'boss' : 'elite', elite: id, zone: e.zone, weapon: 'staff', onFire: false });
        run.killAcorns += sim.state.acorns - before;
        run.kills += e.role === 'boss' ? 8 : 4; // an elite takes a while
      }
    }
    // Mostly on-level country; one fight in five goes back for a missing oddment.
    let kinds = kindsNearLevel(L);
    let level = Math.max(1, L + Math.floor(rng() * 3) - 1);
    if (rng() < 0.2) {
      const missing = [...needed()].filter(([id, n]) => sim.countItem(id) < n).map(([id]) => id);
      const farm = (Object.keys(ENEMIES) as EnemyId[]).filter((k) => ENEMIES[k].band[0] <= L && missing.some((m) => (ENEMIES[k].drops as readonly string[]).includes(m)));
      if (farm.length) {
        kinds = farm;
        level = -1;
      }
    }
    const kind = kinds[Math.floor(rng() * kinds.length)];
    if (level < 0) level = Math.min(L, ENEMIES[kind].band[1]);
    const tier = rng() < 0.05 ? 'rare' : 'normal';
    const xpBefore = sim.state.xp + sumXpTo(sim.level());
    const before = sim.state.acorns;
    // a snuffer fought where snuffers go, by the fires: one in four is caught in the act first (the Snuffer Hunt)
    if (kind === 'snuffer' && rng() < 0.25) sim.bus.emit('snuffStopped', { kind, fire: 'hollow_gate' });
    sim.bus.emit('enemyKilled', { kind, level, tier, zone: 'meadow', weapon: 'staff', onFire: false });
    const gained = sim.state.acorns - before;
    run.killAcorns += gained;
    questXpOwed += sim.state.xp + sumXpTo(sim.level()) - xpBefore;
    questAcornsOwed += gained * QUEST_ACORN_RATIO;
    run.kills += 1;
    sinceQuest += 1;
    if (sinceQuest === 6) {
      sinceQuest = 0;
      for (const b of [...sim.state.bountiesReady]) {
        const a = sim.state.acorns;
        sim.claimBounty(b);
        run.bountyAcorns += sim.state.acorns - a;
      }
      sim.grantXp(questXpOwed, 'quest');
      sim.grantAcorns(questAcornsOwed);
      run.questAcorns += Math.round(questAcornsOwed);
      questXpOwed = 0;
      questAcornsOwed = 0;
      sellSpare();
      shop();
    }
    if (sim.level() !== lastLevel) {
      run.log.push(`L${lastLevel}→${sim.level()} at ${(run.kills / KILLS_PER_MINUTE).toFixed(0)} min, acorns ${sim.state.acorns}, kiln ${sim.state.kilnTier}, pack ${sim.state.packTier}, ${sim.state.equipped.melee}+${sim.state.weapons[sim.state.equipped.melee]}`);
      run.perLevel[lastLevel] = (run.kills - killsAtLevelStart) / KILLS_PER_MINUTE;
      run.heldAt[sim.level()] = sim.state.acorns;
      killsAtLevelStart = run.kills;
      lastLevel = sim.level();
    }
  }
  run.minutes = run.kills / KILLS_PER_MINUTE;
  return run;
}

function sumXpTo(level: number): number {
  let total = 0;
  for (let l = 1; l < level; l++) total += xpToNext(l);
  return total;
}

describe('economy', () => {
  const runs = [11, 22, 33].map(playthrough);

  it('reaches level 20 in a sane time', () => {
    for (const r of runs) {
      expect(r.minutes).toBeGreaterThan(100);
      expect(r.minutes).toBeLessThan(180);
      expect(r.perLevel[1]).toBeLessThan(4);
      expect(r.perLevel[19]).toBeGreaterThan(8);
      expect(r.perLevel[19]).toBeLessThan(16);
    }
  });

  it('can afford each weapon near its unlock level', () => {
    for (const r of runs) {
      for (const w of Object.keys(WEAPONS) as WeaponId[]) {
        if (w === 'staff') continue;
        const at = r.weaponBoughtAt[w];
        expect(at, `${w} bought`).toBeDefined();
        expect(at ?? 99, `${w} bought by level ${WEAPONS[w].unlock + 1}`).toBeLessThanOrEqual(WEAPONS[w].unlock + 1);
      }
    }
  });

  it('buys every kiln tier by about level 19', () => {
    for (const r of runs) {
      expect(r.kilnAt.length).toBe(KILN_TIERS.length);
      expect(r.kilnAt[r.kilnAt.length - 1]).toBeLessThanOrEqual(19);
    }
  });

  it('late acorns still have somewhere to go: the last tiers land late and the purse stays in hundreds, not thousands', () => {
    for (const r of runs) {
      expect(r.kilnAt[r.kilnAt.length - 1]).toBeGreaterThanOrEqual(16);
      expect(r.packAt[r.packAt.length - 1]).toBeGreaterThanOrEqual(16);
      expect(r.stews).toBeGreaterThan(5);
      // averaged over the last levels, a hero is never sitting on a fortune with nothing to buy
      const late = r.heldAt.slice(16, 20);
      expect(late.reduce((a, b) => a + b, 0) / late.length).toBeLessThan(2500);
    }
  });

  it('quests supply roughly 40% of acorns', () => {
    for (const r of runs) {
      const share = r.questAcorns / (r.killAcorns + r.questAcorns + r.sellAcorns + r.bountyAcorns);
      expect(share).toBeGreaterThan(0.3);
      expect(share).toBeLessThan(0.45);
    }
  });

  it('prints the run for tuning', () => {
    const r = runs[0];
    // ECON_LOG=1 pnpm vitest run src/sim/economy.test.ts --silent=false
    if ((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.ECON_LOG) {
      console.log(r.log.join('\n'));
      console.log({ heldAt: r.heldAt.join(' '), stews: r.stews });
      console.log({ minutes: r.minutes, weapons: r.weaponBoughtAt, kiln: r.kilnAt, pack: r.packAt, upgrades: r.upgradesAt, kill: r.killAcorns, quest: r.questAcorns, sell: r.sellAcorns, bounty: r.bountyAcorns });
    }
    expect(r.log.length).toBe(MAX_LEVEL - 1);
  });
});

describe('the first purse', () => {
  it('First Light pays for a honey cake at the inn, so the first meal needs no selling', () => {
    const first = MAIN.find((q) => q.id === 'main_first_light')!;
    const cake = GOODS.dunmow.find((g) => g.id === 'honey_cake')!;
    const cheapest = Math.min(...GOODS.dunmow.filter((g) => !g.minLevel).map((g) => g.acorns));
    expect(first.rewards.acorns).toBeGreaterThanOrEqual(cake.acorns);
    expect(first.rewards.acorns).toBeGreaterThanOrEqual(cheapest);
  });
});
