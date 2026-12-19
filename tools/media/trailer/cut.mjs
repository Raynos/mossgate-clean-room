#!/usr/bin/env node
// Cuts the trailers from recorded frames, as tools/media/trailer/cuts.json says.
//
//   node tools/media/trailer/cut.mjs <frames dir> <out dir> [30 15] [--aspect l|p]
//
// <frames dir> holds <shot>-l / <shot>-p (trailer/shoot.mjs), card-l / card-p
// (shoot.mjs card), trailer-<edit>.wav (render.mjs; without it the cut is
// silent) and, for an edit with `titles`, titles/<edit>-<i>-<l|p>.png
// (titles.mjs), each laid over its beats with a short fade. Writes
// <file>.mp4 (landscape 1920x1080) and <file>-portrait.mp4 (1080x1920),
// <file> being the edit's `file` or <name>-<edit>s: H.264 High, yuv420p,
// 30 fps, AAC 160k at -16 LUFS, faststart, capped near 3.5 Mbps to stay under
// about 15 MB for 30 s (an edit's `crf`, `maxrate` and `bufsize` override
// these; `grid: true` takes each shot's frames from the beat grid, so every
// cut lands on the frame nearest its beat; `card: '<variant>'` takes the
// frames of card-<variant>, one of the adapter's trailer.cards). It prints
// the cut times, for review.mjs --cuts. Then a poster JPEG per file (<file>-poster.jpg, at the
// edit's `poster` beat, default the middle of the card) and a contact sheet
// (a frame every half second) in <frames dir>/_edit, outside the repo.
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const HERE = dirname(fileURLToPath(import.meta.url));
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const argv = process.argv.slice(2);
const ai = argv.indexOf('--aspect');
const ASPECTS = ai >= 0 ? [argv.splice(ai, 2)[1]] : ['l', 'p'];
if (argv.length < 2) { console.error('usage: cut.mjs <frames dir> <out dir> [30 15] [--aspect l|p]'); process.exit(1); }
const FR = resolve(argv[0]), OUT = resolve(argv[1]);
const cuts = JSON.parse(readFileSync(join(HERE, 'cuts.json'), 'utf8'));
const EDITS = argv.slice(2).length ? argv.slice(2) : Object.keys(cuts.edits);
const FPS = cuts.fps, PER_BEAT = (FPS * 60) / cuts.bpm;
const ff = (...a) => execFileSync(FFMPEG, ['-loglevel', 'error', '-y', ...a], { stdio: 'inherit' });
const work = join(FR, '_edit');
mkdirSync(OUT, { recursive: true }); mkdirSync(work, { recursive: true });

function framesOf(dir, start, n) {
  const d = join(FR, dir);
  const files = readdirSync(d).filter((f) => /\.(jpg|png)$/.test(f)).sort();
  if (start + n > files.length) throw new Error(`${dir}: wants frames ${start}..${start + n - 1}, has ${files.length}`);
  return files.slice(start, start + n).map((f) => join(d, f));
}

// One frame in a concat list. The framerate option matters: without it the demuxer stamps each JPEG at
// 25 fps, and the 30 fps encode then drops one frame in six and shows its neighbour twice.
const entry = (p) => `file '${p}'\noption framerate ${FPS}\nduration ${(1 / FPS).toFixed(6)}\n`;

