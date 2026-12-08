// The Unfinished Giant: fought through from his boots to the crown of his
// head. Each of the five landings holds a cold stone bowl and a guard that
// wakes when you step up; the rope lifts free themselves as you reach their
// tops, so a fall (or a defeat) never costs the whole climb. The Foreman waits
// on the crown, beside the old beacon. No timers and no punishing tricks.
import { GIANT, GIANT_FIRES, type GiantArena, type GiantArenaId } from '../world/giant';
import type { EnemyId } from '../data/roster';
import { GIANT_KEY } from '../sim/saves';
import type { Enemy } from './combat/types';
import type { Game, GameSystem } from './game';
import { rigLock } from './rigs';

const KEY = GIANT_KEY;
interface Saved { reached: GiantArenaId[]; cleared: GiantArenaId[] }

/** Who else stands guard on each landing, beside the wardens on their plinths. */
const COMPANY: Record<GiantArenaId, EnemyId[]> = {
  boots: [],
  knee: ['cobble', 'pelter'],
  palm: ['pelter', 'pelter', 'cobble'],
  shoulder: ['cobble', 'cobble', 'pelter'],
  crown: [],
};
const NAME: Record<GiantArenaId, string> = { boots: 'The Boots', knee: 'The Knee', palm: 'The Open Palm', shoulder: 'The Shoulder', crown: 'The Crown' };

interface Beat {
  arena: GiantArena;
  group: string;
  wardens: { x: number; y: number; z: number; yaw: number }[];
  mobs: Enemy[];
  /** where each stands guard: a warden's plinth (some sit on the way up, off the landing), else the landing */
  posts: Map<Enemy, { x: number; y: number; z: number; r: number }>;
  inside: boolean;
}

export class GiantClimb implements GameSystem {
  private saved: Saved = { reached: [], cleared: [] };
  private beats: Beat[] = [];
  private greeted = false;
  private t = 0;

  constructor(private g: Game) {
    this.load();
    // each warden belongs to the landing it stands nearest
    this.beats = GIANT.arenas.map((arena) => ({ arena, group: `giant:${arena.id}`, wardens: [], mobs: [], posts: new Map(), inside: false }));
    for (const w of GIANT.wardenSpots) {
      let best = this.beats[0], bd = 1e9;
      for (const b of this.beats) { const d = Math.hypot(w.x - b.arena.x, (w.y - b.arena.y) * 2, w.z - b.arena.z); if (d < bd) { bd = d; best = b; } }
      best.wardens.push(w);
    }
    // the lifts hang idle until you have stood at their tops
    for (const l of GIANT.lifts) rigLock(l.id, () => !this.saved.reached.includes(l.unlocksAt));

    // the wardens and their company stand on the Giant, not on the pit floor far below him
    const land = g.foes.groundAt;
    g.foes.groundAt = (x, y, z) => {
      const s = land(x, y, z);
      if (y < s + 3 || y > 320 || x < 118 || x > 218 || z < -198 || z > -104) return s;
      const d = g.physics.raycast(x, y + 1.3, z, 0, -1, 0, 7);
      return d < 7 ? y + 1.3 - d : y;
    };

    const boss = GIANT.bossSpot;
    g.trials.addLair('foreman', boss.x, boss.y + 0.1, boss.z, 11.5, 'giant');

    g.foes.combat.events.on('groupCleared', ({ group }) => {
      const b = this.beats.find((q) => q.group === group);
      if (!b || !b.mobs.length || this.saved.cleared.includes(b.arena.id)) return;
      b.mobs = [];
      this.saved.cleared.push(b.arena.id);
      this.save();
      const fire = g.world.fires.fires.get(GIANT_FIRES[this.beats.indexOf(b)]);
      if (b.arena.id !== 'crown') g.hud.banner('All quiet', NAME[b.arena.id], fire && !fire.lit ? 'Light the stone bowl' : '', false);
      g.audio.stinger('discover');
    });
    g.bus.on('playerDied', () => this.reset());
  }

