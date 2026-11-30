// Happenings (started by the world), the Thornring line, and level-20 goals.
import { FIRES } from '../../../data/roster';
import type { EliteId, FireId } from '../../../data/roster';
import type { QuestEntry } from './define';
import { reward } from './xp';

// ---------------------------------------------------------------- happenings
// The world calls `log.accept(id)` when the event starts (it returns false if
// the player is below minLevel); they turn in by themselves when done.
export const HAPPENINGS: QuestEntry[] = [
  {
    id: 'happening_stampede',
    name: 'The Stampede',
    giver: 'bryony',
    kind: 'happening',
    minLevel: 6,
    blurb: 'The wild boars are running over the downs. Ride in the thick of the herd.',
    steps: [{ text: 'Ride with the stampede', objectives: [{ type: 'flag', flag: 'rode_stampede', text: 'Ride with the herd' }] }],
    rewards: { ...reward(6, 'big'), items: [{ item: 'boar_treat', count: 5 }] },
    talk: {
      accept: [],
      progress: [],
      turnin: [
        ['narrator', 'The whole herd clears the stone wall at once, and you with it, whooping.'],
        ['bryony', 'I saw that from the stable roof! You rode the stampede! Parsnip is so jealous.'],
      ],
    },
  },
  {
    id: 'happening_walking_hill',
    name: 'The Walking Hill',
    giver: 'ashby',
    kind: 'happening',
    minLevel: 10,
    blurb: 'A spirit as big as a hill is striding through the mist. Climb on.',
    steps: [{ text: 'Climb onto the walking hill', objectives: [{ type: 'flag', flag: 'walking_hill_ridden', text: 'Ride the walking hill' }] }],
    rewards: reward(10, 'big'),
    talk: {
      accept: [],
      progress: [],
      turnin: [
        ['narrator', 'The hill-spirit lowers you to the grass as gently as a teacup, and strides off into the mist.'],
        ['ashby', 'The stones have a word for that spirit. It means “neighbour”. Now you know why.'],
      ],
    },
  },
  {
    id: 'happening_rain_shrine',
    name: 'Rain at the Shrine',
    giver: 'tuft',
    kind: 'happening',
    minLevel: 1,
    blurb: 'Soft rain is falling on the Moss Shrine. Someone small might need shelter.',
    steps: [
      {
        text: 'Shelter at the shrine',
        where: 'shrine',
        objectives: [{ type: 'flag', flag: 'rain_at_shrine', text: 'Share your leaf in the rain' }],
      },
    ],
    rewards: { ...reward(1), items: [{ item: 'thistle_seed', count: 1 }] },
    talk: {
      accept: [],
      progress: [],
      turnin: [
        ['narrator', 'A small spirit tucks itself under your leaf, beside you, until the rain stops.'],
        ['tuft', 'You shared. In rain. Tuft saw. Tuft will tell everyone. Tuft knows four people.'],
      ],
    },
  },
  {
    id: 'happening_snuffer_raid',
    name: 'Snuffer Raid',
    giver: 'wren',
    kind: 'happening',
    minLevel: 4,
    blurb: 'Snuffers are swarming a brazier. Drive them off before it goes out.',
    steps: [{ text: 'Save the brazier from the snuffers', objectives: [{ type: 'kill', enemy: 'snuffer', count: 6, text: 'Drive off the raiders' }] }],
    rewards: { ...reward(4, 'big'), items: [{ item: 'lamp_oil', count: 1 }] },
    talk: {
      accept: [],
      progress: [],
      turnin: [['wren', 'Heard there was a raid. Heard the brazier’s still lit. Heard right, then. Good.']],
    },
  },
];

