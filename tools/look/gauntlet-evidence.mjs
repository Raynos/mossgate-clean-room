import { createHash, createHmac } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { resolve, sep } from 'node:path';

export const targetLockPath = 'docs/look/targets/approved/targets.lock.json';
export const cameraTargetPath = 'docs/look/gauntlet/camera-targets.json';
export const criteria = ['silhouette', 'value', 'materials', 'grounding', 'readability'];
export const targetAnchors = ['village-dawn', 'meadow-awake'];
const digest = /^[a-f0-9]{64}$/;
const gitCommit = /^[a-f0-9]{40}$/;

export function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

export function rankBySeed(items, seed, context) {
  return items.map((item, index) => ({
    item,
    rank: createHmac('sha256', seed).update(context + ':' + index).digest('hex'),
  })).sort((left, right) => left.rank.localeCompare(right.rank)).map(entry => entry.item);
}

export function drawHeldOutPoses(pool, seed, count) {
  const canonical = [...pool].sort((left, right) => left.id.localeCompare(right.id));
  const ranked = rankBySeed(canonical, seed, 'held-out-poses');
  if (!ranked.some(pose => pose.stratum !== undefined)) return ranked.slice(0, count);
  const strata = new Set(ranked.map(pose => pose.stratum));
  const perStratum = count / strata.size;
  if (!Number.isSafeInteger(perStratum) || perStratum < 1 ||
      [...strata].some(stratum => typeof stratum !== 'string' || !stratum)) {
    throw Error('A stratified pose draw needs equal coverage of every declared stratum.');
  }
  const counts = new Map();
  const selected = [];
  for (const pose of ranked) {
    const taken = counts.get(pose.stratum) ?? 0;
    if (taken === perStratum) continue;
    selected.push(pose);
    counts.set(pose.stratum, taken + 1);
  }
  if (selected.length !== count) throw Error('A stratified pose draw has insufficient eligible poses.');
  return selected;
}

export function verifySeedWitness(repo, commitment, freezes = []) {
  const witness = commitment?.witness;
  if (witness?.ref !== 'refs/mossgate/review-commitments' || !gitCommit.test(witness.commit)) return false;
  const run = args => execFileSync('git', args, { cwd: repo, encoding: 'utf8' });
  const ancestry = spawnSync('git', ['merge-base', '--is-ancestor', witness.commit, witness.ref], { cwd: repo });
  if (ancestry.status !== 0) return false;
  const original = JSON.parse(run(['show', witness.commit + ':commitment.json']));
  const time = Date.parse(run(['show', '-s', '--format=%cI', witness.commit]).trim());
  return original.sha256 === commitment.sha256 && original.createdAt === commitment.createdAt &&
    Number.isFinite(time) && freezes.every(freeze => time < Date.parse(freeze));
}

function evidencePath(root, path) {
  const base = realpathSync(root);
  const absolute = realpathSync(resolve(base, path));
  if (!absolute.startsWith(base + sep)) throw Error('Evidence escapes its root: ' + path);
  return absolute;
}

function checkedFile(root, reference) {
  if (!reference || !digest.test(reference.sha256)) throw Error('Missing evidence hash');
  const bytes = readFileSync(evidencePath(root, reference.path));
  if (sha256(bytes) !== reference.sha256) throw Error('Evidence hash mismatch: ' + reference.path);
  return bytes;
}

