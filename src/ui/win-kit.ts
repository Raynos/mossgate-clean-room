// Shared bits for the parchment windows: formatting, markup helpers, the
// tap handling every control uses, and the base class each window extends.
import type { Sfx } from '../audio/audio';
import type { Game } from '../game/game';
import { ICON } from './icons';

export type WinId = 'bag' | 'quests' | 'map' | 'char' | 'menu' | 'shop' | 'bounty' | 'trophies';
export type Mode = 'portrait' | 'landscape' | 'desktop';

// ---------------------------------------------------------------- formatting
const NNBSP = ' ';

/** Whole number with thin (narrow no-break) spaces between thousands: 12 600. */
export function fmt(n: number): string {
  const r = Math.round(n);
  const s = String(Math.abs(r));
  const g = s.length > 3 ? s.replace(/\B(?=(\d{3})+(?!\d))/g, NNBSP) : s;
  return r < 0 ? `−${g}` : g;
}

/** 0.374 → "37%". */
export const pct = (f: number): string => `${Math.round(f * 100)}%`;

/** A signed percentage bonus: 0.08 → "+8%", 0 → "none". */
export const bonus = (f: number): string => (Math.abs(f) < 0.005 ? 'none' : `${f > 0 ? '+' : '−'}${Math.round(Math.abs(f) * 100)}%`);

/** Seconds of play as warm words: "a few minutes", "42 minutes", "3 hours 5 minutes". */
export function playTime(sec: number): string {
  const m = Math.floor(sec / 60);
  if (m < 2) return 'a few minutes';
  if (m < 60) return `${m} minutes`;
  const h = Math.floor(m / 60), r = m % 60;
  const hs = `${h} hour${h === 1 ? '' : 's'}`;
  return r ? `${hs} ${r} minute${r === 1 ? '' : 's'}` : hs;
}

export const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** "Reach level 9" (or anything ending in a number) → "Level 9"; other reasons pass through. */
export function shortReason(reason: string): string {
  const m = /level (\d+)/i.exec(reason);
  return m ? `Level ${m[1]}` : reason;
}

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** The list keys every window shares: Up/W and Down/S step, E/Enter use (never Space: no buying by a stray jump), Tab turns the page. */
export type ListKey = 'up' | 'down' | 'use' | 'tab' | null;
export function listKey(code: string, repeat = false): ListKey {
  if (code === 'ArrowUp' || code === 'KeyW') return 'up';
  if (code === 'ArrowDown' || code === 'KeyS') return 'down';
  if (repeat) return null;
  if (code === 'KeyE' || code === 'Enter' || code === 'NumpadEnter') return 'use';
  if (code === 'Tab') return 'tab';
  return null;
}

/** Step through a list of ids, wrapping; an id not in the list starts from the top or bottom. */
export function stepId<T>(ids: readonly T[], cur: T | null, d: -1 | 1): T | null {
  if (!ids.length) return null;
  const i = cur === null ? -1 : ids.indexOf(cur);
  if (i < 0) return d > 0 ? ids[0] : ids[ids.length - 1];
  return ids[(i + d + ids.length) % ids.length];
}

// ---------------------------------------------------------------- markup
export const el = (cls: string, html = '', tag = 'div'): HTMLElement => {
  const e = document.createElement(tag);
  e.className = cls;
  if (html) e.innerHTML = html;
  return e;
};

export const meter = (frac: number, cls = ''): string => `<div class="meter ${cls}"><i style="width:${(clamp(frac, 0, 1) * 100).toFixed(1)}%"></i></div>`;

