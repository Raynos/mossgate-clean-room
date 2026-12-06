// Creature families, second half: golem, moth, crow, ram, bogle, warden.
import { FAMILIES, TAU, bone, clamp01, eyes, gait, plate, shadeHex, turns, type CreatureAnim, type Variant } from './creatures';
import type { Geo } from './geo';
import type { Rig } from './rig';

const H = Math.PI / 2;
const sp01 = (a: CreatureAnim, full: number): number => clamp01(a.speed / full);

// ================================================================ golem
// A cobble: quarry stones that got up and walked, moss on its shoulders.
{
  const HIPS = 0, CHEST = 1, HEAD = 2, AL = 3, FL = 4, AR = 5, FR = 6, LL = 7, LR = 8;
  FAMILIES.golem = {
    hide: 'stone',
    stride: 2.1,
    outline: 0.022,
    bones: [bone('hips', -1, 0, 0.95, 0), bone('chest', 0, 0, 1.5, 0.05), bone('head', 1, 0, 2.05, 0.2), bone('armL', 1, 0.85, 1.95, 0), bone('foreL', 3, 1.0, 1.25, 0.1), bone('armR', 1, -0.85, 1.95, 0), bone('foreR', 5, -1.0, 1.25, 0.1), bone('legL', 0, 0.4, 0.85, 0), bone('legR', 0, -0.4, 0.85, 0)],
    build(g: Geo, v: Variant): void {
      const jack = v.elite === 'rubblejack', fore = v.elite === 'foreman';
      // (a warm quarry stone two steps darker than it was: in full sun the old greys came out the colour of the paper)
      const stone = jack ? 0x4f463c : 0x565047, light = jack ? 0x6f6453 : 0x7a715f, dark = shadeHex(stone, 0.6), moss = 0x6f9a48;
      const eye = v.rare ? 0xd08aff : 0xffb84a;
      g.ico(0.5, 1, [0, 0.98, 0, 0, 0, 0, 1.1, 0.8, 0.9], { color: dark, lumpy: 0.06, speckle: 0.1, bone: HIPS, seed: 2 });
      // A split quarry stratum makes a broad slanted shoulder above a smaller load-bearing block.
      g.loft([[1.16, 0.52, 0.43, -0.04, 0], [1.3, 0.69, 0.58, -0.065, 0.012],
        [1.66, 0.795, 0.654, -0.081, 0.029], [1.744, 0.721, 0.59, -0.062, 0.03]], 9,
        { color: dark, colorTop: stone, bone: CHEST, flat: true }, 0.036);
      g.loft([[1.666, 0.755, 0.605, -0.045, 0.032], [1.808, 0.874, 0.694, -0.061, 0.036],
        [2.062, jack ? 0.99 : 0.898, 0.618, -0.103, -0.032], [2.242, 0.695, 0.463, 0.016, -0.024],
        [2.315, 0.47, 0.34, 0.094, -0.044]], 9, { color: stone, colorTop: light, bone: CHEST, flat: true }, 0.058);
      g.ico(0.3, 1, [0.3, 1.36, 0.42], { color: light, lumpy: 0.05, bone: CHEST, seed: 4 });
      g.ico(0.26, 1, [-0.34, 1.5, 0.46], { color: dark, lumpy: 0.05, bone: CHEST, seed: 5 });
      // moss and a sprig growing where the rain collects
      g.sphere(0.5, [0.2, 2.28, -0.1, 0, 0, 0, 1.3, 0.3, 1], { color: moss, colorTop: 0x9cc85a, bone: CHEST }, 9, 5);
      g.sphere(0.3, [-0.55, 2.2, 0.0, 0, 0, 0.3, 1.2, 0.3, 1], { color: moss, bone: CHEST }, 8, 5);
      g.limb(0.5, 2.36, -0.15, 0.56, 2.72, -0.2, 0.025, 0.018, 4, { color: 0x5a4632, bone: CHEST });
      for (const [x, y, z] of [[0.56, 2.74, -0.2], [0.66, 2.66, -0.16], [0.48, 2.64, -0.26]] as const) g.ico(0.085, 0, [x, y, z], { color: 0x8cc04a, bone: CHEST });
      g.ico(0.05, 0, [0.57, 2.82, -0.2], { color: 0xfff1a0, bone: CHEST, glow: 0.4 });
      // lichen in ochre and rust where the sun reaches, a quarryman's chalk mark, and dark seams where stone sits on stone
      for (const [x, y, z, r, c] of [[0.52, 1.95, 0.5, 0.2, 0xc9a23c], [-0.3, 1.2, 0.6, 0.15, 0xb0683a], [0.1, 2.05, 0.62, 0.11, 0xd9bc58], [-0.62, 1.75, 0.42, 0.13, 0xc9a23c], [0.3, 1.7, -0.66, 0.22, 0xb0683a]] as const) for (let k = 0; k < 3; k++) g.ico(r * (0.75 - k * 0.17), 1, [x + (k - 1) * r * 0.8, y + (k % 2 ? 0.6 : -0.3) * r, z + (z > 0 ? -1 : 1) * Math.abs(k - 1) * 0.05, 0, x * 1.1, k * 1.3, 1, 1, 0.2], { color: shadeHex(c, 0.9 + k * 0.1), lumpy: 0.1, bone: CHEST, seed: 40 + k });
      for (const [x, y, rz, w] of [[-0.1, 1.82, 0.5, 0.3], [-0.02, 1.72, -0.6, 0.22], [0.08, 1.8, 1.57, 0.2]] as const) g.box(w, 0.035, 0.03, [x, y, 0.71, 0, 0, rz], { color: 0xf1ecdc, bone: CHEST });
      g.cyl(0.6, 0.66, 0.07, 9, [0, 1.2, 0.02, 0, 0, 0, 1.1, 1, 0.86], { color: 0x2c2924, bone: HIPS });
      // a small head sunk between the shoulders
      g.ico(0.3, 1, [0, 2.2, 0.3, 0, 0, 0, 1.05, 0.9, 1], { color: light, lumpy: 0.04, bone: HEAD, seed: 6 });
      g.box(0.4, 0.1, 0.08, [0, 2.24, 0.56], { color: 0x26221e, bone: HEAD });
      eyes(g, 0.11, 2.24, 0.58, 0.05, HEAD, eye, 2.2);
      g.loft([[1.973, 0.119, 0.09, -0.019, 0.446], [2.02, 0.197, 0.119, -0.014, 0.476],
        [2.101, 0.175, 0.122, 0.013, 0.473]], 7, { color: dark, colorTop: light, bone: HEAD }, 0.012);
      for (const side of [-1, 1]) {
        g.sweep([[0.016 * side, 2.286, 0.578, 0.048], [0.132 * side, 2.319, 0.565, 0.064],
          [0.245 * side, 2.292, 0.513, 0.038]], 5, { color: dark, colorTop: light, bone: HEAD }, 0.7);
      }
      if (v.rare) for (const [x, y, z, r, rx, rz] of [[0.3, 2.3, -0.4, 0.13, -0.5, -0.3], [-0.2, 2.4, -0.42, 0.16, -0.4, 0.3], [0.0, 2.05, -0.62, 0.12, -1.0, 0], [-0.5, 1.9, -0.45, 0.1, -0.8, 0.5]] as const) g.cone(r, r * 3.6, 5, [x, y, z, rx, 0, rz], { color: 0x9a5ad8, colorTop: 0xe6c0ff, bone: CHEST, glow: 0.9 });
      if (jack) {
        // a pick, a barrow wheel and half a rail stuck in the heap
        g.limb(-0.4, 2.1, -0.5, -0.9, 3.0, -0.75, 0.04, 0.04, 5, { color: 0x6a4a2c, bone: CHEST });
        g.box(0.55, 0.07, 0.07, [-0.9, 3.0, -0.75, 0, 0.4, 0.5], { color: 0x4c4f58, bone: CHEST });
        g.cyl(0.36, 0.36, 0.08, 10, [0.45, 1.55, -0.68, H, 0, 0], { color: 0x6a4a2c, bone: CHEST });
        g.cyl(0.08, 0.08, 0.14, 6, [0.45, 1.55, -0.72, H, 0, 0], { color: 0x4c4f58, bone: CHEST });
      }
      if (fore) {
        // The foreman's lamp and riveted hood break the profile above the brow.
        g.cyl(0.111, 0.135, 0.094, 8, [0, 2.455, 0.598, H, 0, 0], { color: 0x4a4140, bone: HEAD });
        g.cyl(0.085, 0.085, 0.022, 8, [0, 2.455, 0.682, H, 0, 0], { color: 0xffce70, bone: HEAD, glow: 0.55 });
        g.sphere(0.36, [0, 2.38, 0.28, 0, 0, 0, 1, 0.72, 1], { color: 0xf0b62c, colorTop: 0xffd95a, bone: HEAD }, 10, 6);
        g.cyl(0.42, 0.42, 0.035, 10, [0, 2.36, 0.34], { color: 0xd89a1c, bone: HEAD });
        for (const s of [1, -1]) g.cone(0.07, 0.3, 4, [0.12 * s, 2.06, 0.6, Math.PI, 0, 0.5 * s], { color: 0x7a9a4a, bone: HEAD });
      }
      for (const s of [1, -1]) {
        const up = s > 0 ? AL : AR, lo = s > 0 ? FL : FR, leg = s > 0 ? LL : LR;
        g.ico(0.38, 1, [0.86 * s, 2.0, 0], { color: stone, colorTop: light, lumpy: 0.06, bone: up, seed: 7 + s });
        g.limb(0.86 * s, 1.95, 0, 1.0 * s, 1.3, 0.1, 0.22, 0.2, 6, { color: dark, bone: up });
        g.ico(0.4, 1, [1.02 * s, 0.9, 0.14, 0, 0, 0, 1, 1.45, 1], { color: stone, colorTop: light, lumpy: 0.07, speckle: 0.1, bone: lo, seed: 9 + s });
        g.ico(0.37, 1, [1.02 * s, 0.42, 0.2], { color: light, lumpy: 0.06, bone: lo, seed: 11 + s });
        g.cyl(0.3, 0.3, 0.06, 7, [1.02 * s, 0.62, 0.17], { color: 0x2c2924, bone: lo });
        g.ico(0.2, 1, [0.9 * s, 2.3, 0.05, 0, 0, 0.3 * s, 1.2, 0.3, 1], { color: s > 0 ? 0xb8922f : moss, lumpy: 0.08, bone: up, seed: 50 + s });
        g.ico(0.34, 1, [0.4 * s, 0.46, 0, 0, 0, 0, 1, 1.45, 1], { color: stone, lumpy: 0.06, bone: leg, seed: 13 + s });
        g.box(0.5, 0.2, 0.66, [0.4 * s, 0.1, 0.08], { color: dark, bone: leg });
      }
    },
    pose(rig: Rig, a: CreatureAnim, w: number, s: number): void {
      const sp = sp01(a, 1.6), t = a.time + a.seed, st = Math.sin(a.phase);
      rig.p(HIPS, 0, Math.sin(t * 1.5) * 0.02 - Math.abs(Math.cos(a.phase)) * 0.06 * sp, 0); rig.r(HIPS, 0.06 * sp, 0, st * 0.07 * sp);
      rig.r(CHEST, Math.sin(t * 1.5) * 0.03 + 0.06, -st * 0.12 * sp); rig.r(HEAD, Math.sin(t * 0.8) * 0.05, Math.sin(t * 0.6) * 0.22 * (1 - sp));
      rig.r(LL, -st * 0.55 * sp); rig.r(LR, st * 0.55 * sp);
      rig.r(AL, st * 0.45 * sp, 0, 0.06 + Math.sin(t * 1.5) * 0.02); rig.r(AR, -st * 0.45 * sp, 0, -0.06 - Math.sin(t * 1.5) * 0.02);
      rig.r(FL, -0.15 - Math.max(0, st) * 0.3 * sp); rig.r(FR, -0.15 - Math.max(0, -st) * 0.3 * sp);
      if (!a.stage) return;
      switch (a.anim) {
        case 'slam': case 'whistle':
          rig.r(AL, -2.8 * w - 0.7 * s, 0, 0.2 * w); rig.r(AR, -2.8 * w - 0.7 * s, 0, -0.2 * w); rig.r(FL, -0.3 * w); rig.r(FR, -0.3 * w);
          rig.r(CHEST, -0.38 * w + 0.75 * s); rig.r(HEAD, -0.3 * w + 0.2 * s); rig.p(HIPS, 0, 0.06 * w - 0.2 * s, 0); a.squash *= 1 + 0.06 * w - 0.1 * s; break;
        case 'throw':
          rig.r(AR, -2.7 * w - 0.8 * s, 0, -0.3 * w); rig.r(FR, -0.6 * w); rig.r(CHEST, -0.2 * w + 0.4 * s, -0.5 * w + 0.5 * s); rig.r(AL, -0.6 * w, 0, 0.3); break;
        case 'stomp':
          rig.r(LR, -1.1 * w + 0.1 * s); rig.r(HIPS, 0, 0, -0.14 * w); rig.r(AL, 0, 0, 0.5 * w); rig.r(AR, 0, 0, -0.5 * w); rig.p(HIPS, 0, 0.1 * w - 0.22 * s, 0); a.squash *= 1 - 0.1 * s; break;
        case 'roll':
          rig.r(HIPS, 0.4 * w + turns(a, 2)); rig.r(AL, -1.0 * w, 0, -0.4 * w); rig.r(AR, -1.0 * w, 0, 0.4 * w); rig.r(HEAD, 0.5 * w); a.squash *= 1 - 0.15 * w; break;
        default: // punch
          rig.r(AR, 0.9 * w - 1.5 * s, 0, -0.2 * w); rig.r(FR, -1.1 * w - 0.2 * s); rig.r(CHEST, 0.22 * s, -0.55 * w + 0.7 * s); rig.r(AL, -0.5 * w, 0, 0.25); rig.p(HIPS, 0, 0, -0.1 * w + 0.22 * s);
      }
    },
  };
}

