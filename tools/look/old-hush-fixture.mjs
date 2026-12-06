// The media runner injects these functions into the rendered production page.
export function registerOldHushFall() {
  MEDIA_CLIPS.push({
    id: 'clips/boss-old-hush-fall-probe', title: 'Old Hush final attack input', secs: 8, hour: 10,
    async setup(M, A) {
      await MS.duel(M, A, 84, 16, 0.9, [[{ elite: 'oldhush' }, 3.4, 0]], {
        under: true, flame: true, zoom: 1.7, off: 0.05, wait: 0.6, bar: true, act: async () => {},
      });
      const foe = A.g.foes.combat.mobs.find(mob => mob.elite === 'oldhush');
      if (!foe) throw Error('Old Hush did not spawn');
      // Start at the final hit. Damage and the subsequent fall come from normal combat input.
      foe.hp = 1;
      A.god(true);
      window.__oldHushFinish = { stagedHp: foe.hp, death: null, inputs: [], movement: [] };
    },
    async act(M, A) {
      const foe = A.g.foes.combat.mobs.find(mob => mob.elite === 'oldhush');
      const finish = window.__oldHushFinish;
      M.camFree();
      for (let trial = 0; trial < 8 && foe.state !== 'dead'; trial++) {
        const dx = foe.x - A.g.player.pos.x;
        const dz = foe.z - A.g.player.pos.z;
        const distance = Math.hypot(dx, dz);
        if (distance > 2.7) {
          const yaw = A.g.cam.yaw;
          const stick = { x: (dz * Math.sin(yaw) - dx * Math.cos(yaw)) / distance,
            y: (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / distance };
          finish.movement.push({ frame: window.__media.frame, duration: 5, stick });
          A.stick(stick);
          await M.frames(5);
          A.stick(null);
        }
        finish.inputs.push({ button: 'attack', frame: window.__media.frame, duration: 8, hp: foe.hp });
        await A.tap('attack', M, 8);
        await M.frames(18);
      }
      if (foe.state !== 'dead') throw Error('Actual attack input did not finish Old Hush');
      finish.death = { frame: window.__media.frame, hp: foe.hp, deadT: foe.deadT, state: foe.state, alive: A.g.player.alive };
      await M.secs(5);
    },
  });
}

export function installOldHushMeasurement() {
  const adapter = window.MEDIA_ADAPTER;
  const originalReceipt = adapter.receipt;
  const originalPost = adapter.post;
  const trace = [];
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

  function convexHull(points) {
    const ordered = points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const half = (points) => {
      const chain = [];
      for (const point of points) {
        while (chain.length >= 2 && cross(chain.at(-2), chain.at(-1), point) <= 0) chain.pop();
        chain.push(point);
      }
      chain.pop();
      return chain;
    };
    return half(ordered).concat(half(ordered.toReversed()));
  }

  function hudButtons() {
    return [...document.querySelectorAll('.hud > .ab')]
      .filter(el => Number(getComputedStyle(el).opacity) > 0.25)
      .map(el => {
        const rect = el.getBoundingClientRect();
        return { id: [...el.classList].find(cls => cls.startsWith('b-')),
          bounds: [rect.left, rect.top, rect.right, rect.bottom], square: el.classList.contains('sq') };
      });
  }

  function geometry(subject, camera, buttons) {
    const points = [];
    const projected = camera.position.clone();
    subject.traverseVisible(mesh => {
      if (!mesh.isMesh) return;
      const vertices = mesh.geometry.attributes.position;
      for (let index = 0; index < vertices.count; index++) {
        mesh.getVertexPosition(index, projected).applyMatrix4(mesh.matrixWorld).project(camera);
        if (projected.z > -1 && projected.z < 1) {
          points.push([(projected.x + 1) * innerWidth / 2, (1 - projected.y) * innerHeight / 2]);
        }
      }
    });
    const outline = convexHull(points);
    const result = { visible: subject.visible, outline, bounds: null, pixels: 0, covered: {} };
    if (outline.length < 3) return result;
    const left = Math.min(...outline.map(point => point[0]));
    const top = Math.min(...outline.map(point => point[1]));
    const right = Math.max(...outline.map(point => point[0]));
    const bottom = Math.max(...outline.map(point => point[1]));
    result.bounds = [left, top, right, bottom];
    const controls = buttons.filter(({ bounds: [x0, y0, x1, y1] }) => left < x1 && right > x0 && top < y1 && bottom > y0);
    if (!controls.length) return result;
    result.covered = Object.fromEntries(controls.map(button => [button.id, 0]));
    for (let y = Math.max(0, Math.floor(top)) + 0.5; y < Math.min(innerHeight, Math.ceil(bottom)); y++) {
      for (let x = Math.max(0, Math.floor(left)) + 0.5; x < Math.min(innerWidth, Math.ceil(right)); x++) {
        if (!outline.every((point, index) => cross(point, outline[(index + 1) % outline.length], [x, y]) >= 0)) continue;
        result.pixels++;
        for (const { id, bounds: [x0, y0, x1, y1], square } of controls) {
          if (x < x0 || x >= x1 || y < y0 || y >= y1) continue;
          const dx = (2 * x - x0 - x1) / (x1 - x0);
          const dy = (2 * y - y0 - y1) / (y1 - y0);
          if (square || dx * dx + dy * dy <= 1) result.covered[id]++;
        }
      }
    }
    return result;
  }

  function regions(game) {
    const foe = game.foes.combat.mobs.find(mob => mob.elite === 'oldhush');
    if (!foe) return null;
    const boss = game.foes.views.get(foe.uid)?.c.group;
    if (!boss) return null;
    const hero = game.player.rig.root;
    const camera = game.engine.camera;
    const buttons = hudButtons();
    boss.updateMatrixWorld(true);
    hero.updateMatrixWorld(true);
    return { state: foe.state, hp: foe.hp, buttons, hero: geometry(hero, camera, buttons),
      boss: geometry(boss, camera, buttons), camera: camera.position.toArray(), cameraQuaternion: camera.quaternion.toArray() };
  }

  const active = () => window.MEDIA?.cur?.id?.startsWith('clips/boss-old-hush');
  adapter.post = function (frame, hold) {
    originalPost?.call(this, frame, hold);
    if (!active() || !window.MEDIA.acting) return;
    const sample = regions(this.g);
    if (!sample) return;
    const compact = ({ visible, bounds, pixels, covered }) => ({ visible, bounds, pixels, covered });
    trace.push({ frame, state: sample.state, hp: sample.hp, hero: compact(sample.hero), boss: compact(sample.boss),
      camera: sample.camera, quaternion: sample.cameraQuaternion });
  };
  adapter.receipt = function () {
    const receipt = originalReceipt.call(this);
    if (!active()) return receipt;
    return { ...receipt, protectedRegions: regions(this.g), trace, finish: window.__oldHushFinish };
  };
}
