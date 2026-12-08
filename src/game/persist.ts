// Small save helpers for the world layer: the quest log's own save slot, and
// a debounce so bursts of events write once. Pure: no DOM, storage is handed in.
import { QUESTS_KEY } from '../sim/saves';
import type { KeyValueStorage } from '../sim/sim';

// the quest log's own slot: part of the save's progress, dropped with it (src/sim/saves.ts)
export { QUESTS_KEY };

export function readJson(storage: KeyValueStorage | null | undefined, key: string): unknown {
  if (!storage) return undefined;
  try {
    const raw = storage.getItem(key);
    return raw === null ? undefined : (JSON.parse(raw) as unknown);
  } catch {
    return undefined;
  }
}

export function writeJson(storage: KeyValueStorage | null | undefined, key: string, value: unknown): boolean {
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Collects pokes and says "now" once, `delay` seconds after the last one (or `max` after the first). */
export class Debounce {
  private wait = -1;
  private since = 0;
  constructor(readonly delay: number, readonly max = delay * 4) {}
  get pending(): boolean { return this.wait >= 0; }
  poke(): void {
    if (this.wait < 0) this.since = 0;
    this.wait = this.delay;
  }
  /** Advance; true on the tick the write should happen. */
  tick(dt: number): boolean {
    if (this.wait < 0) return false;
    this.wait -= dt;
    this.since += dt;
    if (this.wait <= 0 || this.since >= this.max) { this.wait = -1; return true; }
    return false;
  }
  cancel(): void { this.wait = -1; }
}

/** Anything that saves like the quest log. */
export interface Snapshotting { serialize(): unknown; restore(raw: unknown): void }

/**
 * Keeps the quest log in its own slot and mirrors it into the sim's save, so
 * either copy brings it back. The slot is read first: it is written on every
 * quest event, the sim only every half minute.
 */
export class QuestStore {
  readonly debounce = new Debounce(0.6, 3);
  constructor(
    private log: Snapshotting,
    private storage: KeyValueStorage | null | undefined,
    private mirror: { quests: unknown } | null = null,
  ) {}

  /** Restore at boot. Returns where it came from. */
  boot(): 'slot' | 'sim' | 'fresh' {
    const own = readJson(this.storage, QUESTS_KEY);
    if (own && typeof own === 'object') { this.log.restore(own); return 'slot'; }
    const sim = this.mirror?.quests;
    if (sim && typeof sim === 'object') { this.log.restore(sim); return 'sim'; }
    return 'fresh';
  }

  /** Something changed: write soon. */
  poke(): void { this.debounce.poke(); }

  tick(dt: number): void { if (this.debounce.tick(dt)) this.flush(); }

  flush(): void {
    this.debounce.cancel();
    const snap = this.log.serialize();
    if (this.mirror) this.mirror.quests = snap;
    writeJson(this.storage, QUESTS_KEY, snap);
  }
}
