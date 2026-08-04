import type { GameSnapshot } from './game';
import type { AnswerResult, LeaderboardEntry, PublicPlayer } from './player';
import type { PublicQuestion } from './quiz';

/** Bump when the wire protocol changes incompatibly. */
export const PROTOCOL_VERSION = 1;

/** Messages sent by a player (client) to the host (server). */
export type ClientMessage =
  | {
      type: 'join';
      name: string;
      avatar: string;
      version: number;
      asSpectator?: boolean;
      /**
       * Handed out by the host in `welcome`. Resent on reconnection so the
       * player is matched on identity rather than on their pseudo — two people
       * called "Awa" used to be able to inherit each other's score. Optional,
       * so a client built before this still connects.
       */
      resumeToken?: string;
    }
  | { type: 'answer'; questionId: string; optionIndex: number }
  | { type: 'ready'; ready: boolean }
  | { type: 'chat'; text: string }
  | { type: 'reaction'; emoji: string }
  | { type: 'powerup'; powerup: PowerupKind; questionId: string }
  | { type: 'pong'; ts: number }
  | { type: 'requestState' }
  | { type: 'leave' };

/** Power-ups a player can spend once per match (spec §16 bonus). */
export type PowerupKind = 'fifty' | 'double' | 'freeze';

/** Messages sent by the host (server) to players (clients). */
export type ServerMessage =
  | { type: 'welcome'; playerId: string; snapshot: GameSnapshot; resumeToken?: string }
  | { type: 'snapshot'; snapshot: GameSnapshot }
  | { type: 'players'; players: PublicPlayer[] }
  | { type: 'countdown'; seconds: number; startsAt: number; vs?: [string, string] }
  | {
      type: 'question';
      question: PublicQuestion;
      index: number;
      total: number;
      durationMs: number;
      deadline: number;
      serverNow: number;
      suddenDeath?: boolean;
      /** Players in the tie-break duel, when `suddenDeath` is set. */
      suddenDeathIds?: string[];
    }
  | { type: 'answerAck'; questionId: string }
  /**
   * Broadcast each time someone answers. Lighter than a full snapshot, which
   * would otherwise go out once per player per question.
   */
  | { type: 'progress'; answered: number; answerable: number }
  | {
      type: 'reveal';
      questionId: string;
      correctIndex: number;
      explanation?: string;
      results: AnswerResult[];
      leaderboard: LeaderboardEntry[];
      suddenDeath?: boolean;
    }
  | { type: 'reaction'; from: string; name: string; emoji: string; ts: number }
  | {
      type: 'powerupAck';
      powerup: PowerupKind;
      /** For 'fifty': the two option indices to keep. */
      keepOptions?: number[];
    }
  | { type: 'scoreboard'; leaderboard: LeaderboardEntry[]; mvpPlayerId: string | null }
  | { type: 'gage'; text: string; targetPlayerId: string }
  | { type: 'gameOver'; leaderboard: LeaderboardEntry[]; mvpPlayerId: string | null }
  | { type: 'locked'; locked: boolean }
  | { type: 'kick'; reason: string }
  | { type: 'chat'; from: string; name: string; text: string; ts: number }
  | { type: 'ping'; ts: number }
  | { type: 'error'; code: NetErrorCode; message: string };

export type AnyMessage = ClientMessage | ServerMessage;

export type NetErrorCode =
  | 'VERSION_MISMATCH'
  | 'SESSION_LOCKED'
  | 'NAME_TAKEN'
  | 'GAME_FULL'
  | 'NOT_IN_LOBBY'
  | 'BAD_MESSAGE'
  | 'INTERNAL';

/**
 * Envelope wrapping every message on the wire. `mid` lets the receiver
 * discard duplicates (anti-duplication); `ts` carries the sender clock.
 */
export interface NetEnvelope<T extends AnyMessage = AnyMessage> {
  v: number;
  mid: string;
  ts: number;
  payload: T;
}

export type ConnectionStatus =
  | 'idle'
  | 'starting'
  | 'connecting'
  | 'handshaking'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'
  | 'error';

export interface SessionInfo {
  /** Human session code, e.g. "OTAKU-7281". */
  code: string;
  ip: string;
  port: number;
  /** Payload encoded into the QR code (parsed by `parseSessionUri`). */
  uri: string;
}
