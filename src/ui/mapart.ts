// The zone drawn as a page of the same book as the world: an ink drawing on parchment (contours, hachures,
// shores, roads, a glyph for every kind of country) that takes watercolour wherever the land has woken.
// Used by the minimap and the big map; the picture repaints itself as fires are lit.
import { mulberry32 } from '../core/math';
import { ZONES, type ZoneId } from '../data/roster';
import { G } from '../render/globals';
import { waterAt } from '../render/water';
import { Heights } from '../world/heights';
import { P, ROADS, zoneAt } from '../world/layout';
import { MAP_N, MASK_N, type Maps } from '../world/maps';
import { SHAFTS, type Under, type UnderZone } from '../world/under';

/** The art is this many pixels square; hud and the map window read from it by `mapX`. */
export const MAP_PX = 1024;
/** Heights and washes are worked out on this grid and drawn up. */
const GRID = 512;

const PARCH: [number, number, number] = [238, 227, 198];
/** The glyph grid, in art pixels. */
const STEP_PX = 23;
const INK = '58, 40, 28';

/** Where each surface country's name sits on the map (world x, z), found from the land itself. */
export const ZONE_LABELS: { id: ZoneId; x: number; z: number }[] = [];

/** World (x,z) → map pixel. */
export const mapX = (x: number): number => ((x + 250) / 500) * MAP_PX;

