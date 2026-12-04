// Every item: oddments, consumables, trinkets and key items.
import { ODDMENTS, type CollectibleId, type OddmentId } from '../../data/roster';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic';
export type ItemKind = 'oddment' | 'consumable' | 'trinket' | 'key';

export const RARITY_COLOR: Record<Rarity, string> = {
  common: '#e8e2cf',
  uncommon: '#7fc96b',
  rare: '#5aa6e8',
  epic: '#c07ae8',
};

/** What using a consumable does. Fractions are of max hp. */
export interface UseDef {
  heal?: number;
  regen?: { fraction: number; seconds: number };
  relight?: boolean;
  glide?: number;
  boarTreat?: boolean;
  light?: number;
  buff?: { stat: 'fireBonus' | 'moveSpeed' | 'power'; amount: number; seconds: number };
}

export interface ItemDef {
  id: string;
  name: string;
  kind: ItemKind;
  rarity: Rarity;
  stack: number;
  /** Acorns paid when sold. 0 = cannot be sold. */
  sell: number;
  flavour: string;
  use?: UseDef;
}

// ---------------------------------------------------------------- oddments
// Sell value is ~40% of what an on-level mob of the dropping band pays out.
const ODDMENT_INFO: Record<OddmentId, { sell: number; rarity?: Rarity; flavour: string }> = {
  moss_tuft: { sell: 3, flavour: 'Soft, green and faintly indignant. Still has a mossling’s footprint in it.' },
  acorn_cap: { sell: 3, flavour: 'A tiny hat with no acorn under it. Somebody is cold-headed tonight.' },
  burr: { sell: 4, flavour: 'Sticks to everything except the thing you want it on.' },
  snuffer_wick: { sell: 7, flavour: 'A pinched-out wick. Smells of birthday candles and disappointment.' },
  cold_wax: { sell: 9, flavour: 'Wax that has never once been warm. Cinder Maeve can fix that.' },
  bramble_tooth: { sell: 7, flavour: 'A thorn sharp enough to be rude about. Hounds lose them like milk teeth.' },
  pale_moss: { sell: 9, flavour: 'Moss that grew up without sunshine and is a bit wan about it.' },
  glow_spore: { sell: 12, flavour: 'Glows when you hum to it. Glows brighter if you hum well.' },
  toad_wart: { sell: 11, flavour: 'Lucky, apparently. The toad did not seem lucky.' },
  reed_bundle: { sell: 9, flavour: 'Good for thatching, whistling, and raft-mending in a hurry.' },
  wisp_glass: { sell: 13, flavour: 'A bead of cold light, set hard. Rings like a tiny bell.' },
  river_pearl: { sell: 22, rarity: 'uncommon', flavour: 'Grey, round and smug. Mudlurks keep them for no reason anyone knows.' },
  flint_chip: { sell: 14, flavour: 'Strike it and it sparks. Strike it twice and Maeve asks for it back.' },
  quarry_dust: { sell: 11, flavour: 'A pouch of the giant’s dandruff. Good for polishing bronze.' },
  sling_cord: { sell: 13, flavour: 'Plaited by a pelter. Surprisingly neat work for a creature that bites.' },
  moth_dust: { sell: 16, flavour: 'Silver powder off a glowmoth’s wing. Makes you sneeze in sparkles.' },
  crow_feather: { sell: 16, flavour: 'Black as a chimney and still trying to catch the wind.' },
  bright_button: { sell: 25, rarity: 'uncommon', flavour: 'Brass, shiny, and stolen from someone’s Sunday waistcoat.' },
  ram_horn: { sell: 19, flavour: 'Curled like a cinnamon bun. Do not bite it.' },
  wool_tuft: { sell: 15, flavour: 'From the ridge rams. Warm enough to knit a cloud.' },
  grave_ribbon: { sell: 19, flavour: 'A faded ribbon from a barrow bogle’s sheet. Still tied in a neat bow.' },
  bronze_bit: { sell: 22, flavour: 'A green-bronze fleck of an old sword. It hums when you sing.' },
  rune_chip: { sell: 24, flavour: 'A chip off a walking stone. The rune on it means “excuse me”.' },
  night_thread: { sell: 28, rarity: 'uncommon', flavour: 'A strand of the dark that hushlings spin. Feels like a held breath.' },
  boar_tusk: { sell: 20, rarity: 'uncommon', flavour: 'Shed by a hill boar. They grow back, and the boar is very proud of them.' },
};

// ---------------------------------------------------------------- consumables
const consumable = (name: string, rarity: Rarity, sell: number, use: UseDef, flavour: string) =>
  ({ name, kind: 'consumable' as const, rarity, stack: 10, sell, use, flavour });

