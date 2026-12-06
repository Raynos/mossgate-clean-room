// The clip list for docs/media/clips: frame-stepped gameplay, each 10 s or
// less. Loaded after shots.js in the same scope, so the MS helpers are here.

const MEDIA_CLIPS = [
  { id: 'clips/title', secs: 5, titleScreen: true, env: false, poster: 0.6, title: 'The title screen',
    where: 'A new visit, before the tap.',
    why: 'The first thing anyone sees (src/game/title.ts).',
    async setup(M, A) { await M.secs(1); },
    async act(M, A) { await M.secs(5); },
    what: 'The title over the sleeping Hollow at first light, "Tap to begin"; the screen holds still.' },
  { id: 'clips/staff-fight', secs: 7, hour: 10, poster: 0.45, title: 'A staff fight in the meadow',
    where: 'Dewfall Meadow (60, 70); two Goldcap Mosslings and a Silverquill (the rares, level 20, so they last the clip) set on the hero.',
    why: 'The core loop: light chains, the skill, hitstop on the big blows (src/game/player.ts).',
    async setup(M, A) { await MS.duel(M, A, 60, 70, Math.PI / 2, [['mossling', 3, 1, { level: 20, rare: true }], ['mossling', 3.5, -1, { level: 20, rare: true }], ['burrback', 5, 0, { level: 20, rare: true }]], { flame: true, wait: 0.3, act: async () => {} }); },
    async act(M, A) {
      for (let i = 0; i < 3; i++) await A.tap('attack', M, 14);
      await M.secs(0.6); await A.tap('skill', M, 4); await M.secs(1.4);
      for (let i = 0; i < 3; i++) await A.tap('attack', M, 14);
      await M.secs(2);
    },
    what: 'The hero with a lit staff in a scrum of two Goldcap Mosslings and a Silverquill: chained blows, the Burning Arc\'s ring, numbers and embers off every hit, the Silverquill rolling in at the end.' },
  { id: 'clips/greatsword', secs: 6, hour: 10, poster: 0.2, title: 'Greatsword heavies on two rams',
    where: 'Dewfall Meadow (60, 70); two level 18 Tor Rams; the heavy held and let go twice.',
    why: 'Heavies charge while held and land with hitstop and shake (src/game/player.ts).',
    async setup(M, A) { await MS.duel(M, A, 60, 70, Math.PI / 2, [['torram', 2.6, 0.6, { level: 18 }], ['torram', 3, -1, { level: 18 }]], { melee: 'greatsword', wait: 0.3, act: async () => {} }); },
    async act(M, A) {
      for (let i = 0; i < 2; i++) { A.hold('heavy', true); await M.secs(0.6); A.hold('heavy', false); await M.secs(1.6); }
      await A.tap('attack', M, 14); await M.secs(1.5);
    },
    what: 'Weak: only the first heavy lands, and a butt sends the hero back down the slope. A charged greatsword heavy lands on a Tor Ram (a 436) as both rams charge, their marks orange on the grass; a butt knocks the hero back (a 63, the red hurt edge), the second heavy cuts at air, and at the end the rams charge again from the boulder.' },
  { id: 'clips/longbow', secs: 7, hour: 10, poster: 0.5, title: 'The longbow on a gale crow',
    where: 'Beacon Ridge (-100, -130); the longbow drawn in first person, a level 18 Gale Crow coming in.',
    why: 'Ranged weapons go first person: hold to draw, let go to loose (src/game/camera.ts, fp).',
    async setup(M, A) { await MS.duel(M, A, -100, -130, 0.5, [['galecrow', 16, 0, { level: 18 }]], { ranged: 'longbow', drawn: 'ranged', pitch: 0.05, off: 0, wait: 0.2, act: async () => {} }); },
    async act(M, A) {
      for (let i = 0; i < 3; i++) { A.hold('attack', true); await M.secs(1.1); A.hold('attack', false); await M.secs(1.0); }
      await M.secs(0.7);
    },
    what: 'Weak: the crow is in frame only in the first seconds and the rest is sky. First person over the bow, three draws loosed upward.' },
  { id: 'clips/elite', secs: 8, hour: 10, poster: 0.15, title: 'The Bellwether charges',
    where: 'Dewfall Meadow (60, 70) facing east; the Bellwether (gate elite, level 16) set 10 m out and 4 m to the right of the hero, in the open beside the boulder up the slope; the hero rolls left, away from the boulder.',
    why: 'Elites telegraph their big moves on the ground and take the bar (src/game/combat/world.ts).',
    async setup(M, A) { await MS.duel(M, A, 60, 70, Math.PI / 2, [[{ elite: 'bellwether' }, 10, -4]], { zoom: 1.7, off: 0.35, wait: 0.2, act: async () => {} }); },
    async act(M, A) {
      M.camFree();
      await M.secs(1.6);
      A.stick({ x: -1, y: 0 }); await A.tap('dodge', M, 3); await M.frames(20); A.stick(null);
      for (let i = 0; i < 4; i++) await A.tap('attack', M, 14);
      await M.secs(1); await A.tap('skill', M, 4); await M.secs(2.5);
    },
    what: 'Weak: the Bellwether charges through and out of the frame and the hero chases. His charge mark on the grass, the roll, the blows and his bar at the top.' },
  { id: 'clips/boss-old-hush', secs: 8, hour: 10, poster: 0.5, title: 'Old Hush at the Cold Hearth',
    where: 'The Cold Hearth (84, 16), deep under the hills; Old Hush (final boss, level 20) set on the hero.',
    why: 'The last fight of the story (src/data/roster.ts, ELITES.oldhush).',
    async setup(M, A) { await MS.duel(M, A, 84, 16, 0.9, [[{ elite: 'oldhush' }, 9, 0]], { under: true, flame: true, zoom: 1.7, off: 0.3, wait: 0.2, bar: true, act: async () => {} }); },
    async act(M, A) {
      M.camFree();
      await M.secs(1.5);
      for (let i = 0; i < 3; i++) await A.tap('attack', M, 14);
      await A.tap('skill', M, 4); await M.secs(1.2);
      A.stick({ x: -1, y: 0 }); await A.tap('dodge', M, 3); await M.frames(20); A.stick(null);
      for (let i = 0; i < 3; i++) await A.tap('attack', M, 14);
      await M.secs(1.5);
    },
    what: 'Old Hush in the grey cold with his bar up, the hero hitting him with a lit staff, his sweep red on the floor, the hero rolling clear.' },
  { id: 'clips/thornring', secs: 9, hour: 10, poster: 0.6, title: 'The Thornring\'s first wave',
    where: 'The Thornring (-108, 150) on the Barrow Downs; the first ring started by hand.',
    why: 'A wave arena: the hedge rises and five waves come at the heart-fire (src/game/trials.ts).',
    async setup(M, A) { MS.late(A); A.place(-108, 158, Math.PI); M.cam({ yaw: Math.PI, pitch: -0.3, zoom: 1.7 }); await M.secs(0.5); },
    async act(M, A) {
      A.g.trials.startRing(); await M.secs(4.5);
      for (let i = 0; i < 6; i++) await A.tap('attack', M, 14);
      await M.secs(1.7);
    },
    what: 'The bark ("The thorns close round. Hold the flame!") and the wave count, the first wave of mosslings and burrbacks coming over the hedge line and the hero meeting them by the heart-fire.' },
  { id: 'clips/glide', secs: 9, hour: 9.5, poster: 0.5, title: 'Gliding off the ridge',
    where: 'Over Beacon Ridge below the Thistledown Leap, 22 m up, gliding toward the Hollow.',
    why: 'Thistledown is how you come down off the heights (src/game/travel.ts).',
    async setup(M, A) { MS.late(A); const [x, z] = MS.ahead(-152, -180, 0.7, 22); A.place(x, z, 0.7, A.ground(x, z) + 22); A.g.travel.holding = true; A.g.travel.startGlide(); M.camFree(); A.g.cam.face(0.7, -0.25); A.stick({ x: 0, y: 1 }); await M.frames(4); },
    async act(M, A) { await M.secs(9); },
    what: 'The hero hanging under the thistle head past a ribbon hoop, drifting down over the hazy hills.' },
  { id: 'clips/boar', secs: 7, hour: 9.5, poster: 0.5, title: 'The boar at a gallop',
    where: 'Dewfall Meadow (40, 90), on the boar, sprinting north-east.',
    why: 'The mount (src/game/travel.ts).',
    async setup(M, A) { MS.late(A); A.place(40, 90, 0.5); A.g.travel.mount(true); M.camFree(); A.g.cam.face(0.5, -0.15); await M.secs(0.5); },
    async act(M, A) { A.stick({ x: 0, y: 1 }); A.hold('sprint', true); await M.secs(4); A.stick({ x: 0.6, y: 0.8 }); await M.secs(3); },
    what: 'The boar running flat out up the meadow past the course flags, bending right toward the bog at the end.' },
  { id: 'clips/millrace', secs: 9, hour: 9.5, poster: 0.5, title: 'The Millrace',
    where: 'The Millrace course, started from its line; the count waited out before the clip.',
    why: 'A barrel ride from the mill pond down the race (src/game/courses.ts).',
    async setup(M, A) { await MS.course(M, A, 'millrace', 0.1); },
    async act(M, A) { await M.secs(9); },
    what: 'The hero in a barrel out of the mill race and down the white water past the gates, the clock running.' },
  { id: 'clips/canopy', secs: 9, hour: 9.5, poster: 0.5, title: 'The Canopy Walk',
    where: 'The Canopy Walk course in the Oldoak Thicket, started from its line; the stick held forward.',
    why: 'Rope bridges and ladders through the oak crowns (src/game/courses.ts).',
    async setup(M, A) { await MS.course(M, A, 'canopy', 0.1); },
    async act(M, A) { await M.secs(9); },
    what: 'The hero up the ladder onto a platform in the oaks and out along the rope walk, the clock running.' },
  { id: 'clips/walking-hill', secs: 9, hour: 9.5, hillU: 185, poster: 0.5, title: 'The Walking Hill',
    where: 'The east of the zone near (222, 68), 45 m from the hill spirit, which starts 185 m along its round, near (182, 48); the lens held on it.',
    why: 'A spirit as big as a hill strides the east of the zone (src/game/happenings.ts).',
    async setup(M, A) {
      MS.late(A); await M.secs(0.5); const hp = A.hap.hillPos; const [x, z] = [hp.x + 40, hp.z + 20];
      A.place(x, z, Math.atan2(hp.x - x, hp.z - z)); await M.secs(1);
      M.cam({ pos: [x + 6, A.ground(x, z) + 6, z + 4], at: [hp.x, A.ground(hp.x, hp.z) + 10, hp.z], fov: 55 }); await M.secs(0.5);
    },
    async act(M, A) { await M.secs(9); },
    what: 'The walking hill striding across the slope in front of the hero (his hood at the foot of the frame), trees on its back and its mossy stone legs stepping, a bush with hanging fronds at its feet; it walks on past and no prompt to climb on comes up in the nine seconds.' },
  { id: 'clips/morning-breaks', secs: 10, hour: 6.5, keep: true, poster: 0.6, title: 'Morning Breaks',
    where: 'The High Beacon on Beacon Ridge; the Morning Breaks scene started by hand.',
    why: 'Lighting the High Beacon breaks the morning over the whole zone (src/game/happenings.ts, startMorning()).',
    async setup(M, A) { MS.late(A); const f = A.at('beacon_ridge'); A.place(f.x + 2, f.z + 3, 0); await M.secs(0.5); },
    async act(M, A) { A._hour = null; A.hap.startMorning(); await M.secs(10); },
    what: 'The hero at the High Beacon, then the scene\'s lens on its fire with the land below lit up; the HUD is away for the scene, so no banner shows.' },
  { id: 'clips/rain-at-the-shrine', secs: 10, hour: 9.5, weather: 'rain', keep: true, poster: 0.6, crf: 30, title: 'Rain at the Shrine',
    where: 'The Moss Shrine in the Hollow in rain; the scene started by hand.',
    why: 'In rain a small wet spirit waits at the shrine; shelter it (src/game/happenings.ts, startShelter()).',
    async setup(M, A) { MS.late(A); const c = A.at('tuft'); A.place(c.x + 3, c.z + 3, -2.3); A.weather('rain'); await M.secs(1.5); },
    async act(M, A) { A.hap.startShelter(); await M.secs(10); },
    what: 'The scene\'s close lens: the hero and the small moss spirit under a broad leaf in the rain (the HUD away for the scene, so no banner), then the HUD back with the "Share your loaf" prompt.' },
  { id: 'clips/light-a-brazier', secs: 6, hour: 9.5, poster: 0.55, title: 'Lighting a brazier',
    where: 'The Hollow\'s south gate, the Gate Brazier left dark, a flame carried on the staff.',
    why: 'Carry a flame and light the land awake (ZONE-DESCRIPTION.md, "Light wakes the land").',
    async setup(M, A) { MS.late(A, { unlit: ['hollow_gate'] }); const f = A.at('hollow_gate'); A.place(f.x - 1.6, f.z - 0.6, Math.atan2(1.6, 0.6)); A.g.player.takeFlame(); M.cam({ yaw: Math.atan2(1.6, 0.6) + 0.6, pitch: -0.18, zoom: 1.1 }); await M.secs(0.5); },
    async act(M, A) { await M.secs(1.5); await A.tap('interact', M, 4); await M.secs(4.4); },
    what: 'The hero at the brazier with a lit staff, "Light the brazier" and then "Gate Brazier lit. The morning spreads."; the bowl flares.' },
  { id: 'clips/day-in-ten-seconds', secs: 10, hour: 5.5, poster: 0.3, crf: 26, title: 'A day in ten seconds',
    where: 'The lens over the Hollow from the south-east slope; the hour wound from 05:30 to 23:30 across the clip.',
    why: 'A 26-minute day turns over the zone (src/render/sky.ts).',
    async setup(M, A) { MS.late(A); await MS.over(M, A, 0, 2, 2.6, 60, 20, { up: 0, k: 0.2 }); },
    each(M, A) { A._hour = (A._hour + 18 / 24 / 600) % 1; },
    async act(M, A) { await M.secs(10); },
    what: 'The Hollow from the slope through the day, dusk and into night, the lamps coming on round the pond.' },
  { id: 'clips/fight-landscape', views: ['l'], secs: 7, hour: 10, poster: 0.5, title: 'A fight, landscape',
    where: 'Dewfall Meadow (60, 70); a Stone Warden and two Barrow Bogles set on the hero; touch HUD in landscape.',
    why: 'The landscape layout in a fight (src/ui/hud.ts).',
    async setup(M, A) { await MS.duel(M, A, 60, 70, Math.PI / 2, [['stonewarden', 4.5, 0], ['bogle', 3.5, 1.8], ['bogle', 4, -1.8]], { melee: 'billhooks', wait: 0.3, act: async () => {} }); },
    async act(M, A) { for (let i = 0; i < 8; i++) await A.tap('attack', M, 12); await A.tap('skill', M, 4); await M.secs(2.5); },
    what: 'The hero with the billhooks against a stone warden and two bogles in the landscape layout, the skill at the end.' },
];
