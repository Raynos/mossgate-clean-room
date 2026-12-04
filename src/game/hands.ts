// The hands: who owns the mouse on a desktop, and what a click does.
//
// - The weapon out and nothing open: the mouse is captured by the camera. A
//   left click on a prompt with no foe in reach uses it instead of swinging.
// - The weapon put away (X, or walking into a safe place), or Left Alt held:
//   the cursor is free. Right-drag turns the camera, a left click on a person
//   or a thing walks up to it and uses it, a click on the ground walks there,
//   a click on a foe draws the weapon and takes the mouse back.
// - When the last window or talk closes, the mouse goes back to the camera at
//   once; if the browser says no, a small "Click to return" waits, and the
//   click that takes the mouse back never swings.
//
// Phones and touch screens are untouched: nothing here runs for them but the
// safe-place holster, which their attack button undoes.
import * as THREE from 'three';
import { ZONES, type ZoneId } from '../data/roster';
import { ICON } from '../ui/icons';
import { esc } from '../ui/win-kit';
import '../ui/keys.css';
import type { Game } from './game';
import { cursorFree, isHostileNear, lockStep, pickOnScreen, sheatheOnEnter, showReturnHint, smartClick, stickToward, WalkWatch, wantLock, type ScreenPick } from './hands-rules';
import type { InteractDef, InteractPrompt } from './interact';

type Foe = Game['foes']['combat']['enemies'][number];
type Target = { kind: 'thing'; entry: InteractDef; prompt: InteractPrompt } | { kind: 'foe'; foe: Foe };
type Walk = { entry: InteractDef | null; x: number; z: number; watch: WalkWatch };

const _v = new THREE.Vector3(), _d = new THREE.Vector3();
const PICK_RANGE = 40;
const el = (cls: string, html = ''): HTMLElement => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; return e; };
const isSafe = (z: ZoneId): boolean => !ZONES[z]?.band;

export class Hands {
  /** the lock was wanted last frame (starts true: the very first lock needs a click on the page) */
  private wanted = true;
  private started = false;
  private safe = false;
  private walk: Walk | null = null;
  private hover: Target | null = null;
  private wasSheathed = false;
  private chipT = 0;
  private hint: HTMLElement;
  private tip: HTMLElement;
  private chip: HTMLElement;
  private cands: ScreenPick[] = [];
  private targets: Target[] = [];

  constructor(private g: Game, private isOpen: () => boolean) {
    this.hint = el('hk-hint', '<b>Click</b> to return');
    this.tip = el('hk-tip');
    this.chip = el('hk-chip', '<span><kbd>RMB</kbd> drag to look</span><span><kbd>LMB</kbd> walk, talk, use</span><span><kbd>X</kbd> draw</span>');
    g.ui.append(this.hint, this.tip, this.chip);
    g.input.smartClick = () => this.smart();
    g.input.onPick = (x, y) => this.pick(x, y);
  }

  /** The mouse belongs to a desktop player (not a phone, not fingers on a touch screen). */
  get desktop(): boolean { return this.g.hud.mode === 'desktop' && !this.g.input.touch; }

  update(real: number): void {
    const g = this.g, inp = g.input, p = g.player;
    const hudHidden = g.hud.layer.classList.contains('hide');
    const open = this.isOpen();

    // safe places put the weapon away; a foe that turns on you draws it again
    if (!this.started) {
      if (g.time > 0.6 && !hudHidden && !p.override) { this.started = true; this.safe = isSafe(g.zone); if (this.safe && !this.fighting(30)) p.sheathe(true); }
    } else {
      const now = isSafe(g.zone);
      if (sheatheOnEnter(this.safe, now) && !this.fighting(30)) p.sheathe(true);
      this.safe = now;
    }
    if (p.sheathed && this.fighting(22)) p.sheathe(false);

    const desktop = this.desktop;
    const s = { desktop, open, sheathed: p.sheathed, alt: inp.alt, dead: !p.alive };
    inp.cursor = cursorFree(s);
    inp.rmbAim = desktop && !!p.ranged;
    if (!inp.cursor) inp.dragging = false;

    // the lock follows what is wanted; a fall leaves it as it is
    if (p.alive) {
      const want = wantLock(s);
      const step = lockStep(this.wanted, want, inp.locked);
      if (step === 'lock') inp.lockNow();
      else if (step === 'unlock') inp.unlockPointer();
      this.wanted = want;
    }
    const hint = desktop && !open && !hudHidden && showReturnHint(this.wanted, inp.locked, inp.lockRefused, inp.lockAsked ? performance.now() - inp.lockAsked : Infinity);
    this.hint.classList.toggle('on', hint);

    // the free cursor: what it points at, and walking to where it clicked
    const free = inp.cursor && !hudHidden;
    this.hover = free && !inp.dragging && inp.mouse.seen ? this.find(inp.mouse.x, inp.mouse.y, !p.sheathed) : null;
    this.drawTip();
    document.body.classList.toggle('hk-free', free);
    document.body.classList.toggle('hk-point', !!this.hover);
    document.body.classList.toggle('hk-drag', free && inp.dragging);
    if (this.walk) this.stepWalk(real, open);

    // a word on the free cursor, each time the weapon goes away
    if (p.sheathed && !this.wasSheathed) this.chipT = 6;
    this.wasSheathed = p.sheathed;
    this.chipT = free && p.sheathed ? this.chipT - real : 0;
    this.chip.classList.toggle('on', this.chipT > 0);
  }

