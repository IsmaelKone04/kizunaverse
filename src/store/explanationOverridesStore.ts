import { create } from 'zustand';
import { STORAGE_KEYS, storage } from '@/services';

interface ExplanationOverridesState {
  /** questionId -> player-written explanation. */
  overrides: Record<string, string>;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  set: (questionId: string, text: string) => void;
  remove: (questionId: string) => void;
}

function persist(overrides: Record<string, string>): void {
  void storage.set(STORAGE_KEYS.explanationOverrides, overrides);
}

/**
 * Lets a player fill in (or correct) a question's explanation locally, even
 * for built-in questions the bank ships without one. Read by the host when
 * broadcasting a reveal, so a match hosted from this device benefits too.
 */
export const useExplanationOverrides = create<ExplanationOverridesState>()((set, get) => ({
  overrides: {},
  hydrated: false,

  hydrate: async () => {
    const overrides = await storage.get<Record<string, string>>(
      STORAGE_KEYS.explanationOverrides,
      {},
    );
    set({ overrides, hydrated: true });
  },

  set: (questionId, text) => {
    const trimmed = text.trim();
    const overrides = { ...get().overrides };
    if (trimmed) overrides[questionId] = trimmed;
    else delete overrides[questionId];
    set({ overrides });
    persist(overrides);
  },

  remove: (questionId) => {
    const overrides = { ...get().overrides };
    delete overrides[questionId];
    set({ overrides });
    persist(overrides);
  },
}));

/** Resolve a question's effective explanation: a local override wins, else the bank's own. */
export function resolveExplanation(
  question: { id: string; explanation?: string } | null | undefined,
  overrides: Record<string, string>,
): string | undefined {
  if (!question) return undefined;
  return overrides[question.id] ?? question.explanation;
}
