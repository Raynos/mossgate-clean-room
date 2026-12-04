// People: the hero and every villager share one little rig. Faces +z; the
// character's left is +x. Poses are written in code (see rig.ts).
import * as THREE from 'three';
import type { NpcId, WeaponId } from '../data/roster';
import { castShadow } from '../render/engine';
import { glow, outlineMaterial, toon } from '../render/toon';
import { Geo } from './geo';
import { clip, play, Rig, type BoneDef, type Clip, type Key, type V3 } from './rig';

export const enum B { Hips, Spine, Head, ArmL, ForeL, ArmR, ForeR, LegL, ShinL, LegR, ShinR, WeapR, WeapL, Cape, Hat, Lids, Mouth, Brow, Smile }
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
  // a little flame walking through the mist: the hood is the flame (it rises to a point and curls over
  // behind), the mantle and cloak are its glow, and the tunic under them is the dusk-teal of the Hollow
  skin: 0xf6c9a0, hair: 0x7a4a26, hairStyle: 'tuft', hat: 'hood', hatColor: 0xf2a93a, face: 0,
  top: 0x2a6f6c, trim: 0xfff0c4, sleeves: 0x337f78, legs: 0x4a3b34, boots: 0x8a4f2a, cape: 0xe8922c, capeLen: 0.56, capeW: 0.2, mantle: 0xf2a93a, scarf: 0xd8443a, scarfBig: true, lantern: true, satchel: 0x8a5a34,
};