export function verifyTargets(root, mappings) {
  const lock = JSON.parse(readFileSync(evidencePath(root, targetLockPath), 'utf8'));
  if (lock.version !== 1 || !digest.test(lock.atlasArchiveSha256)) throw Error('Invalid target lock');
  const paths = new Set();
  const atlas = new Map();
  const anchors = new Set();
  for (const record of lock.files) {
    if (!record.path.startsWith('docs/look/targets/approved/') || paths.has(record.path)) {
      throw Error('Invalid or duplicate locked target path: ' + record.path);
    }
    paths.add(record.path);
    checkedFile(root, record);
    if (record.kind === 'atlas-cel' && !atlas.has(record.plate)) atlas.set(record.plate, record.path);
    else if (record.kind === 'supplied-anchor' && !anchors.has(record.plate)) anchors.add(record.plate);
    else throw Error('Invalid or duplicate locked target plate: ' + record.plate);
  }
  if (atlas.size !== 38 || anchors.size !== targetAnchors.length || targetAnchors.some(anchor => !anchors.has(anchor))) {
    throw Error('Target lock must cover all 38 Cel plates and both supplied anchors');
  }
  if (mappings.length !== atlas.size || new Set(mappings.map(mapping => mapping.plate)).size !== atlas.size) {
    throw Error('Mappings must cover every locked Cel plate once');
  }
  for (const mapping of mappings) {
    if (mapping.target !== atlas.get(mapping.plate)) throw Error('Mapping must use its locked target: ' + mapping.plate);
  }
  return lock;
}

export function verifyCameraTargets(root, lock) {
  const registry = JSON.parse(readEvidence(root, cameraTargetPath));
  const targets = new Set(lock.files.map(file => file.plate));
  const shots = readEvidence(root, 'tools/media/shots.js');
  const clips = readEvidence(root, 'tools/media/clips.js');
  const reachable = readEvidence(root, 'tools/media/reachable.js');
  const trailer = readEvidence(root, 'tools/media/trailer/shots.js');
  const cuts = JSON.parse(readEvidence(root, 'tools/media/trailer/cuts.json'));
  const stills = new Function(shots + '\nreturn MEDIA_SHOTS;')();
  const motion = new Function(shots + '\n' + clips + '\nreturn MEDIA_CLIPS;')();
  const poses = new Function(shots + '\n' + reachable + '\nreturn MEDIA_REACHABLE;')();
  const trailerIds = new Function('const window = { TRAILER: { shots: [] } };\n' + trailer +
    '\nreturn window.TRAILER.shots.map(({ name }) => "trailer/" + name);')();
  const expected = new Map([
    ...stills.map(({ id, views = ['d', 'l', 'p'] }) => [id, views]),
    ...motion.map(({ id, views = ['p'] }) => [id, views]),
    ...poses.map(({ id, views }) => [id, views]),
    ...trailerIds.map(id => [id, ['l', 'p']]),
  ]);
  if (Object.values(cuts.edits).some(edit => edit.shots.some(shot => shot.card))) expected.set('trailer/card', ['l', 'p']);
  const ids = new Set(registry.entries.map(row => row.camera));
  if (registry.version !== 1 || ids.size !== registry.entries.length || ids.size !== expected.size ||
      [...expected.keys()].some(id => !ids.has(id))) throw Error('Camera registry must cover all catalogue entries and registered reachable poses');
  const validTargets = list => list.length > 0 && new Set(list).size === list.length && list.every(id => targets.has(id));
  for (const row of registry.entries) {
    if (!registry.precedence[row.type] || !validTargets([row.primary, ...row.secondary]) ||
        JSON.stringify([...row.layouts].sort()) !== JSON.stringify([...expected.get(row.camera)].sort())) {
      throw Error('Invalid camera-to-target assignment: ' + row.camera);
    }
  }
  for (const variants of Object.values(registry.variants)) {
    if (!variants.clear || Object.values(variants).some(list => !validTargets(list))) {
      throw Error('Invalid spatial reference variant');
    }
  }
  return registry;
}

const reviewerNames = ['claude', 'codex'];
const verdicts = ['pass', 'borderline', 'fail'];

function readEvidence(root, name) {
  return readFileSync(evidencePath(root, name), 'utf8');
}

function reviewStreams(root, reviewer, seal) {
  const stdout = checkedFile(root, { path: reviewer + '.stdout', sha256: seal.logs[reviewer + '.stdout'] }).toString('utf8');
  const stderr = checkedFile(root, { path: reviewer + '.stderr', sha256: seal.logs[reviewer + '.stderr'] }).toString('utf8');
  return { stdout, stderr };
}

const claudeInit = event => event?.type === 'system' && event.subtype === 'init';
const codexSession = stderr => stderr.match(/^session id: (\S+)$/m)?.[1];

