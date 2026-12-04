// The bounty board by the Hollow gate. One hunt per enemy kind and one notice
// per named elite or boss. Rewards are claimed at the board; the trophy then
// hangs on the inn wall. The joke title is earned on the very first kill.
import { ELITES, ENEMIES, type EliteId, type EnemyId } from '../../data/roster';
import { mobAcorns, mobXp } from '../rules';

export type BountyId = EnemyId | EliteId;

export interface BountyDef {
  id: BountyId;
  type: 'hunt' | 'elite';
  /** Enemy kind for hunts, elite id for elite notices. */
  target: BountyId;
  need: number;
  /** A catch, not a body count: `need` counts snuffers stopped in the act at a fire. */
  caught?: boolean;
  /** Level the reward is pitched at. */
  level: number;
  name: string;
  notice: string;
  acorns: number;
  xp: number;
  trophy: string;
  /** Earned on the first kill of this kind or elite, bounty or no bounty. */
  title: string;
}

interface Text { notice: string; trophy: string; title: string }

const HUNTS: Record<EnemyId, Text & { need: number; caught?: boolean }> = {
  mossling: { need: 15, notice: 'Mosslings are sitting in the cabbages again, pretending to be cabbages. Shoo fifteen.', trophy: 'Mossling’s Best Hat', title: 'Lawn Botherer' },
  burrback: { need: 10, notice: 'Burrbacks keep rolling through the washing line. Unroll ten, and mind the sheets.', trophy: 'A Burr the Size of a Pudding', title: 'Prickle Picker' },
  snuffer: { need: 3, caught: true, notice: 'Snuffers pinched every candle off Granny Teasel’s windowsill. Catch three in the act: strike one as it reaches for a brazier, before the flame goes out.', trophy: 'A Very Long Snuffing Hood', title: 'Wick Defender' },
  thornhound: { need: 10, notice: 'Thornhounds are chewing the gateposts to splinters. Ten should teach them manners.', trophy: 'A Thornhound’s Chewed Ball', title: 'Good Boy (Honorary)' },
  gloomling: { need: 15, notice: 'The root-folk would like fifteen gloomlings moved along, nicely, from the mushroom beds.', trophy: 'A Pearl-pale Mossling Cap', title: 'Cave Gardener' },
  bogtoad: { need: 10, notice: 'Bogtoads are croaking through choir practice. Ten fewer would be lovely.', trophy: 'A Toad-tongue Bookmark', title: 'Kisser of No Toads' },
  wisp: { need: 12, notice: 'Marsh wisps keep leading the drovers into ditches. Pop twelve.', trophy: 'A Jar of Last Week’s Wisplight', title: 'Ditch Dodger' },
  mudlurk: { need: 10, notice: 'Mudlurks are belly-flopping onto the reed rafts. Ten, before Nettle loses her temper.', trophy: 'A Mudlurk’s Bathplug', title: 'Splash Survivor' },
  cobble: { need: 8, notice: 'Cobbles keep wandering off with the quarry’s good stones. Eight, sorted.', trophy: 'A Cobble’s Pet Pebble', title: 'Pebble Polisher' },
  pelter: { need: 12, notice: 'Pebble pelters are throwing things at Flint again. Twelve, and mind your head.', trophy: 'A Pelter’s Unthrown Stone', title: 'Duck Expert' },
  glowmoth: { need: 12, notice: 'Glowmoths are nibbling Morel’s lantern cosies. Twelve, kindly.', trophy: 'A Moth-nibbled Lantern Cosy', title: 'Light Sleeper' },
  galecrow: { need: 12, notice: 'Gale crows are dive-bombing walkers on the High Pass. Twelve, or bring a hat.', trophy: 'A Crow’s Stolen Teaspoon', title: 'Keeper of Hats' },
  torram: { need: 10, notice: 'Tor rams have butted the beacon gate clean off its hinges. Ten, for the carpenter’s sake.', trophy: 'A Ram-dented Milk Pail', title: 'Headstrong' },
  bogle: { need: 10, notice: 'Barrow bogles are saying “boo” to the sheep. The sheep are not coping. Ten, gently.', trophy: 'A Bogle’s Spare Sheet, Laundered', title: 'Thoroughly Un-boo’d' },
  stonewarden: { need: 8, notice: 'Stone wardens keep standing in the middle of the Downs path. Eight, politely.', trophy: 'A Warden’s Moss Moustache', title: 'Menhir Mover' },
  roadbogle: { need: 10, notice: 'Road bogles are charging tolls on a road nobody uses. Ten. No change given.', trophy: 'The Tollkeeper’s Ledger (Empty)', title: 'Fare Dodger' },
  hushling: { need: 15, notice: 'Hushlings keep going “shhh” at the Lantern Market bell. Fifteen, and loudly.', trophy: 'A Hushling’s Velvet Snuffer', title: 'Rather Loud, Actually' },
};

