// The zone channel's lines: data with tags, chosen by director.ts. Every line
// is Mossgate's own, in the game's voice. Templates fill from the happening:
// {fire} {foe} {rare} {elite} {place} {hint} {zone} {level}.
import type { ZoneId } from '../../data/roster';
import type { Temper } from './people';

export type Topic =
  | 'banter' | 'night' | 'rain' | 'dry' | 'mist' | 'morning'
  | 'fire' | 'beacon' | 'rare' | 'lfg' | 'tip'
  | 'won' | 'fled' | 'ding' | 'grats' | 'zone' | 'leave' | 'back' | 'folk';

export interface LineDef {
  id: string;
  topic: Topic;
  text: string;
  /** the levels it is for (a line about the downs is not for a level 2) */
  band?: readonly [number, number];
  /** only heard by someone in (or speaking from) this country */
  zone?: ZoneId;
  /** said by this one of the folk */
  folk?: string;
  /** said by someone of this temper (any, if unset) */
  temper?: readonly Temper[];
}

const M = [1, 3] as const, T = [4, 6] as const, B = [7, 9] as const, Q = [10, 12] as const, R = [13, 15] as const, D = [16, 18] as const;
const out: LineDef[] = [];
const add = (topic: Topic, lines: string[], tags: Omit<LineDef, 'id' | 'topic' | 'text'> = {}): void => {
  for (const text of lines) out.push({ id: `${topic}${out.length}`, topic, text, ...tags });
};

