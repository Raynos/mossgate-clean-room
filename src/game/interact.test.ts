import { describe, expect, it, vi } from 'vitest';
import { CELL, Interact, type InteractHost, type InteractPrompt } from './interact';

function host() {
  const pressed = new Set<string>();
  const shown: (InteractPrompt | null)[] = [];
  const h: InteractHost & { press(): void; shown: (InteractPrompt | null)[] } = {
    input: {
      pressed: (b) => pressed.has(b),
      is: (b) => pressed.has(b),
      eat: (b) => { pressed.delete(b); },
      blocked: false,
    },
    hud: { setPrompt: (p) => { shown.push(p); } },
    player: { pos: { x: 0, y: 0, z: 0 }, yaw: 0, state: 'normal', frozen: false, alive: true },
    windows: { isOpen: false },
    press: () => { pressed.add('interact'); },
    shown,
  };
  return h;
}

const thing = (id: string, x: number, z: number, extra: Partial<Parameters<Interact['add']>[0]> = {}) => {
  const p: InteractPrompt = { label: id };
  return { id, x, y: 0, z, radius: 2.5, prompt: () => p, act: vi.fn(), ...extra };
};

describe('Interact picking', () => {
  it('offers the nearest thing in reach and nothing out of reach', () => {
    const h = host(), ix = new Interact(h);
    ix.add(thing('far', 0, 2));
    ix.add(thing('near', 0, 1));
    ix.add(thing('gone', 0, 9));
    expect(ix.pick(0, 0, 0, 0)?.id).toBe('near');
    expect(ix.pick(0, 0, 20, 0)).toBeNull();
  });

  it('prefers things in front over things just behind at a similar distance', () => {
    const ix = new Interact(host());
    ix.add(thing('behind', 0, -1.4));
    ix.add(thing('ahead', 0, 1.5));
    expect(ix.pick(0, 0, 0, 0)?.id).toBe('ahead');
    expect(ix.pick(0, 0, 0, Math.PI)?.id).toBe('behind');
  });

  it('lets priority break near-ties, and skips things whose prompt is null', () => {
    const ix = new Interact(host());
    ix.add(thing('chest', 0, 1.2));
    ix.add(thing('npc', 0, 1.4, { priority: 1 }));
    expect(ix.pick(0, 0, 0, 0)?.id).toBe('npc');
    const ix2 = new Interact(host());
    ix2.add(thing('dead', 0, 0.5, { prompt: () => null }));
    ix2.add(thing('live', 0, 2));
    expect(ix2.pick(0, 0, 0, 0)?.id).toBe('live');
  });

  it('scores a thing that moves (a parked boar) by where it stands, so folk nearer you win E (PLAYTHROUGH-R1, 23)', () => {
    const ix = new Interact(host());
    ix.add(thing('fennick', 0, 1.4, { priority: 1 }));
    const boar = ix.add(thing('boar:mine', 0, 0, { radius: 2.6, priority: 1 }));
    boar.move(-1.2, 0, 2.2);
    expect(ix.pick(0, 0, 0, 0)?.id).toBe('fennick');
    boar.move(0.2, 0, 0.7);
    expect(ix.pick(0, 0, 0, 0)?.id).toBe('boar:mine');
    boar.move(40, 0, 40);
    expect(ix.pick(0, 0, 0, 0)?.id).toBe('fennick');
  });

  it('ignores things far above or below', () => {
    const ix = new Interact(host());
    ix.add({ ...thing('roof', 0, 1), y: 6 });
    expect(ix.pick(0, 0, 0, 0)).toBeNull();
    expect(ix.pick(0, 5, 0, 0)?.id).toBe('roof');
  });

  it('finds things across cell borders and after moving them', () => {
    const ix = new Interact(host());
    const hd = ix.add(thing('edge', CELL - 0.5, 0));
    expect(ix.pick(CELL + 0.5, 0, 0, -Math.PI / 2)?.id).toBe('edge');
    hd.move(5 * CELL, 0, 5 * CELL);
    expect(ix.pick(CELL + 0.5, 0, 0, 0)).toBeNull();
    expect(ix.pick(5 * CELL + 1, 0, 5 * CELL, 0)?.id).toBe('edge');
    hd.remove();
    expect(ix.size).toBe(0);
    expect(ix.pick(5 * CELL + 1, 0, 5 * CELL, 0)).toBeNull();
  });

  it('keeps the current pick unless something is clearly better (no flicker)', () => {
    const ix = new Interact(host());
    ix.add(thing('a', -0.6, 1));
    ix.add(thing('b', 0.6, 1));
    const first = ix.pick(-0.01, 0, 0, 0)!;
    expect(first.id).toBe('a');
    expect(ix.pick(0.01, 0, 0, 0, first)?.id).toBe('a');
    expect(ix.pick(0.6, 0, 0.9, 0, first)?.id).toBe('b');
  });

  it('stays cheap with 300 things: only nearby cells are asked', () => {
    const ix = new Interact(host());
    let asked = 0;
    const p: InteractPrompt = { label: 'x' };
    for (let i = 0; i < 300; i++) {
      const x = (i % 20) * 23 - 230, z = Math.floor(i / 20) * 23 - 170;
      ix.add({ id: `t${i}`, x, y: 0, z, radius: 2.5, prompt: () => { asked++; return p; }, act: () => {} });
    }
    expect(ix.size).toBe(300);
    for (let f = 0; f < 1000; f++) ix.pick((f % 50) * 9 - 230, 0, (f % 30) * 11 - 170, 0);
    // a prompt is only asked for when within reach
    expect(asked).toBeLessThan(1000);
  });
});

