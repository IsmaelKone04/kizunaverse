import type { Difficulty, PublicQuestion, QuestionCategory } from './quiz';
import type { LeaderboardEntry, PublicPlayer } from './player';

/** High-level state machine of a game session. */
export type GamePhase =
  | 'idle' // no game
  | 'lobby' // players joining
  | 'countdown' // pre-question 3-2-1 / VS screen
  | 'question' // question on screen, timer running
  | 'reveal' // answer revealed, per-question results
  | 'gage' // a gage (dare) is being shown
  | 'scoreboard' // intermediate ranking between questions
  | 'suddenDeath' // tie-break, mort subite
  | 'finished'; // game over, final podium

export interface GameConfig {
  category: QuestionCategory;
  difficulty: Difficulty;
  /** Number of lives each player starts with. Questions are unlimited. */
  lives: number;
  /** Whether the salon is locked to new joiners. */
  locked: boolean;
  /** Allow late joiners as spectators. */
  allowSpectators: boolean;
  /** Enable gages (dares) on wrong answers / last place. */
  gagesEnabled: boolean;
  /** Enable sudden death on a final tie. */
  suddenDeathEnabled: boolean;
  /** Team mode: players are balanced into teams, scores summed per team. */
  teamMode: boolean;
  /** Number of teams when teamMode is on (2..4). */
  teamCount: number;
}

export const DEFAULT_GAME_CONFIG: GameConfig = {
  category: 'mix',
  difficulty: 'medium',
  lives: 3,
  locked: false,
  allowSpectators: true,
  gagesEnabled: true,
  suddenDeathEnabled: true,
  teamMode: false,
  teamCount: 2,
};

/**
 * Snapshot of the game state broadcast to clients. It is intentionally
 * "public" — it never contains the correct answer of the live question.
 */
export interface GameSnapshot {
  sessionCode: string;
  phase: GamePhase;
  config: GameConfig;
  players: PublicPlayer[];
  /** Sanitized current question (no answer) when phase === 'question' | 'reveal'. */
  question: PublicQuestion | null;
  questionIndex: number;
  questionTotal: number;
  /** Epoch ms when the current question's timer expires. */
  deadline: number | null;
  /** Server epoch ms at snapshot time, for client clock-skew correction. */
  serverNow: number;
  leaderboard: LeaderboardEntry[];
  /** Revealed correct index, only set during 'reveal'/'scoreboard'. */
  revealedCorrectIndex: number | null;
  mvpPlayerId: string | null;
  /** True while a sudden-death tie-break round is in progress. */
  suddenDeath: boolean;
  /** Players in the tie-break duel; empty outside sudden death. */
  suddenDeathIds: string[];
  /** Live progress on the current question — drives the "3/5 ont répondu" cue. */
  answeredCount: number;
  /** Connected players who are expected to answer (spectators excluded). */
  answerableCount: number;
}
