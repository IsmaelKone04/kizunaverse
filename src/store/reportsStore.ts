import { create } from 'zustand';
import { STORAGE_KEYS, storage } from '@/services';
import type { Question } from '@/types';

export interface QuestionReport {
  questionId: string;
  prompt: string;
  /** The answer the game considers correct, so the report is reviewable later. */
  answer: string;
  at: number;
}

interface ReportsState {
  reports: QuestionReport[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  report: (question: Question) => void;
  clear: () => void;
  exportText: () => string;
}

/**
 * A contested answer always turns up in a party. Nothing let anyone mark it,
 * so the argument was had and then forgotten. The MC flags it in one tap and
 * the list can be reviewed — and the questions fixed — later.
 */
export const useReports = create<ReportsState>()((set, get) => ({
  reports: [],
  hydrated: false,

  hydrate: async () => {
    const reports = await storage.get<QuestionReport[]>(STORAGE_KEYS.reports, []);
    set({ reports, hydrated: true });
  },

  report: (question) => {
    if (get().reports.some((r) => r.questionId === question.id)) return;
    const reports = [
      {
        questionId: question.id,
        prompt: question.prompt,
        answer: question.options[question.correctIndex] ?? '?',
        at: Date.now(),
      },
      ...get().reports,
    ].slice(0, 200);
    set({ reports });
    void storage.set(STORAGE_KEYS.reports, reports);
  },

  clear: () => {
    set({ reports: [] });
    void storage.remove(STORAGE_KEYS.reports);
  },

  exportText: () =>
    get()
      .reports.map(
        (r) =>
          `[${r.questionId}] ${r.prompt}\n  → réponse donnée comme correcte : ${r.answer}`,
      )
      .join('\n\n'),
}));
