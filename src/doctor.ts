// Checks each dependency the server needs and prints what to fix. Run with `make doctor`.

import { buildBoard } from './core/board.ts';
import { loadConfig, CONFIG_PATH } from './server/config-store.ts';
import { collect } from './server/collect.ts';
import { probeJira, tokenShape } from './sources/jira.ts';
import { run } from './sources/run.ts';

let failures = 0;

function report(ok: boolean, label: string, detail = ''): void {
  if (!ok) {
    failures++;
  }
  console.log(`${ok ? '✓' : '✗'} ${label}${detail ? ` — ${detail}` : ''}`);
}

async function check(label: string, fn: () => Promise<string>): Promise<void> {
  try {
    report(true, label, await fn());
  } catch (error) {
    report(false, label, error instanceof Error ? error.message.split('\n')[0] : String(error));
  }
}

const { config, errors } = await loadConfig();
report(errors.length === 0, `Config at ${CONFIG_PATH}`, errors.join(' '));

await check('GitHub CLI login', async () => (await run('gh', ['api', 'user', '--jq', '.login'])).trim());
await check('Claude CLI', async () => (await run(config.claude.command, ['--version'])).trim());

const snapshot = await collect(config);
const board = buildBoard(snapshot, config, [], new Date());
for (const error of snapshot.errors) {
  report(false, `Fetching from ${error.source}`, error.message);
}
if (snapshot.errors.some((error) => error.message.includes(' 401'))) {
  await check('Jira token in Keychain', () => tokenShape(config));
  const probes = await probeJira(config);
  for (const probe of probes) {
    report(probe.signedInAs !== null, `Jira sign-in at ${probe.base}`, probe.signedInAs ? `as ${probe.signedInAs}` : `${probe.status}`);
  }
  const [gateway, site] = config.jira.cloudId ? probes : [undefined, probes[0]];
  if (site?.signedInAs && !gateway?.signedInAs) {
    console.log('  This is a classic token. Clear the cloud id in Settings so requests go to the site.');
  } else if (!site?.signedInAs && !gateway?.signedInAs) {
    console.log('  Jira rejects this token everywhere. Check that the email matches the Atlassian account,');
    console.log('  that the token has not expired or been revoked, and that it was copied whole.');
    console.log('  Your organization may also block API tokens.');
    console.log('  Copy the token, then run this. Prompting for it instead cuts it at 128 characters:');
    console.log(`  security add-generic-password -U -a ${config.jira.email} -s ${config.jira.keychainService} -w "$(pbpaste)"`);
  }
}
report(snapshot.prs.length > 0 || config.github.repos.length === 0, 'Open PRs', `${snapshot.prs.length} found`);
if (config.jira.site && !snapshot.errors.some((error) => error.source === 'jira')) {
  report(true, 'Jira tickets', `${snapshot.myTickets.length} found`);
}
console.log(`\n${board.flags.length} flags across ${board.groups.length} groups.`);
process.exitCode = failures > 0 ? 1 : 0;
