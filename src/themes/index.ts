import type { PublicQuestion, Question, QuestionCategory, ThemeKey } from '@/types';
import { THEMES } from './themes';
import type { Theme } from './types';

export * from './types';
export { THEMES };

export function getTheme(key: ThemeKey | undefined | null): Theme {
  if (key && THEMES[key]) return THEMES[key];
  return THEMES.default;
}

/** Fallback theme to use for a category when a question has no explicit theme. */
const CATEGORY_THEME: Record<QuestionCategory, ThemeKey> = {
  manga: 'default',
  childhood: 'childhood',
  movies: 'movies',
  openings: 'openings',
  mix: 'default',
};

/** Resolve which theme should be active for a given question. */
export function themeForQuestion(
  q: Question | PublicQuestion | null | undefined,
): Theme {
  if (!q) return THEMES.default;
  if (q.theme && THEMES[q.theme]) return THEMES[q.theme];
  return getTheme(CATEGORY_THEME[q.category]);
}

export function themeForCategory(category: QuestionCategory): Theme {
  return getTheme(CATEGORY_THEME[category]);
}
