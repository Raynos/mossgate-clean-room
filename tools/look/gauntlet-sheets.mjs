import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const sizes = { p: [208, 290, 5], l: [240, 150, 5], d: [275, 175, 4] };
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[ch]);
const href = path => path.split('/').map(encodeURIComponent).join('/');
const magick = (...args) => execFileSync(process.env.MAGICK || 'magick', args);
const font = process.env.LOOK_FONT ?? [
  '/System/Library/Fonts/Helvetica.ttc',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
].find(existsSync) ?? 'DejaVu-Sans';
const round = n => Number.isFinite(n) ? n.toFixed(1) : '?';

function label(frame) {
  const camera = frame.camera;
  const time = Number.isFinite(camera?.seconds) ? ' ' + round(camera.seconds) + 's' : '';
  const position = camera?.position?.map(round).join(', ');
  return [
    frame.id + ' [' + frame.layout + ']' + time,
    position ? `FOV ${round(camera.fov)}   XYZ ${position}` : frame.state,
  ];
}

function sheets(dir, temp, name, frames, layout, revision) {
  const [w, h, cols] = sizes[layout];
  const count = cols * 3;
  const paths = [];
  for (let i = 0; i < frames.length; i += count) {
    const tiles = frames.slice(i, i + count).flatMap((frame, index) => [
      '-label', label(frame).join('\n'), frame.input || `xc:#20272d[${w}x${h}]`,
    ]);
    const part = String(Math.floor(i / count) + 1).padStart(2, '0');
    const page = name + '-' + part + '.jpg';
    const contact = join(temp, 'contact.jpg');
    magick('montage', '-font', font, '-pointsize', '11',
      '-fill', '#eef3fb', '-background', '#20272d', ...tiles,
      '-tile', cols + 'x', '-geometry', `${w}x${h}+7+6`, contact);
    magick(contact, '-gravity', 'north', '-background', '#141a20', '-splice', '0x36',
      '-font', font, '-pointsize', '15', '-fill', '#eef3fb',
      '-annotate', '+0+8', `${name} ${part} | ${revision.head.slice(0, 12)} | ${revision.bundle}`,
      '-quality', '86', join(dir, page));
    paths.push(page);
  }
  return paths;
}

export function writeSheets(root, run, manifest) {
  const dir = join(run, 'sheets');
  mkdirSync(dir, { recursive: true });
  const temp = mkdtempSync(join(tmpdir(), 'mossgate-gauntlet-sheet-'));
  const { revision, stillFrames, motionFrames, reachableFrames, mappings } = manifest;
  const frames = [...stillFrames, ...motionFrames, ...reachableFrames].filter(frame => frame.state !== 'outside run');
  const cards = [];
  try {
    for (const [category, counts] of Object.entries(manifest.totals)) {
      for (const layout of Object.keys(counts)) {
        const rows = frames.filter(frame => frame.id.startsWith(category + '/') && frame.layout === layout);
        if (!rows.length) continue;
        const name = category + '-' + layout;
        const summary = counts[layout];
        const pages = sheets(dir, temp, name, rows.map(frame => ({ ...frame, input: frame.image && join(run, frame.image) })), layout, revision);
        cards.push(`<section><h2>${name}</h2><p>${summary.captured}/${rows.length} captured with camera data; ${summary.reviewed} reviewed</p>
          ${pages.map(page => `<a href="sheets/${href(page)}"><img class="sheet" src="sheets/${href(page)}" alt="${esc(page)}"></a>`).join('')}
          <ul>${rows.map(frame => `<li>${frame.image ? `<a href="${href(frame.image)}">${esc(frame.stem)}</a>` : esc(frame.stem)}
            · ${esc(frame.state)}${frame.routeChecks ? ' · ' + esc(frame.routeChecks.control) : ''} · ${frame.review ? esc(frame.review.verdict + ' — ' + frame.review.note) : 'unreviewed'}</li>`).join('')}</ul></section>`);
      }
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }

  const asset = (file, base = root) => esc(pathToFileURL(join(base, file)).href);
  const checks = manifest.cameraChecks;
  const lockSummary = checks ? `<p>Camera lock: ${checks.filter(check => check.pass).length}/${checks.length} matched.</p>` : '';
  const blindSummary = manifest.blind ? `<p>Independent adjudication: ${manifest.blind.eligible ? 'eligible' : 'diagnostic'}.</p>` : '';
  const comparison = mappings.map(mapping => {
    const current = mapping.desktop;
    return `<figure><figcaption>${esc(mapping.plate)} · ${esc(mapping.scene)}</figcaption>
      <a href="${asset(mapping.original)}"><img src="${asset(mapping.original)}" alt="${esc(mapping.originalKind)}"></a>
      <a href="${asset(mapping.target, mapping.targetRoot)}"><img src="${asset(mapping.target, mapping.targetRoot)}" alt="Locked Cel target"></a>
      ${current.image ? `<a href="${href(current.image)}"><img src="${href(current.image)}" alt="Current playable desktop"></a>` : '<span>Current desktop unavailable</span>'}</figure>`;
  }).join('');
  writeFileSync(join(run, 'index.html'), `<!doctype html><html lang="en"><meta charset="utf-8">
<title>Mossgate look gauntlet</title><style>
body {background:#141a20;color:#eef3fb;font:16px system-ui;max-width:1400px;margin:2rem auto;padding:0 1rem}
a {color:#acd5ff} section {margin:3rem 0} .sheet {width:min(100%, 1100px);display:block;margin:1rem 0}
ul {columns:2} figure {margin:1rem 0} figure img {width:min(31%,350px);height:190px;object-fit:contain;vertical-align:middle}
</style><h1>Mossgate look gauntlet</h1><p>${esc(revision.head)} · ${esc(revision.bundle)} · ${esc(revision.look)} · ${esc(revision.identity)}</p>
<p><a href="manifest.json">Camera and coverage manifest</a> · <a href="production-modules.json">Production module inventory</a></p>
${lockSummary}${blindSummary}
${cards.join('')}
<section><h2>Approved Cel mappings</h2><p>Original game reference, locked Cel target, current playable desktop.</p>${comparison}</section>
</html>`);
}
