// The pause menu: resume, settings (look, sound, pictures), a controls
// cheat-sheet for the layout in use, saving and starting over.
import { returnToRoad } from '../game/roadback';
import { QUALITY } from '../render/engine';
import { ICON, WICON } from './icons';
import { esc, header, stepId, tabs, Win, type Mode, type TapKind, type WinHost } from './win-kit';
import { applySettings, currentQuality, loadSettings, saveSettings, type QualityName, type StoredSettings } from './win-settings';

type Tab = 'settings' | 'controls' | 'game';
type SensKey = 'sensTouch' | 'sensMouse' | 'sensAim';
type VolKey = 'master' | 'music' | 'sfx' | 'ambience';
type TogKey = 'invertY' | 'aimAssist' | 'gyro';

const QUALITIES: [QualityName, string][] = [['low', 'Low'], ['med', 'Medium'], ['high', 'High']];

/** The controls cheat-sheet rows for a layout: [keys or gesture, what it does]. */
export function controlsFor(mode: Mode): [string, string][] {
  if (mode === 'desktop') {
    return [
      ['W A S D', 'Walk about'], ['Mouse', 'Look about, with your weapon out'], ['Ctrl', 'Sprint'],
      ['Left click', 'Light attack, again for the chain; hold for a heavy'],
      ['Left click', 'On a prompt with no foe near: talk, light, open'],
      ['Right click', 'Aim your ranged weapon (a heavy attack if you have none)'], ['Q', 'Weapon skill'],
      ['R', 'Draw or put away your ranged weapon'], ['Space', 'Jump'], ['Shift', 'Dodge roll'], ['F', 'Ride your boar'],
      ['E', 'Talk, light, open, pick up'], ['1  2', 'Quick items'], ['Wheel', 'Camera closer or further'],
      ['X', 'Put your weapon away, or draw it. Away, the mouse is free'],
      ['Right drag', 'Look about, with your weapon away'],
      ['Click', 'With your weapon away: walk to a person or thing and use it'],
      ['Hold Alt', 'A free mouse for the buttons on screen'],
      ['1 to 9', 'Pick a line when talking'], ['E  Space  Enter', 'Go on, or take the lit line'],
      ['Up  Down', 'Move through lines, shelves and notices'], ['Tab', 'Buy or sell, at a shop'],
      ['B', 'Pack'], ['J', 'Quests'], ['M', 'Map'], ['C', 'Character'],
      ['Esc', 'This menu, back a step, or leave a talk'],
    ];
  }
  const left = mode === 'portrait' ? 'lower half, left side' : 'left side';
  return [
    ['Left thumb', `Walk: put it down anywhere on the ${left}`], ['Right thumb', 'Drag anywhere else to look about'],
    ['Big button', 'Tap to attack, keep tapping for the chain'], ['Hold it', 'Charge a heavy attack'], ['Flame button', 'Weapon skill'],
    ['Swap', 'Draw or put away your ranged weapon'], ['While aiming', 'Drag the fire button to aim and loose on release'],
    ['Jump · Roll', 'Jump, and dodge out of harm’s way'], ['Boar', 'Ride, once you have a boar'],
    ['Hand', 'Talk, light, open, pick up'], ['Bottom buttons', 'Quick items'],
    ['Top row', 'Pack, quests, map, character and this menu'], ['Minimap', 'Tap it for the big map'],
  ];
}

export class MenuWin extends Win {
  private tab: Tab = 'settings';
  private s: StoredSettings;
  private resetStep = 0;
  private note = '';
  /** why the road would not take the hero back just now */
  private roadNote = '';

  constructor(host: WinHost) {
    super(host, 'menu');
    this.s = loadSettings();
    // what the game is actually running (input may have been changed elsewhere)
    Object.assign(this.s.input, this.g.input.settings);
    this.el.classList.add('wx-pause');
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', 'Paused');
  }

  protected html(): string {
    const strip = tabs([['settings', 'Settings'], ['controls', 'Controls'], ['game', 'Your game']], this.tab);
    const body = this.tab === 'settings' ? this.settings() : this.tab === 'controls' ? this.controls() : this.game();
    return header(this.mode, '<h2>Paused</h2>', '', strip) +
      `<div class="body"><div class="scroll">${body}</div></div>` +
      `<div class="acts"><div class="btn green" data-t="close">Resume</div></div>`;
  }