// ================================================================ moth
// A fat furry moth with lantern-spot wings.
{
  const BODY = 0, WL = 1, WR = 2, HL = 3, HR = 4, AB = 5, HEAD = 6;
  FAMILIES.moth = {
    hide: 'wash',
    stride: 2,
    outline: 0.012,
    double: true,
    bones: [bone('body', -1, 0, 0.3, 0), bone('wingL', 0, 0.1, 0.38, 0.06), bone('wingR', 0, -0.1, 0.38, 0.06), bone('hindL', 0, 0.09, 0.33, -0.08), bone('hindR', 0, -0.09, 0.33, -0.08), bone('abdomen', 0, 0, 0.28, -0.12), bone('head', 0, 0, 0.34, 0.18)],
    build(g: Geo, v: Variant): void {
      const mother = v.elite === 'moonmother', moon = v.rare || mother;
      const fur = moon ? 0xf4f6ff : 0xeadfc2, wing = moon ? 0xcfd8f2 : 0xd9b98a, edge = moon ? 0x6f7fb8 : 0x8a5a3a, spot = moon ? 0x9fd0ff : 0x7ff0d4;
      g.ico(0.18, 1, [0, 0.33, 0.02, 0, 0, 0, 1, 1, 1.15], { color: fur, lumpy: 0.03, bone: BODY });
      g.ico(0.2, 1, [0, 0.37, 0.1, 0, 0, 0, 1.05, 0.7, 0.7], { color: 0xffffff, lumpy: 0.03, bone: BODY });
      g.ico(0.14, 1, [0, 0.27, -0.3, 0, 0, 0, 1, 0.95, 1.75], { color: shadeHex(fur, 0.9), colorTop: fur, bone: AB });
      for (let i = 0; i < 3; i++) g.cyl(0.125 - i * 0.02, 0.135 - i * 0.02, 0.03, 7, [0, 0.27, -0.2 - i * 0.11, H, 0, 0], { color: edge, bone: AB });
      g.ico(0.125, 1, [0, 0.37, 0.22], { color: fur, bone: HEAD });
      eyes(g, 0.085, 0.39, 0.28, 0.06, HEAD, 0x1a1420);
      for (const s of [1, -1]) {
        g.limb(0.04 * s, 0.47, 0.25, 0.2 * s, 0.7, 0.4, 0.014, 0.01, 4, { color: edge, bone: HEAD });
        for (let i = 1; i <= 4; i++) { const u = i / 4.5; const x = (0.04 + 0.16 * u) * s, y = 0.47 + 0.23 * u, z = 0.25 + 0.15 * u; g.limb(x, y, z, x + 0.07 * s, y + 0.02, z - 0.04, 0.008, 0.004, 3, { color: edge, bone: HEAD }); g.limb(x, y, z, x - 0.05 * s, y + 0.05, z + 0.02, 0.008, 0.004, 3, { color: edge, bone: HEAD }); }
        g.ico(0.025, 0, [0.2 * s, 0.71, 0.4], { color: spot, bone: HEAD, glow: 1.6 });
        const fw = s > 0 ? WL : WR, hw = s > 0 ? HL : HR;
        plate(g, [[0, -0.08], [0.19, 0.339], [0.52, 0.476], [0.79, 0.456], [1.015, 0.282], [0.979, 0.167], [0.893, 0.114], [0.922, 0.029], [0.812, -0.024], [0.779, -0.102], [0.631, -0.118], [0.546, -0.197], [0.12, -0.16]], 0.014, [0.1 * s, 0.38, 0.06, 0, 0, 0, s, 1, 1], { color: wing, bone: fw });
        plate(g, [[0.52, 0.476], [0.79, 0.456], [1.015, 0.282], [0.979, 0.167], [0.893, 0.114], [0.922, 0.029], [0.812, -0.024], [0.779, -0.102], [0.699, -0.107], [0.761, 0.059], [0.844, 0.16], [0.881, 0.256], [0.741, 0.397]], 0.02, [0.1 * s, 0.38, 0.06, 0, 0, 0, s, 1, 1], { color: edge, bone: fw });
        plate(g, [[0.08, 0.044], [0.239, 0.16], [0.52, 0.345], [0.644, 0.368], [0.427, 0.247], [0.24, 0.123]],
          0.019, [0.1 * s, 0.382, 0.06, 0, 0, 0, s, 1, 1], { color: shadeHex(edge, 1.27), bone: fw });
        g.cyl(0.12, 0.12, 0.022, 10, [(0.1 + 0.6) * s, 0.372, 0.16], { color: 0x2a2230, bone: fw });
        g.cyl(0.085, 0.085, 0.026, 10, [(0.1 + 0.6) * s, 0.371, 0.16], { color: spot, bone: fw, glow: 1.5 });
        g.cyl(0.035, 0.035, 0.03, 8, [(0.1 + 0.6) * s, 0.37, 0.16], { color: 0xffffff, bone: fw, glow: 2.2 });
        plate(g, [[0, 0.04], [0.42, 0.02], [0.62, -0.26], [0.5, -0.52], [mother ? 0.42 : 0.3, mother ? -1.0 : -0.6], [0.16, -0.44], [0.02, -0.2]], 0.012, [0.09 * s, 0.33, -0.08, 0, 0, 0, s, 1, 1], { color: shadeHex(wing, 0.92), bone: hw });
        g.cyl(0.07, 0.07, 0.02, 8, [(0.09 + 0.36) * s, 0.325, -0.34], { color: spot, bone: hw, glow: 1.2 });
      }
      if (mother) { g.cone(0.05, 0.16, 4, [0, 0.47, 0.2, -0.3, 0, 0], { color: 0xdfe8ff, bone: HEAD, glow: 1.2 }); for (const s of [1, -1]) g.cone(0.035, 0.13, 4, [0.07 * s, 0.46, 0.2, -0.3, 0, -0.5 * s], { color: 0xdfe8ff, bone: HEAD, glow: 1.2 }); }
    },
    pose(rig: Rig, a: CreatureAnim, w: number, s: number): void {
      const sp = sp01(a, 4), t = a.time + a.seed;
      // A quick downbeat hangs at the top. The broad hindwings trail the forewings a fraction.
      const beat = t * (a.aggro ? 16.7 : 13.2) + 0.18 * Math.sin(t * 2.1);
      const fl = Math.sin(beat + 0.31 * Math.cos(beat)), fl2 = Math.sin(beat - 0.79 + 0.25 * Math.cos(beat - 0.79));
      let amp = 0.75, base = 0.25;
      rig.p(BODY, 0, -fl * 0.035, 0); rig.r(BODY, 0.2 * sp - 0.15, 0, Math.sin(t * 1.4) * 0.08);
      rig.r(AB, Math.sin(t * 3) * 0.12 + 0.2 * (1 - sp)); rig.r(HEAD, Math.sin(t * 2.2) * 0.1);
      if (a.stage) {
        if (a.anim === 'dive') { rig.r(BODY, -0.7 * w + 1.0 * s); amp = 0.75 * (1 - s * 0.85); base = 0.25 + 0.7 * w + 0.5 * s; rig.r(WL, 0, -0.6 * s); rig.r(WR, 0, 0.6 * s); rig.r(HL, 0, -0.5 * s); rig.r(HR, 0, 0.5 * s); }
        else { // shed, flare, call: fold, then snap open
          amp = 0.75 * (1 - Math.max(w, s) * 0.8); base = 0.25 + 1.0 * w - 0.35 * s; rig.r(BODY, -0.5 * w, turns(a, a.anim === 'flare' ? 1 : 0), Math.sin(a.time * 40) * 0.2 * s); a.squash *= 1 - 0.1 * w + 0.15 * s;
        }
      }
      rig.r(WL, 0, 0, base + fl * amp); rig.r(WR, 0, 0, -base - fl * amp); rig.r(HL, 0, 0, base * 0.8 + fl2 * amp * 0.8); rig.r(HR, 0, 0, -base * 0.8 - fl2 * amp * 0.8);
    },
  };
}

