// Verify that both complete zone surveys used exactly the same camera transforms.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { execFileSync } from 'node:child_process';

const [before, after, number, priorDirectory, candidateDirectory] = process.argv.slice(2);
if (!before || !after || !/^\d+$/.test(number ?? '')) {
  throw Error('Usage: node tools/look/zone-match.mjs <prior commit> <candidate commit> <round> [prior directory] [candidate directory]');
}
const commit = ref => execFileSync('git', ['rev-parse', '--verify', ref + '^{commit}'], { encoding: 'utf8' }).trim();
const predecessor = commit(before), candidate = commit(after);
const sourceDirectories = [priorDirectory ?? '../mossgate-remaster-artifacts/zone-' + predecessor.slice(0, 7),
  candidateDirectory ?? '../mossgate-remaster-artifacts/zone-' + candidate.slice(0, 7)];
const round = number.padStart(2, '0');
const coverage = [];
let bundle, bundleSha256;
for (const [mode, origins, frames] of [['overview', 528, 5], ['dense-desktop', 400, 72], ['dense-portrait', 400, 72]]) {
  const files = sourceDirectories.map(dir => readFileSync(join(dir, mode, 'index.json')));
  const hashes = files.map(file => createHash('sha256').update(file).digest('hex'));
  const [prior, next] = files.map(file => JSON.parse(file));
  const existing = new Map(prior.records.map(row => [row.id, row.poses]));
  assert.equal(existing.size, origins);
  for (const index of [prior, next]) {
    assert.equal(index.complete, true);
    assert.equal(index.mode, mode);
    assert.equal(index.records.length, origins);
    assert.equal(new Set(index.records.map(row => row.id)).size, origins);
  }
  assert.equal(prior.hour, next.hour);
  assert.deepEqual(prior.environment.viewport, next.environment.viewport);
  assert.equal(prior.environment.quality, next.environment.quality);
  assert.deepEqual(prior.environment.startup, next.environment.startup);
  assert.equal(next.poseLockSha256, hashes[0]);
  bundle ??= basename(next.environment.bundle);
  bundleSha256 ??= next.environment.bundleSha256;
  assert.equal(basename(next.environment.bundle), bundle);
  assert.equal(next.environment.bundleSha256, bundleSha256);
  for (const row of next.records) {
    assert.equal(row.poses.length, frames);
    assert.deepEqual(row.poses, existing.get(row.id), mode + '/' + row.id);
  }
  coverage.push({ mode, origins, matchedPoses: origins * frames,
    predecessorIndexSHA256: hashes[0], candidateIndexSHA256: hashes[1] });
}
const matchedSpatialViews = coverage.reduce((n, mode) => n + mode.matchedPoses, 0);
const output = 'docs/look/gauntlet/reviews/round-' + round + '-spatial-coverage.json';
const record = { candidate, predecessor, bundle, bundleSha256, sourceDirectories,
  checks: 'Full index, unique origins, capture time, viewport, quality, bundle and predecessor lock verified. Every recorded camera transform matches its predecessor exactly.',
  matchedSpatialViews, coverage, artVerdict: 'Open. See round-' + round + '.md for calibrated judgments.' };
writeFileSync(output, JSON.stringify(record, null, 2) + '\n');
console.log(matchedSpatialViews + ' camera views verified in ' + output);
