// One short intro quest per course: run it once.
import { COURSES } from '../../../data/roster';
import type { CourseId, NpcId, PoiId } from '../../../data/roster';
import type { Line, QuestEntry } from './define';
import { reward } from './xp';

interface CourseIntro {
  course: CourseId;
  giver: NpcId;
  minLevel: number;
  requires?: string[];
  where?: PoiId;
  accept: Line[];
  progress: Line[];
  turnin: Line[];
}

const INTROS: CourseIntro[] = [
  {
    course: 'archery',
    giver: 'pip',
    minLevel: 1,
    where: 'archery_green',
    accept: [
      'Hello! I’m Pip, I keep the Archery Green. Straw butts, wicker birds, hay wheels. Sixty seconds. Go!',
      'Well, not go yet. Go when you’re ready. Then go very fast.',
    ],
    progress: ['Step up to the line whenever you like. The birds don’t mind waiting. They’re wicker.'],
    turnin: ['You hit a wheel! A rolling one! I’ve put your score on the board. Come back and beat it.'],
  },
  {
    course: 'millrace',
    giver: 'miller',
    minLevel: 2,
    where: 'mill_pond',
    accept: [
      'Ever ridden a barrel? No? Splendid! Climb in at the mill pond, over the weir, into the pool. Simple.',
      'Hold your nose at the weir. Everybody forgets. Everybody regrets.',
    ],
    progress: ['Barrel’s waiting by the pond. It’s a good barrel. Mostly watertight.'],
    turnin: ['Ha! You came out the right way up! Well, eventually. Same time next week?'],
  },
  {
    course: 'boarrun',
    giver: 'bryony',
    minLevel: 2,
    requires: ['main_meadow_wakes'],
    where: 'boar_paddock',
    accept: [
      'The Boar Run! Three laps on my loaner, Parsnip. Hedges, walls, the ford. Hold on with your knees.',
      'Parsnip knows the way. You just have to not fall off. Most people manage two laps of that.',
    ],
    progress: ['Parsnip’s saddled. He’s eating the saddle, actually. Hurry.'],
    turnin: ['Three laps and you’re still on him! Parsnip likes you. I can tell, he’s only bitten you twice.'],
  },
  {
    course: 'canopy',
    giver: 'teasel',
    minLevel: 4,
    requires: ['main_wick_missing'],
    where: 'canopy_walk',
    accept: [
      'When I was a girl we used to run the Canopy Walk, rope bridge to ladder, through the crowns of the oaks.',
      'My knees say I can’t now. My heart says go and do it for me. My heart’s louder.',
    ],
    progress: ['Hold the ropes, not the leaves. Leaves aren’t loyal.'],
    turnin: ['You’ve twigs in your hair and a grin on your face. That’s exactly how I came home. Every time.'],
  },
  {
    course: 'toadstool',
    giver: 'burdock',
    minLevel: 5,
    requires: ['main_way_down'],
    accept: [
      'The Toadstool Drop. A shaft, caps all the way down. Bounce, bounce, bottom. Quicker than my lift. Rude.',
      'Don’t miss a cap. Missing a cap is the slow way down. Also the loud way.',
    ],
    progress: ['Top of the shaft is past the market. Follow the smell of mushrooms. More mushrooms than usual.'],
    turnin: ['Down already? Faster than my lift. I’ll pretend I didn’t see. Lift has feelings.'],
  },
  {
    course: 'stones',
    giver: 'sedge',
    minLevel: 7,
    requires: ['main_thistle_tusk'],
    where: 'stepping_stones',
    accept: ['Stepping Stones. They sink if you stand still. Like most things in a bog. Like me.', 'Across and back.'],
    progress: ['Don’t stop. That’s it. That’s the advice.'],
    turnin: ['Made it. Mostly dry. Better than most.'],
  },
  {
    course: 'drift',
    giver: 'fennick',
    // the Leap is up on Beacon Ridge, past the Bellwether and the rams: a ridge-band hero's run
    minLevel: 13,
    requires: ['main_thistle_tusk'],
    where: 'drift_start',
    accept: [
      'Thistledown Drift. Off the Leap, through the ribbon hoops, down to the pond.',
      'Long way. Wind does most of it. You do the rest.',
    ],
    progress: ['Leap’s on the ridge. Go high. Fall slow.'],
    turnin: ['Saw you splash down in the pond. Ducks were cross. Good drift.'],
  },
  {
    course: 'rafts',
    giver: 'nettle',
    minLevel: 8,
    requires: ['main_way_down'],
    where: 'drowned_steps',
    accept: [
      'Reed-raft race. Through the flooded halls, round the pillars, under the arch. Don’t touch the walls.',
      'Walls sink rafts. Rafts are my job. So walls are my enemy. Avoid my enemy.',
    ],
    progress: ['Raft’s ready. It’s my best one. Don’t tell the others.'],
    turnin: ['You brought it back in one piece! One piece! Do you know how rare that is?'],
  },
  {
    course: 'quarryrun',
    giver: 'flint',
    minLevel: 10,
    where: 'quarry_floor',
    accept: [
      'The Quarry Run. Down the face by rope lift and swing, and back up by bucket. We used to do it for lunch.',
      'Well. To get to lunch. It was a long way to the pie.',
    ],
    progress: ['Grab the rope, step off, trust the knots. I tied them. Forty years ago. Fine knots.'],
    turnin: ['Down and up! You’d have made a grand quarryman. Pie’s on me. I don’t have any pie. Imagine it.'],
  },
  {
    course: 'updraft',
    giver: 'morel',
    minLevel: 12,
    requires: ['main_glowworm_sky'],
    where: 'updraft_hall',
    accept: [
      'Warm air comes up from the deep vents. Thistledown flies down here too. Up and round and round.',
      'Ride it once. The herd will watch. Don’t mind them. They’re shy. So am I.',
    ],
    progress: ['The vents are warmest at the middle. Start there. Up is the easy bit.'],
    turnin: ['You flew under the hills! The herd swirled. I swirled a bit too, inside.'],
  },
  {
    course: 'swings',
    giver: 'morel',
    minLevel: 12,
    requires: ['main_glowworm_sky'],
    where: 'root_swings',
    accept: [
      'Across the chasm the old roots hang down. Swing from one to the next. The glowworms light the way.',
      'Don’t look down. There is a down. It is far.',
    ],
    progress: ['Let go at the top of the swing. Not the bottom. The bottom is the wrong top.'],
    turnin: ['Across! The roots say you’re light on your hands. That’s a compliment, from roots.'],
  },
  {
    course: 'crag',
    giver: 'hobb',
    minLevel: 13,
    where: 'hobs_crag',
    accept: [
      'Hobb’s Crag! Root holds and ledges, a squeeze cave, a bench at the top. Hobb’s bench. You may sit on it once.',
      'Climb it. Hobb will count. Hobb counts well up to a hundred and fairly well after.',
    ],
    progress: ['Up is that way. Hobb is pointing. You can’t see Hobb pointing. Trust it.'],
    turnin: ['You sat on Hobb’s bench! It is warm now. Hobb will sit on it later and think of you.'],
  },
  {
    course: 'tumbledown',
    giver: 'ashby',
    minLevel: 16,
    requires: ['main_great_barrow'],
    where: 'tumbledown',
    accept: [
      'The Tumbledown: see-saw logs, a ball run of hollow logs, and stones that open a barrow door if pressed in order.',
      'The ancients built it for fun. People forget that ancients had fun. They had a great deal of it.',
    ],
    progress: ['Press the stones in the order the logs fall. That is the riddle. That was also the answer.'],
    turnin: ['The barrow door opened, and inside was… another way out. The ancients had a sense of humour.'],
  },
];

export const COURSE_QUESTS: QuestEntry[] = INTROS.map((c) => ({
  id: `course_${c.course}`,
  name: COURSES[c.course].name,
  giver: c.giver,
  kind: 'course',
  minLevel: c.minLevel,
  requires: c.requires,
  blurb: COURSES[c.course].blurb,
  steps: [{ text: `Finish ${COURSES[c.course].name}`, where: c.where, objectives: [{ type: 'course', course: c.course }] }],
  rewards: reward(c.minLevel, 'small'),
  talk: { accept: c.accept, progress: c.progress, turnin: c.turnin },
}));
