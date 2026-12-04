import { describe, expect, it } from 'vitest';
import { BEACONS } from '../../data/roster';
import { npcMenu } from './dialogue';
import type { Dialogue } from './dialogue';
import { QuestLog, medalFor, stepTargets } from './engine';
import { FakeHost, resultFor } from './fake-host';
import { QUESTS } from './content';
import type { ObjectiveDef, QuestDef } from './types';

const REWARD = { xp: 10, acorns: 5 };

function one(id: string, objectives: ObjectiveDef[], extra: Partial<QuestDef> = {}): QuestDef {
  return { id, name: id, giver: 'teasel', kind: 'side', minLevel: 1, steps: [{ text: id, objectives }], rewards: REWARD, blurb: id, ...extra };
}

function setup(defs: QuestDef[], dialogues: Record<string, Dialogue> = {}): { host: FakeHost; log: QuestLog } {
  const host = new FakeHost();
  return { host, log: new QuestLog(host, defs, { dialogues }) };
}

function progress(log: QuestLog, id: string, i = 0): { have: number; need: number; done: boolean } {
  const p = log.describe(id).objectives[i];
  return { have: p.have, need: p.need, done: p.done };
}

describe('objectives', () => {
  it('kill counts the right kind, zone, rarity, fire and elite', () => {
    const { host, log } = setup([
      one('k', [
        { type: 'kill', enemy: 'mossling', count: 2, zone: 'meadow' },
        { type: 'kill', enemy: 'burrback', rare: true, count: 1 },
        { type: 'kill', count: 2, onFire: true },
        { type: 'kill', elite: 'burrbeard', count: 1 },
      ]),
    ]);
    log.accept('k');
    host.kill('mossling', { zone: 'thicket' });
    host.kill('snuffer');
    expect(progress(log, 'k', 0).have).toBe(0);
    host.kill('mossling');
    host.kill('mossling');
    host.kill('mossling');
    expect(progress(log, 'k', 0)).toEqual({ have: 2, need: 2, done: true });
    host.kill('burrback');
    expect(progress(log, 'k', 1).have).toBe(0);
    host.kill('burrback', { rare: true });
    expect(progress(log, 'k', 1).done).toBe(true);
    expect(progress(log, 'k', 2).have).toBe(0);
    host.kill('snuffer', { onFire: true });
    host.kill('mossling', { onFire: true });
    expect(progress(log, 'k', 2).done).toBe(true);
    expect(log.canTurnIn('k')).toBe(false);
    host.kill('mossling', { elite: 'snipwick' });
    expect(progress(log, 'k', 3).have).toBe(0);
    host.killElite('burrbeard');
    expect(log.canTurnIn('k')).toBe(true);
  });

  it('light counts fires already lit, then new ones, by list or by zone', () => {
    const { host, log } = setup([
      one('l', [
        { type: 'light', fires: ['hollow_pond', 'hollow_gate'] },
        { type: 'light', zone: 'meadow', count: 3 },
      ]),
    ]);
    host.lit.add('hollow_pond');
    host.lit.add('meadow_stile');
    log.accept('l');
    expect(progress(log, 'l', 0)).toEqual({ have: 1, need: 2, done: false });
    expect(progress(log, 'l', 1).have).toBe(1);
    host.light('hollow_gate');
    host.light('thicket_oak');
    host.light('meadow_ford');
    expect(progress(log, 'l', 1).have).toBe(2);
    host.light('meadow_mill');
    expect(log.canTurnIn('l')).toBe(true);
  });

  it('a step already satisfied completes on accept and cascades', () => {
    const { host, log } = setup([
      {
        ...one('c', []),
        steps: [
          { text: 'a', objectives: [{ type: 'flag', flag: 'got_first_flame' }] },
          { text: 'b', objectives: [{ type: 'light', fires: ['hollow_pond'] }] },
          { text: 'c', objectives: [{ type: 'reach', poi: 'inn' }] },
        ],
      },
    ]);
    host.flags.add('got_first_flame');
    host.lit.add('hollow_pond');
    log.accept('c');
    expect(log.describe('c').step).toBe(2);
    expect(host.events('questStepDone')).toEqual([{ quest: 'c', step: 0 }, { quest: 'c', step: 1 }]);
    host.reach('shrine');
    expect(log.canTurnIn('c')).toBe(false);
    host.reach('inn');
    expect(log.canTurnIn('c')).toBe(true);
  });

  it('talk with a delivery needs and takes the item', () => {
    const { host, log } = setup([
      one('t', [{ type: 'talk', npc: 'miller', deliver: { item: 'parcel', count: 1 } }], { startItems: [{ item: 'parcel', count: 1 }], turnIn: 'miller' }),
    ]);
    log.accept('t');
    expect(host.countItem('parcel')).toBe(1);
    host.removeItem('parcel', 1);
    host.talk('miller');
    expect(progress(log, 't').done).toBe(false);
    host.grantItem('parcel', 1);
    host.talk('pip');
    expect(progress(log, 't').done).toBe(false);
    host.talk('miller');
    expect(progress(log, 't').done).toBe(true);
    expect(host.countItem('parcel')).toBe(0);
  });

  it('collect is live, follows itemLost, and consumes at turn-in', () => {
    const { host, log } = setup([one('g', [{ type: 'collect', item: 'burr', count: 3, consume: true }])]);
    host.grantItem('burr', 1);
    log.accept('g');
    expect(progress(log, 'g').have).toBe(1);
    host.grantItem('burr', 3);
    expect(log.canTurnIn('g')).toBe(true);
    host.removeItem('burr', 2);
    expect(log.canTurnIn('g')).toBe(false);
    expect(host.events('questProgress').at(-1)).toEqual({ quest: 'g', step: 0, objective: 0, have: 2, need: 3 });
    host.grantItem('burr', 2);
    expect(log.turnIn('g')).toBe(true);
    expect(host.countItem('burr')).toBe(1);
  });

  it('collect in an earlier step is consumed when that step completes', () => {
    const { host, log } = setup([
      {
        ...one('e', []),
        steps: [
          { text: 'a', objectives: [{ type: 'collect', item: 'ember', count: 1, consume: true }, { type: 'flag', flag: 'wheel_seen' }] },
          { text: 'b', objectives: [{ type: 'reach', poi: 'inn' }] },
        ],
      },
    ]);
    host.grantItem('ember', 1);
    log.accept('e');
    expect(host.countItem('ember')).toBe(1);
    host.setFlag('wheel_seen');
    expect(log.describe('e').step).toBe(1);
    expect(host.countItem('ember')).toBe(0);
  });

  it('course: finish, medal, best already set, and N golds anywhere', () => {
    expect(medalFor('archery', 800)).toBe(3);
    expect(medalFor('archery', 299)).toBe(0);
    expect(medalFor('drift', 60)).toBe(2);
    expect(medalFor('drift', 100)).toBe(0);
    const { host, log } = setup([
      one('f', [{ type: 'course', course: 'drift' }]),
      one('m', [{ type: 'course', course: 'archery', medal: 2 }]),
      one('n', [{ type: 'course', medal: 3, count: 2 }]),
    ]);
    host.bests.set('stones', resultFor('stones', 3));
    log.accept('f');
    log.accept('m');
    log.accept('n');
    expect(progress(log, 'n').have).toBe(1);
    host.finishCourse('drift', 999);
    expect(log.canTurnIn('f')).toBe(true);
    host.finishCourse('archery', resultFor('archery', 1));
    expect(log.canTurnIn('m')).toBe(false);
    host.finishCourse('archery', resultFor('archery', 3));
    expect(log.canTurnIn('m')).toBe(true);
    expect(log.canTurnIn('n')).toBe(true);
    host.bus.emit('courseFinished', { course: 'crag', result: 1, completed: false });
  });

  it('arena, dungeon and level', () => {
    const { host, log } = setup([
      one('a', [
        { type: 'arena', ring: 2 },
        { type: 'dungeon', dungeon: 'mill' },
        { type: 'level', level: 3 },
      ]),
    ]);
    log.accept('a');
    host.bus.emit('arenaCleared', { ring: 1 });
    host.bus.emit('dungeonCleared', { dungeon: 'giant' });
    expect(log.describe('a').objectives.map((o) => o.done)).toEqual([false, false, false]);
    host.bus.emit('arenaCleared', { ring: 2 });
    host.bus.emit('dungeonCleared', { dungeon: 'mill' });
    host.setLevel(2);
    expect(log.canTurnIn('a')).toBe(false);
    host.setLevel(3);
    expect(log.canTurnIn('a')).toBe(true);
  });
});