// ---------------------------------------------------------------- the Thornring
export const THORNRING_QUESTS: QuestEntry[] = [
  {
    id: 'thornring_1',
    name: 'The Thornring',
    giver: 'ashby',
    kind: 'side',
    minLevel: 12,
    blurb: 'Light the brazier at the heart of the standing-stone ring on the downs, and hold it through five waves.',
    steps: [
      {
        text: 'Light the Thornring Heart and hold the first ring',
        where: 'thornring',
        objectives: [
          { type: 'light', fires: ['thornring'] },
          { type: 'arena', ring: 1, text: 'Hold the first ring for five waves' },
        ],
      },
    ],
    rewards: reward(12, 'big'),
    talk: {
      accept: [
        'On the downs there is a ring of stones with a brazier at its heart. Light it, and a hedge of thorns grows round you.',
        'What comes over a hedge to put out a fire? Everything. Five waves of everything. Hold the flame.',
      ],
      progress: ['The thorns hold them in, and you. A hedge works both ways. Remember that.'],
      turnin: [
        'You held it! The stones say the ring has grown wider. That means the next one is bigger. Sorry.',
      ],
    },
  },
  {
    id: 'thornring_2',
    name: 'The Wider Ring',
    giver: 'ashby',
    kind: 'side',
    minLevel: 16,
    requires: ['thornring_1'],
    blurb: 'The Thornring has opened wider. Hold the second ring.',
    steps: [
      {
        text: 'Hold the second ring of the Thornring',
        where: 'thornring',
        objectives: [{ type: 'arena', ring: 2, text: 'Hold the second ring for five waves' }],
      },
    ],
    rewards: reward(16, 'big'),
    talk: {
      accept: ['A wider ring, a wider hedge, wider trouble. The middle waves bring something big. Bigger than trouble.'],
      progress: ['When the elite comes, keep your back to the flame. The flame will watch it for you.'],
      turnin: ['Twice held. The stones are muttering your name. I have asked them to keep it down.'],
    },
  },
  {
    id: 'thornring_3',
    name: 'The Widest Ring',
    giver: 'ashby',
    kind: 'side',
    minLevel: 20,
    requires: ['thornring_2'],
    blurb: 'The last and widest ring of the Thornring. Hold it, and its heart will wake.',
    steps: [
      {
        text: 'Hold the third ring of the Thornring',
        where: 'thornring',
        objectives: [{ type: 'arena', ring: 3, text: 'Hold the third ring for five waves' }],
      },
    ],
    rewards: reward(19, 'epic'),
    talk: {
      accept: ['The widest ring. Past it, the stones say only one word, over and over. The word is “Queen”.'],
      progress: ['Hold. Hold. That is what the stones do. Be a stone for a while.'],
      turnin: ['Held. All three. Now the thorns are stirring at the heart of the ring. She is waking.'],
    },
  },
  {
    id: 'thornring_queen',
    name: 'The Thorn Queen',
    giver: 'ashby',
    kind: 'side',
    minLevel: 20,
    requires: ['thornring_3'],
    blurb: 'The Thorn Queen, heart of the Thornring, has woken. Face her in the ring.',
    steps: [
      {
        text: 'Face the Thorn Queen in the Thornring',
        where: 'thornring',
        objectives: [{ type: 'kill', elite: 'thornqueen', count: 1 }],
      },
    ],
    rewards: { ...reward(19, 'epic'), acorns: 400, items: [{ item: 'blackberry_tart', count: 3 }] },
    talk: {
      accept: [
        'Every hedge has a heart. This one has a queen. Roses for a crown, thorns for a temper.',
        'She does not hate you. She hates being woken. You will be waking her. So, in short: she hates you.',
      ],
      progress: ['She grows back what you cut. Cut faster than she grows.'],
      turnin: [
        'The ring is quiet and the roses are blooming. The stones say she is asleep again, and smiling.',
        'There. That is the last thing the stones had to tell me. I may take up knitting.',
      ],
    },
  },
];

// ---------------------------------------------------------------- level 20
const ALL_FIRES = Object.keys(FIRES) as FireId[];
const BOUNTY_ELITES: EliteId[] = [
  'burrbeard', 'brindle', 'gulper', 'rubblejack', 'bellwether',
  'snipwick', 'jennygreen', 'crackshot', 'stormcaller', 'longman', 'moonmother',
];

export const ENDGAME: QuestEntry[] = [
  {
    id: 'endgame_every_fire',
    name: 'Every Fire Above and Below',
    giver: 'wren',
    kind: 'side',
    minLevel: 20,
    requires: ['main_last_ember'],
    blurb: 'Every brazier, beacon, lantern and hearth in the hills and under them, lit.',
    steps: [{ text: 'Light every fire above and below', objectives: [{ type: 'light', fires: ALL_FIRES, text: 'Fires lit' }] }],
    rewards: { ...reward(19, 'epic'), acorns: 600 },
    talk: {
      accept: [
        'I’m meant to be doing nothing for a week. I’ve been making a list instead. Of every fire in the hills.',
        'Above and below. Every last one. Some are hiding. Lamplighters always know where. Off you go.',
      ],
      progress: ['There’s always one more. That’s the trouble with fires, and the fun.'],
      turnin: [
        'Every fire. Every single one. My gran’s gran never managed that. You’ve done the whole list.',
        'I’m going to frame it. The list, not you. Though I might frame you too.',
      ],
    },
  },
  {
    id: 'endgame_gold',
    name: 'Six Gold Medals',
    giver: 'fennick',
    kind: 'side',
    minLevel: 20,
    requires: ['main_last_ember'],
    blurb: 'Earn gold on any six courses, above the hills or below.',
    steps: [{ text: 'Earn gold on six courses', objectives: [{ type: 'course', medal: 3, count: 6, text: 'Gold medals' }] }],
    rewards: { ...reward(19, 'epic'), acorns: 500 },
    talk: {
      accept: ['Six golds. Any courses. Above, below.', 'I did one once. Then I sat down for a year.'],
      progress: ['How many? Hm. Keep at it.'],
      turnin: ['Six. Hm. Hm. I’m telling everyone.', 'That’s a lot of words for me. Feel honoured.'],
    },
  },
  {
    id: 'endgame_bounties',
    name: 'Every Bounty Elite',
    giver: 'dunmow',
    kind: 'side',
    minLevel: 20,
    requires: ['main_last_ember'],
    blurb: 'Bring down every gate elite and roaming elite on the bounty board again, for the inn’s grand trophy wall.',
    steps: [
      {
        text: 'Bring down every bounty elite',
        where: 'bounty_board',
        objectives: BOUNTY_ELITES.map((elite) => ({ type: 'kill' as const, elite, count: 1 })),
      },
    ],
    rewards: { ...reward(19, 'epic'), acorns: 800 },
    talk: {
      accept: [
        'I’m clearing the big wall for a Grand Trophy Board. One for every elite on the bounty notices.',
        'They’ve all come back, of course. Elites do. Like relatives at Midsummer. Go and see them all again.',
      ],
      progress: ['How’s the hunting? I’ve polished the hooks. They’re waiting. I’m waiting. The kettle’s waiting.'],
      turnin: [
        'All eleven! Up they go. Look at it. Folk will come from three valleys to see that wall.',
        'Drinks on the house for a month. My house. This house. You know what I mean.',
      ],
    },
  },
];
