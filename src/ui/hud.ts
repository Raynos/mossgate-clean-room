// The in-play HUD for all three layouts. Pure DOM; the layout is chosen by a
// class on #ui (portrait / landscape / desktop) and sized through the root
// font-size, so every number in hud.css is in design pixels / 10.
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

export type HudMode = 'portrait' | 'landscape' | 'desktop';
export interface TagOpts { name?: string; sub?: string; hp?: number; cls?: string; marker?: 'yellow' | 'grey' | 'turnin' | 'active' | 'none'; con?: string }
export interface Prompt { label: string; sub?: string; icon?: IconId }
export interface MapDot { x: number; z: number; kind: 'fire' | 'unlit' | 'npc' | 'quest' | 'turnin' | 'enemy' | 'elite' | 'poi' | 'chest' }

const el = (cls: string, html = '', tag = 'div'): HTMLElement => { const e = document.createElement(tag); e.className = cls; if (html) e.innerHTML = html; return e; };
const KEYS: Partial<Record<Btn, string>> = { attack: 'LMB', heavy: 'RMB', skill: 'Q', swap: 'R', jump: 'Spc', dodge: 'Shft', mount: 'F', use1: '1', use2: '2' };
const _v = new THREE.Vector3();

interface Tag { e: HTMLElement; sig: string; hpEl: HTMLElement | null; used: boolean }
interface Dmg { e: HTMLElement; t: number; life: number; x: number; y: number; z: number; ox: number; rise: number; on: boolean }

export class Hud {
  mode: HudMode = 'portrait';
  readonly layer: HTMLElement;
  /** called when a menu-row button is pressed */
  onMenu: (id: 'bag' | 'quests' | 'map' | 'char' | 'menu') => void = () => {};
  /** extra dots for the minimap, refilled by the game each frame it wants */
  dots: MapDot[] = [];
  /** where the tracked quest wants the player to go */
  waypoint: { x: number; y: number; z: number; label: string } | null = null;
  readonly mapArt: HTMLCanvasElement;
  /** the chart of the land under the hills */
  readonly mapArtUnder: HTMLCanvasElement;
  /** quick-slot item ids and counts, set by the game */
  quick: [{ icon: string; n: number } | null, { icon: string; n: number } | null] = [null, null];
  canMount = false;

  private b = {} as Record<string, HTMLElement>;
  private hpFill!: HTMLElement; private hpGhost!: HTMLElement; private hpTxt!: HTMLElement; private xpFill!: HTMLElement; private lvl!: HTMLElement;
  private pipFlame!: HTMLElement; private pipAcorn!: HTMLElement;
  private stick!: HTMLElement; private knob!: HTMLElement; private hint!: HTMLElement;
  private mm!: HTMLCanvasElement; private mctx!: CanvasRenderingContext2D;
  private zoneEl!: HTMLElement; private trk!: HTMLElement;
  private promptEl!: HTMLElement; private promptSig = '';
  private toasts!: HTMLElement; private lootEl!: HTMLElement; private logEl!: HTMLElement;
  private bannerEl!: HTMLElement; private banners: [string, string, string, boolean][] = []; private bannerT = 0;
  private subEl!: HTMLElement; private subT = 0;
  private xh!: HTMLElement; private xhRing!: SVGCircleElement; private xhHit!: HTMLElement;
  private bossEl!: HTMLElement; private bossFill!: HTMLElement; private bossGhost!: HTMLElement; private bossSig = '';
  private vig!: HTMLElement; private fadeEl!: HTMLElement; private cineEl!: HTMLElement;
  private courseEl!: HTMLElement; private countEl!: HTMLElement;
  private tagsEl!: HTMLElement; private tags: Tag[] = []; private tagN = 0;
  private dmgs: Dmg[] = [];
  private way!: HTMLElement; private wayTxt!: HTMLElement;
  private cache = { hp: -1, max: -1, xp: -1, lvl: -1, acorns: -1, weapon: '', swap: '?', flame: -1, zone: '', q0: '?', q1: '?', trk: '?' };
  private trkT = 0; private mmT = 0; private w = 1; private h = 1;
  private lastHp = -1;

