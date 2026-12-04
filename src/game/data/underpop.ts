// Who and what lives in the land under the hills: enemy camps, the two
// under-hill elites, barrow chests, the under-hill share of the collectibles,
// and the four under-hill courses (with the reed raft's rail).
// Pure data: no three.js, no rendering.
//
// Same shapes as population.ts. Every (x, z) here is in an open cave cell and
// sits on the cave floor: the consumer places it at `H.floorAt(x, z)` (plus
// `lift` for collectibles, plus `y` for course gates). underpop.test.ts checks
// each one against the baked caves (zone, headroom, water, pits, keep-outs,
// spacing), so if the caves move, the tests say which placements must follow.
//
// Keep-outs: the Lantern Market is safe; no camp within 12 m of an under-hill
// fire, a root-folk NPC, the foot of a shaft or the root lift; no camp in a
// pit or in water deeper than 0.6 m; the middle 26 m of the Cold Hearth and
// the throne end of the King's Hall are left clear for their bosses.
import type { CourseId, ZoneId } from '../../data/roster';
import type { Camp, EliteSpot } from '../combat/types';
import { RAILS, SWINGS, type Rail, type Swing, type V3 } from './rigs';
import type { ChestSpot, CollectibleSpot, CourseDef } from './population';

// ------------------------------------------------------------------ camps
// Packs are a little smaller than on the surface (the passages are narrow)
// and the radius never reaches past the cave walls. Rares sit alone at the top
// of their band in a corner worth finding.
const camp = (id: string, zone: ZoneId, kind: Camp['kind'], x: number, z: number, radius: number, count: number, level: number, respawn: number): Camp =>
  ({ id, zone, kind, x, z, radius, count, level, respawn });