// ================================================================ crow
// The gale crow: slate feathers, a storm scarf, wide fingered wings.
{
  const BODY = 0, HEAD = 1, WL = 2, TL = 3, WR = 4, TR = 5, TAIL = 6, LEGS = 7;
  FAMILIES.crow = {
    hide: 'fur',
    stride: 2,
    outline: 0.013,
    double: true,
    bones: [bone('body', -1, 0, 0.3, 0), bone('head', 0, 0, 0.4, 0.24), bone('wingL', 0, 0.14, 0.38, 0.04), bone('tipL', 2, 0.62, 0.38, 0.02), bone('wingR', 0, -0.14, 0.38, 0.04), bone('tipR', 4, -0.62, 0.38, 0.02), bone('tail', 0, 0, 0.3, -0.3), bone('legs', 0, 0, 0.2, 0)],
    build(g: Geo, v: Variant): void {
      const storm = v.elite === 'stormcaller';
      const body = 0x35405a, chest = 0x56637f, wing = v.rare ? 0xeef2fa : 0x2c3650, tipC = v.rare ? 0xc6d0e6 : storm ? 0x6a7fb8 : 0x46527a, beak = 0xf0a42c, eye = storm ? 0xfff07a : 0xfff6dc;
      g.ico(0.22, 2, [0, 0.3, 0, 0, 0, 0, 0.95, 0.92, 1.55], { color: body, colorTop: shadeHex(body, 1.15), bone: BODY });
      g.sphere(0.19, [0, 0.26, 0.14, 0, 0, 0, 0.95, 0.9, 1.1], { color: chest, bone: BODY });
      g.ico(0.155, 1, [0, 0.45, 0.3], { color: body, bone: HEAD });
      g.sweep([[0, 0.445, 0.384, 0.057], [0, 0.453, 0.432, 0.073], [0, 0.448, 0.516, 0.054],
        [0, 0.415, 0.604, 0.026], [0, 0.39, 0.623, 0.006]], 6, { color: 0xa16a27, colorTop: beak, bone: HEAD }, 0.72);
      g.sweep([[0, 0.407, 0.401, 0.047], [0, 0.397, 0.497, 0.04], [0, 0.406, 0.592, 0.011]], 6,
        { color: 0x745023, colorTop: 0xd79535, bone: HEAD }, 0.71);
      eyes(g, 0.1, 0.48, 0.38, 0.035, HEAD, eye, storm ? 2.2 : 0.5);
      for (const s of [1, -1]) g.ico(0.014, 0, [0.105 * s, 0.48, 0.412], { color: 0x12141c, bone: HEAD });
      for (let i = 0; i < 3; i++) g.cone(0.03, 0.16 + i * 0.03, 4, [(i - 1) * 0.04, 0.56, 0.2, -1.0 - i * 0.1, 0, (1 - i) * 0.2], { color: storm ? 0xfff07a : body, bone: HEAD, glow: storm ? 1.2 : undefined });
      // storm scarf, tails streaming
      g.cyl(0.13, 0.15, 0.06, 8, [0, 0.36, 0.2, 0.5, 0, 0], { color: 0x8fc8e8, bone: BODY });
      for (const s of [1, -1]) g.cone(0.04, 0.34, 4, [0.07 * s, 0.37, 0.12, -1.75, 0.3 * s, 0, 1, 1, 0.35], { color: 0x8fc8e8, colorTop: 0xdff2ff, bone: TAIL });
      for (const s of [1, -1]) {
        const wb = s > 0 ? WL : WR, tb = s > 0 ? TL : TR;
        plate(g, [[0, 0.16], [0.5, 0.2], [0.5, -0.22], [0.36, -0.3], [0.24, -0.24], [0.12, -0.3], [0, -0.2]], 0.022, [0.14 * s, 0.38, 0.04, 0, 0, 0, s, 1, 1], { color: wing, bone: wb });
        plate(g, [[0, 0.2], [0.34, 0.2], [0.648, 0.034], [0.379, 0.007], [0.582, -0.219], [0.316, -0.095], [0.423, -0.337], [0.219, -0.164], [0.244, -0.36], [0.087, -0.219], [0, -0.22]], 0.018, [0.64 * s, 0.38, 0.02, 0, 0, 0, s, 1, 1], { color: tipC, bone: tb });
        g.limb(0.14 * s, 0.39, 0.16, 0.64 * s, 0.39, 0.2, 0.04, 0.03, 5, { color: body, bone: wb });
        g.limb(0.05 * s, 0.2, 0.02, 0.06 * s, 0.07, 0.06, 0.016, 0.014, 4, { color: beak, bone: LEGS });
        for (let i = -1; i <= 1; i++) g.limb(0.06 * s, 0.07, 0.06, (0.06 + i * 0.035) * s, 0.04, 0.13, 0.012, 0.006, 3, { color: beak, bone: LEGS });
      }
      plate(g, [[-0.07, 0], [0.07, 0], [0.24, -0.47], [0.147, -0.445], [0.112, -0.51], [0.04, -0.386], [0, -0.338], [-0.113, -0.512], [-0.147, -0.447], [-0.24, -0.47]], 0.02, [0, 0.3, -0.26], { color: wing, bone: TAIL });
    },
    pose(rig: Rig, a: CreatureAnim, w: number, s: number): void {
      const sp = sp01(a, 5), t = a.time + a.seed;
      const glide = a.stage ? 0 : Math.max(0, Math.sin(t * 1.43)) ** 2 * sp;
      const fl = Math.sin(t * 8.9) * (1 - 0.92 * glide), tip = Math.sin(t * 8.9 - 0.9) * (1 - 0.85 * glide);
      rig.r(BODY, 0, 0, glide * Math.sin(t * 0.88) * 0.23);
      let amp = 0.62 - 0.25 * sp, base = 0.12, sweep = 0;
      rig.p(BODY, 0, -fl * 0.05 * (1 - sp * 0.5), 0); rig.r(BODY, 0.25 * sp - 0.2 * (1 - sp), 0, Math.sin(t * 1.1) * 0.1);
      rig.r(HEAD, -0.25 * sp + 0.2 + Math.sin(t * 1.7) * 0.08, Math.sin(t * 0.9) * 0.3 * (1 - sp)); rig.r(TAIL, Math.sin(t * 2.1) * 0.12 - 0.1 * sp); rig.r(LEGS, 0.9 * sp + 0.3);
      if (a.stage) {
        if (a.anim === 'swoop' || a.anim === 'dive') { rig.r(BODY, -0.6 * w + 0.85 * s); base = 0.12 + 0.9 * w + 0.15 * s; amp *= 1 - s * 0.9; sweep = 0.75 * s; rig.r(LEGS, -1.4 * s); }
        else if (a.anim === 'call') { rig.r(BODY, -0.7 * Math.max(w, s)); rig.r(HEAD, -0.7 * Math.max(w, s)); base = 0.12 + 0.7 * Math.max(w, s); amp *= 0.3; }
        else { rig.r(BODY, -0.75 * w - 0.3 * s); base = 0.12 + 1.0 * w - 0.5 * s; amp *= 1 - Math.max(w, s); sweep = 0.5 * w - 1.0 * s; }
      }
      rig.r(WL, 0, -sweep, base + fl * amp); rig.r(WR, 0, sweep, -base - fl * amp);
      rig.r(TL, 0, -sweep * 0.6, tip * amp * 0.9 - base * 0.5); rig.r(TR, 0, sweep * 0.6, -tip * amp * 0.9 + base * 0.5);
    },
  };
}