export function paintZoneMap(H: Heights, maps: Maps): { canvas: HTMLCanvasElement; refresh: () => void } {
  const N = MAP_PX, n = GRID;
  const mk = (size: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    return [c, c.getContext('2d')!];
  };
  const at = (i: number, size: number): number => ((i + 0.5) / size) * 500 - 250;

  // ---- the land: heights and water on the grid
  const hs = new Float32Array(n * n), wet = new Uint8Array(n * n), dep = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = at(i, n), z = at(j, n), k = j * n + i;
    const h = (hs[k] = H.h(x, z));
    const wy = waterAt(H, x, z);
    dep[k] = Math.max(-1, Math.min(1.5, wy - h - 0.05));
    if (wy > h + 0.05) wet[k] = Math.min(255, Math.round((wy - h) * 90 + 60));
  }
  const hAt = (fi: number, fj: number): number => {
    const i0 = Math.max(0, Math.min(n - 2, Math.floor(fi))), j0 = Math.max(0, Math.min(n - 2, Math.floor(fj)));
    const tx = Math.max(0, Math.min(1, fi - i0)), ty = Math.max(0, Math.min(1, fj - j0)), k = j0 * n + i0;
    return (hs[k] * (1 - tx) + hs[k + 1] * tx) * (1 - ty) + (hs[k + n] * (1 - tx) + hs[k + n + 1] * tx) * ty;
  };
  // the shore is drawn from a softened field, so its line runs smooth at any zoom
  for (let pass = 0; pass < 2; pass++) {
    const src = dep.slice();
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
      const k = j * n + i;
      dep[k] = (src[k] * 4 + (src[k - 1] + src[k + 1] + src[k - n] + src[k + n]) * 2 + src[k - n - 1] + src[k - n + 1] + src[k + n - 1] + src[k + n + 1]) / 16;
    }
  }
  const dAt = (fi: number, fj: number): number => {
    const i0 = Math.max(0, Math.min(n - 2, Math.floor(fi))), j0 = Math.max(0, Math.min(n - 2, Math.floor(fj)));
    const tx = Math.max(0, Math.min(1, fi - i0)), ty = Math.max(0, Math.min(1, fj - j0)), k = j0 * n + i0;
    return (dep[k] * (1 - tx) + dep[k + 1] * tx) * (1 - ty) + (dep[k + n] * (1 - tx) + dep[k + n + 1] * tx) * ty;
  };
  // a small table of noise for the paper's mottle and the pigment's grain
  const rnd = mulberry32(4117);
  const T = 64, tab = new Float32Array(T * T);
  for (let i = 0; i < T * T; i++) tab[i] = rnd();
  const noise = (x: number, y: number): number => {
    const i = Math.floor(x), j = Math.floor(y), tx = x - i, ty = y - j;
    const a = tab[((j & 63) << 6) | (i & 63)], b = tab[((j & 63) << 6) | ((i + 1) & 63)];
    const c = tab[(((j + 1) & 63) << 6) | (i & 63)], d = tab[(((j + 1) & 63) << 6) | ((i + 1) & 63)];
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
  };

  // ---- the watercolour: washes that multiply over the drawing
  const [paintSmall, pctx] = mk(n);
  {
    const img = pctx.createImageData(n, n), d = img.data;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, o = k * 4, h = hs[k];
      const hl = hs[j * n + Math.max(0, i - 1)], hu = hs[Math.max(0, j - 1) * n + i];
      const bi = (Math.min(MAP_N - 1, Math.floor((j / n) * MAP_N)) * MAP_N + Math.min(MAP_N - 1, Math.floor((i / n) * MAP_N))) * 4;
      // the country's own green, thinned with water
      let r = maps.biome[bi] * 0.8 + PARCH[0] * 0.2, g = maps.biome[bi + 1] * 0.8 + PARCH[1] * 0.2, b = maps.biome[bi + 2] * 0.8 + PARCH[2] * 0.2;
      // pale on the tops
      const top = Math.max(0, Math.min(1, (h - 300) / 150));
      r += (244 - r) * top * 0.55; g += (238 - g) * top * 0.55; b += (218 - b) * top * 0.55;
      // light from the north-west, as on old maps: the far side of every hill takes a violet wash
      const s = Math.max(-1, Math.min(1, ((h - hl) + (h - hu)) * 0.42));
      if (s < 0) { r *= 1 + s * 0.3; g *= 1 + s * 0.27; b *= 1 + s * 0.1; }
      else { r += (255 - r) * s * 0.22; g += (250 - g) * s * 0.22; b += (225 - b) * s * 0.22; }
      if (wet[k]) {
        const w = Math.min(1, wet[k] / 200);
        r += (132 - r) * w; g += (184 - g) * w; b += (212 - b) * w;
        // the wash pools darker at the shore
        const shore = !wet[k - 1] || !wet[k + 1] || !wet[Math.max(0, k - n)] || !wet[Math.min(n * n - 1, k + n)];
        if (shore) { r *= 0.8; g *= 0.86; b *= 0.92; }
      }
      // granulation
      const gr = 0.955 + noise(i * 0.37, j * 0.37) * 0.06 + noise(i * 0.045, j * 0.045) * 0.05;
      // stored as what it does to the parchment under it
      d[o] = Math.min(255, (r * gr * 255) / PARCH[0]); d[o + 1] = Math.min(255, (g * gr * 255) / PARCH[1]); d[o + 2] = Math.min(255, (b * gr * 255) / PARCH[2]); d[o + 3] = 255;
    }
    pctx.putImageData(img, 0, 0);
  }
  const [paint, wctx] = mk(N);
  wctx.imageSmoothingEnabled = true;
  wctx.drawImage(paintSmall, 0, 0, N, N);

  // ---- the drawing: parchment, contours, hachures, shores
  const [ink, ictx] = mk(N);
  // two countries are drawn with closer contours, since their relief is what they are: the quarry's benches and
  // the low mounds of the downs. Which country a point is in, on a coarse grid.
  const ZG = 128, zg = new Uint8Array(ZG * ZG);
  for (let j = 0; j < ZG; j++) for (let i = 0; i < ZG; i++) { const id = zoneAt(at(i, ZG), at(j, ZG)); zg[j * ZG + i] = id === 'quarry' ? 1 : id === 'downs' ? 2 : 0; }
  {
    const img = ictx.createImageData(N, N), d = img.data;
    const f = n / N;
    let prev = new Float32Array(N), row = new Float32Array(N);
    let dprev = new Float32Array(N), drow = new Float32Array(N);
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) { row[i] = hAt(i * f, j * f); drow[i] = dAt(i * f, j * f); }
      for (let i = 0; i < N; i++) {
        const o = (j * N + i) * 4, h = row[i], hl = row[Math.max(0, i - 1)], hu = j ? prev[i] : h;
        // the sheet: mottled, and a little foxed toward its edges
        const edge = Math.max(Math.abs(i / N - 0.5), Math.abs(j / N - 0.5)) * 2;
        const m = 0.955 + noise(i * 0.021, j * 0.021) * 0.06 + noise(i * 0.19, j * 0.19) * 0.03 - Math.max(0, edge - 0.82) * 0.5;
        let a = 0;
        const under = drow[i] > 0;
        // the shore: one firm line where water meets land
        const shore = under !== (drow[Math.max(0, i - 2)] > 0) || under !== ((j ? dprev[i] : drow[i]) > 0);
        if (under) {
          // water: short level strokes
          if (j % 9 === 0 && noise(i * 0.09, j * 0.31) > 0.52) a = 0.26;
        } else {
          const c = Math.floor(h / 14), cl = Math.floor(hl / 14), cu = Math.floor(hu / 14);
          // a contour every 14 m, a heavier one every fifth
          if (c !== cl || c !== cu) a = c % 5 === 0 || (c !== cl ? cl : cu) % 5 === 0 ? 0.5 : 0.24;
          // hachures on the steep
          const steep = Math.hypot(h - hl, h - hu) * (N / 500);
          if (steep > 0.55 && (i + j * 2) % 7 < 2) a = Math.max(a, Math.min(0.4, (steep - 0.55) * 0.5));
          const zk = zg[Math.min(ZG - 1, Math.floor((j / N) * ZG)) * ZG + Math.min(ZG - 1, Math.floor((i / N) * ZG))];
          if (zk) {
            // benches every 3.5 m, the line lifted here and there as a pen is; in the quarry a cut face is
            // hatched dark
            const b = Math.floor(h / 3.5), bl = Math.floor(hl / 3.5), bu = Math.floor(hu / 3.5);
            if ((b !== bl || b !== bu) && noise(i * 0.05, j * 0.05) > 0.3) a = Math.max(a, zk === 1 ? 0.42 : 0.2);
            if (zk === 1 && steep > 0.38 && (i + j) % 4 < 2) a = Math.max(a, Math.min(0.62, 0.2 + (steep - 0.38) * 0.7));
          }
        }
        if (shore) a = 0.72;
        d[o] = PARCH[0] * m * (1 - a) + 58 * a; d[o + 1] = PARCH[1] * m * (1 - a) + 40 * a; d[o + 2] = PARCH[2] * m * (1 - a) + 28 * a; d[o + 3] = 255;
      }
      const t = prev; prev = row; row = t;
      const dt = dprev; dprev = drow; drow = dt;
    }
    ictx.putImageData(img, 0, 0);
  }

  // ---- roads: a tan wash in the paint, a dashed line in the drawing
  const px = (v: number): number => mapX(v);
  const road = (ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[]): void => {
    ctx.beginPath();
    ctx.moveTo(px(pts[0][0]), px(pts[0][1]));
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, mz = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(px(pts[i][0]), px(pts[i][1]), px(mx), px(mz));
    }
    ctx.lineTo(px(pts[pts.length - 1][0]), px(pts[pts.length - 1][1]));
    ctx.stroke();
  };
  wctx.lineCap = wctx.lineJoin = ictx.lineCap = ictx.lineJoin = 'round';
  for (const r of ROADS) {
    wctx.strokeStyle = 'rgb(246, 226, 188)'; wctx.lineWidth = Math.max(4, r.w * 2.1 * (N / 500)); road(wctx, r.pts);
    ictx.strokeStyle = `rgba(${INK}, 0.6)`; ictx.lineWidth = 1.5; ictx.setLineDash([7, 5]); road(ictx, r.pts);
  }
  ictx.setLineDash([]);

  // ---- a glyph for every kind of country, and where each country's name goes
  const GN = Math.ceil(N / STEP_PX);
  const cells: ZoneId[] = new Array(GN * GN);
  const grng = mulberry32(977);
  const STEP = STEP_PX;
  // the places drawn as themselves further down, each with the room it needs: [x, z, radius in metres]
  const MOUND: [number, number] = [P.barrow[0] - 6, P.barrow[1] + 5];
  const SIGHTS: [number, number, number][] = [[P.thornring[0], P.thornring[1], 31], [P.nine_wicks[0], P.nine_wicks[1], 14], [MOUND[0], MOUND[1], 30], [P.tumbledown[0], P.tumbledown[1], 12], [P.great_oak[0], P.great_oak[1], 13]];
  const DENSITY: Partial<Record<ZoneId, number>> = { thicket: 0.85, meadow: 0.2, bog: 0.5, quarry: 0.34, ridge: 0.42, downs: 0.36 };
  ictx.lineWidth = 1.15;
  for (let gj = 0; gj < N / STEP; gj++) for (let gi = 0; gi < N / STEP; gi++) {
    const cx = (gi + 0.2 + grng() * 0.6) * STEP, cy = (gj + 0.2 + grng() * 0.6) * STEP, pick = grng(), size = 0.8 + grng() * 0.5;
    const x = (cx / N) * 500 - 250, z = (cy / N) * 500 - 250;
    const id = zoneAt(x, z);
    if (gi < GN && gj < GN) cells[gj * GN + gi] = id;
    const k = Math.min(n - 1, Math.floor((cy / N) * n)) * n + Math.min(n - 1, Math.floor((cx / N) * n));
    const mi = (Math.floor((cy / N) * MASK_N) * MASK_N + Math.floor((cx / N) * MASK_N)) * 4;
    if (wet[k] || maps.mask[mi] > 40 || pick > (DENSITY[id] ?? 0)) continue;
    if (SIGHTS.some(([lx, lz, lr]) => Math.hypot(x - lx, z - lz) < lr)) continue; // a drawn landmark stands here
    ictx.strokeStyle = `rgba(${INK}, 0.62)`;
    ictx.fillStyle = `rgba(${INK}, 0.62)`;
    const u = 3.4 * size;
    ictx.beginPath();
    if (id === 'thicket') {
      // a round-headed tree, with its shade side drawn twice
      ictx.arc(cx, cy - u * 1.2, u, 0, Math.PI * 2);
      ictx.moveTo(cx, cy - u * 0.2); ictx.lineTo(cx, cy + u * 0.9);
      ictx.moveTo(cx + u * 0.55, cy - u * 1.75); ictx.arc(cx, cy - u * 1.2, u * 0.62, -0.9, 1.1);
      ictx.stroke();
      wctx.fillStyle = 'rgba(96, 150, 104, 0.85)';
      wctx.beginPath(); wctx.arc(cx, cy - u * 1.2, u, 0, Math.PI * 2); wctx.fill();
    } else if (id === 'meadow') {
      // a tuft of grass
      ictx.moveTo(cx - u * 0.7, cy - u * 0.8); ictx.lineTo(cx - u * 0.2, cy);
      ictx.moveTo(cx, cy - u * 1.1); ictx.lineTo(cx, cy);
      ictx.moveTo(cx + u * 0.7, cy - u * 0.8); ictx.lineTo(cx + u * 0.2, cy);
      ictx.stroke();
    } else if (id === 'bog') {
      // reeds over a line of water
      ictx.moveTo(cx - u * 1.2, cy); ictx.lineTo(cx + u * 1.2, cy);
      ictx.moveTo(cx - u * 0.4, cy); ictx.lineTo(cx - u * 0.6, cy - u * 1.3);
      ictx.moveTo(cx + u * 0.3, cy); ictx.lineTo(cx + u * 0.4, cy - u * 1.5);
      ictx.stroke();
    } else if (id === 'quarry') {
      // a cut block
      ictx.moveTo(cx - u, cy); ictx.lineTo(cx - u * 0.8, cy - u * 1.1); ictx.lineTo(cx + u * 0.7, cy - u * 1.2); ictx.lineTo(cx + u, cy); ictx.closePath();
      ictx.moveTo(cx + u * 0.7, cy - u * 1.2); ictx.lineTo(cx + u * 0.35, cy);
      ictx.stroke();
    } else if (id === 'ridge') {
      // a crag, hatched on its east side
      ictx.moveTo(cx - u * 1.2, cy); ictx.lineTo(cx, cy - u * 1.7); ictx.lineTo(cx + u * 1.2, cy);
      ictx.moveTo(cx + u * 0.2, cy - u * 1.0); ictx.lineTo(cx + u * 0.5, cy - u * 0.2);
      ictx.moveTo(cx + u * 0.55, cy - u * 0.6); ictx.lineTo(cx + u * 0.8, cy - u * 0.1);
      ictx.stroke();
    } else if (id === 'downs') {
      // a barrow mound with its door
      ictx.arc(cx, cy, u * 1.15, Math.PI, 0);
      ictx.stroke();
      ictx.fillRect(cx - u * 0.18, cy - u * 0.5, u * 0.36, u * 0.5);
    }
  }
  // the Thicket is a stand, not a scatter: its trees are gathered under a few big overlapping canopies, each a
  // deeper green wash with a scalloped ink edge, laid where the wood is thickest and never over a road or water
  {
    const tc: [number, number][] = [];
    for (let gj = 0; gj < GN; gj++) for (let gi = 0; gi < GN; gi++) {
      if (cells[gj * GN + gi] !== 'thicket') continue;
      const cx = (gi + 0.5) * STEP, cy = (gj + 0.5) * STEP;
      const k = Math.min(n - 1, Math.floor((cy / N) * n)) * n + Math.min(n - 1, Math.floor((cx / N) * n));
      const mi = (Math.floor((cy / N) * MASK_N) * MASK_N + Math.floor((cx / N) * MASK_N)) * 4;
      if (!wet[k] && maps.mask[mi] <= 40) tc.push([cx, cy]);
    }
    const picks: [number, number][] = [];
    const crng = mulberry32(4411);
    for (let c = 0; c < 9 && tc.length; c++) {
      // the next canopy goes as far from the others as the wood allows
      let best = tc[0], bd = -1;
      for (const t of tc) {
        let dmin = 1e9;
        for (const q of picks) dmin = Math.min(dmin, Math.hypot(t[0] - q[0], t[1] - q[1]));
        if (!picks.length) dmin = -Math.hypot(t[0] - N * 0.3, t[1] - N * 0.6);
        if (dmin > bd) { bd = dmin; best = t; }
      }
      if (picks.length && bd < STEP * 2.4) break;
      picks.push(best);
    }
    for (const [px, py] of picks) {
      const lobes = 6 + Math.floor(crng() * 3), R = STEP * (1.25 + crng() * 0.5);
      const ls: [number, number, number][] = [];
      for (let l = 0; l < lobes; l++) {
        const a = (l / lobes) * Math.PI * 2 + crng() * 0.5, d = R * (0.45 + crng() * 0.4);
        const lx = px + Math.cos(a) * d, ly = py + Math.sin(a) * d * 0.8, lr = R * (0.42 + crng() * 0.22);
        const mi = (Math.min(MASK_N - 1, Math.max(0, Math.floor((ly / N) * MASK_N))) * MASK_N + Math.min(MASK_N - 1, Math.max(0, Math.floor((lx / N) * MASK_N)))) * 4;
        if (maps.mask[mi] > 40) continue;
        ls.push([lx, ly, lr]);
      }
      ls.push([px, py, R * 0.6]);
      wctx.fillStyle = 'rgba(74, 128, 92, 0.5)';
      for (const [lx, ly, lr] of ls) { wctx.beginPath(); wctx.arc(lx, ly, lr, 0, Math.PI * 2); wctx.fill(); }
      // the scallops: each lobe's outward arc, and a second short stroke on its shade side
      ictx.strokeStyle = `rgba(${INK}, 0.5)`; ictx.lineWidth = 1.3;
      for (const [lx, ly, lr] of ls) {
        if (lx === px && ly === py) continue;
        const out = Math.atan2(ly - py, lx - px);
        ictx.beginPath(); ictx.arc(lx, ly, lr, out - 1.25, out + 1.25); ictx.stroke();
        if (Math.cos(out - 0.6) > 0.2) { ictx.beginPath(); ictx.arc(lx, ly, lr * 0.72, out - 0.5, out + 0.7); ictx.stroke(); }
      }
    }
  }
  // ---- the old places, drawn as themselves: a map-maker walks a country and puts down what a traveller steers by
  {
    const K = N / 500, ink = (al: number): string => `rgba(${INK}, ${al})`;
    const onRoad = (wx: number, wz: number): boolean => maps.mask[(Math.min(MASK_N - 1, Math.max(0, Math.floor(((wz + 250) / 500) * MASK_N))) * MASK_N + Math.min(MASK_N - 1, Math.max(0, Math.floor(((wx + 250) / 500) * MASK_N)))) * 4] > 40;
    const lrng = mulberry32(6061);
    /** A standing stone: a small upright block with its shade side filled. */
    const stone = (wx: number, wz: number, h: number): void => {
      const x = px(wx), y = px(wz), w = h * 0.5;
      ictx.fillStyle = 'rgba(236, 228, 206, 0.95)';
      ictx.beginPath(); ictx.moveTo(x - w, y); ictx.lineTo(x - w * 0.8, y - h); ictx.lineTo(x + w * 0.7, y - h * 1.08); ictx.lineTo(x + w, y); ictx.closePath(); ictx.fill();
      ictx.strokeStyle = ink(0.8); ictx.lineWidth = 1.1; ictx.stroke();
      ictx.fillStyle = ink(0.55);
      ictx.beginPath(); ictx.moveTo(x + w * 0.15, y - h * 1.02); ictx.lineTo(x + w * 0.7, y - h * 1.08); ictx.lineTo(x + w, y); ictx.lineTo(x + w * 0.3, y); ictx.closePath(); ictx.fill();
    };
    // the Thornring: its three rings of stones, the far side drawn first so the near stones stand before it
    {
      const [cx, cz] = P.thornring, all: [number, number, number][] = [];
      for (const [rad, cnt, h, ph] of [[11, 9, 5.2, 0], [18.5, 13, 6.0, 0.4], [26.5, 17, 6.8, 1.016]] as const) {
        for (let i = 0; i < cnt; i++) {
          const a = (i / cnt) * Math.PI * 2 + ph, wx = cx + Math.cos(a) * rad, wz = cz + Math.sin(a) * rad;
          if (!onRoad(wx, wz)) all.push([wx, wz, h * (0.85 + lrng() * 0.3)]);
        }
        wctx.strokeStyle = 'rgba(214, 196, 150, 0.5)'; wctx.lineWidth = 3;
        wctx.beginPath(); wctx.arc(px(cx), px(cz), rad * K, 0, Math.PI * 2); wctx.stroke();
      }
      all.sort((p, q) => p[1] - q[1]);
      for (const [wx, wz, h] of all) stone(wx, wz, h);
    }
    // the Nine Wicks: nine little fires in a ring round their stone
    {
      const [cx, cz] = P.nine_wicks;
      stone(cx, cz, 7);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2, x = px(cx + Math.cos(a) * 9.5), y = px(cz + Math.sin(a) * 9.5);
        ictx.strokeStyle = ink(0.8); ictx.lineWidth = 1.1;
        ictx.beginPath(); ictx.moveTo(x, y); ictx.lineTo(x, y - 4); ictx.stroke();
        ictx.fillStyle = 'rgba(232, 150, 60, 0.95)';
        ictx.beginPath(); ictx.moveTo(x, y - 8.5); ictx.quadraticCurveTo(x + 2.6, y - 5, x, y - 3.6); ictx.quadraticCurveTo(x - 2.6, y - 5, x, y - 8.5); ictx.fill();
      }
    }
    // the Great Barrow: a long mound drawn in hachures, two rows down its flanks, and the door in its south-east end
    {
      const [mx, mz] = MOUND, ax = 27 * K, ay = 19 * K, tilt = -0.5;
      wctx.fillStyle = 'rgba(150, 168, 110, 0.55)';
      wctx.beginPath(); wctx.ellipse(px(mx), px(mz), ax, ay, tilt, 0, Math.PI * 2); wctx.fill();
      ictx.strokeStyle = ink(0.62); ictx.lineWidth = 1.1;
      for (const [k, cnt, len] of [[1, 46, 7], [0.62, 26, 6]] as const) {
        ictx.beginPath();
        for (let i = 0; i < cnt; i++) {
          const a = (i / cnt) * Math.PI * 2 + lrng() * 0.08, ca = Math.cos(a), sa = Math.sin(a);
          if (lrng() < 0.14) continue; // a pen lifts
          const ex = ca * ax * k, ey = sa * ay * k, l = len * (0.7 + lrng() * 0.6);
          const nx = ca / ax, ny = sa / ay, nl = Math.hypot(nx, ny);
          const rot = (vx: number, vy: number): [number, number] => [px(mx) + vx * Math.cos(tilt) - vy * Math.sin(tilt), px(mz) + vx * Math.sin(tilt) + vy * Math.cos(tilt)];
          const [x0, y0] = rot(ex, ey), [x1, y1] = rot(ex + (nx / nl) * l, ey + (ny / nl) * l);
          ictx.moveTo(x0, y0); ictx.lineTo(x1, y1);
        }
        ictx.stroke();
      }
      // the door: two uprights and a capstone, dark between them
      const dx = px(-181), dy = px(173.5);
      ictx.fillStyle = ink(0.85); ictx.fillRect(dx - 2.4, dy - 6, 4.8, 6);
      ictx.strokeStyle = ink(0.9); ictx.lineWidth = 1.6;
      ictx.beginPath(); ictx.moveTo(dx - 4, dy); ictx.lineTo(dx - 3.6, dy - 7.5); ictx.moveTo(dx + 4, dy); ictx.lineTo(dx + 3.6, dy - 7.5); ictx.moveTo(dx - 5.6, dy - 8.3); ictx.lineTo(dx + 5.6, dy - 8.6); ictx.stroke();
    }
    // the Tumbledown: what is left of its walls, and the rubble that fell from them
    {
      const x = px(P.tumbledown[0]), y = px(P.tumbledown[1]);
      ictx.save(); ictx.translate(x, y); ictx.rotate(0.35);
      ictx.strokeStyle = ink(0.8); ictx.lineWidth = 2;
      ictx.beginPath();
      ictx.moveTo(-9, 6); ictx.lineTo(-9, -6); ictx.lineTo(-2, -6);
      ictx.moveTo(3, -6); ictx.lineTo(9, -6); ictx.lineTo(9, -1);
      ictx.moveTo(9, 4); ictx.lineTo(9, 6); ictx.lineTo(2, 6);
      ictx.moveTo(-3, 6); ictx.lineTo(-6, 6);
      ictx.stroke();
      ictx.fillStyle = ink(0.7);
      for (const [rx, ry] of [[0.5, -8.5], [11.5, 1.5], [-0.5, 8.5], [12, 3.5], [-11.5, 8]]) { ictx.beginPath(); ictx.arc(rx, ry, 1.1, 0, Math.PI * 2); ictx.fill(); }
      ictx.restore();
    }
    // the Great Oak: one tree a traveller can see from the Hollow, drawn three times the size of any other
    {
      const x = px(P.great_oak[0]), y = px(P.great_oak[1]), R = 11;
      wctx.fillStyle = 'rgba(70, 122, 84, 0.9)';
      ictx.strokeStyle = ink(0.8); ictx.lineWidth = 1.5;
      ictx.beginPath(); ictx.moveTo(x - 2.2, y + 8); ictx.lineTo(x - 1.4, y); ictx.moveTo(x + 2.2, y + 8); ictx.lineTo(x + 1.4, y); ictx.moveTo(x - 5, y + 8.5); ictx.lineTo(x + 5, y + 8.5); ictx.stroke();
      for (let l = 0; l < 7; l++) {
        const a = (l / 7) * Math.PI * 2 + 0.3, lx = x + Math.cos(a) * R * 0.62, ly = y - R * 0.75 + Math.sin(a) * R * 0.5, lr = R * 0.52;
        wctx.beginPath(); wctx.arc(lx, ly, lr, 0, Math.PI * 2); wctx.fill();
        ictx.beginPath(); ictx.arc(lx, ly, lr, a - 1.2, a + 1.2); ictx.stroke();
      }
      wctx.beginPath(); wctx.arc(x, y - R * 0.75, R * 0.7, 0, Math.PI * 2); wctx.fill();
      ictx.lineWidth = 1.1;
      ictx.beginPath(); ictx.arc(x + 1.5, y - R * 0.7, R * 0.42, -0.6, 1.0); ictx.stroke();
    }
  }
  // a country's name goes where the country is widest: the cell farthest from any other country
  ZONE_LABELS.length = 0;
  const best: Partial<Record<ZoneId, [number, number, number]>> = {};
  for (let gj = 0; gj < GN; gj++) for (let gi = 0; gi < GN; gi++) {
    const id = cells[gj * GN + gi];
    if (!id) continue;
    let room = Math.min(gi + 1.5, gj + 1.5, GN - gi + 0.5, GN - gj + 0.5);
    for (let r = 1; r < 14 && r < room; r++) {
      let hit = false;
      for (let t = -r; t <= r && !hit; t++) {
        for (const [di, dj] of [[t, -r], [t, r], [-r, t], [r, t]] as const) {
          const q = cells[(gj + dj) * GN + gi + di];
          if (gi + di >= 0 && gi + di < GN && gj + dj >= 0 && gj + dj < GN && q && q !== id) { hit = true; break; }
        }
      }
      if (hit) { room = Math.min(room, r); break; }
    }
    // a country's name does not lie over a place that is drawn as itself (the Barrow Downs' lay on the Great Barrow)
    const wx = ((gi + 0.5) * STEP / N) * 500 - 250, wz = ((gj + 0.5) * STEP / N) * 500 - 250;
    for (const [sx, sz, sr] of SIGHTS) if (Math.abs(wx - sx) < sr + 48 && Math.abs(wz - sz) < sr + 14) room *= 0.25;
    // names are wide and short: a little room east and west is worth more than north and south, so prefer the middle rows
    const b = best[id];
    if (!b || room > b[2]) best[id] = [((gi + 0.5) * STEP / N) * 500 - 250, ((gj + 0.5) * STEP / N) * 500 - 250, room];
  }
  for (const id of Object.keys(best) as ZoneId[]) {
    if (ZONES[id].layer !== 'over') continue;
    // the Hollow is small and full of pins: its name stands just north of it
    if (id === 'hollow') ZONE_LABELS.push({ id, x: 0, z: -52 });
    // (the downs are full of old places drawn as themselves: their name stands on the open slope north of the Great
    // Barrow and west of the Thornring, the one stretch wide enough for it)
    else if (id === 'downs') ZONE_LABELS.push({ id, x: -190, z: 120 });
    else ZONE_LABELS.push({ id, x: best[id]![0], z: best[id]![1] });
  }

  // ---- the page itself: the drawing, with paint laid over it wherever the land is awake
  const [page, ctx] = mk(N);
  const [tmp, tctx] = mk(N);
  const [mask, mctx] = mk(MAP_N);
  const mimg = mctx.createImageData(MAP_N, MAP_N);
  let seen = -1;
  const compose = (): void => {
    const tex = G.uWorldTex.value;
    const data = (tex?.image as { data?: Uint8Array } | undefined)?.data;
    const md = mimg.data;
    for (let j = 0; j < MAP_N; j++) for (let i = 0; i < MAP_N; i++) {
      const o = (j * MAP_N + i) * 4;
      const h = hs[Math.min(n - 1, j * 2) * n + Math.min(n - 1, i * 2)];
      // as the world's shader has it: the fires' light, and the hilltops that stand clear of the mist
      const wake = Math.max(data ? data[o + 3] / 255 : 0, Math.max(0, Math.min(1, (h - 262) / 76)) * 0.9);
      // a ragged front, like a wash stopping on dry paper
      const front = wake + (noise(i * 0.33, j * 0.33) * 0.65 + noise(i * 1.3, j * 1.3) * 0.35 - 0.5) * 0.34;
      const a = Math.max(0, Math.min(1, (front - 0.4) / 0.12));
      md[o] = md[o + 1] = md[o + 2] = 255;
      md[o + 3] = Math.round(a * a * (3 - 2 * a) * 255);
    }
    mctx.putImageData(mimg, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(ink, 0, 0);
    tctx.globalCompositeOperation = 'source-over';
    tctx.clearRect(0, 0, N, N);
    tctx.drawImage(paint, 0, 0);
    tctx.globalCompositeOperation = 'destination-in';
    tctx.imageSmoothingEnabled = true;
    tctx.drawImage(mask, 0, 0, N, N);
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(tmp, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  };
  const refresh = (): void => {
    const v = G.uWorldTex.value?.version ?? 0;
    if (v !== seen) { seen = v; compose(); }
  };
  refresh();
  // The wake map advances as fires are lit.
  setInterval(refresh, 500);
  return { canvas: page, refresh };
}

const UNDER_INK: Record<UnderZone, [number, number, number]> = {
  roothalls: [126, 150, 104], market: [214, 164, 96], drowned: [92, 150, 148], glowworm: [108, 138, 214],
  barrowroads: [158, 152, 168], deep: [136, 118, 176], coldhearth: [120, 150, 206],
};

/** The land under the hills as the root-folk chart it: chalk on slate, each country in its own colour. */
export function paintUnderMap(H: Heights, U: Under): HTMLCanvasElement {
  const n = GRID;
  const small = document.createElement('canvas');
  small.width = small.height = n;
  const sctx = small.getContext('2d')!;
  const img = sctx.createImageData(n, n);
  const d = img.data;
  const open = new Uint8Array(n * n), fl = new Float32Array(n * n);
  const at = (i: number): number => ((i + 0.5) / n) * 500 - 250;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = at(i), z = at(j), k = j * n + i;
    if (H.caveOpen(x, z)) { open[k] = 1; fl[k] = H.floorAt(x, z); }
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, o = k * 4, x = at(i), z = at(j);
    // slate, with a little tooth
    const grain = ((i * 7 + j * 13) % 5) - 2 + (((i >> 2) + (j >> 2)) % 2) * 2;
    let r = 40 + grain, g = 37 + grain, b = 47 + grain;
    if (open[k]) {
      const c = UNDER_INK[U.zoneAt(x, z) as UnderZone] ?? [150, 150, 150];
      // deeper is darker; a soft light from the north-west on the slopes
      const depth = Math.max(0, Math.min(1, (fl[k] - 60) / 220));
      const hl = open[k - 1] ? fl[k - 1] : fl[k], hu = j > 0 && open[k - n] ? fl[k - n] : fl[k];
      const shade = Math.max(0.7, Math.min(1.3, 1 + ((fl[k] - hl) + (fl[k] - hu)) * 0.1)) * (0.62 + 0.42 * depth);
      r = c[0] * shade; g = c[1] * shade; b = c[2] * shade;
      const w = U.waterAt(x, z);
      if (w > fl[k] + 0.05) { const t = Math.min(1, (w - fl[k]) * 0.8 + 0.4); r += (70 - r) * t; g += (150 - g) * t; b += (190 - b) * t; }
      // a chalk line round every wall
      const edge = !open[k - 1] || !open[k + 1] || !open[Math.max(0, k - n)] || !open[Math.min(n * n - 1, k + n)];
      if (edge) { r = 232; g = 226; b = 208; }
    } else {
      // chalk dust drifting off the walls
      let near = 0;
      for (const [di, dj] of [[-2, 0], [2, 0], [0, -2], [0, 2]] as const) { const q = (j + dj) * n + i + di; if (q >= 0 && q < n * n && open[q]) near++; }
      if (near) { r += 20; g += 19; b += 16; }
    }
    d[o] = Math.min(255, r); d[o + 1] = Math.min(255, g); d[o + 2] = Math.min(255, b); d[o + 3] = 255;
  }
  sctx.putImageData(img, 0, 0);
  const cv = document.createElement('canvas');
  cv.width = cv.height = MAP_PX;
  const ctx = cv.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(small, 0, 0, MAP_PX, MAP_PX);
  // the ways up: a ring of light where a shaft opens to the sky
  ctx.lineWidth = 3;
  for (const s of SHAFTS) {
    ctx.strokeStyle = 'rgba(255, 217, 120, 0.95)';
    ctx.beginPath(); ctx.arc(mapX(s.x), mapX(s.z), Math.max(6, (s.r / 500) * MAP_PX + 3), 0, Math.PI * 2); ctx.stroke();
  }
  return cv;
}
