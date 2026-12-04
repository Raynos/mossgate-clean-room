// The big map: a page of the book. The zone is an ink drawing that takes paint where the land has woken
// (mapart.ts), with each country's name and levels written on it, a small drawing for every place found,
// and pins for you, fires, gates, folk, courses and the tracked goal. Drag to pan, pinch or wheel to zoom.
import { COURSES, FIRES, NPCS, POIS, ZONES, type CourseId, type NpcId, type PoiId } from '../data/roster';
import { WAYMARKS } from '../game/vias';
import { P, zoneAt } from '../world/layout';
import { COUNTRY_PAINT } from '../world/posts';
import { WICON } from './icons';
import { ZONE_LABELS } from './mapart';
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
  [mini('<path d="M4 17V9l6-6 6 6v8z" fill="#f6ecd0" stroke="#2b2118" stroke-width="1.5" stroke-linejoin="round"/>'), 'Place'],
  [mini('<path d="M6 17V3h9l-2 3.500 2 3.500H6" fill="#ffd23f" stroke="#2b2118" stroke-width="1.5" stroke-linejoin="round"/>'), 'Course'],
  [mini('<circle cx="10" cy="10" r="6.500" fill="none" stroke="#ffd23f" stroke-width="2.600"/><circle cx="10" cy="10" r="2" fill="#ffd23f"/>'), 'Your goal'],
];

interface Pt { x: number; y: number }

type ZoneKey = keyof typeof ZONES;
/** The index beside the map: each layer's countries in the order the story walks them. */
const INDEX: Record<Tab, ZoneKey[]> = {
  over: ['hollow', 'meadow', 'thicket', 'bog', 'quarry', 'ridge', 'downs'],
  under: ['roothalls', 'market', 'drowned', 'glowworm', 'barrowroads', 'deep', 'coldhearth'],
};
const UNDER_PAINT: Partial<Record<ZoneKey, number>> = { roothalls: 0x8a6a48, market: 0xe0a030, drowned: 0x4f8aa8, glowworm: 0x6fd0c0, barrowroads: 0x9a78b0, deep: 0x6a6e8a, coldhearth: 0xc9d2e0 };
const hex = (n: number): string => '#' + n.toString(16).padStart(6, '0');

export class MapWin extends Win {
  private tab: Tab;
  private cv: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private zoneEl: HTMLElement | null = null;
  private indexEl: HTMLElement | null = null;
  private indexSig = '';
  /** label boxes already on the page this frame: a later label that would cross one is left out */
  private boxes: number[] = [];
  private seats: { id: keyof typeof ZONES; x: number; y: number; size: number }[] = [];
  /** opens on the whole country, as a map is unfolded; the locate button goes to the hero */
  private zoom = 1;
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

  /** a place to open on (Windows.showOnMap sets it; the next map takes it) */
  static spot: { x: number; z: number; name: string } | null = null;
  private pin: { x: number; z: number; name: string } | null = null;

