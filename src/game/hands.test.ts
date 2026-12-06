import { describe, expect, it, vi } from 'vitest';
import { primaryRow, talkKey } from '../ui/win-dialogue';
import { listKey, stepId } from '../ui/win-kit';
import { cursorFree, isHostileNear, lockStep, pickOnScreen, pickRadius, sheatheOnEnter, showReturnHint, smartClick, stickToward, WalkWatch, wantLock } from './hands-rules';
import { Input, mouseDownAct, type MouseState } from './input';
import { Interact, type InteractHost } from './interact';

const desk = { desktop: true, open: false, sheathed: false, alt: false };

it('stops keyboard and gamepad movement after touch and restores a held thumbstick', () => {
  const host = Object.assign(new EventTarget(), { innerWidth: 400, innerHeight: 870 });
  const axes = [0, 0, 0, 0];
  vi.stubGlobal('window', host);
  vi.stubGlobal('document', new EventTarget());
  vi.stubGlobal('navigator', { getGamepads: () => [{ axes, buttons: [] }] });
  try {
    const root = new EventTarget() as HTMLElement;
    const input = new Input(root, root as HTMLCanvasElement);
    const frame = () => { input.beginFrame(1/60); return [input.moveX, input.moveY]; };
    const pointer = (name: string, x: number, y: number) => host.dispatchEvent(Object.assign(new Event(name), {
      pointerType: 'touch', pointerId: 7, clientX: x, clientY: y,
    }));
    const key = (name: string) => host.dispatchEvent(Object.assign(new Event(name), { code: 'KeyW' }));
    input.adoptStick(7, 40, 700);
    pointer('pointermove', 92, 700);
    expect(frame()[0]).toBeCloseTo(1);
    key('keydown');
    expect(frame()).toEqual([0, 1]);
    key('keyup');
    expect(frame()[0]).toBeCloseTo(1);
    pointer('pointerup', 92, 700);
    expect(frame()).toEqual([0, 0]);
    key('keydown');
    expect(frame()).toEqual([0, 1]);
    key('keyup');
    expect(frame()).toEqual([0, 0]);
    axes[0] = 0.8;
    expect(frame()[0]).toBe(0.8);
    axes[0] = 0;
    expect(frame()).toEqual([0, 0]);
  } finally { vi.unstubAllGlobals(); }
});

describe('who owns the mouse', () => {
  it('gives the camera the mouse only on a desktop, nothing open, weapon out, no Alt', () => {
    expect(wantLock(desk)).toBe(true);
    expect(wantLock({ ...desk, desktop: false })).toBe(false);
    expect(wantLock({ ...desk, open: true })).toBe(false);
    expect(wantLock({ ...desk, sheathed: true })).toBe(false);
    expect(wantLock({ ...desk, alt: true })).toBe(false);
    expect(wantLock({ ...desk, dead: true })).toBe(false);
  });
  it('frees the cursor for a put-away weapon or Alt, never on a phone or under a window', () => {
    expect(cursorFree(desk)).toBe(false);
    expect(cursorFree({ ...desk, sheathed: true })).toBe(true);
    expect(cursorFree({ ...desk, alt: true })).toBe(true);
    expect(cursorFree({ ...desk, alt: true, open: true })).toBe(false);
    expect(cursorFree({ ...desk, sheathed: true, desktop: false })).toBe(false);
  });
  it('asks for the lock once, on the edge, and lets it go when not wanted', () => {
    expect(lockStep(false, true, false)).toBe('lock'); // a window just closed
    expect(lockStep(true, true, false)).toBeNull(); // refused: wait for a click, no nagging
    expect(lockStep(true, true, true)).toBeNull();
    expect(lockStep(true, false, true)).toBe('unlock'); // weapon away, or Alt
    expect(lockStep(false, false, false)).toBeNull();
  });
  it('shows "Click to return" when the lock is refused or slow, never while held', () => {
    expect(showReturnHint(true, false, true, 0)).toBe(true);
    expect(showReturnHint(true, false, false, 100)).toBe(false);
    expect(showReturnHint(true, false, false, 900)).toBe(true);
    expect(showReturnHint(true, true, true, 900)).toBe(false);
    expect(showReturnHint(false, false, true, 900)).toBe(false);
  });
});

