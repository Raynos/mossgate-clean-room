#!/usr/bin/env node
// Renders the trailer's title overlays: every `titles` entry of every edit in
// trailer/cuts.json, as a transparent PNG the size of the cut (1920x1080 and
// 1080x1920), for cut.mjs to lay over the footage. The page is plain markup
// in one browser session, styled here like the game's own title (the room's
// index.html .b-logo: the italic serif name, the gold spaced kicker).
//
//   node tools/media/trailer/titles.mjs <frames dir> [edit...]
//   env: MEDIA_SESSION (default "media"); the session is closed at the end
//
// A title: { at, beats, text, kicker?, place? } (`at` and `beats` in beats,
// `place` 'middle' (default), 'low' or 'high'). Writes
// <frames dir>/titles/<edit>-<i>-<l|p>.png.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { browserUrl, connect, closeSession } from '../cdp.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
if (argv.length < 1) { console.error('usage: titles.mjs <frames dir> [edit...]'); process.exit(1); }
const OUT = join(resolve(argv[0]), 'titles');
const cuts = JSON.parse(readFileSync(join(HERE, 'cuts.json'), 'utf8'));
const EDITS = argv.slice(1).length ? argv.slice(1) : Object.keys(cuts.edits);
const SESSION = process.env.MEDIA_SESSION || 'media';
const S = cuts.titleStyle || {};
mkdirSync(OUT, { recursive: true });

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const page = (t, asp) => {
  const place = t.place || 'middle';
  const just = place === 'low' ? 'flex-end' : place === 'high' ? 'flex-start' : 'center';
  const big = asp === 'l' ? (S.size ?? 78) : (S.sizeP ?? 60);
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  html, body { margin: 0; width: 100%; height: 100%; background: transparent; overflow: hidden; }
  body { display: flex; flex-direction: column; align-items: center; justify-content: ${just};
    padding: ${asp === 'l' ? '9vh 6vw' : '16vh 7vw'}; box-sizing: border-box; text-align: center; }
  .wrap { position: relative; padding: 2.2vh 4vw; }
  .wrap::before { content: ''; position: absolute; inset: -30% -18%; z-index: -1;
    background: radial-gradient(closest-side, rgba(8, 10, 6, 0.42), rgba(8, 10, 6, 0.18) 55%, rgba(8, 10, 6, 0) 100%); }
  small { display: block; margin-bottom: 0.9vh; font: 800 ${Math.round(big * 0.3)}px 'Nunito', system-ui, sans-serif; letter-spacing: 0.42em;
    text-transform: uppercase; color: ${S.kickerColor ?? '#ffd978'}; text-shadow: 0 2px 8px rgba(10, 8, 4, 0.9); }
  b { display: block; font: italic 800 ${big}px/1.05 ${S.font ?? "'Alegreya', Georgia, serif"}; color: ${S.color ?? '#fff4d6'};
    text-shadow: 0 4px 10px rgba(20, 12, 6, 0.85), 0 0 40px rgba(255, 190, 90, 0.45); }
  i { display: block; width: ${Math.round(big * 3.4)}px; max-width: 70vw; height: 3px; margin: 1.6vh auto 0;
    background: linear-gradient(90deg, transparent, ${S.kickerColor ?? '#ffd978'}, transparent); }
  </style></head><body><div class="wrap">${t.kicker ? `<small>${esc(t.kicker)}</small>` : ''}<b>${esc(t.text)}</b>${S.rule === false ? '' : '<i></i>'}</div></body></html>`;
};

const P = await connect(browserUrl(SESSION));
let n = 0;
try {
  await P.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  for (const eid of EDITS) {
    const e = cuts.edits[eid];
    if (!e) throw new Error('no edit ' + eid + ' in cuts.json');
    for (const [i, t] of (e.titles || []).entries()) {
      for (const asp of ['l', 'p']) {
        const [w, h] = asp === 'l' ? [960, 540] : [540, 960];
        await P.viewport(w, h, 2);
        await P.open('data:text/html;base64,' + Buffer.from(page(t, asp)).toString('base64'));
        await P.eval('document.fonts.ready.then(() => 1)');
        const r = await P.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
        writeFileSync(join(OUT, `${eid}-${i}-${asp}.png`), Buffer.from(r.data, 'base64'));
        n++;
      }
    }
  }
} finally {
  P.close();
  await closeSession(SESSION);
}
console.log(`titles: ${n} overlays in ${OUT}`);
