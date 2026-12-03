// The loading screen's script half. The screen itself is in index.html (#boot), so it is on the
// first paint, before any module has loaded: a still of the title shot (public/loading-*.jpg, baked
// by tools/bake-loading.sh), the zone's name where the title writes it, a lore line or a tip, and a
// bar. This file moves the bar through the real stages of Game.create and lifts the screen once the
// game has drawn its first frames, so the title (the same shot, live) is what lies underneath.

export type BootStage = 'world' | 'physics' | 'folk' | 'light';

/** Where the bar stands as each stage begins (the code itself has loaded by the time this runs). */
const AT: Record<BootStage, [number, string]> = {
  world: [0.18, 'Raising the hills'],
  physics: [0.6, 'Setting the stones'],
  folk: [0.72, 'Waking the folk'],
  light: [0.88, 'Lighting the lamps'],
};

const boot = (): HTMLElement | null => document.getElementById('boot');
/** Two animation frames: the browser has painted what was just written. */
const painted = (): Promise<void> => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

/** Say a stage and let it paint before the (blocking) work behind it starts. */
export async function bootStage(id: BootStage): Promise<void> {
  const b = boot();
  if (!b) return;
  const [f, words] = AT[id];
  b.style.setProperty('--p', String(f));
  const now = b.querySelector('.b-now');
  if (now) now.textContent = words;
  await painted();
}

/** The game has drawn: fill the bar, then fade the still into the live picture under it. */
export async function bootDone(): Promise<void> {
  const b = boot();
  if (!b) return;
  b.style.setProperty('--p', '1');
  await painted();
  await painted();
  b.classList.add('out');
  setTimeout(() => b.remove(), 900);
}

export function bootFailed(err: unknown): void {
  const b = boot();
  const now = b?.querySelector('.b-now');
  if (now) now.textContent = 'The hills would not wake: ' + (err instanceof Error ? err.message : String(err));
  b?.classList.add('failed');
}