describe('what a mouse button does', () => {
  const s: MouseState = { blocked: false, cursor: false, locked: true, touch: false, smart: false, rmbAim: false };
  it('attacks and heavies with the mouse captured', () => {
    expect(mouseDownAct(0, s)).toBe('attack');
    expect(mouseDownAct(2, s)).toBe('heavy');
  });
  it('uses the prompt instead of swinging when a click is smart', () => {
    expect(mouseDownAct(0, { ...s, smart: true })).toBe('interact');
    expect(mouseDownAct(2, { ...s, smart: true })).toBe('heavy');
  });
  it('toggles aim on the right button when a ranged weapon is equipped', () => {
    expect(mouseDownAct(2, { ...s, rmbAim: true })).toBe('swap');
    expect(mouseDownAct(0, { ...s, rmbAim: true })).toBe('attack');
  });
  it('spends the first click on a free page taking the mouse, never on a swing', () => {
    expect(mouseDownAct(0, { ...s, locked: false })).toBe('lock');
    expect(mouseDownAct(2, { ...s, locked: false })).toBe('lock');
    expect(mouseDownAct(0, { ...s, locked: false, touch: true })).toBe('none');
  });
  it('picks and drags on a free cursor, and leaves an open window its clicks', () => {
    expect(mouseDownAct(0, { ...s, locked: false, cursor: true })).toBe('pick');
    expect(mouseDownAct(2, { ...s, locked: false, cursor: true })).toBe('drag');
    expect(mouseDownAct(0, { ...s, blocked: true })).toBe('none');
    expect(mouseDownAct(0, { ...s, blocked: true, locked: false })).toBe('none');
    expect(mouseDownAct(1, s)).toBe('none');
  });
});

describe('smart click', () => {
  it('talks only when nothing hostile is in reach', () => {
    expect(smartClick(true, false)).toBe(true);
    expect(smartClick(true, true)).toBe(false);
    expect(smartClick(false, false)).toBe(false);
  });
  it('counts a foe as hostile only when it is aggro, alive, shown and near', () => {
    const e = { x: 2, z: 0, aggro: true, state: 'chase', hidden: false };
    expect(isHostileNear(e, 0, 0)).toBe(true);
    expect(isHostileNear({ ...e, aggro: false }, 0, 0)).toBe(false);
    expect(isHostileNear({ ...e, state: 'dead' }, 0, 0)).toBe(false);
    expect(isHostileNear({ ...e, hidden: true }, 0, 0)).toBe(false);
    expect(isHostileNear({ ...e, x: 9 }, 0, 0)).toBe(false);
  });
});

describe('the talk box keys', () => {
  const menu = { typing: false, mode: 'menu' as const, rows: 3 };
  it('finishes a typing line, then goes on, then takes the lit row', () => {
    expect(talkKey('KeyE', { ...menu, typing: true })).toEqual({ k: 'finish' });
    expect(talkKey('Space', { ...menu, mode: 'lines', rows: 0 })).toEqual({ k: 'next' });
    expect(talkKey('Enter', menu)).toEqual({ k: 'take' });
    expect(talkKey('KeyE', { ...menu, mode: 'summary', rows: 2 })).toEqual({ k: 'take' });
  });
  it('picks rows by number, only the ones there', () => {
    expect(talkKey('Digit1', menu)).toEqual({ k: 'pick', i: 0 });
    expect(talkKey('Numpad3', menu)).toEqual({ k: 'pick', i: 2 });
    expect(talkKey('Digit4', menu)).toEqual({ k: 'eat' });
    expect(talkKey('Digit1', { ...menu, typing: true })).toEqual({ k: 'eat' });
  });
  it('moves the highlight with arrows and W/S', () => {
    expect(talkKey('ArrowDown', menu)).toEqual({ k: 'move', d: 1 });
    expect(talkKey('KeyW', menu)).toEqual({ k: 'move', d: -1 });
  });
  it('steps back on Esc and eats everything else while open', () => {
    expect(talkKey('Escape', menu)).toEqual({ k: 'escape' });
    expect(talkKey('KeyB', menu)).toEqual({ k: 'eat' });
    expect(talkKey('Space', { ...menu, repeat: true })).toEqual({ k: 'eat' });
    expect(talkKey('KeyE', { ...menu, mode: 'closed' })).toBeNull();
  });
  it('lights a hand-in first, then a new quest, then unheard news, then a service', () => {
    expect(primaryRow([{ kind: 'progress' }, { kind: 'accept' }, { kind: 'turnin' }, { kind: 'farewell' }])).toBe(2);
    expect(primaryRow([{ kind: 'progress' }, { kind: 'accept' }, { kind: 'farewell' }])).toBe(1);
    expect(primaryRow([{ kind: 'progress', heard: true }, { kind: 'service' }, { kind: 'farewell' }])).toBe(1);
    expect(primaryRow([{ kind: 'progress' }, { kind: 'service' }, { kind: 'farewell' }])).toBe(0);
    expect(primaryRow([{ kind: 'farewell' }])).toBe(0);
  });
});

