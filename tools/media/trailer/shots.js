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
