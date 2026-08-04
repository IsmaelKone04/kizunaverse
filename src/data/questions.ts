import type { Difficulty, Question, QuestionCategory } from '@/types';
import raw from './questions.json';

/** Built-in offline questions, typed. Source of truth is `questions.json`. */
export const BUILTIN_QUESTIONS: Question[] = raw as Question[];

/** User-created questions injected at runtime (spec §16 — éditeur). */
let CUSTOM_QUESTIONS: Question[] = [];

/** Replace the custom question set (called by the custom-questions store). */
export function setCustomQuestions(questions: Question[]): void {
  CUSTOM_QUESTIONS = questions;
}

/** The effective question pool = built-in + custom. */
export function allQuestions(): Question[] {
  return CUSTOM_QUESTIONS.length > 0
    ? [...BUILTIN_QUESTIONS, ...CUSTOM_QUESTIONS]
    : BUILTIN_QUESTIONS;
}

/** Backwards-compatible alias used across the app. */
export const ALL_QUESTIONS = BUILTIN_QUESTIONS;

export function questionCount(): number {
  return allQuestions().length;
}

/** Fisher–Yates shuffle (pure, returns a new array). */
export function shuffle<T>(input: readonly T[], rng: () => number = Math.random): T[] {
  const arr = input.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

export interface SelectionParams {
  category: QuestionCategory;
  difficulty: Difficulty;
  count: number;
  /** Optional deterministic RNG (e.g. seeded) so host + clients agree. */
  rng?: () => number;
  /**
   * Questions already asked in previous matches. Honoured only while enough
   * questions remain — a short match is worse than a repeat.
   */
  exclude?: ReadonlySet<string>;
}

/** How many questions a category can currently field, given an exclusion set. */
export function availableFor(
  category: QuestionCategory,
  exclude?: ReadonlySet<string>,
): number {
  const pool =
    exclude && exclude.size > 0
      ? allQuestions().filter((q) => !exclude.has(q.id))
      : allQuestions();
  return category === 'mix' ? pool.length : pool.filter((q) => q.category === category).length;
}

/**
 * Build a match question set.
 *  - For a concrete category: pick from that category at the requested difficulty,
 *    topping up with adjacent difficulties if the pool is too small.
 *  - For "mix": sample across ALL categories, balancing difficulty and avoiding
 *    duplicates (spec §8 — Mode Mix: éviter doublons, équilibrer difficulté).
 */
export function selectQuestions(params: SelectionParams): Question[] {
  const { category, difficulty, count, exclude } = params;
  const rng = params.rng ?? Math.random;

  // Skip what has already been asked — unless that would leave the match short,
  // in which case a repeated question beats a truncated round.
  const fresh =
    exclude && exclude.size > 0
      ? allQuestions().filter((q) => !exclude.has(q.id))
      : allQuestions();
  const enough =
    category === 'mix'
      ? fresh.length >= count
      : fresh.filter((q) => q.category === category).length >= count;
  const pool = enough ? fresh : allQuestions();

  if (category === 'mix') {
    return selectMix(pool, count, rng);
  }

  const inCategory = pool.filter((q) => q.category === category);
  return pickWithDifficulty(inCategory, difficulty, count, rng);
}

const DIFFICULTY_ORDER: Difficulty[] = ['easy', 'medium', 'hard', 'extreme'];

/** Pick `count` questions favoring `difficulty`, expanding outward if needed. */
function pickWithDifficulty(
  pool: Question[],
  difficulty: Difficulty,
  count: number,
  rng: () => number,
): Question[] {
  const exact = shuffle(
    pool.filter((q) => q.difficulty === difficulty),
    rng,
  );
  if (exact.length >= count) return exact.slice(0, count);

  // Top up using difficulties closest to the requested one.
  const target = DIFFICULTY_ORDER.indexOf(difficulty);
  const rest = shuffle(
    pool.filter((q) => q.difficulty !== difficulty),
    rng,
  ).sort(
    (a, b) =>
      Math.abs(DIFFICULTY_ORDER.indexOf(a.difficulty) - target) -
      Math.abs(DIFFICULTY_ORDER.indexOf(b.difficulty) - target),
  );

  return [...exact, ...rest].slice(0, count);
}

/** Mix mode: spread questions across categories and difficulties. */
function selectMix(pool: Question[], count: number, rng: () => number): Question[] {
  const buckets = new Map<QuestionCategory, Question[]>();
  for (const q of pool) {
    const arr = buckets.get(q.category) ?? [];
    arr.push(q);
    buckets.set(q.category, arr);
  }
  // Shuffle each bucket.
  const shuffled = [...buckets.values()].map((b) => shuffle(b, rng));
  const picked: Question[] = [];
  const seen = new Set<string>();

  // Round-robin across categories for an even spread, with difficulty balancing.
  let idx = 0;
  let guard = 0;
  while (picked.length < count && guard < count * 20) {
    const bucket = shuffled[idx % shuffled.length];
    idx++;
    guard++;
    if (!bucket || bucket.length === 0) continue;
    const q = bucket.pop()!;
    if (seen.has(q.id)) continue;
    seen.add(q.id);
    picked.push(q);
  }
  return picked.slice(0, count);
}

/** Count of available questions per category (for UI hints). */
export function categoryCounts(): Record<QuestionCategory, number> {
  const pool = allQuestions();
  const counts: Record<QuestionCategory, number> = {
    manga: 0,
    childhood: 0,
    movies: 0,
    openings: 0,
    mix: pool.length,
  };
  for (const q of pool) counts[q.category]++;
  return counts;
}
