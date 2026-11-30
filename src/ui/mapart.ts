// Paints the zone as a storybook map: washes of colour on parchment, soft hill
// shading, inked contours, pale roads and blue water. Used by the minimap and
// the big map.
import { waterAt } from '../render/water';
import { Heights } from '../world/heights';
import { MAP_N, MASK_N, type Maps } from '../world/maps';
import { SHAFTS, type Under, type UnderZone } from '../world/under';

export const MAP_PX = 512;

export function paintZoneMap(H: Heights, maps: Maps): HTMLCanvasElement {
  const n = MAP_PX;
  const cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const ctx = cv.getContext('2d')!;
  const img = ctx.createImageData(n, n);
  const d = img.data;
  const hs = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) hs[j * n + i] = H.h(((i + 0.5) / n) * 500 - 250, ((j + 0.5) / n) * 500 - 250);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, o = k * 4;
    const x = ((i + 0.5) / n) * 500 - 250, z = ((j + 0.5) / n) * 500 - 250;
    const h = hs[k];
    const hl = hs[j * n + Math.max(0, i - 1)], hu = hs[Math.max(0, j - 1) * n + i];
    // light from the north-west, as on old maps
    const shade = Math.max(0.62, Math.min(1.25, 1 + ((h - hl) + (h - hu)) * 0.16));
    const bi = (Math.min(MAP_N - 1, Math.floor((j / n) * MAP_N)) * MAP_N + Math.min(MAP_N - 1, Math.floor((i / n) * MAP_N))) * 4;
    let r = 239 * 0.42 + maps.biome[bi] * 0.58, g = 226 * 0.42 + maps.biome[bi + 1] * 0.58, b = 191 * 0.5 + maps.biome[bi + 2] * 0.5;
    // height tint: pale on the tops
    const top = Math.max(0, Math.min(1, (h - 300) / 150));
    r += (236 - r) * top * 0.6; g += (228 - g) * top * 0.6; b += (206 - b) * top * 0.6;
    r *= shade; g *= shade; b *= shade;
    // contour ink every 14 m
    if (Math.floor(h / 14) !== Math.floor(hl / 14) || Math.floor(h / 14) !== Math.floor(hu / 14)) { r *= 0.86; g *= 0.84; b *= 0.8; }
    const mi = (Math.floor((j / n) * MASK_N) * MASK_N + Math.floor((i / n) * MASK_N)) * 4;
    const road = maps.mask[mi] / 255;
    if (road > 0.25) { const w = Math.min(1, (road - 0.25) * 2.2); r += (226 - r) * w; g += (200 - g) * w; b += (150 - b) * w; }
    const wy = waterAt(H, x, z);
    if (wy > h + 0.05) { const w = Math.min(1, (wy - h) * 1.6 + 0.35); r += (120 - r) * w; g += (176 - g) * w; b += (204 - b) * w; }
    d[o] = Math.min(255, r); d[o + 1] = Math.min(255, g); d[o + 2] = Math.min(255, b); d[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

/** World (x,z) → map pixel. */
export const mapX = (x: number): number => ((x + 250) / 500) * MAP_PX;

const UNDER_INK: Record<UnderZone, [number, number, number]> = {
  roothalls: [126, 150, 104], market: [214, 164, 96], drowned: [92, 150, 148], glowworm: [108, 138, 214],
  barrowroads: [158, 152, 168], deep: [136, 118, 176], coldhearth: [120, 150, 206],
};

/** The land under the hills as the root-folk chart it: chalk on slate, each country in its own colour. */
export function paintUnderMap(H: Heights, U: Under): HTMLCanvasElement {
  const n = MAP_PX;
  const cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const ctx = cv.getContext('2d')!;
  const img = ctx.createImageData(n, n);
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
  ctx.putImageData(img, 0, 0);
  // the ways up: a ring of light where a shaft opens to the sky
  ctx.lineWidth = 1.6;
  for (const s of SHAFTS) {
    ctx.strokeStyle = 'rgba(255, 217, 120, 0.95)';
    ctx.beginPath(); ctx.arc(mapX(s.x), mapX(s.z), Math.max(3.2, (s.r / 500) * n + 1.6), 0, Math.PI * 2); ctx.stroke();
  }
  return cv;
}
