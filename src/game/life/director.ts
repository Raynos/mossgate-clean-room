// The zone channel: what is said, by whom, and when. Pure (no DOM, no three.js).
// life.ts feeds it happenings and the people about; ui/chat.ts shows its log.
//
// Rules (director.test.ts holds them):
// - one line every 30 to 90 seconds, never closer than 30;
// - a happening is spoken of at the next chance (after the 30 s gap), or
//   dropped when it is 40 s stale;
// - never the same text twice in a session, and each template once;
// - a line fits the hero's band and country, and is said by someone who could
//   have seen it: the one it happened to, or whoever is nearest the place;
// - a quick reply is answered in 1.2 to 3.5 s by someone near, never twice the
//   same answer until all have been used.
import { mulberry32, rpick, type Rng } from '../../core/math';
import type { ZoneId } from '../../data/roster';
import type { Temper } from './people';
import { ANSWERS, BUSY, JOKES, LINES, MINE, NO_NEWS, SEEN, SEEN_ASK, type LineDef, type QuickId, type Topic } from './lines';

export const MIN_GAP = 30;
export const MAX_GAP = 90;
export const STALE = 40;
/** The first line of a session comes this soon (so the channel is plainly alive). */
export const FIRST = 14;

export interface Speaker {
  id: string;
  name: string;
  /** adventurers have a level; the folk do not */
  level?: number;
  temper?: Temper;
  folk?: boolean;
  x: number; z: number;
  zone: ZoneId;
  /** in a fight just now */
  busy?: boolean;
  /** what they are fighting, if so */
  foe?: string;
}

export interface Happening {
  topic: Topic;
  /** who it happened to, if it was one of them (they say it) */
  who?: string;
  /** where (the nearest speaker says it) */
  x?: number; z?: number;
  zone?: ZoneId;
  vars?: Record<string, string>;
  /** a clause for "any news?" ("the Stile Brazier is lit") */
  news?: string;
  /** a key that may only be spoken of once (a rare's id, an elite's spot) */
  once?: string;
  /** the place the line names ({place} in its words), which the reader may ask to be shown on the map */
  place?: Place;
}

/** A place with a name people use, and where it is. */
export interface Place { name: string; x: number; z: number }

/** How long after a sighting is spoken its teller will still say where they saw it. */
export const SIGHT_FRESH = 240;

export interface ChatLine {
  at: number;
  who: string;
  name: string;
  level?: number;
  folk?: boolean;
  /** the hero's own line */
  mine?: boolean;
  /** an action (*waves*), shown as one */
  act?: boolean;
  text: string;
  topic: Topic | 'reply' | 'ask';
  /** a place named in the text: the panel makes its name a thing to tap, and the map opens on it */
  place?: Place;
}

export interface World {
  /** hero's level, place and country */
  level: number;
  hx: number; hz: number;
  zone: ZoneId;
  night: boolean;
  rain: boolean;
  speakers: Speaker[];
}

const PRIORITY: Partial<Record<Topic, number>> = { fire: 9, beacon: 9, grats: 8, rare: 7, lfg: 6, mist: 6, rain: 5, dry: 4, ding: 5, zone: 4, tip: 3, won: 2, fled: 2, night: 3, morning: 3, leave: 1, back: 1, folk: 1 };
/** Fill a template; a sentence that now starts with a small letter ("? a short walk") gets its capital. */
const fill = (t: string, v: Record<string, string> = {}): string =>
  t.replace(/\{(\w+)\}/g, (m, k: string) => v[k] ?? m).replace(/(^|[.?!] )([a-z])/g, (_m, a: string, c: string) => a + c.toUpperCase());
const near = (s: Speaker, x: number, z: number): number => Math.hypot(s.x - x, s.z - z);

