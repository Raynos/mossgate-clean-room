import { describe, expect, it } from 'vitest';
import { tipStep, tipText, type TipFacts, type TipId } from './tips';

const f0: TipFacts = { touch: true, since: 0, walked: 0, looked: false, prompt: null, flame: false, fight: false, dodged: false, ranged: null, drawn: false, canMount: false, riding: false, seed: false, gliding: false };

describe('hints once', () => {
  it('waits a moment, then teaches walking first', () => {
    expect(tipStep(new Set(), f0).due).toBe(null);
    expect(tipStep(new Set(), { ...f0, since: 3 }).due).toBe('move');
  });
  it('retires a tip the player already acted on, unseen', () => {
    const r = tipStep(new Set(), { ...f0, since: 3, walked: 10, looked: true });
    expect(r.retire).toEqual(['move', 'look']);
    expect(r.due).toBe(null);
  });
  it('never shows a retired tip again', () => {
    const done = new Set<TipId>(['move', 'look', 'talk']);
    expect(tipStep(done, { ...f0, since: 30, prompt: 'Talk' }).due).toBe(null);
  });
  it('teaches each thing when it first matters', () => {
    const done = new Set<TipId>(['move', 'look']);
    expect(tipStep(done, { ...f0, prompt: 'Talk' }).due).toBe('talk');
    expect(tipStep(done, { ...f0, prompt: 'Light the brazier' }).due).toBe(null);
    expect(tipStep(done, { ...f0, flame: true }).due).toBe('fire');
    expect(tipStep(done, { ...f0, fight: true }).due).toBe('dodge');
    expect(tipStep(done, { ...f0, ranged: 'sling' }).due).toBe('bow');
    expect(tipStep(done, { ...f0, canMount: true }).due).toBe('mount');
    expect(tipStep(done, { ...f0, seed: true }).due).toBe('glide');
  });
  it('lets only the fight’s own tip speak in a fight', () => {
    expect(tipStep(new Set(), { ...f0, since: 30, fight: true }).due).toBe('dodge');
    expect(tipStep(new Set<TipId>(['dodge']), { ...f0, since: 30, fight: true }).due).toBe(null);
  });
  it('keeps the boar and other tips back on a course, but teaches the lent bow', () => {
    const done = new Set<TipId>(['move', 'look', 'talk', 'fire', 'dodge']);
    // the archery green: Pip's practice bow, already drawn, boar unlocked
    expect(tipStep(done, { ...f0, ranged: 'longbow', drawn: true, canMount: true, course: true }).due).toBe(null);
    expect(tipStep(done, { ...f0, ranged: 'longbow', drawn: false, canMount: true, course: true }).due).toBe('bow');
    // the course over, the boar's turn comes
    expect(tipStep(new Set<TipId>([...done, 'bow']), { ...f0, canMount: true }).due).toBe('mount');
  });
  it('in the Nine Wicks says which button spins the Burning Arc, and how to take up the staff', () => {
    const done = new Set<TipId>(['move', 'look', 'talk', 'fire', 'dodge', 'bow', 'mount', 'glide']);
    expect(tipStep(done, { ...f0, arc: true }).due).toBe('arc');
    expect(tipStep(done, { ...f0, arc: false }).due).toBe(null);
    expect(tipText('arc', { touch: false, ranged: null }).text).toMatch(/<b>Q<\/b>.*<b>C<\/b>/);
    expect(tipText('arc', { touch: true, ranged: null }).text).not.toMatch(/<b>/);
  });
  it('teaches each answer a foe asks for, once, even mid-fight', () => {
    const done = new Set<TipId>(['move', 'look', 'dodge']);
    for (const id of ['hide', 'mist', 'riposte', 'open'] as const) {
      expect(tipStep(done, { ...f0, fight: true, answer: id }).due).toBe(id);
      expect(tipStep(new Set<TipId>([...done, id]), { ...f0, fight: true, answer: id }).due).toBe(null);
    }
    expect(tipStep(done, { ...f0, fight: true, answer: null }).due).toBe(null);
    expect(tipText('hide', { touch: true, ranged: null }).text).toContain('Hold the attack button');
  });
  it('speaks to the device in hand', () => {
    expect(tipText('dodge', { touch: false, ranged: null }).text).toContain('Shift');
    expect(tipText('dodge', { touch: true, ranged: null }).text).toContain('Tap');
    expect(tipText('bow', { touch: false, ranged: 'sling' }).text).toContain('sling');
  });
});
