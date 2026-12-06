// Map production modules to game owners and repeatable checks.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const areas = {
  art: ['Art and rigging', 'cast/, combat/, hud/character, clips/boar, clips/glide; inspect silhouettes, joints and item sockets'],
  audio: ['Audio', 'pnpm test src/audio; listen during combat, weather and ignition with audio enabled'],
  core: ['Shared runtime', 'pnpm test; complete a fresh story run and reload a chapter save'],
  data: ['Game data', 'combat/, hud/shop, hud/character; check roster IDs and item links'],
  'game/combat': ['Combat', 'combat/, clips/staff-fight, clips/elite, clips/boss-old-hush; use input to exercise tells, evades and finishers'],
  'game/data': ['Population and rigs', 'zone/, combat/, hud/talk; verify spawn groups, waypoints and encounter resets'],
  'game/life': ['Village life', 'hud/talk, hud/shop, features/day-noon; follow a resident’s route and use their trade or dialogue'],
  game: ['Player systems', 'tools/play.sh; cover interact, walk, mount, glide, camera, title, courses, persistence and region travel'],
  render: ['Rendering', 'golden/, cast/, features/day-night, features/wet-spirit; check distant edges, shadows and wake front in motion'],
  'sim/quests': ['Quests', 'pnpm test src/sim/quests; tools/play.sh for the thirteen chapters and save/restore'],
  sim: ['Simulation', 'pnpm test src/sim; hud/bag, hud/shop, hud/quests, hud/character; verify transactions and old saves'],
  ui: ['Interface', 'hud/ in desktop, portrait and landscape; use keyboard and touch to open, act and dismiss'],
  world: ['World', 'zone/, golden/, clips/canopy, clips/millrace, clips/walking-hill; traverse stairs, crossings, roads and roofs'],
  'main.ts': ['Game startup', 'pnpm build; hud/title and hud/new-save on a clean browser profile'],
};

const fixtures = new Set(['game/combat/testing.ts', 'sim/quests/fake-host.ts']);
const focused = {
  'art/human.ts': 'cast/hero-lamplighter, hud/talk, hud/character, clips/boar; inspect face, feet, grips and garment deformation',
  'art/shrine-garden.ts': 'zone/hollow-shrine, features/wet-spirit, clips/rain-at-the-shrine; inspect planting, rain separation and path clearance',
  'game/fightcam.ts': 'clips/elite, clips/boss-old-hush, clips/fight-landscape; check combatants at all headings and the ground during falls',
  'game/happenings.ts': 'clips/walking-hill, clips/morning-breaks, clips/rain-at-the-shrine, golden/13-mistfall; separately trigger Stampede and Snuffer Raid',
  'game/resume.ts': 'pnpm test src/game/resume.test.ts; continue from a staged remote save through the regular title',
  'game/title.ts': 'hud/title, hud/new-save, clips/title; start and continue with pointer, touch and keyboard',
  'render/grass.ts': 'golden/05-meadow-asleep, golden/06-meadow-awake, features/wet-spirit; compare coverage at near and far distance',
  'render/sky.ts': 'golden/03-first-light, golden/10-high-beacon, golden/11-leap-dusk, clips/day-in-ten-seconds; compare distances and sunset',
  'world/cave-stone.ts': 'golden/14-market through golden/18-root-halls; inspect floor courses, cliff adjacency and lanterns below ground',
  'world/flora.ts': 'golden/07-canopy, golden/15-glowworms, zone/hollow-shrine; check near-plant occlusion and far silhouettes',
  'world/hollow.ts': 'zone/hollow-, hud/talk, hud/shop-kiln; walk the gate, pond, inn, shrine and stable',
  'world/terrainMesh.ts': 'golden/05-meadow-asleep, golden/06-meadow-awake, golden/10-high-beacon; inspect slopes, land bands and route continuity',
};

export function productionModules(root) {
  const files = readdirSync(join(root, 'src'), { recursive: true, withFileTypes: true });
  return files.filter(entry => entry.isFile() && /\.(ts|js|css|html)$/.test(entry.name))
    .map(entry => join(entry.parentPath, entry.name).slice(join(root, 'src').length + 1))
    .filter(path => !/\.test\.[jt]s$|(^|\/)test\//.test(path) && !fixtures.has(path)).sort()
    .map(path => {
      const area = Object.keys(areas).sort((a, b) => b.length - a.length)
        .find(key => path === key || path.startsWith(key + '/'));
      if (!area) throw Error('No owner or exercise for src/' + path);
      const [owner, areaExercise] = areas[area];
      return { path: 'src/' + path, owner, exercise: focused[path] ?? areaExercise };
    });
}