const CONSUMABLES = {
  toasted_crumpet: consumable('Toasted Crumpet', 'common', 2, { heal: 0.25 }, 'Butter in every hole. Heals a quarter of your health.'),
  honey_cake: consumable('Honey Cake', 'common', 3, { heal: 0.35 }, 'Still warm from Dunmow’s griddle. Sticky fingers guaranteed.'),
  mushroom_pasty: consumable('Mushroom Pasty', 'common', 7, { heal: 0.5 }, 'Root-folk baking: crimped edges, a cave mushroom and a lot of pepper.'),
  blackberry_tart: consumable('Blackberry Tart', 'uncommon', 10, { heal: 0.7 }, 'Purple to the elbow. Heals most of your health.'),
  nettle_soup: consumable('Nettle Soup', 'common', 6, { regen: { fraction: 0.6, seconds: 20 } }, 'It only stings on the way down. Heals slowly over twenty seconds.'),
  starmoss_poultice: consumable('Starmoss Poultice', 'rare', 35, { heal: 1, regen: { fraction: 0.3, seconds: 15 } }, 'A root-folk remedy that fixes nearly anything, including Tuesdays.'),
  elderflower_cordial: consumable('Elderflower Cordial', 'common', 5, { buff: { stat: 'moveSpeed', amount: 0.15, seconds: 120 } }, 'Fizzy enough to put a skip in your step for two minutes.'),
  ember_tea: consumable('Ember Tea', 'rare', 15, { buff: { stat: 'fireBonus', amount: 0.25, seconds: 90 } }, 'Brewed over a kiln. Your flame burns a quarter hotter for a while.'),
  oakheart_stew: consumable('Oakheart Stew', 'rare', 30, { buff: { stat: 'power', amount: 0.15, seconds: 180 } }, 'A whole afternoon in Dunmow’s biggest pot. Every blow lands harder for three minutes.'),
  lamp_oil: consumable('Lamp Oil', 'common', 5, { relight: true }, 'A flask of good oil. Re-lights your flame anywhere, no brazier needed.'),
  thistle_seed: consumable('Thistle Seed', 'uncommon', 4, { glide: 1 }, 'A spare thistledown head, folded small. Pop it for one more glide.'),
  boar_treat: consumable('Boar Treat', 'common', 2, { boarTreat: true }, 'Acorn and turnip, pressed into a biscuit. Boars will follow you anywhere.'),
  glowworm_jar: consumable('Glowworm Jar', 'common', 4, { light: 180 }, 'Borrowed glowworms, kindly lent. A soft light for three minutes.'),
} as const;

// ---------------------------------------------------------------- trinkets
// Equipped two at a time. Bought from Tuft with collectibles; the full set
// costs 24 dewdrops, 20 glowstones and 9 songstones of the 30/20/9 hidden.
export interface TrinketBonus {
  hpPct?: number;
  powerPct?: number;
  crit?: number;
  critMult?: number;
  fireBonus?: number;
  flameSeconds?: number;
  moveSpeed?: number;
  glide?: number;
  acorns?: number;
  xp?: number;
  heal?: number;
}

export interface TrinketDef {
  name: string;
  rarity: Rarity;
  bonus: TrinketBonus;
  cost: Partial<Record<CollectibleId, number>>;
  flavour: string;
}

const TRINKET_DEFS = {
  dew_locket: { name: 'Dewdrop Locket', rarity: 'uncommon', bonus: { hpPct: 0.08 }, cost: { dewdrop: 4 }, flavour: 'A morning’s dew, kept in a locket. +8% health.' },
  lucky_acorn: { name: 'Lucky Brass Acorn', rarity: 'uncommon', bonus: { acorns: 0.15 }, cost: { dewdrop: 5 }, flavour: 'The first acorn ever minted, or so Tuft insists. +15% acorns from foes.' },
  thistle_brooch: { name: 'Thistle Brooch', rarity: 'uncommon', bonus: { glide: 0.25 }, cost: { dewdrop: 4 }, flavour: 'Catches the wind like it means it. Glides last 25% longer.' },
  hare_ribbon: { name: 'Hare’s Ribbon', rarity: 'uncommon', bonus: { moveSpeed: 0.08 }, cost: { dewdrop: 6 }, flavour: 'A ribbon a hare once wore to a race. It won. +8% move speed.' },
  ember_ring: { name: 'Ember Ring', rarity: 'rare', bonus: { fireBonus: 0.1, flameSeconds: 20 }, cost: { dewdrop: 3, glowstone: 3 }, flavour: 'Warm to the touch, always. Flames burn 10% hotter and 20 s longer.' },
  whetstone: { name: 'Pocket Whetstone', rarity: 'rare', bonus: { powerPct: 0.06 }, cost: { glowstone: 5 }, flavour: 'Every edge a little keener, every staff a little firmer. +6% power.' },
  clover: { name: 'Four-leaf Clover', rarity: 'rare', bonus: { crit: 0.05 }, cost: { dewdrop: 2, glowstone: 4 }, flavour: 'Pressed in a book of hedgerow poems. +5% critical chance.' },
  owl_pin: { name: 'Owl-feather Pin', rarity: 'epic', bonus: { critMult: 0.25 }, cost: { glowstone: 3, songstone: 3 }, flavour: 'An owl never misses twice. Critical hits strike 25% harder.' },
  hearth_pendant: { name: 'Hearthstone Pendant', rarity: 'epic', bonus: { hpPct: 0.1, heal: 0.25 }, cost: { glowstone: 3, songstone: 3 }, flavour: 'A pebble from the first hearth. +10% health; food heals 25% more.' },
  morning_bell: { name: 'Morning Bell', rarity: 'epic', bonus: { xp: 0.08 }, cost: { glowstone: 2, songstone: 3 }, flavour: 'Rings once at dawn and you learn something. +8% xp from foes.' },
} as const satisfies Record<string, TrinketDef>;

