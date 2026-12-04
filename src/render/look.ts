import * as THREE from 'three';

// The style spike: three looks behind `?look=ink|paint|paper` (docs/look/spike/README.md).
// A look changes the picture at the render level only: shading, the post chain, sky, fog and grass.
// With no look every export here is empty or null, so each shader compiles from the text it had before.

export type LookName = 'ink' | 'paint' | 'paper';

function read(): LookName | null {
  if (typeof location === 'undefined') return null;
  const v = new URLSearchParams(location.search).get('look');
  return v === 'ink' || v === 'paint' || v === 'paper' ? v : null;
}

export const LOOK: LookName | null = read();
/** The look reads the scene's depth in its post chain (the ink line, the paper edge and drop shadow). */
export const LOOK_DEPTH = LOOK === 'ink' || LOOK === 'paper';
/** The look runs one more full-screen pass before bloom and the grade. */
export const LOOK_PRE = LOOK === 'paper';
export const LOOK_DEFINES = LOOK ? `#define LOOK_${LOOK.toUpperCase()}\n` : '';

// ---------------------------------------------------------------- surfaces
// Shared by every lit fragment shader (through glsl.ts) and by the grass, which lights per vertex.
// Needs the shared uniforms declared first.
const SURFACE = /* glsl */ `
float lkLuma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

// What the look does to a surface colour. \`w\` comes back as how painted the land is here (the look's own wake).
vec3 lookPigment(vec3 albedo, vec3 wp, float wake, out float w) {
  float l = lkLuma(albedo);
#if defined(LOOK_INK)
  // gouache, not light: chroma is capped, and yellow-green leans back to moss
  vec3 p = mix(vec3(l), albedo, 0.84);
  float lime = clamp((albedo.g - max(albedo.r, albedo.b)) * 4.0, 0.0, 1.0) * smoothstep(0.45, 0.85, albedo.r / max(albedo.g, 0.001));
  p = mix(p, p * vec3(0.78, 0.94, 1.0), lime);
  // the front of the paint is ragged, like a wash stopping on dry paper
  float n = texture2D(uNoiseTex, wp.xz * 0.031).r * 0.65 + texture2D(uNoiseTex, wp.xz * 0.17).g * 0.35;
  float front = wake + (n - 0.5) * 0.34;
  w = smoothstep(0.455, 0.5, front);
  // asleep: a thin cool wash, nearly one colour, the paper showing through
  vec3 wash = mix(vec3(l), p, 0.16) * vec3(0.86, 0.92, 1.02);
  wash = mix(wash, vec3(0.5, 0.53, 0.58), 0.38);
  vec3 c = mix(wash, p, w);
  // pigment gathers at the wet edge
  float rim = w * (1.0 - smoothstep(0.5, 0.63, front));
  return c * (1.0 - 0.36 * rim);
#elif defined(LOOK_PAINT)
  w = wake;
  vec3 p = mix(vec3(l), albedo, 0.92);
  vec3 asleep = mix(vec3(l), p, 0.55) * vec3(0.8, 0.93, 1.04);
  return mix(asleep, p, wake);
#else
  w = wake;
  // craft paper: a short, dusty palette, and long fibres in every sheet
  vec3 p = mix(vec3(l), albedo, 0.72) * vec3(1.03, 1.0, 0.93) + 0.012;
  vec2 fu = vec2(dot(wp.xz, vec2(0.83, 0.56)) * 0.03 + wp.y * 0.02, dot(wp.xz, vec2(-0.56, 0.83)) * 0.8 + wp.y * 0.55);
  p *= 0.93 + 0.14 * texture2D(uNoiseTex, fu).r;
  vec3 asleep = mix(vec3(l), p, 0.5) * vec3(0.84, 0.94, 1.0);
  return mix(asleep, p, wake);
#endif
}

// Light over the hills on pigment \`a\`: one sun, one sky term, one bounce.
vec3 lookOver(vec3 a, vec3 N, float shadowed, float sunVis) {
  float ndl = dot(N, uSunDir);
  float up = N.y * 0.5 + 0.5;
#if defined(LOOK_INK)
  // two tones and a soft half-tone between
  float t = smoothstep(-0.03, 0.17, ndl) * shadowed;
  float lit = t * 0.86 + smoothstep(0.5, 0.7, ndl) * shadowed * 0.14;
  // the shade takes the sky's colour
  vec3 skyHue = uSkyColor / max(lkLuma(uSkyColor), 0.001);
  vec3 shadeL = mix(uGroundColor, uSkyColor, up) * 1.55;
  // asleep (sunVis 0.5), the light itself loses its colour: a wash is nearly one colour
  float asleepK = clamp(2.0 - sunVis * 2.0, 0.0, 1.0);
  shadeL = mix(shadeL, vec3(lkLuma(shadeL)) * vec3(0.95, 0.98, 1.05) * 1.25, 0.25 + 0.5 * asleepK);
  vec3 shadeA = mix(a, vec3(lkLuma(a)) * skyHue * vec3(1.22, 0.88, 1.0), 0.36);
  vec3 litL = uSunColor * sunVis * 0.9 + shadeL * 0.55;
  vec3 c = mix(shadeA * shadeL, a * litL, lit);
  // and the wash pools a little darker along the edge of a shade
  return c * (1.0 - 0.2 * t * (1.0 - t) * 4.0);
#elif defined(LOOK_PAINT)
  // one broad soft turn of the form, sky-blue shade, a warm bounce off lit ground
  float lit = smoothstep(-0.32, 0.72, ndl) * shadowed;
  vec3 skyL = uSkyColor * vec3(0.9, 1.0, 1.16) * 1.45;
  vec3 amb = mix(uGroundColor * 1.3, skyL, up * up * (3.0 - 2.0 * up));
  vec3 bounce = uSunColor * vec3(1.0, 0.76, 0.48) * 0.11 * sunVis * (1.0 - lit) * (1.0 - 0.55 * up);
  return a * (amb + bounce + uSunColor * lit * sunVis * 0.9);
#else
  // matte and flat: a sheet is lit or it is not
  float lit = step(0.06, ndl) * step(0.5, shadowed);
  float top = step(0.55, N.y);
  vec3 shadeL = mix(uGroundColor, uSkyColor, 0.55 + 0.3 * top) * 1.5;
  vec3 litL = uSunColor * sunVis * (0.76 + 0.12 * top) + shadeL * 0.5;
  return a * mix(shadeL, litL, lit);
#endif
}

// How much air lies over \`dist\` metres.
float lookHaze(float dist, float asleep, float pool) {
#if defined(LOOK_INK)
  // thinner mist: the sleeping land is told by its wash and its line, not by a white sheet
  float f = 1.0 - exp(-dist * uFog.x * (1.0 + asleep * 1.7 * uFog.y));
  return 1.0 - (1.0 - f) * exp(-dist * 0.012 * pool * 0.7);
#elif defined(LOOK_PAINT)
  // aerial perspective: the first 22 m keep their contrast, then the air comes in faster
  float f = 1.0 - exp(-max(dist - 22.0, 0.0) * uFog.x * 1.9 * (1.0 + asleep * 2.6 * uFog.y));
  return 1.0 - (1.0 - f) * exp(-dist * 0.012 * pool);
#else
  float f = 1.0 - exp(-dist * uFog.x * 1.25 * (1.0 + asleep * 2.6 * uFog.y));
  f = 1.0 - (1.0 - f) * exp(-dist * 0.012 * pool);
  // sheets standing one behind the other
  return floor(f * 7.0 + 0.5) / 7.0;
#endif
}
vec3 lookHazeCol(vec3 fc) {
#if defined(LOOK_PAINT)
  return mix(fc, uSkyColor * vec3(0.95, 1.0, 1.12) * 1.25, 0.42);
#elif defined(LOOK_INK)
  return mix(fc, vec3(lkLuma(fc)) * vec3(0.97, 0.985, 1.02), 0.3);
#else
  return mix(fc, vec3(lkLuma(fc)) * vec3(1.02, 1.0, 0.95), 0.4);
#endif
}
`;

