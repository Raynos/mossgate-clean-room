// The in-play HUD for all three layouts. Pure DOM; the layout is chosen by a
// class on #ui (portrait / landscape / desktop) and sized through the root
// font-size, so every number in hud.css is in design pixels / 10.
//
// It rests (docs/BORROW-R1.md borrow 3, docs/LOOK.md rule 10): what shows when is quiet.ts's
// rule; every toast, headline, loot line and tip goes through one notice lane (notice-logic.ts);
// each tip shows once (tips.ts). The top of the screen is laid out in flowing columns (.head), so
// the tracker, the boss bar, the course clock and the lane can never sit on top of one another;
// `check()` measures the live boxes and says if anything does.
import '@fontsource/alegreya/500.css';
import '@fontsource/alegreya/700.css';
import '@fontsource/alegreya/800.css';
import '@fontsource/alegreya/600-italic.css';
import '@fontsource/alegreya/700-italic.css';
import '@fontsource/alegreya/800-italic.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import './hud.css';
import * as THREE from 'three';
import { NPCS, WEAPONS, ZONES, type WeaponId, type ZoneId } from '../data/roster';
import type { Game } from '../game/game';
import type { Btn } from '../game/input';
import { WEAPON_DATA } from '../sim/data/weapons';
import { xpToNext } from '../sim/rules';
import { ICON, type IconId } from './icons';
import { MAP_PX, mapX, paintUnderMap, paintZoneMap } from './mapart';
import { NoticeQueue, type NoticeKind } from './notice-logic';
import { armsRest, inMiddle, overlaps, restCount, restShow, seatPick, type Box, type RestShow, type Seat } from './quiet';
import { mmPoint, rimMarks } from './minimap-proj';
import { POSTS, armLevels, type Post } from '../world/posts';
import { TIP_ORDER, tipStep, tipText, type TipId } from './tips';

export type HudMode = 'portrait' | 'landscape' | 'desktop';
export interface TagOpts { name?: string; sub?: string; hp?: number; cls?: string; marker?: 'yellow' | 'grey' | 'turnin' | 'active' | 'none'; con?: string;
  /** this tag keeps its name when names crowd (the foe you are on, the one about to strike) */
  keep?: boolean }
export interface Prompt { label: string; sub?: string; icon?: IconId }
export interface MapDot { x: number; z: number; kind: 'fire' | 'unlit' | 'npc' | 'quest' | 'turnin' | 'enemy' | 'elite' | 'poi' | 'chest' | 'traveller' }

const el = (cls: string, html = '', tag = 'div'): HTMLElement => { const e = document.createElement(tag); e.className = cls; if (html) e.innerHTML = html; return e; };
const KEYS: Partial<Record<Btn, string>> = { attack: 'LMB', heavy: 'RMB', skill: 'Q', swap: 'R', jump: 'Spc', dodge: 'Shft', mount: 'F', use1: '1', use2: '2' };
const _v = new THREE.Vector3();
/** a foe this close and after the hero is a fight */
const FIGHT_R = 28;
/** A foe this near brings a desktop's row of hands up; it rests ARM_SECS after the last reason to show. */
const CALM_R = 24, ARM_SECS = 5;
const ACT_KEYS: Btn[] = ['attack', 'heavy', 'skill', 'swap', 'dodge', 'use1', 'use2'];
/** the desktop log keeps a line this long */
const LOG_SECS = 14;
type MenuId = 'bag' | 'quests' | 'map' | 'char' | 'menu';

interface Tag { e: HTMLElement; sig: string; hpEl: HTMLElement | null; used: boolean; dim?: boolean; slim?: boolean }
interface Dmg { e: HTMLElement; t: number; life: number; x: number; y: number; z: number; ox: number; rise: number; on: boolean }
interface Foe { uid: number; name: string; level: number; hp: number; maxHp: number; tier: string; aggro: boolean; state: string; x: number; y: number; z: number }

const con = (dl: number): string => (dl >= 4 ? 'red' : dl >= 2 ? 'orange' : dl >= -1 ? 'yellow' : dl >= -4 ? 'green' : 'grey');

export class Hud {
  mode: HudMode = 'portrait';
  readonly layer: HTMLElement;
  /** called when a menu button is pressed */
  onMenu: (id: MenuId) => void = () => {};
  /** the chat button (life/life.ts opens the zone channel) and its panel, for the check */
  onChat: () => void = () => {};
  chatEl: HTMLElement | null = null;
  /** the foe the hero is on, for the minimap: ringed there with its level beside it */
  private dmgSeq = 0; private dmgAt = -1e9;
  private mmFocus: { x: number; z: number; level: number } | null = null;
  /** extra dots for the minimap, refilled by the game each frame it wants */
  dots: MapDot[] = [];
  /** where the tracked quest wants the player to go */
  waypoint: { x: number; y: number; z: number; label: string } | null = null;
  readonly mapArt: HTMLCanvasElement;
  private readonly refreshMapArt: () => void;
  /** the chart of the land under the hills */
  readonly mapArtUnder: HTMLCanvasElement;
  /** quick-slot item ids and counts, set by the game */
  quick: [{ icon: string; n: number } | null, { icon: string; n: number } | null] = [null, null];
  canMount = false;
  /** the one notice lane: every toast, headline, loot line and tip */
  readonly lane = new NoticeQueue();
  /** what the rest rule showed last frame (for looks and tests) */
  rest: RestShow | null = null;
  /** a foe is after the hero (with a moment's grace after) */
  fighting = false;

  // kept by name for tools/media/adapter.js (hideClutter empties these; an emptied lane is a cleared lane)
  toasts!: HTMLElement; lootEl!: HTMLElement; bannerEl!: HTMLElement;
  banners: unknown[] = []; bannerT = 0;
  subEl!: HTMLElement; subT = 0;
  dmgs: Dmg[] = [];

  private b = {} as Record<string, HTMLElement>;
  private head!: HTMLElement; private topL!: HTMLElement; private topR!: HTMLElement; private stack!: HTMLElement; private row1!: HTMLElement;
  private plate!: HTMLElement; private hpFill!: HTMLElement; private hpGhost!: HTMLElement; private hpTxt!: HTMLElement; private xpBar!: HTMLElement; private xpFill!: HTMLElement; private lvl!: HTMLElement;
  private pips!: HTMLElement; private pipAcorn!: HTMLElement; private pipFlame!: HTMLElement;
  private stick!: HTMLElement; private knob!: HTMLElement; private hint!: HTMLElement;
  private mmEl!: HTMLElement; private mm!: HTMLCanvasElement; private mctx!: CanvasRenderingContext2D;
  private zoneEl!: HTMLElement; private trk!: HTMLElement;
  private menuRow!: HTMLElement; private glyph!: HTMLElement; private trayT = 0;
  private promptEl!: HTMLElement; private promptSig = ''; private promptLabel: string | null = null;
  /** whose prompt is up: their name stays full while the other names stand back */
  private promptSub: string | null = null;
  private logEl!: HTMLElement;
  private laneRev = -1; private feedRev = -1;
  private xh!: HTMLElement; private xhRing!: SVGCircleElement; private xhHit!: HTMLElement;
  private bossEl!: HTMLElement; private bossFill!: HTMLElement; private bossGhost!: HTMLElement; private bossSig = ''; private bossOn = false;
  private tf!: HTMLElement; private tfName!: HTMLElement; private tfLvl!: HTMLElement; private tfFill!: HTMLElement; private tfGhost!: HTMLElement; private tfTxt!: HTMLElement;
  private tfUid = -1; private tfSig = '';
  /** the foe the HUD is on (its target frame and minimap ring), or -1 */
  get focusUid(): number { return this.tfUid; }
  private vig!: HTMLElement; private fadeEl!: HTMLElement; private cineEl!: HTMLElement;
  private courseEl!: HTMLElement; private courseOn = false; private countEl!: HTMLElement;
  private armT = 0;
  private tagsEl!: HTMLElement; private tags: Tag[] = []; private tagN = 0;
  private waysEl!: HTMLElement; private waysAt: Post | null = null; private waysArrows: HTMLElement[] = [];
  /** this frame's tags as (x, foot y, half width, height), so a later one steps up over an earlier one it would print on */
  private placed: number[] = [];
  private way!: HTMLElement; private wayTxt!: HTMLElement;
  private cache = { hp: -1, max: -1, xp: -1, lvl: -1, acorns: -1, weapon: '', swap: '?', flame: -1, zone: '', q0: '?', q1: '?', trk: '?', line: '?', seat: '?' as Seat | '?', calm: false };
  private trkT = 0; private mmT = 0; private w = 1; private h = 1;
  private lastHp = -1;
  // the rest rule's clocks
  private sinceHp = Infinity; private sinceXp = Infinity; private sinceAcorns = Infinity; private sinceQuest = Infinity; private sinceZone = 0;
  private fightGrace = 0;
  /** elites and bosses whose names have been said this session */
  private introduced = new Set<string>();
  // tips
  private tipSince = 0; private walked = 0; private looked = false; private dodged = false; private lastPos = new THREE.Vector3(NaN, 0, 0);
  private tipsDone = new Set<TipId>();
  private hiddenOn = false;

