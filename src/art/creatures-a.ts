// Creature families, first half: mossling, burrback, snuffer, hound, toad, wisp, imp.
import * as THREE from 'three';
import { FAMILIES, TAU, bone, clamp01, ease, eyes, gait, plate, shadeHex, turns, type CreatureAnim, type Variant } from './creatures';
import type { Geo } from './geo';
import type { Rig } from './rig';

const H = Math.PI / 2;
const sp01 = (a: CreatureAnim, full: number): number => clamp01(a.speed / full);

/** A continuous almond-shaped socket follows the cheek. The iris and pupil share
 * its shallow convex surface, so the ink outline only traces the outer lid. */
function mosslingEye(g: Geo, side: number, gloom: boolean, elder: boolean, bone: number): void {
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  const color = new THREE.Color();
  const segments = 16, tilt = elder ? 0.17 : 0.10;
  // Radius, vertical radius, projection, centre height and daylight pigment.
  const rings = [
    [0.102, 0.082, 0, 0, gloom ? 0x52476b : 0x466337],
    [0.090, 0.069, 0.012, 0.002, gloom ? 0x393043 : 0x393322],
    [0.083, 0.058, 0.018, -0.002, gloom ? 0xc2bec5 : 0xcebf92],
    [0.067, 0.056, 0.024, -0.002, gloom ? 0x496675 : 0x654b29],
    [0.052, 0.047, 0.030, 0.001, gloom ? 0x282c40 : 0x302524],
    [0.041, 0.040, 0.032, 0.003, 0x191722],
    [0, 0, 0.034, 0.003, 0x16151b],
  ];
  function position(x: number, y: number, projection: number): [number, number, number] {
    return [side * (0.128 + x * 0.92 + projection * 0.39),
      0.448 + y + x * tilt, 0.321 - x * 0.39 + projection * 0.92];
  }
  for (let k = 0; k < rings.length; k++) {
    const [rx, ry, depth, cy, pigment] = rings[k];
    for (let j = 0; j < segments; j++) {
      const a = TAU * j / segments, u = Math.cos(a), v = Math.sin(a);
      const x = rx * u, y = cy + ry * v * (1 - 0.25 * Math.abs(u));
      positions.push(...position(x, y, depth - 0.012 * u * u * (k < 3 ? 1 : 0.36)));
      color.setHex(pigment);
      if (k === 3 && v < 0) color.multiplyScalar(1.65);
      colors.push(color.r, color.g, color.b);
      if (!k) continue;
      const b = (k - 1) * segments, n = (j + 1) % segments;
      const quad = [b + j, b + n, b + j + segments, b + n, b + n + segments, b + j + segments];
      if (side < 0) quad.reverse();
      indices.push(...quad);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  g.add(geometry, { painted: true, bone });
  geometry.dispose();
  const [x, y, z] = position(-side * 0.018, 0.021, 0.036);
  g.sphere(0.010, [x, y, z, 0, side * 0.40, 0, 1, 0.84, 0.28], { color: 0xffedcd, bone }, 7, 4);
}

// ================================================================ mossling
// A ball of moss under a toadstool cap, on two small boots.
{
  const BODY = 0, CAP = 1, LL = 2, LR = 3, AL = 4, AR = 5;
  FAMILIES.mossling = {
    hide: 'wash',
    // Matte cap and forest velvet leave the wet pinpoint of each eye distinct.
    rim: 0.012,
    stride: 7.5,
    bones: [bone('body', -1, 0, 0.3, 0), bone('cap', 0, 0, 0.6, 0), bone('legL', -1, 0.16, 0.18, 0), bone('legR', -1, -0.16, 0.18, 0), bone('armL', 0, 0.3, 0.42, 0.05), bone('armR', 0, -0.3, 0.42, 0.05)],
    build(g: Geo, v: Variant): void {
      const gloom = v.kind === 'gloomling';
      const elder = v.elite === 'burrbeard';
      // (the gloomling's violets and the mudlurk's browns are two steps down from where they were: in daylight they came out near white)
      const moss = gloom ? 0x5f558e : elder ? 0x5f8a44 : 0x74a84c, top = gloom ? 0x8f86c0 : 0xa6d05c;
      const belly = gloom ? 0xb4abd8 : 0xd9e79a;
      let cap = gloom ? 0x2f7f98 : 0x8e2f22, capTop = gloom ? 0x6cc4d8 : 0xb8432c, spot = 0xfff1d0, capGlow = gloom ? 0.5 : 0;
      if (v.rare) { cap = gloom ? 0xf2efe6 : 0xe0a02c; capTop = gloom ? 0xffffff : 0xffd95a; capGlow = gloom ? 1.2 : 0.7; spot = gloom ? 0xbfe9ff : 0xfff6c0; }
      if (elder) { cap = 0x7c3f2c; capTop = 0x9a5236; }
      g.ico(0.36, 2, [0, 0.4, 0, 0, 0, 0, 1, 0.92, 1], { color: shadeHex(moss, 0.6), colorTop: top, lumpy: 0.035, speckle: 0.14, bone: BODY });
      // a ragged skirt of darker moss under it, so the body sits down into the grass and does not float on it
      for (let i = 0; i < 7; i++) { const th = (i / 7) * TAU + 0.2; g.cone(0.1, 0.13 + (i % 3) * 0.035, 4, [Math.sin(th) * 0.25, 0.2, Math.cos(th) * 0.25 - 0.02, Math.PI - 0.45, th, 0, 1, 1, 0.55], { color: shadeHex(moss, 0.62), colorTop: shadeHex(moss, 0.42), bone: BODY }); }
      g.sphere(0.25, [0, 0.33, 0.17, 0, 0, 0, 1, 0.88, 0.62], { color: belly, bone: BODY });
      for (const side of [-1, 1]) mosslingEye(g, side, gloom, elder, BODY);
      for (const s of [1, -1]) g.sphere(0.05, [0.22 * s, 0.37, 0.27, 0, 0.5 * s, 0, 1, 0.8, 0.35], { color: 0xf09a8a, bone: BODY });
      // a small round pout
      g.sphere(0.03, [0, 0.355, 0.345, 0, 0, 0, 1.25, 0.8, 0.4], { color: 0x3a2a20, bone: BODY }, 8, 6);
      // the cap, sitting low over the brow like a hat too big for it
      if (gloom) {
        g.loft([[0.54, 0.409, 0.385, 0, -0.02], [0.601, 0.358, 0.349, -0.016, -0.028],
          [0.713, 0.25, 0.232, -0.046, -0.054], [0.864, 0.125, 0.112, -0.04, -0.088], [1.049, 0.027, 0.02, 0, -0.08]], 10,
          { color: cap, colorTop: capTop, bone: CAP, glow: capGlow }, 0.025);
        g.cyl(0.4, 0.34, 0.06, 9, [0, 0.5, -0.02, -0.12, 0, 0], { color: shadeHex(cap, 0.8), bone: CAP });
        g.ico(0.05, 0, [0, 1.05, -0.08], { color: 0xffffff, bone: CAP, glow: 2 });
      } else {
        // A parasol cap leans over one ear. The rolled cream edge follows its scalloped underside.
        const spread = elder ? 0.56 : 0.465;
        g.loft([[0.516, 0.27, 0.255, 0, 0.012], [0.553, spread, spread * 0.94, -0.018, 0],
          [0.59, spread * 0.99, spread * 0.94, -0.021, 0]], 16, { color: 0xc6af85, colorTop: 0xf6dfaa, bone: CAP }, 0.021);
        g.loft([[0.571, spread, spread * 0.95, -0.018, 0], [0.639, spread * 0.93, spread * 0.87, -0.036, 0],
          [0.751, 0.305, 0.288, -0.033, -0.012], [0.823, 0.167, 0.15, -0.065, -0.014], [0.858, 0.038, 0.042, -0.067, -0.03]],
          16, { color: cap, colorTop: capTop, bone: CAP, glow: capGlow || undefined }, 0.021);
        // moss hangs in tufts from the rim, so its edge is ragged, not turned on a lathe
        for (let i = 0; i < 7; i++) { const th = (i / 7) * TAU + 0.4; if (Math.cos(th) > 0.79) continue; g.cone(0.085, 0.15 + (i % 3) * 0.04, 4, [Math.sin(th) * 0.37, 0.56 - Math.cos(th) * 0.035, Math.cos(th) * 0.37 - 0.02, Math.PI, th, 0, 1, 1, 0.5], { color: 0x9cc060, colorTop: 0x5f8a3a, bone: CAP }); }
        // Press the scales into the sloping flesh and tip each one to its local tangent.
        for (const [x, z, r] of [[-0.04, 0.047, 0.106], [0.21, 0.142, 0.081], [-0.266, 0.13, 0.073],
          [0.093, -0.191, 0.098], [-0.166, -0.145, 0.068], [0.298, -0.058, 0.064]]) {
          const dx = x + 0.055, dz = z + 0.02, radius = Math.hypot(dx, dz), y = 0.865 - radius * 0.414;
          g.sphere(r, [x, y, z, Math.atan2(dz, radius) * 0.48, 0, -Math.atan2(dx, radius) * 0.48, 1, 0.21, 1],
            { color: spot, bone: CAP, glow: v.rare ? 0.8 : undefined }, 8, 5);
        }
      }
      if (elder) {
        // Three overlapping locks hang from the cheeks below the mouth.
        for (const s of [-1, 1]) g.sweep([
          [s * .191, .303, .255, .040], [s * .157, .260, .287, .067],
          [s * .125, .196, .299, .060], [s * .074, .135, .309, .014],
        ], 7, { color: 0x95815c, colorTop: 0xd6c79d, bone: BODY }, .73);
        g.sweep([[0, .219, .272, .047], [-.010, .184, .318, .066],
          [.009, .119, .321, .052], [-.017, .055, .301, .006]],
          7, { color: 0xa18d65, colorTop: 0xe5d4a9, bone: BODY }, .72);
        for (const s of [-1, 1]) g.sweep([
          [s * .049, .518, .322, .009], [s * .118, .536, .334, .023],
          [s * .185, .548, .300, .018], [s * .224, .532, .266, .004],
        ], 5, { color: 0x867851, colorTop: 0xcab78a, bone: BODY }, .72);
        g.ico(0.1, 1, [0.2, 0.9, -0.1], { color: 0x6f9a44, lumpy: 0.04, bone: CAP });
      }
      for (const s of [1, -1]) {
        g.ico(0.11, 1, [0.16 * s, 0.07, 0.05, 0, 0, 0, 1, 0.65, 1.4], { color: 0x4a3626, bone: s > 0 ? LL : LR });
        g.limb(0.29 * s, 0.42, 0.05, 0.43 * s, 0.3, 0.13, 0.06, 0.045, 5, { color: shadeHex(moss, 0.8), bone: s > 0 ? AL : AR });
        g.ico(0.055, 0, [0.44 * s, 0.29, 0.14], { color: shadeHex(moss, 0.7), bone: s > 0 ? AL : AR });
      }
    },
    pose(rig: Rig, a: CreatureAnim, w: number, s: number): void {
      const sp = sp01(a, 2.4), st = Math.sin(a.phase), t = a.time + a.seed;
      rig.p(BODY, 0, Math.sin(t * 3) * 0.018 + Math.abs(st) * 0.09 * sp, 0);
      rig.r(BODY, 0.12 * sp, 0, st * 0.14 * sp);
      rig.r(CAP, Math.sin(t * 3 - 0.6) * 0.04 - Math.abs(st) * 0.12 * sp, 0, -st * 0.1 * sp);
      rig.r(LL, -st * 0.95 * sp); rig.r(LR, st * 0.95 * sp);
      rig.p(LL, 0, Math.max(0, st) * 0.07 * sp, 0); rig.p(LR, 0, Math.max(0, -st) * 0.07 * sp, 0);
      rig.r(AL, st * 0.7 * sp, 0, Math.sin(t * 2.2) * 0.1); rig.r(AR, -st * 0.7 * sp, 0, -Math.sin(t * 2.2) * 0.1);
      if (!a.stage) return;
      switch (a.anim) {
        case 'pounce': case 'roll':
          rig.p(BODY, 0, -0.1 * w + 0.12 * s, -0.1 * w + 0.12 * s); rig.r(BODY, 0.3 * w + 0.55 * s + (a.anim === 'roll' ? turns(a, 3) : 0));
          rig.r(LL, -0.5 * w + 1.1 * s); rig.r(LR, -0.5 * w + 1.1 * s); rig.r(AL, -1.6 * s, 0, 0.4 * w); rig.r(AR, -1.6 * s, 0, -0.4 * w);
          rig.r(CAP, -0.35 * s + 0.2 * w); a.squash *= 1 - 0.24 * w + 0.22 * s; break;
        case 'spin': case 'flash':
          rig.r(BODY, 0, -1.3 * w + turns(a, 2)); rig.r(AL, 0, 0, 1.1 * Math.max(w, s)); rig.r(AR, 0, 0, -1.1 * Math.max(w, s));
          a.squash *= 1 - 0.15 * w + 0.12 * s; break;
        case 'puff': case 'howl':
          rig.r(BODY, -0.45 * w + 0.4 * s); rig.p(CAP, 0, 0.1 * s, 0); rig.r(AL, -0.6 * w, 0, 0.9 * w); rig.r(AR, -0.6 * w, 0, -0.9 * w);
          a.squash *= 1 + 0.2 * w - 0.12 * s; break;
        case 'stomp':
          rig.p(BODY, 0, 0.3 * w - 0.08 * s, 0); rig.r(AL, 0, 0, 1.4 * w); rig.r(AR, 0, 0, -1.4 * w); a.squash *= 1 + 0.18 * w - 0.3 * s; break;
        default: // bite
          rig.r(BODY, -0.4 * w + 0.6 * s); rig.p(BODY, 0, 0.04 * w, -0.1 * w + 0.24 * s); rig.r(CAP, 0.25 * w - 0.3 * s);
          rig.r(AL, -0.8 * s, 0, 0.5 * w); rig.r(AR, -0.8 * s, 0, -0.5 * w); a.squash *= 1 + 0.1 * w - 0.1 * s;
      }
    },
  };
}

// ================================================================ burrback
// A hedgehog under a coat of burs. Curls up and rolls.
{
  const BODY = 0, HEAD = 1, FL = 2, FR = 3, BL = 4, BR = 5, LEGS = [FL, FR, BL, BR];
  FAMILIES.burrback = {
    hide: 'fur',
    stride: 6,
    bones: [bone('body', -1, 0, 0.44, 0), bone('head', 0, 0, 0.36, 0.4), bone('fl', 0, 0.26, 0.22, 0.25), bone('fr', 0, -0.26, 0.22, 0.25), bone('bl', 0, 0.28, 0.22, -0.25), bone('br', 0, -0.28, 0.22, -0.25)],
    build(g: Geo, v: Variant): void {
      const coat = 0x7a5a3c, bur = v.rare ? 0xc8d2dc : 0x6a8a3e, tip = v.rare ? 0xffffff : 0xd4dc7a;
      g.ico(0.5, 2, [0, 0.47, -0.03, 0, 0, 0, 1, 0.86, 1.12], { color: coat, colorTop: shadeHex(coat, 0.75), lumpy: 0.03, bone: BODY });
      g.sphere(0.36, [0, 0.33, 0.14, 0, 0, 0, 1, 0.7, 1], { color: 0xe9d7ae, bone: BODY });
      // Overlapping bur husks rake away from the face in three rows; their tips change the outer profile.
      for (let row = 0; row < 3; row++) {
        const z = 0.26 - row * 0.3;
        for (let j = -2; j <= 2; j++) {
          const angle = j * 0.68 + (row === 1 ? 0.12 : 0), x = Math.sin(angle), up = Math.cos(angle);
          g.sweep([[x * 0.39, 0.48 + up * 0.29, z + 0.11, 0.066],
            [x * 0.49, 0.49 + up * 0.406, z + 0.025, 0.135],
            [x * 0.54, 0.49 + up * 0.456, z - 0.104, 0.096],
            [x * 0.595, 0.48 + up * 0.49, z - 0.245, 0.011]], 6,
            { color: shadeHex(bur, 0.8), colorTop: row === 1 ? tip : shadeHex(tip, 0.91), bone: BODY }, 0.5);
        }
      }
      // the face
      g.sweep([[0, 0.365, 0.362, 0.185], [0, 0.374, 0.467, 0.205], [0, 0.363, 0.596, 0.148],
        [0, 0.35, 0.719, 0.071], [0, 0.365, 0.785, 0.042]], 9, { color: 0xbe936a, colorTop: 0xead5ac, bone: HEAD }, 0.9);
      g.ico(0.055, 1, [0, 0.365, 0.79], { color: 0x2a1c16, bone: HEAD });
      eyes(g, 0.12, 0.45, 0.52, 0.045, HEAD);
      for (const s of [1, -1]) g.ico(0.07, 1, [0.17 * s, 0.55, 0.4, 0, 0, 0, 1, 1, 0.5], { color: 0xb98a62, bone: HEAD });
      for (const [i, sx, sz] of [[FL, 1, 1], [FR, -1, 1], [BL, 1, -1], [BR, -1, -1]] as const) {
        g.limb(0.26 * sx, 0.24, 0.25 * sz, 0.29 * sx, 0.03, 0.28 * sz, 0.085, 0.07, 5, { color: 0x4a3626, bone: i });
        g.ico(0.085, 0, [0.29 * sx, 0.04, 0.28 * sz + 0.05, 0, 0, 0, 1, 0.6, 1.3], { color: 0x3a2a1e, bone: i });
      }
    },
    pose(rig: Rig, a: CreatureAnim, w: number, s: number): void {
      const sp = sp01(a, 2.2), t = a.time + a.seed;
      rig.p(BODY, 0, Math.sin(t * 2.6) * 0.012 + Math.abs(Math.sin(a.phase)) * 0.03 * sp, 0);
      rig.r(BODY, 0, 0, Math.sin(a.phase) * 0.08 * sp);
      rig.r(HEAD, Math.sin(t * 1.7) * 0.06, Math.sin(t * 0.9) * 0.15 * (1 - sp));
      gait(rig, LEGS, a.phase, 0.75 * sp, 0);
      const nose = Math.max(0, Math.sin(t * 1.17)) ** 5 * (1 - sp) * (1 - Math.max(w, s));
      rig.r(HEAD, 0.25 * nose, 0.16 * nose); rig.p(HEAD, 0, -0.045 * nose, 0.028 * nose);
      if (!a.stage) return;
      if (a.anim === 'roll') {
        const tuck = Math.max(w, a.stage === 2 ? 1 : 0);
        rig.r(HEAD, 1.3 * tuck); rig.p(HEAD, 0, -0.06 * tuck, -0.24 * tuck);
        for (const l of LEGS) rig.p(l, 0, 0.16 * tuck, 0);
        rig.r(BODY, -0.35 * w * Math.abs(Math.sin(a.time * 9)) + turns(a, 3.5)); rig.p(BODY, 0, 0.04 * tuck, 0);
        a.squash *= 1 - 0.12 * w;
      } else if (a.anim === 'quills') {
        rig.p(BODY, 0, 0.07 * w, 0); rig.r(BODY, 0.2 * w, Math.sin(a.time * 50) * 0.2 * s); a.squash *= 1 + 0.2 * w - 0.15 * s;
      } else { // claw
        rig.r(BODY, -0.45 * w + 0.35 * s); rig.p(BODY, 0, 0.08 * w, 0.14 * s);
        rig.r(FL, -0.9 * w - 0.3 * s); rig.r(FR, -1.2 * w + 0.8 * s); rig.r(HEAD, 0.3 * w - 0.2 * s);
      }
    },
  };
}

// ================================================================ snuffer
// A thin thing of soot and mist under a brass candle-snuffer for a hat.
{
  const BODY = 0, CHEST = 1, HEAD = 2, AL = 3, FL = 4, AR = 5, FR = 6, HEM = 7;
  FAMILIES.snuffer = {
    hide: 'wash',
    stride: 3,
    floats: 0.05,
    bones: [bone('body', -1, 0, 0.55, 0), bone('chest', 0, 0, 0.95, 0), bone('head', 1, 0, 1.15, 0), bone('armL', 1, 0.2, 1.05, 0), bone('foreL', 3, 0.34, 0.8, 0.04), bone('armR', 1, -0.2, 1.05, 0), bone('foreR', 5, -0.34, 0.8, 0.04), bone('hem', 0, 0, 0.36, 0)],
    build(g: Geo, v: Variant): void {
      const deep = v.kind === 'hushling', old = v.elite === 'oldhush', cap = v.elite === 'snipwick';
      const robe = deep ? 0x241d3c : 0x2e3a52, robeTop = deep ? 0x45376c : 0x4d5d84;
      let hat = deep ? 0x4c556a : 0xb88a3a, hatTop = deep ? 0x8490aa : 0xecc96a;
      if (v.rare) { hat = deep ? 0x6d5a9a : 0xd9a03a; hatTop = deep ? 0xc2b0f0 : 0xffe07a; }
      const eye = deep ? 0xd8c8ff : 0xa8ecff;
      // the skirt is the dark of the figure: the light is kept for the cape, the cuffs and a thin gold hem
      g.cyl(0.17, 0.33, 0.62, 9, [0, 0.36, 0], { color: shadeHex(robe, 0.62), colorTop: shadeHex(robeTop, 0.8), bone: BODY });
      g.cyl(0.33, 0.37, 0.14, 9, [0, 0.23, 0], { color: shadeHex(robe, 0.6), bone: HEM });
      // (the hem is the figure's lightest line below the waist, so on dark stone a robe still ends where its feet are)
      g.cyl(0.405, 0.43, 0.05, 9, [0, 0.16, 0], { color: hatTop, colorTop: shadeHex(hatTop, 1.25), bone: HEM }, true);
      for (let i = 0; i < 9; i++) { const th = (i / 9) * TAU; g.cone(0.1, 0.2 + (i % 3) * 0.07, 4, [Math.sin(th) * 0.29, 0.25, Math.cos(th) * 0.29, Math.PI, th, 0], { color: shadeHex(robe, 0.7), bone: HEM }); }
      g.ico(0.21, 1, [0, 0.99, 0, 0, 0, 0, 1, 1.05, 0.9], { color: robeTop, bone: CHEST });
      // cloth in three planes: a short cape off the shoulders, the pinched waist under it, and the hem flaring out below
      const shoulder = old ? 0.45 : 0.365;
      g.loft([[old ? 0.55 : 0.77, shoulder, 0.288, -0.018, -0.034], [0.86, shoulder * 0.96, 0.267, -0.018, -0.018],
        [1.01, 0.274, 0.225, 0, -0.005], [1.095, 0.127, 0.115, 0, 0]], 14,
        { color: shadeHex(robeTop, 1.04), colorTop: shadeHex(robeTop, 1.54), bone: CHEST }, old ? 0.109 : 0.047);
      g.cyl(0.2, 0.21, 0.05, 9, [0, 0.7, 0], { color: shadeHex(hat, 0.7), bone: BODY });
      g.lathe([[0.42, 0.14], [0.4, 0.2], [0.3, 0.36]], 9, [0, 0, 0], { color: shadeHex(robe, 0.66), colorTop: shadeHex(robeTop, 0.72), bone: HEM });
      g.cyl(0.16, 0.2, 0.07, 9, [0, 1.07, 0], { color: deep ? 0x6a5a9a : 0x8f9cc4, bone: CHEST });
      g.sphere(old ? 0.205 : 0.17, [0, 1.22, 0.01], { color: 0x171a26, bone: HEAD }, 9, 7);
      eyes(g, old ? 0.097 : 0.07, old ? 1.239 : 1.215, old ? 0.19 : 0.15, old ? 0.044 : 0.04, HEAD, eye, old ? 1.35 : 2.4);
      // the hat: a snuffer bell with its crooked handle
      const lift = old ? 0.118 : 0;
      g.loft([[1.254 + lift, 0.325, 0.309, -0.005, -0.02], [1.321 + lift, 0.262, 0.252, 0.006, -0.034],
        [1.431 + lift, 0.206, 0.201, 0.012, -0.056], [1.638 + lift, old ? 0.151 : 0.122, 0.13, 0.019, -0.068],
        [1.802 + lift, 0.071, 0.062, -0.014, -0.08], [1.862 + lift, 0.027, 0.03, -0.002, -0.084]], 10,
        { color: hat, colorTop: hatTop, bone: HEAD }, 0.012);
      g.cyl(0.33, 0.33, 0.045, 9, [0, 1.235 + lift, -0.02, -0.1, 0, 0], { color: shadeHex(hat, 0.8), bone: HEAD });
      // the inside of the bell catches what light there is: a warm rim under the brim
      g.cyl(0.3, 0.26, 0.03, 9, [0, 1.205 + lift, -0.02, -0.1, 0, 0], { color: deep ? 0x9a8ad0 : 0xf0b04a, bone: HEAD, glow: 0.35 });
      g.limb(0, 1.83 + lift, -0.08, 0, 1.95 + lift, -0.2, 0.025, 0.022, 5, { color: shadeHex(hat, 0.8), bone: HEAD });
      g.limb(0, 1.95 + lift, -0.2, 0, 1.88 + lift, -0.34, 0.022, 0.02, 5, { color: shadeHex(hat, 0.8), bone: HEAD });
      g.ico(0.04, 0, [0, 1.87 + lift, -0.36], { color: hatTop, bone: HEAD });
      if (old) {
        // Raised brows and a hooked nose emerge below the brass hat brim.
        for (const side of [-1, 1]) {
          g.sweep([[side * 0.024, 1.233, 0.192, 0.022], [side * 0.078, 1.252, 0.186, 0.034],
            [side * 0.139, 1.242, 0.146, 0.027], [side * 0.196, 1.209, 0.089, 0.008]], 6,
            { color: 0x6c7890, colorTop: 0xb0c3d2, bone: HEAD }, 0.57);
        }
        g.sweep([[0, 1.224, 0.153, 0.038], [0, 1.187, 0.203, 0.047],
          [0, 1.151, 0.238, 0.032], [0, 1.132, 0.215, 0.009]], 6, { color: 0x586375, colorTop: 0x9eabc4, bone: HEAD });
        // a crown of candle stubs he has put out, and a long beard of cold smoke
        for (let i = 0; i < 9; i++) { const th = (i / 9) * TAU; const x = Math.sin(th) * 0.3, z = Math.cos(th) * 0.3 - 0.02; g.cyl(0.035, 0.04, 0.1 + (i % 3) * 0.035, 6, [x, 1.26 + lift, z], { color: 0xf1e7cc, bone: HEAD }); g.cyl(0.008, 0.008, 0.04, 4, [x, 1.36 + lift + (i % 3) * 0.035, z], { color: 0x1a1612, bone: HEAD }); }
        for (let k = -2; k <= 2; k++) {
          const spread = k * 0.054, tip = 0.735 + Math.abs(k) * 0.088;
          g.sweep([[spread, 1.153, 0.152, 0.041], [spread * 1.13, 1.09, 0.217, 0.062],
            [spread * 1.27, tip + 0.12, 0.284, 0.045], [spread * 0.91, tip, 0.312, 0.005]], 6,
            { color: 0x73839d, colorTop: 0xc1cee1, bone: HEAD }, 0.64);
        }
        for (const side of [-1, 1]) {
          g.sweep([[side * 0.104, 1.057, 0.093, 0.033], [side * 0.236, 0.974, 0.142, 0.037],
            [side * 0.311, 0.855, 0.179, 0.025], [side * 0.345, 0.688, 0.178, 0.013]], 5,
            { color: 0x544569, colorTop: 0x998bb2, bone: CHEST }, 0.51);
        }
      }
      if (cap) { g.box(0.2, 0.07, 0.02, [0, 1.42, 0.25, -0.4, 0, 0], { color: 0xd8443a, bone: HEAD }); g.cone(0.04, 0.3, 4, [0.12, 1.5, -0.1, -0.6, 0, -0.4], { color: 0xd8443a, bone: HEAD }); }
      if (deep) for (const s of [1, -1]) g.cone(0.05, 0.5, 4, [0.16 * s, 1.0, -0.14, Math.PI - 0.5, 0, 0], { color: 0x6a5a9a, bone: CHEST });
      for (const s of [1, -1]) {
        const up = s > 0 ? AL : AR, lo = s > 0 ? FL : FR;
        g.limb(0.2 * s, 1.05, 0, 0.36 * s, 0.8, 0.04, 0.06, 0.055, 5, { color: shadeHex(robeTop, 0.8), bone: up });
        g.limb(0.36 * s, 0.8, 0.04, 0.42 * s, 0.56, 0.22, 0.055, 0.07, 5, { color: shadeHex(robeTop, 0.95), bone: lo });
        g.cyl(0.075, 0.07, 0.035, 7, [0.425 * s, 0.545, 0.23, 0.9, 0, 0], { color: shadeHex(robeTop, 1.7), bone: lo });
        // a pair of wick-scissors for a hand
        g.cone(0.034, 0.22, 4, [0.46 * s, 0.53, 0.24, H + 0.5, 0.25 * s, 0], { color: hatTop, bone: lo });
        g.cone(0.034, 0.22, 4, [0.4 * s, 0.53, 0.24, H + 0.5, -0.25 * s, 0], { color: hatTop, bone: lo });
      }
    },
    pose(rig: Rig, a: CreatureAnim, w: number, s: number): void {
      const sp = sp01(a, 3), t = a.time + a.seed;
      rig.r(BODY, 0.22 * sp); rig.r(HEM, -0.4 * sp + Math.sin(t * 2.6) * 0.07, 0, Math.cos(t * 2.1) * 0.07);
      rig.r(CHEST, Math.sin(t * 1.9) * 0.04 + 0.1 * sp); rig.r(HEAD, Math.sin(t * 1.3) * 0.08 - 0.15 * sp, Math.sin(t * 0.7) * 0.25 * (1 - sp));
      rig.r(AL, 0.3 * sp + Math.sin(t * 2) * 0.06, 0, 0.12); rig.r(AR, 0.3 * sp - Math.sin(t * 2) * 0.06, 0, -0.12);
      rig.r(FL, -0.25 + Math.sin(t * 2.4) * 0.08); rig.r(FR, -0.25 - Math.sin(t * 2.4) * 0.08);
      // Spent (Old Hush after his ring): bowed right over with the bell hanging off his brow and both arms trailing
      // to the floor, heaving for breath. He comes upright as the window shuts: that is the moment to step in.
      const spent = a.spent ?? 0;
      if (spent > 0) {
        const k = ease(clamp01(spent * 2.4)), heave = Math.sin(t * 3.4) * 0.06 * k;
        // In the last half second the head comes up first, hat tipped back and eyes on you, while the back is still
        // bent and the hands gather: the bow is over, and this is the last safe swing. (The bow itself has mostly
        // eased out by then, so the rise is drawn at its own strength and not as a share of the bow.)
        const up = ease(clamp01((a.rise ?? 0) * 1.7)), hv = heave * (1 - up), held = up * (1 - k);
        rig.p(BODY, 0, -0.16 * k - 0.07 * held, 0.05 * k); rig.r(BODY, 0.42 * k + 0.26 * held + hv);
        rig.r(CHEST, 0.6 * k + 0.3 * held + hv); rig.r(HEAD, 0.55 * k - 0.62 * up - 0.5 * held, Math.sin(t * 1.1) * 0.12 * k * (1 - up));
        rig.r(AL, -0.95 * k - 0.35 * up, 0, 0.3 * k + 0.4 * up); rig.r(AR, -0.95 * k - 0.35 * up, 0, -0.3 * k - 0.4 * up);
        rig.r(FL, 0.2 * k + hv - 0.9 * up); rig.r(FR, 0.2 * k - hv - 0.9 * up);
        rig.r(HEM, -0.3 * k);
        a.squash *= 1 - 0.1 * k;
        return;
      }
      if (!a.stage) return;
      const m = Math.max(w, s);
      switch (a.anim) {
        case 'puff': case 'cast': case 'smoke': case 'whistle': case 'call':
          rig.r(HEAD, -0.5 * w + 0.45 * s); rig.r(CHEST, -0.28 * w + 0.35 * s);
          rig.r(AL, -1.5 * w - 0.6 * s, 0, 0.2 * w + 1.0 * s); rig.r(AR, -1.5 * w - 0.6 * s, 0, -0.2 * w - 1.0 * s); rig.r(FL, -1.3 * w); rig.r(FR, -1.3 * w);
          a.squash *= 1 + 0.1 * w - 0.06 * s; break;
        case 'snuff':
          rig.r(AL, -2.8 * w - 1.2 * s, 0, 0.25 * w); rig.r(AR, -2.8 * w - 1.2 * s, 0, -0.25 * w); rig.r(CHEST, -0.2 * w + 0.7 * s); rig.r(BODY, 0.5 * s); rig.r(HEAD, 0.4 * s);
          a.squash *= 1 + 0.14 * w - 0.12 * s; break;
        case 'clang': case 'hush': case 'inhale':
          rig.p(BODY, 0, -0.16 * w + 0.16 * s, 0); rig.r(CHEST, 0.35 * w - 0.35 * s); rig.r(HEAD, 0.3 * w - 0.5 * s);
          rig.r(AL, -1.1 * w, -0.9 * w, 1.5 * s); rig.r(AR, -1.1 * w, 0.9 * w, -1.5 * s); rig.r(HEM, 0, turns(a, 1));
          a.squash *= 1 - 0.14 * w + 0.16 * s; break;
        case 'blink': case 'vanish':
          rig.r(BODY, 0, w * w * 7); a.squash *= 1 - 0.5 * w; break;
        case 'lunge':
          rig.r(BODY, -0.3 * w + 0.7 * s); rig.r(AL, -1.6 * m); rig.r(AR, -1.6 * m); rig.r(HEM, -0.7 * s); break;
        default: // pinch, snip, grasp
          rig.r(CHEST, -0.2 * w + 0.35 * s, -0.6 * w + 0.6 * s); rig.r(AR, 0.9 * w - 1.6 * s, 0, -0.3 * w); rig.r(FR, -1.2 * w - 0.2 * s);
          rig.r(AL, -0.5 * m, 0, 0.3 * m); rig.r(BODY, 0.3 * s); rig.p(BODY, 0, 0, -0.08 * w + 0.16 * s);
      }
    },
  };
}

// ================================================================ hound
// A dog grown out of bramble: bark hide, thorn mane, leaf ears.
{
  const HIPS = 0, CHEST = 1, HEAD = 2, JAW = 3, TAIL = 4, FL = 5, FR = 6, BL = 7, BR = 8, LEGS = [FL, FR, BL, BR];
  FAMILIES.hound = {
    hide: 'fur',
    stride: 4.2,
    bones: [bone('hips', -1, 0, 0.6, -0.3), bone('chest', 0, 0, 0.62, 0.22), bone('head', 1, 0, 0.78, 0.52), bone('jaw', 2, 0, 0.72, 0.62), bone('tail', 0, 0, 0.68, -0.52), bone('fl', 1, 0.2, 0.5, 0.3), bone('fr', 1, -0.2, 0.5, 0.3), bone('bl', 0, 0.2, 0.5, -0.36), bone('br', 0, -0.2, 0.5, -0.36)],
    build(g: Geo, v: Variant): void {
      const queen = v.elite === 'thornqueen', mother = v.elite === 'brindle', rose = v.rare || queen || mother;
      const bark = queen ? 0x624658 : mother ? 0x7a6244 : 0x6b4a36, belly = queen ? 0x93697e : mother ? 0x9c8259 : 0x92704e, leaf = queen ? 0x5a7a4a : 0x6f9a48, eye = queen ? 0xff7ab8 : 0xff6a5a;
      // a barrel of a chest, deep through the brisket, and a ruff of shaggy fur where the neck leaves it
      g.ico(0.35, 2, [0, 0.64, 0.24, 0, 0, 0, 0.98, 1.06, 1.22], { color: shadeHex(bark, 0.82), colorTop: shadeHex(bark, 1.12), lumpy: 0.035, bone: CHEST });
      g.ico(0.34, 1, [0, 0.74, 0.43, 0.25, 0, 0, 1, 1.04, 0.4], { color: shadeHex(bark, 0.7), colorTop: shadeHex(bark, 1.2), lumpy: 0.075, seed: 5, bone: CHEST });
      for (let i = 0; i < 4; i++) g.cone(0.07, 0.2, 4, [(i - 1.5) * 0.11, 0.36, 0.26 - Math.abs(i - 1.5) * 0.05, Math.PI - 0.25, 0, (i - 1.5) * 0.12, 1, 1, 0.5], { color: belly, colorTop: shadeHex(belly, 0.8), bone: CHEST });
      g.ico(0.26, 1, [0, 0.62, -0.3, 0, 0, 0, 0.98, 0.95, 1.28], { color: shadeHex(bark, 0.82), colorTop: shadeHex(bark, 1.12), lumpy: 0.02, bone: HIPS });
      // the flank's fur lies down over the top of each haunch in a tapering lap, so thigh and barrel are one animal
      for (const s of [1, -1]) {
        g.ico(0.16, 1, [0.165 * s, 0.67, -0.24, 0.5, 0.12 * s, 0, 0.62, 0.62, 1.75], { color: shadeHex(bark, 0.9), colorTop: shadeHex(bark, 1.12), lumpy: 0.03, seed: 3, bone: HIPS });
        for (let i = 0; i < 3; i++) g.cone(0.06, 0.17 - i * 0.02, 4, [0.225 * s, 0.63 - i * 0.012, -0.2 - i * 0.1, Math.PI - 0.7, 0, 0.5 * s, 1, 1, 0.45], { color: belly, colorTop: shadeHex(belly, 0.78), bone: HIPS });
      }
      g.limb(0, 0.6, -0.3, 0, 0.6, 0.2, 0.21, 0.26, 7, { color: belly, bone: HIPS, bone2: CHEST });
      g.limb(0, 0.7, 0.4, 0, 0.82, 0.58, 0.16, 0.14, 6, { color: bark, bone: CHEST });
      // head and long jaws
      g.ico(0.17, 1, [0, 0.84, 0.62, 0, 0, 0, 0.95, 0.88, 1.05], { color: bark, bone: HEAD });
      g.limb(0, 0.83, 0.68, 0, 0.79, 0.99, 0.11, 0.07, 6, { color: shadeHex(bark, 1.12), bone: HEAD });
      g.ico(0.045, 0, [0, 0.815, 1.0], { color: 0x1c1410, bone: HEAD });
      g.sweep([[0, 0.748, 0.655, 0.094], [0, 0.714, 0.785, 0.087],
        [0, 0.718, 0.947, 0.064], [0, 0.739, 0.991, 0.038]], 7,
        { color: shadeHex(belly, 0.72), colorTop: belly, bone: JAW }, 0.56);
      for (const side of [-1, 1]) {
        // A cheek separates the eye socket from the long muzzle in profile.
        g.sweep([[side * 0.095, 0.878, 0.68, 0.043], [side * 0.164, 0.824, 0.661, 0.083],
          [side * 0.147, 0.757, 0.601, 0.066], [side * 0.147, 0.714, 0.527, 0.011]], 6,
          { color: shadeHex(bark, 0.75), colorTop: belly, bone: HEAD }, 0.69);
      }
      for (const s of [1, -1]) { g.cone(0.018, 0.05, 4, [0.045 * s, 0.74, 0.93], { color: 0xfff6dc, bone: JAW }); g.cone(0.018, 0.05, 4, [0.05 * s, 0.775, 0.95, Math.PI, 0, 0], { color: 0xfff6dc, bone: HEAD }); }
      eyes(g, 0.1, 0.89, 0.72, 0.034, HEAD, eye, 1.8);
      // a heavy brow, drawn down toward the nose
      for (const s of [1, -1]) g.box(0.1, 0.02, 0.05, [0.1 * s, 0.935, 0.705, 0.25, 0, -0.5 * s], { color: shadeHex(bark, 0.55), bone: HEAD });
      for (const s of [1, -1]) g.cone(0.07, 0.24, 4, [0.11 * s, 0.94, 0.55, -0.5, 0, -0.35 * s, 1, 1, 0.45], { color: leaf, colorTop: shadeHex(leaf, 1.25), bone: HEAD });
      // A pair of folded leaf ears rises above the ruff, with longer serrated blades on the Thorn Queen.
      for (const side of [-1, 1]) {
        const length = queen ? 0.38 : mother ? 0.22 : 0.27;
        g.sweep([[side * 0.10, 0.91, 0.57, 0.048], [side * 0.173, 1.025, 0.48, 0.081],
          [side * 0.218, 1.09, 0.42, 0.055], [side * (0.175 + length * 0.4), 0.94 + length, 0.34, 0.006]],
          5, { color: shadeHex(bark, 0.72), colorTop: queen ? leaf : shadeHex(bark, 1.31), bone: HEAD }, 0.62);
      }
      // thorn mane down the spine, leaves at the shoulders
      for (let i = 0; i < 7; i++) { const z = 0.5 - i * 0.16; const b = i < 4 ? CHEST : HIPS; const th = 0.36 - Math.abs(i - 1.5) * 0.045; g.cone(0.075, th, 5, [0, 0.95 - Math.abs(i - 1.5) * 0.022 - (i > 3 ? 0.08 : 0), z, -0.6, 0, 0], { color: 0x3a2a22, colorTop: 0x8a5a3c, bone: b }); g.ico(0.06, 0, [0.03 * (i % 2 ? 1 : -1), 0.92 - (i > 3 ? 0.08 : 0), z - 0.03, 0, i, 0, 1.2, 0.5, 1.2], { color: 0x6f9a48, colorTop: 0x9cc060, bone: b }); }
      for (const s of [1, -1]) for (let i = 0; i < 3; i++) g.cone(0.07, 0.2, 4, [0.24 * s, 0.76 - i * 0.05, 0.3 - i * 0.14, -0.9, 0, -1.0 * s, 1, 1, 0.4], { color: leaf, colorTop: shadeHex(leaf, 1.2), bone: CHEST });
      g.limb(0, 0.68, -0.5, 0, 0.84, -0.78, 0.085, 0.07, 6, { color: shadeHex(bark, 0.85), colorTop: bark, bone: TAIL });
      g.limb(0, 0.84, -0.78, 0, 0.92, -1.0, 0.07, 0.02, 6, { color: bark, colorTop: shadeHex(bark, 1.15), bone: TAIL });
      g.cone(0.06, 0.16, 4, [0, 0.92, -1.0, -1.2, 0, 0, 1, 1, 0.4], { color: leaf, bone: TAIL });
      if (rose) {
        const petal = queen ? 0xff6aa8 : 0xe85a6a;
        const at: [number, number, number, number][] = queen ? [[0, 1.02, 0.56, HEAD], [0.13, 0.99, 0.6, HEAD], [-0.13, 0.99, 0.6, HEAD], [0.25, 0.8, 0.2, CHEST], [-0.25, 0.8, 0.2, CHEST]] : [[0.22, 0.84, 0.3, CHEST], [-0.2, 0.86, 0.1, CHEST], [0, 0.82, -0.4, HIPS]];
        for (const [x, y, z, b] of at) { g.ico(0.06, 1, [x, y, z], { color: petal, bone: b, glow: queen ? 0.5 : undefined }); g.ico(0.03, 0, [x, y + 0.04, z + 0.02], { color: 0xffe08a, bone: b }); }
        if (queen) for (let i = 0; i < 6; i++) { const th = (i / 6) * TAU; g.cone(0.022, 0.13, 4, [Math.sin(th) * 0.13, 0.98, 0.6 + Math.cos(th) * 0.11, 0.3 * Math.cos(th), 0, -0.3 * Math.sin(th)], { color: 0xd9b24a, bone: HEAD }); }
      }
      for (const [i, sx, z] of [[FL, 1, 0.3], [FR, -1, 0.3], [BL, 1, -0.36], [BR, -1, -0.36]] as const) {
        // thick through the shoulder and the haunch, a hock that bends, and a broad paw with three pale claws
        const front = z > 0, kz = z + (front ? 0.03 : -0.1);
        // (the haunch is a long drop of muscle raked back, not a ball)
        g.ico(front ? 0.15 : 0.16, 1, [0.2 * sx, front ? 0.55 : 0.53, z + (front ? 0 : 0.05), front ? 0 : -0.5, 0, 0, front ? 0.8 : 0.7, front ? 1.15 : 1.42, front ? 1.05 : 0.92], { color: shadeHex(bark, 0.84), colorTop: shadeHex(bark, 1.08), bone: i });
        g.limb(0.2 * sx, 0.52, z, 0.21 * sx, 0.25, kz, 0.115, 0.075, 6, { color: bark, bone: i });
        g.limb(0.21 * sx, 0.25, kz, 0.21 * sx, 0.05, z + 0.03, 0.075, 0.07, 6, { color: shadeHex(bark, 0.82), bone: i });
        g.sphere(0.1, [0.21 * sx, 0.05, z + 0.09, 0, 0, 0, 1.05, 0.6, 1.4], { color: shadeHex(bark, 0.7), colorTop: shadeHex(bark, 0.95), bone: i }, 7, 5);
        for (let c = -1; c <= 1; c++) g.cone(0.022, 0.07, 4, [0.21 * sx + c * 0.055, 0.03, z + 0.215 - Math.abs(c) * 0.02, 1.75, 0, 0], { color: 0xf4ead0, bone: i });
      }
    },
    pose(rig: Rig, a: CreatureAnim, w: number, s: number): void {
      const sp = sp01(a, 3), run = clamp01((a.speed - 3) / 2.5), t = a.time + a.seed, ph = a.phase;
      rig.p(HIPS, 0, Math.sin(t * 2.4) * 0.012 + Math.abs(Math.sin(ph)) * 0.04 * sp + Math.sin(ph + 1) * 0.06 * run, 0);
      rig.r(HIPS, Math.sin(ph + 0.6) * 0.14 * run); rig.r(CHEST, -Math.sin(ph + 0.6) * 0.24 * run + Math.sin(t * 2.4) * 0.02);
      rig.r(HEAD, Math.sin(t * 1.6) * 0.06 + 0.12 * sp, Math.sin(t * 0.8) * 0.2 * (1 - sp)); rig.r(JAW, 0.12 + Math.sin(t * 5) * 0.06 * (a.aggro ? 1 : 0.2));
      rig.r(TAIL, -0.3 + 0.35 * sp, Math.sin(t * (a.aggro ? 3 : 6)) * (a.aggro ? 0.15 : 0.5));
      gait(rig, LEGS, ph, 0.7 * sp + 0.35 * run, run);
      const stalk = a.aggro ? (1 - run) * (1 - Math.max(w, s)) : 0;
      rig.r(CHEST, 0.15 * stalk, -0.09 * stalk); rig.r(HEAD, -0.105 * stalk, 0.09 * stalk);
      rig.p(FL, 0, 0.041 * stalk, 0.078 * stalk);
      if (!a.stage) return;
      switch (a.anim) {
        case 'pounce': case 'lunge':
          rig.p(HIPS, 0, -0.12 * w + 0.14 * s, -0.12 * w); rig.r(HIPS, -0.18 * w - 0.3 * s); rig.r(CHEST, 0.42 * w - 0.25 * s); rig.r(HEAD, -0.35 * w - 0.2 * s);
          rig.r(FL, -0.3 * w - 1.2 * s); rig.r(FR, -0.3 * w - 1.2 * s); rig.r(BL, -0.5 * w + 1.3 * s); rig.r(BR, -0.5 * w + 1.3 * s);
          rig.r(JAW, 0.7 * s); rig.r(TAIL, -0.8 * w + 0.5 * s); a.squash *= 1 - 0.12 * w + 0.08 * s; break;
        case 'shake': case 'briar':
          rig.p(HIPS, 0, -0.08 * w, 0); rig.r(HIPS, 0, 0, Math.sin(a.time * 42) * 0.26 * s); rig.r(HEAD, 0.3 * w, 0, -Math.sin(a.time * 42) * 0.3 * s); a.squash *= 1 + 0.1 * s; break;
        case 'howl': case 'call':
          rig.r(HIPS, -0.25 * Math.max(w, s)); rig.r(HEAD, -1.0 * Math.max(w, s)); rig.r(JAW, 0.7 * s); rig.r(TAIL, -0.7 * w); break;
        default: // bite
          rig.r(HEAD, -0.45 * w + 0.4 * s); rig.r(JAW, 0.8 * w - 0.1 * s); rig.p(HIPS, 0, -0.05 * w, -0.1 * w + 0.28 * s); rig.r(CHEST, 0.12 * w + 0.1 * s);
      }
    },
  };
}

// ================================================================ toad
// Fat, warty, wide-mouthed. The mudlurk wears reeds on its back.
{
  const BODY = 0, HEAD = 1, FL = 2, FR = 3, BL = 4, BR = 5, THROAT = 6, LEGS = [FL, FR, BL, BR];
  FAMILIES.toad = {
    hide: 'skin',
    stride: 3.2,
    bones: [bone('body', -1, 0, 0.5, 0), bone('head', 0, 0, 0.66, 0.05), bone('fl', 0, 0.5, 0.34, 0.36), bone('fr', 0, -0.5, 0.34, 0.36), bone('bl', 0, 0.58, 0.3, -0.3), bone('br', 0, -0.58, 0.3, -0.3), bone('throat', 0, 0, 0.36, 0.42)],
    build(g: Geo, v: Variant): void {
      const lurk = v.kind === 'mudlurk', king = v.elite === 'grindle', old = v.elite === 'gulper';
      let skin = lurk ? 0x4a4234 : 0x7fa04a, top = lurk ? 0x6a5d44 : 0x9cbb55, wart = lurk ? 0x7f8a4c : 0xb4cc6c, wartGlow = 0;
      const belly = lurk ? 0xa3966f : 0xeae09c;
      if (v.rare && !lurk) { skin = 0x3f8a7a; top = 0x58b09a; wart = 0xff7ad0; wartGlow = 1.4; }
      if (v.rare && lurk) { skin = 0x8d8a82; top = 0xb4b2a8; wart = 0xd8d6cc; }
      g.ico(0.7, 2, [0, 0.55, -0.05, 0, 0, 0, 1.1, 0.74, 1.05], { color: skin, colorTop: top, lumpy: 0.05, speckle: 0.1, bone: BODY });
      g.sphere(0.56, [0, 0.42, 0.12, 0, 0, 0, 1.1, 0.62, 1], { color: belly, bone: BODY });
      g.sphere(0.3, [0, 0.36, 0.44, 0, 0, 0, 1.2, 0.8, 0.9], { color: shadeHex(belly, 1.05), bone: THROAT });
      g.sphere(0.46, [0, 0.64, 0.22, 0, 0, 0, 1.05, 0.2, 0.95], { color: 0xd86a7a, bone: BODY }, 10, 5);
      // the lid of the mouth, hinged at the back
      g.ico(0.52, 2, [0, 0.74, 0.22, 0, 0, 0, 1.08, 0.42, 0.98], { color: skin, colorTop: top, lumpy: 0.035, bone: HEAD });
      for (const s of [1, -1]) {
        g.sweep([[0.145 * s, 0.683, 0.715, 0.025], [0.336 * s, 0.67, 0.598, 0.034],
          [0.491 * s, 0.675, 0.409, 0.04], [0.528 * s, 0.715, 0.229, 0.018]], 6,
          { color: shadeHex(skin, 0.62), colorTop: belly, bone: HEAD }, 0.7);
        g.ico(0.18, 1, [0.3 * s, 0.98, 0.34], { color: top, bone: HEAD });
        g.ico(0.125, 1, [0.33 * s, 1.0, 0.42], { color: 0xf4d24a, bone: HEAD, glow: 0.25 });
        g.box(0.11, 0.035, 0.03, [0.345 * s, 1.0, 0.535, 0, 0.25 * s, 0], { color: 0x1a1612, bone: HEAD });
        g.ico(0.03, 0, [0.12 * s, 0.84, 0.7], { color: 0x2a221a, bone: HEAD });
      }
      const warts: [number, number, number, number][] = [[0.36, 0.95, -0.1, 0.07], [-0.3, 0.98, -0.2, 0.08], [0.1, 1.03, -0.3, 0.06], [0.55, 0.78, -0.3, 0.07], [-0.56, 0.76, -0.1, 0.06], [-0.1, 0.96, -0.52, 0.07], [0.3, 0.85, -0.58, 0.06], [-0.4, 0.8, -0.5, 0.07], [0, 1.06, 0.0, 0.05]];
      for (const [x, y, z, r] of warts) g.ico(r, 1, [x, y, z], { color: wart, bone: BODY, glow: wartGlow || undefined });
      if (lurk) for (const [x, z, h] of [[0.2, -0.3, 0.7], [-0.15, -0.4, 0.9], [0.0, -0.15, 0.55]] as const) { g.limb(x, 1.0, z, x * 1.3, 1.0 + h, z - 0.1, 0.022, 0.016, 4, { color: 0x6a8a4a, bone: BODY }); g.limb(x * 1.3, 0.88 + h, z - 0.09, x * 1.3, 1.06 + h, z - 0.1, 0.05, 0.05, 6, { color: 0x6a4630, bone: BODY }); }
      if (old || (v.rare && lurk)) { g.cyl(0.4, 0.4, 0.03, 10, [0.05, 1.13, 0.05, 0.1, 0, 0.08], { color: 0x5f9a4a, bone: HEAD }); g.ico(0.09, 1, [0.12, 1.2, 0.1], { color: 0xf6c8dc, bone: HEAD }); }
      if (king) for (let i = 0; i < 8; i++) { const th = (i / 8) * TAU; g.box(0.12, 0.225 + 0.045 * (i % 2), 0.092, [Math.sin(th) * 0.28, 1.238, 0.1 + Math.cos(th) * 0.28, 0.12, th, 0], { color: 0x6e5a40, bone: HEAD }); }
      if (king) g.cyl(0.27, 0.27, 0.08, 10, [0, 1.1, 0.1], { color: 0x5a4a34, bone: HEAD });
      for (const s of [1, -1]) {
        g.limb(0.5 * s, 0.36, 0.36, 0.64 * s, 0.05, 0.52, 0.13, 0.09, 6, { color: skin, bone: s > 0 ? FL : FR });
        plate(g, [[-0.075, -0.04], [0.066, -0.065], [0.225, 0.12], [0.134, 0.1], [0.098, 0.194],
          [0.053, 0.139], [-0.023, 0.222], [-0.053, 0.138], [-0.11, 0.154]], 0.025,
          [0.64 * s, 0.037, 0.59, 0, 0, 0, s, 1, 1], { color: shadeHex(top, 1.06), bone: s > 0 ? FL : FR });
        g.ico(0.13, 1, [0.66 * s, 0.045, 0.6, 0, 0.3 * s, 0, 1.25, 0.35, 1.5], { color: top, bone: s > 0 ? FL : FR });
        g.ico(0.3, 1, [0.6 * s, 0.33, -0.32, 0, 0, 0, 0.8, 1, 1.25], { color: skin, lumpy: 0.02, bone: s > 0 ? BL : BR });
        g.ico(0.16, 1, [0.72 * s, 0.05, -0.02, 0, 0.5 * s, 0, 1.1, 0.32, 2.0], { color: top, bone: s > 0 ? BL : BR });
      }
    },
    pose(rig: Rig, a: CreatureAnim, w: number, s: number): void {
      const sp = sp01(a, 2), t = a.time + a.seed, hop = Math.abs(Math.sin(a.phase * 0.5));
      const pulse = Math.max(0, Math.sin(t * 2.2));
      rig.p(THROAT, 0, -0.02 * pulse, 0.07 * pulse);
      rig.p(BODY, 0, hop * 0.2 * sp + Math.sin(t * 2.2) * 0.01, 0); rig.r(BODY, -0.18 * hop * sp);
      gait(rig, LEGS, a.phase, 0.5 * sp, 0.6);
      rig.r(HEAD, -0.03 - Math.sin(t * 0.9) * 0.02);
      a.squash *= 1 + (hop - 0.5) * 0.14 * sp;
      // The one about to leap says so: its throat blows up like a bladder, shivering as it fills, and it sinks back
      // on its haunches behind it with its chin up. In a pool full of toads this is the one to watch.
      const lg = ease(clamp01(a.lunge ?? 0));
      // The one whose blow is due next shifts its weight before it tells: it rocks onto one side, lifts the other
      // forefoot and cocks its head that way, so two toads waiting side by side never sit alike.
      const nx = lg > 0 ? 0 : (a.next ?? 0);
      if (nx > 0) {
        const sd = Math.floor(a.seed * 7.3) % 2 ? 1 : -1, rock = 0.8 + 0.2 * Math.sin(t * 3.1);
        rig.r(BODY, 0, 0.14 * sd, 0.2 * sd * rock); rig.p(BODY, 0.06 * sd, -0.03, 0);
        rig.r(sd > 0 ? FL : FR, -0.5 * rock); rig.r(sd > 0 ? BR : BL, 0.22);
        rig.r(HEAD, -0.08, 0.26 * sd, -0.12 * sd);
      }
      if (lg > 0) {
        rig.p(THROAT, 0, -0.11 * lg + Math.sin(t * 34) * 0.014 * lg, 0.32 * lg);
        rig.r(HEAD, -0.34 * lg); rig.r(BODY, -0.18 * lg); rig.p(BODY, 0, -0.05 * lg, -0.06 * lg);
        rig.r(BL, -0.4 * lg); rig.r(BR, -0.4 * lg); rig.r(FL, 0.25 * lg); rig.r(FR, 0.25 * lg);
      }
      if (!a.stage) return;
      switch (a.anim) {
        case 'hop': case 'flop': case 'surface': {
          const air = a.stage === 2 ? Math.sin(a.t * Math.PI) : 0;
          rig.p(BODY, 0, -0.12 * w, 0); rig.r(BODY, -0.3 * air + 0.25 * s * (1 - air)); rig.r(BL, 0.9 * air - 0.3 * w); rig.r(BR, 0.9 * air - 0.3 * w); rig.r(FL, -0.6 * air); rig.r(FR, -0.6 * air);
          rig.r(HEAD, -0.3 * air); a.squash *= 1 - 0.26 * w + 0.22 * air - 0.25 * s * (1 - air); break;
        }
        case 'spit':
          rig.p(THROAT, 0, -0.06 * w, 0.22 * w); rig.r(BODY, -0.32 * w + 0.22 * s); rig.r(HEAD, -0.15 * w - 0.6 * s); a.squash *= 1 + 0.12 * w - 0.1 * s; break;
        case 'spin':
          rig.r(BODY, 0, turns(a, 3)); rig.p(BODY, 0, 0.1 * s, 0); a.squash *= 1 - 0.15 * w; break;
        default: // tongue, bite
          rig.r(HEAD, -0.55 * w - 0.35 * s * (a.anim === 'bite' ? -1.2 : 1)); rig.r(BODY, -0.2 * w + 0.15 * s); rig.p(BODY, 0, 0, -0.1 * w + 0.2 * s); a.squash *= 1 + 0.06 * w;
      }
    },
  };
}

// ================================================================ wisp
// A marsh light with a face, wearing the brass cap of a lost lantern.
{
  const CORE = 0, T1 = 1, T2 = 2, AL = 3, AR = 4;
  FAMILIES.wisp = {
    stride: 2,
    floats: 0.1,
    outline: 0.012,
    bones: [bone('core', -1, 0, 0.42, 0), bone('tail1', 0, 0, 0.24, -0.04), bone('tail2', 1, 0, 0.06, -0.14), bone('armL', 0, 0.22, 0.36, 0.05), bone('armR', 0, -0.22, 0.36, 0.05)],
    build(g: Geo, v: Variant): void {
      const queen = v.elite === 'jennygreen';
      const c = queen ? 0x9cff7a : v.rare ? 0x7fb4ff : 0x8ff0d4, hot = queen ? 0xeaffc8 : v.rare ? 0xdcecff : 0xe6fff6;
      g.ico(0.23, 2, [0, 0.42, 0], { color: c, colorTop: hot, bone: CORE, glow: 0.45 });
      g.sweep([[0, 0.49, -0.018, 0.183], [-0.044, 0.62, -0.041, 0.154], [0.021, 0.725, -0.08, 0.114],
        [0.047, 0.819, -0.095, 0.064], [0, 0.95, -0.121, 0.012]], 8, { color: c, colorTop: hot, bone: CORE, glow: 0.48 });
      g.cyl(0.2, 0.13, 0.2, 8, [0, 0.42, -0.02, Math.PI, 0, 0], { color: c, bone: T1, glow: 0.35 });
      g.cone(0.13, 0.3, 7, [0, 0.22, -0.04, Math.PI - 0.5, 0, 0], { color: shadeHex(c, 0.8), bone: T2, glow: 0.2 });
      eyes(g, 0.085, 0.45, 0.2, 0.042, CORE, 0x12332c);
      g.box(0.07, 0.02, 0.02, [0, 0.37, 0.225], { color: 0x12332c, bone: CORE });
      // the lantern cap and ring it still wears
      g.cone(0.13, 0.09, 8, [0, 0.93, -0.12, -0.25, 0, 0], { color: 0xc9a04a, colorTop: 0xecc96a, bone: CORE });
      g.cyl(0.14, 0.14, 0.02, 8, [0, 0.925, -0.12, -0.25, 0, 0], { color: 0x9a7a34, bone: CORE });
      g.sweep([[-0.03, 0.978, -0.133, 0.016], [-0.05, 1.045, -0.15, 0.016], [-0.021, 1.091, -0.16, 0.016],
        [0.024, 1.088, -0.16, 0.016], [0.053, 1.043, -0.15, 0.016], [0.03, 0.984, -0.14, 0.015]],
        6, { color: 0xa77a39, colorTop: 0xe8c06a, bone: CORE });
      for (const s of [1, -1]) g.sweep([[0.16 * s, 0.405, 0.014, 0.044], [0.25 * s, 0.372, 0, 0.066],
        [0.305 * s, 0.402, -0.042, 0.047], [0.332 * s, queen ? 0.58 : 0.502, -0.075, 0.006]], 6,
        { color: c, colorTop: hot, bone: s > 0 ? AL : AR, glow: 0.35 }, 0.6);
      if (queen) for (let i = 0; i < 6; i++) { const th = (i / 6) * TAU; g.cone(0.04, 0.16, 5, [Math.sin(th) * 0.2, 0.62, Math.cos(th) * 0.2 - 0.02], { color: 0xfff6a0, bone: CORE, glow: 2.2 }); }
    },
    pose(rig: Rig, a: CreatureAnim, w: number, s: number): void {
      const sp = sp01(a, 3), t = a.time + a.seed;
      rig.r(CORE, 0.3 * sp + Math.sin(t * 1.7) * 0.08, 0, Math.sin(t * 1.3) * 0.08);
      rig.r(T1, -0.5 * sp + Math.sin(t * 4) * 0.25, 0, Math.cos(t * 3.1) * 0.2); rig.r(T2, -0.4 * sp + Math.sin(t * 4 - 0.9) * 0.35, 0, Math.cos(t * 3.1 - 0.9) * 0.3);
      rig.p(AL, 0, Math.sin(t * 3) * 0.04, 0); rig.p(AR, 0, Math.cos(t * 3) * 0.04, 0);
      a.squash *= 1 + Math.sin(t * 6) * 0.03;
      if (!a.stage) return;
      if (a.anim === 'blink') { rig.r(CORE, 0, w * w * 9); a.squash *= 1 - 0.6 * w; return; }
      if (a.anim === 'flare' || a.anim === 'call') { rig.p(AL, 0.12 * s, 0.1 * s, 0); rig.p(AR, -0.12 * s, 0.1 * s, 0); rig.r(CORE, -0.3 * w, turns(a, 1)); a.squash *= 1 - 0.2 * w + 0.35 * s; return; }
      rig.r(CORE, -0.45 * w + 0.55 * s); rig.p(AL, -0.1 * w, 0.12 * w, 0.1 * w + 0.25 * s); rig.p(AR, 0.1 * w, 0.12 * w, 0.1 * w + 0.25 * s); a.squash *= 1 + 0.18 * w - 0.12 * s;
    },
  };
}

// ================================================================ imp
// The pebble pelter: a quarry goblin in a saucepan helmet with a pouch of stones.
{
  const BODY = 0, HEAD = 1, AL = 2, AR = 3, LL = 4, LR = 5, EL = 6, ER = 7;
  FAMILIES.imp = {
    hide: 'wash',
    stride: 8,
    bones: [bone('body', -1, 0, 0.42, 0), bone('head', 0, 0, 0.72, 0), bone('armL', 0, 0.2, 0.64, 0), bone('armR', 0, -0.2, 0.64, 0), bone('legL', 0, 0.1, 0.32, 0), bone('legR', 0, -0.1, 0.32, 0), bone('earL', 1, 0.17, 0.86, 0), bone('earR', 1, -0.17, 0.86, 0)],
    build(g: Geo, v: Variant): void {
      const boss = v.elite === 'crackshot';
      const skin = 0x9aa88a, skinD = 0x7c8a70, cloth = boss ? 0x5a4a6a : 0x8a6d4a, scarf = v.rare || boss ? 0xd8443a : 0xc9a04a;
      g.ico(0.22, 1, [0, 0.47, 0, 0, 0, 0, 1, 1.15, 0.92], { color: cloth, colorTop: shadeHex(cloth, 1.2), bone: BODY });
      g.cyl(0.215, 0.225, 0.05, 8, [0, 0.4, 0], { color: 0x3a2a20, bone: BODY });
      g.ico(0.1, 1, [0.2, 0.36, 0.1], { color: 0x6a5238, bone: BODY });
      for (const [x, y, z] of [[0.18, 0.44, 0.12], [0.23, 0.43, 0.08], [0.2, 0.45, 0.06]] as const) g.ico(0.035, 0, [x, y, z], { color: 0xa9a59a, bone: BODY });
      g.cyl(0.13, 0.17, 0.07, 8, [0, 0.66, 0], { color: scarf, bone: BODY });
      g.cone(0.05, 0.2, 4, [0.06, 0.66, -0.13, Math.PI - 0.4, 0, 0, 1, 1, 0.4], { color: scarf, bone: BODY });
      g.ico(0.2, 1, [0, 0.84, 0.02, 0, 0, 0, 1.05, 0.95, 1], { color: skin, bone: HEAD });
      g.cone(0.05, 0.2, 5, [0, 0.82, 0.19, H - 0.15, 0, 0], { color: skinD, bone: HEAD });
      for (const s of [1, -1]) { g.ico(0.06, 1, [0.085 * s, 0.88, 0.18], { color: 0xf4d24a, bone: HEAD, glow: 0.3 }); g.ico(0.027, 0, [0.09 * s, 0.88, 0.235], { color: 0x1a1612, bone: HEAD }); }
      g.box(0.12, 0.02, 0.02, [0, 0.74, 0.19], { color: 0x3a2a20, bone: HEAD });
      for (const s of [1, -1]) g.cone(0.085, 0.34, 4, [0.17 * s, 0.86, 0, -0.2, 0, -1.15 * s, 1, 1, 0.3], { color: skin, colorTop: 0xd9a08a, bone: s > 0 ? EL : ER });
      // saucepan helmet, handle and all
      g.loft([[0.913, 0.258, 0.244, -0.019, 0.006], [0.941, 0.264, 0.247, -0.018, 0],
        [0.958, 0.226, 0.202, -0.016, -0.008], [1.092, 0.192, 0.172, 0.012, -0.012],
        [1.112, 0.155, 0.141, 0.022, -0.014]], 10, { color: 0x393d48, colorTop: 0x8c929b, bone: HEAD }, 0.012);
      g.limb(0, 0.95, -0.2, 0, 1.0, -0.46, 0.028, 0.028, 5, { color: 0x3a3c44, bone: HEAD });
      if (v.rare) g.cone(0.04, 0.3, 4, [0.1, 1.05, -0.02, -0.3, 0, -0.3, 1, 1, 0.3], { color: 0xd8443a, bone: HEAD });
      if (boss) { g.cyl(0.36, 0.36, 0.025, 10, [0, 0.99, 0], { color: 0x3a2a3a, bone: HEAD }); g.box(0.1, 0.07, 0.02, [0.09, 0.88, 0.2], { color: 0x1a1612, bone: HEAD }); g.limb(-0.18, 0.66, 0.12, 0.18, 0.4, 0.12, 0.03, 0.03, 4, { color: 0x3a2a20, bone: BODY }); }
      for (const s of [1, -1]) {
        g.limb(0.2 * s, 0.64, 0, 0.26 * s, 0.38, 0.06, 0.05, 0.04, 5, { color: skin, bone: s > 0 ? AL : AR });
        g.ico(0.055, 0, [0.26 * s, 0.36, 0.07], { color: skinD, bone: s > 0 ? AL : AR });
        g.limb(0.1 * s, 0.32, 0, 0.11 * s, 0.05, 0.0, 0.055, 0.045, 5, { color: skinD, bone: s > 0 ? LL : LR });
        g.ico(0.07, 0, [0.11 * s, 0.035, 0.06, 0, 0, 0, 1, 0.5, 1.7], { color: skin, bone: s > 0 ? LL : LR });
      }
      // the sling, hanging from the throwing hand
      g.limb(-0.26, 0.36, 0.07, -0.27, 0.16, 0.09, 0.012, 0.012, 4, { color: 0x3a2a20, bone: AR });
      g.ico(0.05, 0, [-0.27, 0.14, 0.09], { color: 0xa9a59a, bone: AR });
    },
    pose(rig: Rig, a: CreatureAnim, w: number, s: number): void {
      const sp = sp01(a, 3.2), t = a.time + a.seed, st = Math.sin(a.phase);
      rig.p(BODY, 0, Math.sin(t * 3.4) * 0.012 + Math.abs(st) * 0.05 * sp, 0); rig.r(BODY, 0.28 * sp, 0, st * 0.06 * sp);
      rig.r(HEAD, -0.15 * sp + Math.sin(t * 1.9) * 0.06, Math.sin(t * 1.1) * 0.3 * (1 - sp));
      rig.r(EL, 0, 0, Math.sin(t * 2.3) * 0.12 - 0.3 * sp); rig.r(ER, 0, 0, -Math.sin(t * 2.3) * 0.12 + 0.3 * sp);
      rig.r(LL, -st * 1.05 * sp); rig.r(LR, st * 1.05 * sp);
      rig.r(AL, st * 0.9 * sp, 0, 0.1); rig.r(AR, -st * 0.9 * sp - Math.max(0, Math.sin(t * 2.6)) * 0.35 * (1 - sp), 0, -0.1);
      if (!a.stage) return;
      switch (a.anim) {
        case 'kick':
          rig.r(BODY, -0.3 * w - 0.35 * s); rig.r(LR, 0.7 * w - 1.6 * s); rig.r(AL, 0, 0, 0.9 * s); rig.r(AR, 0, 0, -0.9 * s); break;
        case 'step':
          rig.r(BODY, 0.4 * w, w * w * 6); a.squash *= 1 - 0.35 * w; break;
        default: { // throw, throw2, aim
          const aim = a.anim === 'aim' ? 1 : 0;
          rig.r(BODY, -0.18 * w + 0.35 * s, -0.7 * w + 0.6 * s); rig.r(AR, -2.7 * w - 0.5 * s + Math.sin(a.time * 22) * 0.3 * w * (1 - aim), 0, -0.3 * w);
          rig.r(AL, -1.4 * w * (0.4 + aim * 0.6), 0, 0.2); rig.r(HEAD, 0.1 * w, 0.5 * w - 0.3 * s); rig.r(LL, -0.5 * s); rig.r(LR, 0.4 * w);
          rig.r(EL, 0, 0, 0.4 * w); rig.r(ER, 0, 0, -0.4 * w);
        }
      }
    },
  };
}

export const FAMILIES_A_READY = true;
void ease;
