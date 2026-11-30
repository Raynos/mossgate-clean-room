// The quest log: the chapters of The Last Ember, side quests, and the done pile.
import { NPCS, ZONES } from '../data/roster';
import { MAIN_QUEST_IDS, type QuestDef, type QuestStatus } from '../sim/quests';
import { ICON } from './icons';
import { questRewardChips } from './itemicons';
import { empty, esc, header, meter, pct, tabs, Win, type TapKind, type WinHost } from './win-kit';

type Tab = 'main' | 'side' | 'done';
const KIND: Record<QuestDef['kind'], string> = { main: 'The Last Ember', side: 'Quest', course: 'Course', happening: 'Happening' };

export class QuestWin extends Win {
  private tab: Tab = 'main';
  private sel: string | null;
  private confirm = false;

  constructor(host: WinHost) {
    super(host, 'quests');
    const log = this.g.quests;
    const tr = log.tracked;
    this.sel = tr ?? MAIN_QUEST_IDS.find((id) => log.isActive(id)) ?? MAIN_QUEST_IDS.find((id) => log.status(id) === 'available') ?? null;
    if (tr && log.def(tr)?.kind !== 'main') this.tab = 'side';
  }

  protected html(): string {
    const log = this.g.quests;
    const sideCount = log.active().filter((q) => q.kind !== 'main').length;
    const strip = tabs([['main', 'Main'], ['side', sideCount ? `Side · ${sideCount}` : 'Side'], ['done', 'Done']], this.tab);
    const list = this.tab === 'main' ? this.mainList() : this.tab === 'side' ? this.sideList() : this.doneList();
    return header(this.mode, '<h2>Quests</h2>', '', strip) +
      `<div class="body split"><div class="scroll">${list}</div><div class="side">${this.detail()}</div></div>`;
  }

  private row(def: QuestDef, icon: string, iconCls: string, small: string): string {
    const log = this.g.quests;
    const on = this.sel === def.id;
    const trk = log.tracked === def.id ? '<span class="wx-tag">Tracked</span>' : '';
    return `<div class="row${on ? ' sel' : ''}" data-t="quest" data-id="${esc(def.id)}"><div class="ico ${iconCls}">${icon}</div><div class="t"><b>${esc(def.name)}</b><small>${esc(small)}</small></div>${trk}</div>`;
  }

  private statusLine(def: QuestDef, st: QuestStatus): string {
    const log = this.g.quests;
    switch (st) {
      case 'done': return 'Done';
      case 'ready': return `Return to ${NPCS[log.turnInNpc(def.id)].name}`;
      case 'active': { const a = log.describe(def.id); return a.steps > 1 ? `Step ${a.step + 1} of ${a.steps}` : 'Under way'; }
      case 'available': return `See ${NPCS[def.giver].name}`;
      case 'toolow': return `From level ${def.minLevel}`;
      case 'locked': return 'Later in the story';
    }
  }

  private icon(st: QuestStatus): [string, string] {
    switch (st) {
      case 'done': return [ICON.check, 'wx-c-good'];
      case 'ready': return [ICON.query, 'wx-c-good'];
      case 'active': return [ICON.flame, 'wx-c-ember'];
      case 'available': return [ICON.bang, 'wx-c-gold'];
      default: return [ICON.lock, 'wx-c-mute'];
    }
  }

  private mainList(): string {
    const log = this.g.quests;
    const prog = log.mainQuestProgress();
    const rows = MAIN_QUEST_IDS.map((id, i) => {
      const def = log.def(id)!, st = log.status(id);
      const [ic, cls] = this.icon(st);
      return this.row(def, ic, cls, `Chapter ${i + 1} · ${this.statusLine(def, st)}`);
    }).join('');
    return `<div class="wx-bar"><h5>The Last Ember</h5><b class="wx-pct">${pct(prog)}</b></div>${meter(prog, 'wx-amber')}<div class="wx-gap"></div>${rows}`;
  }

  private sideList(): string {
    const log = this.g.quests;
    const active = log.active().filter((q) => q.kind !== 'main');
    const offered = log.available().filter((d) => d.kind !== 'main');
    let out = '<h5>Under way</h5>';
    out += active.length
      ? active.map((a) => { const def = log.def(a.id)!; const st = log.status(a.id); const [ic, cls] = this.icon(st); return this.row(def, ic, cls, `${KIND[def.kind]} · ${this.statusLine(def, st)}`); }).join('')
      : `<p class="muted wx-note">No side quests just now. Folk with a yellow mark over their heads have work going.</p>`;
    if (offered.length) {
      out += '<h5 class="wx-gap">Folk with work for you</h5>';
      out += offered.map((d) => this.row(d, ICON.bang, 'wx-c-gold', `${NPCS[d.giver].name} · ${ZONES[NPCS[d.giver].zone].name}`)).join('');
    }
    return out;
  }

