// Side quests given in the Hollow: Granny Teasel (1–6), Fennick (7–12),
// Old Ashby (13–20), and odd jobs for Wren, Tuft and Dunmow.
import type { QuestEntry } from './define';
import { reward } from './xp';

// ---------------------------------------------------------------- Granny Teasel, 1–6
const TEASEL: QuestEntry[] = [
  {
    id: 'side_washing',
    name: 'Moss on the Washing',
    giver: 'teasel',
    kind: 'side',
    minLevel: 1,
    blurb: 'Mosslings have been sitting on Granny Teasel’s washing line. Shoo them, and bring back the moss they left.',
    steps: [
      {
        text: 'Shoo the mosslings and gather their moss',
        where: 'mill_pond',
        objectives: [
          { type: 'kill', enemy: 'mossling', count: 5, zone: 'meadow', text: 'Shoo mosslings' },
          { type: 'collect', item: 'moss_tuft', count: 4, consume: true, text: 'Gather moss tufts' },
        ],
      },
    ],
    rewards: { ...reward(1), items: [{ item: 'honey_cake', count: 2 }] },
    talk: {
      accept: [
        'Mosslings on my washing line again. Sat in a row like sparrows. My good bloomers are green.',
        'Shoo them off, would you? And bring me the moss they shed. Lovely for stuffing cushions, moss.',
      ],
      progress: ['Four tufts, dear. Squeeze them first. Nobody wants a damp cushion.'],
      turnin: ['Oh, that’s good springy moss. My cushions will be the envy of the Hollow. Take a cake. Take two.'],
    },
  },
  {
    id: 'side_cakes_mill',
    name: 'Cakes for the Mill',
    giver: 'teasel',
    turnIn: 'miller',
    kind: 'side',
    minLevel: 1,
    startItems: [{ item: 'teasels_basket', count: 1 }],
    blurb: 'Carry a basket of Granny Teasel’s honey cakes down to Meal Tom at the mill, without eating any.',
    steps: [
      {
        text: 'Take the basket to Meal Tom at the mill',
        where: 'mill_pond',
        objectives: [{ type: 'talk', npc: 'miller', deliver: { item: 'teasels_basket', count: 1 }, text: 'Deliver the basket' }],
      },
    ],
    rewards: reward(1, 'small'),
    talk: {
      accept: [
        'Meal Tom sends me flour, I send him cakes. That’s how it’s been since before the mist.',
        'Take him this basket. I’ve counted them. Twelve. I’ll know.',
      ],
      progress: ['Down past the stile, follow the stream. You’ll smell the flour before you see the mill.'],
      turnin: [
        'Is that Teasel’s basket? Oh, bless her. Still warm, too. Twelve! She counts them, you know.',
        'Here, a little something for the walk. Don’t tell her I gave you one. She’ll say I’m spoiling you.',
      ],
    },
  },
  {
    id: 'side_tuft_hat',
    name: 'Tuft’s Lost Acorn Hat',
    giver: 'teasel',
    turnIn: 'tuft',
    kind: 'side',
    minLevel: 2,
    blurb: 'Tuft the moss spirit has lost his acorn hat. A golden mossling was seen wearing something very like it.',
    steps: [
      {
        text: 'Find the Goldcap Mossling wearing Tuft’s hat',
        where: 'archery_green',
        objectives: [{ type: 'kill', enemy: 'mossling', rare: true, count: 1, text: 'Catch the Goldcap Mossling' }],
      },
    ],
    rewards: reward(2),
    talk: {
      accept: [
        'Tuft’s sulking at the shrine. Lost his acorn hat. Without it he says his head feels “too much”.',
        'Pip saw a mossling in the meadow with a shiny gold cap and a little acorn hat on top. Cheeky thing.',
      ],
      progress: ['Goldcaps are rare and quick. Look where the grass is longest and the daisies look nervous.'],
      turnin: [
        ['tuft', 'Hat! My hat! Head is just enough again.'],
        ['tuft', 'You are kind. Kind is good. Here. Shiny acorns. Tuft does not need them. Tuft has hat.'],
      ],
    },
  },
  {
    id: 'side_tuft_brim',
    name: 'A Brim for Best',
    giver: 'tuft',
    kind: 'side',
    minLevel: 3,
    requires: ['side_tuft_hat'],
    blurb: 'Tuft wants a bigger brim on his hat, for best. Bigger brims need acorn caps.',
    steps: [
      {
        text: 'Gather acorn caps for Tuft’s brim',
        objectives: [{ type: 'collect', item: 'acorn_cap', count: 5, consume: true }],
      },
    ],
    rewards: { ...reward(3), items: [{ item: 'thistle_seed', count: 2 }] },
    talk: {
      accept: [
        'Hat is good. Hat could be… more. A brim. For rain. For best.',
        'Five acorn caps. Mosslings have them. Burrbacks have them. Tuft is too small to ask.',
      ],
      progress: ['Caps? Five? Tuft is counting on fingers. Tuft has three fingers. Counting twice.'],
      turnin: [
        'Brim! Wide brim! Rain will go round Tuft now. You are invited under it. When it rains.',
        ['narrator', 'Tuft tries the hat on, turns slowly round, and does a very small dance.'],
      ],
    },
  },
  {
    id: 'side_burrbacks',
    name: 'Rolling Trouble',
    giver: 'teasel',
    kind: 'side',
    minLevel: 2,
    blurb: 'Burrbacks are rolling down the lane and flattening the cabbages. Uncurl a few.',
    steps: [
      {
        text: 'Stop the burrbacks rolling down the lane',
        where: 'archery_green',
        objectives: [{ type: 'kill', enemy: 'burrback', count: 6, zone: 'meadow' }],
      },
    ],
    rewards: reward(2),
    talk: {
      accept: [
        'Burrbacks. They curl up, roll down the lane, and flatten my cabbages. On purpose. I’ve seen them grin.',
        'Uncurl half a dozen. Gently, if you like. Firmly, if they grin.',
      ],
      progress: ['Still rolling? Stand to one side and give them a tap as they pass. Like croquet.'],
      turnin: ['Not a squashed cabbage all morning. You’ve a gift. A small, prickly gift.'],
    },
  },
  {
    id: 'side_silverquill',
    name: 'The Silverquill',
    giver: 'teasel',
    kind: 'side',
    minLevel: 3,
    requires: ['side_burrbacks'],
    blurb: 'A burrback with silver quills has been seen in the meadow. Granny Teasel wants a quill for her hat.',
    steps: [
      {
        text: 'Hunt the Silverquill',
        where: 'ford',
        objectives: [{ type: 'kill', enemy: 'burrback', rare: true, count: 1 }],
      },
    ],
    rewards: reward(3, 'big'),
    talk: {
      accept: [
        'There’s a burrback with silver quills about. My mother saw one once and talked of nothing else for a year.',
        'One quill would do lovely on my Sunday hat. Just the one. I’m not greedy. I’m stylish.',
      ],
      progress: ['They say it shines by the ford at first light. Which is always, round here, so no excuses.'],
      turnin: ['Oh, look at it gleam. My Sunday hat will be the talk of the Hollow. Mother would be green.'],
    },
  },
  {
    id: 'side_kettle_lost',
    name: 'Dunmow’s Missing Kettle',
    giver: 'teasel',
    turnIn: 'dunmow',
    kind: 'side',
    minLevel: 5,
    blurb: 'The Kettle and Wick’s own kettle has gone missing, and Dunmow is beside himself.',
    steps: [
      {
        text: 'Ask Dunmow what happened',
        where: 'inn',
        objectives: [{ type: 'talk', npc: 'dunmow' }],
        onDone: '.dunmow',
      },
      {
        text: 'Follow the snuffers’ trail into the Thicket',
        objectives: [{ type: 'kill', enemy: 'snuffer', count: 5, zone: 'thicket', text: 'Question some snuffers' }],
      },
      {
        text: 'Get the kettle back from Snipwick',
        objectives: [{ type: 'kill', elite: 'snipwick', count: 1, text: 'Beat Snipwick, the Snuffer Captain' }],
        onDone: '.snipwick',
      },
    ],
    rewards: reward(5, 'big'),
    talk: {
      accept: [
        'Have you seen Dunmow? Pale as milk. Somebody’s run off with the inn kettle.',
        'An inn without a kettle is just a shed with chairs. Go and see him, before he takes to his bed.',
      ],
      progress: ['Poor Dunmow. He’s made tea in a saucepan. It tasted of saucepan.'],
      turnin: [
        'My kettle! My lovely old kettle! Oh, she’s cold right through. What did they do to you, girl?',
        'Thank you. Truly. Your tea is free for life. Well. For the week. Let’s say the week.',
      ],
      scenes: {
        dunmow: [
          ['dunmow', 'Never once gone cold, that kettle. Ninety years on the hob. And this morning, gone. Sooty prints everywhere.'],
          ['dunmow', 'Snuffers. They love a warm thing. Find her, please. She whistles in B flat. You’ll know her.'],
        ],
        snipwick: ['Snipwick drops the kettle, which he had been wearing as a helmet, and scuttles off into the brambles.'],
      },
    },
  },
  {
    id: 'side_kettle_dent',
    name: 'A Dent in the Kettle',
    giver: 'dunmow',
    kind: 'side',
    minLevel: 5,
    requires: ['side_kettle_lost'],
    startItems: [{ item: 'dunmows_kettle', count: 1 }],
    blurb: 'Snipwick dented Dunmow’s kettle. Cinder Maeve can beat it out, if you bring cold wax to seal the seam.',
    steps: [
      {
        text: 'Take the kettle to Cinder Maeve',
        objectives: [{ type: 'talk', npc: 'maeve', deliver: { item: 'dunmows_kettle', count: 1 }, text: 'Hand Maeve the kettle' }],
        onDone: '.maeve',
      },
      {
        text: 'Bring Maeve cold wax to seal the seam',
        objectives: [{ type: 'collect', item: 'cold_wax', count: 4, consume: true }],
      },
    ],
    rewards: { ...reward(5), items: [{ item: 'honey_cake', count: 4 }] },
    talk: {
      accept: [
        'She’s back, but she won’t whistle. There’s a dent in her where that snuffer wore her as a hat.',
        'Cinder Maeve can fix anything with a hammer and a hot kiln. Would you take her over? Carefully. Like a baby.',
      ],
      progress: ['Is she mended? Is she whistling? I keep listening for her.'],
      turnin: [
        ['narrator', 'The kettle sits on the hob. It warms, it rumbles, and then it whistles, high and sweet, in B flat.'],
        'Listen to her! Oh, listen. Honey cakes all round. You first.',
      ],
      scenes: {
        maeve: [
          ['maeve', 'Snuffer dent. They squeeze when they’re cross. I can knock it out, but the seam needs sealing.'],
          ['maeve', 'Cold wax, four lumps. Funny, using snuffer wax to mend a kettle. Serves them right.'],
        ],
      },
    },
  },
  {
    id: 'side_thicket_lights',
    name: 'Lights in the Thicket',
    giver: 'teasel',
    kind: 'side',
    minLevel: 5,
    requires: ['main_wick_missing'],
    blurb: 'Two more braziers burn cold deep in the Oldoak Thicket: one up in the canopy, one in Toadstool Dell.',
    steps: [
      {
        text: 'Light the Canopy and Toadstool Dell braziers',
        where: 'toadstool_dell',
        objectives: [{ type: 'light', fires: ['thicket_canopy', 'thicket_dell'], text: 'Light the canopy and dell' }],
      },
    ],
    rewards: reward(5),
    talk: {
      accept: [
        'From my bedroom window I can see two dark patches in the Thicket. Up high, and down in the dell.',
        'A Thicket with dark patches is a Thicket with snuffers in it. Light them, there’s a love.',
      ],
      progress: ['The high one’s in the treetops. You’ll want the rope bridges. Don’t look down. Or do. It’s pretty.'],
      turnin: ['There! Two little lights in my window. I shall wave at them every night.'],
    },
  },
  {
    id: 'side_bramble_teeth',
    name: 'Bramble Teeth',
    giver: 'teasel',
    kind: 'side',
    minLevel: 5,
    blurb: 'Thornhounds are chewing the hedges to bits. Granny Teasel wants their bramble teeth for her jam jars.',
    steps: [
      {
        text: 'Chase off thornhounds and gather bramble teeth',
        where: 'great_oak',
        objectives: [
          { type: 'kill', enemy: 'thornhound', count: 6, zone: 'thicket' },
          { type: 'collect', item: 'bramble_tooth', count: 4, consume: true },
        ],
      },
    ],
    rewards: reward(5),
    talk: {
      accept: [
        'Thornhounds have chewed a hole in every hedge from here to the Oak. The sheep think it’s a holiday.',
        'Bring me their bramble teeth. Wonderful for prising lids off jam jars. Don’t ask how I know.',
      ],
      progress: ['Mind your ankles. They go for ankles. Wear thick socks. I’ve knitted you some. No, I haven’t. I will.'],
      turnin: ['Four teeth, and every jar in my larder open. You’re a treasure. A slightly bitten treasure.'],
    },
  },
  {
    id: 'side_rosethorn',
    name: 'The Rosethorn',
    giver: 'teasel',
    kind: 'side',
    minLevel: 6,
    requires: ['side_bramble_teeth'],
    blurb: 'The Rosethorn, a thornhound covered in roses, has been raiding gardens. It is time it was stopped.',
    steps: [
      {
        text: 'Hunt the Rosethorn',
        where: 'toadstool_dell',
        objectives: [{ type: 'kill', enemy: 'thornhound', rare: true, count: 1 }],
      },
    ],
    rewards: { ...reward(6, 'big'), items: [{ item: 'blackberry_tart', count: 1 }] },
    talk: {
      accept: [
        'Somebody’s dug up my roses and worn them. A thornhound, Bryony says, all over pink and smelling lovely.',
        'The Rosethorn, they call it. Bring me back one bloom. And give it a smack from me.',
      ],
      progress: ['Follow your nose. It smells like a wedding.'],
      turnin: ['My best rose, back where it belongs. Smack delivered? Good. Tart for you. Blackberry, my own.'],
    },
  },
];

