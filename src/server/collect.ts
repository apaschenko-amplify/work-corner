import type { Config } from '../core/config.ts';
import { ASSIGNED_JQL, linkedTicketsJql, teamTicketsJql, type Ticket } from '../core/jira.ts';
import { prKeys, type Snapshot, type SourceError } from '../core/model.ts';
import { fetchLogin, fetchMyPullRequests, fetchReviewRequests } from '../sources/github.ts';
import { isJiraConfigured, searchTickets } from '../sources/jira.ts';

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function collectTickets(config: Config, keys: string[]): Promise<Ticket[]> {
  const assigned = await searchTickets(config, () => ASSIGNED_JQL);
  const assignedKeys = new Set(assigned.map((ticket) => ticket.key));
  const linked = await searchTickets(config, (dropped) =>
    linkedTicketsJql(keys.filter((key) => !assignedKeys.has(key) && !dropped.has(key)), config.jira.extraJql));
  return [
    ...assigned.map((ticket) => ({ ...ticket, assignedToMe: true })),
    ...linked.filter((ticket) => !assignedKeys.has(ticket.key)),
  ];
}

// Each source fails on its own, so a Jira outage still leaves the GitHub half of the board.

export async function collect(config: Config): Promise<Snapshot> {
  const errors: SourceError[] = [];
  const snapshot: Snapshot = {
    fetchedAt: new Date().toISOString(),
    login: '',
    prs: [],
    reviewRequests: [],
    myTickets: [],
    teamTickets: [],
    errors,
  };

  try {
    snapshot.login = await fetchLogin();
    const [prLists, reviewRequests] = await Promise.all([
      Promise.all(config.github.repos.map((repo) => fetchMyPullRequests(repo))),
      fetchReviewRequests(config.github.repos),
    ]);
    snapshot.prs = prLists.flat();
    snapshot.reviewRequests = reviewRequests;
  } catch (error) {
    errors.push({ source: 'github', message: message(error) });
  }
  if (config.github.repos.length === 0) {
    errors.push({ source: 'config', message: 'No GitHub repositories are configured. Add some in Settings.' });
  }

  if (!isJiraConfigured(config)) {
    errors.push({ source: 'config', message: 'Jira is not configured. Add the site and email in Settings.' });
    return snapshot;
  }
  try {
    const keys = [...new Set(snapshot.prs.flatMap((pr) => prKeys(pr)))];
    snapshot.myTickets = await collectTickets(config, keys);
  } catch (error) {
    errors.push({ source: 'jira', message: message(error) });
  }
  if (config.team.epics.length > 0) {
    try {
      snapshot.teamTickets = await searchTickets(config, () => teamTicketsJql(config.team.epics));
    } catch (error) {
      errors.push({ source: 'team', message: message(error) });
    }
  }
  return snapshot;
}