describe('gating, markers and turn-in', () => {
  const defs: QuestDef[] = [
    one('first', [{ type: 'reach', poi: 'inn' }]),
    one('second', [{ type: 'talk', npc: 'teasel' }], { requires: ['first'] }),
    one('high', [{ type: 'reach', poi: 'shrine' }], { requires: ['first'], minLevel: 5, giver: 'fennick' }),
    one('elsewhere', [{ type: 'talk', npc: 'pip' }], { giver: 'ashby', turnIn: 'tuft', rewards: { xp: 7, acorns: 3, items: [{ item: 'honey_cake', count: 2 }], weapon: 'sling' } }),
  ];

  it('shows yellow, grey, active and turn-in markers', () => {
    const { host, log } = setup(defs);
    expect(log.markerFor('teasel')).toBe('yellow');
    expect(log.markerFor('fennick')).toBe('none');
    expect(log.available('teasel').map((d) => d.id)).toEqual(['first']);
    expect(log.accept('second')).toBe(false);
    log.accept('first');
    expect(log.markerFor('teasel')).toBe('active');
    host.reach('inn');
    expect(log.markerFor('teasel')).toBe('turnin');
    log.turnIn('first');
    expect(host.events('questAvailable')).toContainEqual({ quest: 'second' });
    expect(log.markerFor('fennick')).toBe('grey');
    expect(log.lockedFor('fennick').map((d) => d.id)).toEqual(['high']);
    expect(log.status('high')).toBe('toolow');
    host.setLevel(5);
    expect(host.events('questAvailable')).toContainEqual({ quest: 'high' });
    expect(log.markerFor('fennick')).toBe('yellow');
    expect(log.accept('first')).toBe(false);
  });

  it('a final talk step to the turn-in NPC lets you turn in straight away', () => {
    const { host, log } = setup(defs);
    log.accept('first');
    host.reach('inn');
    log.turnIn('first');
    log.accept('second');
    expect(log.canTurnIn('second')).toBe(true);
    expect(log.turnIn('second')).toBe(true);
  });

  it('turn-in at another NPC pays every reward once', () => {
    const { host, log } = setup(defs);
    log.accept('elsewhere');
    expect(log.markerFor('tuft')).toBe('active');
    expect(log.markerFor('pip')).toBe('turnin');
    host.talk('pip');
    expect(log.markerFor('tuft')).toBe('turnin');
    expect(log.currentWaypoint()).toBe('tuft');
    expect(log.turnIn('elsewhere')).toBe(true);
    expect(log.turnIn('elsewhere')).toBe(false);
    expect(host.xp).toBe(7);
    expect(host.acorns).toBe(3);
    expect(host.countItem('honey_cake')).toBe(2);
    expect([...host.weapons]).toEqual(['sling']);
    expect(host.events('questCompleted')).toEqual([{ quest: 'elsewhere' }]);
  });

  it('happenings are not offered at NPCs and turn in by themselves', () => {
    const { host, log } = setup([one('hap', [{ type: 'flag', flag: 'rode_stampede' }], { kind: 'happening', giver: 'bryony' })]);
    expect(log.available('bryony')).toEqual([]);
    expect(log.markerFor('bryony')).toBe('none');
    expect(log.accept('hap')).toBe(true);
    host.setFlag('rode_stampede');
    expect(log.isDone('hap')).toBe(true);
    expect(host.xp).toBe(10);
  });

  it('abandon drops a quest so it can be taken again', () => {
    const { log } = setup(defs);
    log.accept('first');
    expect(log.abandon('first')).toBe(true);
    expect(log.status('first')).toBe('available');
  });
});

