// Hand-drawn icon set: 24×24, drawn in the current text colour.
const S = (d: string, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
const F = (d: string) => `<svg viewBox="0 0 24 24" fill="currentColor" stroke="none">${d}</svg>`;

export const ICON = {
  // actions
  staff: S('<path d="M6 21 16 7"/><path d="M16 7c0-3 2-4.500 4-3.500s1.500 3.500-.5 4"/><path d="M18.200 10.500c-1 .2-1.800 1.200-1.200 2.300s2.300.8 2.400-.4c0-.800-.4-1.500-1.200-1.900z" fill="currentColor"/>'),
  axe: S('<path d="M5 21 15 8"/><path d="M12 5c3-2 7-1 8 3-2 0-3 1-4 3z" fill="currentColor"/>'),
  greatsword: S('<path d="M4 20 16 8"/><path d="M14 4h6v6L9 19l-4-4z" fill="currentColor" fill-opacity=".35"/><path d="m5 15 4 4"/>'),
  billhooks: S('<path d="M4 20 12 10c2-3 6-4 8-1-2 0-4 1-5 3"/><path d="M20 20 12 10"/><path d="M12 10C10 7 6 6 4 9c2 0 4 1 5 3"/>'),
  sling: S('<path d="M5 21 13 9"/><path d="M13 9c1-3 3-4 5-4"/><circle cx="19" cy="5" r="2.200" fill="currentColor"/><path d="M19 9v2M22 8l1 1.500M16 9l-1 1.500"/>'),
  longbow: S('<path d="M7 3c8 2 10 14 0 18"/><path d="M7 3v18"/><path d="M3 12h17"/><path d="m17 9 3 3-3 3"/>'),
  kettle: S('<path d="M5 10h10v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z" fill="currentColor" fill-opacity=".3"/><path d="M15 12l5-3"/><path d="M7 10c0-4 6-4 6 0"/><path d="M19 5v1M22 6l-1 1M21 10h1"/>'),
  heavy: S('<path d="M12 3v10"/><path d="m6 9 6 6 6-6"/><path d="M5 20h14"/>'),
  skill: S('<path d="M12 2c1 4 3 5 3 9a3 3 0 0 1-6 0c0-1 .500-2 1-2.500C8 9 6 12 6 15a6 6 0 0 0 12 0c0-6-4-8-6-13z" fill="currentColor" fill-opacity=".3"/>'),
  jump: S('<path d="M12 19V6"/><path d="m6 11 6-6 6 6"/><path d="M6 20h12" opacity=".5"/>'),
  dodge: S('<path d="M4 17c3 0 4-4 8-4"/><path d="M4 12c3 0 5-3 9-3"/><path d="m14 5 6 6-6 6"/>'),
  interact: S('<path d="M8 13V6a1.500 1.500 0 0 1 3 0v5"/><path d="M11 11V4.500a1.500 1.500 0 0 1 3 0V11"/><path d="M14 11V6a1.500 1.500 0 0 1 3 0v8c0 4-2 7-6 7s-5-2-7-6l-1-2a1.500 1.500 0 0 1 2.500-1.500L8 14"/>'),
  swap: S('<path d="M4 8h13"/><path d="m14 4 4 4-4 4"/><path d="M20 16H7"/><path d="m10 12-4 4 4 4"/>'),
  holster: S('<path d="M7 4h7l3 5-2 11H9z" fill="currentColor" fill-opacity=".25"/><path d="M9 9h6"/>'),
  boar: S('<path d="M3 13c0-4 4-7 9-7 4 0 7 2 8 5l2 1-2 3h-3l-1 4h-2l-1-3H9l-1 3H6l-1-4c-1 0-2-1-2-2z" fill="currentColor" fill-opacity=".25"/><path d="M19 13c1 0 1.500 1 1 2"/><circle cx="16.500" cy="10.500" r=".6" fill="currentColor"/>'),
  glide: S('<circle cx="12" cy="7" r="4" stroke-dasharray="1.500 2.500"/><path d="M12 11v9"/><path d="M9 15l3 2 3-2"/>'),
  // menus
  bag: S('<path d="M5 9h14l-1 11H6z" fill="currentColor" fill-opacity=".2"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/><path d="M5 13h14"/>'),
  map: S('<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="currentColor" fill-opacity=".15"/><path d="M9 4v14M15 6v14"/>'),
  quest: S('<path d="M7 3h10v18l-5-3-5 3z" fill="currentColor" fill-opacity=".2"/><path d="M10 8h4M10 12h4"/>'),
  menu: S('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'),
  /** the one menu access on a phone: the book the HUD and map are pages of */
  book: S('<path d="M12 6c-2.500-1.600-5.500-2-8-1.500v14c2.500-.5 5.500-.1 8 1.500 2.500-1.600 5.500-2 8-1.500v-14c-2.500-.5-5.500-.1-8 1.500z"/><path d="M12 6v14"/><path d="M7 9h2.500M7 12h2.500M14.500 9H17M14.500 12H17"/>'),
  char: S('<circle cx="12" cy="7.500" r="3.500"/><path d="M5 21c0-4 3-7 7-7s7 3 7 7"/>'),
  close: S('<path d="M6 6l12 12M18 6 6 18"/>', 'stroke-width="2.600"'),
  back: S('<path d="m14 5-7 7 7 7"/>', 'stroke-width="2.600"'),
  chev: S('<path d="m9 5 7 7-7 7"/>', 'stroke-width="2.600"'),
  lock: S('<rect x="5" y="11" width="14" height="9" rx="2" fill="currentColor" fill-opacity=".25"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  check: S('<path d="m5 12 5 5 9-10"/>', 'stroke-width="3"'),
  // things
  acorn: F('<path d="M6 9c0-3 3-5 6-5s6 2 6 5c0 .700-.5 1-1 1H7c-.5 0-1-.3-1-1z"/><path d="M7.500 11.500h9c0 5-2.500 8.500-4.500 9.500-2-1-4.500-4.500-4.500-9.500z" opacity=".75"/><path d="M11.200 2.200h1.600v2.500h-1.600z"/>'),
  heart: F('<path d="M12 21C5 15 3 12 3 8.500A4.500 4.500 0 0 1 12 6a4.500 4.500 0 0 1 9 2.500C21 12 19 15 12 21z"/>'),
  flame: F('<path d="M12 2c1 4 4 5.500 4 10 0 1.500-.5 2.500-1 3 0-2-1-3-2-4-.5 2.500-3 3-3 6 0 1 .3 1.800.8 2.500C7.500 18.500 6 16.500 6 14c0-5 5-6 6-12z"/><path d="M12 22a3.500 3.500 0 0 1-2-6.200c.5 1 1 1.500 2 1.700.2-1 .9-1.500 1.300-2.300A3.500 3.500 0 0 1 12 22z" opacity=".6"/>'),
  star: F('<path d="m12 2 3 6.500 7 .9-5.200 4.800 1.400 7L12 17.700 5.800 21.200l1.400-7L2 9.400l7-.9z"/>'),
  bang: F('<path d="M10 3h4l-.8 12h-2.400z"/><circle cx="12" cy="19" r="2.200"/>'),
  query: F('<path d="M8 8.500C8 5.500 10 4 12.200 4 14.500 4 16.500 5.500 16.500 8c0 3.500-3.500 3.500-3.500 7h-2.600c0-4.500 3.500-4.800 3.500-7 0-1-.7-1.700-1.800-1.700-1.100 0-1.800.8-1.800 2.200z"/><circle cx="11.700" cy="19" r="2"/>'),
  food: S('<path d="M4 13a8 8 0 0 1 16 0z" fill="currentColor" fill-opacity=".3"/><path d="M3 13h18"/><path d="M6 17h12l-1 3H7z"/>'),
  skull: S('<path d="M5 11a7 7 0 0 1 14 0c0 3-1 4-2 5v3H7v-3c-1-1-2-2-2-5z" fill="currentColor" fill-opacity=".2"/><circle cx="9.500" cy="11.500" r="1.300" fill="currentColor"/><circle cx="14.500" cy="11.500" r="1.300" fill="currentColor"/><path d="M10 19v-2M14 19v-2"/>'),
  chest: S('<path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v9H4z" fill="currentColor" fill-opacity=".2"/><path d="M4 12h16"/><path d="M11 11h2v3h-2z" fill="currentColor"/>'),
  trophy: S('<path d="M8 4h8v5a4 4 0 0 1-8 0z" fill="currentColor" fill-opacity=".25"/><path d="M8 6H5c0 3 1 4 3 4M16 6h3c0 3-1 4-3 4M12 13v4M8 20h8"/>'),
  dew: F('<path d="M12 3c3 5 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 3-6 6-11z"/>'),
  stone: F('<path d="m8 4 8 1 4 7-3 8H8l-4-7z"/>'),
  note: F('<path d="M9 4h10v11.500a3 3 0 1 1-2-2.800V7h-6v10.500a3 3 0 1 1-2-2.800z"/>'),
  arrow: F('<path d="M12 2 20 20 12 15.500 4 20z"/>'),
  sun: S('<circle cx="12" cy="12" r="4" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'),
  moon: F('<path d="M15 3a9 9 0 1 0 6 13A8 8 0 0 1 15 3z"/>'),
  timer: S('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>'),
  shop: S('<path d="M4 9 6 4h12l2 5"/><path d="M4 9a2.700 2.700 0 0 0 5.300 0 2.700 2.700 0 0 0 5.400 0A2.700 2.700 0 0 0 20 9"/><path d="M5 12v8h14v-8"/>'),
  talk: S('<path d="M4 5h16v11H10l-5 4v-4H4z" fill="currentColor" fill-opacity=".2"/>'),
  fire_btn: S('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.500" fill="currentColor"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>'),
} as const;
export type IconId = keyof typeof ICON;

// ---- windows.ts additions: same hand, for the menu windows
export const WICON = {
  plus: S('<path d="M12 5v14M5 12h14"/>', 'stroke-width="2.800"'),
  minus: S('<path d="M5 12h14"/>', 'stroke-width="2.800"'),
  locate: S('<circle cx="12" cy="12" r="6.500"/><circle cx="12" cy="12" r="2.200" fill="currentColor"/><path d="M12 2v3.500M12 18.500V22M2 12h3.500M18.500 12H22"/>'),
  sort: S('<path d="M7 4v15"/><path d="m4 16 3 3 3-3"/><path d="M13 6h7M13 11h5M13 16h3"/>'),
  flag: S('<path d="M6 21V4"/><path d="M6 4h11l-2.500 4L17 12H6" fill="currentColor" fill-opacity=".3"/>'),
  save: S('<path d="M5 4h11l3 3v13H5z" fill="currentColor" fill-opacity=".15"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>'),
  pad: S('<path d="M7 8h10a4 4 0 0 1 4 4v1.500a3.500 3.500 0 0 1-6.300 2.100L13.500 14h-3l-1.200 1.600A3.500 3.500 0 0 1 3 13.500V12a4 4 0 0 1 4-4z" fill="currentColor" fill-opacity=".15"/><path d="M7.500 10.500v3M6 12h3"/><circle cx="16" cy="11" r=".6" fill="currentColor"/><circle cx="17.500" cy="13" r=".6" fill="currentColor"/>'),
  sound: S('<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" fill-opacity=".2"/><path d="M16 9c1.300 1.500 1.300 4.500 0 6M18.500 6.500c2.800 3 2.800 8 0 11"/>'),
  eye: S('<path d="M2 12c2.500-4.500 6-7 10-7s7.500 2.500 10 7c-2.500 4.500-6 7-10 7s-7.500-2.500-10-7z" fill="currentColor" fill-opacity=".15"/><circle cx="12" cy="12" r="3"/>'),
  hand: S('<path d="M8 13V6a1.500 1.500 0 0 1 3 0v5"/><path d="M11 11V4.500a1.500 1.500 0 0 1 3 0V11"/><path d="M14 11V6a1.500 1.500 0 0 1 3 0v8c0 4-2 7-6 7s-5-2-7-6l-1-2a1.500 1.500 0 0 1 2.500-1.500L8 14"/>'),
  bed: S('<path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5" fill="currentColor" fill-opacity=".15"/><circle cx="7" cy="11" r="2"/>'),
  gate: S('<path d="M4 21V9a8 8 0 0 1 16 0v12" fill="currentColor" fill-opacity=".15"/><path d="M9 21v-8M15 21v-8M4 14h16"/>'),
  lift: S('<path d="M12 2v6"/><rect x="6" y="8" width="12" height="11" rx="1.500" fill="currentColor" fill-opacity=".2"/><path d="M12 11v5M10 13l2-2 2 2"/>'),
} as const;
