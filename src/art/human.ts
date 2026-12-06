// People: the hero and every villager share one little rig. Faces +z; the
// character's left is +x. Poses are written in code (see rig.ts).
import * as THREE from 'three';
import type { NpcId, WeaponId } from '../data/roster';
import { castShadow } from '../render/engine';
import { glow, outlineMaterial, toon } from '../render/toon';
import { Geo } from './geo';
import { foldedCap, lamplighterFace, paintLamplighterEyes, lamplighterFringe, lamplighterHairline } from './lamplighter-head';
import { shoulderMantle, wrappedScarf } from './mantle';
import { clip, play, Rig, type BoneDef, type Clip, type Key, type V3 } from './rig';

export const enum B { Hips, Spine, Head, ArmL, ForeL, ArmR, ForeR, LegL, ShinL, LegR, ShinR, WeapR, WeapL, Cape, Hat, Lids, Mouth, Brow, Smile, EyeL, EyeR }
/** how far inside the head the smile waits */
const SMILE_SUNK = 0.075;

const BONES: BoneDef[] = [
  { name: 'hips', parent: -1, at: [0, 0.62, 0] },
  { name: 'spine', parent: B.Hips, at: [0, 0.7, 0] },
  { name: 'head', parent: B.Spine, at: [0, 1.06, 0] },
  { name: 'armL', parent: B.Spine, at: [0.2, 0.99, 0] },
  { name: 'foreL', parent: B.ArmL, at: [0.235, 0.77, 0] },
  { name: 'armR', parent: B.Spine, at: [-0.2, 0.99, 0] },
  { name: 'foreR', parent: B.ArmR, at: [-0.235, 0.77, 0] },
  { name: 'legL', parent: B.Hips, at: [0.1, 0.6, 0] },
  { name: 'shinL', parent: B.LegL, at: [0.105, 0.33, 0] },
  { name: 'legR', parent: B.Hips, at: [-0.1, 0.6, 0] },
  { name: 'shinR', parent: B.LegR, at: [-0.105, 0.33, 0] },
  { name: 'weapR', parent: B.ForeR, at: [-0.25, 0.545, 0.03] },
  { name: 'weapL', parent: B.ForeL, at: [0.25, 0.545, 0.03] },
  { name: 'cape', parent: B.Spine, at: [0, 1.0, -0.13] },
  { name: 'hat', parent: B.Head, at: [0, 1.78, -0.2] },
  // the face: lids that come down over the eyes, a mouth that turns open, brows that lift
  { name: 'lids', parent: B.Head, at: [0, 1.375, 0.22] },
  { name: 'mouth', parent: B.Head, at: [0.004, 1.179, 0.22] },
  { name: 'brow', parent: B.Head, at: [0, 1.337, 0.23] },
  // a smile, kept inside the head until there is something to be glad of
  { name: 'smile', parent: B.Head, at: [0.004, 1.179, 0.22] },
];

export interface HumanLook {
  /** overall scale */
  size?: number;
  /** torso width */
  bulk?: number;
  belly?: number;
  skin?: number;
  hair?: number;
  hairStyle?: 'tuft' | 'bun' | 'bald' | 'long' | 'bob' | 'wild';
  hat?: 'none' | 'hood' | 'wide' | 'cap' | 'pointy' | 'kerchief' | 'moss';
  hatColor?: number;
  top?: number; trim?: number; sleeves?: number;
  legs?: number; boots?: number;
  /** long skirt hides the legs */
  skirt?: number;
  apron?: number;
  cape?: number;
  capeLen?: number;
  scarf?: number;
  /** a thick wrap with two tapering tails down the back (the hero's) */
  scarfBig?: boolean;
  /** half the cloak's width at the shoulders (0.27) */
  capeW?: number;
  beard?: number;
  /** a heavy jaw, 0..1: jowls that widen the head below the cheeks and a chin that juts in profile */
  jaw?: number;
  /** The tools this resident wears for their work. */
  tradeKit?: NpcId;
  /** a lantern on the belt */
  lantern?: boolean;
  pack?: number;
  /** a short cape over the shoulders, with a scalloped hem */
  mantle?: number;
  /** a bag on the hip, its strap across the chest */
  satchel?: number;
  glasses?: boolean;
  /** which face they were born with: 0 is the plain one (the hero's); left out, it is drawn from their colours */
  face?: number;
  /** green and mossy all over (Tuft) */
  mossy?: boolean;
}

export const HERO_LOOK: HumanLook = {
  // Gold cap, short yolk-coloured mantle and a red scarf above a reed-teal tunic.
  skin: 0xffc79e, hair: 0x70402a, hairStyle: 'tuft', hat: 'hood', hatColor: 0xf6aa30, face: 0,
  top: 0x2a6f6c, trim: 0xfff0c4, sleeves: 0x337f78, legs: 0x4a3b34, boots: 0x8a4f2a, cape: 0xe8922c, capeLen: 0.27, capeW: 0.25, mantle: 0xf2a93a, scarf: 0xd8443a, scarfBig: true, lantern: true, satchel: 0x8a5a34,
};

export const NPC_LOOKS: Record<NpcId, HumanLook> = {
  wren: { tradeKit: 'wren', size: 1.12, skin: 0xe9b98c, hair: 0xc9c2b4, hairStyle: 'bun', hat: 'wide', hatColor: 0x4a3b52, top: 0x6a4a7a, trim: 0xe9a23b, sleeves: 0x4a3b52, skirt: 0x4a3b52, scarf: 0xe9a23b, lantern: true, cape: 0x4a3b52 },
  teasel: { tradeKit: 'teasel', size: 0.92, bulk: 1.25, belly: 0.5, skin: 0xf3c4a2, hair: 0xe8e4dc, hairStyle: 'bun', hat: 'kerchief', hatColor: 0xd8566a, top: 0x6f93b8, trim: 0xf2ead8, sleeves: 0xf2ead8, skirt: 0x56789c, apron: 0xf2ead8, glasses: true },
  fennick: { tradeKit: 'fennick', size: 1.1, bulk: 1.1, skin: 0xd9a070, hair: 0x9a4a22, hairStyle: 'wild', hat: 'cap', hatColor: 0x7a5a34, top: 0x8a6a3a, trim: 0xd9c08a, sleeves: 0xcbb98f, legs: 0x4a4034, boots: 0x3d2c1e, beard: 0x9a4a22, scarf: 0xc9493a },
  ashby: { tradeKit: 'ashby', size: 1.05, bulk: 0.9, skin: 0xe2b592, hair: 0xdcdcdc, hairStyle: 'long', hat: 'none', top: 0x7b7f8c, trim: 0xc9c2b4, sleeves: 0x7b7f8c, skirt: 0x6a6e7c, beard: 0xe8e8e8, cape: 0x565a68 },
  marigold: { tradeKit: 'marigold', size: 1.0, skin: 0xc98d5e, hair: 0x2a1c14, hairStyle: 'bob', hat: 'wide', hatColor: 0xe2b23c, top: 0xd8344a, trim: 0xe2b23c, sleeves: 0x3f6fae, skirt: 0x3f6fae, scarf: 0x6fae3e, pack: 0x93704a },
  maeve: { size: 1.08, bulk: 1.3, skin: 0xd9a47c, hair: 0x2c2826, hairStyle: 'bob', hat: 'kerchief', hatColor: 0x3a3634, top: 0x5a4a44, trim: 0x2c2826, sleeves: 0xb07a5a, legs: 0x3a3634, boots: 0x2c2826, apron: 0x4a3423 },
  bryony: { tradeKit: 'bryony', size: 1.0, bulk: 1.05, skin: 0xf0c098, hair: 0xd98a2a, hairStyle: 'long', hat: 'none', top: 0x6f9a48, trim: 0xf2ead8, sleeves: 0xf2ead8, legs: 0x6a5234, boots: 0x4d3a2a, scarf: 0xd8566a },
  osier: { tradeKit: 'osier', size: 0.98, bulk: 0.85, skin: 0xe6b88e, hair: 0x8a7a5a, hairStyle: 'wild', hat: 'wide', hatColor: 0xd9b775, top: 0xb08a4e, trim: 0x7a5a34, sleeves: 0xe8d6a8, legs: 0x6a6046, boots: 0x4d3a2a, apron: 0x7a8a4a },
  dunmow: { size: 1.1, bulk: 1.45, belly: 0.9, skin: 0xf0b890, hair: 0x6a4a2a, hairStyle: 'bald', hat: 'none', top: 0xf2ead8, trim: 0x8a3b2c, sleeves: 0xf2ead8, legs: 0x4a4034, boots: 0x3d2c1e, apron: 0x8a3b2c, beard: 0x6a4a2a, jaw: 1 },
  tuft: { tradeKit: 'tuft', size: 0.62, bulk: 1.3, belly: 0.7, skin: 0x9bd07a, hair: 0x4f9038, hairStyle: 'wild', hat: 'moss', hatColor: 0x4f9038, top: 0x6fae4e, trim: 0xbfe88a, sleeves: 0x6fae4e, legs: 0x4f8a3a, boots: 0x3f6f30, mossy: true },
  pip: { tradeKit: 'pip', size: 0.86, skin: 0xf6c9a0, hair: 0xe2b23c, hairStyle: 'tuft', hat: 'pointy', hatColor: 0x4d8a4a, top: 0x4d8a4a, trim: 0xe2b23c, sleeves: 0xf2ead8, legs: 0x6a5234, boots: 0x4d3a2a },
  hobb: { tradeKit: 'hobb', size: 0.7, bulk: 1.3, belly: 0.6, skin: 0xb7a58a, hair: 0x6e6f68, hairStyle: 'wild', hat: 'pointy', hatColor: 0x8a3b2c, top: 0x6e6f68, trim: 0xb0ab98, sleeves: 0x8f8d80, legs: 0x5d6570, boots: 0x3c3f45, beard: 0xb0ab98 },
  sedge: { tradeKit: 'sedge', size: 1.14, bulk: 0.8, skin: 0xcfa27a, hair: 0x4a5a3a, hairStyle: 'long', hat: 'wide', hatColor: 0x8a8a4a, top: 0x5a6a44, trim: 0x8a8a4a, sleeves: 0x5a6a44, legs: 0x3f4a34, boots: 0x2f3a2a, cape: 0x4a5a3a },
  flint: { tradeKit: 'flint', size: 1.12, bulk: 1.3, skin: 0xd09a70, hair: 0x8f8d80, hairStyle: 'bald', hat: 'cap', hatColor: 0x6e6f68, top: 0x8f6a4a, trim: 0x5d6570, sleeves: 0xd09a70, legs: 0x5d6570, boots: 0x3c3f45, beard: 0x8f8d80, apron: 0x5d4a3a },
  miller: { tradeKit: 'miller', size: 1.04, bulk: 1.35, belly: 0.8, skin: 0xf3c4a2, hair: 0xf2ead8, hairStyle: 'bald', hat: 'cap', hatColor: 0xf2ead8, top: 0xe8dcc0, trim: 0xb99a66, sleeves: 0xe8dcc0, legs: 0x8a7a5a, boots: 0x5a4636, apron: 0xf2ead8 },
  rootwhistle: { tradeKit: 'rootwhistle', size: 0.9, bulk: 0.95, skin: 0xb9a07a, hair: 0xe8e4dc, hairStyle: 'long', hat: 'pointy', hatColor: 0x6a4a7a, top: 0x7a5a8a, trim: 0xe2b23c, sleeves: 0x7a5a8a, skirt: 0x5a4a6a, beard: 0xe8e4dc },
  glim: { tradeKit: 'glim', size: 0.84, skin: 0xc9b08a, hair: 0x3a2a4a, hairStyle: 'bob', hat: 'cap', hatColor: 0xe2b23c, top: 0x3f6fae, trim: 0xffc66e, sleeves: 0x2f4f7e, legs: 0x3a2a4a, boots: 0x2a1c2a, lantern: true },
  burdock: { tradeKit: 'burdock', size: 0.96, bulk: 1.4, belly: 0.6, skin: 0xa98f6a, hair: 0x5a4a2a, hairStyle: 'wild', hat: 'none', top: 0x6a5a3a, trim: 0x93704a, sleeves: 0x6a5a3a, legs: 0x4a4030, boots: 0x3a2c1e, beard: 0x5a4a2a },
  nettle: { tradeKit: 'nettle', size: 0.92, skin: 0xb9a888, hair: 0x4d8a4a, hairStyle: 'tuft', hat: 'kerchief', hatColor: 0x3f6f8a, top: 0x3f6f8a, trim: 0xd9c08a, sleeves: 0xd9c08a, legs: 0x4a5a5a, boots: 0x2f3a3a },
  morel: { tradeKit: 'morel', size: 0.9, bulk: 1.1, skin: 0xc9b89a, hair: 0x8a6a8a, hairStyle: 'long', hat: 'wide', hatColor: 0xa8566a, top: 0x8a6a8a, trim: 0xbfe8e0, sleeves: 0xe8dce8, skirt: 0x6a4a6a, lantern: true },
};

/** A shallow, continuous eye surface. Adjacent colour bands meet at the same
 * vertices so the outline hull sees one silhouette like a painted eye. */
function paintedEye(g: Geo, side: number, gap: number, y: number, radius: number, aspect: number, pale: number): void {
  const steps = 16;
  const profile = [[1.25, 1.0, 0], [0.81, 0.88, 0.004], [0.43, 0.56, 0.006], [0, 0, 0.007]];
  const pigments = [pale, 0x79563c, 0x2d2425];
  const point = (band: number, i: number): number[] => {
    const [width, height, relief] = profile[band], a = i * Math.PI * 2 / steps;
    const dx = radius * (Math.cos(a) * width - 0.085 * band);
    return [side * (gap + dx), y + radius * aspect * height * Math.sin(a) + dx * 0.06,
      0.227 - dx * 0.42 - dx * dx * 1.65 + relief];
  };
  for (let band = 0; band < 3; band++) {
    const pos: number[] = [], indices: number[] = [];
    for (let i = 0; i < steps; i++) {
      pos.push(...point(band, i));
      // The white extends behind the iris as Wren follows a visitor.
      pos.push(...(band === 0 ? [side * gap, y, 0.227] : point(band + 1, i)));
    }
    for (let i = 0; i < steps; i++) {
      const a = i * 2, b = (i + 1) % steps * 2;
      if (side > 0) indices.push(a, b, a + 1); else indices.push(a, a + 1, b);
      if (band === 1) {
        if (side > 0) indices.push(b, b + 1, a + 1); else indices.push(b, a + 1, b + 1);
      }
    }
    const surface = new THREE.BufferGeometry();
    surface.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    surface.setIndex(indices);
    surface.computeVertexNormals();
    g.add(surface, { color: pigments[band], bone: band === 0 ? B.Head : side > 0 ? B.EyeL : B.EyeR });
    surface.dispose();
  }
}