// The look's shade(): same signature, same inputs. Needs LIGHTING's Place and pointLights before it.
const LIGHT = /* glsl */ `
vec3 lookShade(vec3 albedo, vec3 N, vec3 wp, Place pl, float shadowed, float rim, float emissive) {
  vec3 V = normalize(uCamPos - wp);
  float w;
  vec3 a = lookPigment(albedo, wp, mix(pl.wake, 1.0, pl.under), w);
  float sunVis = mix(0.5, 1.0, w);
  vec3 over = lookOver(a, N, shadowed, sunVis);
  float side = dot(N.xz, vec2(0.6, 0.8));
#if defined(LOOK_INK)
  float k = smoothstep(-0.05, 0.3, N.y * 0.7 + side * 0.4);
  vec3 shadeA = mix(a, vec3(lkLuma(a)) * vec3(0.94, 0.9, 1.16), 0.3);
  vec3 under = mix(shadeA * (uCaveAmb * 1.5 + pl.caveLight * 0.27), a * (uCaveAmb * 0.9 + pl.caveLight * 1.12), k);
  under *= 1.0 - 0.18 * k * (1.0 - k) * 4.0;
  float rimK = 0.5;
#elif defined(LOOK_PAINT)
  vec3 under = a * (uCaveAmb * (0.8 + 0.5 * N.y) + pl.caveLight * (0.4 + 0.62 * smoothstep(-0.9, 1.0, N.y) + 0.22 * side));
  float rimK = 1.0;
#else
  float k = step(0.2, N.y * 0.7 + side * 0.4);
  vec3 under = a * (uCaveAmb + pl.caveLight * mix(0.36, 1.08, k));
  float rimK = 0.0;
#endif
  vec3 col = mix(over, under, pl.under) + a * pointLights(wp, N);
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  float rimLit = smoothstep(-0.2, 0.5, dot(N, uSunDir)) * shadowed * (1.0 - pl.under);
  col += (uSunColor * rimLit * sunVis + pl.caveLight * pl.under * 0.5 + uSkyColor * 0.35 * (1.0 - pl.under)) * fres * rim * rimK;
  col += albedo * emissive;
  return col;
}
`;