// ================================================================ ram
// The tor ram: a cloud of wool on dark legs behind a great curl of horn.
{
  const HIPS = 0, CHEST = 1, HEAD = 2, TAIL = 3, FL = 4, FR = 5, BL = 6, BR = 7, LEGS = [FL, FR, BL, BR];
  FAMILIES.ram = {
    hide: 'fur',
    stride: 3.4,
    outline: 0.02,
    bones: [bone('hips', -1, 0, 0.95, -0.4), bone('chest', 0, 0, 0.98, 0.28), bone('head', 1, 0, 1.2, 0.66), bone('tail', 0, 0, 1.0, -0.86), bone('fl', 1, 0.26, 0.76, 0.36), bone('fr', 1, -0.26, 0.76, 0.36), bone('bl', 0, 0.26, 0.76, -0.46), bone('br', 0, -0.26, 0.76, -0.46)],
    build(g: Geo, v: Variant): void {
      const bell = v.elite === 'bellwether';
      const wool = bell ? 0xe6dcc6 : 0xf2e9d4, woolS = 0xc9bca0, face = 0x3a3038, horn = v.rare ? 0xe0a82c : 0xb8a88a, hornT = v.rare ? 0xffe07a : 0xe6dcc0;
      g.ico(0.52, 2, [0, 1.04, 0.24], { color: woolS, colorTop: wool, lumpy: 0.07, bone: CHEST, seed: 2 });
      g.ico(0.5, 2, [0, 1.02, -0.12, 0, 0, 0, 1, 0.95, 1], { color: woolS, colorTop: wool, lumpy: 0.07, bone: HIPS, bone2: CHEST, seed: 3 });
      g.ico(0.46, 2, [0, 0.99, -0.48], { color: woolS, colorTop: wool, lumpy: 0.07, bone: HIPS, seed: 4 });
      g.ico(0.2, 1, [0, 1.42, 0.5], { color: wool, lumpy: 0.05, bone: CHEST, seed: 5 });
      g.ico(0.12, 1, [0, 1.0, -0.92], { color: wool, lumpy: 0.03, bone: TAIL });
      // long dark face
      g.ico(0.21, 1, [0, 1.22, 0.8, 0.35, 0, 0, 0.82, 0.95, 1.4], { color: face, bone: HEAD });
      g.ico(0.12, 1, [0, 1.1, 1.02, 0.35, 0, 0, 1, 0.8, 1], { color: 0x6a5a5c, bone: HEAD });
      g.ico(0.16, 1, [0, 1.42, 0.7], { color: wool, lumpy: 0.04, bone: HEAD });
      for (const s of [1, -1]) {
        g.ico(0.045, 1, [0.14 * s, 1.27, 0.9], { color: 0xf4c84a, bone: HEAD, glow: 0.5 });
        g.box(0.02, 0.022, 0.07, [0.178 * s, 1.27, 0.9], { color: 0x1a1612, bone: HEAD });
        g.cone(0.06, 0.2, 4, [0.2 * s, 1.26, 0.68, 0, 0, -1.5 * s, 1, 1, 0.5], { color: face, bone: HEAD });
        // the horn: a ridged spiral, out, back, down and round
        const curl: [number, number, number, number][] = [[0.14 * s, 1.4, 0.72, 0.136]];
        for (let i = 0; i <= 13; i++) {
          const th = (i / 13) * (bell ? 5.67 : 5.26), rad = (bell ? 0.424 : 0.362) - i * 0.012;
          curl.push([(0.186 + i * 0.028) * s, 1.32 + Math.cos(th) * rad * 0.84, 0.658 - Math.sin(th) * rad,
            0.134 - i * 0.0094]);
        }
        g.sweep(curl, 8, { color: shadeHex(horn, 0.85), colorTop: hornT, bone: HEAD });
        for (const j of [3, 6, 9]) {
          const [x, y, z, r] = curl[j], [xx, yy, zz] = curl[j + 1];
          g.limb(x, y, z, x + (xx - x) * 0.25, y + (yy - y) * 0.25, z + (zz - z) * 0.25,
            r * 1.044, r * 1.035, 8, { color: shadeHex(horn, 0.74), bone: HEAD });
        }
      }
      if (bell) {
        for (const side of [-1, 1]) {
          g.sweep([[0.09 * side, 1.4, 0.715, 0.076], [0.143 * side, 1.367, 0.879, 0.065],
            [0.104 * side, 1.29, 0.961, 0.045], [0.055 * side, 1.192, 1.038, 0.012]], 6,
            { color: woolS, colorTop: wool, bone: HEAD }, 0.57);
        }
        g.cyl(0.25, 0.27, 0.07, 9, [0, 1.02, 0.62, 0.9, 0, 0], { color: 0xd8443a, bone: CHEST });
        g.cone(0.17, 0.26, 8, [0, 0.72, 0.74], { color: 0xc9a04a, colorTop: 0xffe07a, bone: CHEST });
        g.cyl(0.19, 0.19, 0.03, 8, [0, 0.72, 0.74], { color: 0x9a7a34, bone: CHEST });
        g.ico(0.05, 0, [0, 0.68, 0.74], { color: 0x6a5228, bone: CHEST });
      }
      for (const [i, sx, z] of [[FL, 1, 0.36], [FR, -1, 0.36], [BL, 1, -0.46], [BR, -1, -0.46]] as const) {
        g.ico(0.2, 1, [0.26 * sx, 0.74, z], { color: woolS, lumpy: 0.04, bone: i });
        g.limb(0.26 * sx, 0.72, z, 0.26 * sx, 0.36, z + (z < 0 ? -0.07 : 0.03), 0.085, 0.06, 5, { color: face, bone: i });
        g.limb(0.26 * sx, 0.36, z + (z < 0 ? -0.07 : 0.03), 0.26 * sx, 0.08, z + 0.02, 0.06, 0.055, 5, { color: face, bone: i });
        g.cyl(0.07, 0.08, 0.09, 6, [0.26 * sx, 0, z + 0.03], { color: 0x1c1618, bone: i });
      }
    },
    pose(rig: Rig, a: CreatureAnim, w: number, s: number): void {
      const sp = sp01(a, 3), run = clamp01((a.speed - 4) / 3), t = a.time + a.seed, ph = a.phase;
      rig.p(HIPS, 0, Math.sin(t * 1.9) * 0.012 + Math.abs(Math.sin(ph)) * 0.04 * sp + Math.sin(ph + 1) * 0.07 * run, 0);
      rig.r(HIPS, Math.sin(ph + 0.6) * 0.1 * run); rig.r(CHEST, -Math.sin(ph + 0.6) * 0.16 * run);
      rig.r(HEAD, Math.sin(t * 1.3) * 0.05 + 0.1 * sp + 0.4 * run, Math.sin(t * 0.7) * 0.18 * (1 - sp)); rig.r(TAIL, 0, Math.sin(t * 7) * 0.4);
      gait(rig, LEGS, ph, 0.6 * sp + 0.35 * run, run);
      if (!a.stage) return;
      switch (a.anim) {
        case 'charge': {
          const paw = Math.max(0, Math.sin(a.time * 9));
          rig.r(HEAD, 0.65 * Math.max(w, a.stage === 2 ? 1 : 0)); rig.r(FR, -0.9 * w * paw); rig.r(HIPS, -0.1 * w); rig.p(HIPS, 0, 0, -0.14 * w);
          if (a.stage === 2) gait(rig, LEGS, a.time * 17, 0.95, 1);
          break;
        }
        case 'stomp': case 'toll': case 'bleat': case 'call':
          rig.r(HIPS, -0.6 * w + 0.12 * s); rig.r(FL, -0.9 * w + Math.sin(a.time * 12) * 0.3 * w); rig.r(FR, -0.9 * w - Math.sin(a.time * 12) * 0.3 * w); rig.r(HEAD, -0.3 * w + 0.5 * s); rig.r(BL, 0.5 * w); rig.r(BR, 0.5 * w);
          rig.p(HIPS, 0, -0.14 * s, 0); a.squash *= 1 - 0.1 * s; break;
        default: // butt
          rig.r(HEAD, 0.8 * w - 0.5 * s); rig.p(HIPS, 0, -0.05 * w, -0.16 * w + 0.36 * s); rig.r(CHEST, 0.14 * w - 0.1 * s);
      }
    },
  };
}

