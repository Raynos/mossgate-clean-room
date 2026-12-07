// The trailer's shots, as data, recorded in landscape and portrait. Runs in the
// page after runner.js, the adapter and trailer/capture.js (trailer/shoot.mjs).
// Each shot is staged in setup (not recorded), then action runs while `dur`
// seconds are recorded. Only the canvas is recorded, so the HUD is never in a
// frame. Staging is the same as the stills (tools/media/shots.js): a late save
// set by script, spawned foes, the hero kept alive, held lenses.
//
// A shot: { name, hour, weather, seed, dur, setup(M, A, T, c), action(M, A, T, c), after(M, A, T, c) }.
// T.pick(l, p) picks the landscape or the portrait value.
(() => {
  const T = window.TRAILER;
  const ease = (k) => k * k * (3 - 2 * k);
  const lerp3 = (a, b, e) => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e];
  const late = (A, o = {}) => A.story({ chapter: 'main_long_stair', level: 19, ...o });
  const ahead = (x, z, yaw, d, side = 0) => [x + Math.sin(yaw) * d + Math.cos(yaw) * side, z + Math.cos(yaw) * d - Math.sin(yaw) * side];
  /** a held lens moving from p0 to p1 over secs, looking from a0 to a1 */
  const move = (M, p0, p1, a0, a1, secs, fov) => {
    const n = Math.max(1, Math.round(secs * 60));
    let f = 0, g = 0;
    M.cam({ pos: () => lerp3(p0, p1, ease(Math.min(1, f++ / n))), at: () => lerp3(a0, a1, ease(Math.min(1, g++ / n))), fov });
  };
  /** the hero at (x, z) facing yaw, foes [kind, ahead, side, opts] set on him, the boom held off his shoulder */
  const fight = async (M, A, x, z, yaw, foes, o = {}) => {
    late(A, { melee: o.melee ?? 'staff', ranged: o.ranged, drawn: o.drawn });
    A.clear(); A.god(!!o.god);
    A.place(x, z, yaw, o.under ? 'under' : null);
    if (o.flame) A.g.player.takeFlame();
    M.cam({ yaw: yaw + (o.off ?? 0.45), pitch: o.pitch ?? -0.18, zoom: T.pick(o.zoom ?? 1.4, (o.zoom ?? 1.4) * 1.15) });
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

  T.shots.push(
    // the Hollow at first light, the lens drifting in over the pond from the north-east slope (the bearing of
    // zone/hollow-from-above; the old south-east path flew into an oak crown planted on that slope)
    { name: 'hollow-dawn', hour: 6.6, dur: 4.5, async setup(M, A) {
      late(A); A.clear(); A.place(2, 30, Math.PI);
      const gy = A.ground(0, 0), b = 2.6, at = (d, up) => { const x = Math.sin(b) * d, z = 2 + Math.cos(b) * d; return [x, Math.max(A.ground(x, z), gy) + up, z]; };
      move(M, at(76, 30), at(60, 22), [0, gy, 2], [-2, gy + 1, 0], 4.8, T.pick(50, 66));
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
    // gliding off Beacon Ridge
    { name: 'glide', hour: 9.5, dur: 4.5, async setup(M, A) {
      late(A); A.clear();
      // just past the Drift's first hoop, gliding at the second (a lens beside the start sat inside a hoop)
      const yaw = Math.atan2(24, 16), [x, z] = ahead(-132, -162, yaw, 3);
      A.place(x, z, yaw, A.ground(x, z) + 46); A.g.travel.holding = true; A.g.travel.startGlide();
      M.camFree(); A.g.cam.face(yaw, -0.12); A.stick({ x: 0, y: 1 });
      await M.secs(0.5);
    }, async action(M) { await M.secs(4.5); } },
    // a staff fight and the Burning Arc
    { name: 'staff-fight', hour: 10, dur: 4.5, async setup(M, A) {
      await fight(M, A, 60, 70, Math.PI / 2, [['mossling', 2.6, 1, { level: 18 }], ['mossling', 3, -1, { level: 18 }], ['mossling', 4.5, 0, { level: 18 }]], { flame: true });
    }, async action(M, A) { await taps(M, A, 5, 12, 3); await M.secs(1); } },
    // the boar at a gallop
    { name: 'boar', hour: 9.5, dur: 4.5, async setup(M, A) {
      late(A); A.clear(); A.place(40, 90, 0.5); A.g.travel.mount(true);
      M.cam({ yaw: 0.5 + 1.2, pitch: -0.1, zoom: T.pick(1.4, 1.6) });
      await M.secs(0.4); A.stick({ x: 0, y: 1 }); A.hold('sprint', true); await M.secs(0.8);
    }, async action(M) { await M.secs(4.5); } },
    // the millrace barrel
    { name: 'millrace', hour: 9.5, dur: 4.5, async setup(M, A) {
      late(A); A.clear();
      const c = A.g.courses.byId.get('millrace');
      A.place(c.sx, c.sz, c.facing ?? 0); M.cam({ yaw: c.facing ?? 0, pitch: -0.15, zoom: T.pick(1.4, 1.6) });
      await M.frames(4); A.g.courses.start('millrace'); await M.secs(4.4);
    }, async action(M) { await M.secs(4.5); } },
    // the giant in the quarry
    { name: 'giant', hour: 9.5, dur: 4.5, async setup(M, A) {
      late(A); A.clear(); A.place(160, -128, 2.6);
      move(M, [140, 270, -60], [170, 285, -70], [186, 235, -168], [186, 240, -168], 4.8, T.pick(50, 62));
      await M.secs(0.3);
    }, async action(M) { await M.secs(4.5); } },
    // the glowworm sky under the hills
    { name: 'glowworms', hour: 9.5, dur: 4.5, async setup(M, A) {
      late(A); A.clear(); A.place(100, -104, 0.7, 'under');
      const gy = A.floor(100, -104);
      move(M, [96, gy + 2.5, -110], [102, gy + 4, -100], [118, gy + 3, -84], [120, gy + 10, -84], 4.8, T.pick(55, 70));
      await M.secs(0.3);
    }, async action(M) { await M.secs(4.5); } },
    // the Bellwether's charge
    { name: 'elite', hour: 10, dur: 4.5, async setup(M, A) {
      await fight(M, A, 60, 70, Math.PI / 2, [[{ elite: 'bellwether' }, 9, 4]], { zoom: 1.7, off: 0.35 });
      await M.secs(0.8);
    }, async action(M, A) {
      await M.secs(0.8); A.stick({ x: -1, y: 0 }); await A.tap('dodge', M, 3); await M.frames(20); A.stick(null);
      await taps(M, A, 4, 12);
    } },
    // the Thornring hedge rising
    { name: 'thornring', hour: 10, dur: 4.5, async setup(M, A) {
      late(A); A.clear(); A.place(-108, 158, Math.PI);
      M.cam({ yaw: Math.PI, pitch: -0.3, zoom: T.pick(1.7, 1.7) });
      await M.secs(0.5);
    }, async action(M, A) { A.g.trials.startRing(); await M.secs(4.5); } },
    // Old Hush at the Cold Hearth
    { name: 'old-hush', hour: 10, dur: 4.5, async setup(M, A) {
      await fight(M, A, 84, 16, 0.9, [[{ elite: 'oldhush' }, 8, 0]], { under: true, flame: true, zoom: 1.7, off: 0.3 });
      await M.secs(1);
    }, async action(M, A) { await taps(M, A, 5, 12, 2); } },
    // the morning breaking from the High Beacon
    { name: 'morning', hour: 6.5, dur: 4.5, async setup(M, A) {
      late(A); A.clear();
      const f = A.at('beacon_ridge'); A.place(f.x + 2, f.z + 3, 0);
      await M.secs(0.4); A._hour = null; A.hap.startMorning(); await M.secs(1.5);
    }, async action(M) { await M.secs(4.5); } },
  );
})();
