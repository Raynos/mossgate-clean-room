// Player settings: stored in localStorage['mossgate.settings.v1'] and applied
// to input, audio and the renderer. Parsing is forgiving of junk.
import type { Volumes } from '../audio/audio';
import type { Game } from '../game/game';
import type { Settings as InputSettings } from '../game/input';
import { QUALITY } from '../render/engine';

export const SETTINGS_KEY = 'mossgate.settings.v1';
export type QualityName = 'low' | 'med' | 'high';

export interface StoredSettings {
  input: InputSettings;
  volume: Volumes;
  /** null until the player picks one: the game keeps its own default. */
  quality: QualityName | null;
}

export function defaultSettings(): StoredSettings {
  return {
    input: { sensTouch: 1, sensMouse: 1, sensAim: 1, invertY: false, aimAssist: true, gyro: false },
    volume: { master: 0.8, music: 0.6, sfx: 0.8, ambience: 0.7 },
    quality: null,
  };
}

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, def: number, lo: number, hi: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def);
const bool = (v: unknown, def: boolean): boolean => (typeof v === 'boolean' ? v : def);

/** Accepts anything (a JSON string, null, garbage) and returns valid settings. */
export function parseSettings(raw: unknown): StoredSettings {
  const s = defaultSettings();
  let v: unknown = raw;
  if (typeof raw === 'string') {
    try { v = JSON.parse(raw); } catch { return s; }
  }
  if (!isRec(v)) return s;
  if (isRec(v.input)) {
    const i = v.input, d = s.input;
    d.sensTouch = num(i.sensTouch, d.sensTouch, 0.3, 3);
    d.sensMouse = num(i.sensMouse, d.sensMouse, 0.3, 3);
    d.sensAim = num(i.sensAim, d.sensAim, 0.3, 3);
    d.invertY = bool(i.invertY, d.invertY);
    d.aimAssist = bool(i.aimAssist, d.aimAssist);
    d.gyro = bool(i.gyro, d.gyro);
  }
  if (isRec(v.volume)) {
    const o = v.volume, d = s.volume;
    d.master = num(o.master, d.master, 0, 1);
    d.music = num(o.music, d.music, 0, 1);
    d.sfx = num(o.sfx, d.sfx, 0, 1);
    d.ambience = num(o.ambience, d.ambience, 0, 1);
  }
  if (v.quality === 'low' || v.quality === 'med' || v.quality === 'high') s.quality = v.quality;
  return s;
}

export function loadSettings(): StoredSettings {
  try { return parseSettings(localStorage.getItem(SETTINGS_KEY)); } catch { return defaultSettings(); }
}

export function saveSettings(s: StoredSettings): void {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch { /* private mode: settings last this session */ }
}

/** Push settings into the running game. */
export function applySettings(g: Game, s: StoredSettings, quality = true): void {
  Object.assign(g.input.settings, s.input);
  g.audio.setVolumes(s.volume);
  if (quality && s.quality) g.engine.setQuality(QUALITY[s.quality]);
}

/** The quality the renderer is running now, as a name. */
export function currentQuality(g: Game): QualityName {
  return g.engine.quality.name;
}
