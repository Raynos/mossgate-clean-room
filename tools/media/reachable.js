// These routes enter through the game's keyboard and pointer handlers. Spawn
// selects a road start and late save; the frame comes from normal movement
// and chase-camera collision after traveling the recorded segment.
const EAST_GATE_ROUTE = { start: [22.5, 3.7], stop: [15.3, 5.0], toward: [0, 7] };
const POND_EAST_ROUTE = { hour: 6.4, start: [14.9, 6.5], stop: [10.8, 6.7], toward: [-9, -10] };
const POND_WEST_ROUTE = { start: [-14.7, 10.3], stop: [-10.1, 8.8], toward: [3, 7], pitch: 0.06, target: 'hollow-pond', walkLimit: 180 };
const ASHBY_ROAD_ROUTE = { start: [0.2, -31.4], stop: [0.2, -22.0], toward: [2, 7] };
const MEADOW_FORK_ROUTE = { hour: 7.5, start: [7.8, 73.5], stop: [9.8, 83.1], toward: [-204, -204] };
const MEADOW_FORK_RETURN = { ...MEADOW_FORK_ROUTE, start: MEADOW_FORK_ROUTE.stop, stop: MEADOW_FORK_ROUTE.start };
const MARKET_ROUTE = { hour: 9, spawnY: 'under', walkLimit: 350, start: [-36.5, 5.5], stop: [-44.25, 24.85],
  target: '14-market', merchant: 'glim' };

const EDGE_ROUTES = [
  { name: 'east', start: [239, -12.5], stop: [247.5, -12.5], axis: 0, edge: 250,
    toward: [[260, -12.5], [250.5, -33]], target: 'meadow-awake' },
  { name: 'north', start: [137.5, -240], stop: [137.5, -247], axis: 1, edge: -250,
    toward: [[137.5, -260], [157.5, -251]], target: '10-high-beacon' },
  { name: 'south', start: [-212.5, 239], stop: [-212.5, 247.5], axis: 1, edge: 250,
    toward: [[-212.5, 260], [-232.5, 251]], target: '10-high-beacon' },
].flatMap(({ name, start, stop, axis, edge, toward, target }) => toward.map((point, index) => ({
  id: 'reachable/boundary-' + name + (index === 0 ? '-outward' : '-along'),
  hour: 8, start, stop, toward: point, target, pitch: index === 0 ? -0.38 : -0.23,
  dry: true, walkLimit: 270, boundary: { axis, edge },
})));

const NORTHWEST_ROCK_POINT = [-188.43982876990202, 415.0292822505158, -237.13241726238059];
const NORTHWEST_ROCK_ROUTE = { hour: 8, target: '10-high-beacon', start: [-190, -242], stop: [-188, -236],
  toward: [-188.4398, -237.1324], dry: true, walkLimit: 280 };

const KINGS_HALL_ROUTE = { hour: 8, target: '17-cold-hearth', spawnY: 'under', dry: true, walkLimit: 480 };