  // ------------------------------------------------------------ clicks
  /** Left click with the mouse captured: use the prompt, unless a foe in reach wants the swing. */
  private smart(): boolean {
    const g = this.g, cur = g.interact.current;
    if (!cur) return false;
    const pos = g.player.pos;
    const hostile = g.foes.combat.enemies.some((e) => isHostileNear(e, pos.x, pos.z));
    return smartClick(true, hostile);
  }

  /** Left click on the world with the cursor free. */
  private pick(x: number, y: number): void {
    const g = this.g, p = g.player;
    if (this.isOpen() || g.hud.layer.classList.contains('hide') || !p.alive) return;
    const t = this.find(x, y, !p.sheathed);
    this.stopWalk();
    if (t?.kind === 'thing') {
      if (g.interact.inReach(t.entry)) { g.interact.use(t.entry); return; }
      this.walk = { entry: t.entry, x: t.entry.x, z: t.entry.z, watch: new WalkWatch() };
      return;
    }
    if (t?.kind === 'foe') {
      // a foe: out comes the weapon, the camera turns to it, and the mouse is the camera's again
      p.sheathe(false);
      const yaw = Math.atan2(t.foe.x - p.pos.x, t.foe.z - p.pos.z);
      g.cam.face(yaw, g.cam.pitch);
      p.yaw = yaw;
      g.input.cursor = false;
      g.input.lockNow();
      this.wanted = true;
      return;
    }
    if (!p.sheathed) return; // Alt's cursor is for the HUD and for folk, not for walking
    const at = this.ground(x, y);
    if (at && Math.hypot(at.x - p.pos.x, at.z - p.pos.z) > 0.8) this.walk = { entry: null, x: at.x, z: at.z, watch: new WalkWatch() };
  }

  private stepWalk(real: number, open: boolean): void {
    const g = this.g, p = g.player, w = this.walk!;
    if (open || g.input.keyMove || !g.input.cursor || !p.alive || p.frozen || p.override) { this.stopWalk(); return; }
    if (w.entry) {
      w.x = w.entry.x; w.z = w.entry.z;
      if (g.interact.inReach(w.entry)) { this.stopWalk(); g.interact.use(w.entry); return; }
    }
    const dx = w.x - p.pos.x, dz = w.z - p.pos.z, dist = Math.hypot(dx, dz);
    if ((!w.entry && dist < 0.6) || !w.watch.step(dist, real)) { this.stopWalk(); return; }
    g.input.steer = stickToward(dx, dz, g.cam.flat.x, g.cam.flat.z);
  }

  private stopWalk(): void { this.walk = null; this.g.input.steer = null; }

  // ------------------------------------------------------------ pointing
  private fighting(r: number): boolean {
    const pos = this.g.player.pos;
    return this.g.foes.combat.enemies.some((e) => isHostileNear(e, pos.x, pos.z, r));
  }

  /** Where a thing is on the screen, or false behind the camera or hidden behind the world. */
  private onScreen(x: number, y: number, z: number, out: ScreenPick): boolean {
    const cam = this.g.engine.camera;
    _v.set(x, y, z);
    const dist = _v.distanceTo(cam.position);
    _v.project(cam);
    if (_v.z > 1 || _v.z < -1) return false;
    out.sx = (_v.x * 0.5 + 0.5) * window.innerWidth;
    out.sy = (-_v.y * 0.5 + 0.5) * window.innerHeight;
    out.dist = dist;
    return true;
  }

