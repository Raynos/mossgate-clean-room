// The big map: the painted zone, veiled where the land still sleeps, with
// pins for you, fires, gates, places, folk, courses and the tracked goal.
// Drag to pan, pinch or wheel to zoom.
import { COURSES, NPCS, POIS, ZONES, type CourseId, type NpcId, type PoiId } from '../data/roster';
import { P, zoneAt } from '../world/layout';
import { WICON } from './icons';
import { clamp, empty, esc, header, tabs, Win, type TapKind, type WinHost } from './win-kit';

type Tab = 'over' | 'under';
const HALF = 250;
const ZMIN = 1, ZMAX = 7;
const GATES = [['gate_north', 'North Gate'], ['gate_south', 'South Gate'], ['gate_east', 'East Gate'], ['gate_west', 'West Gate']] as const;
const MEDAL = ['#fff3d0', '#c98a4a', '#c9d0d6', '#ffd23f'];

const mini = (inner: string): string => `<svg viewBox="0 0 20 20">${inner}</svg>`;
const LEGEND: [string, string][] = [
  [mini('<path d="M10 2 16 17 10 13.5 4 17z" fill="#fff3d0" stroke="#2b2118" stroke-width="1.6" stroke-linejoin="round"/>'), 'You'],
  [mini('<circle cx="10" cy="10" r="5.5" fill="#ff9a2e" stroke="#2b2118" stroke-width="1.6"/>'), 'Lit fire'],
  [mini('<circle cx="10" cy="10" r="5" fill="none" stroke="#4a3a2a" stroke-width="2"/>'), 'Cold fire'],
  [mini('<circle cx="10" cy="10" r="5" fill="#3f8ad8" stroke="#fff" stroke-width="1.6"/>'), 'Folk'],
  [mini('<path d="M10 3 15 10 10 17 5 10z" fill="#fff3d0" stroke="#2b2118" stroke-width="1.5"/>'), 'Place'],
  [mini('<path d="M6 17V3h9l-2 3.500 2 3.500H6" fill="#ffd23f" stroke="#2b2118" stroke-width="1.5" stroke-linejoin="round"/>'), 'Course'],
  [mini('<circle cx="10" cy="10" r="6.500" fill="none" stroke="#ffd23f" stroke-width="2.600"/><circle cx="10" cy="10" r="2" fill="#ffd23f"/>'), 'Your goal'],
];

interface Pt { x: number; y: number }

export class MapWin extends Win {
  private tab: Tab;
  private cv: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private zoneEl: HTMLElement | null = null;
  private veil: HTMLCanvasElement | null = null;
  private zoom = 2.2;
  private cx = 0;
  private cz = 0;
  private W = 1;
  private H = 1;
  private ptrs = new Map<number, Pt>();
  private pinch: { d: number; zoom: number; wx: number; wz: number } | null = null;
  private hover: Pt | null = null;
  private t = 0;
  private zoneSig = '';
  private u = 0;

  constructor(host: WinHost) {
    super(host, 'map');
    const g = this.g;
    this.tab = g.world.under && this.underArt() ? 'under' : 'over';
    this.cx = g.player.pos.x;
    this.cz = g.player.pos.z;
  }

  private underArt(): HTMLCanvasElement | null {
    if (!this.g.sim.hasFlag('fell_the_way_down')) return null;
    return (this.g.hud as unknown as { mapArtUnder?: HTMLCanvasElement }).mapArtUnder ?? null;
  }

  protected html(): string {
    const strip = tabs([['over', 'The hills'], ['under', 'Under the hills']], this.tab);
    let body: string;
    if (this.tab === 'under' && !this.underArt()) {
      const msg = this.g.sim.hasFlag('fell_the_way_down')
        ? 'The country under the hills is still being charted. Wren says the root-folk draw maps in chalk, and chalk smudges.'
        : 'You have not found the way down yet.';
      body = `<div class="body"><div class="scroll">${empty(msg)}</div></div>`;
    } else {
      body = `<div class="body wx-col"><div class="wx-map"><canvas></canvas><div class="wx-zone"></div>` +
        `<div class="wx-mapctl"><div class="btn plain" data-t="zin" aria-label="Zoom in">${WICON.plus}</div><div class="btn plain" data-t="zout" aria-label="Zoom out">${WICON.minus}</div><div class="btn plain" data-t="me" aria-label="Find me">${WICON.locate}</div></div></div>` +
        `<div class="wx-legend">${LEGEND.map(([i, t]) => `<span>${i}${t}</span>`).join('')}</div></div>`;
    }
    return header(this.mode, '<h2>Map</h2>', '', strip) + body;
  }

