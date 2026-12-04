import assert from 'node:assert/strict';
import { test } from 'node:test';

import { applyTodoAction, parseTodoAction, parseTodos, type Todo, type TodoResult } from '../src/core/todos.ts';

const now = new Date('2026-12-04T10:00:00Z');
let ids = 0;
const newId = () => `t${++ids}`;

function todos(result: TodoResult): Todo[] {
  assert.ok('todos' in result, 'error' in result ? result.error : '');
  return result.todos;
}

test('adding tidies the text, and empty or overlong text is refused', () => {
  const added = todos(applyTodoAction([], { type: 'add', text: '  Complete my\n self-evaluation ' }, now, newId));
  assert.deepEqual(added.map((todo) => [todo.text, todo.done, todo.createdAt]), [['Complete my self-evaluation', false, now.toISOString()]]);
  assert.deepEqual(applyTodoAction([], { type: 'add', text: '   ' }, now, newId), { error: 'A to-do needs some text.' });
  assert.ok('error' in applyTodoAction([], { type: 'add', text: 'x'.repeat(301) }, now, newId));
});

test('toggling marks a to-do done and back, and clearing drops only done ones', () => {
  const list = todos(applyTodoAction(todos(applyTodoAction([], { type: 'add', text: 'A' }, now, newId)), { type: 'add', text: 'B' }, now, newId));
  const done = todos(applyTodoAction(list, { type: 'toggle', id: list[0]!.id }, now, newId));
  assert.deepEqual(done.map((todo) => [todo.done, todo.doneAt]), [[true, now.toISOString()], [false, null]]);
  assert.equal(todos(applyTodoAction(done, { type: 'toggle', id: list[0]!.id }, now, newId))[0]!.doneAt, null);
  assert.deepEqual(todos(applyTodoAction(done, { type: 'clear-done' }, now, newId)).map((todo) => todo.text), ['B']);
  assert.deepEqual(todos(applyTodoAction(done, { type: 'remove', id: list[1]!.id }, now, newId)).map((todo) => todo.text), ['A']);
});

test('editing replaces the text with the same tidying and limits', () => {
  const list = todos(applyTodoAction([], { type: 'add', text: 'Draft' }, now, newId));
  const edited = todos(applyTodoAction(list, { type: 'edit', id: list[0]!.id, text: ' Complete  my self-evaluation ' }, now, newId));
  assert.deepEqual(edited.map((todo) => [todo.id, todo.text, todo.createdAt]), [[list[0]!.id, 'Complete my self-evaluation', now.toISOString()]]);
  assert.deepEqual(applyTodoAction(list, { type: 'edit', id: list[0]!.id, text: ' ' }, now, newId), { error: 'A to-do needs some text.' });
  assert.deepEqual(parseTodoAction({ type: 'edit', id: 'a', text: 'B' }), { type: 'edit', id: 'a', text: 'B' });
  assert.equal(parseTodoAction({ type: 'edit', id: 'a' }), null);
});

test('reordering follows the listed ids and keeps unlisted to-dos after them', () => {
  const make = (id: string): Todo => ({ id, text: id, done: false, createdAt: now.toISOString(), doneAt: null });
  const list = ['a', 'b', 'c', 'd'].map(make);
  const order = (ids: string[]) => todos(applyTodoAction(list, { type: 'reorder', ids }, now, newId)).map((todo) => todo.id);
  assert.deepEqual(order(['c', 'a', 'b', 'd']), ['c', 'a', 'b', 'd']);
  assert.deepEqual(order(['b', 'a', 'gone']), ['b', 'a', 'c', 'd']);
  assert.deepEqual(parseTodoAction({ type: 'reorder', ids: ['a', 'b'] }), { type: 'reorder', ids: ['a', 'b'] });
  assert.equal(parseTodoAction({ type: 'reorder', ids: ['a', 1] }), null);
});

test('unknown actions and damaged entries are ignored', () => {
  assert.equal(parseTodoAction({ type: 'rename', id: 'x' }), null);
  assert.equal(parseTodoAction({ type: 'toggle' }), null);
  assert.deepEqual(parseTodoAction({ type: 'clear-done' }), { type: 'clear-done' });
  const good = { id: 'a', text: 'A', done: false, createdAt: now.toISOString(), doneAt: null };
  assert.deepEqual(parseTodos([good, { id: 1 }, 'junk']), [good]);
  assert.deepEqual(parseTodos({}), []);
});
