import { describe, expect, it } from 'vitest';
import { COURSES, DUNGEONS, ELITES, ENEMIES, FIRES, FLAGS, MAX_LEVEL, NPCS, ODDMENTS, POIS, THORNRING, WEAPONS, ZONES } from '../../data/roster';
import { DIALOGUES, GREETINGS, MAIN_QUEST_IDS, npcService, QUEST_ITEMS, QUESTS, SERVICE_LIVE } from './index';
import type { ObjectiveDef, QuestDef } from './types';
import { xpAt, xpToNext as questXpToNext } from './content/xp';
import { xpToNext as simXpToNext } from '../rules';

const CONSUMABLES = ['honey_cake', 'blackberry_tart', 'lamp_oil', 'thistle_seed', 'boar_treat'];
const ITEM_IDS = new Set<string>([...Object.keys(ODDMENTS), ...Object.keys(QUEST_ITEMS), ...CONSUMABLES]);
const has = (table: object, id: string): boolean => Object.prototype.hasOwnProperty.call(table, id);
const byId = new Map(QUESTS.map((q) => [q.id, q]));

function objectiveProblems(o: ObjectiveDef): string[] {
  const bad: string[] = [];
  const check = (ok: boolean, what: string): void => {
    if (!ok) bad.push(what);
  };
  switch (o.type) {
    case 'kill':
      check(o.count > 0, 'kill count');
      if (o.enemy) check(has(ENEMIES, o.enemy), `enemy ${o.enemy}`);
      if (o.elite) check(has(ELITES, o.elite), `elite ${o.elite}`);
      if (o.zone) check(has(ZONES, o.zone), `zone ${o.zone}`);
      break;
    case 'light':
      for (const f of o.fires ?? []) check(has(FIRES, f), `fire ${f}`);
      if (o.zone) check(has(ZONES, o.zone), `zone ${o.zone}`);
      break;
    case 'talk':
      check(has(NPCS, o.npc), `npc ${o.npc}`);
      if (o.deliver) check(ITEM_IDS.has(o.deliver.item), `item ${o.deliver.item}`);
      break;
    case 'reach':
      check(has(POIS, o.poi), `poi ${o.poi}`);
      break;
    case 'flag':
      check((FLAGS as readonly string[]).includes(o.flag), `flag ${o.flag}`);
      break;
    case 'collect':
      check(ITEM_IDS.has(o.item), `item ${o.item}`);
      break;
    case 'course':
      if (o.course) check(has(COURSES, o.course), `course ${o.course}`);
      break;
    case 'arena':
      check(o.ring >= 1 && o.ring <= THORNRING.rings, `ring ${o.ring}`);
      break;
    case 'dungeon':
      check(has(DUNGEONS, o.dungeon), `dungeon ${o.dungeon}`);
      break;
    case 'level':
      check(o.level >= 1 && o.level <= MAX_LEVEL, `level ${o.level}`);
      break;
  }
  return bad;
}

