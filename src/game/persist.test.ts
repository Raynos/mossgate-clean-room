import { describe, expect, it } from 'vitest';
import { Debounce, QUESTS_KEY, QuestStore, readJson, writeJson, type Snapshotting } from './persist';

class Mem {
  data = new Map<string, string>();
  fail = false;
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) { if (this.fail) throw new Error('quota'); this.data.set(k, v); }
  removeItem(k: string) { this.data.delete(k); }
}

class Log implements Snapshotting {
  state: unknown = { active: [] };
  restored: unknown[] = [];
  serialize() { return this.state; }
  restore(raw: unknown) { this.restored.push(raw); this.state = raw; }
}

describe('readJson / writeJson', () => {
  it('round-trips and tolerates missing storage, bad json and throwing storage', () => {
    const m = new Mem();
    expect(writeJson(m, 'k', { a: 1 })).toBe(true);
    expect(readJson(m, 'k')).toEqual({ a: 1 });
    expect(readJson(m, 'nope')).toBeUndefined();
    m.data.set('bad', '{not json');
    expect(readJson(m, 'bad')).toBeUndefined();
    m.fail = true;
    expect(writeJson(m, 'k', 1)).toBe(false);
    expect(readJson(null, 'k')).toBeUndefined();
    expect(writeJson(undefined, 'k', 1)).toBe(false);
  });
});

describe('Debounce', () => {
  it('fires once, delay after the last poke', () => {
    const d = new Debounce(0.5);
    expect(d.tick(1)).toBe(false);
    d.poke();
    expect(d.pending).toBe(true);
    expect(d.tick(0.3)).toBe(false);
    d.poke();
    expect(d.tick(0.3)).toBe(false);
    expect(d.tick(0.3)).toBe(true);
    expect(d.pending).toBe(false);
    expect(d.tick(1)).toBe(false);
  });

  it('does not wait forever under a stream of pokes', () => {
    const d = new Debounce(0.5, 2);
    let fired = 0;
    for (let i = 0; i < 30; i++) { d.poke(); if (d.tick(0.1)) fired++; }
    expect(fired).toBe(1);
  });

  it('can be cancelled', () => {
    const d = new Debounce(0.2);
    d.poke(); d.cancel();
    expect(d.tick(1)).toBe(false);
  });
});

describe('QuestStore', () => {
  it('boots from its own slot first, then the sim mirror, else fresh', () => {
    const m = new Mem(), log = new Log();
    m.setItem(QUESTS_KEY, JSON.stringify({ from: 'slot' }));
    expect(new QuestStore(log, m, { quests: { from: 'sim' } }).boot()).toBe('slot');
    expect(log.restored.at(-1)).toEqual({ from: 'slot' });

    const log2 = new Log();
    expect(new QuestStore(log2, new Mem(), { quests: { from: 'sim' } }).boot()).toBe('sim');
    expect(log2.restored.at(-1)).toEqual({ from: 'sim' });

    const log3 = new Log();
    expect(new QuestStore(log3, null, { quests: undefined }).boot()).toBe('fresh');
    expect(log3.restored).toHaveLength(0);
  });

  it('writes both copies once after a burst of pokes, and on flush', () => {
    const m = new Mem(), log = new Log(), mirror = { quests: undefined as unknown };
    const s = new QuestStore(log, m, mirror);
    log.state = { active: ['main_first_light'] };
    s.poke(); s.poke(); s.tick(0.1); s.poke();
    expect(m.getItem(QUESTS_KEY)).toBeNull();
    s.tick(1);
    expect(JSON.parse(m.getItem(QUESTS_KEY)!)).toEqual({ active: ['main_first_light'] });
    expect(mirror.quests).toEqual({ active: ['main_first_light'] });

    log.state = { active: [], done: ['main_first_light'] };
    s.flush();
    expect(JSON.parse(m.getItem(QUESTS_KEY)!)).toEqual(log.state);
    expect(s.debounce.pending).toBe(false);
  });

  it('follows a mirror whose target is swapped (a loaded save)', () => {
    let state = { quests: undefined as unknown };
    const s = new QuestStore(new Log(), null, { get quests() { return state.quests; }, set quests(v) { state.quests = v; } });
    state = { quests: undefined };
    s.flush();
    expect(state.quests).toEqual({ active: [] });
  });
});
