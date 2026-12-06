import { execFile, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';

const runFile = promisify(execFile);

export async function receiveBlindPacket(root, input, env = process.env) {
  const { stdout } = await runFile(process.execPath, [join(root, 'tools/look/gauntlet-blind.mjs'), input],
    { cwd: root, maxBuffer: 4 * 1024 * 1024, env }).catch(error => {
    // The command prints its verified verdict after sealing, including on a
    // reviewer failure. An earlier crash prints at most the transport path.
    if (error.code !== 1 || error.stdout?.trim().split('\n', 2).length !== 2) throw error;
    return error;
  });
  const coordinator = join(stdout.trimStart().split('\n', 1)[0], 'coordinator');
  if (!existsSync(join(coordinator, 'receipt.json'))) throw Error('No sealed receipt');
  return coordinator;
}

export function renderReviewPanel(input, destination, dimensions) {
  const alignment = dimensions === 'native gameplay' ? [] :
    ['-resize', dimensions, '-gravity', 'center', '-background', '#181818', '-extent', dimensions];
  const conversion = spawnSync('magick', [input, '-auto-orient', '-colorspace', 'sRGB', '-strip',
    ...alignment, '-sampling-factor', '4:4:4', '-quality', '92', destination], { encoding: 'utf8' });
  if (conversion.status !== 0) throw Error(conversion.stderr || conversion.error);
}

export function reviewInvocation(reviewer, prompt, panels) {
  if (reviewer === 'claude') {
    const args = ['--print', '--model', 'claude-opus-5-5', '--input-format', 'stream-json',
      '--output-format', 'stream-json', '--verbose', '--restricted', '--safe-mode', '--strict-mcp-config',
      '--no-chrome', '--tools', '', '--disable-slash-commands', '--no-session-persistence',
      '--system-prompt', 'Review the provided images independently. Use only the prompt and attached pixels.'];
    const stdin = JSON.stringify({
      type: 'user',
      message: { role: 'user', content: [
        { type: 'text', text: prompt },
        ...panels.map(panel => ({ type: 'image', source: {
          type: 'base64', media_type: 'image/jpeg', data: panel.bytes.toString('base64'),
        } })),
      ] },
      session_id: '',
      parent_tool_use_id: null,
    }) + '\n';
    return { args, stdin };
  }
  if (reviewer !== 'codex') throw Error('Unknown independent reviewer');
  return {
    args: ['exec', '--ephemeral', '--ignore-user-config', '--ignore-rules', '--skip-git-repo-check', '--sandbox',
      'read-only', '--model', 'gpt-6.2-astra', '--disable', 'shell_tool', '--disable', 'unified_exec',
      '-c', 'approval_policy="never"', '-c', 'web_search="disabled"', '--color', 'never',
      '--image', panels.map(panel => panel.name).join(','), '--', prompt],
    stdin: '',
  };
}
