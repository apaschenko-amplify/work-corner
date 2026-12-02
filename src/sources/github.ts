import {
  normalizePullRequest,
  normalizeReviewRequest,
  type PullRequest,
  type RawPullRequest,
  type RawSearchResult,
  type ReviewRequest,
} from '../core/github.ts';
import { run } from './run.ts';

const PR_FIELDS = [
  'number', 'title', 'url', 'author', 'isDraft', 'reviewDecision', 'createdAt', 'updatedAt',
  'headRefName', 'labels', 'body', 'statusCheckRollup', 'reviews', 'comments', 'reviewRequests',
].join(',');

export async function fetchLogin(): Promise<string> {
  return (await run('gh', ['api', 'user', '--jq', '.login'])).trim();
}

export async function fetchMyPullRequests(repo: string): Promise<PullRequest[]> {
  const stdout = await run('gh', [
    'pr', 'list', '--repo', repo, '--author', '@me', '--state', 'open', '--limit', '100', '--json', PR_FIELDS,
  ]);
  return (JSON.parse(stdout) as RawPullRequest[]).map((raw) => normalizePullRequest(repo, raw));
}

export async function fetchReviewRequests(): Promise<ReviewRequest[]> {
  const stdout = await run('gh', [
    'search', 'prs', '--review-requested', '@me', '--state', 'open', '--limit', '50',
    '--json', 'number,title,url,author,isDraft,createdAt,updatedAt,repository',
  ]);
  return (JSON.parse(stdout) as RawSearchResult[]).map(normalizeReviewRequest);
}
