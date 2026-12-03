#!/usr/bin/env node
// Builds a board: one page of captioned frames, laid out in rows to compare.
// usage: node tools/look/board.mjs <spec.json> <out-dir>
// The spec:
//   { "title": "...", "lede": "...",
//     "sections": [ { "heading": "...", "note": "...", "cols": 4,
//                     "frames": [ { "src": "path/from/repo/root.jpg", "label": "...", "caption": "..." } ],
//                     "table": { "head": ["..."], "rows": [["..."]] } } ] }
// Every frame is copied beside the page as f<n>.<ext>, so the out-dir is the
// whole artifact: publish its files as they are.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';

const [specPath, outDir] = process.argv.slice(2);
if (!specPath || !outDir) { console.error('usage: board.mjs <spec.json> <out-dir>'); process.exit(1); }
const spec = JSON.parse(readFileSync(specPath, 'utf8'));
mkdirSync(outDir, { recursive: true });

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const files = ['index.html'];
let n = 0;
const frame = (f) => {
  const name = `f${String(++n).padStart(3, '0')}${extname(f.src).toLowerCase()}`;
  copyFileSync(resolve(f.src), join(outDir, name));
  files.push(name);
  const tall = f.tall ? ' class="tall"' : '';
  return `<figure${tall}><button type="button" class="shot" aria-label="Enlarge: ${esc(f.label ?? f.caption ?? name)}"><img src="${name}" alt="${esc(f.caption ?? f.label ?? '')}" loading="lazy"></button>` +
    `<figcaption>${f.label ? `<b>${esc(f.label)}</b>` : ''}${f.caption ? `<span>${esc(f.caption)}</span>` : ''}</figcaption></figure>`;
};
const table = (t) => `<div class="scroll"><table><thead><tr>${t.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>` +
  `<tbody>${t.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const section = (s) => `<section><h2>${esc(s.heading)}</h2>${s.note ? `<p class="note">${esc(s.note)}</p>` : ''}` +
  `${s.table ? table(s.table) : ''}` +
  `${s.frames?.length ? `<div class="grid" style="--cols:${s.cols ?? 3}">${s.frames.map(frame).join('')}</div>` : ''}</section>`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(spec.title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Alegreya:ital,wght@0,500;0,800;1,500&family=Nunito:wght@400;700&display=swap" rel="stylesheet">
<style>
/* A light table for frames: a dark neutral ground so the pictures set the colour; captions in the game's own faces. */
:root {
  color-scheme: dark;
  --ground: #16181c; --panel: #1f2228; --rule: #343842;
  --ink: #ece6d8; --dim: #a39d8f; --flame: #ffb347;
  --display: 'Alegreya', Georgia, serif; --body: 'Nunito', system-ui, sans-serif;
}
* { box-sizing: border-box; }
html, body { margin: 0; background: var(--ground); color: var(--ink); font: 400 16px/1.5 var(--body); }
main { max-width: 1680px; margin: 0 auto; padding: 28px 20px 64px; display: flex; flex-direction: column; gap: 44px; }
header h1 { font: 800 clamp(28px, 4vw, 44px)/1.1 var(--display); margin: 0 0 10px; text-wrap: balance; }
header p { max-width: 68ch; margin: 0; color: var(--dim); }
h2 { font: 800 24px/1.2 var(--display); margin: 0 0 6px; text-wrap: balance; }
h2::before { content: ''; display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: var(--flame); margin-right: 10px; vertical-align: middle; }
.note { max-width: 72ch; margin: 0 0 16px; color: var(--dim); }
.grid { display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); gap: 14px; align-items: start; }
figure { margin: 0; background: var(--panel); border: 1px solid var(--rule); border-radius: 6px; overflow: hidden; }
.shot { display: block; width: 100%; padding: 0; border: 0; background: none; cursor: zoom-in; }
.shot:focus-visible { outline: 2px solid var(--flame); outline-offset: -2px; }
img { display: block; width: 100%; height: auto; }
figcaption { padding: 9px 12px 11px; display: flex; flex-direction: column; gap: 2px; font-size: 14px; }
figcaption b { font: 800 16px/1.2 var(--display); }
figcaption span { color: var(--dim); }
.scroll { overflow-x: auto; margin-bottom: 16px; }
table { border-collapse: collapse; font-variant-numeric: tabular-nums; font-size: 15px; }
th, td { text-align: left; padding: 6px 16px 6px 0; border-bottom: 1px solid var(--rule); white-space: nowrap; }
th { color: var(--dim); font-weight: 700; }
dialog { border: 0; padding: 0; background: transparent; max-width: 100vw; max-height: 100vh; }
dialog::backdrop { background: rgba(8, 9, 11, 0.92); }
dialog img { max-width: 98vw; max-height: 96vh; width: auto; cursor: zoom-out; }
@media (max-width: 900px) { .grid { grid-template-columns: repeat(min(var(--cols), 2), minmax(0, 1fr)); } }
@media (max-width: 480px) { .grid { grid-template-columns: 1fr; } }
</style>
</head>
<body>
<main>
<header><h1>${esc(spec.title)}</h1>${spec.lede ? `<p>${esc(spec.lede)}</p>` : ''}</header>
${spec.sections.map(section).join('\n')}
</main>
<dialog id="big"><img alt=""></dialog>
<script>
const big = document.getElementById('big'), bigImg = big.querySelector('img');
document.addEventListener('click', (e) => {
  const shot = e.target.closest('.shot');
  if (shot) { const im = shot.querySelector('img'); bigImg.src = im.src; bigImg.alt = im.alt; big.showModal(); return; }
  if (big.open) big.close();
});
</script>
</body>
</html>
`;
writeFileSync(join(outDir, 'index.html'), html);
console.log(JSON.stringify({ outDir: resolve(outDir), files }));
