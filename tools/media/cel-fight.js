// Inject into a fresh local game page with agent-browser eval --stdin.
// Run __celFight('brindle', true), __celFight('bellwether', true) or __celFight('oldhush', true) after choosing
// the viewport. Use false for desktop mouse framing and true for touch framing.
(() => {
  const g = __mg, p = g.player, i = g.input, combat = g.foes.combat;
  const frame = g.frame.bind(g), render = g.engine.render.bind(g.engine);
  const Vector = p.pos.constructor;
  const observe = new Vector();
  const project = (x, y, z) => observe.set(x, y, z).project(g.engine.camera);
  function coreVisible(x, y, z, h) {
    return [0.1, 0.6, 0.95].every((up) => {
      const p = project(x, y + h * up, z);
      return Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && Math.abs(p.z) < 1;
    });
  }
  function vegetation() {
    const groups = ['flora', 'grass'].map((name) => g.engine.scene.getObjectByName(name)).filter(Boolean);
    if (!groups.length) return null;
    const canvas = document.createElement('canvas');
    canvas.width = 160; canvas.height = Math.round(160 * innerHeight / innerWidth);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const read = () => {
      render(1 / 60);
      ctx.drawImage(g.canvas, 0, 0, canvas.width, canvas.height);
      return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    };
    const before = read();
    const visibility = groups.map(group => group.visible);
    groups.forEach(group => { group.visible = false; });
    try {
      const after = read();
      let changed = 0;
      for (let k = 0; k < before.length; k += 4) {
        const delta = Math.max(Math.abs(before[k] - after[k]), Math.abs(before[k + 1] - after[k + 1]), Math.abs(before[k + 2] - after[k + 2]));
        if (delta >= 24) changed++;
      }
      return changed * 4 / before.length;
    } finally {
      groups.forEach((group, index) => { group.visible = visibility[index]; });
    }
  }
  window.__celFight = (id, touch) => {
    if (!['brindle', 'bellwether', 'oldhush'].includes(id)) throw new Error('Choose brindle, bellwether or oldhush');
    const under = id === 'oldhush';
    const [x, z, yaw, distance, side] = {
      oldhush: [84, 16, 0.9, 9, 0], brindle: [-150, -10, 0.6, 7, 0],
      bellwether: [60, 70, Math.PI / 2, 10, -4],
    }[id];
    const height = (x, z) => under ? g.world.H.floorAt(x, z) : g.world.H.h(x, z);
    g.input.touch = touch;
    window.dispatchEvent(new Event('resize'));
    g.world.sky.tod = 10 / 24;
    g.world.map.baseWake = 1;
    g.world.map.dirty = true;
    if (under) g.world.fires.light('cold_hearth', true);
    combat.camps = [];
    for (const mob of [...combat.mobs]) combat.removeMob(mob);
    p.safeT = 1e9;
    p.teleport(x, height(x, z) + 0.05, z, yaw);
    g.cam.face(yaw);
    g.cam.first = true;
    const ex = x + Math.sin(yaw) * distance + Math.cos(yaw) * side;
    const ez = z + Math.cos(yaw) * distance - Math.sin(yaw) * side;
    const foe = combat.spawn({ elite: id, x: ex, y: height(ex, ez), z: ez, relentless: true, instant: true, yaw: yaw + Math.PI, group: 'camera-qa' });
    const rows = [], deaths = [], foliage = [];
    let fallShown = 0, fallInFrame = 0;
    g.frame = () => {};
    g.engine.render = () => {};
    try {
      for (let t = 0; t < 480; t++) {
        // Let the foe approach, strafe right, make room and then strafe left.
        const right = t >= 95 && t <= 190;
        const left = t >= 270 && t <= 360;
        const back = t >= 210 && t <= 249;
        i.auto = { x: right ? 0.65 : left ? -0.65 : 0, y: back ? -0.65 : 0 };
        if (t % 64 === 20) i.press('attack');
        if (t % 64 === 23) i.release('attack');
        frame(1 / 60);
        const hero = coreVisible(p.pos.x, p.pos.y, p.pos.z, p.height) && g.cam.bodyShown > 0.5;
        const enemy = coreVisible(foe.x, foe.y, foe.z, foe.height);
        const eye = g.engine.camera.position;
        const body = Math.hypot(eye.x - foe.x, eye.z - foe.z) < foe.radius && eye.y > foe.y && eye.y < foe.y + foe.height;
        rows.push({ hero, enemy, body, active: foe.aggro, state: foe.state, yaw: g.cam.yaw, enemyYaw: Math.atan2(foe.x - p.pos.x, foe.z - p.pos.z) });
        if (!under && [90, 180, 360].includes(t)) foliage.push(vegetation());
      }
      i.auto = null;
      // Use the combat world’s normal death event after staging the final blow.
      combat.kill(foe, 'staff', true, 0, 0);
      for (let t = 0; t < 180; t++) {
        frame(1 / 60);
        const view = g.foes.views.get(foe.uid);
        const seen = !!view?.c.group.visible;
        const body = coreVisible(foe.x, foe.y, foe.z, foe.height * 0.45);
        if (seen) fallShown++;
        if (seen && body) fallInFrame++;
        if (t % 12 === 0) deaths.push({ time: foe.deadT, seen, body });
      }
      render(1 / 60);
      const active = rows.filter(row => row.active);
      const summarize = samples => ({
        frames: samples.length, hero: samples.filter(x => x.hero).length, foe: samples.filter(x => x.enemy).length,
        both: samples.filter(x => x.hero && x.enemy).length, inBody: samples.filter(x => x.body).length,
      });
      return { all: summarize(rows), active: summarize(active),
        missed: rows.flatMap((x, index) => !x.enemy && index % 20 === 0 ? [{ index, ...x }] : []),
        fallShown: fallShown / 60, fallInFrame: fallInFrame / 60, foliage, deaths,
      };
    } finally {
      i.auto = null; i.release('attack');
      delete g.engine.render; delete g.frame;
    }
  };
  return 'Cel fight check ready';
})()
