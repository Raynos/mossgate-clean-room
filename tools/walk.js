// Walking for the playthrough (tools/play.sh --walk): get the hero from one
// objective to the next on foot, the way a player would, and say where that
// cannot be done. Evaluated in the page before tools/playthrough.js.
//
// The map is read from the real colliders: one Rapier ray per column and floor
// (the land above, and the caves below) at 1 m, so walls, trunks, props, lids
// and lift decks are all in it. A* runs over that, with steps the controller
// auto-climbs, ledges a jump clears, any drop, and the root lift as a ride.
// Rope lifts, ziplines and rails (the game's own rigs) are rides too, and a
// built walkway too high over the rock for the grid to see (the quarry
// gangway) is walked along its own points. The Giant's climb is followed
// along its own built route (src/world/giant.ts).
//
// The hero is moved only through the game's input: the stick (Input.auto),
// jump (Input.press/release) and interacting with what is in reach. Frames are
// stepped from here (Game.frame at 1/30 s) so a long walk takes little wall time.
(() => {
  const g = window.__mg;
  if (!g) return 'no game';
  if (window.__walk) return 'walk already loaded';
  const H = g.world.H, PH = g.physics, inp = g.input;
  const P = () => g.player;
  const N = 501, OFF = 250, NN = N * N;
  const STEP = 0.5, CLIMB = 1.15, JUMPUP = 1.3, DT = 1 / 30;
  const r1 = (v) => Math.round(v * 10) / 10;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // ------------------------------------------------------------ the grid
  // per column and floor: height, state (0 nothing to stand on, 1 floor, 2 solid, 3 no headroom), water depth
  const hgt = [new Float32Array(NN), new Float32Array(NN)];
  const st = [new Uint8Array(NN), new Uint8Array(NN)];
  const wet = [new Float32Array(NN), new Float32Array(NN)];
  const roof = new Float32Array(NN); // the cave roof over each column
  const pen = new Float32Array(NN * 2); // extra cost learnt from getting stuck
  function column(i, j) {
    const k = j * N + i, x = i - OFF, z = j - OFF;
    const base = H.h(x, z);
    {
      const top = base + 1.9, d = PH.raycast(x, top, z, 0, -1, 0, 4.4);
      if (d < 0.02) { st[0][k] = 2; hgt[0][k] = base; }
      else if (d >= 4.4) { st[0][k] = 0; hgt[0][k] = NaN; }
      else { const s = top - d; hgt[0][k] = s; st[0][k] = PH.raycast(x, s + 0.08, z, 0, 1, 0, 1.45) < 1.45 ? 3 : 1; }
    }
    st[1][k] = 0; hgt[1][k] = NaN;
    const fl = H.floorAt(x, z), ce = H.ceilAt(x, z);
    roof[k] = ce;
    if (ce - fl > 0.6 && (st[0][k] === 0 || fl < hgt[0][k] - 2.2)) {
      const top = Math.min(fl + 1.9, ce - 0.05), max = top - fl + 2.5, d = PH.raycast(x, top, z, 0, -1, 0, max);
      if (d < 0.02) { st[1][k] = 2; hgt[1][k] = fl; }
      else if (d < max) { const s = top - d; hgt[1][k] = s; st[1][k] = ce - s < 1.5 || PH.raycast(x, s + 0.08, z, 0, 1, 0, 1.45) < 1.45 ? 3 : 1; }
    }
    for (let l = 0; l < 2; l++) {
      wet[l][k] = 0;
      if (st[l][k] === 1) { const w = g.world.waterAt(x, z, hgt[l][k]); if (w > hgt[l][k]) wet[l][k] = w - hgt[l][k]; }
    }
  }
  function bake(x0 = -OFF, z0 = -OFF, x1 = OFF, z1 = OFF) {
    const i0 = Math.max(0, Math.floor(x0 + OFF)), i1 = Math.min(N - 1, Math.ceil(x1 + OFF));
    const j0 = Math.max(0, Math.floor(z0 + OFF)), j1 = Math.min(N - 1, Math.ceil(z1 + OFF));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) column(i, j);
  }
  const rebake = (x, z, r) => bake(x - r, z - r, x + r, z + r);
  /** where you would be standing on this floor (deep water floats you up to the surface) */
  const nh = (l, k) => hgt[l][k] + (wet[l][k] > 1.05 ? wet[l][k] - 1.05 : 0);

  // ------------------------------------------------------------ A*
  const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
  // nodes: k*2+l on the grid, then NN2+v for points the grid cannot see (a deck over a drop)
  const NN2 = NN * 2, VMAX = 64;
  const gs = new Float32Array(NN2 + VMAX), from = new Int32Array(NN2 + VMAX), seen = new Uint32Array(NN2 + VMAX), shut = new Uint32Array(NN2 + VMAX);
  const via = new Int16Array(NN2 + VMAX); // the link that led to a node, or -1
  let gen = 0;
  /** some floor at column k within [lo, hi] */
  function floorNear(k, lo, hi) {
    for (let l = 0; l < 2; l++) if (st[l][k] === 1 && nh(l, k) >= lo && nh(l, k) <= hi) return true;
    return false;
  }
  /** a wall or a drop beside this floor: keep a little off it */
  function edgy(l, k, h) {
    const i = k % N, j = (k / N) | 0;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ii = i + di, jj = j + dj;
      if (ii < 0 || jj < 0 || ii >= N || jj >= N) return true;
      if (!floorNear(jj * N + ii, h - 1.2, h + 0.6)) return true;
    }
    return false;
  }
  /** Is a body standing at height y in column k in open air: over the land (or an open shaft), or inside a cave? */
  function airAt(k, y) {
    const s0 = st[0][k];
    if (s0 === 0) return true; // a hole: open down to whatever is below
    const top0 = s0 === 2 ? hgt[0][k] + 1.9 : hgt[0][k];
    if (y >= top0 - 0.6) return true;
    const s1 = st[1][k];
    return s1 !== 0 && s1 !== 2 && y >= hgt[1][k] - 0.6 && y + 1.4 <= roof[k];
  }
  /** cost of a step from (l,k) to (l2,k2), or -1 */
  function cost(l, k, l2, k2, dist) {
    if (st[l2][k2] !== 1) return -1;
    const h = nh(l, k), h2 = nh(l2, k2), dh = h2 - h;
    if (l2 !== l || dh < -1) {
      // stepping across at our own height must be into open air there (not into the rock under the land),
      // and nothing on the other floor may catch us on the way down
      if (dh < 0 && !airAt(k2, h)) return -1;
      // from the land down into a cave: only through a hole in the land (not past a trunk or a wall standing on it)
      if (l === 0 && l2 === 1 && st[0][k2] !== 0) return -1;
      const o = 1 - l2;
      if ((st[o][k2] === 1 || st[o][k2] === 3) && hgt[o][k2] > h2 + 0.3 && hgt[o][k2] < h + 0.6) return -1;
    }
    let c = dist;
    if (dh > 0) {
      if (dh > Math.max(STEP, CLIMB * dist)) { if (dh > JUMPUP) return -1; c += 3; }
    } else if (dh < -3) c += 1 + -dh * 0.02;
    if (wet[l2][k2] > 0.3) c *= 1 + Math.min(1, wet[l2][k2]) * 0.8;
    if (edgy(l2, k2, h2)) c += 1.2;
    return c + pen[k2 * 2 + l2];
  }
  // the root lift: a ride between its two ends once it is awake
  const LIFT = { x: -36.5, z: 5.5 };
  const liftAwake = () => g.sim.hasFlag('rootlift_unlocked');
  function liftNodes() {
    const k = Math.round(LIFT.z + OFF) * N + Math.round(LIFT.x + OFF);
    const top = H.h(LIFT.x, LIFT.z), bot = H.floorAt(LIFT.x, LIFT.z);
    let a = -1, b = -1;
    for (const [di, dj] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [-2, -2], [2, -2], [-2, 2], [3, 0], [-3, 0], [0, 3], [0, -3]]) {
      const kk = k + dj * N + di;
      for (let l = 0; l < 2; l++) {
        if (st[l][kk] !== 1) continue;
        if (a < 0 && Math.abs(nh(l, kk) - top) < 1.5) a = kk * 2 + l;
        if (b < 0 && Math.abs(nh(l, kk) - bot) < 1.5) b = kk * 2 + l;
      }
    }
    return [a, b];
  }

  // ------------------------------------------------------------ links: rides, and walkways the grid cannot see
  const rigs = g.systems.find((s) => s.zips && s.rails);
  const allEnts = () => [...g.interact.wide, ...[...g.interact.cells.values()].flat()];
  // the quarry gangway (src/world/giantQuarry.ts): from the start ramp up the ramp road's crest to the rope lift's deck
  const GANGWAY = (() => {
    const G0 = [125.2, 256.05, -102.6], K = [147.6, 286.8, -131.5], L = Math.hypot(K[0] - G0[0], K[2] - G0[2]);
    const DX = (K[0] - G0[0]) / L, DZ = (K[2] - G0[2]) / L, along = (p, d, y) => [p[0] + DX * d, y, p[2] + DZ * d];
    const D0 = along(K, 4.6, 290.6), stand = along(D0, 3.9, 290.6);
    return [[121.6, H.h(121.6, -96.6) + 0.05, -96.6], G0, K, D0, stand].map(([x, y, z]) => ({ x, y, z }));
  })();
  let VN = [], LINKS = [], ADJ = new Map();
  function endNode(pt) {
    const n = nodeAt(pt.x, pt.y, pt.z, 2, 1.5);
    if (n >= 0) return n;
    for (let v = 0; v < VN.length; v++) if (Math.hypot(VN[v].x - pt.x, VN[v].z - pt.z) < 2.5 && Math.abs(VN[v].y - pt.y) < 1.5) return NN2 + v;
    if (VN.length >= VMAX) return -1;
    VN.push({ x: pt.x, y: pt.y, z: pt.z });
    return NN2 + VN.length - 1;
  }
  const densify = (pts) => { const out = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z))); for (let q = 0; q < n; q++) { const t = q / n; out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t }); } } out.push({ ...pts[pts.length - 1] }); return out; };
  /** What the hero can ride or walk that the grid does not show, as edges between nodes. */
  function buildLinks() {
    VN = []; LINKS = []; ADJ = new Map();
    const ents = allEnts(), entOf = (id) => ents.find((e) => e.id === id);
    const add = (lk) => {
      const a = endNode(lk.a), b = endNode(lk.b);
      if (a < 0 || b < 0 || a === b) return;
      lk.na = a; lk.nb = b;
      const i = LINKS.push(lk) - 1;
      if (!ADJ.has(a)) ADJ.set(a, []);
      ADJ.get(a).push(i);
    };
    const usable = (e) => { const pr = e && e.prompt(); return !pr || !/^Not yet/.test(pr.label); };
    if (rigs) {
      for (const r of rigs.zips) {
        const d = r.def;
        if (/^giant_/.test(d.id)) continue; // the Giant's own lifts: on his route
        const ea = entOf(`zip:${d.id}:a`), eb = entOf(`zip:${d.id}:b`);
        if (!ea || !usable(ea)) continue;
        const hang = d.a[1] - ea.y, len = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1], d.b[2] - d.a[2]);
        const pa = { x: ea.x, y: ea.y, z: ea.z }, pb = eb ? { x: eb.x, y: eb.y, z: eb.z } : { x: d.b[0], y: d.b[1] - hang, z: d.b[2] };
        add({ id: d.id, kind: 'ride', ent: ea.id, a: pa, b: pb, cost: 8 + (len / d.speed) * 5.7 });
        if (eb && d.twoWay) add({ id: d.id, kind: 'ride', ent: eb.id, a: pb, b: pa, cost: 8 + (len / d.speed) * 5.7 });
      }
      for (const r of rigs.rails) {
        const d = r.def, e = entOf(`rail:${d.id}`);
        if (!e || !usable(e) || d.pts.length < 2) continue;
        const q = d.pts[d.pts.length - 1];
        let len = 0; for (let i = 1; i < d.pts.length; i++) len += Math.hypot(d.pts[i][0] - d.pts[i - 1][0], d.pts[i][1] - d.pts[i - 1][1], d.pts[i][2] - d.pts[i - 1][2]);
        add({ id: d.id, kind: 'ride', ent: e.id, a: { x: e.x, y: e.y, z: e.z }, b: { x: q[0], y: q[1], z: q[2] }, cost: 8 + (len / (d.speed || 6)) * 5.7 });
      }
    }
    const gw = densify(GANGWAY);
    const glen = gw.reduce((s, q, i) => s + (i ? Math.hypot(q.x - gw[i - 1].x, q.z - gw[i - 1].z) : 0), 0);
    add({ id: 'quarry_gangway', kind: 'walk', pts: gw, a: GANGWAY[0], b: GANGWAY[GANGWAY.length - 1], cost: glen });
    add({ id: 'quarry_gangway', kind: 'walk', pts: gw.slice().reverse(), a: GANGWAY[GANGWAY.length - 1], b: GANGWAY[0], cost: glen });
  }
  const nodeXYZ = (n) => (n >= NN2 ? VN[n - NN2] : { x: (n >> 1) % N - OFF, y: nh(n & 1, n >> 1), z: (((n >> 1) / N) | 0) - OFF });

  /** Nearest floor node to a point (y picks the floor). */
  function nodeAt(x, y, z, rad = 3, maxDy = 3) {
    const i0 = Math.round(x + OFF), j0 = Math.round(z + OFF);
    let best = -1, bd = 1e9;
    for (let r = 0; r <= rad; r++) {
      for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
        const i = i0 + di, j = j0 + dj;
        if (i < 0 || j < 0 || i >= N || j >= N) continue;
        const k = j * N + i;
        for (let l = 0; l < 2; l++) {
          if (st[l][k] !== 1) continue;
          const dy = Math.abs(nh(l, k) - y);
          if (dy > maxDy) continue;
          const d = Math.hypot(i - OFF - x, j - OFF - z) + dy * 0.5;
          if (d < bd) { bd = d; best = k * 2 + l; }
        }
      }
      if (best >= 0) return best;
    }
    return best;
  }

  /** A* from a node to anywhere within `near` (and `dy`) of the goal. */
  function astar(start, goal, near, dy, box) {
    gen++;
    const heap = [], push = (n, f) => { heap.push([f, n]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (b < heap.length && heap[b][0] < heap[m][0]) m = b; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    const hxy = (x, z) => { const dx = Math.abs(x - goal.x), dz = Math.abs(z - goal.z); return Math.max(0, Math.max(dx, dz) + 0.414 * Math.min(dx, dz) - near); };
    const hn = (nb) => { const q = nodeXYZ(nb); return hxy(q.x, q.z); };
    const [la, lb] = liftAwake() ? liftNodes() : [-1, -1];
    seen[start] = gen; gs[start] = 0; from[start] = -1; via[start] = -1;
    push(start, hn(start));
    let closest = start, cd = 1e9, n = 0;
    while (heap.length) {
      const [, node] = pop();
      if (shut[node] === gen) continue;
      shut[node] = gen;
      const q = nodeXYZ(node), x = q.x, z = q.z, h = q.y, d = Math.hypot(x - goal.x, z - goal.z);
      if (d + Math.abs(h - goal.y) * 0.5 < cd) { cd = d + Math.abs(h - goal.y) * 0.5; closest = node; }
      if (d <= near && Math.abs(h - goal.y) <= dy) return { path: trace(node), ok: true, expanded: n };
      if (++n > 900000) break;
      const g0 = gs[node];
      const relax = (nb, c, lk = -1) => {
        if (c < 0 || shut[nb] === gen) return;
        const ng = g0 + c;
        if (seen[nb] === gen && gs[nb] <= ng) return;
        seen[nb] = gen; gs[nb] = ng; from[nb] = node; via[nb] = lk;
        push(nb, ng + hn(nb));
      };
      for (const li of ADJ.get(node) || []) relax(LINKS[li].nb, LINKS[li].cost, li);
      if (node >= NN2) continue;
      const k = node >> 1, l = node & 1, i = k % N, j = (k / N) | 0;
      for (const [di, dj, dist] of DIRS) {
        const ii = i + di, jj = j + dj;
        if (ii < box[0] || jj < box[1] || ii > box[2] || jj > box[3]) continue;
        const k2 = jj * N + ii;
        if (di && dj && !(floorNear(j * N + ii, h - 1.3, h + 1.3) && floorNear(jj * N + i, h - 1.3, h + 1.3))) continue;
        for (let l2 = 0; l2 < 2; l2++) relax(k2 * 2 + l2, cost(l, k, l2, k2, dist));
      }
      if (node === la && lb >= 0) relax(lb, 25);
      if (node === lb && la >= 0) relax(la, 25);
    }
    return { path: trace(closest), ok: false, expanded: n };
  }
  function trace(node) {
    const out = [];
    for (let q = node; q >= 0; q = from[q]) { const p = nodeXYZ(q); out.push({ x: p.x, y: p.y, z: p.z, l: q >= NN2 ? -1 : q & 1, node: q, via: via[q] }); }
    out.reverse();
    // links: a walkway is walked point by point; a ride is marked on the point it starts from
    for (let i = out.length - 1; i >= 1; i--) {
      const lk = out[i].via >= 0 ? LINKS[out[i].via] : null;
      if (!lk) continue;
      if (lk.kind === 'walk') out.splice(i, 0, ...lk.pts.slice(1, -1).map((p) => ({ ...p, l: -1 })));
      else out[i - 1].ride = lk;
    }
    // mark the lift rides
    for (let i = 1; i < out.length; i++) if (Math.abs(out[i].y - out[i - 1].y) > 20 && Math.hypot(out[i].x - LIFT.x, out[i].z - LIFT.z) < 4) out[i - 1].lift = out[i].y > out[i - 1].y ? 'up' : 'down';
    return out;
  }
  function plan(fromP, goal, near, dy) {
    buildLinks();
    let s = -1;
    for (let v = 0; v < VN.length; v++) if (Math.hypot(VN[v].x - fromP.x, VN[v].z - fromP.z) < 3 && Math.abs(VN[v].y - fromP.y) < 1.5) s = NN2 + v;
    if (s < 0) s = nodeAt(fromP.x, fromP.y, fromP.z);
    if (s < 0) return { ok: false, path: [], why: `no floor under the hero at ${fmt(fromP)}` };
    const m = 70;
    const box = [Math.max(0, Math.floor(Math.min(fromP.x, goal.x) - m + OFF)), Math.max(0, Math.floor(Math.min(fromP.z, goal.z) - m + OFF)), Math.min(N - 1, Math.ceil(Math.max(fromP.x, goal.x) + m + OFF)), Math.min(N - 1, Math.ceil(Math.max(fromP.z, goal.z) + m + OFF))];
    let r = astar(s, goal, near, dy, box);
    if (!r.ok) r = astar(s, goal, near, dy, [0, 0, N - 1, N - 1]);
    return r;
  }

  // ------------------------------------------------------------ the Giant's own route (src/world/giant.ts ROUTE_L, giantToWorld)
  const GYAW = -Math.PI / 6, GCS = Math.cos(GYAW), GSN = Math.sin(GYAW);
  const giantClimb = g.systems.find((s) => s.beats);
  const GO = { x: 173.5, y: giantClimb ? giantClimb.beats[0].arena.y : 192, z: -166.6 };
  const toW = ([x, y, z]) => ({ x: GO.x + x * GCS + z * GSN, y: GO.y + y, z: GO.z - x * GSN + z * GCS });
  const ROUTE_L = [
    [12, 0, 28], [22.6, 0, 22.4], [33.5, 0, 20.5],
    [33.5, 0, 18.5], [33.5, 8.5, 6.5], [33.5, 8.5, 5], [38.5, 8.5, 5], [38.5, 8.5, 6.5], [38.5, 17, 18.5], [38.5, 17, 20],
    [33.5, 17, 20], [33.5, 17, 18.5], [33.5, 25.5, 6.5], [33.5, 25.5, 5], [38.5, 25.5, 5], [38.5, 25.5, 6.5], [38.5, 34, 18.5],
    [38.5, 34, 20], [31.5, 34, 20], [23, 34, 20],
    [16, 34, 18.5],
    [9.3, 34, 17], [-3.7, 43, 17], [-9.5, 43, 21], [-14, 46.5, 21],
    [-21, 46.5, 26],
    [-20.6, 46.5, 22.4], [-20, 47.5, 18.6], [-18.3, 47.5, 13], [-25, 47.5, 4.5], [-27, 47.5, 4.5],
    [-27, 47.5, 6.5], [-27, 56.75, 18.5], [-27, 56.75, 20], [-30.75, 56.75, 20], [-30.75, 56.75, 18.5], [-30.75, 66, 6.5], [-30.75, 66, 4.5],
    [-27, 66, 5],
    [-21, 66, 8],
    [-14, 66, 2], [-11.5, 66, 2], [-11.5, 66, 3.5], [-11.5, 77, 19], [-11.5, 77, 20.5], [-8, 77, 20.5], [-8, 77, 19], [-8, 88, 5.5], [-8, 88, 3.8], [-3, 88, 4],
    [6, 88, 12],
  ];
  const ROUTE = [];
  for (let i = 0; i < ROUTE_L.length - 1; i++) {
    const a = ROUTE_L[i], b = ROUTE_L[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 1));
    for (let q = 0; q < n; q++) { const t = q / n; ROUTE.push(toW([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t])); }
  }
  ROUTE.push(toW(ROUTE_L[ROUTE_L.length - 1]));
  const routeIdx = (p) => { let b = 0, bd = 1e9; ROUTE.forEach((q, i) => { const d = Math.hypot(q.x - p.x, (q.y - p.y) * 1.5, q.z - p.z); if (d < bd) { bd = d; b = i; } }); return { i: b, d: bd }; };
  /** up on the Giant (not on the pit floor round his boots) */
  const onGiant = (p) => { const r = routeIdx(p); return r.d < 7 && p.y > GO.y + 2; };

  // ------------------------------------------------------------ driving the hero
  let orig = null;
  function takeOver() {
    if (orig) return;
    orig = g.frame.bind(g);
    g.frame = () => { /* stepped from walk.js */ };
  }
  function giveBack() {
    if (!orig) return;
    delete g.frame; // the class's own frame again, for the page's animation loop
    orig = null;
    inp.auto = null; inp.release('jump'); inp.release('sprint');
  }
  /** One frame: keep the hero up, read any talk box through, then step the game. */
  function frame() {
    P().safeT = 1e9;
    const w = g.windows, b = w && w.box;
    if (w && w.isOpen && !(window.__pt && window.__pt.talking)) {
      if (b && b.isOpen) { if (b.typing || b.mode === 'lines') b.tapBox(); else b.close(); } else w.close();
    }
    orig(DT);
  }
  function stick(dx, dz, mag = 1) {
    const f = g.cam.flat, l = Math.hypot(dx, dz);
    if (l < 1e-4) { inp.auto = { x: 0, y: 0 }; return; }
    dx /= l; dz /= l;
    inp.auto = { x: (-dx * f.z + dz * f.x) * mag, y: (dx * f.x + dz * f.z) * mag };
  }
  /** standing on something, or swimming (afloat in deep water the hero is never grounded) */
  const footed = (p) => p.grounded || !!p.swimming;
  const fmt = (p) =>`(${r1(p.x)}, ${r1(p.y)}, ${r1(p.z)})`;
  const pos = () => ({ x: P().pos.x, y: P().pos.y, z: P().pos.z });

  let rescues = 0;
  g.bus.on('toast', (e) => { if (/catch yourself/.test(e.text)) rescues++; });

  /** Ride the root lift from where we stand (call it first if it is at the other end). */
  async function rideLift(log) {
    const end = P().pos.y > H.h(LIFT.x, LIFT.z) - 5 ? 'top' : 'bottom';
    const ent = [...g.interact.wide, ...[...g.interact.cells.values()].flat()].find((e) => e.id === `rootlift:${end}`);
    const u = g.systems.find((s) => s.deckBody);
    for (let t = 0; t < 40 / DT; t++) {
      const pr = ent && ent.prompt();
      if (pr && /^Ride/.test(pr.label) && g.interact.canUse()) break;
      if (pr && /^Call/.test(pr.label) && g.interact.canUse()) { ent.act(); log.push('called the lift'); }
      stick(LIFT.x - P().pos.x, LIFT.z - P().pos.z, Math.hypot(LIFT.x - P().pos.x, LIFT.z - P().pos.z) > 2 ? 0.6 : 0);
      frame();
    }
    inp.auto = { x: 0, y: 0 };
    const pr = ent && ent.prompt();
    if (!pr || !/^Ride/.test(pr.label)) return `lift never offered a ride (${pr ? pr.label : 'no prompt'})`;
    ent.act();
    for (let t = 0; t < 30 / DT; t++) { frame(); if (!P().override && t > 30 && u.liftT >= 1) break; }
    log.push(`rode the lift ${end === 'top' ? 'down' : 'up'} to ${fmt(pos())}`);
    return '';
  }

  /** Step up to a rig (rope lift, zipline, rail) and ride it to its other end. */
  async function rideRig(lk, log) {
    const ent = allEnts().find((e) => e.id === lk.ent);
    if (!ent) return `no ${lk.ent} to ride`;
    for (let t = 0; t < 6 / DT; t++) {
      const dx = ent.x - P().pos.x, dz = ent.z - P().pos.z, d = Math.hypot(dx, dz);
      if (d < Math.min(1.2, ent.radius - 0.5)) break;
      stick(dx, dz, d > 2 ? 1 : 0.5);
      frame();
    }
    inp.auto = { x: 0, y: 0 };
    for (let t = 0; t < 6; t++) frame();
    const pr = ent.prompt(), p = P().pos;
    if (!pr || /^Not yet/.test(pr.label) || Math.hypot(ent.x - p.x, ent.z - p.z) > ent.radius || Math.abs(p.y - ent.y) > (ent.reachY ?? 2.5)) return `could not get on ${lk.id} at ${fmt(pos())} (${pr ? pr.label : 'no prompt'})`;
    ent.act();
    for (let t = 0; t < 120 / DT; t++) { frame(); if (t > 10 && rigs.mode === 'none' && !P().override) break; }
    for (let t = 0; t < 2 / DT && !footed(P()); t++) frame();
    log.push(`rode ${lk.id} to ${fmt(pos())}`);
    return '';
  }

  /**
   * Walk to a goal: {x, y, z} or a function returning one (it may move).
   * o.near (m, horizontal), o.dy (m), o.label. Resolves { ok, why, ... }.
   */
  async function walkTo(goalIn, o = {}) {
    const goalOf = () => { const q = typeof goalIn === 'function' ? goalIn() : goalIn; return { x: q.x, y: q.y ?? H.h(q.x, q.z), z: q.z }; };
    const near = o.near ?? 2, dyTol = o.dy ?? 2.5;
    const res = { ok: false, why: '', from: pos(), to: goalOf(), t: 0, walked: 0, replans: 0, jumps: 0, falls: 0, notes: [] };
    const arrived = () => { const q = goalOf(), p = P().pos; return Math.hypot(p.x - q.x, p.z - q.z) <= near && Math.abs(p.y - q.y) <= dyTol; };
    takeOver();
    const rescued0 = rescues;
    try {
      // let anything holding the hero finish first (a cinematic, the roots, a ride)
      for (let t = 0; t < 30 / DT && (P().override || !P().alive || P().state === 'busy'); t++) { inp.auto = null; frame(); }
      if (g.travel.gliding || g.travel.riding) { if (g.travel.riding) g.travel.dismount(); else g.travel.endGlide('drop'); }
      for (let t = 0; t < 4 / DT && !footed(P()); t++) frame();
      rebake(LIFT.x, LIFT.z, 6); rebake(-170, -28, 8);
      if (arrived()) { res.ok = true; res.why = 'already there'; return res; }
      let last = pos(), tLeg = 0;
      // the Giant: walk his route for the part of the leg that is on him
      const goal0 = goalOf();
      const segs = [];
      const heroOn = onGiant(pos()), goalOn = onGiant(goal0);
      if (heroOn && goalOn) segs.push({ route: [routeIdx(pos()).i, routeIdx(goal0).i] });
      else if (heroOn) { segs.push({ route: [routeIdx(pos()).i, 0], to: ROUTE[0], near: 2.5, dy: 2.5 }); segs.push({ grid: true }); }
      else if (goalOn) { segs.push({ grid: true, to: ROUTE[0], near: 2.5, dy: 2.5 }); segs.push({ route: [0, routeIdx(goal0).i] }); }
      else segs.push({ grid: true });

      for (const seg of segs) {
        const final = seg === segs[segs.length - 1];
        const sGoal = () => (seg.to ? seg.to : goalOf());
        const sNear = seg.to ? seg.near : near, sDy = seg.to ? seg.dy : dyTol;
        const segDone = () => { const q = sGoal(), p = P().pos; return Math.hypot(p.x - q.x, p.z - q.z) <= sNear && Math.abs(p.y - q.y) <= sDy; };
        let path = [], planOk = true;
        const replan = (why) => {
          if (seg.route) {
            const a = routeIdx(pos()).i, b = seg.route[1];
            path = [];
            for (let i = a; a <= b ? i <= b : i >= b; i += a <= b ? 1 : -1) path.push({ ...ROUTE[i] });
            if (final) path.push({ ...goalOf() });
            planOk = true;
          } else {
            const q = sGoal();
            const r = plan(pos(), q, Math.max(0.6, sNear - 0.4), sDy);
            path = r.path; planOk = r.ok;
            if (!r.ok) res.notes.push(`no path on the grid (${why}); nearest reachable ${path.length ? fmt(path[path.length - 1]) : 'none'}`);
            // walk the last bit straight at the goal
            path.push({ ...q });
          }
          res.replans++;
        };
        replan('start');
        res.replans = 0;
        const cum = () => { const c = new Float32Array(path.length); for (let i = path.length - 2; i >= 0; i--) c[i] = c[i + 1] + Math.hypot(path[i + 1].x - path[i].x, path[i + 1].z - path[i].z); return c; };
        let rem = cum(), k = 0, bestRem = rem[0], stall = 0, jumpHold = 0, jumpCd = 0, wiggle = 0, wigDir = 1, lastReplanAt = 0;
        const limit = Math.max(60, (rem[0] / 5.7) * 3 + 30);
        let segT = 0;
        while (!segDone()) {
          if (segT > limit) { res.why = `out of time (${Math.round(limit)} s) ${r1(rem[k])} m short`; break; }
          const p = P();
          if (p.override || !p.alive || g.windows?.isOpen) { inp.auto = null; frame(); segT += DT; continue; }
          // follow the path
          let bk = k, bd = 1e9;
          for (let i = k; i < Math.min(path.length, k + 8); i++) {
            const d = Math.hypot(path[i].x - p.pos.x, path[i].z - p.pos.z) + Math.abs(path[i].y - p.pos.y) * 0.4;
            if (d < bd) { bd = d; bk = i; }
          }
          k = bk;
          // off the path (a fall, a shove): plan again from here
          if (bd > 4.5 && footed(p) &&segT - lastReplanAt > 1) { replan(`off the path by ${r1(bd)} m at ${fmt(pos())}`); rem = cum(); k = 0; bestRem = rem[0]; lastReplanAt = segT; continue; }
          if (path[k].lift && Math.hypot(p.pos.x - LIFT.x, p.pos.z - LIFT.z) < 3) {
            const why = await rideLift(res.notes);
            if (why) { res.why = why; break; }
            replan('after the lift'); rem = cum(); k = 0; bestRem = rem[0]; lastReplanAt = segT;
            continue;
          }
          const ri = [k, k + 1].find((i) => path[i] && path[i].ride && Math.hypot(p.pos.x - path[i].ride.a.x, p.pos.z - path[i].ride.a.z) < 3 && Math.abs(p.pos.y - path[i].ride.a.y) < 3);
          if (ri !== undefined) {
            const why = await rideRig(path[ri].ride, res.notes);
            if (why) { res.why = why; break; }
            replan('after a ride'); rem = cum(); k = 0; bestRem = rem[0]; lastReplanAt = segT; stall = 0;
            continue;
          }
          const look = path[Math.min(path.length - 1, k + 2)];
          let dx = look.x - p.pos.x, dz = look.z - p.pos.z;
          if (wiggle > 0) { wiggle -= DT; const a = Math.atan2(dx, dz) + wigDir * 1.4; dx = Math.sin(a); dz = Math.cos(a); }
          const last1 = k >= path.length - 2 && Math.hypot(dx, dz) < 0.4;
          stick(dx, dz, last1 ? 0.3 : 1);
          // jump up what the controller will not step up
          const nxt = path[Math.min(path.length - 1, k + 1)];
          jumpCd -= DT;
          if (jumpHold > 0) { jumpHold -= DT; if (jumpHold <= 0) inp.release('jump'); }
          else if (footed(p) && jumpCd <= 0 && nxt.y - p.pos.y > 0.42 && Math.hypot(nxt.x - p.pos.x, nxt.z - p.pos.z) < 1.8) { inp.press('jump'); jumpHold = 0.3; jumpCd = 0.8; res.jumps++; }
          frame();
          segT += DT; tLeg += DT;
          const np = pos();
          res.walked += Math.hypot(np.x - last.x, np.z - last.z);
          if (last.y - np.y > 3 && !p.grounded) { /* falling */ }
          last = np;
          if (rescues > rescued0 + res.falls) { res.falls++; res.notes.push(`fell through the world near ${fmt(np)} and was set back`); if (res.falls >= 3) { res.why = `keeps falling out of the world near ${fmt(np)}`; break; } }
          // progress, or the lack of it
          if (rem[k] < bestRem - 0.3) { bestRem = rem[k]; stall = 0; } else stall += DT;
          if (stall > 2 && wiggle <= 0 && Math.floor((stall - DT) / 2) !== Math.floor(stall / 2)) {
            wiggle = 0.7; wigDir = -wigDir;
            if (footed(p)) { inp.press('jump'); jumpHold = 0.3; jumpCd = 0.8; res.jumps++; }
          }
          if (stall > 1 && !seg.route && k >= path.length - 2 && segT - lastReplanAt > 1.5 && Math.hypot(path[path.length - 1].x - sGoal().x, path[path.length - 1].z - sGoal().z) > 0.5) {
            // at the end of the path but the goal has wandered off: plan again, nothing learnt
            replan('the goal moved'); rem = cum(); k = 0; bestRem = rem[0]; lastReplanAt = segT;
          } else if (stall > 4 && !seg.route && segT - lastReplanAt > 3.5) {
            // learn that this way is shut, look at the world here again, and plan round it
            const at = path[Math.min(path.length - 1, k + 1)];
            for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const kk = (Math.round(at.z) + OFF + dj) * N + Math.round(at.x) + OFF + di; if (kk >= 0 && kk < NN) { pen[kk * 2] += 15; pen[kk * 2 + 1] += 15; } }
            rebake(p.pos.x, p.pos.z, 12);
            replan(`stuck at ${fmt(pos())}`); rem = cum(); k = 0; bestRem = rem[0]; lastReplanAt = segT;
          }
          if (stall > 10) { res.why = `no progress for 10 s at ${fmt(pos())}, heading for ${fmt(path[Math.min(path.length - 1, k + 1)])}${planOk ? '' : ' (the grid had no way through)'}`; break; }
          if ((tLeg / DT) % 45 < 1) await sleep(0);
        }
        if (!segDone()) break;
      }
      inp.auto = { x: 0, y: 0 };
      for (let t = 0; t < 8; t++) frame();
      res.ok = arrived();
      if (res.ok) res.why = '';
      else if (!res.why) res.why = `ended ${r1(Math.hypot(P().pos.x - goalOf().x, P().pos.z - goalOf().z))} m from the goal`;
      res.t = tLeg;
      return res;
    } finally {
      res.at = pos();
      inp.release('jump');
      giveBack();
    }
  }

  /** Step the game from here for some seconds, standing still (no wall clock needed). */
  async function idle(sec) {
    takeOver();
    try { for (let t = 0; t < sec / DT; t++) { inp.auto = { x: 0, y: 0 }; frame(); if (t % 45 === 0) await sleep(0); } } finally { giveBack(); }
  }

  // The surface graph can mistake a shaft for a destination on the upper layer.
  // Approach the center of the Sinkhole before crossing the underground rooms,
  // and enter the Long Stair through the well-house door before heading downhill.
  const descents = {
    sinkhole: [
      { x: 143, z: 183, near: 0.9 },
      { x: 146, y: 120, z: 186, dy: 4, seconds: 12 },
      { x: 159, y: 120, z: 185, near: 1.6 },
      { x: 169, y: 120, z: 177, near: 1.8 },
      { x: 184, y: 120, z: 167, near: 2 },
      { x: 195, y: 120, z: 178, near: 2 },
      { x: 197, y: 120, z: 194, near: 2 },
    ],
    longStair: [
      { x: 14.5, z: -4.3, near: 0.8 },
      { x: 18.2, y: 235, z: -4.3, dy: 5 },
      { x: 23, y: 233, z: -4.3, dy: 4 },
      { x: 29.5, y: 229, z: -4.9, dy: 4 },
      { x: 60, y: 211, z: -11, near: 1.4, dy: 4 },
      { x: 100, y: 190, z: -24, near: 1.7, dy: 7 },
      { x: 145, y: 166, z: -39, near: 1.4, dy: 4 },
    ],
  };

  /** Follow hand-picked waypoints with the player's normal stick input. */
  async function follow(waypoints) {
    takeOver();
    const trace = [];
    try {
      for (const { x, z, y, near = 1, dy = 3, seconds = 20 } of waypoints) {
        const from = pos();
        let ok = false;
        let elapsed = 0, walked = 0, last = from;
        for (let t = 0; t < seconds / DT; t++) {
          const p = P().pos, dx = x - p.x, dz = z - p.z, distance = Math.hypot(dx, dz);
          if (distance <= near && (y === undefined || Math.abs(y - p.y) <= dy) && footed(P())) {
            ok = true;
            break;
          }
          stick(dx, dz, distance > 2 ? 1 : distance > near ? 0.55 : 0);
          orig(DT);
          const at = pos();
          walked += Math.hypot(at.x - last.x, at.z - last.z);
          last = at;
          elapsed += DT;
          if (!P().alive) break;
          if (t % 45 === 0) await sleep(0);
        }
        trace.push({ ok, from, to: { x, y, z }, at: pos(), elapsed, walked });
        if (!ok) break;
      }
      return trace;
    } finally {
      giveBack();
    }
  }

  async function descend(id, to, { near, dy } = {}) {
    const trace = await follow([...descents[id], { ...to, near, dy }]);
    const last = trace.at(-1);
    return { ok: last.ok && trace.length === descents[id].length + 1,
      from: trace[0].from, to, at: last.at, t: trace.reduce((sum, step) => sum + step.elapsed, 0),
      walked: trace.reduce((sum, step) => sum + step.walked, 0), replans: 0, jumps: 0,
      why: last.ok ? '' : 'Stopped before guided waypoint ' + fmt(last.to),
      notes: [], trace };
  }

  const t0 = performance.now();
  bake();
  window.__walk = { walkTo, descend, idle, bake, rebake, plan, nodeAt, onGiant, ROUTE, st, hgt, wet, pen, fmt, links: () => (buildLinks(), LINKS), bakeMs: Math.round(performance.now() - t0) };
  return `walk ready (grid baked in ${window.__walk.bakeMs} ms)`;
})();
