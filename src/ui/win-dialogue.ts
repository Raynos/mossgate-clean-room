// The talk box: NPC conversations (greeting, quest offers, turn-ins, services)
// and scripted scenes, typed out letter by letter in the parchment speech box.
import { ELITES, NPCS, type EliteId, type NpcId } from '../data/roster';
import type { Game } from '../game/game';
import { npcMenu, objectiveNeed, objectiveText, type Dialogue, type DialogueLine, type NpcMenu, type QuestDef, type Speaker } from '../sim/quests';
import { ICON, WICON } from './icons';
import { sceneLetsGo, WALK_KEYS } from '../game/skipgate';
import { questRewardChips } from './itemicons';
import { bindTaps, el, esc } from './win-kit';
import './keys.css';

export interface TalkHost {
  readonly g: Game;
  /** A full window is up: scenes wait for it to close. */
  busy(): boolean;
  /** The box opened or closed. */
  changed(): void;
  shop(npc: NpcId): void;
  trophies(): void;
}

type Mode = 'closed' | 'lines' | 'menu' | 'summary' | 'reward';
type Opt = { cls: string; icon: string; label: string; small?: string; act?: () => void };

/** What a key does in the talk box. Rows count only the ones that can be taken. */
export type TalkAct =
  | { k: 'finish' } | { k: 'next' } | { k: 'take' } | { k: 'pick'; i: number }
  | { k: 'move'; d: -1 | 1 } | { k: 'escape' } | { k: 'eat' } | null;

/**
 * The talk box's keys. E, Space or Enter finish the typing line, go on to the
 * next, and with rows up take the highlighted one; 1-9 pick a row; Up/Down or
 * W/S move the highlight; Esc steps back. Keys it has no use for are still
 * eaten while it is up (null lets a key through to the game).
 */
export function talkKey(code: string, s: { typing: boolean; mode: Mode; rows: number; repeat?: boolean }): TalkAct {
  if (s.mode === 'closed') return null;
  const adv = code === 'KeyE' || code === 'Space' || code === 'Enter' || code === 'NumpadEnter';
  if (code === 'Escape') return s.repeat ? { k: 'eat' } : { k: 'escape' };
  if (adv) {
    if (s.repeat) return { k: 'eat' };
    if (s.typing) return { k: 'finish' };
    if (s.mode === 'lines') return { k: 'next' };
    return s.rows ? { k: 'take' } : { k: 'eat' };
  }
  const digit = /^(?:Digit|Numpad)([1-9])$/.exec(code);
  if (digit) {
    const i = Number(digit[1]) - 1;
    return !s.repeat && !s.typing && s.mode !== 'lines' && i < s.rows ? { k: 'pick', i } : { k: 'eat' };
  }
  if (code === 'ArrowUp' || code === 'KeyW') return s.rows && !s.typing ? { k: 'move', d: -1 } : { k: 'eat' };
  if (code === 'ArrowDown' || code === 'KeyS') return s.rows && !s.typing ? { k: 'move', d: 1 } : { k: 'eat' };
  // walking sideways, the hotkeys and the rest wait quietly until the box closes
  return { k: 'eat' };
}

/**
 * What the box does once a scene's last line is read: play the next queued
 * scene, go back to whoever was being talked to, or close. A scene that ends
 * the talk (the epilogue, with the zone card coming up) always closes, so no
 * greeting types behind what comes next.
 */
export function afterScene(s: { ends: boolean; queued: boolean; npc: boolean; busy: boolean }): 'next' | 'greet' | 'close' {
  if (s.ends) return 'close';
  if (s.queued && (s.npc || !s.busy)) return 'next';
  return s.npc ? 'greet' : 'close';
}

export type RowKind = 'turnin' | 'accept' | 'progress' | 'service' | 'farewell';

/** Which greeting row E takes: a hand-in, a new quest, news not yet heard, a service, else farewell. */
export function primaryRow(rows: readonly { kind: RowKind; heard?: boolean }[]): number {
  for (const want of ['turnin', 'accept', 'progress', 'service', 'farewell'] as const) {
    const i = rows.findIndex((r) => r.kind === want && !(want === 'progress' && r.heard));
    if (i >= 0) return i;
  }
  return 0;
}

const CPS = 55;
const DOWN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 9 7 7 7-7"/></svg>';
const AGAIN = ['Anything else?', 'Was there something else?', 'What else can I do for you?'];
const SERVICE_ICON: Record<string, string> = {
  stable: ICON.boar, inn: WICON.bed, lift: WICON.lift, course: WICON.flag,
};