function failedReviewSession(reviewer, { stdout, stderr }) {
  if (reviewer === 'codex') return codexSession(stderr);
  for (const line of stdout.split('\n')) {
    try {
      const event = JSON.parse(line);
      if (claudeInit(event) && typeof event.session_id === 'string' && event.session_id) return event.session_id;
    } catch {
      // An interrupted stream may end with a partial event.
    }
  }
}

function reviewOutput(reviewer, { stdout, stderr }) {
  if (reviewer === 'claude') {
    const events = stdout.trim().split('\n').map(line => JSON.parse(line));
    const start = events.find(claudeInit);
    const end = events.find(event => event.type === 'result' && event.subtype === 'success' && !event.is_error);
    const model = 'claude-opus-5-5';
    if (start?.model !== model || !start.session_id || start.tools?.length !== 0 || start.mcp_servers?.length !== 0 ||
        end?.session_id !== start.session_id || end.model_usage_since_last_result?.[model]?.canonicalModel !== model) {
      throw Error('Claude transport does not prove an isolated Opus 5.5 session');
    }
    return { session: start.session_id, model, answer: end.result };
  }
  const session = codexSession(stderr);
  const model = stderr.match(/^model: (\S+)$/m)?.[1];
  if (!session || model !== 'gpt-6.2-astra' || !/^sandbox: read-only$/m.test(stderr) || !/^approval: never$/m.test(stderr)) {
    throw Error('Codex transport does not prove an isolated GPT-6.2 Astra session');
  }
  return { session, model, answer: stdout };
}

function initialReview(root, reviewer, seal, panels) {
  const streams = reviewStreams(root, reviewer, seal);
  const exit = seal.exits?.[reviewer];
  if (seal.exits !== undefined && (!exit ||
      (exit.code !== null && (!Number.isSafeInteger(exit.code) || exit.code < 0)) ||
      (exit.signal !== null && (typeof exit.signal !== 'string' || !exit.signal)) ||
      (exit.error !== undefined && (typeof exit.error !== 'string' || !exit.error)))) {
    throw Error('Invalid reviewer exit: ' + reviewer);
  }
  if (exit && (exit.code !== 0 || exit.signal !== null || exit.error)) {
    const reason = exit.error ?? exit.signal ?? (exit.code === null ? 'no exit status' : 'exit code ' + exit.code);
    const transportError = 'Reviewer did not complete: ' + reason;
    return { session: failedReviewSession(reviewer, streams), exit, real: [], calibrated: false, transportError };
  }
  const { session, model, answer } = reviewOutput(reviewer, streams);
  return { session, model, ...(exit ? { exit } : {}), ...scoreAnswer(panels, answer) };
}

function parseAnswers(text) {
  return JSON.parse(text.trim().replace(/^\x60{3}(?:json)?\s*/i, '').replace(/\s*\x60{3}$/, ''));
}

function scoreAnswer(panels, answer) {
  try {
    return scorePacket(panels, parseAnswers(answer));
  } catch (error) {
    return { real: [], calibrated: false, error: error.message };
  }
}