for (const eid of EDITS) {
  const e = cuts.edits[eid];
  if (!e) throw new Error('no edit ' + eid + ' in cuts.json');
  for (const asp of ASPECTS) {
    const seq = [], log = [];
    let cardAt = -1, at = 0;
    for (const s of e.shots) {
      // `grid: true`: frames from the beat grid, not per shot, so every cut lands on the frame nearest its beat
      // with no drift
      const n = e.grid ? Math.round((at + s.beats) * PER_BEAT) - Math.round(at * PER_BEAT) : Math.round(s.beats * PER_BEAT);
      at += s.beats;
      let fr, name;
      if (s.card) {
        // the card is PNG screenshots; the concat demuxer takes one image format, so it joins as JPEG.
        // `card: true` is card-<aspect>; `card: '<variant>'` is card-<variant>-<aspect> (adapter.trailer.cards)
        const dir = (s.card === true ? 'card' : 'card-' + s.card) + '-' + asp;
        const src = join(FR, dir), dst = join(FR, dir + '-jpg');
        // again when the card was shot again: the count alone kept the old card in the cut
        const when = (d) => statSync(join(d, readdirSync(d).filter((f) => /^\d/.test(f)).sort().pop())).mtimeMs;
        if (!existsSync(dst) || readdirSync(dst).length < readdirSync(src).length || when(dst) < when(src)) {
          mkdirSync(dst, { recursive: true });
          ff('-i', join(src, '%05d.png'), '-q:v', '1', '-qmin', '1', '-start_number', '0', join(dst, '%05d.jpg'));
        }
        fr = framesOf(dir + '-jpg', 0, n); name = dir; cardAt = seq.length + Math.floor(n / 2);
      } else {
        fr = framesOf(`${s.shot}-${asp}`, asp === 'p' ? (s.pin ?? s.in) : s.in, n); name = s.shot;
      }
      log.push(`${(seq.length / FPS).toFixed(1).padStart(5)}s ${name} (${n} frames)`);
      seq.push(...fr);
    }
    const want = Math.round(e.beats * PER_BEAT);
    if (seq.length !== want) throw new Error(`${eid} ${asp}: ${seq.length} frames, want ${want}`);
    // titles (titles.mjs): each transparent PNG is laid over its own frames, faded in and out, and those
    // frames replace the plain ones in the list. (Laying them over in the one encode, as time-shifted
    // looped inputs, stalled ffmpeg's input queues.)
    for (const [i, t] of (e.titles || []).entries()) {
      const png = join(FR, 'titles', `${eid}-${i}-${asp}.png`);
      if (!existsSync(png)) throw new Error(`${eid} ${asp}: no title overlay ${png} (run titles.mjs)`);
      const a = Math.round(t.at * PER_BEAT), n = Math.min(seq.length - a, Math.round(t.beats * PER_BEAT));
      const d = n / FPS, f = Math.min(0.35, d / 4), dir = join(work, `title-${eid}-${asp}-${i}`), part = dir + '.txt';
      mkdirSync(dir, { recursive: true });
      writeFileSync(part, seq.slice(a, a + n).map((p) => entry(p)).join('') + `file '${seq[a + n - 1]}'\n`);
      ff('-f', 'concat', '-safe', '0', '-i', part, '-loop', '1', '-framerate', String(FPS), '-t', d.toFixed(3), '-i', png,
        '-filter_complex', `[0:v]settb=1/${FPS},setpts=N[b0];[1:v]settb=1/${FPS},setpts=N[t0];[t0][b0]scale2ref[t][b];[t]format=rgba,fade=t=in:st=0:d=${f.toFixed(3)}:alpha=1,fade=t=out:st=${(d - f).toFixed(3)}:d=${f.toFixed(3)}:alpha=1[tt];[b][tt]overlay=shortest=1:format=auto`,
        '-fps_mode', 'passthrough', '-frames:v', String(n), '-q:v', '1', '-qmin', '1', '-start_number', '0', join(dir, '%05d.jpg'));
      for (let k = 0; k < n; k++) {
        const fk = join(dir, String(k).padStart(5, '0') + '.jpg');
        if (!existsSync(fk)) throw new Error(`${eid} ${asp}: title ${i} made ${k} of ${n} frames`);
        seq[a + k] = fk;
      }
    }
    const lst = join(work, `${eid}-${asp}.txt`);
    writeFileSync(lst, seq.map((p) => entry(p)).join('') + `file '${seq[seq.length - 1]}'\n`);
    const size = asp === 'l' ? '1920:1080' : '1080:1920';
    const base = (e.file || `${cuts.name || 'trailer'}-${eid}s`) + (asp === 'l' ? '' : '-portrait');
    const out = join(OUT, base + '.mp4'), wav = join(FR, `trailer-${eid}.wav`), dur = seq.length / FPS;
    const sound = existsSync(wav);
    const cmd = ['-f', 'concat', '-safe', '0', '-i', lst, ...(sound ? ['-i', wav] : []),
      '-vf', `scale=${size}:flags=lanczos:in_range=pc:out_range=tv,fps=${FPS},format=yuv420p`, '-color_range', 'tv', '-t', dur.toFixed(3),
      '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-crf', String(e.crf ?? 20), '-maxrate', String(e.maxrate || '3.5M'), '-bufsize', String(e.bufsize || '7M'),
      '-g', String(FPS), '-r', String(FPS), '-movflags', '+faststart'];
    // the game mixes for a phone speaker under play; a trailer stands alone, so it is brought to -16 LUFS
    if (sound) cmd.push('-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-af', `loudnorm=I=-16:TP=-1.5:LRA=11,afade=t=out:st=${(dur - 0.25).toFixed(3)}:d=0.25`);
    ff(...cmd, out);
    console.log(`${base}.mp4: ${dur.toFixed(1)} s, ${(statSync(out).size / 1e6).toFixed(1)} MB, ${sound ? 'sound' : 'silent'}`);
    for (const l of log) console.log('   ', l);
    console.log('    cuts: ' + log.slice(1).map((l) => l.trim().split('s ')[0]).join(','));
    const pf = e.poster !== undefined ? Math.round(e.poster * PER_BEAT) : cardAt >= 0 ? cardAt : Math.floor(seq.length / 2);
    ff('-i', seq[Math.min(seq.length - 1, pf)], '-vf', `scale=${size}:flags=lanczos`, '-q:v', '3', join(OUT, base + '-poster.jpg'));
    const cols = asp === 'l' ? 10 : 15, w = asp === 'l' ? 192 : 128, rows = Math.ceil(Math.floor(dur * 2) / cols);
    ff('-i', out, '-vf', `fps=2,scale=${w}:-1,tile=${cols}x${rows}`, '-frames:v', '1', join(work, base + '-sheet.jpg'));
  }
}
