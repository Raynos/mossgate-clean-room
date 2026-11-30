// All quest content, assembled.
import type { Dialogue } from '../dialogue';
import type { QuestDef, QuestItemDef } from '../types';
import { COURSE_QUESTS } from './courses';
import { build } from './define';
import { ENDGAME, HAPPENINGS, THORNRING_QUESTS } from './extra';
import { MAIN } from './main';
import { SIDE_HOLLOW } from './side_hollow';
import { SIDE_WILD } from './side_wild';

export { GREETINGS } from './greetings';
export { EPILOGUE_DIALOGUE } from './main';

/** Key items invented by quests, for the sim's item table to merge. */
export const QUEST_ITEMS: Record<string, QuestItemDef> = {
  wrens_letter: {
    name: 'Wren’s Letter',
    blurb: '“Hello, we are friendly, please don’t eat my apprentice.” Roughly.',
    key: true,
    source: 'Given on accepting main_way_down; delivered to Elder Rootwhistle.',
  },
  last_ember: {
    name: 'The Last Ember',
    blurb: 'One ember of the Cold Hearth, red as a robin, kept in a tin box since the first lamplighter.',
    key: true,
    source: 'Reward of main_long_stair; spent lighting the Cold Hearth in main_last_ember.',
  },
  teasels_basket: {
    name: 'Basket of Honey Cakes',
    blurb: 'Twelve honey cakes for Meal Tom. Granny Teasel has counted them.',
    key: true,
    source: 'Given on accepting side_cakes_mill; delivered to Meal Tom.',
  },
  dunmows_kettle: {
    name: 'Dunmow’s Kettle',
    blurb: 'Ninety years on the hob, one dent from a snuffer’s head. Whistles in B flat, when mended.',
    key: true,
    source: 'Given on accepting side_kettle_dent; delivered to Cinder Maeve.',
  },
  glims_oil_jar: {
    name: 'Jar of Lantern Oil',
    blurb: 'Glim’s best. An order for Nettle, who never pays.',
    key: true,
    source: 'Given on accepting side_glim_oil; delivered to Nettle.',
  },
};

const built = build([...MAIN, ...SIDE_HOLLOW, ...SIDE_WILD, ...COURSE_QUESTS, ...THORNRING_QUESTS, ...ENDGAME, ...HAPPENINGS]);

export const QUESTS: QuestDef[] = built.quests;
export const DIALOGUES: Record<string, Dialogue> = built.dialogues;
export const MAIN_QUEST_IDS: string[] = MAIN.map((q) => q.id);
