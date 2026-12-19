// The trailer's shots, as data. Runs in the page after runner.js, the adapter
// and trailer/capture.js (shoot.mjs trailer, or trailer/<name> for one).
// Each shot is staged in setup (not recorded), then action runs while `dur`
// seconds are recorded. Only the canvas is recorded, so the HUD is never in a
// frame. Staging is the same as the stills (tools/media/shots.js): a save set
// by script, spawned foes, the hero kept alive, held lenses.
//
// A shot: { name, hour, weather, seed, dur, setup(M, A, T, c), action(M, A, T, c), after(M, A, T, c) }.
//
// The edit is cuts.json's `trailer-30`; docs/media/trailer/TRAILER-30.md has the storyboard. What these shots
// keep to:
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
