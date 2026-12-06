// The main chain, played in the real running game: First Light to the Last
// Ember. Evaluated in the page by tools/play.sh (agent-browser eval --stdin).
//
// Travel is by teleport; everything else goes through the game's own doors:
// fires and folk through their interactions (act() only while the prompt
// shows and the hero stands in reach), talk through the talk box's own
// options, kills through Game.strike (the combat path every swing uses), the
// way down, the glowworm sky, the wheel, the boar and the burning arc through
// the hero standing there and the input the buttons feed.
//
// Nothing is set by fiat. When a step cannot be done the honest way it is
// logged FAILED, then forced (bus event, xp) and logged BYPASSED so the run
// can go on to find the next blocker.
//
// Log: one JSON line per objective, drained by play.sh through __pt.wait().
// Resume: ?from=<quest id> with the save play.sh stored before that chapter.
(() => {
  if (window.__pt && window.__pt.running) return 'already running';
  const g = window.__mg;
  if (!g) return 'no game';
  const Q = new URLSearchParams(location.search);
  let resume = null;
  try { resume = JSON.parse(localStorage.getItem('pt.resume') || 'null'); localStorage.removeItem('pt.resume'); } catch { resume = null; }

  // ?walk=1 (play.sh --walk): every trip between objectives is walked by tools/walk.js
  // through the game's input; a leg that cannot be walked is logged BLOCKED, then teleported
  const WALK = Q.get('walk') === '1' && !!window.__walk;
  const pt = window.__pt = { log: [], sent: 0, done: false, running: true, talking: false, rows: [], counts: { OK: 0, FAILED: 0, BYPASSED: 0 }, walk: WALK };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const now = () => performance.now();
  const H = g.world.H;
  const P = () => g.player;
  const hold = () => { /* teleported: stand still where we were put */ };
  let stepT = now();
  const r1 = (v) => Math.round(v * 10) / 10;
  const where = () => { const p = P().pos; return [r1(p.x), r1(p.y), r1(p.z)]; };

  function line(o) { pt.log.push(JSON.stringify(o)); }
  /** One objective's verdict. */
  function rec(q, step, obj, how, res, extra = {}) {
    pt.counts[res] = (pt.counts[res] || 0) + 1;
    const ch = pt.rows.find((r) => r.q === q);
    if (ch) ch[res] = (ch[res] || 0) + 1;
    line({ q, step, obj, how, res, s: r1((now() - stepT) / 1000), lvl: g.sim.level(), pos: where(), ...extra });
    stepT = now();
  }
  function note(kind, o) { line({ note: kind, lvl: g.sim.level(), pos: where(), ...o }); }
  pt.drain = () => { const out = pt.log.slice(pt.sent); pt.sent = pt.log.length; return out.join('\n'); };
  pt.wait = (sec) => new Promise((r) => {
    const t0 = now();
    const tick = () => {
      if (pt.log.length > pt.sent || pt.done || now() - t0 > sec * 1000) r(pt.drain() + (pt.done ? '\n__DONE__' : ''));
      else setTimeout(tick, 250);
    };
    tick();
  });

  async function until(fn, sec = 10, every = 100) {
    const t0 = now();
    while (now() - t0 < sec * 1000) {
      let v = false;
      try { v = fn(); } catch { v = false; }
      if (v) return v;
      await sleep(every);
    }
    return false;
  }
  /** Wait for some game seconds to pass (the game may run slower than the wall clock). */
  async function gsec(s, cap = 30) { const t = g.time; await until(() => g.time >= t + s, cap, 30); }

  // ------------------------------------------------------------ keep the hero up, and the talk box moving
  const invuln = () => { if (!pt.mortal) P().safeT = 1e9; };
  const scenes = [];
  g.quests.onScene((id) => { scenes.push(id); note('scene', { id }); });
  // scenes the game plays straight into the window (not through a quest step), e.g. the epilogue
  if (!g.windows.__ptScene) {
    const show = g.windows.scene.bind(g.windows);
    g.windows.scene = (d, done) => { if (d === g.quests.dialogue('main_last_ember.epilogue')) { scenes.push('main_last_ember.epilogue'); note('scene', { id: 'main_last_ember.epilogue', lines: d.lines.length }); } return show(d, done); };
    g.windows.__ptScene = true;
  }
  const killed = [];
  g.bus.on('enemyKilled', (e) => killed.push(e));
  const toasts = [];
  g.bus.on('toast', (e) => { toasts.push(e.text); if (toasts.length > 60) toasts.shift(); });
  const box = () => g.windows.box;
  pt.pump = setInterval(() => {
    invuln();
    if (pt.talking) return;
    const b = box();
    if (!b || !b.isOpen) { if (g.windows.isOpen) g.windows.close(); return; }
    // a scene is playing over the world: read it through
    if (b.typing || b.mode === 'lines') b.tapBox();
    else b.close();
  }, 140);

  // ------------------------------------------------------------ the interaction registry
  function entries() {
    const it = g.interact, out = [...it.wide];
    for (const l of it.cells.values()) out.push(...l);
    return out;
  }
  const entry = (id) => entries().find((e) => e.id === id && e.live);

  /** Let the game finish holding the hero (a cinematic like Morning Breaks pins you for 11 s) before going anywhere. */
  async function settle() {
    free();
    const held = () => P().override && P().override !== hold;
    if (held()) await until(() => !held(), 20);
  }
  async function tp(x, y, z, yaw) {
    await settle();
    const p = P();
    if (p.override === hold) p.override = null;
    p.teleport(x, y, z, yaw ?? p.yaw);
    await gsec(0.25, 3);
  }
  // ------------------------------------------------------------ walking (?walk=1)
  let curQ = null, legN = 0;
  const v3 = (p) => p && [r1(p.x), r1(p.y), r1(p.z)];
  /** One walked leg, logged; resolves the walker's verdict. */
  async function leg(label, goal, o = {}) {
    await settle();
    const r = o.descent ? await window.__walk.descend(o.descent, goal, o) : await window.__walk.walkTo(goal, o);
    legN++;
    const row = pt.rows.find((x) => x.q === curQ);
    if (row) { row.legs = (row.legs || 0) + 1; if (r.ok) row.legOK = (row.legOK || 0) + 1; else row.legBlocked = (row.legBlocked || 0) + 1; }
    line({ leg: legN, q: curQ, label, res: r.ok ? 'OK' : 'BLOCKED', ...(r.why ? { why: r.why } : {}), from: v3(r.from), to: v3(r.to), at: v3(r.at), t: r1(r.t), walked: Math.round(r.walked), replans: r.replans, jumps: r.jumps, ...(r.falls ? { falls: r.falls } : {}), ...(r.notes.length ? { notes: r.notes.slice(0, 4) } : {}), ...(r.trace ? { waypoints: r.trace.map(step => v3(step.at)) } : {}) });
    return r;
  }
  /** Get to a place: walked in walk mode (teleported there if the walk fails), else teleported. */
  async function travel(x, y, z, o = {}, label) {
    if (!WALK) return tp(x, y + 0.3, z, o.yaw);
    const r = await leg(label ?? `to (${r1(x)}, ${r1(z)})`, { x, y, z }, o);
    if (!r.ok) await tp(x, y + 0.3, z, o.yaw);
    return r;
  }

  /** Stand still in the air or on the floor where we are put (no walking, no falling). */
  async function hover(x, y, z) {
    await settle();
    const p = P();
    p.override = hold;
    p.teleport(x, y, z);
    await gsec(0.1, 2);
  }
  const free = () => {
    const tv = g.travel;
    // let go of a seed head (jump in the air does it) or get off the boar before going anywhere
    if (tv.gliding) tv.endGlide('drop');
    if (tv.riding) tv.dismount();
    if (P().override === hold) P().override = null;
  };

  /** Walk up to an interaction (teleport beside it), then use it the way the button does. */
  async function use(id, want, tries = 8) {
    const e = entry(id);
    if (!e) return { ok: false, why: `no interaction ${id}` };
    await until(() => !g.windows.isOpen, 8);
    if (WALK) {
      // walk up to it (it may wander), then use it from where we stand
      const reachY = Math.min(e.reachY ?? 2.2, 3);
      const w = await leg(`to ${id}`, () => ({ x: e.x, y: e.y, z: e.z }), { near: Math.max(0.8, Math.min(e.radius - 0.4, 2.2)), dy: reachY - 0.2 });
      if (w.ok) {
        const p = P().pos;
        P().yaw = Math.atan2(e.x - p.x, e.z - p.z);
        await until(() => g.interact.canUse(), 4);
        const pr = g.interact.canUse() && e.prompt();
        if (pr && want && !want(pr)) return { ok: false, why: `prompt "${pr.label}${pr.sub ? ' / ' + pr.sub : ''}"`, prompt: pr };
        if (pr) { e.act(); return { ok: true, prompt: `${pr.label}${pr.sub ? ' / ' + pr.sub : ''}`, d: r1(Math.hypot(p.x - e.x, p.z - e.z)) }; }
      }
    }
    const r = Math.min(e.radius * 0.55, 1.5);
    let why = 'never in reach';
    for (let k = 0; k < tries; k++) {
      const a = k * (Math.PI / 4) + 0.4;
      const x = e.x + Math.sin(a) * r, z = e.z + Math.cos(a) * r;
      await settle();
      // (a surface thing on a steep face: never set the hero down inside the rock beside it)
      const gy = g.world.H.h(x, z), y = e.y > gy - 3 ? Math.max(e.y, gy) : e.y;
      P().teleport(x, y + 0.2, z, Math.atan2(e.x - x, e.z - z));
      await gsec(0.35, 3);
      const p = P().pos, d = Math.hypot(p.x - e.x, p.z - e.z), dy = Math.abs(p.y - e.y);
      if (d > e.radius || dy > (e.reachY ?? 2.2)) { why = `out of reach d=${r1(d)} dy=${r1(dy)} (r=${e.radius}, reachY=${e.reachY ?? 2.2})`; continue; }
      await until(() => g.interact.canUse(), 4);
      if (!g.interact.canUse()) { why = `cannot use (state ${P().state}, override ${!!P().override}, ui ${g.windows.isOpen})`; continue; }
      const pr = e.prompt();
      if (!pr) { why = 'prompt is null'; continue; }
      if (want && !want(pr)) { why = `prompt "${pr.label}${pr.sub ? ' / ' + pr.sub : ''}"`; return { ok: false, why, prompt: pr }; }
      e.act();
      return { ok: true, prompt: `${pr.label}${pr.sub ? ' / ' + pr.sub : ''}`, d: r1(d) };
    }
    return { ok: false, why };
  }

  // ------------------------------------------------------------ fires
  const fire = (id) => g.world.fires.fires.get(id);
  const lit = (id) => g.world.fires.isLit(id);
  async function light(id) {
    if (lit(id)) return { ok: true, how: 'already burning' };
    let last = 'no interaction';
    for (const eid of [`fire:${id}:foot`, `fire:${id}`]) {
      if (!entry(eid)) continue;
      const r = await use(eid, (pr) => pr.label.startsWith('Light') && !pr.sub?.startsWith('You need'));
      if (!r.ok) { last = `${eid}: ${r.why}`; continue; }
      if (await until(() => lit(id), 8)) return { ok: true, how: `interact ${eid} "${r.prompt}"` };
      last = `${eid}: acted, fire never caught`;
    }
    return { ok: false, how: last };
  }
  async function takeFlame(id) {
    if (!lit(id)) { const l = await light(id); if (!l.ok) return l; }
    const r = await use(`fire:${id}`, (pr) => pr.label === 'Take the flame');
    if (!r.ok) return { ok: false, how: `take flame at ${id}: ${r.why}` };
    return (await until(() => P().onFire, 5)) ? { ok: true, how: `took the flame at ${id}` } : { ok: false, how: 'flame never taken' };
  }

  // ------------------------------------------------------------ folk
  async function talk(npc, quest, mode) {
    const r = await use(`npc:${npc}`);
    if (!r.ok) return { ok: false, how: `talk ${npc}: ${r.why}` };
    pt.talking = true;
    const b = box(), did = [];
    const name = quest ? g.quests.def(quest).name : null;
    const t0 = now();
    try {
      while (now() - t0 < 90000) {
        await sleep(110);
        if (!b.isOpen) break;
        if (b.typing || b.mode === 'lines') { b.tapBox(); continue; }
        const opts = [...b.opts.querySelectorAll('.opt[data-t=opt]')].map((el) => ({ i: +el.dataset.i, label: el.querySelector('span')?.textContent ?? '', small: el.querySelector('small')?.textContent ?? '' }));
        const pick = (fn) => { const o = opts.find(fn); if (!o) return false; did.push(o.small ? `${o.label} (${o.small})` : o.label); b.actions[o.i](); return true; };
        if (b.mode === 'summary') { if (!pick((o) => o.label === 'Accept')) pick((o) => o.label === 'Not now'); continue; }
        if (b.mode === 'reward') { pick((o) => o.label === 'Take reward'); continue; }
        if (b.mode === 'menu') {
          if (mode === 'turnin' && g.quests.isActive(quest) && pick((o) => o.label === name && o.small === 'Hand in')) continue;
          if (mode === 'accept' && !g.quests.isActive(quest) && !g.quests.isDone(quest) && pick((o) => o.label === name && (o.small === 'New chapter' || o.small === 'New quest'))) continue;
          pick((o) => o.label === 'Farewell') || b.close();
          break;
        }
      }
    } finally { pt.talking = false; }
    await until(() => !g.windows.isOpen, 5);
    return { ok: true, how: `talk box: ${did.join(' > ') || 'greeting only'}` };
  }

  // ------------------------------------------------------------ fighting
  const cw = g.foes.combat;
  const alive = (e) => e && e.state !== 'dead' && !e.removed;
  /** Stand beside it and land one huge ring blow after another until it falls (or `enough` says stop). */
  async function smite(e, enough = () => false) {
    let n = 0;
    if (WALK) {
      // walking is the test here, not fighting: strike it from wherever we stand
      while (alive(e) && !enough() && n < 600) {
        if (!P().alive) { await until(() => P().alive, 10); continue; }
        if (e.hidden || e.state === 'spawn') { await sleep(120); continue; }
        const p = P().pos, d = Math.hypot(e.x - p.x, e.z - p.z);
        g.strike({ weapon: P().melee, x: p.x, y: p.y, z: p.z, yaw: Math.atan2(e.x - p.x, e.z - p.z), range: d + 2, arc: Math.PI * 2, reach: Math.abs(e.y - p.y) + 3 + e.height, power: 80, heavy: true, onFire: false, knock: 0 });
        n++;
        await sleep(e.tier === 'boss' || e.tier === 'elite' ? 260 : 90);
      }
      return e.state === 'dead';
    }
    while (alive(e) && !enough() && n < 400) {
      if (!P().alive) { await until(() => P().alive, 10); continue; }
      if (e.hidden || e.state === 'spawn') { await sleep(120); continue; }
      const p = P(), a = (n * 2.4) % (Math.PI * 2);
      const off = 1.2 + e.radius;
      await hover(e.x + Math.sin(a) * off, e.y + 0.05, e.z + Math.cos(a) * off);
      if (!alive(e)) break;
      g.strike({ weapon: p.melee, x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw: Math.atan2(e.x - p.pos.x, e.z - p.pos.z), range: off + 1.5, arc: Math.PI * 2, reach: 3 + e.height, power: 80, heavy: true, onFire: false, knock: 0 });
      n++;
      await sleep(e.tier === 'boss' || e.tier === 'elite' ? 260 : 90);
    }
    return e.state === 'dead';
  }
  const campZone = (c) => cw.env.zone(c.x, c.y, c.z);
  /** Wake a camp the way walking up to it does: from forty-odd metres off (straight above), then drop in. */
  async function wakeCamp(c) {
    const filled = () => c.awake && c.slots.every((s) => s.mob || s.timer > 0);
    if (WALK) {
      await travel(c.x, c.y, c.z, { near: 5, dy: 4 }, `to camp ${c.id}`);
      await until(filled, 5);
      await gsec(0.6, 3);
      return;
    }
    if (!filled()) {
      await hover(c.x, c.y + 46, c.z);
      await until(filled, 5);
    }
    await hover(c.x, c.y + 0.3, c.z);
    await gsec(0.6, 3);
  }
  async function killKind(kind, need, zone) {
    const start = killed.length;
    const got = () => killed.slice(start).filter((k) => k.kind === kind && (!zone || k.zone === zone)).length;
    const cs = cw.camps.filter((c) => c.kind === kind && !c.id.includes('_rare_') && (!zone || campZone(c) === zone));
    const used = [];
    for (let lap = 0; lap < 3 && got() < need; lap++) {
      // on foot, the nearest camp first
      if (WALK) { const p = P().pos; cs.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)); }
      for (const c of cs) {
        if (got() >= need) break;
        await wakeCamp(c);
        for (const e of cw.enemies.filter((m) => alive(m) && m.group === c.id)) {
          if (got() >= need) break;
          await smite(e);
        }
        if (!used.includes(c.id)) used.push(c.id);
      }
      if (got() < need) await gsec(2, 5);
    }
    return { ok: got() >= need, how: `struck ${got()} ${kind} dead via Game.strike at camps ${used.join(', ') || 'none found'}` };
  }
  async function killElite(id) {
    const c = cw.camps.find((q) => q.elite === id);
    if (!c) return { ok: false, how: `no camp for ${id}` };
    await wakeCamp(c);
    const e = await until(() => cw.enemies.find((m) => alive(m) && m.elite === id), 6);
    if (!e) return { ok: false, how: `${id} never woke at its spot (${r1(c.x)}, ${r1(c.z)})` };
    const ok = await smite(e);
    return { ok, how: `woke ${id} at (${r1(c.x)}, ${r1(c.y)}, ${r1(c.z)}), struck dead via Game.strike` };
  }
  const lair = (id) => g.trials.lairs.find((l) => l.elite === id);
  async function fightLair(id, at) {
    const l = lair(id);
    if (!l) return { ok: false, how: `no lair for ${id}` };
    if (g.trials.saved.beaten.includes(id)) return { ok: false, how: `${id} already marked beaten: the lair will never wake again` };
    const [x, y, z] = at ?? [l.cx, l.y, l.cz];
    free();
    if (WALK) await travel(x, y, z, { near: Math.max(2, Math.min(6, l.r - 3)), dy: 3 }, `into ${id}'s lair`);
    else await tp(x, y + 0.3, z);
    const e = await until(() => alive(l.live) && l.live, 8);
    if (!e) return { ok: false, how: `stood at (${r1(x)}, ${r1(y)}, ${r1(z)}) in ${id}'s lair; it never woke` };
    const ok = await smite(e);
    return { ok, how: `entered ${id}'s lair at (${r1(x)}, ${r1(y)}, ${r1(z)}); boss woke and was struck dead via Game.strike` };
  }

  // ------------------------------------------------------------ the quest log
  const ql = g.quests;
  const desc = (q) => ql.describe(q);
  const stepDone = (q, i) => !ql.isActive(q) ? ql.isDone(q) : desc(q).step > i || desc(q).ready;
  /** Run one step: the actions, then judge each objective, then force what is left (BYPASSED). */
  async function step(q, i, act, fresh) {
    if (!ql.isActive(q) || stepDone(q, i)) {
      // done the moment it came round (a flag already held, or a talk folded into the hand-in)
      if (fresh) ql.def(q).steps[i].objectives.forEach((o) => rec(q, i, objName(o), o.type === 'talk' && o.npc === ql.turnInNpc(q) ? 'met by the hand-in talk' : 'already met when the step came round', 'OK'));
      return;
    }
    stepT = now();
    const how = {};
    try { await act(how); } catch (err) { how.error = String(err && err.stack || err); }
    await until(() => stepDone(q, i), 4);
    const def = ql.def(q), sd = def.steps[i];
    if (stepDone(q, i)) {
      sd.objectives.forEach((o, k) => rec(q, i, objName(o), how[k] ?? how.all ?? '?', 'OK'));
      return;
    }
    const d = desc(q);
    for (let k = 0; k < sd.objectives.length; k++) {
      const o = sd.objectives[k], st = d.objectives[k];
      if (st.done) { rec(q, i, objName(o), how[k] ?? how.all ?? '?', 'OK'); continue; }
      rec(q, i, objName(o), `${how[k] ?? how.all ?? 'nothing tried'} :: have ${st.have}/${st.need}`, 'FAILED', how.error ? { error: how.error } : {});
      await force(q, o, st.need - st.have);
      await until(() => desc(q).objectives[k]?.done || stepDone(q, i), 3);
      rec(q, i, objName(o), 'forced (see FAILED above)', stepDone(q, i) || desc(q).objectives[k]?.done ? 'BYPASSED' : 'FAILED');
    }
  }
  function objName(o) {
    switch (o.type) {
      case 'flag': return `flag ${o.flag}`;
      case 'light': return `light ${(o.fires || []).join('+')}${o.relight ? ' (relight)' : ''}`;
      case 'kill': return `kill ${o.elite ? o.elite : `${o.count} ${o.enemy}`}${o.zone ? ' in ' + o.zone : ''}`;
      case 'collect': return `collect ${o.count} ${o.item}`;
      case 'talk': return `talk ${o.npc}${o.deliver ? ' (deliver ' + o.deliver.item + ')' : ''}`;
      case 'reach': return `reach ${o.poi}`;
      case 'dungeon': return `dungeon ${o.dungeon}`;
      default: return o.type;
    }
  }
  async function force(q, o, n) {
    const bus = g.bus;
    switch (o.type) {
      case 'flag': bus.emit('flagSet', { flag: o.flag }); break;
      case 'light': for (const f of o.fires) if (!lit(f)) g.world.fires.light(f); else if (o.relight) { g.world.fires.snuff(f); g.world.fires.light(f, false, true); } break;
      case 'kill': for (let i = 0; i < n; i++) bus.emit('enemyKilled', { kind: o.enemy ?? 'snuffer', level: g.sim.level(), tier: o.elite ? 'elite' : 'normal', ...(o.elite ? { elite: o.elite } : {}), zone: o.zone ?? g.zone, weapon: P().melee, onFire: false }); break;
      case 'collect': g.sim.grantItem(o.item, n); break;
      case 'talk': if (o.deliver && g.sim.countItem(o.deliver.item) < o.deliver.count) g.sim.grantItem(o.deliver.item, o.deliver.count); bus.emit('npcTalked', { npc: o.npc }); break;
      case 'reach': bus.emit('poiReached', { poi: o.poi, first: true }); break;
      case 'dungeon': bus.emit('dungeonCleared', { dungeon: o.dungeon }); break;
    }
  }

  // ------------------------------------------------------------ saves and reloads
  function dump() {
    const o = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('mossgate.')) o[k] = localStorage.getItem(k); }
    return o;
  }
  function snapshot(tag) { g.sim.save(); pt.log.push(`__SNAP__ ${tag} ${JSON.stringify(dump())}`); }
  function state() {
    const s = g.sim.state;
    return {
      level: s.level, xp: s.xp, acorns: s.acorns, fires: [...s.litFires].sort(), flags: [...s.flags].sort(),
      pack: s.pack.map((p) => `${p.item}x${p.count}`).sort(), keys: Object.entries(s.keyItems).map(([k, v]) => `${k}x${v}`).sort(),
      active: ql.activeIds().map((id) => `${id}@${desc(id).step}:${desc(id).objectives.map((o) => o.have).join('/')}`).sort(), done: ql.serialize().done.length,
      pos: where(), giant: g.systems.find((x) => x.beats)?.saved, beaten: [...g.trials.saved.beaten], mistfall: s.mistfall,
    };
  }
  /** Reload the page mid-chain (no explicit save: whatever the game keeps by itself), then compare. */
  async function reload(tag, next, extra = {}) {
    if (WALK) return; // the walk is about the way, not the save
    await gsec(1.5, 4);
    const before = state();
    localStorage.setItem('pt.resume', JSON.stringify({ tag, next, before, ...extra }));
    note('reload', { tag, before });
    await sleep(400);
    pt.running = false;
    location.reload();
    await new Promise(() => { /* the page is going */ });
  }
  function compareAfterReload(r) {
    const after = state(), b = r.before, diff = {};
    for (const k of Object.keys(b)) if (JSON.stringify(b[k]) !== JSON.stringify(after[k])) diff[k] = { before: b[k], after: after[k] };
    // Continue wakes beside a safe fire, and can reveal another first-time tip.
    // Keep those changes visible separately from persisted quest and inventory state.
    const flags = (rows) => rows.filter(flag => !flag.startsWith('tip:'));
    const progressPreserved = Object.keys(b).every(k => k === 'pos' ||
      JSON.stringify(k === 'flags' ? flags(b[k]) : b[k]) === JSON.stringify(k === 'flags' ? flags(after[k]) : after[k]));
    note('reload-check', { tag: r.tag, same: Object.keys(diff).length === 0, progressPreserved,
      resumedAt: after.pos, diff });
  }

  // ------------------------------------------------------------ dying
  async function die(tag) {
    if (WALK) return; // waking at a fire would start the next leg somewhere else
    const before = { pos: where(), q: ql.activeIds().map((id) => `${id}@${desc(id).step}`), fire: g.sim.respawnFire() };
    pt.mortal = true;
    free();
    P().safeT = 0;
    g.sim.damagePlayer(g.sim.stats().maxHp * 50);
    const died = await until(() => !P().alive, 4);
    const back = died && await until(() => P().alive, 15);
    await gsec(1, 4);
    pt.mortal = false; invuln();
    const p = P().pos, under = g.world.caves.isUnder(p.x, p.y + 0.5, p.z);
    note('death', { tag, died: !!died, revived: !!back, before, after: { pos: where(), under, fire: g.sim.respawnFire(), q: ql.activeIds().map((id) => `${id}@${desc(id).step}`), hp: r1(g.sim.state.hp) } });
  }

  // ------------------------------------------------------------ places
  const floor = (x, z) => H.floorAt(x, z);
  const land = (x, z) => H.h(x, z);
  async function reach(poi, x, y, z, descent) {
    if (WALK && descent) {
      const walked = await leg(`to the ${poi} place`, { x, y, z }, { near: 3, dy: 3, descent });
      if (!walked.ok) return { ok: false, how: walked.why };
    } else if (WALK) await travel(x, y, z, { near: 3, dy: 3 }, `to the ${poi} place`);
    else await tp(x, y + 0.3, z);
    const ok = await until(() => g.sim.state.pois.includes(poi) || false, 4);
    return { ok: !!ok, how: `stood at (${r1(x)}, ${r1(y)}, ${r1(z)})` };
  }
  const giant = () => g.systems.find((x) => x.beats);

  // ------------------------------------------------------------ chapters
  const CH = {};
  CH.main_first_light = [
    async (h) => { h.all = ql.isActive('main_first_light') && g.sim.hasFlag('got_first_flame') ? 'given on accepting (things.ts questAccepted)' : 'not given'; },
    async (h) => { const a = []; for (const f of ['hollow_pond', 'hollow_gate', 'hollow_shrine']) a.push(`${f}: ${(await light(f)).how}`); h[0] = a.join('; '); },
  ];
  CH.main_meadow_wakes = [
    async (h) => {
      const a = [];
      for (const f of ['meadow_stile', 'meadow_green', 'meadow_mill', 'meadow_ford']) a.push(`${f}: ${(await light(f)).how}`);
      h[0] = a.join('; ');
      await die('surface (Dewfall Meadow)');
      h[1] = (await killKind('mossling', 6, 'meadow')).how;
    },
    async (h) => { h[0] = (await talk('teasel')).how; },
  ];
  CH.main_wick_missing = [
    async (h) => { h[0] = (await killElite('burrbeard')).how; },
    async (h) => {
      h[0] = (await light('thicket_edge')).how;
      h[1] = (await killKind('snuffer', 5, 'thicket')).how;
      let extra = 0;
      while (g.sim.countItem('snuffer_wick') < 3 && extra < 40) { await killKind('snuffer', 1, 'thicket'); extra++; }
      h[2] = `wicks dropped by snuffers: have ${g.sim.countItem('snuffer_wick')} after ${5 + extra} kills (pack ${g.sim.packUsed()}/${g.sim.packSlots()})`;
    },
    async (h) => { h[0] = (await light('thicket_oak')).how; },
  ];
  CH.main_way_down = [
    async (h) => {
      // stand on the litter of leaves over the roots and wait for them to part
      const u = g.systems.find((x) => x.roots && x.lid);
      if (WALK) await travel(-170, u.lidY, -28, { near: 3, dy: 2 }, 'onto the roots over the way down');
      else await tp(-168, u.lidY + 0.3, -27);
      const rumble = await until(() => u.way !== 'shut', 4);
      const fell = await until(() => g.sim.hasFlag('fell_the_way_down'), 25);
      h[0] = `stood on the roots at (-168, ${r1(u.lidY)}, -27): ${rumble ? 'they parted' : 'nothing happened (way=' + u.way + ')'}; ${fell ? 'fell to ' + where().join(',') : 'never landed'}`;
    },
    async (h) => {
      h[0] = (await light('root_fall')).how;
      await die('under the hill (Root Halls)');
      h[1] = (await killKind('gloomling', 4, 'roothalls')).how;
    },
    async (h) => { h[0] = (await reach('lantern_market', -50, floor(-50, 10), 10)).how; },
    async (h) => { h[0] = (await talk('rootwhistle')).how; },
    async (h) => { h[0] = (await light('market_hearth')).how; },
    async (h) => {
      h[0] = (await talk('burdock')).how;
      const f = await takeFlame('market_hearth');
      const r = await use('rootlift:bottom', (pr) => pr.label === 'Wake the root lift');
      const ok = r.ok && await until(() => g.sim.hasFlag('rootlift_unlocked'), 5);
      h[1] = `${f.how}; ${r.ok ? `interact rootlift:bottom "${r.prompt}"` : r.why}${ok ? '' : ' (flag never set)'}`;
    },
    async (h) => {
      const u = g.systems.find((x) => x.deckBody);
      await until(() => u.liftT >= 1, 20);
      const r = await use('rootlift:bottom', (pr) => pr.label === 'Ride the root lift up');
      const up = r.ok && await until(() => !u.riding && u.liftT >= 1 && P().pos.y > H.h(P().pos.x, P().pos.z) - 3, 25);
      const got = await until(() => g.sim.state.pois.includes('rootlift_top'), 3);
      h[0] = `${r.ok ? `rode the lift (${r.prompt})` : r.why}; landed at ${where().join(',')}; ${got ? 'POI reached on landing' : 'POI not reached on landing'}`;
      if (!got && up) {
        // step off the deck toward the yard, as a player would
        await travel(-30, H.h(-30, 4.5), 4.5, { near: 1.5 }, 'off the lift toward the yard');
        const late = await until(() => g.sim.state.pois.includes('rootlift_top'), 3);
        h[0] += late ? '; reached after stepping 6 m off the deck toward the yard' : '; still not reached';
        note('finding', { what: 'root lift lands outside the rootlift_top POI', lift: [-36.5, 5.5], poi: [-26.8, 4.0, 8] });
      }
    },
  ];
  CH.main_thistle_tusk = [
    async (h) => {
      const tv = g.travel;
      const ts = entries().filter((e) => e.id.startsWith('thistle:'));
      // the highest seed heads glide furthest; on foot, the nearest hilltop will do
      const p0 = P().pos;
      if (WALK) ts.sort((a, b) => Math.hypot(a.x - p0.x, a.z - p0.z) - Math.hypot(b.x - p0.x, b.z - p0.z));
      else ts.sort((a, b) => b.y - a.y);
      const tries = [];
      for (const t of ts.slice(0, 4)) {
        const r = await use(t.id, (pr) => pr.label === 'Pick a seed head');
        if (!r.ok) { tries.push(`${t.id}: ${r.why}`); continue; }
        await until(() => tv.holding, 2);
        // face downhill toward the Hollow, jump, and press jump again in the air (as the Space key does)
        const yaw = Math.atan2(-t.x, -t.z);
        P().yaw = yaw; g.cam.face(yaw, -0.1);
        g.input.press('jump'); await gsec(0.05); g.input.release('jump');
        await until(() => P().airT > 0.2, 2, 20);
        g.input.press('jump'); await gsec(0.05); g.input.release('jump');
        const opened = await until(() => tv.gliding, 2, 20);
        g.input.auto = { x: 0, y: 1 };
        await until(() => !tv.gliding, 6);
        g.input.auto = null;
        if (tv.gliding) { g.input.press('jump'); await gsec(0.05); g.input.release('jump'); await until(() => !tv.gliding, 3); }
        tries.push(`${t.id} at (${r1(t.x)}, ${r1(t.y)}, ${r1(t.z)}): picked, Input.press('jump') x2 ${opened ? `glided ${r1(tv.glideT)} s` : 'never opened'}`);
        if (g.sim.hasFlag('first_glide')) break;
      }
      h[0] = tries.join('; ');
    },
    async (h) => { h[0] = (await talk('bryony')).how; },
    async (h) => { h[0] = (await killKind('thornhound', 6)).how; },
    async (h) => {
      const tv = g.travel, e = entry('boar:wild'), log = [];
      for (let n = 0; n < 6 && !g.sim.hasFlag('boar_tamed'); n++) {
        await until(() => tv.tame === 'graze' || tv.tame === 'sniff', 20);
        const a = tv.wildAt;
        free();
        if (WALK) {
          const w = await leg('to the wild boar', () => ({ x: tv.wildAt.x + 2.2, y: H.h(tv.wildAt.x + 2.2, tv.wildAt.z), z: tv.wildAt.z }), { near: 2.5 });
          if (!w.ok) await tp(a.x + 2.2, H.h(a.x + 2.2, a.z) + 0.1, a.z);
        } else await tp(a.x + 2.2, H.h(a.x + 2.2, a.z) + 0.1, a.z);
        await until(() => !!e.prompt(), 4);
        const pr = e.prompt();
        if (!pr || !g.interact.canUse()) { log.push(`no prompt (tame=${tv.tame})`); continue; }
        e.act();
        // stand our ground: no input at all while he runs at us
        const end = await until(() => tv.tame === 'sniff' || tv.tame === 'past' || tv.tame === 'friends', 15);
        log.push(`offer ${n + 1}: ${pr.label} -> ${end ? tv.tame : 'timeout ' + tv.tame} (trust ${tv.trust})`);
        if (tv.tame === 'past') await until(() => tv.tame === 'graze', 6);
      }
      h[0] = log.join('; ');
    },
  ];
  CH.main_wheel_dark = [
    async (h) => { h[0] = (await killElite('brindle')).how; },
    async (h) => { h[0] = (await talk('sedge')).how; },
    async (h) => {
      h[0] = [(await light('bog_causeway')).how, (await light('bog_mill')).how].join('; ');
      h[1] = (await killKind('wisp', 4, 'bog')).how;
    },
    async (h) => {
      const f = await takeFlame('bog_mill');
      const arrival = await reach('sunken_mill', 196, floor(196, 212), 212, 'sinkhole');
      h[0] = arrival.how;
      if (!arrival.ok) return;
      const seen = await until(() => g.sim.hasFlag('wheel_seen'), 6);
      const born = lair('grindle').live;
      h[1] = `${f.how}; stood ${r1(Math.hypot(P().pos.x - 206.5, P().pos.z - 212))} m from the wheel with the flame ${seen ? '-> seen' : '-> nothing'}`;
      if (born) note('finding', { what: 'Grindle woke while only reaching the Sunken Mill POI (before the dungeon step)', step: desc('main_wheel_dark').step });
    },
    async (h) => { h[0] = (await fightLair('grindle')).how; },
    async (h) => { h[0] = (await light('beacon_bog')).how; },
  ];
  CH.main_glowworm_sky = [
    async (h) => { h[0] = (await talk('morel')).how; },
    async (h) => {
      const f = await takeFlame('market_hearth');
      await travel(115, floor(115, -110), -110, { near: 4, dy: 3 }, 'under the Glowworm Sky');
      const ok = await until(() => g.sim.hasFlag('glowworm_sky_seen'), 10);
      h[0] = `${f.how}; stood under the sky at (115, ${r1(floor(115, -110))}, -110) burning ${ok ? '-> they lifted' : '-> nothing (onFire=' + P().onFire + ')'}`;
    },
    async (h) => {
      const a = [];
      for (const f of ['glow_swings', 'glow_sky', 'glow_updraft']) a.push(`${f}: ${(await light(f)).how}`);
      h[0] = a.join('; ');
      h[1] = (await killKind('glowmoth', 5)).how;
    },
  ];
  CH.main_unfinished_giant = [
    async (h) => {
      h[0] = [(await light('quarry_road')).how, (await light('quarry_floor')).how].join('; ');
      h[1] = (await killKind('cobble', 6)).how;
    },
    async (h) => { h[0] = (await killElite('rubblejack')).how; },
    async (h) => { h[0] = (await light('quarry_boots')).how; },
    async (h) => {
      // the climb: stand on each landing in turn (the wardens wake, the lifts free), then the crown
      const gc = giant(), went = [];
      for (const b of gc.beats) {
        const a = b.arena;
        if (WALK) await travel(a.x, a.y, a.z, { near: Math.max(2, a.r - 1.5), dy: 2 }, `up the Giant to ${a.id}`);
        else await tp(a.x, a.y + 0.4, a.z);
        await gsec(0.8, 3);
        went.push(`${a.id}${gc.saved.reached.includes(a.id) ? '' : '(not reached)'}${b.mobs.length ? `:${b.mobs.filter(alive).length} guards` : ''}`);
        if (a.id === 'knee') await die('on the Giant (the Knee)');
      }
      const l = lair('foreman');
      const r = await fightLair('foreman', [l.x, l.y, l.z]);
      h[0] = `landings ${went.join(', ')}; ${r.how}`;
    },
    async (h) => { h[0] = (await light('beacon_quarry')).how; },
  ];
  CH.main_great_barrow = [
    async (h) => { h[0] = (await reach('nine_wicks', -142, land(-142, 104), 104)).how; },
    async (h) => {
      // the lamplighter's staff in hand (the character window's Equip), then its skill beside the wicks
      if (g.sim.state.equipped.melee !== 'staff') g.sim.equip('staff');
      await gsec(0.2);
      const f = fire('downs_ninewicks');
      free();
      if (WALK) await travel(f.pos.x + 4, land(f.pos.x + 4, f.pos.z), f.pos.z, { near: 1.5 }, 'beside the Nine Wicks');
      else await tp(f.pos.x + 4, land(f.pos.x + 4, f.pos.z) + 0.2, f.pos.z, -Math.PI / 2);
      await until(() => P().state === 'normal' && P().grounded, 3);
      const wasLit = lit('downs_ninewicks');
      g.input.press('skill'); await gsec(0.05); g.input.release('skill');
      await gsec(1.6, 5);
      h[0] = `staff equipped, Input.press('skill') 4 m from the wicks: ${lit('downs_ninewicks') && !wasLit ? 'the wicks caught' : 'wicks did not catch'}; flag ${g.sim.hasFlag('burning_arc_done') ? 'set' : 'not set'}`;
    },
    async (h) => {
      h[0] = (await light('downs_barrow')).how;
      h[1] = (await killKind('bogle', 6, 'downs')).how;
    },
    async (h) => {
      h[0] = [(await light('barrow_road1')).how, (await light('barrow_road2')).how].join('; ');
      h[1] = (await killKind('roadbogle', 5)).how;
    },
    async (h) => { h[0] = (await fightLair('sleeperking')).how; },
    async (h) => { h[0] = (await light('beacon_downs')).how; },
  ];
  CH.main_morning_breaks = [
    async (h) => { h[0] = (await light('ridge_pass')).how; },
    async (h) => { h[0] = (await killElite('bellwether')).how; },
    async (h) => {
      h[0] = (await light('beacon_ridge')).how;
      const m = await until(() => g.sim.hasFlag('morning_broke'), 8);
      h[1] = `stood by the High Beacon after it caught: ${m ? 'morning broke' : 'no morning'}`;
    },
  ];
  CH.main_mistfall = [
    async (h) => { h[0] = (await talk('ashby')).how; },
    async (h) => {
      const b = g.world.spots.get('beaconfoot:beacon_ridge');
      await travel(b.x + 3, land(b.x + 3, b.z), b.z, { near: 2.5 }, 'to the foot of the High Beacon');
      const ok = await until(() => g.sim.hasFlag('mistfall_begun'), 15);
      h[0] = `waited at the High Beacon's foot: ${ok ? 'the wall of mist came' : 'nothing came'} (mistfall=${g.sim.state.mistfall})`;
    },
    async (h) => {
      const BEACONS = ['beacon_bog', 'beacon_quarry', 'beacon_downs', 'beacon_ridge'];
      const log = [];
      let n = 0;
      for (const id of BEACONS) {
        const r = await holdBeacon(id);
        log.push(`${id}: ${r}`);
        if (++n === 2 && !(resume && resume.tag === 'mistfall')) {
          h[0] = log.join('; ');
          await reload('mistfall', 'main_mistfall');
        }
      }
      h[0] = log.join('; ');
      const k = killed.filter((e) => e.kind === 'snuffer').length;
      h[1] = `snuffers in the beacon waves (${k} struck dead this session)`;
    },
    async (h) => {
      const log = [];
      for (const id of ['beacon_bog', 'beacon_quarry', 'beacon_downs', 'beacon_ridge']) {
        const enc = g.trials.mistEnc.get(id);
        if (enc && enc.state === 'done' && lit(id)) continue;
        log.push(`${id}: ${await holdBeacon(id)}`);
      }
      const ok = await until(() => g.sim.hasFlag('mistfall_ended'), 10);
      h[0] = `${log.length ? 'had to hold again: ' + log.join('; ') + '; ' : ''}${ok ? 'the mist broke' : 'no end'}`;
    },
  ];
  /** Go to a dark beacon in Mistfall: fight off its waves, relight it. */
  async function holdBeacon(id) {
    const foot = g.trials.beaconFoot(id);
    await travel(foot.x + 2, foot.y, foot.z, { near: 3, dy: 3 }, `to ${id} in the mist`);
    const enc = await until(() => g.trials.mistEnc.get(id), 5);
    if (!enc) return 'no waves started';
    const t0 = now();
    while (enc.state === 'running' && now() - t0 < 180000) {
      const mobs = cw.enemies.filter((m) => alive(m) && m.group === `mist:${id}`);
      for (const m of mobs) await smite(m);
      await sleep(250);
    }
    const waves = enc.state;
    free();
    const l = await light(id);
    if (!l.ok && lit(id)) return `waves ${waves}; already burning`;
    return `waves ${waves}; ${l.how}`;
  }
  CH.main_long_stair = [
    async (h) => { const [x, z] = [17.5, -4.3]; h[0] = (await reach('long_stair', x, land(x, z), z)).how; },
    async (h) => {
      if (WALK) {
        const fire = entry('fire:deep_stair1');
        if (!fire) { h[0] = 'First deep stair brazier is missing'; return; }
        const { x, y, z } = fire;
        const walked = await leg('through the well-house to the first deep stair brazier', { x, y, z },
          { near: 1.5, dy: 2, descent: 'longStair' });
        if (!walked.ok) { h[0] = walked.why; return; }
      }
      h[0] = [(await light('deep_stair1')).how, (await light('deep_stair2')).how].join('; ');
      h[1] = (await killKind('hushling', 8)).how;
    },
    async (h) => {
      h[0] = (await reach('cold_hearth', 100, floor(100, 20), 20)).how;
      const woke = await until(() => alive(lair('oldhush').live), 3);
      if (woke) note('finding', { what: 'Old Hush wakes during The Long Stair, just for looking at the Cold Hearth', lair: [100, 32, 27], poi: [100, 32, 26] });
      h[0] += woke ? '; Old Hush woke and came for us' : '; Old Hush slept on';
      if (!WALK) {
        free();
        await tp(-40, H.floorAt(-40, 10) + 0.3, 10); // back up out of the hall, as you would to go home
        await gsec(1, 3);
      }
    },
  ];
  CH.main_last_ember = [
    async (h) => {
      const l = lair('oldhush');
      free();
      if (WALK) await travel(l.cx, l.y, l.cz, { near: 6, dy: 3 }, 'down to Old Hush');
      else await tp(l.cx, l.y + 0.3, l.cz);
      const e = await until(() => alive(l.live) && l.live, 8);
      if (e) {
        // knock it about a bit, then fall to it, then come back and finish it
        await smite(e, () => e.hp / e.maxHp < 0.6);
        await die('to Old Hush');
        note('old-hush-after-death', { lairLive: alive(l.live), beaten: g.trials.saved.beaten.includes('oldhush') });
      }
      const r = await fightLair('oldhush');
      h[0] = r.how;
      h[1] = g.sim.hasFlag('old_hush_beaten') ? 'set when Old Hush fell (trials.ts lair flag)' : 'not set';
    },
    async (h) => {
      h[0] = `last_ember in pack: ${g.sim.countItem('last_ember')}`;
      h[1] = (await light('cold_hearth')).how;
    },
    async (h) => { h.all = 'turned in to Wren'; },
  ];

  // ------------------------------------------------------------ one chapter
  async function chapter(q) {
    const def = ql.def(q), arrive = g.sim.level();
    curQ = q;
    const row = { q, arrive, min: def.minLevel, short: Math.max(0, def.minLevel - arrive), OK: 0, FAILED: 0, BYPASSED: 0, legs: 0, legOK: 0, legBlocked: 0 };
    pt.rows.push(row);
    if (ql.isDone(q)) { row.skipped = true; return; }
    const fresh = !ql.isActive(q);
    if (fresh) {
      snapshot(`before-${q}`);
      if (ql.status(q) === 'toolow') {
        const xp = xpShort(def.minLevel);
        rec(q, -1, `level gate ${def.minLevel}`, `arrived at level ${arrive}: ${row.short} levels / ${xp} xp short`, 'FAILED');
        while (g.sim.level() < def.minLevel) g.sim.grantXp(g.sim.xpToNext() - g.sim.state.xp, 'playthrough-bypass');
        rec(q, -1, `level gate ${def.minLevel}`, `xp granted to reach ${def.minLevel}`, 'BYPASSED');
      }
      const t = await talk(def.giver, q, 'accept');
      const ok = ql.isActive(q);
      rec(q, -1, `accept from ${def.giver}`, t.how, ok ? 'OK' : 'FAILED');
      if (!ok) { ql.accept(q); rec(q, -1, `accept from ${def.giver}`, 'QuestLog.accept()', ql.isActive(q) ? 'BYPASSED' : 'FAILED'); }
    }
    const steps = CH[q];
    for (let i = 0; i < def.steps.length; i++) await step(q, i, steps[i] ?? (async () => {}), fresh);
    await until(() => ql.canTurnIn(q), 4);
    const who = ql.turnInNpc(q);
    const t = await talk(who, q, 'turnin');
    const done = ql.isDone(q);
    rec(q, def.steps.length, `turn in to ${who}`, t.how, done ? 'OK' : 'FAILED');
    if (!done) { ql.turnIn(q); rec(q, def.steps.length, `turn in to ${who}`, 'QuestLog.turnIn()', ql.isDone(q) ? 'BYPASSED' : 'FAILED'); }
    row.leave = g.sim.level();
    line({ chapter: q, arrive, min: def.minLevel, leave: row.leave, OK: row.OK, FAILED: row.FAILED, BYPASSED: row.BYPASSED, ...(WALK ? { legs: row.legs, legOK: row.legOK, legBlocked: row.legBlocked } : {}) });
  }
  function xpShort(to) {
    let need = 0;
    for (let l = g.sim.level(); l < to; l++) need += xpAt(l);
    return need - g.sim.state.xp;
  }
  // the game's own curve: ask a look-alike of the sim standing at level l (the real one is not touched)
  const xpAt = (l) => Object.create(g.sim, { state: { value: { ...g.sim.state, level: l } } }).xpToNext();

  /** What side content would pay, by level band: from the quest data and the bounty board. */
  function sideXp() {
    const bands = {};
    for (const d of ql.all()) {
      if (d.kind === 'main') continue;
      const b = d.minLevel;
      bands[b] = bands[b] || { side: 0, course: 0, happening: 0, n: 0 };
      bands[b][d.kind] += d.rewards.xp;
      bands[b].n++;
    }
    let bounty = 0;
    for (const s of g.sim.bountyBoard()) bounty += s.def.xp || 0;
    return { byMinLevel: bands, bountyXpTotal: bounty };
  }

  async function epilogue() {
    await gsec(3, 6);
    const ep = scenes.includes('main_last_ember.epilogue');
    const lines = [];
    // can play go on? move, talk, light
    free();
    await travel(3, land(3, 21), 21, { near: 2 }, 'home to the yard');
    g.input.auto = { x: 0, y: 1 };
    const p0 = { ...P().pos };
    await gsec(1.2, 4);
    g.input.auto = null;
    const moved = Math.hypot(P().pos.x - p0.x, P().pos.z - p0.z);
    const avail = ql.available().map((d) => d.id);
    const w = await talk('wren');
    lines.push(`epilogue scene ${ep ? 'played' : 'never played'}; walked ${r1(moved)} m; talk to Wren after: ${w.how}; quests open now: ${avail.join(', ') || 'none'}`);
    note('ending', { epiloguePlayed: ep, moved: r1(moved), available: avail, mainProgress: ql.mainQuestProgress(), toasts: toasts.slice(-8) });
  }

  // ------------------------------------------------------------ run
  const ORDER = ['main_first_light', 'main_meadow_wakes', 'main_wick_missing', 'main_way_down', 'main_thistle_tusk', 'main_wheel_dark', 'main_glowworm_sky', 'main_unfinished_giant', 'main_great_barrow', 'main_morning_breaks', 'main_mistfall', 'main_long_stair', 'main_last_ember'];
  pt.run = async () => {
    try {
      invuln();
      await until(() => g.time > 1, 10);
      if (resume) { compareAfterReload(resume); }
      const from = resume?.next ?? Q.get('from') ?? ORDER[0];
      const start = ORDER.indexOf(from);
      if (start < 0) throw new Error(`unknown chapter ${from}`);
      if (!resume) note('start', { from, fresh: ql.serialize().done.length === 0 && g.sim.level() === 1, side: sideXp() });
      for (const q of ORDER.slice(start)) {
        await chapter(q);
        if (q === 'main_way_down' && !(resume && resume.tag === 'way_down')) await reload('way_down', 'main_thistle_tusk');
      }
      await epilogue();
      note('summary', { counts: pt.counts, rows: pt.rows });
    } catch (err) {
      note('crash', { error: String(err && err.stack || err) });
    } finally {
      free();
      g.input.auto = null;
      pt.done = true; pt.running = false;
      clearInterval(pt.pump);
    }
  };
  pt.run();
  return `started${resume ? ' after reload ' + resume.tag : ''} from ${resume?.next ?? Q.get('from') ?? 'the start'}`;
})();
