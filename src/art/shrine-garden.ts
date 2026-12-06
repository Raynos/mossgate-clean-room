// Botanical meshes and rainwater for the playable moss shrine.
import * as THREE from 'three';
import { Geo } from './geo';
import { mulberry32 } from '../core/math';
import { toon } from '../render/toon';
import { G } from '../render/globals';
import { veilBlend } from '../render/look';
import type { Heights } from '../world/heights';

/** Water spills off both edges of the shrine lintel. The moss follows those
 * edges around the stone instead of forming separate round bushes on top. */
export function lintelMoss(g: Geo): void {
  const random = mulberry32(5621), positions: number[] = [], indices: number[] = [];
  const n = 38;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = (t - 0.5) * 4.15;
    const end = Math.min(1, Math.min(i, n - i) / 2);
    const back = end * (0.09 + 0.14 * Math.sin(t * 21 + 0.4) ** 2 + random() * 0.06);
    const front = end * (0.07 + 0.33 * Math.max(0, Math.cos(t * 23 - 1.0)) ** 3 + random() * 0.06);
    const crown = 2.90 + end * (0.07 + 0.04 * Math.sin(t * 12) + random() * 0.025);
    for (const [z,y] of [
      [-1.55, 2.89-back], [-1.49, crown-0.025], [-1.19, crown+0.045],
      [-0.77, crown+0.052], [-0.40, crown-0.017], [-0.258, crown-0.087],
      [-0.252+random()*0.032, 2.89-front],
    ]) positions.push(x, y, z);
    if (i === 0) continue;
    for (let row = 0; row < 6; row++) {
      const p = (i - 1) * 7 + row;
      indices.push(p, p + 1, p + 7, p + 1, p + 8, p + 7);
    }
  }
  const mesh = new THREE.BufferGeometry();
  mesh.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  mesh.setIndex(indices); mesh.computeVertexNormals();
  g.add(mesh, { color: 0x49652d, colorTop: 0xc1c85a, speckle: 0.085, seed: 112 });
  mesh.dispose();
}

const circle = Math.PI * 2;

