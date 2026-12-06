// Everything that opens over the HUD: the parchment windows (pack, quest log,
// map, character, menu, shops, bounty board, trophy wall) and the talk box.
//
// Wiring:
//   const win = new Windows(g);
//   g.hud.onMenu = (id) => win.open(id);
//   g.systems.push({ update: (_dt, real) => win.update(real) });
import type { NpcId } from '../data/roster';
import type { Game } from '../game/game';
import type { ShopNpc } from '../sim/data/shops';
import { SHOP_NPCS } from '../sim/data/shops';
import type { Dialogue } from '../sim/quests';
import { Hands } from '../game/hands';
import { BagWin } from './win-bag';
import { CharWin } from './win-char';
import { END_CARD } from './endcard';
import { HudHold } from './hudhold';
import { Talk } from './win-dialogue';
import { bindTaps, el, type Mode, type Win, type WinHost, type WinId } from './win-kit';
import { MapWin } from './win-map';
import { MenuWin } from './win-menu';
import { QuestWin } from './win-quests';
import { applySettings, loadSettings } from './win-settings';
import { BountyWin, ShopWin, TrophyWin } from './win-shop';

export type MenuId = 'bag' | 'quests' | 'map' | 'char' | 'menu';
const HOTKEYS = ['bag', 'quests', 'map', 'char'] as const;

export class Windows {
  private layer: HTMLElement;
  private scrim: HTMLElement;
  private cur: Win | null = null;
  private box: Talk;
  private saved: { paused: boolean } | null = null;
  /** the HUD under the windows: a cutscene's show or hide while one is up is what the close puts back */
  private hud: HudHold;
  private host: WinHost;
  private scrimT = 0;
  private ignoreMenuUntil = 0;
  /** the shop or trophy wall up now was opened from this talk: Esc goes back to it */
  private from: NpcId | null = null;
  /** who owns the mouse, and what a click does */
  readonly hands: Hands;

  constructor(private g: Game) {
    const hud = g.hud, apply = hud.hidden.bind(hud);
    this.hud = new HudHold(apply, () => hud.layer.classList.contains('hide'));
    hud.hidden = (on: boolean): void => this.hud.set(on);
    this.layer = el('wx-layer');
    g.ui.appendChild(this.layer);
    this.scrim = el('scrim');
    this.scrim.dataset.t = 'scrim';
    this.scrim.style.display = 'none';
    this.layer.appendChild(this.scrim);
    bindTaps(this.scrim, () => {
      if (this.cur) { if (this.mode() === 'desktop') this.close(); return 'quiet'; }
      this.box.tapBox();
      return 'quiet';
    }, () => {});
    // A thumb dragged over a scene the world played is a thumb steering, not a tap: it takes the stick where it
    // went down, the scene lets go once its beat has played, and the hero walks on under the same touch.
    let drag: { id: number; x: number; y: number } | null = null;
    this.layer.addEventListener('pointerdown', (e) => { drag = e.pointerType === 'mouse' ? null : { id: e.pointerId, x: e.clientX, y: e.clientY }; });
    this.layer.addEventListener('pointermove', (e) => {
      // On a phone the close button is a reach away in the far top corner: a thumb put down on the foot of an open
      // window and pulled down off the screen puts the window away. (Not from a list that has scrolled: there a
      // pull down is a scroll.)
      if (drag && e.pointerId === drag.id && this.cur && this.mode() !== 'desktop' && drag.y > window.innerHeight - 120) {
        const dy = e.clientY - drag.y, dx = Math.abs(e.clientX - drag.x);
        const sc = (e.target as HTMLElement | null)?.closest?.('.scroll') as HTMLElement | null;
        if (dy > 34 && dx < dy && !(sc && sc.scrollTop > 0)) { drag = null; this.close(); return; }
      }
      if (!drag || e.pointerId !== drag.id || this.cur || !this.box.walksOut) return;
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 14) return;
      g.input.adoptStick(drag.id, drag.x, drag.y);
      drag = null;
    });
    for (const ev of ['pointerup', 'pointercancel'] as const) this.layer.addEventListener(ev, () => { drag = null; });

