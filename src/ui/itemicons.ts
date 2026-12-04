// Item glyphs: filled, friendly, two tones and an ink line, 24×24. About forty
// base shapes, each coloured per item. Weapons reuse the HUD's ICON set.
import { COLLECTIBLES, WEAPONS, type WeaponId } from '../data/roster';
import { itemDef } from '../sim/data/items';
import { QUEST_ITEMS, type QuestDef } from '../sim/quests';
import { ICON } from './icons';
import { esc, fmt } from './win-kit';

const INK = '#2b2118';
const svg = (inner: string): string =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">${inner}</svg>`;
/** A fat coloured stroke with an ink edge. */
const line2 = (d: string, c: string, w = 2.4): string => `<path d="${d}" stroke-width="${w + 1.6}"/><path d="${d}" stroke="${c}" stroke-width="${w}"/>`;
const dot = (x: number, y: number, r: number, c: string): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="none"/>`;

type Glyph = (a: string, b: string) => string;

const GLYPHS = {
  tuft: (a, b) => `<path d="M4.5 17.5c-2-3 .5-6.500 3.300-5.800.6-3.300 4.700-4.300 6.300-1.700 2.500-1.600 6 .5 5.300 3.500 2.300.9 1.800 4.300-.6 4.300H5.500z" fill="${a}"/><path d="M8.500 14c.9-.9 2.300-.9 3.100 0M13.300 12.800c.9-.7 2.100-.5 2.700.4" stroke="${b}" stroke-width="1.500"/>`,
  cap: (a, b) => `<path d="M3.500 13.500c0-4.600 3.800-7.500 8.500-7.500s8.500 2.900 8.500 7.500z" fill="${a}"/><path d="M5.500 11.200h13M7.500 8.700h9" stroke="${b}" stroke-width="1.400"/><path d="M12 6V3.300" stroke-width="2"/><path d="M8 13.500c.6 3 2 5 4 5.500 2-.5 3.400-2.500 4-5.500" fill="${b}" opacity=".45"/>`,
  bur: (a, b) => `<path d="M12 2.500v4M12 17.500v4M2.500 12h4M17.500 12h4M5.300 5.300l2.800 2.800M15.900 15.900l2.800 2.800M18.700 5.300l-2.800 2.800M8.100 15.900l-2.800 2.800"/><circle cx="12" cy="12" r="5.800" fill="${a}"/>${dot(10.300, 10.300, 1.600, b)}${dot(13.800, 13.200, 1, b)}`,
  candle: (a, b) => `<rect x="8.300" y="10" width="7.400" height="10.500" rx="1.600" fill="${a}"/><path d="M8.300 12.500c1.200 1 2.200-.5 3.300.6 1 .8 2.400-.2 4.100 0" stroke="${b}"/><path d="M12 10V7.300"/><path d="M12 2.800c1.900 1.700 1.900 3.700 0 4.500-1.900-.8-1.900-2.800 0-4.500z" fill="#ffb347"/>`,
  snuffed: (a, b) => `<rect x="8.300" y="11" width="7.400" height="9.500" rx="1.600" fill="${a}"/><path d="M12 11V8.200"/><path d="M12 8c-1.800-1.300 1.400-2.300-.2-4.200M14.200 6.300c-.8-.8.6-1.400-.2-2.400" stroke="${b}" stroke-width="1.500"/>`,
  wax: (a, b) => `<path d="M5.500 18c0-3 2-4.200 3.200-7.200S10.300 5 12 5s2 2.800 3.300 5.800S18.500 15 18.500 18c0 1.800-2.900 2.800-6.500 2.800S5.500 19.800 5.500 18z" fill="${a}"/><path d="M10 11.500c-.6 1.600-1.700 2.700-1.700 4.500" stroke="${b}" stroke-width="1.600"/>`,
  tusk: (a, b) => `<path d="M5.500 20.500c0-8.500 4.500-14.500 14-16.500-5.500 4.300-7.600 9.500-7.600 16.500z" fill="${a}"/><path d="M8 18.500c.5-4.200 2.100-7.800 5.200-11" stroke="${b}" stroke-width="1.500"/>`,
  shroom: (a, b) => `<path d="M10 13v5.200a2 2 0 0 0 4 0V13" fill="${b}"/><path d="M3.500 13.500a8.500 7.500 0 0 1 17 0z" fill="${a}"/>${dot(8.800, 10, 1.300, b)}${dot(14.500, 8.800, 1.100, b)}${dot(16.500, 11.600, 0.8, b)}`,
  wart: (a, b) => `<path d="M4.500 16c-1-5.300 3.200-10 8.300-10s7.500 4.300 6.500 9.300c-.6 3.200-4.200 4.700-7.300 4.700S5.100 18.700 4.500 16z" fill="${a}"/><circle cx="9.800" cy="11" r="1.600" fill="${b}"/><circle cx="14.700" cy="12.800" r="1.300" fill="${b}"/><circle cx="10.600" cy="15.800" r="1.100" fill="${b}"/>`,
  reeds: (a, b) => `${line2('M8.500 21 7.200 4.500', a, 2)}${line2('M12 21V3', a, 2)}${line2('M15.500 21l1.300-16.500', a, 2)}${line2('M6.800 14.500h10.400', b, 2.200)}`,
  bead: (a, b) => `<circle cx="12" cy="12" r="7" fill="${a}"/><circle cx="12" cy="12" r="3.200" fill="${b}" stroke="none" opacity=".85"/><path d="M8.300 9.600a4.300 4.300 0 0 1 3.100-2.600" stroke="#fff" stroke-width="1.500"/>`,
  pearl: (a, b) => `<path d="M4 18.500c2-1.500 14-1.500 16 0" stroke-width="1.500"/><circle cx="12" cy="12.500" r="6.500" fill="${a}"/>${dot(9.700, 10.200, 1.900, b)}`,
  flint: (a, b) => `<path d="M4.500 15 7.800 5.800 16 4l4 7-3 8.300-8.300.9z" fill="${a}"/><path d="M7.800 5.800l3.300 6.200 8.900-1M11.100 12l-2.400 8" stroke="${b}" stroke-width="1.200"/>`,
  rune: (a, b) => `<path d="M5 16.500 6.500 6l9-2.500 4 6.500-2 9.500-9 1z" fill="${a}"/><path d="M11 7.500v9M11 9.500l3.500 2.500M11 13l-3 2" stroke="${b}" stroke-width="1.700"/>`,
  pouch: (a, b) => `<path d="M7 9.500h10l2 6.500c.6 3-2 5-7 5s-7.600-2-7-5z" fill="${a}"/><path d="M8 9.500C8 7.600 9.600 6.300 12 6.300s4 1.300 4 3.200" fill="${b}"/><path d="M9 9.500h6"/>${dot(10, 14.500, 0.9, b)}${dot(13.800, 16, 0.9, b)}${dot(12, 18, 0.8, b)}`,
  spool: (a, b) => `<rect x="8" y="7.500" width="8" height="9" fill="${a}"/><path d="M8 10h8M8 12.500h8M8 15h8" stroke="${b}" stroke-width="1.100"/><rect x="5.500" y="4.500" width="13" height="3.200" rx="1.200" fill="${b}"/><rect x="5.500" y="16.300" width="13" height="3.200" rx="1.200" fill="${b}"/>`,
  feather: (a, b) => `<path d="M4.500 20.500C5.500 12 11 5 19.500 3.500c.3 8.300-6 13.500-13.600 14.300z" fill="${a}"/><path d="M4.500 20.500 15.500 8.500M9.300 15.200 7 13M12.300 12l-1.700-2.700M14.200 9.900l3 .3" stroke="${b}" stroke-width="1.200"/>`,
  button: (a, b) => `<circle cx="12" cy="12" r="8" fill="${a}"/><circle cx="12" cy="12" r="5.300" stroke="${b}" stroke-width="1.400"/>${dot(10.400, 10.400, 1, INK)}${dot(13.600, 10.400, 1, INK)}${dot(10.400, 13.600, 1, INK)}${dot(13.600, 13.600, 1, INK)}`,
  horn: (a, b) => `${line2('M5 19.500c0-7.500 4.300-12.500 10-12.500 3 0 5 2 5 4.800s-2 4.400-4 4.400-3-1.400-3-2.800 1-2 2-2', a, 3.200)}<path d="M6.600 13l2.200.8M8.300 9.700l2 1.300" stroke="${b}" stroke-width="1.200"/>`,
  bow: (a, b) => `<path d="M11 12.500 8 20.500l2-.3 1.700 1.300 1-9M13 12.500l3 8-2-.3-1.700 1.300" fill="${b}"/><path d="M12 11.500 4.500 7v9zM12 11.500 19.500 7v9z" fill="${a}"/><circle cx="12" cy="11.500" r="2" fill="${b}"/>`,
  shard: (a, b) => `<path d="M6 19.500 8.700 4.500l4.300 3.300 5-2.300-3 14z" fill="${a}"/><path d="M8.700 4.500 11 19" stroke="${b}" stroke-width="1.300"/>`,
  cake: (a, b) => `<path d="M4 12.500h16v5.200a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="${a}"/><path d="M4 12.500c0-2 2-3.300 3.300-3.300h9.400c1.300 0 3.300 1.300 3.300 3.300 0 1.500-1.400 1.600-2 .5-.7 1.500-2 1.500-2.700 0-.7 1.600-2 1.600-2.800 0-.7 1.500-2.100 1.500-2.800 0-.6 1.300-2.400 1.300-2.700-.5z" fill="${b}"/><path d="M12 9.200V6.500" stroke-width="1.600"/>${dot(12, 5.600, 1.300, '#e0503c')}`,
  crumpet: (a, b) => `<ellipse cx="12" cy="14.300" rx="8.300" ry="4.500" fill="${a}"/><ellipse cx="12" cy="12.300" rx="8.300" ry="4" fill="${b}"/>${dot(9, 12, 0.8, INK)}${dot(12, 11, 0.8, INK)}${dot(15, 12.300, 0.8, INK)}${dot(11.300, 13.800, 0.8, INK)}`,
  pasty: (a, b) => `<path d="M2.800 16.500a9.200 8.300 0 0 1 18.400 0z" fill="${a}"/><path d="M5 11.300l1.200 1.400M7.600 8.700l.7 1.600M11 7.400v1.800M14.500 7.800l-.6 1.600M17.400 9.500l-1.100 1.300" stroke="${b}" stroke-width="1.600"/>`,
  tart: (a, b) => `<path d="M3 13h18l-2.200 6H5.200z" fill="${a}"/><ellipse cx="12" cy="13" rx="9" ry="2.600" fill="${b}"/><circle cx="9" cy="10.800" r="1.700" fill="${b}"/><circle cx="12.300" cy="10.200" r="1.700" fill="${b}"/><circle cx="15.300" cy="11.200" r="1.600" fill="${b}"/>`,
  bowl: (a, b) => `<path d="M3 11.500h18a9 8 0 0 1-18 0z" fill="${a}"/><ellipse cx="12" cy="11.500" rx="9" ry="2.200" fill="${b}"/><path d="M9.200 7.500c-1-1.200 1-2.200 0-3.800M14.200 7.500c-1-1.200 1-2.200 0-3.800" stroke-width="1.400"/>`,
  leaf: (a, b) => `<path d="M3.800 15.500C3.800 9.300 10 5 20.300 4.500c0 9.300-5.300 14.500-11.300 14.500-2.300 0-5.200-1-5.200-3.500z" fill="${a}"/><path d="M5.500 18 16 8.500M9.300 9.300l2.500 2.500M13 7.200l.6 2M8.800 14l-2.700-.3" stroke="${b}" stroke-width="1.300"/>`,
  flask: (a, b) => `<path d="M9.800 3h4.400v5.300l4.200 6.200c1.600 3.100-.5 7-6.400 7s-8-3.900-6.400-7l4.200-6.200z" fill="${a}"/><path d="M7.100 14.300h9.800c1 2.600-.5 5.200-4.900 5.200s-5.900-2.600-4.900-5.200z" fill="${b}" stroke="none"/><path d="M9.300 3h5.400"/>`,
  cup: (a, b) => `<path d="M17 11h1.600a2.100 2.100 0 0 1 0 4.200H17" stroke-width="1.600"/><path d="M5 9h12v5.300a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z" fill="${a}"/><path d="M5.600 10.700h10.800" stroke="${b}" stroke-width="2"/><path d="M9.800 6.300c-.8-1 .8-2 0-3.300M13 6.300c-.8-1 .8-2 0-3.300" stroke="${b}" stroke-width="1.400"/>`,
  thistle: (a, b) => `<path d="M12 21.500V13.500" stroke-width="1.700"/>${line2('M12 11 12 3.500M12 11 6.800 5M12 11l5.200-6M12 11 4.300 8.800M12 11l7.700-2.200', a, 1.200)}<circle cx="12" cy="12.300" r="2.400" fill="${b}"/>`,
  biscuit: (a, b) => `<rect x="3.800" y="6" width="16.400" height="12" rx="3.200" fill="${a}"/>${dot(8, 10, 1, b)}${dot(12, 9, 1, b)}${dot(16, 10.300, 1, b)}${dot(9.800, 14, 1, b)}${dot(14.300, 14.300, 1, b)}`,
  jar: (a, b) => `<rect x="6" y="7.300" width="12" height="13.200" rx="3.200" fill="${a}"/><rect x="7" y="3.800" width="10" height="3.500" rx="1.200" fill="${b}"/>${dot(10, 13, 1.300, b)}${dot(14, 11.500, 1, b)}${dot(13.300, 16.300, 1.200, b)}`,
  letter: (a, b) => `<rect x="3.300" y="6" width="17.400" height="12.300" rx="1.600" fill="${a}"/><path d="M3.800 7 12 13.300 20.200 7"/><circle cx="12" cy="13.300" r="2" fill="${b}"/>`,
  scroll: (a, b) => `<path d="M6 4.500h11.500a2 2 0 0 1 0 4H17v10a2 2 0 0 1-2 2H5a2 2 0 0 1 0-4h1z" fill="${a}"/><path d="M11.500 9.500v5.200a1.400 1.400 0 1 1-1-1.300V9.500l3 .8" stroke="${b}" stroke-width="1.500"/>`,
  ember: (a, b) => `<path d="M12 2.800c1 3.600 5.200 5.200 5.200 10.200a5.200 5.200 0 0 1-10.400 0c0-3 2-4.200 2.600-6.200 1 1.500 1.500 2.600 2.600 2.600 0-2.100-1-4.200 0-6.600z" fill="${a}"/><path d="M12 19.200a2.500 2.500 0 0 1-2.500-2.500c0-1.600 1.500-2.600 2.500-4.100 1 1.500 2.500 2.500 2.500 4.100a2.500 2.500 0 0 1-2.500 2.500z" fill="${b}"/>`,
  kettle: (a, b) => `<path d="M18.700 13.300 22 10" stroke-width="2"/><path d="M4.800 12.300a7.200 6.300 0 0 1 14.400 0v4.200a3 3 0 0 1-3 3H7.800a3 3 0 0 1-3-3z" fill="${a}"/><path d="M8.300 6.800c1.100-2.200 6.300-2.200 7.400 0" stroke-width="1.600"/><circle cx="12" cy="5.200" r="1.300" fill="${b}"/><path d="M5 13.500h14" stroke="${b}" stroke-width="1.400"/>`,
  basket: (a, b) => `<path d="M6.800 11c0-5.300 10.400-5.300 10.400 0" stroke-width="1.700"/><path d="M3.800 11h16.400l-2.100 9.200H5.900z" fill="${a}"/><path d="M5 14.500h14M8.300 11l.9 9.200M12 11v9.200M15.700 11l-.9 9.200" stroke="${b}" stroke-width="1.200"/>`,
  key: (a, b) => `${line2('M11.300 12H20.500M17.800 12v3.300M15.300 12v2.500', a, 1.800)}<circle cx="7.300" cy="12" r="4.300" fill="${a}"/><circle cx="7.300" cy="12" r="1.600" fill="${b}"/>`,
  chisel: (a, b) => `${line2('M5 19 13.500 10.500', b, 3.200)}<path d="M12.300 9.300 17 4.600l2.400 2.400-4.700 4.700z" fill="${a}"/>`,
  coin: (a, b) => `<circle cx="12" cy="12" r="8.300" fill="${a}"/><circle cx="12" cy="12" r="5.600" fill="${b}"/><path d="M12 15.800v-4.300M12 11.500 9.700 9.300M12 11.500l2.300-2.200M12 13.500l-2 1.500" stroke-width="1.300"/>`,
  halter: (a, b) => `${line2('M12 4.500c4.500 0 7.300 2.700 7.300 6.200S16.500 17 12 17s-7.300-2.800-7.300-6.300S7.500 4.500 12 4.500z', a, 2.200)}${line2('M12 17v4', b, 2)}`,
  locket: (a, b) => `<path d="M7 3.500 12 9l5-5.500" stroke-width="1.400"/><path d="M12 21c-5-3.500-6.700-6-6.700-8.500a3.400 3.400 0 0 1 6.700-1 3.400 3.400 0 0 1 6.700 1c0 2.500-1.700 5-6.700 8.500z" fill="${a}"/>${dot(9.500, 13, 1.300, b)}`,
  acorn: (a, b) => `<path d="M7.300 11.300h9.400c0 5.200-2.600 8.800-4.700 9.800-2.100-1-4.700-4.600-4.700-9.800z" fill="${a}"/><path d="M5.500 10c0-3.200 3-5.300 6.500-5.300s6.500 2.100 6.500 5.300c0 .8-.5 1.300-1.200 1.300H6.700c-.7 0-1.200-.5-1.200-1.300z" fill="${b}"/><path d="M12 4.700V2.500" stroke-width="1.800"/>`,
  brooch: (a, b) => `<path d="M8.500 12.300c-1.500-3.300.5-7 3.500-8.300 3 1.300 5 5 3.500 8.300z" fill="${a}"/><path d="M10 5.500l-.3 5M12 4.300v7M14 5.500l.3 5" stroke="${b}" stroke-width="1"/><ellipse cx="12" cy="15.500" rx="5" ry="4" fill="${b}"/><path d="M8.800 14.200l6.400 2.600M8.800 16.800l6.400-2.600" stroke-width="1"/>`,
  ring: (a, b) => `<circle cx="12" cy="14.300" r="6" stroke-width="4"/><circle cx="12" cy="14.300" r="6" stroke="${a}" stroke-width="2.200"/><path d="M9.300 6.800 12 3.500l2.700 3.300L12 9.300z" fill="${b}"/>`,
  whetstone: (a, b) => `<rect x="3" y="8.500" width="18" height="7" rx="2.600" fill="${a}" transform="rotate(-18 12 12)"/><path d="M6.300 13.300l10.800-3.500" stroke="${b}" stroke-width="1.300"/>`,
  clover: (a, b) => `<path d="M12 12c-1.800-2.500-5.800-1.300-5-4.300.7-2.500 4-2 5 .3 1-2.300 4.300-2.800 5-.3.8 3-3.200 1.800-5 4.300zM12 12c-1.800 2.500-5.800 1.300-5 4.300.7 2.500 4 2 5-.3 1 2.300 4.300 2.800 5 .3.8-3-3.200-1.800-5-4.300z" fill="${a}"/><path d="M12 12c1 3 1.500 6 3 9" stroke="${b}" stroke-width="1.600"/>`,
  pin: (a, b) => `<path d="M4 20.500 12.300 12.200" stroke-width="1.600"/><path d="M8.500 15C8.800 9 13 4.500 19.500 3.700c-.3 6.500-4.800 10.700-10.800 11z" fill="${a}"/><path d="M9.500 14.200 16.300 7.300" stroke="${b}" stroke-width="1.200"/>${dot(17.200, 6.600, 1.500, b)}`,
  pendant: (a, b) => `<path d="M5 3.500c1.500 4.500 4 6.500 7 6.500s5.500-2 7-6.500" stroke-width="1.400"/><path d="M12 10.200l4.800 3.800-1.800 6.200H9L7.200 14z" fill="${a}"/>${dot(12, 15, 1.700, b)}`,
  bell: (a, b) => `<path d="M12 3.500v1.800" stroke-width="1.800"/><path d="M5.500 17.500c1.300-1.300 1.300-3.700 1.300-6.300a5.200 5.200 0 0 1 10.400 0c0 2.600 0 5 1.300 6.300z" fill="${a}"/><circle cx="12" cy="19.300" r="1.800" fill="${b}"/><path d="M9 9.500a3 3 0 0 1 2-2" stroke="#fff" stroke-width="1.300"/>`,
  drop: (a, b) => `<path d="M12 3c3.200 5 6.300 7.600 6.300 11.300a6.300 6.300 0 0 1-12.600 0C5.700 10.600 8.800 8 12 3z" fill="${a}"/><path d="M9 14.500a3 3 0 0 0 2.500 3" stroke="${b}" stroke-width="1.600"/>`,
  glowstone: (a, b) => `<circle cx="12" cy="12.500" r="8.500" fill="${b}" stroke="none" opacity=".35"/><path d="M7.500 9.300 12 5l4.500 4.300-1.300 7.700H8.800z" fill="${a}"/><path d="M7.500 9.300h9M12 5v12M10 9.300l2 7.700 2-7.700" stroke-width="1"/>`,
  songstone: (a, b) => `<path d="M4.500 16.500 6.500 7.500l7-3.300 5.800 4.300-.8 9.300-8 2z" fill="${a}"/><path d="M12 8.500v6a1.500 1.500 0 1 1-1.200-1.500V8.500l3 1" stroke="${b}" stroke-width="1.600"/>`,
  charm: (a, b) => `<path d="M12 3v4" stroke-width="1.400"/><circle cx="12" cy="13.500" r="6.800" fill="${a}"/><path d="M12 9.300l1.300 2.700 3 .4-2.200 2.100.6 3-2.700-1.500-2.700 1.500.6-3-2.200-2.100 3-.4z" fill="${b}"/>`,
} satisfies Record<string, Glyph>;