function scorePacket(panels, answer) {
  const groups = new Map();
  for (const panel of panels) {
    if (!groups.has(panel.group)) groups.set(panel.group, []);
    groups.get(panel.group).push(panel);
  }
  const results = [];
  if (!Array.isArray(answer.groups) || answer.groups.length !== groups.size ||
      new Set(answer.groups.map(row => row.group)).size !== groups.size) throw Error('Incomplete group verdicts');
  for (const row of answer.groups) {
    const panels = groups.get(row.group);
    if (!panels || panels.length !== 3 || new Set(panels.map(panel => panel.role)).size !== 3 ||
        panels.some(panel => panel.kind !== panels[0].kind || panel.scene !== panels[0].scene)) throw Error('Invalid panel group');
    const [, prior, candidate] = ['target', 'prior', 'candidate'].map(role => panels.find(panel => panel.role === role));
    if (!prior || !candidate) throw Error('Missing comparison panel');
    const votes = Object.fromEntries(['overall', ...criteria].map(criterion => {
      const vote = row[criterion];
      if (vote === 'tie') return [criterion, 'tie'];
      if (vote === prior.id) return [criterion, 'prior'];
      if (vote === candidate.id) return [criterion, 'candidate'];
      throw Error('Invalid criterion vote: ' + criterion);
    }));
    if (!verdicts.includes(row.parity?.[prior.id]) || !verdicts.includes(row.parity?.[candidate.id]) ||
        !Array.isArray(row.blockers?.[prior.id]) || !Array.isArray(row.blockers?.[candidate.id]) ||
        typeof row.evidence !== 'string' || !row.evidence.trim()) throw Error('Missing parity or explanation');
    const parity = { prior: row.parity[prior.id], candidate: row.parity[candidate.id] };
    const blockers = { prior: row.blockers[prior.id], candidate: row.blockers[candidate.id] };
    let feature;
    if (prior.closureQuestion) {
      const visible = ['yes', 'no', 'unreadable'];
      if (!visible.includes(row.visibleFeature?.[prior.id]) || !visible.includes(row.visibleFeature?.[candidate.id])) {
        throw Error('Missing independent visible-feature answers');
      }
      feature = { prior: row.visibleFeature[prior.id], candidate: row.visibleFeature[candidate.id] };
    }
    if (row.unreadableTiles !== undefined && (!Array.isArray(row.unreadableTiles) ||
        row.unreadableTiles.some(tile => !Number.isSafeInteger(tile) || tile < 1) ||
        new Set(row.unreadableTiles).size !== row.unreadableTiles.length)) {
      throw Error('Invalid unreadable tile indices');
    }
    const tileCoverage = row.inspectedTiles === undefined && row.flaggedTiles === undefined && row.unreadableTiles === undefined ? {} : {
      inspectedTiles: row.inspectedTiles, flaggedTiles: row.flaggedTiles, unreadableTiles: row.unreadableTiles, evidence: row.evidence.trim(),
    };
    results.push({ scene: prior.scene, kind: prior.kind, votes, parity, blockers, ...(feature ? { feature } : {}), ...tileCoverage });
  }
  const real = results.filter(row => row.kind === 'real');
  const controls = Object.fromEntries(results.filter(row => row.kind !== 'real').map(row => [row.kind, row]));
  const tie = controls['tie-control'];
  const parity = controls['parity-control'];
  const duplicate = controls.duplicate;
  const original = real.find(row => row.scene === duplicate?.scene);
  const calibration = {
    tie: tie && Object.values(tie.votes).every(vote => vote === 'tie') && tie.parity.prior === tie.parity.candidate,
    parity: parity && parity.votes.overall === 'candidate' && parity.parity.prior !== 'pass' && parity.parity.candidate === 'pass',
    duplicate: duplicate && original && JSON.stringify(duplicate.votes) === JSON.stringify(original.votes) &&
      JSON.stringify(duplicate.parity) === JSON.stringify(original.parity) &&
      JSON.stringify(duplicate.feature) === JSON.stringify(original.feature),
  };
  return { real, calibration, calibrated: Object.values(calibration).every(value => value === true) };
}

function closePose(prior, candidate) {
  const distance = Math.hypot(...prior.position.map((value, index) => value - candidate.position[index]));
  const dot = prior.orientation.reduce((sum, value, index) => sum + value * candidate.orientation[index], 0);
  return distance <= 0.25 && Math.acos(Math.min(1, Math.abs(dot))) * 360 / Math.PI <= 1 &&
    Math.abs(prior.fov - candidate.fov) <= 0.1;
}

function captureComparison(capture, builds) {
  if (!capture || !builds.prior || !builds.candidate) return false;
  if (['prior', 'candidate'].some(role => !capture[role]?.raw || sha256(capture[role].raw) !== capture[role].sha256)) {
    throw Error('Original capture receipt hash mismatch');
  }
  const prior = JSON.parse(capture.prior.raw);
  const candidate = JSON.parse(capture.candidate.raw);
  if (!prior || !candidate || prior.hud !== false || candidate.hud !== false ||
      prior.bundle !== builds.prior.revision.bundle || candidate.bundle !== builds.candidate.revision.bundle) return false;
  const settings = ['id', 'view', 'width', 'height', 'tier', 'scale', 'hour', 'overcast', 'underground', 'story'];
  return settings.every(name => prior[name] !== undefined && JSON.stringify(prior[name]) === JSON.stringify(candidate[name])) &&
    closePose(prior, candidate);
}