// ---------------------------------------------------------------- Wren
const WREN: QuestEntry[] = [
  {
    id: 'side_carry_flame',
    name: 'Carry the Flame',
    giver: 'wren',
    kind: 'side',
    minLevel: 3,
    requires: ['main_meadow_wakes'],
    blurb: 'Any weapon can take a flame from a brazier. Wren wants to see you fight with fire on your blade.',
    steps: [
      {
        text: 'Take a flame from a brazier onto your weapon',
        objectives: [{ type: 'kill', count: 5, onFire: true, text: 'Beat 5 foes with a burning weapon' }],
      },
    ],
    rewards: { ...reward(3), items: [{ item: 'lamp_oil', count: 1 }] },
    talk: {
      accept: [
        'Here’s a trick my gran showed me. Swing your weapon through a lit brazier. It’ll take the flame and keep it.',
        'Mosslings hate it. Burrbacks hate it worse. Go and make five of them hate it.',
      ],
      progress: ['If the flame goes out, nip back to a brazier. That’s what they’re for. Well. Partly.'],
      turnin: ['Look at you, all sparks and swagger. Here, a flask of oil. Relights your flame anywhere. Don’t drink it.'],
    },
  },
];

// ---------------------------------------------------------------- Fennick, 7–12
const FENNICK: QuestEntry[] = [
  {
    id: 'side_toad_trough',
    name: 'Toads in the Trough',
    giver: 'fennick',
    kind: 'side',
    minLevel: 7,
    blurb: 'Bogtoads have taken over the drinking troughs on the bog road. Fennick’s boars are thirsty.',
    steps: [
      {
        text: 'Clear the bogtoads and bring back warts',
        where: 'stepping_stones',
        objectives: [
          { type: 'kill', enemy: 'bogtoad', count: 8, zone: 'bog' },
          { type: 'collect', item: 'toad_wart', count: 4, consume: true },
        ],
      },
    ],
    rewards: reward(7),
    talk: {
      accept: ['Bogtoads in the troughs. Boars won’t drink. Boars get cross.', 'Eight toads. Four warts. Proof.'],
      progress: ['Toads still there? Boars still cross.'],
      turnin: ['Troughs clear. Boars drinking. Peace.', 'Keep the change. There isn’t any. Here’s acorns.'],
    },
  },
  {
    id: 'side_wisp_lights',
    name: 'Wisp Lights',
    giver: 'fennick',
    kind: 'side',
    minLevel: 8,
    requires: ['main_thistle_tusk'],
    blurb: 'Marsh wisps lure the herd into the deep bog. Light the stepping-stone and reedbed braziers so they can see.',
    steps: [
      {
        text: 'Light the bog’s far braziers and scatter the wisps',
        where: 'stepping_stones',
        objectives: [
          { type: 'light', fires: ['bog_stones', 'bog_reeds'], text: 'Light the stepping-stone and reedbed braziers' },
          { type: 'kill', enemy: 'wisp', count: 5, zone: 'bog' },
        ],
      },
    ],
    rewards: reward(8),
    talk: {
      accept: [
        'Wisps. Little lights. Boars follow them into the deep mud. Then I follow the boars. Then I’m in the mud.',
        'Proper light on the far side. Two braziers. Wisps won’t look so pretty next to a real fire.',
      ],
      progress: ['Still muddy out there. So am I.'],
      turnin: ['Herd came home dry last night. First time in a year. Hm. Good.'],
    },
  },
  {
    id: 'side_jewelback',
    name: 'The Jewelback',
    giver: 'fennick',
    kind: 'side',
    minLevel: 9,
    requires: ['side_toad_trough'],
    blurb: 'A bogtoad with a back like a jewel box has been seen in the reeds.',
    steps: [
      {
        text: 'Hunt the Jewelback Toad',
        objectives: [{ type: 'kill', enemy: 'bogtoad', rare: true, count: 1 }],
      },
    ],
    rewards: reward(9, 'big'),
    talk: {
      accept: ['Toad with a jewelled back. Sedge swears to it. Sedge also swears at it.', 'Worth seeing. Worth catching.'],
      progress: ['Look for the sparkle. Not the wisps. The other sparkle.'],
      turnin: ['Hm. Pretty. Wouldn’t want it in my trough.'],
    },
  },
  {
    id: 'side_jenny',
    name: 'Queen of the Wisps',
    giver: 'fennick',
    kind: 'side',
    minLevel: 9,
    requires: ['side_wisp_lights'],
    blurb: 'Jenny Greenlight, queen of the marsh wisps, still leads travellers astray on the bog at dusk.',
    steps: [
      {
        text: 'Find Jenny Greenlight on the bog',
        objectives: [{ type: 'kill', elite: 'jennygreen', count: 1 }],
      },
    ],
    rewards: reward(9, 'big'),
    talk: {
      accept: [
        'Jenny Greenlight. Biggest wisp. Led my uncle in circles for three days. He liked it. We didn’t.',
        'Put her out.',
      ],
      progress: ['She’s green. Bog’s green. Look harder.'],
      turnin: ['Uncle’ll be sorry. Rest of us won’t.'],
    },
  },
  {
    id: 'side_gulper',
    name: 'Old Gulper’s Ford',
    giver: 'fennick',
    kind: 'side',
    minLevel: 10,
    requires: ['main_wheel_dark'],
    blurb: 'Old Gulper squats in the ford on the quarry road and swallows anything that tries to cross.',
    steps: [
      {
        text: 'Shift Old Gulper from the quarry ford',
        objectives: [{ type: 'kill', elite: 'gulper', count: 1 }],
      },
    ],
    rewards: { ...reward(10, 'big'), items: [{ item: 'boar_treat', count: 3 }] },
    talk: {
      accept: [
        'Old Gulper. Sits in the quarry ford. Swallowed a cart once. Spat out the wheels.',
        'Road’s shut while he’s there. Open it.',
      ],
      progress: ['He’s slow. Big, but slow. Don’t stand in front of his mouth.'],
      turnin: ['Road’s open. Carts can go. Boars can go. Here. Treats.'],
    },
  },
  {
    id: 'side_cobble_road',
    name: 'Cobbles in the Road',
    giver: 'fennick',
    kind: 'side',
    minLevel: 11,
    blurb: 'Cobbles keep wandering out of the quarry and lying down in the road. Shift them.',
    steps: [
      {
        text: 'Clear the cobbles off the quarry road',
        where: 'quarry_floor',
        objectives: [
          { type: 'kill', enemy: 'cobble', count: 8, zone: 'quarry' },
          { type: 'collect', item: 'quarry_dust', count: 5, consume: true },
        ],
      },
    ],
    rewards: reward(11),
    talk: {
      accept: ['Cobbles lie in the road. Like it’s a bed. Herd trips.', 'Bring me their dust. Bryony scrubs the troughs with it.'],
      progress: ['Cobbles are slow. You aren’t. Use that.'],
      turnin: ['Road’s flat. Troughs are clean. Day’s good.'],
    },
  },
  {
    id: 'side_crackshot',
    name: 'The Pelter Who Never Misses',
    giver: 'fennick',
    kind: 'side',
    minLevel: 12,
    requires: ['side_cobble_road'],
    blurb: 'Crackshot, a pelter who never misses, has been pinging pebbles off Fennick’s hat from the quarry rim.',
    steps: [
      {
        text: 'Find Crackshot in the quarry',
        objectives: [{ type: 'kill', elite: 'crackshot', count: 1 }],
      },
    ],
    rewards: reward(12, 'big'),
    talk: {
      accept: ['Crackshot. Pelter. Hits my hat from the rim. Every time. Every single time.', 'It’s a good hat.'],
      progress: ['Wear a hat. Not mine.'],
      turnin: ['Walked all the way to the quarry. Hat stayed on. Hm. Hm!'],
    },
  },
];

