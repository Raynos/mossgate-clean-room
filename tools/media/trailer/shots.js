// The trailer's shots, as data, recorded in landscape and portrait. Runs in the
// page after runner.js, the adapter and trailer/capture.js (trailer/shoot.mjs).
// Each shot is staged in setup (not recorded), then action runs while `dur`
// seconds are recorded. Only the canvas is recorded, so the HUD is never in a
// frame. Staging is the same as the stills (tools/media/shots.js): a save set
// by script, spawned foes, the hero kept alive, held lenses.
//
// Three edits cut from them (cuts.json): the main trailer (the land asleep, the
// first flame, the land waking, the fights, the morning breaking over all of
// it), the world (above the hills, then under them) and the action (the
// Mistfall quest, the weapons, the elites and the bosses).
//
// A shot: { name, hour, weather, seed, dur, setup(M, A, T, c), action(M, A, T, c), after(M, A, T, c) }.
// T.pick(l, p) picks the landscape or the portrait value.
(() => {
  const T = window.TRAILER;
  const ease = (k) => k * k * (3 - 2 * k);
  const lerp3 = (a, b, e) => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e];
  const late = (A, o = {}) => A.story({ chapter: 'main_long_stair', level: 19, ...o });
  /** a new save: no fire lit, the land asleep */
  const asleep = (A, o = {}) => A.story({ chapter: 'main_first_light', level: 1, fires: 'none', ...o });
  const ahead = (x, z, yaw, d, side = 0) => [x + Math.sin(yaw) * d + Math.cos(yaw) * side, z + Math.cos(yaw) * d - Math.sin(yaw) * side];
  const g3 = (A, x, z, up = 0) => [x, A.ground(x, z) + up, z];
  const u3 = (A, x, z, up = 0) => [x, A.floor(x, z) + up, z];
  /** a held lens moving from p0 to p1 over secs, looking from a0 to a1 */
  const move = (M, p0, p1, a0, a1, secs, fov) => {
    const n = Math.max(1, Math.round(secs * 60));
    let f = 0, g = 0;
    M.cam({ pos: () => lerp3(p0, p1, ease(Math.min(1, f++ / n))), at: () => lerp3(a0, a1, ease(Math.min(1, g++ / n))), fov });
  };
  /** a lens on bearing b (0 south of the target, PI/2 east) d m out and h m up, drifting in by `push` m over secs */
  const orbit = (M, A, tx, tz, b0, b1, d0, d1, h0, h1, up, secs, fov, o = {}) => {
    const ty = (o.ty ?? A.ground(tx, tz)) + up;
    const at = (b, d, h) => { const x = tx + Math.sin(b) * d, z = tz + Math.cos(b) * d; return [x, Math.max(o.under ? A.floor(x, z) : A.ground(x, z), ty - up) + h, z]; };
    move(M, at(b0, d0, h0), at(b1, d1, h1), [tx, ty, tz], [tx, ty + (o.rise ?? 0), tz], secs, fov);
  };
  /**
   * The hero at (x, z) facing yaw, foes [kind, ahead, side, opts] set on him,
   * the boom held close off his shoulder (zoom 0.9: the old cut's 1.4 left the
   * fight small in the frame). The hero cannot fall.
   */
  const fight = async (M, A, x, z, yaw, foes, o = {}) => {
    late(A, { melee: o.melee ?? 'staff', ranged: o.ranged, drawn: o.drawn });
    A.clear(); A.god(o.god ?? true);
    A.place(x, z, yaw, o.under ? 'under' : null);
    if (o.flame) A.g.player.takeFlame();
    const zoom = o.zoom ?? 0.72;
    M.cam({ yaw: yaw + (o.off ?? 0.6), pitch: o.pitch ?? -0.14, zoom: T.pick(zoom, zoom * 1.15) });
    await M.frames(6);
    const out = [];
    for (const [k, d, side, fo] of foes) { const [fx, fz] = ahead(x, z, yaw, d, side ?? 0); out.push(A.spawn(k, fx, fz, { relentless: true, yaw: yaw + Math.PI, under: o.under, ...(fo || {}) })); }
    await M.secs(o.settle ?? 0.3);
    A.hideClutter();
    return out;
  };
  const taps = async (M, A, n, gap = 14, skillAt = -1) => {
    for (let i = 0; i < n; i++) { await A.tap(i === skillAt ? 'skill' : 'attack', M, 4); await M.frames(gap); }
  };
  /** start course `id` from its line, count it down off the record, the stick held forward */
  const course = async (M, A, id, o = {}) => {
    late(A);
    A.clear();
    const c = A.g.courses.byId.get(id);
    A.place(c.sx, c.sz, c.facing ?? 0, c.sy < A.ground(c.sx, c.sz) - 4 ? c.sy : null);
    M.cam({ yaw: (c.facing ?? 0) + (o.off ?? 0), pitch: o.pitch ?? -0.15, zoom: T.pick(o.zoom ?? 1.2, (o.zoom ?? 1.2) * 1.15) });
    await M.frames(4);
    A.g.courses.start(id);
    await M.secs(3.6);
    if (o.stick !== false) A.stick({ x: 0, y: 1 });
    await M.secs(o.lead ?? 0.4);
    return c;
  };

  T.shots.push(
    // ======================================================= the land asleep
    // the Hollow on a new save: no fire lit, the land washed out under the mist, the lens drifting in from
    // the north-east slope (the bearing of zone/hollow-from-above)
    { name: 'asleep-hollow', hour: 6.3, dur: 5, async setup(M, A) {
      asleep(A); A.clear(); A.place(2, 30, Math.PI);
      const gy = A.ground(0, 0), b = 2.6, at = (d, up) => { const x = Math.sin(b) * d, z = 2 + Math.cos(b) * d; return [x, Math.max(A.ground(x, z), gy) + up, z]; };
      move(M, at(80, 30), at(58, 21), [0, gy, 2], [-2, gy + 1, 0], 5.3, T.pick(50, 66));
      await M.secs(0.3);
    }, async action(M) { await M.secs(5); } },
    // Dewfall Meadow asleep: the long lens over it, the trees fading into the mist
    { name: 'asleep-meadow', hour: 6.3, dur: 4.5, async setup(M, A) {
      asleep(A); A.clear(); A.place(30, 80, 0);
      const gy = A.ground(30, 80);
      move(M, [70, gy + 30, 150], [58, gy + 26, 132], [30, gy, 80], [24, gy + 3, 66], 4.8, T.pick(50, 66));
      await M.secs(0.3);
    }, async action(M) { await M.secs(4.5); } },
    // the first flame: on a new save the hero touches the lamplighter's flame to the Pondside Brazier, and
    // the colour rolls out from it over the Hollow (src/world/fires.ts, a brazier wakes 78 m over 5 s) while
    // the lens rises behind him to see it spread
    { name: 'first-flame', hour: 6.6, dur: 7, async setup(M, A, T2, c) {
      asleep(A, { started: true }); A.clear();
      const f = A.at('hollow_pond'), yaw = Math.atan2(1.6, 0.6);
      const hx = f.x - 1.6, hz = f.z - 0.6;
      A.place(hx, hz, yaw); A.g.player.takeFlame();
      const gy = A.ground(hx, hz), back = yaw + Math.PI + T.pick(0.75, 0.55);
      const p = (d, h) => [hx + Math.sin(back) * d, gy + h, hz + Math.cos(back) * d];
      move(M, p(3.4, 1.9), p(30, 19), [f.x, gy + 1.2, f.z], [f.x + Math.sin(yaw) * 10, gy, f.z + Math.cos(yaw) * 10], 7.6, T.pick(50, 62));
      await M.secs(0.4);
    }, async action(M, A) { await M.secs(0.9); await A.tap('interact', M, 4); await M.secs(6); } },

    // ======================================================= the land awake
    // the Hollow at first light, awake, the lens drifting in over the pond from the north-east slope
    { name: 'hollow-dawn', hour: 6.6, dur: 4.5, async setup(M, A) {
      late(A); A.clear(); A.place(2, 30, Math.PI);
      const gy = A.ground(0, 0), b = 2.6, at = (d, up) => { const x = Math.sin(b) * d, z = 2 + Math.cos(b) * d; return [x, Math.max(A.ground(x, z), gy) + up, z]; };
      move(M, at(76, 30), at(60, 22), [0, gy, 2], [-2, gy + 1, 0], 4.8, T.pick(50, 66));
      await M.secs(0.3);
    }, async action(M) { await M.secs(4.5); } },
    // the yard: a low lens walking past the pedlar's cart toward the pond, the folk at their jobs
    { name: 'hollow-yard', hour: 8, dur: 4.5, async setup(M, A) {
      late(A); A.clear(); A.place(-3, 30, Math.PI);
      move(M, g3(A, 22, 36, 3.4), g3(A, 18, 29, 3.0), g3(A, 6, 20, 1.2), g3(A, 0, 6, 1), 4.8, T.pick(55, 70));
      await M.secs(0.3);
    }, async action(M) { await M.secs(4.5); } },
    // a flame carried to the dark Gate Brazier
    { name: 'light-brazier', hour: 9.5, dur: 4.5, async setup(M, A) {
      late(A, { unlit: ['hollow_gate'] }); A.clear();
      const f = A.at('hollow_gate'), yaw = Math.atan2(1.6, 0.6);
      A.place(f.x - 1.6, f.z - 0.6, yaw); A.g.player.takeFlame();
      M.cam({ yaw: yaw + 0.7, pitch: -0.15, zoom: T.pick(1.0, 1.15) });
      await M.secs(0.5);
    }, async action(M, A) { await M.secs(1.2); await A.tap('interact', M, 4); await M.secs(3.2); } },
    // the meadow waking: a long lens over Dewfall Meadow
    { name: 'meadow', hour: 8, dur: 4.5, async setup(M, A) {
      late(A); A.clear(); A.place(30, 80, 0);
      const gy = A.ground(30, 80);
      move(M, [90, gy + 40, 160], [70, gy + 34, 140], [30, gy, 80], [20, gy + 4, 60], 4.8, T.pick(50, 66));
      await M.secs(0.3);
    }, async action(M) { await M.secs(4.5); } },
    // the oldest oaks of the thicket and the Canopy Walk strung between them
    { name: 'canopy', hour: 8.5, dur: 4.5, async setup(M, A) {
      late(A); A.clear(); A.place(-130, 52, -1);
      orbit(M, A, -140, 45, 0.8, 1.25, 56, 44, 22, 18, 10, 4.8, T.pick(50, 64));
      await M.secs(0.3);
    }, async action(M) { await M.secs(4.5); } },
    // the bog and Sedge Tor, the stepping stones in the reeds
    { name: 'bog', hour: 8, dur: 4.5, async setup(M, A) {
      late(A); A.clear(); A.place(150, 128, 0);
      orbit(M, A, 190, 190, 5.0, 5.4, 90, 74, 14, 10, 18, 4.8, T.pick(50, 64));
      await M.secs(0.3);
    }, async action(M) { await M.secs(4.5); } },
    // the Unfinished Giant in the quarry, in the warm late light so the pale stone reads
    { name: 'giant', hour: 17.2, dur: 4.5, async setup(M, A) {
      late(A); A.clear(); A.place(160, -128, 2.6);
      move(M, [146, 268, -76], [172, 280, -84], [186, 238, -168], [186, 246, -168], 4.8, T.pick(50, 62));
      await M.secs(0.3);
    }, async action(M) { await M.secs(4.5); } },
    // the High Beacon on Beacon Ridge, the whole zone below it
    { name: 'high-beacon', hour: 8, dur: 4.5, async setup(M, A) {
      late(A); A.clear();
      const f = A.at('beacon_ridge'); A.place(f.x + 3, f.z + 4, 0.8);
      const by = A.ground(f.x, f.z);
      move(M, [f.x + 18, by + 30, f.z - 26], [f.x + 34, by + 36, f.z - 4], [f.x, by + 18, f.z], [f.x + 60, by - 30, f.z + 60], 4.8, T.pick(50, 64));
      await M.secs(0.3);
    }, async action(M) { await M.secs(4.5); } },
    // the standing stones of the Thornring on the downs
    { name: 'thornring-stones', hour: 8.5, dur: 4.5, async setup(M, A) {
      late(A); A.clear(); A.place(-108, 160, Math.PI);
      orbit(M, A, -108, 150, 0.9, 1.5, 46, 40, 16, 12, 2, 4.8, T.pick(50, 64));
      await M.secs(0.3);
    }, async action(M) { await M.secs(4.5); } },
    // gliding off Beacon Ridge
    { name: 'glide', hour: 9.5, dur: 4.5, async setup(M, A) {
      late(A); A.clear();
      // just past the Drift's first hoop, gliding at the second (a lens beside the start sat inside a hoop)
      const yaw = Math.atan2(24, 16), [x, z] = ahead(-132, -162, yaw, 3);
      A.place(x, z, yaw, A.ground(x, z) + 46); A.g.travel.holding = true; A.g.travel.startGlide();
      M.camFree(); A.g.cam.face(yaw, -0.12); A.stick({ x: 0, y: 1 });
      await M.secs(0.5);
    }, async action(M) { await M.secs(4.5); } },
    // the boar at a gallop, the lens low and close beside him
    { name: 'boar', hour: 9.5, dur: 4.5, async setup(M, A) {
      late(A); A.clear(); A.place(40, 90, -0.46); A.g.travel.mount(true);
      M.cam({ yaw: -0.46 + 1.0, pitch: -0.06, zoom: T.pick(1.0, 1.2) });
      await M.secs(0.4); A.stick({ x: 0, y: 1 }); A.hold('sprint', true); await M.secs(0.8);
    }, async action(M) { await M.secs(4.5); } },
    // the millrace barrel
    { name: 'millrace', hour: 9.5, dur: 4.5, async setup(M, A) {
      late(A); A.clear();
      const c = A.g.courses.byId.get('millrace');
      A.place(c.sx, c.sz, c.facing ?? 0); M.cam({ yaw: c.facing ?? 0, pitch: -0.15, zoom: T.pick(1.2, 1.4) });
      await M.frames(4); A.g.courses.start('millrace'); await M.secs(4.4);
    }, async action(M) { await M.secs(4.5); } },
    // the Walking Hill: a spirit as big as a hill striding the east of the zone
    { name: 'walking-hill', hour: 9.5, dur: 5, async setup(M, A) {
      late(A); A.clear();
      A.hap.hillU = 185; await M.secs(0.5);
      const hp = A.hap.hillPos, [x, z] = [hp.x + 40, hp.z + 20];
      A.place(x, z, Math.atan2(hp.x - x, hp.z - z)); await M.secs(0.5);
      let n = 0;
      M.cam({ pos: () => { const k = Math.min(1, n++ / 300); return [x + 6 - k * 4, A.ground(x, z) + 4 + k * 3, z + 4 + k * 2]; }, at: () => { const q = A.hap.hillPos; return [q.x, A.ground(q.x, q.z) + 12, q.z]; }, fov: T.pick(55, 66) });
      await M.secs(0.5);
    }, async action(M) { await M.secs(5); } },
    // the Toadstool Drop: cap to cap down the shaft under the hills
    { name: 'toadstool', hour: 9.5, dur: 4.5, async setup(M, A) { await course(M, A, 'toadstool', { lead: 0.2 }); }, async action(M, A) {
      for (let i = 0; i < 4; i++) { await A.tap('jump', M, 4); await M.secs(1.05); }
    } },
    // the Updraft Hall: thistledown under the hills, up round the cavern on the warm air
    { name: 'updraft', hour: 9.5, dur: 4.5, async setup(M, A) { await course(M, A, 'updraft', { pitch: 0.1 }); }, async action(M) { await M.secs(4.5); } },
    // the Canopy Walk course through the crowns
    { name: 'canopy-walk', hour: 9.5, dur: 4.5, async setup(M, A) { await course(M, A, 'canopy', { off: 0.5 }); }, async action(M) { await M.secs(4.5); } },

    // ======================================================= under the hills
    // the way down: on the Way Down chapter the Great Oak's roots part beneath the hero and he falls into
    // the Root Halls (src/game/underhill.ts)
    { name: 'way-down', hour: 9.5, dur: 5, async setup(M, A) {
      A.story({ chapter: 'main_way_down', level: 7 }); A.clear();
      A.place(-170 + 2.2, -28 + 2.2, Math.atan2(-1, -1));
      M.cam({ yaw: Math.atan2(-1, -1) + 0.5, pitch: -0.4, zoom: T.pick(1.2, 1.35) });
      await M.secs(0.3);
    }, async action(M) { await M.secs(5); } },
    // the Lantern Market in its root hall
    { name: 'market', hour: 9, dur: 4.5, async setup(M, A) {
      late(A); A.clear(); A.place(-38, 32, Math.atan2(-14, -20), 'under');
      move(M, u3(A, -28, 44, 4), u3(A, -34, 36, 3), u3(A, -50, 14, 2), u3(A, -54, 10, 3), 4.8, T.pick(55, 70));
      await M.secs(0.3);
    }, async action(M) { await M.secs(4.5); } },
    // the glowworm sky: a flame raised in the deep cave and the roof lifts off in one swirling cloud
    // (src/game/underhill.ts, updateSky)
    { name: 'glowworms', hour: 9.5, dur: 5, async setup(M, A) {
      late(A); A.clear(); A.place(100, -104, Math.atan2(15, -6), 'under');
      const gy = A.floor(100, -104);
      move(M, [95.4, gy + 1.8, -102.1], [93.6, gy + 1.2, -101.4], [108, gy + 5, -107], [115, gy + 26, -110], 5.3, T.pick(60, 74));
      await M.secs(0.3);
    }, async action(M, A) { await M.secs(0.4); A.g.player.takeFlame(); await M.secs(4.6); } },
    // the wheel in the dark: the sunken mill's wheel turning in black water
    { name: 'mill-wheel', hour: 9.5, dur: 4.5, async setup(M, A) {
      late(A); A.clear(); A.place(188.5, 225, Math.atan2(206.5 - 188.5, 212 - 225), 'under');
      move(M, [178, 126.5, 230], [184, 127.5, 225], [206.5, 123.6, 212], [206.5, 124.6, 212], 4.8, T.pick(55, 68));
      await M.secs(0.3);
    }, async action(M) { await M.secs(4.5); } },
    // the root halls
    { name: 'root-halls', hour: 9.5, dur: 4.5, async setup(M, A) {
      late(A); A.clear(); A.place(-150, 50, Math.atan2(-35, -10), 'under');
      move(M, u3(A, -140, 56, 3), u3(A, -146, 52, 4.5), u3(A, -185, 40, 3), u3(A, -186, 38, 6), 4.8, T.pick(55, 70));
      await M.secs(0.3);
    }, async action(M) { await M.secs(4.5); } },
    // the glowworm cave from the floor, quiet (the old cut's lens)
    { name: 'glowworm-cave', hour: 9.5, dur: 4.5, async setup(M, A) {
      late(A); A.clear(); A.place(100, -104, 0.7, 'under');
      const gy = A.floor(100, -104);
      move(M, [96, gy + 2.5, -110], [102, gy + 4, -100], [118, gy + 3, -84], [120, gy + 10, -84], 4.8, T.pick(55, 70));
      await M.secs(0.3);
    }, async action(M) { await M.secs(4.5); } },
    // a day turned over the Hollow: the lamps come on round the pond as it goes to night
    { name: 'day-turns', hour: 15, dur: 5, async setup(M, A) {
      late(A); A.clear(); A.place(2, 30, Math.PI);
      const gy = A.ground(0, 0), b = 2.6, at = (d, up) => { const x = Math.sin(b) * d, z = 2 + Math.cos(b) * d; return [x, Math.max(A.ground(x, z), gy) + up, z]; };
      move(M, at(64, 22), at(56, 19), [0, gy, 2], [0, gy, 2], 5.5, T.pick(50, 66));
      await M.secs(0.3);
    }, async action(M, A) {
      for (let i = 0; i < 300; i++) { A._hour = (15 + (i / 300) * 7.5) / 24; await M.frames(1); }
    } },

    // ======================================================= Mistfall and the fights
    // Mistfall: the mist back over the whole zone at noon, the beacons dark, the meadow gone grey
    { name: 'mistfall', hour: 12, dur: 4.5, async setup(M, A) {
      A.story({ chapter: 'main_mistfall', level: 17, mistfall: 'active', unlit: ['beacon_bog', 'beacon_quarry', 'beacon_downs', 'beacon_ridge'] });
      A.clear(); A.place(30, 80, 0);
      const gy = A.ground(30, 80);
      move(M, [78, gy + 24, 136], [66, gy + 20, 120], [30, gy, 80], [26, gy + 2, 70], 4.8, T.pick(50, 66));
      await M.secs(2);
    }, async action(M) { await M.secs(4.5); } },
    // hooded snuffers and their thornhounds come for the flame
    { name: 'snuffers', hour: 10, dur: 4.5, async setup(M, A) {
      await fight(M, A, -150, -10, 0.6, [['snuffer', 4.5, 0], ['thornhound', 4, 1.6], ['thornhound', 5, -1.6]], { flame: true, settle: 0.2 });
    }, async action(M, A) { await M.secs(0.6); await taps(M, A, 5, 12, 3); } },
    // a staff fight and the Burning Arc
    { name: 'staff-fight', hour: 10, dur: 4.5, async setup(M, A) {
      await fight(M, A, 60, 70, Math.PI / 2, [['mossling', 2.6, 1, { level: 18 }], ['mossling', 3, -1, { level: 18 }], ['mossling', 4.5, 0, { level: 18 }]], { flame: true });
    }, async action(M, A) { await taps(M, A, 5, 12, 3); await M.secs(1); } },
    // the Burning Arc alone, close: one spin of the staff and a ring of fire
    { name: 'burning-arc', hour: 10, dur: 3.5, async setup(M, A) {
      await fight(M, A, 60, 70, Math.PI / 2, [['mossling', 2.2, 1, { level: 18 }], ['mossling', 2.4, -1.2, { level: 18 }], ['mossling', -2, 0.5, { level: 18 }]], { flame: true, zoom: 0.8, off: 0.9, pitch: -0.2 });
    }, async action(M, A) { await M.secs(0.5); await A.tap('skill', M, 4); await M.secs(2.8); } },
    // the bronze greatsword's heavy on two rams
    { name: 'greatsword', hour: 10, dur: 4, async setup(M, A) {
      await fight(M, A, 60, 70, Math.PI / 2, [['torram', 2.6, 0.6, { level: 18 }], ['torram', 3, -1, { level: 18 }]], { melee: 'greatsword', flame: true, off: 0.75 });
    }, async action(M, A) { await M.secs(0.3); A.hold('heavy', true); await M.secs(0.6); A.hold('heavy', false); await M.secs(1); await taps(M, A, 2, 14); } },
    // the woodsman's axe on thornhounds
    { name: 'axe', hour: 10, dur: 3.5, async setup(M, A) {
      await fight(M, A, 60, 70, Math.PI / 2, [['thornhound', 2.4, 0.5, { level: 18 }], ['thornhound', 2.8, -1, { level: 18 }]], { melee: 'axe' });
    }, async action(M, A) { await taps(M, A, 4, 12); } },
    // the thistle longbow, first person, on a gale crow
    { name: 'longbow', hour: 10, dur: 4, async setup(M, A) {
      late(A, { ranged: 'longbow', drawn: 'ranged' }); A.clear(); A.god(true);
      A.place(-100, -130, 0.5); M.cam({ yaw: 0.5, pitch: 0.05, zoom: 1.0 });
      await M.frames(6);
      const [fx, fz] = ahead(-100, -130, 0.5, 16); A.spawn('galecrow', fx, fz, { relentless: true, level: 18, yaw: 0.5 + Math.PI });
      await M.secs(0.2); A.hideClutter();
    }, async action(M, A) { for (let i = 0; i < 2; i++) { A.hold('attack', true); await M.secs(1.0); A.hold('attack', false); await M.secs(0.6); } } },
    // the ember sling's live coals bursting
    { name: 'sling', hour: 10, dur: 3.5, async setup(M, A) {
      await fight(M, A, 60, 70, Math.PI / 2, [['mossling', 4, 1, { level: 18 }], ['mossling', 4.5, -1.5, { level: 18 }], ['burrback', 6, 0, { level: 18 }]], { ranged: 'sling', drawn: 'ranged', pitch: -0.05, off: 0 });
    }, async action(M, A) { for (let i = 0; i < 4; i++) { await A.tap('attack', M, 3); await M.frames(16); } } },
    // the Bellwether's charge, dodged
    { name: 'elite', hour: 10, dur: 4.5, async setup(M, A) {
      await fight(M, A, 60, 70, Math.PI / 2, [[{ elite: 'bellwether' }, 7, 2.5]], { zoom: 0.85, off: 0.45, pitch: -0.08 });
      await M.secs(0.8);
    }, async action(M, A) {
      await M.secs(0.8); A.stick({ x: -1, y: 0 }); await A.tap('dodge', M, 3); await M.frames(20); A.stick(null);
      await taps(M, A, 4, 12);
    } },
    // the Thornring hedge rising round the hero
    { name: 'thornring', hour: 10, dur: 4.5, async setup(M, A) {
      late(A); A.clear(); A.god(true); A.place(-108, 158, Math.PI);
      orbit(M, A, -108, 156, 0.5, 0.75, 24, 20, 9, 7, 1, 4.8, T.pick(52, 66));
      await M.secs(0.5);
    }, async action(M, A) { A.g.trials.startRing(); await M.secs(4.5); } },
    // the Stormcaller on the ridge
    { name: 'stormcaller', hour: 10, dur: 4, async setup(M, A) {
      await fight(M, A, -100, -130, 0.5, [[{ elite: 'stormcaller' }, 5, 0]], { zoom: 0.85, off: 0.5, pitch: -0.04 });
      await M.secs(0.8);
    }, async action(M, A) { await taps(M, A, 5, 12, 2); } },
    // the Moonmother under the hills
    { name: 'moonmother', hour: 10, dur: 4, async setup(M, A) {
      await fight(M, A, 100, -104, 0.7, [[{ elite: 'moonmother' }, 5.5, 0]], { under: true, flame: true, zoom: 0.9, off: 0.45, pitch: -0.06 });
      await M.secs(0.8);
    }, async action(M, A) { await taps(M, A, 5, 12, 2); } },
    // the Foreman, who never finished the giant
    { name: 'foreman', hour: 16.5, dur: 4, async setup(M, A) {
      await fight(M, A, 160, -128, 2.6, [[{ elite: 'foreman' }, 6, 0]], { zoom: 0.9, off: 0.5, pitch: -0.02, flame: true });
      await M.secs(0.8);
    }, async action(M, A) { await taps(M, A, 5, 12, 2); } },
    // the Sleeper King under the downs
    { name: 'sleeper-king', hour: 10, dur: 4, async setup(M, A) {
      await fight(M, A, -150, 118, 0.7, [[{ elite: 'sleeperking' }, 6, 0]], { under: true, flame: true, zoom: 0.9, off: -0.5, pitch: -0.04 });
      await M.secs(0.8);
    }, async action(M, A) { await taps(M, A, 5, 12, 2); } },
    // the Thorn Queen at the heart of the Thornring
    { name: 'thorn-queen', hour: 10, dur: 4, async setup(M, A) {
      await fight(M, A, -108, 150, 0.4, [[{ elite: 'thornqueen' }, 6, 0]], { zoom: 0.9, off: 0.5, pitch: -0.04, flame: true });
      await M.secs(0.8);
    }, async action(M, A) { await taps(M, A, 5, 12, 2); } },
    // Old Hush at the Cold Hearth
    { name: 'old-hush', hour: 10, dur: 4.5, async setup(M, A) {
      await fight(M, A, 84, 16, 0.9, [[{ elite: 'oldhush' }, 6.5, 0]], { under: true, flame: true, zoom: 1.0, off: 0.35, pitch: -0.08 });
      await M.secs(1);
    }, async action(M, A) { await taps(M, A, 5, 12, 2); } },

    // ======================================================= the morning
    // the morning breaking from the High Beacon over a land still asleep: every fire dark, the beacon lit,
    // and one great light walking out from it to every wall of the zone (src/game/happenings.ts)
    // The scene's own lens swings through the tower's rope and wall as it cuts in, so the shot holds its own:
    // beside the tower, rising, looking out over the land toward the Hollow as the light walks out over it
    // (the scene's cineShot and cineMove are stilled; each shot has a fresh page).
    { name: 'morning-wakes', hour: 6.3, dur: 10, async setup(M, A) {
      A.story({ chapter: 'main_morning_breaks', level: 15, fires: [] }); A.clear();
      const at = A.at('beacon_ridge'); A.place(at.x + 2, at.z + 3, 0);
      // the fire's own position is the bowl on top of the tower (A.at gives its foot)
      const f = A.g.world.fires.fires.get('beacon_ridge').pos;
      const l = Math.hypot(f.x, f.z) || 1, dx = -f.x / l, dz = -f.z / l, sx = -dz, sz = dx;
      const side = T.pick(1, 0.5);
      const p = (back, s, up) => [f.x - dx * back + sx * s * side, f.y + up, f.z - dz * back + sz * s * side];
      const a = (out, down, s = 0) => [f.x + dx * out + sx * s * side, f.y - down, f.z + dz * out + sz * s * side];
      move(M, p(9, 7, 2.5), p(30, 16, 20), a(60, 22, -18), a(300, 115, -30), 10.4, T.pick(55, 70));
      await M.secs(0.4);
    }, async action(M, A) {
      const cam = A.g.cam; cam.cineShot = () => {}; cam.cineMove = () => {};
      A._hour = null; A.g.world.fires.light('beacon_ridge'); A.hap.startMorning(); await M.secs(10);
    } },
    // the morning breaking from the High Beacon (the old cut's shot, the land already awake)
    { name: 'morning', hour: 6.5, dur: 4.5, async setup(M, A) {
      late(A); A.clear();
      const f = A.at('beacon_ridge'); A.place(f.x + 2, f.z + 3, 0);
      await M.secs(0.4); A._hour = null; A.hap.startMorning(); await M.secs(1.5);
    }, async action(M) { await M.secs(4.5); } },
  );
})();

