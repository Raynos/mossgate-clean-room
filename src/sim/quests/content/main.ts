// The main quest: "The Last Ember", thirteen chapters from level 1 to 20.
import { BEACONS } from '../../../data/roster';
import type { QuestEntry } from './define';
import { chapter, reward } from './xp';

export const MAIN: QuestEntry[] = [
  // ------------------------------------------------------------ 1
  {
    id: 'main_first_light',
    name: 'First Light',
    giver: 'wren',
    kind: 'main',
    minLevel: 1,
    blurb: 'Wren Tallow, the lamplighter, has a flame for you and three cold braziers round the yard.',
    steps: [
      {
        text: 'Take the first flame from Wren’s lantern',
        where: 'hollow_yard',
        objectives: [{ type: 'flag', flag: 'got_first_flame', text: 'Take the first flame' }],
      },
      {
        text: 'Light the three Hollow braziers',
        where: 'hollow_yard',
        objectives: [{ type: 'light', fires: ['hollow_pond', 'hollow_gate', 'hollow_shrine'], text: 'Light the pond, gate and shrine braziers' }],
        onDone: '.lit',
      },
    ],
    // the first purse buys the first hot meal at the Kettle and Wick (a honey cake, or two crumpets)
    rewards: { ...chapter(1, 1.6), acorns: 12, weapon: 'staff' },
    talk: {
      accept: [
        'There you are. Kettle’s cold, sky’s grey, and it’s been first light for about a hundred years.',
        'I’m Wren Tallow, lamplighter. Which makes you my apprentice, since nobody else turned up.',
        'Hold out your hands. Cup them. No, like you’re holding a baby bird. That’s it.',
        ['narrator', 'Wren tips her lantern. A flame no bigger than a thumbnail hops into your palms. It’s warm. It hums.'],
        'That’s the first flame. Don’t drop it, don’t sneeze on it. Now go and light the three braziers round the yard.',
      ],
      progress: ['Pond, gate and shrine. Three braziers. You can count to three, I’ve seen you do it.'],
      turnin: [
        'Look at that. Smoke in the chimneys, steam off the pond. The Hollow looks almost awake.',
        'That staff on your back is my old one. Keep it. Spin it near a flame and it’ll carry the fire for you. Mind the thatch.',
        'Every fire you light stays lit and pushes the mist back a little. That’s the whole job. It’s a big job.',
      ],
      scenes: {
        lit: ['The last brazier catches. Mist slides off the pond like a cat off a warm chair, and every chimney puffs at once.'],
      },
    },
  },

  // ------------------------------------------------------------ 2
  {
    id: 'main_meadow_wakes',
    name: 'The Meadow Wakes',
    giver: 'wren',
    turnIn: 'teasel',
    kind: 'main',
    minLevel: 1,
    requires: ['main_first_light'],
    blurb: 'Four cold braziers in Dewfall Meadow, and mosslings in the long grass. Then tea at Granny Teasel’s.',
    steps: [
      {
        text: 'Wake Dewfall Meadow',
        where: 'mill_pond',
        objectives: [
          { type: 'light', fires: ['meadow_stile', 'meadow_green', 'meadow_mill', 'meadow_ford'], text: 'Light the meadow braziers' },
          { type: 'kill', enemy: 'mossling', count: 6, zone: 'meadow', text: 'Beat back the mosslings' },
        ],
        onDone: '.awake',
      },
      {
        text: 'Tell Granny Teasel the meadow’s awake',
        objectives: [{ type: 'talk', npc: 'teasel' }],
      },
    ],
    // six mosslings and four fires are all it asks: it pays more of its span, so its hero is level 3 at the Wick Missing
    rewards: { ...chapter(1.6, 3, 0.75), weapon: 'sling', items: [{ item: 'honey_cake', count: 3 }] },
    talk: {
      accept: [
        'Past the south gate there’s Dewfall Meadow, and four braziers that haven’t seen a spark since my gran’s day.',
        'Mind the mosslings. They hide in the long grass and jump out in gangs. Mostly they want to be left alone. Mostly.',
        'When it’s done, call on Granny Teasel. She’ll want to hear it from you. She’ll also want to feed you.',
      ],
      progress: ['Still mosslings in the grass? Bop them on the cap. They sulk, but they get over it.'],
      turnin: [
        'Well! I saw the daisies go from my doorstep. Thought my eyes had finally gone. Sit. No, sit. Eat this.',
        ['narrator', 'She presses a honey cake on you, then a second one for later, then a third “for the walk”.'],
        'Take my old sling, too. I used to knock conkers off the high branches with it. Load it with a coal. It stings.',
        'And come back when Wren can spare you. I’ve a list as long as my washing line.',
      ],
      scenes: {
        awake: ['The fourth brazier roars. Daisies pop open all across the meadow, one after another, like someone lighting lamps.'],
      },
    },
  },

  // ------------------------------------------------------------ 3
  {
    id: 'main_wick_missing',
    name: 'A Wick Gone Missing',
    giver: 'teasel',
    turnIn: 'wren',
    kind: 'main',
    minLevel: 3,
    requires: ['main_meadow_wakes'],
    blurb: 'Someone is pinching flames. Follow the sooty footprints past Burrbeard and into the Oldoak Thicket.',
    steps: [
      {
        text: 'Get past Burrbeard on the thicket path',
        objectives: [{ type: 'kill', elite: 'burrbeard', count: 1 }],
        onDone: '.burrbeard',
      },
      {
        text: 'Follow the soot into the Thicket',
        objectives: [
          { type: 'light', fires: ['thicket_edge'] },
          { type: 'kill', enemy: 'snuffer', count: 5, zone: 'thicket', text: 'Chase off the snuffers' },
          { type: 'collect', item: 'snuffer_wick', count: 3, consume: true, text: 'Take back stolen wicks' },
        ],
      },
      {
        text: 'Light the Great Oak brazier',
        where: 'great_oak',
        objectives: [{ type: 'light', fires: ['thicket_oak'] }],
        onDone: '.oak',
      },
    ],
    // level 5 at the Way Down, with some over toward the Wheel in the Dark
    rewards: { ...chapter(3, 5, 0.8), weapon: 'axe' },
    talk: {
      accept: [
        'Someone’s pinching flames. Stile brazier was out this morning, with sooty little footprints all round it.',
        'Hooded things. Snuffers, Wren calls them. They creep out of the mist and pinch out anything warm.',
        'The prints go west, toward the Oldoak Thicket. Old Burrbeard’s sat on that path, though. Eldest of the mosslings.',
        'He’s not wicked, just grumpy and enormous. Shift him, follow the soot, and light whatever you find. Then tell Wren.',
      ],
      progress: ['Burrbeard still on the path? Tickle him under the beard, he hates that. Or hit him. Either.'],
      turnin: [
        'Snuffer wicks. Cold as a frog’s foot, all three. So they’re bold enough to come for our braziers now.',
        'They don’t hate fire, you know. They’re hushers. Something deep down wants it quiet, and they’re its fingers.',
        'Here, an axe. Borrowed it off the woodsman years back. He moved to the coast. Brambles fear it.',
        'And that creak under the Oak? Rest a bit, grow a bit. Then I think we’d best find out what it was.',
      ],
      scenes: {
        burrbeard: [
          'Burrbeard rolls into the ditch, harrumphs, and goes to sleep. A lump of cold wax falls out of his beard.',
          ['you', 'Cold wax. Someone’s been paying him to keep the path.'],
        ],
        oak: ['The Great Oak’s brazier blazes. Deep under your feet something creaks, like a door nobody has opened in an age.'],
      },
    },
  },

  // ------------------------------------------------------------ 4
  {
    id: 'main_way_down',
    name: 'The Way Down',
    giver: 'wren',
    kind: 'main',
    minLevel: 5,
    requires: ['main_wick_missing'],
    startItems: [{ item: 'wrens_letter', count: 1 }],
    blurb: 'Under the Great Oak’s roots there may be a whole country. Take Wren’s letter to whoever lives there.',
    steps: [
      {
        text: 'Stand among the Great Oak’s roots',
        where: 'great_oak',
        objectives: [{ type: 'flag', flag: 'fell_the_way_down', text: 'Let the roots take you down' }],
        onDone: '.fall',
      },
      {
        text: 'Light the Fallen-star Lantern',
        where: 'root_fall',
        objectives: [
          { type: 'light', fires: ['root_fall'] },
          { type: 'kill', enemy: 'gloomling', count: 4, zone: 'roothalls', text: 'Shoo the gloomlings' },
        ],
      },
      {
        text: 'Follow the lanterns to the Lantern Market',
        where: 'lantern_market',
        objectives: [{ type: 'reach', poi: 'lantern_market' }],
        onDone: '.market',
      },
      {
        text: 'Give Wren’s letter to Elder Rootwhistle',
        objectives: [{ type: 'talk', npc: 'rootwhistle', deliver: { item: 'wrens_letter', count: 1 }, text: 'Deliver Wren’s letter' }],
        onDone: '.elder',
      },
      {
        text: 'Light the Market Hearth',
        where: 'lantern_market',
        objectives: [{ type: 'light', fires: ['market_hearth'] }],
        onDone: '.hearth',
      },
      {
        text: 'Help Burdock wake the root lift',
        where: 'rootlift_bottom',
        objectives: [
          { type: 'talk', npc: 'burdock' },
          { type: 'flag', flag: 'rootlift_unlocked', text: 'Wake the root lift' },
        ],
      },
      {
        text: 'Ride the root lift up to the Hollow',
        where: 'rootlift_top',
        objectives: [{ type: 'reach', poi: 'rootlift_top', text: 'Ride the lift up' }],
      },
    ],
    // a walk down and back up, no fights asked: level 6 at the Thistle Tusk
    rewards: { ...chapter(5, 6, 0.8), items: [{ item: 'lamp_oil', count: 2 }] },
    talk: {
      accept: [
        'The roots of the Great Oak. My gran said there was a whole country under them. I said she’d been at the elderwine.',
        'If she was right, someone down there knows more about snuffers than I do.',
        'Take this letter. It says “Hello, we are friendly, please don’t eat my apprentice.” Roughly.',
      ],
      progress: ['Any sign of Gran’s country? If you’ve fallen down a hole, that’s probably it. Go on.'],
      turnin: [
        'You came up through the well-house floor! Bryony screamed. I may also have screamed.',
        'A whole town down there, with a hearth and a fiddle. Gran, I owe you an apology and a glass of elderwine.',
        'Rootwhistle says the cold started at the bottom of everything. Then that’s where we’re going. Eventually.',
      ],
      scenes: {
        fall: [
          'The roots part like curtains. You fall, and fall, into a hall lit by glowworms like a sky full of stars.',
          ['you', '…Oh.'],
        ],
        market: ['A town in a root hall: stalls hung with lanterns, root-folk in moss hats, and a smell of mushroom pie.'],
        elder: [
          ['rootwhistle', 'A letter. From up-top. Read it me, sprout; my eyes are older than the floor.'],
          ['you', '“Hello, we are friendly, please don’t eat my apprentice.”'],
          ['rootwhistle', 'Hm-hm. We eat mushroom, mostly. Apprentices only at feasts. That was a joke. Mostly.'],
          ['rootwhistle', 'Our Market Hearth went cold the same winter as your morning. Light it, and we’ll talk proper.'],
        ],
        hearth: ['The Market Hearth flares. Root-folk cheer, a fiddle strikes up, and somebody starts frying something wonderful.'],
      },
    },
  },

  // ------------------------------------------------------------ 5
  {
    id: 'main_thistle_tusk',
    name: 'Thistledown and Tusk',
    giver: 'fennick',
    kind: 'main',
    minLevel: 6,
    requires: ['main_way_down'],
    startItems: [{ item: 'boar_treat', count: 3 }],
    blurb: 'Fennick the drover will teach you two quicker ways about: up on the thistledown, and fast on a boar.',
    steps: [
      {
        text: 'Grab a thistledown head on a hilltop and glide',
        // the nearest hilltop thistledown a level 6 hero can reach, on the meadow above the Stile
        where: 'thistle_hill',
        objectives: [{ type: 'flag', flag: 'first_glide', text: 'Take your first glide' }],
        onDone: '.glide',
      },
      {
        text: 'Now for fast. See Bryony at the stable',
        where: 'stable',
        objectives: [{ type: 'talk', npc: 'bryony' }],
        onDone: '.bryony',
      },
      {
        text: 'Chase the thornhounds off the wild herd',
        objectives: [{ type: 'kill', enemy: 'thornhound', count: 6 }],
      },
      {
        text: 'Win the wild boar over',
        where: 'boar_paddock',
        objectives: [{ type: 'flag', flag: 'boar_tamed', text: 'Make friends with the boar' }],
        onDone: '.boar',
      },
    ],
    // six hounds and a boar won over: level 8 at the Wheel in the Dark
    rewards: { ...chapter(6, 8, 0.82), weapon: 'longbow' },
    talk: {
      accept: [
        'Wren says you’re going far. Far’s a long way on foot.',
        'Two ways to go quicker. Up, and fast.',
        'Up first. Thistledown grows on the hilltops. Big as a brolly. Grab one, jump, don’t let go.',
        'Here. Boar treats. For the fast part. Don’t eat them.',
      ],
      progress: ['Not done? Hm.', 'Wind’s good today. So’s the boar weather.'],
      turnin: [
        'Saw you come over the wall on that boar. Hedge’ll grow back.',
        'Longbow. Thistle wood. My father’s. Tall as you are, so you’ll grow into it.',
        'Bog’s next. Rest first.',
      ],
      scenes: {
        glide: [
          'You jump. The seed head fills with wind and the whole meadow swings away beneath your boots.',
          ['you', 'I’m flying! I’m… mostly falling. But slowly!'],
        ],
        bryony: [
          ['bryony', 'Fennick sent you? Good. There’s a wild boar by the Boar Run who’s been eyeing my turnips.'],
          ['bryony', 'Boars don’t do “tame”. They do “friends”. Treats in one hand, and stand your ground when he charges.'],
          ['bryony', 'Thornhounds have been worrying the wild ones, mind. Chase them off first, or he’ll be too twitchy to trust you.'],
        ],
        boar: ['The boar skids to a stop, sniffs your hand, and leans his whole hairy weight against your leg. That’s a yes.'],
      },
    },
  },

  // ------------------------------------------------------------ 6
  {
    id: 'main_wheel_dark',
    name: 'The Wheel in the Dark',
    giver: 'fennick',
    kind: 'main',
    minLevel: 8,
    requires: ['main_thistle_tusk'],
    blurb: 'Snuffers go down the sinkhole in Sedgemere Bog every dusk. Something under there is turning in the dark.',
    // the wheel shows only to a flame, and no fire burns down there yet
    startItems: [{ item: 'lamp_oil', count: 1 }],
    steps: [
      {
        text: 'Get past Mother Brindle on the bog road',
        objectives: [{ type: 'kill', elite: 'brindle', count: 1 }],
      },
      {
        text: 'Find Sedge the ferryman',
        objectives: [{ type: 'talk', npc: 'sedge' }],
        onDone: '.sedge',
      },
      {
        text: 'Light the Causeway and Sinkhole braziers',
        where: 'sinkhole',
        objectives: [
          { type: 'light', fires: ['bog_causeway', 'bog_mill'], text: 'Light the causeway and sinkhole' },
          { type: 'kill', enemy: 'wisp', count: 4, zone: 'bog', text: 'Shoo the marsh wisps' },
        ],
      },
      {
        text: 'Go down the sinkhole into the Drowned Places',
        where: 'sunken_mill',
        objectives: [
          { type: 'reach', poi: 'sunken_mill', text: 'Find the Sunken Mill' },
          { type: 'flag', flag: 'wheel_seen', text: 'See what turns in the dark' },
        ],
        onDone: '.wheel',
      },
      {
        text: 'Clear the Sunken Mill and face Grindle',
        where: 'sunken_mill',
        objectives: [{ type: 'dungeon', dungeon: 'mill' }],
        onDone: '.grindle',
      },
      {
        text: 'Light the Sedge Tor beacon',
        where: 'sedge_tor',
        objectives: [{ type: 'light', fires: ['beacon_bog'] }],
        onDone: '.beacon',
      },
    ],
    // shares above the usual half: chapters whose fights are dungeons and climbs the quest
    // does not count as objectives (xp-chain.test.ts proves the gates with 0.03 to spare)
    // level 10 at the Glowworm Sky
    rewards: { ...chapter(8, 10, 0.85), items: [{ item: 'blackberry_tart', count: 2 }] },
    talk: {
      accept: [
        'Sedgemere Bog. Lights out there at night. Not ours.',
        'Sedge the ferryman’s seen snuffers going down the sinkhole. Where the old mill was. Mill sank. Years back.',
        'Mother Brindle’s on the bog road. Big thornhound. Mean. Go round her, or through her.',
        'Take this oil. Dark down there. Your flame’ll want it.',
      ],
      progress: ['Bog’s wet. Keep going.'],
      turnin: [
        'Saw the Tor go up from the yard. Whole Hollow came out to look.',
        'One beacon. Wren says there’s four. She’s crying a bit. Don’t mention it.',
        'Rootwhistle sent a mushroom up the lift. With a note on. Says you’re wanted underneath.',
      ],
      scenes: {
        sedge: [
          ['sedge', 'Ferry’s a penny. Or a story. You look like a story. Get in.'],
          ['sedge', 'Snuffers go down the sinkhole every dusk, lights in their pockets. Pinched ones. Light the causeway so I can see ’em.'],
        ],
        wheel: ['Your flame finds it: the mill wheel, huge and black and dripping, still turning in the dark water, slow as breathing.'],
        grindle: ['Grindle flops into the millpool, burps up a heap of stolen flames, and sinks with great dignity.'],
        beacon: ['The first beacon roars up. Across the whole bog the mist shrinks back, and the reeds turn gold.'],
      },
    },
  },

  // ------------------------------------------------------------ 7
  {
    id: 'main_glowworm_sky',
    name: 'Glowworm Sky',
    giver: 'rootwhistle',
    turnIn: 'morel',
    kind: 'main',
    minLevel: 10,
    requires: ['main_wheel_dark'],
    blurb: 'The glowworm caves have gone dim. Find Morel, who herds them, and show them something brighter than a hush.',
    // the Glowworm Sky is a long cold walk from any lit fire: a flame to raise there
    startItems: [{ item: 'lamp_oil', count: 1 }],
    steps: [
      {
        text: 'Find Morel in the Glowworm Caves',
        objectives: [{ type: 'talk', npc: 'morel' }],
        onDone: '.morel',
      },
      {
        text: 'Raise your flame under the Glowworm Sky',
        where: 'glowworm_sky',
        objectives: [{ type: 'flag', flag: 'glowworm_sky_seen', text: 'Raise your flame high' }],
        onDone: '.sky',
      },
      {
        text: 'Light the glowworm lanterns',
        where: 'root_swings',
        objectives: [
          { type: 'light', fires: ['glow_swings', 'glow_sky', 'glow_updraft'], text: 'Light the cave lanterns' },
          { type: 'kill', enemy: 'glowmoth', count: 5, text: 'Shoo the dazzled glowmoths' },
        ],
      },
    ],
    // the Glowworm Sky is crossed, not cleared: level 12 at the Unfinished Giant
    rewards: chapter(10, 12, 0.88),
    talk: {
      accept: [
        'The beacon! We felt it down here, warm through the floor, like a cat sat on the ceiling.',
        'Now hear me sideways: the glowworm caves have gone dim. When glowworms dim, the deep is listening.',
        'Find Morel, who herds them. She is shy and also not. Raise your flame where she says. Then we’ll know.',
        'Take this oil, sprout. No fire burns that deep. Not yet.',
      ],
      progress: ['Morel is hard to find on purpose. Look where the dark looks back.'],
      turnin: [
        'Look at them. All awake. They’ve not swirled like that since I was a sprout.',
        'They told me something while they swirled. The hush comes from the very bottom. From a hearth gone cold.',
        'Flint up at the quarry knows the way to the Giant’s head. Second beacon’s there. Go up-top. We’ll keep a light on.',
      ],
      scenes: {
        morel: [
          ['morel', 'Shh. Shh. They’re sleeping. Well. Sulking. Something down below keeps telling them to hush.'],
          ['morel', 'Hold your flame up, high as you can, under the big roof. Show them something brighter than a hush.'],
        ],
        sky: ['You lift your flame. The glowworms peel off the roof in one great swirling cloud, round and round, like snow falling up.'],
      },
    },
  },

  // ------------------------------------------------------------ 8
  {
    id: 'main_unfinished_giant',
    name: 'The Unfinished Giant',
    giver: 'flint',
    kind: 'main',
    minLevel: 12,
    requires: ['main_glowworm_sky'],
    blurb: 'A stone giant, half carved out of the quarry cliff and never finished. The second beacon is on his head.',
    steps: [
      {
        text: 'Light the Quarry Road and Floor braziers',
        where: 'quarry_floor',
        objectives: [
          { type: 'light', fires: ['quarry_road', 'quarry_floor'], text: 'Light the road and floor' },
          { type: 'kill', enemy: 'cobble', count: 6, text: 'Knock over some cobbles' },
        ],
      },
      {
        text: 'Shift Rubblejack off the Giant’s boots',
        where: 'giant_boots',
        objectives: [{ type: 'kill', elite: 'rubblejack', count: 1 }],
        onDone: '.rubble',
      },
      {
        text: 'Light the brazier at the Giant’s Boots',
        where: 'giant_boots',
        objectives: [{ type: 'light', fires: ['quarry_boots'] }],
      },
      {
        text: 'Climb the Unfinished Giant, boots to crown',
        where: 'giant_boots',
        objectives: [{ type: 'dungeon', dungeon: 'giant' }],
        onDone: '.foreman',
      },
      {
        text: 'Light the Giant’s Head beacon',
        where: 'giant_crown',
        objectives: [{ type: 'light', fires: ['beacon_quarry'] }],
        onDone: '.beacon',
      },
    ],
    // the Giant is a climb more than a fight: a larger share
    // level 14 at the Great Barrow
    rewards: { ...chapter(12, 14, 0.8), weapon: 'kettle' },
    talk: {
      accept: [
        'Last quarryman, that’s me. Rest packed up when the Giant went quiet. Can’t carve a fellow who won’t sit still.',
        'Not that he moves. He’s stone. Half out of the cliff, never finished. But things live in him now.',
        'Beacon’s on his head. Way up’s through him: boots to crown. Light the road for me first, eh? Old knees.',
      ],
      progress: ['Mind the pelters. They throw like my sister. Which is to say hard, and at your head.'],
      turnin: [
        'Saw it go up! Like the old fellow finally got his hat on.',
        'Here, take this kettle. Tinker left it. Fill it with cinders and shake. Lovely for pelters.',
        'Two beacons left. Old Ashby down in the Hollow’s been asking after you. Reads the stones, he does.',
      ],
      scenes: {
        rubble: ['Rubblejack falls apart into a very ordinary heap of gravel. It looks embarrassed.'],
        foreman: [
          ['foreman', 'Good… enough.'],
          'The Foreman puts down his chisel at last, sits on the Giant’s collarbone, and starts a very long tea break.',
        ],
        beacon: ['The second beacon catches on the Giant’s head. For a moment his half-carved face looks pleased.'],
      },
    },
  },

  // ------------------------------------------------------------ 9
  {
    id: 'main_great_barrow',
    name: 'The Great Barrow',
    giver: 'ashby',
    kind: 'main',
    minLevel: 14,
    requires: ['main_unfinished_giant'],
    blurb: 'Old Ashby has read the stones. Light the Nine Wicks in one sweep, and the Great Barrow will open.',
    steps: [
      {
        text: 'Find the Nine Wicks on the Barrow Downs',
        where: 'nine_wicks',
        objectives: [{ type: 'reach', poi: 'nine_wicks' }],
        onDone: '.ring',
      },
      {
        text: 'Light the Nine Wicks in one spin of your staff',
        where: 'nine_wicks',
        objectives: [{ type: 'flag', flag: 'burning_arc_done', text: 'Light all nine in one sweep' }],
        onDone: '.arc',
      },
      {
        text: 'Open the Great Barrow',
        where: 'barrow_door',
        objectives: [
          { type: 'light', fires: ['downs_barrow'] },
          { type: 'kill', enemy: 'bogle', count: 6, zone: 'downs', text: 'See off the barrow bogles' },
        ],
      },
      {
        text: 'Walk the Barrow Roads',
        where: 'barrow_crossroads',
        objectives: [
          { type: 'light', fires: ['barrow_road1', 'barrow_road2'], text: 'Light the road lanterns' },
          { type: 'kill', enemy: 'roadbogle', count: 5 },
        ],
      },
      {
        text: 'Lay the Sleeper King back to rest',
        where: 'kings_hall',
        objectives: [{ type: 'dungeon', dungeon: 'barrow' }],
        onDone: '.king',
      },
      {
        text: 'Light the Barrow Hill beacon',
        where: 'barrow_hill',
        objectives: [{ type: 'light', fires: ['beacon_downs'] }],
      },
    ],
    // the Great Barrow's road is mostly its dead: a larger share
    // level 16 at the Morning Breaks
    rewards: { ...chapter(14, 16, 0.84), weapon: 'greatsword' },
    talk: {
      accept: [
        'The stones said you’d come. Well. One stone said it. The others said “moss”. Stones mostly say moss.',
        'Out on the downs is a ring of nine braziers. Nine wicks, one flame. Light them in one breath and the barrow opens.',
        'What sleeps in a barrow? A king who forgot to wake. What wakes a king? Not you. Mind that.',
      ],
      progress: ['Nine and one and one. The stones count slowly. So may you.'],
      turnin: [
        'Three beacons. The stones are warm to the touch. I have not felt that since I was a boy.',
        'That sword, now. Heavy as a gate, they say. Swing it like you’re closing one.',
        'One beacon left: the High Beacon, on the ridge. A ram stands on the pass. Rams are stubborn. So are you.',
      ],
      scenes: {
        ring: ['Nine cold braziers in a ring. Wren’s staff feels heavier here, as if it knows what it’s for.'],
        arc: ['You spin. Fire leaves the staff in one long ribbon and all nine wicks catch at once. Whoomph. A crown of flame on the downs.'],
        king: [
          ['sleeperking', 'Mm? Is it morning? …No. Five more centuries.'],
          'The Sleeper King yawns a yawn a thousand years long, pulls his cloak up to his chin, and is asleep again.',
          'On the wall hangs a bronze greatsword, green with moss. A note under it reads: “For whoever tucks me in.”',
        ],
      },
    },
  },

  // ------------------------------------------------------------ 10
  {
    id: 'main_morning_breaks',
    name: 'Morning Breaks',
    giver: 'ashby',
    turnIn: 'wren',
    kind: 'main',
    minLevel: 16,
    requires: ['main_great_barrow'],
    blurb: 'The last beacon stands on Beacon Ridge, past the Bellwether. Light it, and the morning will come.',
    steps: [
      {
        text: 'Climb to the High Pass and light its brazier',
        where: 'high_beacon',
        objectives: [{ type: 'light', fires: ['ridge_pass'] }],
      },
      {
        text: 'Move the Bellwether off the High Pass',
        where: 'high_beacon',
        objectives: [{ type: 'kill', elite: 'bellwether', count: 1 }],
        onDone: '.ram',
      },
      {
        text: 'Light the High Beacon',
        where: 'high_beacon',
        objectives: [
          { type: 'light', fires: ['beacon_ridge'] },
          { type: 'flag', flag: 'morning_broke', text: 'Watch the morning come' },
        ],
        onDone: '.morning',
      },
    ],
    // a run of beacons with few foes asked for: level 17 at the Mistfall
    rewards: { ...chapter(16, 17, 0.78), weapon: 'billhooks' },
    talk: {
      accept: [
        'The last beacon. When it’s lit the morning will come. So the stones say. One of them said “probably”.',
        'The Bellwether holds the High Pass. Ram of rams. He has never once moved for anybody.',
        'Go up, little lamplighter. And when you light it, look back at the Hollow. Remember it.',
      ],
      progress: ['Up is the direction. The stones are very sure about that one.'],
      turnin: [
        'It’s morning. It’s actual morning. I’ve lit lamps my whole life and I never once saw the sun come up.',
        'Teasel cried. Fennick said “hm” in a very moved way. Dunmow’s giving out free tea. It’s chaos. It’s lovely.',
        'Here: Hedger’s billhooks. My dad’s. For a lamplighter who’s earned a day off. Take the day off, too.',
      ],
      scenes: {
        ram: ['The Bellwether looks at you a long while, then steps aside. Just the once. You feel oddly honoured.'],
        morning: [
          'The High Beacon roars. The mist pours off the hills like milk off a tilted plate.',
          'Gold light rolls over ridge and downs, bog and meadow, and into the Hollow. Somewhere a rooster finally gets to do his job.',
        ],
      },
    },
  },

  // ------------------------------------------------------------ 11
  {
    id: 'main_mistfall',
    name: 'Mistfall',
    giver: 'wren',
    kind: 'main',
    minLevel: 17,
    requires: ['main_morning_breaks'],
    blurb: 'The stones are humming. Something at the bottom of the hills has rolled over in its sleep.',
    steps: [
      {
        text: 'Ask Old Ashby why the stones are humming',
        objectives: [{ type: 'talk', npc: 'ashby' }],
        onDone: '.ashby',
      },
      {
        text: 'Watch the ridge',
        where: 'high_beacon',
        objectives: [{ type: 'flag', flag: 'mistfall_begun', text: 'Something is coming' }],
        onDone: '.mist',
      },
      {
        text: 'Relight the four beacons',
        objectives: [
          { type: 'light', fires: [...BEACONS], relight: true, text: 'Relight the beacons' },
          { type: 'kill', enemy: 'snuffer', count: 8, text: 'Drive off the snuffers' },
        ],
      },
      {
        text: 'Hold the beacons until the mist breaks',
        objectives: [{ type: 'flag', flag: 'mistfall_ended', text: 'Break the Mistfall' }],
        onDone: '.clear',
      },
    ],
    // level 19 at the Long Stair
    rewards: chapter(17, 19, 0.56),
    talk: {
      accept: [
        'Ashby’s been at the stones since dawn. He says they’re humming. I said that’s nice. He said it isn’t.',
        'Go and see him? I’ve a feeling. The bad kind, like when you’ve left the kettle on.',
      ],
      progress: ['Four beacons. Same as before, only colder and crosser. You’ve done it once. Do it again.'],
      turnin: [
        'You did it twice. Nobody’s ever done anything twice round here. Fennick’s only done anything once.',
        'That mist came from underneath. Rootwhistle says there’s a stair under the Hollow, older than the Hollow.',
        'When you’re ready, come and find me. I’ve something to show you. Something I’ve kept a very long time.',
      ],
      scenes: {
        ashby: [
          ['ashby', 'Do you hear it? Low and slow. Something at the bottom of the hills has rolled over in its sleep.'],
          ['ashby', 'Four beacons is a great deal of light. Enough to wake a thing that likes the dark. Look. Look at the ridge.'],
        ],
        mist: [
          'Over the ridge comes a wall of mist, grey and cold, swallowing the morning field by field.',
          'Colour drains from the hills. The beacons gutter, one, two, three, four, and go out.',
        ],
        clear: ['The fourth beacon blazes back. The mist cracks like an eggshell, and the morning floods in all at once.'],
      },
    },
  },

  // ------------------------------------------------------------ 12
  {
    id: 'main_long_stair',
    name: 'The Long Stair',
    giver: 'wren',
    kind: 'main',
    minLevel: 19,
    requires: ['main_mistfall'],
    blurb: 'Under the Hollow a stair goes down to the very bottom, to the first fire the hills ever had.',
    // the stair's lanterns are a long way down from any lit fire: oil to raise a flame by the first
    startItems: [{ item: 'lamp_oil', count: 2 }],
    steps: [
      {
        text: 'Find the top of the Long Stair',
        where: 'long_stair',
        objectives: [{ type: 'reach', poi: 'long_stair' }],
      },
      {
        text: 'Light the stair lanterns on the way down',
        where: 'long_stair',
        objectives: [
          { type: 'light', fires: ['deep_stair1', 'deep_stair2'], text: 'Light the stair lanterns' },
          { type: 'kill', enemy: 'hushling', count: 8 },
        ],
      },
      {
        text: 'Look upon the Cold Hearth',
        where: 'cold_hearth',
        objectives: [{ type: 'reach', poi: 'cold_hearth', text: 'Reach the bottom of everything' }],
        onDone: '.hearth',
      },
    ],
    // a lantern-lit descent with few fights asked for: a larger share
    // level 20 at the Last Ember
    rewards: { ...chapter(19, 20, 0.85), items: [{ item: 'last_ember', count: 1 }] },
    talk: {
      accept: [
        'There’s a door in the well-house floor I was told never to open. So I never did. I’m very good at rules.',
        'Rootwhistle says it’s the top of the Long Stair, and it goes all the way down. To the Cold Hearth.',
        'Take my oil. No fire’s burned on that stair since before my gran. Light up when you reach the first lantern.',
        'Light the lanterns as you go. Then come back and tell me what’s at the bottom. Don’t touch it. Just look.',
      ],
      progress: ['Down’s easy. It’s coming back up that hurts the knees.'],
      turnin: [
        'Curled on the hearth like a cat on a warm stone, only the stone’s cold. Poor thing. Poor everyone.',
        'Here. Open your hands. Like a baby bird, remember?',
        ['narrator', 'Wren opens a tiny tin box. Inside, red as a robin, glows one ember.'],
        'The last ember of the Cold Hearth. Passed lamplighter to lamplighter since the very first. Now it’s yours.',
      ],
      scenes: {
        hearth: [
          'At the bottom of everything lies a hearth as wide as the Hollow pond, and cold as a stone in winter.',
          'On it curls something enormous and grey and soft, like a cat. It is snoring. Very, very quietly.',
          ['you', '…Old Hush.'],
        ],
      },
    },
  },

  // ------------------------------------------------------------ 13
  {
    id: 'main_last_ember',
    name: 'The Last Ember',
    giver: 'wren',
    kind: 'main',
    minLevel: 20,
    requires: ['main_long_stair'],
    blurb: 'Wake Old Hush, tire it out, and light the Cold Hearth with the last ember. Then go home.',
    steps: [
      {
        text: 'Face Old Hush at the Cold Hearth',
        where: 'cold_hearth',
        objectives: [
          { type: 'kill', elite: 'oldhush', count: 1, text: 'Hush Old Hush' },
          { type: 'flag', flag: 'old_hush_beaten', text: 'Win the quiet' },
        ],
        onStart: '.wake',
        onDone: '.hushed',
      },
      {
        text: 'Light the Cold Hearth with the last ember',
        where: 'cold_hearth',
        objectives: [
          { type: 'collect', item: 'last_ember', count: 1, consume: true, text: 'Carry the last ember' },
          { type: 'light', fires: ['cold_hearth'] },
        ],
        onDone: '.lit',
      },
      {
        text: 'Go home to Wren',
        objectives: [{ type: 'talk', npc: 'wren' }],
      },
    ],
    rewards: { ...reward(19, 'epic'), acorns: 500 },
    talk: {
      accept: [
        'Old Hush only wants it quiet. I understand that. I’ve wanted it quiet on market day.',
        'But it can’t have the whole world dark to nap in. Wake it, tire it out, and light the hearth. Then come home.',
        'I’ll keep the kettle on. Our kettle’s never gone cold, not once. Don’t tell Old Hush.',
      ],
      progress: ['Kettle’s on. Hurry back. Not too fast, mind. No running on the Stair.'],
      turnin: [
        'You’re back. You’re warm. You smell of woodsmoke and old caves. Sit down before you fall down.',
        'Rootwhistle sent word: the Cold Hearth is burning, and something big is snoring beside it like a happy dog.',
        'So. The hills are lit, the mist’s gone home, and you’re not my apprentice any more.',
        'You’re the lamplighter. I’m going to sit by the pond and do nothing for a week. Maybe two.',
        ['narrator', 'Outside, the Hollow is gold and green. Every chimney smokes. Every brazier burns. Morning, at last, and for good.'],
      ],
      scenes: {
        wake: [
          ['oldhush', 'Shhhhh. Little flame. Shhhh. It is so loud up there. So bright. Let it be quiet. Let it all be quiet.'],
          ['you', 'Everyone’s awake now. You can’t sleep on the whole world.'],
          ['oldhush', '…Then I will hush you.'],
        ],
        hushed: [
          'Old Hush sags, and yawns a yawn that ruffles your hair, and blinks at you with eyes like two old moons.',
          ['oldhush', '…Warm. That’s… warm. I forgot warm.'],
        ],
        lit: [
          'You set the last ember on the hearth. It glows, catches, and roars up gold: the first fire the hills ever had.',
          'Old Hush curls round the warm stones, tucks its nose under its tail, and falls asleep. Properly. Snoring like a kettle.',
        ],
        epilogue: [
          ['teasel', 'I always said that child would come to something. Didn’t I say? I said it to the hens.'],
          ['fennick', 'Hm. Good.'],
          ['ashby', 'The stones say: well done. All of them. Even the mossy ones.'],
          ['rootwhistle', 'Down here we say a lit hearth is a full belly. Up there you say… tea? Yes. Tea.'],
          ['wren', 'Lamplighter. Your kettle’s boiling.'],
        ],
      },
    },
  },
];

/** Played after the last chapter is turned in. */
export const EPILOGUE_DIALOGUE = 'main_last_ember.epilogue';