export const UNDER_CAMPS: Camp[] = [
  // ---- the Root Halls (5–8): gloomling packs, thicker the further from the Great Oak's hole
  camp('roothalls_gloomling_1', 'roothalls', 'gloomling', -182, -44, 6, 4, 5, 45), // where the roots part, by the way to the Drop
  camp('roothalls_gloomling_2', 'roothalls', 'gloomling', -186, -15, 6, 4, 5, 45), // where the roots part, west side
  camp('roothalls_gloomling_3', 'roothalls', 'gloomling', -152, -40, 6, 3, 5, 45), // where the roots part, east side
  camp('roothalls_gloomling_4', 'roothalls', 'gloomling', -188, 11, 3.5, 3, 6, 60), // in the passage to the Root Arch
  camp('roothalls_gloomling_5', 'roothalls', 'gloomling', -185, 45, 4.5, 4, 6, 60), // under the Root Arch, north side
  camp('roothalls_gloomling_6', 'roothalls', 'gloomling', -160, 45, 3.5, 3, 7, 60), // in the passage to the Still Pool
  camp('roothalls_gloomling_7', 'roothalls', 'gloomling', -126, 70, 5, 4, 7, 75), // on the Still Pool's south shore
  camp('roothalls_gloomling_8', 'roothalls', 'gloomling', -108, 52, 3.5, 3, 7, 75), // the Still Pool's east shore, on the way to the market
  camp('roothalls_gloomling_9', 'roothalls', 'gloomling', -202, -64, 5, 4, 8, 90), // at the top of the Toadstool Drop
  camp('roothalls_rare_gloomling_1', 'roothalls', 'gloomling', -207, 36, 3, 1, 8, 270), // Pearlcap, in the Root Arch's far west corner
  // ---- the Drowned Places (8–11): mudlurks on the dry ledges and the long passage down from the market
  camp('drowned_mudlurk_1', 'drowned', 'mudlurk', -10, 96, 3.5, 3, 8, 45), // the market passage, first bend
  camp('drowned_mudlurk_2', 'drowned', 'mudlurk', 24, 114, 3.5, 4, 8, 45), // the market passage
  camp('drowned_mudlurk_3', 'drowned', 'mudlurk', 60, 136, 3.5, 4, 9, 60), // the market passage, where it smells of the bog
  camp('drowned_mudlurk_4', 'drowned', 'mudlurk', 92, 150, 3.5, 3, 9, 60), // the market passage, last dry stretch
  camp('drowned_mudlurk_5', 'drowned', 'mudlurk', 139, 159, 3, 3, 9, 60), // the Drowned Steps' north ledge
  camp('drowned_mudlurk_6', 'drowned', 'mudlurk', 132, 211, 3, 4, 10, 75), // the Drowned Steps' south-west ledge
  // (the Sinkhole is how the Wheel in the Dark, a level-8 chapter, comes down: the one pack on its road to the mill
  // is nines; the tens and elevens keep to the ledges off it)
  camp('drowned_mudlurk_7', 'drowned', 'mudlurk', 164, 166, 2, 3, 9, 75), // the ledge over the way to the Flooded Hall
  camp('drowned_mudlurk_8', 'drowned', 'mudlurk', 213, 138, 2, 3, 11, 90), // the Flooded Hall's north-east ledge
  camp('drowned_rare_mudlurk_1', 'drowned', 'mudlurk', 178, 200, 2, 1, 11, 300), // Old Silt, in the Sunken Mill's north-west shallows, well back from Grindle's quay
  // ---- the Glowworm Caves (12–15): glowmoths down the long road from the market and round the sky
  // (Glowworm Sky opens at level 10 and asks for five moths and the three lanterns, the last one in the Updraft
  // Hall: the road, the sky and the passage on keep to the band's low end; the fifteens are the far corners)
  camp('glowworm_glowmoth_1', 'glowworm', 'glowmoth', -37, -60, 3.5, 3, 12, 45), // the glowworm road, below the market
  camp('glowworm_glowmoth_2', 'glowworm', 'glowmoth', -6, -92, 3.5, 3, 12, 45), // the glowworm road
  camp('glowworm_glowmoth_3', 'glowworm', 'glowmoth', 44, -109, 3.5, 4, 12, 60), // the glowworm road, last reach
  camp('glowworm_glowmoth_4', 'glowworm', 'glowmoth', 84, -104, 5, 4, 12, 60), // under the Glowworm Sky, west
  camp('glowworm_glowmoth_5', 'glowworm', 'glowmoth', 119, -136, 6, 4, 13, 60), // under the Glowworm Sky, south
  camp('glowworm_glowmoth_6', 'glowworm', 'glowmoth', 139, -100, 5, 4, 13, 75), // under the Glowworm Sky, east
  camp('glowworm_glowmoth_7', 'glowworm', 'glowmoth', 130, -80, 4, 3, 14, 75), // under the Glowworm Sky, north
  camp('glowworm_glowmoth_8', 'glowworm', 'glowmoth', 161, -98, 3.5, 3, 13, 90), // the passage to the Updraft Hall
  camp('glowworm_glowmoth_9', 'glowworm', 'glowmoth', 214, -100, 4, 3, 15, 90), // the Updraft Hall's far east side
  camp('glowworm_rare_glowmoth_1', 'glowworm', 'glowmoth', 141, -132, 3, 1, 15, 330), // Moonmoth, in the sky's dark south-east corner
  // ---- the Barrow Roads (15–18): road bogles down the stair, in the crypts and in the King's Hall's west half
  camp('barrowroads_roadbogle_1', 'barrowroads', 'roadbogle', -201.5, 189, 2.5, 3, 15, 45), // first steps down from the mouth
  camp('barrowroads_roadbogle_2', 'barrowroads', 'roadbogle', -214, 167.5, 2, 3, 15, 45), // the long stair, upper flight
  camp('barrowroads_roadbogle_3', 'barrowroads', 'roadbogle', -214, 141, 2, 3, 16, 60), // the long stair, lower flight
  camp('barrowroads_roadbogle_4', 'barrowroads', 'roadbogle', -184, 111, 2.5, 3, 16, 60), // the road to the King's Hall
  camp('barrowroads_roadbogle_5', 'barrowroads', 'roadbogle', -235, 152, 3, 3, 18, 75), // the south crypt, off the road: the band's top
  // the King's Hall's two packs, by the Sleeper King's lair: three at 17, not four at 18, which cost a hero of the chapter (14 to 15) three quarters of his health each (docs/COMBAT.md); the band's 18 is the south crypt's, off the road
  camp('barrowroads_roadbogle_6', 'barrowroads', 'roadbogle', -158, 118, 4, 3, 17, 75), // the King's Hall, west end
  camp('barrowroads_roadbogle_7', 'barrowroads', 'roadbogle', -145, 102, 3.5, 3, 17, 75), // the King's Hall, north aisle
  camp('barrowroads_rare_roadbogle_1', 'barrowroads', 'roadbogle', -232, 104, 2.5, 1, 18, 360), // the Tollkeeper, in the west crypt
  // ---- the Long Stair (18–20): hushlings on the flights between the landings
  camp('deep_hushling_1', 'deep', 'hushling', 50, -9, 2.5, 3, 18, 60), // the first flight
  camp('deep_hushling_2', 'deep', 'hushling', 86, -19, 2.5, 4, 18, 60), // the first flight, lower
  camp('deep_hushling_3', 'deep', 'hushling', 116, -29, 2.5, 3, 19, 60), // above the upper landing
  camp('deep_hushling_4', 'deep', 'hushling', 166, -8, 2.5, 4, 19, 75), // the second flight
  camp('deep_hushling_5', 'deep', 'hushling', 176, 24, 2.5, 4, 19, 75), // the second flight, lower
  camp('deep_hushling_6', 'deep', 'hushling', 160, 53, 2.5, 3, 20, 90), // the last flight, at the hearth's door
  camp('deep_rare_hushling_1', 'deep', 'hushling', 138, -35, 2.5, 1, 20, 420), // the Hushling Prior, just above the upper landing
  // ---- the Cold Hearth (20): a last few hushlings among the standing stones, well back from the hearth
  camp('coldhearth_hushling_1', 'coldhearth', 'hushling', 80, 2, 3, 3, 20, 90),
  camp('coldhearth_hushling_2', 'coldhearth', 'hushling', 68, 57, 3, 3, 20, 90),
];

