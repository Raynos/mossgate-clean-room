// Renderer, sun shadow pass and the post chain (HDR scene → bloom → grade).
import * as THREE from 'three';
import { G } from './globals';
import { LOOK, LOOK_DEPTH, lookFinalFrag } from './look';

export const SHADOW_LAYER = 1;

export interface Quality {
  name: 'low' | 'med' | 'high';
  dprCap: number;
  msaa: number;
  shadowSize: number;
  shadowRange: number;
  bloomLevels: number;
  grassDensity: number;
  drawDistance: number;
}
export const QUALITY: Record<Quality['name'], Quality> = {
  low: { name: 'low', dprCap: 1.25, msaa: 0, shadowSize: 1024, shadowRange: 46, bloomLevels: 3, grassDensity: 0.45, drawDistance: 0.7 },
  med: { name: 'med', dprCap: 1.75, msaa: 2, shadowSize: 1536, shadowRange: 58, bloomLevels: 4, grassDensity: 0.75, drawDistance: 0.85 },
  high: { name: 'high', dprCap: 2, msaa: 4, shadowSize: 2048, shadowRange: 70, bloomLevels: 5, grassDensity: 1, drawDistance: 1 },
};

const fsVert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

class Pass {
  readonly mat: THREE.ShaderMaterial;
  private static geo: THREE.BufferGeometry | null = null;
  private static cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private mesh: THREE.Mesh;
  constructor(frag: string, uniforms: Record<string, THREE.IUniform>) {
    if (!Pass.geo) {
      // one big triangle
      Pass.geo = new THREE.BufferGeometry();
      Pass.geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
      Pass.geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    }
    this.mat = new THREE.ShaderMaterial({ vertexShader: fsVert, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
    this.mesh = new THREE.Mesh(Pass.geo, this.mat);
    this.mesh.frustumCulled = false;
  }
  render(r: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget | null): void {
    r.setRenderTarget(target);
    r.render(this.mesh, Pass.cam);
  }
}

const downFrag = /* glsl */ `
uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThreshold;
varying vec2 vUv;
void main() {
  vec3 a = texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb;
  vec3 b = texture2D(tSrc, vUv + uTexel * vec2( 1.0, -1.0)).rgb;
  vec3 c = texture2D(tSrc, vUv + uTexel * vec2(-1.0,  1.0)).rgb;
  vec3 d = texture2D(tSrc, vUv + uTexel * vec2( 1.0,  1.0)).rgb;
  vec3 e = texture2D(tSrc, vUv).rgb;
  vec3 col = (a + b + c + d) * 0.1875 + e * 0.25;
  if (uThreshold > 0.0) {
    // soft knee, and tame fireflies
    float br = max(col.r, max(col.g, col.b));
    float k = max(br - uThreshold, 0.0);
    col *= k / max(br, 0.0001);
    col = min(col, vec3(12.0));
  }
  gl_FragColor = vec4(col, 1.0);
}
`;
const upFrag = /* glsl */ `
uniform sampler2D tSrc; uniform sampler2D tAdd; uniform vec2 uTexel; uniform float uSpread;
varying vec2 vUv;
void main() {
  vec2 t = uTexel * uSpread;
  vec3 s = texture2D(tSrc, vUv + vec2(-t.x, -t.y)).rgb + texture2D(tSrc, vUv + vec2(t.x, -t.y)).rgb
         + texture2D(tSrc, vUv + vec2(-t.x,  t.y)).rgb + texture2D(tSrc, vUv + vec2(t.x,  t.y)).rgb;
  s = s * 0.125 + texture2D(tSrc, vUv).rgb * 0.5;
  gl_FragColor = vec4(s + texture2D(tAdd, vUv).rgb, 1.0);
}
`;
const finalFrag = /* glsl */ `
uniform sampler2D tScene; uniform sampler2D tBloom; uniform sampler2D tGlare; uniform float uAdapt;
uniform float uBloom; uniform float uExposure; uniform float uSaturation; uniform float uContrast;
uniform vec3 uTintShadow; uniform vec3 uTintHigh; uniform float uVignette; uniform float uTime;
uniform vec4 uFlash; // rgb + amount: full-screen flash (beacons, crits)
uniform float uFade; // 1 = black
uniform vec2 uAspect;
varying vec2 vUv;
vec3 toSrgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main() {
  vec3 col = texture2D(tScene, vUv).rgb;
  vec3 bloom = texture2D(tBloom, vUv).rgb;
  // the eye stops down when the whole view stands in full sun: tGlare's last mip is how much of it is over the bloom threshold
  float glare = dot(texture2D(tGlare, vec2(0.5), 16.0).rgb, vec3(0.3, 0.5, 0.2)) * uAdapt;
  col += bloom * uBloom / (1.0 + glare * 10.0);
  col *= uExposure / (1.0 + min(glare * 6.0, 0.6));
  // gentle filmic shoulder that keeps colour (storybook, not photographic)
  vec3 x = max(col, 0.0);
  vec3 perCh = (x * (2.2 * x + 0.06)) / (x * (2.0 * x + 0.62) + 0.16);
  // the same curve on the brightest channel alone keeps a sunlit wall cream and a sunlit roof green
  // where channel-by-channel would bleach both to white; a blend of the two still lets true glare go white
  float mx = max(x.r, max(x.g, x.b));
  float fm = (mx * (2.2 * mx + 0.06)) / (mx * (2.0 * mx + 0.62) + 0.16);
  vec3 hue = x * (fm / max(mx, 0.0001));
  col = mix(perCh, hue, 0.7 * (1.0 - smoothstep(2.5, 7.0, mx)));
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(l), col, uSaturation);
  col = mix(col, col * col * (3.0 - 2.0 * col), uContrast);
  col *= mix(uTintShadow, uTintHigh, smoothstep(0.0, 0.7, l));
  vec2 q = (vUv - 0.5) * uAspect;
  float v = smoothstep(0.35, 1.05, length(q));
  col *= 1.0 - v * uVignette;
  col = mix(col, uFlash.rgb, uFlash.a);
  col *= 1.0 - uFade;
  col = toSrgb(clamp(col, 0.0, 1.0));
  // a breath of dither so skies never band
  float n = fract(sin(dot(gl_FragCoord.xy + uTime, vec2(12.9898, 78.233))) * 43758.5453);
  col += (n - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}
`;

export class Engine {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(60, 1, 0.12, 2400);
  quality: Quality;
  width = 1;
  height = 1;
  pixelScale = 1;
  /** Extra resolution scale chosen by the frame-time governor. */
  private dynScale = 1;
  /** Share of fine scatter (grass and its flowers) to draw, 0.5 to 1, chosen by the frame-time governor. */
  detail = 1;
  private frameAvg = 16;
  private govTimer = 0;

  private rtScene!: THREE.WebGLRenderTarget;
  private rtBloom: THREE.WebGLRenderTarget[] = [];
  private rtBloomUp: THREE.WebGLRenderTarget[] = [];
  private down: Pass;
  private up: Pass;
  private final: Pass;
  private lookView = new THREE.Vector4();
  private lookNearFar = new THREE.Vector2();
  private black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);

  readonly shadowCam = new THREE.OrthographicCamera(-70, 70, 70, -70, 1, 700);
  private shadowRT!: THREE.WebGLRenderTarget;
  private depthMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2.2, polygonOffsetUnits: 3 });
  /** The point shadows are centred on (the player). */
  readonly shadowFocus = new THREE.Vector3();
  shadowsOn = true;

  readonly post = {
    bloom: LOOK === 'cel' ? 0.25 : 0.55,
    threshold: LOOK === 'cel' ? 1.35 : 0.92,
    /** 0..1: how far the eye adapts to a view full of sunlit ground (daylight only) */
    adapt: 1,
    exposure: 1.0,
    saturation: 1.08,
    contrast: 0.22,
    vignette: 0.32,
    tintShadow: new THREE.Color(0.96, 0.99, 1.06),
    tintHigh: new THREE.Color(1.03, 1.0, 0.95),
    flash: new THREE.Vector4(1, 1, 1, 0),
    fade: 0,
  };

  constructor(canvas: HTMLCanvasElement, quality: Quality) {
    this.quality = quality;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    this.renderer.autoClear = true;
    this.renderer.setClearColor(0x000000, 1);
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // we convert in the final pass
    this.renderer.info.autoReset = false;
    this.black.needsUpdate = true;
    this.scene.matrixWorldAutoUpdate = true;

    this.down = new Pass(downFrag, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uThreshold: { value: 0 } });
    this.up = new Pass(upFrag, { tSrc: { value: null }, tAdd: { value: null }, uTexel: { value: new THREE.Vector2() }, uSpread: { value: 1 } });
    const lookU = { tDepth: { value: null }, uNoiseTex: G.uNoiseTex, uView: { value: this.lookView }, uNearFar: { value: this.lookNearFar } };
    this.final = new Pass(LOOK ? lookFinalFrag : finalFrag, {
      ...(LOOK ? lookU : {}),
      tScene: { value: null }, tBloom: { value: null }, tGlare: { value: null }, uAdapt: { value: 1 }, uBloom: { value: 0.5 }, uExposure: { value: 1 }, uSaturation: { value: 1 }, uContrast: { value: 0 },
      uTintShadow: { value: this.post.tintShadow }, uTintHigh: { value: this.post.tintHigh }, uVignette: { value: 0.3 }, uTime: G.uTime,
      uFlash: { value: this.post.flash }, uFade: { value: 0 }, uAspect: { value: new THREE.Vector2(1, 1) },
    });
    this.buildShadow();
    this.resize();
  }

  private halfFloat(): THREE.TextureDataType {
    const gl = this.renderer.getContext();
    const ok = gl.getExtension('EXT_color_buffer_half_float') || gl.getExtension('EXT_color_buffer_float');
    return ok ? THREE.HalfFloatType : THREE.UnsignedByteType;
  }

  private buildShadow(): void {
    this.shadowRT?.dispose();
    const s = this.quality.shadowSize;
    const depth = new THREE.DepthTexture(s, s, THREE.UnsignedIntType);
    depth.compareFunction = THREE.LessEqualCompare;
    depth.minFilter = THREE.LinearFilter;
    depth.magFilter = THREE.LinearFilter;
    this.shadowRT = new THREE.WebGLRenderTarget(s, s, { depthTexture: depth, depthBuffer: true, colorSpace: THREE.NoColorSpace });
    this.shadowRT.texture.minFilter = THREE.NearestFilter;
    this.shadowRT.texture.magFilter = THREE.NearestFilter;
    this.shadowCam.layers.set(SHADOW_LAYER);
    G.uShadowMap.value = depth;
    G.uShadow.value.set(1 / s, 1, this.quality.shadowRange * 0.82, this.quality.shadowRange * 0.98);
  }

  setQuality(q: Quality): void {
    this.quality = q;
    this.buildShadow();
    this.resize();
  }

  resize(): void {
    const w = window.innerWidth, h = window.innerHeight;
    this.width = w; this.height = h;
    const dpr = Math.min(window.devicePixelRatio || 1, this.quality.dprCap) * this.dynScale;
    this.pixelScale = dpr;
    this.renderer.setPixelRatio(1);
    const pw = Math.max(2, Math.round(w * dpr)), ph = Math.max(2, Math.round(h * dpr));
    this.renderer.setSize(pw, ph, false);
    const c = this.renderer.domElement;
    c.style.width = w + 'px'; c.style.height = h + 'px';
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();

    const type = this.halfFloat();
    this.rtScene?.dispose();
    this.rtScene = new THREE.WebGLRenderTarget(pw, ph, { type, samples: this.quality.msaa, depthBuffer: true, colorSpace: THREE.NoColorSpace });
    if (LOOK_DEPTH) {
      // the look's post chain reads the scene's depth (resolved from the MSAA buffer by three)
      const dt = new THREE.DepthTexture(pw, ph, THREE.UnsignedIntType);
      dt.minFilter = dt.magFilter = THREE.NearestFilter;
      this.rtScene.depthTexture = dt;
    }
    for (const t of this.rtBloom) t.dispose();
    for (const t of this.rtBloomUp) t.dispose();
    this.rtBloom = []; this.rtBloomUp = [];
    let bw = pw >> 1, bh = ph >> 1;
    for (let i = 0; i < this.quality.bloomLevels; i++) {
      const o = { type, depthBuffer: false, colorSpace: THREE.NoColorSpace } as const;
      this.rtBloom.push(new THREE.WebGLRenderTarget(Math.max(2, bw), Math.max(2, bh), o));
      this.rtBloomUp.push(new THREE.WebGLRenderTarget(Math.max(2, bw), Math.max(2, bh), o));
      bw >>= 1; bh >>= 1;
    }
    // the smallest level keeps a mip chain: its last mip is the whole view's mean, read by the final pass
    { const t = this.rtBloom[this.rtBloom.length - 1].texture; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; }
    const a = w / h;
    (this.final.mat.uniforms.uAspect.value as THREE.Vector2).set(a > 1 ? 1 : a * 1.0 + (1 - a) * 0.35, a > 1 ? 1 / a * 1.0 + (1 - 1 / a) * 0.35 : 1);
  }

  /** Vertical FOV that keeps the view comfortable in portrait and landscape alike. */
  setFov(baseVertical: number): void {
    const a = this.camera.aspect;
    let fov = baseVertical;
    if (a < 1) {
      // portrait: hold a minimum horizontal FOV so the world does not feel like a keyhole
      const minH = THREE.MathUtils.degToRad(baseVertical * 0.74);
      const v = 2 * Math.atan(Math.tan(minH / 2) / a);
      fov = Math.min(THREE.MathUtils.radToDeg(v), baseVertical * 1.45);
    }
    if (Math.abs(this.camera.fov - fov) > 0.01) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); }
  }

  private renderShadow(): void {
    const r = this.renderer;
    const range = this.quality.shadowRange;
    const cam = this.shadowCam;
    const sun = G.uSunDir.value;
    if (!this.shadowsOn || sun.y < 0.03) {
      // sun is down (or we are deep under the hills): clear to "far" so nothing is shadowed
      G.uShadow.value.y = 0;
      return;
    }
    // fade shadows out as the sun reaches the horizon
    const horizonFade = THREE.MathUtils.smoothstep(sun.y, 0.03, 0.14);
    // At clear sunrise the disk is already casting a long, legible shadow.
    // Let the eaves and actual tree crowns occlude it at their full depth.
    G.uShadow.value.y = THREE.MathUtils.lerp(horizonFade, 1, G.uDawn.value);
    cam.left = -range; cam.right = range; cam.top = range; cam.bottom = -range;
    cam.near = 1; cam.far = 760;
    cam.updateProjectionMatrix();
    // look along the sun, snapped to texels so the shadow edge does not swim
    const f = this.shadowFocus;
    cam.up.set(0, 1, 0);
    cam.position.set(0, 0, 0);
    cam.lookAt(-sun.x, -sun.y, -sun.z);
    cam.updateMatrixWorld();
    const inv = _m.copy(cam.matrixWorld).invert();
    _v.copy(f).applyMatrix4(inv);
    const texel = (range * 2) / this.quality.shadowSize;
    _v.x = Math.round(_v.x / texel) * texel;
    _v.y = Math.round(_v.y / texel) * texel;
    _v.applyMatrix4(cam.matrixWorld);
    cam.position.copy(_v).addScaledVector(sun, 520);
    cam.updateMatrixWorld();
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    G.uShadowMatrix.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);

    const prev = this.scene.overrideMaterial;
    this.scene.overrideMaterial = this.depthMat;
    r.setRenderTarget(this.shadowRT);
    r.clear();
    r.render(this.scene, cam);
    this.scene.overrideMaterial = prev;
  }

  prepareSurfaceReflection?: (dt: number) => void;

  render(dtReal: number): void {
    const r = this.renderer;
    r.info.reset();
    this.governor(dtReal);
    this.renderShadow();
    this.prepareSurfaceReflection?.(dtReal);

    r.setRenderTarget(this.rtScene);
    r.clear();
    r.render(this.scene, this.camera);

    // bloom
    const n = this.rtBloom.length;
    let src: THREE.Texture = this.rtScene.texture;
    for (let i = 0; i < n; i++) {
      const t = this.rtBloom[i];
      this.down.mat.uniforms.tSrc.value = src;
      (this.down.mat.uniforms.uTexel.value as THREE.Vector2).set(0.5 / t.width, 0.5 / t.height);
      this.down.mat.uniforms.uThreshold.value = i === 0 ? this.post.threshold : 0;
      this.down.render(r, t);
      src = t.texture;
    }
    let acc: THREE.Texture = this.rtBloom[n - 1].texture;
    for (let i = n - 2; i >= 0; i--) {
      const t = this.rtBloomUp[i];
      this.up.mat.uniforms.tSrc.value = acc;
      this.up.mat.uniforms.tAdd.value = this.rtBloom[i].texture;
      (this.up.mat.uniforms.uTexel.value as THREE.Vector2).set(1 / t.width, 1 / t.height);
      this.up.render(r, t);
      acc = t.texture;
    }

    const u = this.final.mat.uniforms;
    u.tScene.value = this.rtScene.texture;
    if (LOOK) {
      this.lookView.set(1 / this.rtScene.width, 1 / this.rtScene.height, (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2)) / this.rtScene.height, this.pixelScale);
      this.lookNearFar.set(this.camera.near, this.camera.far);
      u.tDepth.value = this.rtScene.depthTexture;
    }
    u.tBloom.value = acc;
    u.tGlare.value = this.rtBloom[n - 1].texture;
    u.uAdapt.value = this.post.adapt;
    u.uBloom.value = this.post.bloom / Math.max(1, n * 0.55);
    u.uExposure.value = this.post.exposure;
    u.uSaturation.value = this.post.saturation;
    u.uContrast.value = this.post.contrast;
    u.uVignette.value = this.post.vignette;
    u.uFade.value = this.post.fade;
    this.final.render(r, null);
  }

  /** Nudges resolution down if frames run long, and back up when there is headroom. */
  private governor(dt: number): void {
    const ms = Math.min(dt * 1000, 100);
    this.frameAvg += (ms - this.frameAvg) * 0.05;
    this.govTimer += dt;
    if (this.govTimer < 1.5) return;
    this.govTimer = 0;
    // Three steps down when frames run long, and the same three back up in reverse: resolution to 0.8, then the
    // grass thinned to half (it is half of an open hillside's triangles, and resolution does nothing for those),
    // then resolution to 0.6.
    let s = this.dynScale;
    if (this.frameAvg > 21) {
      if (s > 0.8) s = Math.max(0.8, s - 0.1);
      else if (this.detail > 0.5) this.detail = Math.max(0.5, this.detail - 0.125);
      else if (s > 0.6) s = Math.max(0.6, s - 0.1);
    } else if (this.frameAvg < 17.2) {
      if (s < 0.8) s = Math.min(0.8, s + 0.05);
      else if (this.detail < 1) this.detail = Math.min(1, this.detail + 0.0625);
      else if (s < 1) s = Math.min(1, s + 0.05);
    }
    if (s !== this.dynScale) { this.dynScale = s; this.resize(); }
  }

  get frameMs(): number { return this.frameAvg; }
}

const _m = new THREE.Matrix4();
const _v = new THREE.Vector3();

/** Mark an object (and its children) as casting sun shadows. */
export function castShadow<T extends THREE.Object3D>(o: T): T {
  o.traverse((c) => c.layers.enable(SHADOW_LAYER));
  return o;
}