function foldedBlade(): THREE.BufferGeometry {
  const positions: number[] = [],
    indices: number[] = [];
  for (let row = 0; row <= 5; row++) {
    const t = row / 5;
    const width = 0.008 + Math.pow(Math.sin(t * Math.PI), 0.73) * (1.2 - 0.38 * t);
    const y = 0.5 * Math.sin(t * Math.PI) - 0.25 * t;
    positions.push(-width, y, t, 0, y + 0.17 * width, t, width, y, t);
    if (row < 5) {
      for (let j = row * 3; j < row * 3 + 2; j++) indices.push(j, j + 3, j + 1, j + 1, j + 3, j + 4);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const blade = foldedBlade();

export function mossSpirit(g: Geo, scale = 1): void {
  g.push().scale(scale);
  // The cream belly shares the body's curved silhouette and has three soft points.
  const body = new THREE.SphereGeometry(1, 24, 15);
  const pos = body.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const girth = 1 - 0.095 * y;
    pos.setXYZ(i, x * 0.405 * girth, 0.395 + y * 0.38, z * 0.345 * girth);
  }
  body.computeVertexNormals();
  g.add(body, { color: 0x89aa44, colorTop: 0xb9d565 });
  body.dispose();

  // A conforming bib on the same pear-shaped surface gives the three points
  // their own outline, independent of the spacing of the body's triangles.
  const bibPos: number[] = [],
    bibIndex: number[] = [];
  const cols = 18,
    rows = 6;
  for (let row = 0; row <= rows; row++)
    for (let col = 0; col <= cols; col++) {
      const u = (col / cols - 0.5) * 2,
        t = row / rows;
      const top = -0.15 + 0.12 * Math.cos(u * Math.PI * 3) - 0.27 * Math.pow(Math.abs(u), 5);
      const latitude = -1.38 + (top + 1.38) * t;
      const angle = u * (0.87 + 0.17 * Math.sin(t * Math.PI)),
        y = Math.sin(latitude);
      const radius = Math.cos(latitude) * (1 - 0.095 * y);
      bibPos.push(0.409 * radius * Math.sin(angle), 0.395 + y * 0.381, 0.349 * radius * Math.cos(angle));
      if (col < cols && row < rows) {
        const v = row * (cols + 1) + col;
        bibIndex.push(v, v + 1, v + cols + 1, v + 1, v + cols + 2, v + cols + 1);
      }
    }
  const bib = new THREE.BufferGeometry();
  bib.setAttribute('position', new THREE.Float32BufferAttribute(bibPos, 3));
  bib.setIndex(bibIndex);
  bib.computeVertexNormals();
  g.add(bib, { color: 0xe4d399, colorTop: 0xffe9b2 });
  bib.dispose();
  for (const side of [-1, 1]) {
    g.sphere(1, [side * 0.147, 0.482, 0.317, 0, side * 0.28, 0, 0.043, 0.046, 0.031], { color: 0x33231f }, 10, 7);
    g.sphere(0.012, [side * 0.147 - 0.011, 0.498, 0.34], { color: 0xfff4d9 }, 6, 4);
    g.sphere(1, [side * 0.249, 0.397, 0.269, 0, side * 0.57, 0, 0.049, 0.034, 0.023], { color: 0xf18680 }, 9, 5);
    g.sphere(1, [side * 0.169, 0.057, 0.056, 0, side * 0.17, 0, 0.088, 0.05, 0.102], { color: 0x648448 }, 9, 5);
    g.sphere(1, [side * 0.37, 0.321, 0.021, 0, 0, side * 0.14, 0.062, 0.107, 0.056], { color: 0x89ad48 }, 9, 6);
    g.limb(0, 0.416, 0.354, side * 0.029, 0.433, 0.350, 0.009, 0.006, 5, { color: 0x524733 });
  }
  g.limb(0, 0.73, 0, 0.015, 0.99, -0.018, 0.018, 0.010, 6, { color: 0x758e36 });
  for (const side of [-1, 1]) {
    const curl = new THREE.BufferGeometry();
    const pos: number[] = [], idx: number[] = [];
    for (let i=0; i<=8; i++) {
      const t=i/8, width=.087*Math.pow(Math.sin(t*Math.PI),.8);
      const x=.015+side*t*(side<0?.22:.27), y=.99+.097*Math.sin(Math.PI*t)-.10*t*t;
      pos.push(x,y-.26*width,-.018-width, x,y+.21*width,-.018, x,y-.30*width,-.018+width);
      if(i<8) for(let j=i*3;j<i*3+2;j++) idx.push(j,j+3,j+1,j+1,j+3,j+4);
    }
    curl.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    curl.setIndex(idx);
    curl.computeVertexNormals();
    g.add(curl,{color:0x668d34,colorTop:0xb9cf4c});
    curl.dispose();
  }
  g.pop();
}

// The stalk joins the blade off centre. Each rib curves towards a scalloped tip.
export function shelterSurface(a: number, t: number): [number, number, number] {
  const rib = Math.pow(0.5 + Math.cos(8 * a) * 0.5, 3);
  const radius = t * (1 + 0.11 * rib * t + 0.045 * Math.sin(3 * a));
  const bend = 0.09 * Math.sin(3 * a + 0.6) * t;
  const x = 0.16 + Math.cos(a + bend) * radius * 1.34;
  const z = -0.12 + Math.sin(a + bend) * radius * 0.98;
  return [x, 1.43 + 0.28 * Math.sin(Math.PI * t) - 0.055 * t - 0.12 * rib * t * t + 0.17 * z + 0.05 * x, z];
}

export function shelterLeaf(): THREE.Mesh {
  const g = new Geo();
  const rings = 12, sectors = 96;
  const positions: number[] = [], indices: number[] = [];
  positions.push(...shelterSurface(0, 0));
  for (let ring = 1; ring <= rings; ring++)
    for (let s = 0; s < sectors; s++) {
      positions.push(...shelterSurface((circle * s) / sectors, ring / rings));
      const a = 1 + (ring - 1) * sectors + s,
        b = 1 + (ring - 1) * sectors + ((s + 1) % sectors);
      if (ring === 1) indices.push(0, b, a);
      else indices.push(a - sectors, b, a, b - sectors, b, a - sectors);
    }
  const canopy = new THREE.BufferGeometry();
  canopy.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  canopy.setIndex(indices);
  canopy.computeVertexNormals();
  // The thin blade transmits skylight through its shaded underside. Preserve
  // the local ridges, with thicker green tissue along the vein courses.
  const leafMaterial = toon({ vertexColors: true, side: THREE.DoubleSide, rim: 0.12 });
  leafMaterial.defines.ALIVE = '';
  leafMaterial.vertexShader = 'varying vec3 leafLocal;\n' + leafMaterial.vertexShader.replace('vWp = wp.xyz;', 'leafLocal = position; vWp = wp.xyz;');
  leafMaterial.fragmentShader = 'varying vec3 leafLocal;\n' + leafMaterial.fragmentShader.replace('vec3 col = shade', `vec2 blade = (leafLocal.xz - vec2(.16,-.12))/vec2(1.34,.98);
    float a = atan(blade.y,blade.x);
    float t = length(blade);
    float ribAngle = a - .09*sin(3.*a+.6)*t;
    float panel = .5 + .5*cos(8.*ribAngle);
    // Pairs of lateral veins curve away from each major rib towards its tip.
    float sector = abs(fract(ribAngle*1.27323954+.5)-.5);
    float lateral = t - .34*sector - .42*sector*sector;
    float course = abs(fract(lateral*6.+.14*sin(ribAngle*3.))-.5);
    float vein = (1.-smoothstep(.018,.065+fwidth(course),course))
               *smoothstep(.20,.38,t)*(1.-smoothstep(.33,.50,sector));
    albedo = mix(albedo,vec3(.40,.49,.12),vein*.55);
    float grain = texture2D(uNoiseTex,leafLocal.xz*.31).g;
    albedo *= .84 + grain*.23;
    vec3 col = shade`).replace('gl_FragColor =', `float sunward = dot(normalize(blade+.001),normalize(uSunDir.xz+.001))*.5+.5;
    float light = (.20 + .48*sunward + .25*panel)*(.73+.27*t);
    float edgeLight = smoothstep(.80,1.07,t);
    col += albedo*(uSkyColor*.38 + uSunColor*.82)*light;
    col += vec3(.18,.21,.035)*edgeLight*(.24+.76*sunward);
    gl_FragColor =`);
  g.add(canopy, { color: 0x365b24, colorTop: 0x91b547 });
  const bladeMesh = new THREE.Mesh(g.build({ smooth: true }), leafMaterial);
  bladeMesh.castShadow = true;
  canopy.dispose();
  const frame = new Geo();
  frame.limb(-0.012, -0.21, 0, 0, 0, 0, 0.019, 0.027, 8, { color: 0x89963e });
  frame.limb(0, 0, 0, 0.062, 0.66, -0.055, 0.027, 0.03, 8, { color: 0x8fa744 });
  frame.limb(0.062, 0.66, -0.055, ...shelterSurface(0, 0), 0.03, 0.039, 8, { color: 0xa5b94b });
  for (let s = 0; s < 8; s++) {
    const a = (s * circle) / 8;
    for (let ring = 0; ring < rings; ring++) {
      const t = ring / rings,
        start = shelterSurface(a, t),
        end = shelterSurface(a, (ring + 1) / rings);
      frame.limb(
        start[0],
        start[1] - 0.020,
        start[2],
        end[0],
        end[1] - 0.020,
        end[2],
        0.019 - 0.014 * t,
        0.018 - 0.016 * t,
        5,
        { color: 0xb4ca61 },
      );
      if (ring === 4 || ring === 7 || ring === 9)
        for (const side of [-1, 1]) {
          const fork = shelterSurface(a + side * 0.23, (ring + 2.3) / rings);
          frame.limb(start[0], start[1] - 0.020, start[2], fork[0], fork[1] - 0.016, fork[2], 0.011, 0.003, 4, {
            color: 0xc4ce70,
          });
        }
    }
    if (s % 3 !== 1) {
      const [x, y, z] = shelterSurface(a, 1);
      frame.sphere(1, [x, y - 0.041, z, 0, 0, 0, 0.028, 0.05, 0.028], { color: 0xa5d5bd, colorTop: 0xeff4c8 }, 8, 6);
    }
  }
  const mesh = new THREE.Mesh(frame.build({ smooth: true }), toon({ vertexColors: true, side: THREE.DoubleSide, emissive: 0.12 }));
  mesh.add(bladeMesh);
  mesh.castShadow = true;
  return mesh;
}

function foxglove(g: Geo, height: number, hue: number, rand: () => number): void {
  const lean = 0.12 * height;
  g.limb(0, 0, 0, lean, height, 0, 0.016, 0.006, 5, { color: 0x49723e });
  for (let i = 0; i < 6; i++) {
    const y = height * (0.38 + i * 0.104),
      side = i * 0.93,
      petals = 0.1 - i * 0.007;
    g.push()
      .move((lean * y) / height, y, 0)
      .rot(0, side, 0);
    g.limb(0, 0, 0, 0, 0.025, 0.075, 0.011, 0.009, 4, { color: 0x628942 });
    g.push()
      .move(0, 0.024, 0.073)
      .rot(0.58, 0, 0.12 * (rand() - 0.5));
    g.lathe(
      [
        [0.008, 0],
        [petals * 0.59, -0.014],
        [petals * 0.64, -0.084],
        [petals, -0.156],
        [petals * 0.73, -0.15],
      ],
      8,
      [0, 0, 0],
      { color: hue, colorTop: 0xf1b7ec },
    );
    g.sphere(1, [0, -0.119, 0.011, 0, 0, 0, petals * 0.67, 0.022, petals * 0.67], { color: 0x7f3e83 }, 7, 4);
    g.pop().pop();
  }
}

function flowers(g: Geo, rand: () => number, daisy: boolean): void {
  const h = (daisy ? 0.30 : 0.45) + rand() * 0.31;
  const petal = rand() < 0.22 ? 0xa99bdb : 0xffedd9;
  for (let i = 0; i < 5; i++) {
    const s = 0.16 + rand() * 0.12;
    g.push()
      .rot(-0.48 - rand() * 0.46, i * 2.4, 0)
      .scale(s * 0.28, s * 0.79, s);
    g.add(blade, { color: 0x487d40, colorTop: 0x89a749, sway: [0, 0.3] });
    g.pop();
  }
  if (!daisy) {
    foxglove(g, h, rand() > 0.45 ? 0xae579a : 0x7864b0, rand);
    return;
  }
  g.limb(0, 0, 0, 0.04, h, 0.01, 0.012, 0.007, 5, { color: 0x567b39 });
  g.push()
    .move(0.04, h, 0.01)
    .rot(0.29, rand() * circle, -0.14);
  for (let i = 0; i < 8; i++) {
    g.push()
      .rot(0, (i * circle) / 8, 0)
      .scale(0.026, 0.035, 0.104);
    g.add(blade, { color: petal, colorTop: 0xfff8e7 });
    g.pop();
  }
  g.sphere(1, [0, 0.014, 0, 0, 0, 0, 0.035, 0.025, 0.035], { color: 0xe9ad38 }, 7, 4);
  g.pop();
}

export function shrinePlanting(heights: Heights, spirit: THREE.Vector3): THREE.Mesh {
  const g = new Geo(),
    rand = mulberry32(0x3712);
  // Keep a lane open from the spirit to the pond. Plant in drifts along the
  // two banks rather than distributing the same mixed flowers everywhere.
  const forward = Math.atan2(-spirit.x, -spirit.z);
  for (const side of [-1, 1])
    for (let bed = 0; bed < 5; bed++) {
      const along = -4.0 + bed * 1.7,
        across = side * (1.76 + rand() * 1.05);
      const cx = spirit.x + Math.sin(forward) * along + Math.cos(forward) * across;
      const cz = spirit.z + Math.cos(forward) * along - Math.sin(forward) * across;
      for (let i = 0; i < 5; i++) {
        const x = cx + (rand() - 0.5) * 1.35,
          z = cz + (rand() - 0.5) * 1.4;
        g.push()
          .move(x - spirit.x, heights.h(x, z) - spirit.y, z - spirit.z)
          .rot(0, rand() * circle, 0)
          .scale(0.72 + rand() * 0.45);
        flowers(g, rand, bed % 3 !== 0);
        g.pop();
      }
    }
  // Curved sedge blades have one shaded side and one sunlit side. Set their
  // roots in loose tussocks, leaving damp hollows between them.
  const ribbon = new THREE.BufferGeometry();
  ribbon.setAttribute('position', new THREE.Float32BufferAttribute([
    -.055,0,0, 0,0,.018, .055,0,0,
    -.049,.42,.13, 0,.44,.16, .047,.42,.13,
    -.032,.70,.34, 0,.71,.36, .030,.70,.34, 0,.84,.63
  ], 3));
  ribbon.setIndex([0,1,3,3,1,4,1,2,4,4,2,5,3,4,6,6,4,7,4,5,7,7,5,8,6,7,9,7,8,9]);
  ribbon.computeVertexNormals();
  const moss = [0x839740, 0xb1b957, 0x70994e, 0x678b41, 0x9eaf46];
  for (let i = 0; i < 285; i++) {
    const along = rand()*9-4.2, across = (rand()-.5)*12;
    if (Math.abs(across+.32) < 1.06 && along > -.7 && along < 2.8) continue;
    const x = spirit.x + Math.sin(forward)*along + Math.cos(forward)*across;
    const z = spirit.z + Math.cos(forward)*along - Math.sin(forward)*across;
    const size = .24 + rand()*.52, tip = moss[Math.floor(rand()*moss.length)];
    g.push().move(x-spirit.x, heights.h(x,z)-spirit.y-.015, z-spirit.z);
    for (let j=0; j<8; j++) {
      g.push().rot(rand()*.25-.12, j*2.4+rand(), 0).scale(size*(.62+rand()*.4),size*(.54+rand()*.55),size);
      g.add(ribbon, { color:0x34552d, colorTop:tip, sway:[0,.55] });
      g.pop();
    }
    g.pop();
  }
  ribbon.dispose();
  const mesh = new THREE.Mesh(g.build(), toon({ vertexColors: true, side: THREE.DoubleSide, wind: 0.045 }));
  mesh.position.copy(spirit);
  return mesh;
}

/** A single wet-ground draw with world-space reflected sky and expanding rings.
 * The rims follow the same height samples as the playable ground. */
export function shrinePuddles(heights: Heights, spirit: THREE.Vector3) {
  const pos: number[] = [],
    indices: number[] = [],
    rim: number[] = [];
  const rand = mulberry32(8962);
  const span = 25, pixels = 128, soil = new Uint8Array(pixels * pixels);
  for (let patch = 0; patch < 21; patch++) {
    const a = rand() * circle,
      dist = 2.1 + rand() * 7.7;
    const cx = spirit.x + (patch < 4 ? [0.1, 2.8, 5.6, 1.9][patch] : Math.cos(a) * dist),
      cz = spirit.z + (patch < 4 ? [1.1, 2.2, 4.9, 5.2][patch] : Math.sin(a) * dist);
    if (patch >= 4 && heights.slope(cx, cz) > 0.14) continue;
    const base = pos.length / 3,
      rx = (0.48 + rand() * 1.08) * (patch < 4 ? 1.36 : 1),
      rz = (0.26 + rand() * 0.48) * (patch < 4 ? 1.48 : 1);
    const phase = rand() * circle;
    // Draw the same irregular shoreline into a small local soil map. Grass
    // thins in each depression as it fills, leaving the reflected bank visible.
    const px = (cx - spirit.x) * pixels / span + pixels / 2 - 0.5;
    const pz = (cz - spirit.z) * pixels / span + pixels / 2 - 0.5;
    const ex = rx * pixels / span, ez = rz * pixels / span;
    for (let iz = Math.max(0, Math.floor(pz - 1.25 * ez)); iz <= Math.min(pixels - 1, Math.ceil(pz + 1.25 * ez)); iz++) {
      for (let ix = Math.max(0, Math.floor(px - 1.25 * ex)); ix <= Math.min(pixels - 1, Math.ceil(px + 1.25 * ex)); ix++) {
        const x = (ix - px) / ex, z = (iz - pz) / ez, th = Math.atan2(z, x);
        const edge = 1 + 0.14 * Math.cos(th * 3 + phase) + 0.09 * Math.sin(th * 5);
        const cover = Math.min(1, Math.max(0, (edge - Math.hypot(x, z)) / 0.24));
        soil[iz * pixels + ix] = Math.max(soil[iz * pixels + ix], Math.round(255 * cover));
      }
    }
    for (let ring = 0; ring <= 2; ring++)
      for (let i = 0; i < 14; i++) {
        const th = (i * circle) / 14,
          t = ring / 2;
        const d = t * (1 + 0.14 * Math.cos(th * 3 + phase) + 0.09 * Math.sin(th * 5));
        const x = cx + rx * d * Math.cos(th),
          z = cz + rz * d * Math.sin(th);
        pos.push(x - spirit.x, heights.h(x, z) - spirit.y + 0.032, z - spirit.z);
        rim.push(1 - t);
        if (ring > 0) {
          const p = base + ring * 14 + i,
            q = base + ring * 14 + ((i + 1) % 14);
          indices.push(p - 14, q, p, q - 14, q, p - 14);
        }
      }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('rim', new THREE.Float32BufferAttribute(rim, 1));
  geo.setIndex(indices);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      ...G,
      uReflection: { value: null }, uReflectedCamera: { value: new THREE.Matrix4() }, uReflectHeight: { value: -1e5 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `attribute float rim; varying float shore; varying vec3 wp; void main(){shore=rim; wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader: `varying vec3 wp; varying float shore;uniform float uTime;uniform vec4 uFog;uniform vec3 uSkyColor,uSunColor,uCamPos;uniform sampler2D uNoiseTex;
    uniform sampler2D uReflection; uniform mat4 uReflectedCamera; uniform float uReflectHeight;
    void main(){
      vec2 field=wp.xz*2.6;
      float seed=texture2D(uNoiseTex,(floor(field)+.5)/69.).r;
      vec2 p=fract(field)-.5+vec2(sin(seed*34.),cos(seed*21.))*.13;
      float age=fract(uTime*.9+seed*9.);
      float d=length(p)-age*.40;
      float ring=(1.-smoothstep(.009,.035,abs(d)))*(1.-age)*smoothstep(0.,.06,age);
      float grazing=1.-abs(normalize(uCamPos-wp).y);
      float fleck=texture2D(uNoiseTex,wp.xz*vec2(.043,.17)+vec2(uTime*.004,0.)).g;
      vec3 cloudySky=mix(uSkyColor,vec3(dot(uSkyColor,vec3(.21,.72,.07))),.57);
      vec3 water=mix(vec3(.037,.057,.049),cloudySky*(.40+grazing*.58),smoothstep(.32,.72,fleck));
      vec3 reflected=reflect(normalize(wp-uCamPos),vec3(0.,1.,0.));
      float skyBreak=texture2D(uNoiseTex,reflected.xz*.34 + wp.xz*.014).b;
      water*=.72+.46*smoothstep(.35,.64,skyBreak);
      if (abs(wp.y - uReflectHeight) < 0.8) {
        vec2 ripple = p / max(length(p), 0.01) * cos(d * 92.0) * (1.0 - age) * exp(-abs(d)*21.0);
        vec4 projected = uReflectedCamera * vec4(wp + vec3(ripple.x, 0.0, ripple.y) * 0.048, 1.0);
        vec2 uv = projected.xy / max(projected.w, 0.001) * 0.5 + 0.5;
        vec2 border = min(uv, 1.0 - uv);
        float edge = smoothstep(0.0, 0.035, min(border.x, border.y)) * step(0.001, projected.w);
        float strength = edge * (0.31 + 0.50 * grazing * grazing) *
          (1.0 - smoothstep(0.24, 0.80, abs(wp.y - uReflectHeight)));
        vec3 reflectedBank = texture2D(uReflection, clamp(uv, 0.0, 1.0)).rgb;
        water = mix(water, reflectedBank * vec3(0.81, 0.94, 1.0), strength);
      }
      water+=ring*(uSkyColor*1.1+uSunColor*.35);
      gl_FragColor=vec4(water,smoothstep(.02,.27,uFog.w)*smoothstep(.015,.42,shore+(.5-fleck)*.18)*(.50+grazing*.30));}`,
  });
  veilBlend(mat, false);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(spirit);
  mesh.renderOrder = 1;
  const wetSoil = new THREE.DataTexture(soil, pixels, pixels, THREE.RedFormat);
  wetSoil.minFilter = wetSoil.magFilter = THREE.LinearFilter;
  wetSoil.needsUpdate = true;
  return { mesh, wetSoil, span };
}

/** Fine rain on the shrine clearing and the hillside behind it. Place each
 * column above its own ground elevation so the far shower clears the ridge. */
export function shrineRain(heights: Heights, spirit: THREE.Vector3): THREE.Mesh {
  const positions: number[] = [], corners: number[] = [], seeds: number[] = [], indices: number[] = [];
  const rand = mulberry32(37510);
  for (let i = 0; i < 5200; i++) {
    const span = i < 4000 ? 64 : 108;
    const x = (rand() - .5) * span, z = (rand() - .5) * span, seed = rand();
    const y = heights.h(spirit.x + x, spirit.z + z) - spirit.y;
    for (let corner = 0; corner < 4; corner++) {
      positions.push(x, y, z);
      seeds.push(seed);
    }
    corners.push(-1, 0, 1, 0, -1, 1, 1, 1);
    const v = i * 4;
    indices.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('corner', new THREE.Float32BufferAttribute(corners, 2));
  geometry.setAttribute('seed', new THREE.Float32BufferAttribute(seeds, 1));
  geometry.setIndex(indices);
  const material = new THREE.ShaderMaterial({
    uniforms: G,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `attribute vec2 corner; attribute float seed;
      uniform float uTime; varying vec2 uvRain; varying float opacity;
      void main() {
        float h=mod(seed*17.-uTime*(12.+5.*seed),17.);
        vec3 p=position; p.y+=h-.20; p.x-=h*.089;
        vec4 eye=modelViewMatrix*vec4(p,1.);
        float distanceFade=smoothstep(2.3,7.,-eye.z)*(1.-smoothstep(43.,78.,-eye.z));
        opacity=distanceFade*(.36+.51*seed)*smoothstep(.0,1.0,h)*(1.-smoothstep(15.7,17.,h));
        eye=modelViewMatrix*vec4(p+corner.y*vec3(-.065,.62+.50*seed,-.018),1.);
        eye.x+=corner.x*max(.006,-eye.z*.00058);
        gl_Position=projectionMatrix*eye; uvRain=corner;
      }`,
    fragmentShader: `uniform vec4 uFog; uniform vec3 uSkyColor;
      varying vec2 uvRain; varying float opacity;
      void main(){
        float edge=1.-abs(uvRain.x), tip=1.-abs(uvRain.y*2.-1.);
        gl_FragColor=vec4(mix(uSkyColor,vec3(.68,.80,.85),.72),uFog.w*opacity*clamp(edge,0.,1.)*smoothstep(0.,.65,tip));
      }`,
  });
  veilBlend(material, false);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = 2;
  return mesh;
}