// ------------------------------------------------------------------ elites
// No band gate falls under the hills in the roster, so the only free elite
// below is the Moonmother. The bosses under the hills (Grindle in the Sunken
// Mill, the Sleeper King on his throne, Old Hush on the Cold Hearth) wake in
// their lairs (game/trials.ts), not from a spot here.
export const UNDER_ELITE_SPOTS: EliteSpot[] = [
  { elite: 'moonmother', x: 35, z: -171, respawn: 600 }, // across the Root Swings, guarding the far ledge's hoard
];

// ------------------------------------------------------------------ chests
// Barrow chests below: bronze-bound, in side rooms and behind the big caps.
export const UNDER_CHESTS: ChestSpot[] = [
  { id: 'chest_under_root_arch', zone: 'roothalls', x: -198, z: 46, tier: 'barrow', yaw: 2.6, hint: 'In the Root Arch’s north alcove, behind the big teal caps.' },
  { id: 'chest_under_toad_top', zone: 'roothalls', x: -218, z: -62, tier: 'barrow', yaw: 1.2, hint: 'At the top of the Toadstool Drop, tucked behind the toadstools on the west wall.' },
  { id: 'chest_under_steps_shallows', zone: 'drowned', x: 120, z: 196, tier: 'barrow', yaw: 1.4, hint: 'On a dry shelf at the west edge of the Drowned Steps.' },
  { id: 'chest_under_mill_back', zone: 'drowned', x: 186, z: 235, tier: 'barrow', yaw: -0.4, hint: 'Behind the Mill Hearth, in the Sunken Mill’s back corner.' },
  { id: 'chest_under_swing_end', zone: 'glowworm', x: 38, z: -178, tier: 'barrow', yaw: 0.8, hint: 'On the far ledge of the Root Swings, where the Moonmother roosts.' },
  { id: 'chest_under_updraft_corner', zone: 'glowworm', x: 210, z: -76, tier: 'barrow', yaw: -2.2, hint: 'In the Updraft Hall’s north-east corner, out of the warm wind.' },
  { id: 'chest_under_sky_cap', zone: 'glowworm', x: 128, z: -116, tier: 'barrow', yaw: -1.6, hint: 'Behind the biggest cap under the Glowworm Sky.' },
  { id: 'chest_under_west_crypt', zone: 'barrowroads', x: -234, z: 100, tier: 'barrow', yaw: 1.6, hint: 'In the west crypt, under the Tollkeeper’s nose.' },
  { id: 'chest_under_south_crypt', zone: 'barrowroads', x: -238, z: 156, tier: 'barrow', yaw: 1.5, hint: 'At the back of the south crypt, off the long stair.' },
  { id: 'chest_under_lower_landing', zone: 'deep', x: 193, z: 54, tier: 'barrow', yaw: -2.4, hint: 'On the Long Stair’s lower landing, beside the lantern.' },
  { id: 'chest_under_standing_stones', zone: 'coldhearth', x: 130, z: 58, tier: 'barrow', yaw: -2.3, hint: 'Among the Cold Hearth’s standing stones, south-east of the hearth.' },
];

