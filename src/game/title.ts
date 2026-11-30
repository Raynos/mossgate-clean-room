// The title: the camera drifts round the sleeping Hollow at first light until
// you tap, then settles in behind the lamplighter.
import * as THREE from 'three';
import { P } from '../world/layout';
import type { Game, GameSystem } from './game';
import type { Resume, WakePoint } from './resume';

const _p = new THREE.Vector3(), _l = new THREE.Vector3();

export class Title implements GameSystem {
  private el: HTMLDivElement | null = null;
  private t = 0;
  private leaving = -1;
  private a0: number;
  /** where the last session ended: the title fades out and you wake there */
  private wakeAt: WakePoint | null = null;
  /** automated looks: wake where the last session ended, with no title to tap through */
  private auto = false;

  constructor(private g: Game, private resume: Resume) {
    const q = location.search;
    // automated looks go straight to the game unless they ask for the title
    const skip = q.includes('title=0') || (navigator.webdriver && !q.includes('title=1'));
    this.a0 = 4.5;
    if (skip) { this.auto = q.includes('resume=1'); return; }
    const started = g.sim.hasFlag('got_first_flame');
    const el = document.createElement('div');
    el.className = 'title';
    el.innerHTML = `<div class="t-logo"><small>A lamplighter’s morning</small><b>Mossgate <br>Hollow</b><i></i></div>`
      + `<div class="t-go">${started ? 'Tap to carry on' : 'Tap to begin'}</div>`;
    g.ui.appendChild(el);
    this.el = el;
    g.hud.hidden(true);
    // the lamplighter waits; the world's colliders still need their step, or nothing can be asked of them
    g.player.override = (dt) => { g.physics.step(dt); };
    this.frame(0.01);
    const go = (e: Event) => {
      if (this.leaving >= 0) return;
      e.preventDefault();
      this.leaving = 0;
      el.classList.add('out');
      this.wakeAt = this.resume.point();
      if (this.wakeAt) g.hud.fade(true); else g.cam.cineEnd(1.9);
      g.audio.unlock();
      g.sfx('ui_open');
      window.removeEventListener('pointerdown', go, true);
      window.removeEventListener('keydown', go, true);
    };
    window.addEventListener('pointerdown', go, true);
    window.addEventListener('keydown', go, true);
  }

  get showing(): boolean { return this.el !== null; }

  /** From the pond's west bank, looking east into the first light: the camera sways slowly, the roofs and lamps stand dark against the glowing mist. */
  private frame(seconds: number): void {
    const g = this.g, [px, pz] = P.pond, a = this.a0 + Math.sin(this.t * 0.045) * 0.34;
    const wide = g.engine.width > g.engine.height, r = 17 + Math.cos(this.t * 0.045) * 2, gy = g.world.H.h(px, pz);
    _p.set(px + Math.sin(a) * r, gy + (wide ? 4.2 : 4.6) + Math.sin(this.t * 0.06) * 0.5, pz + Math.cos(a) * r);
    _l.set(px - Math.sin(a) * 30, gy + (wide ? 5.5 : 9.5), pz - Math.cos(a) * 30);
    if (seconds > 0) g.cam.cineShot(_p, _l, wide ? 42 : 50, seconds); else g.cam.cineMove(_p, _l);
  }

  update(_dt: number, real: number): void {
    const g = this.g;
    if (this.auto && g.time > 0.1) { this.auto = false; const at = this.resume.point(); if (at) this.resume.wake(at); }
    if (!this.el) return;
    this.t += real;
    if (this.leaving < 0) { this.frame(0); return; }
    this.leaving += real;
    if (this.wakeAt && this.leaving > 0.75) { g.cam.cineEnd(0); this.resume.wake(this.wakeAt); this.wakeAt = null; g.hud.fade(false); }
    if (this.leaving > 1.1 && g.player.override) { g.player.override = null; g.hud.hidden(false); }
    if (this.leaving > 2.2) { this.el.remove(); this.el = null; }
  }
}
