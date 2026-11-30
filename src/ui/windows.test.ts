import { describe, expect, it } from 'vitest';
import { COLLECTIBLES, ELITES, NPCS, WEAPONS } from '../data/roster';
import { ITEMS, TRINKETS, TRINKET_IDS } from '../sim/data/items';
import { QUESTS, QUEST_ITEMS } from '../sim/quests';
import { itemIcon, itemName, MAPPED_ICON_IDS, questRewardChips } from './itemicons';
import { useText } from './win-bag';
import { trinketText } from './win-char';
import { speakerInfo, voicePitch } from './win-dialogue';
import { bonus, fmt, pct, playTime, shortReason } from './win-kit';
import { controlsFor } from './win-menu';
import { defaultSettings, parseSettings } from './win-settings';

describe('formatting', () => {
  it('groups thousands with a narrow no-break space', () => {
    expect(fmt(0)).toBe('0');
    expect(fmt(999)).toBe('999');
    expect(fmt(2600)).toBe('2 600');
    expect(fmt(1234567)).toBe('1 234 567');
    expect(fmt(-1500)).toBe('−1 500');
    expect(fmt(12.6)).toBe('13');
  });
  it('writes percentages and bonuses plainly', () => {
    expect(pct(0.374)).toBe('37%');
    expect(bonus(0.08)).toBe('+8%');
    expect(bonus(0)).toBe('none');
  });
  it('turns lock reasons into short tags', () => {
    expect(shortReason('Reach level 9')).toBe('Level 9');
    expect(shortReason('Already yours')).toBe('Already yours');
  });
  it('says play time in words', () => {
    expect(playTime(30)).toBe('a few minutes');
    expect(playTime(42 * 60)).toBe('42 minutes');
    expect(playTime(3600)).toBe('1 hour');
    expect(playTime(3 * 3600 + 5 * 60)).toBe('3 hours 5 minutes');
  });
});

describe('item icons', () => {
  it('has a hand-picked glyph for every item, collectible and quest item', () => {
    const want = [...Object.keys(ITEMS), ...Object.keys(COLLECTIBLES), ...Object.keys(QUEST_ITEMS)];
    const missing = want.filter((id) => !MAPPED_ICON_IDS.includes(id));
    expect(missing).toEqual([]);
  });
  it('returns an svg for anything, weapons included', () => {
    for (const id of [...Object.keys(ITEMS), ...Object.keys(WEAPONS), 'some_new_quest_thing']) {
      const s = itemIcon(id);
      expect(s.startsWith('<svg')).toBe(true);
      expect(s).not.toContain('undefined');
      expect(s).not.toContain('NaN');
    }
  });
  it('names quest key items from the quest table', () => {
    expect(itemName('wrens_letter')).toBe('Wren’s Letter');
    expect(itemName('honey_cake')).toBe('Honey Cake');
    expect(itemName('dewdrop')).toBe('Bottled Dewdrop');
  });
  it('renders reward chips for every quest', () => {
    for (const q of QUESTS) {
      const html = questRewardChips(q);
      if (q.rewards.xp > 0) expect(html).toContain('xp');
      if (q.rewards.weapon) expect(html).toContain(WEAPONS[q.rewards.weapon].name);
      expect(html).not.toContain('undefined');
    }
  });
});

describe('plain words', () => {
  it('describes every consumable and trinket', () => {
    for (const d of Object.values(ITEMS)) if (d.use) expect(useText(d.use).length).toBeGreaterThan(0);
    for (const t of TRINKET_IDS) expect(trinketText(TRINKETS[t].bonus).length).toBeGreaterThan(0);
  });
  it('names every speaker but the narrator', () => {
    expect(speakerInfo('narrator')).toBeNull();
    expect(speakerInfo('you')?.name).toBe('You');
    for (const n of Object.keys(NPCS)) expect(speakerInfo(n as keyof typeof NPCS)?.name).toBe(NPCS[n as keyof typeof NPCS].name);
    for (const e of Object.keys(ELITES)) expect(speakerInfo(e as keyof typeof ELITES)?.role).toBeTruthy();
  });
  it('gives each voice a gentle pitch', () => {
    for (const n of Object.keys(NPCS)) {
      const p = voicePitch(n as keyof typeof NPCS);
      expect(p).toBeGreaterThanOrEqual(0.8);
      expect(p).toBeLessThanOrEqual(1.25);
    }
  });
  it('has a controls sheet per layout', () => {
    expect(controlsFor('desktop').some(([k]) => k === 'Esc')).toBe(true);
    expect(controlsFor('portrait').some(([k]) => k === 'Left thumb')).toBe(true);
    expect(controlsFor('landscape').length).toBeGreaterThan(5);
  });
});

describe('settings', () => {
  it('falls back to defaults on junk', () => {
    expect(parseSettings(null)).toEqual(defaultSettings());
    expect(parseSettings('{not json')).toEqual(defaultSettings());
    expect(parseSettings(42)).toEqual(defaultSettings());
  });
  it('keeps good values and clamps wild ones', () => {
    const s = parseSettings(JSON.stringify({
      input: { sensTouch: 9, sensMouse: 1.4, invertY: true, gyro: 'yes' },
      volume: { master: 0.5, music: -1 },
      quality: 'low',
    }));
    expect(s.input.sensTouch).toBe(3);
    expect(s.input.sensMouse).toBe(1.4);
    expect(s.input.invertY).toBe(true);
    expect(s.input.gyro).toBe(false);
    expect(s.volume.master).toBe(0.5);
    expect(s.volume.music).toBe(0);
    expect(s.quality).toBe('low');
    expect(parseSettings({ quality: 'ultra' }).quality).toBeNull();
  });
});