/** Name and small role line for whoever is speaking (null for the narrator). */
export function speakerInfo(s: Speaker): { name: string; role: string } | null {
  if (s === 'narrator') return null;
  if (s === 'you') return { name: 'You', role: '' };
  if (s in NPCS) return { name: NPCS[s as NpcId].name, role: NPCS[s as NpcId].role };
  if (s in ELITES) return { name: ELITES[s as EliteId].name, role: ELITES[s as EliteId].title };
  return null;
}

/** A gentle per-speaker pitch for the talk blip, so voices differ. */
export function voicePitch(s: Speaker): number {
  if (s === 'you') return 1;
  let h = 0;
  for (const c of s) h = (h * 33 + c.charCodeAt(0)) >>> 0;
  return 0.82 + (h % 40) / 100;
}

export class Talk {
  readonly el: HTMLElement;
  private who: HTMLElement;
  private say: HTMLElement;
  private more: HTMLElement;
  private opts: HTMLElement;
  private mode: Mode = 'closed';
  private npc: NpcId | null = null;
  private menu: NpcMenu | null = null;
  private greeted = false;
  private inScene = false;
  private holding = false;
  private lines: DialogueLine[] = [];
  private li = 0;
  private after: (() => void) | null = null;
  private full = '';
  private shown = 0;
  private typing = false;
  private typed: (() => void) | null = null;
  private voice: Speaker = 'narrator';
  private actions: (() => void)[] = [];
  /** the rows that can be taken, in order: their index into actions */
  private live: number[] = [];
  /** the highlighted row (index into live): what E takes */
  private hi = 0;
  /** quests whose news was heard in this conversation (E moves past them) */
  private heard = new Set<string>();
  private queue: { d: Dialogue; done?: () => void; ends?: boolean }[] = [];
  /** how long the scene on screen has run (real seconds) */
  private sceneAge = 0;

  constructor(private host: TalkHost) {
    this.el = el('dlg wx-d', `<div class="who"></div><div class="say"></div><i class="more">${DOWN}</i><div class="opts scroll"></div>`);
    this.el.dataset.t = 'box';
    this.who = this.el.querySelector('.who')!;
    this.say = this.el.querySelector('.say')!;
    this.more = this.el.querySelector('.more')!;
    this.opts = this.el.querySelector('.opts')!;
    this.el.style.display = 'none';
    bindTaps(this.el, (t) => {
      if (t.dataset.t === 'opt') { this.actions[Number(t.dataset.i)]?.(); return; }
      this.tapBox();
      return 'quiet';
    }, () => host.g.sfx('ui_tap'));
  }

  get g(): Game { return this.host.g; }
  get isOpen(): boolean { return this.mode !== 'closed'; }
  /** a scene the world played on its own, not a conversation the player opened */
  private get worldScene(): boolean { return this.inScene && !this.npc && this.mode === 'lines'; }
  /** a scene the hero may walk out of is on the page */
  get walksOut(): boolean { return this.worldScene; }

  // ------------------------------------------------------------ public
  talk(npc: NpcId): void {
    if (this.isOpen && this.npc === npc) return;
    // talking can finish a step, which may queue a scene: hold it until the box is ours
    this.holding = true;
    this.g.bus.emit('npcTalked', { npc });
    this.holding = false;
    this.npc = npc;
    this.greeted = false;
    this.heard.clear();
    if (this.inScene) return; // the scene playing now greets when it ends
    this.show();
    if (this.queue.length) this.playScene();
    else this.greet();
  }

  /** Queue a scene. `ends`: the box closes when it is read (no greeting after), then `done` runs. */
  scene(d: Dialogue, done?: () => void, ends = false): void {
    if (!d.lines.length) { if (ends && this.isOpen) this.close(); done?.(); return; }
    this.queue.push({ d, done, ends });
    this.pump();
  }

  /** Back from a shop or the trophy wall: the conversation picks up with "Anything else?". */
  resume(npc: NpcId): void {
    if (this.isOpen) return;
    this.npc = npc;
    this.greeted = true;
    this.show();
    this.greet();
  }