// ---------------------------------------------------------------- talk on the road, by band
add('banter', [
  'Anyone else think the mosslings are just shy? One waited for me to tie my boot before it bit.',
  'Burrbacks roll downhill faster than I do. Learned that twice.',
  'If you see a hat in the millpond, it’s mine. Leave it. The ducks have plans for it.',
  'Meal Tom says the wheel turns sweeter with a fire lit nearby. I think he just likes the company.',
  'First brazier I ever lit, I cried a little. Smoke in the eye. Mostly smoke.',
  'Is it rude to thank a mossling after you’ve beaten it? I’ve been doing it anyway.',
  'Pip Fletcher says my aim is ‘brave’. I don’t think that’s praise.',
  'Found a four-leaf clover by the stile. Then a burrback sat on it.',
], { band: M, zone: 'meadow' });
add('banter', [
  'Snuffers keep pinching my light in the thicket. I carry two candles now, out of spite.',
  'The Great Oak creaks when you sit under it. As if it’s about to say something and thinks better of it.',
  'Thornhounds don’t bark. That’s the worst thing about them.',
  'Lost a sleeve to the brambles by the dell. It’s yellow, and very sorry for itself.',
  'Walked the Canopy Walk today. Didn’t look down. Did look down. Regretted it.',
  'The toadstools in the dell glow when nobody’s watching. I watched. They glowed anyway.',
], { band: T, zone: 'thicket' });
add('banter', [
  'Wisp-light in the bog. Don’t follow it, whatever it promises.',
  'Sedge ferried me over for a song. A bad song. He charged me double.',
  'Bogtoads have the patience of stones. Then suddenly they don’t.',
  'My boots have been wet since Tuesday. I’ve decided this is who I am now.',
  'The causeway sings when the wind’s right. Sounds like somebody’s grandmother.',
], { band: B, zone: 'bog' });
add('banter', [
  'Cobbles are slow, but so is getting up after one hits you.',
  'Flint Harrow says the Giant’s still asleep. He said it a bit quickly.',
  'Pelters throw better than I do. I’ve stopped taking it personally.',
  'Climbed the Giant’s knee today. He didn’t notice. Rude, really.',
  'Quarry dust in my teeth, my hair and somehow my letters home.',
], { band: Q, zone: 'quarry' });
add('banter', [
  'Wind on the ridge took my hat to the next valley. Godspeed, hat.',
  'Gale crows come out of the sun. Keep your back to it and your head down.',
  'Tor rams don’t turn. Step aside and you’ve won half the fight.',
  'Hobb says the crag’s an easy climb. Hobb has hands like roots.',
  'From the saddle you can see the whole Hollow. It looks like a teacup someone left out.',
], { band: R, zone: 'ridge' });
add('banter', [
  'The barrows hum when it rains. Don’t hum back.',
  'Stone Wardens are terribly polite until you step on their grass.',
  'The Long Man walked past me at dusk and didn’t look down. I’ve never been so glad to be short.',
  'Bogles on the downs carry bronze. Older than the Hollow, I’d wager.',
  'If the Thornring’s open, I’m not. Ask me tomorrow.',
], { band: D, zone: 'downs' });
// for anyone, anywhere
add('banter', [
  'Dunmow’s stew tonight is ‘brown’. That’s all he’d tell me.',
  'Who keeps leaving acorns on the shrine steps? Tuft says it isn’t him. Tuft is lying.',
  'Bryony’s boars know my face now. One of them winks.',
  'Marigold Quill sold me a sword and a story. The story was better.',
  'Osier says a good basket holds more than you put in. I think she means soup.',
  'Every lamp lit is a step the dark has to take back. Old Ashby said that. Then he asked for his pipe.',
  'Never trust a mossling in a hat.',
  'Anyone got a spare wick? Mine’s gone shy.',
  'The pond geese have chased me twice today. I’m keeping count. They aren’t.',
  'Granny Teasel gave me a job and a biscuit. The biscuit was harder.',
  'If anyone finds a left glove, brown, slightly chewed, it was like that when I lost it.',
  'Wren Tallow walked past and every lamp on the green leaned towards her. I saw it.',
  'There’s a song about this valley. Nobody knows the second verse, so we sing the first one twice.',
  'Tried to pay Tuft in buttons. He accepted, which worries me.',
  'Does anyone know a cure for boar-breath? Asking for my whole cloak.',
  'The Kettle and Wick has a new stool. It wobbles exactly like the old one.',
  'I’ve named my lantern. I’m not telling you what. It’s Gerald.',
  'Somebody’s carved ‘M.Q. loves soup’ on the bounty board. I have suspicions.',
  'Fennick’s boars got into the turnips again. Nobody is surprised, least of all the turnips.',
  'Lit my pipe off a brazier. Felt like a thief. A warm thief.',
  'You can tell who’s been in the bog by the smell. Hello, everyone at the inn.',
  'Has the moss always grown on the north side of the wall, or is it just being contrary?',
  'Remember to sit down now and then. The road will still be there. It’s very patient.',
  'Saw a hedgehog wearing an acorn cup as a hat. I’ll not be taking questions.',
  'The well bucket has a hole in it. Has had for years. We like it that way.',
  'I put my boots by the fire to dry and now they’re slightly too small. Or my feet grew.',
  'Somebody hum something cheerful. The quiet’s getting thick.',
  'Wren says every fire you light is a letter to the dark saying ‘not here, thank you’.',
  'Dunmow’s cat sat on my map and now the thicket has a pawprint on it. Seems right, honestly.',
  'Bounty board wants someone to ‘sort the mosslings out’. Sort them into what?',
]);
add('banter', [
  'Burrback quills make good pipe-cleaners. Don’t tell the burrbacks.',
  'Got lost between the Hollow and the stile. There is one road. I don’t want to talk about it.',
  'Mosslings smell faintly of rain and mischief.',
  'Meal Tom gave me a loaf for fetching his hat out of the race. Best day of my life so far.',
  'Burrbeard’s on the west road again, fat as a hedge. I’m waiting till I’m taller.',
], { band: [1, 5] });
add('banter', ['Old Ashby read my stones. He said ‘hmm’. Just ‘hmm’.', 'Has anyone actually been to the bottom of the Long Stair? Asking for a nervous friend. Me.'], { band: [10, 20] });
add('banter', ['Is it true the first brazier was lit with a sneeze? Granny Teasel swears it was.', 'Just bought my first proper boots. I keep looking down at them.'], { band: [1, 6] });
add('banter', ['Ah, I remember my first mossling. Fierce little thing. I still have the bite mark.'], { band: [1, 4], temper: ['kindly', 'stoic', 'dreamy', 'loud', 'terse'] });