  constructor(host: WinHost) {
    super(host, 'map');
    const g = this.g;
    this.tab = g.world.under && this.underArt() ? 'under' : 'over';
    this.cx = g.player.pos.x;
    this.cz = g.player.pos.z;
    const s = MapWin.spot;
    MapWin.spot = null;
    if (s) {
      // the page opens wide enough to hold both the place and the hero, and no closer than a country's worth
      this.pin = s;
      const far = Math.max(Math.abs(s.x - g.player.pos.x), Math.abs(s.z - g.player.pos.z));
      this.cx = (s.x + g.player.pos.x) / 2; this.cz = (s.z + g.player.pos.z) / 2;
      this.zoom = clamp((HALF * 2) / (far * 1.5 + 60), 1.4, 3.4);
      if (this.zoom * far * 0.5 > HALF * 0.86) { this.cx = s.x; this.cz = s.z; }
    }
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
      body = `<div class="body wx-col"><div class="wx-row"><div class="wx-index"></div><div class="wx-map"><canvas></canvas><div class="wx-zone"></div>` +
        `<div class="wx-mapctl"><div class="btn plain" data-t="zin" aria-label="Zoom in">${WICON.plus}</div><div class="btn plain" data-t="zout" aria-label="Zoom out">${WICON.minus}</div><div class="btn plain" data-t="me" aria-label="Find me">${WICON.locate}</div></div></div></div>` +
        `<div class="wx-legend">${LEGEND.map(([i, t]) => `<span>${i}${t}</span>`).join('')}</div></div>`;
    }
    return header(this.mode, '<h2>Map</h2>', '', strip) + body;
  }

  protected override mounted(): void {
    this.cv = this.el.querySelector('canvas');
    this.zoneEl = this.el.querySelector('.wx-zone');
    this.zoneSig = '';
    this.indexEl = this.el.querySelector('.wx-index');
    this.indexSig = '';
    this.ctx = this.cv?.getContext('2d') ?? null;
    if (!this.cv) return;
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
    ctx.fillStyle = under ? '#2a2630' : '#d9c9a0';
    ctx.fillRect(0, 0, W, H);
    if (!under) {
      // the margins are paper too: a warm wash that darkens a little toward the window's edge, and a fine tooth
      const eg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.56);
      eg.addColorStop(0, 'rgba(176,138,78,0)'); eg.addColorStop(1, 'rgba(176,138,78,0.22)');
      ctx.fillStyle = eg; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(120,92,52,0.05)';
      for (let i = 0; i < 260; i++) { const h1 = Math.sin(i * 127.1) * 43758.5453, h2 = Math.sin(i * 311.7) * 43758.5453; ctx.fillRect((h1 - Math.floor(h1)) * W, (h2 - Math.floor(h2)) * H, 14 + (i % 5) * 9, 1); }
    }
    const art = under ? this.underArt() : g.hud.mapArt;
    const x0 = this.sx(-HALF), y0 = this.sy(-HALF), side = HALF * 2 * s;
    ctx.imageSmoothingEnabled = true;
    if (art) ctx.drawImage(art, x0, y0, side, side);
    // the page's border: a heavy rule and a fine one inside it
    ctx.strokeStyle = under ? 'rgba(232,226,208,0.5)' : 'rgba(58,40,28,0.8)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x0, y0, side, side);
    ctx.lineWidth = 1;
    ctx.strokeRect(x0 + 6, y0 + 6, side - 12, side - 12);
    this.boxes.length = 0;
    // the countries' names take their room first, and are written last, over everything
    this.seats.length = 0;
    // nothing is written under the window's own furniture: the zoom buttons, the place card and the compass
    // (a phone in portrait lays the three buttons in a row along the top, in the band of paper over the square map)
    if (this.mode === 'portrait') this.claim(W - 166 * this.u, 0, W, 60 * this.u); else this.claim(W - 66 * this.u, 0, W, 172 * this.u);
    this.claim(0, H - 78 * this.u, 190 * this.u, H);
    this.claim(W - 62 * this.u, H - 72 * this.u, W, H);
    if (!under) for (const zl of ZONE_LABELS) this.seat(ctx, zl.id, this.sx(zl.x), this.sy(zl.z), this.u, x0, y0, side);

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
    const labels = this.zoom >= 2;
    for (const id of st.pois) {
      if (id.startsWith('gate_') || ZONES[POIS[id].zone].layer !== layer) continue;
      const p = at(id);
      if (!p) continue;
      const x = this.sx(p.x), y = this.sy(p.z);
      this.place(ctx, id, x, y, u);
      if (labels) this.label(ctx, POIS[id as PoiId].name, x, y + 13 * u, u);
    }
    // courses with the medal won
    for (const id of Object.keys(COURSES) as CourseId[]) {
      if (ZONES[COURSES[id].zone].layer !== layer) continue;
      const p = at(id);
      if (!p) continue;
      this.flag(ctx, this.sx(p.x), this.sy(p.z), u, MEDAL[st.courses[id]?.medal ?? 0]);
    }
    // where a way round starts (the sluice walk's near end, for the Millrace flag): a short plank with two posts
    if (!under) for (const m of WAYMARKS) {
      const x = this.sx(m.dot.x), y = this.sy(m.dot.z);
      ctx.beginPath(); ctx.rect(x - 6 * u, y - 2 * u, 12 * u, 4 * u);
      ctx.fillStyle = '#e8d6a8'; ctx.fill(); ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 1.4 * u; ctx.stroke();
      ctx.beginPath(); for (const s of [-4, 4]) { ctx.moveTo(x + s * u, y - 5 * u); ctx.lineTo(x + s * u, y - 2 * u); } ctx.stroke();
      if (labels) this.label(ctx, m.name, x, y + 11 * u, u);
    }
    // folk and their marks
    for (const id of Object.keys(NPCS) as NpcId[]) {
      if (ZONES[NPCS[id].zone].layer !== layer) continue;
      const p = at(id);
      if (!p) continue;
      const x = this.sx(p.x), y = this.sy(p.z);
      const mk = log.markerFor(id);
      // with the whole zone in view, only folk who have something for you are marked
      if (this.zoom < 1.7 && mk === 'none') continue;
      ctx.beginPath(); ctx.arc(x, y, 4.4 * u, 0, Math.PI * 2);
      ctx.fillStyle = '#3f8ad8'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6 * u; ctx.stroke();
      if (mk !== 'none') this.mark(ctx, x, y - 11 * u, u, mk === 'yellow' || mk === 'grey' ? '!' : '?', mk === 'yellow' || mk === 'turnin' ? '#ffd23f' : '#d9d2c0');
      if (this.zoom >= 3.2) this.label(ctx, NPCS[id].name, x, y + 12 * u, u);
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
    // a place someone named on the channel: a rose ring that beats, and its name on a slip of paper above it
    const pin = this.pin;
    if (pin && !under) {
      const x = this.sx(pin.x), y = this.sy(pin.z), k = (Math.sin(this.t * 5) + 1) / 2;
      ctx.beginPath(); ctx.arc(x, y, (12 + k * 7) * u, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(160,40,80,${0.9 - k * 0.6})`; ctx.lineWidth = 3.4 * u; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 12 * u, 0, Math.PI * 2);
      ctx.strokeStyle = '#a02850'; ctx.lineWidth = 2.6 * u; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 13.6 * u, 0, Math.PI * 2);
      ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 1 * u; ctx.stroke();
      const text = pin.name.replace(/^the /, '');
      ctx.font = `italic 800 ${Math.round(13 * u)}px Alegreya, Georgia, serif`;
      const tw = ctx.measureText(text).width, bw = tw + 14 * u, bh = 20 * u;
      const bx = clamp(x - bw / 2, 4 * u, W - bw - 4 * u), by = y - 22 * u - bh < 4 * u ? y + 20 * u : y - 20 * u - bh;
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 5 * u);
      ctx.fillStyle = '#f7edd3'; ctx.fill(); ctx.strokeStyle = '#a02850'; ctx.lineWidth = 1.6 * u; ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#2b2118';
      ctx.fillText(text, bx + bw / 2, by + bh / 2 + 0.5 * u);
    }
    // each country's name, written across it, with the levels it asks for
    for (const seat of this.seats) this.country(ctx, seat.id, seat.x, seat.y, seat.size, st.zones.includes(seat.id));
    // you
    if (g.world.under === under) {
      const p = g.player.pos;
      ctx.save();
      ctx.translate(this.sx(p.x), this.sy(p.z));
      // a clear round of paper under the arrow, so in a crowd of marks which way you face still reads
      ctx.beginPath(); ctx.arc(0, 0, 14 * u, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(244, 233, 204, 0.86)'; ctx.fill();
      ctx.strokeStyle = 'rgba(43, 33, 24, 0.5)'; ctx.lineWidth = 1 * u; ctx.stroke();
      ctx.rotate(Math.PI - g.player.yaw);
      ctx.fillStyle = '#fff3d0'; ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 2 * u; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(0, -10 * u); ctx.lineTo(7 * u, 8 * u); ctx.lineTo(0, 3.6 * u); ctx.lineTo(-7 * u, 8 * u); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    if (!under) this.rose(ctx, W - 34 * u, H - 40 * u, u);
    this.drawZone();
    this.drawIndex();
  }

  /** Where a country's row takes the map: its name's seat above ground, the middle of its fires below. */
  private zoneSpot(id: ZoneKey): { x: number; z: number } | null {
    const zl = ZONE_LABELS.find((l) => l.id === id);
    if (zl) return { x: zl.x, z: zl.z };
    let x = 0, z = 0, n = 0;
    for (const f of this.g.world.fires.all()) if (FIRES[f.id].zone === id) { x += f.pos.x; z += f.pos.z; n++; }
    return n ? { x: x / n, z: z / n } : null;
  }

  /**
   * The index beside the map (a wide window has paper to spare either side of a square map): each country of this
   * layer with its colour, its levels, how many of its fires are lit, and which one you are in. A row takes the map
   * there. Rewritten only when what it says changes.
   */
  private drawIndex(): void {
    const e = this.indexEl;
    if (!e) return;
    const g = this.g, st = g.sim.state, under = this.tab === 'under';
    const here: string = g.zone;
    const rows = INDEX[this.tab].map((id) => {
      let lit = 0, all = 0;
      for (const f of g.world.fires.all()) if (FIRES[f.id].zone === id) { all++; if (f.lit) lit++; }
      return { id, lit, all, seen: st.zones.includes(id) };
    });
    const sig = this.tab + here + rows.map((r) => `${r.lit}${r.seen ? 's' : 'n'}`).join(',');
    if (sig === this.indexSig) return;
    this.indexSig = sig;
    e.innerHTML = `<h3>${under ? 'Under the hills' : 'The hills'}</h3>` + rows.map((r) => {
      const zd = ZONES[r.id], band = 'band' in zd && zd.band ? (zd.band[0] === zd.band[1] ? `Level ${zd.band[0]}` : `Levels ${zd.band[0]} to ${zd.band[1]}`) : 'A safe place';
      const paint = hex(COUNTRY_PAINT[r.id] ?? UNDER_PAINT[r.id] ?? 0x8a7a5a);
      const fires = r.all ? `<i class="${r.lit === r.all ? 'full' : ''}">${r.lit} of ${r.all} fires</i>` : '';
      return `<div class="row${r.id === here ? ' here' : ''}${r.seen ? '' : ' unseen'}" data-t="zone" data-id="${r.id}"><b style="background:${paint}"></b><span>${esc(zd.name)}<small>${r.seen ? band : `${band} · not yet walked`}</small></span>${fires}</div>`;
    }).join('');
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

  /** True if a box is free of every label drawn so far this frame; it is then taken. */
  private claim(x0: number, y0: number, x1: number, y1: number): boolean {
    const b = this.boxes;
    for (let i = 0; i < b.length; i += 4) if (x0 < b[i + 2] && x1 > b[i] && y0 < b[i + 3] && y1 > b[i + 1]) return false;
    b.push(x0, y0, x1, y1);
    return true;
  }

  private label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, u: number): void {
    ctx.font = `italic 700 ${Math.round(11.5 * u)}px Alegreya, Georgia, serif`;
    const w = ctx.measureText(text).width / 2 + 3 * u;
    // a place whose mark is off the window is not named; one at its edge is named wholly inside it
    if (x < -4 * u || x > this.W + 4 * u) return;
    x = clamp(x, w + 2 * u, this.W - w - 2 * u);
    if (!this.claim(x - w, y - 2 * u, x + w, y + 13 * u)) return;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.lineWidth = 3 * u; ctx.strokeStyle = 'rgba(247,237,211,0.92)'; ctx.lineJoin = 'round';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = '#2b2118'; ctx.fillText(text, x, y);
  }

  private countryFont(ctx: CanvasRenderingContext2D, size: number): void {
    ctx.font = `italic 800 ${Math.round(size)}px Alegreya, Georgia, serif`;
    const sp = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
    if ('letterSpacing' in sp) sp.letterSpacing = `${(size * 0.12).toFixed(1)}px`;
  }

  /** Finds room on the page for a country's name: kept inside the border, and never across another name. */
  private seat(ctx: CanvasRenderingContext2D, id: keyof typeof ZONES, x: number, y: number, u: number, x0: number, y0: number, side: number): void {
    const size = clamp(13 + this.zoom * 3, 16, 26) * u;
    ctx.save();
    this.countryFont(ctx, size);
    const w = ctx.measureText(ZONES[id].name).width / 2;
    ctx.restore();
    // a name stays inside what can be seen of the sheet: a country half off the window is named at the window's edge,
    // and one that is well off it is not named at all
    const far = Math.max(this.W, this.H) * 0.12;
    if (x < -far || x > this.W + far || y < -far || y > this.H + far) return;
    const l = Math.max(x0, 0), r = Math.min(x0 + side, this.W), t = Math.max(y0, 0), b = Math.min(y0 + side, this.H);
    if (r - l < w * 2 + 24 * u) return;
    x = clamp(x, l + w + 12 * u, r - w - 12 * u);
    y = clamp(y, t + size + 10 * u, b - size * 1.5 - 10 * u);
    for (const dy of [0, size * 1.9, -size * 1.9, size * 3.6, -size * 3.6]) {
      if (y + dy - size * 0.7 < t || y + dy + size * 1.3 > b) continue;
      if (!this.claim(x - w, y + dy - size * 0.7, x + w, y + dy + size * 1.3)) continue;
      this.seats.push({ id, x, y: y + dy, size });
      return;
    }
  }

  /** A country's name in the map-maker's hand, spaced wide, with its levels under it. Paler until you have been there. */
  private country(ctx: CanvasRenderingContext2D, id: keyof typeof ZONES, x: number, y: number, size: number, seen: boolean): void {
    const zd = ZONES[id];
    const sp = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.globalAlpha = seen ? 0.94 : 0.6;
    this.countryFont(ctx, size);
    ctx.lineWidth = size * 0.34; ctx.strokeStyle = 'rgba(244,234,208,0.92)';
    ctx.strokeText(zd.name, x, y);
    ctx.fillStyle = '#3a281c'; ctx.fillText(zd.name, x, y);
    const band = 'band' in zd && zd.band ? `LEVELS ${zd.band[0]}\u2013${zd.band[1]}` : 'A SAFE PLACE';
    // the levels under it: never under eleven pixels, and on a strip of bare paper so they read over hatching
    const bs = Math.max(11 * this.u, Math.round(size * 0.58));
    const by = y + size * 0.6 + bs * 0.66;
    ctx.font = `800 ${bs}px Nunito, system-ui, sans-serif`;
    if ('letterSpacing' in sp) sp.letterSpacing = `${(bs * 0.14).toFixed(1)}px`;
    const bw = ctx.measureText(band).width / 2 + bs * 0.5;
    ctx.fillStyle = 'rgba(244,234,208,0.86)';
    ctx.beginPath(); ctx.roundRect(x - bw, by - bs * 0.72, bw * 2, bs * 1.44, bs * 0.5); ctx.fill();
    ctx.lineWidth = bs * 0.3;
    ctx.strokeText(band, x, by);
    ctx.fillStyle = '#6a3c18'; ctx.fillText(band, x, by);
    if ('letterSpacing' in sp) sp.letterSpacing = '0px';
    ctx.restore();
  }

  /** A small drawing for a place you have found: what it is, at a glance. */
  private place(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, u: number): void {
    const r = 7 * u;
    ctx.save();
    ctx.translate(x, y);
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.lineWidth = 1.5 * u; ctx.strokeStyle = '#2b2118'; ctx.fillStyle = '#f6ecd0';
    const draw = (): void => { ctx.fill(); ctx.stroke(); };
    ctx.beginPath();
    if (/beacon|crag|tor|tower|tumbledown/.test(id)) {
      // a tower
      ctx.moveTo(-r * 0.45, r * 0.9); ctx.lineTo(-r * 0.36, -r * 0.7); ctx.lineTo(-r * 0.6, -r * 0.7); ctx.lineTo(-r * 0.6, -r * 1.15); ctx.lineTo(r * 0.6, -r * 1.15); ctx.lineTo(r * 0.6, -r * 0.7); ctx.lineTo(r * 0.36, -r * 0.7); ctx.lineTo(r * 0.45, r * 0.9); ctx.closePath();
      draw();
    } else if (/oak|canopy|dell|paddock|green/.test(id)) {
      // a great tree
      ctx.rect(-r * 0.14, 0, r * 0.28, r * 0.9); draw();
      ctx.beginPath(); ctx.arc(0, -r * 0.35, r * 0.8, 0, Math.PI * 2); ctx.fillStyle = '#a9c98c'; draw();
    } else if (/mill|pond|stones|sinkhole|steps|drowned/.test(id)) {
      // water: a ringed pool
      ctx.ellipse(0, 0, r, r * 0.66, 0, 0, Math.PI * 2); ctx.fillStyle = '#a8cfe4'; draw();
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.45, r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (/giant|quarry/.test(id)) {
      // a cut block, stood on end
      ctx.moveTo(-r * 0.7, r * 0.8); ctx.lineTo(-r * 0.55, -r * 0.9); ctx.lineTo(r * 0.5, -r * 1.0); ctx.lineTo(r * 0.75, r * 0.8); ctx.closePath(); ctx.fillStyle = '#e6dcc0'; draw();
      ctx.beginPath(); ctx.moveTo(r * 0.5, -r * 1.0); ctx.lineTo(r * 0.2, r * 0.8); ctx.stroke();
    } else if (/ring|wicks|barrow|hall|crossroads|hearth/.test(id)) {
      // a ring of stones
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; ctx.moveTo(Math.cos(a) * r * 0.8 + r * 0.22, Math.sin(a) * r * 0.6); ctx.arc(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.6, r * 0.22, 0, Math.PI * 2); }
      draw();
    } else {
      // a house
      ctx.moveTo(-r * 0.75, r * 0.8); ctx.lineTo(-r * 0.75, -r * 0.1); ctx.lineTo(0, -r * 0.95); ctx.lineTo(r * 0.75, -r * 0.1); ctx.lineTo(r * 0.75, r * 0.8); ctx.closePath();
      draw();
      ctx.beginPath(); ctx.moveTo(-r * 0.95, 0); ctx.lineTo(0, -r * 1.05); ctx.lineTo(r * 0.95, 0); ctx.stroke();
    }
    ctx.restore();
    this.claim(x - r, y - r, x + r, y + r);
  }

  /** North, in the corner of the page. */
  private rose(ctx: CanvasRenderingContext2D, x: number, y: number, u: number): void {
    const r = 15 * u;
    ctx.save();
    ctx.translate(x, y);
    ctx.lineJoin = 'round'; ctx.lineWidth = 1.4 * u; ctx.strokeStyle = '#2b2118';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = 'rgba(246,236,208,0.85)'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -r * 0.86); ctx.lineTo(r * 0.3, 0); ctx.lineTo(0, r * 0.86); ctx.lineTo(-r * 0.3, 0); ctx.closePath(); ctx.fillStyle = '#f6ecd0'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -r * 0.86); ctx.lineTo(r * 0.3, 0); ctx.lineTo(-r * 0.3, 0); ctx.closePath(); ctx.fillStyle = '#b0402c'; ctx.fill(); ctx.stroke();
    ctx.font = `800 ${Math.round(11 * u)}px Alegreya, Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#2b2118';
    ctx.fillText('N', 0, -r - 3 * u);
    ctx.restore();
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
      case 'zone': {
        const p = this.zoneSpot(t.dataset.id as ZoneKey);
        if (!p) return 'quiet';
        this.cx = p.x; this.cz = p.z;
        this.zoom = 2.4;
        this.hover = null;
        this.clampView();
        return;
      }
      default: return 'quiet';
    }
  }
}
