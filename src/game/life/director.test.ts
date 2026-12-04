// The zone channel's rules: the pace, no repeats, relevance, who speaks, and
// quick replies answered in time by someone near.
import { describe, expect, it } from 'vitest';
import { ADVENTURERS } from './people';
import { compass, Director, MAX_GAP, MIN_GAP, paces, type Speaker, type World } from './director';
import { ANSWERS, LINES, QUICK } from './lines';

const advs = (x = 60, z = 0): Speaker[] => ADVENTURERS.map((a, i) => ({ id: a.id, name: a.name, level: a.level, temper: a.temper, x: x + i * 30, z, zone: i < 4 ? 'meadow' : 'thicket' }));
const folk: Speaker[] = [{ id: 'dunmow', name: 'Dunmow', folk: true, x: -10, z: -17, zone: 'hollow' }, { id: 'wren', name: 'Wren Tallow', folk: true, x: 9, z: -7, zone: 'hollow' }];
const world = (o: Partial<World> = {}): World => ({ level: 2, hx: 50, hz: 0, zone: 'meadow', night: false, rain: false, speakers: [...advs(), ...folk], ...o });

/** Run the channel for `secs`, with `hap` called each second to feed happenings. */
function run(d: Director, secs: number, w: World, hap?: (t: number) => void, dt = 0.25): { at: number; text: string; who: string; topic: string }[] {
  const out: { at: number; text: string; who: string; topic: string }[] = [];
  for (let t = 0; t < secs; t += dt) {
    if (hap && Math.floor(t) !== Math.floor(t - dt)) hap(Math.floor(t));
    for (const l of d.tick(t, w)) out.push({ at: t, text: l.text, who: l.who, topic: l.topic });
  }
  return out;
}