// ------------------------------------------------------------------ collectibles
// The under-hill share: 8 of the 30 dewdrops, 14 of the 20 glowstones and 3
// of the 9 songstones. `lift` is metres above the cave floor.
export const UNDER_COLLECTIBLE_SPOTS: CollectibleSpot[] = [
  // songstones
  { id: 'song_under_root_fall', kind: 'songstone', x: -190, z: -30, lift: 0.6, hint: 'Where the roots part: on a root ledge in the shaft of light from the Great Oak.' },
  { id: 'song_under_glowworm_sky', kind: 'songstone', x: 100, z: -114, lift: 0.6, hint: 'Right under the Glowworm Sky, where the whole roof turns above you.' },
  { id: 'song_under_cold_hearth', kind: 'songstone', x: 98, z: -2, lift: 0.6, hint: 'At the foot of the Cold Hearth’s northern standing stone.' },
  // glowstones
  { id: 'glow_under_fall_toad', kind: 'glowstone', x: -196, z: -54, lift: 0.3, hint: 'In the passage from the roots to the Toadstool Drop.' },
  { id: 'glow_under_pool_south', kind: 'glowstone', x: -142, z: 70, lift: 0.3, hint: 'On the Still Pool’s south shore.' },
  { id: 'glow_under_pool_market', kind: 'glowstone', x: -94, z: 40, lift: 0.3, hint: 'In the passage from the Still Pool up to the market.' },
  { id: 'glow_under_market_west', kind: 'glowstone', x: -86, z: 2, lift: 0.3, hint: 'Behind the westmost mushroom house in the Lantern Market.' },
  { id: 'glow_under_drowned_road', kind: 'glowstone', x: 8, z: 106, lift: 0.3, hint: 'Halfway down the passage from the market to the Drowned Places.' },
  { id: 'glow_under_drowned_low', kind: 'glowstone', x: 106, z: 157, lift: 0.3, hint: 'At the bottom of the market passage, where the water starts.' },
  { id: 'glow_under_flooded_wall', kind: 'glowstone', x: 177, z: 159, lift: 0.3, hint: 'On the Flooded Hall’s dry west wall.' },
  { id: 'glow_under_glow_road', kind: 'glowstone', x: -20, z: -84, lift: 0.3, hint: 'On the glowworm road down from the market.' },
  { id: 'glow_under_chasm_lip', kind: 'glowstone', x: 66, z: -110, lift: 0.3, hint: 'At the end of the glowworm road, above the chasm.' },
  { id: 'glow_under_updraft_south', kind: 'glowstone', x: 206, z: -116, lift: 0.3, hint: 'In the Updraft Hall’s south corner.' },
  { id: 'glow_under_road_lower', kind: 'glowstone', x: -212, z: 128, lift: 0.3, hint: 'On the lowest flight of the barrow road.' },
  { id: 'glow_under_kings_hall', kind: 'glowstone', x: -152, z: 132, lift: 0.3, hint: 'Between the pillars on the King’s Hall’s south side.' },
  { id: 'glow_under_stair_top', kind: 'glowstone', x: 34, z: -6, lift: 0.3, hint: 'A few steps down the Long Stair from the well-house.' },
  { id: 'glow_under_stair_two', kind: 'glowstone', x: 181, z: 40, lift: 0.3, hint: 'On the Long Stair’s second flight, above the lower landing.' },
  // dewdrops
  { id: 'dew_under_root_fall', kind: 'dewdrop', x: -144, z: -30, lift: 1.2, hint: 'In the dew off the roots, on the east side of where the roots part.' },
  { id: 'dew_under_arch_road', kind: 'dewdrop', x: -176, z: 24, lift: 1.2, hint: 'Where the passage opens into the Root Arch.' },
  { id: 'dew_under_market_strings', kind: 'dewdrop', x: -64, z: 30, lift: 2.4, hint: 'Among the Lantern Market’s strings: jump for it from the bench.' },
  { id: 'dew_under_steps_water', kind: 'dewdrop', x: 158, z: 199, lift: 3, hint: 'Over the deep water of the Drowned Steps: swim out and jump.' },
  { id: 'dew_under_drowned_road', kind: 'dewdrop', x: 52, z: 130, lift: 1.2, hint: 'On a dripping root in the passage to the Drowned Places.' },
  { id: 'dew_under_updraft', kind: 'dewdrop', x: 196, z: -92, lift: 30, hint: 'High over the Updraft Hall’s great vent: glide up the warm air.' },
  { id: 'dew_under_swing_end', kind: 'dewdrop', x: 26, z: -168, lift: 1.2, hint: 'On the far ledge of the Root Swings.' },
  { id: 'dew_under_long_stair', kind: 'dewdrop', x: 100, z: -24, lift: 1.2, hint: 'On the Long Stair’s first flight.' },
];