  private doneList(): string {
    const log = this.g.quests;
    const done = log.all().filter((d) => log.isDone(d.id));
    if (!done.length) return empty('Nothing finished yet. Every long road starts with a short walk.');
    return `<h5>${done.length} done</h5>` + done.map((d) => this.row(d, ICON.check, 'wx-c-good', KIND[d.kind])).join('');
  }

  private detail(): string {
    const log = this.g.quests;
    const def = this.sel ? log.def(this.sel) : undefined;
    if (!def) return `<div class="scroll">${empty(this.tab === 'done' ? 'Pick a finished quest to remember it fondly.' : 'Pick a quest to read about it.')}</div>`;
    const st = log.status(def.id);
    const ch = MAIN_QUEST_IDS.indexOf(def.id);
    const kicker = def.kind === 'main' ? `Chapter ${ch + 1} of The Last Ember` : KIND[def.kind];
    let body = `<h3><small>${kicker}</small>${esc(def.name)}</h3><p class="wx-flav">${esc(def.blurb)}</p>`;
    const giver = NPCS[def.giver];
    if (st === 'active' || st === 'ready') {
      const a = log.describe(def.id);
      body += `<h5 class="wx-gap">${a.steps > 1 ? `Step ${a.step + 1} of ${a.steps}` : 'Now'}</h5><p class="wx-step">${esc(a.stepText)}</p>`;
      if (!a.ready) {
        body += `<ul class="wx-objs">${a.objectives.map((o) => `<li class="${o.done ? 'done' : ''}"><i>${o.done ? ICON.check : ICON.chev}</i><span>${esc(o.text)}${o.need > 1 ? ` <b>${o.have}/${o.need}</b>` : ''}</span></li>`).join('')}</ul>`;
      }
    } else if (st === 'available') body += `<p class="wx-step">Talk to ${esc(giver.name)} in ${esc(ZONES[giver.zone].name)} to begin.</p>`;
    else if (st === 'toolow') body += `<p class="wx-step">Opens at level ${def.minLevel}. ${esc(giver.name)} will be waiting.</p>`;
    else if (st === 'locked') body += `<p class="wx-step muted">This part of the story opens later.</p>`;
    else body += `<p class="wx-step good">Done, and done well.</p>`;
    if (st !== 'locked') body += `<div class="rewards"><span>Rewards</span>${questRewardChips(def)}</div>`;
    let acts = '';
    if (log.isActive(def.id)) {
      const tracked = log.tracked === def.id;
      acts = `<div class="acts"><div class="btn ${tracked ? 'plain' : ''}" data-t="track">${tracked ? 'Untrack' : 'Track'}</div>` +
        (def.kind !== 'main' ? `<div class="btn ${this.confirm ? 'red' : 'plain'}" data-t="abandon">${this.confirm ? 'Really give it up?' : 'Abandon'}</div>` : '') + '</div>';
    }
    return `<div class="scroll">${body}</div>${acts}`;
  }

  override back(): boolean {
    if (!this.confirm) return false;
    this.confirm = false;
    this.render();
    return true;
  }

  protected onTap(t: HTMLElement, _k: TapKind): void | 'quiet' {
    const log = this.g.quests;
    const id = this.sel;
    switch (t.dataset.t) {
      case 'tab': {
        this.tab = t.dataset.id as Tab;
        this.confirm = false;
        this.sel = this.firstOf(this.tab);
        break;
      }
      case 'quest': this.sel = t.dataset.id ?? null; this.confirm = false; break;
      case 'track':
        if (!id) return 'quiet';
        log.track(log.tracked === id ? null : id);
        this.g.sfx('ui_equip');
        this.render();
        return 'quiet';
      case 'abandon':
        if (!id) return 'quiet';
        if (!this.confirm) { this.confirm = true; break; }
        this.confirm = false;
        if (log.abandon(id)) this.g.sfx('ui_close');
        this.sel = this.firstOf(this.tab);
        this.render();
        return 'quiet';
      default: return 'quiet';
    }
    this.render();
  }

  private firstOf(tab: Tab): string | null {
    const log = this.g.quests;
    const tr = log.tracked;
    if (tr && (log.def(tr)?.kind === 'main') === (tab === 'main') && tab !== 'done') return tr;
    if (tab === 'main') return MAIN_QUEST_IDS.find((q) => log.isActive(q)) ?? MAIN_QUEST_IDS.find((q) => log.status(q) === 'available') ?? MAIN_QUEST_IDS[0] ?? null;
    if (tab === 'side') return log.active().find((q) => q.kind !== 'main')?.id ?? log.available().find((d) => d.kind !== 'main')?.id ?? null;
    return log.all().find((d) => log.isDone(d.id))?.id ?? null;
  }
}