  /** A key while the box is up. True when the box used it (or ate it). */
  key(e: KeyboardEvent): boolean {
    // a scene the world played (no one was talked to) lets the walking keys through: held once its beat
    // has played, they end it (see update) and the hero walks straight on
    if (this.worldScene && WALK_KEYS.has(e.code)) return false;
    const act = talkKey(e.code, { typing: this.typing, mode: this.mode, rows: this.live.length, repeat: e.repeat });
    if (!act) return false;
    switch (act.k) {
      case 'finish': this.finish(); break;
      case 'next': this.g.sfx('ui_tap'); this.next(); break;
      case 'take': this.takeRow(this.hi); break;
      case 'pick': this.takeRow(act.i); break;
      case 'move': this.hi = (this.hi + act.d + this.live.length) % this.live.length; this.paintHi(); this.g.sfx('ui_tap'); break;
      case 'escape': this.escape(); break;
      case 'eat': break;
    }
    return true;
  }

  private takeRow(i: number): void {
    const a = this.actions[this.live[i]];
    if (!a) return;
    this.hi = i;
    this.paintHi();
    this.g.sfx('ui_tap');
    a();
  }

  /** Tap on the box or the scrim: finish the line, or go on to the next. */
  tapBox(): void {
    if (this.typing) { this.finish(); return; }
    if (this.mode === 'lines') this.next();
  }

  /** Esc. Scenes skip to their end; conversations close. */
  escape(): void {
    if (!this.isOpen) return;
    if (this.inScene) {
      // skip the rest: the current scene's ending runs (greeting or close), queued ones just finish
      const pending = this.queue.splice(0);
      const a = this.after;
      this.after = null;
      this.typing = false;
      a?.();
      for (const p of pending) p.done?.();
      return;
    }
    // an offer laid out: "Not now" goes back to the greeting; anything else says farewell
    if (this.mode === 'summary') { this.greet(); return; }
    this.g.sfx('ui_close');
    this.close();
  }

  close(): void {
    if (!this.isOpen) return;
    this.mode = 'closed';
    this.typing = false;
    this.after = null;
    this.npc = null;
    this.menu = null;
    this.el.classList.remove('on');
    const e = this.el;
    setTimeout(() => { if (!this.isOpen) e.style.display = 'none'; }, 220);
    this.host.changed();
  }

  update(real: number): void {
    if (this.inScene) this.sceneAge += real;
    if (this.worldScene && sceneLetsGo(this.sceneAge, this.g.input.keyMove || this.g.input.stick.on)) this.escape();
    if (this.typing) {
      const before = Math.floor(this.shown);
      this.shown = Math.min(this.full.length, this.shown + real * CPS);
      const now = Math.floor(this.shown);
      if (now !== before) {
        for (let i = before; i < now; i++) {
          if (i % 3 === 0 && this.full[i] !== ' ') { this.g.sfx('dialog_blip', undefined, undefined, undefined, 0.5, voicePitch(this.voice) * (0.96 + Math.random() * 0.08)); break; }
        }
        this.paint();
      }
      if (this.shown >= this.full.length) this.finish();
    }
    this.pump();
  }

  // ------------------------------------------------------------ flow
  private show(): void {
    // open before telling the host, so it blocks the game, frees the mouse and lays the scrim
    if (this.mode === 'closed') this.mode = 'lines';
    this.el.style.display = '';
    void this.el.offsetWidth;
    this.el.classList.add('on');
    this.host.changed();
  }

  private pump(): void {
    if (!this.queue.length || this.typing || this.holding) return;
    if (this.mode === 'closed') {
      if (this.host.busy()) return;
      this.npc = null;
      this.show();
      this.playScene();
    } else if (this.mode === 'menu') this.playScene();
  }

  private playScene(): void {
    const q = this.queue.shift();
    if (!q) return;
    if (!this.inScene) this.sceneAge = 0;
    this.inScene = true;
    this.playLines(q.d.lines, () => {
      this.inScene = false;
      const then = afterScene({ ends: !!q.ends, queued: this.queue.length > 0, npc: !!this.npc, busy: this.host.busy() });
      if (then === 'close') this.close();
      q.done?.();
      if (then === 'next') this.playScene();
      else if (then === 'greet') this.greet();
    });
  }

  private playLines(lines: DialogueLine[], after: () => void): void {
    this.mode = 'lines';
    this.lines = lines;
    this.li = 0;
    this.after = after;
    this.clearOpts();
    if (!lines.length) { this.after = null; after(); return; }
    this.showLine();
  }

