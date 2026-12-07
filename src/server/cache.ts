import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

import type { Snapshot } from '../core/model.ts';
import { DEMO, DEMO_DIR } from './demo.ts';

export const CACHE_DIR = process.env.WORK_CORNER_CACHE ?? (DEMO ? DEMO_DIR : join(homedir(), '.cache', 'work-corner'));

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

export interface NextSuggestion {
  at: string;
  text: string;

  // What the engineer typed when asking, if anything.

  ask?: string;
}

// Past answers, oldest first. Only the latest few are kept.

const NEXT_PATH = join(CACHE_DIR, 'next.json');
const MAX_ANSWERS = 50;

export async function loadNextHistory(): Promise<NextSuggestion[]> {
  try {
    const raw = JSON.parse(await readFile(NEXT_PATH, 'utf8')) as NextSuggestion | NextSuggestion[];

    // An older version kept only one answer, as a bare object.

    return Array.isArray(raw) ? raw : [raw];
  } catch {
    return [];
  }
}

export async function addNext(next: NextSuggestion): Promise<NextSuggestion[]> {
  const history = [...await loadNextHistory(), next].slice(-MAX_ANSWERS);
  await mkdir(CACHE_DIR, { recursive: true });
  await writeFile(`${NEXT_PATH}.tmp`, JSON.stringify(history));
  await rename(`${NEXT_PATH}.tmp`, NEXT_PATH);
  return history;
}