// The look's applyFog().
const FOGGING = /* glsl */ `
vec3 lookFog(vec3 col, vec3 wp, Place pl) {
  vec3 toP = wp - uCamPos;
  float dist = length(toP);
  vec3 dir = toP / max(dist, 0.001);
  float sunAmt = pow(max(dot(dir, uSunDir), 0.0), 6.0);
  float asleep = 1.0 - pl.wake;
  float above = max(wp.y - pl.ground, 0.0);
  float pool = (0.25 + pl.hollow * 1.6) * exp(-above * 0.16) * asleep * uFog.y;
  float f = lookHaze(dist, asleep, pool);
  float sunWide = max(dot(dir, uSunDir), 0.0);
  sunWide *= sunWide;
  vec3 fc = lookHazeCol(mix(uFogColor, uFogSun, min(1.0, sunAmt * (0.35 + 0.65 * pl.wake) + sunWide * asleep * 0.75)));
  float uf = 1.0 - exp(-dist * 0.0085);
  vec3 ufc = uCaveFog + pl.caveLight * 0.16;
  float wd = distance(wp.xz, uWave.xy);
  float wf = smoothstep(uWave.z - 46.0, uWave.z, wd) * (1.0 - smoothstep(uWave.z, uWave.z + 7.0, wd)) * uWave.w * (1.0 - pl.under);
  col += (uFogSun * 0.5 + col * 0.6) * wf;
  float camUnder = step(uCamPos.y, texture2D(uHeightTex, uCamPos.xz / 500.0 + 0.5).r - 9.0) * step(abs(uCamPos.x), 250.0) * step(abs(uCamPos.z), 250.0);
  float under = max(pl.under, camUnder);
  return mix(mix(col, fc, f), mix(col, ufc, uf), under);
}
`;

