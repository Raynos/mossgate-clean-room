// The other adventurers in Mossgate: who they are, how they dress and how they
// carry themselves. Pure data and a dresser; no three.js. Bodies are built from
// these looks by art/human.ts's buildHuman, the same rig as the hero and the folk.
import type { HumanLook } from '../../art/human';
import type { WeaponId } from '../../data/roster';
import { mulberry32, rpick } from '../../core/math';

/** How someone carries themselves: picks their words, their pace and how often they stop. */
export type Temper = 'cheery' | 'gruff' | 'shy' | 'dry' | 'boastful' | 'chatty' | 'kindly' | 'stoic' | 'keen' | 'dreamy' | 'loud' | 'terse';
/** The melee weapons whose swings the human rig knows. */
export type AdvWeapon = 'staff' | 'axe' | 'greatsword' | 'billhooks';

export interface AdvDef {
  id: string;
  name: string;
  /** level at the start of a session (they ding as they go) */
  level: number;
  /** what they call themselves: the zone's answer to a class */
  trade: string;
  weapon: AdvWeapon;
  /** a ranged weapon carried on the back, for looks */
  back?: WeaponId;
  /** picks the outfit */
  seed: number;
  temper: Temper;
  /** walking speed, m/s */
  pace: number;
}

export const ADVENTURERS: readonly AdvDef[] = [
  { id: 'wilf', name: 'Wilf Lightfoot', level: 1, trade: 'Wayfarer', weapon: 'staff', seed: 11, temper: 'shy', pace: 1.75 },
  { id: 'hazel', name: 'Hazel Thimble', level: 2, trade: 'Ember-tender', weapon: 'staff', seed: 23, temper: 'cheery', pace: 1.9 },
  { id: 'bramwell', name: 'Bramwell Oakes', level: 3, trade: 'Hedge-warden', weapon: 'axe', seed: 37, temper: 'gruff', pace: 1.7 },
  { id: 'rosalind', name: 'Rosalind Wick', level: 5, trade: 'Lantern-scout', weapon: 'billhooks', back: 'sling', seed: 41, temper: 'dry', pace: 2.0 },
  { id: 'tobias', name: 'Tobias Hale', level: 6, trade: 'Thornwarden', weapon: 'axe', seed: 53, temper: 'boastful', pace: 1.95 },
  { id: 'mabyn', name: 'Mabyn Cole', level: 8, trade: 'Kettle-tinker', weapon: 'axe', back: 'kettle', seed: 67, temper: 'chatty', pace: 1.8 },
  { id: 'pell', name: 'Gammer Pell', level: 9, trade: 'Hearth-witch', weapon: 'staff', seed: 71, temper: 'kindly', pace: 1.55 },
  { id: 'corwen', name: 'Corwen Dunstan', level: 11, trade: 'Barrow-delver', weapon: 'greatsword', seed: 83, temper: 'stoic', pace: 1.85 },
  { id: 'juniper', name: 'Juniper Quickthorn', level: 12, trade: 'Bowyer', weapon: 'billhooks', back: 'longbow', seed: 97, temper: 'keen', pace: 2.15 },
  { id: 'ida', name: 'Ida Marlowe', level: 14, trade: 'Stone-singer', weapon: 'staff', seed: 101, temper: 'dreamy', pace: 1.65 },
  { id: 'fergus', name: 'Fergus Brack', level: 16, trade: 'Gatebreaker', weapon: 'greatsword', seed: 113, temper: 'loud', pace: 1.9 },
  { id: 'sorrel', name: 'Sorrel Dunning', level: 18, trade: 'Mistwalker', weapon: 'billhooks', back: 'longbow', seed: 127, temper: 'terse', pace: 2.05 },
];

/** Name colour for adventurers' plates and chat names: mint, apart from the folk's cream and the foes' con colours. */
export const ADV_COLOR = '#a6f0c2';

