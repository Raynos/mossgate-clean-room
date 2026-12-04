// Idle barks for every NPC. Stages are in story order: the last one whose
// flag (and quest) is satisfied wins.
import type { NpcId } from '../../../data/roster';
import type { GreetingSet } from '../dialogue';

export const GREETINGS: Record<NpcId, GreetingSet> = {
  wren: {
    // before the first flame you have nothing to keep out of the wind
    lines: [
      'Morning. Well. First light. Same thing, round here, for about a hundred years.',
      'You’ll be the one who answered my note. Good. Come here, I’ve something for you.',
    ],
    after: [
      {
        flag: 'got_first_flame',
        lines: [
          'Morning. Well. First light. Same thing, round here, for about a hundred years.',
          'Got your flame? Keep it out of the wind and away from Fennick’s eyebrows.',
          'A lamplighter’s job is never done. Mostly because the sun never comes up.',
        ],
      },
      { flag: 'morning_broke', lines: ['The sun! On my face! I keep standing in it like a cat.', 'I’ve nothing to light. I don’t know what to do with my hands.'] },
      { flag: 'mistfall_begun', lines: ['Cold again. I don’t like it. The kettle doesn’t like it.', 'Four beacons. You can do it. You’ve done it before.'] },
      { flag: 'mistfall_ended', lines: ['Morning’s back. I’m not taking it for granted ever again.', 'Something under us is cross. We’ll deal with it. Tea first.'] },
      { flag: 'old_hush_beaten', lines: ['Hello, lamplighter. I’m on holiday. This is my holiday face.', 'Old Hush is snoring. I can feel it through the floor. It’s rather nice.'] },
    ],
  },
  teasel: {
    lines: [
      'You look peaky. Have a cake. Have two. Have you eaten? You haven’t. I can tell.',
      'Wipe your feet, dear. Not here, there’s no mat. Just in general. As a habit.',
      'My hens won’t lay in this gloom. They’re sulking. I’m sulking with them.',
    ],
    after: [
      { flag: 'morning_broke', lines: ['The hens are laying! Six eggs! Six! I nearly fainted on the step.', 'Sunshine on my washing at last. It smells of sunshine. You can’t buy that.'] },
      { flag: 'mistfall_begun', lines: ['Mist on my washing again. And just after I’d done the whites.', 'You go and sort it out. I’ll keep the oven warm.'] },
      { flag: 'old_hush_beaten', lines: ['There’s my lamplighter! I told the hens about you. They were impressed.', 'Sit down. You’ve saved the world, you can manage a cake.'] },
    ],
  },
  fennick: {
    lines: ['Hm.', 'Morning. Allegedly.', 'Boars are restless. So’s the weather. So am I.'],
    after: [
      { flag: 'morning_broke', lines: ['Sun. Hm. Good.', 'Boars are lying in it like pigs. Which they nearly are.'] },
      { flag: 'mistfall_begun', lines: ['Mist. Back. Hm. Not good.', 'Herd’s spooked. Go on. Fix it.'] },
      { flag: 'old_hush_beaten', lines: ['Well done.', 'That’s all. Well done. Hm.'] },
    ],
  },
  ashby: {
    lines: [
      'The stones speak to those who listen. Mostly about moss. Sometimes about weather.',
      'What has a face but no mouth, and talks all day? A stone. Or a clock. Stones are older.',
      'I read the stones. The stones read me. We are both slow readers.',
    ],
    after: [
      { flag: 'morning_broke', lines: ['The stones are warm. They like it. One of them is purring. Do not tell anyone.'] },
      { flag: 'mistfall_begun', lines: ['Hear them hum? The stones are frightened. So, a little, am I.', 'The deep has turned over. Four lights will turn it back.'] },
      { flag: 'old_hush_beaten', lines: ['The stones are quiet now. Not hushed. Content. There is a difference.', 'The last stone I read said only “good”. Then “moss”. Order restored.'] },
    ],
  },
  marigold: {
    lines: [
      'Blades, bows and burny things! Step up, step up, everything’s painted, some of it’s sharp.',
      'New stock comes in as you grow. Not because I’m waiting. I’m just very well organised.',
      'That staff of Wren’s is lovely. But have you considered something heavier and more expensive?',
    ],
    after: [
      { flag: 'morning_broke', lines: ['Sunshine makes the paint pop! Prices are the same. Mostly.'] },
      { flag: 'old_hush_beaten', lines: ['The hero of the hills, at my cart! Can I paint your face on the side? Small fee. For me.'] },
    ],
  },
  maeve: {
    lines: [
      'Kiln’s hot. Always hot. I’ve not let it go out in twenty years. Snuffers won’t come near it.',
      'Bring me a weapon and I’ll make it burn hotter. Bring me a kettle and I’ll mend it. Bring me cake and I’ll smile.',
      'Smoke in my eyes. Not crying. Never crying.',
    ],
    after: [
      { flag: 'mistfall_begun', lines: ['Mist wants my kiln. Mist can’t have my kiln.'] },
      { flag: 'old_hush_beaten', lines: ['Heard you lit the oldest fire there is. I’d like a look at that hearth. Professional interest.'] },
    ],
  },
  bryony: {
    lines: [
      'Mind Parsnip, he bites. Not hard. Affectionately. Mostly.',
      'A boar’s not a pony. A pony goes where you say. A boar goes where it’s going, and you come too.',
    ],
    after: [
      { flag: 'boar_tamed', lines: ['Your boar’s in the sty, eating everything. He’s perfect.', 'Need a ride? Your lad’s saddled. Well. He’s eaten the saddle. He’s ready.'] },
      { flag: 'old_hush_beaten', lines: ['The boars knew, you know. They all stood up at once and grunted. That was for you.'] },
    ],
  },
  osier: {
    lines: [
      'Baskets! Bigger baskets carry more. That’s the whole of basketry, really. That and willow.',
      'Your pack looks full. Your pack always looks full. Have you thought about a bigger one?',
    ],
    after: [{ flag: 'old_hush_beaten', lines: ['I wove a basket shaped like a sleeping Old Hush. It holds apples. Very calmly.'] }],
  },
  dunmow: {
    lines: [
      'Welcome to the Kettle and Wick! Sit by the hearth. Mind the dog. We don’t have a dog. Mind it anyway.',
      'Trophies on the wall, tea on the hob. That’s an inn.',
      'Bounty board’s by the gate. Bring me a first kill and I’ll hang the trophy myself.',
    ],
    after: [
      { quest: 'side_kettle_dent', lines: ['Hear her whistle? B flat, sweet as anything. Thanks to you.', 'Tea’s on. Real tea, in a real kettle.'] },
      { flag: 'old_hush_beaten', lines: ['A toast! To the lamplighter! Everyone, cups up. Mind the hearth.'] },
    ],
  },
  tuft: {
    lines: ['Hello. Tuft is small. Tuft is mossy. Tuft trades.', 'Shiny things for Tuft? Tuft has nice things back.'],
    after: [
      { quest: 'side_tuft_hat', lines: ['Tuft has hat. Hat is good. You are good.'] },
      { flag: 'old_hush_beaten', lines: ['Everything is warm. Tuft is warm. Tuft is happy. That is all Tuft has to say.'] },
    ],
  },
  pip: {
    lines: [
      'Hello! Want to shoot? Of course you want to shoot! Everybody wants to shoot!',
      'Wicker birds today. Hay wheels tomorrow. Well, also today. Everything’s always on.',
    ],
    after: [{ flag: 'morning_broke', lines: ['I can see the far butts! In actual daylight! My scores are going to be enormous!'] }],
  },
  hobb: {
    lines: ['Hobb sees you. Hobb sees everything, from up here.', 'The crag is Hobb’s. The view is everyone’s. Hobb is generous like that.'],
    after: [
      { flag: 'morning_broke', lines: ['Hobb watched the morning come from the bench. Hobb sighed six times. A record.'] },
      { flag: 'old_hush_beaten', lines: ['From up here Hobb can see the whole zone lit. Hobb is sighing right now. Listen.'] },
    ],
  },
  sedge: {
    lines: ['Ferry’s a penny. Or a story.', 'Bog’s quiet today. That’s when you worry.', 'Mind the stones. They sink.'],
    after: [
      { flag: 'wheel_seen', lines: ['Saw the wheel, did you? Big, isn’t it. Never stops. Like me.'] },
      { flag: 'old_hush_beaten', lines: ['You owe me a story. That one’ll do. Ferry’s free. Today.'] },
    ],
  },
  flint: {
    lines: [
      'Last quarryman, that’s me. Talk to the stone, the stone talks back. Usually by falling on you.',
      'Mind the face. Rock’s been loose since the Giant went quiet.',
    ],
    after: [
      { quest: 'main_unfinished_giant', lines: ['Look at the old fellow, beacon on his head like a candle on a cake.'] },
      { flag: 'old_hush_beaten', lines: ['Might finish carving the Giant. Might not. He looks happy unfinished.'] },
    ],
  },
  miller: {
    lines: [
      'Flour everywhere! Mind your boots. Mind your hair. Too late. You’re a ghost now.',
      'Wheel turns, stones grind, bread rises. Sometimes I do too.',
    ],
    after: [{ flag: 'morning_broke', lines: ['Sun on the mill pond! The barrels are positively eager this morning.'] }],
  },
  rootwhistle: {
    lines: [
      'Hm-hm. Up-top walks down. Down here walks up. All of us walk round.',
      'Sit, sprout. Floor is honest. Chairs lie.',
      'A lantern tells where you are. A hearth tells who you are. Hear me sideways.',
    ],
    after: [
      { flag: 'morning_broke', lines: ['Your morning came through the roof-roots. We felt it. Warm in the toes.'] },
      { flag: 'mistfall_begun', lines: ['The deep rolled over. Even the floor is uneasy. Go up, sprout. Light it back.'] },
      { flag: 'old_hush_beaten', lines: ['The bottom of everything is warm again. We will tell it to our sprouts, and theirs, sideways.'] },
    ],
  },
  glim: {
    lines: [
      'Lanterns! Lovely lanterns! Lanterns for every mood, including gloomy!',
      'Buy two, get one. Wait, that’s just buying two. Buy three, then.',
    ],
    after: [{ flag: 'old_hush_beaten', lines: ['Hero discount! Five percent! No, three. Four. Let’s say four and a hug.'] }],
  },
  burdock: {
    lines: ['Up or down? Lift goes both. Never sideways. I asked it once.', 'Hold the rail. The rail holds back. Fair.'],
    after: [
      { flag: 'rootlift_unlocked', lines: ['She’s awake, the lift. Creaky, but awake. Like me.'] },
      { flag: 'old_hush_beaten', lines: ['Free rides for the lamplighter, forever. Burdock says so. Burdock is the lift.'] },
    ],
  },
  nettle: {
    lines: ['Rafts. Rafts are my business. Business is wet.', 'Don’t touch that one, it’s drying. Don’t touch that one, it’s sinking.'],
    after: [{ flag: 'old_hush_beaten', lines: ['Fine. You’re a hero. I’ll name a raft after you. A small raft. A good one.'] }],
  },
  morel: {
    lines: ['Shh. They’re listening. The herd. Glowworms. Shh.', 'Hello. Sorry. Hello. I don’t get many visitors. Hello.'],
    after: [
      { flag: 'glowworm_sky_seen', lines: ['They still talk about the swirl. Well. Glow about it.'] },
      { flag: 'old_hush_beaten', lines: ['The herd is shining like it’s a party. Is it a party? I think it’s a party.'] },
    ],
  },
};
