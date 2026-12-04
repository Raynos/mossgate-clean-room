// Scripted wave fights: the Thornring, Mistfall beacon defences, the snuffer
// raid on the Hollow. An Encounter spawns each Wave on a ring round a centre
// point, waits for the group to be cleared, then runs the next.
import { Bus } from '../../core/events';
import { THORNRING, type EliteId, type EnemyId, type FireId } from '../../data/roster';
import { TUNING, type CombatWorld } from './world';
import type { CombatEnv, PlayerTarget, Wave } from './types';

export interface EncounterEvents {
  waveStarted: { index: number; total: number; bark?: string };
  waveCleared: { index: number; total: number };
  done: { waves: number };
  failed: { index: number };
}

export interface EncounterOpts {
  waves: Wave[];
  x: number; y: number; z: number;
  /** spawn ring radius (default 11 m) */
  radius?: number;
  /** group tag for the spawns (default a unique 'enc:<n>') */
  group?: string;
  /** seconds between a clear and the next wave when the wave gives none (default 3) */
  delay?: number;
}

/** How far past the spawn ring a hold's foes may go (its pen). */
export const PEN_MARGIN = 1;
/** Steps the walk from a hold's centre out to a spawn point takes. */
const HOLD_STEP = 0.5;

/**
 * Where a foe would stand at (x,z) if it walked there from the hold's centre
 * on the hold's own floor, or null if it cannot: every step no steeper than a
 * foe can climb, never off an edge, and the floor under each step a real one
 * (asked from two heights it gives the same answer, where a platform's
 * fallback hands back the height it was asked from). The Giant's Head beacon
 * sits on his crown, a deck in the air: a point off it is no ground at all.
 */
export function holdFloor(env: CombatEnv, cx: number, cy: number, cz: number, x: number, z: number): number | null {
  const real = (px: number, py: number, pz: number): number | null => {
    const a = env.ground(px, py + 1.5, pz), b = env.ground(px, py + 2.5, pz);
    return Number.isFinite(a) && Math.abs(a - b) < 0.05 ? a : null;
  };
  let y = real(cx, cy, cz) ?? cy;
  const dx = x - cx, dz = z - cz, d = Math.sqrt(dx * dx + dz * dz);
  const n = Math.max(1, Math.ceil(d / HOLD_STEP)), step = d / n;
  for (let i = 1; i <= n; i++) {
    const g = real(cx + (dx * i) / n, y, cz + (dz * i) / n);
    if (g === null || Math.abs(g - y) > 0.03 + step * TUNING.maxSlopeTan) return null;
    y = g;
  }
  return y;
}

export type EncounterState = 'ready' | 'running' | 'done' | 'failed';

let encSeq = 1;

export class Encounter {
  readonly events = new Bus<EncounterEvents>();
  readonly group: string;
  state: EncounterState = 'ready';
  /** index of the current (or next pending) wave */
  index = -1;
  /** seconds until the pending wave spawns (when > 0) */
  wait = 0;
  private pending = false;
  private off: (() => void) | null = null;
  private readonly radius: number;
  private readonly delay: number;

  constructor(readonly world: CombatWorld, readonly opts: EncounterOpts) {
    this.group = opts.group ?? `enc:${encSeq++}`;
    this.radius = opts.radius ?? 11;
    this.delay = opts.delay ?? 3;
  }

  get total(): number {
    return this.opts.waves.length;
  }

  start(): void {
    if (this.state === 'running') return;
    this.state = 'running';
    this.index = 0;
    this.pending = true;
    this.wait = this.opts.waves[0]?.delay ?? 0;
    this.off = this.world.events.on('groupCleared', (e) => {
      if (e.group === this.group) this.onCleared();
    });
    if (this.wait <= 0) this.spawnWave();
  }

  /** Call every frame after world.update(). */
  update(dt: number, player: PlayerTarget): void {
    if (this.state !== 'running') return;
    if (!player.alive || this.world.sim.isDead()) {
      this.fail();
      return;
    }
    if (this.pending) {
      this.wait -= dt;
      if (this.wait <= 0) this.spawnWave();
    }
  }

  /** Stops and removes every spawn (leaving the arena, a cutscene). */
  abort(): void {
    this.unhook();
    this.world.despawnGroup(this.group);
    if (this.state === 'running') this.state = 'ready';
  }