type GlyphId = keyof typeof GLYPHS;

/** id → [glyph, main colour, second colour] */
const MAP: Record<string, [GlyphId, string, string]> = {
  // oddments
  moss_tuft: ['tuft', '#7dbb4e', '#3f6f38'],
  acorn_cap: ['cap', '#a8743a', '#e2b56a'],
  burr: ['bur', '#9a7a3a', '#e6c97a'],
  snuffer_wick: ['snuffed', '#efe2c2', '#8a8794'],
  cold_wax: ['wax', '#c9dbe6', '#ffffff'],
  bramble_tooth: ['tusk', '#d9c9a0', '#8f3a4a'],
  pale_moss: ['tuft', '#cfe0c2', '#8aa588'],
  glow_spore: ['shroom', '#8fd6c4', '#f4ffb0'],
  toad_wart: ['wart', '#8a9a4a', '#c9b05a'],
  reed_bundle: ['reeds', '#b9a95a', '#8a5a2a'],
  wisp_glass: ['bead', '#9fd8f0', '#e8fbff'],
  river_pearl: ['pearl', '#d8d6d0', '#ffffff'],
  flint_chip: ['flint', '#7c8590', '#c4ccd4'],
  quarry_dust: ['pouch', '#c9a878', '#ece0c8'],
  sling_cord: ['spool', '#c98a4a', '#7a4a2a'],
  moth_dust: ['pouch', '#b9b4d8', '#f2f0ff'],
  crow_feather: ['feather', '#3d3a48', '#8a86a0'],
  bright_button: ['button', '#e9b949', '#b07a1e'],
  ram_horn: ['horn', '#d8c49a', '#8a6a3a'],
  wool_tuft: ['tuft', '#f4efe2', '#c9bfa8'],
  grave_ribbon: ['bow', '#b9a6c9', '#7a6a8f'],
  bronze_bit: ['shard', '#6fa58a', '#b98a3a'],
  rune_chip: ['rune', '#9aa0a0', '#3f6f8a'],
  night_thread: ['spool', '#3d3560', '#9a8ad0'],
  boar_tusk: ['tusk', '#f2ead2', '#b99a6a'],
  // consumables
  toasted_crumpet: ['crumpet', '#c98a3a', '#f2c46a'],
  honey_cake: ['cake', '#d9963a', '#ffd978'],
  mushroom_pasty: ['pasty', '#e0a85a', '#a8642a'],
  blackberry_tart: ['tart', '#d9a35a', '#6a2f6a'],
  nettle_soup: ['bowl', '#b97a4a', '#7dbb4e'],
  oakheart_stew: ['bowl', '#8a5a34', '#c9782e'],
  starmoss_poultice: ['leaf', '#5fa05a', '#ffe08a'],
  elderflower_cordial: ['flask', '#e9f0d8', '#c9e07a'],
  ember_tea: ['cup', '#e8dcc0', '#f08a2e'],
  lamp_oil: ['flask', '#e8dcc0', '#f4b63c'],
  thistle_seed: ['thistle', '#f6f0e4', '#b07ac0'],
  boar_treat: ['biscuit', '#c9944a', '#7a4a2a'],
  glowworm_jar: ['jar', '#b9e0d0', '#f4ff8a'],
  // trinkets
  dew_locket: ['locket', '#8ac4e6', '#ffffff'],
  lucky_acorn: ['acorn', '#e9b949', '#9a6a2a'],
  thistle_brooch: ['brooch', '#b07ac0', '#7dbb4e'],
  hare_ribbon: ['bow', '#e07a8a', '#f6d0d6'],
  ember_ring: ['ring', '#e9b949', '#f08a2e'],
  whetstone: ['whetstone', '#8a9098', '#d8dde0'],
  clover: ['clover', '#5fae4a', '#3f6f38'],
  owl_pin: ['pin', '#c9a878', '#5a4030'],
  hearth_pendant: ['pendant', '#d9573c', '#ffd978'],
  morning_bell: ['bell', '#ffd978', '#c9822a'],
  // key items
  wren_taper: ['candle', '#f2e6c6', '#c9a868'],
  boar_halter: ['halter', '#c9944a', '#7a4a2a'],
  lift_token: ['coin', '#b98a4a', '#e2c08a'],
  mill_key: ['key', '#6fa58a', '#3f6f5a'],
  giant_chisel: ['chisel', '#9aa0a8', '#8a5a2a'],
  barrow_key: ['key', '#c99a4a', '#6a4a20'],
  beacon_flint: ['flint', '#5a6068', '#f4b63c'],
  lullaby: ['scroll', '#efe2c2', '#5a4a8a'],
  wrens_letter: ['letter', '#f4ead2', '#c9442e'],
  last_ember: ['ember', '#e0503c', '#ffd978'],
  teasels_basket: ['basket', '#c9944a', '#8a5a2a'],
  dunmows_kettle: ['kettle', '#7c8590', '#c9a868'],
  glims_oil_jar: ['jar', '#f2d68a', '#c9822a'],
  // collectibles
  dewdrop: ['drop', '#8ac4e6', '#ffffff'],
  glowstone: ['glowstone', '#a8e6c8', '#f4ff8a'],
  songstone: ['songstone', '#b9b0d0', '#5a4a8a'],
};