/** A colour with each channel scaled on its own: a warmer or cooler version of the same paint. */
const tint = (hex: number, kr: number, kg: number, kb: number): number => {
  const f = (v: number, k: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return (f((hex >> 16) & 255, kr) << 16) | (f((hex >> 8) & 255, kg) << 8) | f(hex & 255, kb);
};
const shade = (hex: number, k: number): number => {
  const r = Math.min(255, ((hex >> 16) & 255) * k) | 0, g = Math.min(255, ((hex >> 8) & 255) * k) | 0, b = Math.min(255, (hex & 255) * k) | 0;
  return (r << 16) | (g << 8) | b;
};

/** One continuous shell from the sole through the trouser knee. Rings carry the
 * leather and lining colours, so the outline only follows the actual silhouette. */
function walkingBoot(g: Geo, side: number, shin: B, leg: B, leather: number, lining: number, cloth: number): void {
  const hide = tint(leather, 0.92, 0.93, 1.06);
  // Height, half-width, half-depth, forward offset, pigment, cuff drape, thigh weight, optional front pigment.
  const rings: [number, number, number, number, number, number, number, number?][] = [
    [0.016, 0.085, 0.120, 0.056, 0x503125, 0, 0],
    [0.031, 0.088, 0.127, 0.056, 0x503326, 0, 0],
    [0.040, 0.086, 0.127, 0.056, shade(hide, 0.92), 0, 0],
    [0.061, 0.084, 0.122, 0.054, tint(hide, 1.10, 1.10, 1.08), 0, 0, tint(hide, 1.19, 1.17, 1.12)],
    [0.080, 0.078, 0.109, 0.044, tint(hide, 1.10, 1.09, 1.08), 0, 0, tint(hide, 1.18, 1.17, 1.12)],
    [0.101, 0.071, 0.092, 0.021, hide, 0, 0],
    [0.107, 0.069, 0.085, 0.017, hide, 0, 0],
    [0.115, 0.067, 0.082, 0.014, hide, 0, 0],
    [0.127, 0.064, 0.069, 0.002, shade(hide, 0.92), 0, 0],
    [0.169, 0.071, 0.073, -0.001, hide, 0, 0, tint(hide, 1.07, 1.05, 1.03)],
    [0.198, 0.075, 0.076, -0.002, shade(hide, 0.82), 1, 0],
    [0.193, 0.088, 0.085, -0.002, tint(lining, 0.76, 0.64, 0.53), 1, 0, 0x916841],
    [0.201, 0.090, 0.086, -0.002, tint(lining, 0.94, 0.87, 0.82), 1, 0, 0xc5aa86],
    [0.235, 0.089, 0.084, -0.004, tint(lining, 0.96, 0.89, 0.84), 0.6, 0, 0xefd8ae],
    [0.239, 0.073, 0.070, -0.004, tint(lining, 0.87, 0.76, 0.62), 0.6, 0, 0xc4a07a],
    [0.234, 0.066, 0.063, -0.004, shade(cloth, 0.84), 0.6, 0],
    [0.281, 0.068, 0.064, -0.001, cloth, 0, 0.04],
    [0.333, 0.071, 0.070, 0.004, cloth, 0, 0.52],
    [0.393, 0.079, 0.075, -0.002, cloth, 0, 0.97],
    [0.496, 0.083, 0.081, -0.006, shade(cloth, 0.94), 0, 1],
    [0.613, 0.080, 0.079, 0, shade(cloth, 0.85), 0, 1],
  ];
  const sides = 10, position: number[] = [], color: number[] = [], weights: number[] = [], index: number[] = [];
  const dye = new THREE.Color(), accent = new THREE.Color();
  for (const [row, [y, width, depth, forward, hex, drape, thigh, frontHex]] of rings.entries()) {
    dye.setHex(hex);
    accent.setHex(frontHex ?? hex);
    for (let j = 0; j < sides; j++) {
      const a = 2 * Math.PI * j / sides + Math.PI / 2, x = Math.cos(a), z = Math.sin(a);
      // The outside of the turned lining hangs lower. The toe box rounds up
      // in front of the arch, and narrows toward the heel above the flat sole.
      const cuff = drape * (0.006 * Math.cos(2 * a + side * 0.68) - 0.006 * side * x);
      const vamp = y >= 0.061 && y <= 0.127;
      const lift = vamp ? 0.010 * (1 - z * z) - 0.008 * z : 0;
      const heel = vamp ? 1 + 0.13 * Math.min(0, z) : 1;
      // The instep flexes above the toe. The short curved crease tapers
      // into the leather before reaching either side of the ankle.
      const toeFold = y >= 0.101 && y <= 0.115 ? Math.max(0, z) : 0;
      const arch = toeFold * (0.012 * z + side * x * 0.005);
      const pigment = 1 - (y === 0.107 ? 0.30 * toeFold * toeFold : 0);
      position.push(side * 0.105 + width * x * heel, y + cuff + lift + arch, forward + depth * z);
      const front = THREE.MathUtils.smoothstep(z, -0.38, 0.48);
      color.push(
        THREE.MathUtils.lerp(dye.r, accent.r, front) * pigment,
        THREE.MathUtils.lerp(dye.g, accent.g, front) * pigment,
        THREE.MathUtils.lerp(dye.b, accent.b, front) * pigment,
      );
      weights.push(thigh);
      if (row === 0) continue;
      const lower = (row - 1) * sides + j, next = (row - 1) * sides + (j + 1) % sides;
      index.push(lower, lower + sides, next, next, lower + sides, next + sides);
    }
  }
  // Close the sole. The top of the trousers is inside the tunic.
  for (let j = 1; j < sides - 1; j++) index.push(0, j, j + 1);
  // The narrow leather binding follows the shaft between two existing rings.
  // Its cut ends tuck down at the sides, clear of the heel and the ground.
  const ankle = rings.findIndex(([height]) => height === 0.127) * sides;
  const stripStart = position.length / 3, lastSector = 3, stripWidth = 2 * lastSector + 1;
  const binding = [
    [0.03, 0.0016, shade(hide, 0.65)],
    [0.13, 0.0036, tint(hide, 0.79, 0.76, 0.80)],
    [0.46, 0.0030, tint(hide, 0.83, 0.78, 0.80)],
    [0.62, 0.0016, tint(hide, 1.32, 1.34, 1.30)],
  ];
  for (const [band, [fraction, relief, hex]] of binding.entries()) {
    dye.setHex(hex);
    for (let j = 0; j < stripWidth; j++) {
      const sector = j - lastSector, a = sector * 2 * Math.PI / sides;
      const end = Math.abs(sector) / lastSector, x = -Math.sin(a), z = Math.cos(a);
      const t = 0.09 * side * x + fraction * (1 - 0.24 * end * end) + 0.12;
      const offset = relief * (1 - 0.42 * end);
      const lower = 3 * (ankle + (sides + sector) % sides), upper = lower + sides * 3;
      position.push(
        THREE.MathUtils.lerp(position[lower], position[upper], t) + x * offset,
        THREE.MathUtils.lerp(position[lower + 1], position[upper + 1], t),
        THREE.MathUtils.lerp(position[lower + 2], position[upper + 2], t) + z * offset,
      );
      color.push(dye.r, dye.g, dye.b);
      weights.push(0);
      if (band === 0 || j === 0) continue;
      const i = stripStart + band * stripWidth + j;
      index.push(i - stripWidth - 1, i - 1, i - stripWidth, i - stripWidth, i - 1, i);
    }
  }
  const mesh = new THREE.BufferGeometry();
  mesh.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  mesh.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  mesh.setAttribute('aBoneBlend', new THREE.Float32BufferAttribute(weights, 1));
  mesh.setIndex(index);
  mesh.computeVertexNormals();
  g.add(mesh, { bone: shin, bone2: leg, painted: true });
  mesh.dispose();
}

/** The piping and turned cuff follow the same polygon faces as the sleeve. */
function lamplighterSleeve(g: Geo, side: number, fore: B, spruce: number, ivory: number): void {
  const sleeve = [[0.607, 0.059, 0.055, 0.250, 0.020], [0.672, 0.073, 0.065, 0.248, 0.014],
    [0.735, 0.062, 0.064, 0.238, 0.003], [0.775, 0.052, 0.052, 0.235, 0]];
  const cuff = [[0.565, 0.059, 0.054, 0.249, 0.025], [0.573, 0.069, 0.063, 0.249, 0.025],
    [0.601, 0.068, 0.061, 0.248, 0.021], [0.607, 0.060, 0.055, 0.250, 0.020]];
  const face = new THREE.Color(tint(spruce, 0.78, 0.81, 0.88)), shadow = new THREE.Color(tint(spruce, 0.43, 0.53, 0.61));
  const piping = new THREE.Color(0xd9af61), pipingShade = new THREE.Color(0x886a42);
  const lining = new THREE.Color(tint(ivory, 0.69, 0.64, 0.60)), cream = new THREE.Color(0xffedc8);
  const seam = side > 0 ? 0.53 : Math.PI - 0.53;
  const position: number[] = [], colors: number[] = [], indices: number[] = [];
  const mix = THREE.MathUtils.lerp, smooth = THREE.MathUtils.smoothstep;
  const panelAngles: number[] = [];
  for (const rings of [sleeve, cuff]) {
    const turned = rings === cuff, sides = turned ? 10 : 11, sector = 2 * Math.PI / sides;
    const angles = Array.from({ length: sides }, (_, i) => i * sector);
    if (!turned) angles.push(...[-0.147, -0.117, -0.092, 0.092, 0.117, 0.147].map(a => seam + a));
    angles.sort((a, b) => a - b);
    const start = position.length / 3, count = angles.length;
    const rows = turned ? [0, 1, 1.78, 2, 3] : [0, 1, 2, 3];
    const wave = (a: number) => Math.cos(3 * a) + 0.6 * Math.sin(2 * a);
    for (const [row, height] of rows.entries()) {
      const lo = Math.min(2, Math.floor(height)), t = height - lo;
      const [y, rx, rz, cx, cz] = rings[lo].map((v, i) => mix(v, rings[lo + 1][i], t));
      for (const [j, angle] of angles.entries()) {
        // Interpolate on the original loft facets, including at the added seam
        // columns. The wrist, elbow and outside silhouette keep their dimensions.
        const k = Math.floor(angle / sector), a = k * sector, b = a + sector, u = (angle - a) / sector;
        const x = mix(Math.cos(a), Math.cos(b), u), z = mix(Math.sin(a), Math.sin(b), u);
        const fold = (turned ? 0.004 : 0.005) * (1 - height / 3) * mix(wave(a), wave(b), u);
        position.push(side * cx + rx * x, y + fold, cz + rz * z);
        const outward = side * x, broad = smooth(z + 0.52 * outward, -0.20, 0.38);
        let dye: THREE.Color;
        if (turned) {
          const turn = [0.04, 0.47, 0.87, 1.0, 0.32][row];
          dye = lining.clone().lerp(cream, turn * (0.65 + 0.35 * broad));
        } else {
          // The four cloth faces meet at the piping and under the arm. A
          // little of the continuous curvature stays visible across each face.
          const panel = Math.floor((Math.atan2(z, outward) + Math.PI / 3) / (Math.PI / 2)) * Math.PI / 2;
          panelAngles.push(panel);
          const clothLight = 0.52 + 0.27 * Math.sin(panel) + 0.15 * Math.cos(panel) + 0.12 * broad;
          dye = shadow.clone().lerp(face, clothLight * (0.88 + 0.12 * Math.sin(height * Math.PI / 3)));
          const edge = Math.abs(angle - seam);
          dye.lerp(pipingShade, 1 - smooth(edge, 0.117, 0.147))
            .lerp(piping, 1 - smooth(edge, 0.092, 0.117));
        }
        colors.push(dye.r, dye.g, dye.b);
        if (row === 0) continue;
        const lower = start + (row - 1) * count + j, next = start + (row - 1) * count + (j + 1) % count;
        indices.push(lower, lower + count, next, next, lower + count, next + count);
      }
    }
    for (const end of [0, rows.length - 1]) {
      const [y, , , x, z] = rings[end === 0 ? 0 : 3], center = position.length / 3;
      position.push(side * x, y, z);
      colors.push(...(turned ? lining : shadow).toArray());
      for (let j = 0; j < count; j++) {
        const a = start + end * count + j, b = start + end * count + (j + 1) % count;
        if (end === 0) indices.push(center, a, b); else indices.push(center, b, a);
      }
    }
  }
  const surface = new THREE.BufferGeometry();
  surface.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  surface.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  surface.setIndex(indices);
  surface.computeVertexNormals();
  const normals = surface.getAttribute('normal'), n = new THREE.Vector3(), plane = new THREE.Vector3();
  for (const [i, angle] of panelAngles.entries()) {
    n.fromBufferAttribute(normals, i);
    plane.set(side * Math.cos(angle), n.y, Math.sin(angle)).normalize();
    n.lerp(plane, 0.70).normalize();
    normals.setXYZ(i, n.x, n.y, n.z);
  }
  g.add(surface, {bone: fore, painted: true});
  surface.dispose();
}

export function buildHuman(look: HumanLook = HERO_LOOK): Rig {
  const g = new Geo();
  const L = look;
  const lamplighter = L.hat === 'hood' && L.face === 0;
  const skin = L.skin ?? 0xf6c9a0, top = L.top ?? 0x2f7f7a, trim = L.trim ?? 0xf0d27a, sleeves = L.sleeves ?? top;
  const legs = L.legs ?? 0x5a4636, boots = L.boots ?? 0x6a4428, hair = L.hair ?? 0x6a4428;
  const bulk = L.bulk ?? 1, belly = L.belly ?? 0;
  const tw = 0.17 * bulk;
  // torso: tunic that flares over the hips
  g.lathe([[0.0, 0.66], [tw * 0.95 + belly * 0.05, 0.68], [tw + belly * 0.07, 0.8], [tw * 0.98, 0.94], [tw * 0.72, 1.03], [0.07, 1.07], [0.0, 1.07]], 8, [0, 0, 0, 0, 0, 0, 1, 1, 0.82 + belly * 0.25], { color: shade(top, 0.82), colorTop: top, bone: B.Spine });
  if (lamplighter) {
    // Dipped skirt front and alternating folds over the legs. The belt sits above both overlapping panels.
    g.loft([[0.506, 0.224, 0.167, -0.008, 0.008], [0.547, 0.218, 0.162, -0.006, 0.005],
      [0.619, 0.185, 0.154, -0.002, 0.003], [0.705, 0.161, 0.142, 0, 0]], 18,
      { color: shade(top, 0.76), colorTop: top, bone: B.Hips }, 0.016);
    g.loft([[0.49, 0.224, 0.167, -0.008, 0.008], [0.511, 0.225, 0.168, -0.008, 0.008]], 18,
      {color: shade(trim, 0.91), colorTop: trim, bone: B.Hips}, 0.012);
    g.loft([[0.67, 0.175, 0.152, 0, 0], [0.718, 0.176, 0.153, 0, 0]], 16,
      { color: 0x603a26, colorTop: 0x885639, bone: B.Hips });
    g.box(0.068, 0.056, 0.018, [0, 0.694, 0.155], {color: 0xe0ab53, bone: B.Hips});
    g.box(0.041, 0.030, 0.012, [0, 0.694, 0.166], {color: 0x614029, bone: B.Hips});
    g.limb(-0.005, 0.695, 0.174, 0.027, 0.695, 0.174, 0.004, 0.004, 5, {color: 0xdfb165, bone: B.Hips});
  } else {
    g.lathe([[tw * 1.22, 0.5], [tw * 1.08, 0.62], [tw * 0.97, 0.7]], 8, [0, 0, 0, 0, 0, 0, 1, 1, 0.84 + belly * 0.2], { color: shade(top, 0.74), colorTop: shade(top, 0.86), bone: B.Hips });
    g.cyl(tw * 1.0, tw * 1.02, 0.05, 8, [0, 0.685, 0, 0, 0, 0, 1, 1, 0.86 + belly * 0.22], { color: 0x4a3423, bone: B.Hips });
    g.box(0.06, 0.06, 0.03, [0, 0.71, tw * 0.86 + belly * 0.04], { color: 0xd0a444, bone: B.Hips });
    g.lathe([[tw * 1.24, 0.5], [tw * 1.25, 0.53]], 8, [0, 0, 0, 0, 0, 0, 1, 1, 0.84 + belly * 0.2], { color: trim, bone: B.Hips });
  }
  if (L.apron !== undefined) g.box(tw * 1.5, 0.42, 0.03, [0, 0.72, tw * 0.84 + belly * 0.05 + 0.01, -0.05, 0, 0], { color: shade(L.apron, 0.85), colorTop: L.apron, bone: B.Hips });
  if (L.skirt !== undefined) g.lathe([[0.3 * bulk, 0.08], [0.26 * bulk, 0.3], [tw * 1.15, 0.66]], 9, [0, 0, 0], { color: shade(L.skirt, 0.75), colorTop: L.skirt, bone: B.Hips });
  // legs
  for (const s of [1, -1]) {
    const leg = s > 0 ? B.LegL : B.LegR, shin = s > 0 ? B.ShinL : B.ShinR;
    if (lamplighter) {
      walkingBoot(g, s, shin, leg, boots, trim, legs);
    } else {
      g.limb(s * 0.1, 0.62, 0, s * 0.105, 0.33, 0, 0.078, 0.066, 6, { color: legs, bone: leg });
      g.limb(s * 0.105, 0.35, 0, s * 0.105, 0.14, 0, 0.066, 0.07, 6, { color: shade(legs, 0.9), bone: shin });
      g.limb(s * 0.105, 0.2, 0, s * 0.105, 0.03, 0.0, 0.082, 0.085, 6, { color: boots, colorTop: shade(boots, 1.2), bone: shin });
      g.sphere(0.088, [s * 0.105, 0.065, 0.06, 0, 0, 0, 0.95, 0.72, 1.45], { color: boots, bone: shin }, 7, 5);
      g.cyl(0.088, 0.088, 0.035, 6, [s * 0.105, 0.2, 0], { color: trim, bone: shin });
    }
  }
  // arms
  const upperSleeve = lamplighter ? tint(sleeves, 0.65, 0.73, 0.80) : sleeves;
  for (const s of [1, -1]) {
    const arm = s > 0 ? B.ArmL : B.ArmR, fore = s > 0 ? B.ForeL : B.ForeR;
    g.sphere(lamplighter ? 0.065 : 0.075, [s * 0.2, lamplighter ? 0.969 : 0.99, 0], { color: upperSleeve, bone: arm }, 6, 5);
    g.limb(s * 0.2, 0.99, 0, s * 0.235, 0.77, 0, 0.066, 0.058, 6, { color: upperSleeve, bone: arm });
    if (lamplighter) {
      lamplighterSleeve(g, s, fore, sleeves, trim);
      g.sphere(0.024, [s * 0.216, 0.551, 0.068, -0.48, 0, s * 0.16, 0.76, 1.34, 0.92], {color: skin, bone: fore}, 8, 6);

      g.loft([[0.494, 0.024, 0.027, s * 0.255, 0.037], [0.507, 0.043, 0.039, s * 0.255, 0.038],
        [0.534, 0.051, 0.045, s * 0.252, 0.035], [0.561, 0.042, 0.047, s * 0.249, 0.03],
        [0.587, 0.035, 0.034, s * 0.248, 0.023]], 10, {color: shade(skin, 0.96), colorTop: skin, bone: fore});
    } else {
      g.limb(s * 0.235, 0.78, 0, s * 0.25, 0.6, 0.02, 0.056, 0.062, 6, { color: shade(sleeves, 0.92), bone: fore });
      g.cyl(0.066, 0.066, 0.035, 8, [s * 0.248, 0.593, 0.02], { color: shade(trim, 0.87), colorTop: trim, bone: fore });
      g.sphere(0.062, [s * 0.25, 0.545, 0.03, 0, 0, 0, 0.9, 1.05, 1], { color: L.mossy ? skin : shade(skin, 0.97), bone: fore }, 6, 5);
    }
  }
  // The jaw tapers forward below the wide cheekbones. Face bones share the same sockets across the cast.
  const hy = 1.275;
  const jaw = L.jaw ?? 0;
  if (lamplighter) lamplighterFace(g, hy, skin, {head: B.Head, lids: B.Lids, brow: B.Brow, mouth: B.Mouth, eyeL: B.EyeL, eyeR: B.EyeR});
  else g.loft([
    [hy - 0.21, 0.059, 0.067, 0, 0.064], [hy - 0.173, 0.133 + jaw * 0.017, 0.137, 0, 0.054],
    [hy - 0.106, 0.211 + jaw * 0.014, 0.189, 0, 0.039], [hy - 0.04, 0.232, 0.212, 0, 0.022],
    [hy + 0.048, 0.226, 0.216, 0, 0.017], [hy + 0.119, 0.205, 0.2, 0, 0.008],
    [hy + 0.192, 0.137, 0.142, 0, -0.004], [hy + 0.221, 0.055, 0.06, 0, -0.008]
  ], 16, { color: shade(skin, 0.94), colorTop: skin, bone: B.Head });
  g.cyl(0.07, 0.08, 0.08, 6, [0, 1.03, 0], { color: shade(skin, 0.86), bone: B.Head });
  // No two of the folk have one face. Each is drawn from their own colours: how big and how far apart the eyes
  // are and whether a lid hoods them, the set and weight of the brow, the nose (a button, a knob, a long one, a
  // flat one), a blush or a ruddy cheek or neither, how wide the mouth. Face 0 is the plain one, and it is the hero's.
  const fseed = L.face ?? (((skin * 31 + hair * 17 + top * 7 + (L.hatColor ?? 0) * 3) >>> 0) % 9973) + 1;
  let fr = fseed * 2654435761 >>> 0;
  const fv = (): number => { fr = (Math.imul(fr ^ (fr >>> 15), 2246822507) + 0x9e3779b9) >>> 0; return fseed === 0 ? 0.5 : (fr >>> 8) / 16777216; };
  const eyeR = 0.036 * (0.84 + fv() * 0.3), eyeH = fseed === 0 ? 1.4 : 1.0 + fv() * 0.75, eyeGap = 0.086 + (fv() - 0.5) * 0.02;
  const hooded = fseed !== 0 && fv() < 0.3;
  const browTilt = fseed === 0 ? -0.12 : -0.42 + fv() * 0.72, browT = fseed === 0 ? 0.016 : 0.011 + fv() * 0.017, browW = 0.07 * (0.85 + fv() * 0.4);
  const browY = hy + 0.062 + (fv() - 0.5) * 0.02 + (eyeH - 1.4) * 0.02;
  const noseKind = fseed === 0 ? 0 : Math.floor(fv() * 4), blush = fseed === 0 || fv() < 0.6, ruddy = fseed !== 0 && fv() < 0.28;
  const mouthW = fseed === 0 ? 1.15 : 0.8 + fv() * 0.85, mouthX = fseed === 0 ? 0.004 : (fv() - 0.5) * 0.02;
  for (const s of [1, -1]) {
    if (lamplighter) continue;
    g.sphere(0.05, [s * 0.228, hy - 0.01, 0, 0, 0, 0, 0.45, 1, 0.8], { color: shade(skin, 0.9), bone: B.Head }, 5, 4);
    const pale = L.mossy ? 0xecf7bc : 0xffecd8;
    const iris = tint(hair, 0.78, 0.67, 0.57);
    if (L.tradeKit === 'wren') {
      paintedEye(g, s, eyeGap, hy - 0.003, eyeR, eyeH, pale);
    } else {
      g.sphere(eyeR * 1.24, [s * eyeGap, hy - 0.003, 0.214, 0, s * 0.34, s * 0.06, 1, eyeH, 0.32], { color: pale, bone: B.Head }, 9, 6);
      g.sphere(eyeR * 0.97, [s * (eyeGap - 0.002), hy - 0.002, 0.227, 0, s * 0.34, 0, 0.91, eyeH, 0.26], { color: shade(iris, 1.16), colorTop: 0x37231c, bone: B.Head }, 8, 6);
      g.sphere(eyeR * 0.66, [s * (eyeGap - 0.004), hy + 0.002, 0.237, 0, s * 0.34, 0, 0.90, eyeH, 0.18], { color: 0x271d1a, bone: B.Head }, 7, 5);
    }
    g.sweep([[s * (eyeGap - eyeR * 1.03), hy + 0.009, 0.239, 0.003],
      [s * (eyeGap - eyeR * 0.30), hy + eyeR * eyeH * 1.10, 0.228, 0.007],
      [s * (eyeGap + eyeR * 0.52), hy + eyeR * eyeH, 0.215, 0.009],
      [s * (eyeGap + eyeR * 1.3), hy + 0.017, 0.205, 0.003]], 5, { color: shade(hair, 0.55), bone: B.Head });
    if (L.tradeKit === 'wren') {
      const glint = new THREE.CircleGeometry(0.0058, 9);
      g.add(glint, {color: 0xfff2d1, bone: s > 0 ? B.EyeL : B.EyeR}, new THREE.Matrix4().makeTranslation(
        s * eyeGap - 0.007, hy + eyeR * eyeH * 0.25, 0.238 + s * 0.007 * 0.42));
      glint.dispose();
    } else g.ico(0.009, 1, [s * eyeGap - 0.008, hy + eyeR * eyeH * 0.43, 0.242], { color: 0xfff6df, bone: B.Head });
    if (blush) g.sphere(ruddy ? 0.05 : 0.04, [s * 0.148, hy - 0.075, 0.165, 0, s * 0.7, 0, 1, 0.7, 0.3], { color: ruddy ? 0xe07a66 : 0xf09a8a, bone: B.Head }, 6, 4);
    g.box(browW, browT, 0.02, [s * eyeGap, browY, 0.228, 0, 0, s * browTilt], { color: shade(hair, 0.8), bone: B.Brow });
    // a heavy upper lid that never quite lifts: a sleepy, kindly or doubtful look, by the brow over it
    if (hooded) g.sphere(eyeR * 1.04, [s * eyeGap, hy - 0.005 + eyeR * eyeH * 0.7, 0.214, 0.3, s * 0.3, 0, 1.0, eyeH * 0.36, 0.5], { color: skin, bone: B.Head }, 6, 4);
    // a lid with a lash line, at rest inside the head behind the eye: it comes forward over the eye for a blink
    if (L.tradeKit === 'wren') {
      // A broad cover rounds into the cheek at its rim. The inner ring sits
      // over the catchlight even while the spring is finishing the blink.
      const pos: number[] = [], idx: number[] = [], steps = 20;
      for (const [radius, depth] of [[1, 0.153], [0.80, 0.182], [0, 0.184]]) {
        for (let i = 0; i < steps; i++) {
          const a = i * Math.PI * 2 / steps, dx = Math.cos(a) * eyeR * 1.63 * radius;
          const dy = Math.sin(a) * eyeR * eyeH * 1.4 * radius;
          pos.push(s * eyeGap + dx, hy - 0.003 + dy, depth - s * dx * 0.42 - dx * dx * 1.65);
        }
      }
      for (let i = 0; i < steps; i++) {
        const j = (i + 1) % steps;
        idx.push(i, j, steps + i, j, steps + j, steps + i, steps + i, steps + j, steps * 2 + i);
      }
      const lid = new THREE.BufferGeometry();
      lid.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lid.setIndex(idx); lid.computeVertexNormals();
      g.add(lid, {color: skin, bone: B.Lids}); lid.dispose();
      const lash: number[] = [], strip: number[] = [];
      for (let i = -2; i <= 2; i++) {
        const dx = i * eyeR * 0.51, dy = (i * i * 0.07 - 0.26) * eyeR;
        for (const edge of [-1, 1]) lash.push(s * eyeGap + dx,
          hy - 0.003 + dy + edge * (Math.abs(i) === 2 ? 0.0006 : 0.0018),
          0.185 - s * dx * 0.42 - dx * dx * 1.65);
        if (i > -2) { const k = (i + 1) * 2; strip.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
      }
      const line = new THREE.BufferGeometry();
      line.setAttribute('position', new THREE.Float32BufferAttribute(lash, 3)); line.setIndex(strip); line.computeVertexNormals();
      g.add(line, {color: 0x684635, bone: B.Lids}); line.dispose();
    } else {
      g.sphere(eyeR * 1.11, [s * eyeGap, hy - 0.005, 0.166, 0, s * 0.3, 0, 1.38, eyeH * 1.18, 0.36], { color: shade(skin, 0.97), bone: B.Lids }, 6, 5);
      g.box(eyeR * 1.95, 0.013, 0.012, [s * eyeGap, hy - 0.022, 0.176, 0, s * 0.3, s * 0.1], { color: 0x2a1c14, bone: B.Lids });
    }
  }
  if (!lamplighter) {
    if (noseKind === 0) g.ico(0.021, 0, [0, hy - 0.04, 0.234], { color: shade(skin, 0.86), bone: B.Head });
    else if (noseKind === 1) g.sphere(0.034, [0, hy - 0.046, 0.236, 0, 0, 0, 1, 0.9, 0.8], { color: shade(skin, 0.9), colorTop: shade(skin, 1.02), bone: B.Head }, 6, 5);
    else if (noseKind === 2) g.cone(0.026, 0.085, 5, [0, hy - 0.012, 0.222, 2.1, 0, 0], { color: shade(skin, 0.84), colorTop: shade(skin, 0.95), bone: B.Head });
    else g.sphere(0.03, [0, hy - 0.05, 0.228, 0, 0, 0, 1.5, 0.62, 0.7], { color: shade(skin, 0.86), bone: B.Head }, 6, 4);
    if (L.beard === undefined) g.sphere(0.02, [mouthX, hy - 0.096, 0.218, 0.25, 0, 0.05, mouthW, 0.24, 0.8], { color: 0x8a3a30, bone: B.Mouth }, 6, 4);
  }
  // The smile is a second mouth: an upturned line, at rest sunk SMILE_SUNK inside the head behind the plain one
  // (as the lids wait behind the eyes). Gladness brings it forward and sends the plain mouth back (animateHuman).
  if (L.beard === undefined) {
    // one bent stroke (an arc of a ring, opening upward), so the pen draws it as a single line
    const hw = 0.03 + 0.012 * mouthW, arc = 1.9, R = hw / Math.sin(arc / 2), cy = hy - 0.108 + R, z = 0.224 - SMILE_SUNK;
    const m = new THREE.Matrix4().makeTranslation(mouthX, cy, z).multiply(new THREE.Matrix4().makeRotationZ(-Math.PI / 2 - arc / 2)).multiply(new THREE.Matrix4().makeScale(1, 1, 0.6));
    g.add(new THREE.TorusGeometry(R, 0.0075, 5, 12, arc), { color: 0x8a3a30, bone: B.Smile }, m);
    // a dimple at each corner closes the stroke's ends
    for (const sd of [-1, 1]) g.ico(0.0095, 0, [mouthX + sd * hw, cy - R * Math.cos(arc / 2), z], { color: 0x8a3a30, bone: B.Smile });
  }
  if (L.glasses) for (const s of [1, -1]) g.cyl(0.055, 0.055, 0.012, 8, [s * eyeGap, hy - 0.005, 0.232, Math.PI / 2, 0, 0], { color: 0xd0a444, bone: B.Head }, true);
  if (L.jaw) {
    // the head is no longer a ball: it is widest at the jaw, and the chin stands forward of the brow from the side
    const j = L.jaw;
    for (const s of [1, -1]) g.sphere(0.14, [s * 0.15, hy - 0.11, 0.035, 0, 0, s * 0.2, 0.8 + 0.25 * j, 1.0, 1.15], { color: shade(skin, 0.9), colorTop: skin, bone: B.Head }, 8, 6);
    g.sphere(0.15, [0, hy - 0.17, 0.085 + 0.03 * j, 0.15, 0, 0, 1.25 + 0.2 * j, 0.62, 1.0], { color: shade(L.beard ?? skin, L.beard !== undefined ? 0.8 : 0.88), colorTop: L.beard ?? skin, bone: B.Head }, 8, 6);
    if (L.beard !== undefined) for (const s of [1, -1]) g.sphere(0.1, [s * 0.215, hy - 0.1, 0.03, 0, 0, s * 0.25, 0.6, 1.35, 1.2], { color: shade(L.beard, 0.82), colorTop: L.beard, bone: B.Head }, 7, 5);
  }
  if (L.beard !== undefined) {
    g.sphere(0.17, [0, hy - 0.15, 0.09, 0.2, 0, 0, 1.05, 0.95, 0.75], { color: shade(L.beard, 0.86), colorTop: L.beard, bone: B.Head }, 8, 6);
    g.cone(0.1, 0.2, 6, [0, hy - 0.2, 0.13, Math.PI + 0.25, 0, 0], { color: shade(L.beard, 0.8), bone: B.Head });
  }
  // hair
  const hs = L.hairStyle ?? 'tuft';
  if (hs !== 'bald') {
    if (lamplighter) lamplighterHairline(g, hy, B.Head, hair);
    else g.sphere(0.243, [0, hy + 0.03, -0.035, -0.25, 0, 0, 1.02, 0.9, 1], { color: shade(hair, 0.8), colorTop: hair, bone: B.Head }, 10, 7);
    const part = hs === 'bob' || hs === 'bun' ? -1 : 1;
    // Three tapered, overlapping locks cross the forehead. The temples turn out past the cap brim in profile.
    if (!lamplighter) for (const [x, y, tip, depth] of [[-0.185, 0.08, -0.042, 0.14], [-0.095, 0.115, -0.018, 0.205], [0.026, 0.147, 0.049, 0.214], [0.157, 0.115, -0.004, 0.16]]) {
      g.sweep([[(x + 0.08) * part, hy + 0.16, depth - 0.06, 0.055], [x * part, hy + y, depth, 0.076],
        [(x - 0.043) * part, hy + y - 0.036, depth + 0.014, 0.047], [(x - 0.093) * part, hy + tip, depth - 0.005, 0.004]], 6,
        { color: shade(hair, 0.74), colorTop: tint(hair, 1.14, 1.08, 1.03), bone: B.Head }, 0.53);
    }
    if (lamplighter) {
      lamplighterFringe(g, hy, B.Head);
      // The nape shows in the chase camera. The hair breaks into flared wedges around each ear.
      for (const side of [-1, 1]) {
        for (const [z, fall, flare] of [[-0.104, 0.111, 0.257], [0.009, 0.059, 0.295]]) {
          g.sweep([[side * 0.136, hy + 0.157, z + 0.061, 0.051],
            [side * 0.194, hy + 0.077, z + 0.023, 0.058],
            [side * (flare - 0.037), hy - fall + 0.027, z - 0.035, 0.039],
            [side * flare, hy - fall, z - 0.076, 0.019],
            [side * (flare + 0.039), hy - fall + 0.047, z - 0.125, 0.001]],
            8, { color: shade(hair, 0.74), colorTop: tint(hair, 1.29, 1.1, 1.04), bone: B.Head }, 0.59);
        }
      }
      // The nape parts into feathered S curves. Their offsets in depth
      // let the rear camera see each end emerge from beneath its neighbour.
      for (const [root, tip, drop] of [[-0.14, -0.229, 0.074], [-0.09, -0.161, 0.122],
        [-0.015, -0.064, 0.135], [0.063, 0.113, 0.107], [0.136, 0.226, 0.093]]) {
        const s = Math.sign(tip), z = -0.252 + Math.abs(root) * 0.36;
        g.sweep([[root - s * 0.030, hy + 0.13, z + 0.05, 0.051],
          [root, hy + 0.038, z, 0.061], [root - s * 0.008, hy - drop * 0.51, z - 0.008, 0.046],
          [tip - s * 0.034, hy - drop, z + 0.003, 0.024], [tip, hy - drop + 0.020, z + 0.024, 0.001]],
          6, { color: shade(hair, 0.65), colorTop: tint(hair, 1.22, 1.11, 1.03), bone: B.Head }, 0.62);
      }
    }
    if (hs === 'bob' || hs === 'wild') {
      for (const side of [-1, 1]) g.sweep([[side * 0.183, hy + 0.10, 0.085, 0.061], [side * 0.233, hy + 0.03, 0.10, 0.056],
        [side * 0.247, hy - 0.052, 0.085, 0.042], [side * 0.275, hy - 0.09, 0.051, 0.006]], 6,
        { color: shade(hair, 0.78), colorTop: hair, bone: B.Head }, 0.7);
    }
  } else {
    for (const s of [1, -1]) g.ico(0.07, 0, [s * 0.2, hy + 0.0, -0.06], { color: hair, bone: B.Head, flat: true });
  }
  if (hs === 'tuft' && !lamplighter) g.cone(0.07, 0.17, 5, [0.02, hy + 0.2, 0.05, 0.5, 0, -0.2], { color: hair, bone: B.Hat });
  if (hs === 'bun') g.ico(0.11, 1, [0, hy + 0.2, -0.12], { color: hair, bone: B.Head });
  if (hs === 'long') g.lathe([[0.2, 0], [0.22, 0.2], [0.16, 0.36]], 7, [0, hy - 0.42, -0.1, 0.12, 0, 0, 1, 1, 0.6], { color: shade(hair, 0.8), colorTop: hair, bone: B.Head });
  if (hs === 'bob') g.lathe([[0.25, 0], [0.255, 0.18]], 8, [0, hy - 0.16, -0.03, 0, 0, 0, 1, 1, 0.95], { color: shade(hair, 0.85), bone: B.Head });
  if (hs === 'wild') for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; g.cone(0.07, 0.17, 4, [Math.cos(a) * 0.17, hy + 0.12, Math.sin(a) * 0.17 - 0.03, Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9], { color: hair, bone: B.Head }); }
  // hats
  const hc = L.hatColor ?? top;
  const hat = L.hat ?? 'none';
  if (hat === 'hood' && lamplighter) {
    foldedCap(g, hy, hc, B.Head, B.Hat, tint(hc, 0.78, 0.64, 0.58));
  } else if (hat === 'hood') {
    const shadeFold = tint(hc, 0.78, 0.64, 0.58);
    // A turned welt follows the skull. Its rolled edge rises over the part and
    // a shallow dart pinches the brim at the far temple.
    const welt: number[] = [], faces: number[] = [], sides = 32;
    const sections = [
      [0.231, 0.215, 0.148], [0.278, 0.247, 0.139], [0.288, 0.256, 0.153],
      [0.279, 0.243, 0.178], [0.258, 0.228, 0.201], [0.233, 0.216, 0.224],
    ];
    for (const [row, [rx, rz, height]] of sections.entries()) {
      const t = row / (sections.length - 1);
      for (let i = 0; i < sides; i++) {
        const a = i * Math.PI * 2 / sides, x = Math.cos(a), z = Math.sin(a);
        const dart = Math.max(0, Math.cos(a - 0.57 - t * 0.44)) ** 16;
        const breadth = 1 - 0.065 * dart * Math.sin(Math.PI * t);
        welt.push(x * rx * breadth + 0.005, hy + height + 0.060 * x + 0.018 * z
          + (0.010 - t * 0.018) * Math.cos(3 * a) + 0.012 * dart * t, z * rz * breadth + 0.002);
        if (row) {
          const lo = (row - 1) * sides + i, next = (row - 1) * sides + (i + 1) % sides;
          faces.push(lo, lo + sides, next, next, lo + sides, next + sides);
        }
      }
    }
    // Close the turned-under lip against the hair and the top against the crown.
    for (const row of [0, sections.length - 1]) {
      const center = welt.length / 3;
      welt.push(0.005, hy + sections[row][2], 0.002);
      for (let i = 0; i < sides; i++) {
        const a = row * sides + i, b = row * sides + (i + 1) % sides;
        if (row === 0) faces.push(center, a, b);
        else faces.push(center, b, a);
      }
    }
    const brim = new THREE.BufferGeometry();
    brim.setAttribute('position', new THREE.Float32BufferAttribute(welt, 3));
    brim.setIndex(faces);
    brim.computeVertexNormals();
    g.add(brim, { color: shadeFold, colorTop: hc, bone: B.Head });
    brim.dispose();
    // The weight of the tip pulls two diagonal creases through the sewn
    // crown. Carry them around the curl so they hold up in profile and motion.
    const capFold = (along: number, angle: number) => {
      const seam = Math.max(0, Math.cos(angle * 2 - along * 5.7 + 0.42));
      const gathering = Math.sin(Math.PI * (0.13 + along * 0.78));
      // The front pinches under the hanging crown and opens toward the brim.
      const dart = Math.max(0, Math.cos(angle + 1.27 + along * 2.3)) ** 15;
      return 1 + 0.035 * Math.sin(3 * angle + along * 3.2)
        - gathering * (0.22 * seam ** 4 + 0.21 * dart);
    };
    g.sweep([[0.006, hy + 0.138, -0.016, 0.226], [0.019, hy + 0.251, -0.032, 0.213],
      [0.001, hy + 0.373, -0.063, 0.161], [-0.062, hy + 0.459, -0.088, 0.111],
      [-0.142, hy + 0.497, -0.102, 0.072], [-0.205, hy + 0.486, -0.107, 0.051],
      [-0.260, hy + 0.449, -0.103, 0.037], [-0.303, hy + 0.396, -0.099, 0.024],
      [-0.317, hy + 0.343, -0.095, 0.013]], 24,
      { color: shade(hc, 0.80), colorTop: hc, bone: B.Head, bone2: B.Hat }, 0.93, capFold);
    g.ico(0.047, 1, [-0.319, hy + 0.314, -0.095, 0, 0, 0, 1, 1.07, 1],
      { color: shadeFold, colorTop: 0xffcd56, bone: B.Head, bone2: B.Hat });
  } else if (hat === 'wide') {
    g.cyl(0.4, 0.42, 0.03, 10, [0, hy + 0.15, 0, -0.08, 0, 0], { color: shade(hc, 0.8), colorTop: hc, bone: B.Head });
    g.lathe([[0.21, 0], [0.17, 0.12], [0.06, 0.2], [0, 0.21]], 8, [0, hy + 0.16, 0, -0.08, 0, 0], { color: hc, bone: B.Head });
    g.cyl(0.215, 0.215, 0.04, 8, [0, hy + 0.17, 0, -0.08, 0, 0], { color: trim, bone: B.Head });
  } else if (hat === 'cap') {
    g.sphere(0.24, [0, hy + 0.09, -0.01, 0, 0, 0, 1, 0.55, 1], { color: hc, bone: B.Head }, 8, 5);
    g.box(0.26, 0.025, 0.16, [0, hy + 0.1, 0.24, 0.25, 0, 0], { color: shade(hc, 0.8), bone: B.Head });
  } else if (hat === 'pointy') {
    g.cone(0.22, 0.3, 7, [0, hy + 0.13, 0, -0.1, 0, 0], { color: shade(hc, 0.85), colorTop: hc, bone: B.Head });
    g.cone(0.1, 0.26, 6, [0, hy + 0.36, -0.05, -0.7, 0, 0], { color: hc, bone: B.Hat });
    g.cyl(0.23, 0.24, 0.045, 8, [0, hy + 0.12, 0, -0.1, 0, 0], { color: trim, bone: B.Head });
  } else if (hat === 'kerchief') {
    g.sphere(0.25, [0, hy + 0.045, -0.03, -0.35, 0, 0, 1.02, 0.85, 1], { color: hc, bone: B.Head }, 9, 6);
    g.cone(0.08, 0.2, 4, [0, hy - 0.08, -0.26, -2.6, 0, 0], { color: shade(hc, 0.85), bone: B.Hat });
  } else if (hat === 'moss') {
    g.ico(0.3, 1, [0, hy + 0.12, -0.02, 0, 0, 0, 1, 0.6, 1], { color: shade(hc, 0.8), colorTop: 0x9bd05a, lumpy: 0.03, bone: B.Head });
    g.cone(0.03, 0.2, 4, [0.04, hy + 0.27, 0], { color: 0x7ab84a, bone: B.Hat });
    g.ico(0.05, 0, [0.04, hy + 0.48, 0], { color: 0xfff0a0, bone: B.Hat });
  }
  if (L.scarf !== undefined) {
    if (L.scarfBig) {
      wrappedScarf(g, L.scarf, B.Spine);
      g.sweep([[-0.13, 1.065, -0.103, 0.071], [-0.144, 1.0, -0.143, 0.063], [-0.207, 0.91, -0.208, 0.071],
        [-0.225, 0.818, -0.249, 0.059], [-0.247, 0.753, -0.263, 0.014]], 6, { color: shade(L.scarf, 0.81), colorTop: L.scarf, bone: B.Cape }, 0.32);
      g.sweep([[-0.12, 1.043, -0.137, 0.057], [-0.08, 0.944, -0.205, 0.052], [-0.068, 0.863, -0.239, 0.048],
        [-0.099, 0.809, -0.249, 0.013]], 6, { color: shade(L.scarf, 0.69), colorTop: L.scarf, bone: B.Cape }, 0.32);
    } else {
      g.lathe([[0.15, 0], [0.17, 0.05], [0.13, 0.1]], 8, [0, 1.02, 0.01], { color: shade(L.scarf, 0.85), colorTop: L.scarf, bone: B.Spine });
      g.box(0.11, 0.42, 0.03, [0.1, 0.84, -0.17, 0.3, 0, 0.14], { color: shade(L.scarf, 0.8), colorTop: L.scarf, bone: B.Cape });
      g.box(0.1, 0.3, 0.03, [-0.04, 0.9, -0.18, 0.36, 0, -0.1], { color: shade(L.scarf, 0.7), colorTop: L.scarf, bone: B.Cape });
    }
  }
  if (L.mantle !== undefined) {
    shoulderMantle(g, L.mantle, trim, B.Spine, B.Cape);
    // The brass fastener sits beside the tucked end of the wrap.
    g.ico(0.022, 0, [-0.147, 1.024, 0.133], { color: 0xd0a444, bone: B.Spine });
  }
  if (L.satchel !== undefined) {
    const sc = L.satchel;
    g.box(0.17, 0.15, 0.09, [tw * 1.12, 0.6, -0.05, 0, 0.25, 0.08], { color: shade(sc, 0.8), colorTop: sc, bone: B.Hips });
    g.box(0.18, 0.07, 0.1, [tw * 1.13, 0.665, -0.05, 0, 0.25, 0.08], { color: shade(sc, 1.18), bone: B.Hips });
    g.box(0.04, 0.04, 0.02, [tw * 1.2, 0.63, 0.0, 0, 0.25, 0.08], { color: 0xd0a444, bone: B.Hips });
    // the strap, from the right shoulder to the left hip, front and back
    g.box(0.035, lamplighter ? 0.334 : 0.5, 0.012, [lamplighter ? 0.064 : 0.01, lamplighter ? 0.795 : 0.86, tw * 0.9, 0.06, 0, 0.62], { color: shade(sc, 0.7), bone: B.Spine });
    g.box(0.035, 0.5, 0.012, [0.01, 0.86, -tw * 0.9, -0.06, 0, 0.62], { color: shade(sc, 0.7), bone: B.Spine });
  }
  if (L.cape !== undefined) {
    const c = L.cape;
    g.add(capeGeo(L.capeW ?? 0.27, L.capeLen ?? 0.52), { color: shade(c, 0.86), colorTop: c, bone: B.Cape }, new THREE.Matrix4().makeTranslation(0, 1.02, -0.13));
  }
  if (L.pack !== undefined) {
    g.box(0.26, 0.26, 0.15, [0, 0.82, -0.2], { color: shade(L.pack, 0.8), colorTop: L.pack, bone: B.Spine });
    g.box(0.28, 0.07, 0.17, [0, 0.93, -0.2], { color: shade(L.pack, 1.2), bone: B.Spine });
    g.cyl(0.065, 0.065, 0.32, 6, [0.16, 1.01, -0.2, 0, 0, Math.PI / 2], { color: 0xd9c08a, bone: B.Spine });
    g.box(0.05, 0.05, 0.02, [0, 0.9, -0.285], { color: 0xd0a444, bone: B.Spine });
  }
  if (L.lantern) {
    g.cyl(0.045, 0.05, 0.09, 6, [-tw * 0.95, 0.56, 0.08], { color: 0xffc860, bone: B.Hips, glow: 0.5 });
    g.cone(0.06, 0.04, 6, [-tw * 0.95, 0.65, 0.08], { color: 0x3c3f45, bone: B.Hips });
    g.cyl(0.055, 0.055, 0.015, 6, [-tw * 0.95, 0.55, 0.08], { color: 0x3c3f45, bone: B.Hips });
  }
  if (L.tradeKit) tradeKit(g, L.tradeKit);
  const bones = lamplighter || L.tradeKit === 'wren' ? BONES.concat([
    {name: 'eyeL', parent: B.Head, at: [eyeGap, hy - 0.003, 0.186]},
    {name: 'eyeR', parent: B.Head, at: [-eyeGap, hy - 0.003, 0.186]},
  ]) : BONES;
  const rig = new Rig(bones, g, { outline: lamplighter ? 0.0095 : 0.012, mat: toon({ vertexColors: true, rim: 0.35, side: THREE.DoubleSide, hide: 5 }) });
  if (lamplighter) paintLamplighterEyes(rig.mat);
  rig.root.userData.lamplighter = lamplighter;
  rig.root.scale.setScalar(L.size ?? 1);
  return rig;
}

/** The carrying kit stays with the torso while the arms work and talk. */
function tradeKit(g: Geo, id: NpcId): void {
  const wood = { color: 0x70462f, colorTop: 0xba8a51, bone: B.Spine };
  const iron = { color: 0x53566a, colorTop: 0xc2bdad, bone: B.Spine };
  const brass = { color: 0x966334, colorTop: 0xe8bf65, bone: B.Spine };
  // The long tools sit on a diagonal behind the shoulder. Their working end clears the hat.
  g.push().move(0.13, 0.77, -0.245).rot(-0.12, -0.14, -0.37);
  switch (id) {
    case 'fennick': case 'morel': case 'rootwhistle':
      g.sweep([[0, -0.56, 0, 0.023], [0, 0.3, 0, 0.025], [0.016, 0.62, 0, 0.032],
        [0.073, 0.72, 0, 0.044], [0.158, 0.7, 0, 0.039], [0.192, 0.628, 0, 0.024],
        [0.16, 0.572, 0, 0.013]], 7, wood);
      if (id !== 'fennick') g.ico(0.07, 1, [0.11, 0.625, 0], { ...brass, color: id === 'morel' ? 0x94ce91 : 0xc9ac70, glow: 0.4 });
      break;
    case 'wren': case 'glim':
      g.limb(0, -0.37, 0, 0, 0.59, 0, 0.024, 0.03, 6, wood);
      g.sweep([[0, 0.55, 0, 0.025], [0.04, 0.63, 0, 0.021], [0.17, 0.64, 0, 0.019], [0.2, 0.58, 0, 0.015]], 6, brass);
      g.loft([[0.36, 0.057, 0.051, 0.2, 0], [0.39, 0.078, 0.066, 0.2, 0], [0.49, 0.066, 0.061, 0.2, 0],
        [0.52, 0.042, 0.042, 0.2, 0]], 6, { ...brass, color: 0xffb93e, colorTop: 0xffe697, glow: 0.55 });
      g.loft([[0.51, 0.084, 0.073, 0.2, 0], [0.55, 0.044, 0.044, 0.2, 0], [0.59, 0.018, 0.018, 0.2, 0]], 6, iron);
      g.cyl(0.075, 0.055, 0.035, 6, [0.2, 0.335, 0], iron);
      break;
    case 'sedge': case 'nettle': case 'flint': case 'hobb':
      g.limb(0, -0.48, 0, 0, 0.52, 0, 0.024, 0.029, 6, wood);
      if (id === 'sedge') g.loft([[0.32, 0.035, 0.026, 0, 0], [0.48, 0.11, 0.027, 0, 0], [0.71, 0.12, 0.029, 0, 0], [0.77, 0.067, 0.02, 0, 0]], 8, wood);
      else if (id === 'flint') g.sweep([[-0.2, 0.42, 0, 0.013], [-0.08, 0.53, 0, 0.05], [0.08, 0.55, 0, 0.052], [0.25, 0.46, 0, 0.015]], 5, iron);
      else g.loft([[0.4, 0.12, 0.051, 0.018, 0], [0.49, 0.145, 0.06, 0.03, 0], [0.57, 0.079, 0.06, 0, 0]], 6, iron);
      break;
    case 'pip':
      g.cyl(0.087, 0.061, 0.42, 8, [0, -0.12, 0], wood);
      g.cyl(0.093, 0.093, 0.035, 8, [0, 0.275, 0], brass);
      for (const off of [-0.045, 0.015, 0.062]) {
        g.limb(off, 0.27, 0, off * 1.7, 0.52 + off, 0, 0.012, 0.009, 4, wood);
        g.sweep([[off * 1.5, 0.42 + off, 0, 0.01], [off * 1.6, 0.49 + off, 0, 0.042], [off * 1.8, 0.55 + off, 0, 0.012]], 4, { ...wood, color: 0xf3d599 }, 0.45);
      }
      break;
    case 'osier': case 'tuft': case 'teasel': case 'miller':
      g.move(0.13, -0.14, 0).rot(0, 0, 0.37);
      g.loft([[-0.19, 0.11, 0.09, 0, 0], [-0.12, 0.15, 0.11, 0, 0], [0.025, 0.17, 0.13, 0, 0]], 10, wood);
      g.loft([[0.018, 0.174, 0.134, 0, 0], [0.05, 0.169, 0.131, 0, 0]], 10, brass);
      g.sweep([[-0.145, 0.046, 0, 0.015], [-0.12, 0.17, 0, 0.017], [0, 0.215, 0, 0.017], [0.12, 0.17, 0, 0.017], [0.145, 0.046, 0, 0.015]], 6, wood);
      if (id === 'teasel' || id === 'tuft') for (const s of [-1, 1]) {
        g.sphere(0.075, [0.066 * s, 0.047, 0], { ...wood, color: id === 'teasel' ? 0xae5566 : 0x68924a }, 7, 5);
        g.limb(0.02 * s, 0.08, 0, s * 0.13, 0.29, 0, 0.009, 0.005, 4, brass);
      }
      if (id === 'miller') g.ico(0.147, 1, [0, 0.033, 0, 0, 0, 0, 1, 0.42, 0.8], { ...wood, color: 0xebd6a1 });
      break;
    case 'ashby': case 'marigold':
      g.box(0.27, 0.33, 0.058, [0.13, -0.05, 0], id === 'ashby' ? iron : wood);
      g.box(0.29, 0.048, 0.069, [0.13, 0.08, 0], brass);
      for (const s of [-1, 1]) g.limb(0.12, -0.1, -0.041, 0.12 + 0.075 * s, 0.01, -0.041, 0.011, 0.011, 4, brass);
      break;
    case 'bryony': case 'burdock':
      for (const offset of [-0.022, 0.022]) {
        const cord: [number, number, number, number][] = [];
        for (let i = 0; i <= 12; i++) {
          const a = i * Math.PI / 6;
          cord.push([0.12 + 0.113 * Math.cos(a), -0.12 + 0.203 * Math.sin(a), offset, 0.021]);
        }
        g.sweep(cord, 5, id === 'burdock' ? wood : brass);
      }
      break;
  }
  g.pop();
}

/** A short cloak: a curved sheet hanging from its top edge at the origin. */
function capeGeo(halfW: number, len: number): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [];
  const cols = 12, rows = 4;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const u = i / cols - 0.5, v = j / rows;
    const w = halfW * (0.75 + v * 0.55);
    const pleat = 0.025 * Math.cos(u * Math.PI * 6) * v;
    pos.push(u * 2 * w, -v * len + v * v * (0.03 * Math.abs(2 * u) + pleat),
      -Math.cos(u * 2.4) * 0.06 - v * 0.1 + Math.abs(u) * 0.14 - pleat);
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// ---------------------------------------------------------------- weapons
const BOW_CARRY = [1.12, 0.03, -0.09] as const;
export function attachLongbow(bow: THREE.Object3D, rig: Rig, inHand: boolean): void {
  if (inHand) {
    rig.bones[B.WeapL].add(bow);
    bow.rotation.set(...BOW_CARRY, 'ZXY');
    // Put the centre of the wrapped grip in the palm as the wrist rolls it forward.
    bow.position.set(0, 0.042, -0.021);
  } else {
    rig.bones[B.Spine].add(bow);
    bow.position.set(-0.075, 0.16, -0.32);
    bow.rotation.set(0.06, Math.PI / 2, -0.48, 'ZXY');
  }
}

export interface WeaponModel {
  group: THREE.Group;
  /** for the left hand (bow; second billhook) */
  off: THREE.Group | null;
  /** tip and base of the swing trail in weapon space */
  tip: THREE.Vector3; base: THREE.Vector3;
  /** where the flame sits when the weapon is alight */
  ember: THREE.Vector3;
  style: 'staff' | 'axe' | 'greatsword' | 'dual' | 'sling' | 'bow' | 'kettle';
}

let _wmat: THREE.Material | null = null, _wglow: THREE.Material | null = null, _wout: THREE.Material | null = null;
function wrap(g: Geo, glowG?: Geo): THREE.Group {
  _wmat ??= toon({ vertexColors: true, rim: 0.3 });
  _wglow ??= glow(0xffffff, 2.2, { vertexColors: true });
  _wout ??= outlineMaterial(0x2b2118, 0.012, true);
  const grp = new THREE.Group();
  const geo = g.build({ smooth: true });
  const m = new THREE.Mesh(geo, _wmat);
  castShadow(m);
  grp.add(m, new THREE.Mesh(geo, _wout));
  if (glowG && glowG.vertexCount) grp.add(new THREE.Mesh(glowG.build(), _wglow));
  return grp;
}

/** Weapons lie along +z with the grip at the origin. */
/** Beveled steel plate in the weapon's YZ plane, with a darker cheek where the light turns. */
function forgedPlate(g: Geo, profile: [number, number][], metal: number): void {
  const shape = new THREE.Shape(profile.map(([y, z]) => new THREE.Vector2(y, z)));
  const blade = new THREE.ExtrudeGeometry(shape, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.008, bevelSegments: 1 });
  blade.translate(0, 0, -0.009);
  const axes = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0));
  g.add(blade, { color: shade(metal, 0.73), colorTop: shade(metal, 1.2), flat: true }, axes);
}