  private fail(): void {
    const index = this.index;
    this.unhook();
    this.world.despawnGroup(this.group);
    this.state = 'failed';
    this.events.emit('failed', { index });
  }

  private unhook(): void {
    this.off?.();
    this.off = null;
    this.pending = false;
  }

  private onCleared(): void {
    if (this.state !== 'running' || this.pending) return;
    const total = this.total;
    this.events.emit('waveCleared', { index: this.index, total });
    if (this.index >= total - 1) {
      this.unhook();
      this.state = 'done';
      this.events.emit('done', { waves: total });
      return;
    }
    this.index++;
    this.pending = true;
    this.wait = this.opts.waves[this.index].delay ?? this.delay;
  }

  private spawnWave(): void {
    this.pending = false;
    const wave = this.opts.waves[this.index];
    const env = this.world.env;
    const { x, y, z } = this.opts;
    let n = 0;
    for (const s of wave.spawns) n += s.count;
    const base = env.rng() * Math.PI * 2;
    let i = 0;
    let eliteRing = 0;
    for (const s of wave.spawns) {
      for (let c = 0; c < s.count; c++) {
        let a: number, r: number;
        if (s.elite) {
          // elites stride in from the far side, closer in
          a = base + Math.PI + eliteRing++ * 1.3;
          r = this.radius * 0.7;
        } else {
          a = base + (i++ / Math.max(1, n)) * Math.PI * 2 + (env.rng() - 0.5) * 0.4;
          r = this.radius * (0.85 + env.rng() * 0.1);
        }
        const at = this.place(a, r);
        this.world.spawn({
          kind: s.kind, elite: s.elite, level: s.level, tier: s.tier, x: at.x, y: at.y, z: at.z,
          group: this.group, relentless: true, pen: { x, z, r: this.radius + PEN_MARGIN },
        });
      }
    }
    this.events.emit('waveStarted', { index: this.index, total: this.total, ...(wave.bark ? { bark: wave.bark } : {}) });
    // an empty wave clears at once
    if (n === 0) this.onCleared();
  }

  /**
   * A spawn point on the hold's own floor near bearing a, radius r: the point
   * itself if a foe could walk there from the centre, else the nearest bearing
   * either side that it could, else closer in, else the centre.
   */
  private place(a: number, r: number): { x: number; y: number; z: number } {
    const { x, y, z } = this.opts, env = this.world.env;
    for (let rr = r; rr > 1.5; rr *= 0.75) {
      for (let k = 0; k < 12; k++) {
        const b = a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.26;
        const px = x + Math.sin(b) * rr, pz = z + Math.cos(b) * rr;
        const g = holdFloor(env, x, y, z, px, pz);
        if (g !== null) return { x: px, y: g, z: pz };
      }
    }
    return { x, y: holdFloor(env, x, y, z, x, z) ?? y, z };
  }
}

// ---------------------------------------------------------------- wave tables
type S = Wave['spawns'][number];
const k = (kind: EnemyId, count: number, level: number, tier?: S['tier']): S => ({ kind, count, level, ...(tier ? { tier } : {}) });
const e = (elite: EliteId, level: number): S => ({ elite, count: 1, level });

/** The Thornring on the downs: three rings of five waves (levels from THORNRING). Ring 3's last wave is the Thorn Queen. */
export const THORNRING_WAVES: Wave[][] = (() => {
  const [l1, l2, l3] = THORNRING.levels;
  return [
    [
      { bark: 'The thorns close round. Hold the flame!', spawns: [k('mossling', 4, l1 - 1), k('burrback', 2, l1 - 1)], delay: 2 },
      { spawns: [k('thornhound', 3, l1), k('snuffer', 2, l1 - 1)] },
      { spawns: [k('bogtoad', 2, l1), k('wisp', 2, l1), k('gloomling', 3, l1 - 1)] },
      { spawns: [k('cobble', 1, l1), k('pelter', 3, l1), k('thornhound', 1, l1, 'rare')] },
      { bark: 'Something big pushes through the hedge...', spawns: [e('brindle', l1), k('thornhound', 2, l1 - 1)], delay: 4 },
    ],
    [
      { bark: 'The ring widens. The thorns grow taller.', spawns: [k('thornhound', 4, l2 - 1), k('pelter', 2, l2 - 1)], delay: 2 },
      { spawns: [k('galecrow', 2, l2), k('torram', 1, l2), k('mossling', 4, l2 - 1)] },
      { spawns: [k('bogle', 3, l2), k('glowmoth', 2, l2)] },
      { spawns: [k('stonewarden', 1, l2), k('cobble', 1, l2), k('wisp', 3, l2 - 1)] },
      { bark: 'A bell rings out over the downs.', spawns: [e('bellwether', l2), k('torram', 1, l2 - 1), k('galecrow', 2, l2 - 1)], delay: 4 },
    ],
    [
      { bark: 'The last ring. The heart-fire roars.', spawns: [k('thornhound', 5, l3 - 1), k('bogle', 2, l3 - 1)], delay: 2 },
      { spawns: [k('hushling', 3, l3 - 1), k('roadbogle', 2, l3), k('wisp', 2, l3 - 1)] },
      { spawns: [k('stonewarden', 2, l3), k('galecrow', 2, l3 - 1), k('pelter', 2, l3)] },
      { spawns: [k('torram', 2, l3), k('bogle', 1, l3, 'rare'), k('glowmoth', 3, l3 - 1)] },
      { bark: 'The hedge parts like a curtain. She is here.', spawns: [e('thornqueen', l3), k('thornhound', 2, l3 - 1)], delay: 5 },
    ],
  ];
})();

