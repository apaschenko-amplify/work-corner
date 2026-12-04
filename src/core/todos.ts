// Personal to-dos: anything that isn't a PR or a ticket, like "complete my self-evaluation".

export interface Todo {
  id: string;
  text: string;
  done: boolean;
  createdAt: string;
  doneAt: string | null;
}

export type TodoAction =
  | { type: 'add'; text: string }
  | { type: 'edit'; id: string; text: string }
  | { type: 'toggle'; id: string }
  | { type: 'remove'; id: string }
  | { type: 'reorder'; ids: string[] }
  | { type: 'clear-done' };

export const MAX_TODO_LENGTH = 300;

function isTodo(value: unknown): value is Todo {
  const todo = value as Todo;
  return typeof todo === 'object' && todo !== null
    && typeof todo.id === 'string' && typeof todo.text === 'string' && typeof todo.done === 'boolean'
    && typeof todo.createdAt === 'string' && (todo.doneAt === null || typeof todo.doneAt === 'string');
}

// A damaged file keeps whatever entries still read as to-dos.

export function parseTodos(raw: unknown): Todo[] {
  return Array.isArray(raw) ? raw.filter(isTodo) : [];
}

export function parseTodoAction(raw: unknown): TodoAction | null {
  const action = raw as Record<string, unknown>;
  if (typeof action !== 'object' || action === null) {
    return null;
  }
  switch (action.type) {
    case 'add':
      return typeof action.text === 'string' ? { type: 'add', text: action.text } : null;
    case 'edit':
      return typeof action.id === 'string' && typeof action.text === 'string' ? { type: 'edit', id: action.id, text: action.text } : null;
    case 'toggle':
    case 'remove':
      return typeof action.id === 'string' ? { type: action.type, id: action.id } : null;
    case 'clear-done':
      return { type: 'clear-done' };
    case 'reorder':
      return Array.isArray(action.ids) && action.ids.every((id) => typeof id === 'string')
        ? { type: 'reorder', ids: action.ids as string[] }
        : null;
    default:
      return null;
  }
}

export type TodoResult = { todos: Todo[] } | { error: string };

function cleanText(raw: string): { text: string } | { error: string } {
  const text = raw.trim().replace(/\s+/g, ' ');
  if (!text) {
    return { error: 'A to-do needs some text.' };
  }
  if (text.length > MAX_TODO_LENGTH) {
    return { error: `Keep a to-do under ${MAX_TODO_LENGTH} characters.` };
  }
  return { text };
}

export function applyTodoAction(todos: Todo[], action: TodoAction, now: Date, newId: () => string): TodoResult {
  switch (action.type) {
    case 'add': {
      const cleaned = cleanText(action.text);
      if ('error' in cleaned) {
        return cleaned;
      }
      return { todos: [...todos, { id: newId(), text: cleaned.text, done: false, createdAt: now.toISOString(), doneAt: null }] };
    }
    case 'edit': {
      const cleaned = cleanText(action.text);
      if ('error' in cleaned) {
        return cleaned;
      }
      return { todos: todos.map((todo) => (todo.id === action.id ? { ...todo, text: cleaned.text } : todo)) };
    }
    case 'toggle':
      return {
        todos: todos.map((todo) => (todo.id === action.id
          ? { ...todo, done: !todo.done, doneAt: todo.done ? null : now.toISOString() }
          : todo)),
      };
    case 'remove':
      return { todos: todos.filter((todo) => todo.id !== action.id) };
    case 'clear-done':
      return { todos: todos.filter((todo) => !todo.done) };

    // The listed to-dos take the listed order. Any the list leaves out keep their order after them,
    // so a stale list from another tab can't drop a to-do.

    case 'reorder': {
      const rank = new Map(action.ids.map((id, index) => [id, index]));
      const listed = todos.filter((todo) => rank.has(todo.id)).sort((a, b) => rank.get(a.id)! - rank.get(b.id)!);
      return { todos: [...listed, ...todos.filter((todo) => !rank.has(todo.id))] };
    }
  }
}