describe('tracking, waypoints, scenes and menus', () => {
  const main: QuestDef = {
    id: 'mq',
    name: 'Main',
    giver: 'wren',
    kind: 'main',
    minLevel: 1,
    blurb: 'b',
    rewards: REWARD,
    steps: [
      { text: 'go', where: 'great_oak', objectives: [{ type: 'flag', flag: 'fell_the_way_down' }], onDone: 'mq.fall' },
      { text: 'talk', objectives: [{ type: 'talk', npc: 'rootwhistle' }], onStart: 'mq.hi' },
    ],
  };
  const dialogues: Record<string, Dialogue> = {
    'mq.fall': { id: 'mq.fall', lines: [{ speaker: 'narrator', text: 'whee' }] },
    'mq.accept': { id: 'mq.accept', lines: [{ speaker: 'wren', text: 'go on' }] },
  };

  it('tracks main quests, points at the right place and plays scenes', () => {
    const { host, log } = setup([one('side', [{ type: 'reach', poi: 'inn' }]), main], dialogues);
    const scenes: string[] = [];
    log.onScene((id, d) => scenes.push(`${id}:${d ? d.lines.length : 0}`));
    log.accept('side');
    expect(log.tracked).toBe('side');
    log.accept('mq');
    expect(log.tracked).toBe('mq');
    expect(log.currentWaypoint()).toBe('great_oak');
    host.setFlag('fell_the_way_down');
    expect(scenes).toEqual(['mq.fall:1', 'mq.hi:0']);
    expect(log.currentWaypoint()).toBe('rootwhistle');
    host.talk('rootwhistle');
    expect(log.currentWaypoint()).toBe('wren');
    expect(log.mainQuestProgress()).toBeCloseTo(2 / 3);
    log.turnIn('mq');
    expect(log.mainQuestProgress()).toBe(1);
    expect(log.tracked).toBe('side');
    expect(log.track('nope')).toBe(false);
  });

  it('npcMenu lists accept, progress and turn-in, with greeting and service', () => {
    const { host, log } = setup([main, one('side', [{ type: 'reach', poi: 'inn' }], { giver: 'wren' })], dialogues);
    let menu = npcMenu('wren', log, () => 0);
    expect(menu.entries.map((e) => `${e.kind}:${e.quest}`)).toEqual(['accept:mq', 'accept:side']);
    expect(menu.entries[0].dialogue.lines[0].text).toBe('go on');
    expect(menu.service).toBeNull();
    log.accept('mq');
    log.accept('side');
    host.reach('inn');
    menu = npcMenu('wren', log, () => 0);
    expect(menu.entries.map((e) => `${e.kind}:${e.quest}`)).toEqual(['turnin:side', 'progress:mq']);
    expect(npcMenu('marigold', log).service?.job).toBe('shop_weapons');
  });
});

