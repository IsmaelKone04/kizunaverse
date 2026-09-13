/** Player domain types. */

export interface Player {
  /** Stable id assigned by the host on join. */
  id: string;
  name: string;
  /** Avatar id (see `src/constants/avatars`). */
  avatar: string;
  isHost: boolean;
  isReady: boolean;
  /** Spectators watch without answering (mode spectateur). */
  isSpectator: boolean;
  /** Team id in team mode (1..N); 0 means no team (free-for-all). */
  team: number;
  score: number;
  /** Current consecutive-correct streak (combos / séries de victoires). */
  streak: number;
  /** Best streak reached this game. */
  bestStreak: number;
  /** Number of correct answers this game. */
  correct: number;
  /** Remaining lives this match. */
  lives: number;
  /** Round-trip latency in ms (heartbeat). */
  ping: number;
  connected: boolean;
  /** Epoch ms of last received message — used to detect drops. */
  lastSeen: number;
  /** Secret handed to this player so a reconnection can prove who it is. */
  resumeToken: string;
}

/** Player view safe to broadcast (no internal-only fields differ today, kept for clarity). */
export interface PublicPlayer {
  id: string;
  name: string;
  avatar: string;
  isHost: boolean;
  isReady: boolean;
  isSpectator: boolean;
  team: number;
  score: number;
  streak: number;
  lives: number;
  ping: number;
  connected: boolean;
}

export interface LeaderboardEntry {
  playerId: string;
  name: string;
  avatar: string;
  team: number;
  score: number;
  rank: number;
  correct: number;
  bestStreak: number;
}

/** Per-player outcome for a single question, sent at reveal time. */
export interface AnswerResult {
  playerId: string;
  optionIndex: number | null;
  correct: boolean;
  /** Points awarded for this question (speed + difficulty + streak bonus). */
  awarded: number;
  /** Time taken to answer in ms (null if no answer). */
  timeMs: number | null;
  /**
   * How `awarded` was built. Optional so a host running an older build stays
   * compatible; shown to the player so the scoring rules stop being invisible.
   */
  base?: number;
  speedBonus?: number;
  streakBonus?: number;
  doubled?: boolean;
}

export function toPublicPlayer(p: Player): PublicPlayer {
  return {
    id: p.id,
    name: p.name,
    avatar: p.avatar,
    isHost: p.isHost,
    isReady: p.isReady,
    isSpectator: p.isSpectator,
    team: p.team,
    score: p.score,
    streak: p.streak,
    lives: p.lives,
    ping: p.ping,
    connected: p.connected,
  };
}