export function buildWeapon(id: WeaponId, tier = 0): WeaponModel {
  const g = new Geo(), gl = new Geo();
  const metal = [0x8f959c, 0xa9b0b8, 0xc2c9d2, 0xd8c070, 0xe8d48a, 0xfff0b0][Math.min(5, tier)];
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const X = Math.PI / 2;
  // Raised leather seams catch a narrow side light when the hand turns.
  const wrapGrip = (mesh: Geo, start: number, end: number, radius: number, vertical = false) => {
    const seam: [number, number, number, number][] = [];
    const steps = 30;
    for (let i = 0; i <= steps; i++) {
      const angle = i * Math.PI / 3, along = start + (end - start) * i / steps;
      const x = radius * Math.cos(angle), y = radius * Math.sin(angle);
      seam.push(vertical ? [x, along, 0.05 + y, 0.005] : [x, y, along, 0.005]);
    }
    mesh.sweep(seam, 4, { color: 0x744b34, colorTop: 0xd19b65 });
  };
  if (id !== 'billhooks' && id !== 'longbow') wrapGrip(g, -0.105, 0.075, id === 'greatsword' ? 0.03 : 0.033);
  switch (id) {
    case 'staff': {
      g.sweep([[0, 0, -0.55, 0.033], [0, 0, 0.24, 0.028], [0.008, -0.012, 0.81, 0.027], [0, 0.016, 1.1, 0.033],
        [0, 0.074, 1.217, 0.036], [0.015, 0.166, 1.26, 0.033], [0.013, 0.253, 1.23, 0.026],
        [0, 0.285, 1.151, 0.024], [0, 0.255, 1.1, 0.014]], 7, { color: 0x624328, colorTop: 0xb88b52 });
      g.cyl(0.035, 0.035, 0.05, 6, [0, 0, 0.5, X, 0, 0], { color: metal });
      g.cyl(0.036, 0.036, 0.1, 6, [0, 0, -0.08, X, 0, 0], { color: 0xc9493a });
      // the lantern cage that carries the flame
      g.cone(0.085, 0.07, 6, [0, 0.2, 1.1, 0, 0, 0], { color: 0x3c3f45 });
      for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.283 + 0.78; g.limb(Math.cos(a) * 0.065, 0.2, 1.1 + Math.sin(a) * 0.065, Math.cos(a) * 0.055, 0.06, 1.1 + Math.sin(a) * 0.055, 0.008, 0.008, 3, { color: 0x3c3f45 }); }
      g.cyl(0.07, 0.06, 0.02, 6, [0, 0.05, 1.1], { color: 0x3c3f45 });
      gl.cyl(0.035, 0.045, 0.1, 6, [0, 0.08, 1.1], { color: 0xffd98a, colorTop: 0xfff0c0 });
      return { group: wrap(g, gl), off: null, tip: V(0, 0.1, 1.3), base: V(0, 0, 0.35), ember: V(0, 0.16, 1.1), style: 'staff' };
    }
    case 'axe': {
      g.limb(0, 0, -0.22, 0, 0, 0.78, 0.028, 0.03, 6, { color: 0x6a4a2c, colorTop: 0x8a643c });
      forgedPlate(g, [[-0.084, 0.585], [0.046, 0.597], [0.151, 0.562], [0.274, 0.457], [0.337, 0.461],
        [0.381, 0.55], [0.396, 0.666], [0.364, 0.777], [0.306, 0.841], [0.236, 0.794], [0.141, 0.756],
        [-0.074, 0.764], [-0.115, 0.716]], metal);
      g.cyl(0.054, 0.048, 0.153, 7, [0, 0, 0.587, X, 0, 0], { color: shade(metal, 0.68) });
      g.cyl(0.036, 0.036, 0.06, 6, [0, 0, -0.2, X, 0, 0], { color: 0xc9493a });
      return { group: wrap(g), off: null, tip: V(0, 0.3, 0.8), base: V(0, 0, 0.3), ember: V(0, 0.3, 0.66), style: 'axe' };
    }
    case 'greatsword': {
      // forged from an old gate hinge: a long strap of iron with a pin hole
      g.limb(0, 0, -0.3, 0, 0, 0.22, 0.03, 0.03, 6, { color: 0x4a3423 });
      g.box(0.34, 0.05, 0.06, [0, 0, 0.24], { color: 0xd0a444 });
      // A diamond ridge and broad shoulders catch a different cel band on each side.
      g.sweep([[0, 0, 0.237, 0.065], [0, 0, 0.309, 0.119], [0, 0, 0.437, 0.101],
        [0, 0, 0.58, 0.109], [0, 0, 1.398, 0.096], [0, 0, 1.51, 0.08], [0, 0, 1.72, 0.007]],
        4, { color: shade(metal, 0.78), colorTop: shade(metal, 1.25), flat: true }, 0.23);
      g.cyl(0.05, 0.05, 0.05, 8, [0, -0.025, 0.5], { color: 0x3c3f45 });
      g.ico(0.05, 0, [0, 0, -0.33], { color: 0xd0a444 });
      return { group: wrap(g), off: null, tip: V(0, 0, 1.72), base: V(0, 0, 0.4), ember: V(0, 0.05, 1.2), style: 'greatsword' };
    }
    case 'billhooks': {
      const one = (gg: Geo) => {
        wrapGrip(gg, -0.105, 0.074, 0.027);
        gg.limb(0, 0, -0.12, 0, 0, 0.2, 0.026, 0.028, 6, { color: 0x6a4a2c });
        forgedPlate(gg, [[-0.025, 0.2], [-0.055, 0.367], [-0.043, 0.572], [-0.02, 0.681], [0.019, 0.749],
          [0.103, 0.765], [0.182, 0.719], [0.207, 0.633], [0.182, 0.574], [0.144, 0.638], [0.105, 0.653],
          [0.077, 0.608], [0.061, 0.387], [0.032, 0.203]], metal);
        gg.cyl(0.032, 0.032, 0.04, 6, [0, 0, 0.2, X, 0, 0], { color: 0xd0a444 });
      };
      const g2 = new Geo();
      one(g); one(g2);
      return { group: wrap(g), off: wrap(g2), tip: V(0, 0.18, 0.75), base: V(0, 0, 0.2), ember: V(0, 0.14, 0.6), style: 'dual' };
    }
    case 'sling': {
      // a stave sling: a springy stick with a leather cup
      g.limb(0, 0, -0.15, 0, 0, 0.62, 0.026, 0.02, 6, { color: 0x7a5a34, colorTop: 0xa07a48 });
      for (const side of [-1, 1]) {
        g.sweep([[0, 0, 0.584, 0.021], [0.043 * side, 0.013, 0.653, 0.016], [0.069 * side, 0.072, 0.755, 0.012],
          [0.043 * side, 0.114, 0.845, 0.018]], 5, { color: 0x805431, colorTop: 0xe0b36b });
      }
      g.sphere(0.07, [0, 0.12, 0.84, 0, 0, 0, 1, 0.55, 1], { color: 0x6a4428, colorTop: 0x8a5a34 }, 8, 5);
      for (const side of [-1, 1]) {
        g.sweep([[side * 0.046, 0.116, 0.797, 0.008], [side * 0.063, 0.132, 0.833, 0.009],
          [side * 0.05, 0.137, 0.877, 0.006]], 4, { color: 0xe0b488 });
      }
      g.ico(0.045, 0, [0, 0.15, 0.84], { color: 0x8f8d80 });
      g.cyl(0.03, 0.03, 0.12, 6, [0, 0, -0.05, X, 0, 0], { color: 0xc9493a });
      return { group: wrap(g), off: null, tip: V(0, 0.14, 0.86), base: V(0, 0, 0.3), ember: V(0, 0.17, 0.84), style: 'sling' };
    }
    case 'longbow': {
      // held upright in the left hand: the bow lies in the YZ plane, facing +z
      for (const side of [-1, 1]) {
        g.sweep([[0, 0, 0.05, 0.031], [0, side * 0.145, 0.055, 0.034], [0, side * 0.302, 0.034, 0.041],
          [0, side * 0.476, -0.032, 0.038], [0, side * 0.611, -0.156, 0.029], [0, side * 0.66, -0.273, 0.019],
          [0, side * 0.693, -0.378, 0.016], [0, side * 0.712, -0.412, 0.012]], 7, { color: 0x714b2c, colorTop: 0xb68a52 }, 0.63);
        // A narrow sapwood lamination follows the back of each bent limb into its horn nock.
        g.sweep([[0, side * 0.135, 0.074, 0.011], [0, side * 0.301, 0.06, 0.015],
          [0, side * 0.474, -0.012, 0.013], [0, side * 0.617, -0.145, 0.009],
          [0, side * 0.685, -0.345, 0.006]], 5, { color: 0xb18a53, colorTop: 0xefcd84 });
        g.sweep([[0, side * 0.681, -0.345, 0.018], [0, side * 0.696, -0.383, 0.019],
          [0, side * 0.712, -0.412, 0.014], [0, side * 0.741, -0.418, 0.007]], 6, { color: 0xc7a66e, colorTop: 0xf6e2a7 });
      }
      g.cyl(0.036, 0.036, 0.16, 6, [0, -0.08, 0.05], { color: 0xc9493a });
      wrapGrip(g, -0.075, 0.075, 0.036, true);
      const ty = 0.712, tz = -0.412;
      g.limb(0, ty, tz, 0, -ty, tz, 0.006, 0.006, 3, { color: 0xf2ead8 });
      const arrow = new Geo();
      arrow.limb(0, 0, -0.5, 0, 0, 0.32, 0.011, 0.011, 4, { color: 0xd9c08a });
      arrow.cone(0.028, 0.09, 4, [0, 0, 0.32, X, 0, 0], { color: metal });
      for (let i = 0; i < 3; i++) arrow.box(0.002, 0.05, 0.12, [0, 0, -0.42, 0, 0, (i / 3) * 6.283], { color: 0xf2ead8 });
      return { group: wrap(arrow), off: wrap(g), tip: V(0, 0, 0.4), base: V(0, 0, 0), ember: V(0, 0, 0.36), style: 'bow' };
    }
    case 'kettle': {
      // a brass kettle that puffs cinders out of its spout
      g.sphere(0.17, [0, 0.02, 0.2, 0, 0, 0, 1, 0.85, 1.1], { color: shade(0xd0a444, 0.75), colorTop: 0xf0cf6a }, 9, 7);
      g.cyl(0.07, 0.09, 0.05, 8, [0, 0.14, 0.2], { color: 0xd0a444 });
      // Rolled seams and peened rivets run around the two halves of the copper vessel.
      g.cyl(0.174, 0.173, 0.013, 14, [0, 0.026, 0.2, 0, 0, 0, 1, 1, 1.1], { color: 0x82602f, colorTop: 0xe8bf65 });
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        g.ico(0.011, 0, [Math.sin(angle) * 0.168, 0.051, 0.2 + Math.cos(angle) * 0.185],
          { color: 0xb98546, colorTop: 0xf8d585 });
      }
      g.ico(0.035, 0, [0, 0.21, 0.2], { color: 0x3c3f45 });
      g.sweep([[0, -0.041, 0.326, 0.064], [0, -0.022, 0.409, 0.064], [0, 0.032, 0.466, 0.047],
        [0, 0.083, 0.521, 0.033], [0, 0.095, 0.597, 0.035], [0, 0.107, 0.642, 0.045]],
        9, { color: 0x966833, colorTop: 0xf4d883 });
      g.cyl(0.05, 0.04, 0.05, 7, [0, 0.1, 0.62, X - 0.35, 0, 0], { color: 0x3c3f45 });
      g.limb(0, 0.1, 0.05, 0, 0.2, -0.05, 0.016, 0.016, 4, { color: 0x3c3f45 });
      g.limb(0, 0.2, -0.05, 0, 0.0, -0.12, 0.016, 0.016, 4, { color: 0x3c3f45 });
      g.limb(0, 0, -0.14, 0, 0, 0.06, 0.03, 0.03, 6, { color: 0x6a4a2c });
      gl.cyl(0.03, 0.03, 0.01, 6, [0, 0.11, 0.66, X - 0.35, 0, 0], { color: 0xff9a3a });
      return { group: wrap(g, gl), off: null, tip: V(0, 0.12, 0.68), base: V(0, 0, 0.2), ember: V(0, 0.12, 0.68), style: 'kettle' };
    }
  }
}

