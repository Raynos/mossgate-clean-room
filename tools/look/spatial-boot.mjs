// Install before the real game loads so independent spatial captures start in the same living world.
export const startupTicks = 24;

// Probe support with the same radius as the production player capsule.
export function supportAt(x, z, underground) {
  const game = window.__mg;
  const heights = game.world.H;
  const physics = game.physics;
  const ground = underground ? heights.floorAt(x, z) : heights.h(x, z);
  const hole = underground ? !heights.caveOpen(x, z) : heights.isHole(x, z);
  const water = game.world.waterAt(x, z, ground + 1);
  if (hole) return { floor: ground, kind: 'opening' };
  const start = ground + 1.65;
  const radius = physics.capsuleR;
  const fall = physics.sweep(x, start, z, 0, -1, 0, 3.3, radius);
  const floor = start - fall - radius;
  if (fall <= 0.001 || fall >= 3.3) return { floor: ground, kind: 'no clear ground' };
  if (Number.isFinite(water) && water > floor + 0.5) return { floor, kind: 'water' };
  if (underground && heights.ceilAt(x, z) - floor < 1.8) return { floor, kind: 'low ceiling' };
  if (!physics.fitsPlayer(x, floor, z)) return { floor, kind: 'occupied' };
  const height = (px, pz) => underground ? heights.floorAt(px, pz) : heights.h(px, pz);
  const slope = Math.hypot(height(x + 0.4, z) - ground, height(x, z + 0.4) - ground);
  return { floor, kind: slope > 0.46 ? 'steep' : 'walkable' };
}

export function dryCameraClearance(origin, eye, support, underground) {
  const game = window.__mg;
  const { x, y, z } = origin;
  const [eyeX, eyeY, eyeZ] = eye;
  if (support.kind !== 'walkable') return support.kind;
  if (Math.abs(support.floor - y) > 0.02) return 'ground height changed';
  if (game.world.waterAt(x, z, y + 1) > y + 0.02) return 'wet origin';
  const height = game.world.H;
  const blockedByTerrain = underground
    ? !height.caveOpen(eyeX, eyeZ) || eyeY < height.floorAt(eyeX, eyeZ) + 0.3 || eyeY > height.ceilAt(eyeX, eyeZ) - 0.3
    : eyeY < height.h(eyeX, eyeZ) + 0.3;
  if (Math.max(Math.abs(eyeX), Math.abs(eyeZ)) >= 248.5 || blockedByTerrain) {
    return 'camera terrain or boundary';
  }
  const focusY = y + 1.2;
  const offset = [eyeX - x, eyeY - focusY, eyeZ - z];
  const length = Math.hypot(...offset);
  const [dx, dy, dz] = offset.map(value => value / length);
  if (game.physics.sweep(x, focusY, z, dx, dy, dz, length, 0.28) < length - 0.03) return 'camera sphere sweep';
  return null;
}

export function seedBoot(seed, maxTicks, captureStory) {
  window.__mossgateLifeSeed = seed >>> 0;
  let randomState = seed;
  const nextRandom = () => {
    randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0;
    return randomState / 4294967296;
  };
  Math.random = nextRandom;
  localStorage.clear();
  sessionStorage.clear();
  let game;
  let tick = 0;
  Date.now = () => 1767225600000 + Math.round(tick * 1000 / 60);
  Object.defineProperty(window, '__mg', {
    configurable: true,
    get: () => game,
    set(value) {
      game = value;
      randomState = seed ^ 0xa5a5a5a5;
      game.engine.governor = () => {};
      const frame = game.frame.bind(game);
      game.frame = () => {
        if (tick < maxTicks) {
          if (tick === 0 && captureStory) window.MEDIA_ADAPTER.story(captureStory);
          frame(1 / 60);
          tick++;
        }
      };
    },
  });
  window.__spatialBoot = () => ({ seed, ticks: tick });
}
