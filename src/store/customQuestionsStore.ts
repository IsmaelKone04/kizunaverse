import { create } from 'zustand';
import { setCustomQuestions } from '@/data/questions';
import { STORAGE_KEYS, storage } from '@/services';
import type { Difficulty, Question, QuestionCategory } from '@/types';
import { uid } from '@/utils';

export interface CustomQuestionInput {
  category: QuestionCategory;
  difficulty: Difficulty;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

interface CustomQuestionsState {
  questions: Question[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  add: (input: CustomQuestionInput) => void;
  update: (id: string, input: CustomQuestionInput) => void;
  remove: (id: string) => void;
}

function persist(questions: Question[]): void {
  setCustomQuestions(questions);
  void storage.set(STORAGE_KEYS.customQuestions, questions);
}

/** User-created questions, persisted locally and merged into the quiz pool. */
export const useCustomQuestions = create<CustomQuestionsState>()((set, get) => ({
  questions: [],
  hydrated: false,

  hydrate: async () => {
    const questions = await storage.get<Question[]>(STORAGE_KEYS.customQuestions, []);
    setCustomQuestions(questions);
    set({ questions, hydrated: true });
  },

  add: (input) => {
    const q: Question = {
      id: uid('custom'),
      category: input.category,
      difficulty: input.difficulty,
      prompt: input.prompt.trim(),
      options: input.options.map((o) => o.trim()),
      correctIndex: input.correctIndex,
      explanation: input.explanation?.trim() || undefined,
    };
    const questions = [q, ...get().questions];
    set({ questions });
    persist(questions);
  },

  update: (id, input) => {
    const questions = get().questions.map((q) =>
      q.id === id
        ? {
            ...q,
            category: input.category,
            difficulty: input.difficulty,
            prompt: input.prompt.trim(),
            options: input.options.map((o) => o.trim()),
            correctIndex: input.correctIndex,
            explanation: input.explanation?.trim() || undefined,
          }
        : q,
    );
    set({ questions });
    persist(questions);
  },

  remove: (id) => {
    const questions = get().questions.filter((q) => q.id !== id);
    set({ questions });
    persist(questions);
  },
}));