/** The Thorn Queen on her own, for a rematch at the Thornring's heart. */
export const THORN_QUEEN_WAVES: Wave[] = [
  { bark: 'The Thorn Queen wakes.', spawns: [e('thornqueen', 20)], delay: 2 },
];

/** Mistfall: hold each beacon against the snuffers (levels 17–18). Snuffers go straight for the beacon's flame. */
export const MISTFALL_BEACON_WAVES: Record<'beacon_bog' | 'beacon_quarry' | 'beacon_downs' | 'beacon_ridge', Wave[]> & Partial<Record<FireId, Wave[]>> = {
  beacon_bog: [
    { bark: 'Shapes in the mist, making for the beacon!', spawns: [k('snuffer', 4, 17)], delay: 2 },
    { spawns: [k('snuffer', 3, 17), k('wisp', 2, 17), k('bogtoad', 1, 17)] },
    { bark: 'Hushlings! Keep them off the flame!', spawns: [k('snuffer', 3, 18), k('hushling', 2, 18)] },
  ],
  beacon_quarry: [
    { bark: 'They’re climbing the Giant’s Head!', spawns: [k('snuffer', 4, 17)], delay: 2 },
    { spawns: [k('snuffer', 3, 17), k('pelter', 2, 17)] },
    { spawns: [k('snuffer', 4, 18), k('hushling', 2, 18), k('cobble', 1, 17)] },
  ],
  beacon_downs: [
    { bark: 'The barrows breathe out mist, and snuffers with it.', spawns: [k('snuffer', 4, 17), k('bogle', 1, 17)], delay: 2 },
    { spawns: [k('snuffer', 4, 17), k('hushling', 1, 18)] },
    { spawns: [k('snuffer', 3, 18), k('hushling', 2, 18), k('snuffer', 1, 18, 'rare')] },
  ],
  beacon_ridge: [
    { bark: 'The last beacon. Every snuffer in the hills is coming.', spawns: [k('snuffer', 5, 17)], delay: 2 },
    { spawns: [k('snuffer', 4, 17), k('galecrow', 2, 17)] },
    { spawns: [k('snuffer', 4, 18), k('hushling', 2, 18)] },
    { bark: 'Snipwick! And he’s brought the whole company!', spawns: [e('snipwick', 18), k('snuffer', 3, 18)], delay: 4 },
  ],
};

/** The snuffer raid on the Hollow, scaled to the player's level (never below the level-4 base). */
export function snufferRaidWaves(playerLevel: number): Wave[] {
  const up = Math.max(0, Math.min(16, Math.floor(playerLevel) - 4));
  const L = (n: number): number => n + up;
  return [
    { bark: 'Snuffers at the gate! They’re after the braziers!', spawns: [k('snuffer', 3, L(3))], delay: 2 },
    { spawns: [k('snuffer', 3, L(4)), k('mossling', 2, L(3))] },
    { bark: 'There’s a big brass one leading them!', spawns: [k('snuffer', 3, L(4)), k('snuffer', 1, L(5), 'rare')] },
  ];
}

export const SNUFFER_RAID_WAVES: Wave[] = snufferRaidWaves(4);
