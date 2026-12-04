// The zone-complete card: shown once, after the epilogue, when the last
// chapter is handed in. A sheet of parchment that sums the run up (time,
// level, fires, courses, bounties, secrets) and lets you keep playing.
import { COLLECTIBLES, COURSES, FIRES, type CourseId } from '../data/roster';
import type { Game } from '../game/game';
import { BOUNTIES } from '../sim/data/bounties';
import type { SaveData } from '../sim/state';
import './endcard.css';

export interface EndRow { label: string; value: string }
export interface EndStats {
  zone: string;
  rows: EndRow[];
  courses: { name: string; medal: string; best: string }[];
}

const MEDAL = ['No medal', 'Bronze', 'Silver', 'Gold'] as const;

/** "2 h 14 min", "38 min", "45 s". */
export function playedFor(sec: number): string {
  const s = Math.max(0, Math.floor(sec)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  if (h) return `${h} h ${m} min`;
  if (m) return `${m} min`;
  return `${s} s`;
}

/** What the card says, from the save alone. */
export function endCardStats(s: SaveData, chestTotal: number): EndStats {
  const fires = Object.keys(FIRES).length;
  const bounties = Object.keys(BOUNTIES).length;
  const finds = (Object.keys(COLLECTIBLES) as (keyof typeof COLLECTIBLES)[]);
  const found = finds.reduce((n, c) => n + (s.collectibles[c]?.length ?? 0), 0) + s.chests.length;
  const hidden = finds.reduce((n, c) => n + COLLECTIBLES[c].total, 0) + chestTotal;
  const courses = (Object.keys(COURSES) as CourseId[]).map((id) => {
    const r = s.courses[id], c = COURSES[id];
    const scored = 'scored' in c && c.scored;
    return {
      name: c.name,
      medal: r ? MEDAL[r.medal] : 'Not run',
      best: !r ? '' : scored ? `${Math.round(r.best)} pts` : `${r.best.toFixed(1)} s`,
    };
  });
  const medals = courses.filter((c) => c.medal !== 'Not run' && c.medal !== 'No medal').length;
  return {
    zone: 'Mossgate Hollow',
    rows: [
      { label: 'Time played', value: playedFor(s.playTime) },
      { label: 'Level', value: String(s.level) },
      { label: 'Fires lit', value: `${s.firesEverLit.length} / ${fires}` },
      { label: 'Course medals', value: `${medals} / ${courses.length}` },
      { label: 'Bounties claimed', value: `${s.bountiesClaimed.length} / ${bounties}` },
      { label: 'Secrets found', value: `${Math.min(found, hidden)} / ${hidden}` },
    ],
    courses,
  };
}

/** The card has to be read before it can be put away: nothing closes it for this long. */
export const END_CARD_HOLD_MS = 1000;

/**
 * Does this press put the card away? Only a fresh press (not a held key's
 * repeat) of Enter, Space or Esc, a second or more after the card came up, so
 * the press that read the last line of the epilogue cannot also close it.
 * `key` is null for a click or tap on "Keep playing".
 */
export function endCardCloses(ageMs: number, key: string | null, repeat = false): boolean {
  if (key !== null && key !== 'Enter' && key !== 'Escape' && key !== ' ') return false;
  return !repeat && ageMs >= END_CARD_HOLD_MS;
}

/** Read by the windows: while the card is up no window opens over it (windows.ts). */
export const END_CARD = { up: false };

/**
 * What the game is left as when the card is put away: running, with its HUD asked back (under a talk box still
 * up the windows keep it hidden until the talk is shut, hudhold.ts), and blocked only if the talk box is still
 * up under the card (a scene skipped with Esc can leave Wren greeting behind it). Not what it was when the card
 * came up: the talk box may have closed under the card since, and putting back its block then left a hero who
 * could not move with nothing on the screen.
 */
export function afterCard(windowsOpen: boolean): { paused: boolean; blocked: boolean; hidden: boolean } {
  return { paused: false, blocked: windowsOpen, hidden: false };
}

const esc = (t: string): string => t.replace(/[&<>"]/g, (c) => `&${({ '&': 'amp', '<': 'lt', '>': 'gt', '"': 'quot' } as Record<string, string>)[c]};`);

/** Put the card up over a paused game; "Keep playing" puts everything back. */
export function showEndCard(g: Game, chestTotal: number, done?: () => void): HTMLElement {
  const st = endCardStats(g.sim.state, chestTotal);
  const el = document.createElement('div');
  el.className = 'endcard';
  el.innerHTML = `<div class="ec-sheet" role="dialog" aria-label="Zone complete">
    <div class="ec-kicker">Zone complete</div>
    <h1 class="ec-zone">${esc(st.zone)}</h1>
    <p class="ec-line">Morning, all the way down.</p>
    <dl class="ec-rows">${st.rows.map((r) => `<div><dt>${esc(r.label)}</dt><dd>${esc(r.value)}</dd></div>`).join('')}</dl>
    <ul class="ec-courses">${st.courses.map((c) => `<li><span>${esc(c.name)}</span><b class="m${MEDAL.indexOf(c.medal as never)}">${esc(c.medal)}</b><i>${esc(c.best)}</i></li>`).join('')}</ul>
    <button class="ec-keep" type="button">Keep playing</button>
  </div>`;
  END_CARD.up = true;
  g.paused = true;
  g.input.blocked = true;
  g.input.unlockPointer();
  g.hud.hidden(true);
  g.ui.appendChild(el);
  requestAnimationFrame(() => el.classList.add('on'));
  const keep = el.querySelector<HTMLButtonElement>('.ec-keep')!;
  keep.focus({ preventScroll: true });
  const shownAt = performance.now();
  // a hook for the look: the button can be pressed from now on
  setTimeout(() => { keep.dataset.ready = '1'; }, END_CARD_HOLD_MS);
  let closed = false;
  const close = (): void => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKey, true);
    END_CARD.up = false;
    const to = afterCard(!!g.windows?.isOpen);
    g.paused = to.paused;
    g.input.blocked = to.blocked;
    g.hud.hidden(to.hidden);
    el.classList.remove('on');
    setTimeout(() => el.remove(), 350);
    done?.();
  };
  const onKey = (e: KeyboardEvent): void => {
    // no key reaches the game or the windows behind the card (M opened the map over it, and the map's close
    // then put back a paused game; a number key took a talk row under it)
    e.stopPropagation();
    if (e.key !== 'Enter' && e.key !== 'Escape' && e.key !== ' ') return;
    e.preventDefault();
    if (endCardCloses(performance.now() - shownAt, e.key, e.repeat)) close();
  };
  keep.addEventListener('click', (e) => {
    if (endCardCloses(performance.now() - shownAt, null)) close();
    else e.preventDefault();
  });
  window.addEventListener('keydown', onKey, true);
  return el;
}
