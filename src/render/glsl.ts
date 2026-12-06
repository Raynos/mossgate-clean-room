// Shared GLSL. Everything in the world is lit by `shade()` and fogged by `applyFog()`,
// so the whole picture holds together: toon bands, coloured shadow, mist that
// lies in the low ground and rolls back from lit fires.

import { LOOK_DEFINES, LOOK_FOG, LOOK_FOG_CALL, LOOK_LIGHT, LOOK_SHADE_CALL, LOOK_SURFACE } from './look';

export const UNIFORMS = /* glsl */ `${LOOK_DEFINES}
uniform float uTime;
uniform float uDawn;
uniform float uAfterglow;
uniform sampler2D uEveningShelter;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uSkyColor;
uniform vec3 uGroundColor;
uniform vec3 uFogColor;
uniform vec3 uFogSun;
uniform vec4 uFog;
uniform vec3 uCaveAmb;
uniform vec3 uCaveFog;
uniform vec3 uCamPos;
uniform highp sampler2DShadow uShadowMap;
uniform mat4 uShadowMatrix;
uniform vec4 uShadow;
uniform sampler2D uWorldTex;
uniform sampler2D uHeightTex;
uniform sampler2D uNoiseTex;
uniform sampler2D uLampTex;
uniform vec4 uLamp;
uniform vec4 uLightPos[4];
uniform vec3 uLightCol[4];
uniform vec4 uPlayer;
uniform vec4 uWind;
uniform vec4 uWave;
`;

export const GROVE_LIGHT = /* glsl */ `
float groveLight(vec2 xz, float transmission) {
  vec2 edge = 250.0 - abs(xz);
  float inside = smoothstep(0.0, 2.0, min(edge.x, edge.y));
  float distanceFromPlayer = distance(xz, uPlayer.xz);
  float strength = smoothstep(uShadow.z * 0.40, uShadow.w, distanceFromPlayer);
  return mix(1.0, transmission, inside * strength * (1.0 - uFog.w * 0.80));
}
`;

export const COMMON = /* glsl */ `
vec2 worldUv(vec3 wp) { return wp.xz / 500.0 + 0.5; }
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
`;

export const LIGHTING = /* glsl */ `
float sunShadow(vec3 wp, vec3 N) {
  vec4 sc = uShadowMatrix * vec4(wp + N * 0.12, 1.0);
  vec3 p = sc.xyz / sc.w;
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 1.0;
  // A face the sun only grazes stretches each texel of the map down its length, and a shadow's edge on it comes
  // out as a flight of steps. There the taps are spread and four more are taken, so the edge is a soft wash.
  float graze = 1.0 - smoothstep(0.08, 0.5, dot(N, uSunDir));
  float t = uShadow.x * mix(0.75, 2.1, graze);
  p.z -= 0.0012;
  float s = texture(uShadowMap, vec3(p.xy + vec2(-t, -t), p.z))
          + texture(uShadowMap, vec3(p.xy + vec2( t, -t), p.z))
          + texture(uShadowMap, vec3(p.xy + vec2(-t,  t), p.z))
          + texture(uShadowMap, vec3(p.xy + vec2( t,  t), p.z));
  s *= 0.25;
  if (graze > 0.02) {
    float u = t * 0.62;
    float s2 = texture(uShadowMap, vec3(p.xy + vec2(-u, 0.0), p.z)) + texture(uShadowMap, vec3(p.xy + vec2(u, 0.0), p.z))
             + texture(uShadowMap, vec3(p.xy + vec2(0.0, -u), p.z)) + texture(uShadowMap, vec3(p.xy + vec2(0.0, u), p.z));
    s = mix(s, s * 0.5 + s2 * 0.125, graze);
  }
  float d = distance(wp.xz, uPlayer.xz);
  float fade = smoothstep(uShadow.z, uShadow.w, d);
  return mix(mix(1.0, s, uShadow.y), 1.0, fade);
}

// How awake the land is here (0 = under the mist, 1 = morning), and whether this point is under the hills.
struct Place { float wake; float under; vec3 caveLight; float hollow; float ground; float canopyLight; };
Place placeAt(vec3 wp) {
  vec2 uv = worldUv(wp);
  vec4 w = texture2D(uWorldTex, uv);
  vec4 h = texture2D(uHeightTex, uv);
  Place p;
  // hilltops stand clear of the mist sea and catch the first light
  float alt = smoothstep(262.0, 338.0, wp.y) * 0.9;
  p.wake = max(w.a, alt) * (1.0 - uFog.z);
  float inMap = step(abs(wp.x), 250.0) * step(abs(wp.z), 250.0);
  #ifdef SURFACE
    p.under = 0.0;
  #else
    p.under = step(wp.y, h.r - 9.0) * inMap;
  #endif
  p.caveLight = w.rgb * 2.0;
  p.hollow = h.b;
  p.ground = h.r;
  p.canopyLight = h.a;
  return p;
}

vec3 pointLights(vec3 wp, vec3 N) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    vec3 L = uLightPos[i].xyz - wp;
    float d = length(L);
    float a = clamp(1.0 - d / uLightPos[i].w, 0.0, 1.0);
    a *= a;
    float nl = dot(N, L / max(d, 0.001)) * 0.6 + 0.4;
    sum += uLightCol[i] * a * smoothstep(0.0, 0.5, nl);
  }
  return sum;
}

// The mist greys and cools colour where the land is still asleep.
vec3 dewy(vec3 albedo, float wake) {
  float l = luma(albedo);
  vec3 asleep = mix(vec3(l), albedo, 0.62) * vec3(0.82, 0.95, 1.0);
  return mix(asleep, albedo, wake);
}

${LOOK_SURFACE}${LOOK_LIGHT}// Toon lighting. \`spec\` adds a soft sheen (wet stone, water, bronze). \`rim\` is 0..1.
vec3 shade(vec3 albedo, vec3 N, vec3 wp, Place pl, float shadowed, float rim, float emissive) {${LOOK_SHADE_CALL}
  vec3 V = normalize(uCamPos - wp);
  float ndl = dot(N, uSunDir);
  // two soft bands, a painter's light: a core shadow edge and a lighter half-tone
  float band = smoothstep(-0.02, 0.16, ndl) * 0.82 + smoothstep(0.5, 0.72, ndl) * 0.18;
  float sunVis = mix(0.5, 1.0, pl.wake);
  vec3 amb = mix(uGroundColor, uSkyColor, N.y * 0.5 + 0.5);
  // bounce: a little warm light from the lit side creeping into the shade
  amb += uSunColor * 0.06 * (1.0 - band) * sunVis;
  vec3 over = amb + uSunColor * band * shadowed * sunVis;
  // under the hills light comes down off the roof and pools on the floor; a little side light gives rock its form
  float side = dot(N.xz, vec2(0.6, 0.8));
  vec3 under = uCaveAmb * (0.6 + 0.4 * N.y) + pl.caveLight * (0.32 + 0.72 * smoothstep(-0.7, 0.9, N.y) + 0.26 * side);
  vec3 light = mix(over, under, pl.under) + pointLights(wp, N);
  vec3 a = mix(dewy(albedo, pl.wake), albedo, pl.under);
  vec3 col = a * light;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  float rimLit = smoothstep(-0.2, 0.5, ndl) * shadowed * (1.0 - pl.under);
  col += (uSunColor * rimLit * sunVis + pl.caveLight * pl.under * 0.5 + uSkyColor * 0.35 * (1.0 - pl.under)) * fres * rim;
  col += albedo * emissive;
  return col;
}
`;

