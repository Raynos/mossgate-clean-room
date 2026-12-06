// Install before the real game loads so independent spatial captures start in the same living world.
export const startupTicks = 24;

export function seedBoot(seed, maxTicks) {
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
          frame(1 / 60);
          tick++;
        }
      };
    },
  });
  window.__spatialBoot = () => ({ seed, ticks: tick });
}