export type TrinketId = keyof typeof TRINKET_DEFS;
export const TRINKETS: Record<TrinketId, TrinketDef> = TRINKET_DEFS;
export const TRINKET_IDS = Object.keys(TRINKET_DEFS) as TrinketId[];

// ---------------------------------------------------------------- key items
// Do not take pack slots. Quest-granted items with unknown ids are treated as key items too.
const key = (name: string, flavour: string) => ({ name, kind: 'key' as const, rarity: 'rare' as Rarity, stack: 99, sell: 0, flavour });

const KEY_ITEMS = {
  wren_taper: key('Wren’s Taper', 'The lamplighter’s own taper. Your first flame lives here.'),
  boar_halter: key('Boar Halter', 'Plaited by Bryony. A boar who accepts it has accepted you.'),
  lift_token: key('Root Lift Token', 'A wooden token stamped with a root. Burdock will let you ride.'),
  mill_key: key('Sunken Mill Key', 'Green with weed and heavy with water. It opens the mill’s lower door.'),
  giant_chisel: key('The Foreman’s Chisel', 'The tool that never finished the giant. Still sharp.'),
  barrow_key: key('Barrow Door Key', 'Bronze, ancient and very polite about being turned.'),
  beacon_flint: key('Beacon Flint', 'Old Ashby’s flint, for the four beacon towers.'),
  lullaby: key('Hush Lullaby', 'A song on a scrap of birch bark. Sing it softly.'),
} as const;

// ---------------------------------------------------------------- the table
const oddmentDefs = Object.fromEntries(
  (Object.keys(ODDMENTS) as OddmentId[]).map((id) => [id, {
    id, name: ODDMENTS[id], kind: 'oddment', rarity: ODDMENT_INFO[id].rarity ?? 'common',
    stack: 20, sell: ODDMENT_INFO[id].sell, flavour: ODDMENT_INFO[id].flavour,
  } satisfies ItemDef]),
) as Record<OddmentId, ItemDef>;

const withIds = <T extends Record<string, Omit<ItemDef, 'id'>>>(defs: T): Record<keyof T & string, ItemDef> =>
  Object.fromEntries(Object.entries(defs).map(([id, d]) => [id, { id, ...d }])) as Record<keyof T & string, ItemDef>;

const trinketItems = Object.fromEntries(TRINKET_IDS.map((id) => [id, {
  id, name: TRINKETS[id].name, kind: 'trinket', rarity: TRINKETS[id].rarity, stack: 1, sell: 0, flavour: TRINKETS[id].flavour,
} satisfies ItemDef])) as Record<TrinketId, ItemDef>;

export type ConsumableId = keyof typeof CONSUMABLES;
export type KeyItemId = keyof typeof KEY_ITEMS;
export type ItemId = OddmentId | ConsumableId | TrinketId | KeyItemId;

export const ITEMS: Readonly<Record<string, ItemDef>> = {
  ...oddmentDefs,
  ...withIds(CONSUMABLES),
  ...trinketItems,
  ...withIds(KEY_ITEMS),
};

export const CONSUMABLE_IDS = Object.keys(CONSUMABLES) as ConsumableId[];
export const KEY_ITEM_IDS = Object.keys(KEY_ITEMS) as KeyItemId[];

/** Lookup that tolerates ids the quest engine invents: unknown ids become key items. */
export function itemDef(id: string): ItemDef {
  return ITEMS[id] ?? { id, name: titleCase(id), kind: 'key', rarity: 'rare', stack: 99, sell: 0, flavour: '' };
}

export function isTrinket(id: string): id is TrinketId {
  return id in TRINKET_DEFS;
}

function titleCase(id: string): string {
  return id.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}
