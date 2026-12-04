// The talk shot starts on the frame the talk opens, whatever view the hero had: with the sling drawn the view was the
// hero's own eye and the shot waited for it to end, which it never did, so Marigold's first line typed over the grass
// at her feet (the phone play-through, round 6).
import { describe, expect, it, vi } from 'vitest';

vi.mock('../art/human', () => ({ NPC_LOOKS: {} }));

import type { Game } from './game';
import { TalkCam } from './talkcam';

function stage(drawn: 'melee' | 'ranged') {
  let talked: ((e: { npc: string }) => void) | null = null;
  const cam = {
    layout: 'portrait', fp: drawn === 'ranged' ? 1 : 0, wantFP: drawn === 'ranged', cine: 0, shots: 0,
    get inCine() { return this.cine > 0.02; },
    cineShot() { this.shots++; this.cine = 0.05; },
    cineMove() {},
    cineEnd() { this.cine = 0; },
  };
  const player = {
    drawn, pos: { x: 0, y: 0, z: 2.4 }, override: null, grounded: true,
    swap() { this.drawn = this.drawn === 'ranged' ? 'melee' : 'ranged'; cam.wantFP = this.drawn === 'ranged'; },
  };
  const windows = { isOpen: false };
  const g = {
    bus: { on: (name: string, f: (e: { npc: string }) => void) => { if (name === 'npcTalked') talked = f; } },
    windows, cam, player,
    engine: { width: 402, height: 874 },
    locate: () => ({ x: 0, y: 0, z: 0 }),
    // an open yard: nothing between, nothing behind, flat ground 1.2 under a probe from 1.2 up
    physics: { sweep: (_x: number, _y: number, _z: number, _dx: number, _dy: number, _dz: number, max: number) => max, raycast: () => 1.2 },
  };
  const tc = new TalkCam(g as unknown as Game);
  const open = () => { windows.isOpen = true; talked!({ npc: 'marigold' }); };
  return { tc, cam, player, open };
}

describe('the talk shot', () => {
  it('starts on the first frame of a talk with the weapon in hand', () => {
    const s = stage('melee');
    s.open();
    s.tc.update(1 / 60, 1 / 60);
    expect(s.cam.shots).toBe(1);
  });

  it('starts on the first frame of a talk with the sling drawn, and puts the sling away', () => {
    const s = stage('ranged');
    s.open();
    s.tc.update(1 / 60, 1 / 60);
    expect(s.cam.shots).toBe(1);
    expect(s.player.drawn).toBe('melee');
    expect(s.cam.wantFP).toBe(false);
  });
});