export class Director {
  readonly log: ChatLine[] = [];
  private rng: Rng;
  private queue: (Happening & { at: number })[] = [];
  private usedText = new Set<string>();
  private usedLine = new Set<string>();
  private usedOnce = new Set<string>();
  private last = -Infinity;
  private next = FIRST;
  private pending: ChatLine[] = [];
  private answered = new Map<QuickId, Set<number>>();
  private jokes = new Set<number>();
  /** the latest news, for "any news?" */
  private news: string[] = [];
  /** the last rare spoken of: who saw it, by what place, and where it stood */
  private sighting: { who: string; rare: string; place: Place; x: number; z: number; at: number } | null = null;
  private answeredSeen = new Set<number>();

  constructor(seed = 7, private lines: readonly LineDef[] = LINES) { this.rng = mulberry32(seed); }

  /** Something happened: it will be spoken of if it can be in time. */
  heard(h: Happening, now: number): void {
    if (h.once) { if (this.usedOnce.has(h.once)) return; this.usedOnce.add(h.once); }
    if (h.news) { this.news.unshift(h.news); this.news.length = Math.min(this.news.length, 4); }
    this.queue.push({ ...h, at: now });
  }

  /** The frame: anything due is added to the log and returned. */
  tick(now: number, w: World): ChatLine[] {
    const out: ChatLine[] = [];
    // answers to the hero, when their time comes
    for (let i = this.pending.length - 1; i >= 0; i--) if (this.pending[i].at <= now) { out.unshift(this.pending[i]); this.pending.splice(i, 1); }
    this.queue = this.queue.filter((h) => now - h.at <= STALE);
    if (now - this.last >= MIN_GAP && (this.queue.length || now >= this.next)) {
      const line = this.queue.length ? this.speakOf(now, w) : null;
      const said = line ?? (now >= this.next ? this.chatter(now, w) : null);
      if (said) { said.at = now; out.push(said); this.last = now; this.next = now + MIN_GAP + this.rng() * (MAX_GAP - MIN_GAP); }
      else if (now >= this.next) this.next = now + 5; // nothing fitting just now: look again shortly
    }
    this.log.push(...out);
    if (this.log.length > 80) this.log.splice(0, this.log.length - 80);
    return out;
  }

  /** The most pressing happening that can be spoken of, spoken. */
  private speakOf(now: number, w: World): ChatLine | null {
    this.queue.sort((a, b) => (PRIORITY[b.topic] ?? 0) - (PRIORITY[a.topic] ?? 0) || b.at - a.at);
    while (this.queue.length) {
      const h = this.queue.shift()!;
      const who = h.who ? w.speakers.find((s) => s.id === h.who) : this.nearest(w, h.x ?? w.hx, h.z ?? w.hz, h.topic === 'folk');
      if (!who) continue;
      const line = this.pick(h.topic, w, who, h.vars);
      if (!line) continue;
      if (h.place) {
        line.place = h.place;
        if (h.topic === 'rare') this.sighting = { who: who.id, rare: h.vars?.rare ?? 'it', place: h.place, x: h.x ?? h.place.x, z: h.z ?? h.place.z, at: now };
      }
      return line;
    }
    return null;
  }

  /** Nothing has happened: someone says something anyway. */
  private chatter(now: number, w: World): ChatLine | null {
    // the hour and the weather colour it: a third of the time at night or in rain
    const topics: Topic[] = ['banter', 'banter', 'banter', 'folk'];
    if (w.night) topics.push('night');
    if (w.rain) topics.push('rain');
    for (let tries = 0; tries < 6; tries++) {
      const topic = rpick(this.rng, topics);
      const cands = this.fitting(topic, w);
      if (!cands.length) continue;
      const def = rpick(this.rng, cands);
      const who = def.folk ? w.speakers.find((s) => s.id === def.folk) : this.speakerFor(def, w);
      if (!who) continue;
      return this.say(def, who, {});
    }
    return null;
  }