export function verifyBlindReceipt(root, receipt, { candidateRevision, targetHashes, expectedTargets, reviewablePoses, heldOutPool, witnessRoot } = {}) {
  const packetBytes = readEvidence(root, receipt.packet);
  const keyBytes = readEvidence(root, receipt.key);
  const seal = JSON.parse(readEvidence(root, receipt.seal));
  const packet = JSON.parse(packetBytes);
  const key = JSON.parse(keyBytes);
  if (receipt.version !== 2 || sha256(receipt.seed) !== packet.seedCommitment.sha256 ||
      sha256(packetBytes) !== seal.packetSha256 || sha256(keyBytes) !== packet.keyCommitment ||
      seal.keyCommitment !== packet.keyCommitment ||
      !(Date.parse(seal.sealedAt) <= Date.parse(receipt.revealedAt))) throw Error('Invalid blind packet commitment chain');
  if (packet.reviewExitsRequired && seal.exits === undefined) throw Error('Missing reviewer exits');
  const scenes = packet.scenePlan.filter(scene => scene.kind === 'real');
  if (scenes.length < 1 || scenes.length > 4 || packet.scenePlan.length !== scenes.length + 3) {
    throw Error('Packet must have one to four real groups and three calibration groups');
  }
  const contents = panels => panels.map(({ scene, kind, role, sha256, sourceSha256 }) =>
    JSON.stringify([scene, kind, role, sha256, sourceSha256])).sort();
  if (JSON.stringify(contents(key.claude)) !== JSON.stringify(contents(key.codex))) {
    throw Error('Reviewers received different image content');
  }
  const judges = Object.fromEntries(reviewerNames.map(reviewer => {
    const panels = key[reviewer];
    const submitted = panels.map(({ id, sha256 }) => ({ id, sha256 }));
    if (JSON.stringify(submitted) !== JSON.stringify(packet.panels[reviewer])) throw Error('Panel list differs from packet commitment');
    const planned = rankBySeed(packet.scenePlan, receipt.seed, reviewer).flatMap(({ name, kind }, index) => {
      const context = reviewer + ':panels:' + index;
      const order = packet.protocol === 'target-first-ab' ?
        ['target', ...rankBySeed(['prior', 'candidate'], receipt.seed, context)] :
        rankBySeed(['target', 'prior', 'candidate'], receipt.seed, context);
      return order.map(role => [name, kind, index + 1, role]);
    });
    if (JSON.stringify(planned) !== JSON.stringify(panels.map(({ scene, kind, group, role }) => [scene, kind, group, role]))) {
      throw Error('Panel order does not match committed seed');
    }
    const expectedDuplicate = rankBySeed(packet.scenePlan.filter(scene => scene.kind === 'real'), receipt.seed, 'duplicate')[0].name;
    const control = (kind, role) => panels.find(panel => panel.kind === kind && panel.role === role);
    if (control('tie-control', 'prior')?.sha256 !== control('tie-control', 'candidate')?.sha256 ||
        control('parity-control', 'target')?.sha256 !== control('parity-control', 'candidate')?.sha256 ||
        control('parity-control', 'target')?.sha256 === control('parity-control', 'prior')?.sha256 ||
        ['target', 'prior', 'candidate'].some(role => {
          const duplicate = control('duplicate', role);
          const real = panels.find(panel => panel.kind === 'real' && panel.scene === expectedDuplicate && panel.role === role);
          return !duplicate || duplicate.scene !== expectedDuplicate || duplicate.sha256 !== real?.sha256;
        })) throw Error('Invalid calibration images');
    return [reviewer, initialReview(root, reviewer, seal, panels)];
  }));
  for (const reviewer of reviewerNames) {
    const path = receipt[reviewer + 'Replacement'];
    if (!path) continue;
    const replacement = verifyReplacement(root, evidencePath(root, path), reviewer, judges[reviewer]);
    judges[reviewer] = { ...replacement, initial: judges[reviewer] };
  }
  const builds = packet.builds;
  const clean = Object.values(builds).length === 2 && Object.values(builds).every(({ revision, status }) =>
    revision.identity === 'clean commit archive' && status.trim() === '' && revision.captureExit === 0 &&
    gitCommit.test(revision.head) &&
    digest.test(revision.bundleSha256) && digest.test(revision.sourceSha256) && digest.test(revision.toolingSha256) &&
    Date.parse(packet.seedCommitment.createdAt) < Date.parse(revision.startedAt) &&
    Date.parse(revision.finishedAt) <= Date.parse(seal.sealedAt));
  const buildEligible = Boolean(clean &&
    builds.prior.revision.bundleSha256 !== builds.candidate.revision.bundleSha256 &&
    builds.prior.revision.toolingSha256 === builds.candidate.revision.toolingSha256 &&
    builds.candidate.revision.bundleSha256 === candidateRevision?.bundleSha256 &&
    builds.candidate.revision.head === candidateRevision?.head);
  const witnessed = Boolean(witnessRoot && verifySeedWitness(witnessRoot, packet.seedCommitment,
    Object.values(builds).map(({ revision }) => revision.startedAt)));
  const eligible = buildEligible && witnessed && Object.values(judges).every(judge => judge.calibrated);
  const comparisons = Object.fromEntries(packet.scenePlan.filter(scene => scene.kind === 'real').map(({ name }) => {
    const capture = packet.captures[name];
    const files = key.claude.filter(panel => panel.kind === 'real' && panel.scene === name);
    const target = files.find(panel => panel.role === 'target');
    const matched = captureComparison(capture, builds);
    const candidate = capture?.candidate?.raw ? JSON.parse(capture.candidate.raw) : null;
    const stem = candidate?.id + '@' + candidate?.view;
    const lock = expectedTargets ? expectedTargets.get(stem) === target?.sourceSha256 && Boolean(target?.sourceSha256) :
      targetHashes?.has(target?.sourceSha256) === true;
    const reachable = reviewablePoses?.has(stem) === true;
    return [name, { matched, lockedTarget: lock, reachable }];
  }));
  const plates = judges.claude.real.map(claude => {
    const codex = judges.codex.real.find(row => row.scene === claude.scene);
    const comparison = comparisons[claude.scene];
    const pass = eligible && comparison?.matched && comparison.lockedTarget && comparison.reachable && codex && [claude, codex].every(row =>
      row.parity.candidate === 'pass' && !row.blockers.candidate.length &&
      criteria.every(criterion => row.votes[criterion] !== 'prior'));
    return { scene: claude.scene, pass: pass === true };
  });
  const heldOut = packet.heldOutDraw;
  let heldOutScenes = [];
  if (heldOut && heldOutPool && heldOut.poolSha256 === sha256(heldOutPool) &&
      heldOut.seedCommitment === packet.seedCommitment.sha256 && heldOut.poses.length) {
    const expected = drawHeldOutPoses(JSON.parse(heldOutPool), receipt.seed, heldOut.poses.length);
    if (JSON.stringify(heldOut.poses) !== JSON.stringify(expected)) throw Error('Held-out poses differ from the committed draw');
    heldOutScenes = heldOut.poses.map(({ id }) => id);
  }
  const heldOutVotes = heldOutScenes.flatMap(scene => Object.values(judges).map(judge =>
    judge.real.find(row => row.scene === scene)?.votes));
  const nonLosses = heldOutScenes.filter(scene => Object.values(judges).every(judge =>
    Object.values(judge.real.find(row => row.scene === scene)?.votes ?? { overall: 'prior' }).every(vote => vote !== 'prior')));
  const heldOutNonLossShare = heldOutScenes.length ? nonLosses.length / heldOutScenes.length : 0;
  const silhouetteAndValueNonLoss = heldOutVotes.every(votes => votes && votes.silhouette !== 'prior' && votes.value !== 'prior');
  const qualifiedComparisons = Object.values(comparisons).every(row => row.matched && row.lockedTarget && row.reachable);
  return { eligible: eligible && qualifiedComparisons, buildEligible, witnessed, comparisons, judges, plates, heldOutNonLossShare,
    heldOutPass: eligible && qualifiedComparisons && heldOutNonLossShare >= 0.9 && silhouetteAndValueNonLoss };
}

