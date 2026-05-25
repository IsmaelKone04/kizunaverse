import { teamDef } from '@/constants/teams';
import type { LeaderboardEntry } from '@/types';

export interface TeamStanding {
  id: number;
  name: string;
  color: string;
  emoji: string;
  score: number;
  members: number;
  rank: number;
}

/** Aggregate per-player leaderboard scores into team standings (high → low). */
export function computeTeamStandings(entries: LeaderboardEntry[]): TeamStanding[] {
  const map = new Map<number, Omit<TeamStanding, 'rank'>>();
  for (const e of entries) {
    if (e.team === 0) continue;
    const def = teamDef(e.team);
    const entry =
      map.get(e.team) ??
      {
        id: e.team,
        name: def?.name ?? `Équipe ${e.team}`,
        color: def?.color ?? '#7C5CFF',
        emoji: def?.emoji ?? '⚔️',
        score: 0,
        members: 0,
      };
    entry.score += e.score;
    entry.members += 1;
    map.set(e.team, entry);
  }
  return [...map.values()]
    .sort((a, b) => b.score - a.score)
    .map((t, i) => ({ ...t, rank: i + 1 }));
}
