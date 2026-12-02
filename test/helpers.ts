import { type Config, DEFAULT_CONFIG } from '../src/core/config.ts';
import type { PullRequest } from '../src/core/github.ts';
import type { Ticket } from '../src/core/jira.ts';
import type { Snapshot } from '../src/core/model.ts';

export function makeConfig(overrides: Partial<Config> = {}): Config {
  return { ...structuredClone(DEFAULT_CONFIG), jira: { ...DEFAULT_CONFIG.jira, site: 'acme.atlassian.net' }, ...overrides };
}

export function makePr(overrides: Partial<PullRequest> = {}): PullRequest {
  return {
    repo: 'acme/app',
    number: 1,
    title: 'feat: ABC-1 do the thing',
    url: 'https://github.com/acme/app/pull/1',
    author: 'me',
    isDraft: false,
    reviewDecision: 'REVIEW_REQUIRED',
    createdAt: '2026-11-30T12:00:00Z',
    updatedAt: '2026-12-01T12:00:00Z',
    headRefName: 'ABC-1_thing',
    labels: [],
    body: '',
    checks: [],
    activity: [],
    reviewRequests: [],
    ...overrides,
  };
}

export function makeTicket(overrides: Partial<Ticket> = {}): Ticket {
  return {
    key: 'ABC-1',
    url: 'https://acme.atlassian.net/browse/ABC-1',
    summary: 'Do the thing',
    status: 'In Progress',
    statusCategory: 'indeterminate',
    assignee: 'Me',
    assigneeAvatar: null,
    priority: 'Medium',
    issueType: 'Story',
    updatedAt: '2026-12-01T12:00:00Z',
    epic: { key: 'ABC-100', summary: 'Things' },
    assignedToMe: true,
    ...overrides,
  };
}

export function makeSnapshot(overrides: Partial<Snapshot> = {}): Snapshot {
  return {
    fetchedAt: '2026-12-02T12:00:00Z',
    login: 'me',
    prs: [],
    reviewRequests: [],
    myTickets: [],
    teamTickets: [],
    errors: [],
    ...overrides,
  };
}