export function verifyLedger(root, auditRuns = new Map()) {
  const rows = readEvidence(root, 'docs/look/ledger.jsonl').trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
  let last = 0;
  for (const row of rows) {
    if (!Number.isSafeInteger(row.iteration) || row.iteration <= last ||
        !['diagnostic', 'rejected', 'accepted'].includes(row.outcome) ||
        !digest.test(row.predecessorBundle) || !digest.test(row.candidateBundle) ||
        !digest.test(row.packetSha256) || !row.diffStat?.trim() ||
        !row.defects?.length || new Set(row.defects).size !== row.defects.length ||
        row.defects.some(id => typeof id !== 'string' || !id.trim())) throw Error('Invalid ledger row: ' + row.iteration);
    last = row.iteration;
    for (const reviewer of reviewerNames) checkedFile(root, row.rawVerdicts?.[reviewer]);
    for (const rawVerdict of Object.values(row.replacementRawVerdicts ?? {})) checkedFile(root, rawVerdict);
    if (row.outcome === 'accepted') {
      const audit = auditRuns.get(row.iteration);
      if (!audit?.blind.eligible || !audit.blind.heldOutPass || !audit.survey.noRegressions ||
          !audit.registeredDefects.some(defect => row.defects.includes(defect.id) &&
            audit.blind.plates.some(plate => plate.scene === defect.scene && plate.pass))) {
        throw Error('Accepted row has no eligible blind closure and clean surveyed-cell comparison: ' + row.iteration);
      }
    }
  }
  return rows;
}

