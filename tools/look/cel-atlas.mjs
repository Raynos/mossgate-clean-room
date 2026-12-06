// Reproduce the 38 playable atlas plates at all three layouts.
// node tools/look/cel-atlas.mjs http://127.0.0.1:5211 /tmp/mossgate-cel 2
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [url, output, workers = '2'] = process.argv.slice(2);
if (!url || !output) throw new Error('Usage: cel-atlas.mjs <game URL> <capture directory> [workers]');
const root = fileURLToPath(new URL('../../', import.meta.url));
const shots = new Function(readFileSync(resolve(root, 'tools/media/shots.js'), 'utf8') + '\nreturn MEDIA_SHOTS')();
const villageLife = new Set(['light-a-brazier', 'flame-at-dusk', 'rain-at-the-shrine', 'wet-spirit',
  'day-dawn', 'day-noon', 'day-dusk', 'day-night']);
const ids = shots.map(({ id }) => id).filter(id => {
  const [group, name] = id.split('/');
  return group === 'golden' || (group === 'zone' && name.startsWith('hollow-')) ||
    (group === 'features' && villageLife.has(name)) || id === 'hud/talk' || id === 'cast/hero-lamplighter';
});
execFileSync(process.execPath, [resolve(root, 'tools/media/shoot.mjs'), '--url', url,
  '--out', resolve(output), '--workers', workers, '--receipts', '--view', 'p,l,d', ...ids],
  {stdio:'inherit', env:{...process.env, MEDIA_SESSION:process.env.MEDIA_SESSION || 'cel-atlas'}});
for (const id of ids) {
  for (const view of ['d','p','l']) {
    const record = JSON.parse(readFileSync(resolve(output, id + '-' + view + '.json'), 'utf8'));
    if (record.id !== id || record.view !== view || !record.calls) throw new Error('Missing frame receipt for ' + id + '-' + view);
  }
}
console.log('Verified ' + (ids.length * 3) + ' receipts for ' + ids.length + ' atlas cameras');