  constructor(private g: Game) {
    const ui = g.ui;
    this.layer = el('hud');
    ui.appendChild(this.layer);
    this.mapArt = paintZoneMap(g.world.H, g.world.maps);
    this.mapArtUnder = paintUnderMap(g.world.H, g.world.caves);
    this.build();
    this.layout();
    window.addEventListener('resize', () => this.layout());
    window.addEventListener('orientationchange', () => setTimeout(() => this.layout(), 60));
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
    L.appendChild((this.vig = el('vig')));
    // crosshair
    this.xh = el('xh', `<svg viewBox="0 0 70 70"><circle cx="35" cy="35" r="27" stroke-dasharray="170" stroke-dashoffset="170"/></svg><i class="tick t1"></i><i class="tick t2"></i><i class="tick t3"></i><i class="tick t4"></i><i class="dot"></i><i class="hit"></i>`);
    L.appendChild(this.xh);
    this.xhRing = this.xh.querySelector('circle')!; this.xhHit = this.xh.querySelector('.hit')!;
    // player plate
    const plate = el('plate', `<div class="lvl">1</div><div class="bars"><div class="bar"><i class="ghost"></i><i class="fill"></i><span class="sh"></span></div><div class="bar xp"><i class="fill"></i></div></div>`);
    L.appendChild(plate);
    this.lvl = plate.querySelector('.lvl')!; this.hpGhost = plate.querySelector('.ghost')!; this.hpFill = plate.querySelector('.bar .fill')!; this.hpTxt = plate.querySelector('span')!; this.xpFill = plate.querySelector('.xp .fill')!;
    const pips = el('pips', `<div class="pip acorn">${ICON.acorn}<b>0</b></div><div class="pip flame" style="display:none">${ICON.flame}<b>0</b></div>`);
    L.appendChild(pips);
    this.pipAcorn = pips.querySelector('.acorn b')!; this.pipFlame = pips.querySelector('.flame')!;
    // minimap
    const mm = el('mm', `<canvas></canvas>`);
    L.appendChild(mm);
    this.mm = mm.querySelector('canvas')!; this.mctx = this.mm.getContext('2d')!;
    mm.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.onMenu('map'); });
    L.appendChild((this.zoneEl = el('zone sh')));
    L.appendChild((this.trk = el('trk sh')));
    this.trk.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.onMenu('quests'); });
    // menu row
    const row = el('menurow');
    for (const [id, ic, key] of [['bag', ICON.bag, 'B'], ['quests', ICON.quest, 'J'], ['map', ICON.map, 'M'], ['char', ICON.char, 'C'], ['menu', ICON.menu, 'Esc']] as const) {
      const e = el('ab sq', ic + `<i class="dot"></i><span class="key">${key}</span>`);
      e.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); ev.preventDefault(); g.sfx('ui_tap'); this.onMenu(id); });
      row.appendChild(e); this.b['m_' + id] = e;
    }
    L.appendChild(row);
    // action buttons
    L.appendChild(el('barback'));
    L.appendChild((this.hint = el('stickhint')));
    this.btn('attack', ICON.staff, 'big', 'attack', true);
    this.btn('heavy', ICON.heavy);
    this.btn('jump', ICON.jump);
    this.btn('dodge', ICON.dodge);
    this.btn('skill', ICON.skill).insertAdjacentHTML('beforeend', '<b class="cdn"></b>');
    this.btn('swap', ICON.swap);
    this.btn('mount', ICON.boar, 'off');
    this.btn('use1', ICON.food, 'sq').insertAdjacentHTML('beforeend', '<b class="n"></b>');
    this.btn('use2', ICON.glide, 'sq').insertAdjacentHTML('beforeend', '<b class="n"></b>');
    this.btn('fire2', ICON.fire_btn, 'off', 'attack', true);
    // interact prompt
    this.promptEl = el('prompt off', `<i>${ICON.interact}</i><span class="key">E</span><div><b></b><small></small></div>`);
    L.appendChild(this.promptEl);
    g.input.bind(this.promptEl, 'interact');
    // text layers
    L.appendChild((this.toasts = el('toasts')));
    L.appendChild((this.lootEl = el('loot')));
    L.appendChild((this.logEl = el('log sh')));
    // the desktop log never opens as an empty box: where you are, what to do, and the keys
    for (const [kind, html] of [
      ['', 'Mist lies on <b>Mossgate Hollow</b>, and the fires are cold.'],
      ['quest', 'Find <b>Wren Tallow</b> by the hearth.'],
      ['', '<b>WASD</b> walk · <b>Space</b> jump · <b>Shift</b> dodge · <b>E</b> talk'],
    ]) this.logEl.appendChild(el(kind, html));
    L.appendChild((this.bossEl = el('boss sh', `<small></small><b></b><div class="bar"><i class="ghost"></i><i class="fill"></i></div>`)));
    this.bossFill = this.bossEl.querySelector('.fill')!; this.bossGhost = this.bossEl.querySelector('.ghost')!;
    L.appendChild((this.courseEl = el('course sh', `<small></small><b></b><br><em></em>`)));
    L.appendChild((this.way = el('way', `<i>${ICON.arrow}</i><span></span>`)));
    this.wayTxt = this.way.querySelector('span')!;
    // sticks live outside the fading layer so they never lag
    g.ui.appendChild((this.stick = el('stick')));
    g.ui.appendChild((this.knob = el('knob')));
    // overlays above the HUD
    g.ui.appendChild((this.cineEl = el('cine', '<i></i><i></i>')));
    g.ui.appendChild((this.bannerEl = el('banner')));
    g.ui.appendChild((this.subEl = el('sub')));
    g.ui.appendChild((this.countEl = el('count')));
    g.ui.appendChild((this.fadeEl = el('fade')));
    for (let i = 0; i < 26; i++) { const e = el('dmg'); this.tagsEl.appendChild(e); this.dmgs.push({ e, t: 0, life: 1, x: 0, y: 0, z: 0, ox: 0, rise: 1, on: false }); }
  }

  private wire(): void {
    const bus = this.g.bus, g = this.g;
    // places and zones announce themselves with a banner, not a toast as well
    bus.on('toast', (e) => { if (e.kind !== 'zone' && !e.text.startsWith('Discovered: ')) this.toast(e.text, e.kind ?? 'info'); });
    bus.on('itemGained', (e) => this.loot(`<b>+${e.count}</b> ${e.name}`, ICON.bag));
    bus.on('acornsChanged', (e) => { if (e.delta > 0) this.loot(`<b>+${e.delta}</b> brass acorn${e.delta === 1 ? '' : 's'}`, ICON.acorn); });
    bus.on('xpGained', (e) => { const p = g.player.pos; this.number(p.x, p.y + 2.1, p.z, `+${e.amount} xp`, 'xp', 1.4); this.log(`<b>+${e.amount}</b> experience`); });
    bus.on('levelUp', (e) => { this.banner('Level up', `Level ${e.level}`, 'You feel the morning in your bones.', true); g.audio.stinger('level_up'); });
    bus.on('zoneEntered', (e) => {
      const z = ZONES[e.zone as ZoneId];
      if (e.first) this.banner(z.band ? (z.band[0] === z.band[1] ? `Level ${z.band[0]}` : `Levels ${z.band[0]}–${z.band[1]}`) : 'A safe place', z.name, '', false);
      else this.toast(z.name, 'zone');
    });
    bus.on('weaponUnlocked', (e) => this.banner('New weapon', WEAPONS[e.weapon].name, WEAPON_DATA[e.weapon].skill.blurb, true));
    bus.on('titleEarned', (e) => this.toast(`New title: “${e.title}”`, 'good'));
  }

  // ------------------------------------------------------------ messages
  toast(text: string, kind = 'info'): void {
    this.log(text, kind);
    if (this.toasts.childElementCount > (this.mode === 'desktop' ? 3 : 1)) this.toasts.firstElementChild!.remove();
    const t = el(`toast sh ${kind}`, text);
    this.toasts.appendChild(t);
    setTimeout(() => t.remove(), 3500);
  }
  loot(html: string, icon: string): void {
    this.log(html);
    if (this.lootEl.childElementCount > 4) this.lootEl.lastElementChild!.remove();
    const t = el('sh', icon + `<span>${html}</span>`);
    this.lootEl.prepend(t);
    setTimeout(() => t.remove(), 3300);
  }
  log(html: string, kind = ''): void {
    if (this.mode !== 'desktop') return;
    this.logEl.appendChild(el(kind, html));
    while (this.logEl.childElementCount > 9) this.logEl.firstElementChild!.remove();
  }
  /** A big moment: small caps line, big italic line, optional third line. */
  banner(small: string, big: string, em = '', gold = false): void { this.banners.push([small, big, em, gold]); }
  /** A line of speech or narration low on the screen. */
  subtitle(who: string, text: string, seconds = 4): void { this.subEl.innerHTML = (who ? `<b>${who}</b>` : '') + text; this.subEl.classList.add('show'); this.subT = seconds; }
  countdown(text: string): void { this.countEl.textContent = text; this.countEl.classList.remove('go'); void this.countEl.offsetWidth; this.countEl.classList.add('go'); }
  fade(on: boolean): void { this.fadeEl.classList.toggle('on', on); }
  cine(on: boolean): void { this.cineEl.classList.toggle('on', on); this.layer.classList.toggle('hide', on); }
  hidden(on: boolean): void { this.layer.classList.toggle('hide', on); }
  hitMarker(kill: boolean): void { const h = this.xhHit; h.classList.remove('go'); h.classList.toggle('kill', kill); void h.offsetWidth; h.classList.add('go'); }
  hurtFlash(): void { this.vig.classList.add('hit'); requestAnimationFrame(() => requestAnimationFrame(() => this.vig.classList.remove('hit'))); }
  /** The course clock. Pass null to hide. */
  course(c: { name: string; time: string; note: string } | null): void {
    this.courseEl.classList.toggle('on', !!c);
    if (c) { const k = this.courseEl.children; k[0].textContent = c.name; k[1].textContent = c.time; k[3].textContent = c.note; }
  }
  boss(b: { name: string; sub: string; frac: number } | null): void {
    this.bossEl.classList.toggle('on', !!b);
    if (!b) { this.bossSig = ''; return; }
    if (this.bossSig !== b.name) { this.bossSig = b.name; this.bossEl.children[0].textContent = b.sub; this.bossEl.children[1].textContent = b.name; }
    const s = `scaleX(${Math.max(0, b.frac).toFixed(3)})`;
    this.bossFill.style.transform = s; this.bossGhost.style.transform = s;
  }
  setPrompt(p: Prompt | null): void {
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
  markMenu(id: string, on: boolean): void { this.b['m_' + id]?.classList.toggle('new', on); }

  // ------------------------------------------------------------ world-space
  /** Float a number at a place in the world. */
  number(x: number, y: number, z: number, text: string, cls = '', life = 0.9): void {
    let d = this.dmgs.find((q) => !q.on);
    if (!d) { d = this.dmgs[0]; for (const q of this.dmgs) if (q.t / q.life > d.t / d.life) d = q; }
    d.on = true; d.t = 0; d.life = life; d.x = x; d.y = y; d.z = z; d.ox = (Math.random() - 0.5) * 46; d.rise = cls === 'xp' ? 0.5 : 1;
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
    t.e.style.display = 'block';
    t.e.style.transform = `translate(${_v.x.toFixed(1)}px,${_v.y.toFixed(1)}px)`;
    t.used = true;
  }

  // ------------------------------------------------------------ frame
  update(real: number): void {
    const g = this.g, p = g.player, sim = g.sim, inp = g.input, c = this.cache;
    // sticks
    const st = inp.stick;
    this.stick.classList.toggle('on', st.on); this.knob.classList.toggle('on', st.on);
    if (st.on) { this.stick.style.transform = `translate(${st.cx}px,${st.cy}px)`; this.knob.style.transform = `translate(${st.x}px,${st.y}px)`; }
    this.hint.style.opacity = st.on || !inp.touch ? '0' : '';

    // bars
    const hp = Math.ceil(sim.state.hp), lv = sim.level();
    if (hp !== c.hp || lv !== c.lvl) {
      const max = Math.round(sim.stats().maxHp);
      if (this.lastHp >= 0 && hp < this.lastHp) this.hurtFlash();
      this.lastHp = hp; c.hp = hp; c.max = max; c.lvl = lv;
      const s = `scaleX(${Math.min(1, hp / max).toFixed(3)})`;
      this.hpFill.style.transform = s; this.hpGhost.style.transform = s;
      this.hpTxt.textContent = `${hp} / ${max}`; this.lvl.textContent = String(lv);
      this.vig.classList.toggle('low', hp > 0 && hp / max < 0.28);
    }
    const xp = Math.round(sim.xpFraction() * 200);
    if (xp !== c.xp) { c.xp = xp; this.xpFill.style.transform = `scaleX(${xp / 200})`; }
    if (sim.state.acorns !== c.acorns) { c.acorns = sim.state.acorns; this.pipAcorn.textContent = String(c.acorns); }
    const fl = Math.ceil(p.flame);
    if (fl !== c.flame) { c.flame = fl; this.pipFlame.style.display = fl > 0 ? '' : 'none'; this.pipFlame.lastElementChild!.textContent = `${fl}s`; this.b.attack.classList.toggle('lit', fl > 0); }

    // buttons
    const fp = p.drawn === 'ranged';
    const w = p.weapon;
    if (w !== c.weapon) { c.weapon = w; this.setIcon(this.b.attack, fp && this.mode !== 'desktop' ? ICON.fire_btn : ICON[w as WeaponId]); this.b.fire2.classList.toggle('off', !fp); }
    const other = fp ? p.melee : p.ranged ?? '';
    if (other !== c.swap) { c.swap = other; this.b.swap.classList.toggle('off', !p.ranged); if (other) this.setIcon(this.b.swap, ICON[other as WeaponId]); }
    const cd = p.skillCd[w] ?? 0;
    this.b.skill.style.setProperty('--cd', String(cd > 0 ? cd / WEAPON_DATA[w].skill.cooldown : 0));
    (this.b.skill.querySelector('.cdn') as HTMLElement).textContent = cd > 0 ? String(Math.ceil(cd)) : '';
    this.b.mount.classList.toggle('off', !this.canMount);
    for (let i = 0; i < 2; i++) {
      const q = this.quick[i], key = i ? 'q1' : 'q0', sig = q ? q.icon + q.n : '';
      if (sig !== c[key]) { c[key] = sig; const b = this.b[i ? 'use2' : 'use1']; b.classList.toggle('dim', !q || q.n <= 0); if (q) this.setIcon(b, q.icon); b.querySelector('.n')!.textContent = q && q.n > 0 ? String(q.n) : ''; }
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

    // banners, one at a time
    this.bannerT -= real;
    if (this.bannerT <= 0 && this.banners.length) {
      const [s, b, e, gold] = this.banners.shift()!;
      this.bannerEl.innerHTML = `<small>${s}</small><b>${b}</b>${e ? `<em>${e}</em>` : ''}`;
      this.bannerEl.className = 'banner' + (gold ? ' gold' : '');
      void this.bannerEl.offsetWidth; this.bannerEl.classList.add('show');
      this.bannerT = 3.7;
    }
    if (this.subT > 0) { this.subT -= real; if (this.subT <= 0) this.subEl.classList.remove('show'); }

    // zone line
    const zl = `${g.world.sky.daylight > 0.35 ? 'd' : 'n'}${g.zoneName}`;
    if (zl !== c.zone) { c.zone = zl; this.zoneEl.innerHTML = (zl[0] === 'd' ? ICON.sun : ICON.moon) + `<span>${g.zoneName}</span>`; }

    // quest tracker
    this.trkT -= real;
    if (this.trkT <= 0) { this.trkT = 0.35; this.drawTracker(); }

    // numbers
    for (const d of this.dmgs) {
      if (!d.on) continue;
      d.t += real;
      const u = d.t / d.life;
      if (u >= 1 || !this.project(d.x, d.y + u * 0.9 * d.rise, d.z)) { d.on = false; d.e.style.display = 'none'; continue; }
      const pop = u < 0.12 ? 0.6 + (u / 0.12) * 0.7 : 1.3 - Math.min(1, (u - 0.12) / 0.2) * 0.3;
      d.e.style.transform = `translate(${(_v.x + d.ox * (0.4 + u)).toFixed(1)}px,${_v.y.toFixed(1)}px) translate(-50%,-50%) scale(${pop.toFixed(2)})`;
      d.e.style.opacity = u > 0.7 ? String(1 - (u - 0.7) / 0.3) : '1';
    }

    // waypoint
    this.drawWaypoint();
    // minimap at half rate
    if ((this.mmT += real) > 0.05) { this.mmT = 0; this.drawMinimap(); }

    // retire unused tags
    for (let i = this.tagN; i < this.tags.length; i++) if (this.tags[i].used) { this.tags[i].used = false; this.tags[i].e.style.display = 'none'; }
    this.tagN = 0;
  }

  private setIcon(b: HTMLElement, svg: string): void { b.querySelector('svg')?.remove(); b.insertAdjacentHTML('afterbegin', svg); }

  private drawTracker(): void {
    const q = this.g.quests;
    const id = q.tracked;
    let html = '';
    if (id) {
      const a = q.describe(id);
      html = `<h4><small>${a.kind === 'main' ? 'The Last Ember' : a.kind === 'happening' ? 'Happening' : 'Quest'}</small>${a.name}</h4>` +
        (a.ready ? `<p><b>Return for your reward</b></p>` : a.objectives.map((o) => `<p class="${o.done ? 'done' : ''}">${o.text}${o.need > 1 ? ` <b>${o.have}/${o.need}</b>` : ''}</p>`).join(''));
    } else {
      // nothing in hand: say where the story goes next, and what stands between you and it
      const up = q.nextUp();
      if (up) {
        const s = this.g.sim.state, short = up.def.minLevel - s.level;
        html = '<h4><small>The Last Ember</small>' + up.def.name + '</h4>' + (up.low
          ? '<p>Opens at level ' + up.def.minLevel + (short === 1 ? ' <b>' + Math.max(1, xpToNext(s.level) - s.xp) + ' xp to go</b>' : '') + '</p>' +
            '<p>' + (up.side ? NPCS[up.side.giver].name + ' has work for you: ' + up.side.name : 'Bounties, courses and happenings all count') + '</p>'
          : '<p>Speak with ' + NPCS[up.def.giver].name + '</p>');
      }
    }
    if (html !== this.cache.trk) { this.cache.trk = html; this.trk.innerHTML = html; this.trk.style.display = html ? '' : 'none'; }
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

  private drawMinimap(): void {
    const g = this.g, ctx = this.mctx, s = this.mm.width, p = g.player.pos;
    const span = this.mode === 'desktop' ? 190 : 150; // metres across
    const src = (span / 500) * MAP_PX, k = s / span;
    ctx.fillStyle = g.world.under ? '#2a2630' : '#b9a97c';
    ctx.fillRect(0, 0, s, s);
    ctx.drawImage(g.world.under ? this.mapArtUnder : this.mapArt, mapX(p.x) - src / 2, mapX(p.z) - src / 2, src, src, 0, 0, s, s);
    const px = (x: number) => (x - p.x) * k + s / 2;
    const r = s * 0.5, u = s / 96;
    for (const d of this.dots) {
      let x = px(d.x) - r, y = px(d.z) - r;
      const far = Math.hypot(x, y) > r - 7 * u;
      if (far) { if (d.kind !== 'quest' && d.kind !== 'turnin') continue; const m = (r - 7 * u) / Math.hypot(x, y); x *= m; y *= m; }
      x += r; y += r;
      ctx.beginPath();
      if (d.kind === 'fire') { ctx.fillStyle = '#ff9a2e'; ctx.strokeStyle = '#2b2118'; ctx.lineWidth = u; ctx.arc(x, y, 3.4 * u, 0, 7); ctx.fill(); ctx.stroke(); }
      else if (d.kind === 'unlit') { ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 1.3 * u; ctx.arc(x, y, 3 * u, 0, 7); ctx.stroke(); }
      else if (d.kind === 'enemy' || d.kind === 'elite') { ctx.fillStyle = d.kind === 'elite' ? '#b0306a' : '#d8443a'; ctx.arc(x, y, (d.kind === 'elite' ? 3.6 : 2.4) * u, 0, 7); ctx.fill(); }
      else if (d.kind === 'npc') { ctx.fillStyle = '#3f8ad8'; ctx.strokeStyle = '#fff'; ctx.lineWidth = u; ctx.arc(x, y, 3 * u, 0, 7); ctx.fill(); ctx.stroke(); }
      else if (d.kind === 'quest' || d.kind === 'turnin') { ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 1.2 * u; ctx.moveTo(x, y - 5.5 * u); ctx.lineTo(x + 4.4 * u, y); ctx.lineTo(x, y + 5.5 * u); ctx.lineTo(x - 4.4 * u, y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      else { ctx.fillStyle = '#fff3d0'; ctx.strokeStyle = '#2b2118'; ctx.lineWidth = u; ctx.rect(x - 2.4 * u, y - 2.4 * u, 4.8 * u, 4.8 * u); ctx.fill(); ctx.stroke(); }
    }
    // view cone and the player's arrow (north is up; yaw 0 looks south)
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