// ---------------------------------------------------------------- the hour and the weather
add('night', [
  'Stars out over the Hollow. Someone’s left the inn door open; you can smell the stew from the gate.',
  'Night’s the time for indoors. And for the second bowl.',
  'Keep to the lit roads tonight, friends. The dark’s thicker between the fires.',
  'Owls are out. One of them looked at me like it knew my name.',
  'The braziers look like a string of beads from the hill. Somebody’s been busy.',
]);
add('morning', [
  'Morning, all. Wren’s up already; she’s always up already.',
  'Dew on everything. Even on me. I slept by the stile.',
  'Sun’s up. The mosslings are yawning. So am I.',
]);
add('rain', [
  'Rain. Of course it’s rain. The braziers hiss, but they hold.',
  'Inn’s full of wet cloaks and steam. Smells like a dog that reads.',
  'Rain’s coming in sideways off the ridge. I’m going in sideways to the inn.',
  'Good rain for the moss, Osier says. Bad rain for my socks, I say.',
]);
add('dry', ['Rain’s passed. Everything smells of moss and second chances.', 'Sun’s out again. My cloak is steaming like a pudding.', 'And there’s the sun. The puddles look very pleased with themselves.']);
add('mist', ['Mist coming down off the hills. Stay near a light till it lifts.', 'Can’t see my own feet. Can hear something else’s. Heading for a fire.', 'Mistfall. If you hear your name called from the reeds, it isn’t us.']);

// ---------------------------------------------------------------- happenings
add('fire', [
  'The {fire}’s lit! Saw it catch from up the road.',
  'Someone’s woken the {fire}. Good hands, whoever you are.',
  'The {fire}, burning again! Hasn’t been that bright since my gran’s day.',
  'Look at that, the {fire}! That’s the road safe for a while.',
  'Bless whoever lit the {fire}. My toes had given up.',
  'Was that the {fire}? I felt it go up from here.',
  'There goes the {fire}. The land wakes where you walk, lamplighter.',
  'Light at the {fire}! Three cheers. Well, one. I’m tired.',
  'The {fire}, lit! I’m going to go and stand very near it.',
  'Anyone else see the {fire} go up? Grass is greener already.',
]);
add('beacon', ['The {fire}! You can see it from the whole valley.', 'Beacon’s up on {fire}. That’s a sight to sit down for.', 'Someone lit the {fire}. I can read my map by it from here.']);
add('rare', [
  '{rare} spotted near {place}! Anyone close?',
  'Just saw {rare} by {place}. Didn’t stop to argue.',
  'Heads up: {rare}’s about, out by {place}.',
  'Is that {rare} near {place}? That shine is hard to miss.',
  '{rare} by {place}. If you want it, run.',
]);
add('lfg', [
  'Looking for a group for {elite}, near {place}. Bring something heavy.',
  'Anyone up for {elite}? I tried alone. Twice. Never again.',
  'Need two for {elite}. I have soup.',
  '{elite} at {place} again. Who’s in?',
  'LFG {elite}. I’ll hold its attention; you hold the rest.',
]);
add('tip', [
  'Tip for anyone in {zone}: {hint}',
  'Heard a rumour, for what it’s worth. {hint}',
  'Psst. {hint} Don’t say I told you.',
  'Ashby told me this, and I’ll tell you: {hint}',
  'Treasure talk from the inn: {hint}',
  'If you’re poking about {zone}: {hint}',
]);
add('won', [
  'Another {foe} down. They do keep coming.',
  'Got that {foe}! Mostly on purpose.',
  '{foe} sorted. My elbow less so.',
  'Ha! That {foe} won’t trouble the road again.',
  'One {foe} fewer. You’re welcome, road.',
  'That {foe} had a good swing on it. Not good enough.',
  'Down goes the {foe}. Somebody note the time.',
]);
add('fled', [
  'Retreating! Strategically! That {foe} was bigger close up.',
  'Note to self: one {foe} at a time.',
  'Off to the nearest fire. The {foe} can keep the field.',
  'I’m fine. My dignity is somewhere near the {foe}.',
  'That {foe} wins this round. I win the running.',
]);
add('ding', ['Level {level}! Drinks are on me. Small drinks.', 'Ding! {level}. Feels much the same, but taller.', 'Just turned {level}. Somebody tell Dunmow.', '{level}! I knew those mosslings were good for something.']);
add('grats', [
  'Grats on {level}, lamplighter!',
  'Level {level}! The Hollow’s proud of you.',
  'Well done on {level}. Don’t let it go to your boots.',
  '{level} already? I’m still finding my feet.',
  'Congratulations, lamplighter. {level} suits you.',
]);
add('zone', [
  'New face in {zone}. Wave if you need a hand.',
  'Welcome to {zone}, lamplighter. Mind your step; it minds yours.',
  'Lamplighter’s in {zone}! Things will be brighter by supper.',
]);
add('leave', ['Heading out past the gates for a while. Keep the lamps lit.', 'Off over the hill. If I’m not back by the new moon, I’ve found a better inn.', 'Taking the long road out. Save me a stool.']);
add('back', ['Back! The world outside’s much the same. Wet, mostly.', 'Home again. Did I miss anything? Besides supper.', 'Back through the gate. It’s good to see the Hollow from this side.']);