  /** Lines of a topic that suit the hero now. */
  private fitting(topic: Topic, w: World, who?: Speaker): LineDef[] {
    return this.lines.filter((l) => {
      if (l.topic !== topic || this.usedLine.has(l.id) || this.usedText.has(l.text)) return false;
      if (l.band && (w.level < l.band[0] - 2 || w.level > l.band[1] + 2)) return false;
      if (l.zone && l.zone !== w.zone && !(who && who.zone === l.zone)) return false;
      if (l.folk) { const f = w.speakers.find((s) => s.id === l.folk); if (!f || near(f, w.hx, w.hz) > 160) return false; }
      if (l.temper && who?.temper && !l.temper.includes(who.temper)) return false;
      return true;
    });
  }

  private pick(topic: Topic, w: World, who: Speaker, vars?: Record<string, string>): ChatLine | null {
    const find = (): LineDef[] => this.fitting(topic, w, who).filter((l) => !l.folk || l.folk === who.id).filter((l) => !this.usedText.has(fill(l.text, vars)));
    let cands = find();
    if (!cands.length) {
      // every template of the topic has been used: they may come back, in new words (the same words never do)
      for (const l of this.lines) if (l.topic === topic && l.text.includes('{')) this.usedLine.delete(l.id);
      cands = find();
    }
    if (!cands.length) return null;
    return this.say(rpick(this.rng, cands), who, vars ?? {});
  }

  private say(def: LineDef, who: Speaker, vars: Record<string, string>): ChatLine {
    const text = fill(def.text, vars);
    this.usedLine.add(def.id);
    this.usedText.add(text);
    return { at: 0, who: who.id, name: who.name, level: who.level, folk: who.folk, text, topic: def.topic };
  }

