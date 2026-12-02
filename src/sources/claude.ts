import { tmpdir } from 'node:os';

import type { Config } from '../core/config.ts';
import { run } from './run.ts';

// Runs outside any project, so no repo's CLAUDE.md shapes the answer.

export async function askClaude(config: Config, prompt: string): Promise<string> {
  const output = await run(config.claude.command, ['-p', '--model', config.claude.model, '--output-format', 'text'], {
    input: prompt,
    timeoutMs: 300_000,
    cwd: tmpdir(),
  });
  return output.trim();
}
