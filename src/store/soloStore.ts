import { create } from 'zustand';
import { allQuestions, selectQuestions } from '@/data/questions';
import { DIFFICULTY_CONFIG } from '@/types';
import type { Difficulty, Question, QuestionCategory } from '@/types';
import { scoreAnswer } from '@/utils';

/** Lives at the start of a run. One is lost per wrong answer or timeout. */
export const MAX_LIVES = 3;

export interface SoloConfig {
  category: QuestionCategory;
  difficulty: Difficulty;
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
  /** Endless queue: extended in place when the player reaches the end. */
  questions: Question[];
  index: number;
  lives: number;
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
};

/**
 * The clock follows the question, not the run setting. In mix mode the pool is
 * drawn across every difficulty, and an endless run drifts into the neighbouring
 * ones once the requested level is exhausted — and `scoreAnswer` already bills
 * the speed bonus against the question's own duration, so the two must agree.
 */
function makeTimings(difficulty: Difficulty) {
  const now = Date.now();
  return {
    questionStartedAt: now,
    deadline: now + DIFFICULTY_CONFIG[difficulty].durationSec * 1000,
  };
}

/**
 * A whole shuffled pass over the eligible pool. `selectQuestions` returns the
 * requested difficulty first and drifts to the neighbouring ones only once it
 * runs out, which is exactly the curve an endless run wants.
 */
function buildQueue(config: SoloConfig): Question[] {
  const pool = allQuestions();
  const size =
    config.category === 'mix'
      ? pool.length
      : pool.filter((q) => q.category === config.category).length;
  if (size === 0) return [];
  return selectQuestions({
    category: config.category,
    difficulty: config.difficulty,
    count: size,
  });
}

export const useSolo = create<SoloState>()((set, get) => ({
  phase: 'setup',
  config: DEFAULT_CONFIG,
  questions: [],
  index: 0,
  lives: MAX_LIVES,
  questionStartedAt: 0,
  deadline: 0,
  chosen: null,
  lastAwarded: 0,
  score: 0,
  streak: 0,
  bestStreak: 0,
  correct: 0,
  results: [],

  setConfig: (patch) => set((s) => ({ config: { ...s.config, ...patch } })),

  start: () => {
    const { config } = get();
    const queue = buildQueue(config);
    set({
      phase: 'question',
      questions: queue,
      index: 0,
      lives: MAX_LIVES,
      ...makeTimings(queue[0]?.difficulty ?? config.difficulty),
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
    const { questions, index, questionStartedAt, streak, score, bestStreak, correct, results, lives } =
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
      lives: isCorrect ? lives : Math.max(0, lives - 1),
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
    const { questions, index, streak, score, bestStreak, correct, results, lives } = get();
    if (get().phase !== 'question') return;
    const q = questions[index];
    if (!q) return;

    // Letting the clock run out costs a life exactly like a wrong answer:
    // otherwise waiting is strictly safer than guessing.
    set({
      phase: 'reveal',
      chosen: -1,
      lives: Math.max(0, lives - 1),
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
    const { questions, index, config, lives } = get();
    if (lives <= 0) {
      set({ phase: 'finished' });
      return;
    }
    const nextIndex = index + 1;
    // Endless: the run ends on lives, not on a question count. Refill the queue
    // with a fresh shuffle of the same pool when it runs dry.
    let queue = questions;
    if (nextIndex >= queue.length) {
      const refill = buildQueue(config);
      if (refill.length === 0) {
        set({ phase: 'finished' });
        return;
      }
      queue = [...queue, ...refill];
    }
    set({
      phase: 'question',
      questions: queue,
      index: nextIndex,
      ...makeTimings(queue[nextIndex]!.difficulty),
      chosen: null,
      lastAwarded: 0,
    });
  },

  restart: () =>
    set({
      phase: 'setup',
      questions: [],
      index: 0,
      lives: MAX_LIVES,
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
