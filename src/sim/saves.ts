// Where the game keeps things in the browser, and the keys it once used (docs/SAVES.md).
// Pure: storage is handed in.
//
// One save (SAVE_KEY) holds progress, the world stamp it was written in and the last
// safe spot the hero stood on. Four side slots hold progress that is written more often
// or by its own system; they belong to the save and go with it. Settings are a
// preference and outlive every save.
import { HALF } from '../world/layout';
import type { KeyValueStorage } from './sim';

/** Bump with any change to the saved progress's shape; a save of any other version is dropped. */
export const SAVE_VERSION = 2;
export const SAVE_KEY = 'mossgate.save.v2';
export const QUESTS_KEY = 'mossgate.quests.v2';
export const TRIALS_KEY = 'mossgate.trials.v2';
export const GIANT_KEY = 'mossgate.giant.v2';
export const SPLITS_KEY = 'mossgate.courseSplits.v2';
/** Everything that is part of one game's progress: dropped together, never half of it. */
export const PROGRESS_KEYS = [SAVE_KEY, QUESTS_KEY, TRIALS_KEY, GIANT_KEY, SPLITS_KEY] as const;
/** A preference, not progress: kept through every nuke and Start over. */
export const SETTINGS_KEY = 'mossgate.settings.v1';

/**
 * What the builds before the save fix wrote (V1, V2 and V3 of the showcase): a save with no
 * world stamp, a raw "where" position, and the side slots that went with them. Removed once at
 * boot, before anything reads a save, so every player starts clean on this build.
 */
export const LEGACY_KEYS = [
  'mossgate.save.v1', 'mossgate.where.v1', 'mossgate.quests.v1',
  'mossgate.trials.v1', 'mossgate.giant.v1', 'mossgate.courseSplits.v1',
] as const;

function removeAll(storage: KeyValueStorage | null | undefined, keys: readonly string[]): string[] {
  const gone: string[] = [];
  if (!storage) return gone;
  for (const k of keys) {
    try {
      if (storage.getItem(k) !== null) { storage.removeItem(k); gone.push(k); }
    } catch { /* blocked storage: nothing to remove */ }
  }
  return gone;
}

/** Remove the old builds' saves (only this room's own keys). Returns the keys that were there. */
export function nukeLegacySaves(storage: KeyValueStorage | null | undefined): string[] {
  return removeAll(storage, LEGACY_KEYS);
}

/** Drop this game's progress: the save and every side slot that belongs to it. */
export function dropProgress(storage: KeyValueStorage | null | undefined): string[] {
  return removeAll(storage, PROGRESS_KEYS);
}

/** Where the hero last stood on open ground: feet position and facing. */
export interface SavedSpot { x: number; y: number; z: number; yaw: number }

/** A saved spot, if it is one: four finite numbers, inside the world. Anything else is no spot. */
export function parseSpot(v: unknown): SavedSpot | null {
  if (typeof v !== 'object' || v === null) return null;
  const r = v as Record<string, unknown>;
  const n = (k: string) => (typeof r[k] === 'number' && Number.isFinite(r[k]) ? (r[k] as number) : null);
  const x = n('x'), y = n('y'), z = n('z'), yaw = n('yaw') ?? 0;
  if (x === null || y === null || z === null) return null;
  if (Math.abs(x) > HALF || Math.abs(z) > HALF || y < -100 || y > 1000) return null;
  return { x, y, z, yaw };
}