// ---------------------------------------------------------------- clips
// Times are 0..1; the hit lands at STRIKE.
export const STRIKE = 0.4;
const k = (t: number, r: Record<number, V3>, p?: Record<number, V3>): Key => ({ t, r, p });
const mirror = (keys: Key[]): Key[] => {
  const sw: Record<number, number> = { [B.ArmL]: B.ArmR, [B.ArmR]: B.ArmL, [B.ForeL]: B.ForeR, [B.ForeR]: B.ForeL, [B.LegL]: B.LegR, [B.LegR]: B.LegL, [B.ShinL]: B.ShinR, [B.ShinR]: B.ShinL, [B.WeapL]: B.WeapR, [B.WeapR]: B.WeapL };
  return keys.map((key) => {
    const out: Key = { t: key.t };
    for (const f of ['r', 'p'] as const) {
      const rec = key[f];
      if (!rec) continue;
      const o: Record<number, V3> = {};
      for (const b in rec) { const v = rec[b]; o[sw[+b] ?? +b] = f === 'r' ? [v[0], -v[1], -v[2]] : [-v[0], v[1], v[2]]; }
      out[f] = o;
    }
    return out;
  });
};
const Z: V3 = [0, 0, 0];
const sweepRL: Key[] = [
  k(0, { [B.Spine]: [0, -0.2, 0], [B.ArmR]: [-0.9, -0.9, 0], [B.ForeR]: [-0.7, 0, 0], [B.WeapR]: [0.9, 0, 0], [B.ArmL]: [-0.5, -0.5, 0], [B.ForeL]: [-1.0, 0, 0], [B.Hips]: [0, -0.15, 0], [B.LegL]: [-0.2, 0, 0], [B.ShinL]: [0.3, 0, 0], [B.LegR]: [0.2, 0, 0], [B.ShinR]: [0.2, 0, 0] }, { [B.Hips]: [0, -0.04, 0] }),
  k(0.26, { [B.Spine]: [0.05, -0.85, 0], [B.ArmR]: [-1.35, -1.75, 0], [B.ForeR]: [-0.5, 0, 0], [B.WeapR]: [1.25, 0, 0], [B.ArmL]: [-0.9, -1.2, 0], [B.ForeL]: [-1.2, 0, 0], [B.Hips]: [0, -0.45, 0], [B.LegL]: [-0.35, 0, 0], [B.ShinL]: [0.5, 0, 0], [B.LegR]: [0.35, 0, 0], [B.ShinR]: [0.35, 0, 0] }, { [B.Hips]: [0, -0.09, -0.04] }),
  k(STRIKE, { [B.Spine]: [0.18, 0.35, 0], [B.ArmR]: [-1.45, 0.25, 0], [B.ForeR]: [-0.08, 0, 0], [B.WeapR]: [1.45, 0, 0], [B.ArmL]: [-1.1, -0.2, 0], [B.ForeL]: [-0.9, 0, 0], [B.Hips]: [0, 0.25, 0], [B.LegL]: [-0.7, 0, 0], [B.ShinL]: [0.75, 0, 0], [B.LegR]: [0.5, 0, 0], [B.ShinR]: [0.25, 0, 0] }, { [B.Hips]: [0, -0.13, 0.1] }),
  k(0.56, { [B.Spine]: [0.15, 0.95, 0], [B.ArmR]: [-1.25, 1.25, 0], [B.ForeR]: [-0.5, 0, 0], [B.WeapR]: [1.3, 0, 0], [B.ArmL]: [-0.7, 0.5, 0], [B.ForeL]: [-1.1, 0, 0], [B.Hips]: [0, 0.5, 0], [B.LegL]: [-0.6, 0, 0], [B.ShinL]: [0.7, 0, 0], [B.LegR]: [0.45, 0, 0], [B.ShinR]: [0.3, 0, 0] }, { [B.Hips]: [0, -0.11, 0.1] }),
  k(1, { [B.Spine]: [0, 0.2, 0], [B.ArmR]: [-0.5, 0.4, 0], [B.ForeR]: [-0.8, 0, 0], [B.WeapR]: [0.4, 0, 0], [B.ArmL]: [-0.2, 0, 0], [B.ForeL]: [-0.6, 0, 0], [B.Hips]: [0, 0.1, 0], [B.LegL]: Z, [B.ShinL]: Z, [B.LegR]: Z, [B.ShinR]: Z }, { [B.Hips]: Z }),
];
const sweepLR: Key[] = [
  k(0, { [B.Spine]: [0, 0.3, 0], [B.ArmR]: [-1.1, 1.0, 0], [B.ForeR]: [-0.8, 0, 0], [B.WeapR]: [1.0, 0, 0], [B.ArmL]: [-0.6, 0.4, 0], [B.ForeL]: [-1.0, 0, 0], [B.Hips]: [0, 0.2, 0] }, { [B.Hips]: [0, -0.04, 0] }),
  k(0.26, { [B.Spine]: [0.05, 0.95, 0], [B.ArmR]: [-1.3, 1.55, 0], [B.ForeR]: [-0.7, 0, 0], [B.WeapR]: [1.25, 0, 0], [B.ArmL]: [-0.8, 0.9, 0], [B.ForeL]: [-1.2, 0, 0], [B.Hips]: [0, 0.5, 0], [B.LegR]: [-0.35, 0, 0], [B.ShinR]: [0.5, 0, 0], [B.LegL]: [0.35, 0, 0], [B.ShinL]: [0.35, 0, 0] }, { [B.Hips]: [0, -0.09, -0.04] }),
  k(STRIKE, { [B.Spine]: [0.18, -0.3, 0], [B.ArmR]: [-1.45, -0.5, 0], [B.ForeR]: [-0.08, 0, 0], [B.WeapR]: [1.45, 0, 0], [B.ArmL]: [-1.0, 0.1, 0], [B.ForeL]: [-0.9, 0, 0], [B.Hips]: [0, -0.25, 0], [B.LegR]: [-0.7, 0, 0], [B.ShinR]: [0.75, 0, 0], [B.LegL]: [0.5, 0, 0], [B.ShinL]: [0.25, 0, 0] }, { [B.Hips]: [0, -0.13, 0.1] }),
  k(0.56, { [B.Spine]: [0.15, -0.9, 0], [B.ArmR]: [-1.2, -1.7, 0], [B.ForeR]: [-0.4, 0, 0], [B.WeapR]: [1.3, 0, 0], [B.ArmL]: [-0.6, -0.5, 0], [B.ForeL]: [-1.1, 0, 0], [B.Hips]: [0, -0.5, 0], [B.LegR]: [-0.6, 0, 0], [B.ShinR]: [0.7, 0, 0], [B.LegL]: [0.45, 0, 0], [B.ShinL]: [0.3, 0, 0] }, { [B.Hips]: [0, -0.11, 0.1] }),
  k(1, { [B.Spine]: [0, -0.2, 0], [B.ArmR]: [-0.5, -0.6, 0], [B.ForeR]: [-0.8, 0, 0], [B.WeapR]: [0.4, 0, 0], [B.ArmL]: [-0.2, 0, 0], [B.ForeL]: [-0.6, 0, 0], [B.Hips]: [0, -0.1, 0], [B.LegL]: Z, [B.ShinL]: Z, [B.LegR]: Z, [B.ShinR]: Z }, { [B.Hips]: Z }),
];
const overhead: Key[] = [
  k(0, { [B.Spine]: [-0.05, 0, 0], [B.ArmR]: [-1.2, 0, 0], [B.ForeR]: [-1.0, 0, 0], [B.WeapR]: [0.2, 0, 0], [B.ArmL]: [-1.2, 0, 0], [B.ForeL]: [-1.0, 0, 0] }, { [B.Hips]: [0, 0, 0] }),
  k(0.27, { [B.Spine]: [-0.38, 0, 0], [B.Head]: [0.2, 0, 0], [B.ArmR]: [-2.95, 0, -0.15], [B.ForeR]: [-0.75, 0, 0], [B.WeapR]: [-0.5, 0, 0], [B.ArmL]: [-2.85, 0, 0.15], [B.ForeL]: [-0.9, 0, 0], [B.LegL]: [-0.3, 0, 0], [B.ShinL]: [0.2, 0, 0], [B.LegR]: [0.25, 0, 0], [B.ShinR]: [0.3, 0, 0] }, { [B.Hips]: [0, 0.07, -0.06] }),
  k(STRIKE, { [B.Spine]: [0.62, 0, 0], [B.Head]: [-0.35, 0, 0], [B.ArmR]: [-0.75, 0, 0.1], [B.ForeR]: [-0.15, 0, 0], [B.WeapR]: [1.25, 0, 0], [B.ArmL]: [-0.8, 0, -0.1], [B.ForeL]: [-0.4, 0, 0], [B.LegL]: [-0.95, 0, 0], [B.ShinL]: [1.0, 0, 0], [B.LegR]: [0.55, 0, 0], [B.ShinR]: [0.5, 0, 0] }, { [B.Hips]: [0, -0.24, 0.14] }),
  k(0.6, { [B.Spine]: [0.66, 0, 0], [B.Head]: [-0.3, 0, 0], [B.ArmR]: [-0.6, 0, 0.1], [B.ForeR]: [-0.1, 0, 0], [B.WeapR]: [1.3, 0, 0], [B.ArmL]: [-0.7, 0, -0.1], [B.ForeL]: [-0.4, 0, 0], [B.LegL]: [-0.95, 0, 0], [B.ShinL]: [1.0, 0, 0], [B.LegR]: [0.55, 0, 0], [B.ShinR]: [0.5, 0, 0] }, { [B.Hips]: [0, -0.26, 0.14] }),
  k(1, { [B.Spine]: [0.1, 0, 0], [B.Head]: Z, [B.ArmR]: [-0.5, 0, 0], [B.ForeR]: [-0.8, 0, 0], [B.WeapR]: [0.4, 0, 0], [B.ArmL]: [-0.3, 0, 0], [B.ForeL]: [-0.6, 0, 0], [B.LegL]: Z, [B.ShinL]: Z, [B.LegR]: Z, [B.ShinR]: Z }, { [B.Hips]: Z }),
];
const thrust: Key[] = [
  k(0, { [B.Spine]: [0, -0.3, 0], [B.ArmR]: [-0.2, 0, 0], [B.ForeR]: [-1.4, 0, 0], [B.WeapR]: [1.3, 0, 0], [B.ArmL]: [-0.9, 0, 0], [B.ForeL]: [-0.6, 0, 0] }, { [B.Hips]: Z }),
  k(0.27, { [B.Spine]: [-0.1, -0.75, 0], [B.ArmR]: [0.75, 0, -0.2], [B.ForeR]: [-1.9, 0, 0], [B.WeapR]: [1.2, 0, 0], [B.ArmL]: [-1.3, -0.3, 0], [B.ForeL]: [-0.2, 0, 0], [B.LegL]: [-0.2, 0, 0], [B.ShinL]: [0.4, 0, 0], [B.LegR]: [0.3, 0, 0], [B.ShinR]: [0.5, 0, 0] }, { [B.Hips]: [0, -0.1, -0.1] }),
  k(STRIKE, { [B.Spine]: [0.4, 0.5, 0], [B.ArmR]: [-1.55, 0.25, 0], [B.ForeR]: [0, 0, 0], [B.WeapR]: [1.57, 0, 0], [B.ArmL]: [0.5, 0, 0.4], [B.ForeL]: [-0.5, 0, 0], [B.LegL]: [-1.05, 0, 0], [B.ShinL]: [1.0, 0, 0], [B.LegR]: [0.7, 0, 0], [B.ShinR]: [0.2, 0, 0] }, { [B.Hips]: [0, -0.2, 0.26] }),
  k(0.62, { [B.Spine]: [0.4, 0.5, 0], [B.ArmR]: [-1.5, 0.25, 0], [B.ForeR]: [0, 0, 0], [B.WeapR]: [1.57, 0, 0], [B.ArmL]: [0.5, 0, 0.4], [B.ForeL]: [-0.5, 0, 0], [B.LegL]: [-1.0, 0, 0], [B.ShinL]: [1.0, 0, 0], [B.LegR]: [0.7, 0, 0], [B.ShinR]: [0.2, 0, 0] }, { [B.Hips]: [0, -0.2, 0.24] }),
  k(1, { [B.Spine]: Z, [B.ArmR]: [-0.5, 0, 0], [B.ForeR]: [-0.8, 0, 0], [B.WeapR]: [0.4, 0, 0], [B.ArmL]: [-0.2, 0, 0], [B.ForeL]: [-0.6, 0, 0], [B.LegL]: Z, [B.ShinL]: Z, [B.LegR]: Z, [B.ShinR]: Z }, { [B.Hips]: Z }),
];
const spin: Key[] = [
  k(0, { [B.Hips]: [0, 0, 0], [B.Spine]: [0.1, -0.5, 0], [B.ArmR]: [-1.4, -1.2, 0], [B.ForeR]: [-0.2, 0, 0], [B.WeapR]: [1.5, 0, 0], [B.ArmL]: [-1.2, 1.3, 0], [B.ForeL]: [-0.2, 0, 0], [B.LegL]: [-0.3, 0, 0.2], [B.ShinL]: [0.5, 0, 0], [B.LegR]: [0.1, 0, -0.2], [B.ShinR]: [0.4, 0, 0] }, { [B.Hips]: [0, -0.12, 0] }),
  k(0.2, { [B.Hips]: [0, -0.9, 0], [B.Spine]: [0.1, -0.6, 0] }, { [B.Hips]: [0, -0.16, 0] }),
  k(0.75, { [B.Hips]: [0, 6.6, 0], [B.Spine]: [0.15, 0.4, 0], [B.ArmR]: [-1.45, -0.9, 0], [B.ForeR]: [-0.1, 0, 0], [B.WeapR]: [1.5, 0, 0], [B.ArmL]: [-1.2, 1.3, 0], [B.ForeL]: [-0.2, 0, 0] }, { [B.Hips]: [0, -0.1, 0] }),
  k(1, { [B.Hips]: [0, 6.2832, 0], [B.Spine]: Z, [B.ArmR]: [-0.5, 0, 0], [B.ForeR]: [-0.8, 0, 0], [B.WeapR]: [0.4, 0, 0], [B.ArmL]: [-0.2, 0, 0], [B.ForeL]: [-0.6, 0, 0], [B.LegL]: Z, [B.ShinL]: Z, [B.LegR]: Z, [B.ShinR]: Z }, { [B.Hips]: Z }),
];
const cross: Key[] = [
  k(0, { [B.ArmR]: [-1.0, -0.6, 0], [B.ForeR]: [-0.8, 0, 0], [B.WeapR]: [1.0, 0, 0], [B.ArmL]: [-1.0, 0.6, 0], [B.ForeL]: [-0.8, 0, 0], [B.WeapL]: [1.0, 0, 0] }, { [B.Hips]: Z }),
  k(0.27, { [B.Spine]: [-0.2, 0, 0], [B.ArmR]: [-1.4, -1.5, 0], [B.ForeR]: [-0.5, 0, 0], [B.WeapR]: [1.3, 0, 0], [B.ArmL]: [-1.4, 1.5, 0], [B.ForeL]: [-0.5, 0, 0], [B.WeapL]: [1.3, 0, 0], [B.LegL]: [-0.3, 0, 0], [B.ShinL]: [0.5, 0, 0], [B.LegR]: [0.3, 0, 0], [B.ShinR]: [0.4, 0, 0] }, { [B.Hips]: [0, -0.1, -0.05] }),
  k(STRIKE, { [B.Spine]: [0.4, 0, 0], [B.ArmR]: [-1.4, 0.75, 0], [B.ForeR]: [-0.2, 0, 0], [B.WeapR]: [1.4, 0, 0], [B.ArmL]: [-1.4, -0.75, 0], [B.ForeL]: [-0.2, 0, 0], [B.WeapL]: [1.4, 0, 0], [B.LegL]: [-0.9, 0, 0], [B.ShinL]: [0.9, 0, 0], [B.LegR]: [0.6, 0, 0], [B.ShinR]: [0.3, 0, 0] }, { [B.Hips]: [0, -0.18, 0.18] }),
  k(0.6, { [B.Spine]: [0.42, 0, 0], [B.ArmR]: [-1.2, 1.0, 0], [B.ArmL]: [-1.2, -1.0, 0] }, { [B.Hips]: [0, -0.18, 0.18] }),
  k(1, { [B.Spine]: Z, [B.ArmR]: [-0.5, 0, 0], [B.ForeR]: [-0.8, 0, 0], [B.WeapR]: [0.4, 0, 0], [B.ArmL]: [-0.5, 0, 0], [B.ForeL]: [-0.8, 0, 0], [B.WeapL]: [0.4, 0, 0], [B.LegL]: Z, [B.ShinL]: Z, [B.LegR]: Z, [B.ShinR]: Z }, { [B.Hips]: Z }),
];
const roll: Key[] = [
  k(0, { [B.Hips]: [0, 0, 0], [B.Spine]: [0.5, 0, 0], [B.Head]: [0.5, 0, 0], [B.LegL]: [-1.2, 0, 0], [B.ShinL]: [1.7, 0, 0], [B.LegR]: [-1.0, 0, 0], [B.ShinR]: [1.6, 0, 0], [B.ArmL]: [-1.2, -0.5, 0], [B.ForeL]: [-1.7, 0, 0], [B.ArmR]: [-1.2, 0.5, 0], [B.ForeR]: [-1.7, 0, 0] }, { [B.Hips]: [0, -0.2, 0] }),
  k(0.75, { [B.Hips]: [6.0, 0, 0], [B.Spine]: [0.9, 0, 0], [B.Head]: [0.6, 0, 0], [B.LegL]: [-1.8, 0, 0], [B.ShinL]: [2.1, 0, 0], [B.LegR]: [-1.8, 0, 0], [B.ShinR]: [2.1, 0, 0] }, { [B.Hips]: [0, -0.32, 0] }),
  k(1, { [B.Hips]: [6.2832, 0, 0], [B.Spine]: [0.3, 0, 0], [B.Head]: Z, [B.LegL]: [-0.8, 0, 0], [B.ShinL]: [1.2, 0, 0], [B.LegR]: [0.1, 0, 0], [B.ShinR]: [0.9, 0, 0], [B.ArmL]: [0.2, 0, 0.3], [B.ForeL]: [-0.5, 0, 0], [B.ArmR]: [0.2, 0, -0.3], [B.ForeR]: [-0.5, 0, 0] }, { [B.Hips]: [0, -0.2, 0] }),
];
const hurt: Key[] = [
  k(0, { [B.Spine]: [-0.5, 0.2, 0], [B.Head]: [-0.4, 0, 0.2], [B.ArmL]: [-0.4, 0, 1.0], [B.ArmR]: [-0.4, 0, -1.0], [B.LegL]: [0.3, 0, 0], [B.ShinL]: [0.4, 0, 0] }, { [B.Hips]: [0, -0.08, -0.08] }),
  k(1, { [B.Spine]: Z, [B.Head]: Z, [B.ArmL]: Z, [B.ArmR]: Z, [B.LegL]: Z, [B.ShinL]: Z }, { [B.Hips]: Z }),
];
const die: Key[] = [
  k(0, { [B.Hips]: [0, 0, 0], [B.Spine]: [-0.4, 0, 0], [B.Head]: [-0.4, 0, 0], [B.ArmL]: [-0.6, 0, 1.2], [B.ArmR]: [-0.6, 0, -1.2] }, { [B.Hips]: [0, 0.1, 0] }),
  k(0.45, { [B.Hips]: [-1.2, 0, 0], [B.Spine]: [-0.3, 0, 0], [B.LegL]: [-0.6, 0, 0.2], [B.LegR]: [-0.2, 0, -0.2], [B.ShinL]: [0.5, 0, 0] }, { [B.Hips]: [0, -0.3, -0.2] }),
  k(0.7, { [B.Hips]: [-1.57, 0, 0], [B.Spine]: [0.1, 0, 0], [B.Head]: [0.1, 0.5, 0], [B.ArmL]: [0, 0, 1.4], [B.ArmR]: [0, 0, -1.2], [B.LegL]: [-0.1, 0, 0.25], [B.LegR]: [0, 0, -0.2], [B.ShinL]: [0.1, 0, 0] }, { [B.Hips]: [0, -0.5, -0.3] }),
  k(1, { [B.Hips]: [-1.57, 0, 0] }, { [B.Hips]: [0, -0.5, -0.3] }),
];
const cheer: Key[] = [
  k(0, { [B.ArmL]: [-0.5, 0, 0.3], [B.ArmR]: [-0.5, 0, -0.3], [B.Spine]: [0.15, 0, 0], [B.LegL]: [-0.4, 0, 0], [B.ShinL]: [0.8, 0, 0], [B.LegR]: [-0.4, 0, 0], [B.ShinR]: [0.8, 0, 0] }, { [B.Hips]: [0, -0.14, 0] }),
  k(0.3, { [B.ArmL]: [-2.9, 0, 0.35], [B.ForeL]: [-0.1, 0, 0], [B.ArmR]: [-2.9, 0, -0.35], [B.ForeR]: [-0.1, 0, 0], [B.WeapR]: [0.2, 0, 0], [B.Spine]: [-0.2, 0, 0], [B.Head]: [-0.3, 0, 0], [B.LegL]: [0.1, 0, 0.1], [B.ShinL]: [0.2, 0, 0], [B.LegR]: [0.1, 0, -0.1], [B.ShinR]: [0.2, 0, 0] }, { [B.Hips]: [0, 0.28, 0] }),
  k(0.6, { [B.ArmL]: [-2.8, 0, 0.5], [B.ArmR]: [-2.8, 0, -0.5], [B.Spine]: [-0.1, 0, 0], [B.LegL]: [-0.3, 0, 0], [B.ShinL]: [0.6, 0, 0], [B.LegR]: [-0.3, 0, 0], [B.ShinR]: [0.6, 0, 0] }, { [B.Hips]: [0, -0.1, 0] }),
  k(1, { [B.ArmL]: Z, [B.ForeL]: Z, [B.ArmR]: Z, [B.ForeR]: Z, [B.WeapR]: Z, [B.Spine]: Z, [B.Head]: Z, [B.LegL]: Z, [B.ShinL]: Z, [B.LegR]: Z, [B.ShinR]: Z }, { [B.Hips]: Z }),
];
/** Reach the staff out to a brazier. */
const kindle: Key[] = [
  k(0, { [B.ArmR]: [-0.6, 0, 0], [B.ForeR]: [-0.8, 0, 0], [B.WeapR]: [0.5, 0, 0], [B.Spine]: [0, -0.2, 0] }),
  k(0.35, { [B.ArmR]: [-1.75, 0.15, 0], [B.ForeR]: [-0.1, 0, 0], [B.WeapR]: [1.15, 0, 0], [B.Spine]: [0.2, 0.25, 0], [B.ArmL]: [0.3, 0, 0.5], [B.LegL]: [-0.5, 0, 0], [B.ShinL]: [0.5, 0, 0], [B.LegR]: [0.3, 0, 0] }, { [B.Hips]: [0, -0.06, 0.08] }),
  k(0.75, { [B.ArmR]: [-1.85, 0.15, 0], [B.ForeR]: [-0.05, 0, 0], [B.WeapR]: [1.1, 0, 0], [B.Spine]: [0.22, 0.25, 0], [B.ArmL]: [0.3, 0, 0.5], [B.LegL]: [-0.5, 0, 0], [B.ShinL]: [0.5, 0, 0], [B.LegR]: [0.3, 0, 0] }, { [B.Hips]: [0, -0.06, 0.08] }),
  k(1, { [B.ArmR]: [-0.5, 0, 0], [B.ForeR]: [-0.8, 0, 0], [B.WeapR]: [0.4, 0, 0], [B.Spine]: Z, [B.ArmL]: Z, [B.LegL]: Z, [B.ShinL]: Z, [B.LegR]: Z }, { [B.Hips]: Z }),
];
/** Shoulder charge (the greatsword's skill): hold while t runs. */
const charge: Key[] = [
  k(0, { [B.Spine]: [0.5, 0.7, 0], [B.Head]: [-0.3, -0.5, 0], [B.ArmR]: [-0.4, 0.6, 0], [B.ForeR]: [-1.6, 0, 0], [B.WeapR]: [0.2, 0, 0], [B.ArmL]: [-0.9, -0.6, 0], [B.ForeL]: [-1.4, 0, 0] }, { [B.Hips]: [0, -0.12, 0] }),
  k(0.7, { [B.Spine]: [0.55, 0.7, 0], [B.Head]: [-0.3, -0.5, 0], [B.ArmR]: [-0.4, 0.6, 0], [B.ForeR]: [-1.6, 0, 0], [B.WeapR]: [0.2, 0, 0] }, { [B.Hips]: [0, -0.12, 0] }),
  k(0.82, { [B.Spine]: [0.3, -0.7, 0], [B.Head]: Z, [B.ArmR]: [-1.4, -1.2, 0], [B.ForeR]: [-0.1, 0, 0], [B.WeapR]: [1.4, 0, 0] }, { [B.Hips]: [0, -0.1, 0.1] }),
  k(1, { [B.Spine]: Z, [B.ArmR]: [-0.5, 0, 0], [B.ForeR]: [-0.8, 0, 0], [B.WeapR]: [0.4, 0, 0], [B.ArmL]: Z, [B.ForeL]: [-0.4, 0, 0] }, { [B.Hips]: Z }),
];