// ------------------------------------------------------------------ the reed raft
/** The Drowned Steps' water line under the bog (POOLS in world/under.ts). */
export const DROWNED_WATER_Y = 120.5;
const RAFT_Y = DROWNED_WATER_Y - 0.08; // the raft rides a hair under the line, as rigs.ts sinks it
/**
 * A loop through the three flooded halls, beside Nettle and back, that never
 * crosses itself: out along the north side of the Drowned Steps and the
 * tunnel, round the Flooded Hall, down the east side of the passage into the
 * Sunken Mill, once round the third millstone (west of the wheel, short of
 * Grindle's quay), and home up the west side of the passage and the south
 * side of the Steps. About 265 m.
 */
export const RAFT_RAIL: Rail = {
  id: 'drowned_raft', kind: 'raft', speed: 7, sway: 3, label: 'Pole the reed raft',
  pts: ([
    [135.5, 180.5], [148, 177.5], [160, 176.5], [167.5, 174.5], [181, 164.8], [189, 158], [200, 147], [212, 155], [208, 170],
    [200, 180], [199, 190], [195.5, 196], [191, 200.5], [189.6, 205], [192.6, 209.3], [191.6, 213], [185, 211], [185.4, 206],
    [186.8, 201], [190.5, 197], [193.2, 192], [195.5, 184], [195.5, 177], [191, 171.5], [183, 167.5], [169, 177.3], [160, 187],
    [148, 193], [138, 188],
  ] as [number, number][]).map(([x, z]): V3 => [x, RAFT_Y, z]),
};
if (!RAILS.some((r) => r.id === RAFT_RAIL.id)) RAILS.push(RAFT_RAIL);

// ------------------------------------------------------------------ courses
/** An under-hill course: heights are above the cave floor; a ride on a rail names its rail. */
export interface UnderCourseDef extends CourseDef {
  under: true;
  rail?: string;
}

/** The Updraft Hall's vents, as underhill.ts blows them: [x, z, radius, height, power]. */
export const UPDRAFT_VENTS: [number, number, number, number, number][] = [
  [196, -92, 6.5, 70, 9.5], [182, -100, 4.5, 48, 8], [208, -82, 4.5, 56, 8.5], [200, -108, 4, 40, 8], [186, -78, 4, 62, 8.5],
];

const g = (x: number, z: number, y = 0, r = 3) => ({ x, z, y, r });
const facing = (sx: number, sz: number, tx: number, tz: number): number => Math.atan2(tx - sx, tz - sz);

/** The Toadstool Drop's lip, where the course starts (the tunnel's floor, just short of the pit). */
export const TOAD_START: [number, number] = [-216, -84];
/** The Root Swings' ledges. */
export const SWING_START: [number, number] = [80, -131];
export const SWING_FINISH: [number, number] = [45, -161];
/** The raft course's start post: on the dry bank by the Drowned Steps Lantern, a few steps from Nettle. */
export const RAFT_START: [number, number] = [127, 169];

