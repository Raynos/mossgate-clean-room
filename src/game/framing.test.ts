import { describe, expect, it } from 'vitest';
import { bodyShown, layoutOf, shareOfHeight, tiltFor, TRAVEL } from './framing';

const rad = (d: number): number => (d * Math.PI) / 180;
// the vertical field of view each layout really gets (engine.setFov widens portrait)
const VFOV = { portrait: rad(78.87), landscape: rad(56), desktop: rad(56) };
const HERO = 1.94; // feet to the tip of the hood

describe('the travel shot', () => {
  it('knows a phone on its side from a desktop window', () => {
    expect(layoutOf(402, 874)).toBe('portrait');
    expect(layoutOf(874, 402)).toBe('landscape');
    expect(layoutOf(1440, 900)).toBe('desktop');
  });

  it('keeps the hero to a fifth of a portrait screen, and a third of a wide one', () => {
    expect(shareOfHeight(HERO, TRAVEL.portrait.depth, VFOV.portrait)).toBeLessThanOrEqual(0.2);
    expect(shareOfHeight(HERO, TRAVEL.landscape.depth, VFOV.landscape)).toBeLessThanOrEqual(0.33);
    expect(shareOfHeight(HERO, TRAVEL.desktop.depth, VFOV.desktop)).toBeLessThanOrEqual(0.33);
  });

  it('puts the feet in the lower third by tipping the boom', () => {
    for (const k of ['portrait', 'landscape', 'desktop'] as const) {
      const f = TRAVEL[k];
      const tilt = tiltFor(f.feet, VFOV[k], 1.26, f.depth);
      expect(tilt).toBeGreaterThan(0.08);
      // where the feet land with that tilt and a level line of sight
      const ndc = -(f.depth * Math.sin(tilt) + 1.26) / (f.depth * Math.cos(tilt) * Math.tan(VFOV[k] / 2));
      expect((ndc + 1) / 2).toBeGreaterThan(f.feet - 0.04);
      expect((ndc + 1) / 2).toBeLessThan(f.feet + 0.04);
    }
  });

  it('drops the tilt when the lens is squeezed in close', () => {
    expect(tiltFor(0.15, VFOV.portrait, 1.26, 1)).toBe(0);
    expect(tiltFor(0.15, VFOV.portrait, 1.26, 3)).toBeLessThan(tiltFor(0.15, VFOV.portrait, 1.26, 6.6));
  });

  it('dithers the body away as the lens closes on it', () => {
    expect(bodyShown(3)).toBe(1);
    expect(bodyShown(0.5)).toBe(0);
    expect(bodyShown(1.2)).toBeGreaterThan(0);
    expect(bodyShown(1.2)).toBeLessThan(1);
  });
});