/** Spliced into glsl.ts's LIGHTING ahead of shade(), and into the grass. */
export const LOOK_SURFACE = LOOK ? SURFACE : '';
export const LOOK_LIGHT = LOOK ? LIGHT : '';
export const LOOK_FOG = LOOK ? FOGGING : '';
/** First line of shade() and of applyFog(): the look takes over. */
export const LOOK_SHADE_CALL = LOOK ? 'return lookShade(albedo, N, wp, pl, shadowed, rim, emissive);' : '';
export const LOOK_FOG_CALL = LOOK ? 'return lookFog(col, wp, pl);' : '';

// ---------------------------------------------------------------- grass
/** After the stock blade colour is worked out: the look's own blade, in the ground's pigment and light. */
export const LOOK_GRASS_BLADE = LOOK ? /* glsl */ `
  {
#if defined(LOOK_INK)
    // the same paint as the turf under it: a little darker at the root, a little lighter at the tip
    vec3 al = ground * mix(0.9, 1.06, t);
    vec3 gN = gn;
#elif defined(LOOK_PAINT)
    vec3 al = mix(ground * 0.9, ground * vec3(1.1, 1.13, 0.96), t * (0.55 + 0.45 * aBlade.y));
    al *= 0.95 + gust * 0.12 * t;
    vec3 gN = normalize(gn + vec3(0.0, 0.3, 0.0));
#else
    // strips cut from two sheets
    vec3 al = ground * mix(0.86, 1.08, step(0.5, aBlade.y));
    vec3 gN = gn;
#endif
    float lw;
    vec3 pg = lookPigment(al, vec3(base.x, gt.r, base.y), wake, lw);
    vec3 c = lookOver(pg, gN, sh, mix(0.5, 1.0, lw));
    for (int i = 0; i < 4; i++) {
      float la = clamp(1.0 - length(uLightPos[i].xyz - wp) / uLightPos[i].w, 0.0, 1.0);
      c += pg * uLightCol[i] * la * la;
    }
#if defined(LOOK_PAINT)
    c += pg * uSunColor * back * 0.14;
#endif
    vCol = c;
  }
` : '';
export const LOOK_FLOWER = LOOK ? /* glsl */ `
  {
    float lw;
    vec3 pg = lookPigment(albedo, wp, wake, lw);
    vCol = lookOver(pg, normalize(gn + vec3(0.0, 1.0, 0.0)), sh, mix(0.5, 1.0, lw)) * (1.0 + aPart.y * 0.15);
  }
` : '';
/** First lines of the grass's fogAt(). */
export const LOOK_GRASS_FOG = LOOK ? /* glsl */ `
  {
    vec3 lToP = wp - uCamPos;
    float lDist = length(lToP);
    float lSun = pow(max(dot(lToP / max(lDist, 0.001), uSunDir), 0.0), 6.0);
    float lPool = (0.25 + hollow * 1.6) * exp(-max(wp.y - ground, 0.0) * 0.16) * (1.0 - wake) * uFog.y;
    return vec4(lookHazeCol(mix(uFogColor, uFogSun, lSun * (0.35 + 0.65 * wake))), lookHaze(lDist, 1.0 - wake, lPool));
  }
` : '';
/** Scene alpha is the veil: 1 where the post chain may draw a line, 0 where it may not (grass, glow, fire). */
export const LOOK_VEIL_ALPHA = LOOK ? '0.0' : '1.0';

/**
 * Under a look, a blended material (flame, spark, smoke) keeps its colour blend but takes the veil
 * down by its own alpha, so no line is drawn over fire, glow or mist. A no-op with no look.
 */
export function veilBlend(m: THREE.Material, additive: boolean): void {
  if (!LOOK) return;
  m.blending = THREE.CustomBlending;
  m.blendSrc = THREE.SrcAlphaFactor;
  m.blendDst = additive ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor;
  m.blendSrcAlpha = THREE.ZeroFactor;
  m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
}

