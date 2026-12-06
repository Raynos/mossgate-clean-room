export function installShrineBoot(seed, startupTicks, captureStory) {
  window.__mossgateLifeSeed = seed >>> 0;
  let randomState = seed;
  Math.random = () => {
    randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0;
    return randomState / 4294967296;
  };
  localStorage.clear();
  sessionStorage.clear();
  let game;
  let bootTicks = 0;
  let fixedTicks = 0;
  Date.now = () => 1767225600000 + Math.round(fixedTicks * 1000 / 60);
  window.__spatialBoot = () => ({ seed, ticks: bootTicks });
  Object.defineProperty(window, '__mg', {
    configurable: true,
    get: () => game,
    set(value) {
      game = value;
      randomState = seed ^ 0xa5a5a5a5;
      game.engine.governor = () => {};
      game.sim.storage = null;
      const frame = game.frame.bind(game);
      game.frame = () => {
        if (bootTicks >= startupTicks) return;
        if (bootTicks === 0) window.MEDIA_ADAPTER.story(captureStory);
        fixedTicks++;
        frame(1 / 60);
        bootTicks++;
      };
      window.__r87Wet = {
        stage() {
          const adapter = window.MEDIA_ADAPTER;
          const { hap } = adapter;
          const tuft = adapter.at('tuft');
          if (!hap || !tuft) throw Error('Native shrine fixture owners were missing');
          if (!game.quests.isActive(captureStory.chapter) || game.sim.state.level !== captureStory.level ||
              game.sim.state.mistfall !== 'done' || ![...game.world.fires.all()].every(fire => fire.lit)) {
            throw Error('Native wet fixture was not staged in the signed chapter and fire state');
          }
          adapter.place(tuft.x + 3, tuft.z + 3, -2.3);
          adapter.weather('rain');
          const { engine, world } = game;
          const render = engine.render;
          try {
            engine.render = () => {};
            for (let i = 0; i < 300; i++) {
              if (i === 90) hap.startShelter();
              world.sky.tod = 9.5 / 24;
              fixedTicks++;
              frame(1 / 60);
            }
          } finally {
            engine.render = render;
          }
          world.sky.running = false;
          world.sky.tod = 9.5 / 24;
          world.sky.update(0);
          if (!hap.rainOn || hap.rain !== 1 || world.sky.overcast !== 1 || !hap.leaf?.visible ||
              Math.abs(hap.shelterT - 3.5) > 0.03 || !hap.spirit?.visible) {
            throw Error('Native shelter, rain, or spirit phase could not be locked');
          }
          return { hour: 9.5, overcast: world.sky.overcast, rain: hap.rain,
            shelterSeconds: hap.shelterT, physicsStepHz: 60, preShelterTicks: 90, shelterTicks: 210,
            story: { chapter: captureStory.chapter, level: game.sim.state.level, mistfall: game.sim.state.mistfall,
              fires: [...game.sim.state.litFires].sort() },
            aperture: { shrine: hap.shrine.toArray(), spirit: hap.spirit.position.toArray(), player: game.player.pos.toArray() }
          };
        }
      };
    },
  });
}