// ---------------------------------------------------------------- the folk, on the same channel
add('folk', ['The Kettle and Wick’s open. Stew’s on, stools are free, feet up.', 'Whoever borrowed my good ladle, I’d like it back before supper.'], { folk: 'dunmow' });
add('folk', ['New blades on the table. Come and look before somebody else buys them all.'], { folk: 'marigold' });
add('folk', ['Boars are fed and brushed. One of them is sulking; ignore him.'], { folk: 'bryony' });
add('folk', ['If anyone’s passing the stile, I’ve a job wants doing. And biscuits.'], { folk: 'teasel' });
add('folk', ['Has anyone seen a boar with a white ear? He wandered off after breakfast.'], { folk: 'fennick' });
add('folk', ['Every fire counts. Thank you, all of you.'], { folk: 'wren' });
add('folk', ['Archery Green’s open. Bring arrows; leave your pride at the stile.'], { folk: 'pip' });
add('folk', ['Wheel’s turning, flour’s on. Mind the ducks.'], { folk: 'miller' });
add('folk', ['Kiln’s hot. Bring me charcoal and I’ll bring your blade up.'], { folk: 'maeve' });

export const LINES: readonly LineDef[] = out;

// ---------------------------------------------------------------- quick replies
export type QuickId = 'wave' | 'thanks' | 'where' | 'hand' | 'joke' | 'news';
export interface Quick { id: QuickId; label: string }
export const QUICK: readonly Quick[] = [
  { id: 'wave', label: 'Wave' },
  { id: 'thanks', label: 'Thanks!' },
  { id: 'where', label: 'Where is…?' },
  { id: 'hand', label: 'Need a hand?' },
  { id: 'joke', label: 'Tell a joke' },
  { id: 'news', label: 'Any news?' },
];

/** What the hero says for each (a joke is picked from the jokes). {place} is where they ask after. */
export const MINE: Record<Exclude<QuickId, 'joke'>, string> = {
  wave: '*wave*',
  thanks: 'Thanks, friend!',
  where: 'Which way to {place}?',
  hand: 'Anyone need a hand?',
  news: 'Any news?',
};
/** The hero's follow-up while a sighting is fresh, and what the one who saw it says back. {side} is where it was by
 *  the named place ("just north of", "right by"); {dir} and {dist} are from where the hero stands. */
