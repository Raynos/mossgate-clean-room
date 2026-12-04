// The sixteen named elites and bosses: signature moves, phases and barks.
// Pure data; CombatWorld runs it. Telegraphs are generous (every attack meets
// its floor in tells.ts; everything that covers ground has a marker) so the
// fights stay fair on a phone.
import type { EnemyTier } from '../../core/events';
import { ELITES, type EliteId, type EnemyId } from '../../data/roster';
import { bossBlows, bossHpMult } from './bosspace';
import { HUSH } from './hush';
import { KINDS, TELL, type AttackSpec } from './kinds';

export interface BossPhase {
  /** enters this phase when hp/maxHp falls to this */
  at: number;
  bark: string;
  /** seconds of the scripted beat (state 'special') */
  beat?: number;
  /** snuffs every lit fire near home (Old Hush) */
  snuffAll?: boolean;
  /** calls adds as the phase begins */
  summon?: { kind: EnemyId; count: number; level?: number };
  /** multiplies move speed and attack rate from this phase on */
  haste?: number;
}

export interface BossDef {
  id: EliteId;
  tier: EnemyTier;
  scale: number;
  notice: number;
  leash: number;
  /** keeps blinks and wandering inside this radius of home (arena bosses) */
  arena?: number;
  /** full move list; the first is the basic attack */
  attacks: AttackSpec[];
  /** later phases (phase 0 is the start) */
  phases: BossPhase[];
  barks: { aggro: string; death: string; cloak?: string; uncloak?: string };
  /** multiplier on burning hits and burns (replaces the mist-kind 1.5) */
  fireWeak?: number;
  /**
   * Cloaked in hush while no fire burns within `radius` of home: takes `mult`
   * damage. When a fire is lit it is wide open (exposed) for `window` s, and
   * `delay` s after that sends `keepers` (fire-seeking kinds) to put it out.
   * The fire holds against them for `hold` s once lit, `holdGrow` s longer for
   * every time it has been put out; no more than `adds` summoned foes are
   * about at once.
   */
  cloak?: {
    radius: number; mult: number; window?: number; hold?: number; holdGrow?: number; adds?: number;
    keepers?: { kind: EnemyId; count: number; level: number; delay: number };
  };
  /** multiplies its health (the main bosses' come from bosspace.ts) */
  hp?: number;
  /** multiplies its damage (a long fight hits softer, so it can be learned) */
  dmg?: number;
  /** seconds between choosing moves (default: the kind's attackEvery) */
  attackEvery?: number;
}

type Extra = Partial<AttackSpec>;
const A = (
  id: string, shape: AttackSpec['shape'], anim: string,
  windup: number, active: number, recover: number, dmg: number, extra: Extra = {},
): AttackSpec => ({ id, shape, anim, windup, active, recover, dmg, ...extra });

/** The base kind's basic attack, scaled for a bigger body: a bigger body winds up for at least TELL.big. */
const basic = (kind: EnemyId, reach = 1): AttackSpec => {
  const a = KINDS[kind].attacks[0];
  return { ...a, windup: Math.max(a.windup, TELL.big), range: a.range !== undefined ? a.range * reach : a.range };
};

const enrage = (bark: string, haste = 1.15, extra: Partial<BossPhase> = {}): BossPhase => ({ at: 0.5, bark, haste, ...extra });

