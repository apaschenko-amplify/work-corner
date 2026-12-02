import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

import type { Snapshot } from '../core/model.ts';

export const CACHE_DIR = process.env.WORK_CORNER_CACHE ?? join(homedir(), '.cache', 'work-corner');

const SNAPSHOT_PATH = join(CACHE_DIR, 'snapshot.json');

// The last snapshot is kept on disk, so a restart shows the board at once instead of after a fetch.

export async function loadSnapshot(): Promise<Snapshot | null> {
  try {
    return JSON.parse(await readFile(SNAPSHOT_PATH, 'utf8')) as Snapshot;
  } catch {
    return null;
  }
}

export async function saveSnapshot(snapshot: Snapshot): Promise<void> {
  await mkdir(CACHE_DIR, { recursive: true });
  await writeFile(`${SNAPSHOT_PATH}.tmp`, JSON.stringify(snapshot));
  await rename(`${SNAPSHOT_PATH}.tmp`, SNAPSHOT_PATH);
}
