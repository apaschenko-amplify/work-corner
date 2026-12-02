import type { Config } from '../core/config.ts';
import { missingKeysFromError, normalizeTicket, type RawIssue, TICKET_FIELDS, type Ticket } from '../core/jira.ts';
import { run } from './run.ts';

export class JiraError extends Error {
  readonly status: number;
  readonly messages: string[];

  constructor(status: number, messages: string[]) {
    super(`Jira returned ${status}: ${messages.join(' ') || 'no details'}`);
    this.status = status;
    this.messages = messages;
  }
}

async function readToken(config: Config): Promise<string> {
  const args = ['find-generic-password', '-s', config.jira.keychainService, '-w'];
  if (config.jira.email) {
    args.splice(3, 0, '-a', config.jira.email);
  }
  try {
    return (await run('security', args)).trim();
  } catch {
    throw new Error(`No Jira token in Keychain under "${config.jira.keychainService}".`);
  }
}

// Scoped API tokens only work through the api.atlassian.com gateway. Classic tokens work on either.

function baseUrl(config: Config): string {
  return config.jira.cloudId
    ? `https://api.atlassian.com/ex/jira/${config.jira.cloudId}`
    : `https://${config.jira.site}`;
}

async function searchOnce(config: Config, token: string, jql: string): Promise<RawIssue[]> {
  const issues: RawIssue[] = [];
  let nextPageToken: string | undefined;
  do {
    const response = await fetch(`${baseUrl(config)}/rest/api/3/search/jql`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Basic ${Buffer.from(`${config.jira.email}:${token}`).toString('base64')}`,
      },
      body: JSON.stringify({ jql, fields: TICKET_FIELDS, maxResults: 100, nextPageToken }),
    });
    const body = await response.json().catch(() => ({})) as {
      issues?: RawIssue[];
      nextPageToken?: string;
      errorMessages?: string[];
      message?: string;
    };
    if (!response.ok) {
      throw new JiraError(response.status, body.errorMessages ?? (body.message ? [body.message] : []));
    }
    issues.push(...(body.issues ?? []));
    nextPageToken = body.nextPageToken;
  } while (nextPageToken);
  return issues;
}

export function isJiraConfigured(config: Config): boolean {
  return Boolean(config.jira.site && config.jira.email);
}

// Drops PR-named keys that Jira says don't exist and retries, so one typo in a PR title can't blank
// the whole ticket list. A builder that returns null has nothing left to ask for.

export async function searchTickets(config: Config, buildJql: (dropped: Set<string>) => string | null): Promise<Ticket[]> {
  const token = await readToken(config);
  const dropped = new Set<string>();
  for (let attempt = 0; attempt < 3; attempt++) {
    const jql = buildJql(dropped);
    if (jql === null) {
      return [];
    }
    try {
      const issues = await searchOnce(config, token, jql);
      return issues.map((issue) => normalizeTicket(config.jira.site, issue));
    } catch (error) {
      const missing = error instanceof JiraError && error.status === 400 ? missingKeysFromError(error.messages) : [];
      if (missing.length === 0) {
        throw error;
      }
      missing.forEach((key) => dropped.add(key));
    }
  }
  return [];
}
