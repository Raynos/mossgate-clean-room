// Does the story carry you? A hero who plays the main quest, and the one side
// quest the tracker suggests whenever the next chapter is out of reach, must
// meet every chapter's level. XP comes from what the quests themselves ask:
// rewards, the foes and elites they send you after (at their zone's level),
// the waves a chapter makes you hold (the Mistfall's beacons, the Thornring),
// and the first lighting of each fire they send you to.
import { describe, expect, it } from 'vitest';
import { BEACONS, ELITES, ENEMIES, MAX_LEVEL, ZONES, type EliteId, type EnemyId, type FireId, type FlagId, type ZoneId } from '../../data/roster';
import { MISTFALL_BEACON_WAVES, THORNRING_WAVES } from '../../game/combat/encounters';
import type { Wave } from '../../game/combat/types';
import { discoveryXp, enemyStats, xpForKill, xpToNext } from '../rules';
import { FakeHost, playQuest } from './fake-host';
import { createQuestLog, MAIN_QUEST_IDS, type QuestLog } from './index';

/** A FakeHost whose hero levels up from the xp the chain earns. */
class XpHost extends FakeHost {
  earned = { quest: 0, kills: 0, elites: 0, fires: 0 };
  private bucket: keyof XpHost['earned'] = 'quest';
  constructor() {
    super();
    // a Thornring ring is cleared by holding its five waves
    this.bus.on('arenaCleared', (e) => this.holdWaves(THORNRING_WAVES[e.ring - 1] ?? []));
  }
  override grantXp(amount: number): void {
    this.earned[this.bucket] += amount;
    this.xp += amount;
    while (this.lvl < MAX_LEVEL && this.xp >= xpToNext(this.lvl)) {
      this.xp -= xpToNext(this.lvl);
      this.lvl++;
      this.bus.emit('levelUp', { level: this.lvl });
    }
    if (this.lvl >= MAX_LEVEL) this.xp = 0;
  }
  private as(b: keyof XpHost['earned'], amount: number): void {
    const was = this.bucket;
    this.bucket = b;
    this.grantXp(amount);
    this.bucket = was;
  }
  override kill(kind: EnemyId, opts: { elite?: EliteId; rare?: boolean; zone?: ZoneId; onFire?: boolean } = {}): void {
    if (opts.elite) {
      const L = ELITES[opts.elite].level;
      this.as('elites', xpForKill(L, this.lvl, enemyStats(kind, L, 'elite').xp));
    } else {
      // a foe of the zone it is asked for, at the middle of that zone's band
      const band = ZONES[opts.zone ?? ENEMIES[kind].zone].band ?? ENEMIES[kind].band;
      const L = Math.round((band[0] + band[1]) / 2);
      this.as('kills', xpForKill(L, this.lvl, enemyStats(kind, L, opts.rare ? 'rare' : 'normal').xp));
    }
    super.kill(kind, opts);
  }
  /** Every foe in these waves, at the level the wave sends it. */
  holdWaves(waves: readonly Wave[]): void {
    for (const w of waves) for (const sp of w.spawns) for (let i = 0; i < sp.count; i++) {
      if (sp.elite) { const L = ELITES[sp.elite].level; this.as('elites', xpForKill(L, this.lvl, enemyStats(ELITES[sp.elite].kind, L, 'elite').xp)); }
      else if (sp.kind) this.as('kills', xpForKill(sp.level, this.lvl, enemyStats(sp.kind, sp.level, sp.tier ?? 'normal').xp));
    }
  }
  override setFlag(flag: FlagId): void {
    // the Mistfall breaks once every beacon has been held through its waves
    if (flag === 'mistfall_ended') for (const b of BEACONS) this.holdWaves(MISTFALL_BEACON_WAVES[b as keyof typeof MISTFALL_BEACON_WAVES] ?? []);
    super.setFlag(flag);
  }
  override light(id: FireId, first = true): void {
    if (first && !this.lit.has(id)) this.as('fires', discoveryXp('fire', this.lvl));
    super.light(id, first);
  }
}

interface Gate { chapter: string; need: number; had: number; side: string | null; after: number; frac: number }

function playChain(): { gates: Gate[]; host: XpHost; log: QuestLog } {
  const host = new XpHost();
  const log = createQuestLog(host);
  const gates: Gate[] = [];
  for (const id of MAIN_QUEST_IDS) {
    const def = log.def(id)!;
    if (host.lvl < def.minLevel) {
      const g: Gate = { chapter: id, need: def.minLevel, had: host.lvl, side: null, after: host.lvl, frac: 0 };
      // the tracker's suggestion: the side quest pitched nearest your level
      const side = log.nextUp()?.side ?? null;
      if (side) { g.side = side.id; playQuest(host, log, side.id); }
      g.after = host.lvl;
      g.frac = host.xp / (xpToNext(host.lvl) || 1);
      gates.push(g);
      // keep walking the chain either way, so one short gate does not hide the next
      host.setLevel(def.minLevel);
    }
    expect(playQuest(host, log, id), id).toBe(true);
  }
  return { gates, host, log };
}

describe('xp along the main quest', () => {
  it('the main quest and the tracker’s one suggested side quest always meet the next chapter’s level', () => {
    const { gates } = playChain();
    const short = gates.filter((g) => g.after < g.need).map((g) => `${g.chapter}: L${g.had} → L${g.after} (+${Math.round(g.frac * 100)}%) after ${g.side ?? 'no side quest'}, needs L${g.need}`);
    expect(short).toEqual([]);
  });

  // NEXT.md "Level gates": a hero who kills only what the main line asks for
  // came one level short to the Wick Missing, the Thistle Tusk, the Wheel in
  // the Dark, the Unfinished Giant and the Last Ember. The chapters' quest xp
  // (content/main.ts) carries him now: no side quest, no grinding.
  it('the main line alone, killing only what it asks for, meets every chapter’s level', () => {
    const host = new XpHost();
    const log = createQuestLog(host);
    const short: string[] = [];
    for (const id of MAIN_QUEST_IDS) {
      const need = log.def(id)!.minLevel;
      if (host.lvl < need) {
        short.push(`${id}: level ${(host.lvl + host.xp / (xpToNext(host.lvl) || 1)).toFixed(2)}, needs ${need}`);
        host.setLevel(need); // walk on, so one short gate does not hide the next
      }
      expect(playQuest(host, log, id), id).toBe(true);
    }
    expect(short).toEqual([]);
    expect(host.lvl).toBe(MAX_LEVEL);
  });

  it('reaches the top level by the end, with quests a real share of it rather than all of it', () => {
    const { host } = playChain();
    expect(host.lvl).toBe(MAX_LEVEL);
    const e = host.earned, total = e.quest + e.kills + e.elites + e.fires;
    expect(e.quest / total).toBeGreaterThan(0.3);
    expect(e.quest / total).toBeLessThan(0.8);
  });
});
