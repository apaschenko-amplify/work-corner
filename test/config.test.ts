import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DEFAULT_CONFIG, FIELDS, getPath, parseConfig } from '../src/core/config.ts';

test('a missing config gives the defaults with no errors', () => {
  assert.deepEqual(parseConfig(undefined), { config: DEFAULT_CONFIG, errors: [] });
});

test('user values override defaults and the rest keep theirs', () => {
  const { config, errors } = parseConfig({ staleWorkdays: 3, github: { repos: ['a/b'] } });
  assert.deepEqual(errors, []);
  assert.equal(config.staleWorkdays, 3);
  assert.deepEqual(config.github.repos, ['a/b']);
  assert.equal(config.refreshMinutes, DEFAULT_CONFIG.refreshMinutes);
});

test('an invalid value keeps its default and reports an error', () => {
  const { config, errors } = parseConfig({ staleWorkdays: 'five', refreshMinutes: 0 });
  assert.equal(config.staleWorkdays, DEFAULT_CONFIG.staleWorkdays);
  assert.equal(config.refreshMinutes, DEFAULT_CONFIG.refreshMinutes);
  assert.equal(errors.length, 2);
});

test('lists drop blank lines, which the Settings textarea produces', () => {
  const { config } = parseConfig({ team: { epics: ['ABC-1', '  ', ' ABC-2 '] } });
  assert.deepEqual(config.team.epics, ['ABC-1', 'ABC-2']);
});

test('parsing does not mutate the defaults', () => {
  parseConfig({ github: { repos: ['x/y'] } });
  assert.deepEqual(DEFAULT_CONFIG.github.repos, []);
});

test('every field points at a default value of its type', () => {
  for (const field of FIELDS) {
    const value = getPath(DEFAULT_CONFIG, field.path);
    const type = Array.isArray(value) ? 'list' : typeof value;
    assert.equal(type, field.type === 'text' ? 'string' : field.type, field.path);
  }
});