export const NPC_LOOKS: Record<NpcId, HumanLook> = {
  wren: { size: 1.12, skin: 0xe9b98c, hair: 0xc9c2b4, hairStyle: 'bun', hat: 'wide', hatColor: 0x4a3b52, top: 0x6a4a7a, trim: 0xe9a23b, sleeves: 0x4a3b52, skirt: 0x4a3b52, scarf: 0xe9a23b, lantern: true, cape: 0x4a3b52 },
  teasel: { size: 0.92, bulk: 1.25, belly: 0.5, skin: 0xf3c4a2, hair: 0xe8e4dc, hairStyle: 'bun', hat: 'kerchief', hatColor: 0xd8566a, top: 0x6f93b8, trim: 0xf2ead8, sleeves: 0xf2ead8, skirt: 0x56789c, apron: 0xf2ead8, glasses: true },
  fennick: { size: 1.1, bulk: 1.1, skin: 0xd9a070, hair: 0x9a4a22, hairStyle: 'wild', hat: 'cap', hatColor: 0x7a5a34, top: 0x8a6a3a, trim: 0xd9c08a, sleeves: 0xcbb98f, legs: 0x4a4034, boots: 0x3d2c1e, beard: 0x9a4a22, scarf: 0xc9493a },
  ashby: { size: 1.05, bulk: 0.9, skin: 0xe2b592, hair: 0xdcdcdc, hairStyle: 'long', hat: 'none', top: 0x7b7f8c, trim: 0xc9c2b4, sleeves: 0x7b7f8c, skirt: 0x6a6e7c, beard: 0xe8e8e8, cape: 0x565a68 },
  marigold: { size: 1.0, skin: 0xc98d5e, hair: 0x2a1c14, hairStyle: 'bob', hat: 'wide', hatColor: 0xe2b23c, top: 0xd8344a, trim: 0xe2b23c, sleeves: 0x3f6fae, skirt: 0x3f6fae, scarf: 0x6fae3e, pack: 0x93704a },
  maeve: { size: 1.08, bulk: 1.3, skin: 0xd9a47c, hair: 0x2c2826, hairStyle: 'bob', hat: 'kerchief', hatColor: 0x3a3634, top: 0x5a4a44, trim: 0x2c2826, sleeves: 0xb07a5a, legs: 0x3a3634, boots: 0x2c2826, apron: 0x4a3423 },
  bryony: { size: 1.0, bulk: 1.05, skin: 0xf0c098, hair: 0xd98a2a, hairStyle: 'long', hat: 'none', top: 0x6f9a48, trim: 0xf2ead8, sleeves: 0xf2ead8, legs: 0x6a5234, boots: 0x4d3a2a, scarf: 0xd8566a },
  osier: { size: 0.98, bulk: 0.85, skin: 0xe6b88e, hair: 0x8a7a5a, hairStyle: 'wild', hat: 'wide', hatColor: 0xd9b775, top: 0xb08a4e, trim: 0x7a5a34, sleeves: 0xe8d6a8, legs: 0x6a6046, boots: 0x4d3a2a, apron: 0x7a8a4a },
  dunmow: { size: 1.1, bulk: 1.45, belly: 0.9, skin: 0xf0b890, hair: 0x6a4a2a, hairStyle: 'bald', hat: 'none', top: 0xf2ead8, trim: 0x8a3b2c, sleeves: 0xf2ead8, legs: 0x4a4034, boots: 0x3d2c1e, apron: 0x8a3b2c, beard: 0x6a4a2a, jaw: 1 },
  tuft: { size: 0.62, bulk: 1.3, belly: 0.7, skin: 0x9bd07a, hair: 0x4f9038, hairStyle: 'wild', hat: 'moss', hatColor: 0x4f9038, top: 0x6fae4e, trim: 0xbfe88a, sleeves: 0x6fae4e, legs: 0x4f8a3a, boots: 0x3f6f30, mossy: true },
  pip: { size: 0.86, skin: 0xf6c9a0, hair: 0xe2b23c, hairStyle: 'tuft', hat: 'pointy', hatColor: 0x4d8a4a, top: 0x4d8a4a, trim: 0xe2b23c, sleeves: 0xf2ead8, legs: 0x6a5234, boots: 0x4d3a2a },
  hobb: { size: 0.7, bulk: 1.3, belly: 0.6, skin: 0xb7a58a, hair: 0x6e6f68, hairStyle: 'wild', hat: 'pointy', hatColor: 0x8a3b2c, top: 0x6e6f68, trim: 0xb0ab98, sleeves: 0x8f8d80, legs: 0x5d6570, boots: 0x3c3f45, beard: 0xb0ab98 },
  sedge: { size: 1.14, bulk: 0.8, skin: 0xcfa27a, hair: 0x4a5a3a, hairStyle: 'long', hat: 'wide', hatColor: 0x8a8a4a, top: 0x5a6a44, trim: 0x8a8a4a, sleeves: 0x5a6a44, legs: 0x3f4a34, boots: 0x2f3a2a, cape: 0x4a5a3a },
  flint: { size: 1.12, bulk: 1.3, skin: 0xd09a70, hair: 0x8f8d80, hairStyle: 'bald', hat: 'cap', hatColor: 0x6e6f68, top: 0x8f6a4a, trim: 0x5d6570, sleeves: 0xd09a70, legs: 0x5d6570, boots: 0x3c3f45, beard: 0x8f8d80, apron: 0x5d4a3a },
  miller: { size: 1.04, bulk: 1.35, belly: 0.8, skin: 0xf3c4a2, hair: 0xf2ead8, hairStyle: 'bald', hat: 'cap', hatColor: 0xf2ead8, top: 0xe8dcc0, trim: 0xb99a66, sleeves: 0xe8dcc0, legs: 0x8a7a5a, boots: 0x5a4636, apron: 0xf2ead8 },
  rootwhistle: { size: 0.9, bulk: 0.95, skin: 0xb9a07a, hair: 0xe8e4dc, hairStyle: 'long', hat: 'pointy', hatColor: 0x6a4a7a, top: 0x7a5a8a, trim: 0xe2b23c, sleeves: 0x7a5a8a, skirt: 0x5a4a6a, beard: 0xe8e4dc },
  glim: { size: 0.84, skin: 0xc9b08a, hair: 0x3a2a4a, hairStyle: 'bob', hat: 'cap', hatColor: 0xe2b23c, top: 0x3f6fae, trim: 0xffc66e, sleeves: 0x2f4f7e, legs: 0x3a2a4a, boots: 0x2a1c2a, lantern: true },
  burdock: { size: 0.96, bulk: 1.4, belly: 0.6, skin: 0xa98f6a, hair: 0x5a4a2a, hairStyle: 'wild', hat: 'none', top: 0x6a5a3a, trim: 0x93704a, sleeves: 0x6a5a3a, legs: 0x4a4030, boots: 0x3a2c1e, beard: 0x5a4a2a },
  nettle: { size: 0.92, skin: 0xb9a888, hair: 0x4d8a4a, hairStyle: 'tuft', hat: 'kerchief', hatColor: 0x3f6f8a, top: 0x3f6f8a, trim: 0xd9c08a, sleeves: 0xd9c08a, legs: 0x4a5a5a, boots: 0x2f3a3a },
  morel: { size: 0.9, bulk: 1.1, skin: 0xc9b89a, hair: 0x8a6a8a, hairStyle: 'long', hat: 'wide', hatColor: 0xa8566a, top: 0x8a6a8a, trim: 0xbfe8e0, sleeves: 0xe8dce8, skirt: 0x6a4a6a, lantern: true },
};

