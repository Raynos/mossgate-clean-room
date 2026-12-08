// Progress of the shape the build before the V2 night wrote (874c8b5, 2026-12-02) must load into today's code
// and play on: no snuffsStopped field, the Snuffer Hunt counted as bodies, the Drift asked level 7, chapters
// paid less. (Since the save fix, docs/SAVES.md, a save the old builds wrote under their own key is removed at
// boot, and one without this version's envelope is dropped: so here the old progress comes in this version's
// envelope, and what is tested is migrate()'s tolerance of an older field set, which every load goes through.)
import { describe, expect, it } from 'vitest';
import { QUESTS_KEY, QuestStore } from '../game/persist';
import { MAIN_QUEST_IDS, createQuestLog } from './quests';
import { Sim, type KeyValueStorage } from './sim';
import { SAVE_KEY, SAVE_VERSION } from './state';

class Mem implements KeyValueStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}

/** The shape newSave() had at 874c8b5, filled in as a hero in the bog at level 9 would have it. */
function oldSave(quests: unknown): Record<string, unknown> {
  return {
    version: 1, level: 9, xp: 120, acorns: 210, hp: 55,
    pack: [{ item: 'honey_cake', count: 2 }, { item: 'moss_tuft', count: 7 }, { item: 'bramble_tooth', count: 4 }],
    keyItems: {}, packTier: 0,
    weapons: { staff: 1, sling: 0, axe: 1, longbow: 0 }, equipped: { melee: 'axe', ranged: 'longbow' },
    kilnTier: 1, trinkets: [], equippedTrinkets: [null, null],
    litFires: ['hollow_pond', 'meadow_stile', 'meadow_green', 'meadow_mill', 'meadow_ford'],
    firesEverLit: ['hollow_pond', 'meadow_stile', 'meadow_green', 'meadow_mill', 'meadow_ford'],
    mistfall: 'before', flags: ['got_first_flame', 'first_glide', 'boar_tamed'],
    kills: { mossling: 30, snuffer: 9, thornhound: 7 }, eliteKills: { brindle: 1 },
    bountiesReady: [], bountiesClaimed: ['mossling'], titles: ['Lawn Botherer', 'Wick Defender'], activeTitle: 'Lawn Botherer',
    trophies: ['mossling'], courses: {}, chests: [], collectibles: { dewdrop: [], glowstone: [], songstone: [] },
    collectiblesSpent: { dewdrop: 0, glowstone: 0, songstone: 0 }, pois: [], zones: ['hollow', 'meadow', 'thicket', 'bog'],
    boar: { tamed: true, name: 'Bristle' }, playTime: 5400, respawnFire: 'meadow_ford',
    settings: { volume: { master: 0.8, music: 0.6, sfx: 0.8, ambience: 0.7 }, sensitivity: 1, invertY: false, gyro: false, quality: 'auto', haptics: true },
    quests,
  };
}

const DONE = MAIN_QUEST_IDS.slice(0, MAIN_QUEST_IDS.indexOf('main_wheel_dark'));

function boot(save: Record<string, unknown>, slot?: unknown): { sim: Sim; log: ReturnType<typeof createQuestLog> } {
  const storage = new Mem();
  storage.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, world: null, ...save }));
  if (slot !== undefined) storage.setItem(QUESTS_KEY, JSON.stringify(slot));
  const sim = new Sim({ storage });
  expect(sim.load()).toBe(true);
  const log = createQuestLog(sim);
  new QuestStore(log, storage, { get quests() { return sim.state.quests; }, set quests(v) { sim.state.quests = v; } }).boot();
  return { sim, log };
}

describe('a save from before the V2 night', () => {
  // mid-chapter: Brindle down, Sedge not yet found; the old Drift intro (level 7 then, 13 now) taken
  const quests = {
    v: 1,
    active: {
      main_wheel_dark: { step: 1, have: [], sets: {} },
      course_drift: { step: 0, have: [0], sets: {} },
    },
    done: DONE,
    tracked: 'course_drift',
    snuffed: [],
  };

  it('loads, keeps the chapter where it was, and the chapter still advances', () => {
    const { sim, log } = boot(oldSave(quests), quests);
    expect(sim.level()).toBe(9);
    expect(sim.state.snuffsStopped).toBe(0);
    expect(log.isActive('main_wheel_dark')).toBe(true);
    expect(log.describe('main_wheel_dark').step).toBe(1);
    expect(() => log.active()).not.toThrow();
    expect(() => log.currentWaypoint()).not.toThrow();
    // Sedge is next
    sim.bus.emit('npcTalked', { npc: 'sedge' });
    expect(log.describe('main_wheel_dark').step).toBe(2);
    expect(log.currentWaypoint()).not.toBeNull();
    for (let i = 0; i < 600; i++) sim.tick(1 / 60);
    expect(Number.isFinite(sim.state.hp)).toBe(true);
  });

  it('a step index past a chapter\'s end, as a hand-edited or double-advanced save had it, reads as the last step', () => {
    const bad = { ...quests, active: { main_wheel_dark: { step: 99, have: [], sets: {} } }, tracked: null };
    const { log } = boot(oldSave(bad), bad);
    const d = log.describe('main_wheel_dark');
    expect(d.step).toBe(d.steps - 1);
    expect(log.tracked).toBe('main_wheel_dark');
  });

  it('with no chapter open, points at the next chapter or a side quest worth taking', () => {
    const between = { v: 1, active: {}, done: [...DONE, 'main_wheel_dark'], tracked: null, snuffed: [] };
    const { log } = boot({ ...oldSave(between), level: 9 }, undefined);
    const up = log.nextUp();
    expect(up?.def.id).toBe('main_glowworm_sky');
    expect(up?.low).toBe(true);
    expect(up?.side).not.toBeNull();
  });

  it('the old Snuffer Hunt body count neither finishes nor breaks the new catch', () => {
    const { sim } = boot(oldSave(quests), quests);
    const st = sim.bountyStatus('snuffer');
    expect(st.have).toBe(0);
    expect(st.ready).toBe(false);
    sim.bus.emit('snuffStopped', { kind: 'snuffer', fire: 'meadow_mill' } as never);
    expect(sim.bountyStatus('snuffer').have).toBe(1);
  });
});
