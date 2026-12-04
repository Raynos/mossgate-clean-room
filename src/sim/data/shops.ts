// Shop stock and price tables. The Sim turns these into a live stock list.
// Prices are pitched against the income curve in rules.ts (mob acorns plus
// ~40% from quests); economy.test.ts checks that they stay affordable.
import { WEAPONS, type CollectibleId, type NpcId, type OddmentId, type WeaponId } from '../../data/roster';
import { TRINKETS, TRINKET_IDS, type ConsumableId, type TrinketId } from './items';
import { WEAPON_DATA } from './weapons';

export interface Cost {
  acorns: number;
  items?: Partial<Record<OddmentId, number>>;
  collectibles?: Partial<Record<CollectibleId, number>>;
}

export type ShopNpc = Extract<NpcId, 'marigold' | 'maeve' | 'osier' | 'tuft' | 'dunmow' | 'glim'>;
export const SHOP_NPCS: readonly ShopNpc[] = ['marigold', 'maeve', 'osier', 'tuft', 'dunmow', 'glim'];

// ---------------------------------------------------------------- weapons (Marigold)
export const WEAPON_PRICES: Record<WeaponId, number> = {
  staff: 0, // Wren hands it over with your first flame
  sling: 40,
  axe: 150,
  longbow: 330,
  greatsword: 900,
  kettle: 1600,
  billhooks: 2600,
};

// ---------------------------------------------------------------- upgrades (Maeve)
interface UpgradeTier { acorns: number; items: Partial<Record<OddmentId, number>>; minLevel: number }

// Each tier wants the common drops of the country you should be fighting in by then.
export const UPGRADE_TIERS: readonly UpgradeTier[] = [
  { acorns: 80, items: { moss_tuft: 3, acorn_cap: 2 }, minLevel: 2 },
  { acorns: 240, items: { bramble_tooth: 3, cold_wax: 2 }, minLevel: 5 },
  { acorns: 600, items: { wisp_glass: 3, river_pearl: 1 }, minLevel: 9 },
  { acorns: 1500, items: { crow_feather: 3, wool_tuft: 2 }, minLevel: 13 },
  // the last tier is the late game's big purchase: something worth saving the downs' acorns for
  { acorns: 3200, items: { bronze_bit: 3, rune_chip: 2 }, minLevel: 17 },
];

/** Cost of raising `weapon` to `tier` (1..5). Never below the weapon's own unlock level. */
export function upgradeCost(weapon: WeaponId, tier: number): Cost & { minLevel: number } {
  const t = UPGRADE_TIERS[tier - 1];
  return {
    acorns: Math.round((t.acorns * WEAPON_DATA[weapon].upgradeCost) / 5) * 5,
    items: { ...t.items },
    minLevel: Math.max(WEAPONS[weapon].unlock, t.minLevel),
  };
}

// Kiln tiers make every weapon burn hotter, so they are the big shared sink.
export const KILN_TIERS: readonly (Cost & { minLevel: number })[] = [
  { acorns: 200, items: { snuffer_wick: 3, burr: 2 }, minLevel: 4 },
  { acorns: 550, items: { toad_wart: 3, reed_bundle: 2 }, minLevel: 8 },
  { acorns: 1100, items: { flint_chip: 4, quarry_dust: 2 }, minLevel: 11 },
  { acorns: 1900, items: { moth_dust: 3, ram_horn: 3 }, minLevel: 14 },
  { acorns: 3600, items: { grave_ribbon: 4, rune_chip: 3 }, minLevel: 17 },
];

// ---------------------------------------------------------------- packs (Osier)
export const PACK_TIERS: readonly { slots: number; name: string; acorns: number; minLevel: number }[] = [
  { slots: 12, name: 'Satchel', acorns: 0, minLevel: 1 },
  { slots: 16, name: 'Rush Basket', acorns: 120, minLevel: 3 },
  { slots: 20, name: 'Willow Creel', acorns: 450, minLevel: 7 },
  { slots: 26, name: 'Wicker Pannier', acorns: 1100, minLevel: 11 },
  { slots: 32, name: 'Osier’s Own Basket', acorns: 2800, minLevel: 16 },
];

// ---------------------------------------------------------------- goods
export interface GoodsOffer {
  id: ConsumableId;
  acorns: number;
  minLevel?: number;
}

export const GOODS: Record<Exclude<ShopNpc, 'maeve' | 'osier' | 'tuft'>, readonly GoodsOffer[]> = {
  marigold: [
    { id: 'honey_cake', acorns: 12 },
    { id: 'thistle_seed', acorns: 20, minLevel: 3 },
    { id: 'boar_treat', acorns: 8 },
    { id: 'lamp_oil', acorns: 18, minLevel: 4 },
  ],
  dunmow: [
    { id: 'toasted_crumpet', acorns: 6 },
    { id: 'honey_cake', acorns: 10 },
    { id: 'nettle_soup', acorns: 22, minLevel: 4 },
    { id: 'elderflower_cordial', acorns: 18 },
    { id: 'blackberry_tart', acorns: 40, minLevel: 8 },
    // the late hills' acorns have somewhere to go: a stew worth buying before every hard fight
    { id: 'oakheart_stew', acorns: 140, minLevel: 15 },
  ],
  glim: [
    { id: 'lamp_oil', acorns: 14 },
    { id: 'glowworm_jar', acorns: 15 },
    { id: 'mushroom_pasty', acorns: 26 },
    { id: 'thistle_seed', acorns: 16 },
    { id: 'ember_tea', acorns: 60, minLevel: 10 },
    { id: 'starmoss_poultice', acorns: 150, minLevel: 12 },
  ],
};

// ---------------------------------------------------------------- trinkets (Tuft)
export const TRINKET_STOCK: readonly TrinketId[] = TRINKET_IDS;

export function trinketCost(id: TrinketId): Cost {
  return { acorns: 0, collectibles: { ...TRINKETS[id].cost } };
}

export const SHOP_GREETING: Record<ShopNpc, string> = {
  marigold: 'Marigold’s painted cart: weapons for every level, and cake for the road.',
  maeve: 'Cinder Maeve’s kiln: hotter fires and sharper edges.',
  osier: 'Osier’s baskets: carry more, sell more.',
  tuft: 'Tuft the moss spirit trades trinkets for dewdrops, glowstones and songstones.',
  dunmow: 'The Kettle and Wick: hot food by the hearth.',
  glim: 'Glim’s lantern stall: oil, light, and a few rarer things.',
};