  constructor(private g: Game) {
    const ui = g.ui;
    this.layer = el('hud');
    ui.appendChild(this.layer);
    const map = paintZoneMap(g.world.H, g.world.maps);
    this.mapArt = map.canvas;
    this.refreshMapArt = map.refresh;
    this.mapArtUnder = paintUnderMap(g.world.H, g.world.caves);
    for (const f of g.sim.state.flags) if (f.startsWith('tip:')) this.tipsDone.add(f.slice(4) as TipId);
    this.build();
    this.layout();
    window.addEventListener('resize', () => this.layout());
    window.addEventListener('orientationchange', () => setTimeout(() => this.layout(), 60));
    // a tap anywhere else puts the menu tray away
    window.addEventListener('pointerdown', (e) => { if (this.trayT > 0 && !(e.target as HTMLElement).closest?.('.menurow, .mglyph')) this.tray(false); }, true);
    this.wire();
  }

  // ------------------------------------------------------------ layout
  layout(): void {
    const w = window.innerWidth, h = window.innerHeight;
    this.w = w; this.h = h;
    const forced = new URLSearchParams(location.search).get('hud') as HudMode | null;
    const coarse = matchMedia('(pointer: coarse)').matches || this.g.input.touch;
    this.mode = forced ?? (coarse || Math.min(w, h) < 520 ? (w > h ? 'landscape' : 'portrait') : 'desktop');
    const ui = this.g.ui;
    ui.classList.remove('portrait', 'landscape', 'desktop');
    ui.classList.add(this.mode);
    // (index.html sets the same scale before the first paint: keep the two in step)
    const k = this.mode === 'portrait' ? w / 402 : this.mode === 'landscape' ? h / 402 : Math.min(h / 900, w / 1440);
    const lim = this.mode === 'desktop' ? [0.72, 1.5] : this.mode === 'portrait' ? [0.8, 1.6] : [0.82, 1.5];
    document.documentElement.style.fontSize = `${Math.max(lim[0], Math.min(lim[1], k)) * 10}px`;
    const s = Math.round((this.mode === 'desktop' ? 200 : 96) * Math.min(2, devicePixelRatio));
    if (this.mm.width !== s) { this.mm.width = this.mm.height = s; }
    // the head's columns: what sits where in each layout (a move of the same nodes, never a copy)
    const L = this.layer, mode = this.mode;
    // a phone on its side is short: its course clock stands under the menu, not in the stack
    for (const e of this.stack.querySelectorAll(':scope > .hk-chip, :scope > .hk-hint')) this.g.ui.appendChild(e);
    this.stack.replaceChildren(this.tf, this.bossEl, ...(mode === 'landscape' ? [] : [this.courseEl]), this.toasts, this.lootEl);
    if (mode === 'portrait') {
      this.row1.replaceChildren(this.glyph, this.plate);
      this.topL.replaceChildren(this.row1, this.pips, this.trk, this.stack);
      this.topR.replaceChildren(this.mmEl, this.zoneEl);
      this.head.replaceChildren(this.topL, this.topR);
    } else if (mode === 'landscape') {
      const side = el('mmside'); side.append(this.zoneEl, this.pips);
      this.row1.replaceChildren(this.mmEl, side);
      this.topL.replaceChildren(this.row1, this.trk);
      this.topR.replaceChildren(this.glyph, this.courseEl);
      this.head.replaceChildren(this.topL, this.stack, this.topR);
      L.appendChild(this.plate);
    } else {
      this.topL.replaceChildren(this.glyph, this.pips);
      this.topR.replaceChildren(this.mmEl, this.zoneEl, this.trk);
      this.head.replaceChildren(this.topL, this.stack, this.topR);
      L.appendChild(this.plate);
    }
    // the menu is one glyph on every screen, and its tray hangs from it: a desktop's keys (B, J, M, C, Enter,
    // Esc) are named in the tray and work whether it is open or not (BORROW-R1 borrow 3: a HUD that rests)
    this.menuRow.classList.remove('open'); this.glyph.classList.remove('down'); this.trayT = 0;
    this.menuRow.classList.add('tray'); L.appendChild(this.menuRow);
    if (mode !== 'desktop') this.layer.classList.remove('calm');
    this.cache.trk = '?'; this.cache.weapon = ''; this.cache.seat = '?';
  }

  private btn(name: Btn | 'fire2', icon: string, cls = '', bind: Btn = name as Btn, aim = false): HTMLElement {
    const e = el(`ab b-${name} ${cls}`, icon + `<span class="key">${KEYS[bind] ?? ''}</span>`);
    this.layer.appendChild(e);
    this.g.input.bind(e, bind, { aim });
    this.b[name] = e;
    return e;
  }

