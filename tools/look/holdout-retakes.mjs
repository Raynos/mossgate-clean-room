import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [screenPath, drawPath, priorPath, candidatePath, output] = process.argv.slice(2);
if (![screenPath, drawPath, priorPath, candidatePath, output].every(Boolean)) {
  throw Error('Expected <geometry-screen JSON> <sealed draw JSON> <prior clean run> <candidate clean run> <new output directory>');
}

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const screen = read(screenPath);
const draw = read(drawPath);
const cleanRuns = { prior: resolve(priorPath), candidate: resolve(candidatePath) };
const revisions = Object.fromEntries(Object.entries(cleanRuns).map(([role, path]) => [role, read(join(path, 'revision.json'))]));
if (screen.poseSource !== revisions.prior.head || screen.predecessorBundleSha256 !== revisions.prior.bundleSha256 ||
    draw.seedCommitment !== screen.seedCommitment || draw.poolSha256 !== screen.poolSha256 ||
    hash(readFileSync(screen.poolFile)) !== screen.poolSha256) {
  throw Error('The draw, predecessor and locked terrain screen must agree.');
}
if (Object.values(revisions).some(revision => revision.identity !== 'clean commit archive' || revision.captureExit !== 0) ||
    revisions.prior.toolingSha256 !== revisions.candidate.toolingSha256) {
  throw Error('Retakes require two completed clean archive runs with identical capture tooling.');
}

const pool = new Set(read(screen.poolFile).map(({ id }) => id));
const selected = draw.poses.map(({ id }) => id);
if (selected.length < 12 || selected.some(id => !pool.has(id)) || new Set(selected).size !== selected.length) {
  throw Error('A draw needs at least twelve distinct registered camera transforms.');
}

const entries = [];
const modes = Object.entries(screen.sourceDirectories).map(([mode, priorIndex]) => {
  const bytes = readFileSync(join(priorIndex, 'index.json'));
  const priorSha256 = hash(bytes);
  if (screen.sourceIndexes[mode] !== priorSha256) throw Error('A screened camera index has changed.');
  const index = JSON.parse(bytes);
  if (!index.dryGroundScreen) throw Error('A novel camera index must require clearance in both builds.');
  const cells = index.records.map(({ id, layer, x, z }) => {
    const key = mode + '/' + id;
    if (selected.includes(key + '@0')) entries.push({ id: key, mode, origin: id, layer, x, z });
    return { id, layer };
  });
  return { mode, priorIndex, viewport: index.environment.viewport, hour: index.hour, priorSha256, cells };
});
if (entries.length !== selected.length) throw Error('A selected transform is missing from the camera indices.');

const reportPath = resolve(output + '-report');
mkdirSync(reportPath);
const holdout = { geometryScreenSha256: hash(readFileSync(screenPath)), drawSha256: hash(readFileSync(drawPath)) };
const storyBoot = screen.captureStory ? {
  captureStory: screen.captureStory,
  adapterSha256: hash(readFileSync(new URL('../media/adapter.js', import.meta.url))),
} : undefined;
const wetBoot = screen.wetFixture ? {
  scene: screen.wetFixture,
  driverSha256: hash(readFileSync(new URL('./shrine-wet-fixture.mjs', import.meta.url))),
} : undefined;
if (wetBoot && (!storyBoot || wetBoot.driverSha256 !== screen.fixtureDriverSha256 || wetBoot.scene.overcast !== screen.overcast)) {
  throw Error('The shrine rain fixture does not match the sealed geometry screen');
}
writeFileSync(join(reportPath, 'zone-report.json'), JSON.stringify({ cleanRuns, revisions, modes, holdout, storyBoot, wetBoot }, null, 2) + '\n');
writeFileSync(join(reportPath, 'queue.json'), JSON.stringify({ entries }, null, 2) + '\n');
const cli = join(dirname(fileURLToPath(import.meta.url)), 'zone-retake.mjs');
const result = spawnSync(process.execPath, [cli, reportPath, resolve(output), ...selected], { stdio: 'inherit' });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