  /** An adventurer whose level suits the line, nearest the hero. */
  private speakerFor(def: LineDef, w: World): Speaker | null {
    let best: Speaker | null = null, bd = Infinity;
    for (const s of w.speakers) {
      if (s.folk || s.busy) continue;
      if (def.band && s.level !== undefined && (s.level < def.band[0] - 1 || s.level > def.band[1] + 3)) continue;
      if (def.zone && s.zone !== def.zone && w.zone !== def.zone) continue;
      if (def.temper && s.temper && !def.temper.includes(s.temper)) continue;
      const d = near(s, w.hx, w.hz) + this.rng() * 60;
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }

  private nearest(w: World, x: number, z: number, folk = false): Speaker | null {
    let best: Speaker | null = null, bd = Infinity;
    for (const s of w.speakers) { if (!!s.folk !== folk) continue; const d = near(s, x, z); if (d < bd) { bd = d; best = s; } }
    return best;
  }

  // ---------------------------------------------------------------- quick replies
  /**
   * The hero says one of the quick lines. Returns the hero's own line (shown at
   * once); the answer arrives through tick() a moment later. `place` is where
   * they ask after (the tracked goal), with its position.
   */
  ask(id: QuickId, now: number, w: World, place?: Place): ChatLine {
    const r = this.rng;
    let text: string;
    // a sighting just spoken of: "where" is asked of the one who saw it, and they say where
    const seen = id === 'where' ? this.freshSighting(now) : null;
    if (seen) {
      this.sighting = null;
      const mine: ChatLine = { at: now, who: 'you', name: 'You', mine: true, text: fill(SEEN_ASK, { rare: seen.rare }), topic: 'ask' };
      this.log.push(mine);
      const who = w.speakers.find((s) => s.id === seen.who) ?? this.nearest(w, w.hx, w.hz);
      if (who) {
        const off = Math.hypot(seen.x - seen.place.x, seen.z - seen.place.z);
        const side = off < 14 ? 'right by' : `${off < 45 ? 'just ' : ''}${compass(seen.x - seen.place.x, seen.z - seen.place.z)} of`;
        const used = this.answeredSeen;
        if (used.size >= SEEN.length) used.clear();
        let k = Math.floor(r() * SEEN.length);
        while (used.has(k)) k = (k + 1) % SEEN.length;
        used.add(k);
        const answer = fill(SEEN[k], { rare: seen.rare, side, place: seen.place.name, dir: compass(seen.x - w.hx, seen.z - w.hz), dist: paces(Math.hypot(seen.x - w.hx, seen.z - w.hz)) });
        this.pending.push({ at: now + 1.2 + r() * 2.3, who: who.id, name: who.name, level: who.level, folk: who.folk, text: answer, topic: 'reply', place: seen.place });
      }
      return mine;
    }
    if (id === 'joke') {
      let k = Math.floor(r() * JOKES.length);
      if (this.jokes.size >= JOKES.length) this.jokes.clear();
      while (this.jokes.has(k)) k = (k + 1) % JOKES.length;
      this.jokes.add(k);
      text = JOKES[k];
    } else text = fill(MINE[id], { place: place?.name ?? 'the Kettle and Wick' });
    const mine: ChatLine = { at: now, who: 'you', name: 'You', mine: true, act: text.startsWith('*'), text: text.replace(/^\*(.*)\*$/, '$1'), topic: 'ask' };
    this.log.push(mine);
    // the answer: whoever is nearest (in the Hollow the folk may answer too)
    const near1 = w.speakers.filter((s) => !s.folk || Math.hypot(w.hx, w.hz) < 40)
      .sort((a, b) => near(a, w.hx, w.hz) - near(b, w.hx, w.hz));
    const who = near1.find((s) => !s.busy || id === 'hand') ?? near1[0];
    if (who) {
      let answer: string;
      if (id === 'hand' && who.busy) answer = fill(rpick(r, BUSY), { foe: who.foe ?? 'thing' });
      else if (id === 'news' && !this.news.length) answer = rpick(r, NO_NEWS);
      else {
        const pool = ANSWERS[id], used = this.answered.get(id) ?? new Set<number>();
        if (used.size >= pool.length) used.clear();
        let k = Math.floor(r() * pool.length);
        while (used.has(k)) k = (k + 1) % pool.length;
        used.add(k);
        this.answered.set(id, used);
        answer = fill(pool[k], { ...this.whereVars(w, place), news: this.news[0] ?? '' });
      }
      const act = answer.startsWith('*');
      this.pending.push({ at: now + 1.2 + r() * 2.3, who: who.id, name: who.name, level: who.level, folk: who.folk, act, text: act ? answer.replace(/^\*(.*)\*$/, '$1') : answer, topic: 'reply' });
    }
    return mine;
  }

  /** The sighting its teller will still answer for, if there is one. */
  freshSighting(now: number): { who: string; rare: string; place: Place; x: number; z: number } | null {
    return this.sighting && now - this.sighting.at <= SIGHT_FRESH ? this.sighting : null;
  }

  private whereVars(w: World, place?: Place): Record<string, string> {
    if (!place) return { place: 'the Kettle and Wick', dir: 'in the Hollow, north-west of the pond', dist: 'a short stroll' };
    return { place: place.name, dir: compass(place.x - w.hx, place.z - w.hz), dist: paces(Math.hypot(place.x - w.hx, place.z - w.hz)) };
  }

  /** Answers still on their way (the panel may show a "…" while one is). */
  get waiting(): boolean { return this.pending.length > 0; }
}

/** A heading in words: x is east, z is south. */
export function compass(dx: number, dz: number): string {
  const a = Math.atan2(dx, -dz); // 0 = north, clockwise
  const names = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  return names[(Math.round(a / (Math.PI / 4)) + 8) % 8];
}
/** A distance in words. */
export function paces(m: number): string {
  if (m < 25) return 'a stone’s throw';
  if (m < 60) return 'a short walk';
  if (m < 400) return `${Math.round(m / 10) * 10} paces`;
  return 'a good long walk';
}
