// One input state fed by touch, keyboard, mouse and gamepad. The HUD binds
// its on-screen buttons into it; the game only ever reads this.
export type Btn =
  | 'attack' | 'heavy' | 'skill' | 'jump' | 'dodge' | 'interact' | 'sprint'
  | 'swap'      // draw / holster the ranged weapon
  | 'mount' | 'use1' | 'use2' | 'map' | 'bag' | 'quests' | 'menu' | 'char';

const KEYS: Record<string, Btn> = {
  Space: 'jump', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyE: 'interact', KeyQ: 'skill', KeyR: 'swap', KeyF: 'mount',
  Digit1: 'use1', Digit2: 'use2', KeyM: 'map', Tab: 'map', KeyB: 'bag', KeyI: 'bag', KeyJ: 'quests', KeyL: 'quests', Escape: 'menu', KeyC: 'char',
};

export interface Settings {
  /** look sensitivity multipliers */
  sensTouch: number; sensMouse: number; sensAim: number;
  invertY: boolean;
  aimAssist: boolean;
  gyro: boolean;
}

export class Input {
  /** -1..1; x right, y forward */
  moveX = 0; moveY = 0;
  /** radians to turn this frame (yaw right-positive, pitch up-positive); read then cleared by endFrame */
  lookX = 0; lookY = 0;
  /** true once any touch has been seen */
  touch = false;
  /** a finger is on the look pad or dragging the fire button */
  looking = false;
  /** pointer lock is held (desktop action camera) */
  locked = false;
  /** UI is open: gameplay input is swallowed */
  blocked = false;
  /** first-person aiming: slower, finer look */
  aiming = false;
  settings: Settings = { sensTouch: 1, sensMouse: 1, sensAim: 1, invertY: false, aimAssist: true, gyro: false };
  /** the floating stick, for the HUD to draw: centre and knob in px, and whether it is down */
  stick = { on: false, cx: 0, cy: 0, x: 0, y: 0 };
  /** scripted movement for automated play-tests: overrides the stick */
  auto: { x: number; y: number } | null = null;
  /** wheel steps since last frame (desktop zoom) */
  wheel = 0;

  private held = new Set<Btn>();
  private down = new Set<Btn>();
  private up = new Set<Btn>();
  private since = new Map<Btn, number>();
  private keys = new Set<string>();
  private stickId = -1;
  private lookId = -1;
  private lookLast = { x: 0, y: 0, t: 0 };
  private fireIds = new Map<number, { x: number; y: number; t: number; btn: Btn }>();
  private now = 0;
  private gyroLast: { a: number; b: number } | null = null;

  constructor(root: HTMLElement, private canvas: HTMLCanvasElement) {
    const opts = { passive: false } as AddEventListenerOptions;
    root.addEventListener('pointerdown', (e) => this.onDown(e), opts);
    window.addEventListener('pointermove', (e) => this.onMove(e), opts);
    window.addEventListener('pointerup', (e) => this.onUp(e), opts);
    window.addEventListener('pointercancel', (e) => this.onUp(e), opts);
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    window.addEventListener('blur', () => { this.keys.clear(); for (const b of [...this.held]) this.release(b); });
    window.addEventListener('wheel', (e) => { if (!this.blocked) this.wheel += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === this.canvas; });
    // iOS Safari: no pinch, no double-tap zoom, no long-press menu, no rubber band
    for (const ev of ['gesturestart', 'gesturechange', 'contextmenu', 'dblclick']) document.addEventListener(ev, (e) => e.preventDefault(), opts);
    document.addEventListener('touchmove', (e) => { if (!(e.target as HTMLElement).closest?.('.scroll')) e.preventDefault(); }, opts);
    window.addEventListener('deviceorientation', (e) => this.onGyro(e));
  }

  // ------------------------------------------------------------ buttons
  press(b: Btn): void { if (!this.held.has(b)) { this.held.add(b); this.down.add(b); this.since.set(b, this.now); } }
  release(b: Btn): void { if (this.held.has(b)) { this.held.delete(b); this.up.add(b); } }
  is(b: Btn): boolean { return this.held.has(b) && !this.blocked; }
  pressed(b: Btn): boolean { return this.down.has(b) && !this.blocked; }
  released(b: Btn): boolean { return this.up.has(b); }
  /** seconds a button has been held */
  heldFor(b: Btn): number { return this.held.has(b) ? this.now - (this.since.get(b) ?? this.now) : 0; }
  /** pressed even while UI is open (menu keys) */
  pressedRaw(b: Btn): boolean { return this.down.has(b); }
  /** swallow a press so nothing else acts on it this frame */
  eat(b: Btn): void { this.down.delete(b); }

