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
  /** Serialised set, to hand to another phone through the share sheet. */
  exportJson: () => string;
  /** Merge a set exported elsewhere. Returns what was taken and what was not. */
  importJson: (json: string) => { added: number; skipped: number; error?: string };
}

const CATEGORIES: QuestionCategory[] = ['manga', 'childhood', 'movies', 'openings', 'mix'];
const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard', 'extreme'];

/**
 * Imported data comes from a file a user pasted in: every field is checked
 * before it reaches the question pool.
 */
function parseImported(value: unknown): CustomQuestionInput | null {
  if (typeof value !== 'object' || value === null) return null;
  const q = value as Record<string, unknown>;
  const prompt = typeof q.prompt === 'string' ? q.prompt.trim() : '';
  const options = Array.isArray(q.options)
    ? q.options.filter((o): o is string => typeof o === 'string').map((o) => o.trim())
    : [];
  const correctIndex = typeof q.correctIndex === 'number' ? q.correctIndex : -1;
  const category = CATEGORIES.includes(q.category as QuestionCategory)
    ? (q.category as QuestionCategory)
    : null;
  const difficulty = DIFFICULTIES.includes(q.difficulty as Difficulty)
    ? (q.difficulty as Difficulty)
    : null;

  if (!prompt || !category || !difficulty) return null;
  if (options.length < 2 || options.some((o) => !o)) return null;
  if (correctIndex < 0 || correctIndex >= options.length) return null;

  return {
    category,
    difficulty,
    prompt,
    options,
    correctIndex,
    explanation: typeof q.explanation === 'string' ? q.explanation.trim() : undefined,
  };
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

  exportJson: () =>
    JSON.stringify(
      get().questions.map((q) => ({
        category: q.category,
        difficulty: q.difficulty,
        prompt: q.prompt,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
      })),
      null,
      2,
    ),

  importJson: (json) => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(json);
    } catch {
      return { added: 0, skipped: 0, error: 'Ce n’est pas du JSON valide.' };
    }
    if (!Array.isArray(parsed)) {
      return { added: 0, skipped: 0, error: 'Le fichier doit contenir une liste de questions.' };
    }

    const existing = get().questions;
    // Same wording twice is the same question, whatever its id elsewhere.
    const seen = new Set(existing.map((q) => q.prompt.toLowerCase()));
    const fresh: Question[] = [];
    let skipped = 0;

    for (const item of parsed) {
      const input = parseImported(item);
      if (!input || seen.has(input.prompt.toLowerCase())) {
        skipped++;
        continue;
      }
      seen.add(input.prompt.toLowerCase());
      fresh.push({
        id: uid('custom'),
        category: input.category,
        difficulty: input.difficulty,
        prompt: input.prompt,
        options: input.options,
        correctIndex: input.correctIndex,
        explanation: input.explanation || undefined,
      });
    }

    if (fresh.length > 0) {
      const questions = [...fresh, ...existing];
      set({ questions });
      persist(questions);
    }
    return { added: fresh.length, skipped };
  },
}));
