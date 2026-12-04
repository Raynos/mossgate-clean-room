import { describe, expect, it } from 'vitest';
import { COURSES } from '../data/roster';
import { MILLRACE_RAIL } from '../world/dressing-meadow';
import { COURSES_AT } from './data/population';
import { medalOf, RailPath, rideStep } from './rigmath';

// The Millrace pays gold only for a line that is steered (CRITIC-R1 D09): the
// current flings the barrel to the outside of every bend, and a barrel on the
// bank scrapes and slows. Rides the real rail with the game's own step and
// times it to the last gate, as the course clock does.
type Rider = (o: number, ov: number, turn: number, v: number, t: number) => number;

function ride(rider: Rider): { time: number; gates: number } {
  const d = MILLRACE_RAIL, path = new RailPath(d.pts), gates = COURSES_AT.millrace!.gates;
  const rs = { s: 0, v: 0 }, st = { o: 0, ov: 0 }, p = { x: 0, y: 0, z: 0 }, tg = { x: 0, y: 0, z: 0 };
  const dt = 1 / 60;
  let t = 0, next = 0;
  while (next < gates.length && t < 90) {
    rideStep(rs, st, path, d.speed, d.sway, rider(st.o, st.ov, path.turn(rs.s), rs.v, t), false, true, dt);
    t += dt;
    path.at(rs.s, p, tg);
    const fl = Math.hypot(tg.x, tg.z) || 1, x = p.x - (tg.z / fl) * st.o, z = p.z + (tg.x / fl) * st.o;
    if (Math.hypot(x - gates[next].x, z - gates[next].z) < gates[next].r) next++;
    if (rs.s >= path.length) break;
  }
  return { time: t, gates: next };
}

const medal = (t: number) => medalOf(t, COURSES.millrace.medals, false);

describe('the Millrace', () => {
  it('a first ride with hands off, or one nudge each way, is bronze at best', () => {
    const handsOff = ride(() => 0);
    const sloppy = ride((_o, _ov, _turn, _v, t) => (t > 6 && t < 7 ? -1 : t > 14 && t < 15 ? 1 : 0));
    for (const r of [handsOff, sloppy]) {
      expect(r.gates).toBe(COURSES_AT.millrace!.gates.length);
      expect(medal(r.time)).toBe(1);
    }
  });

  it('leaning into the bends, a quarter second late on the keys, is gold', () => {
    const late: number[] = [];
    const steered = ride((o, ov) => {
      late.push(Math.max(-1, Math.min(1, Math.round(-(o * 1.2 + ov * 0.5) * 1.4))));
      return late.length > 15 ? late.shift()! : 0;
    });
    expect(steered.gates).toBe(COURSES_AT.millrace!.gates.length);
    expect(medal(steered.time)).toBe(3);
  });
});
