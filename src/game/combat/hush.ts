// Old Hush, a fight you choose. The numbers and the rules for the last fight
// under the hill, kept in one place (hush.test.ts plays it with bots).
//
// - Before the ring: a rest brazier. Lighting it, or taking its flame, heals
//   the hero in full and makes it the respawn fire (any fire does the last).
// - His big blow (the hush-lunge out of a vanish) winds up for 1.4 s along a
//   marked lane: step out of the lane.
// - While every fire near his hearth is out he is cloaked: blows do 30%.
// - Light the Cold Hearth and the light catches him bare: 3 s wide open
//   (double damage), and then two snuffers come for the hearth. Hit them (a
//   hit pulls a snuffer off its fire) or kill them, or the hearth goes out
//   and the cloak comes back.
// - The finale still waits for his fall (trials.ts dawns on old_hush_beaten).

/** Tuning for the Old Hush fight. */
export const HUSH = {
  /** multiplies his health (boss tier, level 20): a quest-geared level-20 hero takes 3 to 5 minutes */
  hp: 2.9,
  /** multiplies his damage: a long fight hits softer, so it can be learned (a blow is 12% of a level-20 hero's health) */
  dmg: 0.7,
  /** seconds he stands wide open when the hearth catches */
  window: 3,
  /** seconds he stands spent and open after his ring (hushwave, deephush): the time to step in */
  spent: 2.2,
  /** seconds the hearth holds against snuffers once lit */
  hold: 30,
  /** seconds longer it holds for every time it has been put out */
  holdGrow: 30,
  /** his little ones (hushlings and snuffers) about at once, at most */
  adds: 3,
} as const;

/**
 * The rest brazier before Old Hush's ring (the prop is fire `hush_rest`, the
 * Last Rest Brazier, on the Cold Hearth's floor between two standing stones):
 * outside the lair's 27 m wake ring round the hearth (100, 32) and more than
 * 30 m from where he rises (100, 45), so it never uncloaks him.
 */
export const HUSH_REST = { fire: 'hush_rest', x: 130, z: 29, heal: 1 } as const;

/** Fires that heal the hero in full when lit or when their flame is taken. */
export const REST_FIRES: Readonly<Record<string, number>> = { [HUSH_REST.fire]: HUSH_REST.heal };

/** Share of max health a fire heals when lit, or when its flame is taken (0 for most fires). */
export function restHeal(fire: string): number {
  return REST_FIRES[fire] ?? 0;
}

/** A fire inside a waiting lair, and the rest fire outside the ring that stands for it. */
export const WAKE_AT: Readonly<Record<string, string>> = { cold_hearth: HUSH_REST.fire };

/**
 * Where the hero wakes when the last fire lit is `fire`: lighting the hearth
 * mid-fight must not wake you inside Old Hush's ring, so a lit rest fire
 * outside it takes the wake.
 */
export function wakeFire(fire: string, isLit: (id: string) => boolean): string {
  const r = WAKE_AT[fire];
  return r !== undefined && isLit(r) ? r : fire;
}