// ---------------------------------------------------------------- sky
/** Paint: cumulus as ranks of round lobes on a level base (bible 3.4), in place of the two noise layers. */
export const LOOK_SKY_LOBES = /* glsl */ `
  if (h > -0.02) {
    float brg = atan(d.z, d.x) / 6.2831853 + 0.5;
    for (int k = 0; k < 2; k++) {
      float fk = float(k);
      float cells = k == 0 ? 26.0 : 15.0;
      float wv = 6.2831853 / cells;
      float y0 = k == 0 ? 0.075 : 0.2;
      float u = brg * cells + uTime * 0.0005 * cells * (1.0 + fk * 0.5) + fk * 13.7;
      float c0 = floor(u);
      float best = -1.0;
      for (int jj = -1; jj <= 1; jj++) {
        float cell = c0 + float(jj);
        float cw = mod(cell, cells);
        float th = 0.74 - uCover * 0.7;
        float pres = smoothstep(th, th + 0.16, textureLod(uNoiseTex, vec2((cw + 0.5) / cells, 0.13 + fk * 0.31), 0.0).r);
        float r1 = fract(sin(cw * 12.9898 + fk * 7.1 + 1.3) * 43758.5453);
        float r2 = fract(sin(cw * 78.233 + fk * 3.7 + 5.1) * 43758.5453);
        float r3 = fract(sin(cw * 39.346 + fk * 5.3 + 9.7) * 43758.5453);
        float r = pres * (0.5 + 0.75 * r1) * wv;
        float cx = cell + 0.5 + (r2 - 0.5) * 0.5;
        for (int l = 0; l < 3; l++) {
          // the second lobe rides the first's shoulder, the third sits low on the other side
          float rr = l == 0 ? r : (l == 1 ? r * 0.66 : r * 0.52);
          float lx = l == 0 ? cx : (l == 1 ? cx + (r3 - 0.5) * 0.9 : cx - (r3 - 0.5) * 1.2);
          float ly = y0 + (l == 0 ? r * 0.34 : (l == 1 ? r * 0.92 : r * 0.24));
          float dd = length(vec2((u - lx) * wv, d.y - ly));
          best = max(best, 1.0 - dd / max(rr, 1e-4));
        }
      }
      // noise on the outline and no outline drawn; lit by height in the heap, never lobe by lobe
      float lump = textureLod(uNoiseTex, vec2(brg * 9.0 + fk * 0.37, d.y * 3.0 + uTime * 0.002), 0.0).g - 0.5;
      float inside = smoothstep(0.0, 0.12, best + lump * 0.5 * smoothstep(-0.45, 0.05, best)) * smoothstep(0.0, 0.006 + fk * 0.003, d.y - y0);
      float lightK = clamp(clamp((d.y - y0) / (wv * 1.1), 0.0, 1.0) * 0.95 + lump * 0.6, 0.0, 1.0);
      vec3 heap = mix(uCloudShade * vec3(0.92, 0.97, 1.08), uCloudLit, smoothstep(0.1, 0.75, lightK));
      heap += uSunDisk * pow(sat(sd), 10.0) * 0.4;
      col = mix(col, heap, inside * 0.95);
    }
  }
`;

// ---------------------------------------------------------------- the post chain
const POST_HEAD = /* glsl */ `
${LOOK_DEFINES}
uniform sampler2D tScene; uniform highp sampler2D tDepth; uniform sampler2D uNoiseTex;
uniform vec4 uView;    // xy: one render pixel in uv, z: one render pixel's angle (rad), w: render pixels per css pixel
uniform vec2 uNearFar;
varying vec2 vUv;
// near / z: linear across the screen on any plane, so its second difference is zero except at a crease or a jump
float invDepth(vec2 uv) { return 1.0 - texture2D(tDepth, uv).r * (1.0 - uNearFar.x / uNearFar.y); }
`;

