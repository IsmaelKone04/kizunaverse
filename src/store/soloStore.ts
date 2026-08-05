import { create } from 'zustand';
import { availableFor, selectQuestions } from '@/data/questions';
import { DIFFICULTY_CONFIG } from '@/types';
import type { Difficulty, Question, QuestionCategory } from '@/types';
import { scoreAnswer } from '@/utils';

export interface SoloConfig {
  category: QuestionCategory;
  difficulty: Difficulty;
  questionCount: number;
}

export interface SoloResult {
  questionId: string;
  correct: boolean;
  awarded: number;
  timeMs: number;
  /** Option index the player chose; -1 = timed out without answering. */
  chosen: number;
}

export type SoloPhase = 'setup' | 'question' | 'reveal' | 'finished';

interface SoloState {
  phase: SoloPhase;
  config: SoloConfig;
  questions: Question[];
  index: number;
  /** Absolute timestamp (ms) when the current question started. */
  questionStartedAt: number;
  /** Absolute timestamp (ms) when the current question expires. */
  deadline: number;
  /** null while the question is active, -1 = timed out. */
  chosen: number | null;
  lastAwarded: number;
  score: number;
  streak: number;
  bestStreak: number;
  correct: number;
  results: SoloResult[];

  setConfig: (patch: Partial<SoloConfig>) => void;
  start: () => void;
  answer: (optionIndex: number) => void;
  timeout: () => void;
  next: () => void;
  restart: () => void;
}

const DEFAULT_CONFIG: SoloConfig = {
  category: 'mix',
  difficulty: 'medium',
  questionCount: 10,
};

function makeTimings(difficulty: Difficulty) {
  const now = Date.now();
  return {
    questionStartedAt: now,
    deadline: now + DIFFICULTY_CONFIG[difficulty].durationSec * 1000,
  };
}

export const useSolo = create<SoloState>()((set, get) => ({
  phase: 'setup',
  config: DEFAULT_CONFIG,
  questions: [],
  index: 0,
  questionStartedAt: 0,
  deadline: 0,
  chosen: null,
  lastAwarded: 0,
  score: 0,
  streak: 0,
  bestStreak: 0,
  correct: 0,
  results: [],

  setConfig: (patch) =>
    set((s) => {
      const next = { ...s.config, ...patch };
      if ('category' in patch) {
        // Snap questionCount down to the largest valid option that fits the new category.
        const available = availableFor(next.category);
        const maxFit = ([5, 10, 15, 20] as const).filter((n) => n <= available).pop() ?? 5;
        if (next.questionCount > maxFit) next.questionCount = maxFit;
      }
      return { config: next };
    }),

  start: () => {
    const { config } = get();
    const questions = selectQuestions({
      category: config.category,
      difficulty: config.difficulty,
      count: config.questionCount,
    });
    set({
      phase: 'question',
      questions,
      index: 0,
      ...makeTimings(config.difficulty),
      chosen: null,
      lastAwarded: 0,
      score: 0,
      streak: 0,
      bestStreak: 0,
      correct: 0,
      results: [],
    });
  },

  answer: (optionIndex) => {
    const { questions, index, questionStartedAt, streak, score, bestStreak, correct, results } =
      get();
    if (get().phase !== 'question') return;
    const q = questions[index];
    if (!q) return;

    const elapsedMs = Math.max(0, Date.now() - questionStartedAt);
    const isCorrect = optionIndex === q.correctIndex;
    const breakdown = isCorrect
      ? scoreAnswer({ difficulty: q.difficulty, elapsedMs, streak, doubled: false })
      : { awarded: 0 };

    const newStreak = isCorrect ? streak + 1 : 0;
    set({
      phase: 'reveal',
      chosen: optionIndex,
      lastAwarded: breakdown.awarded,
      score: score + breakdown.awarded,
      streak: newStreak,
      bestStreak: Math.max(bestStreak, newStreak),
      correct: correct + (isCorrect ? 1 : 0),
      results: [
        ...results,
        {
          questionId: q.id,
          correct: isCorrect,
          awarded: breakdown.awarded,
          timeMs: elapsedMs,
          chosen: optionIndex,
        },
      ],
    });
  },

  timeout: () => {
    const { questions, index, streak, score, bestStreak, correct, results } = get();
    if (get().phase !== 'question') return;
    const q = questions[index];
    if (!q) return;

    set({
      phase: 'reveal',
      chosen: -1,
      lastAwarded: 0,
      score,
      streak: 0,
      bestStreak: Math.max(bestStreak, streak),
      correct,
      results: [
        ...results,
        { questionId: q.id, correct: false, awarded: 0, timeMs: -1, chosen: -1 },
      ],
    });
  },

  next: () => {
    const { questions, index, config } = get();
    const nextIndex = index + 1;
    if (nextIndex >= questions.length) {
      set({ phase: 'finished' });
      return;
    }
    set({
      phase: 'question',
      index: nextIndex,
      ...makeTimings(config.difficulty),
      chosen: null,
      lastAwarded: 0,
    });
  },

  restart: () =>
    set({
      phase: 'setup',
      questions: [],
      index: 0,
      questionStartedAt: 0,
      deadline: 0,
      chosen: null,
      lastAwarded: 0,
      score: 0,
      streak: 0,
      bestStreak: 0,
      correct: 0,
      results: [],
    }),
}));