export const pips = (n: number, max: number): string =>
  `<span class="wx-pips" aria-label="${n} of ${max}">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;

export const acornIcon = (): string => `<span class="wx-ac">${ICON.acorn}</span>`;

export const empty = (text: string): string => `<div class="wx-empty">${text}</div>`;

/** A tab strip. Each tab taps as `tab` with data-id. */
export function tabs(list: readonly (readonly [string, string, boolean?])[], cur: string): string {
  return `<div class="tabs">${list.map(([id, label, dot]) => `<div class="tab${id === cur ? ' on' : ''}" data-t="tab" data-id="${id}">${label}${dot ? '<i class="dot"></i>' : ''}</div>`).join('')}</div>`;
}

/**
 * The window header. In landscape and desktop the tabs ride in the header row
 * (folder tabs on the body's top line) so lists keep their height; in portrait
 * they sit on their own row underneath.
 */
export function header(mode: Mode, title: string, right = '', tabStrip = ''): string {
  const x = `<div class="x" data-t="close" aria-label="Close">${ICON.close}</div>`;
  if (!tabStrip) return `<header>${title}${right}${x}</header>`;
  if (mode === 'portrait') return `<header class="wx-nb">${title}${right}${x}</header>${tabStrip}`;
  return `<header class="wx-ht">${title}${tabStrip}${right}${x}</header>`;
}

// ---------------------------------------------------------------- taps
export type TapKind = 'tap' | 'long';
/** Return 'quiet' to skip the default tap sound (the action made its own). */
export type TapFn = (t: HTMLElement, kind: TapKind) => void | 'quiet';

/**
 * Delegated taps for every `[data-t]` inside root. The target takes `.down` on
 * pointerdown and acts on pointerup inside it; a drag (scroll gesture) or a
 * cancel drops it. `[data-long]` targets also act after a 0.5 s hold.
 */
export function bindTaps(root: HTMLElement, fn: TapFn, sound: () => void): void {
  type Press = { el: HTMLElement; id: number; x: number; y: number; timer: number; fired: boolean };
  let cur: Press | null = null;
  const cancel = (): void => {
    if (!cur) return;
    clearTimeout(cur.timer);
    cur.el.classList.remove('down');
    cur = null;
  };
  const run = (t: HTMLElement, kind: TapKind): void => {
    if (fn(t, kind) !== 'quiet') sound();
  };
  root.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-t]');
    if (!t || !root.contains(t) || t.matches('.btn.dis, .btn[disabled]')) return;
    if (!(e.target as HTMLElement).closest('input')) e.preventDefault();
    cancel();
    t.classList.add('down');
    const c: Press = { el: t, id: e.pointerId, x: e.clientX, y: e.clientY, timer: 0, fired: false };
    cur = c;
    if (t.dataset.long !== undefined) {
      c.timer = window.setTimeout(() => {
        if (cur !== c) return;
        c.fired = true;
        t.classList.remove('down');
        run(t, 'long');
      }, 500);
    }
  });
  root.addEventListener('pointermove', (e) => {
    if (cur && e.pointerId === cur.id && Math.hypot(e.clientX - cur.x, e.clientY - cur.y) > 12) cancel();
  });
  root.addEventListener('pointerup', (e) => {
    if (!cur || e.pointerId !== cur.id) return;
    const c = cur;
    cur = null;
    clearTimeout(c.timer);
    c.el.classList.remove('down');
    if (c.fired) return;
    const over = document.elementFromPoint(e.clientX, e.clientY);
    if (over && c.el.contains(over)) run(c.el, 'tap');
  });
  root.addEventListener('pointercancel', cancel);
  root.addEventListener('scroll', cancel, true);
}

// ---------------------------------------------------------------- windows
export interface WinHost {
  readonly g: Game;
  mode(): Mode;
  close(): void;
  open(id: WinId): void;
  shop(npc: string): void;
  sfx(id: Sfx): void;
}

/** A full parchment window. Subclasses write `html()` and handle taps. */
export abstract class Win {
  readonly el: HTMLElement;
  constructor(protected host: WinHost, readonly id: WinId) {
    this.el = el('win wx');
    bindTaps(this.el, (t, k) => this.tapped(t, k), () => host.sfx('ui_tap'));
  }
  get g(): Game { return this.host.g; }
  get mode(): Mode { return this.host.mode(); }

  protected abstract html(): string;
  /** Handle a tap on a `[data-t]` element (close is handled already). */
  protected abstract onTap(t: HTMLElement, kind: TapKind): void | 'quiet';
  /** Called after each render, for wiring canvases and the like. */
  protected mounted(): void {}

  /** Re-draw, keeping every list's scroll position. */
  render(): void {
    const keep = [...this.el.querySelectorAll<HTMLElement>('.scroll')].map((s) => s.scrollTop);
    this.el.innerHTML = this.html();
    this.el.querySelectorAll<HTMLElement>('.scroll').forEach((s, i) => { if (keep[i]) s.scrollTop = keep[i]; });
    this.mounted();
  }

  protected tapped(t: HTMLElement, kind: TapKind): void | 'quiet' {
    if (t.dataset.t === 'close') { this.host.close(); return 'quiet'; }
    return this.onTap(t, kind);
  }

  /** Esc: return true if the window handled it (closed a confirm, etc.). */
  back(): boolean { return false; }
  /** A key while the window is up (Esc aside). True when the window used it. */
  key(_code: string, _repeat: boolean): boolean { return false; }
  update(_real: number): void {}
  destroy(): void {}

  /** Briefly flash the element matching a selector (a bought row). */
  protected flash(sel: string): void {
    const e = this.el.querySelector<HTMLElement>(sel);
    if (!e) return;
    e.classList.remove('wx-flash');
    void e.offsetWidth;
    e.classList.add('wx-flash');
  }
  /** Scroll the first match into view inside its list (after a re-render). */
  protected reveal(sel: string): void {
    this.el.querySelector<HTMLElement>(sel)?.scrollIntoView({ block: 'nearest' });
  }
}
