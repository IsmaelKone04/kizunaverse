/**
 * Quiz domain types — questions, categories, difficulties.
 * These mirror the structure stored in `src/data/questions.json`.
 */

export type QuestionCategory =
  | 'manga' // Mangas / Animés
  | 'childhood' // Séries d'enfance
  | 'movies' // Films & Séries
  | 'openings' // Openings & Génériques (blind test)
  | 'mix'; // Mode Mix (mélange aléatoire)

export type Difficulty = 'easy' | 'medium' | 'hard' | 'extreme';

/**
 * Theme key used to drive the dynamic visual theme of the app.
 * Each key maps to a palette in `src/themes`.
 */
export type ThemeKey =
  | 'default'
  | 'naruto'
  | 'onepiece'
  | 'dragonball'
  | 'bleach'
  | 'jjk'
  | 'demonslayer'
  | 'snk'
  | 'sololeveling'
  | 'deathnote'
  | 'harrypotter'
  | 'marvel'
  | 'starwars'
  | 'horror'
  | 'pokemon'
  | 'childhood'
  | 'movies'
  | 'openings';

/** A full question as stored locally, including the answer. Never sent to players. */
export interface Question {
  id: string;
  category: QuestionCategory;
  difficulty: Difficulty;
  /** Drives dynamic theming when this question is on screen. */
  theme?: ThemeKey;
  prompt: string;
  /** Answer options, 2 to 4 entries. */
  options: string[];
  /** Index into `options` of the correct answer. */
  correctIndex: number;
  /** Shown during the reveal phase. */
  explanation?: string;
  /** For the "openings" blind-test category: key of a local audio asset. */
  audio?: string;
  tags?: string[];
}

/** A question safe to broadcast to players: the correct answer is stripped out. */
export interface PublicQuestion {
  id: string;
  category: QuestionCategory;
  difficulty: Difficulty;
  theme?: ThemeKey;
  prompt: string;
  options: string[];
  audio?: string;
}

export const CATEGORY_LABELS: Record<QuestionCategory, string> = {
  manga: 'Mangas / Animés',
  childhood: "Séries d'enfance",
  movies: 'Films & Séries',
  openings: 'Openings & Génériques',
  mix: 'Mode Mix',
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: 'Facile',
  medium: 'Moyen',
  hard: 'Difficile',
  extreme: 'Extrême',
};

/**
 * Per-difficulty timer (seconds) and base score. Difficulty influences timer + scoring.
 *
 * The clock still shortens as the difficulty rises — that pressure is the point —
 * but every level now clears its own reading time. A prompt plus four options runs
 * to about 140 characters at `extreme`, roughly eight seconds of careful reading,
 * so the previous ten seconds left almost nothing for actually thinking.
 */
export const DIFFICULTY_CONFIG: Record<
  Difficulty,
  { durationSec: number; baseScore: number; color: string }
> = {
  easy: { durationSec: 30, baseScore: 100, color: '#3DDC97' },
  medium: { durationSec: 26, baseScore: 150, color: '#F2C14E' },
  hard: { durationSec: 23, baseScore: 220, color: '#F2784B' },
  extreme: { durationSec: 20, baseScore: 320, color: '#FF4D6D' },
};

export function toPublicQuestion(q: Question): PublicQuestion {
  return {
    id: q.id,
    category: q.category,
    difficulty: q.difficulty,
    theme: q.theme,
    prompt: q.prompt,
    options: q.options,
    audio: q.audio,
  };
}
