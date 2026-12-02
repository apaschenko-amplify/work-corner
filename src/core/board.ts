import type { Config } from './config.ts';
import { linkWork, type Snapshot, type SourceError, type TeamGroup, teamGroups, type WorkGroup } from './model.ts';
import { evaluate, type Flag } from './rules.ts';

export interface Board {
  fetchedAt: string | null;
  refreshing: boolean;
  errors: SourceError[];
  flags: Flag[];
  groups: WorkGroup[];
  team: TeamGroup[];
}

export function buildBoard(snapshot: Snapshot | null, config: Config, configErrors: string[], now: Date): Board {
  const errors: SourceError[] = configErrors.map((message) => ({ source: 'config', message }));
  if (!snapshot) {
    return { fetchedAt: null, refreshing: false, errors, flags: [], groups: [], team: [] };
  }
  return {
    fetchedAt: snapshot.fetchedAt,
    refreshing: false,
    errors: [...errors, ...snapshot.errors],
    flags: evaluate(snapshot, config, now),
    groups: linkWork(snapshot, config),
    team: teamGroups(snapshot, config),
  };
}
