import type { LeaderboardEntry } from '@/types';

export interface Award {
  id: string;
  emoji: string;
  label: string;
}

/**
 * Compute the badges earned by a player at the end of a match, derived from
 * their final leaderboard entry (spec §16 bonus — badges/récompenses).
 */
export function computeAwards(entry: LeaderboardEntry, totalQuestions: number): Award[] {
  const awards: Award[] = [];
  if (entry.rank === 1) awards.push({ id: 'champion', emoji: '👑', label: 'Champion' });
  if (totalQuestions > 0 && entry.correct >= totalQuestions)
    awards.push({ id: 'perfect', emoji: '💯', label: 'Sans-faute' });
  if (entry.bestStreak >= 5)
    awards.push({ id: 'onfire', emoji: '🔥', label: `Série x${entry.bestStreak}` });
  else if (entry.bestStreak >= 3)
    awards.push({ id: 'streak', emoji: '⚡', label: 'En série' });
  if (totalQuestions > 0 && entry.correct >= Math.ceil(totalQuestions * 0.7) && entry.rank !== 1)
    awards.push({ id: 'sharp', emoji: '🎯', label: 'Précis' });
  if (entry.rank === 2) awards.push({ id: 'finalist', emoji: '🥈', label: 'Finaliste' });
  return awards;
}