/** Colour per weapon for the stroked weapon icons. */
const WEAPON_INK: Record<WeaponId, string> = {
  staff: '#8a4a1c', sling: '#a0522d', axe: '#5a4a3a', longbow: '#4a6a2a', greatsword: '#3f6f5a', kettle: '#5a5a66', billhooks: '#6a4a2a',
};

const cache = new Map<string, string>();

/** Inline SVG for any item, trinket, key item, collectible or weapon id. */
export function itemIcon(id: string): string {
  let s = cache.get(id);
  if (s) return s;
  if (id in WEAPONS) {
    s = ICON[id as WeaponId].replace('<svg ', `<svg style="color:${WEAPON_INK[id as WeaponId]}" `);
  } else {
    const m = MAP[id];
    if (m) s = svg(GLYPHS[m[0]](m[1], m[2]));
    else {
      // unknown ids (quest inventions): a charm, tinted from the id
      let h = 0;
      for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
      s = svg(GLYPHS.charm(`hsl(${h % 360} 45% 62%)`, '#fff3d0'));
    }
  }
  cache.set(id, s);
  return s;
}

/** Every glyph id that has a hand-picked mapping (for tests). */
export const MAPPED_ICON_IDS: readonly string[] = Object.keys(MAP);

/** Display name for an item id, including quest key items the item table does not know. */
export function itemName(id: string): string {
  if (id in WEAPONS) return WEAPONS[id as WeaponId].name;
  if (id in COLLECTIBLES) return COLLECTIBLES[id as keyof typeof COLLECTIBLES].name;
  return QUEST_ITEMS[id]?.name ?? itemDef(id).name;
}

/** Flavour line for an item id (quest key items included). */
export function itemFlavour(id: string): string {
  return QUEST_ITEMS[id]?.blurb ?? itemDef(id).flavour;
}

/** The rewards of a quest as `.chip`s: xp, acorns, items and a weapon unlock. */
export function questRewardChips(def: Pick<QuestDef, 'rewards'>): string {
  const r = def.rewards;
  const out: string[] = [];
  if (r.xp > 0) out.push(`<span class="chip wx-xpchip">${ICON.star}${fmt(r.xp)} xp</span>`);
  if (r.acorns > 0) out.push(`<span class="chip"><span class="wx-ac">${ICON.acorn}</span>${fmt(r.acorns)}</span>`);
  for (const s of r.items ?? []) out.push(`<span class="chip">${itemIcon(s.item)}${esc(itemName(s.item))}${s.count > 1 ? ` ×${s.count}` : ''}</span>`);
  if (r.weapon) out.push(`<span class="chip wx-wchip">${itemIcon(r.weapon)}${esc(WEAPONS[r.weapon].name)}</span>`);
  return out.join('');
}