/** A colour with each channel scaled on its own: a warmer or cooler version of the same paint. */
const tint = (hex: number, kr: number, kg: number, kb: number): number => {
  const f = (v: number, k: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return (f((hex >> 16) & 255, kr) << 16) | (f((hex >> 8) & 255, kg) << 8) | f(hex & 255, kb);
};
const shade = (hex: number, k: number): number => {
  const r = Math.min(255, ((hex >> 16) & 255) * k) | 0, g = Math.min(255, ((hex >> 8) & 255) * k) | 0, b = Math.min(255, (hex & 255) * k) | 0;
  return (r << 16) | (g << 8) | b;
};

export function buildHuman(look: HumanLook = HERO_LOOK): Rig {
  const g = new Geo();
  const L = look;
  const skin = L.skin ?? 0xf6c9a0, top = L.top ?? 0x2f7f7a, trim = L.trim ?? 0xf0d27a, sleeves = L.sleeves ?? top;
  const legs = L.legs ?? 0x5a4636, boots = L.boots ?? 0x6a4428, hair = L.hair ?? 0x6a4428;
  const bulk = L.bulk ?? 1, belly = L.belly ?? 0;
  const tw = 0.17 * bulk;
  // torso: tunic that flares over the hips
  g.lathe([[0.0, 0.66], [tw * 0.95 + belly * 0.05, 0.68], [tw + belly * 0.07, 0.8], [tw * 0.98, 0.94], [tw * 0.72, 1.03], [0.07, 1.07], [0.0, 1.07]], 8, [0, 0, 0, 0, 0, 0, 1, 1, 0.82 + belly * 0.25], { color: shade(top, 0.82), colorTop: top, bone: B.Spine });
  g.lathe([[tw * 1.22, 0.5], [tw * 1.08, 0.62], [tw * 0.97, 0.7]], 8, [0, 0, 0, 0, 0, 0, 1, 1, 0.84 + belly * 0.2], { color: shade(top, 0.74), colorTop: shade(top, 0.86), bone: B.Hips });
  g.cyl(tw * 1.0, tw * 1.02, 0.05, 8, [0, 0.685, 0, 0, 0, 0, 1, 1, 0.86 + belly * 0.22], { color: 0x4a3423, bone: B.Hips });
  g.box(0.06, 0.06, 0.03, [0, 0.71, tw * 0.86 + belly * 0.04], { color: 0xd0a444, bone: B.Hips });
  g.lathe([[tw * 1.24, 0.5], [tw * 1.25, 0.53]], 8, [0, 0, 0, 0, 0, 0, 1, 1, 0.84 + belly * 0.2], { color: trim, bone: B.Hips });
  if (L.apron !== undefined) g.box(tw * 1.5, 0.42, 0.03, [0, 0.72, tw * 0.84 + belly * 0.05 + 0.01, -0.05, 0, 0], { color: shade(L.apron, 0.85), colorTop: L.apron, bone: B.Hips });
  if (L.skirt !== undefined) g.lathe([[0.3 * bulk, 0.08], [0.26 * bulk, 0.3], [tw * 1.15, 0.66]], 9, [0, 0, 0], { color: shade(L.skirt, 0.75), colorTop: L.skirt, bone: B.Hips });
  // legs
  for (const s of [1, -1]) {
    const leg = s > 0 ? B.LegL : B.LegR, shin = s > 0 ? B.ShinL : B.ShinR;
    g.limb(s * 0.1, 0.62, 0, s * 0.105, 0.33, 0, 0.078, 0.066, 6, { color: legs, bone: leg });
    g.limb(s * 0.105, 0.35, 0, s * 0.105, 0.14, 0, 0.066, 0.07, 6, { color: shade(legs, 0.9), bone: shin });
    g.limb(s * 0.105, 0.2, 0, s * 0.105, 0.03, 0.0, 0.082, 0.085, 6, { color: boots, colorTop: shade(boots, 1.2), bone: shin });
    g.sphere(0.088, [s * 0.105, 0.065, 0.06, 0, 0, 0, 0.95, 0.72, 1.45], { color: boots, bone: shin }, 7, 5);
    g.cyl(0.088, 0.088, 0.035, 6, [s * 0.105, 0.2, 0], { color: trim, bone: shin });
  }
  // arms
  for (const s of [1, -1]) {
    const arm = s > 0 ? B.ArmL : B.ArmR, fore = s > 0 ? B.ForeL : B.ForeR;
    g.sphere(0.075, [s * 0.2, 0.99, 0], { color: sleeves, bone: arm }, 6, 5);
    g.limb(s * 0.2, 0.99, 0, s * 0.235, 0.77, 0, 0.066, 0.058, 6, { color: sleeves, bone: arm });
    g.limb(s * 0.235, 0.78, 0, s * 0.25, 0.6, 0.02, 0.056, 0.062, 6, { color: shade(sleeves, 0.92), bone: fore });
    g.cyl(0.066, 0.066, 0.035, 6, [s * 0.248, 0.6, 0.02], { color: trim, bone: fore });
    g.sphere(0.062, [s * 0.25, 0.545, 0.03, 0, 0, 0, 0.9, 1.05, 1], { color: L.mossy ? skin : shade(skin, 0.97), bone: fore }, 6, 5);
  }
  // head: big and round
  const hy = 1.275;
  g.sphere(0.232, [0, hy, 0.01, 0, 0, 0, 1, 0.94, 0.97], { color: shade(skin, 0.93), colorTop: skin, bone: B.Head }, 12, 9);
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
    g.sphere(eyeR, [s * eyeGap, hy - 0.005, 0.212, 0, s * 0.3, 0, 1, eyeH, 0.5], { color: 0x2a1c14, bone: B.Head }, 6, 5);
    g.ico(0.012, 0, [s * (eyeGap - 0.008), hy - 0.005 + eyeR * eyeH * 0.46, 0.236], { color: 0xffffff, bone: B.Head });
    if (blush) g.sphere(ruddy ? 0.05 : 0.04, [s * 0.148, hy - 0.075, 0.165, 0, s * 0.7, 0, 1, 0.7, 0.3], { color: ruddy ? 0xe07a66 : 0xf09a8a, bone: B.Head }, 6, 4);
    g.sphere(0.05, [s * 0.228, hy - 0.01, 0, 0, 0, 0, 0.45, 1, 0.8], { color: shade(skin, 0.9), bone: B.Head }, 5, 4);
    g.box(browW, browT, 0.02, [s * eyeGap, browY, 0.228, 0, 0, s * browTilt], { color: shade(hair, 0.8), bone: B.Brow });
    // a heavy upper lid that never quite lifts: a sleepy, kindly or doubtful look, by the brow over it
    if (hooded) g.sphere(eyeR * 1.04, [s * eyeGap, hy - 0.005 + eyeR * eyeH * 0.7, 0.214, 0.3, s * 0.3, 0, 1.0, eyeH * 0.36, 0.5], { color: skin, bone: B.Head }, 6, 4);
    // a lid with a lash line, at rest inside the head behind the eye: it comes forward over the eye for a blink
    g.sphere(eyeR * 1.11, [s * eyeGap, hy - 0.005, 0.166, 0, s * 0.3, 0, 1.08, eyeH * 0.97, 0.3], { color: shade(skin, 0.97), bone: B.Lids }, 6, 5);
    g.box(eyeR * 1.95, 0.013, 0.012, [s * eyeGap, hy - 0.022, 0.176, 0, s * 0.3, s * 0.1], { color: 0x2a1c14, bone: B.Lids });
  }
  if (noseKind === 0) g.ico(0.021, 0, [0, hy - 0.04, 0.234], { color: shade(skin, 0.86), bone: B.Head });
  else if (noseKind === 1) g.sphere(0.034, [0, hy - 0.046, 0.236, 0, 0, 0, 1, 0.9, 0.8], { color: shade(skin, 0.9), colorTop: shade(skin, 1.02), bone: B.Head }, 6, 5);
  else if (noseKind === 2) g.cone(0.026, 0.085, 5, [0, hy - 0.012, 0.222, 2.1, 0, 0], { color: shade(skin, 0.84), colorTop: shade(skin, 0.95), bone: B.Head });
  else g.sphere(0.03, [0, hy - 0.05, 0.228, 0, 0, 0, 1.5, 0.62, 0.7], { color: shade(skin, 0.86), bone: B.Head }, 6, 4);
  // a small mouth, a little to one side: a brush mark, not a feature
  // (it is a flat oval seen edge on: turned on its bone it opens)
  if (L.beard === undefined) g.sphere(0.02, [mouthX, hy - 0.096, 0.218, 0.25, 0, 0.05, mouthW, 0.24, 0.8], { color: 0x8a3a30, bone: B.Mouth }, 6, 4);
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
    g.sphere(0.243, [0, hy + 0.03, -0.035, -0.25, 0, 0, 1.02, 0.9, 1], { color: shade(hair, 0.8), colorTop: hair, bone: B.Head }, 10, 7);
    for (let i = -1; i <= 1; i++) g.ico(0.085, 0, [i * 0.1, hy + 0.14, 0.15 - Math.abs(i) * 0.03, 0.4, i * 0.4, i * 0.3, 1, 0.7, 1], { color: hair, bone: B.Head, flat: true });
  } else {
    for (const s of [1, -1]) g.ico(0.07, 0, [s * 0.2, hy + 0.0, -0.06], { color: hair, bone: B.Head, flat: true });
  }
  if (hs === 'tuft') g.cone(0.07, 0.17, 5, [0.02, hy + 0.2, 0.05, 0.5, 0, -0.2], { color: hair, bone: B.Hat });
  if (hs === 'bun') g.ico(0.11, 1, [0, hy + 0.2, -0.12], { color: hair, bone: B.Head });
  if (hs === 'long') g.lathe([[0.2, 0], [0.22, 0.2], [0.16, 0.36]], 7, [0, hy - 0.42, -0.1, 0.12, 0, 0, 1, 1, 0.6], { color: shade(hair, 0.8), colorTop: hair, bone: B.Head });
  if (hs === 'bob') g.lathe([[0.25, 0], [0.255, 0.18]], 8, [0, hy - 0.16, -0.03, 0, 0, 0, 1, 1, 0.95], { color: shade(hair, 0.85), bone: B.Head });
  if (hs === 'wild') for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; g.cone(0.07, 0.17, 4, [Math.cos(a) * 0.17, hy + 0.12, Math.sin(a) * 0.17 - 0.03, Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9], { color: hair, bone: B.Head }); }
  // hats
  const hc = L.hatColor ?? top;
  const hat = L.hat ?? 'none';
  if (hat === 'hood') {
    // the cowl: close round the head, open at the face, with a pale lining showing at the rim
    // three values, as the sheet has it: an ochre crown, a burnt underfold, and a pale stroke along the curl
    const burnt = tint(shade(hc, 0.66), 1.12, 0.84, 0.62);
    g.sphere(0.258, [0, hy + 0.022, -0.04, -0.34, 0, 0, 1.03, 0.98, 1.03], { color: burnt, colorTop: hc, bone: B.Head }, 12, 8);
    g.lathe([[0.268, 0], [0.26, 0.055]], 10, [0, hy - 0.03, -0.002, 1.3, 0, 0, 1, 1, 1], { color: trim, bone: B.Head });
    // the flame: it rises off the crown, leans back and curls over to a point, and the tip follows a beat late
    g.sweep([
      [0, hy + 0.12, -0.03, 0.212], [-0.005, hy + 0.25, -0.06, 0.176], [-0.02, hy + 0.37, -0.11, 0.134], [-0.05, hy + 0.47, -0.185, 0.098],
      [-0.1, hy + 0.535, -0.27, 0.07], [-0.17, hy + 0.54, -0.35, 0.048], [-0.235, hy + 0.49, -0.4, 0.03], [-0.27, hy + 0.42, -0.41, 0.016],
    ], 9, { color: shade(hc, 0.9), colorTop: shade(hc, 1.08), bone: B.Head, bone2: B.Hat });
    // the underside of the curl is the burnt fold: a crescent inside the hook
    g.sweep([[-0.06, hy + 0.415, -0.2, 0.07], [-0.11, hy + 0.47, -0.275, 0.058], [-0.175, hy + 0.482, -0.345, 0.042], [-0.232, hy + 0.445, -0.39, 0.026]], 6, { color: burnt, bone: B.Head, bone2: B.Hat });
    // and the light catches the outside of the curve, up top
    g.sweep([[-0.03, hy + 0.5, -0.13, 0.03], [-0.07, hy + 0.575, -0.21, 0.04], [-0.125, hy + 0.598, -0.29, 0.032], [-0.185, hy + 0.578, -0.355, 0.018]], 5, { color: tint(shade(hc, 1.14), 1.0, 1.04, 1.3), bone: B.Head, bone2: B.Hat }, 0.5);
    // one darker fold down the back of it
    // (it runs from inside the curl right down the cowl to the scarf, a finger wide all the way: against yellow
    // grass at a phone's size the back of the hood is then two shapes, not one flat ochre)
    g.sweep([[0.012, hy - 0.115, -0.212, 0.04], [0.004, hy - 0.01, -0.262, 0.056], [0, hy + 0.1, -0.262, 0.06], [-0.01, hy + 0.3, -0.218, 0.064], [-0.04, hy + 0.44, -0.258, 0.048], [-0.09, hy + 0.51, -0.31, 0.024]], 5, { color: shade(burnt, 0.9), bone: B.Head, bone2: B.Hat }, 0.5);
    // a second, shorter fold off to one side of it, and the broad shaded plane low on the back of the cowl: from
    // behind, which is how the hero is mostly seen, the hood is three values and not one
    g.sweep([[0.09, hy + 0.04, -0.235, 0.04], [0.085, hy + 0.2, -0.2, 0.04], [0.05, hy + 0.33, -0.17, 0.02]], 5, { color: shade(burnt, 0.92), bone: B.Head, bone2: B.Hat }, 0.5);
    g.sphere(0.2, [0, hy - 0.07, -0.13, 0.5, 0, 0, 1.16, 0.62, 0.86], { color: shade(burnt, 0.94), colorTop: burnt, bone: B.Head }, 9, 5);
    // and the light plane over the brow
    g.sphere(0.2, [0, hy + 0.15, 0.03, -0.75, 0, 0, 1.0, 0.5, 0.86], { color: tint(shade(hc, 1.12), 1.0, 1.04, 1.28), bone: B.Head }, 9, 5);
    // a brass acorn hangs from the tip
    g.ico(0.05, 1, [-0.275, hy + 0.365, -0.41, 0, 0, 0, 1, 1.2, 1], { color: 0xd0a444, bone: B.Hat });
    g.cyl(0.045, 0.052, 0.03, 6, [-0.275, hy + 0.395, -0.41], { color: 0x8a643c, bone: B.Hat });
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
      // the hero's: a thick wrap that sits over the mantle and reads from behind at any size, with two tails that
      // taper down the back outside the cloak
      g.lathe([[0.17, 0], [0.225, 0.04], [0.23, 0.09], [0.16, 0.14]], 10, [0, 1.0, 0.0], { color: shade(L.scarf, 0.8), colorTop: L.scarf, bone: B.Spine });
      g.cone(0.085, 0.5, 5, [0.11, 0.8, -0.235, Math.PI + 0.22, 0, 0.16, 1, 1, 0.4], { color: shade(L.scarf, 0.72), colorTop: L.scarf, bone: B.Cape });
      g.cone(0.075, 0.36, 5, [-0.05, 0.86, -0.24, Math.PI + 0.3, 0, -0.12, 1, 1, 0.4], { color: shade(L.scarf, 0.62), colorTop: shade(L.scarf, 0.9), bone: B.Cape });
    } else {
      g.lathe([[0.15, 0], [0.17, 0.05], [0.13, 0.1]], 8, [0, 1.02, 0.01], { color: shade(L.scarf, 0.85), colorTop: L.scarf, bone: B.Spine });
      g.box(0.11, 0.42, 0.03, [0.1, 0.84, -0.17, 0.3, 0, 0.14], { color: shade(L.scarf, 0.8), colorTop: L.scarf, bone: B.Cape });
      g.box(0.1, 0.3, 0.03, [-0.04, 0.9, -0.18, 0.36, 0, -0.1], { color: shade(L.scarf, 0.7), colorTop: L.scarf, bone: B.Cape });
    }
  }
  if (L.mantle !== undefined) {
    const mc = L.mantle;
    // over the shoulders: short in front so the tunic and scarf show, longer behind
    const tip: [number, number, number, number, number, number, number, number, number] = [0, 0.02, -0.03, 0.2, 0, 0, 1, 1, 0.9];
    g.lathe([[0.1, 1.07], [0.19, 1.035], [0.262, 0.97], [0.292, 0.905]], 10, tip, { color: shade(mc, 0.8), colorTop: mc, bone: B.Spine });
    // a pale band for its hem
    g.lathe([[0.292, 0.905], [0.3, 0.875], [0.292, 0.862]], 10, tip, { color: trim, bone: B.Spine });
    // a brass clasp at the throat
    g.ico(0.03, 0, [0, 1.03, 0.19], { color: 0xd0a444, bone: B.Spine });
  }
  if (L.satchel !== undefined) {
    const sc = L.satchel;
    g.box(0.17, 0.15, 0.09, [tw * 1.12, 0.6, -0.05, 0, 0.25, 0.08], { color: shade(sc, 0.8), colorTop: sc, bone: B.Hips });
    g.box(0.18, 0.07, 0.1, [tw * 1.13, 0.665, -0.05, 0, 0.25, 0.08], { color: shade(sc, 1.18), bone: B.Hips });
    g.box(0.04, 0.04, 0.02, [tw * 1.2, 0.63, 0.0, 0, 0.25, 0.08], { color: 0xd0a444, bone: B.Hips });
    // the strap, from the right shoulder to the left hip, front and back
    g.box(0.035, 0.5, 0.012, [0.01, 0.86, tw * 0.9, 0.06, 0, 0.62], { color: shade(sc, 0.7), bone: B.Spine });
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
  const rig = new Rig(BONES, g, { outline: 0.013, mat: toon({ vertexColors: true, rim: 0.35, side: THREE.DoubleSide, hide: 5 }) });
  rig.root.scale.setScalar(L.size ?? 1);
  return rig;
}