/** Paper: the pale cut edge and the drop shadow, laid on the scene before bloom, the blur and the grade. */
export const lookPreFrag = /* glsl */ `
${POST_HEAD}
void main() {
  vec4 sc = texture2D(tScene, vUv);
  vec3 col = sc.rgb;
  float ps = uView.w;
  float wc = invDepth(vUv);
  // a nearer sheet up and to the left throws a crisp shadow down and to the right, longer the nearer it stands
  vec2 toCaster = vec2(-0.6, 0.8) * uView.xy;
  float sh = 0.0;
  for (int i = 0; i < 3; i++) {
    float dpx = (i == 0 ? 2.0 : (i == 1 ? 5.0 : 9.0)) * ps;
    float wo = invDepth(vUv + toCaster * dpx);
    float len = clamp(0.24 * wo / (uNearFar.x * uView.z), 2.2 * ps, 11.0 * ps);
    sh = max(sh, step(wc * 1.035, wo) * step(dpx, len));
  }
  col *= 1.0 - 0.36 * sh;
  // the sheet's pale core shows on the near side of every silhouette
  float r = 1.3 * ps;
  vec2 dx = vec2(r * uView.x, 0.0), dy = vec2(0.0, r * uView.y);
  float lx = (invDepth(vUv - dx) + invDepth(vUv + dx) - 2.0 * wc) / wc;
  float ly = (invDepth(vUv - dy) + invDepth(vUv + dy) - 2.0 * wc) / wc;
  float cut = smoothstep(0.022, 0.05, max(-lx, -ly)) * clamp(sc.a, 0.0, 1.0);
  float mx = max(col.r, max(col.g, col.b));
  col = mix(col, mix(col, vec3(mx) * vec3(1.0, 0.98, 0.93), 0.55) * 1.75 + 0.03, cut * 0.8);
  gl_FragColor = vec4(col, sc.a);
}
`;

