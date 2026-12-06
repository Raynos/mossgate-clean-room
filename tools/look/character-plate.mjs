import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [captureDirectory, output] = process.argv.slice(2);
if (!captureDirectory || !output || !output.endsWith('.jpg')) {
  throw Error('Usage: node tools/look/character-plate.mjs <capture directory> <output.jpg>');
}

const plate = join(resolve(captureDirectory), 'cast', 'character-sheet-plate');
const source = existsSync(plate + '.json') ? plate : plate + '-d';
const receipt = JSON.parse(readFileSync(source + '.json', 'utf8'));
assert.equal(receipt.id, 'cast/character-sheet-plate');
assert.equal(receipt.view, 'd');
assert.equal(receipt.hud, false);
assert.equal(receipt.cameraClass, 'lens');
assert.deepEqual([receipt.width, receipt.height], [1440, 900]);
assert.equal(receipt.story.chapter, 'main_first_light');
assert.equal(receipt.story.level, 1);
assert.deepEqual(receipt.story.fires, []);
assert.match(receipt.bundle, /^index-[-\w]+\.js$/);

// Blend the printed scene into white around a rounded rectangle. The interior
// keeps the colour of the rendered player and the sleeping village.
const paperEdge = [
  'horizontal=min(i,w-1-i)/(w-1)',
  'vertical=min(j,h-1-j)/(h-1)',
  'cornerx=max(0,0.115-horizontal)',
  'cornery=max(0,0.115-vertical)',
  'edge=min(min(horizontal,vertical),0.115-sqrt(cornerx*cornerx+cornery*cornery))',
  'blend=clamp((edge-0.012)/0.081)',
  '1-(1-u)*blend*blend*(3-2*blend)',
].join(';');

execFileSync(process.env.MAGICK || 'magick', [source + '.jpg', '-colorspace', 'sRGB',
  '-gravity', 'center', '-crop', '1350x900+0+0', '+repage', '-resize', '780x520',
  '-fx', paperEdge, '-strip', '-sampling-factor', '4:4:4', '-quality', '94', resolve(output)]);
console.log('Printed the Character plate from ' + receipt.bundle);
