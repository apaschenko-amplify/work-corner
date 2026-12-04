import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { type Todo, parseTodos } from '../core/todos.ts';
import { CONFIG_PATH } from './config-store.ts';

// To-dos are your own data, not a cache of GitHub or Jira, so they sit next to the config.

export const TODOS_PATH = join(dirname(CONFIG_PATH), 'todos.json');

export async function loadTodos(path = TODOS_PATH): Promise<Todo[]> {
  try {
    return parseTodos(JSON.parse(await readFile(path, 'utf8')));
  } catch {
    return [];
  }
}

export async function saveTodos(todos: Todo[], path = TODOS_PATH): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(`${path}.tmp`, `${JSON.stringify(todos, null, 2)}\n`);
  await rename(`${path}.tmp`, path);
}
