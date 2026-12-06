// One input state fed by touch, keyboard, mouse and gamepad. The HUD binds
// its on-screen buttons into it; the game only ever reads this.
export type Btn =
  | 'attack' | 'heavy' | 'skill' | 'jump' | 'dodge' | 'interact' | 'sprint'
  | 'swap'      // draw / holster the ranged weapon
  | 'mount' | 'use1' | 'use2' | 'map' | 'bag' | 'quests' | 'menu' | 'char'
  | 'sheathe';  // put the weapon away, or draw it

const KEYS: Record<string, Btn> = {
  Space: 'jump', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyE: 'interact', KeyQ: 'skill', KeyR: 'swap', KeyF: 'mount',
  Digit1: 'use1', Digit2: 'use2', KeyM: 'map', Tab: 'map', KeyB: 'bag', KeyI: 'bag', KeyJ: 'quests', KeyL: 'quests', Escape: 'menu', KeyC: 'char', KeyX: 'sheathe',
};

/** What a mouse button press does, given where the hands are. */
export type MouseAct = 'none' | 'lock' | 'pick' | 'drag' | 'attack' | 'interact' | 'heavy' | 'swap';
export interface MouseState {
  /** a window or the talk box is up: it takes its own clicks */
  blocked: boolean;
  /** the cursor is free on purpose (weapon away, or Alt held) */
  cursor: boolean;
  locked: boolean;
  touch: boolean;
  /** an interact prompt is the best thing to do (no foe in reach) */
  smart: boolean;
  /** a ranged weapon is equipped: right click toggles aim */
  rmbAim: boolean;
}
export function mouseDownAct(button: number, s: MouseState): MouseAct {
  if (s.blocked || (button !== 0 && button !== 2)) return 'none';
  if (s.cursor) return button === 0 ? 'pick' : 'drag';
  // the first click on a free page only takes the mouse back: it never swings
  if (!s.locked) return s.touch ? 'none' : 'lock';
  if (button === 0) return s.smart ? 'interact' : 'attack';
  return s.rmbAim ? 'swap' : 'heavy';
}