export const CLIPS: Record<string, Clip> = {
  sweepRL: clip(sweepRL), sweepLR: clip(sweepLR), overhead: clip(overhead), thrust: clip(thrust), spin: clip(spin), cross: clip(cross),
  sweepRL_m: clip(mirror(sweepRL)), roll: clip(roll), hurt: clip(hurt), die: clip(die), cheer: clip(cheer), kindle: clip(kindle), charge: clip(charge),
};

/** Which clip each melee move uses. */
export const MOVES: Record<string, { light: string[]; heavy: string; skill: string }> = {
  staff: { light: ['sweepRL', 'sweepLR', 'spin', 'thrust'], heavy: 'overhead', skill: 'spin' },
  axe: { light: ['sweepRL', 'sweepLR', 'overhead'], heavy: 'sweepRL', skill: 'overhead' },
  greatsword: { light: ['sweepRL', 'sweepLR', 'overhead'], heavy: 'overhead', skill: 'charge' },
  dual: { light: ['sweepRL', 'sweepRL_m', 'sweepLR', 'cross'], heavy: 'cross', skill: 'spin' },
};

// ---------------------------------------------------------------- posing
export interface HumanAnim {
  /** planar speed m/s and the stride phase the caller advances */
  speed: number; phase: number;
  /** 0 on the ground → 1 in the air */
  air: number; vy: number;
  /** 0 → 1 afloat and swimming */
  swim?: number;
  time: number;
  /** current clip name ('' for none) and progress 0..1 */
  action: string; actionT: number;
  /** held poses */
  mode: 'none' | 'glide' | 'ride' | 'aim' | 'sit' | 'talk' | 'hammer' | 'sweep' | 'carry';
  /** the cape and scarf's own spring: where the cloth is, how fast it swings, and when it was last moved */
  capeX?: number; capeV?: number; capeAt?: number;
  /** saying something just now, whatever the body is doing (a seated speaker's mouth works too) */
  speaking?: boolean;
  /** glad of something just now, 0..1: a smile, lifted brows and a tilt of the head */
  glad?: number;
  /** Blend into sharing the shrine leaf, held in the left hand. */
  shelter?: number;
  /** weapon in hand changes how the arms rest */
  armed: 'none' | 'one' | 'two' | 'dual' | 'bow';
  /** side lean while turning, -1..1 */
  lean: number;
  /** look up/down for aiming */
  pitch: number;
  /** seconds since landing (for the squash) */
  landed: number;
  /** a personal offset so a crowd does not move in step */
  seed: number;
}
export const newAnim = (seed = 0): HumanAnim => ({ speed: 0, phase: 0, air: 0, vy: 0, time: seed * 7.3, action: '', actionT: 0, mode: 'none', armed: 'none', lean: 0, pitch: 0, landed: 9, seed });

