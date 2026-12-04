import { describe, expect, it } from 'vitest';
import { BOUNTIES } from '../../sim/data/bounties';
import { makeRig, run, strikeAt } from './testing';

// CRITIC-R1 W6: one board hunt ends by catching a snuffer in the act. The
// Snuffer Hunt counts snuffers struck as they reach for a named fire, not
// bodies: a blow in the snuff windup stops it, the fire stays lit, and the
// sim counts the catch.
describe('the Snuffer Hunt: catch three in the act', () => {
  it('is a catch, not a body count', () => {
    expect(BOUNTIES.snuffer.caught).toBe(true);
    expect(BOUNTIES.snuffer.need).toBe(3);
    // every other hunt still counts bodies
    expect(Object.values(BOUNTIES).filter((b) => b.caught).map((b) => b.id)).toEqual(['snuffer']);
  });

  it('a blow as a snuffer reaches for the Gate Brazier stops it, keeps the fire, and counts', () => {
    const r = makeRig(5, 1);
    r.env.fires.push({ id: 'hollow_gate', x: 0, y: 0, z: 0, lit: true });
    r.player.x = 40; r.player.z = 40;
    const stopped: string[] = [], toasts: string[] = [];
    r.sim.bus.on('snuffStopped', (e) => stopped.push(e.fire));
    r.sim.bus.on('toast', (e) => toasts.push(e.text));
    let kills = 0;
    r.sim.bus.on('enemyKilled', () => kills++);
    for (let i = 0; i < 3; i++) {
      r.world.spawn({ kind: 'snuffer', level: 5, x: 6 + i, y: 0, z: 0, instant: true, group: `s${i}` });
      const e = r.world.enemies[r.world.enemies.length - 1];
      // wait for it to wind up a snuff, then hit it (a light blow; it lives)
      const at = run(r, 20, 1 / 60, { each: () => e.state === 'windup' && e.attack?.shape === 'snuff' });
      expect(at).toBeLessThan(20);
      strikeAt(r, e, 0.05);
      expect(e.state).not.toBe('windup');
      expect(r.env.fires[0].lit).toBe(true);
      // the next one needs its own snuffer: send this one far away
      e.hp = 0; (e as unknown as { state: string }).state = 'dead';
    }
    expect(stopped).toEqual(['hollow_gate', 'hollow_gate', 'hollow_gate']);
    expect(kills).toBe(0);
    const st = r.sim.bountyStatus('snuffer');
    expect(st.have).toBe(3);
    expect(st.ready).toBe(true);
    expect(toasts.some((t) => t.includes('Gate Brazier') && t.includes('1 of 3'))).toBe(true);
    expect(toasts.some((t) => t.includes('Snuffer Hunt done'))).toBe(true);
  });

  it('only snuffers count: a hushling caught at a lantern does not', () => {
    const r = makeRig(19, 3);
    for (let i = 0; i < 4; i++) r.sim.bus.emit('snuffStopped', { kind: 'hushling', fire: 'hollow_gate' });
    expect(r.sim.bountyStatus('snuffer').have).toBe(0);
    r.sim.bus.emit('snuffStopped', { kind: 'snuffer', fire: 'hollow_gate' });
    expect(r.sim.bountyStatus('snuffer').have).toBe(1);
  });

  it('killing snuffers away from a fire does not finish it', () => {
    const r = makeRig(5, 2);
    for (let i = 0; i < 14; i++) r.sim.bus.emit('enemyKilled', { kind: 'snuffer', level: 5, tier: 'normal', zone: 'thicket', weapon: 'staff', onFire: false });
    expect(r.sim.bountyStatus('snuffer').ready).toBe(false);
    expect(r.sim.bountyStatus('snuffer').have).toBe(0);
  });
});