/** True for the keys that walk (they cancel a click-to-walk). */
export const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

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
  /** desktop: the cursor is free on purpose (weapon put away, or Alt held), so clicks pick things in the world */
  cursor = false;
  /** Left Alt is held (a cursor for the HUD while the weapon is out) */
  alt = false;
  /** right mouse toggles aim instead of the heavy attack (a ranged weapon is equipped) */
  rmbAim = false;
  /** the mouse, in CSS px, while the cursor is free */
  readonly mouse = { x: -1, y: -1, seen: false };
  /** the right button is held on a free cursor: dragging turns the camera */
  dragging = false;
  /** the browser refused the pointer lock (or is cooling down after an Esc) */
  lockRefused = false;
  /** when the lock was last asked for (performance.now ms; 0 never) */
  lockAsked = 0;
  /** a click-to-walk heading, used while no walking key is held: x right, y forward */
  steer: { x: number; y: number } | null = null;
  /** windows and the talk box see each key first; true eats it */
  uiKey: ((e: KeyboardEvent) => boolean) | null = null;
  /** a left click on the world with the cursor free */
  onPick: ((x: number, y: number) => void) | null = null;
  /** asked on a left click while the mouse is captured: true uses the prompt instead of attacking */
  smartClick: (() => boolean) | null = null;
  /** the pointer lock went away: by the player (Esc) or by us */
  onLockLost: ((byUser: boolean) => void) | null = null;

  private held = new Set<Btn>();
  private down = new Set<Btn>();
  private up = new Set<Btn>();
  private since = new Map<Btn, number>();
  private keys = new Set<string>();
  private stickId = -1;
  private stickX = 0;
  private stickY = 0;
  private lookId = -1;
  private lookLast = { x: 0, y: 0, t: 0 };
  private fireIds = new Map<number, { x: number; y: number; t: number; btn: Btn }>();
  private now = 0;
  private gyroLast: { a: number; b: number } | null = null;
  private scriptUnlock = false;
  private eaten = new Set<string>();
  private smartHeld = false;

  constructor(root: HTMLElement, private canvas: HTMLCanvasElement) {
    const opts = { passive: false } as AddEventListenerOptions;
    root.addEventListener('pointerdown', (e) => this.onDown(e), opts);
    window.addEventListener('pointermove', (e) => this.onMove(e), opts);
    window.addEventListener('pointerup', (e) => this.onUp(e), opts);
    window.addEventListener('pointercancel', (e) => this.onUp(e), opts);
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    window.addEventListener('blur', () => { this.keys.clear(); this.alt = false; this.dragging = false; for (const b of [...this.held]) this.release(b); });
    window.addEventListener('wheel', (e) => { if (!this.blocked) this.wheel += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockchange', () => {
      const was = this.locked;
      this.locked = document.pointerLockElement === this.canvas;
      if (this.locked) { this.lockRefused = false; this.scriptUnlock = false; return; }
      if (!was) return;
      const byUser = !this.scriptUnlock;
      this.scriptUnlock = false;
      // the browser drops the mouse up with the lock: nothing stays held down
      this.release('attack'); this.release('heavy'); this.release('interact');
      this.onLockLost?.(byUser);
    });
    document.addEventListener('pointerlockerror', () => { this.lockRefused = true; });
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

  /**
   * A touch that began on something over the game (the talk box's scrim) and turned out to be a thumb steering:
   * it becomes the stick, centred where it went down, so the hero walks under the same touch.
   */
  adoptStick(id: number, x: number, y: number): void {
    if (this.stickId >= 0) return;
    this.touch = true;
    this.stickId = id;
    this.stick.on = true; this.stick.cx = this.stick.x = x; this.stick.cy = this.stick.y = y;
  }

  // ------------------------------------------------------------ pointers
  private onDown(e: PointerEvent): void {
    if (e.pointerType === 'mouse') {
      this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouse.seen = true;
      const s: MouseState = { blocked: this.blocked, cursor: this.cursor, locked: this.locked, touch: this.touch, smart: false, rmbAim: this.rmbAim };
      if (e.button === 0 && this.locked && !this.blocked && !this.cursor) s.smart = this.smartClick?.() ?? false;
      switch (mouseDownAct(e.button, s)) {
        case 'lock': this.lockNow(); break;
        case 'pick': e.preventDefault(); this.onPick?.(e.clientX, e.clientY); break;
        case 'drag': e.preventDefault(); this.dragging = true; break;
        case 'attack': this.press('attack'); break;
        case 'interact': this.press('interact'); this.smartHeld = true; break;
        case 'heavy': this.press('heavy'); break;
        case 'swap': this.press('swap'); break;
        case 'none': break;
      }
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
      this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouse.seen = true;
      if (this.dragging && !(e.buttons & 2)) this.dragging = false;
      if ((this.locked || this.dragging) && !this.blocked) {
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
      this.stickX = Math.cos(a) * mag; this.stickY = -Math.sin(a) * mag;
      this.stick.x = this.stick.cx + Math.cos(a) * Math.min(d, R); this.stick.y = this.stick.cy + Math.sin(a) * Math.min(d, R);
    } else if (e.pointerId === this.lookId) {
      const now = performance.now();
      this.turn(e.clientX - this.lookLast.x, e.clientY - this.lookLast.y, now - this.lookLast.t, false);
      this.lookLast.x = e.clientX; this.lookLast.y = e.clientY; this.lookLast.t = now;
    }
  }
  private onUp(e: PointerEvent): void {
    if (e.pointerType === 'mouse') {
      if (e.button === 0) { this.release('attack'); if (this.smartHeld) { this.smartHeld = false; this.release('interact'); } }
      if (e.button === 2) { this.release('heavy'); this.release('swap'); this.dragging = false; }
      return;
    }
    if (e.pointerId === this.stickId) { this.stickId = -1; this.stick.on = false; this.stickX = this.stickY = 0; }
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
    // A window still owns Tab and Escape while one of its native inputs is focused.
    const nativeInput = (e.target as HTMLElement)?.tagName === 'INPUT';
    // A key the UI takes never reaches the game, including its release.
    if (!down && this.eaten.delete(e.code)) return;
    if (e.code === 'AltLeft' && (!nativeInput || !down)) { e.preventDefault(); this.alt = down; return; }
    if (nativeInput && down && e.code !== 'Tab' && e.code !== 'Escape') return;
    if (nativeInput && !down && !this.keys.has(e.code)) return;
    if (down && this.uiKey?.(e)) { e.preventDefault(); this.eaten.add(e.code); return; }
    if (nativeInput && down) return;
    if (e.code === 'Tab' || e.code === 'Space') e.preventDefault();
    if (down) { if (e.repeat) return; this.keys.add(e.code); } else this.keys.delete(e.code);
    const b = KEYS[e.code];
    if (b) { if (down) this.press(b); else this.release(b); }
    if (e.code === 'ControlLeft') { if (down) this.press('sprint'); else this.release('sprint'); }
  }

  /** Call at the start of each frame. */
  beginFrame(dt: number): void {
    this.now += dt;
    // A released key or centred gamepad must relinquish movement even after
    // the player has used touch to look. A held touch stick owns its own axes.
    if (this.stickId < 0 || this.keyMove) {
      const k = this.keys;
      const x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
      const y = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
      const m = Math.hypot(x, y) || 1;
      this.moveX = x / m; this.moveY = y / m;
    } else { this.moveX = this.stickX; this.moveY = this.stickY; }
    if (this.steer && this.stickId < 0 && !this.keyMove) { this.moveX = this.steer.x; this.moveY = this.steer.y; }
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
  /** a walking key is held */
  get keyMove(): boolean { for (const k of MOVE_KEYS) if (this.keys.has(k)) return true; return false; }

  /** Give the mouse back to the camera. Allowed without a click when we were the ones who let it go. */
  lockNow(): void {
    if (this.locked || this.touch || !this.canvas.requestPointerLock) return;
    this.lockAsked = performance.now();
    this.lockRefused = false;
    try {
      const p = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      p?.catch?.(() => { this.lockRefused = true; });
    } catch { this.lockRefused = true; }
  }
  /** Free the mouse (a window opened, the weapon went away, Alt is held). */
  unlockPointer(): void {
    if (!document.pointerLockElement) return;
    this.scriptUnlock = true;
    document.exitPointerLock();
  }
}