const ELITE_TEXT: Record<EliteId, Text> = {
  burrbeard: { notice: 'Burrbeard sits on the meadow stile and will not let anyone over. Ask him to move. Firmly.', trophy: 'Burrbeard’s Beard (Most of It)', title: 'Stile Champion' },
  brindle: { notice: 'Mother Brindle guards the thicket path and bites the post. And the postman.', trophy: 'Mother Brindle’s Rose Collar', title: 'Bramble Tamer' },
  gulper: { notice: 'Old Gulper has swallowed the ford stones. Twice. Get them back.', trophy: 'Old Gulper’s Lily-pad Throne', title: 'Too Big to Swallow' },
  rubblejack: { notice: 'Rubblejack the walking spoil-heap is blocking the ridge road with himself.', trophy: 'A Slate off Rubblejack’s Roof', title: 'Spoil Sport' },
  bellwether: { notice: 'The Bellwether rings his bell at the High Pass all night. Nobody has slept since spring.', trophy: 'The Bellwether’s Bell (Muffled)', title: 'Ringer of the Pass' },
  snipwick: { notice: 'Snipwick, Snuffer Captain, has a hood full of stolen flames. Wanted, preferably warm.', trophy: 'Snipwick’s Captain’s Hood, Brass Buttons', title: 'Snipped the Snipper' },
  jennygreen: { notice: 'Jenny Greenlight is holding court on the bog with a crown of wisps. Uncrown her.', trophy: 'Jenny Greenlight’s Lantern Crown', title: 'Not Led Astray' },
  crackshot: { notice: 'Crackshot never misses. Prove him wrong, from behind something sturdy.', trophy: 'Crackshot’s One Missed Stone', title: 'Moving Target' },
  stormcaller: { notice: 'Stormcaller brings a thundercloud wherever she flies. The washing is never dry.', trophy: 'A Thunderhead in a Jam Jar', title: 'Fair-weather Friend' },
  longman: { notice: 'The Long Man is the tallest stone on the Downs and very full of himself. Cut him down to size.', trophy: 'The Long Man’s Footstool', title: 'Tall Story' },
  moonmother: { notice: 'Moonmother is eating the glowworm sky one star at a time. Morel is beside herself.', trophy: 'Moonmother’s Silver Wing-dust', title: 'Moth to the Flame' },
  grindle: { notice: 'Grindle, king of the sunken mill, grinds nothing but grudges. Pay him a visit.', trophy: 'Grindle’s Millstone Crown', title: 'Grist for the Mill' },
  foreman: { notice: 'The Foreman still bosses the unfinished giant about. Tell him the shift is over.', trophy: 'The Foreman’s Unfinished Plans', title: 'Job Done' },
  sleeperking: { notice: 'The Sleeper King under the Downs has been asleep a thousand years and is cranky about it.', trophy: 'The Sleeper King’s Nightcap', title: 'Rude Awakening' },
  oldhush: { notice: 'Old Hush, the last snuffer, wants the whole world dark and quiet. Tuck him in properly.', trophy: 'Old Hush’s Pillow, Plumped', title: 'Bringer of the Morning' },
  thornqueen: { notice: 'The Thorn Queen waits at the heart of the Thornring. Bring the flame. Bring a spare.', trophy: 'The Thorn Queen’s Rose', title: 'Hedge-layer Royal' },
};

const huntDefs = (Object.keys(HUNTS) as EnemyId[]).map((id): BountyDef => {
  const [lo, hi] = ENEMIES[id].band;
  const level = Math.round((lo + hi) / 2);
  const t = HUNTS[id];
  return {
    id, type: 'hunt', target: id, need: t.need, level, ...(t.caught ? { caught: true } : {}),
    name: `${ENEMIES[id].name} Hunt`, notice: t.notice, trophy: t.trophy, title: t.title,
    // Worth ~60% extra xp and ~40% extra acorns on top of the kills themselves (a catch pays as four kills).
    xp: Math.round(t.need * (t.caught ? 4 : 1) * mobXp(level) * 0.6),
    acorns: Math.round(t.need * (t.caught ? 4 : 1) * mobAcorns(level) * 0.4),
  };
});

const eliteDefs = (Object.keys(ELITE_TEXT) as EliteId[]).map((id): BountyDef => {
  const e = ELITES[id];
  const t = ELITE_TEXT[id];
  const big = e.role === 'boss' || e.role === 'final' || e.role === 'endgame';
  return {
    id, type: 'elite', target: id, need: 1, level: e.level,
    name: `Wanted: ${e.name}`, notice: t.notice, trophy: t.trophy, title: t.title,
    xp: Math.round(mobXp(e.level) * (big ? 10 : 6)),
    acorns: Math.round(mobAcorns(e.level) * (big ? 8 : 4)),
  };
});

export const BOUNTIES: Record<BountyId, BountyDef> = Object.fromEntries(
  [...huntDefs, ...eliteDefs].map((b) => [b.id, b]),
) as Record<BountyId, BountyDef>;

export const BOUNTY_IDS = Object.keys(BOUNTIES) as BountyId[];