  private load(): void {
    if (this.g.sim.newer) return; // a newer build's progress: not this one's to read or clear (sim.ts)
    try {
      const fresh = this.g.sim.level() <= 1 && !this.g.sim.hasFlag('got_first_flame');
      const raw = fresh ? null : localStorage.getItem(KEY);
      if (raw) { const s = JSON.parse(raw) as Partial<Saved> | null; const ids = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is GiantArenaId => typeof x === 'string') : []); this.saved = { reached: ids(s?.reached), cleared: ids(s?.cleared) }; }
      else if (fresh) localStorage.removeItem(KEY);
    } catch { /* private mode: nothing is kept */ }
  }

  private save(): void {
    if (this.g.sim.newer) return;
    try { localStorage.setItem(KEY, JSON.stringify(this.saved)); } catch { /* private mode */ }
  }

  /** Whoever is left goes back to their plinths, whole again. */
  private reset(): void {
    const c = this.g.foes.combat;
    for (const b of this.beats) if (b.mobs.length) { c.despawnGroup(b.group); b.mobs = []; b.posts.clear(); }
  }

  private wake(b: Beat): void {
    const g = this.g, c = g.foes.combat, a = b.arena;
    const lvl = Math.min(14, 12 + this.beats.indexOf(b) * 0.5) | 0;
    const landing = { x: a.x, y: a.y + 0.2, z: a.z, r: a.r };
    for (const w of b.wardens) {
      const m = c.spawn({ kind: 'stonewarden', level: lvl + 1, x: w.x, y: w.y, z: w.z, yaw: w.yaw, group: b.group, leash: 13, instant: true });
      b.mobs.push(m);
      // a plinth on the landing keeps the landing; one off it (on the sleeve steps) keeps its own ground
      const off = Math.hypot(w.x - a.x, w.z - a.z) > a.r;
      b.posts.set(m, off ? { x: w.x, y: w.y, z: w.z, r: 13 } : landing);
    }
    COMPANY[a.id].forEach((kind, i, all) => {
      const ang = (i / all.length) * Math.PI * 2 + a.x, r = a.r * 0.5;
      const m = c.spawn({ kind, level: lvl, x: a.x + Math.cos(ang) * r, y: a.y + 0.2, z: a.z + Math.sin(ang) * r, group: b.group, leash: 13 });
      b.mobs.push(m);
      b.posts.set(m, landing);
    });
  }

  update(dt: number): void {
    const g = this.g, p = g.player.pos;
    this.t += dt;
    // nothing to do far from the quarry
    if (Math.abs(p.x - 168) > 150 || Math.abs(p.z + 150) > 150) { if (this.beats.some((b) => b.mobs.length)) this.reset(); return; }
    const c = g.foes.combat;
    for (const b of this.beats) {
      const a = b.arena, d = Math.hypot(p.x - a.x, p.z - a.z), dy = p.y - a.y;
      const done = this.saved.cleared.includes(a.id);
      // the guard stands ready while you are anywhere on the climb below or beside it
      if (!done && !b.mobs.length && g.player.alive && d < 60 && Math.abs(dy) < 70) this.wake(b);
      // an enemy pushed off its post is set back on it rather than lost down the pit; never toward the
      // landing's middle for a warden whose plinth is elsewhere, or it is pulled off its way home for good
      // (PLAYTHROUGH-R1 problem 35: the palm's sleeve-step warden stood in "return" on the palm)
      for (const m of b.mobs) {
        if (m.state === 'dead') continue;
        const q = b.posts.get(m) ?? { x: a.x, y: a.y + 0.2, z: a.z, r: a.r };
        const md = Math.hypot(m.x - q.x, m.z - q.z);
        if (md > q.r + 5 || m.y < q.y - 4) { const k = Math.min(1, (q.r - 1) / Math.max(md, 0.01)); m.x = q.x + (m.x - q.x) * k; m.z = q.z + (m.z - q.z) * k; m.y = q.y; }
      }
      const inside = d < a.r + 0.5 && dy > -1.5 && dy < 6;
      if (inside && !b.inside) {
        if (!this.saved.reached.includes(a.id)) {
          this.saved.reached.push(a.id);
          this.save();
          const lift = GIANT.lifts.find((l) => l.unlocksAt === a.id);
          if (lift) g.bus.emit('toast', { text: 'A rope lift swings free below you: a quick way back up.', kind: 'good' });
        }
        if (a.id === 'boots' && !this.greeted && !this.saved.cleared.includes('crown')) {
          this.greeted = true;
          g.hud.banner('Boots to crown', 'The Unfinished Giant', done ? '' : 'The wardens wake', false);
        }
      }
      b.inside = inside;
      void c;
    }
  }
}