// ================================================================ bogle
// A barrow ghost under a sheet, with a bronze leaf-blade and grave ribbons.
{
  const BODY = 0, HEAD = 1, AR = 2, FR = 3, AL = 4, HEM = 5, FL = 6;
  FAMILIES.bogle = {
    hide: 'wash',
    stride: 2.5,
    floats: 0.06,
    bones: [bone('body', -1, 0, 1.0, 0), bone('head', 0, 0, 1.5, 0), bone('armR', 0, -0.32, 1.32, 0), bone('bladeR', 2, -0.42, 0.95, 0.12), bone('armL', 0, 0.32, 1.32, 0), bone('hem', 0, 0, 0.62, 0), bone('foreL', 4, 0.42, 0.95, 0.12)],
    build(g: Geo, v: Variant): void {
      const road = v.kind === 'roadbogle', king = v.elite === 'sleeperking';
      // (a cold wash from a moon-pale head down to a dusk hem: cream on cream it was a hole in the picture)
      const sheet = road ? 0xa9b2cc : king ? 0xd9cba4 : 0xb9c2de, shade = road ? 0x3f466e : king ? 0x5f4f74 : 0x4a5180, bronze = 0xc98a4a, bronzeT = 0xf0c880;
      g.loft([[0.49, 0.468, 0.424, 0.013, -0.028], [0.72, 0.427, 0.364, -0.011, -0.024],
        [1.046, 0.324, 0.299, -0.023, 0], [1.32, king ? 0.4 : 0.337, 0.271, 0, 0.017],
        [1.438, 0.234, 0.219, 0.017, 0.014]], 14, { color: shade, colorTop: sheet, bone: BODY }, 0.035);
      g.loft([[0.226, king ? 0.618 : 0.565, 0.504, 0.039, -0.043], [0.327, 0.543, 0.482, 0.026, -0.036],
        [0.532, 0.462, 0.422, 0.014, -0.028], [0.627, 0.435, 0.394, 0, -0.027]], 16,
        { color: shadeHex(shade, 0.66), colorTop: shade, bone: HEM }, 0.092);
      // barrow earth on the hem, long folds down the sheet, a cold light under it, and a bronze torc with its grave ribbons
      for (let i = 0; i < 6; i++) { const th = i * 1.05 + 0.3; g.sphere(0.1 + (i % 3) * 0.03, [Math.sin(th) * 0.5, 0.36 + (i % 2) * 0.1, Math.cos(th) * 0.5, 0, th, 0, 1, 0.8, 0.25], { color: i % 2 ? 0x3d3228 : 0x34482f, bone: HEM }, 6, 4); }
      for (let i = 0; i < 7; i++) { const th = (i / 7) * TAU + 0.35; g.limb(Math.sin(th) * 0.29, 1.28, Math.cos(th) * 0.29, Math.sin(th) * 0.47, 0.5, Math.cos(th) * 0.47, 0.016, 0.03, 3, { color: shadeHex(shade, 0.8), bone: BODY }); }
      g.cyl(0.3, 0.36, 0.04, 10, [0, 0.2, 0], { color: 0x8fd8ff, bone: HEM, glow: 1.1 });
      g.cyl(0.285, 0.3, 0.06, 10, [0, 1.3, 0, 0.12, 0, 0], { color: bronze, colorTop: bronzeT, bone: BODY });
      for (const [sx, c, len] of [[1, 0x4f9a8a, 0.5], [-1, 0xb8443a, 0.38]] as const) g.box(0.07, len, 0.015, [0.13 * sx, 1.27 - len / 2, 0.3, -0.1, 0, 0.12 * sx], { color: c, colorTop: shadeHex(c, 1.25), bone: BODY });
      g.sphere(0.3, [0, 1.56, 0, 0, 0, 0, 1, 1.05, 1], { color: shadeHex(sheet, 0.72), colorTop: sheet, bone: HEAD }, 12, 8);
      g.cyl(0.29, 0.29, 0.2, 10, [0, 1.36, 0], { color: shadeHex(sheet, 0.72), bone: HEAD });
      for (const s of [1, -1]) {
        g.sphere(0.075, [0.11 * s, 1.6, 0.262, 0, 0.2 * s, 0, 0.8, 1.25, 0.3], { color: 0x1a1824, bone: HEAD });
        g.ico(0.022, 0, [0.11 * s, 1.59, 0.29], { color: 0xbfe6ff, bone: HEAD, glow: 2.2 });
      }
      g.sphere(0.05, [0, 1.46, 0.285, 0, 0, 0, 0.9, 1.3, 0.3], { color: 0x1a1824, bone: HEAD });
      if (road) {
        // patches, a toll-keeper's hat and a lantern
        for (const [x, y, z, c] of [[0.2, 0.9, 0.3, 0x8a6d9a], [-0.25, 0.7, 0.3, 0x6a8a7a], [0.05, 1.15, 0.27, 0xb98a5a]] as const) g.box(0.14, 0.14, 0.03, [x, y, z, 0, x * 1.4, 0.2], { color: c, bone: BODY });
        g.cyl(0.46, 0.46, 0.03, 10, [0, 1.82, 0, 0.08, 0, 0], { color: 0x3a3442, bone: HEAD });
        g.cyl(0.2, 0.26, 0.22, 9, [0, 1.83, 0, 0.08, 0, 0], { color: 0x4a4458, bone: HEAD });
        g.cyl(0.265, 0.265, 0.05, 9, [0, 1.84, 0, 0.08, 0, 0], { color: 0xc9a04a, bone: HEAD });
        g.limb(0.4, 0.8, 0.4, 0.4, 0.62, 0.42, 0.012, 0.012, 4, { color: 0x3a2a20, bone: FL });
        g.cyl(0.07, 0.085, 0.16, 6, [0.4, 0.46, 0.42], { color: 0xffe9a0, bone: FL, glow: 2.4 });
        g.cone(0.1, 0.07, 6, [0.4, 0.62, 0.42], { color: 0x4c4f58, bone: FL });
        g.cyl(0.09, 0.09, 0.025, 6, [0.4, 0.44, 0.42], { color: 0x4c4f58, bone: FL });
      }
      if (king || (v.rare && !road)) {
        g.cyl(0.26, 0.28, 0.09, 10, [0, 1.76, 0], { color: bronze, colorTop: bronzeT, bone: HEAD });
        const n = king ? 7 : 2;
        for (let i = 0; i < n; i++) { const th = king ? (i / n) * TAU : (i ? 1 : -1) * 1.2; g.cone(king ? 0.05 : 0.07, king ? 0.2 : 0.36, 4, [Math.sin(th) * 0.25, 1.83, Math.cos(th) * 0.25, king ? 0 : -0.3, 0, king ? 0 : -Math.sin(th) * 0.7], { color: bronzeT, bone: HEAD }); }
        if (king) {
          for (const side of [-1, 1]) g.sweep([[0.24 * side, 1.304, -0.068, 0.094], [0.352 * side, 1.26, -0.123, 0.167],
            [0.405 * side, 0.984, -0.232, 0.171], [0.442 * side, 0.67, -0.279, 0.133], [0.506 * side, 0.467, -0.326, 0.015]],
            7, { color: 0x5e3c60, colorTop: 0xa46575, bone: BODY }, 0.4);
          g.ico(0.05, 0, [0, 1.8, 0.27], { color: 0x7fd6e8, bone: HEAD, glow: 1.6 }); g.cyl(0.3, 0.33, 0.05, 10, [0, 1.3, 0], { color: bronze, bone: BODY }); }
      }
      if (v.rare && road) for (let i = 0; i < 5; i++) g.cyl(0.045, 0.045, 0.02, 7, [-0.2 + i * 0.1, 1.2 - i * 0.12, 0.3, H, 0, 0], { color: 0xffd95a, bone: BODY, glow: 0.4 });
      for (const s of [1, -1]) {
        const up = s > 0 ? AL : AR, lo = s > 0 ? FL : FR;
        g.limb(0.3 * s, 1.34, 0, 0.42 * s, 0.95, 0.12, 0.15, 0.12, 7, { color: shadeHex(sheet, 0.86), colorTop: sheet, bone: up });
        g.limb(0.42 * s, 0.95, 0.12, 0.4 * s, 0.8, 0.4, 0.12, 0.09, 7, { color: shade, colorTop: sheet, bone: lo });
        g.cone(0.1, 0.22, 4, [0.42 * s, 0.9, 0.14, Math.PI, 0, 0], { color: shade, bone: lo });
      }
      // the blade: bronze, leaf-shaped, older than the hills
      g.limb(-0.4, 0.8, 0.36, -0.4, 0.8, 0.56, 0.028, 0.028, 5, { color: 0x4a3626, bone: FR });
      g.box(0.16, 0.04, 0.04, [-0.4, 0.8, 0.57], { color: bronzeT, bone: FR });
      g.ico(0.1, 1, [-0.4, 0.8, 1.12, 0, 0, 0, 0.9, 0.16, 5.6], { color: 0xe0a85a, colorTop: 0xffe0a0, bone: FR, glow: 0.15 });
      g.box(0.03, 0.2, 0.012, [-0.4, 0.7, 0.6, 0.3, 0, 0], { color: 0xd8443a, bone: FR });
      g.box(0.03, 0.16, 0.012, [-0.37, 0.72, 0.6, 0.5, 0, 0.3], { color: 0x4a8ac8, bone: FR });
    },
    pose(rig: Rig, a: CreatureAnim, w: number, s: number): void {
      const sp = sp01(a, 3), t = a.time + a.seed, m = Math.max(w, s);
      rig.r(BODY, 0.2 * sp, 0, Math.sin(t * 1.2) * 0.04); rig.r(HEM, -0.38 * sp + Math.sin(t * 2.4) * 0.07, 0, Math.cos(t * 1.9) * 0.08);
      rig.r(HEAD, Math.sin(t * 1.5) * 0.06 - 0.1 * sp, Math.sin(t * 0.6) * 0.22 * (1 - sp), Math.sin(t * 0.9) * 0.07);
      rig.r(AR, -0.25 + Math.sin(t * 1.8) * 0.06 + 0.3 * sp, 0, -0.14); rig.r(AL, 0.1 + Math.sin(t * 1.8 + 1) * 0.06 + 0.3 * sp, 0, 0.16); rig.r(FR, -0.3); rig.r(FL, -0.1);
      if (!a.stage) return;
      switch (a.anim) {
        case 'step': case 'blink':
          rig.r(BODY, 0, w * w * 7); a.squash *= 1 + 0.3 * w; break;
        case 'cleave':
          rig.r(AR, -2.6 * w - 0.4 * s, 0, 0.2 * w); rig.r(AL, -2.5 * w - 0.4 * s, 0, -0.2 * w); rig.r(FR, -0.2 * w + 0.5 * s); rig.r(BODY, -0.3 * w + 0.6 * s); rig.p(BODY, 0, 0.14 * w - 0.2 * s, 0); a.squash *= 1 + 0.08 * w - 0.08 * s; break;
        case 'lantern':
          rig.r(AL, -1.55 * m + Math.sin(a.time * 30) * 0.05 * s, 0, 0.1); rig.r(FL, -0.2 * m); rig.r(BODY, -0.2 * w - 0.1 * s); rig.r(HEAD, 0.15 * m); break;
        case 'toll': case 'raise': case 'runewave':
          rig.r(AR, -2.7 * w - 0.5 * s, 0, -0.6 * w); rig.r(AL, -2.7 * w - 0.5 * s, 0, 0.6 * w); rig.r(HEAD, -0.5 * w + 0.3 * s); rig.p(BODY, 0, 0.2 * w - 0.25 * s, 0); rig.r(HEM, 0, turns(a, 0.5)); a.squash *= 1 + 0.1 * w - 0.14 * s; break;
        case 'feint':
          rig.r(AR, -1.4 * w, 0, -0.4 * w); rig.r(BODY, 0, -0.3 * w); break;
        default: // slash
          rig.r(AR, -2.3 * w - 0.2 * s, 0.3 * s, -0.7 * w + 0.7 * s); rig.r(FR, -0.4 * w + 0.5 * s); rig.r(BODY, 0.28 * s, -0.65 * w + 0.8 * s); rig.r(AL, 0.3 * m, 0, 0.5 * m); rig.p(BODY, 0, 0, -0.1 * w + 0.2 * s);
      }
    },
  };
}