describe('save and Mistfall', () => {
  it('serialize/restore mid-quest keeps progress and carries on', () => {
    const defs: QuestDef[] = [
      {
        ...one('s', []),
        steps: [
          { text: 'a', objectives: [{ type: 'reach', poi: 'inn' }] },
          { text: 'b', objectives: [{ type: 'kill', enemy: 'mossling', count: 3 }, { type: 'flag', flag: 'boar_tamed' }] },
        ],
      },
    ];
    const { host, log } = setup(defs);
    log.accept('s');
    host.reach('inn');
    host.kill('mossling');
    host.kill('mossling');
    const saved = JSON.parse(JSON.stringify(log.serialize())) as unknown;
    log.dispose();

    const log2 = new QuestLog(host, defs);
    log2.restore(saved);
    expect(log2.describe('s').step).toBe(1);
    expect(log2.describe('s').objectives[0].have).toBe(2);
    expect(log2.tracked).toBe('s');
    host.flags.add('boar_tamed'); // set while "offline"
    log2.restore(log2.serialize());
    expect(log2.describe('s').objectives[1].done).toBe(true);
    host.kill('mossling');
    expect(log2.canTurnIn('s')).toBe(true);
    log2.restore({ junk: true, active: { nope: { step: 1 } } });
    expect(log2.activeIds()).toEqual([]);
  });

  it('relight only counts beacons lit again after they go out', () => {
    const def = one('mist', [{ type: 'light', fires: [...BEACONS], relight: true }]);
    const { host, log } = setup([def]);
    for (const b of BEACONS) host.lit.add(b);
    log.accept('mist');
    expect(progress(log, 'mist')).toEqual({ have: 0, need: 4, done: false });
    for (const b of BEACONS) host.snuff(b);
    host.light('beacon_bog', false);
    host.light('beacon_quarry', true); // world forgot first:false, but it was snuffed
    expect(progress(log, 'mist').have).toBe(2);
    host.snuff('beacon_bog');
    expect(progress(log, 'mist').have).toBe(1);
    host.light('beacon_bog', false);
    host.light('beacon_downs', false);
    host.light('beacon_ridge', false);
    expect(log.canTurnIn('mist')).toBe(true);
  });

  it('relight also counts beacons snuffed before the step began', () => {
    const { host, log } = setup([one('mist', [{ type: 'light', fires: ['beacon_bog'], relight: true }])]);
    host.snuff('beacon_bog');
    log.accept('mist');
    host.light('beacon_bog', true);
    expect(log.canTurnIn('mist')).toBe(true);
    const state = log.serialize();
    expect(state.snuffed).toEqual([]);
  });
});

