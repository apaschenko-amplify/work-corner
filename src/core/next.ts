import type { Board } from './board.ts';
import type { Todo } from './todos.ts';

// Packs the board into short lines, which costs fewer tokens than JSON and reads the same.

export function describeBoard(board: Board, todos: Todo[] = []): string {
  const lines: string[] = [];
  const needUrls = new Set(board.flags.filter((flag) => flag.tier === 'needs-you').map((flag) => flag.url));
  const flags = (tier: string) => board.flags.filter((flag) => flag.tier === tier && !(tier === 'waiting' && needUrls.has(flag.url)));
  const open = todos.filter((todo) => !todo.done);
  if (open.length > 0) {
    lines.push('## My own to-dos');
    for (const todo of open) {
      lines.push(`- ${todo.text} (added ${todo.createdAt.slice(0, 10)})`);
    }
    lines.push('');
  }

  lines.push('## Needs me');
  for (const flag of flags('needs-you')) {
    lines.push(`- ${flag.label}: ${flag.text}`);
  }
  lines.push('', '## Waiting on others');
  for (const flag of flags('waiting')) {
    lines.push(`- ${flag.label}: ${flag.text}`);
  }
  lines.push('', '## My work');
  for (const group of board.groups) {
    lines.push(`### ${group.epic ? `${group.epic.key} ${group.epic.summary}` : 'No epic'}`);
    for (const item of group.items) {
      const ticket = item.ticket
        ? `${item.ticket.key} "${item.ticket.summary}" [${item.ticket.status}${item.ticket.priority ? `, ${item.ticket.priority}` : ''}]`
        : 'No ticket';
      const prs = item.prs.map((pr) => {
        const state = pr.isDraft ? 'draft' : pr.reviewDecision.toLowerCase().replace('_', ' ') || 'open';
        const ci = pr.failedChecks.length > 0 ? `, ${pr.failedChecks.length} failing checks` : '';
        return `#${pr.number} "${pr.title}" (${state}${ci})`;
      });
      lines.push(`- ${ticket}${prs.length > 0 ? `: ${prs.join('; ')}` : ''}`);
    }
  }
  lines.push('', '## PR hygiene');
  for (const flag of flags('hygiene')) {
    lines.push(`- ${flag.label}: ${flag.text}`);
  }
  if (board.team.length > 0) {
    lines.push('', "## Teammates' tickets on my epics");
    for (const group of board.team) {
      for (const ticket of group.tickets) {
        lines.push(`- ${ticket.key} "${ticket.summary}" [${ticket.status}, ${ticket.assignee ?? 'unassigned'}]`);
      }
    }
  }
  if (board.errors.length > 0) {
    lines.push('', '## Missing data');
    for (const error of board.errors) {
      lines.push(`- ${error.source}: ${error.message}`);
    }
  }
  return lines.join('\n');
}

export function nextPrompt(board: Board, today: Date, notes: string, todos: Todo[] = []): string {
  const notesSection = notes ? `\nThe engineer's own notes, which override the guidance above:\n${notes}\n` : '';
  return `You help a software engineer decide what to work on next. Today is ${today.toDateString()}.

Below is their dashboard: their own to-dos, what needs them, what waits on others, their tickets with
linked PRs, PR hygiene problems, and teammates' tickets on the same epics.

Recommend the three things to do next, most important first. Weigh unblocking other people
(review requests, QA, feedback) above starting new work, and failing checks on PRs in review above
drafts. Items marked [DNM] or "do not merge" are proofs of concept, so their failing checks matter
less. Group small chores, such as hygiene fixes, into one item.

Write a Markdown numbered list. Start each item with the PR number, ticket key or to-do, then say
what to do and why in one or two plain sentences. No preamble and no closing summary.
${notesSection}
${describeBoard(board, todos)}`;
}
