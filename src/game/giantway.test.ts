import { describe, expect, it } from 'vitest';
import { GIANT, giantToWorld } from '../world/giant';
import { giantLead } from './giantway';

const R = GIANT.route;
const crown = { x: GIANT.crown[0], y: GIANT.crown[1], z: GIANT.crown[2] };
const pt = (v: readonly number[]) => ({ x: v[0], y: v[1], z: v[2] });
const arena = (id: string) => { const a = GIANT.arenas.find((q) => q.id === id)!; return { x: a.x, y: a.y, z: a.z }; };
/** the index of the route point nearest p (as the lead itself measures it) */
const idx = (p: { x: number; y: number; z: number }): number => {
  let best = 0, bd = Infinity;
  R.forEach((v, i) => { const d = Math.hypot(v[0] - p.x, (v[1] - p.y) * 2, v[2] - p.z); if (d < bd) { bd = d; best = i; } });
  return best;
};
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

describe('the arrow on the Unfinished Giant (problem 34)', () => {
  it('from every point of the climb it leads forward along it, a few metres ahead, never back down', () => {
    const last = idx(crown);
    for (let i = 0; i < last; i++) {
      const at = pt(R[i]), lead = giantLead(R, at, crown)!;
      expect(lead).not.toBeNull();
      expect(idx(lead)).toBeGreaterThan(i);
      expect(Math.hypot(lead.x - at.x, lead.y - at.y, lead.z - at.z)).toBeLessThan(9);
    }
  });

  it('on the knee it points along to the plank stair and the belt walk, not across the air at the palm or the crown', () => {
    const knee = arena('knee'), lead = giantLead(R, knee, crown)!;
    const palm = arena('palm');
    expect(idx(lead)).toBeGreaterThan(idx(knee));
    expect(idx(lead)).toBeLessThan(idx(palm));
    // the plank stair starts west of the knee, toward the belt (local x 9.3, the knee is at 16)
    const stairFoot = (() => { const [x, y, z] = giantToWorld(9.3, 34, 17); return { x, y, z }; })();
    expect(flat(lead, stairFoot)).toBeLessThan(flat(knee, stairFoot));
  });

  it('on the palm it points up the wrist toward the forearm, not straight at the shoulder overhead', () => {
    const palm = arena('palm'), lead = giantLead(R, palm, crown)!;
    expect(idx(lead)).toBeGreaterThan(idx(palm));
    expect(idx(lead)).toBeLessThan(idx(arena('shoulder')));
    expect(lead.y).toBeLessThan(arena('shoulder').y - 10);
  });

  it('the old arrow sat on the boots all climb: from the boots it now points up the climb, and on the crown at the crown', () => {
    const boots = pt(R[0]), lead = giantLead(R, boots, crown)!;
    expect(flat(lead, boots)).toBeGreaterThan(5);
    expect(giantLead(R, crown, crown)).toEqual(crown);
  });

  it('from the quarry floor near his feet it points at the boots; far away, or for a goal not on him, it lets be', () => {
    const boots = pt(R[0]);
    const floor = { x: boots.x + 30, y: boots.y, z: boots.z + 10 };
    expect(giantLead(R, floor, crown)).toEqual(boots);
    expect(giantLead(R, { x: 0, y: 236, z: 0 }, crown)).toBeNull();
    expect(giantLead(R, arena('knee'), { x: 0, y: 236, z: 0 })).toBeNull();
  });
});