// ================================================================ warden
// A standing stone that stands up: rune-eyed, moss-capped, with a slab for a shield.
{
  const BODY = 0, AL = 1, AR = 2, LL = 3, LR = 4;
  FAMILIES.warden = {
    hide: 'stone',
    stride: 1.9,
    outline: 0.024,
    bones: [bone('body', -1, 0, 1.5, 0), bone('armL', 0, 0.98, 1.9, 0), bone('armR', 0, -0.98, 1.9, 0), bone('legL', -1, 0.4, 0.62, 0), bone('legR', -1, -0.4, 0.62, 0)],
    build(g: Geo, v: Variant): void {
      const long = v.elite === 'longman';
      // (blue slate, a good deal darker: the pale greys washed out to paper in daylight and the runes had nothing to glow against)
      const stone = v.rare ? 0x414a62 : 0x44505e, top = v.rare ? 0x6a7896 : 0x6c7a88, dark = shadeHex(stone, 0.6), rune = v.rare ? 0xffd27a : 0x8fe0ff;
      // Three courses of weathered slate narrow and lean above a broad footing. Beveled corners catch the sun.
      g.loft([[0.53, 0.736, 0.531, 0, 0], [0.679, 0.846, 0.606, -0.035, 0],
        [1.01, 0.794, 0.561, -0.044, 0], [1.08, 0.735, 0.526, 0.012, 0],
        [1.869, 0.661, 0.473, 0.022, -0.009], [2.001, 0.625, 0.446, -0.013, -0.005],
        [2.485, long ? 0.68 : 0.596, 0.403, -0.055, -0.012], [2.786, 0.536, 0.387, -0.08, -0.01],
        [2.965, 0.451, 0.332, -0.026, -0.014]], 9, { color: stone, colorTop: top, flat: true, bone: BODY }, 0.043);
      g.ico(0.52, 1, [0.03, 2.95, 0, 0, 0, 0.1, 1, 0.6, 0.72], { color: top, lumpy: 0.06, bone: BODY, seed: 4 });
      g.sphere(0.5, [0.05, 3.12, -0.02, 0, 0, 0.1, 1.05, 0.34, 0.8], { color: 0x6f9a48, colorTop: 0x9cc85a, bone: BODY }, 9, 5);
      for (const [x, y, z, r] of [[0.4, 2.3, 0.28, 0.12], [-0.5, 1.5, 0.36, 0.14], [0.2, 1.0, 0.5, 0.1]] as const) g.sphere(r, [x, y, z, 0, 0, 0, 1, 1, 0.3], { color: 0xd9c85a, bone: BODY }, 7, 5);
      // weather bands ringing the stone, rain streaks under the cap, and a skirt of turf where it stood so long
      for (const [y, r] of [[1.05, 0.78], [1.95, 0.64], [2.6, 0.55]] as const) g.cyl(r, r + 0.02, 0.05, 8, [0, y, 0, 0, 0.3, 0, 1, 1, 0.72], { color: shadeHex(stone, 0.55), bone: BODY });
      for (let i = 0; i < 6; i++) { const x = -0.34 + i * 0.14; g.box(0.035, 0.34 + (i % 3) * 0.16, 0.02, [x, 2.66 - (i % 3) * 0.08, 0.37 + Math.abs(x) * -0.12, 0.09, 0, 0], { color: shadeHex(stone, 0.6), bone: BODY }); }
      for (let i = 0; i < 9; i++) { const th = (i / 9) * TAU; g.cone(0.12, 0.3 + (i % 3) * 0.1, 4, [Math.sin(th) * 0.8, 0.62, Math.cos(th) * 0.58, 0.25 * Math.cos(th), th, -0.25 * Math.sin(th)], { color: 0x4f7a3c, colorTop: 0x9cc85a, bone: BODY }); }
      // rune eyes and a spiral cut in the chest
      for (const s of [1, -1]) g.box(0.19, 0.06, 0.05, [0.2 * s, 2.42, 0.42, 0, 0, 0.18 * s], { color: rune, bone: BODY, glow: 2.2 });
      for (let i = 0; i < 14; i++) { const th = i * 0.62, rad = 0.05 + i * 0.019; g.box(0.07, 0.035, 0.04, [Math.cos(th) * rad, 1.66 + Math.sin(th) * rad, 0.52 - (1.66 + Math.sin(th) * rad - 1.4) * 0.05, 0, 0, th + H], { color: rune, bone: BODY, glow: 1.3 }); }
      g.box(0.3, 0.05, 0.05, [0, 2.12, 0.46], { color: 0x2a2c30, bone: BODY });
      if (long) for (let i = 0; i < 6; i++) g.cone(0.1 - Math.abs(i - 2.5) * 0.015, 0.7 - Math.abs(i - 2.5) * 0.16, 5, [(i - 2.5) * 0.11, 2.1, 0.47, Math.PI - 0.08, 0, 0], { color: 0x8cb85a, colorTop: 0x5f8a44, bone: BODY });
      // shield slab on the left, a long stone club on the right
      g.box(0.24, 1.5, 0.8, [1.02, 1.5, 0.2, 0, 0.25, 0.04], { color: stone, colorTop: top, lumpy: 0.05, bone: AL, seed: 5 });
      g.box(0.06, 0.5, 0.06, [1.15, 1.6, 0.25, 0, 0.25, 0], { color: rune, bone: AL, glow: 1.2 });
      g.box(0.06, 0.06, 0.3, [1.15, 1.6, 0.25, 0, 0.25, 0], { color: rune, bone: AL, glow: 1.2 });
      g.cyl(0.26, 0.17, 1.6, 6, [-1.0, 0.7, 0.1, 0, 0, 0.04], { color: dark, colorTop: stone, lumpy: 0.05, bone: AR, seed: 6 });
      g.ico(0.3, 1, [-1.0, 0.72, 0.1], { color: top, lumpy: 0.06, bone: AR, seed: 7 });
      for (const s of [1, -1]) {
        g.cyl(0.3, 0.36, 0.62, 6, [0.4 * s, 0, 0], { color: dark, colorTop: stone, lumpy: 0.04, bone: s > 0 ? LL : LR, seed: 8 + s });
        g.sphere(0.3, [0.4 * s, 0.6, 0, 0, 0, 0, 1, 0.3, 1], { color: 0x6f9a48, bone: s > 0 ? LL : LR }, 7, 4);
      }
    },
    pose(rig: Rig, a: CreatureAnim, w: number, s: number): void {
      if (a.dormant) { rig.p(BODY, 0, -0.58, 0); rig.p(LL, 0, 0.5, 0); rig.p(LR, 0, 0.5, 0); rig.p(AL, -0.42, -0.95, -0.25); rig.r(AL, 0, 0, 0.3); rig.p(AR, 0.5, -0.5, -0.15); rig.r(AR, 0, 0, -0.5); return; }
      const sp = sp01(a, 1.4), t = a.time + a.seed, st = Math.sin(a.phase);
      rig.r(BODY, 0.05 * sp, 0, st * 0.11 * sp); rig.p(BODY, 0, Math.sin(t * 1.3) * 0.03 - Math.abs(Math.cos(a.phase)) * 0.05 * sp, 0);
      rig.p(LL, 0, Math.max(0, st) * 0.2 * sp, 0); rig.p(LR, 0, Math.max(0, -st) * 0.2 * sp, 0); rig.r(LL, -st * 0.4 * sp); rig.r(LR, st * 0.4 * sp);
      rig.p(AL, 0, Math.sin(t * 1.7) * 0.06, 0); rig.p(AR, 0, Math.cos(t * 1.7) * 0.06, 0); rig.r(AL, st * 0.2 * sp); rig.r(AR, -st * 0.2 * sp);
      if (!a.stage) return;
      switch (a.anim) {
        case 'ringslam': case 'runewave':
          rig.r(AR, -2.7 * w - 0.2 * s, 0, -0.2 * w); rig.p(AR, 0, 0.35 * w - 0.5 * s, 0.2 * s);
          if (a.anim === 'runewave') { rig.r(AL, -2.4 * w, 0, 0.3 * w); rig.p(AL, 0, 0.3 * w - 0.4 * s, 0); }
          rig.r(BODY, -0.2 * w + 0.3 * s); rig.p(BODY, 0, 0.22 * w - 0.2 * s, 0); a.squash *= 1 + 0.05 * w - 0.08 * s; break;
        case 'topple':
          rig.r(BODY, -0.18 * w + 1.35 * (a.stage === 2 ? Math.min(1, a.t * 2.2) : a.stage === 3 ? 1 - a.t * a.t : 0)); rig.p(AL, 0.3 * w, 0, 0); rig.p(AR, -0.3 * w, 0, 0); break;
        default: // bash
          rig.p(AL, -0.3 * w - 0.35 * s, 0, -0.35 * w + 0.95 * s); rig.r(AL, 0, 0.5 * w - 0.5 * s); rig.r(BODY, -0.1 * w + 0.22 * s, 0.35 * w - 0.4 * s); rig.p(BODY, 0, 0, -0.1 * w + 0.2 * s);
      }
    },
  };
}

export const FAMILIES_B_READY = true;