// ---------------------------------------------------------------- Old Ashby, 13–20
const ASHBY: QuestEntry[] = [
  {
    id: 'side_crow_feathers',
    name: 'Feathers for the Stones',
    giver: 'ashby',
    kind: 'side',
    minLevel: 13,
    blurb: 'Old Ashby reads the stones better with a gale crow feather to brush the lichen off.',
    steps: [
      {
        text: 'Bring down gale crows and gather feathers',
        objectives: [
          { type: 'kill', enemy: 'galecrow', count: 6, zone: 'ridge' },
          { type: 'collect', item: 'crow_feather', count: 5, consume: true },
        ],
      },
    ],
    rewards: reward(13),
    talk: {
      accept: [
        'A stone speaks clearest when its face is clean. A crow’s feather is the softest brush in the hills.',
        'What flies above the ridge and falls like thunder? Bring me five of its feathers, and you’ll know.',
      ],
      progress: ['Look up. Then duck. Crows come down faster than they go up.'],
      turnin: ['Ah. Now the stones are tickled clean and talkative. One of them just said “thank you”. Probably.'],
    },
  },
  {
    id: 'side_tarn_rams',
    name: 'The Rams of the Tarn',
    giver: 'ashby',
    kind: 'side',
    minLevel: 14,
    blurb: 'The tor rams have been butting the old marker stones by the Tarn into the water.',
    steps: [
      {
        text: 'Go to the Tarn and turn the rams away',
        where: 'tarn',
        objectives: [
          { type: 'reach', poi: 'tarn' },
          { type: 'kill', enemy: 'torram', count: 6, zone: 'ridge' },
        ],
      },
    ],
    rewards: reward(14),
    talk: {
      accept: [
        'By the Tarn stood three stones that told the way. Now there is one, and two in the water, glugging.',
        'The rams did it. A ram sees a stone and thinks, “that stone is looking at me”. Show them otherwise.',
      ],
      progress: ['A ram charges in a line. A wise thing steps out of lines.'],
      turnin: ['The last stone is still standing. It says the water is cold and the rams are rude. Both true.'],
    },
  },
  {
    id: 'side_ridge_fires',
    name: 'Ridge Fires',
    giver: 'ashby',
    kind: 'side',
    minLevel: 14,
    blurb: 'Every brazier on Beacon Ridge should burn: the pass, the crag, the saddle and the tarn.',
    steps: [
      {
        text: 'Light every brazier on Beacon Ridge',
        objectives: [{ type: 'light', zone: 'ridge', fireKind: 'brazier', text: 'Light the ridge braziers' }],
      },
    ],
    rewards: reward(14, 'big'),
    talk: {
      accept: [
        'Four braziers on the ridge, like four words in a sentence. Light only three and the sentence makes no sense.',
        'Pass, crag, saddle, tarn. Then the ridge can say what it means.',
      ],
      progress: ['How many are lit? The stones say “some”. Stones are bad at numbers.'],
      turnin: ['There. The ridge is speaking in whole sentences again. It is saying “warm”. Good word.'],
    },
  },
  {
    id: 'side_stormcaller',
    name: 'Crow of the Thunderhead',
    giver: 'ashby',
    kind: 'side',
    minLevel: 15,
    requires: ['side_crow_feathers'],
    blurb: 'Stormcaller, the great crow of the thunderhead, rides the storms over the ridge.',
    steps: [
      {
        text: 'Bring down Stormcaller',
        where: 'hobs_crag',
        objectives: [{ type: 'kill', elite: 'stormcaller', count: 1 }],
      },
    ],
    rewards: reward(15, 'big'),
    talk: {
      accept: [
        'When thunder rolls on a clear day, it is Stormcaller, flapping. He frightens the little stones.',
        'He nests above Hob’s Crag. Go up. Take a hat. Not for the rain.',
      ],
      progress: ['Is it thundering? Then he is still about.'],
      turnin: ['A clear sky, and quiet. The little stones are asleep. Do not wake them.'],
    },
  },
  {
    id: 'side_goldhorn',
    name: 'Old Goldhorn',
    giver: 'ashby',
    kind: 'side',
    minLevel: 15,
    requires: ['side_tarn_rams'],
    blurb: 'Old Goldhorn, the eldest tor ram, has golden horns and a very long memory.',
    steps: [
      {
        text: 'Find Old Goldhorn on the ridge',
        objectives: [{ type: 'kill', enemy: 'torram', rare: true, count: 1 }],
      },
    ],
    rewards: reward(15, 'big'),
    talk: {
      accept: [
        'Old Goldhorn remembers when the stones were stood up. He has butted most of them since.',
        'Find him. Best him. He will respect you after, and pretend he doesn’t.',
      ],
      progress: ['Gold catches light. Look where the light is.'],
      turnin: ['He will be sulking now, and thinking. Rams think best when sulking. So do I.'],
    },
  },
  {
    id: 'side_wardens',
    name: 'Stones that Walk',
    giver: 'ashby',
    kind: 'side',
    minLevel: 16,
    requires: ['main_great_barrow'],
    blurb: 'Some standing stones on the downs have got up and wandered off. Ashby would like them to sit down.',
    steps: [
      {
        text: 'Settle the walking stone wardens',
        where: 'barrow_hill',
        objectives: [
          { type: 'kill', enemy: 'stonewarden', count: 6, zone: 'downs' },
          { type: 'collect', item: 'rune_chip', count: 4, consume: true },
        ],
      },
    ],
    rewards: reward(16),
    talk: {
      accept: [
        'A standing stone should stand. Some of the downs stones have taken to walking. It is most irregular.',
        'Sit six of them down, and bring me the rune chips that fall off. I will read what they were thinking.',
      ],
      progress: ['They walk slowly, but they do not stop for anything. Be the anything.'],
      turnin: ['These chips say “bored”. Four thousand years of standing. I suppose I would walk, too.'],
    },
  },
  {
    id: 'side_downs_fires',
    name: 'Fires on the Downs',
    giver: 'ashby',
    kind: 'side',
    minLevel: 16,
    requires: ['main_great_barrow'],
    blurb: 'The Downs Wall and Tumbledown braziers still stand cold.',
    steps: [
      {
        text: 'Light the Downs Wall and Tumbledown braziers',
        where: 'tumbledown',
        objectives: [{ type: 'light', fires: ['downs_wall', 'downs_tumble'], text: 'Light the wall and tumbledown' }],
      },
    ],
    rewards: reward(16),
    talk: {
      accept: ['Two fires on the downs have never been lit in my lifetime. Two is a small number. Make it zero.'],
      progress: ['One by the wall. One by the tumbledown logs. They are where they always were. Stones are reliable.'],
      turnin: ['From my window the downs are dotted with light. Like freckles. The downs have never had freckles.'],
    },
  },
  {
    id: 'side_grave_ribbons',
    name: 'Ribbons for the Barrow',
    giver: 'ashby',
    kind: 'side',
    minLevel: 17,
    blurb: 'Barrow bogles carry old grave ribbons that belong tied round the barrow stones.',
    steps: [
      {
        text: 'Win back grave ribbons from the barrow bogles',
        where: 'barrow_door',
        objectives: [
          { type: 'kill', enemy: 'bogle', count: 8, zone: 'downs' },
          { type: 'collect', item: 'grave_ribbon', count: 5, consume: true },
        ],
      },
    ],
    rewards: reward(17),
    talk: {
      accept: [
        'Once, every barrow stone wore a ribbon, so the ones inside could find their way home. The bogles took them.',
        'Bogles are only old sheets with opinions. Bring back five ribbons. I’ll do the tying.',
      ],
      progress: ['Under every sheet, a ribbon. Under every ribbon, a sheet. Keep pulling.'],
      turnin: ['Five ribbons. The downs look dressed for a party. The barrows will sleep better.'],
    },
  },
  {
    id: 'side_menhir',
    name: 'The Menhir Lord',
    giver: 'ashby',
    kind: 'side',
    minLevel: 17,
    requires: ['side_wardens'],
    blurb: 'The Menhir Lord, eldest of the stone wardens, walks the downs at the head of the wanderers.',
    steps: [
      {
        text: 'Hunt the Menhir Lord',
        objectives: [{ type: 'kill', enemy: 'stonewarden', rare: true, count: 1 }],
      },
    ],
    rewards: reward(17, 'big'),
    talk: {
      accept: [
        'A stone that leads stones. Carved with every rune there is, and some there isn’t.',
        'If he sits, they all sit. Persuade him. Firmly.',
      ],
      progress: ['He is tall. Taller than the others. That is how you will know.'],
      turnin: ['He has sat down by the Tumbledown. He looks quite comfortable. I may go and read him.'],
    },
  },
  {
    id: 'side_longman',
    name: 'The Long Man',
    giver: 'ashby',
    kind: 'side',
    minLevel: 18,
    requires: ['side_menhir'],
    blurb: 'The Long Man, tallest of the wardens, strides the downs and casts a shadow a mile long.',
    steps: [
      {
        text: 'Bring down the Long Man',
        where: 'barrow_hill',
        objectives: [{ type: 'kill', elite: 'longman', count: 1 }],
      },
    ],
    rewards: reward(18, 'big'),
    talk: {
      accept: [
        'What is taller than a tree and shorter than his shadow? The Long Man. He has trodden on three of my sheep.',
        'Not hurt, the sheep. Just flat for a day. It upset them.',
      ],
      progress: ['Look for the long shadow. Follow it to its feet.'],
      turnin: ['He is lying down on Barrow Hill like a fallen fence. The sheep are walking on him. Justice.'],
    },
  },
];

export const SIDE_HOLLOW: QuestEntry[] = [...TEASEL, ...WREN, ...FENNICK, ...ASHBY];
