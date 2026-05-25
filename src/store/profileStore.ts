import { create } from 'zustand';
import { STORAGE_KEYS, storage } from '@/services';
import type { Difficulty, QuestionCategory } from '@/types';

export interface CareerStats {
  gamesPlayed: number;
  gamesWon: number;
  questionsAnswered: number;
  correctAnswers: number;
  bestStreak: number;
  totalScore: number;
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

interface ProfileState {
  stats: CareerStats;
  history: GameHistoryEntry[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  recordGame: (entry: Omit<GameHistoryEntry, 'id' | 'date'>, correct: number, answered: number, streak: number) => void;
  reset: () => void;
}

const EMPTY_STATS: CareerStats = {
  gamesPlayed: 0,
  gamesWon: 0,
  questionsAnswered: 0,
  correctAnswers: 0,
  bestStreak: 0,
  totalScore: 0,
};

export const useProfile = create<ProfileState>()((set, get) => ({
  stats: EMPTY_STATS,
  history: [],
  hydrated: false,

  hydrate: async () => {
    const stats = await storage.get<CareerStats>(STORAGE_KEYS.profile, EMPTY_STATS);
    const history = await storage.get<GameHistoryEntry[]>(STORAGE_KEYS.history, []);
    set({ stats, history, hydrated: true });
  },

  recordGame: (entry, correct, answered, streak) => {
    const prev = get();
    const stats: CareerStats = {
      gamesPlayed: prev.stats.gamesPlayed + 1,
      gamesWon: prev.stats.gamesWon + (entry.won ? 1 : 0),
      questionsAnswered: prev.stats.questionsAnswered + answered,
      correctAnswers: prev.stats.correctAnswers + correct,
      bestStreak: Math.max(prev.stats.bestStreak, streak),
      totalScore: prev.stats.totalScore + entry.score,
    };
    const historyEntry: GameHistoryEntry = {
      ...entry,
      id: `${Date.now()}`,
      date: Date.now(),
    };
    const history = [historyEntry, ...prev.history].slice(0, 50);
    set({ stats, history });
    void storage.set(STORAGE_KEYS.profile, stats);
    void storage.set(STORAGE_KEYS.history, history);
  },

  reset: () => {
    set({ stats: EMPTY_STATS, history: [] });
    void storage.remove(STORAGE_KEYS.profile);
    void storage.remove(STORAGE_KEYS.history);
  },
}));