export const FOG = /* glsl */ `${LOOK_FOG}
// Distance haze + ground mist. Mist is thick where the land is low and still asleep.
vec3 applyFog(vec3 col, vec3 wp, Place pl) {${LOOK_FOG_CALL}
  vec3 toP = wp - uCamPos;
  float dist = length(toP);
  vec3 dir = toP / max(dist, 0.001);
  float sunAmt = pow(max(dot(dir, uSunDir), 0.0), 6.0);
  float asleep = 1.0 - pl.wake;
  // haze thickens in unwoken land
  float density = uFog.x * (1.0 + asleep * 2.6 * uFog.y);
  float f = 1.0 - exp(-dist * density);
  // ground mist pools in the hollows, and thins as you rise above the ground
  float above = max(wp.y - pl.ground, 0.0);
  float pool = (0.25 + pl.hollow * 1.6) * exp(-above * 0.16) * asleep * uFog.y;
  float m = 1.0 - exp(-dist * 0.012 * pool);
  f = 1.0 - (1.0 - f) * (1.0 - m);
  // sleeping mist is lit from behind: the whole bank glows toward the sun
  float sunWide = max(dot(dir, uSunDir), 0.0);
  sunWide *= sunWide;
  vec3 fc = mix(uFogColor, uFogSun, min(1.0, sunAmt * (0.35 + 0.65 * pl.wake) + sunWide * asleep * 0.75));
  // under the hills: dark, close fog with the cave's own glow in it
  float uf = 1.0 - exp(-dist * 0.0085);
  vec3 ufc = uCaveFog + pl.caveLight * 0.16;
  // the morning's leading edge: a band of gold laid over whatever it is crossing
  float wd = distance(wp.xz, uWave.xy);
  float wf = smoothstep(uWave.z - 46.0, uWave.z, wd) * (1.0 - smoothstep(uWave.z, uWave.z + 7.0, wd)) * uWave.w * (1.0 - pl.under);
  col += (uFogSun * 0.5 + col * 0.6) * wf;
  float camUnder = step(uCamPos.y, texture2D(uHeightTex, uCamPos.xz / 500.0 + 0.5).r - 9.0) * step(abs(uCamPos.x), 250.0) * step(abs(uCamPos.z), 250.0);
  float under = max(pl.under, camUnder);
  return mix(mix(col, fc, f), mix(col, ufc, uf), under);
}
`;

export const VERT_COMMON = /* glsl */ `
#include <skinning_pars_vertex>
uniform float uTime;
uniform vec4 uWind;
uniform vec4 uPlayer;
`;

/** Standard vertex body. Leaves \`wp\` (world position, vec4) and \`wn\` (world normal). */
export const VERT_BODY = /* glsl */ `
  vec3 transformed = position;
  vec3 objectNormal = normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 wp = vec4(transformed, 1.0);
  vec3 wn = objectNormal;
  #ifdef USE_INSTANCING
    wp = instanceMatrix * wp;
    wn = mat3(instanceMatrix) * wn;
  #endif
  wp = modelMatrix * wp;
  wn = normalize(mat3(modelMatrix) * wn);
`;