describe('the zone channel', () => {
  it('speaks every 30 to 90 seconds, the first within a quarter minute', () => {
    // fed as the road feeds it: the others' fights end now and then
    const d = new Director(1), foes = ['Mossling', 'Burrback', 'Snuffer', 'Thornhound'];
    const said = run(d, 3600, world(), (t) => { if (t % 75 === 0) d.heard({ topic: t % 150 ? 'won' : 'fled', who: ADVENTURERS[(t / 75) % 6].id, vars: { foe: foes[(t / 75) % 4] } }, t); });
    expect(said[0].at).toBeLessThan(16);
    for (let i = 1; i < said.length; i++) {
      const gap = said[i].at - said[i - 1].at;
      expect(gap).toBeGreaterThanOrEqual(MIN_GAP);
      expect(gap, `gap before "${said[i].text}"`).toBeLessThanOrEqual(MAX_GAP + 10);
    }
    // an hour of a level 2 in the meadow is still ~60 lines (the pool is big enough)
    expect(said.length).toBeGreaterThan(40);
  });

  it('never says the same thing twice in a session, even with happenings repeating', () => {
    const d = new Director(2);
    const said = run(d, 7200, world(), (t) => {
      if (t % 45 === 0) d.heard({ topic: 'fire', vars: { fire: 'Stile Brazier' }, x: 60, z: 0, news: 'the Stile Brazier is lit' }, t);
      if (t % 70 === 0) d.heard({ topic: 'won', who: 'wilf', vars: { foe: 'Mossling' } }, t);
    });
    const texts = said.map((s) => s.text);
    expect(new Set(texts).size).toBe(texts.length);
  });

  it('happenings are spoken of within the gap, or dropped when stale', () => {
    const d = new Director(3);
    const w = world();
    run(d, 20, w); // the first line goes out
    d.heard({ topic: 'fire', vars: { fire: 'Millpond Brazier' }, x: 120, z: 5 }, 20);
    const said = run(d, 120, w).filter((s) => s.text.includes('Millpond Brazier'));
    expect(said.length).toBe(1);
    // a stale one is not
    const d2 = new Director(3);
    run(d2, 20, w);
    d2.heard({ topic: 'fire', vars: { fire: 'Ford Brazier' }, x: 120, z: 5 }, 20);
    const later = run(d2, 15, w).concat(run(d2, 200, w).filter((s) => s.at > 61));
    expect(later.some((s) => s.text.includes('Ford Brazier'))).toBe(false);
  });

  it('a happening is told by the one it happened to, or whoever is nearest it', () => {
    const d = new Director(4);
    const w = world();
    run(d, 20, w);
    d.heard({ topic: 'won', who: 'corwen', vars: { foe: 'Snuffer' } }, 31);
    const said = run(d, 80, w).find((s) => s.topic === 'won');
    expect(said?.who).toBe('corwen');
    const d2 = new Director(5);
    run(d2, 20, w);
    d2.heard({ topic: 'rare', vars: { rare: 'Goldcap Mossling', place: 'the stile' }, x: 150, z: 0 }, 31);
    const r = run(d2, 80, w).find((s) => s.topic === 'rare');
    expect(r?.who).toBe('rosalind'); // the fourth adventurer stands at x = 60 + 3 * 30 = 150
  });

  it('fits the hero: no downs talk for a level two in the meadow, no meadow talk for a level eighteen', () => {
    const low = run(new Director(6), 3600, world());
    const byText = new Map(LINES.map((l) => [l.text, l]));
    for (const s of low) { const l = byText.get(s.text); if (l?.band) expect(l.band[0], s.text).toBeLessThanOrEqual(5); if (l?.zone) expect(l.zone, s.text).toBe('meadow'); }
    const high = run(new Director(7), 3600, world({ level: 18, zone: 'downs', speakers: [...advs().map((s) => ({ ...s, zone: 'downs' as const }))] }));
    for (const s of high) { const l = byText.get(s.text); if (l?.band) expect(l.band[1], s.text).toBeGreaterThanOrEqual(15); }
  });

  it('the folk speak only near home, and in their own voice', () => {
    const near = run(new Director(8), 3600, world({ hx: 0, hz: 0, zone: 'hollow' }));
    const fl = near.filter((s) => s.topic === 'folk');
    expect(fl.length).toBeGreaterThan(0);
    for (const s of fl) expect(LINES.find((l) => l.text === s.text)?.folk).toBe(s.who);
    const far = run(new Director(8), 3600, world({ hx: 400, hz: 400 }));
    expect(far.filter((s) => s.topic === 'folk').length).toBe(0);
  });

  it('has a good stock: over a hundred lines, every topic it is fed', () => {
    expect(LINES.length).toBeGreaterThanOrEqual(120);
    for (const t of ['banter', 'night', 'rain', 'dry', 'mist', 'morning', 'fire', 'beacon', 'rare', 'lfg', 'tip', 'won', 'fled', 'ding', 'grats', 'zone', 'leave', 'back', 'folk']) expect(LINES.some((l) => l.topic === t), t).toBe(true);
    // the house style: typographic apostrophes only, and no dashes standing in for commas
    for (const l of LINES) { expect(l.text, l.text).not.toMatch(/'/); expect(l.text).not.toMatch(/—|–|->/); }
  });
});

describe('quick replies', () => {
  it('six of them, each answered in 1.2 to 3.5 seconds by someone near', () => {
    expect(QUICK.length).toBe(6);
    for (const q of QUICK) {
      const d = new Director(9), w = world({ hx: 60, hz: 2 });
      const mine = d.ask(q.id, 100, w, { name: 'the Millpond Brazier', x: 120, z: 5 });
      expect(mine.mine).toBe(true);
      let answer = null as null | { at: number; who: string; text: string };
      for (let t = 100; t < 104 && !answer; t += 0.05) for (const l of d.tick(t, w)) if (l.topic === 'reply') answer = { at: t, who: l.who, text: l.text };
      expect(answer, q.id).not.toBeNull();
      expect(answer!.at - 100).toBeGreaterThanOrEqual(1.2);
      expect(answer!.at - 100).toBeLessThanOrEqual(3.55);
      expect(answer!.who).toBe('wilf'); // nearest to the hero
      expect(answer!.text).not.toMatch(/\{/);
    }
  });

  it('where-is answers with the way and the distance', () => {
    const d = new Director(10), w = world({ hx: 60, hz: 2 });
    d.ask('where', 0, w, { name: 'the Millpond Brazier', x: 120, z: 5 });
    let text = '';
    for (let t = 0; t < 4; t += 0.1) for (const l of d.tick(t, w)) if (l.topic === 'reply') text = l.text;
    expect(text).toMatch(/east/i);
    expect(text).toMatch(/60 paces|a short walk/i);
    // a sentence never starts small
    expect(text).not.toMatch(/(^|[.?!] )[a-z]/);
  });

  it('never the same answer twice until every answer has been heard', () => {
    const d = new Director(11), w = world({ hx: 60, hz: 2 });
    const heard: string[] = [];
    for (let i = 0; i < ANSWERS.thanks.length; i++) {
      d.ask('thanks', i * 10, w);
      for (let t = i * 10; t < i * 10 + 4; t += 0.1) for (const l of d.tick(t, w)) if (l.topic === 'reply') heard.push(l.text);
    }
    expect(new Set(heard).size).toBe(ANSWERS.thanks.length);
  });

  it('any news? tells the latest happening', () => {
    const d = new Director(12), w = world({ hx: 60, hz: 2 });
    d.heard({ topic: 'fire', vars: { fire: 'Stile Brazier' }, news: 'the Stile Brazier is lit again' }, 0);
    d.ask('news', 1, w);
    let text = '';
    for (let t = 1; t < 5; t += 0.1) for (const l of d.tick(t, w)) if (l.topic === 'reply') text = l.text;
    expect(text).toMatch(/the Stile Brazier is lit again/);
  });

  it('words for ways and distances', () => {
    expect(compass(0, -10)).toBe('north');
    expect(compass(10, 0)).toBe('east');
    expect(compass(-10, 10)).toBe('south-west');
    expect(paces(10)).toBe('a stone’s throw');
    expect(paces(123)).toBe('120 paces');
  });
});

describe('a sighting', () => {
  const place = { name: 'the Downs Wall Brazier', x: 60, z: -150 };
  const seen = (d: Director, t = 0): void => d.heard({ topic: 'rare', who: ADVENTURERS[1].id, x: 60, z: -180, place, vars: { rare: 'Goldcap', place: place.name } }, t);

  it('names its place on the line, for the panel to make a thing to tap', () => {
    const d = new Director(4);
    seen(d);
    const said = d.tick(20, world()).find((l) => l.topic === 'rare')!;
    expect(said.who).toBe(ADVENTURERS[1].id);
    expect(said.text).toContain(place.name);
    expect(said.place).toEqual(place);
  });

  it('its teller says where they last saw it, once, while it is fresh', () => {
    const d = new Director(4), w = world({ hx: 60, hz: 0 });
    expect(d.freshSighting(20)).toBeNull();
    seen(d);
    d.tick(20, w);
    expect(d.freshSighting(30)?.rare).toBe('Goldcap');
    const mine = d.ask('where', 30, w, { name: 'the Stile Brazier', x: 0, z: 0 });
    expect(mine.text).toBe('Where did you last see Goldcap?');
    const reply = d.tick(34, w).find((l) => l.topic === 'reply')!;
    expect(reply.who).toBe(ADVENTURERS[1].id);
    // it stood 30 m north of the brazier, 180 m north of the hero
    expect(reply.text).toMatch(/just north of the Downs Wall Brazier/i);
    expect(reply.text).toMatch(/north/i);
    expect(reply.text).toContain('180 paces');
    expect(reply.place).toEqual(place);
    // asked and answered: the next "where" is the ordinary one again
    expect(d.freshSighting(40)).toBeNull();
    expect(d.ask('where', 60, w, { name: 'the Stile Brazier', x: 0, z: 0 }).text).toBe('Which way to the Stile Brazier?');
  });

  it('goes stale: after four minutes "where" is the ordinary question', () => {
    const d = new Director(4), w = world();
    seen(d);
    d.tick(20, w);
    expect(d.freshSighting(20 + 241)).toBeNull();
  });
});