describe('quest content', () => {
  it('has unique quest ids', () => {
    expect(byId.size).toBe(QUESTS.length);
  });

  it('only references ids that exist in the roster', () => {
    const bad: string[] = [];
    for (const q of QUESTS) {
      const at = (s: string): void => {
        bad.push(`${q.id}: ${s}`);
      };
      if (!has(NPCS, q.giver)) at(`giver ${q.giver}`);
      if (q.turnIn && !has(NPCS, q.turnIn)) at(`turnIn ${q.turnIn}`);
      if (q.rewards.weapon && !has(WEAPONS, q.rewards.weapon)) at(`weapon ${q.rewards.weapon}`);
      for (const s of [...(q.rewards.items ?? []), ...(q.startItems ?? [])]) if (!ITEM_IDS.has(s.item)) at(`item ${s.item}`);
      if (q.minLevel < 1 || q.minLevel > MAX_LEVEL) at(`minLevel ${q.minLevel}`);
      if (!q.steps.length) at('no steps');
      for (const step of q.steps) {
        if (step.where && !has(POIS, step.where)) at(`where ${step.where}`);
        if (!step.objectives.length) at(`empty step ${step.text}`);
        for (const o of step.objectives) for (const p of objectiveProblems(o)) at(p);
      }
      for (const r of q.requires ?? []) if (!byId.has(r)) at(`requires ${r}`);
    }
    expect(bad).toEqual([]);
  });

  it('has no requirement cycles and every quest is reachable', () => {
    const done = new Set<string>();
    let grew = true;
    while (grew) {
      grew = false;
      for (const q of QUESTS) {
        if (!done.has(q.id) && (q.requires ?? []).every((r) => done.has(r))) {
          done.add(q.id);
          grew = true;
        }
      }
    }
    expect(QUESTS.filter((q) => !done.has(q.id)).map((q) => q.id)).toEqual([]);
  });

  it('main chapters form one chain with non-decreasing levels, 1 to 20', () => {
    const mains = QUESTS.filter((q) => q.kind === 'main');
    expect(mains.map((q) => q.id)).toEqual(MAIN_QUEST_IDS);
    expect(mains.length).toBeGreaterThanOrEqual(12);
    expect(mains.length).toBeLessThanOrEqual(14);
    mains.forEach((q, i) => {
      if (i === 0) expect(q.requires ?? []).toEqual([]);
      else {
        expect(q.requires).toEqual([mains[i - 1].id]);
        expect(q.minLevel).toBeGreaterThanOrEqual(mains[i - 1].minLevel);
      }
    });
    expect(mains[0].minLevel).toBe(1);
    expect(mains.at(-1)?.minLevel).toBe(MAX_LEVEL);
  });

  it('main quest xp is about three quarters of the xp to level 20', () => {
    // The level-20 finale pays xp nobody can use, so it is left out. Raised from
    // 35% so the story and one suggested side quest per gate carry you, then
    // from 60% so the main line alone does, with the foes its chapters ask
    // for (xp-chain.test.ts, NEXT.md level gates); side quests and free
    // fighting put you ahead.
    const mains = QUESTS.filter((q) => q.kind === 'main' && q.minLevel < MAX_LEVEL);
    const share = mains.reduce((s, q) => s + q.rewards.xp, 0) / xpAt(MAX_LEVEL);
    expect(share).toBeGreaterThan(0.7);
    expect(share).toBeLessThan(0.82);
  });

  it('sizes rewards on the same xp bar the sim levels on', () => {
    for (let l = 1; l <= MAX_LEVEL; l++) expect(questXpToNext(l), `level ${l}`).toBe(simXpToNext(l));
  });

  it('has the required spread of quests', () => {
    const side = QUESTS.filter((q) => q.kind === 'side');
    expect(side.length).toBeGreaterThanOrEqual(26);
    const givers = new Set(side.map((q) => q.giver));
    for (const npc of ['teasel', 'fennick', 'ashby', 'sedge', 'flint', 'miller', 'pip', 'hobb', 'rootwhistle', 'morel', 'nettle', 'glim', 'burdock']) {
      expect(givers, npc).toContain(npc);
    }
    const tier = (npc: string, lo: number, hi: number): void => {
      for (const q of side.filter((s) => s.giver === npc && !s.id.startsWith('endgame') && !s.id.startsWith('thornring'))) {
        expect(q.minLevel, q.id).toBeGreaterThanOrEqual(lo);
        expect(q.minLevel, q.id).toBeLessThanOrEqual(hi);
      }
    };
    tier('teasel', 1, 6);
    tier('fennick', 7, 12);
    tier('ashby', 13, 20);
    const courses = QUESTS.filter((q) => q.kind === 'course').map((q) => q.steps[0].objectives[0]);
    expect(courses.map((o) => (o.type === 'course' ? o.course : '')).sort()).toEqual(Object.keys(COURSES).sort());
    expect(QUESTS.filter((q) => q.kind === 'happening').map((q) => q.id).sort()).toEqual(
      ['happening_rain_shrine', 'happening_snuffer_raid', 'happening_stampede', 'happening_walking_hill'],
    );
    const rings = QUESTS.flatMap((q) => q.steps.flatMap((s) => s.objectives)).filter((o) => o.type === 'arena');
    expect(rings.map((o) => (o.type === 'arena' ? o.ring : 0)).sort()).toEqual([1, 2, 3]);
  });

  it('every quest has its dialogue, and every scene exists', () => {
    const missing: string[] = [];
    for (const q of QUESTS) {
      const keys = q.kind === 'happening' ? ['turnin'] : ['accept', 'progress', 'turnin'];
      for (const k of keys) if (!DIALOGUES[`${q.id}.${k}`]?.lines.length) missing.push(`${q.id}.${k}`);
      for (const s of q.steps) for (const d of [s.onStart, s.onDone]) if (d && !DIALOGUES[d]) missing.push(d);
    }
    expect(missing).toEqual([]);
  });

  it('dialogue speakers exist and lines fit on a phone', () => {
    const bad: string[] = [];
    for (const d of Object.values(DIALOGUES)) {
      for (const l of d.lines) {
        const sp = l.speaker;
        if (sp !== 'you' && sp !== 'narrator' && !has(NPCS, sp) && !has(ELITES, sp)) bad.push(`${d.id}: speaker ${sp}`);
        if (l.text.length > 160) bad.push(`${d.id}: ${l.text.length} chars`);
        if (!l.text.trim()) bad.push(`${d.id}: empty line`);
      }
    }
    for (const q of QUESTS) for (const s of q.steps) if (s.text.length > 60) bad.push(`${q.id}: step text too long: ${s.text}`);
    expect(bad).toEqual([]);
  });

  it('every NPC has 2–4 greetings per stage, all short', () => {
    for (const npc of Object.keys(NPCS) as (keyof typeof NPCS)[]) {
      const g = GREETINGS[npc];
      expect(g.lines.length, npc).toBeGreaterThanOrEqual(2);
      expect(g.lines.length, npc).toBeLessThanOrEqual(4);
      for (const stage of g.after ?? []) {
        if (stage.flag) expect(FLAGS as readonly string[]).toContain(stage.flag);
        if (stage.quest) expect(byId.has(stage.quest), stage.quest).toBe(true);
        expect(stage.lines.length).toBeGreaterThan(0);
        for (const l of stage.lines) expect(l.length).toBeLessThanOrEqual(160);
      }
      for (const l of g.lines) expect(l.length).toBeLessThanOrEqual(160);
    }
  });

  it('invented quest items are all used, and named', () => {
    const used = new Set<string>();
    const each = (q: QuestDef): void => {
      for (const s of [...(q.rewards.items ?? []), ...(q.startItems ?? [])]) used.add(s.item);
      for (const st of q.steps) {
        for (const o of st.objectives) {
          if (o.type === 'collect') used.add(o.item);
          if (o.type === 'talk' && o.deliver) used.add(o.deliver.item);
        }
      }
    };
    QUESTS.forEach(each);
    for (const [id, item] of Object.entries(QUEST_ITEMS)) {
      expect(used.has(id), id).toBe(true);
      expect(has(ODDMENTS, id), id).toBe(false);
      expect(item.name.length).toBeGreaterThan(0);
    }
  });
});

describe('services', () => {
  it('every folk job with a service has a handler in the game, and the stable can relabel its line live', () => {
    // shop_* open the shop window; folk.ts (inn, stable), underhill.ts (lift) and courses.ts answer the rest
    const handled = new Set(['inn', 'stable', 'lift', 'course']);
    for (const id of Object.keys(NPCS) as (keyof typeof NPCS)[]) {
      const s = npcService(id);
      if (s && !s.job.startsWith('shop_')) expect(handled, `${id}: ${s.job}`).toContain(s.job);
    }
    expect(npcService('bryony')?.label).toBeTruthy();
    SERVICE_LIVE.stable = () => 'Stable your boar';
    try { expect(npcService('bryony')?.label).toBe('Stable your boar'); } finally { delete SERVICE_LIVE.stable; }
  });
});
