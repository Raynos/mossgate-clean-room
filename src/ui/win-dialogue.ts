// The talk box: NPC conversations (greeting, quest offers, turn-ins, services)
// and scripted scenes, typed out letter by letter in the parchment speech box.
import { ELITES, NPCS, type EliteId, type NpcId } from '../data/roster';
import type { Game } from '../game/game';
import { npcMenu, objectiveNeed, objectiveText, type Dialogue, type DialogueLine, type NpcMenu, type QuestDef, type Speaker } from '../sim/quests';
import { ICON, WICON } from './icons';
import { questRewardChips } from './itemicons';
import { bindTaps, el, esc } from './win-kit';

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
  private queue: { d: Dialogue; done?: () => void }[] = [];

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

  // ------------------------------------------------------------ public
  talk(npc: NpcId): void {
    if (this.isOpen && this.npc === npc) return;
    // talking can finish a step, which may queue a scene: hold it until the box is ours
    this.holding = true;
    this.g.bus.emit('npcTalked', { npc });
    this.holding = false;
    this.npc = npc;
    this.greeted = false;
    if (this.inScene) return; // the scene playing now greets when it ends
    this.show();
    if (this.queue.length) this.playScene();
    else this.greet();
  }

  scene(d: Dialogue, done?: () => void): void {
    if (!d.lines.length) { done?.(); return; }
    this.queue.push({ d, done });
    this.pump();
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
    this.inScene = true;
    this.playLines(q.d.lines, () => {
      this.inScene = false;
      q.done?.();
      if (this.queue.length && (this.npc || !this.host.busy())) this.playScene();
      else if (this.npc) this.greet();
      else this.close();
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
    for (const e of m.entries) {
      const def = log.def(e.quest);
      if (!def) continue;
      if (e.kind === 'turnin') list.push({ cls: 'turn', icon: ICON.query, label: e.name, small: 'Hand in', act: () => this.playLines(e.dialogue.lines, () => this.reward(def)) });
      else if (e.kind === 'accept') list.push({ cls: 'q', icon: ICON.bang, label: e.name, small: def.kind === 'main' ? 'New chapter' : 'New quest', act: () => this.playLines(e.dialogue.lines, () => this.summary(def)) });
      else list.push({ cls: '', icon: ICON.talk, label: e.name, small: 'How it’s going', act: () => this.playLines(e.dialogue.lines, () => this.greet()) });
    }
    for (const def of log.lockedFor(npc)) list.push({ cls: 'wx-lock', icon: ICON.lock, label: def.name, small: `Level ${def.minLevel}` });
    if (m.service) {
      const job = m.service.job;
      list.push({ cls: '', icon: SERVICE_ICON[job] ?? ICON.shop, label: m.service.label, act: () => this.service(npc, job) });
    }
    if (npc === 'dunmow') {
      list.push({ cls: '', icon: ICON.food, label: 'Order something hot', act: () => this.host.shop('dunmow') });
      list.push({ cls: '', icon: ICON.trophy, label: 'Look at the trophy wall', act: () => this.host.trophies() });
    }
    list.push({ cls: '', icon: WICON.hand, label: 'Farewell', act: () => this.close() });
    this.setOpts(list);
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
    this.opts.innerHTML = '';
    this.opts.style.display = 'none';
  }

  private setOpts(list: Opt[]): void {
    this.actions = [];
    this.opts.innerHTML = list.map((o, i) => {
      if (o.act) this.actions[i] = o.act;
      return `<div class="opt ${o.cls}"${o.act ? ` data-t="opt" data-i="${i}"` : ''}><i>${o.icon}</i><span>${esc(o.label)}</span>${o.small ? `<small>${esc(o.small)}</small>` : ''}</div>`;
    }).join('');
    this.opts.style.display = '';
    this.opts.scrollTop = 0;
  }
}
