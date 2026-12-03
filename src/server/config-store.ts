import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

import { type Config, type ParsedConfig, parseConfig } from '../core/config.ts';
import { DEMO, DEMO_DIR } from './demo.ts';

export const CONFIG_PATH = process.env.WORK_CORNER_CONFIG
  ?? (DEMO ? join(DEMO_DIR, 'config.json') : join(homedir(), '.config', 'work-corner', 'config.json'));

export async function loadConfig(path = CONFIG_PATH): Promise<ParsedConfig> {
  let text: string;
  try {
    text = await readFile(path, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return parseConfig(undefined);
    }
    throw error;
  }
  try {
    return parseConfig(JSON.parse(text));
  } catch {
    const parsed = parseConfig(undefined);
    return { ...parsed, errors: [`${path} is not valid JSON, so the defaults are in use.`] };
  }
}

// Writes through a temp file, so a crash never leaves a half-written config.

export async function saveConfig(config: Config, path = CONFIG_PATH): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  const temp = `${path}.tmp`;
  await writeFile(temp, `${JSON.stringify(config, null, 2)}\n`);
  await rename(temp, path);
}