export const SEEN_ASK = 'Where did you last see {rare}?';
export const SEEN_LABEL = 'Where was it?';
export const SEEN: readonly string[] = [
  '{rare}? {side} {place}. From you that’s {dir}, {dist} or so. It was nosing off through the grass when I left.',
  'Last I saw, it was {side} {place}: {dir} of you, {dist}. Step quick, it doesn’t sit still.',
  '{side} {place}, not two minutes gone. Head {dir}, {dist}, and look for the shine.',
  'I had it {side} {place}. {dir} from where you are, {dist} or so. Mind the company it keeps.',
];
export const JOKES: readonly string[] = [
  'Why don’t snuffers go to parties? They put a damper on everything.',
  'What do you call a mossling with no moss? A ling.',
  'How many lamplighters does it take to light a brazier? One, but she’ll tell you about it all evening.',
  'Why was the bogtoad so cheerful? It ate whatever was bugging it.',
  'What did the brazier say to the wick? You light up my life.',
  'Why did the cobble cross the quarry? It hasn’t yet. Give it a week.',
  'What’s a thornhound’s favourite game? Fetch. Your leg.',
  'Why did the wisp fail its lessons? It kept going out.',
];

/** How they answer. {place} {dir} {dist} {news} {foe} fill in. A line starting with * is an action, not words. */
export const ANSWERS: Record<QuickId, string[]> = {
  wave: ['*waves back*', 'Hullo there!', 'Oh, hello! Nice lantern.', 'A wave! Haven’t had one of those since Tuesday.', '*tips a hat*', 'Hail, lamplighter!', '*waves with both arms, a bit too much*', 'Well met!'],
  thanks: ['Any time.', 'Don’t mention it. Really, don’t; I’ll get a reputation.', 'Thank the fires, not me.', 'You’d do the same. You have done the same, I think.', 'No trouble at all.', 'Pass it on, lamplighter.', 'For you? Always.'],
  where: [
    '{place}? Head {dir}, {dist} or so. Can’t miss it.',
    'That’s {dir} of here, {dist} or so. If you reach water, you’ve gone too far. Unless it’s meant to be water.',
    '{dir}, {dist}. Follow the road where you can.',
    'Ooh. {dir}, I think. Maybe {dist}. Ask a mossling if you get lost; it won’t answer, but it passes the time.',
    'Go {dir}, {dist}. Keep the sun on your cheek and your lamp lit.',
    '{place}? {dist}, off to the {dir}. Wave as you pass.',
  ],
  hand: ['Kind of you! I’ve got this one, but stay close.', 'Thanks, but I’m only resting my legs.', 'If you see a spare wick, that’d do it.', 'Bless you. I’m just waiting on Dunmow’s stew.', 'Not today, but I’ll shout if I’m in a pickle.', 'Always glad of company on the road.', 'I’m all right. The road’s quieter since you came.'],
  joke: ['Ha! I’m telling Dunmow that one.', '*groans*', 'That’s terrible. Tell it again at the inn.', '*laughs into a sleeve*', 'I’ll be thinking about that all the way to the ford.', 'My gran told that one. Better.', 'Oh no. Oh, that’s good. No, it’s bad. It’s good.', '*snorts*'],
  news: ['Last I heard, {news}.', 'Only that {news}.', 'Well, {news}. That’s the talk at the inn.', 'They say {news}.', 'Word on the road: {news}.'],
};
/** Said when someone asked for a hand is in a fight. */
export const BUSY: readonly string[] = ['Little busy! Ask me after!', 'Yes! No! Hold that thought!', 'Not now, this {foe}’s got opinions!'];
/** Said when there is no news at all. */
export const NO_NEWS: readonly string[] = ['Quiet as a moth’s footstep. Which worries me.', 'Nothing yet. Light something and there will be.', 'Not a whisper. Dunmow says it’s the calm before the soup.'];