/** A short cloak: a curved sheet hanging from its top edge at the origin. */
function capeGeo(halfW: number, len: number): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [];
  const cols = 6, rows = 3;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const u = i / cols - 0.5, v = j / rows;
    const w = halfW * (0.75 + v * 0.55);
    pos.push(u * 2 * w, -v * len, -Math.cos(u * 2.4) * 0.06 - v * 0.1 + Math.abs(u) * 0.14);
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
export function buildWeapon(id: WeaponId, tier = 0): WeaponModel {
  const g = new Geo(), gl = new Geo();
  const metal = [0x8f959c, 0xa9b0b8, 0xc2c9d2, 0xd8c070, 0xe8d48a, 0xfff0b0][Math.min(5, tier)];
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const X = Math.PI / 2;
  switch (id) {
    case 'staff': {
      g.limb(0, 0, -0.55, 0, 0, 1.1, 0.03, 0.026, 6, { color: 0x6a4a2c, colorTop: 0x8a643c });
      g.limb(0, 0, 1.1, 0, 0.12, 1.28, 0.026, 0.022, 5, { color: 0x8a643c });
      g.limb(0, 0.12, 1.28, 0, 0.28, 1.24, 0.022, 0.02, 5, { color: 0x8a643c });
      g.limb(0, 0.28, 1.24, 0, 0.3, 1.1, 0.02, 0.016, 5, { color: 0x8a643c });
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
      g.box(0.05, 0.3, 0.16, [0, 0.12, 0.66], { color: shade(metal, 0.8), colorTop: metal });
      g.box(0.02, 0.4, 0.12, [0, 0.26, 0.66, 0.0, 0, 0], { color: metal, colorTop: 0xffffff });
      g.box(0.055, 0.1, 0.1, [0, -0.07, 0.66], { color: shade(metal, 0.7) });
      g.cyl(0.036, 0.036, 0.06, 6, [0, 0, -0.2, X, 0, 0], { color: 0xc9493a });
      return { group: wrap(g), off: null, tip: V(0, 0.3, 0.8), base: V(0, 0, 0.3), ember: V(0, 0.3, 0.66), style: 'axe' };
    }
    case 'greatsword': {
      // forged from an old gate hinge: a long strap of iron with a pin hole
      g.limb(0, 0, -0.3, 0, 0, 0.22, 0.03, 0.03, 6, { color: 0x4a3423 });
      g.box(0.34, 0.05, 0.06, [0, 0, 0.24], { color: 0xd0a444 });
      g.box(0.17, 0.035, 1.25, [0, 0, 0.9], { color: shade(metal, 0.72), colorTop: metal });
      g.box(0.21, 0.02, 1.15, [0, 0, 0.88], { color: metal, colorTop: 0xf4f6f8 });
      g.cone(0.105, 0.24, 4, [0, 0, 1.52, X, 0.785, 0, 1, 1, 0.2], { color: metal });
      g.cyl(0.05, 0.05, 0.05, 8, [0, -0.025, 0.5], { color: 0x3c3f45 });
      g.ico(0.05, 0, [0, 0, -0.33], { color: 0xd0a444 });
      return { group: wrap(g), off: null, tip: V(0, 0, 1.72), base: V(0, 0, 0.4), ember: V(0, 0.05, 1.2), style: 'greatsword' };
    }
    case 'billhooks': {
      const one = (gg: Geo) => {
        gg.limb(0, 0, -0.12, 0, 0, 0.2, 0.026, 0.028, 6, { color: 0x6a4a2c });
        gg.box(0.02, 0.1, 0.5, [0, 0.03, 0.45], { color: shade(metal, 0.8), colorTop: metal });
        gg.box(0.02, 0.2, 0.09, [0, 0.12, 0.68, 0.5, 0, 0], { color: metal, colorTop: 0xffffff });
        gg.box(0.02, 0.08, 0.1, [0, -0.04, 0.5], { color: metal });
        gg.cyl(0.032, 0.032, 0.04, 6, [0, 0, 0.2, X, 0, 0], { color: 0xd0a444 });
      };
      const g2 = new Geo();
      one(g); one(g2);
      return { group: wrap(g), off: wrap(g2), tip: V(0, 0.18, 0.75), base: V(0, 0, 0.2), ember: V(0, 0.14, 0.6), style: 'dual' };
    }
    case 'sling': {
      // a stave sling: a springy stick with a leather cup
      g.limb(0, 0, -0.15, 0, 0, 0.62, 0.026, 0.02, 6, { color: 0x7a5a34, colorTop: 0xa07a48 });
      g.limb(0, 0, 0.62, 0, 0.1, 0.8, 0.012, 0.012, 4, { color: 0xb99a66 });
      g.sphere(0.07, [0, 0.12, 0.84, 0, 0, 0, 1, 0.55, 1], { color: 0x6a4428, colorTop: 0x8a5a34 }, 6, 4);
      g.ico(0.045, 0, [0, 0.15, 0.84], { color: 0x8f8d80 });
      g.cyl(0.03, 0.03, 0.12, 6, [0, 0, -0.05, X, 0, 0], { color: 0xc9493a });
      return { group: wrap(g), off: null, tip: V(0, 0.14, 0.86), base: V(0, 0, 0.3), ember: V(0, 0.17, 0.84), style: 'sling' };
    }
    case 'longbow': {
      // held upright in the left hand: the bow lies in the YZ plane, facing +z
      const seg = 10;
      for (let i = 0; i < seg; i++) {
        const a0 = -1.15 + (2.3 * i) / seg, a1 = -1.15 + (2.3 * (i + 1)) / seg;
        const r = 0.78, th = 0.03 - Math.abs((i + 0.5) / seg - 0.5) * 0.03;
        g.limb(0, Math.sin(a0) * r, Math.cos(a0) * r - r + 0.05, 0, Math.sin(a1) * r, Math.cos(a1) * r - r + 0.05, th, th, 5, { color: 0x7a5230, colorTop: 0xb0834c });
      }
      g.cyl(0.036, 0.036, 0.16, 6, [0, -0.08, 0.05], { color: 0xc9493a });
      const ty = Math.sin(1.15) * 0.78, tz = Math.cos(1.15) * 0.78 - 0.78 + 0.05;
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
      g.ico(0.035, 0, [0, 0.21, 0.2], { color: 0x3c3f45 });
      g.limb(0, 0.0, 0.34, 0, 0.1, 0.62, 0.05, 0.036, 6, { color: 0xd0a444, colorTop: 0xf0cf6a });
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
  /** weapon in hand changes how the arms rest */
  armed: 'none' | 'one' | 'two' | 'dual';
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
  if (a.armed === 'two') { rig.r(B.ArmL, -0.25, -0.55, 0); rig.r(B.ArmR, 0, 0.2, 0); }
  if (a.armed === 'dual') rig.r(B.WeapL, -0.55, 0, 0);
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
      rig.set(B.Spine, 0.05, -0.5, 0, 1); rig.set(B.Head, a.pitch * 0.5, 0.5, 0, 1);
      break;
    case 'sit':
      rig.set(B.LegL, -1.5, 0, 0.12, 1); rig.set(B.ShinL, 1.5, 0, 0, 1); rig.set(B.LegR, -1.5, 0, -0.12, 1); rig.set(B.ShinR, 1.5, 0, 0, 1); rig.p(B.Hips, 0, -0.16, 0);
      break;
    case 'talk': {
      const gst = Math.sin(t * 2.6 + a.seed);
      rig.r(B.ArmR, -0.55 - gst * 0.25, 0.3, 0); rig.r(B.ForeR, -1.1 + gst * 0.3); rig.r(B.Head, Math.sin(t * 3.1) * 0.05, 0, Math.sin(t * 1.9) * 0.05);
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
  rig.p(B.Lids, 0, 0, bl < 0.04 ? 0.08 : 0);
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
