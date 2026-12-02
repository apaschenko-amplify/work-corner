import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { normalizePullRequest, type RawPullRequest } from '../src/core/github.ts';

const raw = JSON.parse(readFileSync(new URL('fixtures/gh-pr.json', import.meta.url), 'utf8')) as RawPullRequest;

test('check runs and status contexts map to one state each', () => {
  const pr = normalizePullRequest('acme/app', raw);
  assert.deepEqual(pr.checks.map((check) => [check.name, check.state]), [
    ['Test', 'failure'],
    ['Lint', 'pending'],
    ['E2E', 'skipped'],
    ['sandbox_create', 'success'],
  ]);
});

test('reviews and comments merge into one timeline, oldest first', () => {
  const pr = normalizePullRequest('acme/app', raw);
  assert.deepEqual(pr.activity.map((item) => [item.author, item.kind]), [
    ['bot', 'comment'],
    ['rev', 'review'],
  ]);
});

test('team review requests keep their slug', () => {
  assert.deepEqual(normalizePullRequest('acme/app', raw).reviewRequests, ['rev', 'team-a']);
});

test('an empty review decision stays empty', () => {
  assert.equal(normalizePullRequest('acme/app', { ...raw, reviewDecision: '' }).reviewDecision, '');
});
