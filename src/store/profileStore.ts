import { create } from 'zustand';
import { STORAGE_KEYS, storage } from '@/services';
import type { Difficulty, QuestionCategory } from '@/types';
import type { Award } from '@/utils';

export interface CareerStats {
  gamesPlayed: number;
  gamesWon: number;
  questionsAnswered: number;
  correctAnswers: number;
  bestStreak: number;
  totalScore: number;
  bestScore: number;
}

export interface GameHistoryEntry {
  id: string;
  date: number;
  category: QuestionCategory;
  difficulty: Difficulty;
  rank: number;
  players: number;
  score: number;
  won: boolean;
}

/** A badge earned at least once, with how many times and when it last was. */
export interface EarnedAward {
  id: string;
  emoji: string;
  label: string;
  count: number;
  lastAt: number;
}

interface ProfileState {
  stats: CareerStats;
  history: GameHistoryEntry[];
  /** `computeAwards` built badges for the end screen and then threw them away. */
  awards: EarnedAward[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  /** Returns true when the player sets a new personal best score. */
  recordGame: (
    entry: Omit<GameHistoryEntry, 'id' | 'date'>,
    correct: number,
    answered: number,
    streak: number,
    awards?: Award[],
  ) => boolean;
  reset: () => void;
}

const EMPTY_STATS: CareerStats = {
  gamesPlayed: 0,
  gamesWon: 0,
  questionsAnswered: 0,
  correctAnswers: 0,
  bestStreak: 0,
  totalScore: 0,
  bestScore: 0,
};

export const useProfile = create<ProfileState>()((set, get) => ({
  stats: EMPTY_STATS,
  history: [],
  awards: [],
  hydrated: false,

  hydrate: async () => {
    const stats = await storage.get<CareerStats>(STORAGE_KEYS.profile, EMPTY_STATS);
    const history = await storage.get<GameHistoryEntry[]>(STORAGE_KEYS.history, []);
    const awards = await storage.get<EarnedAward[]>(STORAGE_KEYS.awards, []);
    set({ stats, history, awards, hydrated: true });
  },

  recordGame: (entry, correct, answered, streak, earned = []) => {
    const prev = get();
    const isNewRecord = entry.score > 0 && entry.score > prev.stats.bestScore;
    const stats: CareerStats = {
      gamesPlayed: prev.stats.gamesPlayed + 1,
      gamesWon: prev.stats.gamesWon + (entry.won ? 1 : 0),
      questionsAnswered: prev.stats.questionsAnswered + answered,
      correctAnswers: prev.stats.correctAnswers + correct,
      bestStreak: Math.max(prev.stats.bestStreak, streak),
      totalScore: prev.stats.totalScore + entry.score,
      bestScore: Math.max(prev.stats.bestScore, entry.score),
    };
    const historyEntry: GameHistoryEntry = {
      ...entry,
      id: `${Date.now()}`,
      date: Date.now(),
    };
    const history = [historyEntry, ...prev.history].slice(0, 50);

    // Same badge twice bumps its counter rather than adding a duplicate row.
    const byId = new Map(prev.awards.map((a) => [a.id, a]));
    for (const a of earned) {
      const found = byId.get(a.id);
      byId.set(a.id, {
        id: a.id,
        emoji: a.emoji,
        // The streak badge carries its length in the label; keep the best one.
        label: found && found.count > 0 && a.id === 'onfire' ? found.label : a.label,
        count: (found?.count ?? 0) + 1,
        lastAt: Date.now(),
      });
    }
    const awards = [...byId.values()].sort((a, b) => b.count - a.count);

    set({ stats, history, awards });
    void storage.set(STORAGE_KEYS.profile, stats);
    void storage.set(STORAGE_KEYS.history, history);
    void storage.set(STORAGE_KEYS.awards, awards);
    return isNewRecord;
  },

  reset: () => {
    set({ stats: EMPTY_STATS, history: [], awards: [] });
    void storage.remove(STORAGE_KEYS.profile);
    void storage.remove(STORAGE_KEYS.history);
    void storage.remove(STORAGE_KEYS.awards);
  },
}));