export const BOSSES: Record<EliteId, BossDef> = {
  // ------------------------------------------------ band gates
  burrbeard: {
    id: 'burrbeard', tier: 'elite', scale: 1.7, notice: 18, leash: 40,
    attacks: [
      basic('mossling', 1.3),
      A('beardroll', 'lunge', 'roll', 1.0, 0.8, 1.2, 1.4, { range: 9, width: 1.0, marker: true, armored: true, guard: 0.4, exposed: true, minDist: 3, maxDist: 10, cooldown: 7 }),
      A('mossstomp', 'nova', 'stomp', 1.1, 0.25, 1.0, 1.3, { radius: 3.4, marker: true, cooldown: 8, maxDist: 2.8, knock: 7 }),
      A('callpack', 'summon', 'howl', 1.0, 0.2, 0.8, 0, { summons: 'mossling', summonCount: 3, summonMax: 4, cooldown: 22, phase: 1, weight: 2 }),
    ],
    phases: [enrage('Up, up, little ones! Somebody’s trampling the moss!', 1.15, { summon: { kind: 'mossling', count: 2 } })],
    barks: { aggro: 'Hrmm. Mind where you put your boots, young sprout.', death: 'Oof. Off to bed with me, then...' },
  },
  brindle: {
    id: 'brindle', tier: 'elite', scale: 1.6, notice: 17, leash: 45,
    attacks: [
      basic('thornhound', 1.3),
      A('pounce1', 'lunge', 'pounce', 0.9, 0.35, 0.15, 1.2, { range: 7, width: 0.9, marker: true, minDist: 3, maxDist: 9, cooldown: 7, next: 'pounce2', weight: 2 }),
      A('pounce2', 'lunge', 'pounce', 0.8, 0.35, 0.15, 1.2, { range: 6, width: 0.9, marker: true, scripted: true, next: 'pounce3' }),
      A('pounce3', 'lunge', 'pounce', 0.8, 0.35, 1.2, 1.3, { range: 6, width: 0.9, marker: true, scripted: true, exposed: true }),
      A('brambles', 'volley', 'shake', 0.9, 0.1, 0.7, 0.8, { projectile: 'thorn', count: 7, spread: 1.4, speed: 15, minDist: 4, maxDist: 16, cooldown: 6 }),
      A('howl', 'summon', 'howl', 1.0, 0.2, 0.8, 0, { summons: 'thornhound', summonCount: 2, summonMax: 2, cooldown: 25, phase: 1 }),
    ],
    phases: [enrage('Pups! To Mother!', 1.15, { summon: { kind: 'thornhound', count: 2 } })],
    barks: { aggro: 'Grrr... another little lamp in my brambles.', death: 'Mind my pups... they only bite a little...' },
  },
  gulper: {
    id: 'gulper', tier: 'elite', scale: 1.8, notice: 16, leash: 40,
    attacks: [
      A('gulp', 'beam', 'tongue', 0.9, 0.25, 0.8, 1.1, { range: 9, width: 0.8, marker: true, knock: -9, maxDist: 9 }),
      A('greathop', 'slam', 'hop', 1.2, 0.55, 1.1, 1.5, { at: 'target', leap: true, radius: 3.6, marker: true, minDist: 3, maxDist: 14, cooldown: 7, knock: 8, weight: 1.5 }),
      A('barrage', 'lob', 'spit', 1.0, 0.1, 0.8, 0.9, { projectile: 'spit', speed: 12, radius: 2, marker: true, count: 3, spread: 3, linger: 3, minDist: 4, maxDist: 18, cooldown: 6 }),
      A('bellyflop', 'nova', 'flop', 1.2, 1.2, 1.0, 1.0, { radius: 9, wave: 7, jumpable: true, marker: true, armored: true, cooldown: 10, maxDist: 6, phase: 1 }),
    ],
    phases: [enrage('BRRRUP! Now you’ve made me cross!')],
    barks: { aggro: 'Brrrup. Nobody crosses my ford without a toll.', death: 'Glub... the ford is yours... glub.' },
  },
  rubblejack: {
    id: 'rubblejack', tier: 'elite', scale: 1.5, notice: 16, leash: 40,
    attacks: [
      basic('cobble', 1.3),
      A('spoilslam', 'slam', 'slam', 1.3, 0.25, 1.4, 1.5, { range: 3, radius: 3.4, marker: true, armored: true, cooldown: 6, maxDist: 4.5, knock: 9 }),
      A('rubblerain', 'lob', 'throw', 1.2, 0.2, 1.0, 1.1, { projectile: 'rock', speed: 14, radius: 2.4, marker: true, count: 3, spread: 4, minDist: 5, maxDist: 22, cooldown: 7 }),
      A('tumble', 'lunge', 'roll', 1.3, 1.2, 1.4, 1.4, { range: 14, width: 1.3, marker: true, armored: true, guard: 0.5, wallStun: 2.5, minDist: 6, maxDist: 16, cooldown: 9, phase: 1, knock: 10 }),
    ],
    phases: [enrage('Bits of me everywhere! I’ll have them back, thank you!')],
    barks: { aggro: 'Who’s that kicking my pebbles?', death: 'Just... a heap... of old stones... now.' },
  },
  bellwether: {
    id: 'bellwether', tier: 'elite', scale: 1.6, notice: 17, leash: 50,
    attacks: [
      basic('torram', 1.3),
      A('bellcharge', 'lunge', 'charge', 1.4, 1.8, 1.0, 1.5, { range: 26, width: 1.2, marker: true, armored: true, wallStun: 3, minDist: 6, maxDist: 28, cooldown: 6, knock: 14, weight: 2 }),
      A('belltoll', 'nova', 'toll', 1.2, 1.4, 0.9, 1.0, { radius: 11, wave: 7.5, jumpable: true, marker: true, armored: true, cooldown: 9, maxDist: 7 }),
      A('flock', 'summon', 'bleat', 1.0, 0.2, 0.8, 0, { summons: 'torram', summonCount: 1, summonMax: 1, cooldown: 30, phase: 1 }),
    ],
    phases: [enrage('DONG! DONG! The flock comes when the bell calls!')],
    barks: { aggro: 'Ding. Ding. Mind the bell, little lamp.', death: 'The bell... goes quiet... baa.' },
  },
  // ------------------------------------------------ roaming
  snipwick: {
    id: 'snipwick', tier: 'elite', scale: 1.4, notice: 9, leash: 45,
    attacks: [
      basic('snuffer', 1.3),
      A('snipsnip', 'lunge', 'snip', 0.9, 0.3, 0.9, 1.3, { range: 6, width: 0.8, marker: true, minDist: 2.5, maxDist: 7, cooldown: 5 }),
      A('smokebomb', 'nova', 'smoke', 0.6, 0.05, 0.3, 0, { radius: 0, blink: 7, hide: true, cooldown: 9, maxDist: 10, next: 'snipsnip' }),
      A('captainscall', 'summon', 'whistle', 1.0, 0.2, 0.8, 0, { summons: 'snuffer', summonCount: 2, summonMax: 3, cooldown: 22, phase: 1 }),
      { ...A('snuffall', 'snuff', 'snuff', 1.6, 0.2, 0.8, 0, { marker: true, radius: 1.4 }), snuffRange: 20, cooldown: 15 },
    ],
    phases: [enrage('Lads! Pinch the lot of ’em!', 1.15, { summon: { kind: 'snuffer', count: 2 } })],
    barks: { aggro: 'Ooh, a lovely bright one. Snip, snip!', death: 'Snipwick... snuffed... how embarrassing.' },
  },
  jennygreen: {
    id: 'jennygreen', tier: 'elite', scale: 1.6, notice: 22, leash: 45,
    attacks: [
      basic('wisp'),
      A('motefan', 'volley', 'cast', 0.9, 0.1, 0.7, 0.8, { projectile: 'wisp', count: 5, spread: 1.0, speed: 9, minDist: 2, maxDist: 20, cooldown: 4 }),
      A('blink', 'nova', 'blink', 0.5, 0.05, 0.2, 0, { radius: 0, blink: 9, hide: true, cooldown: 6, maxDist: 12 }),
      A('willring', 'nova', 'flare', 1.2, 1.2, 0.8, 1.0, { radius: 10, wave: 7, jumpable: true, marker: true, cooldown: 9, maxDist: 8 }),
      A('callwisps', 'summon', 'call', 1.0, 0.2, 0.8, 0, { summons: 'wisp', summonCount: 2, summonMax: 2, cooldown: 25, phase: 1 }),
    ],
    phases: [enrage('Come, my lights! Come and dance!', 1.2)],
    barks: { aggro: 'Follow me, little lamp... this way... this way...', death: 'Oh! You’re brighter than me...' },
  },
  crackshot: {
    id: 'crackshot', tier: 'elite', scale: 1.5, notice: 26, leash: 45,
    attacks: [
      basic('pelter'),
      A('nevermiss', 'shot', 'aim', 1.2, 0.1, 0.7, 1.6, { projectile: 'rock', speed: 34, marker: true, lockAt: 0.6, minDist: 5, maxDist: 30, cooldown: 4, weight: 1.5 }),
      A('scatter', 'volley', 'throw2', 0.9, 0.1, 0.6, 0.8, { projectile: 'scatter', count: 6, spread: 0.8, speed: 17, gravity: 6, minDist: 3, maxDist: 16, cooldown: 5 }),
      A('smokestep', 'nova', 'step', 0.4, 0.05, 0.3, 0, { radius: 0, blink: 12, hide: true, cooldown: 7, maxDist: 6, weight: 2 }),
    ],
    phases: [enrage('Right. No more Mister Nice Pelter.', 1.2)],
    barks: { aggro: 'Hold still. I never miss. Well. Hardly ever.', death: 'Missed... just the once...' },
  },
  stormcaller: {
    id: 'stormcaller', tier: 'elite', scale: 1.7, notice: 26, leash: 50,
    attacks: [
      basic('galecrow', 1.1),
      A('thunderdive', 'lunge', 'swoop', 1.1, 0.8, 0.8, 1.4, { range: 18, width: 1.2, dive: true, marker: true, minDist: 5, maxDist: 18, cooldown: 6 }),
      A('gale', 'volley', 'flap', 0.9, 0.1, 0.7, 0.6, { projectile: 'gust', count: 3, spread: 0.7, speed: 15, knock: 12, minDist: 4, maxDist: 16, cooldown: 5 }),
      A('lightning', 'slam', 'call', 1.3, 0.2, 0.8, 1.4, { at: 'target', radius: 2.6, marker: true, minDist: 0, maxDist: 24, cooldown: 7, phase: 1 }),
    ],
    phases: [enrage('KRAAA! Feel the thunderhead!', 1.15)],
    barks: { aggro: 'Kraa! A spark on my ridge? I’ll blow it out!', death: 'Kraa... the wind... drops...' },
  },
  longman: {
    id: 'longman', tier: 'elite', scale: 1.6, notice: 16, leash: 40,
    attacks: [
      A('longreach', 'swipe', 'bash', 0.9, 0.2, 0.9, 0.85, { range: 3.6, arc: 1.6, knock: 8 }),
      A('ringslam', 'nova', 'ringslam', 1.3, 0.3, 1.3, 1.4, { radius: 5, marker: true, armored: true, cooldown: 7, maxDist: 4.5, knock: 9 }),
      A('topple', 'beam', 'topple', 1.4, 0.35, 1.6, 1.6, { range: 11, width: 1.4, marker: true, armored: true, exposed: true, minDist: 2, maxDist: 11, cooldown: 9, lockAt: 0.6 }),
      A('runewave', 'nova', 'runewave', 1.3, 1.6, 1.0, 1.1, { radius: 12, wave: 7, jumpable: true, rings: 1, ringGap: 1.0, marker: true, armored: true, cooldown: 10, maxDist: 9, phase: 1 }),
    ],
    phases: [enrage('I have stood ten thousand years. I can stand you.', 1.1)],
    barks: { aggro: 'Who walks among the long stones?', death: 'Let me... lie down... at last.' },
  },
  moonmother: {
    id: 'moonmother', tier: 'elite', scale: 1.9, notice: 24, leash: 45,
    attacks: [
      basic('glowmoth', 1.2),
      A('moondive', 'lunge', 'dive', 1.0, 0.6, 0.9, 1.3, { range: 11, width: 1.1, dive: true, marker: true, minDist: 3, maxDist: 12, cooldown: 5 }),
      A('sporestorm', 'lob', 'shed', 1.0, 0.1, 0.8, 0.4, { projectile: 'spore', speed: 8, radius: 2.4, marker: true, linger: 5, count: 3, spread: 5, minDist: 0, maxDist: 16, cooldown: 8 }),
      A('mothcall', 'summon', 'call', 1.0, 0.2, 0.8, 0, { summons: 'glowmoth', summonCount: 2, summonMax: 2, cooldown: 25, phase: 1 }),
      A('moonring', 'nova', 'flare', 1.2, 1.2, 0.8, 1.0, { radius: 10, wave: 7, jumpable: true, marker: true, cooldown: 9, maxDist: 8, phase: 1 }),
    ],
    phases: [enrage('Children of the deep, to me!', 1.15, { summon: { kind: 'glowmoth', count: 2 } })],
    barks: { aggro: 'Such a pretty light. Come closer, little one.', death: 'Dim... so dim... goodnight, little light.' },
  },
  // ------------------------------------------------ dungeon bosses
  grindle: {
    id: 'grindle', tier: 'boss', scale: 2.2, notice: 30, leash: 60, arena: 18,
    hp: bossHpMult('grindle'), dmg: bossBlows('grindle'),
    attacks: [
      basic('mudlurk', 1.4),
      A('surface', 'slam', 'surface', 1.4, 0.3, 1.1, 1.4, { at: 'target', burrow: true, radius: 3.2, marker: true, minDist: 4, maxDist: 22, cooldown: 7, knock: 8, lockAt: 0.75 }),
      A('flop', 'slam', 'flop', 1.4, 0.5, 1.2, 1.5, { at: 'target', leap: true, radius: 3.6, marker: true, minDist: 2, maxDist: 10, cooldown: 6, knock: 8 }),
      A('wheelspin', 'nova', 'spin', 1.4, 1.4, 1.0, 1.0, { radius: 12, wave: 7, jumpable: true, marker: true, armored: true, cooldown: 10, maxDist: 8, phase: 1 }),
      A('millmud', 'lob', 'spit', 1.0, 0.1, 0.8, 0.45, { projectile: 'spit', speed: 12, radius: 2.4, marker: true, linger: 4, count: 4, spread: 5, minDist: 0, maxDist: 20, cooldown: 8, phase: 2 }),
    ],
    phases: [
      { at: 0.66, bark: 'The wheel turns, and turns, and TURNS!', haste: 1.1 },
      { at: 0.33, bark: 'Mud and millstones! Down you go!', haste: 1.2, summon: { kind: 'mudlurk', count: 2 } },
    ],
    barks: { aggro: 'Who lit a lamp in MY mill? Grrrind them up!', death: 'The wheel... stops... at last. So quiet.' },
  },
  foreman: {
    id: 'foreman', tier: 'boss', scale: 2.2, notice: 30, leash: 60, arena: 20,
    hp: bossHpMult('foreman'),
    attacks: [
      basic('cobble', 1.4),
      A('overhead', 'slam', 'slam', 1.4, 0.25, 1.4, 1.5, { range: 3.4, radius: 3.8, marker: true, armored: true, cooldown: 5, maxDist: 5, knock: 9 }),
      A('boulders', 'lob', 'throw', 1.2, 0.2, 1.0, 0.9, { projectile: 'rock', speed: 15, radius: 2.4, marker: true, count: 3, spread: 4, minDist: 4, maxDist: 24, cooldown: 7 }),
      A('quake', 'nova', 'stomp', 1.4, 1.5, 1.0, 1.1, { radius: 13, wave: 7, jumpable: true, marker: true, armored: true, cooldown: 9, maxDist: 9, phase: 1 }),
      A('crew', 'summon', 'whistle', 1.2, 0.2, 0.8, 0, { summons: 'pelter', summonCount: 2, summonMax: 2, cooldown: 25, phase: 1 }),
    ],
    phases: [
      { at: 0.66, bark: 'Behind schedule! Everybody, BACK TO WORK!', haste: 1.1, summon: { kind: 'pelter', count: 2 } },
      { at: 0.33, bark: 'I’ll finish this job if it takes another thousand years!', haste: 1.2 },
    ],
    barks: { aggro: 'No visitors on site! Hard hats only!', death: 'Never... finished... but a good day’s work.' },
  },
  sleeperking: {
    id: 'sleeperking', tier: 'boss', scale: 2.0, notice: 30, leash: 60, arena: 18,
    hp: bossHpMult('sleeperking'), dmg: bossBlows('sleeperking'),
    attacks: [
      basic('bogle', 1.4),
      A('gravecleave', 'slam', 'cleave', 1.4, 0.25, 1.1, 1.5, { range: 2.8, radius: 3.2, marker: true, cooldown: 5, maxDist: 4, knock: 8 }),
      A('kingstep', 'nova', 'step', 0.5, 0.05, 0, 0, { radius: 0, blink: 4, hide: true, cooldown: 7, maxDist: 14, next: 'gravecleave' }),
      A('lantern', 'beam', 'lantern', 1.1, 0.4, 0.8, 1.1, { range: 16, width: 0.9, marker: true, minDist: 3, maxDist: 16, cooldown: 6, lockAt: 0.6 }),
      A('barrowwave', 'nova', 'runewave', 1.4, 1.4, 1.0, 1.1, { radius: 12, wave: 7, jumpable: true, rings: 1, ringGap: 1.1, marker: true, cooldown: 10, maxDist: 9, phase: 2 }),
      // his road-wardens come at the chapter's level (16, not his 17) and less often: a hand's 416 s fight drew 18 of them
      A('rise', 'summon', 'raise', 1.2, 0.2, 0.8, 0, { summons: 'roadbogle', summonCount: 2, summonLevel: 16, summonMax: 2, cooldown: 40, phase: 1 }),
    ],
    phases: [
      { at: 0.66, bark: 'Rise, my road-wardens. Our guest is leaving.', haste: 1.1, summon: { kind: 'roadbogle', count: 2, level: 16 } },
      { at: 0.33, bark: 'I was dreaming such a long dream... and you WOKE me.', haste: 1.2 },
    ],
    barks: { aggro: 'Who rattles the door of the Great Barrow?', death: 'Back to my dream, then. Leave the lamp... it’s nice.' },
  },
  // ------------------------------------------------ the final boss
  oldhush: {
    id: 'oldhush', tier: 'boss', scale: 2.6, notice: 40, leash: 80, arena: 20,
    fireWeak: 2.5,
    hp: bossHpMult('oldhush'),
    dmg: HUSH.dmg,
    // light the hearth: three seconds wide open, then snuffers come for it
    cloak: { radius: 30, mult: 0.3, window: HUSH.window, hold: HUSH.hold, holdGrow: HUSH.holdGrow, adds: HUSH.adds, keepers: { kind: 'snuffer', count: 2, level: 19, delay: 0.5 } },
    attackEvery: 1.6,
    attacks: [
      A('coldgrasp', 'swipe', 'grasp', 0.9, 0.2, 0.8, 1.0, { range: 3.2, arc: 2.0, drain: 0.3, knock: 5 }),
      // the ring leaves him spent: open for HUSH.spent seconds, the time to step in (CRITIC-R1 W5)
      A('hushwave', 'nova', 'hush', 1.4, 1.6, HUSH.spent, 1.0, { radius: 18, wave: 7, jumpable: true, marker: true, armored: true, cooldown: 8, maxDist: 14, spent: true }),
      A('vanish', 'nova', 'vanish', 1.4, 0.05, 0, 0, { radius: 0, blink: 9, hide: true, cooldown: 12, maxDist: 20, next: 'hushlunge', phase: 1 }),
      A('hushlunge', 'lunge', 'lunge', 1.4, 0.5, 1.2, 1.3, { range: 11, width: 1.2, marker: true, scripted: true, exposed: true, knock: 8 }),
      A('hushbolts', 'volley', 'cast', 1.1, 0.1, 0.8, 0.8, { projectile: 'hush', count: 5, spread: 1.2, speed: 10, minDist: 4, maxDist: 24, cooldown: 6, phase: 1 }),
      A('callhushlings', 'summon', 'call', 1.4, 0.2, 1.0, 0, { summons: 'hushling', summonCount: 2, summonLevel: 18, summonMax: 3, cooldown: 26, phase: 1 }),
      A('deephush', 'nova', 'hush', 1.5, 1.6, HUSH.spent, 0.7, { radius: 18, wave: 7, jumpable: true, rings: 2, ringGap: 1.2, marker: true, armored: true, cooldown: 11, maxDist: 14, phase: 2, weight: 1.5, spent: true }),
    ],
    phases: [
      // he no longer puts fires out from afar: his little ones walk to them, and can be stopped
      { at: 0.66, bark: 'Every flame goes out in the end. Let me tuck them in.', beat: 2.4, haste: 1.1, summon: { kind: 'hushling', count: 2, level: 18 } },
      { at: 0.33, bark: 'So bright... so tired... why won’t you rest?', beat: 2.4, haste: 1.2, summon: { kind: 'snuffer', count: 2, level: 19 } },
    ],
    barks: {
      aggro: 'Shh... shh. Little lamp, it is so very late. Put it out, and sleep.',
      death: '...warm. Oh. I had forgotten warm. Goodnight, little lamp.',
      cloak: 'Hush now. Hush.',
      uncloak: 'Ah! Too bright... too bright...',
    },
  },
  thornqueen: {
    id: 'thornqueen', tier: 'boss', scale: 2.1, notice: 40, leash: 80, arena: 20,
    attacks: [
      basic('thornhound', 1.5),
      A('royalpounce', 'lunge', 'pounce', 1.0, 0.4, 0.2, 1.1, { range: 9, width: 1.1, marker: true, minDist: 3, maxDist: 11, cooldown: 6, next: 'royalpounce2', weight: 1.5 }),
      A('royalpounce2', 'lunge', 'pounce', 0.8, 0.4, 1.2, 1.1, { range: 8, width: 1.1, marker: true, scripted: true, exposed: true }),
      A('thornburst', 'volley', 'shake', 1.1, 0.1, 0.8, 0.8, { projectile: 'thorn', count: 14, spread: Math.PI * 2, speed: 13, minDist: 0, maxDist: 14, cooldown: 7 }),
      A('briarring', 'nova', 'briar', 1.4, 1.5, 1.0, 1.1, { radius: 16, wave: 7.5, jumpable: true, marker: true, armored: true, cooldown: 9, maxDist: 12, phase: 1 }),
      A('rosestorm', 'lob', 'shake', 1.2, 0.1, 0.8, 0.5, { projectile: 'thorn', speed: 12, radius: 2.4, marker: true, linger: 4, count: 5, spread: 6, minDist: 0, maxDist: 22, cooldown: 9, phase: 2 }),
      A('callhounds', 'summon', 'howl', 1.2, 0.2, 0.8, 0, { summons: 'thornhound', summonCount: 2, summonLevel: 19, summonMax: 2, cooldown: 26, phase: 1 }),
    ],
    phases: [
      { at: 0.66, bark: 'My hedge, my hounds, my ring. Come, children!', haste: 1.1, summon: { kind: 'thornhound', count: 2, level: 19 } },
      { at: 0.33, bark: 'Every rose has its thorns, little lamp. I have ALL of them.', haste: 1.25 },
    ],
    barks: { aggro: 'So you lit my heart-fire. How bold. How very bold.', death: 'The ring... is yours. Tend it kindly.' },
  },
};

export function bossDef(id: EliteId): BossDef {
  return BOSSES[id];
}

export function eliteKind(id: EliteId): EnemyId {
  return ELITES[id].kind;
}