const REACHABLE_ROUTES = [
  { id: 'reachable/r82-barrow-mouth', start: [-176, 170], stop: [-188.9, 179.6], toward: [-181, 175],
    pitch: 0.1, hour: 9.5, dry: true, firstPerson: true, walkLimit: 300, target: '10-high-beacon' },
  { id: 'reachable/r82-wellhouse-mouth', start: [13.5, -4.3], stop: [25.5, -4.45], toward: [17, -4.2],
    pitch: 0.12, hour: 9.5, dry: true, walkLimit: 300, target: '17-cold-hearth' },
  { id: 'reachable/hollow-stile-outward', hour: 6.4, target: 'village-dawn', dry: true, walkLimit: 260,
    start: [14.8, 22.8], stop: [19.95, 30.74], toward: [16.6, 25.65], pitch: 0.21 },
  { id: 'reachable/hollow-stile-inward', hour: 6.4, target: 'village-dawn', dry: true, walkLimit: 260,
    start: [19.95, 30.74], stop: [14.8, 22.8], toward: [18.42, 26.83], pitch: 0.21 },
  { id: 'reachable/hollow-yard-north', hour: 6.4, target: 'village-dawn', dry: true, walkLimit: 260,
    start: [20, -33], stop: [13.1, -32.8], toward: [13.9, -28.1], pitch: 0.20 },
  { ...KINGS_HALL_ROUTE, id: 'reachable/kings-hall-torch-stop', routeSetup: kingsHallTorchRoute, hud: true },
  { ...KINGS_HALL_ROUTE, id: 'reachable/kings-hall-torch-reverse', routeSetup: kingsHallTorchRoute, hud: true, reverse: true },
  ...['shoulder', 'first-person', 'reverse'].map(ridge => ({ ...NORTHWEST_ROCK_ROUTE, id: 'reachable/nw-ridge-rock-' + ridge,
    ridge, pitch: ridge === 'shoulder' ? -0.23 : -0.30 })),
  { id: 'reachable/western-hazel-lane', start: [-90, 11], stop: [-97, 12], toward: [-97, 0],
    hour: 9.5, weather: 'rain', neutralTouchStop: true, target: 'wet-spirit' },
  { id: 'reachable/western-hazel-turn', start: [-97, 12], stop: [-90, 11], toward: [-68, -20],
    hour: 9.5, weather: 'rain', neutralTouchStop: true, target: 'wet-spirit' },
  ...EDGE_ROUTES,
  { id: 'reachable/deep-stair-fungus-approach', hour: 8, spawnY: 'under', dry: true, walkLimit: 220,
    start: [167.5, 2.5], stop: [166, -3.5], toward: [163.4398, -6.35664], pitch: 0.11, target: '15-glowworms' },
  { id: 'reachable/deep-stair-fungus-side', hour: 8, spawnY: 'under', dry: true, walkLimit: 240,
    start: [167.5, 2.5], stop: [166.5, -6.0], toward: [163.4398, -6.35664], pitch: 0, target: '15-glowworms' },
  { ...EAST_GATE_ROUTE, id: 'reachable/hollow-east-gate', hour: 6.4, target: 'village-dawn' },
  { ...EAST_GATE_ROUTE, id: 'reachable/hollow-east-gate-night', hour: 21, target: '04-hollow-night' },
  { ...POND_WEST_ROUTE, id: 'reachable/hollow-pond-west', hour: 8.4, dry: true },
  { ...POND_WEST_ROUTE, id: 'reachable/hollow-pond-west-dusk', hour: 18.6, dry: true },
  { ...POND_WEST_ROUTE, id: 'reachable/hollow-pond-west-rain', hour: 8.4, weather: 'rain', neutralTouchStop: true },
  { ...POND_EAST_ROUTE, id: 'reachable/hollow-pond-east', target: 'village-dawn' },
  { ...POND_EAST_ROUTE, id: 'reachable/hollow-pond-east-rain', weather: 'rain', target: 'hollow-rain' },
  { ...ASHBY_ROAD_ROUTE, id: 'reachable/hollow-ashby-road', hour: 6.4, target: 'village-dawn' },
  { ...ASHBY_ROAD_ROUTE, id: 'reachable/hollow-ashby-road-dusk', hour: 18.6, target: 'day-dusk', neutralTouchStop: true },
  { id: 'reachable/hollow-inn-approach', hour: 8, start: [-3, -5], stop: [-6.5, -11.5], toward: [-11.5, -17.6], target: 'hollow-inn' },
  { ...MEADOW_FORK_ROUTE, id: 'reachable/meadow-fork', target: 'meadow-awake' },
  { ...MEADOW_FORK_ROUTE, id: 'reachable/meadow-south-ranges', toward: [472, 1011], pitch: -0.075,
    dry: true, target: 'meadow-awake' },
  { ...MEADOW_FORK_RETURN, id: 'reachable/meadow-south-ranges-return', toward: [161, 814], pitch: -0.075,
    dry: true, target: 'meadow-awake' },
  { ...MEADOW_FORK_ROUTE, id: 'reachable/meadow-fork-noon', hour: 12, target: 'meadow-awake', neutralTouchStop: true },
  { id: 'reachable/canopy-first-deck', hour: 9.5, target: '07-canopy',
    start: [-118, 50], stop: [-120, 36], toward: [-136, 24], dry: true, deckRise: 8, walkLimit: 360 },
  { id: 'reachable/great-oak-road', hour: 9.5, target: '07-canopy',
    start: [-145, -3], stop: [-158, -17], toward: [-170, -28], pitch: 0.27, dry: true, walkLimit: 360 },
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
  { id: 'reachable/glow-crystal-lower', hour: 9.5, spawnY: 'under', dry: true, walkLimit: 230,
    start: [-50, -33], stop: [-47.8, -29.8], toward: [-45.7, -26.7], pitch: -0.1, target: '15-glowworms' },
  { id: 'reachable/glow-crystal-upper', hour: 9.5, spawnY: 'under', dry: true, walkLimit: 230,
    start: [-43, -23.6], stop: [-44.5, -25.0], toward: [-45.7, -26.7], pitch: -0.22, target: '15-glowworms' },
  { id: 'reachable/meadow-mossling-boulder', hour: 9.5, target: 'meadow-awake', natural: true, awake: true, restage: true,
    start: [58, 96], stop: [62, 62], toward: [62, 47], walkLimit: 420,
    camp: 'meadow_mossling_1', retreat: [64, 72], encounterToward: [67, 49], boulder: [66, 69] },
  { id: 'reachable/tarn-east-bank', hour: 12.5, target: '10-high-beacon',
    start: [-96.7, -137.5], stop: [-97.1, -147], toward: [-94.6, -167.6], pitch: 0.48, dry: true },
  { id: 'reachable/nw-ridge-summit-lip', hour: 9.5, target: '10-high-beacon',
    start: [-198, -198.6], stop: [-198, -206.5], toward: [-210, -238], pitch: -0.2, dry: true, walkLimit: 210 },
  { id: 'reachable/nw-ridge-wall-west', hour: 9.5, target: '10-high-beacon',
    start: [-217, -235], stop: [-211, -237], toward: [-206, -230], pitch: 0.22, dry: true, walkLimit: 300 },
  { id: 'reachable/nw-ridge-wall-east', hour: 9.5, target: '10-high-beacon',
    start: [-190, -242], stop: [-188, -236], toward: [-190, -226], pitch: 0.32, dry: true, walkLimit: 300 },
  { id: 'reachable/bog-willow-near', hour: 8, target: '08-bog-tor', willow: 'near',
    start: [243.2, 243], stop: [239.5, 237.3], toward: [235.11168, 227.21914], pitch: 0.41, dry: true, walkLimit: 260 },
  { id: 'reachable/bog-willow-far-turn', hour: 8, target: '08-bog-tor', willow: 'far',
    start: [244.65, 87.6], stop: [246.7, 86.4], toward: [235.11168, 227.21914], pitch: -0.04, dry: true, walkLimit: 110 },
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

async function walkReachable(M, g, route, stop, walkKey = 'KeyW') {
  const [tx, tz] = stop;
  const moved = () => g.player.pos.toArray();
  const arrival = () => Math.hypot(g.player.pos.x - tx, g.player.pos.z - tz) <= 1.35;
  const start = moved();
  const walkStart = window.__media.frame;
  reachKeys('keydown', walkKey);
  let arrived;
  let floorSamples = 0, invalidFloorSamples = 0, minimumCeiling = Infinity, nearestWildStemM = Infinity;
  let farthestFromSupport = 0;
  const clearArrival = () => {
    if (route.merchant || route.dry) {
      const { x, y, z } = g.player.pos;
      floorSamples++;
      minimumCeiling = Math.min(minimumCeiling, g.world.H.ceilAt(x, z) - y);
      if (!g.physics.fitsPlayer(x, y + 0.08, z) ||
          ((route.merchant || route.spawnY === 'under') && !g.world.caves.isUnder(x, y, z)) ||
          (route.dry && g.world.waterAt(x, z, y) > y)) invalidFloorSamples++;
      if (route.boundary) {
        const height = g.world.H.h(x, z);
        farthestFromSupport = Math.max(farthestFromSupport, Math.abs(height - y));
        if (g.world.H.isHole(x, z) || Math.max(Math.abs(x), Math.abs(z)) >= Math.abs(route.boundary.edge) ||
            Math.abs(height - y) > 0.9) invalidFloorSamples++;
      }
      if (route.passage) nearestWildStemM = Math.min(nearestWildStemM, Math.hypot(x + 38, z - 34.5));
    }
    return arrival();
  };
  try {
    arrived = await M.until(clearArrival, route.walkLimit ?? 150);
  } finally {
    reachKeys('keyup', walkKey);
    // The original touch build needs an ordinary centred stick release when
    // switching from the physical keyboard back to touch.
    if ((route.merchant || route.camp || route.dry || route.neutralTouchStop) && g.input.touch) {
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
  const controls = { start, stop, keyReleasedAt, walkFrames, walkKey };
  if (!route.merchant && !route.dry) return { controls };
  if (invalidFloorSamples || (route.merchant && minimumCeiling < 1.8)) {
    throw Error('Invalid walk clearance: ' + invalidFloorSamples + ' failed frames over ' + floorSamples);
  }
  return { controls, clearance: { floorSamples, invalidFloorSamples, touchStickRelease: g.input.touch,
    ...(route.merchant ? { minimumCeiling } : {}),
    ...(route.passage ? { nearestWildStemM } : {}),
    ...(route.boundary ? { farthestFromSupport } : {}) } };
}

async function aimReachable(M, g, toward, useAlt = false, targetPitch) {
  const [lookX, lookZ] = toward;
  const targetYaw = Math.atan2(lookX - g.player.pos.x, lookZ - g.player.pos.z);
  const diff = g.cam.yaw - targetYaw;
  const angle = Math.atan2(Math.sin(diff), Math.cos(diff));
  const pitchDelta = targetPitch === undefined ? 0 : targetPitch - g.cam.pitch;
  let orbit;
  if (g.input.touch) {
    const y = innerHeight * 0.30;
    const x0 = angle < 0 ? innerWidth * 0.85 : innerWidth * 0.59;
    const gain = g.input.settings.sensTouch * (g.input.aiming ? 0.62 * g.input.settings.sensAim : 1);
    const pixels = angle * Math.min(innerWidth, innerHeight) / (2.6 * gain);
    const verticalPixels = -pitchDelta * Math.min(innerWidth, innerHeight) / (2.6 * 0.82 * gain);
    const samples = Math.max(1, Math.ceil(Math.hypot(pixels, verticalPixels) / 3.9));
    const input = { pointerType: 'touch', clientX: x0, clientY: y };
    const swipes = g.input.aiming ? Math.max(1, Math.ceil(Math.abs(pixels) / (innerWidth * 0.36))) : 1;
    const perSwipe = Math.ceil(samples / swipes);
    for (let swipe = 0; swipe < swipes; swipe++) {
      reachPointer(g.ui, 'pointerdown', input);
      for (let i = 1; i <= perSwipe; i++) {
        await M.frames(1);
        reachPointer(window, 'pointermove', { ...input, clientX: x0 + pixels * i / (perSwipe * swipes),
          clientY: y + verticalPixels * i / (perSwipe * swipes) });
      }
      reachPointer(window, 'pointerup', { ...input, clientX: x0 + pixels / swipes });
    }
    orbit = { kind: 'touch look drag', pixels, samples, ...(targetPitch === undefined ? {} : { verticalPixels }) };
  } else {
    if (useAlt) {
      reachKeys('keydown', 'AltLeft');
      await M.frames(1);
    }
    if (!g.input.cursor) {
      reachKeys('keydown', 'KeyX');
      await M.frames(1);
      reachKeys('keyup', 'KeyX');
      await M.frames(24);
    }
    if (!g.input.cursor) throw Error('Desktop free mouse could not be enabled');
    const gain = 0.0023 * g.input.settings.sensMouse * (g.input.aiming ? 0.8 * g.input.settings.sensAim : 1);
    const pixels = Math.round(angle / gain);
    const verticalPixels = Math.round(-pitchDelta / gain);
    const samples = Math.max(1, Math.ceil(Math.hypot(pixels, verticalPixels) / 36));
    const input = { pointerType: 'mouse', button: 2, clientX: innerWidth * 0.5, clientY: innerHeight * 0.3 };
    reachPointer(g.ui, 'pointerdown', { ...input, buttons: 2 });
    for (let i = 1; i <= samples; i++) {
      await M.frames(1);
      const movementX = Math.round(pixels * i / samples) - Math.round(pixels * (i - 1) / samples);
      const movementY = Math.round(verticalPixels * i / samples) - Math.round(verticalPixels * (i - 1) / samples);
      reachPointer(window, 'pointermove', { ...input, buttons: 2, movementX, movementY });
    }
    reachPointer(window, 'pointerup', { ...input, buttons: 0 });
    if (useAlt) reachKeys('keyup', 'AltLeft');
    orbit = { kind: 'right mouse drag', pixels, samples, ...(targetPitch === undefined ? {} : { verticalPixels }) };
  }
  await M.frames(26);
  const error = Math.atan2(Math.sin(g.cam.yaw - targetYaw), Math.cos(g.cam.yaw - targetYaw));
  const pitchError = targetPitch === undefined ? 0 : g.cam.pitch - targetPitch;
  if (Math.max(Math.abs(error), Math.abs(pitchError)) > 0.04 || g.cam.inCine || M.hold) {
    throw Error('Gameplay orbit missed target heading or elevation: ' + error + ', ' + pitchError);
  }
  return { orbit, sightline: toward, headingError: error, ...(targetPitch === undefined ? {} : { targetPitch, pitchError }) };
}

async function reachableRoute(M, A, route) {
  if (!route.natural) {
    MS.late(A);
    A.clear();
  } else {
    A.story({ chapter: 'main_way_down', level: 5 });
  }
  const g = A.g;
  if (route.beatenBoss && !g.trials.saved.beaten.includes(route.beatenBoss)) g.trials.saved.beaten.push(route.beatenBoss);
  const { start: [sx, sz], stop, toward } = route.points?.(A) ?? route;
  const heading = Math.atan2(stop[0] - sx, stop[1] - sz);
  A.place(sx, sz, heading, route.spawnY);
  const encounterSeed = route.camp ? restartNativeCamps(g) : null;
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
  if (route.firstPerson) {
    reachKeys('keydown', 'KeyR');
    await M.frames(1);
    reachKeys('keyup', 'KeyR');
    await M.frames(34);
    if (g.cam.fp < 0.99) throw Error('The aperture view could not enter first person');
  }
  // Alt frees the desktop mouse without sheathing the ranged weapon.
  let aim = await aimReachable(M, g, toward, Boolean(route.camp || route.firstPerson), route.pitch);
  if (route.firstPerson && g.cam.fp < 0.99) throw Error('The aperture orbit lost first person');
  const retreat = route.retreat && await walkReachable(M, g, route, route.retreat, 'KeyS');
  if (route.encounterToward) aim = await aimReachable(M, g, route.encounterToward, true);
  const player = g.player.pos.toArray();
  const deckRise = route.deckRise && player[1] - A.ground(player[0], player[2]);
  if (route.deckRise && deckRise < route.deckRise) {
    throw Error('The Canopy Walk ended below its first deck: ' + deckRise);
  }
  const last = retreat?.controls ?? passage?.legs.at(-1) ?? first.controls;
  const { keyReleasedAt } = last;
  const postKeyupDrift = Math.hypot(player[0] - keyReleasedAt[0], player[2] - keyReleasedAt[2]);
  M.reachable = { route: route.id, target: route.target, ...first.controls, stop: last.stop, keyReleasedAt,
    player, postKeyupDrift, ...aim, grounded: g.player.grounded,
    ...(passage || retreat ? { approach: first.controls } : {}),
    ...(market ? { market } : {}),
    ...(route.dry ? { clearance: first.clearance } : {}),
    ...(route.firstPerson ? { firstPerson: g.cam.fp, firstPersonKey: 'KeyR',
      ...(g.input.touch ? {} : { freeCursorKey: 'AltLeft' }) } : {}),
    ...(route.deckRise ? { deckRise } : {}),
    ...(passage ? { passage } : {}),
    ...(retreat ? { retreat: retreat.controls } : {}),
    ...(route.beatenBoss ? { priorBossDefeat: route.beatenBoss } : {}) };
  if (route.camp) await witnessFieldEncounter(M, g, route, encounterSeed);
  if (route.willow) M.reachable.willow = observeRimWillow(g, route);
  if (route.boundary) M.reachable.boundary = observeBoundarySeam(g, route.boundary);
  if (route.ridge) await witnessNorthwestRock(M, g, route);
}

async function witnessNorthwestRock(M, g, route) {
  const camera = g.engine.camera;
  const walkSamples = [];
  const sample = () => {
    const { x, y, z } = g.player.pos;
    const eye = camera.position;
    return { player: [x, y, z], eye: eye.toArray(), grounded: g.player.grounded,
      capsuleFits: g.physics.fitsPlayer(x, y + 0.08, z), eyeClearance: eye.y - g.world.H.h(eye.x, eye.z) };
  };
  const before = sample();
  if (route.ridge !== 'shoulder') {
    reachKeys('keydown', 'KeyR');
    await M.frames(1);
    reachKeys('keyup', 'KeyR');
    await M.frames(34);
    if (g.cam.fp < 0.99) throw Error('The stock bow control did not enter first person');
    reachKeys('keydown', 'KeyW');
    try {
      for (let i = 0; i < 28; i++) {
        await M.frames(1);
        walkSamples.push(sample());
      }
    } finally {
      reachKeys('keyup', 'KeyW');
      if (g.input.touch) {
        const stick = { pointerType: 'touch', clientX: innerWidth * 0.17, clientY: innerHeight * 0.70 };
        reachPointer(g.ui, 'pointerdown', stick);
        reachPointer(window, 'pointerup', stick);
      }
    }
    await M.frames(20);
    if (route.ridge === 'first-person') {
      const [x, z] = route.toward;
      const eye = camera.position;
      const targetPitch = Math.atan2(NORTHWEST_ROCK_POINT[1] - eye.y, Math.hypot(x - eye.x, z - eye.z));
      M.reachable.ridgeOrbit = await aimReachable(M, g, route.toward, true, targetPitch);
      if (g.cam.fp < 0.99) throw Error('Re-aiming changed the first-person mode');
    }
    if (route.ridge === 'reverse') {
      reachKeys('keydown', 'KeyR');
      await M.frames(1);
      reachKeys('keyup', 'KeyR');
      await M.frames(32);
      if (g.cam.fp > 0.01) throw Error('The stock bow control did not restore the chase camera');
      // Aim uphill first so the normal S input retreats down the same slope.
      const toward = route.toward;
      await aimReachable(M, g, toward, true, route.pitch);
      const { x, z } = g.player.pos;
      const dx = x - toward[0], dz = z - toward[1], distance = Math.hypot(dx, dz);
      const stop = [x + 4.8 * dx / distance, z + 4.8 * dz / distance];
      M.reachable.retreat = await walkReachable(M, g, route, stop, 'KeyS');
    }
  }
  const settled = sample();
  if (!settled.grounded || !settled.capsuleFits || settled.eyeClearance <= 0 ||
      walkSamples.some(row => !row.capsuleFits || row.eyeClearance <= 0)) {
    throw Error('Northwest rock traversal lost the live capsule or terrain clearance');
  }
  const move = M.reachable.retreat?.controls;
  const last = move?.keyReleasedAt ?? walkSamples.at(-1)?.player ?? M.reachable.keyReleasedAt;
  M.reachable.player = settled.player;
  M.reachable.stop = move?.stop ?? M.reachable.stop;
  M.reachable.keyReleasedAt = last;
  M.reachable.postKeyupDrift = Math.hypot(settled.player[0] - last[0], settled.player[2] - last[2]);
  const eye = g.player.pos.clone().copy(camera.position);
  const direction = eye.clone();
  const checked = eye.clone();
  const terrainHits = [];
  for (const u of [-0.65, -0.32, 0, 0.32, 0.65]) for (const v of [-0.55, -0.22, 0, 0.22, 0.55]) {
    direction.set(u, v, 0.5).unproject(camera).sub(eye).normalize();
    let hit = null;
    for (let distance = 0.12; distance <= 14; distance += 0.035) {
      checked.copy(eye).addScaledVector(direction, distance);
      if (checked.y > g.world.H.h(checked.x, checked.z)) continue;
      hit = { u, v, distance, world: checked.toArray() };
      break;
    }
    if (hit) terrainHits.push(hit);
  }
  const mark = eye.clone().fromArray(NORTHWEST_ROCK_POINT);
  const pointDistance = mark.distanceTo(eye);
  M.reachable.ridge = { kind: route.ridge, before, settled, firstPerson: g.cam.fp, walkSamples,
    designatedRock: { pointDistance, screen: mark.project(camera).toArray() }, terrainHits };
}

function observeBoundarySeam(g, { axis, edge }) {
  const camera = g.engine.camera;
  const player = g.player.pos.toArray();
  const world = g.player.pos.clone();
  const sample = world.clone();
  const projected = [];
  for (let offset = -20; offset <= 20; offset += 0.78125) {
    const x = axis === 0 ? edge : player[0] + offset;
    const z = axis === 1 ? edge : player[2] + offset;
    const y = g.world.H.h(x, z);
    world.set(x, y, z);
    const screen = sample.copy(world).project(camera).toArray();
    if (screen.some(value => Math.abs(value) >= 1)) continue;
    // Stop slightly short of the seam so the endpoint itself doesn't set clearance to zero.
    let minimumSurfaceClearance = Infinity;
    for (let i = 1; i <= 39; i++) {
      sample.copy(camera.position).lerp(world, i / 40);
      minimumSurfaceClearance = Math.min(minimumSurfaceClearance, sample.y - g.world.H.h(sample.x, sample.z));
    }
    if (minimumSurfaceClearance <= 0) continue;
    projected.push({ world: world.toArray(), screen, minimumSurfaceClearance });
  }
  if (projected.length < 2) throw Error('Terrain seam is not exposed to the ordinary camera: ' + projected.length);
  return { axis: axis === 0 ? 'x' : 'z', edge, playerDistance: Math.abs(player[axis === 0 ? 0 : 2] - edge),
    surfaceY: g.world.H.h(player[0], player[2]), projected };
}

function observeRimWillow(g, { toward, willow }) {
  const camera = g.engine.camera;
  const part = g.player.pos.clone();
  const matrix = camera.matrixWorld.clone();
  const draw = g.world.flora.field.cells.flatMap(cell => {
    if (cell.near.name !== 'willow1') return [];
    const mesh = cell.far?.visible ? cell.far : cell.near;
    for (let index = 0; index < mesh.count; index++) {
      mesh.getMatrixAt(index, matrix);
      part.setFromMatrixPosition(matrix);
      if (Math.hypot(part.x - toward[0], part.z - toward[1]) < 0.02) return [{ mesh, index, far: mesh === cell.far }];
    }
    return [];
  });
  if (draw.length !== 1 || !draw[0].mesh.visible || draw[0].far !== (willow === 'far')) {
    throw Error('Wrong willow or draw-detail level: ' + willow);
  }
  const { mesh, index } = draw[0];
  mesh.getMatrixAt(index, matrix);
  const points = [[0, 1.75, 0], [0.3, 4.4, 0]].map(local => {
    const world = part.fromArray(local).applyMatrix4(matrix).applyMatrix4(mesh.matrixWorld).clone();
    const screen = part.copy(world).project(camera).toArray();
    const clearance = Array.from({ length: 40 }, (_, i) => {
      const v = part.copy(camera.position).lerp(world, (i + 1) / 41);
      return v.y - g.world.H.h(v.x, v.z);
    });
    return { world: world.toArray(), screen, minimumGroundClearance: Math.min(...clearance) };
  });
  if (points.some(point => point.screen.some(v => Math.abs(v) >= 1) || point.minimumGroundClearance <= 0)) {
    throw Error('Willow is outside the native lens or below the terrain horizon: ' + JSON.stringify(points));
  }
  return { model: mesh.name, instance: index, lod: willow, vertices: mesh.geometry.getAttribute('position').count,
    trunk: points[0], crown: points[1] };
}

function restartNativeCamps(g) {
  // Use the shipped camp layouts and the normal wake/spawn rules. The media
  // fixture starts them at the road origin rather than after variable boot frames.
  const combat = g.foes.combat;
  const camps = [], elites = [];
  for (const camp of combat.camps) {
    if (camp.elite) elites.push({ elite: camp.elite, x: camp.x, y: camp.y, z: camp.z, respawn: camp.respawn });
    else camps.push({ id: camp.id, kind: camp.kind, level: camp.level, x: camp.x, y: camp.y, z: camp.z,
      respawn: camp.respawn, radius: camp.radius, count: camp.slots.length });
  }
  combat.setCamps(camps, elites);
  combat.campAcc = 0;
  combat.mobUid = 1;
  const seed = 1007;
  let state = seed;
  combat.env.rng = () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
  return seed;
}

async function witnessFieldEncounter(M, g, { camp, boulder }, seed) {
  const camera = g.engine.camera;
  const screen = g.player.pos.clone();
  const start = window.__media.frame;
  let encounter;
  const found = () => {
    for (const enemy of g.foes.combat.enemies) {
      if (enemy.group !== camp || enemy.kind !== 'mossling' || enemy.hidden || enemy.state === 'dead') continue;
      const player = g.player.pos;
      const range = Math.hypot(enemy.x - player.x, enemy.y - player.y, enemy.z - player.z);
      if (range < 2 || range > 6) continue;
      screen.set(enemy.x, enemy.y + enemy.height * 0.7, enemy.z).project(camera);
      if (Math.abs(screen.x) > 0.69 || Math.abs(screen.y) > 0.65 || Math.abs(screen.z) > 1) continue;
      encounter = { camp, kind: enemy.kind, name: enemy.name, state: enemy.state, tier: enemy.tier,
        position: [enemy.x, enemy.y, enemy.z], yaw: enemy.yaw, range, imageCentre: screen.toArray() };
      return true;
    }
    return false;
  };
  if (!await M.freezeWhen(found, 210) || !g.player.alive) {
    throw Error('The natural meadow camp did not produce a visible live encounter');
  }
  const [x, z] = boulder;
  const position = [x, g.world.H.h(x, z) + 1.2, z];
  M.reachable.encounter = { ...encounter, seed, waitTicks: window.__media.frame - start, player: g.player.pos.toArray(),
    boulder: { position, projectedCentre: screen.set(...position).project(camera).toArray() } };
}

async function kingsHallTorchRoute(M, A, route) {
  A.story({ chapter: 'main_great_barrow', level: 16, step: 3,
    fires: ['hollow_shrine', 'meadow_ford', 'barrow_step1', 'barrow_step2', 'barrow_step3', 'barrow_road1', 'barrow_road2'] });
  A.clear();
  const g = A.g;
  if (!g.trials.saved.beaten.includes('sleeperking')) g.trials.saved.beaten.push('sleeperking');
  const start = [-176, 115.8], gateway = [-172.5, 116.7];
  A.place(...start, Math.atan2(gateway[0] - start[0], gateway[1] - start[1]), 'under');
  await M.frames(18);
  const first = await walkReachable(M, g, route, gateway);
  await aimReachable(M, g, [-171.5, 116.3]);
  const prompt = () => ({ id: g.interact.current?.id, label: g.interact.current?.shown?.label });
  const press = async () => {
    reachKeys('keydown', 'KeyE');
    await M.frames(1);
    reachKeys('keyup', 'KeyE');
  };
  const lightPrompt = prompt();
  if (lightPrompt.id !== 'fire:barrow_gate' || g.world.fires.isLit('barrow_gate')) {
    throw Error('The dark gate lantern is not the current interaction: ' + JSON.stringify(lightPrompt));
  }
  await press();
  if (!await M.until(() => g.world.fires.isLit('barrow_gate'), 240)) throw Error('Actual E failed to light the gate');
  await M.frames(30);
  const flamePrompt = prompt();
  if (flamePrompt.id !== 'fire:barrow_gate' || flamePrompt.label !== 'Take the flame') {
    throw Error('The lantern did not offer its actual flame: ' + JSON.stringify(flamePrompt));
  }
  await press();
  if (!await M.until(() => g.player.onFire, 240)) throw Error('Actual E failed to take the flame');
  const carriedAtStart = g.player.flame;
  const legs = [first];
  for (const stop of [[-161, 118], [-144, 120]]) {
    await aimReachable(M, g, stop);
    legs.push(await walkReachable(M, g, route, stop));
  }
  const look = [-168, 120];
  const aim = await aimReachable(M, g, look, false, -0.02);
  if (route.reverse) {
    const { x, z } = g.player.pos;
    const dx = x - look[0], dz = z - look[1], distance = Math.hypot(dx, dz);
    legs.push(await walkReachable(M, g, route, [x + 4*dx/distance,z + 4*dz/distance], 'KeyS'));
  }
  const final = g.player.pos.toArray();
  const last = legs.at(-1).controls;
  if (!g.player.grounded || g.world.caves.zoneAt(final[0], final[2]) !== 'barrowroads' || g.cam.inCine ||
      !g.world.fires.isLit('barrow_gate')) throw Error('Chase camera or ground changed during the lantern walk');
  M.reachable = { route: route.id, target: route.target, ...last, start: first.controls.start, player: final, grounded: g.player.grounded,
    legs, ...aim, torch: { lightPrompt, flamePrompt, carriedAtStart, carriedAtStop: g.player.flame },
    camera: { cave: g.world.under, shadows: g.engine.shadowsOn } };
}

const MEDIA_REACHABLE = REACHABLE_ROUTES.map(route => ({
  ...route, title: route.id, views: ['p', 'd'], single: 'Linked desktop and portrait control views', hud: route.hud ?? Boolean(route.camp),
  async setup(M, A) { await (route.routeSetup ?? reachableRoute)(M, A, route); },
}));
