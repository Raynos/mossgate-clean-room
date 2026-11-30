// Side quests from folk out in the hills (Meal Tom, Pip, Sedge, Flint, Hobb)
// and under them (Elder Rootwhistle, Glim, Burdock, Nettle, Morel).
// Root-folk speak a little sideways.
import type { QuestEntry } from './define';
import { reward } from './xp';

// ---------------------------------------------------------------- out in the hills
const HILLS: QuestEntry[] = [
  {
    id: 'side_miller_burrs',
    name: 'Burrs in the Flour',
    giver: 'miller',
    kind: 'side',
    minLevel: 2,
    blurb: 'Burrbacks roll through Meal Tom’s mill yard and leave burrs in the flour sacks.',
    steps: [
      {
        text: 'Gather sticky burrs from the burrbacks',
        where: 'mill_pond',
        objectives: [{ type: 'collect', item: 'burr', count: 5, consume: true }],
      },
    ],
    rewards: reward(2),
    talk: {
      accept: [
        'Burrbacks! Roll right through my yard, they do, and leave burrs in every sack. Prickly loaves all week.',
        'Fetch me five burrs off them, would you? I’ll nail them over the door. Burrbacks hate seeing their own burrs.',
      ],
      progress: ['Still finding burrs in my bread. And my beard. And, this morning, my ear.'],
      turnin: ['Five burrs! Up over the door they go. Let’s see them roll through now. Soft bread for everyone.'],
    },
  },
  {
    id: 'side_miller_weir',
    name: 'Over the Weir, Faster',
    giver: 'miller',
    kind: 'side',
    minLevel: 4,
    requires: ['course_millrace'],
    blurb: 'Meal Tom reckons nobody can ride a barrel down the Millrace fast enough for silver.',
    steps: [
      {
        text: 'Ride the Millrace fast enough for silver',
        where: 'mill_pond',
        objectives: [{ type: 'course', course: 'millrace', medal: 2 }],
      },
    ],
    rewards: { ...reward(4, 'big'), items: [{ item: 'honey_cake', count: 2 }] },
    talk: {
      accept: [
        'Nobody’s beaten my time down the Millrace. Not since my knees went. And my knees went in the barrel.',
        'Silver time, that’s what I want to see. Lean into the weir. Scream if you like. I always did.',
      ],
      progress: ['Faster at the weir! Barrels like confidence.'],
      turnin: ['Whoo! Never seen a barrel go so fast. Here, cakes. You’ve earned them, and probably bruised something.'],
    },
  },
  {
    id: 'side_pip_silver',
    name: 'Silver on the Green',
    giver: 'pip',
    kind: 'side',
    minLevel: 4,
    requires: ['course_archery'],
    blurb: 'Pip Fletcher thinks you might have a silver score on the Archery Green in you.',
    steps: [
      {
        text: 'Score silver on the Archery Green',
        where: 'archery_green',
        objectives: [{ type: 'course', course: 'archery', medal: 2 }],
      },
    ],
    rewards: { ...reward(4, 'big'), items: [{ item: 'thistle_seed', count: 2 }] },
    talk: {
      accept: [
        'You’ve got a good eye! Not a great eye. Yet. Silver’s five hundred and fifty points. Go on!',
        'Tip: the hay wheels are worth double if you hit them rolling. They’re always rolling. That’s the point of them.',
      ],
      progress: ['Breathe out, then loose. Or breathe in. I forget which. One of those!'],
      turnin: ['Silver! I knew it! I’m putting your name on the board. In chalk. Very neat chalk.'],
    },
  },
  {
    id: 'side_sedge_reeds',
    name: 'Reeds for the Ferry',
    giver: 'sedge',
    kind: 'side',
    minLevel: 7,
    blurb: 'Sedge’s ferry leaks. Reed bundles from the bogtoads’ beds will plug it.',
    steps: [
      {
        text: 'Gather reed bundles for Sedge’s ferry',
        where: 'stepping_stones',
        objectives: [{ type: 'collect', item: 'reed_bundle', count: 6, consume: true }],
      },
    ],
    rewards: reward(7),
    talk: {
      accept: [
        'Ferry leaks. Not a lot. Just enough to make it a bath with ambitions.',
        'Six reed bundles. The toads sleep on them. Ask nicely. Then don’t.',
      ],
      progress: ['Still leaking. I’ve started calling it a boat-ish.'],
      turnin: ['Plugged. Dry feet. First time since my wedding. That was a wet wedding.'],
    },
  },
  {
    id: 'side_sedge_stones',
    name: 'Don’t Stand Still',
    giver: 'sedge',
    kind: 'side',
    minLevel: 8,
    requires: ['course_stones'],
    blurb: 'Sedge bets you can’t cross the Stepping Stones for a bronze time without getting your knees wet.',
    steps: [
      {
        text: 'Cross the Stepping Stones for bronze',
        where: 'stepping_stones',
        objectives: [{ type: 'course', course: 'stones', medal: 1 }],
      },
    ],
    rewards: reward(8, 'big'),
    talk: {
      accept: ['Stones sink if you stop. So don’t stop. That’s the whole secret. Took me forty years.'],
      progress: ['Wet knees? Thought so.'],
      turnin: ['Dry knees. Hm. Sedge is impressed. Sedge doesn’t say that. Sedge just said it.'],
    },
  },
  {
    id: 'side_flint_pelters',
    name: 'Stones Thrown',
    giver: 'flint',
    kind: 'side',
    minLevel: 11,
    blurb: 'Pebble pelters keep throwing Flint’s own quarry stones at him.',
    steps: [
      {
        text: 'Stop the pelters and take their sling cords',
        where: 'quarry_floor',
        objectives: [
          { type: 'kill', enemy: 'pelter', count: 8, zone: 'quarry' },
          { type: 'collect', item: 'sling_cord', count: 4, consume: true },
        ],
      },
    ],
    rewards: reward(11),
    talk: {
      accept: [
        'I cut a stone, I turn round, a pelter throws it at me. Forty years cutting stone and I’ve never kept one.',
        'Take their slings off ’em. Four cords. They can throw with their hands like everybody else.',
      ],
      progress: ['Duck. No, the other way. Better.'],
      turnin: ['Four cords. I’ll make a washing line. Hang it right where they can see it. Petty? Very.'],
    },
  },
  {
    id: 'side_flint_rim',
    name: 'Light the Rim',
    giver: 'flint',
    kind: 'side',
    minLevel: 11,
    requires: ['main_wheel_dark'],
    blurb: 'Light the brazier on the quarry rim so the old lift crew can see the edge.',
    steps: [
      {
        text: 'Light the Rim Brazier',
        objectives: [{ type: 'light', fires: ['quarry_rim'] }],
      },
    ],
    rewards: reward(11, 'small'),
    talk: {
      accept: ['There’s a brazier up on the rim. Lit it every night for thirty years. Knees won’t do the ladder now.'],
      progress: ['Ladder’s on the north face. Sixty rungs. I counted every one, every night.'],
      turnin: ['There she is. Like an old friend waving from the top. Thank you, lamplighter.'],
    },
  },
  {
    id: 'side_flint_geode',
    name: 'The Geode Cobble',
    giver: 'flint',
    kind: 'side',
    minLevel: 12,
    requires: ['side_flint_pelters'],
    blurb: 'A cobble with a belly full of crystal wanders the quarry floor. Flint has always wanted to see inside one.',
    steps: [
      {
        text: 'Hunt the Geode Cobble',
        where: 'quarry_floor',
        objectives: [{ type: 'kill', enemy: 'cobble', rare: true, count: 1 }],
      },
    ],
    rewards: reward(12, 'big'),
    talk: {
      accept: ['There’s a cobble with crystals inside, all purple and twinkly. Seen it once, through a crack.', 'Crack it open for me?'],
      progress: ['It sparkles when it walks. Like it’s showing off.'],
      turnin: ['Look at that. All that pretty, inside a lump. My wife used to say the same about me.'],
    },
  },
  {
    id: 'side_hobb_lookouts',
    name: 'Hobb’s Lookouts',
    giver: 'hobb',
    kind: 'side',
    minLevel: 13,
    blurb: 'Hobb of the Crag knows the three best views in the hills, and wants you to sit at every one.',
    steps: [
      {
        text: 'Visit Hobb’s three lookouts',
        where: 'hobs_crag',
        objectives: [
          { type: 'reach', poi: 'hobs_crag', text: 'The bench on Hob’s Crag' },
          { type: 'reach', poi: 'drift_start', text: 'The Thistledown Leap' },
          { type: 'reach', poi: 'gate_north', text: 'The North Gate arch' },
        ],
      },
    ],
    rewards: { ...reward(13), items: [{ item: 'thistle_seed', count: 3 }] },
    talk: {
      accept: [
        'Three seats, three sights, three sighs. Hobb has sat at all of them, every day, since before the mist.',
        'Bench on the crag. Edge of the Leap. Under the North Gate arch. Sit, look, sigh. Then come back and tell Hobb.',
      ],
      progress: ['Did you sigh? A proper sigh? Hobb will know if you didn’t.'],
      turnin: ['You have the look. The sighed look. Good. Now you know why Hobb never leaves the hills.'],
    },
  },
  {
    id: 'side_hobb_best',
    name: 'Hobb’s Best',
    giver: 'hobb',
    kind: 'side',
    minLevel: 14,
    requires: ['course_crag'],
    blurb: 'Climb Hob’s Crag fast enough for silver and Hobb will tell you a secret.',
    steps: [
      {
        text: 'Climb Hob’s Crag for silver',
        where: 'hobs_crag',
        objectives: [{ type: 'course', course: 'crag', medal: 2 }],
      },
    ],
    rewards: reward(14, 'big'),
    talk: {
      accept: ['Up the crag in eighty breaths, that is silver. Hobb does it in sixty. Hobb has very small lungs.'],
      progress: ['Holds that glow are roots. Holds that wobble are Hobb’s washing. Do not grab the washing.'],
      turnin: [
        'Silver! Now the secret: the squeeze cave goes both ways. Hobb has never told anyone. Hobb is excited.',
      ],
    },
  },
];

