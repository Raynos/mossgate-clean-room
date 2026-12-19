// The media adapter for Mossgate Hollow: the one file in tools/media that
// knows this game. shoot.mjs and trailer/shoot.mjs read its plain fields in
// node; the page gets it after runner.js.
//
// Conventions for shots.js and clips.js:
//   - Coordinates are game metres (src/world/layout.ts): x east, z south, y up,
//     the zone cube [-250, 250] on every axis, the Hollow at (0, 0). North is
//     -z. The land under the hills is the same x and z, far below the surface
//     (src/world/under.ts); A.floor(x, z) is its floor there.
//   - Yaw: a body or a camera facing (dx, dz) has yaw atan2(dx, dz); yaw 0
//     faces south (+z). The hero and the camera rig share it
//     (src/game/camera.ts).
//   - M.cam(hold) gets the hold already resolved for the view being shot
//     (runner.js, M.lens: per-view p / l / d keys and the shot's own lens).
//     It takes one of two shapes:
//       { yaw, pitch, zoom, fov }          the game's own third-person boom,
//                                          held at that yaw and pitch
//                                          (radians, up positive); zoom
//                                          scales the boom (0.55..1.7); fov,
//                                          if given, is the base vertical
//                                          field of view the rig hands the
//                                          engine (it widens it in portrait)
//       { pos: [x,y,z], at: [x,y,z], fov } a fixed lens through the rig's own
//                                          scripted shot (cineShot, the one
//                                          the title and set pieces use); pos
//                                          and at may be functions of the
//                                          frame for moves
//   - The query is `title=0`, the game's own "no title screen" switch
//     (src/game/title.ts), and on desktop `hud=desktop`, its own HUD layout
//     switch (src/ui/hud.ts). Neither changes play.
//   - Time: the game takes its frame time from the rAF timestamp
//     (src/game/game.ts), so init.js's fixed 60 Hz clock steps it exactly.
//     performance.now() and Date.now() follow that clock (the Walking Hill's
//     place on its round reads Date.now()), and the HUD's own setTimeout
//     removals (toasts, loot lines, window fades) are moved onto it too.
//   - Story state is staged through the game's own save and quest log:
//     A.story({ chapter, level, fires, ... }) writes the save the way play
//     would have left it (level, weapons, flags, lit fires, the main quest
//     at that chapter) and lights those fires in the world, quietly.
window.MEDIA_ADAPTER = {
  // ======================================================== node side (data)

  query(item, view) {
    const q = [item && item.titleScreen ? 'title=1' : 'title=0'];
    if (view === 'd') q.push('hud=desktop');
    return q.join('&');
  },

  views: { p: [402, 874, 2], l: [874, 402, 2], d: [1440, 900, 1] },

  // the phone tier everywhere (the game picks it from a coarse pointer), and
  // performance.now / Date.now on the fixed clock
  init: { touch: true, virtualNow: true },

  // staging frames pumped back to back (the kit README, "Faster takes"):
  // checked 2026-12-05 on 34 stills from every section, three views, against
  // two plain runs: mean pixel difference p50 0.06, max 8.22 (plain against
  // plain 0.03, 7.45, both on the walking hill, which moves on its round); the
  // worst takes the same picture by eye; staging 7.0 s to 1.4 s a take. The
  // HUD timers below stay on this adapter's own fixed clock, and the frame-rate
  // cap's timer still goes through (capTimer). combat/elite-stormcaller sets
  // fastPump: false.
  fastPump: true,

  inject: [],

  // ====================================================== page side (verbs)

  get g() { return window.__mg; },

  /** The phone tier draws 1.75 pixels a point, 1680x945 on the trailer's page, which the cut then enlarges: draw the
   *  full 1920x1080, with the high tier's edges and reach. Not setQuality(): it makes a new shadow map, which is not
   *  drawn into deep underground, and the cave and everyone's light go with it. */
  fullSize() {
    const e = this.g.engine;
    e.quality = { ...e.quality, dprCap: 2, msaa: 4, drawDistance: 1 };
    // the new targets draw their ids from Math.random, which the take has seeded: let them, and every foe's next
    // choice changes, so they get numbers of their own
    const seeded = Math.random;
    Math.random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
    try { e.resize(); } finally { Math.random = seeded; }
  },

  /** Read the staged camera, environment and total renderer work for this exact still. */
  receipt() {
    const { engine, world, quests, sim, hud } = this.g;
    const camera = engine.camera;
    const { calls, triangles } = engine.renderer.info.render;
    return {
      tier: engine.quality.name, scale: engine.dynScale, hour: world.sky.tod * 24,
      overcast: world.sky.overcast, underground: world.sky.cave > 0.5, fov: camera.fov,
      position: camera.position.toArray(), orientation: camera.quaternion.toArray(), calls, triangles,
      cameraClass: window.MEDIA.reachable ? 'reachable' : window.MEDIA.hold?.pos ? 'lens' : 'staged-rig',
      route: window.MEDIA.reachable,
      story: {
        chapter: quests.activeIds().find(id => this.MAINS.includes(id)) ?? null,
        level: sim.state.level, mistfall: sim.state.mistfall, fires: [...sim.state.litFires].sort(),
      },
      hud: hud?.layer.style.visibility !== 'hidden',
      bundle: new URL(document.querySelector('script[type="module"][src]').src).pathname.split('/').pop()
    };
  },
  defaults: { hour: 9.5, weather: 'clear' },
  /** where the walking hill starts its round, in metres along it (src/game/happenings.ts, HILL_PATH): the
   * zone's east edge near (214, 10), out of the way of the lenses that look over the meadow and the quarry */
  HILL_U: 125,

  // every chapter of the main quest, in order (src/sim/quests/content/main.ts)
  MAINS: ['main_first_light', 'main_meadow_wakes', 'main_wick_missing', 'main_way_down', 'main_thistle_tusk', 'main_wheel_dark',
    'main_glowworm_sky', 'main_unfinished_giant', 'main_great_barrow', 'main_morning_breaks', 'main_mistfall', 'main_long_stair', 'main_last_ember'],
  // weapons and the level the pedlar sells them at (src/data/roster.ts)
  WEAPONS: { staff: ['melee', 1], sling: ['ranged', 2], axe: ['melee', 4], longbow: ['ranged', 6], greatsword: ['melee', 9], kettle: ['ranged', 12], billhooks: ['melee', 15] },

  ready(item) {
    const g = window.__mg;
    if (!g || !g.hud || !g.windows || !(g.time > 0.2)) return false;
    if (item && item.titleScreen) return !!document.querySelector('.title');
    return true;
  },

  _view: 'p',
  _god: false,
  /** the hero's lowest health this shot, as a share of the most (1 = never hurt, 0 = fell) */
  minHp: 1,
  _shake: false,
  _hour: null,
  _rain: null,
  _stick: null,
  _fov: null,
  _timers: [],
  _camps: null,

  async freshStart(item, view, M) {
    const g = this.g;
    this._shake = !!item.shake;
    this._god = false;
    this.minHp = 1;
    this._hour = null;
    this._rain = null;
    this._stick = null;
    this._fov = null;
    this._clean = false;
    this.patch();
    g.audio.unlock && g.audio.unlock();
    // natural camps stay out of the frame unless an item asks for them
    const C = g.foes.combat;
    if (this._camps === null) this._camps = C.camps;
    C.camps = item.natural ? this._camps : [];
    if (!item.natural) this.clear();
    // the walking hill starts its round where the wall clock puts it (src/game/happenings.ts, hillU), so it
    // strode into whichever lens was shot at that hour: it starts at one place, or at the item's own `hillU`
    const hap = this.hap;
    if (hap && 'hillU' in hap) hap.hillU = item.hillU ?? this.HILL_U;
    await M.frames(10);
    this.hideClutter();
  },

  /** the game's own handles, patched from the page once per load */
  patch() {
    const g = this.g;
    if (g.__media) return;
    g.__media = true;
    const A = this, H = window.__media;
    // the resolution governor reads frame time; on the fixed clock it would only ever see 16.7 ms, but keep it still anyway
    g.engine.governor = () => {};
    // god mode: the blow lands (numbers, flinch, red edge) but health never falls below 85%
    const S = g.sim, dmg = S.damagePlayer.bind(S);
    S.damagePlayer = (amount) => {
      if (!A._god) return dmg(amount);
      const max = S.stats().maxHp;
      dmg(amount);
      if (S.state.hp < max * 0.85) S.state.hp = max * 0.85;
    };
    // god('full'), the polished trailer only: a blow that lands on the hero does not knock him about either (no
    // flinch, no red flash on his body), so a staged fight reads as his; the foe's swing, its sound and the hit
    // mark on the ground still play
    const P = g.player, hurt = P.hurt.bind(P);
    P.hurt = (...a) => { if (A._god !== 'full') hurt(...a); };
    // camera shake only when an item asks for it
    const shake = g.cam.shake.bind(g.cam);
    g.cam.shake = (k) => { if (A._shake) shake(k); };
    // a field of view held on the boom: the rig's own base fov is replaced, the engine still widens it in portrait
    const setFov = g.engine.setFov.bind(g.engine);
    g.engine.setFov = (f) => setFov(A._fov ?? f);
    // the resting HUD: every first-time tip (src/ui/tips.ts) counts as already shown, so none lands on a frame
    g.hud.tipsDone = { has: () => true, add() {}, size: Infinity, [Symbol.iterator]: function* () {} };
    // the desktop's "Click to return" (src/game/hands.ts) shows when the browser refuses the pointer lock, as a
    // driven browser always does; a player in a fight has the mouse captured, so it is never in a staged frame
    const css = document.createElement('style'); css.textContent = '.hk-hint { display: none !important; }'; document.head.appendChild(css);
    // the HUD's own timers (toasts, loot lines, window fades) on the fixed clock
    const realST = window.setTimeout.bind(window), realCT = window.clearTimeout.bind(window);
    // the trailer's title card waits on a wall-clock timer while the game is frozen (trailer/card.js)
    window.__realSetTimeout = realST;
    let tid = 1e6;
    // a browser frame-rate cap loaded ahead of init.js (window.__agentFpsCap) defers its next real frame with
    // setTimeout; held on the fixed clock, that timer waits for a frame that waits for it, and the page stops
    const capTimer = (fn) => window.__agentFpsCap && /\braf\(flush\)/.test(Function.prototype.toString.call(fn));
    window.setTimeout = (fn, ms, ...args) => {
      if (typeof fn !== 'function' || capTimer(fn)) return realST(fn, ms, ...args);
      const id = ++tid;
      A._timers.push({ id, due: H.now() + (Number(ms) || 0), fn, args });
      return id;
    };
    window.clearTimeout = (id) => {
      const i = A._timers.findIndex((t) => t.id === id);
      if (i >= 0) A._timers.splice(i, 1); else realCT(id);
    };
    // a clean world (A.clean, the polished trailer only): what the game draws into the world as a HUD is drawn
    // but never seen. The warnings on the ground (src/game/foes.ts, the decals: circles, cones, lines, rings,
    // waves and clouds) are set visible in Foes.update, so they are hidden right after it; a course's next-gate
    // ring and its beam of light (src/game/courses.ts) are guidance, not the course, so they go too.
    // a struck body keeps its own colours: a hit is a breath of light (0.09 of white, which the eye reads as a third, for 2-3 frames), and the windup's
    // and the burning's tints are left out, which on a burning boss come faster than they fade
    const rigP = Object.getPrototypeOf(g.player.rig), flash = rigP.hitFlash;
    rigP.hitFlash = function (r, gg, b, strength = 1, rate = 8) {
      if (!A._clean) return flash.call(this, r, gg, b, strength, rate);
      if (strength >= 0.9) flash.call(this, r, gg, b, 0.09, 1);
    };
    const foes = g.foes, fupd = foes.update.bind(foes);
    foes.update = (...a) => {
      fupd(...a);
      if (!A._clean) return;
      for (const d of foes.decals || []) d.mesh.visible = false;
    };
    const crs = g.courses, cupd = crs.update.bind(crs);
    crs.update = (...a) => {
      cupd(...a);
      if (!A._clean) return;
      for (const k of ['ringNext', 'ringAfter', 'beamNext', 'beamAfter']) if (crs[k]) crs[k].visible = false;
      for (const t of crs.targets || []) if (t.marker) t.marker.visible = false;
    };
  },

  _clean: false,
  /** the world without its HUD (ground warnings, course guidance) for the polished trailer; off for stills */
  clean(on = true) { this._clean = on; },

  /** p portrait touch, l landscape touch, d desktop mouse: the HUD reads the window (and ?hud=desktop) */
  layout(view) {
    this._view = view;
    const g = this.g;
    if (!g) return;
    g.input.touch = view !== 'd';
    window.dispatchEvent(new Event('resize'));
  },

  // ----------------------------------------------------------- clock and weather

  /** hold the hour (0..24); the sky's day runs 0 midnight, 0.25 sunrise, 0.5 noon (src/render/sky.ts) */
  async hour(h) {
    this._hour = ((h / 24) % 1 + 1) % 1;
    this.g.world.sky.tod = this._hour;
  },
  /** the land's own happenings system (src/game/happenings.ts): it owns the rain */
  get hap() { return this.g.systems.find((s) => s && 'rainOn' in s && 'hillU' in s); },
  /** 'clear', or 'rain': the soft rain the Moss Shrine happening brings, held over the whole land */
  async weather(kind) {
    const h = this.hap;
    if (kind === 'rain') { this._rain = 1; h.rainOn = true; h.rainT = 0; h.rain = 1; return; }
    this._rain = 0; h.rainOn = false; h.rain = 0; h.rainCool = 1e9;
  },
  /** run the sky, fog and fires until they settle on the held hour and weather */
  async settle() { await window.MEDIA.frames(40); },

  // ----------------------------------------------------------- camera

  _v(x, y, z) { return new (this.g.player.pos.constructor)(x, y, z); },

  camera(hold, snap) {
    const g = this.g, cam = g.cam;
    if (hold.pos) {
      const f = window.__media.frame;
      const pos = typeof hold.pos === 'function' ? hold.pos(f) : hold.pos;
      const at = typeof hold.at === 'function' ? hold.at(f) : hold.at;
      const fov = hold.fov ?? (this._view === 'p' ? 62 : 48);
      if (snap || cam.cineWant !== 1) cam.cineShot(this._v(...pos), this._v(...at), fov, 0.01);
      cam.cinePos.set(pos[0], pos[1], pos[2]); cam.cinePosTo.set(pos[0], pos[1], pos[2]);
      cam.cineLook.set(at[0], at[1], at[2]); cam.cineLookTo.set(at[0], at[1], at[2]);
      cam.cineFov = fov;
      cam.cine = 1; cam.cineWant = 1;
      this._fov = null;
    } else {
      this._fov = hold.fov ?? null;
      if (cam.cineWant > 0 || cam.cine > 0) { cam.cineWant = 0; cam.cine = 0; }
      if (hold.yaw !== undefined) cam.yaw = hold.yaw;
      if (hold.pitch !== undefined) cam.pitch = hold.pitch;
      if (hold.zoom !== undefined) cam.zoom = hold.zoom;
      cam.assist = null;
      if (snap) cam.first = true;
    }
  },
  cameraFree() {
    const cam = this.g.cam;
    cam.cineWant = 0; cam.cine = 0;
    cam.zoom = 1;
    this._fov = null;
  },

  pre(frame) {
    const g = this.g;
    if (!g || !g.__media) return;
    if (this._hour !== null) g.world.sky.tod = this._hour;
    if (this._rain !== null) { const h = this.hap; if (h) { h.rainOn = this._rain > 0; h.rain = this._rain; h.rainT = 0; if (!this._rain) h.rainCool = 1e9; } }
    if (this._god) { const S = g.sim, max = S.stats().maxHp; if (S.state.hp < max * 0.85) S.state.hp = max * 0.85; }
    { const S = g.sim, max = S.stats().maxHp; if (max > 0) this.minHp = Math.min(this.minHp, S.state.hp / max); }
    if (this._stick) g.input.auto = { x: this._stick.x ?? 0, y: this._stick.y ?? 0 };
    if (window.MEDIA && window.MEDIA.hold && !window.MEDIA.hold.pos) g.cam.assist = null;
    // fire the HUD timers that are due on the fixed clock
    const now = window.__media.now(), T = this._timers;
    for (let i = 0; i < T.length; i++) {
      const t = T[i];
      if (t.due <= now) { T.splice(i--, 1); try { t.fn(...t.args); } catch (e) { /* the element is gone */ } }
    }
  },

  /** true: health never falls below 85%; 'full': and no flinch on a blow (trailer) */
  god(on = true) { this._god = on; },

  // ----------------------------------------------------------- places

  /** the land's height at (x, z) */
  ground(x, z) { return this.g.world.H.h(x, z); },
  /** the floor of the land under the hills at (x, z) */
  floor(x, z) { return this.g.world.H.floorAt(x, z); },
  /** a named spot: an npc, poi, fire or course id (the map pins' own lookup) */
  at(id) { return this.g.locate(id); },
  /** P from src/world/layout.ts is not exported to the page; the few named places shots use */
  P: { hollow: [0, 0], pond: [0, 7], archery: [78, -42], millpond: [120, 36], weir: [124, 96], ford: [86, 118], boar_paddock: [10, 150], stile: [38, 78],
    thicket_edge: [-84, 26], great_oak: [-170, -28], canopy: [-140, 40], toadstool_dell: [-118, 92], bog: [150, 152], causeway: [112, 150], stepping_stones: [150, 128],
    sinkhole: [146, 186], sedge_tor: [204, 204], reedbed: [196, 138], quarry_road: [104, -62], quarry_floor: [150, -134], giant: [186, -170], quarry_rim: [108, -176],
    quarry_top: [204, -204], pass: [14, -176], hobs_crag: [-66, -104], saddle: [-28, -172], tarn: [-118, -150], drift_start: [-152, -180], high_beacon: [-204, -204],
    downs_wall: [-70, 96], tumbledown: [-64, 124], nine_wicks: [-142, 96], thornring: [-108, 152], barrow: [-186, 188], barrow_hill: [-212, 214],
    gate_north: [0, -244], gate_south: [0, 244], gate_east: [244, 0], gate_west: [-244, 0] },

  /**
   * The hero at (x, z) facing yaw. On the land unless `y` is given ('under'
   * puts him on the floor of the land under the hills; a number is a height).
   */
  place(x, z, yaw = 0, y = null) {
    const g = this.g, p = g.player, T = g.travel;
    if (T.riding) T.dismount();
    if (T.gliding) T.endGlide('drop');
    p.override = null;
    const gy = y === 'under' ? this.floor(x, z) : typeof y === 'number' ? y : this.ground(x, z);
    p.teleport(x, gy + 0.05, z, yaw);
    g.cam.face(yaw, g.cam.pitch);
    g.cam.first = true;
    return gy;
  },

  /** spawn an enemy near (x, z): kind is an enemy id, or { elite: id }; o.level, o.rare, o.y, o.yaw, o.instant, o.group */
  spawn(kind, x, z, o = {}) {
    const g = this.g, C = g.foes.combat;
    const y = o.y ?? (o.under ? this.floor(x, z) : this.ground(x, z));
    const spec = typeof kind === 'string' ? { kind } : kind;
    const e = C.spawn({ ...spec, x, y, z, level: o.level, tier: o.rare ? 'rare' : o.tier, yaw: o.yaw, instant: o.instant ?? true, group: o.group ?? 'media', relentless: o.relentless });
    return e;
  },
  /** put an elite or boss on the HUD's boss bar */
  onBar(e) { this.g.foes.bossOnBar = e; },

  clear() {
    const C = this.g.foes.combat;
    for (const m of [...C.mobs]) C.removeMob(m);
    this.g.foes.bossOnBar = null;
  },

  openPanel(name) {
    const W = this.g.windows;
    if (['bag', 'quests', 'map', 'char', 'menu'].includes(name)) W.open(name);
    else if (name === 'bounty') W.bounty();
    else if (name === 'trophies') W.trophies();
    else if (name.startsWith('shop:')) W.shop(name.slice(5));
    else if (name.startsWith('talk:')) W.talk(name.slice(5));
  },
  closePanels() { this.g.windows.close(); },

  hideClutter() {
    const h = this.g.hud;
    // the one notice lane (src/ui/notice-logic.ts): what is up and what waits
    h.lane.clear();
    h.toasts.innerHTML = ''; h.lootEl.innerHTML = '';
    // the desktop key strip that shows for a while each time the weapon goes away (src/game/hands.ts)
    const hands = this.g.windows.hands;
    if (hands) { hands.chipT = 0; hands.chip.classList.remove('on'); }
    h.banners.length = 0; h.bannerT = 0; h.bannerEl.classList.remove('show');
    h.subEl.classList.remove('show'); h.subT = 0;
    for (const d of h.dmgs) { d.on = false; d.e.style.display = 'none'; }
  },

  // ----------------------------------------------------------- the thumbs

  /** hold the stick every frame ({ x, y }: y 1 is forward); null lets go */
  stick(s) {
    this._stick = s;
    if (!s) this.g.input.auto = null;
  },
  /** hold or let go of a button */
  hold(b, down) { const I = this.g.input; if (down) I.press(b); else I.release(b); },
  /** one press of a button, as a tap on the HUD does, counted in frames */
  async tap(b, M, frames = 3) {
    const I = this.g.input;
    I.press(b);
    await M.frames(frames);
    I.release(b);
    await M.frames(1);
  },

  // ----------------------------------------------------------- story state

  /**
   * Stage the save as play would have left it:
   *   chapter  the main quest in hand (every chapter before it is done); 'end' for all done
   *   step     its step (default 0)
   *   level    default the chapter's own level
   *   fires    'all', 'surface', 'none' or a list of fire ids lit (default: none before the
   *            Way Down, the surface from it on, all once the morning has broken)
   *   melee, ranged  the weapons in hand (default the best owned)
   *   flags    extra flags; tier the weapon upgrade tier; acorns
   */
  story(o = {}) {
    const g = this.g, S = g.sim, s = S.state, Q = g.quests, MAINS = this.MAINS;
    const ci = o.chapter === 'end' ? MAINS.length : Math.max(0, MAINS.indexOf(o.chapter ?? 'main_first_light'));
    const done = MAINS.slice(0, ci);
    const def = ci < MAINS.length ? Q.def(MAINS[ci]) : null;
    const level = o.level ?? (def ? Math.max(1, def.minLevel) : 20);
    s.level = level; s.xp = 0;
    s.acorns = o.acorns ?? Math.round(40 + level * level * 9);
    // weapons: everything the pedlar would have sold by now
    const tier = o.tier ?? Math.min(5, Math.floor(level / 4));
    s.weapons = {};
    for (const [w, [, at]] of Object.entries(this.WEAPONS)) if (at <= level) s.weapons[w] = tier;
    const best = (k) => Object.entries(this.WEAPONS).filter(([w, [kk]]) => kk === k && s.weapons[w] !== undefined).map(([w]) => w).pop() ?? null;
    s.equipped = { melee: o.melee ?? best('melee') ?? 'staff', ranged: o.ranged === undefined ? best('ranged') : o.ranged };
    s.kilnTier = Math.min(3, Math.floor(level / 6));
    // flags: what each finished chapter set, plus any asked for
    const flags = new Set(['got_first_flame', ...(o.flags || [])]);
    if (ci === 0 && !o.started) flags.delete('got_first_flame');
    for (const id of done) for (const st of Q.def(id).steps) for (const ob of st.objectives) if (ob.type === 'flag') flags.add(ob.flag);
    s.flags = [...flags];
    s.boar = { tamed: flags.has('boar_tamed'), name: flags.has('boar_tamed') ? 'Turnip' : null };
    s.mistfall = done.includes('main_mistfall') ? 'done' : o.mistfall ?? 'before';
    for (const z of ['hollow', 'meadow', 'thicket', 'bog', 'quarry', 'ridge', 'downs', 'roothalls', 'market', 'drowned', 'glowworm', 'barrowroads', 'deep', 'coldhearth']) if (!s.zones.includes(z)) s.zones.push(z);
    // every place already found, so no 'Discovered' banner lands on a staged frame
    const things = g.systems.find((x) => x && Array.isArray(x.pois) && typeof x.updatePois === 'function');
    if (things && o.pois !== false) for (const q of things.pois) if (!s.pois.includes(q.id)) s.pois.push(q.id);
    // fires
    const all = [...g.world.fires.all()];
    let lit = o.fires ?? (flags.has('morning_broke') ? 'all' : ci >= 3 ? 'surface' : ci >= 1 ? ['hollow_pond', 'hollow_gate', 'hollow_shrine', 'meadow_stile', 'meadow_green', 'meadow_mill', 'meadow_ford'] : 'none');
    if (lit === 'all') lit = all.map((f) => f.id);
    else if (lit === 'surface') lit = all.filter((f) => !f.under && f.kind !== 'beacon' && f.id !== 'thornring').map((f) => f.id);
    else if (lit === 'none') lit = [];
    if (o.unlit) lit = lit.filter((id) => !o.unlit.includes(id));
    for (const f of all) if (f.lit && !lit.includes(f.id)) g.world.fires.snuff(f.id, true);
    for (const id of lit) g.world.fires.light(id, true);
    s.litFires = [...lit]; s.firesEverLit = [...lit];
    if (flags.has('morning_broke')) { g.world.map.baseWake = 1; g.world.map.dirty = true; } else { g.world.map.baseWake = 0; g.world.map.dirty = true; }
    // the quest log
    const active = {};
    if (def) active[def.id] = { step: o.step ?? 0, have: [], sets: {} };
    Q.restore({ v: 1, done, active, tracked: def ? def.id : null, snuffed: [] });
    s.hp = S.stats().maxHp;
    g.player.syncWeapons(true);
    if (o.drawn === 'ranged' && g.player.ranged && g.player.drawn !== 'ranged') g.player.swap();
    else if (o.drawn !== 'ranged' && g.player.drawn === 'ranged') g.player.swap();
    this.hideClutter();
    return level;
  },

  /**
   * The HUD as it rests after a quiet while (src/ui/quiet.ts): staging a save moves health, acorns, the
   * quest and the zone all at once, and each would hold its bar or card up for seconds. Their clocks are
   * set long past, a frame lets the HUD take it, and the fades are run to their end. A fight still
   * brings the plate up; an item with `keep` or `awake` is left as its setup made it.
   */
  async rest(M) {
    const h = this.g.hud;
    // the tracker redraws every 0.35 s and opens its card when the staged quest first shows: let it see the quest now
    h.trkT = 0;
    await M.frames(1);
    h.sinceHp = h.sinceXp = h.sinceAcorns = h.sinceQuest = h.sinceZone = 1e9;
    h.trkT = 0;
    await M.frames(2);
    for (const a of document.getAnimations?.() ?? []) {
      if (typeof CSSTransition !== 'undefined' && a instanceof CSSTransition && a.playState === 'running') { try { a.finish(); } catch (e) { /* gone */ } }
    }
  },

  async afterSetup(item, view, M) {
    if (!item.keep) this.hideClutter();
    if (!item.keep && !item.awake) await this.rest(M);
    if (item.hud === false) this.trailer.hud(false);
  },

  beforeStill() {
    const hud = this.g?.hud;
    if (hud && hud.layer.style.visibility !== 'hidden') hud.redrawMinimap?.();
  },

  // ============================================================== trailer
  trailer: {
    canvas() { return document.getElementById('game'); },
    hud(on) {
      const h = window.__mg && window.__mg.hud;
      if (h) h.layer.style.visibility = on ? '' : 'hidden';
      for (const sel of ['.stick', '.knob', '.banner', '.sub', '.cine']) for (const e of document.querySelectorAll(sel)) e.style.visibility = on ? '' : 'hidden';
    },
    reset() {
      const A = window.MEDIA_ADAPTER, g = A.g;
      if (g) { A.cameraFree(); A.stick(null); }
    },
    card: { title: 'Mossgate Hollow', sub: 'A lamplighter’s morning', end: 'Light the fires. Wake the land.' },
    // the polished 30 s trailer's card: no white flash (it reads as a flat white frame), and the line under the
    // name larger and darker-edged, so it reads over the bright Hollow
    cards: {
      thirty: {
        flash: false, hour: 17.4,
        css: ' .tcard{background:radial-gradient(ellipse at 50% 50%,rgba(8,10,6,.55),rgba(8,10,6,.2) 55%,rgba(8,10,6,0) 85%)}'
          + ' .tcard .tc-end{font-size:clamp(20px,2.9vw,40px);text-shadow:0 2px 6px #000,0 0 18px rgba(0,0,0,.85),0 0 40px rgba(0,0,0,.5)}'
          + ' .tcard .tc-sub{text-shadow:0 2px 6px #000,0 0 16px rgba(0,0,0,.8)}',
      },
    },
    async cardScene(M, A) {
      A.fullSize();
      A.story({ chapter: 'end', level: 20 });
      A.clear();
      A.place(2, 30, Math.PI);
      // the ground is about 236 m up here; the lens drifts in over the pond's south-west bank
      const gy = A.ground(0, 0);
      let n = 0;
      M.cam({ pos: () => { const t = n++ / 60; return [-26 + t * 1.2, gy + 14 + t * 0.15, 40 - t * 0.5]; }, at: [4, gy + 3, -4], fov: 50 });
      await M.secs(0.5);
    },
  },
};
