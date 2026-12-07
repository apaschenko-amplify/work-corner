import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildBoard } from '../src/core/board.ts';
import { describeBoard, nextPrompt } from '../src/core/next.ts';
import { makeConfig, makePr, makeSnapshot, makeTicket } from './helpers.ts';

const now = new Date('2026-12-02T12:00:00Z');
const board = buildBoard(makeSnapshot({
  myTickets: [makeTicket()],
  prs: [makePr({ isDraft: true, reviewDecision: '', checks: [{ name: 'Test', state: 'failure', url: '' }] })],
}), makeConfig(), [], now);

test('the board description names tickets with their PRs and flags', () => {
  const text = describeBoard(board);
  assert.match(text, /- ABC-1 "Do the thing" \[In Progress, Medium\]: #1 "feat: ABC-1 do the thing" \(draft, 1 failing checks\)/);
  assert.match(text, /## Needs me\n- #1 "feat: ABC-1 do the thing": Failing: Test/);
});

test('notes are added only when set', () => {
  assert.doesNotMatch(nextPrompt(board, now, ''), /own notes/);
  assert.match(nextPrompt(board, now, 'Never merge X.'), /own notes, which override the guidance above:\nNever merge X\./);
});

test('open to-dos lead the description, and done ones are left out', () => {
  const todo = (text: string, done: boolean) => ({ id: text, text, done, createdAt: '2026-12-01T09:00:00Z', doneAt: null });
  const text = describeBoard(board, [todo('Complete my self-evaluation', false), todo('Old chore', true)]);
  assert.match(text, /^## My own to-dos\n- Complete my self-evaluation \(added 2026-12-01\)\n\n## Needs me/);
  assert.doesNotMatch(text, /Old chore/);
  assert.doesNotMatch(describeBoard(board), /to-dos/);
});

test('a PR that needs me is not also listed as waiting', () => {
  const failing = buildBoard(makeSnapshot({
    prs: [makePr({ reviewRequests: ['rev'], checks: [{ name: 'Test', state: 'failure', url: '' }] })],
  }), makeConfig(), [], now);
  assert.ok(failing.flags.some((flag) => flag.rule === 'in-review'));
  assert.match(describeBoard(failing), /## Waiting on others\n\n/);
});

test('failing checks that do not block merging are left out', () => {
  const optional = buildBoard(makeSnapshot({
    myTickets: [makeTicket()],
    prs: [makePr({ checks: [{ name: 'WDIO', state: 'failure', url: '', required: false }] })],
  }), makeConfig(), [], now);
  const text = describeBoard(optional);
  assert.doesNotMatch(text, /WDIO|failing/i);
  assert.match(nextPrompt(optional, now, ''), /Don't mention any others/);
});

test('a request comes with the previous answer, and is left out when empty', () => {
  const asked = nextPrompt(board, now, '', [], { ask: 'Shorter, please.', previous: '1. Do #1.' });
  assert.match(asked, /<previous>\n1\. Do #1\.\n<\/previous>/);
  assert.match(asked, /<request>\nShorter, please\.\n<\/request>/);
  assert.doesNotMatch(nextPrompt(board, now, ''), /<request>|<previous>/);
});
