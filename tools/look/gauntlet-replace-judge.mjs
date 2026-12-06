#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { sha256, verifyBlindReceipt } from './gauntlet-evidence.mjs';
import { renderReviewPanel, reviewInvocation } from './gauntlet-review-runtime.mjs';

const [directory, reviewer, preparedRoot] = process.argv.slice(2);
if (!directory || !['claude', 'codex'].includes(reviewer)) {
  throw Error('Usage: node tools/look/gauntlet-replace-judge.mjs <coordinator> <claude|codex> [prepared packet root]');
}
const root = resolve(directory);
const receiptPath = join(root, 'receipt.json');
const lockPath = join(root, '.replacement-lock');
const replacement = 'replacement-' + reviewer;
const destination = join(root, replacement);
const readJSON = async path => JSON.parse(await readFile(path, 'utf8'));
const json = value => JSON.stringify(value, null, 2) + '\n';

async function optionalRead(path) {
  try {
    return await readFile(path);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

async function preparePanels(workspace, panels) {
  const originals = resolve(preparedRoot ?? dirname(root), reviewer);
  for (const panel of panels) {
    if (!/^\d{2}\.jpg$/.test(panel.name) || panel.name !== panel.id + '.jpg') {
      throw Error('Unexpected prepared panel filename');
    }
    const local = join(workspace, panel.name);
    const prepared = await optionalRead(join(originals, panel.name));
    if (prepared && sha256(prepared) === panel.sha256) {
      await writeFile(local, prepared, { flag: 'wx', mode: 0o600 });
    } else {
      const input = await readFile(panel.input);
      if (sha256(input) !== panel.sourceSha256) throw Error('Original image changed: ' + panel.name);
      if (panel.dimensions !== 'native gameplay' && !/^\d+x\d+$/.test(panel.dimensions)) {
        throw Error('Missing original panel rendering dimensions: ' + panel.name);
      }
      // Render a verified private copy so the source cannot change between
      // hashing and conversion. The copy is removed before launching either judge.
      const extension = panel.input.match(/\.[a-z0-9]+$/i)?.[0] ?? '';
      const source = join(workspace, 'source-' + panel.id + extension);
      await writeFile(source, input, { flag: 'wx', mode: 0o600 });
      renderReviewPanel(source, local, panel.dimensions);
      await rm(source);
    }
    panel.bytes = await readFile(local);
    if (sha256(panel.bytes) !== panel.sha256) throw Error('Could not reproduce original blinded panel: ' + panel.name);
  }
}

function launch(workspace, prompt, panels) {
  const { args, stdin } = reviewInvocation(reviewer, prompt, panels);
  return new Promise((finish, reject) => {
    const child = spawn(reviewer, args, { cwd: workspace, stdio: ['pipe', 'pipe', 'pipe'] });
    const stdout = [], stderr = [];
    child.stdout.on('data', chunk => stdout.push(chunk));
    child.stderr.on('data', chunk => stderr.push(chunk));
    child.on('error', reject);
    child.stdin.on('error', error => { if (error.code !== 'EPIPE') reject(error); });
    child.on('close', (code, signal) => finish({ code, signal, stdout: Buffer.concat(stdout), stderr: Buffer.concat(stderr) }));
    child.stdin.end(stdin);
  });
}

await mkdir(lockPath, { mode: 0o700 });
let workspace;
try {
  const receipt = await readJSON(receiptPath);
  const previous = verifyBlindReceipt(root, receipt).judges[reviewer];
  if (previous.calibrated || previous.initial) throw Error('No permitted replacement remains for ' + reviewer);
  const [packet, key, original] = await Promise.all([receipt.packet, receipt.key, receipt.seal]
    .map(name => readJSON(join(root, name))));
  const prompt = packet.prompts[reviewer];
  const panels = key[reviewer];
  workspace = await mkdtemp(join(tmpdir(), 'image-replacement-'));
  await preparePanels(workspace, panels);
  await mkdir(destination, { mode: 0o700 });
  let attempt;
  try {
    attempt = await launch(workspace, prompt, panels);
  } catch (error) {
    attempt = { code: null, signal: null, stdout: Buffer.alloc(0), stderr: Buffer.from(String(error)) };
  }
  const files = {
    [reviewer + '.stdout']: attempt.stdout,
    [reviewer + '.stderr']: attempt.stderr,
    'prompt.txt': prompt + '\n',
    'order.json': json(panels.map(({ id, sha256: imageSha256 }) => ({ id, imageSha256 }))),
  };
  for (const [name, body] of Object.entries(files)) {
    await writeFile(join(destination, name), body, { flag: 'wx', mode: 0o600 });
  }
  const seal = {
    protocol: 'original-prompt-order',
    sealedAt: new Date().toISOString(),
    originalPacketSha256: original.packetSha256,
    exit: { code: attempt.code, signal: attempt.signal },
    logs: Object.fromEntries(Object.entries(files).slice(0, 2).map(([name, body]) => [name, sha256(body)])),
    prompt: { path: 'prompt.txt', sha256: sha256(files['prompt.txt']) },
    order: { path: 'order.json', sha256: sha256(files['order.json']) },
  };
  await writeFile(join(destination, 'raw-seal.json'), json(seal), { flag: 'wx', mode: 0o600 });
  if (attempt.code !== 0) throw Error('Replacement exited without a verdict. The attempt was sealed.');
  const updated = { ...receipt, [reviewer + 'Replacement']: replacement };
  const { calibrated, session, model } = verifyBlindReceipt(root, updated).judges[reviewer];
  const staging = join(lockPath, 'receipt.json');
  await writeFile(staging, json(updated), { flag: 'wx', mode: 0o600 });
  await rename(staging, receiptPath);
  console.log(JSON.stringify({ reviewer, calibrated, session, model }));
} finally {
  if (workspace) await rm(workspace, { recursive: true, force: true });
  await rm(lockPath, { recursive: true, force: true });
}
