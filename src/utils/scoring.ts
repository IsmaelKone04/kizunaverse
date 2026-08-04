import { DIFFICULTY_CONFIG, type Difficulty } from '@/types';
import { clamp } from './format';

export interface ScoreInput {
  difficulty: Difficulty;
  /** Milliseconds between the question appearing and the answer landing. */
  elapsedMs: number;
  /** The player's streak *before* this answer. */
  streak: number;
  /** Whether the double-points power-up was armed for this question. */
  doubled: boolean;
}

export interface ScoreBreakdown {
  base: number;
  speedBonus: number;
  streakBonus: number;
  doubled: boolean;
  awarded: number;
}

/** Streak stops paying beyond this many consecutive correct answers. */
export const STREAK_CAP = 5;
/** Points added per streak step. */
export const STREAK_STEP = 25;
/** Answering instantly is worth this fraction of the base score on top. */
export const SPEED_BONUS_RATIO = 0.5;

/**
 * The scoring rule, lifted out of `GameHost.revealAnswer` so it can be read
 * and tested on its own. It is the part of the game most likely to break in
 * silence: nothing on screen says what a wrong number would look like.
 */
export function scoreAnswer({
  difficulty,
  elapsedMs,
  streak,
  doubled,
}: ScoreInput): ScoreBreakdown {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const durationMs = cfg.durationSec * 1000;
  const remainingFrac = clamp(1 - elapsedMs / durationMs, 0, 1);

  const base = cfg.baseScore;
  const speedBonus = Math.round(base * SPEED_BONUS_RATIO * remainingFrac);
  const streakBonus = Math.min(streak, STREAK_CAP) * STREAK_STEP;
  const total = base + speedBonus + streakBonus;

  return {
    base,
    speedBonus,
    streakBonus,
    doubled,
    awarded: doubled ? total * 2 : total,
  };
}
