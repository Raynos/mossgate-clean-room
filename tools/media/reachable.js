// These routes enter through the game's keyboard and pointer handlers. Spawn
// selects a road start and late save; the frame comes from normal movement
// and chase-camera collision after traveling the recorded segment.
const EAST_GATE_ROUTE = { start: [22.5, 3.7], stop: [15.3, 5.0], toward: [0, 7] };
const POND_EAST_ROUTE = { hour: 6.4, start: [14.9, 6.5], stop: [10.8, 6.7], toward: [-9, -10] };
const MEADOW_FORK_ROUTE = { hour: 7.5, start: [7.8, 73.5], stop: [9.8, 83.1], toward: [-204, -204] };
const MEADOW_FORK_RETURN = { ...MEADOW_FORK_ROUTE, start: MEADOW_FORK_ROUTE.stop, stop: MEADOW_FORK_ROUTE.start };
const MARKET_ROUTE = { hour: 9, spawnY: 'under', walkLimit: 350, start: [-36.5, 5.5], stop: [-44.25, 24.85],
  target: '14-market', merchant: 'glim' };

const REACHABLE_ROUTES = [
  { ...EAST_GATE_ROUTE, id: 'reachable/hollow-east-gate', hour: 6.4, target: 'village-dawn' },
  { ...EAST_GATE_ROUTE, id: 'reachable/hollow-east-gate-night', hour: 21, target: '04-hollow-night' },
  { ...POND_EAST_ROUTE, id: 'reachable/hollow-pond-east', target: 'village-dawn' },
  { ...POND_EAST_ROUTE, id: 'reachable/hollow-pond-east-rain', weather: 'rain', target: 'hollow-rain' },
  { id: 'reachable/hollow-ashby-road', hour: 6.4, start: [0.2, -31.4], stop: [0.2, -22.0], toward: [2, 7], target: 'village-dawn' },
  { id: 'reachable/hollow-inn-approach', hour: 8, start: [-3, -5], stop: [-6.5, -11.5], toward: [-11.5, -17.6], target: 'hollow-inn' },
  { ...MEADOW_FORK_ROUTE, id: 'reachable/meadow-fork', target: 'meadow-awake' },
  { ...MEADOW_FORK_ROUTE, id: 'reachable/meadow-fork-rain', weather: 'rain', target: 'meadow-awake' },
  { ...MEADOW_FORK_RETURN, id: 'reachable/meadow-fork-return', target: 'meadow-awake' },
  { ...MEADOW_FORK_RETURN, id: 'reachable/meadow-fork-return-rain', weather: 'rain', target: 'meadow-awake' },
  { id: 'reachable/meadow-east-branch', hour: 7.5, start: [16.7, 82.5], stop: [26.6, 79.7], toward: [-204, -204], target: 'meadow-awake' },
  { id: 'reachable/shrine-rain-approach', hour: 9.5, weather: 'rain', target: 'wet-spirit',
    points(A) {
      const spirit = A.hap.spiritHome;
      return { start: [spirit.x + 7, spirit.z + 2], stop: [spirit.x + 3, spirit.z + 2], toward: [spirit.x - 0.5, spirit.z + 3.5] };
    } },
  { id: 'reachable/sunken-mill-west-quay', hour: 9, spawnY: 121.3, beatenBoss: 'grindle',
    start: [182, 228], stop: [188, 226], toward: [205, 212], target: '16-mill-wheel' },
  { id: 'reachable/sunken-mill-wheel-approach', hour: 9, spawnY: 121.3, beatenBoss: 'grindle',
    start: [191, 230], stop: [196, 224], toward: [206.5, 212], target: '16-mill-wheel' },
  { ...MARKET_ROUTE, id: 'reachable/lantern-market-stalls', toward: [-48, 41] },
  { ...MARKET_ROUTE, id: 'reachable/lantern-market-wild-cap', toward: [-38, 34.5] },
  { ...MARKET_ROUTE, id: 'reachable/lantern-market-drowned-passage', toward: [-32, 65],
    passage: [[-42.3, 39.5], [-43, 46], [-38, 57]] },
];