describe('list keys', () => {
  it('steps, uses and turns pages; never buys on Space', () => {
    expect(listKey('ArrowUp')).toBe('up');
    expect(listKey('KeyS', true)).toBe('down');
    expect(listKey('KeyE')).toBe('use');
    expect(listKey('KeyE', true)).toBeNull();
    expect(listKey('Space')).toBeNull();
    expect(listKey('Tab')).toBe('tab');
  });
  it('wraps through ids', () => {
    expect(stepId(['a', 'b', 'c'], 'c', 1)).toBe('a');
    expect(stepId(['a', 'b', 'c'], 'a', -1)).toBe('c');
    expect(stepId(['a', 'b'], null, 1)).toBe('a');
    expect(stepId(['a', 'b'], 'gone', -1)).toBe('b');
    expect(stepId([], 'a', 1)).toBeNull();
  });
});

describe('walking to a click', () => {
  it('steers the stick toward a world direction from any camera heading', () => {
    for (const yaw of [0, 0.7, 2, -2.5]) {
      const fx = Math.sin(yaw), fz = Math.cos(yaw);
      for (const [dx, dz] of [[1, 0], [0, 1], [-3, 2]]) {
        const s = stickToward(dx, dz, fx, fz);
        // what the player does with a stick (src/game/player.ts)
        const mx = fx * s.y - fz * s.x, mz = fz * s.y + fx * s.x;
        const d = Math.hypot(dx, dz);
        expect(mx).toBeCloseTo(dx / d, 6);
        expect(mz).toBeCloseTo(dz / d, 6);
      }
    }
  });
  it('gives up when stuck or too long', () => {
    const w = new WalkWatch(1, 5);
    expect(w.step(10, 0.1)).toBe(true);
    expect(w.step(9, 0.5)).toBe(true);
    expect(w.step(9, 0.6)).toBe(true);
    expect(w.step(9, 0.6)).toBe(false);
    const long = new WalkWatch(1, 2);
    let ok = true;
    for (let i = 0, d = 50; i < 30; i++, d -= 1) ok = long.step(d, 0.1);
    expect(ok).toBe(false);
  });
});

describe('pointing at things', () => {
  it('takes the nearest on screen for its size, and nothing too far from the cursor', () => {
    const list = [{ sx: 100, sy: 100, dist: 10 }, { sx: 130, sy: 100, dist: 4 }, { sx: 600, sy: 600, dist: 5 }];
    expect(pickOnScreen(list, 128, 100)).toBe(1);
    expect(pickOnScreen(list, 98, 100)).toBe(0);
    expect(pickOnScreen(list, 400, 400)).toBe(-1);
    expect(pickRadius(1)).toBeLessThanOrEqual(120);
    expect(pickRadius(200)).toBeGreaterThanOrEqual(26);
  });
  it('puts the weapon away on walking into a safe place, once', () => {
    expect(sheatheOnEnter(false, true)).toBe(true);
    expect(sheatheOnEnter(true, true)).toBe(false);
    expect(sheatheOnEnter(true, false)).toBe(false);
  });
});

describe('Interact for the mouse', () => {
  const host = (): InteractHost => ({
    input: { pressed: () => false, is: () => false, blocked: false },
    hud: null,
    player: { pos: { x: 0, y: 0, z: 0 }, yaw: 0, state: 'normal', frozen: false, alive: true },
    windows: { isOpen: false },
  });
  const thing = (id: string, x: number, z: number, usable = true) => ({ id, x, y: 0, z, radius: 2.5, prompt: () => (usable ? { label: id } : null), act: vi.fn() });
  it('lists the usable things around a point, near and far cells alike', () => {
    const ix = new Interact(host());
    ix.add(thing('a', 1, 1)); ix.add(thing('b', 30, -20)); ix.add(thing('c', 80, 0)); ix.add(thing('d', 2, 0, false));
    expect(ix.around(0, 0, 40).map((s) => s.entry.id).sort()).toEqual(['a', 'b']);
  });
  it('uses a thing only from within reach', () => {
    const h = host(), ix = new Interact(h);
    const near = thing('near', 1, 0), far = thing('far', 6, 0);
    ix.add(near); ix.add(far);
    const spot = (id: string) => ix.around(0, 0, 10).find((s) => s.entry.id === id)!.entry;
    expect(ix.use(spot('far'))).toBe(false);
    expect(far.act).not.toHaveBeenCalled();
    expect(ix.use(spot('near'))).toBe(true);
    expect(near.act).toHaveBeenCalledOnce();
    h.input.blocked = true;
    expect(ix.use(spot('near'))).toBe(false);
    expect(ix.use(near)).toBe(false); // only registered things
  });
});