/** Write the pose for this frame. Returns how quickly the body should follow it. */
export function poseHuman(rig: Rig, a: HumanAnim): number {
  rig.clear();
  const t = a.time, sp = a.speed;
  const run = Math.min(1, sp / 6.5), moving = Math.min(1, sp / 1.2);
  const ph = a.phase, s = Math.sin(ph), c = Math.cos(ph);
  const breath = Math.sin(t * 1.7 + a.seed);
  let rate = 16;

  // ---- legs and body: idle ↔ walk ↔ run
  const A = (0.42 + run * 0.62) * moving;
  rig.r(B.LegL, -s * A - run * 0.12); rig.r(B.LegR, s * A - run * 0.12);
  rig.r(B.ShinL, (Math.max(0, c) * (0.6 + run * 1.05) + 0.08) * moving); rig.r(B.ShinR, (Math.max(0, -c) * (0.6 + run * 1.05) + 0.08) * moving);
  rig.p(B.Hips, 0, (Math.cos(ph * 2) * 0.028 - 0.02) * moving * (0.6 + run), 0);
  rig.r(B.Hips, 0, s * 0.1 * moving, s * 0.035 * moving + a.lean * -0.16);
  rig.r(B.Spine, 0.035 + run * 0.2 + breath * 0.012, -s * 0.2 * moving, a.lean * -0.1);
  rig.r(B.Head, -run * 0.13 + breath * 0.01 + a.pitch * 0.4, s * 0.08 * moving + Math.sin(t * 0.43 + a.seed) * 0.18 * (1 - moving), 0);
  // arms
  const armA = (0.36 + run * 0.6) * moving;
  const carryR = a.armed !== 'none' ? 1 : 0, carryL = a.armed === 'two' || a.armed === 'dual' ? 1 : 0;
  rig.r(B.ArmL, s * armA * (1 - carryL * 0.6) - carryL * 0.35, 0, 0.13 + breath * 0.012);
  rig.r(B.ArmR, -s * armA * (1 - carryR * 0.6) - carryR * 0.38, 0, -0.13 - breath * 0.012);
  rig.r(B.ForeL, -(0.16 + run * 0.95 + carryL * 0.7) - Math.max(0, s) * 0.3 * moving);
  rig.r(B.ForeR, -(0.16 + run * 0.95 + carryR * 0.75) - Math.max(0, -s) * 0.3 * moving);
  rig.r(B.WeapR, -0.55 * carryR + s * 0.08 * moving, 0, 0);
  // Settle on the right leg with the loose hand at the strap. Action and locomotion recover the full rig.
  if (!a.action && a.mode === 'none') {
    const rest = (1 - moving) * (1 - a.air) * (1 - (a.swim ?? 0));
    if (rig.root.userData.lamplighter) {
      rig.p(B.Hips, -0.027 * rest, -0.009 * rest, 0);
      rig.r(B.LegL, -0.15 * rest, 0.20 * rest, 0.12 * rest);
      rig.r(B.ShinL, 0.22 * rest);
      rig.r(B.LegR, 0.055 * rest, -0.12 * rest, -0.06 * rest);
      rig.r(B.Spine, 0, 0.055 * rest, -0.045 * rest);
      rig.r(B.Head, 0, -0.07 * rest, 0.065 * rest);
    }
    rig.r(B.Hips, 0, -0.045 * rest, 0.035 * rest);
    rig.r(B.Spine, 0, 0.07 * rest, -0.035 * rest);
    rig.r(B.LegL, -0.09 * rest, -0.09 * rest); rig.r(B.ShinL, 0.105 * rest);
    rig.r(B.ArmL, -0.14 * rest * (1 - carryL), 0.10 * rest * (1 - carryL), 0.046 * rest * (1 - carryL));
    rig.r(B.ForeL, -0.28 * rest * (1 - carryL)); rig.r(B.ArmR, 0.09 * rest * (1 - carryR));
  }
  if (a.armed === 'two') { rig.r(B.ArmL, -0.25, -0.55, 0); rig.r(B.ArmR, 0, 0.2, 0); }
  if (a.armed === 'dual') rig.r(B.WeapL, -0.55, 0, 0);
  if (a.armed === 'bow' && a.mode === 'none') {
    rig.set(B.ArmL, -0.34 + s * moving * 0.14, -0.04, 0.21, 1);
    rig.set(B.ForeL, -0.75 + breath * 0.035, 0, -0.07, 1);
    rig.set(B.WeapL, 0.63, 0.05, -0.04, 1);
  }
  // cloak and hood tip trail behind
  // Cloth is late. The scarf's tails and the cape hang off a spring: they lag as a run starts, and when the stride
  // stops they swing on past the body and back twice before they settle.
  const capeWant = 0.12 + run * 0.75 + Math.sin(t * 5.2 + a.seed) * (0.05 + run * 0.12) + a.air * 0.5 * Math.sign(-a.vy || 1);
  const cdt = Math.min(0.05, Math.max(0, t - (a.capeAt ?? t)));
  a.capeAt = t;
  let cx = a.capeX ?? capeWant, cv = a.capeV ?? 0;
  cv += ((capeWant - cx) * 58 - cv * 4.6) * cdt; cx += cv * cdt;
  if (!(Math.abs(cx) < 3)) { cx = capeWant; cv = 0; }
  a.capeX = cx; a.capeV = cv;
  rig.r(B.Cape, cx, 0, a.lean * 0.3 + cv * 0.03);
  // the hood's curl (and any hat's point) is cloth, and the liveliest thing on the hero's back: it streams back at
  // a run and bobs with each stride, swings out wide through a turn, lifts in a fall, flops forward on landing,
  // and at rest it only breathes
  const flop = a.landed < 0.8 ? Math.exp(-a.landed * 7) * Math.sin(a.landed * 16) * 0.5 : 0;
  rig.r(B.Hat,
    -run * 0.55 + Math.sin(ph * 2) * 0.14 * run + Math.sin(t * 4.1) * 0.06 * (0.3 + run) + Math.sin(t * 1.3 + a.seed) * 0.05 - a.air * a.vy * 0.075 + flop,
    a.lean * 0.25,
    a.lean * 0.6 + Math.sin(ph) * 0.07 * run);

  // ---- in the air
  if (a.air > 0.01) {
    const w = a.air, up = Math.max(0, Math.min(1, a.vy / 6)), down = Math.max(0, Math.min(1, -a.vy / 9));
    rig.set(B.LegL, -0.85 * up - 0.15 * down, 0, 0.08, w); rig.set(B.ShinL, 1.25 * up + 0.35 * down, 0, 0, w);
    rig.set(B.LegR, 0.25 * up - 0.45 * down, 0, -0.08, w); rig.set(B.ShinR, 0.6 * up + 0.7 * down, 0, 0, w);
    rig.set(B.ArmL, -0.5 * up + 0.2 * down, 0, 0.5 + down * 0.95, w * (1 - carryL * 0.5)); rig.set(B.ArmR, -0.5 * up + 0.2 * down, 0, -0.5 - down * 0.95, w * (1 - carryR * 0.6));
    rig.set(B.Spine, 0.12 * up - 0.12 * down, 0, 0, w);
    rate = 14;
  }
  // ---- swimming: treading water upright, laid out along the surface and pulling when you move
  const swim = a.swim ?? 0;
  if (swim > 0.01) {
    const w = swim, go = Math.min(1, sp / 2.2), k = t * (3.2 + go * 3.4), st = Math.sin(k), u = Math.sin(k * 0.5) * 0.5 + 0.5, mix = (p: number, q: number): number => p + (q - p) * go;
    rig.set(B.Hips, mix(0.12, 0.95) + st * 0.03, 0, a.lean * -0.25, w);
    rig.set(B.Spine, mix(0.06, 0.18), 0, a.lean * -0.12, w);
    rig.set(B.Head, mix(-0.12, -0.85) + breath * 0.02, 0, 0, w);
    rig.set(B.LegL, mix(0.1, 0.12) + st * mix(0.3, 0.5), 0, 0.1, w); rig.set(B.ShinL, 0.5 - st * 0.35, 0, 0, w);
    rig.set(B.LegR, mix(0.1, 0.12) - st * mix(0.3, 0.5), 0, -0.1, w); rig.set(B.ShinR, 0.5 + st * 0.35, 0, 0, w);
    // arms: sculling out at the sides, or a breaststroke: reach forward together, sweep out and back
    const ax = mix(-0.95 + st * 0.12, -2.55 + u * 1.45), az = mix(0.95 + Math.cos(k) * 0.22, 0.14 + u * 1.05), fx = mix(-0.55, -0.15 - (1 - u) * 0.55);
    rig.set(B.ArmL, ax, 0, az, w); rig.set(B.ArmR, ax, 0, -az, w);
    rig.set(B.ForeL, fx, 0, 0, w); rig.set(B.ForeR, fx, 0, 0, w);
    rig.set(B.Cape, mix(0.9, 1.25) + Math.sin(t * 2.1) * 0.08, 0, 0, w);
    rate = 12;
  }
  // landing squash
  if (a.landed < 0.3) {
    const u = 1 - a.landed / 0.3, q = u * u;
    rig.p(B.Hips, 0, -0.16 * q, 0);
    rig.r(B.LegL, -0.45 * q); rig.r(B.ShinL, 0.9 * q); rig.r(B.LegR, -0.45 * q); rig.r(B.ShinR, 0.9 * q); rig.r(B.Spine, 0.25 * q);
  }

  // ---- held poses
  switch (a.mode) {
    case 'glide': {
      const sw = Math.sin(t * 2.3) * 0.12;
      rig.set(B.ArmL, -2.95, 0, -0.2, 1); rig.set(B.ArmR, -2.95, 0, 0.2, 1); rig.set(B.ForeL, -0.12, 0, 0, 1); rig.set(B.ForeR, -0.12, 0, 0, 1);
      rig.set(B.Spine, 0.1 + run * 0.12, 0, a.lean * -0.25, 1); rig.set(B.Hips, 0.12 + run * 0.2, 0, a.lean * -0.35, 1);
      rig.set(B.LegL, 0.25 + sw, 0, 0.1, 1); rig.set(B.ShinL, 0.5 - sw, 0, 0, 1); rig.set(B.LegR, 0.05 - sw, 0, -0.1, 1); rig.set(B.ShinR, 0.75 + sw, 0, 0, 1);
      rig.set(B.Head, -0.25, 0, 0, 1); rig.set(B.WeapR, 0, 0, 0, 1);
      break;
    }
    case 'ride': {
      const bob = Math.sin(ph * 2) * 0.05 * moving;
      rig.set(B.LegL, -1.25, 0, 0.62, 1); rig.set(B.ShinL, 1.15, 0, 0, 1); rig.set(B.LegR, -1.25, 0, -0.62, 1); rig.set(B.ShinR, 1.15, 0, 0, 1);
      // a rider banks into a turn from the seat up: hips, then the whole back, the head held level against it,
      // the inside hand dropped and the outside one lifted
      rig.set(B.Spine, 0.2 + run * 0.25 + bob, a.lean * 0.18, a.lean * -0.46, 1); rig.set(B.Head, -0.2 - run * 0.2, 0, a.lean * 0.3, 1);
      rig.set(B.ArmL, -0.95 - a.lean * 0.3, -0.25, 0.1, 1); rig.set(B.ForeL, -0.55, 0, 0, 1);
      if (!a.action) { rig.set(B.ArmR, -0.95 + a.lean * 0.3, 0.25, -0.1, 1); rig.set(B.ForeR, -0.55, 0, 0, 1); }
      rig.set(B.Hips, 0, 0, a.lean * -0.2, 1); rig.p(B.Hips, a.lean * -0.05, bob * 0.6, 0);
      break;
    }
    case 'aim':
      rig.set(B.ArmL, -1.45 - a.pitch, -0.2, 0, 1); rig.set(B.ForeL, -0.1, 0, 0, 1); rig.set(B.ArmR, -1.3 - a.pitch, 0.5, 0, 1); rig.set(B.ForeR, -1.3, 0, 0, 1);
      if (a.armed === 'bow') {
        // Lift at the elbow before rolling the wrist into the firing pose.
        // Turning the long limb upright too early sweeps its tip through the ground.
        const raised = Math.min(1, Math.max(0, (-rig.bones[B.ArmL].rotation.x - 1.30 - a.pitch) / 0.12));
        rig.set(B.WeapL, 0.63 - (0.63 + BOW_CARRY[0]) * raised,
          -BOW_CARRY[1] * raised, -BOW_CARRY[2] * raised, 1);
      }
      rig.set(B.Spine, 0.05, -0.5, 0, 1); rig.set(B.Head, a.pitch * 0.5, 0.5, 0, 1);
      break;
    case 'sit':
      rig.set(B.LegL, -1.5, 0, 0.12, 1); rig.set(B.ShinL, 1.5, 0, 0, 1); rig.set(B.LegR, -1.5, 0, -0.12, 1); rig.set(B.ShinR, 1.5, 0, 0, 1); rig.p(B.Hips, 0, -0.16, 0);
      break;
    case 'talk': {
      // A phrase rises from rest, holds, then releases before the next one. Vary its timing across the cast.
      const phrase = t * 0.54 + a.seed * 1.7;
      const beat = Math.sin(Math.PI * (phrase % 1)) ** 2;
      const hand = Math.floor(phrase) % 4;
      if (hand === 0) { // weigh an offer in the palm
        rig.r(B.ArmL, -0.65 * beat, -0.22 * beat, 0.35 * beat); rig.r(B.ForeL, -0.94 * beat);
      } else if (hand === 1) { // mark the road with a long, open arm
        rig.r(B.ArmR, -1.18 * beat, 0.55 * beat, -0.35 * beat); rig.r(B.ForeR, -0.22 * beat);
      } else if (hand === 2) { // tuck a hand to the scarf and lean in
        rig.r(B.ArmR, -0.65 * beat, -0.45 * beat); rig.r(B.ForeR, -1.52 * beat); rig.r(B.Spine, 0.11 * beat);
      } else { // open both hands for the punchline
        rig.r(B.ArmL, -0.43 * beat, 0, 0.58 * beat); rig.r(B.ArmR, -0.43 * beat, 0, -0.58 * beat);
        rig.r(B.ForeL, -0.87 * beat); rig.r(B.ForeR, -0.87 * beat);
      }
      rig.r(B.Head, Math.sin(t * 3.1) * 0.055, Math.sin(phrase * Math.PI) * 0.09, Math.sin(t * 1.9) * 0.06);
      break;
    }
    case 'hammer': {
      const h = (t * 1.3 + a.seed) % 1, down = h < 0.2 ? h / 0.2 : 1 - (h - 0.2) / 0.8;
      rig.set(B.ArmR, -2.4 + down * 1.6, 0, -0.1, 1); rig.set(B.ForeR, -0.9 + down * 0.6, 0, 0, 1); rig.r(B.Spine, down * 0.22);
      break;
    }
    case 'sweep': {
      const w = Math.sin(t * 2.2 + a.seed);
      rig.set(B.ArmR, -0.9, 0.4 + w * 0.4, 0, 1); rig.set(B.ForeR, -0.7, 0, 0, 1); rig.set(B.ArmL, -1.1, -0.3 + w * 0.4, 0, 1); rig.set(B.ForeL, -0.9, 0, 0, 1); rig.r(B.Spine, 0.2, w * 0.2, 0);
      break;
    }
    case 'carry':
      rig.set(B.ArmL, -1.0, -0.3, 0, 1); rig.set(B.ForeL, -1.0, 0, 0, 1); rig.set(B.ArmR, -1.0, 0.3, 0, 1); rig.set(B.ForeR, -1.0, 0, 0, 1);
      break;
  }

  if (a.shelter) {
    const w = a.shelter;
    rig.p(B.Hips, -0.042 * w, -0.018 * w, 0);
    rig.set(B.Hips, -0.035, -0.16, 0.055, w);
    rig.set(B.Spine, 0.085, 0.24, -0.095, w);
    rig.set(B.Head, 0.14 + breath * 0.025, 0.10, 0.105, w);
    rig.set(B.LegR, 0.045, -0.12, -0.08, w);
    rig.set(B.LegL, -0.32, 0.21, 0.19, w);
    rig.set(B.ShinL, 0.39, 0, 0, w);
    rig.set(B.ArmL, -0.72, 0.16, 0.26, w);
    rig.set(B.ForeL, -1.81, 0.04, -0.14, w);
    rig.set(B.ArmR, 0.16, -0.12, -0.13, w);
    rig.set(B.ForeR, -0.45, -0.10, 0.06, w);
  }

  // ---- one-shot clips over the top
  if (a.action) {
    const cl = CLIPS[a.action];
    if (cl) {
      const u = Math.min(1, Math.max(0, a.actionT));
      // ease in and out so the move blends with whatever the legs are doing
      const w = a.action === 'roll' || a.action === 'die' ? 1 : Math.min(1, u * 12) * Math.min(1, (1 - u) * 5 + (a.action === 'die' ? 1 : 0));
      play(rig, cl, u, w);
      rate = a.action === 'roll' ? 60 : a.action === 'die' ? 14 : 34;
    }
  }
  // the face is alive: a blink every few seconds, and in talk the mouth works in bursts and the brows lift with it
  const bl = (t * 0.27 + a.seed * 0.37) % 1;
  if (rig.root.userData.lamplighter) {
    const shut = THREE.MathUtils.smoothstep(bl, 0, 0.017) * (1 - THREE.MathUtils.smoothstep(bl, 0.027, 0.056));
    for (const eye of [B.EyeL, B.EyeR]) {
      rig.bones[eye].scale.y = 1 - 0.985 * shut;
      rig.p(eye, 0, -0.009 * shut, 0.003 * shut);
    }
    rig.p(B.Lids, 0, 0, shut * 0.040);
  } else rig.p(B.Lids, 0, 0, bl < 0.04 ? 0.08 : 0);
  if (a.mode === 'talk' || a.speaking) {
    const burst = Math.sin(t * 1.7 + a.seed * 3);
    // (someone speaking from a seat nods along and lifts a hand off their knee with each run of words)
    if (a.mode === 'sit') {
      const lift = Math.max(0, burst);
      rig.r(B.Head, Math.sin(t * 2.3 + a.seed) * 0.05 + lift * 0.04, 0, 0);
      rig.r(B.ArmR, -0.22 * lift, 0, 0); rig.r(B.ForeR, -0.55 * lift, 0, 0.12 * lift);
    }
    const syl = burst > -0.3 ? Math.max(0, Math.sin(t * 13 + a.seed) * 0.6 + Math.sin(t * 7.3) * 0.4) : 0;
    rig.r(B.Mouth, -1.2 * syl, 0, 0);
    rig.p(B.Brow, 0, 0.016 * Math.max(0, burst), 0);
  }
  // glad: the smile comes forward as the plain mouth goes back, the brows lift, and the head tips and rocks a little
  const glad = a.glad ?? 0;
  if (glad > 0.001) {
    rig.p(B.Smile, 0, 0, SMILE_SUNK * glad);
    rig.p(B.Mouth, 0, 0, -SMILE_SUNK * glad);
    rig.p(B.Brow, 0, 0.013 * glad, 0);
    rig.r(B.Head, -0.06 * glad, 0, 0.08 * glad * Math.sin(t * 2.4 + a.seed));
  }
  return rate;
}
