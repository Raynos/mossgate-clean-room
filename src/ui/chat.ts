// The zone channel's panel: the lines said, and six quick replies (tap, or
// keys 1 to 6). No free text. Desktop: Enter opens it, Esc closes it, and the
// mouse is free while it is up (the hands rules' Alt cursor, held for us).
// Phone: it lives in the menu tray, hangs as a sheet over the thumbs while it
// is open, and puts itself away when a fight starts.
import type { Game } from '../game/game';
import type { ChatLine } from '../game/life/director';
import { QUICK, type QuickId } from '../game/life/lines';
import { ADV_COLOR } from '../game/life/people';
import { ICON } from './icons';
import './chat.css';

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export class ChatPanel {
  readonly el: HTMLElement;
  private list: HTMLElement;
  private sub: HTMLElement;
  private quick: HTMLButtonElement[] = [];
  isOpen = false;
  unread = 0;
  /** the alt cursor is ours to give back */
  private heldAlt = false;
  private wait = 0;

  constructor(private g: Game, private ask: (id: QuickId) => void) {
    const el = (this.el = document.createElement('div'));
    el.className = 'chat';
    el.innerHTML = `<header><i>${ICON.talk}</i><b>Zone</b><small></small><button class="x" aria-label="Close">${ICON.close}<span class="key">Esc</span></button></header><ol></ol><div class="quick"></div>`;
    this.list = el.querySelector('ol')!;
    this.sub = el.querySelector('header small')!;
    const q = el.querySelector('.quick')!;
    QUICK.forEach((r, i) => {
      const b = document.createElement('button');
      b.innerHTML = `<span class="key">${i + 1}</span>${esc(r.label)}`;
      b.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); this.say(r.id); });
      q.appendChild(b);
      this.quick.push(b);
    });
    el.querySelector('.x')!.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); this.toggle(false); });
    // a tap or click in the panel is the panel's (the page would otherwise take the mouse back)
    for (const ev of ['pointerdown', 'mousedown', 'click', 'touchstart'] as const) el.addEventListener(ev, (e) => e.stopPropagation());
    el.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
    g.hud.layer.appendChild(el);
    g.hud.chatEl = el;
    g.hud.onChat = () => this.toggle();

    // keys: Enter opens and closes, Esc closes, 1-6 reply; a window or the talk box comes first
    const prev = g.input.uiKey;
    g.input.uiKey = (e) => {
      if (prev?.(e)) return true;
      if (g.windows?.isOpen || g.hud.layer.classList.contains('hide')) return false;
      if (e.code === 'Enter' || e.code === 'NumpadEnter') { if (!e.repeat) this.toggle(); return true; }
      if (!this.isOpen) return false;
      if (e.code === 'Escape') { if (!e.repeat) this.toggle(false); return true; }
      const k = /^(Digit|Numpad)([1-6])$/.exec(e.code);
      if (k) { if (!e.repeat) this.say(QUICK[Number(k[2]) - 1].id); return true; }
      return false;
    };
  }

  /** A line said on the channel. */
  add(l: ChatLine): void {
    const li = document.createElement('li');
    const who = l.mine ? 'me' : l.folk ? 'folk' : 'adv';
    li.className = who + (l.act ? ' act' : '');
    const lvl = l.level !== undefined ? `<i>${l.level}</i>` : '';
    const name = `<b${who === 'adv' ? ` style="color:${ADV_COLOR}"` : ''}>${esc(l.name)}</b>${lvl}`;
    // a place the line names is a thing to tap: the map opens on it
    let body = esc(l.text);
    const pl = l.place, nm = pl ? esc(pl.name) : '', at = pl ? body.toLowerCase().indexOf(nm.toLowerCase()) : -1;
    if (pl && at >= 0) body = `${body.slice(0, at)}<u class="place" role="button">${body.slice(at, at + nm.length)}</u>${body.slice(at + nm.length)}`;
    li.innerHTML = l.act ? `${name} <span>${body}</span>` : `${name}<span>${body}</span>`;
    const tap = pl ? li.querySelector('u.place') : null;
    if (tap && pl) tap.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); this.g.windows?.showOnMap(pl.x, pl.z, pl.name); });
    this.list.appendChild(li);
    while (this.list.children.length > 40) this.list.firstElementChild!.remove();
    this.list.scrollTop = this.list.scrollHeight;
    if (!this.isOpen && !l.mine) { this.unread++; this.g.hud.chatBadge(this.unread); }
  }

  /** What a quick reply's button says for now (null: its own words again). */
  relabel(id: QuickId, text: string | null): void {
    const i = QUICK.findIndex((q) => q.id === id), b = this.quick[i];
    if (!b) return;
    const want = text ?? QUICK[i].label;
    if (b.dataset.says === want) return;
    b.dataset.says = want;
    b.innerHTML = `<span class="key">${i + 1}</span>${esc(want)}`;
    b.classList.toggle('hot', text !== null);
  }

  toggle(on = !this.isOpen): void {
    if (on === this.isOpen) return;
    // (a phone in a fight keeps its thumbs)
    if (on && this.g.hud.mode !== 'desktop' && this.g.hud.fighting) return;
    this.isOpen = on;
    this.el.classList.toggle('on', on);
    this.g.ui.classList.toggle('chatting', on);
    this.g.sfx(on ? 'ui_open' : 'ui_close');
    if (on) { this.unread = 0; this.g.hud.chatBadge(0); this.list.scrollTop = this.list.scrollHeight; }
    if (!on && this.heldAlt) { this.g.input.alt = false; this.heldAlt = false; }
  }

  private say(id: QuickId): void {
    if (this.wait > 0) return;
    this.wait = 0.6;
    this.ask(id);
  }

  /** The frame: the channel's name, the free cursor on a desktop, and away on a phone when a fight starts. */
  update(real: number, zoneName: string): void {
    const g = this.g;
    this.wait = Math.max(0, this.wait - real);
    if (this.sub.textContent !== zoneName) this.sub.textContent = zoneName;
    if (!this.isOpen) return;
    if (g.hud.mode !== 'desktop') { if (g.hud.fighting) this.toggle(false); return; }
    // hold the hands rules' cursor open while the panel is up (Hands frees the mouse for it, and takes it back after)
    if (!g.windows?.isOpen) { g.input.alt = true; this.heldAlt = true; }
  }
}