describe('a gather step’s waypoint', () => {
  it('keeps pointing at the foes the drops come from once the kill count is met', () => {
    const step = { text: 'toads', objectives: [{ type: 'kill', enemy: 'bogtoad', count: 8, zone: 'bog' }, { type: 'collect', item: 'toad_wart', count: 4 }] as ObjectiveDef[] };
    expect(stepTargets(step, (o) => o.type === 'kill')).toEqual(['kill:bogtoad@bog']);
    expect(stepTargets(step)).toEqual(['kill:bogtoad@bog']);
    // nothing to fight for it: the step's own place
    expect(stepTargets({ text: 'pick', where: 'mill_pond', objectives: [{ type: 'collect', item: 'toad_wart', count: 4 }] })).toEqual(['mill_pond']);
  });
});

describe('what the tracker follows', () => {
  it('a quest you take follows over a happening the world took up for you, not over another quest', () => {
    const { log } = setup([
      one('hap', [{ type: 'flag', flag: 'rode_stampede' }], { kind: 'happening', giver: 'bryony' }),
      one('toads', [{ type: 'kill', enemy: 'bogtoad', count: 8 }]),
      one('cakes', [{ type: 'kill', enemy: 'mossling', count: 2 }]),
    ]);
    log.accept('hap');
    expect(log.tracked).toBe('hap');
    log.accept('toads');
    expect(log.tracked).toBe('toads');
    log.accept('cakes');
    expect(log.tracked).toBe('toads');
  });

  it('with a chapter handed in and the next one open to you, the tracker names its giver, not an old errand', () => {
    const defs = [
      one('ch1', [{ type: 'kill', enemy: 'mossling', count: 1 }], { kind: 'main' }),
      one('ch2', [{ type: 'kill', enemy: 'mossling', count: 1 }], { kind: 'main', requires: ['ch1'], minLevel: 3 }),
      one('errand', [{ type: 'kill', enemy: 'bogtoad', count: 9 }]),
    ] as QuestDef[];
    const play = (level: number): { host: FakeHost; log: QuestLog } => {
      const { host, log } = setup(defs);
      host.setLevel(level);
      log.accept('errand');
      log.accept('ch1');
      host.kill('mossling');
      log.turnIn('ch1');
      return { host, log };
    };
    // the next chapter wants a level you lack: the errand is the thing to do meanwhile
    expect(play(1).log.tracked).toBe('errand');
    // it is open: nothing tracked, so the card and the arrow say who has it
    const { host, log } = play(3);
    expect(log.tracked).toBe(null);
    expect(log.nextUp()?.def.id).toBe('ch2');
    // and so after a reload
    const back = new QuestLog(host, defs, { dialogues: {} });
    back.restore(log.serialize());
    expect(back.tracked).toBe(null);
  });

  it('a happening the world takes up does not take the tracker from a next chapter waiting on its giver', () => {
    const defs = [
      one('ch1', [{ type: 'kill', enemy: 'mossling', count: 1 }], { kind: 'main' }),
      one('ch2', [{ type: 'kill', enemy: 'mossling', count: 1 }], { kind: 'main', requires: ['ch1'], minLevel: 3 }),
      one('rain', [{ type: 'flag', flag: 'rain_at_shrine' }], { kind: 'happening' }),
    ] as QuestDef[];
    const { host, log } = setup(defs);
    host.setLevel(3);
    log.accept('ch1');
    host.kill('mossling');
    log.turnIn('ch1');
    expect(log.tracked).toBe(null);
    // the rain comes on as the hero walks past the shrine on the way to the giver: the card still names the giver
    log.accept('rain');
    expect(log.isActive('rain')).toBe(true);
    expect(log.tracked).toBe(null);
    expect(log.nextUp()?.def.id).toBe('ch2');
    // with nothing waiting on you (the next chapter is past your level) the happening is followed as before
    const low = setup(defs);
    low.log.accept('ch1');
    low.host.kill('mossling');
    low.log.turnIn('ch1');
    low.log.accept('rain');
    expect(low.log.tracked).toBe('rain');
  });
});