// ---------------------------------------------------------------- the dresser
const SKIN = [0xf6c9a0, 0xe9b98c, 0xd9a070, 0xc98d5e, 0xa8714a, 0x8a5a3a, 0xf3c4a2, 0xe2b592];
const HAIR = [0x2a1c14, 0x6a4428, 0x9a4a22, 0xd98a2a, 0xe2c27a, 0x3a2a4a, 0xc9c2b4, 0x4a3a2a, 0x7a2a1e];
// cloth by trade: [cloak or hood, tunic, trim]; never the hero's amber hood over teal
const TRADE_CLOTH: Record<string, [number, number, number][]> = {
  'Wayfarer': [[0x7a8a4a, 0xb08a4e, 0xe8d6a8], [0x8a6a3a, 0x6a7a8a, 0xd9c08a]],
  'Ember-tender': [[0xb84a3a, 0xf2ead8, 0xe2b23c], [0x9a3b4a, 0xe8dcc0, 0xffc66e]],
  'Hedge-warden': [[0x4a6a3a, 0x6a5234, 0xb0ab98], [0x3f5a34, 0x7a5a34, 0xd9c08a]],
  'Lantern-scout': [[0x2f4f7e, 0x3a3634, 0xffc66e], [0x3a4a6a, 0x5a4a44, 0xe2b23c]],
  'Thornwarden': [[0x6a2a3a, 0x8f8d80, 0xd8566a], [0x5a2a2a, 0x7b7f8c, 0xc9493a]],
  'Kettle-tinker': [[0x8a5a34, 0x5d6570, 0xd0a444], [0x6a4a2c, 0x4a5a5a, 0xe8d48a]],
  'Hearth-witch': [[0x4a3b52, 0x8a3b2c, 0xe9a23b], [0x3a2a4a, 0x6a4a7a, 0xffd98a]],
  'Barrow-delver': [[0x565a68, 0x6a5a3a, 0xc2c9d2], [0x4a4e58, 0x5a4a3a, 0xa9b0b8]],
  'Bowyer': [[0x3f6f30, 0x8a7a5a, 0xbfe88a], [0x4f8a3a, 0x6a6046, 0xe2b23c]],
  'Stone-singer': [[0x7b7f8c, 0xbfe8e0, 0x8a6a8a], [0x6a6e7c, 0xe8dce8, 0x7a5a8a]],
  'Gatebreaker': [[0x8a3b2c, 0x5d4a3a, 0xd0a444], [0x7a2a1e, 0x4a4030, 0xe8d48a]],
  'Mistwalker': [[0x3c3f45, 0x4a5a5a, 0x9fb4ff], [0x2c2826, 0x3f4a34, 0xbfd0ff]],
};
const HATS: Record<string, HumanLook['hat'][]> = {
  'Wayfarer': ['wide', 'cap'], 'Ember-tender': ['hood', 'kerchief'], 'Hedge-warden': ['cap', 'none'], 'Lantern-scout': ['hood', 'cap'],
  'Thornwarden': ['none', 'cap'], 'Kettle-tinker': ['kerchief', 'cap'], 'Hearth-witch': ['pointy', 'wide'], 'Barrow-delver': ['hood', 'none'],
  'Bowyer': ['pointy', 'hood'], 'Stone-singer': ['wide', 'none'], 'Gatebreaker': ['none', 'cap'], 'Mistwalker': ['hood', 'hood'],
};
const STYLES: HumanLook['hairStyle'][] = ['tuft', 'bun', 'long', 'bob', 'wild', 'bald'];

const shade = (hex: number, k: number): number => {
  const r = Math.min(255, ((hex >> 16) & 255) * k) | 0, g = Math.min(255, ((hex >> 8) & 255) * k) | 0, b = Math.min(255, (hex & 255) * k) | 0;
  return (r << 16) | (g << 8) | b;
};

/** An adventurer's clothes, from their trade and seed: always dressed for the road (a pack or a cloak, usually both). */
export function lookOf(d: AdvDef): HumanLook {
  const r = mulberry32(d.seed * 7919 + 3);
  const [cloak, tunic, trim] = rpick(r, TRADE_CLOTH[d.trade] ?? TRADE_CLOTH.Wayfarer);
  const hat = rpick(r, HATS[d.trade] ?? ['none']);
  const style = rpick(r, STYLES);
  const old = d.temper === 'kindly' || (d.level >= 14 && r() < 0.4);
  const hair = old ? rpick(r, [0xc9c2b4, 0xe8e4dc, 0xdcdcdc]) : rpick(r, HAIR);
  const look: HumanLook = {
    size: 0.96 + r() * 0.14,
    bulk: 0.9 + r() * 0.35 + (d.weapon === 'greatsword' ? 0.15 : 0),
    skin: rpick(r, SKIN),
    hair, hairStyle: style,
    hat, hatColor: hat === 'hood' ? cloak : hat === 'kerchief' ? trim : shade(cloak, 0.9 + r() * 0.3),
    top: tunic, trim, sleeves: r() < 0.5 ? shade(tunic, 0.85) : trim,
    legs: shade(rpick(r, [0x4a4034, 0x3a3634, 0x5a4636, 0x4a5a5a]), 1),
    boots: rpick(r, [0x3d2c1e, 0x4d3a2a, 0x2c2826, 0x5a4636]),
    cape: cloak, capeLen: 0.42 + r() * 0.2,
    pack: r() < 0.75 ? rpick(r, [0x8a5a34, 0x93704a, 0x6a4a2c, 0x7a6144]) : undefined,
  };
  if (r() < 0.45) look.scarf = shade(trim, 0.9);
  if (!old && r() < 0.3 && style !== 'bob' && look.bulk! > 1.05) look.beard = hair;
  if (old && r() < 0.5) look.beard = hair;
  if (d.trade === 'Lantern-scout' || d.trade === 'Hearth-witch' || d.trade === 'Mistwalker') look.lantern = true;
  if (d.trade === 'Stone-singer' || d.trade === 'Hearth-witch') { look.skirt = shade(tunic, 0.7); look.cape = undefined; look.pack ??= 0x93704a; }
  if (d.temper === 'kindly') look.glasses = true;
  return look;
}

/** Their level band: the zone they mostly work in. */
export function bandOf(level: number): [number, number] {
  const lo = Math.max(1, Math.floor((level - 1) / 3) * 3 + 1);
  return [lo, Math.min(20, lo + 2)];
}