async function checkMarketMerchant(M, g, id, key, pointer) {
  const prompt = g.interact.current;
  if (prompt?.id !== 'npc:' + id || prompt.shown?.sub !== 'Glim') {
    throw Error('Lantern merchant is out of reach at ' + g.player.pos.toArray().join(', ') +
      ': ' + (prompt?.id ?? 'no interaction'));
  }
  key('keydown', 'KeyE');
  await M.frames(1);
  key('keyup', 'KeyE');
  const browse = () => [...g.windows.box.el.querySelectorAll('[data-t="opt"]')].find(row =>
    row.querySelector('span')?.textContent === 'Browse lanterns' && row.getClientRects().length);
  if (!await M.until(browse, 210)) throw Error('Glim dialogue did not offer Browse lanterns');
  const row = browse(), bounds = row.getBoundingClientRect();
  const tap = { pointerType: g.input.touch ? 'touch' : 'mouse', button: 0,
    clientX: bounds.x + bounds.width / 2, clientY: bounds.y + bounds.height / 2 };
  pointer(row, 'pointerdown', { ...tap, buttons: 1 });
  pointer(row, 'pointerup', { ...tap, buttons: 0 });
  if (!await M.until(() => g.windows.cur?.id === 'shop', 90)) throw Error('Lantern shop did not open');
  const shop = g.windows.cur.el.textContent.trim();
  if (!shop.includes('Glim')) throw Error('Wrong shop opened');
  for (let back = 0; back < 2 && g.windows.isOpen; back++) {
    key('keydown', 'Escape');
    await M.frames(1);
    key('keyup', 'Escape');
    await M.frames(12);
  }
  if (g.windows.isOpen) throw Error('Could not close the lantern shop and dialogue');
  await M.frames(36);
  return { merchant: prompt.id, prompt: prompt.shown, interactionKey: 'KeyE', option: 'Browse lanterns', opened: true };
}

function reachKeys(type, code) {
  window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }));
}

function reachPointer(target, type, attributes) {
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 51, ...attributes }));
}

async function walkReachable(M, g, route, stop) {
  const [tx, tz] = stop;
  const moved = () => g.player.pos.toArray();
  const arrival = () => Math.hypot(g.player.pos.x - tx, g.player.pos.z - tz) <= 1.35;
  const start = moved();
  const walkStart = window.__media.frame;
  reachKeys('keydown', 'KeyW');
  let arrived;
  let floorSamples = 0, invalidFloorSamples = 0, minimumCeiling = Infinity, nearestWildStemM = Infinity;
  const clearArrival = () => {
    if (route.merchant) {
      const { x, y, z } = g.player.pos;
      floorSamples++;
      minimumCeiling = Math.min(minimumCeiling, g.world.H.ceilAt(x, z) - y);
      if (!g.physics.fitsPlayer(x, y + 0.08, z) || !g.world.caves.isUnder(x, y, z)) invalidFloorSamples++;
      if (route.passage) nearestWildStemM = Math.min(nearestWildStemM, Math.hypot(x + 38, z - 34.5));
    }
    return arrival();
  };
  try {
    arrived = await M.until(clearArrival, route.walkLimit ?? 150);
  } finally {
    reachKeys('keyup', 'KeyW');
    // The original touch build needs an ordinary centred stick release when
    // switching from the physical keyboard back to touch.
    if (route.merchant && g.input.touch) {
      const stick = { pointerType: 'touch', clientX: innerWidth * 0.17, clientY: innerHeight * 0.70 };
      reachPointer(g.ui, 'pointerdown', stick);
      reachPointer(window, 'pointerup', stick);
    }
  }
  const walkFrames = window.__media.frame - walkStart;
  const keyReleasedAt = moved();
  await M.frames(18);
  if (!arrived || !g.player.grounded) {
    throw Error('Road stop ' + stop.join(', ') + ' not reached: ' + route.id + ' at ' + moved().join(', '));
  }
  const controls = { start, stop, keyReleasedAt, walkFrames, walkKey: 'KeyW' };
  if (!route.merchant) return { controls };
  if (invalidFloorSamples || minimumCeiling < 1.8) {
    throw Error('Invalid market clearance: ' + invalidFloorSamples + ' failed frames over ' + floorSamples);
  }
  return { controls, clearance: { floorSamples, minimumCeiling, invalidFloorSamples, touchStickRelease: g.input.touch,
    ...(route.passage ? { nearestWildStemM } : {}) } };
}

