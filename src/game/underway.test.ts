import { describe, expect, it } from 'vitest';
import { WELL } from '../world/under';
import { nextDoor, placeAt, type P3 } from './underway';

const under = (p: P3): boolean => placeAt(p) !== null;
const P = (x: number, y: number, z: number): P3 => ({ x, y, z });
const door = (a: P3, b: P3): [number, number] | null => { const d = nextDoor(a, b, under); return d ? [Math.round(d.x), Math.round(d.z)] : null; };

describe('the way under the hills', () => {
  it('knows the rooms and tunnels', () => {
    expect(placeAt(P(194, 119, 214))).toBe('sunken_mill');
    expect(placeAt(P(-50, 150, 10))).toBe('market');
    expect(placeAt(P(130, 212, 140))).toBe(null);
  });

  it('sends you from the bog to the Sinkhole for the Sunken Mill, not up the Tor over it', () => {
    const d = nextDoor(P(130, 212, 140), P(194, 118.8, 214), under)!;
    expect([Math.round(d.x), Math.round(d.z)]).toEqual([146, 186]);
    expect(d.land).toBe(true);
  });

  it('to a way in on the land it leads by the land\'s ways round: out of the Hollow\'s yard by a gap, not at the wall', () => {
    // from Wren for the Great Barrow's first step, the Way Down's root fall and the Drowned Steps: the straight line at the
    // door crosses the yard wall away from its gaps, and the audit's walker stood at it (-24, 19.8), (-29.4, -6.3), (25.6, 15.8)
    for (const to of [P(-190.6, 295.86, 181), P(-35, 150, -20), P(130, 149, 172)]) {
      const d = nextDoor(P(9.19, 235.87, -6.98), to, under);
      expect(d).not.toBe(null);
      // a point by the yard (the way out of it), not the far door
      expect(Math.hypot(d!.x, d!.z), `${to.x},${to.z}`).toBeLessThan(40);
      expect(d!.land).toBe(true);
    }
  });

  it('from the Way Down to the Lantern Market: along the tunnels, not through the rock', () => {
    expect(door(P(-165, 151, -25), P(-50, 150, 10))).toEqual([-178, -4]);
    expect(door(P(-128, 146, 52), P(-50, 150, 10))).toEqual([-106, 48]);
  });

  it('up out of the market by the root lift, and out of the Drowned Places the long way (the Sinkhole is a drop)', () => {
    expect(door(P(-50, 150, 10), P(0, 236, 0))).toEqual([Math.round(-36.5), 6]);
    expect(door(P(146, 119, 186), P(0, 236, 0))).toEqual([118, 164]);
  });

  it('down the Long Stair from the well-house to the Cold Hearth', () => {
    expect(door(P(10, 236, 10), P(100, 76, 32))).toEqual([Math.round(WELL[0]), Math.round(WELL[1])]);
  });

  it('a doorway you stand in is behind you: the arrow points on', () => {
    // at the end of the long passage from the market, the next door is the way on to the Flooded Hall
    expect(door(P(116, 121, 163), P(194, 118.8, 214))).toEqual([168, 176]);
  });

  it('a way in from the land is passed only once you are through it: beside the lift top it still points at the lift', () => {
    expect(door(P(-40, 236, 6), P(-63, 150, 4))).toEqual([Math.round(-36.5), 6]);
    // and at the bottom, on the way up, still at the lift
    expect(door(P(-38, 150, 6), P(20, 236, 20))).toEqual([Math.round(-36.5), 6]);
  });

  it('standing in a walk-in mouth, the arrow points on down the road', () => {
    // the Barrow Roads' mouth on the downs: on to the first lantern, not at your own feet
    expect(door(P(-181.7, 295.5, 175.2), P(-216.4, 275, 154))).not.toEqual([-182, 174]);
    expect(door(P(-160, 300, 160), P(-216.4, 275, 154))).toEqual([-182, 174]);
  });

  it('down a winding road the arrow takes the bends, not the line through the rock', () => {
    // just inside the Barrow Roads, for the first road lantern: the road turns at (-203, 190) and (-214, 176)
    expect(door(P(-193.8, 293.8, 181.6), P(-216.4, 275, 154))).toEqual([-203, 190]);
    expect(door(P(-203, 288, 189), P(-216.4, 275, 154))).toEqual([-214, 176]);
    expect(door(P(-214, 279, 172), P(-216.4, 275, 154))).toBe(null);
  });

  it('out of a tunnel into a room, it leads on along the tunnel\'s line before it turns, not over the rim beside the mouth', () => {
    // the Glowworm passage from the Updraft Hall opens into the Glowworm Sky at (150, -100); the Sky's fire is at
    // (112, -84). Straight at it from the mouth was over a 1.5 to 2.5 m lip; on out to (143, -102) the floor is gentle.
    const fire = P(112, 100.8, -84);
    for (const at of [P(148.5, 98.6, -104.4), P(154, 97.7, -100), P(148, 98.2, -98), P(150, 98, -106)]) {
      expect(door(at, fire), `${at.x},${at.z}`).toEqual([143, -102]);
    }
    // out that far, on at the fire (and never back at the mouth while still near it)
    expect(door(P(143.5, 99.8, -101.5), fire)).toBe(null);
    expect(door(P(144.5, 99.6, -100), fire)).toBe(null);
    // deep in the passage, the mouth first
    expect(door(P(165, 92, -96.6), fire)).toEqual([150, -100]);
  });

  it('no doorway when you are already there, or nothing is under', () => {
    expect(door(P(-55, 150, 5), P(-50, 150, 10))).toBe(null);
    expect(door(P(0, 236, 0), P(50, 240, 50))).toBe(null);
  });
});