    this.host = {
      g,
      mode: () => this.mode(),
      close: () => this.close(),
      open: (id: WinId) => this.openAny(id),
      shop: (npc: string) => this.shop(npc as NpcId),
      sfx: (id) => g.sfx(id),
    };
    this.box = new Talk({
      g,
      busy: () => !!this.cur,
      changed: () => this.sync(),
      shop: (npc) => { this.shop(npc); if (this.cur) this.from = npc; },
      trophies: () => { this.trophies(); this.from = 'dunmow'; },
    });
    this.layer.appendChild(this.box.el);

    applySettings(g, loadSettings());
    g.quests.onScene((_id, d) => { if (d) this.scene(d); });
    // a dot on the menu-row button until that window is next opened
    const mark = (id: MenuId): void => { if (this.cur?.id !== id) g.hud.markMenu(id, true); };
    g.bus.on('questAvailable', () => mark('quests'));
    g.bus.on('itemGained', () => mark('bag'));
    g.bus.on('weaponUnlocked', () => mark('char'));
    g.bus.on('titleEarned', () => mark('char'));

    let rt = 0;
    const relayout = (): void => { clearTimeout(rt); rt = window.setTimeout(() => this.cur?.render(), 120); };
    window.addEventListener('resize', relayout);
    window.addEventListener('orientationchange', relayout);
    // Desktop: Esc while the mouse is captured only frees the mouse (the key
    // never reaches the page), so the player letting go of it opens the menu.
    // One Esc, one thing: Esc in the menu closes it and the mouse goes back.
    g.input.onLockLost = (byUser) => {
      if (byUser && !this.isOpen && this.mode() === 'desktop' && !g.sim.isDead()) {
        this.open('menu');
        this.ignoreMenuUntil = performance.now() + 400;
      }
    };
    g.input.uiKey = (e) => this.key(e);
    this.hands = new Hands(g, () => this.isOpen);
  }

  /** A key, before the game sees it. True when a window or the talk box used it. */
  private key(e: KeyboardEvent): boolean {
    if (e.code === 'Escape' && performance.now() < this.ignoreMenuUntil) return this.isOpen; // the same Esc that freed the mouse
    if (this.cur) {
      if (e.code !== 'Escape') return this.cur instanceof MenuWin ? this.cur.keyboard(e) : this.cur.key(e.code, e.repeat);
      if (!e.repeat) this.back();
      return true;
    }
    if (this.box.isOpen) return this.box.key(e);
    return false;
  }

  /** Esc in a window: its own step back first, then back to the talk it came from, else close. */
  private back(): void {
    if (!this.cur || this.cur.back()) return;
    const npc = this.from;
    if (!npc) { this.close(); return; }
    this.from = null;
    this.dropWindow();
    this.g.sfx('ui_close');
    this.box.resume(npc);
  }

  /** Any window or the talk box is up. */
  get isOpen(): boolean { return !!this.cur || this.box.isOpen; }

  /** Open a menu window; opening the one already up closes it. */
  open(id: MenuId): void {
    if (this.cur?.id === id) { this.close(); return; }
    this.openAny(id);
  }

  /** Open the map on a place someone named (the brazier in a sighting on the channel), with a ring round it. */
  showOnMap(x: number, z: number, name: string): void {
    if (this.box.isOpen) return;
    MapWin.spot = { x, z, name };
    this.show(new MapWin(this.host));
  }

  /** Close whatever is up (window and talk box). */
  close(): void {
    this.from = null;
    const w = this.cur;
    if (w) {
      this.cur = null;
      w.destroy();
      w.el.classList.remove('on');
      setTimeout(() => w.el.remove(), 230);
      this.g.sfx('ui_close');
    }
    if (this.box.isOpen) this.box.close();
    this.sync();
  }

  talk(npc: NpcId): void {
    if (this.cur) this.dropWindow();
    this.box.talk(npc);
  }

  shop(npc: NpcId): void {
    if (!SHOP_NPCS.includes(npc as ShopNpc)) { this.talk(npc); return; }
    this.show(new ShopWin(this.host, npc as ShopNpc));
  }

  bounty(): void { this.show(new BountyWin(this.host)); }
  trophies(): void { this.show(new TrophyWin(this.host)); }

  /** Play a scripted scene in the talk box (queued behind anything already playing). `ends`: the box closes after it. */
  scene(d: Dialogue, done?: () => void, ends = false): void { this.box.scene(d, done, ends); }

  update(real: number): void {
    const inp = this.g.input;
    if (inp.pressedRaw('menu')) {
      inp.eat('menu');
      if (performance.now() < this.ignoreMenuUntil || END_CARD.up) { /* the same Esc that freed the mouse; or the zone card is up */ }
      else if (this.cur) this.back();
      else if (this.box.isOpen) this.box.escape();
      else this.open('menu');
    }
    for (const k of HOTKEYS) {
      if (!inp.pressedRaw(k)) continue;
      inp.eat(k);
      if (!this.box.isOpen && !END_CARD.up) this.open(k);
    }
    this.box.update(real);
    this.cur?.update(real);
    this.hands.update(real);
  }

  // ------------------------------------------------------------ internals
  private mode(): Mode { return this.g.hud.mode; }

  private openAny(id: WinId): void {
    if (id === 'bag' || id === 'quests' || id === 'char') this.g.hud.markMenu(id, false);
    switch (id) {
      case 'bag': this.show(new BagWin(this.host)); break;
      case 'char': this.show(new CharWin(this.host)); break;
      case 'quests': this.show(new QuestWin(this.host)); break;
      case 'map': this.show(new MapWin(this.host)); break;
      case 'menu': this.show(new MenuWin(this.host)); break;
      case 'bounty': this.bounty(); break;
      case 'trophies': this.trophies(); break;
      case 'shop': break;
    }
  }

  private show(w: Win): void {
    // nothing opens over the zone-complete card: putting the card away first left a window whose close put back
    // the card's pause, and the game stayed paused with no HUD
    if (END_CARD.up) { w.destroy(); return; }
    this.from = null;
    const old = this.cur;
    this.cur = w;
    if (old) { old.destroy(); old.el.remove(); } else this.g.sfx('ui_open');
    if (this.box.isOpen) this.box.close();
    w.render();
    this.layer.appendChild(w.el);
    void w.el.offsetWidth;
    w.el.classList.add('on');
    this.sync();
    if (w instanceof MenuWin) w.focusStart();
  }

  /** Take the window down without the closing flourish (the talk box replaces it). */
  private dropWindow(): void {
    const w = this.cur;
    if (!w) return;
    this.cur = null;
    w.destroy();
    w.el.remove();
  }

  /** Block input, hide the HUD and pause for windows; restore it all when nothing is up. */
  private sync(): void {
    const g = this.g, any = this.isOpen;
    if (any && !this.saved) {
      this.saved = { paused: g.paused };
    }
    // the mouse is the window's while it is up (Hands gives it back to the camera when all is shut)
    if (any) g.input.unlockPointer();
    g.input.blocked = any;
    clearTimeout(this.scrimT);
    if (any) {
      this.hud.hold();
      g.paused = !!this.cur || this.saved!.paused;
      this.scrim.classList.toggle('wx-soft', !this.cur);
      if (this.scrim.style.display === 'none') { this.scrim.style.display = ''; void this.scrim.offsetWidth; }
      this.scrim.classList.add('on');
    } else {
      if (this.saved) { g.paused = this.saved.paused; this.saved = null; }
      this.hud.release();
      this.scrim.classList.remove('on');
      this.scrimT = window.setTimeout(() => { if (!this.isOpen) this.scrim.style.display = 'none'; }, 220);
    }
  }
}