describe('Interact update', () => {
  it('shows the prompt and fires on the interact press, eating it', () => {
    const h = host(), ix = new Interact(h);
    const t = thing('door', 0, 1);
    ix.add(t);
    ix.update(1 / 60, 1 / 60);
    expect(h.shown.at(-1)?.label).toBe('door');
    h.press();
    ix.update(1 / 60, 1 / 60);
    expect(t.act).toHaveBeenCalledTimes(1);
    expect(h.input.pressed('interact')).toBe(false);
    ix.update(1 / 60, 1 / 60);
    expect(t.act).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['input blocked', (h: ReturnType<typeof host>) => { h.input.blocked = true; }],
    ['a window open', (h: ReturnType<typeof host>) => { h.windows = { isOpen: true }; }],
    ['dead', (h: ReturnType<typeof host>) => { h.player.alive = false; h.player.state = 'dead'; }],
    ['frozen', (h: ReturnType<typeof host>) => { h.player.frozen = true; }],
    ['mid-attack', (h: ReturnType<typeof host>) => { h.player.state = 'attack'; }],
    ['busy', (h: ReturnType<typeof host>) => { h.player.state = 'busy'; }],
  ])('offers nothing while %s', (_, set) => {
    const h = host(), ix = new Interact(h);
    const t = thing('door', 0, 1);
    ix.add(t);
    set(h);
    h.press();
    ix.update(1 / 60, 1 / 60);
    expect(h.shown.at(-1)).toBeNull();
    expect(t.act).not.toHaveBeenCalled();
  });

  it('offers nothing while paused (dt 0)', () => {
    const h = host(), ix = new Interact(h);
    const t = thing('door', 0, 1);
    ix.add(t);
    h.press();
    ix.update(0, 1 / 60);
    expect(t.act).not.toHaveBeenCalled();
  });

  it('needs the button held for hold interactions', () => {
    const h = host(), ix = new Interact(h);
    const t = thing('lever', 0, 1, { hold: 0.5 });
    ix.add(t);
    h.press();
    for (let i = 0; i < 20; i++) ix.update(1 / 60, 1 / 60);
    expect(t.act).not.toHaveBeenCalled();
    expect(ix.holdProgress).toBeGreaterThan(0.5);
    for (let i = 0; i < 15; i++) ix.update(1 / 60, 1 / 60);
    expect(t.act).toHaveBeenCalledTimes(1);
  });

  it('turns the player toward what they face()', () => {
    const h = host(), ix = new Interact(h);
    ix.face(5, 0, 1);
    for (let i = 0; i < 60; i++) ix.update(1 / 60, 1 / 60);
    expect(h.player.yaw).toBeCloseTo(Math.PI / 2, 2);
  });
});
