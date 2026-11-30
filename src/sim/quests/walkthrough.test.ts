import { describe, expect, it } from 'vitest';
import { BEACONS, MAX_LEVEL } from '../../data/roster';
import { FakeHost, playQuest } from './fake-host';
import { createQuestLog, MAIN_QUEST_IDS, npcMenu, QUESTS } from './index';

describe('main quest walkthrough', () => {
  it('plays The Last Ember from First Light to the epilogue on bus events alone', () => {
    const host = new FakeHost();
    const log = createQuestLog(host);
    const scenes: string[] = [];
    log.onScene((id) => scenes.push(id));

    expect(log.markerFor('wren')).toBe('yellow');
    for (const id of MAIN_QUEST_IDS) {
      const def = log.def(id);
      if (!def) throw new Error(id);
      // Too low first: the chapter is listed for the giver's grey "!".
      if (host.lvl < def.minLevel) {
        expect(log.status(id)).toBe('toolow');
        expect(log.lockedFor(def.giver).map((q) => q.id)).toContain(id);
        host.setLevel(def.minLevel);
      }
      expect(log.status(id)).toBe('available');
      const menu = npcMenu(def.giver, log, () => 0);
      expect(menu.entries.some((e) => e.kind === 'accept' && e.quest === id)).toBe(true);
      expect(playQuest(host, log, id), id).toBe(true);
      expect(log.isDone(id)).toBe(true);
    }

    expect(log.isDone('main_last_ember')).toBe(true);
    expect(log.mainQuestProgress()).toBe(1);
    expect(host.lvl).toBe(MAX_LEVEL);
    for (const f of ['got_first_flame', 'morning_broke', 'mistfall_begun', 'mistfall_ended', 'old_hush_beaten'] as const) {
      expect(host.flags.has(f)).toBe(true);
    }
    for (const b of BEACONS) expect(host.isFireLit(b)).toBe(true);
    expect(host.isFireLit('cold_hearth')).toBe(true);
    expect(host.countItem('last_ember')).toBe(0);
    expect(host.countItem('wrens_letter')).toBe(0);
    expect([...host.weapons].sort()).toEqual(['axe', 'billhooks', 'greatsword', 'kettle', 'longbow', 'sling', 'staff']);
    expect(scenes).toContain('main_way_down.fall');
    expect(scenes).toContain('main_last_ember.lit');
    expect(host.events('questCompleted')).toHaveLength(MAIN_QUEST_IDS.length);
  });

  it('Mistfall waits for the beacons to be relit, not just for them to be lit', () => {
    const host = new FakeHost();
    const log = createQuestLog(host);
    host.setLevel(MAX_LEVEL);
    for (const id of MAIN_QUEST_IDS.slice(0, MAIN_QUEST_IDS.indexOf('main_mistfall'))) playQuest(host, log, id);
    for (const b of BEACONS) expect(host.isFireLit(b)).toBe(true);
    log.accept('main_mistfall');
    host.talk('ashby');
    host.setFlag('mistfall_begun');
    expect(log.describe('main_mistfall').step).toBe(2);
    const relight = (): number => log.describe('main_mistfall').objectives[0].have;
    expect(relight()).toBe(0);
    for (const b of BEACONS) host.snuff(b);
    for (const b of BEACONS) host.light(b, false);
    expect(relight()).toBe(4);
    for (let i = 0; i < 8; i++) host.kill('snuffer');
    expect(log.describe('main_mistfall').step).toBe(3);
    host.setFlag('mistfall_ended');
    expect(log.canTurnIn('main_mistfall')).toBe(true);
  });

  it('every quest in the zone can be finished', () => {
    const host = new FakeHost();
    const log = createQuestLog(host);
    host.setLevel(MAX_LEVEL);
    const stuck: string[] = [];
    let progressed = true;
    while (progressed) {
      progressed = false;
      for (const q of QUESTS) {
        if (log.isDone(q.id) || log.status(q.id) !== 'available') continue;
        if (!playQuest(host, log, q.id)) stuck.push(q.id);
        else progressed = true;
      }
    }
    expect(stuck).toEqual([]);
    expect(QUESTS.filter((q) => !log.isDone(q.id)).map((q) => q.id)).toEqual([]);
  });
});