  private build(): void {
    const L = this.layer, g = this.g;
    L.appendChild((this.tagsEl = el('tags')));
    this.tagsEl.appendChild((this.waysEl = el('waysign', '<div></div>')));
    L.appendChild((this.vig = el('vig')));
    // crosshair
    this.xh = el('xh', `<svg viewBox="0 0 70 70"><circle cx="35" cy="35" r="27" stroke-dasharray="170" stroke-dashoffset="170"/></svg><i class="tick t1"></i><i class="tick t2"></i><i class="tick t3"></i><i class="tick t4"></i><i class="dot"></i><i class="hit"></i>`);
    L.appendChild(this.xh);
    this.xhRing = this.xh.querySelector('circle')!; this.xhHit = this.xh.querySelector('.hit')!;
    L.appendChild((this.way = el('way', `<i>${ICON.arrow}</i><span></span>`)));
    this.wayTxt = this.way.querySelector('span')!;

    // the head: flowing columns along the top
    L.appendChild((this.head = el('head')));
    this.topL = el('top-l'); this.topR = el('top-r'); this.stack = el('stack'); this.row1 = el('row1');
    // player plate
    this.plate = el('plate', `<div class="lvl">1</div><div class="bars"><div class="bar hp"><i class="ghost"></i><i class="fill"></i><span class="sh"></span></div><div class="bar xp"><i class="fill"></i></div></div>`);
    this.lvl = this.plate.querySelector('.lvl')!; this.hpGhost = this.plate.querySelector('.hp .ghost')!; this.hpFill = this.plate.querySelector('.hp .fill')!; this.hpTxt = this.plate.querySelector('.hp span')!;
    this.xpBar = this.plate.querySelector('.xp')!; this.xpFill = this.plate.querySelector('.xp .fill')!;
    this.pips = el('pips', `<div class="pip acorn sh">${ICON.acorn}<b>0</b></div><div class="pip flame sh">${ICON.flame}<b>0</b></div>`);
    this.pipAcorn = this.pips.querySelector('.acorn')!; this.pipFlame = this.pips.querySelector('.flame')!;
    // minimap
    this.mmEl = el('mm', `<canvas></canvas>`);
    this.mm = this.mmEl.querySelector('canvas')!; this.mctx = this.mm.getContext('2d')!;
    this.mmEl.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.onMenu('map'); });
    this.zoneEl = el('zone sh');
    this.trk = el('trk sh');
    this.trk.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.onMenu('quests'); });
    // the menu: a row of keys on a desktop; on a phone one glyph that opens the same row as a tray
    this.menuRow = el('menurow');
    for (const [id, ic, key, nm] of [['bag', ICON.bag, 'B', 'Pack'], ['quests', ICON.quest, 'J', 'Journal'], ['map', ICON.map, 'M', 'Map'], ['char', ICON.char, 'C', 'Hero'], ['menu', ICON.menu, 'Esc', 'Menu']] as const) {
      const e = el('ab sq', ic + `<i class="dot"></i><span class="key">${key}</span><span class="nm">${nm}</span>`);
      e.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); ev.preventDefault(); g.sfx('ui_tap'); this.tray(false); this.onMenu(id); });
      this.menuRow.appendChild(e); this.b['m_' + id] = e;
      if (id === 'char') {
        // the zone channel: unread lines counted on it (and the phone's glyph lit while any wait)
        const c = el('ab sq b-chat', ICON.talk + `<i class="dot"></i><b class="n"></b><span class="key">Enter</span><span class="nm">Chat</span>`);
        c.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); ev.preventDefault(); g.sfx('ui_tap'); this.tray(false); this.onChat(); });
        this.menuRow.appendChild(c); this.b.m_chat = c;
      }
    }
    this.glyph = el('ab sq mglyph', ICON.book + '<i class="dot"></i>');
    this.glyph.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); ev.preventDefault(); g.sfx('ui_tap'); this.tray(this.trayT <= 0); });
    // (a mouse opens it by resting on it, and it stays while the mouse is on the tray)
    this.glyph.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse' && this.trayT <= 0) this.tray(true); });
    this.menuRow.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse' && this.trayT > 0) this.trayT = 3; });
    // the top-centre stack: the target, a boss, a course clock, the one lane, its quiet feed
    this.tf = el('tframe sh', `<div class="tf-top"><b class="tf-lvl"></b><span class="tf-name"></span></div><div class="bar"><i class="ghost"></i><i class="fill"></i><span></span></div>`);
    this.tfName = this.tf.querySelector('.tf-name')!; this.tfLvl = this.tf.querySelector('.tf-lvl')!; this.tfFill = this.tf.querySelector('.fill')!; this.tfGhost = this.tf.querySelector('.ghost')!; this.tfTxt = this.tf.querySelector('.bar span')!;
    this.bossEl = el('boss sh', `<small></small><b></b><div class="bar"><i class="ghost"></i><i class="fill"></i></div>`);
    this.bossFill = this.bossEl.querySelector('.fill')!; this.bossGhost = this.bossEl.querySelector('.ghost')!;
    this.courseEl = el('course sh', `<small></small><b></b><em></em>`);
    this.toasts = this.bannerEl = el('lane');
    this.lootEl = el('feed');
    this.stack.append(this.tf, this.bossEl, this.courseEl, this.toasts, this.lootEl);

    // action buttons: fixed slots; on a phone the mount and the two quick slots share one seat
    L.appendChild(el('barback'));
    L.appendChild((this.hint = el('stickhint')));
    this.btn('attack', ICON.staff, 'big', 'attack', true);
    this.btn('heavy', ICON.heavy);
    this.btn('jump', ICON.jump);
    this.btn('dodge', ICON.dodge);
    this.btn('skill', ICON.skill).insertAdjacentHTML('beforeend', '<b class="cdn"></b>');
    this.btn('swap', ICON.swap);
    this.btn('mount', ICON.boar, 'off seat');
    this.btn('use1', ICON.food, 'sq seat').insertAdjacentHTML('beforeend', '<b class="n"></b>');
    this.btn('use2', ICON.glide, 'sq seat').insertAdjacentHTML('beforeend', '<b class="n"></b>');
    this.btn('fire2', ICON.fire_btn, 'off', 'attack', true);
    // interact prompt
    this.promptEl = el('prompt off', `<i>${ICON.interact}</i><span class="key">E</span><div><b></b><small></small></div>`);
    L.appendChild(this.promptEl);
    g.input.bind(this.promptEl, 'interact');
    // the desktop log: recent real events, each for a while, never a standing tutorial
    L.appendChild((this.logEl = el('log sh')));
    // sticks live outside the fading layer so they never lag
    g.ui.appendChild((this.stick = el('stick')));
    g.ui.appendChild((this.knob = el('knob')));
    // overlays above the HUD
    g.ui.appendChild((this.cineEl = el('cine', '<i></i><i></i>')));
    g.ui.appendChild((this.subEl = el('sub')));
    g.ui.appendChild((this.countEl = el('count')));
    g.ui.appendChild((this.fadeEl = el('fade')));
    for (let i = 0; i < 26; i++) { const e = el('dmg'); this.tagsEl.appendChild(e); this.dmgs.push({ e, t: 0, life: 1, x: 0, y: 0, z: 0, ox: 0, rise: 1, on: false }); }
  }

  private wire(): void {
    const bus = this.g.bus, g = this.g;
    // places and zones announce themselves with a headline, not a toast as well
    bus.on('toast', (e) => { if (e.kind !== 'zone' && !e.text.startsWith('Discovered: ')) this.toast(e.text, e.kind ?? 'info'); });
    bus.on('itemGained', (e) => this.loot(`<b>+${e.count}</b> ${e.name}`, ICON.bag));
    bus.on('acornsChanged', (e) => { this.sinceAcorns = 0; if (e.delta > 0) this.loot(`<b>+${e.delta}</b> brass acorn${e.delta === 1 ? '' : 's'}`, ICON.acorn); });
    bus.on('xpGained', (e) => { this.sinceXp = 0; const p = g.player.pos; this.number(p.x, p.y + 2.1, p.z, `+${e.amount} xp`, 'xp', 1.4); this.log(`<b>+${e.amount}</b> experience`); });
    bus.on('levelUp', (e) => { this.sinceXp = 0; this.banner('Level up', `Level ${e.level}`, 'You feel the morning in your bones.', true); g.audio.stinger('level_up'); });
    bus.on('zoneEntered', (e) => {
      this.sinceZone = 0;
      const z = ZONES[e.zone as ZoneId];
      if (e.first) this.banner(z.band ? (z.band[0] === z.band[1] ? `Level ${z.band[0]}` : `Levels ${z.band[0]}–${z.band[1]}`) : 'A safe place', z.name, '', false);
      else this.log(z.name, 'zone');
    });
    bus.on('weaponUnlocked', (e) => this.banner('New weapon', WEAPONS[e.weapon].name, WEAPON_DATA[e.weapon].skill.blurb, true));
    bus.on('titleEarned', (e) => this.toast(`New title: “${e.title}”`, 'good'));
    for (const ev of ['questAccepted', 'questProgress', 'questStepDone', 'questCompleted'] as const) bus.on(ev, () => { this.sinceQuest = 0; });
  }

  // ------------------------------------------------------------ messages
  /** A line in the notice lane (and the desktop log). Chapter cards and quest ends become headlines. */
  toast(text: string, kind = 'info'): void {
    let m: RegExpMatchArray | null;
    if ((m = text.match(/^Chapter complete: (.+)$/))) { this.banner('Chapter complete', m[1], '', true); return; }
    if ((m = text.match(/^New chapter: (.+?)\. See (.+?)\.?$/))) { this.banner('A new chapter', m[1], `See ${m[2]}`, false); return; }
    if ((m = text.match(/^Quest complete: (.+)$/))) { this.banner('Quest complete', m[1], '', true); return; }
    // a hint a system raises is a tip: once for the save
    if (/^Jump, then (tap|press) jump again in the air to drift$/.test(text)) { this.tipNow('glide'); return; }
    this.log(text, kind);
    this.lane.toast(text, (kind as NoticeKind) ?? 'info');
  }
  loot(html: string, _icon?: string): void {
    this.log(html);
    this.lane.toast(html, 'loot');
  }
  log(html: string, kind = ''): void {
    if (this.mode !== 'desktop') return;
    const last = this.logEl.lastElementChild as HTMLElement | null;
    if (last && last.dataset.h === html) { const n = (Number(last.dataset.n) || 1) + 1; last.dataset.n = String(n); last.innerHTML = `${html} <small>×${n}</small>`; last.dataset.t = String(performance.now()); return; }
    const e = el(kind, html); e.dataset.h = html; e.dataset.t = String(performance.now());
    this.logEl.appendChild(e);
    while (this.logEl.childElementCount > 7) this.logEl.firstElementChild!.remove();
  }
  /** A big moment: small caps line, big italic line, optional third line. It takes its turn in the lane. */
  banner(small: string, big: string, em = '', gold = false): void {
    this.log(`<b>${big}</b>${small ? ` · ${small}` : ''}`, 'quest');
    this.lane.head(small, big, em, { gold });
  }
  /** Drop every notice shown and waiting (a clean frame). */
  clearNotices(): void { this.lane.clear(); this.laneRev = -1; this.feedRev = -1; }
  /** A line of speech or narration low on the screen. */
  subtitle(who: string, text: string, seconds = 4): void { this.subEl.innerHTML = (who ? `<b>${who}</b>` : '') + text; this.subEl.classList.add('show'); this.subT = seconds; }
  countdown(text: string): void { this.countEl.textContent = text; this.countEl.classList.remove('go'); void this.countEl.offsetWidth; this.countEl.classList.add('go'); }
  fade(on: boolean): void { this.fadeEl.classList.toggle('on', on); }
  cine(on: boolean): void { this.cineEl.classList.toggle('on', on); this.hidden(on); }
  hidden(on: boolean): void { this.hiddenOn = on; this.layer.classList.toggle('hide', on); }
  hitMarker(kill: boolean): void { const h = this.xhHit; h.classList.remove('go'); h.classList.toggle('kill', kill); void h.offsetWidth; h.classList.add('go'); }
  hurtFlash(): void { this.vig.classList.add('hit'); requestAnimationFrame(() => requestAnimationFrame(() => this.vig.classList.remove('hit'))); }
  /** The course clock. Pass null to hide. */
  course(c: { name: string; time: string; note: string } | null): void {
    this.courseOn = !!c;
    this.courseEl.classList.toggle('on', !!c);
    if (c) { const k = this.courseEl.children; k[0].textContent = c.name; k[1].textContent = c.time; k[2].textContent = c.note; }
  }
  boss(b: { name: string; sub: string; frac: number } | null): void {
    this.bossOn = !!b;
    this.bossEl.classList.toggle('on', !!b);
    if (!b) { this.bossSig = ''; return; }
    if (this.bossSig !== b.name) {
      this.bossSig = b.name; this.bossEl.children[0].textContent = b.sub; this.bossEl.children[1].textContent = b.name;
      // the elite's intro: its name and title said once in the lane, as the fight's own headline
      if (!this.introduced.has(b.name)) { this.introduced.add(b.name); this.lane.head(b.sub || 'A foe of note', b.name, '', { fight: true, secs: 2.4 }); }
    }
    const s = `scaleX(${Math.max(0, b.frac).toFixed(3)})`;
    this.bossFill.style.transform = s; this.bossGhost.style.transform = s;
  }
  setPrompt(p: Prompt | null): void {
    this.promptLabel = p ? p.label : null;
    this.promptSub = p?.sub ?? null;
    const sig = p ? p.label + '|' + (p.sub ?? '') + '|' + (p.icon ?? '') : '';
    if (sig === this.promptSig) return;
    this.promptSig = sig;
    this.promptEl.classList.toggle('off', !p);
    if (p) {
      this.promptEl.querySelector('b')!.textContent = p.label;
      this.promptEl.querySelector('small')!.textContent = p.sub ?? '';
      this.promptEl.querySelector('i')!.innerHTML = ICON[p.icon ?? 'interact'];
    }
  }
  markMenu(id: string, on: boolean): void {
    this.b['m_' + id]?.classList.toggle('new', on);
    this.glyph.classList.toggle('new', !!this.menuRow.querySelector('.new'));
  }
  /** Unread lines on the zone channel. */
  chatBadge(n: number): void {
    const c = this.b.m_chat;
    if (!c) return;
    c.querySelector('.n')!.textContent = n > 0 ? String(Math.min(n, 9)) + (n > 9 ? '+' : '') : '';
    this.markMenu('chat', n > 0);
  }
  private tray(open: boolean): void {
    this.trayT = open ? 6 : 0;
    this.menuRow.classList.toggle('open', open);
    this.glyph.classList.toggle('down', open);
  }

  // ------------------------------------------------------------ world-space
  /** Float a number at a place in the world. */
  number(x: number, y: number, z: number, text: string, cls = '', life = 0.9): void {
    let d = this.dmgs.find((q) => !q.on);
    if (!d) { d = this.dmgs[0]; for (const q of this.dmgs) if (q.t / q.life > d.t / d.life) d = q; }
    d.on = true; d.t = 0; d.life = life; d.x = x; d.y = y; d.z = z; d.rise = cls === 'xp' ? 0.5 : 1;
    // blows that land together fan out sideways in the order they landed (middle, right, left, further right...),
    // so a crowd's numbers are read one by one and none prints on the staff hand
    const now = performance.now();
    this.dmgSeq = now - this.dmgAt < 380 ? this.dmgSeq + 1 : 0;
    this.dmgAt = now;
    const q = this.dmgSeq;
    d.ox = (q === 0 ? 0 : (q % 2 ? 1 : -1) * Math.ceil(q / 2) * 44) + (Math.random() - 0.5) * 8;
    d.e.className = 'dmg ' + cls; d.e.textContent = text; d.e.style.display = 'block';
  }
  private project(x: number, y: number, z: number): boolean {
    _v.set(x, y, z).project(this.g.engine.camera);
    if (_v.z > 1 || _v.z < -1) return false;
    _v.x = (_v.x * 0.5 + 0.5) * this.w; _v.y = (-_v.y * 0.5 + 0.5) * this.h;
    return true;
  }
  /** Call once per visible thing per frame: a name, a health bar, a quest mark. */
  tag(x: number, y: number, z: number, o: TagOpts): void {
    if (!this.project(x, y, z) || _v.x < -80 || _v.x > this.w + 80 || _v.y < -40 || _v.y > this.h + 60) return;
    let t = this.tags[this.tagN];
    if (!t) { t = { e: el('tag', '<div></div>'), sig: '', hpEl: null, used: false }; this.tagsEl.appendChild(t.e); this.tags.push(t); }
    this.tagN++;
    const sig = `${o.name}|${o.sub}|${o.cls}|${o.marker}|${o.con}|${o.hp === undefined}`;
    if (sig !== t.sig) {
      t.sig = sig;
      const mk = o.marker && o.marker !== 'none' ? `<i class="mk ${o.marker}">${o.marker === 'turnin' || o.marker === 'active' ? ICON.query : ICON.bang}</i>` : '';
      t.e.className = 'tag ' + (o.cls ?? '');
      t.e.firstElementChild!.innerHTML = mk + (o.name ? `<span class="nm ${o.con ? 'c-' + o.con : ''}">${o.name}</span>` : '') + (o.sub ? `<span class="rl">${o.sub}</span>` : '') + (o.hp !== undefined ? '<span class="hp"><i></i></span>' : '');
      t.hpEl = t.e.querySelector('.hp i');
    }
    if (t.hpEl && o.hp !== undefined) t.hpEl.style.transform = `scaleX(${Math.max(0, o.hp).toFixed(3)})`;
    // two names never print on one another: the later one stands on the earlier one's head
    const rem = parseFloat(document.documentElement.style.fontSize) || 10, pl = this.placed;
    const hw = Math.max(o.hp !== undefined ? 3.6 : 0, (o.name?.length ?? 0) * 0.36, (o.sub?.length ?? 0) * 0.27, o.marker && o.marker !== 'none' ? 1.5 : 0) * rem;
    const th = ((o.name ? 1.65 : 0) + (o.sub ? 1.25 : 0) + (o.hp !== undefined ? 1 : 0) + (o.marker && o.marker !== 'none' ? 3 : 0)) * rem;
    const y0 = _v.y;
    const stand = (w: number, h: number): boolean => {
      let bumped = false;
      _v.y = y0;
      for (let pass = 0; pass < 3; pass++) {
        let moved = false;
        for (let i = 0; i < pl.length; i += 4) {
          if (Math.abs(_v.x - pl[i]) < w + pl[i + 2] && _v.y > pl[i + 1] - pl[i + 3] && _v.y - h < pl[i + 1]) { _v.y = pl[i + 1] - pl[i + 3] - 2; moved = true; bumped = true; }
        }
        if (!moved) break;
      }
      return bumped;
    };
    let w = hw, h = th;
    const crowded = stand(w, h), dim = !!this.promptSub && !!o.name && o.hp === undefined && o.name !== this.promptSub;
    // On a phone a crowd's names are not all printed. A foe whose name would have to climb onto another's shrinks
    // to its health bar, unless it is the one you are on or the one about to strike; and while a prompt names
    // someone, a bystander's name that would crowd another is not shown at all.
    const small = this.mode !== 'desktop';
    const slim = small && crowded && o.hp !== undefined && !!o.name && !o.keep && !(o.cls ?? '').includes('strike');
    if (slim) { w = 3.6 * rem; h = rem; stand(w, h); }
    if (small && crowded && dim) { t.e.style.display = 'none'; t.used = true; return; }
    if (slim !== !!t.slim) { t.slim = slim; t.e.classList.toggle('slim', slim); }
    pl.push(_v.x, _v.y, w, h);
    t.e.style.display = 'block';
    t.e.style.transform = `translate(${_v.x.toFixed(1)}px,${_v.y.toFixed(1)}px)`;
    if (dim !== !!t.dim) { t.dim = dim; t.e.style.opacity = dim ? '0.45' : ''; }
    t.used = true;
  }

  // ------------------------------------------------------------ frame
  update(real: number): void {
    const g = this.g, p = g.player, sim = g.sim, inp = g.input, c = this.cache;
    // sticks
    const st = inp.stick;
    this.stick.classList.toggle('on', st.on); this.knob.classList.toggle('on', st.on);
    if (st.on) { this.stick.style.transform = `translate(${st.cx}px,${st.cy}px)`; this.knob.style.transform = `translate(${st.x}px,${st.y}px)`; }

    // the moment: a fight, and the clocks the rest rule reads
    const foes = this.foesNear();
    const fightNow = foes.some((f) => f.aggro && f.state !== 'dead' && f.d < FIGHT_R) || this.bossOn;
    this.fightGrace = fightNow ? 2 : Math.max(0, this.fightGrace - real);
    const wasFight = this.fighting;
    this.fighting = fightNow || this.fightGrace > 0;
    if (wasFight && !this.fighting) this.sinceHp = 0;
    this.sinceHp += real; this.sinceXp += real; this.sinceAcorns += real; this.sinceQuest += real; this.sinceZone += real;

    // bars
    const hp = Math.ceil(sim.state.hp), lv = sim.level();
    if (hp !== c.hp || lv !== c.lvl) {
      const max = Math.round(sim.stats().maxHp);
      if (this.lastHp >= 0 && hp < this.lastHp) this.hurtFlash();
      if (this.lastHp >= 0) this.sinceHp = 0;
      this.lastHp = hp; c.hp = hp; c.max = max; c.lvl = lv;
      const s = `scaleX(${Math.min(1, hp / max).toFixed(3)})`;
      this.hpFill.style.transform = s; this.hpGhost.style.transform = s;
      this.hpTxt.textContent = `${hp} / ${max}`; this.lvl.textContent = String(lv);
      this.vig.classList.toggle('low', hp > 0 && hp / max < 0.28);
    }
    const xp = Math.round(sim.xpFraction() * 200);
    if (xp !== c.xp) { c.xp = xp; this.xpFill.style.transform = `scaleX(${xp / 200})`; }
    if (sim.state.acorns !== c.acorns) { c.acorns = sim.state.acorns; this.pipAcorn.lastElementChild!.textContent = String(c.acorns); }
    const fl = Math.ceil(p.flame);
    if (fl !== c.flame) { c.flame = fl; this.pipFlame.lastElementChild!.textContent = `${fl}s`; this.b.attack.classList.toggle('lit', fl > 0); }

    // what rests and what shows
    const show = restShow({ fight: this.fighting, hp, hpMax: c.max, sinceHp: this.sinceHp, sinceXp: this.sinceXp, sinceAcorns: this.sinceAcorns, sinceQuest: this.sinceQuest, sinceZone: this.sinceZone, flame: p.flame, desktop: this.mode === 'desktop' });
    this.rest = show;
    this.plate.classList.toggle('on', show.plate);
    this.xpBar.classList.toggle('on', show.xp);
    this.pipAcorn.classList.toggle('on', show.acorns);
    this.pipFlame.classList.toggle('on', show.flame);
    this.zoneEl.classList.toggle('on', show.zone);
    // On a desktop the hands' buttons rest too: they are keys, so the row of them is a reminder, and it comes up
    // when there is something to use it on (a fight, a foe in sight, a course, a drawn sling), for a few seconds
    // after any of its keys is pressed, and the food slot alone while the hero is hurt.
    if (this.mode === 'desktop') {
      const near = foes.some((f) => f.state !== 'dead' && f.d < CALM_R);
      const acting = ACT_KEYS.some((k) => inp.pressedRaw(k));
      this.armT = this.fighting || near || this.bossOn || this.courseOn || p.drawn === 'ranged' || acting ? ARM_SECS : Math.max(0, this.armT - real);
      const calm = armsRest({ armed: this.armT });
      if (calm !== c.calm) { c.calm = calm; this.layer.classList.toggle('calm', calm); }
      this.b.use1.classList.toggle('need', hp < c.max * 0.6 && (this.quick[0]?.n ?? 0) > 0);
    }
    // a boss's bar or a course clock takes the tracker's place on a phone held upright
    this.trk.classList.toggle('away', this.mode === 'portrait' && (this.bossOn || this.courseOn));

    // buttons
    const fp = p.drawn === 'ranged';
    const w = p.weapon;
    if (w !== c.weapon) { c.weapon = w; this.setIcon(this.b.attack, fp && this.mode !== 'desktop' ? ICON.fire_btn : ICON[w as WeaponId]); this.b.fire2.classList.toggle('off', !fp); }
    const other = fp ? p.melee : p.ranged ?? '';
    if (other !== c.swap) { c.swap = other; this.b.swap.classList.toggle('off', !p.ranged); if (other) this.setIcon(this.b.swap, ICON[other as WeaponId]); }
    const cd = p.skillCd[w] ?? 0;
    this.b.skill.style.setProperty('--cd', String(cd > 0 ? cd / WEAPON_DATA[w].skill.cooldown : 0));
    (this.b.skill.querySelector('.cdn') as HTMLElement).textContent = cd > 0 ? String(Math.ceil(cd)) : '';
    for (let i = 0; i < 2; i++) {
      const q = this.quick[i], key = i ? 'q1' : 'q0', sig = q ? q.icon + q.n : '';
      if (sig !== c[key]) { c[key] = sig; const b = this.b[i ? 'use2' : 'use1']; b.classList.toggle('dim', !q || q.n <= 0); if (q) this.setIcon(b, q.icon); b.querySelector('.n')!.textContent = q && q.n > 0 ? String(q.n) : ''; }
    }
    if (this.mode === 'desktop') {
      this.b.mount.classList.toggle('off', !this.canMount);
      this.b.use1.classList.remove('off'); this.b.use2.classList.remove('off');
      c.seat = '?';
    } else {
      // one seat, three things it can hold; the slot never moves
      const seat = seatPick({ canMount: this.canMount, hp, hpMax: c.max, food: this.quick[0]?.n ?? 0, seeds: this.quick[1]?.n ?? 0, airborne: !p.grounded && !g.travel?.gliding });
      if (seat !== c.seat) {
        c.seat = seat;
        this.b.mount.classList.toggle('off', seat !== 'mount');
        this.b.use1.classList.toggle('off', seat !== 'food');
        this.b.use2.classList.toggle('off', seat !== 'seed');
      }
    }

    // crosshair
    const xon = g.cam.fp > 0.6;
    this.xh.classList.toggle('on', xon);
    if (xon) {
      this.xhRing.style.strokeDashoffset = String(170 - p.charge * 170);
      const sp = Math.hypot(p.vel.x, p.vel.z);
      this.xh.style.setProperty('--gap', `${(1.2 + sp * 0.12 - p.charge * 0.6).toFixed(2)}rem`);
      this.xh.classList.toggle('hot', g.foes.crosshairOnEnemy());
    }

    // the target, on a desktop
    this.drawTarget(foes);

    // the hands' "Click to return" and free-cursor pills (src/game/hands.ts) take a place in the stack's flow
    if (this.mode === 'desktop' && this.stack.childElementCount < 7) for (const e of g.ui.querySelectorAll(':scope > .hk-chip, :scope > .hk-hint')) this.stack.prepend(e);

    // the lane: one notice at a time
    const busy = !!g.windows?.isOpen || g.cam.inCine || this.hiddenOn;
    if (this.lane.cur && !this.toasts.firstChild && this.laneRev === this.lane.rev) this.clearNotices(); // emptied from outside: a clean frame
    this.lane.tick(real, { fight: this.fighting, busy });
    this.tips(real, busy, foes.length > 0);
    this.drawLane();
    if (this.subT > 0) { this.subT -= real; if (this.subT <= 0) this.subEl.classList.remove('show'); }
    if (this.trayT > 0) { this.trayT -= real; if (this.trayT <= 0) this.tray(false); }
    // the log lets go of old lines
    const now = performance.now();
    for (const e of [...this.logEl.children] as HTMLElement[]) if (now - Number(e.dataset.t) > LOG_SECS * 1000) e.remove();

    // zone line
    const zl = `${g.world.sky.daylight > 0.35 ? 'd' : 'n'}${g.zoneName}`;
    if (zl !== c.zone) { c.zone = zl; this.zoneEl.innerHTML = (zl[0] === 'd' ? ICON.sun : ICON.moon) + `<span>${g.zoneName}</span>`; }

    // quest tracker
    this.trkT -= real;
    if (this.trkT <= 0) { this.trkT = 0.35; this.drawTracker(show.tracker); }

    // numbers
    for (const d of this.dmgs) {
      if (!d.on) continue;
      d.t += real;
      const u = d.t / d.life;
      if (u >= 1 || !this.project(d.x, d.y + u * 0.9 * d.rise, d.z)) { d.on = false; d.e.style.display = 'none'; continue; }
      const pop = u < 0.12 ? 0.6 + (u / 0.12) * 0.7 : 1.3 - Math.min(1, (u - 0.12) / 0.2) * 0.3;
      d.e.style.transform = `translate(${(_v.x + d.ox * (0.7 + 0.5 * u)).toFixed(1)}px,${_v.y.toFixed(1)}px) translate(-50%,-50%) scale(${pop.toFixed(2)})`;
      d.e.style.opacity = u > 0.7 ? String(1 - (u - 0.7) / 0.3) : '1';
    }

    // waypoint
    this.drawWaypoint();
    this.waySign();
    // minimap at half rate
    if ((this.mmT += real) > 0.05) { this.mmT = 0; this.drawMinimap(); }

    // retire unused tags
    for (let i = this.tagN; i < this.tags.length; i++) if (this.tags[i].used) { this.tags[i].used = false; this.tags[i].e.style.display = 'none'; }
    this.tagN = 0;
    this.placed.length = 0;
  }

  /**
   * Standing at a fingerpost, its arms are read out on a plate over it: where each leads, the country that road
   * walks into and the levels that country asks for, each with an arrow that turns with the view to point along
   * its arm. (BORROW-R1 borrow 4: a fingerpost with levels at every fork.)
   */
  private waySign(): void {
    const g = this.g, p = g.player.pos, e = this.waysEl;
    let best: Post | null = null, bd = 8.5;
    if (!g.world.under && !this.fighting) for (const q of POSTS) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = q; } }
    // (a post behind the lens still reads: its plate waits in the middle of the view, over the hero)
    if (best && !this.project(best.x, g.world.H.h(best.x, best.z) + (best.arms.length > 3 ? 3.5 : 3.1), best.z)) _v.set(this.w / 2, this.h * 0.4, 0);
    if (best !== this.waysAt) {
      this.waysAt = best;
      e.style.display = best ? 'block' : 'none';
      if (best) {
        e.firstElementChild!.innerHTML = best.arms.map((a) => `<div class="row"><svg class="ar" viewBox="0 0 20 20"><path d="M10 1.5 17 11h-4.4v7.5H7.4V11H3z"/></svg><span><b>${a.to}</b><em>${armLevels(a)}</em></span></div>`).join('');
        this.waysArrows = [...e.querySelectorAll<HTMLElement>('.ar')];
      }
    }
    if (!best) return;
    // the plate keeps on screen, and under the top bar
    const rem = parseFloat(document.documentElement.style.fontSize) || 10;
    const big = this.mode === 'desktop';
    const hw = Math.min(this.w / 2 - 4, (big ? 17 : 13.5) * rem), th = best.arms.length * (big ? 4.4 : 3.5) * rem + rem;
    // (and clear of the thumb's buttons and the hero's feet: never lower than a little under the middle)
    const x = Math.max(hw + 4, Math.min(this.w - hw - 4, _v.x)), y = Math.max(th + 6.5 * rem, Math.min(this.h * 0.52, _v.y));
    e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    // each arrow points the way its arm does, as the camera sees it
    g.engine.camera.getWorldDirection(_v);
    const fx = _v.x, fz = _v.z;
    best.arms.forEach((a, i) => {
      const deg = (Math.atan2(-a.dx * fz + a.dz * fx, a.dx * fx + a.dz * fz) * 180) / Math.PI;
      this.waysArrows[i].style.transform = `rotate(${deg.toFixed(0)}deg)`;
    });
  }

  private setIcon(b: HTMLElement, svg: string): void { b.querySelector('svg')?.remove(); b.insertAdjacentHTML('afterbegin', svg); }

  /** Foes on this layer within 40 m, with their distance. */
  private foesNear(): (Foe & { d: number })[] {
    const g = this.g, p = g.player.pos, out: (Foe & { d: number })[] = [];
    const list = (g.foes?.combat?.enemies ?? []) as unknown as Foe[];
    for (const e of list) {
      if (e.state === 'dead' || Math.abs(e.y - p.y) > 14) continue;
      const d = Math.hypot(e.x - p.x, e.z - p.z);
      if (d < 40) out.push({ uid: e.uid, name: e.name, level: e.level, hp: e.hp, maxHp: e.maxHp, tier: e.tier, aggro: e.aggro, state: e.state, x: e.x, y: e.y, z: e.z, d });
    }
    return out;
  }

  /** The target frame (desktop): what the hero fights or faces, with its level in its colour and a lag bar. */
  private drawTarget(foes: (Foe & { d: number })[]): void {
    let t: (Foe & { d: number }) | null = null;
    if (!this.bossOn) {
      const g = this.g, p = g.player.pos, f = g.cam.flat;
      const score = (e: Foe & { d: number }) => {
        const dot = ((e.x - p.x) * f.x + (e.z - p.z) * f.z) / Math.max(0.1, e.d);
        if (e.aggro && e.d < FIGHT_R) return 100 - e.d + dot * 6 + (e.uid === this.tfUid ? 8 : 0);
        if (dot > 0.8 && e.d < 18) return 40 - e.d + (e.uid === this.tfUid ? 8 : 0);
        return -1;
      };
      let best = -1;
      for (const e of foes) { const s = score(e); if (s > best) { best = s; t = e; } }
    }
    // the minimap rings the same foe and says its level, on every layout (the frame itself is the desktop's)
    this.mmFocus = t ? { x: t.x, z: t.z, level: t.level } : null;
    if (this.mode !== 'desktop') { this.tfUid = t ? t.uid : -1; this.tf.classList.remove('on'); return; }
    this.tf.classList.toggle('on', !!t);
    if (!t) { this.tfUid = -1; return; }
    const lv = this.g.sim.level(), sig = `${t.uid}|${t.name}|${t.level}|${lv}`;
    if (sig !== this.tfSig) {
      this.tfSig = sig;
      // a new target's bar starts where it is, without a lag sweep from the last one
      if (t.uid !== this.tfUid) { this.tfGhost.style.transition = 'none'; requestAnimationFrame(() => { this.tfGhost.style.transition = ''; }); }
      this.tfName.textContent = t.name; this.tfLvl.textContent = String(t.level);
      this.tf.className = `tframe sh on c-${con(t.level - lv)}${t.tier === 'normal' ? '' : ' elite'}`;
    }
    this.tfUid = t.uid;
    const s = `scaleX(${Math.max(0, Math.min(1, t.hp / t.maxHp)).toFixed(3)})`;
    this.tfFill.style.transform = s; this.tfGhost.style.transform = s;
    this.tfTxt.textContent = `${Math.max(0, Math.ceil(t.hp))} / ${Math.round(t.maxHp)}`;
  }

  private drawLane(): void {
    const q = this.lane;
    if (q.rev !== this.laneRev) {
      this.laneRev = q.rev;
      const n = q.cur, e = this.toasts;
      if (!n) { e.className = 'lane'; e.innerHTML = ''; }
      else {
        const count = n.count > 1 ? ` <i class="ct">×${n.count}</i>` : '';
        e.className = `lane on k-${n.kind}${n.gold ? ' gold' : ''}`;
        e.innerHTML = n.kind === 'head'
          ? `<small>${n.small}</small><b>${n.text}${count}</b>${n.em ? `<em>${n.em}</em>` : ''}`
          : n.kind === 'tip' ? `<small>${n.small}</small><span>${n.text}</span>`
          : `<span>${n.text}${count}</span>`;
      }
    }
    if (q.feedRev !== this.feedRev) {
      this.feedRev = q.feedRev;
      this.lootEl.innerHTML = q.feed.map((l) => `<div class="k-${l.kind}">${l.text}${l.count > 1 ? ` ×${l.count}` : ''}</div>`).join('');
    }
  }

  // ------------------------------------------------------------ tips, once
  private tipNow(id: TipId): void {
    if (this.tipsDone.has(id)) return;
    const t = tipText(id, { touch: this.mode !== 'desktop', ranged: this.g.player.ranged ?? null });
    if (this.lane.tip(t.title, t.text, id === 'dodge')) this.retireTip(id);
  }
  private retireTip(id: TipId): void {
    if (this.tipsDone.has(id)) return;
    this.tipsDone.add(id);
    const f = this.g.sim.state.flags;
    if (!f.includes('tip:' + id)) f.push('tip:' + id);
  }
  private tips(real: number, busy: boolean, foesNear: boolean): void {
    const g = this.g, p = g.player, inp = g.input;
    if (this.tipsDone.size >= TIP_ORDER.length) { this.hint.style.opacity = '0'; return; }
    if (!Number.isNaN(this.lastPos.x) && !busy) this.walked += Math.min(2, Math.hypot(p.pos.x - this.lastPos.x, p.pos.z - this.lastPos.z));
    this.lastPos.copy(p.pos);
    if (Math.abs(inp.lookX) + Math.abs(inp.lookY) > 0.002 && !busy) this.looked = true;
    if (inp.pressed('dodge')) this.dodged = true;
    // the stick's dashed ring is the walking tip's picture: it goes when walking is known
    this.hint.style.opacity = st(inp.touch && !this.tipsDone.has('move') && !inp.stick.on);
    if (busy) return;
    this.tipSince += real;
    const tr = g.travel as unknown as { riding?: boolean; gliding?: boolean; holding?: boolean } | undefined;
    const { retire, due } = tipStep(this.tipsDone, {
      touch: this.mode !== 'desktop', since: this.tipSince, walked: this.walked, looked: this.looked, prompt: this.promptLabel,
      flame: p.flame > 0, fight: this.fighting && foesNear, dodged: this.dodged, ranged: p.ranged ?? null, drawn: p.drawn === 'ranged',
      canMount: this.canMount, riding: !!tr?.riding, seed: !!tr?.holding, gliding: !!tr?.gliding, answer: g.foes.lesson,
      course: !!g.courses?.active, arc: this.atNineWicks(),
    });
    for (const id of retire) this.retireTip(id);
    if (due) this.tipNow(due);
  }

  /** In the Nine Wicks' ring with the Great Barrow's sweep still to do (the tip that says how). */
  private atNineWicks(): boolean {
    const g = this.g, f = g.world.fires.fires.get('downs_ninewicks'), p = g.player.pos;
    return !!f && !f.lit && g.quests.isActive('main_great_barrow') && Math.hypot(f.pos.x - p.x, f.pos.z - p.z) < 14;
  }

  // ------------------------------------------------------------ the check
  /**
   * Measure the HUD's live boxes and say what overlaps, what reaches into the middle of the
   * screen, how many thumb buttons show and how many things are up. Run it through look.sh
   * (tools/hud-check.sh); `ok` is false on any overlap or on more than seven thumb buttons.
   */
  check(): { mode: HudMode; w: number; h: number; ok: boolean; overlaps: [string, string][]; middle: string[]; buttons: number; rest: number; boxes: Box[]; calm: boolean } {
    const vis = (e: Element | null): e is HTMLElement => !!e && e.isConnected && (e as HTMLElement).checkVisibility?.({ opacityProperty: true, visibilityProperty: true } as CheckVisibilityOptions) !== false && Number(getComputedStyle(e).opacity) > 0.05;
    const named: [string, Element | null][] = [
      ['menu', this.glyph], ['tray', this.menuRow.classList.contains('open') ? this.menuRow : null],
      ['plate', this.plate], ['acorns', this.pipAcorn], ['flame', this.pipFlame], ['minimap', this.mmEl], ['zone', this.zoneEl], ['tracker', this.trk],
      ['target', this.tf], ['boss', this.bossEl], ['course', this.courseEl], ['lane', this.toasts], ['feed', this.lootEl], ['log', this.logEl],
      ['prompt', this.promptEl], ['speech', this.subEl], ['chat', this.chatEl],
      ['hands-hint', this.g.ui.querySelector('.hk-hint')], ['hands-chip', this.g.ui.querySelector('.hk-chip')],
    ];
    const boxes: Box[] = [];
    let buttons = 0;
    for (const [id, e] of named) {
      if (!vis(e)) continue;
      const r = e.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      boxes.push({ id, x: r.x, y: r.y, w: r.width, h: r.height });
    }
    for (const [id, e] of Object.entries(this.b)) {
      if (id.startsWith('m_') || !vis(e)) continue;
      const r = e.getBoundingClientRect();
      if (r.width < 1) continue;
      boxes.push({ id: 'btn-' + id, x: r.x, y: r.y, w: r.width, h: r.height });
      buttons++;
    }
    const ov = overlaps(boxes.filter((b) => b.id !== 'tray'));
    // the act prompt and a line of speech are the game's to put in the middle
    const middle = inMiddle(boxes.filter((b) => b.id !== 'prompt' && b.id !== 'speech'), this.w, this.h);
    const touch = this.mode !== 'desktop';
    const rest = this.rest ? restCount(this.rest, touch) : 0;
    return { mode: this.mode, w: this.w, h: this.h, ok: ov.length === 0 && (!touch || buttons <= 7), overlaps: ov, middle, buttons, rest, boxes, calm: this.layer.classList.contains('calm') };
  }

  /** what each objective of the tracked quest stood at, and the one that moved last (shown on the one-line tracker for a few seconds) */
  private objHave: number[] = [];
  private objQuest = '';
  private objHot = -1;
  private objHotT = 0;

  private drawTracker(form: 'line' | 'card'): void {
    const q = this.g.quests;
    const id = q.tracked;
    let card = '', line = '';
    if (id) {
      const a = q.describe(id);
      const head = `<h4><small>${a.kind === 'main' ? 'The Last Ember' : a.kind === 'happening' ? 'Happening' : 'Quest'}</small>${a.name}</h4>`;
      // the short line follows the count that just moved: a kill shows the kill count, though a fire is listed first
      const now = performance.now();
      if (this.objQuest !== id) { this.objQuest = id; this.objHave = a.objectives.map((o) => o.have); this.objHot = -1; }
      a.objectives.forEach((o, i) => { if (o.have !== this.objHave[i]) { if (o.have > (this.objHave[i] ?? 0)) { this.objHot = i; this.objHotT = now + 6000; } this.objHave[i] = o.have; } });
      const hotI = this.objHot >= 0 && now < this.objHotT ? this.objHot : -1;
      const hot = hotI >= 0 ? a.objectives[hotI] : undefined;
      // a finished step is struck through for a few seconds and then folds away: the card lists what is left to do
      const objs = a.ready ? [`<p><b>Return for your reward</b></p>`] : a.objectives.filter((o, i) => !o.done || i === hotI).map((o) => `<p class="${o.done ? 'done' : ''}">${o.text}${o.need > 1 ? ` <b>${o.have}/${o.need}</b>` : ''}</p>`);
      card = head + objs.join('');
      const next = a.ready ? null : hot ?? a.objectives.find((o) => !o.done);
      line = a.ready ? `<p><b>Return for your reward</b></p>` : next ? `<p>${next.text}${next.need > 1 ? ` <b>${next.have}/${next.need}</b>` : ''}</p>` : objs[0] ?? '';
    } else {
      // nothing in hand: say where the story goes next, and what stands between you and it
      const up = q.nextUp();
      if (up) {
        const s = this.g.sim.state, short = up.def.minLevel - s.level;
        const head = '<h4><small>The Last Ember</small>' + up.def.name + '</h4>';
        const p1 = up.low ? '<p>Opens at level ' + up.def.minLevel + (short === 1 ? ' <b>' + Math.max(1, xpToNext(s.level) - s.xp) + ' xp to go</b>' : '') + '</p>' : '<p>Speak with ' + NPCS[up.def.giver].name + '</p>';
        const p2 = up.low ? '<p>' + (up.side ? NPCS[up.side.giver].name + ' has work for you: ' + up.side.name : 'Bounties, courses and happenings all count') + '</p>' : '';
        card = head + p1 + p2; line = p1;
      }
    }
    // the quest moved: open the card for a while
    if (card !== this.cache.line && this.cache.line !== '?') this.sinceQuest = 0;
    if (card !== this.cache.line) { this.cache.line = card; if (form === 'line' && card) form = 'card'; }
    const html = form === 'card' ? card : line;
    if (html + form !== this.cache.trk) { this.cache.trk = html + form; this.trk.innerHTML = html; this.trk.classList.toggle('none', !html); this.trk.classList.toggle('card', form === 'card'); }
  }

  private drawWaypoint(): void {
    const wp = this.waypoint, e = this.way;
    if (!wp) { e.style.display = 'none'; return; }
    const p = this.g.player.pos;
    const dist = Math.hypot(wp.x - p.x, wp.z - p.z);
    if (dist < 7) { e.style.display = 'none'; return; }
    _v.set(wp.x, wp.y + 2.6, wp.z).project(this.g.engine.camera);
    const behind = _v.z > 1;
    let sx = _v.x * (behind ? -1 : 1), sy = _v.y * (behind ? -1 : 1);
    const on = !behind && Math.abs(sx) < 0.86 && sy < 0.8 && sy > -0.6;
    let rot = 180;
    if (!on) {
      // pin to an ellipse inside the screen edge and point outward
      if (behind && Math.abs(sx) < 0.3) sx = sx < 0 ? -0.3 : 0.3;
      const a = Math.atan2(sy, sx), m = this.mode === 'portrait' ? 0.8 : 0.84;
      sx = Math.cos(a) * m; sy = Math.max(-0.5, Math.min(0.7, Math.sin(a) * 0.7));
      rot = 90 - (a * 180) / Math.PI;
    }
    e.style.display = 'block';
    e.style.transform = `translate(${((sx * 0.5 + 0.5) * this.w).toFixed(1)}px,${((-sy * 0.5 + 0.5) * this.h).toFixed(1)}px)`;
    (e.firstElementChild as HTMLElement).style.transform = `rotate(${rot.toFixed(0)}deg)`;
    this.wayTxt.textContent = `${Math.round(dist)} m`;
  }

  /** Synchronize the painted base and the visible HUD without advancing the game. */
  redrawMinimap(): void {
    if (!this.g.world.under) this.refreshMapArt();
    this.drawMinimap();
  }

  private drawMinimap(): void {
    const g = this.g, ctx = this.mctx, s = this.mm.width, p = g.player.pos;
    const span = this.mode === 'desktop' ? 190 : 150; // metres across
    const src = (span / 500) * MAP_PX, k = s / span;
    ctx.fillStyle = g.world.under ? '#2a2630' : '#b9a97c';
    ctx.fillRect(0, 0, s, s);
    ctx.drawImage(g.world.under ? this.mapArtUnder : this.mapArt, mapX(p.x) - src / 2, mapX(p.z) - src / 2, src, src, 0, 0, s, s);
    const r = s * 0.5, u = s / 96;
    // quest marks beyond the glass: a small tick on the rim for the nearest few, one to a bearing (rimMarks)
    const farQ: { a: number; d: number }[] = [];
    for (const d of this.dots) {
      const at = mmPoint(d.x, d.z, p.x, p.z, k, s);
      const x0 = at.x - r, y0 = at.y - r, h = Math.hypot(x0, y0);
      if (h > r - 7 * u && (d.kind === 'quest' || d.kind === 'turnin')) farQ.push({ a: Math.atan2(y0, x0), d: h });
    }
    for (const i of rimMarks(farQ)) {
      const a = farQ[i].a, rr = r - 4.2 * u;
      ctx.save(); ctx.translate(r + Math.cos(a) * rr, r + Math.sin(a) * rr); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(3.2 * u, 0); ctx.lineTo(-2.2 * u, -3 * u); ctx.lineTo(-2.2 * u, 3 * u); ctx.closePath();
      ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#2b2118'; ctx.lineWidth = u; ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    for (const d of this.dots) {
      const at = mmPoint(d.x, d.z, p.x, p.z, k, s);
      let x = at.x - r, y = at.y - r;
      if (Math.hypot(x, y) > r - 7 * u) continue;
      x += r; y += r;
      ctx.beginPath();
      if (d.kind === 'fire') { ctx.fillStyle = '#ff9a2e'; ctx.strokeStyle = '#2b2118'; ctx.lineWidth = u; ctx.arc(x, y, 3.4 * u, 0, 7); ctx.fill(); ctx.stroke(); }
      else if (d.kind === 'unlit') { ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 1.3 * u; ctx.arc(x, y, 3 * u, 0, 7); ctx.stroke(); }
      else if (d.kind === 'enemy' || d.kind === 'elite') { ctx.fillStyle = d.kind === 'elite' ? '#b0306a' : '#d8443a'; ctx.arc(x, y, (d.kind === 'elite' ? 3.6 : 2.4) * u, 0, 7); ctx.fill(); }
      else if (d.kind === 'traveller') { ctx.fillStyle = '#5fcf8f'; ctx.strokeStyle = '#2b2118'; ctx.lineWidth = u; ctx.arc(x, y, 2.6 * u, 0, 7); ctx.fill(); ctx.stroke(); }
      else if (d.kind === 'npc') { ctx.fillStyle = '#3f8ad8'; ctx.strokeStyle = '#fff'; ctx.lineWidth = u; ctx.arc(x, y, 3 * u, 0, 7); ctx.fill(); ctx.stroke(); }
      else if (d.kind === 'quest' || d.kind === 'turnin') { ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 1.2 * u; ctx.moveTo(x, y - 4.5 * u); ctx.lineTo(x + 3.6 * u, y); ctx.lineTo(x, y + 4.5 * u); ctx.lineTo(x - 3.6 * u, y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      else { ctx.fillStyle = '#fff3d0'; ctx.strokeStyle = '#2b2118'; ctx.lineWidth = u; ctx.rect(x - 2.4 * u, y - 2.4 * u, 4.8 * u, 4.8 * u); ctx.fill(); ctx.stroke(); }
    }
    // your goal, the one thing on the glass that is yours: a gold ring where it is, or a bold arrow on the rim
    // toward it when it is beyond the glass (the map's legend calls the ring "Your goal")
    const wp = this.waypoint;
    if (wp) {
      const at = mmPoint(wp.x, wp.z, p.x, p.z, k, s), gx = at.x - r, gy = at.y - r, gh = Math.hypot(gx, gy);
      if (gh < r - 8 * u) {
        ctx.beginPath(); ctx.arc(at.x, at.y, 5.4 * u, 0, 7); ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 3.4 * u; ctx.stroke();
        ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2 * u; ctx.stroke();
        ctx.beginPath(); ctx.arc(at.x, at.y, 1.5 * u, 0, 7); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.lineWidth = 0.8 * u; ctx.strokeStyle = '#2b2118'; ctx.stroke();
      } else {
        const a = Math.atan2(gy, gx), rr = r - 6.5 * u;
        ctx.save(); ctx.translate(r + Math.cos(a) * rr, r + Math.sin(a) * rr); ctx.rotate(a);
        ctx.beginPath(); ctx.moveTo(5.6 * u, 0); ctx.lineTo(-3.8 * u, -5 * u); ctx.lineTo(-1.6 * u, 0); ctx.lineTo(-3.8 * u, 5 * u); ctx.closePath();
        ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 1.4 * u; ctx.lineJoin = 'round'; ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    }
    // view cone and the player's arrow (north is up; yaw 0 looks south)
    const fo = this.mmFocus;
    if (fo) {
      const { x, y } = mmPoint(fo.x, fo.z, p.x, p.z, k, s);
      if (Math.hypot(x - r, y - r) < r - 9 * u) {
        const lv = String(fo.level), dl = fo.level - g.sim.level();
        ctx.beginPath(); ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 1.5 * u; ctx.arc(x, y, 5 * u, 0, 7); ctx.stroke();
        ctx.font = `800 ${Math.round(9.5 * u)}px Nunito, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const w = ctx.measureText(lv).width + 7 * u, bx = x + (x > s * 0.68 ? -1 : 1) * (8 * u + w / 2);
        ctx.beginPath(); ctx.fillStyle = dl >= 3 ? '#a02850' : dl <= -4 ? '#6e6a60' : '#2b2118';
        ctx.roundRect(bx - w / 2, y - 6.5 * u, w, 13 * u, 4 * u); ctx.fill();
        ctx.fillStyle = '#fff3d0'; ctx.fillText(lv, bx, y + 0.6 * u);
      }
    }
    const a = Math.PI - g.cam.yaw;
    ctx.save(); ctx.translate(r, r); ctx.rotate(a);
    const grd = ctx.createRadialGradient(0, 0, 0, 0, 0, 30 * u);
    grd.addColorStop(0, 'rgba(255,255,255,0.5)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grd; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 30 * u, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.translate(r, r); ctx.rotate(Math.PI - g.player.yaw);
    ctx.fillStyle = '#fff3d0'; ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 1.6 * u; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(0, -7 * u); ctx.lineTo(5 * u, 5.5 * u); ctx.lineTo(0, 2.6 * u); ctx.lineTo(-5 * u, 5.5 * u); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}

const st = (on: boolean): string => (on ? '' : '0');