  protected override mounted(): void {
    this.cv = this.el.querySelector('canvas');
    this.zoneEl = this.el.querySelector('.wx-zone');
    this.zoneSig = '';
    this.ctx = this.cv?.getContext('2d') ?? null;
    if (!this.cv) return;
    if (!this.veil && this.tab === 'over') this.veil = this.buildVeil();
    const cv = this.cv;
    const pos = (e: PointerEvent | WheelEvent): Pt => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { cv.setPointerCapture(e.pointerId); } catch { /* fine */ }
      const p = pos(e);
      this.ptrs.set(e.pointerId, p);
      this.hover = p;
      if (this.ptrs.size === 2) this.startPinch();
    });
    cv.addEventListener('pointermove', (e) => {
      const p = pos(e);
      const old = this.ptrs.get(e.pointerId);
      if (e.pointerType === 'mouse' || old) this.hover = p;
      if (!old) return;
      this.ptrs.set(e.pointerId, p);
      if (this.ptrs.size === 1) {
        const s = this.scale();
        this.cx -= (p.x - old.x) / s;
        this.cz -= (p.y - old.y) / s;
      } else if (this.pinch) this.movePinch();
      this.clampView();
    });
    const up = (e: PointerEvent): void => {
      this.ptrs.delete(e.pointerId);
      if (this.ptrs.size < 2) this.pinch = null;
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') this.hover = null; });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); this.zoomAt(pos(e), Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
  }

  // ------------------------------------------------------------ view
  private scale(z = this.zoom): number { return (Math.min(this.W, this.H) / (HALF * 2)) * z; }
  private sx(x: number): number { return this.W / 2 + (x - this.cx) * this.scale(); }
  private sy(z: number): number { return this.H / 2 + (z - this.cz) * this.scale(); }

  private clampView(): void {
    const s = this.scale();
    const hx = this.W / 2 / s, hz = this.H / 2 / s;
    this.cx = hx >= HALF ? 0 : clamp(this.cx, -HALF + hx, HALF - hx);
    this.cz = hz >= HALF ? 0 : clamp(this.cz, -HALF + hz, HALF - hz);
  }

  private zoomAt(p: Pt, f: number): void {
    const s0 = this.scale();
    const wx = this.cx + (p.x - this.W / 2) / s0, wz = this.cz + (p.y - this.H / 2) / s0;
    this.zoom = clamp(this.zoom * f, ZMIN, ZMAX);
    const s1 = this.scale();
    this.cx = wx - (p.x - this.W / 2) / s1;
    this.cz = wz - (p.y - this.H / 2) / s1;
    this.clampView();
  }

  private startPinch(): void {
    const [a, b] = [...this.ptrs.values()];
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, s = this.scale();
    this.pinch = { d: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), zoom: this.zoom, wx: this.cx + (mx - this.W / 2) / s, wz: this.cz + (my - this.H / 2) / s };
  }

  private movePinch(): void {
    const pc = this.pinch!;
    const [a, b] = [...this.ptrs.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    this.zoom = clamp(pc.zoom * (d / pc.d), ZMIN, ZMAX);
    const s = this.scale();
    this.cx = pc.wx - (mx - this.W / 2) / s;
    this.cz = pc.wz - (my - this.H / 2) / s;
  }

  /** Soft blue-grey mist where the land has not woken, sampled on a coarse grid. */
  private buildVeil(): HTMLCanvasElement {
    const N = 64;
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const x2 = c.getContext('2d')!;
    const img = x2.createImageData(N, N);
    const map = this.g.world.map;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = -HALF + ((i + 0.5) / N) * HALF * 2, z = -HALF + ((j + 0.5) / N) * HALF * 2;
      let a = clamp((0.6 - map.wakeAt(x, z)) / 0.6, 0, 1);
      a = a * a * (3 - 2 * a);
      const n = Math.sin(i * 1.7 + j * 0.6) * Math.sin(j * 1.3 - i * 0.4);
      const o = (j * N + i) * 4;
      img.data[o] = 150; img.data[o + 1] = 162; img.data[o + 2] = 178;
      img.data[o + 3] = Math.round(a * (0.62 + n * 0.08) * 255);
    }
    x2.putImageData(img, 0, 0);
    return c;
  }

  // ------------------------------------------------------------ frame
  override update(real: number): void {
    this.t += real;
    this.draw();
  }

  private draw(): void {
    const cv = this.cv, ctx = this.ctx;
    if (!cv || !ctx || !cv.isConnected) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const W = cv.clientWidth, H = cv.clientHeight;
    if (W < 2 || H < 2) return;
    if (W !== this.W || H !== this.H) { this.W = W; this.H = H; this.u = 0; this.clampView(); }
    if (!this.u) this.u = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 10) / 10;
    const bw = Math.round(W * dpr), bh = Math.round(H * dpr);
    if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const under = this.tab === 'under';
    const g = this.g, s = this.scale();
    ctx.fillStyle = under ? '#2a2630' : '#c9b98a';
    ctx.fillRect(0, 0, W, H);
    const art = under ? this.underArt() : g.hud.mapArt;
    const x0 = this.sx(-HALF), y0 = this.sy(-HALF), side = HALF * 2 * s;
    ctx.imageSmoothingEnabled = true;
    if (art) ctx.drawImage(art, x0, y0, side, side);
    if (!under && this.veil) ctx.drawImage(this.veil, x0, y0, side, side);
    // a soft ink edge round the parchment
    ctx.strokeStyle = 'rgba(43,33,24,0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x0, y0, side, side);

    const u = this.u;
    const layer = under ? 'under' : 'over';
    const st = g.sim.state, log = g.quests;
    const at = (id: string): { x: number; z: number } | null => { const p = g.locate(id); return p ? { x: p.x, z: p.z } : null; };

    // gates
    if (!under) for (const [k] of GATES) this.gate(ctx, this.sx(P[k][0]), this.sy(P[k][1]), u);
    // fires
    for (const f of g.world.fires.all()) {
      if (f.under !== under) continue;
      const x = this.sx(f.pos.x), y = this.sy(f.pos.z), r = (f.kind === 'beacon' ? 6.5 : 4.6) * u;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      if (f.lit) {
        ctx.save();
        ctx.shadowColor = 'rgba(255,170,60,0.9)';
        ctx.shadowBlur = 10 * u;
        ctx.fillStyle = '#ff9a2e';
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 1.6 * u; ctx.stroke();
      } else {
        ctx.strokeStyle = under ? '#d8cfc0' : '#4a3a2a'; ctx.lineWidth = 2 * u; ctx.stroke();
      }
    }
    // discovered places
    const labels = this.zoom >= 2.6;
    for (const id of st.pois) {
      if (id.startsWith('gate_') || ZONES[POIS[id].zone].layer !== layer) continue;
      const p = at(id);
      if (!p) continue;
      const x = this.sx(p.x), y = this.sy(p.z);
      this.diamond(ctx, x, y, 4.6 * u, '#fff3d0');
      if (labels) this.label(ctx, POIS[id as PoiId].name, x, y + 12 * u, u);
    }
    // courses with the medal won
    for (const id of Object.keys(COURSES) as CourseId[]) {
      if (ZONES[COURSES[id].zone].layer !== layer) continue;
      const p = at(id);
      if (!p) continue;
      this.flag(ctx, this.sx(p.x), this.sy(p.z), u, MEDAL[st.courses[id]?.medal ?? 0]);
    }
    // folk and their marks
    for (const id of Object.keys(NPCS) as NpcId[]) {
      if (ZONES[NPCS[id].zone].layer !== layer) continue;
      const p = at(id);
      if (!p) continue;
      const x = this.sx(p.x), y = this.sy(p.z);
      ctx.beginPath(); ctx.arc(x, y, 4.4 * u, 0, Math.PI * 2);
      ctx.fillStyle = '#3f8ad8'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6 * u; ctx.stroke();
      const mk = log.markerFor(id);
      if (mk !== 'none') this.mark(ctx, x, y - 11 * u, u, mk === 'yellow' || mk === 'grey' ? '!' : '?', mk === 'yellow' || mk === 'turnin' ? '#ffd23f' : '#d9d2c0');
      if (labels) this.label(ctx, NPCS[id].name, x, y + 12 * u, u);
    }
    // the tracked quest's goal, pulsing
    const wp = log.currentWaypoint();
    const wpos = wp ? g.locate(wp) : null;
    const wpLayer = wp && (wp in NPCS ? ZONES[NPCS[wp as NpcId].zone].layer : wp in POIS ? ZONES[POIS[wp as PoiId].zone].layer : 'over');
    if (wpos && wpLayer === layer) {
      const x = this.sx(wpos.x), y = this.sy(wpos.z), k = (Math.sin(this.t * 4) + 1) / 2;
      ctx.beginPath(); ctx.arc(x, y, (9 + k * 5) * u, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,210,63,${0.95 - k * 0.55})`; ctx.lineWidth = 3 * u; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 9 * u, 0, Math.PI * 2);
      ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 1.2 * u; ctx.stroke();
    }
    // you
    if (g.world.under === under) {
      const p = g.player.pos;
      ctx.save();
      ctx.translate(this.sx(p.x), this.sy(p.z));
      ctx.rotate(Math.PI - g.player.yaw);
      ctx.fillStyle = '#fff3d0'; ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 2 * u; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(0, -10 * u); ctx.lineTo(7 * u, 8 * u); ctx.lineTo(0, 3.6 * u); ctx.lineTo(-7 * u, 8 * u); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    this.drawZone();
  }

  private drawZone(): void {
    const e = this.zoneEl;
    if (!e) return;
    const g = this.g;
    let x: number, z: number;
    if (this.hover) { const s = this.scale(); x = this.cx + (this.hover.x - this.W / 2) / s; z = this.cz + (this.hover.y - this.H / 2) / s; }
    else { x = g.player.pos.x; z = g.player.pos.z; }
    let sig = '', html = '';
    if (this.tab === 'under') { sig = 'under'; html = 'Under the hills<small>Root halls, caves and old roads</small>'; }
    else if (Math.abs(x) <= HALF && Math.abs(z) <= HALF) {
      const id = zoneAt(x, z), zd = ZONES[id];
      const band = 'band' in zd && zd.band ? `Levels ${zd.band[0]}–${zd.band[1]}` : 'A safe place';
      const seen = g.sim.state.zones.includes(id);
      sig = id + seen;
      html = `${esc(zd.name)}<small>${band}${seen ? '' : ' · not yet visited'}</small>`;
    }
    if (sig === this.zoneSig) return;
    this.zoneSig = sig;
    e.innerHTML = html;
    e.style.display = html ? '' : 'none';
  }

  // ------------------------------------------------------------ pins
  private gate(ctx: CanvasRenderingContext2D, x: number, y: number, u: number): void {
    const w = 7 * u, h = 8 * u;
    ctx.beginPath();
    ctx.moveTo(x - w, y + h * 0.6);
    ctx.lineTo(x - w, y - h * 0.1);
    ctx.arc(x, y - h * 0.1, w, Math.PI, 0);
    ctx.lineTo(x + w, y + h * 0.6);
    ctx.closePath();
    ctx.fillStyle = '#e8d6a8'; ctx.fill();
    ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 1.8 * u; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - h * 0.2); ctx.lineTo(x, y + h * 0.6); ctx.stroke();
  }

  private diamond(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string): void {
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.25); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r * 1.25); ctx.lineTo(x - r, y); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = '#2b2118'; ctx.lineWidth = r * 0.34; ctx.stroke();
  }

  private flag(ctx: CanvasRenderingContext2D, x: number, y: number, u: number, fill: string): void {
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 4 * u, y + 7 * u); ctx.lineTo(x - 4 * u, y - 8 * u);
    ctx.lineTo(x + 6 * u, y - 8 * u); ctx.lineTo(x + 3.6 * u, y - 4.5 * u); ctx.lineTo(x + 6 * u, y - 1 * u); ctx.lineTo(x - 4 * u, y - 1 * u);
    ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 1.6 * u; ctx.stroke();
  }

  private mark(ctx: CanvasRenderingContext2D, x: number, y: number, u: number, ch: string, fill: string): void {
    ctx.font = `800 ${Math.round(15 * u)}px Nunito, system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 3.4 * u; ctx.strokeStyle = '#2b2118'; ctx.strokeText(ch, x, y);
    ctx.fillStyle = fill; ctx.fillText(ch, x, y);
  }

  private label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, u: number): void {
    ctx.font = `italic 700 ${Math.round(11.5 * u)}px Alegreya, Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.lineWidth = 3 * u; ctx.strokeStyle = 'rgba(247,237,211,0.92)'; ctx.lineJoin = 'round';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = '#2b2118'; ctx.fillText(text, x, y);
  }

  // ------------------------------------------------------------ taps
  protected onTap(t: HTMLElement, _k: TapKind): void | 'quiet' {
    const mid = { x: this.W / 2, y: this.H / 2 };
    switch (t.dataset.t) {
      case 'tab': {
        const next = t.dataset.id as Tab;
        if (next === this.tab) return 'quiet';
        this.tab = next;
        this.hover = null;
        this.render();
        return;
      }
      case 'zin': this.zoomAt(mid, 1.5); return;
      case 'zout': this.zoomAt(mid, 1 / 1.5); return;
      case 'me': {
        const p = this.g.player.pos;
        this.cx = p.x; this.cz = p.z;
        if (this.zoom < 2.2) this.zoom = 2.2;
        this.hover = null;
        this.clampView();
        return;
      }
      default: return 'quiet';
    }
  }
}