  private showLine(): void {
    const l = this.lines[this.li];
    this.setSpeaker(l.speaker);
    this.type(l.text, null);
  }

  private next(): void {
    this.li++;
    if (this.li < this.lines.length) { this.showLine(); return; }
    const a = this.after;
    this.after = null;
    a?.();
  }

  private greet(): void {
    const npc = this.npc;
    if (!npc) { this.close(); return; }
    this.menu = npcMenu(npc, this.g.quests);
    this.mode = 'menu';
    const text = this.greeted ? AGAIN[Math.floor(Math.random() * AGAIN.length)] : this.menu.greeting;
    this.greeted = true;
    this.setSpeaker(npc);
    this.clearOpts();
    this.type(text, () => this.renderMenu());
  }

  private renderMenu(): void {
    const m = this.menu, npc = this.npc;
    if (!m || !npc) return;
    const log = this.g.quests;
    const list: Opt[] = [];
    const kinds: { kind: RowKind; heard?: boolean }[] = [];
    for (const e of m.entries) {
      const def = log.def(e.quest);
      if (!def) continue;
      if (e.kind === 'turnin') list.push({ cls: 'turn', icon: ICON.query, label: e.name, small: 'Hand in', act: () => this.playLines(e.dialogue.lines, () => this.reward(def)) });
      else if (e.kind === 'accept') list.push({ cls: 'q', icon: ICON.bang, label: e.name, small: def.kind === 'main' ? 'New chapter' : 'New quest', act: () => this.playLines(e.dialogue.lines, () => this.summary(def)) });
      else list.push({ cls: '', icon: ICON.talk, label: e.name, small: 'How it’s going', act: () => { this.heard.add(e.quest); this.playLines(e.dialogue.lines, () => this.greet()); } });
      kinds.push({ kind: e.kind === 'turnin' || e.kind === 'accept' ? e.kind : 'progress', heard: this.heard.has(e.quest) });
    }
    for (const def of log.lockedFor(npc)) list.push({ cls: 'wx-lock', icon: ICON.lock, label: def.name, small: `Level ${def.minLevel}` });
    if (m.service) {
      const job = m.service.job;
      list.push({ cls: '', icon: SERVICE_ICON[job] ?? ICON.shop, label: m.service.label, act: () => this.service(npc, job) });
      kinds.push({ kind: 'service' });
    }
    if (npc === 'dunmow') {
      list.push({ cls: '', icon: ICON.food, label: 'Order something hot', act: () => this.host.shop('dunmow') });
      list.push({ cls: '', icon: ICON.trophy, label: 'Look at the trophy wall', act: () => this.host.trophies() });
      kinds.push({ kind: 'service' }, { kind: 'service' });
    }
    list.push({ cls: '', icon: WICON.hand, label: 'Farewell', act: () => { this.g.sfx('ui_close'); this.close(); } });
    kinds.push({ kind: 'farewell' });
    this.setOpts(list, primaryRow(kinds));
  }

  private service(npc: NpcId, job: string): void {
    if (job.startsWith('shop_')) { this.host.shop(npc); return; }
    this.close();
    if (!this.g.service(npc, job)) {
      this.npc = npc;
      this.greeted = false;
      this.show();
      this.greet();
    }
  }

  private summary(def: QuestDef): void {
    this.mode = 'summary';
    this.setSpeaker(def.giver);
    this.typing = false;
    const first = def.steps[0];
    const objs = first.objectives.map((o) => {
      const need = objectiveNeed(o);
      return `<li><i>${ICON.chev}</i><span>${esc(objectiveText(o))}${need > 1 ? ` <b>0/${need}</b>` : ''}</span></li>`;
    }).join('');
    const more = def.steps.length > 1 ? `<p class="muted wx-then">Then ${def.steps.length - 1} more step${def.steps.length > 2 ? 's' : ''}.</p>` : '';
    this.say.className = 'say wx-plain';
    this.say.innerHTML = `<div class="wx-sum"><h3><small>${def.kind === 'main' ? 'The Last Ember' : 'Quest'} · from level ${def.minLevel}</small>${esc(def.name)}</h3>` +
      `<ul class="wx-objs">${objs}</ul>${more}<div class="rewards"><span>Rewards</span>${questRewardChips(def)}</div></div>`;
    this.more.style.display = 'none';
    this.setOpts([
      { cls: 'q', icon: ICON.check, label: 'Accept', act: () => this.accept(def) },
      { cls: '', icon: ICON.back, label: 'Not now', act: () => this.greet() },
    ]);
  }