/** The last pass for a look: engine.ts's bloom, eye, curve and grade, then the look's own marks in tones. */
export const lookFinalFrag = /* glsl */ `
${POST_HEAD}
uniform sampler2D tBloom; uniform sampler2D tGlare; uniform float uAdapt;
uniform float uBloom; uniform float uExposure; uniform float uSaturation; uniform float uContrast;
uniform vec3 uTintShadow; uniform vec3 uTintHigh; uniform float uVignette; uniform float uTime;
uniform vec4 uFlash;
uniform float uFade;
uniform vec2 uAspect;
vec3 toSrgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
#if defined(LOOK_INK)
  #define LK_SAT 0.94
  #define LK_CON 0.8
  #define LK_VIG 0.55
#elif defined(LOOK_PAINT)
  #define LK_SAT 1.0
  #define LK_CON 0.55
  #define LK_VIG 0.8
#else
  #define LK_SAT 0.8
  #define LK_CON 0.7
  #define LK_VIG 0.5
#endif
void main() {
  float ps = uView.w;
  vec2 q = gl_FragCoord.xy / ps; // css pixels
  vec3 col = texture2D(tScene, vUv).rgb;
#if defined(LOOK_PAPER)
  // tilt-shift: the top and bottom of the table fall out of focus
  float rad = smoothstep(0.17, 0.5, abs(vUv.y - 0.5)) * 6.5 * ps;
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 2.39996 + 0.7;
    col += texture2D(tScene, vUv + vec2(cos(a), sin(a)) * sqrt((float(i) + 0.5) / 8.0) * rad * uView.xy).rgb;
  }
  col /= 9.0;
#endif
  vec3 bloom = texture2D(tBloom, vUv).rgb;
  float glare = dot(texture2D(tGlare, vec2(0.5), 16.0).rgb, vec3(0.3, 0.5, 0.2)) * uAdapt;
  col += bloom * uBloom / (1.0 + glare * 10.0);
  col *= uExposure / (1.0 + min(glare * 6.0, 0.6));
  vec3 x = max(col, 0.0);
  vec3 perCh = (x * (2.2 * x + 0.06)) / (x * (2.0 * x + 0.62) + 0.16);
  float mx = max(x.r, max(x.g, x.b));
  float fm = (mx * (2.2 * mx + 0.06)) / (mx * (2.0 * mx + 0.62) + 0.16);
  vec3 hue = x * (fm / max(mx, 0.0001));
  col = mix(perCh, hue, 0.7 * (1.0 - smoothstep(2.5, 7.0, mx)));
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(l), col, uSaturation * LK_SAT);
  col = mix(col, col * col * (3.0 - 2.0 * col), uContrast * LK_CON);
  col *= mix(uTintShadow, uTintHigh, smoothstep(0.0, 0.7, l));
#if defined(LOOK_INK)
  // ---- the ink line, drawn in tones over the graded picture
  // the hand wobbles: the line is found a pixel or so off true, on a slow field
  vec2 uvw = vUv + (texture2D(uNoiseTex, q / 420.0).rg - 0.5) * 2.6 * ps * uView.xy;
  vec4 sc = texture2D(tScene, uvw);
  float wc = invDepth(uvw);
  float z = uNearFar.x / wc;
  // about 1.5 css px far off, thicker on what is near
  float r = ps * mix(1.25, 3.0, clamp(5.0 / z, 0.0, 1.0));
  vec2 dx = vec2(r * uView.x, 0.0), dy = vec2(0.0, r * uView.y);
  float wl = invDepth(uvw - dx), wr = invDepth(uvw + dx), wd = invDepth(uvw - dy), wu = invDepth(uvw + dy);
  float lx = (wl + wr - 2.0 * wc) / wc, ly = (wd + wu - 2.0 * wc) / wc;
  // a silhouette belongs to the nearer surface: the far side falls away faster than this surface's own slope
  float sil = smoothstep(0.022, 0.05, max(-lx, -ly));
  // a hard crease: the surface turns by more than about 35 degrees across the line's width, with no jump
  float pr = uView.z * r * wc;
  float turn = max(abs(atan((wc - wl) / pr) - atan((wr - wc) / pr)), abs(atan((wc - wd) / pr) - atan((wu - wc) / pr)));
  float cont = 1.0 - smoothstep(0.03, 0.06, max(abs(lx), abs(ly)));
  float crease = smoothstep(0.6, 0.95, turn) * cont * (1.0 - smoothstep(110.0, 340.0, z));
  float line = max(sil, crease * 0.75);
  // the pen's pressure varies; far lines are paler; nothing is drawn on the veil or over a flame
  line *= clamp(0.72 + 0.5 * texture2D(uNoiseTex, q / 150.0).b, 0.0, 1.0) * mix(1.0, 0.55, smoothstep(50.0, 500.0, z));
  line *= clamp(sc.a, 0.0, 1.0) * (1.0 - smoothstep(3.0, 6.0, max(sc.r, max(sc.g, sc.b))));
  col = mix(col, vec3(0.085, 0.045, 0.062) + col * 0.12, line * 0.92);
#endif
  vec2 vq = (vUv - 0.5) * uAspect;
  float v = smoothstep(0.35, 1.05, length(vq));
  col *= 1.0 - v * uVignette * LK_VIG;
#if defined(LOOK_INK)
  // ---- paper: a warm sheet and its tooth, the pigment settling darker in the grain
  float tooth = texture2D(uNoiseTex, q / 150.0).a * 0.55 + texture2D(uNoiseTex, q / 97.0).b * 0.45;
  col *= vec3(1.0, 0.985, 0.95) * (1.0 + (tooth - 0.5) * 0.11);
#elif defined(LOOK_PAPER)
  // ---- craft paper: lifted blacks, long fibres across the sheet, a little grain
  float fib = texture2D(uNoiseTex, q * vec2(1.0 / 900.0, 1.0 / 38.0)).r;
  float grain = texture2D(uNoiseTex, q / 150.0).a;
  col = col * 0.93 + vec3(0.045, 0.038, 0.03);
  col *= vec3(1.02, 1.0, 0.95) * (0.95 + 0.065 * fib + 0.035 * grain);
#else
  col = col * 0.97 + vec3(0.02, 0.022, 0.03);
#endif
  col = mix(col, uFlash.rgb, uFlash.a);
  col *= 1.0 - uFade;
  col = toSrgb(clamp(col, 0.0, 1.0));
  float n = fract(sin(dot(gl_FragCoord.xy + uTime, vec2(12.9898, 78.233))) * 43758.5453);
  col += (n - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}
`;