  /**
   * Make a HUD element act as a button. With `aim`, dragging the thumb after pressing turns
   * the camera (fire-and-aim with one thumb).
   */
  bind(el: HTMLElement, b: Btn, o: { aim?: boolean; onTap?: () => void } = {}): void {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      this.touch ||= e.pointerType === 'touch';
      try { el.setPointerCapture(e.pointerId); } catch { /* fine */ }
      el.classList.add('down');
      this.press(b);
      o.onTap?.();
      if (o.aim) { this.fireIds.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), btn: b }); this.looking = true; }
    });
    const end = (e: PointerEvent) => {
      el.classList.remove('down');
      this.release(b);
      if (this.fireIds.delete(e.pointerId)) this.looking = this.lookId >= 0 || this.fireIds.size > 0;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    if (o.aim) el.addEventListener('pointermove', (e) => {
      const f = this.fireIds.get(e.pointerId);
      if (!f) return;
      this.turn(e.clientX - f.x, e.clientY - f.y, performance.now() - f.t, true);
      f.x = e.clientX; f.y = e.clientY; f.t = performance.now();
    });
  }

  // ------------------------------------------------------------ pointers
  private onDown(e: PointerEvent): void {
    if (e.pointerType === 'mouse') {
      if (this.blocked) return;
      if (!this.locked && !this.touch) { this.canvas.requestPointerLock?.(); return; }
      if (e.button === 0) this.press('attack');
      if (e.button === 2) this.press('heavy');
      return;
    }
    this.touch = true;
    if (this.blocked) return;
    e.preventDefault();
    const w = window.innerWidth, h = window.innerHeight;
    const landscape = w > h;
    // the left thumb's country: the lower-left of the screen
    const left = e.clientX < w * (landscape ? 0.42 : 0.5) && e.clientY > h * (landscape ? 0.28 : 0.45);
    if (left && this.stickId < 0) {
      this.stickId = e.pointerId;
      this.stick.on = true; this.stick.cx = this.stick.x = e.clientX; this.stick.cy = this.stick.y = e.clientY;
    } else if (this.lookId < 0) {
      this.lookId = e.pointerId;
      this.lookLast.x = e.clientX; this.lookLast.y = e.clientY; this.lookLast.t = performance.now();
      this.looking = true;
    }
  }
  private onMove(e: PointerEvent): void {
    if (e.pointerType === 'mouse') {
      if (this.locked && !this.blocked) {
        const k = 0.0023 * this.settings.sensMouse * (this.aiming ? 0.8 * this.settings.sensAim : 1);
        this.lookX += e.movementX * k; this.lookY -= e.movementY * k * (this.settings.invertY ? -1 : 1);
      }
      return;
    }
    if (e.pointerId === this.stickId) {
      const R = Math.min(window.innerWidth, window.innerHeight) * 0.13;
      let dx = e.clientX - this.stick.cx, dy = e.clientY - this.stick.cy;
      const d = Math.hypot(dx, dy);
      // the stick follows a thumb that wanders, so it never runs out of travel
      if (d > R * 1.25) { const k = (d - R * 1.25) / d; this.stick.cx += dx * k; this.stick.cy += dy * k; dx = e.clientX - this.stick.cx; dy = e.clientY - this.stick.cy; }
      const m = Math.min(1, Math.hypot(dx, dy) / R), dead = 0.12;
      const mag = m < dead ? 0 : (m - dead) / (1 - dead);
      const a = Math.atan2(dy, dx);
      this.moveX = Math.cos(a) * mag; this.moveY = -Math.sin(a) * mag;
      this.stick.x = this.stick.cx + Math.cos(a) * Math.min(d, R); this.stick.y = this.stick.cy + Math.sin(a) * Math.min(d, R);
    } else if (e.pointerId === this.lookId) {
      const now = performance.now();
      this.turn(e.clientX - this.lookLast.x, e.clientY - this.lookLast.y, now - this.lookLast.t, false);
      this.lookLast.x = e.clientX; this.lookLast.y = e.clientY; this.lookLast.t = now;
    }
  }
  private onUp(e: PointerEvent): void {
    if (e.pointerType === 'mouse') { if (e.button === 0) this.release('attack'); if (e.button === 2) this.release('heavy'); return; }
    if (e.pointerId === this.stickId) { this.stickId = -1; this.stick.on = false; this.moveX = this.moveY = 0; }
    if (e.pointerId === this.lookId) { this.lookId = -1; this.looking = this.fireIds.size > 0; }
  }
  /**
   * Thumb look. Slow drags are 1:1 and precise, quick flicks turn further (a mouse-like
   * acceleration curve), so one swipe can both track a target and spin round.
   */
  private turn(dx: number, dy: number, ms: number, firing: boolean): void {
    if (this.blocked) return;
    const short = Math.min(window.innerWidth, window.innerHeight);
    const speed = Math.hypot(dx, dy) / Math.max(4, ms); // px per ms
    const accel = 1 + Math.min(1.6, Math.max(0, speed - 0.25) * 1.25);
    // a full short-edge swipe at walking pace ≈ 150°
    let k = (2.6 / short) * accel * this.settings.sensTouch;
    if (this.aiming) k *= 0.62 * this.settings.sensAim;
    if (firing) k *= 0.85;
    this.lookX += dx * k; this.lookY -= dy * k * 0.82 * (this.settings.invertY ? -1 : 1);
  }
  private onGyro(e: DeviceOrientationEvent): void {
    if (!this.settings.gyro || !this.aiming || e.alpha == null || e.beta == null) { this.gyroLast = null; return; }
    const a = e.alpha, b = e.beta;
    if (this.gyroLast) {
      let da = a - this.gyroLast.a; if (da > 180) da -= 360; if (da < -180) da += 360;
      this.lookX -= (da * Math.PI) / 180 * 0.9; this.lookY += ((b - this.gyroLast.b) * Math.PI) / 180 * 0.9;
    }
    this.gyroLast = { a, b };
  }

  // ------------------------------------------------------------ keys
  private onKey(e: KeyboardEvent, down: boolean): void {
    if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
    if (e.code === 'Tab' || e.code === 'Space') e.preventDefault();
    if (down) { if (e.repeat) return; this.keys.add(e.code); } else this.keys.delete(e.code);
    const b = KEYS[e.code];
    if (b) { if (down) this.press(b); else this.release(b); }
    if (e.code === 'ControlLeft') { if (down) this.press('sprint'); else this.release('sprint'); }
  }

  /** Call at the start of each frame. */
  beginFrame(dt: number): void {
    this.now += dt;
    if (!this.touch || this.keys.size) {
      const k = this.keys;
      const x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
      const y = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
      if (this.stickId < 0) { const m = Math.hypot(x, y) || 1; this.moveX = x / m; this.moveY = y / m; }
    }
    const pad = navigator.getGamepads?.()[0];
    if (pad) {
      const dz = (v: number) => (Math.abs(v) < 0.15 ? 0 : v);
      const x = dz(pad.axes[0]), y = dz(pad.axes[1]);
      if (x || y) { this.moveX = x; this.moveY = -y; }
      this.lookX += dz(pad.axes[2]) * dt * 2.6; this.lookY -= dz(pad.axes[3]) * dt * 1.8;
      const map: [number, Btn][] = [[0, 'jump'], [1, 'dodge'], [2, 'attack'], [3, 'interact'], [4, 'skill'], [5, 'heavy'], [7, 'attack'], [6, 'swap'], [9, 'menu'], [8, 'map']];
      for (const [i, b] of map) { const on = pad.buttons[i]?.pressed; if (on && !this.padHeld.has(b)) { this.padHeld.add(b); this.press(b); } else if (!on && this.padHeld.has(b)) { this.padHeld.delete(b); this.release(b); } }
    }
    if (this.auto) { this.moveX = this.auto.x; this.moveY = this.auto.y; }
    if (this.blocked) { this.lookX = this.lookY = 0; }
  }
  private padHeld = new Set<Btn>();

  /** Call at the end of each frame. */
  endFrame(): void {
    this.down.clear(); this.up.clear();
    this.lookX = this.lookY = 0; this.wheel = 0;
  }

  get moving(): boolean { return !this.blocked && (this.moveX !== 0 || this.moveY !== 0); }
  unlockPointer(): void { if (document.pointerLockElement) document.exitPointerLock(); }
}