  private accept(def: QuestDef): void {
    const log = this.g.quests;
    if (!log.accept(def.id)) { this.g.sfx('ui_error'); this.greet(); return; }
    if (!log.tracked) log.track(def.id);
    this.g.audio.stinger('quest_accept');
    if (this.queue.length) this.playScene(); else this.greet();
  }

  private reward(def: QuestDef): void {
    this.mode = 'reward';
    this.setSpeaker(def.turnIn ?? def.giver);
    this.typing = false;
    this.say.className = 'say wx-plain';
    this.say.innerHTML = `<div class="wx-sum"><h3><small>${def.kind === 'main' ? 'Chapter complete' : 'Quest complete'}</small>${esc(def.name)}</h3>` +
      `<div class="rewards"><span>Your reward</span>${questRewardChips(def)}</div></div>`;
    this.more.style.display = 'none';
    this.setOpts([{ cls: 'turn', icon: ICON.check, label: 'Take reward', act: () => this.take(def) }]);
  }

  private take(def: QuestDef): void {
    if (!this.g.quests.turnIn(def.id)) { this.g.sfx('ui_error'); this.greet(); return; }
    this.g.audio.stinger('quest_complete');
    if (this.queue.length) this.playScene(); else this.greet();
  }

  // ------------------------------------------------------------ drawing
  private setSpeaker(s: Speaker): void {
    const info = speakerInfo(s);
    this.voice = s;
    this.who.style.display = info ? '' : 'none';
    this.who.classList.toggle('wx-you', s === 'you');
    if (info) this.who.innerHTML = esc(info.name) + (info.role ? `<small>${esc(info.role)}</small>` : '');
    this.say.className = 'say' + (s === 'narrator' ? ' wx-narr' : '');
  }

  private type(text: string, done: (() => void) | null): void {
    this.full = text;
    this.shown = 0;
    this.typing = true;
    this.typed = done;
    this.more.style.display = 'none';
    this.paint();
  }

  private finish(): void {
    this.typing = false;
    this.shown = this.full.length;
    this.paint();
    this.more.style.display = this.mode === 'lines' ? '' : 'none';
    const d = this.typed;
    this.typed = null;
    d?.();
  }

  private paint(): void {
    const n = Math.floor(this.shown);
    const rest = this.full.slice(n);
    this.say.innerHTML = esc(this.full.slice(0, n)) + (rest ? `<span class="wx-ghost">${esc(rest)}</span>` : '');
  }

  private clearOpts(): void {
    this.actions = [];
    this.live = [];
    this.hi = 0;
    this.opts.innerHTML = '';
    this.opts.style.display = 'none';
  }

  /** Lay out the rows. `primary` (counted among the rows that can be taken) starts highlighted: E takes it. */
  private setOpts(list: Opt[], primary = 0): void {
    this.actions = [];
    this.live = [];
    this.opts.innerHTML = list.map((o, i) => {
      if (o.act) { this.actions[i] = o.act; this.live.push(i); }
      // the key that picks the row (shown on a desktop only)
      const cap = o.act && this.live.length <= 9 ? `<kbd class="hk-cap">${this.live.length}</kbd>` : '';
      return `<div class="opt ${o.cls}"${o.act ? ` data-t="opt" data-i="${i}"` : ''}>${cap}<i>${o.icon}</i><span>${esc(o.label)}</span>${o.small ? `<small>${esc(o.small)}</small>` : ''}</div>`;
    }).join('');
    this.hi = Math.max(0, Math.min(this.live.length - 1, primary));
    this.opts.style.display = '';
    this.opts.scrollTop = 0;
    this.paintHi();
  }

  /** Mark the row E takes (drawn on a desktop only). */
  private paintHi(): void {
    const want = this.live[this.hi];
    const rows = this.opts.querySelectorAll<HTMLElement>('.opt');
    rows.forEach((o, i) => o.classList.toggle('hk-hi', i === want));
    // keep it in view inside the list (never scrollIntoView: it would shift the fixed page too)
    const on = rows[want], box = this.opts;
    if (!on || box.style.display === 'none') return;
    const a = on.getBoundingClientRect(), b = box.getBoundingClientRect();
    if (a.top < b.top) box.scrollTop -= b.top - a.top;
    else if (a.bottom > b.bottom) box.scrollTop += a.bottom - b.bottom;
  }
}
