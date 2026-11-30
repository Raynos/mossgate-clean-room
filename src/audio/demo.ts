// Audition page for the audio engine: /src/audio/demo.html
import { ZONES, type ZoneId } from '../data/roster';
import { AudioEngine, LOOP_IDS, SFX_IDS, STINGER_IDS, type LoopHandle, type LoopId, type SceneState, type Sfx } from './audio';

const audio = new AudioEngine();
const wake = (): void => audio.unlock();
window.addEventListener('pointerdown', wake);
window.addEventListener('keydown', wake);

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, parent?: HTMLElement): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  Object.assign(e, props);
  if (parent) parent.appendChild(e);
  return e;
}
function byId(id: string): HTMLElement {
  const e = document.getElementById(id);
  if (!e) throw new Error('missing #' + id);
  return e;
}

function slider(parent: HTMLElement, name: string, min: number, max: number, value: number, step: number, on: (v: number) => void): void {
  const l = el('label', {}, parent);
  el('span', { textContent: name }, l);
  const input = el('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(value) }, l);
  const out = el('output', { textContent: value.toFixed(2) }, l);
  input.addEventListener('input', () => {
    const v = Number(input.value);
    out.textContent = v.toFixed(2);
    on(v);
  });
  on(value);
}

function toggle(parent: HTMLElement, name: string, value: boolean, on: (v: boolean) => void): void {
  const b = el('button', { textContent: name }, parent);
  let v = value;
  const paint = (): void => {
    b.classList.toggle('on', v);
  };
  b.addEventListener('click', () => {
    v = !v;
    paint();
    on(v);
  });
  paint();
  on(v);
}

// ---------------------------------------------------------------- scene
const scene: SceneState = {
  zone: 'hollow', under: false, timeOfDay: 0.3, morning: 0.3, rain: 0, wind: 0.3, mist: 0, nearWater: 0,
  combat: 0, boss: false, hub: true,
};
const push = (): void => audio.setScene(scene);
const sceneEl = byId('scene');
{
  const l = el('label', {}, sceneEl);
  el('span', { textContent: 'zone' }, l);
  const sel = el('select', {}, l);
  for (const id of Object.keys(ZONES) as ZoneId[]) el('option', { value: id, textContent: ZONES[id].name }, sel);
  sel.addEventListener('change', () => {
    scene.zone = sel.value as ZoneId;
    scene.under = ZONES[scene.zone].layer === 'under';
    scene.hub = scene.zone === 'hollow' || scene.zone === 'market';
    push();
  });
}
slider(sceneEl, 'time of day', 0, 1, scene.timeOfDay, 0.01, (v) => { scene.timeOfDay = v; push(); });
slider(sceneEl, 'morning', 0, 1, scene.morning, 0.01, (v) => { scene.morning = v; push(); });
slider(sceneEl, 'rain', 0, 1, scene.rain, 0.01, (v) => { scene.rain = v; push(); });
slider(sceneEl, 'wind', 0, 1, scene.wind, 0.01, (v) => { scene.wind = v; push(); });
slider(sceneEl, 'mist', 0, 1, scene.mist, 0.01, (v) => { scene.mist = v; push(); });
slider(sceneEl, 'near water', 0, 1, scene.nearWater, 0.01, (v) => { scene.nearWater = v; push(); });
slider(sceneEl, 'combat', 0, 1, scene.combat, 0.01, (v) => { scene.combat = v; push(); });
const flags = el('div', { className: 'grid' }, sceneEl);
toggle(flags, 'hub', scene.hub, (v) => { scene.hub = v; push(); });
toggle(flags, 'under', scene.under, (v) => { scene.under = v; push(); });
toggle(flags, 'boss', scene.boss, (v) => { scene.boss = v; push(); });

// ---------------------------------------------------------------- mix & position
const mix = { master: 0.9, music: 0.6, sfx: 0.9, ambience: 0.7 };
const mixEl = byId('mix');
for (const k of ['master', 'music', 'sfx', 'ambience'] as const) {
  slider(mixEl, k, 0, 1, mix[k], 0.01, (v) => { mix[k] = v; audio.setVolumes(mix); });
}
let soundX = 0;
let soundZ = -3;
let yaw = 0;
let loopPitch = 1;
slider(mixEl, 'sound x', -30, 30, soundX, 0.5, (v) => { soundX = v; });
slider(mixEl, 'sound dist', 1, 70, -soundZ, 0.5, (v) => { soundZ = -v; });
slider(mixEl, 'listener yaw', -3.14, 3.14, yaw, 0.01, (v) => { yaw = v; });
slider(mixEl, 'loop pitch', 0.3, 2.5, loopPitch, 0.01, (v) => { loopPitch = v; });

// ---------------------------------------------------------------- stingers
const stEl = byId('stingers');
for (const id of STINGER_IDS) {
  const b = el('button', { textContent: id, className: 'stinger' }, stEl);
  b.addEventListener('click', () => {
    audio.unlock();
    audio.stinger(id);
  });
}

// ---------------------------------------------------------------- loops
const loops = new Map<LoopId, LoopHandle>();
const loopEl = byId('loops');
for (const id of LOOP_IDS) {
  toggle(loopEl, id, false, (on) => {
    const h = loops.get(id);
    if (on && !h) {
      audio.unlock();
      loops.set(id, audio.loop(id, { x: soundX, y: 0, z: soundZ, volume: 0.9, pitch: loopPitch }));
    } else if (!on && h) {
      h.stop(0.6);
      loops.delete(id);
    }
  });
}

// ---------------------------------------------------------------- sfx
const GROUPS: [string, string][] = [
  ['Movement', 'step_|jump|land_|roll|splash|swim'],
  ['Melee', 'swing_|hit_|block|stagger|slam'],
  ['Ranged', 'bow_|arrow_|sling_|ember_|kettle_|headshot'],
  ['Fire', 'fire_|brazier|beacon|flame_|burn_'],
  ['Creatures', 'mossling|enemy_|snuffer|toad|wisp|golem|crow|ram_|ghost|boar_|spirit|giant|boss_'],
  ['UI', 'ui_|dialog|toast'],
];
const sfxRoot = byId('sfx');
const placed = new Set<Sfx>();
const sections: [string, Sfx[]][] = GROUPS.map(([name, re]) => {
  const rx = new RegExp('^(' + re + ')');
  const ids = SFX_IDS.filter((id) => !placed.has(id) && rx.test(id));
  ids.forEach((id) => placed.add(id));
  return [name, ids];
});
sections.splice(4, 0, ['World', SFX_IDS.filter((id) => !placed.has(id))]);
for (const [name, ids] of sections) {
  const sec = el('section', {}, sfxRoot);
  el('h2', { textContent: name }, sec);
  const grid = el('div', { className: 'grid' }, sec);
  for (const id of ids) {
    const b = el('button', { textContent: id }, grid);
    b.addEventListener('click', () => {
      audio.unlock();
      audio.play(id, { x: soundX, y: 0, z: soundZ });
    });
  }
}

// ---------------------------------------------------------------- frame
const stats = byId('stats');
let last = performance.now();
let statT = 0;
function frame(now: number): void {
  const dt = (now - last) / 1000;
  last = now;
  audio.setListener(0, 0, 0, yaw);
  for (const h of loops.values()) h.set({ x: soundX, z: soundZ, pitch: loopPitch });
  audio.update(dt);
  statT -= dt;
  if (statT <= 0) {
    statT = 0.25;
    const s = audio.stats;
    stats.textContent = `${s.state} · music ${s.musicState} (${s.musicVoices} notes) · sfx voices ${s.voices} · loops ${s.loopVoices}/${s.loops} · ambience events ${s.ambienceEvents}`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
