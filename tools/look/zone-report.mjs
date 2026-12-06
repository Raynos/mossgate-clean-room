#!/usr/bin/env node
// Join spatial survey captures and write evidence queues. Independent review is
// imported separately. A matching pose or byte-identical sheet is not approval.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { verifyBlindReceipt, verifyCameraTargets, verifyTargets } from './gauntlet-evidence.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const bytes = path => readFileSync(path);
const hash = value => createHash('sha256').update(value).digest('hex');
const save = (path, data) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
const modes = ['dense-desktop', 'dense-portrait', 'overview', 'boundary-desktop', 'boundary-portrait'];
const EPSILON = { positionMetres: 0.01, rotationDegrees: 0.05, fovDegrees: 0.005 };
const escape = value => String(value).replace(/[&<>"']/g, item =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[item]);

function poseDelta(left, right) {
  const position = Math.hypot(...left.position.map((axis, i) => axis - right.position[i]));
  const dot = left.quaternion.reduce((sum, component, i) => sum + component * right.quaternion[i], 0);
  const length = Math.hypot(...left.quaternion) * Math.hypot(...right.quaternion);
  const rotation = 2 * Math.acos(Math.min(1, Math.abs(dot / length))) * 180 / Math.PI;
  return { position, rotation, fov: Math.abs(left.fov - right.fov) };
}
const samePose = delta => delta.position <= EPSILON.positionMetres &&
  delta.rotation <= EPSILON.rotationDegrees && delta.fov <= EPSILON.fovDegrees;

function survey(path, revision, mode) {
  const index = read(join(path, 'index.json'));
  if (index.mode !== mode || !index.complete || index.shards !== 1 ||
      index.records.length !== index.expected || index.environment.bundleSha256 !== revision.bundleSha256 ||
      index.environment.bundle.split('/').pop() !== revision.bundle) throw Error('Incomplete or mismatched survey: ' + path);
  const records = new Map(index.records.map(record => [record.id, record]));
  if (records.size !== index.records.length || [...records.values()].some(({ poses }) => poses.length !== index.framesPerOrigin)) {
    throw Error('Duplicate sites or incorrect pose count: ' + path);
  }
  return { path, index, records, indexSha256: hash(bytes(join(path, 'index.json'))),
    latticeSha256: hash(bytes(join(path, 'lattice.json'))) };
}

function gameRun(path) {
  const revision = read(join(path, 'revision.json'));
  const status = readFileSync(join(path, 'source-status.txt'), 'utf8');
  if (revision.identity !== 'clean commit archive' || status.trim() || revision.captureExit !== 0 ||
    hash(bytes(join(path, revision.source, 'dist', 'assets', revision.bundle))) !== revision.bundleSha256) {
    throw Error('Spatial comparison requires a completed clean production build: ' + path);
  }
  return revision;
}

const contact = (survey, id) => {
  const path = join(survey.path, id + '.webp');
  if (!existsSync(path)) return null;
  return { path, sha256: hash(bytes(path)) };
};

function compare(prior, candidate) {
  const a = prior.index, b = candidate.index;
  const settingsMatch = a.iteration === b.iteration && a.hour === b.hour &&
    a.framesPerOrigin === b.framesPerOrigin &&
    JSON.stringify(a.environment.viewport) === JSON.stringify(b.environment.viewport) &&
    a.environment.quality === b.environment.quality;
  const count = b.framesPerOrigin;
  const cells = [...new Set([...prior.records.keys(), ...candidate.records.keys()])].sort().map(id => {
    const before = prior.records.get(id), after = candidate.records.get(id);
    const first = before ? contact(prior, id) : null;
    const last = after ? contact(candidate, id) : null;
    const identicalSheet = Boolean(first && last && first.sha256 === last.sha256);
    const poseRows = Array.from({ length: count }, (_, frame) => {
      const left = before?.poses[frame], right = after?.poses[frame];
      const delta = left && right ? poseDelta(left, right) : null;
      const shape = left?.mode === right?.mode;
      const state = !first || !last || !left || !right ? 'missing capture' :
        !settingsMatch ? 'different survey settings' :
          !shape || !samePose(delta) ? 'needs exact retake' : 'matched capture';
      return { frame, state, delta };
    });
    const center = after ?? before;
    const inaccessible = before?.origin !== 'clearance-checked' || after?.origin !== 'clearance-checked';
    const mismatches = poseRows.filter(row => row.state !== 'matched capture');
    const affected = !identicalSheet || mismatches.length > 0;
    return { id, x: center.x, z: center.z, layer: center.layer, before: first, after: last, inaccessible,
      affected, identicalSheet, poseRows, retakes: mismatches.map(row => row.frame),
      priorOrigin: before?.origin, candidateOrigin: after?.origin };
  });
  const summary = {
    origins: cells.length,
    views: cells.reduce((sum, cell) => sum + cell.poseRows.length, 0),
    affectedOrigins: cells.filter(cell => cell.affected).length,
    exactViews: cells.reduce((sum, cell) => sum + cell.poseRows.filter(row => row.state === 'matched capture').length, 0),
    retakeViews: cells.reduce((sum, cell) => sum + cell.retakes.length, 0),
    inaccessibleOrigins: cells.filter(cell => cell.inaccessible).length,
    identicalSheets: cells.filter(cell => cell.identicalSheet).length,
  };
  return { mode: b.mode, settingsMatch, iteration: b.iteration, hour: b.hour, viewport: b.environment.viewport,
    priorIndex: prior.path, candidateIndex: candidate.path, priorSha256: prior.indexSha256, candidateSha256: candidate.indexSha256,
    priorLatticeSha256: prior.latticeSha256, candidateLatticeSha256: candidate.latticeSha256, summary, cells };
}

function makeReport(configPath, output) {
  const config = read(configPath);
  const revisions = Object.fromEntries(['prior', 'candidate'].map(role => [role, gameRun(config.game[role])]));
  if (revisions.prior.bundleSha256 === revisions.candidate.bundleSha256) throw Error('Survey comparison needs distinct game bundles');
  const surveyModes = modes.filter(mode => config.surveys[mode]).map(mode => {
    const paths = config.surveys[mode];
    return compare(survey(resolve(paths.prior), revisions.prior, mode), survey(resolve(paths.candidate), revisions.candidate, mode));
  });
  if (!surveyModes.length) throw Error('No spatial survey modes supplied');
  const queue = surveyModes.flatMap(mode => mode.cells.filter(cell => cell.affected).map(cell => {
    const matched = cell.poseRows.filter(row => row.state === 'matched capture');
    // One seeded matched view per changed cell and layout. The other poses remain
    // in the completeness manifest for expansion, native retake and review.
    const rank = index => hash(revisions.prior.bundleSha256 + ':' + mode.mode + ':' + cell.id + ':' + index);
    const chosen = [...matched].sort((a, b) => rank(a.frame).localeCompare(rank(b.frame)))[0]?.frame ?? null;
    return { id: mode.mode + '/' + cell.id, mode: mode.mode, origin: cell.id, x: cell.x, z: cell.z, layer: cell.layer,
      representative: chosen, matched: matched.map(row => row.frame), retakes: cell.retakes,
      handling: cell.inaccessible ? 'diagnostic origin' : chosen === null ? 'retake before review' : 'unreviewed' };
  }));
  mkdirSync(output, { recursive: false });
  const report = { version: 1, revisions, cleanRuns: config.game, epsilon: EPSILON, modes: surveyModes };
  save(join(output, 'zone-report.json'), report);
  save(join(output, 'queue.json'), { version: 1, scope: 'one matched representative per affected origin and mode', entries: queue });
  writeIndex(output, report);
  console.table(surveyModes.map(mode => ({ mode: mode.mode, ...mode.summary })));
  console.log(queue.length + ' affected origin/mode rows queued; no visual verdicts issued');
}

function writeIndex(output, report, verdict) {
  const reviewed = new Map(verdict?.coverage.filter(row => row.reviews.length).map(row => [row.id, row.reviews]) ?? []);
  const rows = report.modes.map(mode => {
    const entries = mode.cells.map(cell => {
      const id = mode.mode + '/' + cell.id;
      const compared = cell.poseRows.length - cell.retakes.length;
      const file = ({ path } = {}) => path ? '<a href="' + escape(pathToFileURL(path).href) + '">sheet</a>' : 'missing';
      const reviews = reviewed.get(id)?.map(row => row.status + ' (' + row.pose + ')').join(', ');
      return `<tr><th>${escape(cell.id)}</th><td>${compared}/${cell.poseRows.length}</td><td>${cell.retakes.length}</td>
        <td>${file(cell.before ?? {})} → ${file(cell.after ?? {})}</td><td>${escape(reviews ?? 'unreviewed')}</td></tr>`;
    }).join('');
    const { origins, exactViews, views, retakeViews } = mode.summary;
    return `<section><h2>${mode.mode}</h2><p>${origins} origins, ${exactViews}/${views} comparable poses, ${retakeViews} requiring exact retakes.</p>
      <details><summary>Origin coverage</summary><table><thead><tr><th>Origin</th><th>Matched</th><th>Retakes</th><th>Captures</th><th>Independent review</th></tr></thead>
      <tbody>${entries}</tbody></table></details></section>`;
  }).join('');
  writeFileSync(join(output, 'index.html'), `<!doctype html><html lang="en"><meta charset="utf-8">
<title>Mossgate spatial comparison</title><style>
body{background:#141a20;color:#eef3fb;font:16px system-ui;max-width:1200px;margin:2rem auto;padding:0 1rem}
a{color:#acd5ff}table{border-collapse:collapse;width:100%}td,th{padding:.55rem;border-bottom:1px solid #363d49;text-align:left}
</style><h1>Mossgate spatial comparison</h1>
<p>${escape(report.revisions.prior.head)} → ${escape(report.revisions.candidate.head)}</p>
<p><a href="zone-report.json">Raw pose comparison</a> · <a href="queue.json">Review queue</a>
${verdict ? ' · <a href="zone-verdict.json">Independent verdict coverage</a>' : ''}</p>
${verdict ? `<p>${verdict.inspectedOrigins}/${verdict.queuedOrigins} origins reviewed; ${verdict.regressions} flagged comparisons.</p>` : ''}
${rows}</html>`);
}

function audit(output, progress = false) {
  const report = read(join(output, 'zone-report.json'));
  const queue = read(join(output, 'queue.json'));
  const assignmentsPath = join(output, 'packets.json');
  const assignments = existsSync(assignmentsPath) ? read(assignmentsPath) : [];
  const receipts = join(output, 'packet-receipts');
  if (existsSync(receipts)) {
    for (const file of readdirSync(receipts).filter(name => name.endsWith('.json')).sort()) {
      assignments.push(read(join(receipts, file)));
    }
  }
  const lock = verifyTargets(root, read(join(root, 'docs/look/gauntlet/cel-mappings.json')));
  verifyCameraTargets(root, lock);
  const targetHashes = new Set(lock.files.map(file => file.sha256));
  const targetByPlate = new Map(lock.files.map(file => [file.plate, file.sha256]));
  const byOrigin = new Map(queue.entries.map(row => [row.id, row]));
  const registered = new Map(report.modes.flatMap(mode => mode.cells.map(cell => [mode.mode + '/' + cell.id, { mode, cell }])));
  const priorIndexes = new Map(report.modes.map(mode => {
    const data = bytes(join(mode.priorIndex, 'index.json'));
    if (hash(data) !== mode.priorSha256) throw Error('Predecessor survey index changed for ' + mode.mode);
    return [mode.mode, new Map(JSON.parse(data).records.map(record => [record.id, record]))];
  }));
  const verdicts = new Map();
  for (const assignment of assignments) {
    if (assignment.entries.some(row => !registered.has(row.id)) || !assignment.entries.length || assignment.entries.length > 4) {
      throw Error('Packet includes an unregistered row or exceeds four scenes');
    }
    const receipt = read(join(assignment.path, 'receipt.json'));
    const verdict = verifyBlindReceipt(assignment.path, receipt, {
      candidateRevision: report.revisions.candidate, targetHashes, witnessRoot: root,
    });
    const packet = read(join(assignment.path, receipt.packet));
    const key = read(join(assignment.path, receipt.key));
    for (const row of assignment.entries) {
      const [id, frame] = row.pose.split('@');
      let entry = byOrigin.get(row.id);
      if (!entry) {
        // A sheet can be byte-identical and still contain a visual flag worth a native review.
        const { mode, cell } = registered.get(row.id);
        entry = { id: row.id, mode: mode.mode, origin: cell.id, x: cell.x, z: cell.z, layer: cell.layer,
          matched: cell.poseRows.filter(pose => pose.state === 'matched capture').map(pose => pose.frame),
          retakes: cell.retakes, handling: 'native follow-up from whole-cell review' };
        byOrigin.set(row.id, entry);
      }
      if (id !== row.id || row.scene !== row.pose || ![...entry.matched, ...entry.retakes].includes(Number(frame))) {
        throw Error('Packet pose identity does not match the original queue: ' + row.pose);
      }
      const captures = packet.captures[row.scene];
      const panels = key.claude.filter(panel => panel.kind === 'real' && panel.scene === row.scene);
      const target = panels.find(panel => panel.role === 'target');
      const paired = ['prior', 'candidate'].map(role => {
        const shot = JSON.parse(captures?.[role]?.raw ?? 'null');
        const panel = panels.find(panel => panel.role === role);
        if (shot?.id !== 'spatial/' + row.pose || shot.cameraClass !== 'frozen spatial lens' ||
            shot.sourceRevision !== report.revisions[role].head || shot.inTerrain || shot.imageSha256 !== panel?.sourceSha256) {
          throw Error('A sealed image does not belong to its spatial pose: ' + row.pose);
        }
        return shot;
      });
      const exact = samePose(poseDelta({ ...paired[0], quaternion: paired[0].orientation },
        { ...paired[1], quaternion: paired[1].orientation }));
      const identicalImages = paired[0].imageSha256 === paired[1].imageSha256;
      const originalPose = priorIndexes.get(entry.mode).get(entry.origin)?.poses[Number(frame)];
      const originalHash = originalPose && hash(JSON.stringify(originalPose));
      const retainsPriorPose = paired.every(shot => shot.poseSource === report.revisions.prior.head && shot.poseSha256 === originalHash);
      const samples = Object.values(verdict.judges).map(judge => judge.real.find(sample => sample.scene === row.scene));
      const calibrated = verdict.buildEligible && verdict.witnessed && Object.values(verdict.judges).every(judge => judge.calibrated);
      const correctTarget = targetByPlate.get(row.targetPlate) === row.targetSha256 && target?.sourceSha256 === row.targetSha256;
      const matched = exact && correctTarget && verdict.comparisons[row.scene]?.matched && verdict.comparisons[row.scene]?.lockedTarget;
      if (verdicts.has(row.pose)) throw Error('Duplicate independent adjudication: ' + row.pose);
      const complete = calibrated && matched && samples.every(Boolean);
      const identicalDisagreement = complete && identicalImages &&
        samples.some(sample => Object.values(sample.votes).some(vote => vote !== 'tie'));
      const regressed = complete && samples.some(sample => Object.values(sample.votes).includes('prior') ||
        (!identicalImages && sample.blockers.candidate.some(blocker => !sample.blockers.prior.includes(blocker))));
      const blockersRemain = complete && samples.some(sample => sample.blockers.candidate.length);
      const status = !complete || identicalDisagreement ? 'unverified review' : regressed ? 'regression flagged' :
        blockersRemain ? 'shared blocker' : 'no loss in inspected view';
      verdicts.set(row.pose, { id: row.id, pose: row.pose, frame: Number(frame), packet: assignment.path, calibrated, matched, retainsPriorPose,
        identicalImages, observations: samples, status });
    }
  }
  const isReviewed = review => ['regression flagged', 'shared blocker', 'no loss in inspected view'].includes(review.status);
  const rows = [...byOrigin.values()].map(entry => {
    const reviews = [...verdicts.values()].filter(review => review.id === entry.id);
    const compared = new Set(reviews.filter(review => review.matched && review.retainsPriorPose).map(review => review.frame));
    return { ...entry, reviews, missingExactViews: entry.retakes.filter(frame => !compared.has(frame)).length };
  });
  const reviewed = rows.filter(row => row.reviews.some(isReviewed));
  const regressions = [...verdicts.values()].filter(review => review.status === 'regression flagged');
  const sharedBlockers = [...verdicts.values()].filter(review => review.status === 'shared blocker');
  const result = { inspectedOrigins: reviewed.length, inspectedViews: [...verdicts.values()].filter(isReviewed).length,
    queuedOrigins: rows.length, regressions: regressions.length, sharedBlockers: sharedBlockers.length,
    missingExactViews: rows.reduce((sum, row) => sum + row.missingExactViews, 0),
    complete: reviewed.length === rows.length && rows.every(row => !row.missingExactViews),
    coverage: rows };
  save(join(output, 'zone-verdict.json'), result);
  writeIndex(output, report, result);
  console.log(`${reviewed.length}/${rows.length} independently reviewed origin representatives; ${regressions.length} regression flags; ${sharedBlockers.length} shared blockers; ${result.missingExactViews} comparison views awaiting exact retakes`);
  if (!progress && (!result.complete || regressions.length || sharedBlockers.length)) process.exitCode = 1;
}

const [command, config, output] = process.argv.slice(2);
if (command === 'compare' && config && output) makeReport(resolve(config), resolve(output));
else if (command === 'audit' && config) audit(resolve(config), output === '--progress');
else throw Error('Usage: zone-report.mjs compare <inputs.json> <new output> | audit <output> [--progress]');