async function aimReachable(M, g, toward) {
  const [lookX, lookZ] = toward;
  const targetYaw = Math.atan2(lookX - g.player.pos.x, lookZ - g.player.pos.z);
  const diff = g.cam.yaw - targetYaw;
  const angle = Math.atan2(Math.sin(diff), Math.cos(diff));
  let orbit;
  if (g.input.touch) {
    const y = innerHeight * 0.30;
    const x0 = angle < 0 ? innerWidth * 0.85 : innerWidth * 0.59;
    const pixels = angle * Math.min(innerWidth, innerHeight) / 2.6;
    const samples = Math.max(1, Math.ceil(Math.abs(pixels) / 3.9));
    const input = { pointerType: 'touch', clientX: x0, clientY: y };
    reachPointer(g.ui, 'pointerdown', input);
    for (let i = 1; i <= samples; i++) {
      await M.frames(1);
      reachPointer(window, 'pointermove', { ...input, clientX: x0 + pixels * i / samples });
    }
    reachPointer(window, 'pointerup', { ...input, clientX: x0 + pixels });
    orbit = { kind: 'touch look drag', pixels, samples };
  } else {
    if (!g.input.cursor) {
      reachKeys('keydown', 'KeyX');
      await M.frames(1);
      reachKeys('keyup', 'KeyX');
      await M.frames(24);
    }
    if (!g.input.cursor) throw Error('Desktop free mouse could not be enabled');
    const pixels = Math.round(angle / 0.0023);
    const samples = Math.max(1, Math.ceil(Math.abs(pixels) / 36));
    const input = { pointerType: 'mouse', button: 2, clientX: innerWidth * 0.5, clientY: innerHeight * 0.3 };
    reachPointer(g.ui, 'pointerdown', { ...input, buttons: 2 });
    for (let i = 1; i <= samples; i++) {
      await M.frames(1);
      const movementX = Math.round(pixels * i / samples) - Math.round(pixels * (i - 1) / samples);
      reachPointer(window, 'pointermove', { ...input, buttons: 2, movementX });
    }
    reachPointer(window, 'pointerup', { ...input, buttons: 0 });
    orbit = { kind: 'right mouse drag', pixels, samples };
  }
  await M.frames(26);
  const error = Math.atan2(Math.sin(g.cam.yaw - targetYaw), Math.cos(g.cam.yaw - targetYaw));
  if (Math.abs(error) > 0.04 || g.cam.inCine || M.hold) throw Error('Gameplay orbit missed the target heading: ' + error);
  return { orbit, sightline: toward, headingError: error };
}

async function reachableRoute(M, A, route) {
  MS.late(A);
  A.clear();
  const g = A.g;
  if (route.beatenBoss && !g.trials.saved.beaten.includes(route.beatenBoss)) g.trials.saved.beaten.push(route.beatenBoss);
  const { start: [sx, sz], stop, toward } = route.points?.(A) ?? route;
  const heading = Math.atan2(stop[0] - sx, stop[1] - sz);
  A.place(sx, sz, heading, route.spawnY);
  if (route.weather) { await A.weather(route.weather); await M.secs(2); }
  await M.frames(18);
  const first = await walkReachable(M, g, route, stop);
  let market;
  if (route.merchant) {
    market = { ...await checkMarketMerchant(M, g, route.merchant, reachKeys, reachPointer), ...first.clearance };
  }
  let passage;
  if (route.passage) {
    const legs = [];
    for (const waypoint of route.passage) {
      const aim = await aimReachable(M, g, waypoint);
      const { controls, clearance } = await walkReachable(M, g, route, waypoint);
      legs.push({ ...aim, ...controls, ...clearance, player: g.player.pos.toArray() });
    }
    const zone = g.world.caves.zoneAt(g.player.pos.x, g.player.pos.z);
    if (zone !== 'drowned') throw Error('The hero did not enter the Drowned Places passage: ' + zone);
    passage = { legs, zone };
  }
  const aim = await aimReachable(M, g, toward);
  const player = g.player.pos.toArray();
  const keyReleasedAt = (passage?.legs.at(-1) ?? first.controls).keyReleasedAt;
  const postKeyupDrift = Math.hypot(player[0] - keyReleasedAt[0], player[2] - keyReleasedAt[2]);
  M.reachable = { route: route.id, target: route.target, ...first.controls,
    player, postKeyupDrift, ...aim, grounded: g.player.grounded,
    ...(market ? { market } : {}),
    ...(passage ? { passage } : {}),
    ...(route.beatenBoss ? { priorBossDefeat: route.beatenBoss } : {}) };
}

const MEDIA_REACHABLE = REACHABLE_ROUTES.map(route => ({
  ...route, title: route.id, views: ['p', 'd'], single: 'Linked desktop and portrait control views', hud: false,
  async setup(M, A) { await reachableRoute(M, A, route); },
}));