describe('a step never runs past the last one', () => {
  // the phone run (chapter 3, A Wick Gone Missing): the fifth snuffer fell with more than three wicks in the
  // pack; taking the three wicks fired itemLost, which ran advance again inside advance, so the middle step
  // was finished twice and the step index went to 3 of 3, and the next quest read threw and stopped the clock
  const wick = (): QuestDef => ({ ...QUESTS.find((d) => d.id === 'main_wick_missing')!, requires: [], minLevel: 1 });
  const atSnuffers = (wicks: number): { host: FakeHost; log: QuestLog } => {
    const { host, log } = setup([wick()]);
    log.accept('main_wick_missing');
    host.killElite('burrbeard');
    host.light('thicket_edge');
    for (let i = 0; i < 4; i++) host.kill('snuffer', { zone: 'thicket' });
    host.grantItem('snuffer_wick', wicks);
    expect(log.describe('main_wick_missing').step).toBe(1);
    return { host, log };
  };

  it('the fifth snuffer with six wicks in the pack: the step ends once, three wicks taken', () => {
    const { host, log } = atSnuffers(6);
    expect(() => host.kill('snuffer', { zone: 'thicket' })).not.toThrow();
    const q = log.describe('main_wick_missing');
    expect(q.step).toBe(2);
    expect(q.stepText).toBe('Light the Great Oak brazier');
    expect(host.countItem('snuffer_wick')).toBe(3);
    expect(host.events('questStepDone').filter((e) => (e as { step: number }).step === 1)).toHaveLength(1);
  });

  it('the wicks come in last, the kills already met: the same', () => {
    const { host, log } = atSnuffers(0);
    host.kill('snuffer', { zone: 'thicket' });
    expect(() => host.grantItem('snuffer_wick', 6)).not.toThrow();
    expect(log.describe('main_wick_missing').step).toBe(2);
    expect(host.countItem('snuffer_wick')).toBe(3);
  });

  it('with the Great Oak already burning the quest goes straight to ready, still on its last step', () => {
    const { host, log } = atSnuffers(6);
    host.lit.add('thicket_oak');
    host.kill('snuffer', { zone: 'thicket' });
    const q = log.describe('main_wick_missing');
    expect(q.step).toBe(2);
    expect(q.ready).toBe(true);
    expect(log.turnIn('main_wick_missing')).toBe(true);
  });

  it('a step index past the end, from an older build, reads as the last step and does not throw', () => {
    const { host, log } = atSnuffers(0);
    const raw = log.serialize() as { active: Record<string, { step: number }> };
    raw.active.main_wick_missing.step = 3;
    const back = new QuestLog(host, [wick()], { dialogues: {} });
    back.restore(raw);
    expect(() => back.describe('main_wick_missing')).not.toThrow();
    expect(back.describe('main_wick_missing').step).toBe(2);
  });
});