  private rng(group: 'input' | 'volume', key: SensKey | VolKey, label: string, min: number, max: number, step: number): string {
    const v = group === 'input' ? this.s.input[key as SensKey] : this.s.volume[key as VolKey];
    return `<div class="rng"><label>${label}</label><input type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-g="${group}" data-k="${key}" aria-label="${label}"><output>${this.fmtVal(group, v)}</output></div>`;
  }

  private fmtVal(group: string, v: number): string {
    return group === 'input' ? `${v.toFixed(1)}×` : `${Math.round(v * 100)}%`;
  }

  private tog(key: TogKey, label: string, hint: string): string {
    const on = this.s.input[key];
    return `<div class="wx-set" data-t="tog" data-k="${key}" role="switch" aria-checked="${on}"><div class="t"><b>${label}</b><small>${hint}</small></div><div class="tog${on ? ' on' : ''}"></div></div>`;
  }

  private settings(): string {
    const touch = this.mode !== 'desktop' || this.g.input.touch;
    const q = this.s.quality ?? currentQuality(this.g);
    return `<h5>Looking about</h5>` +
      (touch ? this.rng('input', 'sensTouch', 'Thumb look', 0.3, 3, 0.1) : '') +
      (this.mode === 'desktop' ? this.rng('input', 'sensMouse', 'Mouse look', 0.3, 3, 0.1) : '') +
      this.rng('input', 'sensAim', 'While aiming', 0.3, 3, 0.1) +
      this.tog('invertY', 'Invert up and down', 'Push up to look down, like a flight stick') +
      this.tog('aimAssist', 'Aim assist', 'Nudges your swings and shots towards foes') +
      (touch ? this.tog('gyro', 'Tilt to aim', 'Steer your aim by tilting the phone while aiming') : '') +
      `<h5 class="wx-gap">Sound</h5>` +
      this.rng('volume', 'master', 'Everything', 0, 1, 0.05) +
      this.rng('volume', 'music', 'Music', 0, 1, 0.05) +
      this.rng('volume', 'sfx', 'Effects', 0, 1, 0.05) +
      this.rng('volume', 'ambience', 'Birds and breeze', 0, 1, 0.05) +
      `<h5 class="wx-gap">Pictures</h5><div class="wx-seg">${QUALITIES.map(([id, label]) => `<div class="btn ${q === id ? 'green' : 'plain'}" data-t="q" data-v="${id}">${q === id ? ICON.check : ''}${label}</div>`).join('')}</div>` +
      `<p class="muted wx-note">Lower is kinder to older phones and warm pockets.</p>`;
  }

  private controls(): string {
    const name = this.mode === 'desktop' ? 'Keyboard and mouse' : this.mode === 'portrait' ? 'Phone, held upright' : 'Phone, on its side';
    return `<h5>${name}</h5>` + controlsFor(this.mode).map(([k, v]) => `<div class="kv wx-ctl"><span class="wx-key">${esc(k)}</span><span>${esc(v)}</span></div>`).join('');
  }

  private game(): string {
    const reset = this.resetStep === 0
      ? `<div class="btn plain" data-t="reset">Start over</div>`
      : `<p class="bad wx-msg">This forgets everything: every fire, every friend, every acorn. It cannot be undone.</p><div class="wx-seg"><div class="btn red" data-t="reset">Yes, start over</div><div class="btn plain" data-t="keep">Keep my game</div></div>`;
    return `<h5>Saving</h5><p class="wx-note">The game saves itself every half a minute, and whenever you put the phone down.</p>` +
      `<div class="wx-seg"><div class="btn" data-t="save">${WICON.save}Save now</div></div>` +
      (this.note ? `<p class="good wx-msg">${esc(this.note)}</p>` : '') +
      `<h5 class="wx-gap">Stuck?</h5><p class="wx-note">Unstuck sets you down on the nearest open ground; press it again to wake by your fire. Or take the nearest road.</p>` +
      `<div class="wx-seg"><div class="btn plain" data-t="unstuck">Unstuck</div><div class="btn plain" data-t="road">Return to the road</div></div>` +
      (this.roadNote ? `<p class="bad wx-msg">${esc(this.roadNote)}</p>` : '') +
      `<h5 class="wx-gap">Start over</h5>${reset}` +
      `<h5 class="wx-gap">Thank you</h5><p class="wx-flav">Mossgate Hollow. Lit by three.js, held together with Rapier, written in Alegreya and Nunito, and grown slowly, like moss.</p>`;
  }

  private controlsInOrder(): HTMLElement[] {
    return [...this.el.querySelectorAll<HTMLElement>('[data-t], input[type=range]')];
  }