// ---------------------------------------------------------------- under the hills
const UNDER: QuestEntry[] = [
  {
    id: 'side_root_pale_moss',
    name: 'Pale Moss',
    giver: 'rootwhistle',
    kind: 'side',
    minLevel: 6,
    requires: ['main_way_down'],
    blurb: 'The root-folk stuff their winter beds with pale moss, and the gloomlings have it all.',
    steps: [
      {
        text: 'Gather pale moss from the gloomlings',
        where: 'root_fall',
        objectives: [
          { type: 'kill', enemy: 'gloomling', count: 8, zone: 'roothalls' },
          { type: 'collect', item: 'pale_moss', count: 5, consume: true },
        ],
      },
    ],
    rewards: reward(6),
    talk: {
      accept: [
        'Beds want moss, and moss wants gloomlings to leave it be. Gloomlings want everything. Hm-hm.',
        'Five pale tufts, sprout. Winter is long down here, and the floor is honest but hard.',
      ],
      progress: ['Gloomlings come in handfuls. Bring both hands.'],
      turnin: ['Soft. Soft as an old song. The little ones will sleep like stones tonight. Good stones. Soft stones.'],
    },
  },
  {
    id: 'side_root_lanterns',
    name: 'Lanterns in the Halls',
    giver: 'rootwhistle',
    kind: 'side',
    minLevel: 6,
    requires: ['main_way_down'],
    blurb: 'Two lanterns still sleep in the Root Halls, at the arch and by the still pool.',
    steps: [
      {
        text: 'Light the Root Arch and Still Pool lanterns',
        where: 'root_fall',
        objectives: [{ type: 'light', fires: ['root_arch', 'root_pool'], text: 'Light the arch and pool lanterns' }],
      },
    ],
    rewards: reward(6),
    talk: {
      accept: [
        'A dark hall is a hall that forgets where its doors are. Ours have forgotten two.',
        'The arch, and the still pool. Light them, and the halls will remember their manners.',
      ],
      progress: ['The pool lantern is shy. It hides behind its own reflection.'],
      turnin: ['Hear that? No, you don’t. That is the sound of nobody bumping into anything. Lovely.'],
    },
  },
  {
    id: 'side_root_pearlcap',
    name: 'The Pearlcap',
    giver: 'rootwhistle',
    kind: 'side',
    minLevel: 7,
    requires: ['side_root_pale_moss'],
    blurb: 'A gloomling with a cap like a pearl leads the others. Bring it to heel.',
    steps: [
      {
        text: 'Hunt the Pearlcap Gloomling',
        objectives: [{ type: 'kill', enemy: 'gloomling', rare: true, count: 1 }],
      },
    ],
    rewards: reward(7, 'big'),
    talk: {
      accept: ['Every handful of gloomlings has a thumb. The thumb has a pearl cap. Squash the thumb, the hand opens.'],
      progress: ['Pearl shines where there is no light. Look in the darkest bit. That is where it shines best.'],
      turnin: ['The handful is open, and the moss is ours. Sideways thanks to you, sprout, and straight ones too.'],
    },
  },
  {
    id: 'side_burdock_wax',
    name: 'Wax for the Winch',
    giver: 'burdock',
    kind: 'side',
    minLevel: 6,
    requires: ['main_way_down'],
    blurb: 'The root lift’s winch squeaks. Snuffer wax is the best grease there is, as long as you don’t say so.',
    steps: [
      {
        text: 'Bring Burdock cold wax for the winch',
        where: 'rootlift_bottom',
        objectives: [{ type: 'collect', item: 'cold_wax', count: 4, consume: true }],
      },
    ],
    rewards: { ...reward(6), items: [{ item: 'lamp_oil', count: 1 }] },
    talk: {
      accept: [
        'Squeak, she goes. Squeak up, squeak down. Squeak in my dreams.',
        'Cold wax is good grease. Snuffer wax. Don’t tell the snuffers. They’d be proud, and nobody wants that.',
      ],
      progress: ['Squeak. That was the lift. Also me.'],
      turnin: ['Hush, she goes now. Hush up, hush down. Ha! Hush. Funny word, considering. Here, oil.'],
    },
  },
  {
    id: 'side_glim_spores',
    name: 'Spores for the Lanterns',
    giver: 'glim',
    kind: 'side',
    minLevel: 8,
    requires: ['main_way_down'],
    blurb: 'Glim’s glow-lanterns need fresh glow spores, and gloomlings carry the best.',
    steps: [
      {
        text: 'Gather glow spores for Glim',
        objectives: [{ type: 'collect', item: 'glow_spore', count: 6, consume: true }],
      },
    ],
    rewards: { ...reward(8), items: [{ item: 'lamp_oil', count: 2 }] },
    talk: {
      accept: [
        'Lanterns! Lovely lanterns! Lanterns that are, regrettably, dimming. Shh. Don’t tell the customers.',
        'Six glow spores, fresh. Gloomlings and moths shed them. I’d go myself, but who’d sell the lanterns? Me.',
      ],
      progress: ['Still dimming! I’ve started selling them as “mood lighting”. It’s going well, actually.'],
      turnin: ['Bright as a Tuesday! Here: two flasks of oil, on the house. The house is me. I’m generous today.'],
    },
  },
  {
    id: 'side_glim_oil',
    name: 'Oil for the Raft Wright',
    giver: 'glim',
    turnIn: 'nettle',
    kind: 'side',
    minLevel: 9,
    requires: ['main_wheel_dark'],
    startItems: [{ item: 'glims_oil_jar', count: 1 }],
    blurb: 'Carry a jar of Glim’s best lantern oil down to Nettle at the Drowned Steps.',
    steps: [
      {
        text: 'Take the oil jar to Nettle at the Drowned Steps',
        where: 'drowned_steps',
        objectives: [{ type: 'talk', npc: 'nettle', deliver: { item: 'glims_oil_jar', count: 1 }, text: 'Deliver the oil jar' }],
      },
    ],
    rewards: reward(9, 'small'),
    talk: {
      accept: [
        'Nettle at the Drowned Steps ordered oil. Nettle never pays. Nettle always orders. Nettle is my sister.',
        'Take her this. Tell her it’s a gift. Then tell her it isn’t. Watch her face. Report back. Kidding! Mostly.',
      ],
      progress: ['Down past the sinkhole stair, then wet, then wetter. She’s at wettest.'],
      turnin: [
        'Glim sent oil? Without being asked twice? Something’s wrong with her. Tell her thanks. Don’t tell her I said it.',
      ],
    },
  },
  {
    id: 'side_nettle_lanterns',
    name: 'Lanterns on the Water',
    giver: 'nettle',
    kind: 'side',
    minLevel: 9,
    requires: ['main_wheel_dark'],
    blurb: 'The flooded halls need their lanterns lit before Nettle can race rafts through them.',
    steps: [
      {
        text: 'Light the Drowned Steps and Flooded Hall lanterns',
        where: 'drowned_steps',
        objectives: [{ type: 'light', fires: ['drowned_steps', 'drowned_hall'], text: 'Light the flooded lanterns' }],
      },
    ],
    rewards: reward(9),
    talk: {
      accept: [
        'Can’t race rafts in the dark. Well, you can. Once. Then you’re a raft-shaped dent in a wall.',
        'Two lanterns on the water. Light them and I’ll stop being prickly. For an hour.',
      ],
      progress: ['Still dark. Still prickly.'],
      turnin: ['Look at that. Light on the water like spilt honey. Fine. That’s nice. Don’t tell Glim I said nice.'],
    },
  },
  {
    id: 'side_nettle_mudlurks',
    name: 'Mudlurks Under the Rafts',
    giver: 'nettle',
    kind: 'side',
    minLevel: 9,
    blurb: 'Mudlurks flop up out of the black water and sink Nettle’s rafts.',
    steps: [
      {
        text: 'Clear the mudlurks and fish up river pearls',
        where: 'drowned_steps',
        objectives: [
          { type: 'kill', enemy: 'mudlurk', count: 8, zone: 'drowned' },
          { type: 'collect', item: 'river_pearl', count: 3, consume: true },
        ],
      },
    ],
    rewards: reward(9),
    talk: {
      accept: [
        'Mudlurks. They belly-flop on my rafts for fun. Sank six this week. I counted. With feelings.',
        'Eight of them gone, and three pearls from their bellies. I polish raft pegs with pearls. Don’t judge.',
      ],
      progress: ['Splash. That was another raft. I’m not crying, it’s the damp.'],
      turnin: ['Not a single flop all morning. I built two rafts and nobody sat on them but me. Thank you. Really.'],
    },
  },
  {
    id: 'side_nettle_silt',
    name: 'Old Silt',
    giver: 'nettle',
    kind: 'side',
    minLevel: 10,
    requires: ['side_nettle_mudlurks'],
    blurb: 'Old Silt, the biggest mudlurk of all, lies at the bottom of the flooded halls like a sunken boulder.',
    steps: [
      {
        text: 'Hunt Old Silt in the Drowned Places',
        objectives: [{ type: 'kill', enemy: 'mudlurk', rare: true, count: 1 }],
      },
    ],
    rewards: reward(10, 'big'),
    talk: {
      accept: ['Old Silt. Biggest lurk. When he flops, the whole hall gets a wave. My rafts surf. Badly.'],
      progress: ['He looks like a rock. Poke rocks.'],
      turnin: ['No more waves. Flat water, all the way. I could kiss you. I won’t. Raft wrights don’t.'],
    },
  },
  {
    id: 'side_morel_moths',
    name: 'Moth Dust',
    giver: 'morel',
    kind: 'side',
    minLevel: 12,
    requires: ['main_glowworm_sky'],
    blurb: 'Glowmoths have been eating the glowworms’ light. Morel would like it back, in dust form.',
    steps: [
      {
        text: 'Gather moth dust from the glowmoths',
        where: 'glowworm_sky',
        objectives: [
          { type: 'kill', enemy: 'glowmoth', count: 8, zone: 'glowworm' },
          { type: 'collect', item: 'moth_dust', count: 5, consume: true },
        ],
      },
    ],
    rewards: reward(12),
    talk: {
      accept: [
        'Moths eat light. Not much. A nibble here. But nibbles add up to dim. My herd gets dim. I get sad.',
        'Moth dust is just eaten light, shaken loose. Bring five pinches. I’ll sprinkle it back on the roof.',
      ],
      progress: ['Shh. You’ll scare the herd. Moths are less scared. Go scare them.'],
      turnin: ['Sprinkle, sprinkle. There. The roof glows a bit brighter. Can you see? I can see. I’m happy.'],
    },
  },
  {
    id: 'side_morel_moonmother',
    name: 'Moonmother',
    giver: 'morel',
    kind: 'side',
    minLevel: 15,
    requires: ['side_morel_moths'],
    blurb: 'Moonmother, the great moth of the deep, drinks the glow from a whole cave in one night.',
    steps: [
      {
        text: 'Find Moonmother in the Glowworm Caves',
        where: 'updraft_hall',
        objectives: [{ type: 'kill', elite: 'moonmother', count: 1 }],
      },
    ],
    rewards: reward(15, 'big'),
    talk: {
      accept: [
        'There is a moth as big as a hay cart. Moonmother. When she comes the whole cave goes dark at once.',
        'She rides the warm air in the Updraft Hall. Be careful. Be brave. Be careful again.',
      ],
      progress: ['When the light goes out all at once, that’s her. Duck.'],
      turnin: ['The herd is shining without fear. Do you know, I think they’re showing off for you.'],
    },
  },
  {
    id: 'side_morel_warm_air',
    name: 'Ride the Warm',
    giver: 'morel',
    kind: 'side',
    minLevel: 13,
    requires: ['course_updraft'],
    blurb: 'Morel wants to see you ride the Updraft Hall fast enough for silver.',
    steps: [
      {
        text: 'Ride the Updraft Hall for silver',
        where: 'updraft_hall',
        objectives: [{ type: 'course', course: 'updraft', medal: 2 }],
      },
    ],
    rewards: reward(13, 'big'),
    talk: {
      accept: ['The herd likes watching people ride the warm air. Fast is more fun to watch. Silver fast.'],
      progress: ['Lean into the warm. It wants to carry you. Let it.'],
      turnin: ['They swirled when you went past! They don’t swirl for anybody. Well. They swirled for you twice now.'],
    },
  },
  {
    id: 'side_burdock_tollkeeper',
    name: 'The Tollkeeper',
    giver: 'burdock',
    kind: 'side',
    minLevel: 16,
    requires: ['main_great_barrow'],
    blurb: 'A road bogle called the Tollkeeper charges root-folk a button to walk the Barrow Roads.',
    steps: [
      {
        text: 'Hunt the Tollkeeper on the Barrow Roads',
        where: 'barrow_crossroads',
        objectives: [{ type: 'kill', enemy: 'roadbogle', rare: true, count: 1 }],
      },
    ],
    rewards: reward(16, 'big'),
    talk: {
      accept: [
        'A button to walk a road. A button! Roads are for walking, buttons are for holding up trousers.',
        'The Tollkeeper. Old sheet, old grudge. Sits at the crossroads with a tin. Kick the tin. Then him.',
      ],
      progress: ['My trousers are held up with string now. String! Because of him.'],
      turnin: ['Button’s back. Trousers up. Dignity restored. Root-folk walk free. Ride the lift free, too. Always.'],
    },
  },
];

export const SIDE_WILD: QuestEntry[] = [...HILLS, ...UNDER];