function verifyReplacement(roundRoot, replacementRoot, reviewer, previous) {
  const seal = JSON.parse(readEvidence(replacementRoot, 'raw-seal.json'));
  const original = JSON.parse(readEvidence(roundRoot, 'raw-seal.json'));
  if (seal.originalPacketSha256 !== original.packetSha256 ||
      !(Date.parse(original.sealedAt) < Date.parse(seal.sealedAt))) throw Error('Replacement is not linked to the original packet');
  const panels = JSON.parse(readEvidence(roundRoot, 'key.json'))[reviewer];
  const order = JSON.parse(checkedFile(replacementRoot, seal.order));
  const prompt = checkedFile(replacementRoot, seal.prompt).toString();
  if (seal.protocol === 'original-prompt-order') {
    const packet = JSON.parse(readEvidence(roundRoot, 'packet.json'));
    const originalOrder = panels.map(({ id, sha256: imageSha256 }) => ({ id, imageSha256 }));
    if (seal.exit?.code !== 0 || prompt !== packet.prompts[reviewer] + '\n' ||
        JSON.stringify(order) !== JSON.stringify(originalOrder)) {
      throw Error('Replacement changed the committed prompt or order, or did not return a verdict');
    }
  }
  if (order.length !== panels.length || new Set(order.map(panel => panel.id)).size !== panels.length ||
      order.some(({ id, imageSha256 }) => panels.find(panel => panel.id === id)?.sha256 !== imageSha256)) {
    throw Error('Replacement changed the blinded image inputs');
  }
  for (let index = 0; index < order.length; index += 3) {
    const [first, second, third] = order.slice(index, index + 3).map(({ id }) => panels.find(panel => panel.id === id));
    if (first.role !== 'target' || second.role === 'target' || third.role === 'target' ||
        first.group !== second.group || first.group !== third.group) throw Error('Replacement needs target-first group attachments');
  }
  if (previous.calibrated) throw Error('A calibrated reviewer cannot be replaced');
  const replacement = reviewOutput(reviewer, reviewStreams(replacementRoot, reviewer, seal));
  if (replacement.session === previous.session) throw Error('Replacement is not a fresh session');
  return { session: replacement.session, model: replacement.model, ...scoreAnswer(panels, replacement.answer) };
}