  private visible(x: number, y: number, z: number): boolean {
    const c = this.g.engine.camera.position;
    _d.set(x - c.x, y - c.y, z - c.z);
    const d = _d.length();
    _d.multiplyScalar(1 / d);
    return this.g.physics.raycast(c.x, c.y, c.z, _d.x, _d.y, _d.z, d) > d - 1.1;
  }

  /** The person, thing or foe under the cursor. `thingsOnly` leaves foes out (Alt's cursor, weapon out). */
  private find(mx: number, my: number, thingsOnly: boolean): Target | null {
    const g = this.g, pos = g.player.pos, cands = this.cands, targets = this.targets;
    cands.length = 0; targets.length = 0;
    const add = (t: Target, x: number, y: number, z: number): void => {
      const c: ScreenPick = { sx: 0, sy: 0, dist: 0 };
      if (this.onScreen(x, y, z, c)) { cands.push(c); targets.push(t); }
    };
    for (const s of g.interact.around(pos.x, pos.z, PICK_RANGE)) add({ kind: 'thing', entry: s.entry, prompt: s.prompt }, s.entry.x, s.entry.y + 1, s.entry.z);
    if (!thingsOnly) {
      for (const e of g.foes.combat.enemies) {
        if (e.hidden || e.state === 'dead' || e.state === 'spawn' || (e.x - pos.x) ** 2 + (e.z - pos.z) ** 2 > PICK_RANGE * PICK_RANGE) continue;
        add({ kind: 'foe', foe: e }, e.x, e.y + e.height * 0.55, e.z);
      }
    }
    // nearest on screen first; the first one the world does not hide wins
    while (cands.length) {
      const i = pickOnScreen(cands, mx, my);
      if (i < 0) return null;
      const t = targets[i];
      const [x, y, z] = t.kind === 'thing' ? [t.entry.x, t.entry.y + 1, t.entry.z] : [t.foe.x, t.foe.y + t.foe.height * 0.55, t.foe.z];
      if (this.visible(x, y, z)) return t;
      cands.splice(i, 1); targets.splice(i, 1);
    }
    return null;
  }

  /** The ground under the cursor, or null (sky, or too far). */
  private ground(mx: number, my: number): { x: number; z: number } | null {
    const cam = this.g.engine.camera;
    _d.set((mx / window.innerWidth) * 2 - 1, -(my / window.innerHeight) * 2 + 1, 0.5).unproject(cam).sub(cam.position).normalize();
    const max = 70, d = this.g.physics.raycast(cam.position.x, cam.position.y, cam.position.z, _d.x, _d.y, _d.z, max);
    if (d >= max) return null;
    return { x: cam.position.x + _d.x * d, z: cam.position.z + _d.z * d };
  }

  private tipSig = '';
  private drawTip(): void {
    const t = this.hover, inp = this.g.input;
    this.tip.classList.toggle('on', !!t);
    if (!t) { this.tipSig = ''; return; }
    const sig = t.kind === 'thing' ? `t|${t.prompt.label}|${t.prompt.sub ?? ''}|${t.prompt.icon ?? ''}` : `f|${t.foe.name}|${t.foe.level}`;
    if (sig !== this.tipSig) {
      this.tipSig = sig;
      this.tip.className = 'hk-tip on' + (t.kind === 'foe' ? ' hk-foe' : '');
      this.tip.innerHTML = t.kind === 'thing'
        ? `<i>${ICON[t.prompt.icon ?? 'interact']}</i><b>${esc(t.prompt.label)}</b>${t.prompt.sub ? `<small>${esc(t.prompt.sub)}</small>` : ''}`
        : `<i>${ICON.skull}</i><b>${esc(t.foe.name)}</b><small>Level ${t.foe.level} · click to fight</small>`;
    }
    this.tip.style.transform = `translate(${Math.round(inp.mouse.x + 18)}px,${Math.round(inp.mouse.y + 16)}px)`;
  }

  /** For tests and tools: what the free cursor points at now, and whether a walk is on. */
  get state(): { hover: string | null; walking: boolean; wanted: boolean } {
    const h = this.hover;
    return { hover: h ? (h.kind === 'thing' ? h.entry.id : `foe:${h.foe.name}`) : null, walking: !!this.walk, wanted: this.wanted };
  }
}
