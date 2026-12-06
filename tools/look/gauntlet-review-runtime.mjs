import { spawnSync } from 'node:child_process';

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