/**
 * The four under-hill courses. The Toadstool Drop's caps and the Root Swings'
 * roots are planted at build time (world/undergrowth.ts), so their gates are
 * made from them: call this once the world is built. `floorAt` turns the
 * absolute heights of caps and swing tips into heights above the floor.
 */
export function underCourses(
  caps: readonly { x: number; y: number; z: number; r: number }[],
  floorAt: (x: number, z: number) => number,
  swings: readonly Swing[] = SWINGS,
): Partial<Record<CourseId, UnderCourseDef>> {
  const out: Partial<Record<CourseId, UnderCourseDef>> = {};

  // The Toadstool Drop: off the lip, cap to cap down the pit, onto the soft bed at the bottom.
  if (caps.length) {
    const [sx, sz] = TOAD_START;
    const gates = caps.map((c) => g(c.x, c.z, c.y + 0.6 - floorAt(c.x, c.z), Math.max(2.6, c.r)));
    // the bed at the bottom: the cap that ends the drop sits at the middle of the pit
    const last = caps[caps.length - 1], bx = -224, bz = -98;
    if (Math.hypot(last.x - bx, last.z - bz) > 1) gates.push(g(bx, bz, 2.2, 4.5));
    out.toadstool = {
      id: 'toadstool', kind: 'hop', under: true, start: [sx, sz, facing(sx, sz, gates[0].x, gates[0].z)], gates,
      limit: 90, blurb: 'Off the lip and down the shaft, cap to cap. Don’t stop bouncing.',
    };
  }

  // The Updraft Hall: a seed head in hand, up the warm vents and twice round the hall.
  {
    const [v1, v2, v3, v4, v5] = UPDRAFT_VENTS;
    const at = (v: (typeof UPDRAFT_VENTS)[number], y: number) => g(v[0], v[1], y, 5);
    const gates = [at(v2, 10), at(v4, 18), at(v3, 26), at(v5, 34), at(v1, 44), at(v4, 36), at(v3, 46), at(v5, 54), at(v1, 64)];
    const sx = 178, sz = -90;
    out.updraft = {
      id: 'updraft', kind: 'glide', under: true, start: [sx, sz, facing(sx, sz, gates[0].x, gates[0].z)], gates,
      limit: 150, blurb: 'A seed head from Morel: ride the warm vents up and round the hall, through every hoop.',
    };
  }

  // The Root Swings: root to root across the chasm, from the east ledge to the west.
  if (swings.length) {
    const [sx, sz] = SWING_START, [fx, fz] = SWING_FINISH;
    const roots = swings.filter((s) => s.id.startsWith('swing_'));
    const gates = roots.map((s) => {
      const tx = s.pivot[0], tz = s.pivot[2], ty = s.pivot[1] - s.length - 1;
      return g(tx, tz, ty - floorAt(tx, tz), 3.5);
    });
    gates.push(g(fx, fz, 0, 3));
    out.swings = {
      id: 'swings', kind: 'climb', under: true, start: [sx, sz, facing(sx, sz, gates[0].x, gates[0].z)], gates,
      limit: 120, blurb: 'Jump for the first root, swing, let go at the top and catch the next. Don’t look down.',
    };
  }

  // The Drowned Steps: Nettle's reed raft round the flooded halls. Gates float on the water.
  {
    const on = (x: number, z: number) => g(x, z, DROWNED_WATER_Y - floorAt(x, z), 3.5);
    const gates = [
      on(148, 177.5), on(167.5, 174.5), on(189, 158), on(212, 155), on(200, 180), on(191, 200.5),
      on(185, 211), on(193.2, 192), on(191, 171.5), on(160, 187), on(138, 188),
    ];
    const [sx, sz] = RAFT_START;
    out.rafts = {
      id: 'rafts', kind: 'ride', under: true, rail: RAFT_RAIL.id, start: [sx, sz, facing(sx, sz, gates[0].x, gates[0].z)], gates,
      limit: 150, blurb: 'Nettle’s reed raft, round the flooded halls and back. Steer for the gates and mind the walls.',
    };
  }
  return out;
}