  private focusId(control: HTMLElement): string {
    const { t, id, k, v, g } = control.dataset;
    return [t, id, k, v, g, control.classList.contains('x')].join(':');
  }

  focusStart(): void {
    this.el.querySelector<HTMLElement>('.tab.on')?.focus();
  }

  override render(): void {
    const previous = document.activeElement;
    const focusId = previous instanceof HTMLElement && this.el.contains(previous) ? this.focusId(previous) : null;
    super.render();
    if (focusId) {
      const control = this.controlsInOrder().find(candidate => this.focusId(candidate) === focusId);
      if (control) control.focus({ preventScroll: true });
      else this.focusStart();
    }
  }

  keyboard(event: KeyboardEvent): boolean {
    const active = document.activeElement;
    const focused = active instanceof HTMLElement && this.el.contains(active) ? active : null;
    if (event.code === 'Tab') {
      stepId(this.controlsInOrder(), focused, event.shiftKey ? -1 : 1)?.focus();
      return true;
    }
    if (focused?.matches('input[type=range]')) return false;
    if (!event.repeat && focused?.dataset.t && ['Enter', 'NumpadEnter', 'Space'].includes(event.code)) {
      if (this.tapped(focused, 'tap') !== 'quiet') this.host.sfx('ui_tap');
    }
    return true;
  }

  protected override mounted(): void {
    for (const control of this.controlsInOrder()) {
      if (!control.dataset.t) continue;
      control.tabIndex = 0;
      if (!control.hasAttribute('role')) control.setAttribute('role', 'button');
      if (control.dataset.t === 'tab') control.setAttribute('aria-pressed', String(control.classList.contains('on')));
    }
    for (const inp of this.el.querySelectorAll<HTMLInputElement>('input[type=range]')) {
      const out = inp.nextElementSibling as HTMLElement | null;
      inp.addEventListener('input', () => {
        const v = Number(inp.value), grp = inp.dataset.g!, k = inp.dataset.k!;
        if (grp === 'input') this.s.input[k as SensKey] = v; else this.s.volume[k as VolKey] = v;
        if (out) out.textContent = this.fmtVal(grp, v);
        applySettings(this.g, this.s, false);
      });
      inp.addEventListener('change', () => { saveSettings(this.s); if (inp.dataset.g === 'volume') this.g.sfx('ui_tap'); });
    }
  }

  override back(): boolean {
    if (!this.resetStep) return false;
    this.resetStep = 0;
    this.render();
    return true;
  }

  protected onTap(t: HTMLElement, _k: TapKind): void | 'quiet' {
    switch (t.dataset.t) {
      case 'tab': this.tab = t.dataset.id as Tab; this.resetStep = 0; this.note = ''; break;
      case 'tog': {
        const k = t.dataset.k as TogKey;
        const want = !this.s.input[k];
        if (k === 'gyro' && want) {
          const DOE = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent;
          if (DOE && typeof DOE.requestPermission === 'function') {
            DOE.requestPermission().then((r) => this.setTog(k, r === 'granted')).catch(() => this.setTog(k, false));
            return;
          }
        }
        this.setTog(k, want);
        return;
      }
      case 'q': {
        const v = t.dataset.v as QualityName;
        this.s.quality = v;
        this.g.engine.setQuality(QUALITY[v]);
        saveSettings(this.s);
        break;
      }
      case 'save': this.g.sim.save(); this.note = 'Saved. The hills will keep.'; this.g.sfx('ui_equip'); this.render(); return 'quiet';
      case 'reset':
        if (this.resetStep === 0) { this.resetStep = 1; break; }
        this.g.sim.reset();
        location.reload();
        return;
      case 'keep': this.resetStep = 0; break;
      case 'unstuck': {
        // the nearest open ground, or a second press for the fire (src/game/unstuck.ts); the menu closes on the way
        const why = this.g.unstuck ? this.g.unstuck.press() : 'Not now.';
        this.roadNote = why ?? '';
        if (why === null) { this.g.sfx('ui_equip'); this.host.close(); return 'quiet'; }
        break;
      }
      case 'road': {
        // the nearest road takes the hero back, unless a fight is on; the menu closes on the way
        const why = returnToRoad(this.g);
        this.roadNote = why ?? '';
        if (why === null) { this.g.sfx('ui_equip'); this.host.close(); return 'quiet'; }
        break;
      }
      default: return 'quiet';
    }
    this.render();
  }

  private setTog(k: TogKey, on: boolean): void {
    this.s.input[k] = on;
    applySettings(this.g, this.s, false);
    saveSettings(this.s);
    this.render();
  }
}
