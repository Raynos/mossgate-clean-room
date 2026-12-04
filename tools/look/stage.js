// Staged cameras for judging the look. Evaluated in the page after tools/media/adapter.js by tools/look/shot.sh.
// window.__CAM names the camera; window.__TIER = 'low' sets the phone tier; window.__HUD = 1 keeps the HUD.
// A camera is either a fixed lens over a spot (over) or the game's own boom behind the hero (boom).
(() => {
  const A = window.MEDIA_ADAPTER, g = window.__mg, cam = window.__CAM;
  g.engine.governor = () => {};
  const sky = g.world.sky;
  const over = (tx, tz, b, d, h, up) => {
    const cx = tx + Math.sin(b) * d, cz = tz + Math.cos(b) * d;
    const ty = A.ground(tx, tz) + up;
    const cy = Math.max(A.ground(cx, cz), ty - 3) + h;
    return { pos: [cx, cy, cz], at: [tx, ty, tz] };
  };
  const EARLY = { chapter: 'main_meadow_wakes', level: 3 }, LATE = { chapter: 'main_long_stair', level: 19 };
  // name: [story, hour, hold, hero place [x, z, yaw, layer?]]
  const CAMS = {
    // the Hollow yard from above the pond: seven fires lit, the west third in hill shade
    yard: [EARLY, 7.5, () => over(0, 4, 2.9, 33, 10, 1.5), [8, 16, 3.6]],
    // the meadow road from eye height: the stile's fire near, the pennants on the crest, sleeping land past it
    meadow: [EARLY, 9.5, () => over(49, 97, 4.02, 29, 2.3, 2.4), [38, 108, 0.4]],
    // Lantern Market, under the hills
    market: [LATE, 9, () => ({ yaw: Math.atan2(-14, -20), pitch: 0.05, zoom: 1.6 }), [-38, 32, Math.atan2(-14, -20), 'under']],
    // the Cold Hearth from the rest brazier: the last warm place, and the ring beyond it
    hearth: [{ chapter: 'main_last_ember', level: 20 }, 9, () => { const H = g.world.H, f = (x, z) => H.floorAt(x, z); return { pos: [122.5, f(130, 29) + 2.3, 31.5], at: [131, f(130, 29) + 1.1, 28.6] }; }, [129.2, 31.2, Math.atan2(-30, 2), 'under']],
    // the same place a chapter earlier, its brazier cold: slate and nothing warm but the hero
    hearthcold: [{ ...LATE, fires: 'surface' }, 9, () => { const H = g.world.H, f = (x, z) => H.floorAt(x, z); return { pos: [122.5, f(130, 29) + 2.3, 31.5], at: [131, f(130, 29) + 1.1, 28.6] }; }, [129.2, 31.2, Math.atan2(-30, 2), 'under']],
    // a fresh save in the yard at the game's own camera: everything asleep
    fresh: [{ chapter: 'main_first_light', level: 1 }, 7.5, () => ({ yaw: 2.6, pitch: -0.08, zoom: 1 }), [6, 14, 2.6]],
    // the game's camera in the woken yard, by the well
    hero: [EARLY, 8.5, () => ({ yaw: 2.2, pitch: -0.1, zoom: 1 }), [10, 19, 2.2]],
    // the hero from the front, close: the face and the hands
    face: [EARLY, 9.5, () => over(10, 19, window.__FB ?? 0.9, 2.6, 1.25, 1.0), [10, 19, window.__FY ?? 0.9]],
    // the hero whole, three-quarter
    full: [EARLY, 9.5, () => over(10, 19, (window.__FB ?? 0.9) + 0.6, 4.4, 1.5, 0.85), [10, 19, window.__FY ?? 0.9]],
    // noon in the woken meadow at the game's camera
    walk: [EARLY, 11, () => ({ yaw: 0.3, pitch: -0.12, zoom: 1 }), [40, 70, 0.3]],
    // night in the yard: lamps and the hearth carry the picture
    night: [EARLY, 23, () => over(0, 4, 2.9, 26, 7, 1.5), [8, 16, 3.6]],
  };
  const def = CAMS[cam] || [EARLY, window.__HR ?? 9.5, () => over(window.__MX ?? 0, window.__MZ ?? 0, window.__MB ?? 3.6, window.__MD ?? 40, window.__MH ?? 10, 2), [(window.__MX ?? 0) - 6, (window.__MZ ?? 0) + 8, 0.4]];
  A._view = innerWidth < innerHeight ? 'p' : 'd';
  A.story(def[0]);
  A.clear();
  const hour = window.__HR ?? def[1];
  const hold = def[2]();
  A.place(def[3][0], def[3][1], def[3][2], def[3][3] ?? null);
  if (!hold.pos) g.cam.first = false;
  sky.running = false;
  const tick = () => {
    sky.tod = hour / 24;
    A.camera(hold, false);
    if (!hold.pos) g.cam.assist = null;
    requestAnimationFrame(tick);
  };
  A.camera(hold, true);
  tick();
  if (window.__TIER === 'low') g.engine.setQuality({ name: 'low', dprCap: 1.25, msaa: 0, shadowSize: 1024, shadowRange: 46, bloomLevels: 3, grassDensity: 0.45, drawDistance: 0.7 });
  if (!window.__HUD) {
    A.trailer.hud(false);
    const ui = document.getElementById('ui'); if (ui) ui.style.visibility = 'hidden';
    setInterval(() => { A.hideClutter(); A.trailer.hud(false); }, 200);
  }
  window.__staged = true;
  return 'staged ' + cam;
})();