// =====================================================================
// The polished 30 s trailer (cuts.json `trailer-30`; docs/media/trailer/TRAILER-30.md has the storyboard).
// Every name starts `t30-`. What these shots keep to, that the older ones above did not:
//   - the hero, when the subject, is seen from the front or three-quarter (heroCam's `az` is the lens's bearing
//     from the hero's own facing: 0 is dead ahead of him); running, riding and gliding shots lead or flank;
//   - the world's HUD is off (A.clean: no ground warnings, no course guidance);
//   - every lens moves, on a glide already under way at any cut, keyed to the frame number.
(() => {
  const T = window.TRAILER, H = window.__media;
  const ang = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  const lerp3 = (a, b, e) => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e];
  /** half linear, half smoothstep: moving at any frame a cut takes, settling only at the very ends */
  const glide = (k) => 0.55 * k + 0.45 * k * k * (3 - 2 * k);
  const k01 = (f0, secs) => Math.max(0, Math.min(1, (H.frame - f0) / Math.max(1, secs * 60)));
  const val = (x, e) => (Array.isArray(x) ? x[0] + (x[1] - x[0]) * e : x);
  const late = (A, o = {}) => A.story({ chapter: 'main_long_stair', level: 19, ...o });
  const ahead = (x, z, yaw, d, side = 0) => [x + Math.sin(yaw) * d + Math.cos(yaw) * side, z + Math.cos(yaw) * d - Math.sin(yaw) * side];

  /** run fn every frame of the shot (staging and recording) */
  const every = (fn) => { const prev = T.pre; T.pre = () => { if (prev) prev(); fn(); }; };
  /** folk and passing adventurers within r metres of the lens are not drawn (a villager's hat filling the frame's corner) */
  const clearLens = (A, r = 6) => {
    const folk = A.g.systems.find((x) => x && x.people instanceof Map), life = A.g.life, c = A.g.engine.camera.position;
    const near = (x, z) => (x - c.x) ** 2 + (z - c.z) ** 2 < r * r;
    every(() => {
      if (folk) for (const p of folk.people.values()) if (near(p.x, p.z)) p.rig.root.visible = false;
      if (life && life.bodies) for (const b of life.bodies.values()) { const q = b.rig.root.position; if (near(q.x, q.z)) b.rig.root.visible = false; }
    });
  };
  /** the hoops' hanging streamers, which read as posts that stop in mid-air, drawn up into the hoop */
  const trimRibbons = (A, id) => {
    const gates = A.g.courses.byId.get(id).gates || A.g.courses.byId.get(id).def.gates, pts = [], V = A.g.player.pos.constructor, v = new V(); let n = 0;
    for (const q of gates) if (q.y > 0.01) pts.push([q.x, A.ground(q.x, q.z) + q.y, q.z, q.r]);
    A.g.engine.scene.traverse((m) => {
      const pos = m.isMesh && !m.isSkinnedMesh && !m.isInstancedMesh && m.geometry.attributes.position; if (!pos) return;
      m.updateWorldMatrix(true, false); let hit = false;
      if (m.geometry.boundingSphere === null) m.geometry.computeBoundingSphere();
      const bs = m.geometry.boundingSphere.clone().applyMatrix4(m.matrixWorld);
      for (const [x, y, z, r] of pts) {
        if (Math.hypot(bs.center.x - x, bs.center.y - y, bs.center.z - z) > bs.radius + r + 6) continue;
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
          const h = Math.hypot(v.x - x, v.z - z), dy = v.y - y;
          if (h > r * 0.75 || dy > -r * 0.8 || dy < -r - 5 || Math.hypot(h, dy) < r + 0.42) continue;
          v.y = y - Math.sqrt(r * r - h * h); v.applyMatrix4(m.matrixWorld.clone().invert()); pos.setXYZ(i, v.x, v.y, v.z); hit = true; n++;
        }
      }
      if (hit) pos.needsUpdate = true;
    });
    T.note('ribbons ' + n);
  };
  /** the shot owns the lens: a scene the game plays (shelter, morning, stampede) may not move it */
  const ownLens = (A) => { const cam = A.g.cam; cam.cineMove = () => {}; cam.cineEnd = () => {}; };

  /** a fixed lens moving from p0 to p1, looking from a0 to a1, over secs */
  const move = (M, p0, p1, a0, a1, secs, fov = 50) => {
    const f0 = H.frame;
    M.cam({ pos: () => lerp3(p0, p1, glide(k01(f0, secs))), at: () => lerp3(a0, a1, glide(k01(f0, secs))), fov });
  };
  /** a lens round (cx, cy, cz): bearing b (0 south of it, PI/2 east), d out, h up; each may be [from, to] */
  const orbit = (M, c, o) => {
    const f0 = H.frame, secs = o.secs ?? 4;
    const at = () => { const e = glide(k01(f0, secs)); return [c[0], c[1] + val(o.lookUp ?? 0, e), c[2]]; };
    M.cam({ pos: () => { const e = glide(k01(f0, secs)), b = val(o.b, e), d = val(o.d, e); return [c[0] + Math.sin(b) * d, c[1] + val(o.h, e), c[2] + Math.cos(b) * d]; }, at, fov: o.fov ?? 50 });
  };

  /**
   * A lens set by the hero (B7). `az` is the lens's bearing from the hero's facing (0 dead ahead, so the lens
   * sees the face; +PI/2 his right; PI behind), `d` metres out, `h` up from the feet; it looks at a point `ahead`
   * metres along the facing, `side` to the right, `lookUp` up. az, d, h, ahead, side and lookUp may be
   * [from, to], glided over `secs`. The heading is o.yaw, or the hero's facing at the call; o.followYaw turns
   * with him (o.ofYaw()); o.follow rides along with him (or o.of(), a mount), smoothed by o.k.
   */
  const heroCam = (M, A, o = {}) => {
    const P = A.g.player, f0 = H.frame, secs = o.secs ?? 4;
    const src = () => (o.of ? o.of() : P.pos);
    const s0 = src(), fixed = [s0.x, s0.y, s0.z];
    let yaw = o.yaw ?? P.yaw, base = null, last = -1, pos = null, at = null;
    const tick = () => {
      if (H.frame === last) return;
      last = H.frame;
      const e = glide(k01(f0, secs)), s = src();
      if (o.followYaw) { const want = o.ofYaw ? o.ofYaw() : P.yaw; yaw += Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) * (o.ky ?? 0.08); }
      const q = o.follow ? [s.x, s.y, s.z] : fixed;
      base = base && o.follow ? lerp3(base, q, o.k ?? 0.25) : q;
      const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -fz, rz = fx;
      const az = val(o.az ?? 0.6, e), d = val(o.d ?? 6, e), h = val(o.h ?? 1.6, e), ah = val(o.ahead ?? 0, e), lu = val(o.lookUp ?? 1.1, e), sd = val(o.side ?? 0, e);
      const dx = fx * Math.cos(az) + rx * Math.sin(az), dz = fz * Math.cos(az) + rz * Math.sin(az);
      pos = [base[0] + dx * d, base[1] + h, base[2] + dz * d];
      if (o.minY !== undefined) pos[1] = Math.max(pos[1], o.minY);
      if (o.ground) { const gy = o.ground(pos[0], pos[2]); pos[1] = Math.max(pos[1], gy + o.groundUp); }
      at = [base[0] + fx * ah + rx * sd, base[1] + lu, base[2] + fz * ah + rz * sd];
    };
    M.cam({ pos: () => { tick(); return pos; }, at: () => { tick(); return at; }, fov: o.fov ?? 50 });
  };
  /** hold the hero's facing at yaw (a standing pose that reads; the game turns him only when he acts) */
  const face = (A, yaw) => { const P = A.g.player; P.yaw = yaw; every(() => { P.yaw = yaw; }); };
  /** run (or ride, or glide) the hero along heading yaw: the stick held forward and the rig's yaw on the heading */
  const run = (A, yaw, stick = { x: 0, y: 1 }) => {
    const cam = A.g.cam;
    cam.yaw = yaw;
    every(() => { cam.yaw = yaw; });
    A.stick(stick);
  };
  const taps = async (M, A, n, gap = 14, skillAt = -1) => {
    for (let i = 0; i < n; i++) { await A.tap(i === skillAt ? 'skill' : 'attack', M, 4); await M.frames(gap); }
  };
  /** staged foes last the shot: hit, flinching and fighting back, but never dead before the cut */
  const tough = (foes, k = 8) => { for (const e of foes) { e.maxHp *= k; e.hp = e.maxHp; } };
  /**
   * The blow lands when the weapon does: the game strikes at a fixed point of the swing, from metres away, so here
   * the strike waits until the weapon's flame is within `r` metres of foe e's middle, and the flash, the flinch and
   * the sparks fall on the frame the two meet. The wind-up, which shows his face, is held `wind` frames first; the
   * blow then leans `rest` frames where it bit, and the rest of the swing, which would turn his back to the lens, is
   * left out. Every swing is the first of the string. Returns { start, hit }, the frames the two fell on.
   */
  const blow = (A, e, { r = 1.2, wind = 0, rest = 14 } = {}) => {
    const P = A.g.player, b = { start: -1, hit: -1, wind }; let atk = null, at = -1, near = 9;
    every(() => {
      const a = P.atk;
      if (a !== atk) { if (atk && at < 0) T.note('missed by ' + near.toFixed(2)); atk = a; at = -1; near = 9; if (a) b.start = H.frame; }
      P.combo = 0;
      if (!a || a.hold) return;
      if (at >= 0) {
        if (H.frame - at > rest) { P.atk = null; P.state = 'normal'; P.anim.action = ''; } else a.t = a.hitT + a.dur * 0.05 * k01(at, rest / 60);
        return;
      }
      if (H.frame - b.start < wind) { a.t = Math.min(a.t, 0.16 * a.dur); a.at = [2]; return; }
      const d = Math.hypot(P.ember.x - e.x, P.ember.z - e.z); near = Math.min(near, d);
      if (d < r && a.t / a.dur > 0.2) { at = b.hit = H.frame; a.hitT = a.t; a.at = [0]; T.note('blow ' + (H.frame - b.start - wind) + ' after the wind-up, d ' + d.toFixed(2)); } else a.at = [2];
    });
    return b;
  };
  /**
   * A foe where the shot wants it, its legs true to the ground: path() gives [x, z] each frame, and the foe is drawn
   * there with its gait run at the speed it really covers (a foe merely held in place runs on the spot, since the
   * game's rules still drive it). `stride` is radians of gait a metre; `pose(a)` may set the rest of its animation.
   */
  const staged = (A, e, path, { stride, pose } = {}) => {
    const P = A.g.player.pos, c = A.g.foes.views.get(e.uid).c, upd = c.update.bind(c); let last = null;
    c.update = (dt) => {
      const [x, z] = path(), a = c.anim;
      const v = last && dt > 1e-5 ? Math.min(14, Math.hypot(x - last[0], z - last[1]) / (1 / 60)) : 0;
      if (!last || H.frame !== last[2]) last = [x, z, H.frame];
      e.x = x; e.z = z; e.yaw = ang(x, z, P.x, P.z);
      c.group.position.x = x; c.group.position.z = z; c.group.rotation.y = e.yaw;
      a.speed = v;
      if (stride) a.phase -= v * dt * (c.family.stride - stride);
      if (pose) pose(a);
      upd(dt);
    };
  };
  /**
   * The boars at a long gallop: the game's gait runs 2.3 radians a metre, quicker at a charge than a trailer's 30
   * frames a second can draw (the legs seem to shuffle on the spot). Here a stride covers 4.6 m, and between strides
   * the boar stretches out and leaves the ground, its rider with it.
   */
  const gallop = (A) => {
    const b0 = A.g.travel.boar, proto = Object.getPrototypeOf(b0), upd = proto.update, root = A.g.player.rig.root;
    b0.update = function (dt) {
      const a = this.anim, keep = a.air, vy = a.vy, run = Math.max(0, Math.min(1, (a.speed - 5) / 4)), x = a.phase - 2.25, up = Math.max(0, Math.cos(x)) * run;
      a.phase -= a.speed * dt * (2.3 - 1.37);
      if (keep < 0.3) a.vy = -7 * Math.sin(x);
      a.air = Math.max(keep, 0.95 * up);
      upd.call(this, dt);
      a.air = keep; a.vy = vy;
      if (keep < 0.3) { this.group.position.y += 0.32 * up; if (A.g.travel.riding) root.position.y += 0.32 * up; }
    };
  };
  /** the hero fights from where he stands: no step or lunge carries him, or his foe, out of the frame */
  const planted = (A) => {
    const P = A.g.player, x = P.pos.x, z = P.pos.z;
    every(() => { if (P.atk) P.atk.lunge = 0; P.vel.x = 0; P.vel.z = 0; P.pos.x = x; P.pos.z = z; });
  };
  /** foes swing and lunge at him but their blows pass: no red marks of his own across the one he lands */
  const untouched = (A) => { const t = A.g.player.target; every(() => { A.g.player.safeT = 1; t.invulnerable = true; }); };
  /**
   * He sits in the barrel as one body with it: chest deep, a hand on the rim either side, tilting as it tilts (the
   * game keeps him upright while the barrel tips, so the wall cuts through him). The barrel tips a few degrees, its
   * pennant behind him, and a floor above the waterline keeps the river from showing inside.
   */
  const inBarrel = (A) => {
    const R = A.g.rigs, P = A.g.player, rig = P.rig, upd = R.update.bind(R), app = rig.apply.bind(rig), I = (n) => rig.index(n);
    const V = P.pos.constructor, Q = rig.root.quaternion.constructor, off = new V(), q = new Q();
    const body = R.rail.body, wood = body.children.find((m) => m.geometry && m.geometry.attributes.color) || body.children[0];
    const floor = wood.clone(); floor.geometry = wood.geometry.clone(); body.add(floor);
    { const g = floor.geometry, pos = g.attributes.position, C = [0.5, 0.46, 0.36]; // the same wood, pressed flat into a disc
      for (let i = 0; i < pos.count; i++) { const r = Math.hypot(pos.getX(i), pos.getZ(i)) || 1, k = Math.min(1, 0.47 / r); pos.setXYZ(i, pos.getX(i) * k, 0.6, pos.getZ(i) * k); }
      pos.needsUpdate = true; }
    rig.apply = (dt, rate) => {
      for (const [n, sd] of [['armL', 1], ['armR', -1]]) rig.set(I(n), -0.55, 0, 1.15 * sd, 1);
      for (const [n, sd] of [['foreL', 1], ['foreR', -1]]) rig.set(I(n), -0.5, 0, -0.5 * sd, 1);
      app(dt, rate);
    };
    every(() => { R.spin = 0.12 * Math.sin(H.frame / 30); R.pitch = Math.max(-0.16, Math.min(0.16, R.pitch)); });
    R.update = (...a) => {
      upd(...a);
      const root = R.rail && R.rail.root; if (!root) return;
      q.copy(root.quaternion); off.set(0, 0.2, 0).applyQuaternion(q);
      rig.root.quaternion.copy(q); rig.root.position.copy(root.position).add(off);
    };
  };
  /** the game cuts away what stands between the lens and the hero, in his shape; a ride he sits in stays whole */
  const noPeek = (A) => { const v = A.g.player.rig.mat.uniforms.uPlayer.value, set = v.set.bind(v); v.set = (x, y, z, w) => set(x, y - 500, z, w); };
  /** the hero at (x, z) facing (tx, tz), unhurtable, foes [kind, ahead, side, opts] in his frame, facing him */
  const fight = async (M, A, x, z, tx, tz, foes, o = {}) => {
    late(A, { melee: o.melee ?? 'staff', level: o.level ?? 19 });
    A.clear(); A.god('full');
    const yaw = ang(x, z, tx, tz);
    const gy = A.place(x, z, yaw, o.under ? 'under' : null);
    if (o.flame) A.g.player.takeFlame();
    await M.frames(6);
    const out = [];
    for (const [k, d, side, fo] of foes) {
      const [fx, fz] = ahead(x, z, yaw, d, side ?? 0);
      out.push(A.spawn(k, fx, fz, { relentless: true, yaw: ang(fx, fz, x, z), under: o.under, level: o.flevel ?? 18, ...(fo || {}) }));
    }
    return { yaw, gy, foes: out };
  };
  /**
   * The game's own boom still runs under a held lens, and when it is squeezed (against a stone or a wall behind
   * the hero) the game hides his body as if the view were in his head (src/game/camera.ts, bodyShown). So the
   * boom is turned to look the way the lens looks every frame, its arm out along the lens's line, where there is
   * room; a shot that drives the hero with run() sets the yaw after this, and wins.
   */
  const boomAlong = (A) => {
    const cam = A.g.cam, eng = A.g.engine.camera, V = A.g.player.pos.constructor, d = new V();
    every(() => { if (cam.cine > 0.5) { eng.getWorldDirection(d); cam.yaw = Math.atan2(d.x, d.z); } });
  };
  /** every t30 shot: the world's HUD off first, the boom along the lens */
  const S = (o) => ({ ...o, async setup(M, A, T2, c) { A.clean(true); boomAlong(A); await o.setup(M, A, T2, c); A.fullSize(); A.hideClutter(); } });

  T.shots.push(
    // ------------------------------------------------------------- act 1: the world
    // the cover: the Hollow awake in the morning sun, cottages, smoke, the pond and its folk, the lens craning
    // down over it from the north-east slope
    S({ name: 't30-hollow', hour: 8.4, dur: 4, async setup(M, A) {
      late(A); A.clear(); A.place(2, 30, Math.PI);
      const gy = A.ground(0, 0);
      orbit(M, [0, gy, 2], { b: [2.8, 2.56], d: [98, 66], h: [46, 27], lookUp: [0, 1], secs: 4.4, fov: 50 });
      await M.secs(0.2);
    } }),
    // the High Beacon on Beacon Ridge, lit, the whole zone below it: rising past the tower, looking out
    S({ name: 't30-ridge', hour: 17.6, dur: 3.5, async setup(M, A) {
      late(A); A.clear();
      const f = A.g.world.fires.fires.get('beacon_ridge').pos; A.place(f.x + 6, f.z + 8, 0.8);
      T.note('beacon bowl ' + [f.x, f.y, f.z].map((v) => v.toFixed(1)).join(','));
      orbit(M, [f.x, f.y - 6, f.z], { b: [3.0, 2.35], d: [30, 26], h: [4, 9], lookUp: [1, -0.6], secs: 4, fov: 52 });
      await M.secs(0.2);
    } }),
    // the Lantern Market in its root hall under the hills, every lantern lit
    S({ name: 't30-market', dur: 3.5, async setup(M, A) {
      late(A); A.clear(); A.place(-43, 26, Math.atan2(12, 12), 'under'); run(A, Math.atan2(12, 12), { x: 0, y: 0.4 });
      const u = (x, z, up) => [x, A.floor(x, z) + up, z];
      move(M, u(-27, 43, 6), u(-33, 36, 4.2), u(-50, 14, 1.5), u(-54, 10, 2.5), 4, 58);
      await M.secs(0.2);
    } }),
    // the Walking Hill striding the east of the zone, the lens low in the grass looking up as it passes
    S({ name: 't30-hill', dur: 3.5, async setup(M, A) {
      late(A); A.clear();
      A.hap.hillU = 182; await M.secs(0.6);
      const hp = A.hap.hillPos, yaw = A.hap.hillYaw, fx = Math.sin(yaw), fz = Math.cos(yaw);
      // 38 m off its right side and ahead of it, low
      const cx = 224, cz = 70;
      A.place(cx + 4, cz + 4, 0);
      T.note('hill at ' + hp.x.toFixed(0) + ',' + hp.y.toFixed(0) + ',' + hp.z.toFixed(0) + ' yaw ' + yaw.toFixed(2) + ' lens ground ' + A.ground(cx, cz).toFixed(1));
      const gy = A.ground(cx, cz), f0 = H.frame;
      M.cam({ pos: () => { const e = glide(k01(f0, 4)); return [cx - 3 * e, gy + 15 - e * 3, cz - 4 * e]; }, at: () => { const q = A.hap.hillPos; return [q.x, q.y - 5, q.z]; }, fov: 56 });
      await M.secs(0.2);
    } }),

    // ------------------------------------------------------------- act 2: the play
    // the boar at full charge across the meadow, the lens ahead of him off his right shoulder
    S({ name: 't30-boar', hour: 9.6, dur: 3.5, async setup(M, A) {
      late(A, { flags: ['boar_tamed'] }); A.clear();
      const yaw = -0.46;
      A.place(40, 90, yaw); A.g.travel.mount(false);
      gallop(A); run(A, yaw); A.hold('sprint', true); await M.secs(1.2);
      heroCam(M, A, { yaw, follow: true, k: 0.3, az: [1.1, 0.8], d: [7, 6.2], h: 1.1, lookUp: 1.2, ahead: 0.9, secs: 4, fov: 50 });
      await M.secs(0.2);
    }, async after(M, A) { A.stick(null); A.hold('sprint', false); } }),
    // off Beacon Ridge on a thistledown head, the little spirits drifting beside: the lens ahead, looking back
    S({ name: 't30-glide', hour: 9.8, dur: 3.5, async setup(M, A) {
      late(A); A.clear();
      const yaw = Math.atan2(24, 16), [x, z] = ahead(-132, -162, yaw, 3);
      A.place(x, z, yaw, A.ground(x, z) + 50); A.g.travel.holding = true; A.g.travel.startGlide();
      run(A, yaw); trimRibbons(A, 'drift'); await M.secs(2.2);
      heroCam(M, A, { yaw, follow: true, k: 0.35, az: [0.55, 0.3], d: [7, 6], h: [0.6, 0.2], lookUp: 0.6, secs: 4, fov: 52 });
      await M.secs(0.2);
    }, async after(M, A) { A.stick(null); } }),
    // the first flame: on a sleeping land the hero lights the Pondside Brazier and the colour rolls out over the
    // Hollow from it; the lens at his front quarter, the bowl between, pulling back and up to see it spread
    S({ name: 't30-wake', hour: 6.6, dur: 5, async setup(M, A) {
      A.story({ chapter: 'main_first_light', level: 1, fires: 'none', started: true }); A.clear();
      const f = A.at('hollow_pond'), yaw = Math.atan2(-1.6, -0.6);
      const hx = f.x + 1.6, hz = f.z + 0.6;
      A.place(hx, hz, yaw); A.g.player.takeFlame(); face(A, yaw);
      heroCam(M, A, { yaw, az: [-0.95, -0.8], d: [4.4, 8.5], h: [1.5, 4.2], ahead: 0.8, lookUp: [1.1, 0.8], secs: 5.4, fov: 52 });
      await M.secs(0.4); clearLens(A, 7);
    }, async action(M, A) { await M.secs(0.5); await A.tap('interact', M, 4); await M.secs(4); } }),
    // the Burning Arc at the Nine Wicks: one sweep of the burning staff and the ring of nine bowls catches
    S({ name: 't30-wicks', hour: 10.5, dur: 3, async setup(M, A) {
      late(A, { melee: 'staff', unlit: ['downs_ninewicks'] }); A.clear();
      const [cx, cz] = A.P.nine_wicks, yaw = 0.6, b = yaw + 0.5, hx = cx + Math.sin(b) * 1.6, hz = cz + Math.cos(b) * 1.6;
      A.place(hx, hz, yaw); A.g.player.takeFlame(); face(A, yaw);
      const gy = A.ground(hx, hz), fx = A.g.world.particles, shape = 3;
      fx.ring = (x, y, z, color, size, life, glow) => fx.emit({ x, y, z, life, size: size * 0.2, sizeEnd: size * 0.9, color, glow, shape, additive: true, flat: true }); // laid flat: upright, the turf cuts them off
      orbit(M, [hx, gy + 0.9, hz], { b: [b - 0.1, b + 0.2], d: [5.8, 4.8], h: [2.7, 2.1], lookUp: 0.35, secs: 3.4, fov: 64 });
      await M.secs(0.4);
    }, async action(M, A) { await M.secs(0.4); await A.tap('skill', M, 4); await M.secs(1); T.note('wicks lit ' + A.g.world.fires.isLit('downs_ninewicks')); await M.secs(1); } }),
    // the Millrace: in the barrel down the white water, the lens ahead and beside
    S({ name: 't30-millrace', hour: 10, dur: 3, async setup(M, A) {
      late(A); A.clear(); noPeek(A);
      const c = A.g.courses.byId.get('millrace'), R = A.g.rigs, P = A.g.player;
      A.place(c.sx, c.sz, c.facing ?? 0); M.cam({ yaw: c.facing ?? 0, pitch: -0.15, zoom: 1.2 });
      await M.frames(4); A.g.courses.start('millrace'); await M.secs(3.6); A.stick({ x: 0, y: 1 });
      inBarrel(A);
      await M.secs(3.4);
      heroCam(M, A, { yaw: 0.25, follow: true, k: 0.16, az: [0.12, -0.2], d: [6.2, 5.6], h: [1.2, 1.6], side: [1.5, -1.3], lookUp: [0.7, 0.35], secs: 3, fov: 50 });
      await M.secs(0.2);
    }, async after(M, A) { A.stick(null); } }),
    // the bronze greatsword's heavy on two rams in the quarry at sunset
    S({ name: 't30-greatsword', hour: 17.4, dur: 3, async setup(M, A) {
      const f = await fight(M, A, -100, -130, -100 + Math.sin(0.5) * 5, -130 + Math.cos(0.5) * 5, [['torram', 2.6, -0.6], ['torram', 3.2, -1.8]], { melee: 'greatsword' });
      tough(f.foes, 10); untouched(A); face(A, f.yaw);
      const strike = A.g.strike.bind(A.g), fx = A.g.world.particles;
      A.g.strike = (o) => { const hits = strike(o); if (hits.length) { const t = hits[0].enemy, [bx, bz] = ahead(t.x, t.z, ang(t.x, t.z, o.x, o.z), 1.0), h = { x: bx, y: t.y + 0.85, z: bz }; fx.burst(h.x, h.y + 0.1, h.z, 4.2, 0xfff4d6, 0.3); fx.flash(h.x, h.y, h.z, 0xffe2a0, 3, 0.18, 3); fx.sparks(h.x, h.y, h.z, 26, 0xffd98a, 8, 0.2); } return hits; };
      heroCam(M, A, { yaw: f.yaw, az: [-1.1, -0.95], d: [6, 5.4], h: 1.5, ahead: 1.8, side: 0.8, lookUp: 1, secs: 3.4, fov: 52, ground: (x, z) => A.ground(x, z), groundUp: 1.2 });
      await M.secs(0.3);
    }, async action(M, A) { await M.secs(0.2); A.hold('heavy', true); await M.secs(0.6); A.hold('heavy', false); await M.secs(0.9); await taps(M, A, 2, 14); } }),
    // the glowworm sky: a flame raised in the deep cave and the roof lifts off in one swirling cloud
    S({ name: 't30-glowworms', dur: 4.5, async setup(M, A) {
      late(A); A.clear();
      const yaw = Math.atan2(15, -6);
      A.place(100, -104, yaw, 'under'); face(A, yaw);
      const gy = A.floor(100, -104);
      move(M, [95.4, gy + 1.8, -102.1], [94.4, gy + 1.0, -101.7], [108, gy + 4, -107], [112, gy + 11, -109], 5.3, 62);
      await M.secs(0.3);
    }, async action(M, A) { await M.secs(0.3); A.g.player.takeFlame(); await M.secs(4); } }),
    // rain at the Moss Shrine: the hero shares his leaf with the small wet spirit
    S({ name: 't30-rain', hour: 10, weather: 'rain', dur: 4, async setup(M, A) {
      late(A); A.clear();
      const hap = A.hap, s = hap.spiritHome;
      A.place(s.x + 2, s.z + 2, 0); await M.secs(2.5);
      hap.startShelter(); ownLens(A); await M.secs(1.6);
      const yaw = hap.shelterYaw;
      heroCam(M, A, { yaw, az: [0.42, 0.25], d: [5.2, 4.3], h: [1.2, 1.0], ahead: 0.3, side: -0.4, lookUp: 1.05, secs: 4.4, fov: 46 });
      await M.secs(0.2);
    } }),
    // the Hollow at night: the hero runs through the lanes with the flame on his staff, the lamps lit round him
    S({ name: 't30-night', hour: 21.6, dur: 3, async setup(M, A) {
      late(A); A.clear();
      const yaw = Math.PI;
      A.place(2, 48, yaw); A.g.player.takeFlame();
      run(A, yaw); await M.secs(1.4);
      heroCam(M, A, { yaw, follow: true, k: 0.3, az: [0.45, 0.3], d: [5.2, 4.6], h: 1.3, lookUp: 1.1, ahead: 1, secs: 3.4, fov: 52 });
      await M.secs(0.2);
    }, async after(M, A) { A.stick(null); } }),

    // ------------------------------------------------------------- act 3: the spectacle
    // the Stampede: on the boar in the thick of the wild herd as the whole herd clears the downs wall at once;
    // the lens low on the far side of the wall (where the game's own clip stands), looking back up at them
    S({ name: 't30-stampede', hour: 10, dur: 4, async setup(M, A) {
      late(A, { flags: ['boar_tamed'] }); A.clear(); ownLens(A);
      const hap = A.hap, Q = A.g.quests, st = Q.status.bind(Q);
      Q.status = (id) => (id === 'happening_stampede' ? 'active' : st(id));
      hap.herdCool = 0;
      A.place(-150, 150, 0); await M.frames(10);
      const V = A.g.player.pos.constructor, c = hap.runAt(0, new V()), yaw = Math.PI / 2;
      A.place(c.x - 1, c.z + 4, yaw); A.g.travel.mount(false); await M.frames(4);
      await M.secs(1.75);
      run(A, yaw);
      await M.secs(2.9);
      T.note('herd ' + hap.herdState + ' u ' + hap.herdU.toFixed(1) + ' wall ' + hap.wallU.toFixed(1) + ' hero x ' + A.g.player.pos.x.toFixed(1));
      const W = { x: -96, z: 202 }, cx = W.x + 12, cz = W.z + 15, gy = A.ground(cx, cz), f0 = H.frame;
      M.cam({ pos: () => { const e = glide(k01(f0, 4.4)); return [cx + 2 * e, gy + 2.2 + 0.6 * e, cz + 1 * e]; },
        at: () => { const u = Math.max(hap.wallU - 9, Math.min(hap.wallU + 8, hap.herdU)), q = hap.runAt(u, new V()); return [q.x, A.ground(q.x, q.z) - 0.2, q.z]; }, fov: 37 });
      await M.secs(0.1);
    }, async after(M, A) { A.stick(null); } }),
    // the Thorn Queen at the heart of the Thornring, its standing stones round them
    S({ name: 't30-thornqueen', hour: 10.5, dur: 2, async setup(M, A) {
      const [cx, cz] = A.P.thornring, V = 8.5, STOP = 3.25, SWING = 8;
      const f = await fight(M, A, cx + 4.4, cz + 2.4, cx + 8.4, cz - 2.1, [[{ elite: 'thornqueen' }, 7, 0, { level: 20 }]], { flame: true, level: 20 });
      const e = f.foes[0], P = A.g.player.pos, at = (d) => ahead(P.x, P.z, f.yaw, d);
      tough(f.foes, 8); untouched(A); planted(A); face(A, f.yaw);
      // she charges in, and the staff stops her: the swing is let go so the two arrive together
      const b = blow(A, e, { r: 1.8, wind: 40, rest: 60 });
      const left = () => (b.start < 0 ? b.wind + SWING : b.start + b.wind + SWING - H.frame);
      staged(A, e, () => at(b.hit >= 0 ? STOP + 0.55 * (1 - Math.exp(-(H.frame - b.hit) / 7)) : STOP + Math.max(0, left()) * V / 60), { stride: 1.5, pose: (a) => {
        const n = left();
        a.stage = 0; a.state = 'chase';
        if (b.hit >= 0) { if (H.frame - b.hit < 40) a.state = 'stagger'; } else if (n < 16) { a.stage = 1; a.anim = 'bite'; a.t = 1 - Math.max(0, n) / 16; }
      } });
      heroCam(M, A, { yaw: f.yaw, az: [1.0, 0.92], d: [6.3, 5.9], h: 1.4, ahead: [2.3, 2.1], lookUp: 1.35, secs: 2, fov: 54 });
      await M.secs(0.5);
    }, async action(M, A) { await A.tap('attack', M, 4); await M.secs(2); } }),
    // Old Hush, the last snuffer, at the Cold Hearth, face to face with the lamplighter
    S({ name: 't30-hush', dur: 2, async setup(M, A) {
      const f = await fight(M, A, 84, 16, 84 + Math.sin(0.9) * 6, 16 + Math.cos(0.9) * 6, [[{ elite: 'oldhush' }, 3.6, 0, { level: 20 }]], { under: true, flame: true, level: 20 });
      const e = f.foes[0], P = A.g.player.pos;
      tough(f.foes, 8); untouched(A); planted(A); face(A, f.yaw);
      const b = blow(A, e, { r: 1.95, wind: 24, rest: 60 });
      staged(A, e, () => ahead(P.x, P.z, f.yaw, 3.59 + (b.hit >= 0 ? 0.4 * (1 - Math.exp(-(H.frame - b.hit) / 5)) : 0)));
      heroCam(M, A, { yaw: f.yaw, az: [1.1, 0.95], d: [6.7, 6.1], h: 1.1, ahead: 1.9, lookUp: 2, secs: 2, fov: 60 });
      await M.secs(0.5);
    }, async action(M, A) { await A.tap('attack', M, 4); await M.secs(2); } }),
    // Morning Breaks: the High Beacon lit and the morning walking out from it over the whole sleeping zone; the
    // hero on the beacon's top by the burning bowl, three-quarter to the lens, the land below him waking
    S({ name: 't30-morning', hour: 6.3, dur: 4, async setup(M, A) {
      A.story({ chapter: 'main_morning_breaks', level: 15, fires: [] }); A.clear(); ownLens(A);
      const f = A.g.world.fires.fires.get('beacon_ridge').pos, out = Math.atan2(-f.x, -f.z), P = A.g.player.pos;
      // he lands on the deck before the morning holds him still; the drawn deck is 0.69 m above the one that
      // bears him (beaconTower in src/art/kit.ts, its last lathe), so he is stood on the drawn one
      A.place(f.x + Math.sin(out) * 2.5, f.z + Math.cos(out) * 2.5, out, f.y - 3.5); await M.secs(1);
      A.g.player.takeFlame();
      A._hour = null; A.g.world.fires.light('beacon_ridge'); A.hap.startMorning();
      const pl = A.g.player, at = [P.x, f.y - 3.66 + 0.7, P.z];
      pl.override = () => { pl.vel.set(0, 0, 0); P.set(...at); pl.grounded = true; };
      await M.secs(2.2);
      face(A, out + 0.3);
      heroCam(M, A, { yaw: out, az: [0.75, 0.4], d: [4.4, 6], h: [2, 3], lookUp: [1.6, 1.5], secs: 4.4, fov: 58 });
      await M.secs(0.1);
      T.note('hero under the flame ' + (f.y - P.y).toFixed(2));
    } }),
  );
})();
