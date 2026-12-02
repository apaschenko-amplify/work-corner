# Work Corner

_What's in your corner today?_

A local dashboard of your open GitHub PRs and Jira tickets, and what each one needs from you.

- **Your corner:** an illustrated room with one sticky note per thing that needs you, a window that
  follows the time of day, and a monitor that spins while data refreshes. Add `?hour=21` to the URL
  to preview another time of day.
- **Needs you:** review requests, requested changes, unanswered feedback, failing checks, tickets
  that disagree with their PRs, and stale work.
- **Waiting on others:** PRs in review and tickets in QA, with who has them.
- **Your work:** tickets grouped by epic, each with its PRs, review state, checks and sandbox link.
- **PR hygiene:** PR bodies missing what QA reads, such as a testing section or a sandbox link.
- **Team:** teammates' open tickets on epics you choose. Optional, and collapsed by default.
- **What next:** on request, Claude reads the board and suggests your next three things.

It runs on your machine only. Data refreshes on a timer and on demand.

## Requirements

- Node 24 or later. Node runs the TypeScript sources directly.
- The [GitHub CLI](https://cli.github.com), logged in (`gh auth login`).
- A Jira API token. See below.
- The `claude` CLI, for What next.

## Setup

```sh
npm install                 # tsc and Node types, for make typecheck only
make run                    # serves http://localhost:4477
```

Open the page and fill in Settings. The settings live in `~/.config/work-corner/config.json`, and
the page and the file always agree.

### Jira token

1. Go to https://id.atlassian.com/manage-profile/security/api-tokens.
2. Click **Create API token with scopes**, pick the **Jira** app and the `read:jira-work` scope.
3. Copy the token, then store it in Keychain from the clipboard:

   ```sh
   security add-generic-password -U -a you@example.com -s work-corner-jira -w "$(pbpaste)"
   ```

   Don't let `security` prompt for it. The prompt silently cuts input at 128 characters, and
   Atlassian tokens are longer.

4. In Settings, set the Jira site, your email, the Keychain service name and the cloud id. Scoped
   tokens only work through `api.atlassian.com`, which needs the cloud id. Find it at
   `https://<site>/_edge/tenant_info`. A classic token works with the cloud id left empty.

Run `make doctor` to check every piece.

### Run at login

```sh
make install     # launchd agent: starts at login, restarts on exit
make logs        # follow the server log
make uninstall
```

Run `make install` again after moving the repo or switching Node versions, because the agent
records both paths.

## Commands

| Command | Does |
| --- | --- |
| `make run` | Start the server |
| `make dev` | Start it, restarting on every source change |
| `make test` | Run the unit tests |
| `make check` | Typecheck and test |
| `make doctor` | Check config, logins and a full fetch |
| `make open` | Open the dashboard |
