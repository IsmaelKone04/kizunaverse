import { CONNECTION_TIMEOUT_MS, HEARTBEAT_INTERVAL_MS, MAX_PLAYERS } from '@/constants';
import { randomGage } from '@/constants/gages';
import { allQuestions, selectQuestions, shuffle } from '@/data/questions';
import type {
  AnswerResult,
  ClientMessage,
  GameConfig,
  GamePhase,
  GameSnapshot,
  LeaderboardEntry,
  Player,
  Question,
  ServerMessage,
  SessionInfo,
} from '@/types';
import { DIFFICULTY_CONFIG, PROTOCOL_VERSION, toPublicPlayer, toPublicQuestion } from '@/types';
import { clamp, generateSessionCode, makeSessionInfo, scoreAnswer, uid } from '@/utils';
// Direct file import (not the `@/store` barrel) to avoid a cycle: the barrel
// pulls in hostStore/clientStore, which import this module.
import { resolveExplanation, useExplanationOverrides } from '@/store/explanationOverridesStore';
import { DedupTracker, decodeMessage, encodeMessage } from './protocol';
import { findFreePort, getHostAdvertiseIp } from './discovery';
import { createWebSocketServer, type WSConnection, type WSServerHandle } from './ws-server';

export interface HostListeners {
  /** Fired whenever the public game state changes. */
  onSnapshot: (snapshot: GameSnapshot) => void;
  onChat: (msg: { from: string; name: string; text: string; ts: number }) => void;
  onReaction: (msg: { from: string; name: string; emoji: string; ts: number }) => void;
  onGage: (text: string, targetPlayerId: string) => void;
  /** Per-question outcome, so the MC screen can show what everyone answered. */
  onReveal: (data: {
    questionId: string;
    correctIndex: number;
    results: AnswerResult[];
  }) => void;
  onStatus: (status: 'idle' | 'starting' | 'connected' | 'error', detail?: string) => void;
}

interface HostConn {
  conn: WSConnection;
  playerId: string | null;
  dedup: DedupTracker;
  lastSeen: number;
}

/**
 * GameHost owns the authoritative game state for a session (the MC / Hôte).
 * It runs the WebSocket server, manages players, drives the quiz state
 * machine, scores answers, and keeps everyone synchronized in real time.
 */
export class GameHost {
  private listeners: HostListeners;
  private server: WSServerHandle | null = null;
  private session: SessionInfo | null = null;

  private conns = new Map<string, HostConn>();
  private players = new Map<string, Player>();
  /** playerId -> current connId */
  private playerConn = new Map<string, string>();

  private config: GameConfig | null = null;
  private phase: GamePhase = 'idle';
  private match: Question[] = [];
  private questionIndex = -1;
  private questionStart = 0;
  private deadline: number | null = null;
  private revealedCorrectIndex: number | null = null;
  private mvpPlayerId: string | null = null;

  // Sudden death (tie-break) state.
  private suddenDeath = false;
  private suddenDeathIds: string[] = [];
  private usedQuestionIds = new Set<string>();
  // Power-ups spent this match: playerId -> set of used powerups.
  private powerupsUsed = new Map<string, Set<string>>();
  // Double-points armed for the current question: set of playerIds.
  private doubleArmed = new Set<string>();

  /** answers for the current question: playerId -> { optionIndex, at } */
  private answers = new Map<string, { optionIndex: number; at: number }>();

  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private questionTimer: ReturnType<typeof setTimeout> | null = null;
  private countdownTimer: ReturnType<typeof setTimeout> | null = null;
  private paused = false;
  private pausedRemainingMs = 0;

  /**
   * Auto-MC: the host phone drives the round on its own so the person holding
   * it can play too. It only ever schedules what the MC would have tapped —
   * any manual command still wins, and turning it off stops it at once.
   */
  private autoMc = false;
  private autoTimer: ReturnType<typeof setTimeout> | null = null;
  /** Questions asked in previous matches, to avoid asking them again. */
  private seenQuestionIds: ReadonlySet<string> = new Set();

  constructor(listeners: HostListeners) {
    this.listeners = listeners;
  }

  // ---------------------------------------------------------------------------
  // Lifecycle
  // ---------------------------------------------------------------------------

  async start(config: GameConfig): Promise<SessionInfo> {
    this.listeners.onStatus('starting');

    // Android hotspot interfaces sometimes need a moment to become available
    // after the hotspot toggle — retry up to 3 times before giving up.
    let ip = '0.0.0.0';
    for (let attempt = 0; attempt < 3 && ip === '0.0.0.0'; attempt++) {
      if (attempt > 0) await new Promise<void>((r) => setTimeout(r, 1500));
      ip = await getHostAdvertiseIp();
    }
    if (ip === '0.0.0.0') {
      throw new Error(
        'Aucune adresse réseau utilisable. Activez le partage de connexion (hotspot) de ce téléphone, puis relancez le salon.',
      );
    }

    this.config = config;
    this.phase = 'lobby';
    const port = await findFreePort();
    this.session = makeSessionInfo(ip, port, generateSessionCode());

    this.server = await createWebSocketServer(port, (conn) => this.onConnection(conn));

    this.startHeartbeat();
    this.listeners.onStatus('connected');
    this.emitSnapshot();
    return this.session;
  }

  stop(): void {
    this.clearTimers();
    for (const c of this.conns.values()) c.conn.close();
    this.conns.clear();
    this.players.clear();
    this.playerConn.clear();
    this.server?.close();
    this.server = null;
    this.phase = 'idle';
    this.match = [];
    this.questionIndex = -1;
    this.emitSnapshot();
    this.listeners.onStatus('idle');
  }

  getSessionInfo(): SessionInfo | null {
    return this.session;
  }

  /** The full current question, including the answer — for the MC screen only. */
  getCurrentFullQuestion(): Question | null {
    return this.match[this.questionIndex] ?? null;
  }

  // ---------------------------------------------------------------------------
  // Connection handling
  // ---------------------------------------------------------------------------

  private onConnection(conn: WSConnection): void {
    const hostConn: HostConn = {
      conn,
      playerId: null,
      dedup: new DedupTracker(),
      lastSeen: Date.now(),
    };
    this.conns.set(conn.id, hostConn);

    conn.onMessage = (text) => this.onMessage(hostConn, text);
    conn.onClose = () => this.onConnClose(hostConn);
  }

  private onConnClose(hostConn: HostConn): void {
    this.conns.delete(hostConn.conn.id);
    if (hostConn.playerId) {
      const player = this.players.get(hostConn.playerId);
      if (player) {
        player.connected = false;
        // Keep the player record for a grace period so they can reconnect
        // and restore their score (reprise après perte réseau).
      }
      if (this.playerConn.get(hostConn.playerId) === hostConn.conn.id) {
        this.playerConn.delete(hostConn.playerId);
      }
      this.broadcastPlayers();
      this.emitSnapshot();
    }
  }

  private onMessage(hostConn: HostConn, text: string): void {
    const env = decodeMessage(text);
    if (!env) return;
    if (!hostConn.dedup.accept(env.mid)) return; // drop duplicate
    hostConn.lastSeen = Date.now();
    const player = hostConn.playerId ? this.players.get(hostConn.playerId) : null;
    if (player) player.lastSeen = Date.now();

    this.handleClientMessage(hostConn, env.payload as ClientMessage);
  }

  private handleClientMessage(hostConn: HostConn, msg: ClientMessage): void {
    switch (msg.type) {
      case 'join':
        this.handleJoin(hostConn, msg);
        return;
      case 'answer':
        this.handleAnswer(hostConn, msg);
        return;
      case 'ready':
        this.withPlayer(hostConn, (p) => {
          p.isReady = msg.ready;
          this.broadcastPlayers();
        });
        return;
      case 'chat':
        this.withPlayer(hostConn, (p) => {
          const clean = msg.text.slice(0, 160).trim();
          if (clean) this.relayChat(p.id, p.name, clean);
        });
        return;
      case 'reaction':
        this.withPlayer(hostConn, (p) => {
          const emoji = msg.emoji.slice(0, 8);
          if (!emoji) return;
          const ts = Date.now();
          this.broadcast({ type: 'reaction', from: p.id, name: p.name, emoji, ts });
          this.listeners.onReaction({ from: p.id, name: p.name, emoji, ts });
        });
        return;
      case 'powerup':
        this.handlePowerup(hostConn, msg);
        return;
      case 'pong': {
        const player = hostConn.playerId ? this.players.get(hostConn.playerId) : null;
        if (player) {
          player.ping = clamp(Date.now() - msg.ts, 0, 9999);
          player.connected = true;
        }
        return;
      }
      case 'requestState':
        this.sendTo(hostConn, { type: 'snapshot', snapshot: this.buildSnapshot() });
        return;
      case 'leave':
        hostConn.conn.close();
        return;
    }
  }

  private handleJoin(
    hostConn: HostConn,
    msg: Extract<ClientMessage, { type: 'join' }>,
  ): void {
    if (msg.version !== PROTOCOL_VERSION) {
      this.sendTo(hostConn, {
        type: 'error',
        code: 'VERSION_MISMATCH',
        message: 'Version de protocole incompatible. Mettez à jour KizunaVerse.',
      });
      hostConn.conn.close();
      return;
    }

    const name = msg.name.slice(0, 18).trim() || 'Joueur';

    // Reconnection. A token proves identity; matching on the pseudo is only a
    // fallback for clients built before tokens existed, and is exactly what
    // let two players called "Awa" inherit each other's score.
    const disconnected = [...this.players.values()].filter((p) => !p.connected);
    const existing = msg.resumeToken
      ? disconnected.find((p) => p.resumeToken === msg.resumeToken)
      : disconnected.find((p) => p.name.toLowerCase() === name.toLowerCase());

    let player: Player;
    if (existing) {
      player = existing;
      player.connected = true;
      player.avatar = msg.avatar || player.avatar;
    } else {
      // A locked salon blocks NEW joiners (reconnection is always allowed). If
      // spectators are permitted, the joiner is admitted as a spectator instead.
      const blockedByLock = this.config?.locked === true;
      if (blockedByLock && !this.config?.allowSpectators) {
        this.sendTo(hostConn, {
          type: 'error',
          code: 'SESSION_LOCKED',
          message: 'Le salon est verrouillé.',
        });
        hostConn.conn.close();
        return;
      }
      if (this.players.size >= MAX_PLAYERS) {
        this.sendTo(hostConn, {
          type: 'error',
          code: 'GAME_FULL',
          message: 'Partie complète.',
        });
        hostConn.conn.close();
        return;
      }
      // A joiner becomes a spectator if they asked for it, if they arrive
      // mid-game (late joiners watch until the next match), or if the salon
      // is locked but still admits spectators.
      const spectator = msg.asSpectator === true || this.phase !== 'lobby' || blockedByLock;
      player = {
        id: uid('p'),
        name,
        avatar: msg.avatar || 'fox',
        isHost: false,
        isReady: false,
        isSpectator: spectator,
        team: 0,
        score: 0,
        streak: 0,
        bestStreak: 0,
        correct: 0,
        lives: this.config?.lives ?? 0,
        ping: 0,
        connected: true,
        lastSeen: Date.now(),
        resumeToken: uid('rt'),
      };
      this.players.set(player.id, player);
    }

    hostConn.playerId = player.id;
    this.playerConn.set(player.id, hostConn.conn.id);

    this.sendTo(hostConn, {
      type: 'welcome',
      playerId: player.id,
      snapshot: this.buildSnapshot(),
      resumeToken: player.resumeToken,
    });
    this.broadcastPlayers();
    this.emitSnapshot();
  }

  private handleAnswer(
    hostConn: HostConn,
    msg: Extract<ClientMessage, { type: 'answer' }>,
  ): void {
    if (this.phase !== 'question') return;
    const player = hostConn.playerId ? this.players.get(hostConn.playerId) : null;
    if (!player || player.isSpectator) return;
    const q = this.match[this.questionIndex];
    if (!q || q.id !== msg.questionId) return;
    // First answer only (anti double-count).
    if (this.answers.has(player.id)) return;
    if (msg.optionIndex < 0 || msg.optionIndex >= q.options.length) return;

    this.answers.set(player.id, { optionIndex: msg.optionIndex, at: Date.now() });
    this.sendTo(hostConn, { type: 'answerAck', questionId: q.id });

    // Everyone gets to see the room fill up — that is where the suspense of a
    // party quiz lives ("il ne reste que toi !").
    const active = this.activePlayers();
    this.broadcast({
      type: 'progress',
      answered: this.answeredCount(),
      answerable: active.length,
    });
    this.emitSnapshot();

    // Auto-reveal early if every active player has answered.
    if (active.length > 0 && active.every((p) => this.answers.has(p.id))) {
      this.revealAnswer();
    }
  }

  /** Answers received from players still expected to answer. */
  private answeredCount(): number {
    return this.activePlayers().filter((p) => this.answers.has(p.id)).length;
  }

  // ---------------------------------------------------------------------------
  // MC commands (called from the host UI)
  // ---------------------------------------------------------------------------

  startMatch(): void {
    if (!this.config) return;
    if (this.phase !== 'lobby' && this.phase !== 'finished') return;
    // Draw a large pool; the actual end condition is lives, not question count.
    this.match = selectQuestions({
      category: this.config.category,
      difficulty: this.config.difficulty,
      count: 50,
      exclude: this.seenQuestionIds,
    });
    if (this.match.length === 0) return;
    // Reset scores & per-match state.
    for (const p of this.players.values()) {
      p.score = 0;
      p.streak = 0;
      p.bestStreak = 0;
      p.correct = 0;
      p.lives = this.config.lives;
      // Readiness is per-match: it is what players toggle in the lobby, and
      // again on the end screen to say they are up for another round.
      p.isReady = false;
    }
    // Team assignment (round-robin balance) when team mode is on.
    if (this.config.teamMode) {
      const n = clamp(this.config.teamCount, 2, 4);
      let t = 0;
      for (const p of this.players.values()) {
        if (p.isSpectator) {
          p.team = 0;
          continue;
        }
        p.team = (t % n) + 1;
        t++;
      }
    } else {
      for (const p of this.players.values()) p.team = 0;
    }
    this.questionIndex = -1;
    this.mvpPlayerId = null;
    this.suddenDeath = false;
    this.suddenDeathIds = [];
    this.usedQuestionIds = new Set(this.match.map((q) => q.id));
    this.powerupsUsed.clear();
    this.doubleArmed.clear();
    this.goCountdown(() => this.nextQuestion(), this.topTwoNames());
  }

  nextQuestion(): void {
    if (!this.config) return;
    this.clearQuestionTimer();
    this.clearAutoTimer();

    // Lives mode: end when every non-spectator player is out of lives.
    const anyLivesLeft = [...this.players.values()].some(
      (p) => !p.isSpectator && p.lives > 0,
    );
    if (!anyLivesLeft) {
      this.goFinished();
      return;
    }

    this.questionIndex++;
    if (this.questionIndex >= this.match.length) {
      this.goFinished();
      return;
    }
    const q = this.match[this.questionIndex]!;
    this.answers.clear();
    this.doubleArmed.clear();
    this.revealedCorrectIndex = null;
    this.phase = 'question';
    this.paused = false;

    const durationMs = DIFFICULTY_CONFIG[q.difficulty].durationSec * 1000;
    this.questionStart = Date.now();
    this.deadline = this.questionStart + durationMs;

    this.broadcast({
      type: 'question',
      question: toPublicQuestion(q),
      index: this.questionIndex,
      total: this.match.length,
      durationMs,
      deadline: this.deadline,
      serverNow: Date.now(),
    });
    this.emitSnapshot();

    this.questionTimer = setTimeout(() => this.revealAnswer(), durationMs + 200);
  }

  revealAnswer(): void {
    if (this.phase !== 'question') return;
    if (this.suddenDeath) {
      this.resolveSuddenDeath();
      return;
    }
    this.clearQuestionTimer();
    const q = this.match[this.questionIndex];
    if (!q) return;
    this.phase = 'reveal';
    this.revealedCorrectIndex = q.correctIndex;

    const results: AnswerResult[] = [];
    for (const p of this.players.values()) {
      if (p.isSpectator) continue;
      const ans = this.answers.get(p.id);
      const correct = !!ans && ans.optionIndex === q.correctIndex;
      let awarded = 0;
      let base = 0;
      let speedBonus = 0;
      let streakBonus = 0;
      let doubled = false;
      if (correct && ans) {
        const breakdown = scoreAnswer({
          difficulty: q.difficulty,
          elapsedMs: ans.at - this.questionStart,
          streak: p.streak,
          doubled: this.doubleArmed.has(p.id),
        });
        base = breakdown.base;
        speedBonus = breakdown.speedBonus;
        streakBonus = breakdown.streakBonus;
        doubled = breakdown.doubled;
        awarded = breakdown.awarded;
        p.score += awarded;
        p.streak += 1;
        p.bestStreak = Math.max(p.bestStreak, p.streak);
        p.correct += 1;
      } else {
        p.streak = 0;
        p.lives = Math.max(0, p.lives - 1);
      }
      results.push({
        playerId: p.id,
        optionIndex: ans ? ans.optionIndex : null,
        correct,
        awarded,
        timeMs: ans ? ans.at - this.questionStart : null,
        base,
        speedBonus,
        streakBonus,
        doubled,
      });
    }
    this.doubleArmed.clear();

    this.broadcast({
      type: 'reveal',
      questionId: q.id,
      correctIndex: q.correctIndex,
      explanation: resolveExplanation(q, useExplanationOverrides.getState().overrides),
      results,
      leaderboard: this.buildLeaderboard(),
    });
    this.listeners.onReveal({ questionId: q.id, correctIndex: q.correctIndex, results });
    this.emitSnapshot();
    this.scheduleAuto();
  }

  /** Handle a power-up spend request (50/50, double points, time extension). */
  private handlePowerup(
    hostConn: HostConn,
    msg: Extract<ClientMessage, { type: 'powerup' }>,
  ): void {
    if (this.phase !== 'question') return;
    const player = hostConn.playerId ? this.players.get(hostConn.playerId) : null;
    if (!player || player.isSpectator) return;
    const q = this.match[this.questionIndex];
    if (!q || q.id !== msg.questionId) return;

    const used = this.powerupsUsed.get(player.id) ?? new Set<string>();
    if (used.has(msg.powerup)) return; // one use per type per match
    used.add(msg.powerup);
    this.powerupsUsed.set(player.id, used);

    if (msg.powerup === 'fifty') {
      // Keep the correct answer + one random wrong option.
      const wrong = q.options
        .map((_, i) => i)
        .filter((i) => i !== q.correctIndex);
      const keepWrong = shuffle(wrong)[0] ?? q.correctIndex;
      const keep = [q.correctIndex, keepWrong].sort((a, b) => a - b);
      this.sendTo(hostConn, { type: 'powerupAck', powerup: 'fifty', keepOptions: keep });
    } else if (msg.powerup === 'double') {
      this.doubleArmed.add(player.id);
      this.sendTo(hostConn, { type: 'powerupAck', powerup: 'double' });
    } else if (msg.powerup === 'freeze') {
      // Time extension: grant +5s to the current question for everyone.
      if (this.deadline) {
        this.deadline += 5000;
        this.clearQuestionTimer();
        const remaining = Math.max(0, this.deadline - Date.now());
        this.questionTimer = setTimeout(() => this.revealAnswer(), remaining + 200);
        this.broadcast({ type: 'snapshot', snapshot: this.buildSnapshot() });
      }
      this.sendTo(hostConn, { type: 'powerupAck', powerup: 'freeze' });
    }
  }

  showScoreboard(): void {
    this.clearAutoTimer();
    this.phase = 'scoreboard';
    this.broadcast({
      type: 'scoreboard',
      leaderboard: this.buildLeaderboard(),
      mvpPlayerId: this.topPlayerId(),
    });
    this.emitSnapshot();
    this.scheduleAuto();
  }

  launchGage(targetPlayerId?: string): void {
    if (!this.config?.gagesEnabled) return;
    // The MC stepping in stops the automatic chain until they hand it back.
    this.clearAutoTimer();
    const q = this.match[this.questionIndex];
    const difficulty = q?.difficulty ?? this.config.difficulty;
    // Default target = last place among active players.
    const target = targetPlayerId ?? this.lastPlayerId();
    if (!target) return;
    const text = randomGage(difficulty);
    this.phase = 'gage';
    this.broadcast({ type: 'gage', text, targetPlayerId: target });
    this.listeners.onGage(text, target);
    this.emitSnapshot();
  }

  /** How long the reveal stays on screen before auto-MC moves on. */
  private static readonly AUTO_REVEAL_MS = 6500;
  /** How long the intermediate leaderboard stays up. */
  private static readonly AUTO_SCOREBOARD_MS = 6000;
  /** Auto-MC pauses on the leaderboard every this many questions. */
  private static readonly AUTO_SCOREBOARD_EVERY = 5;

  /** Questions already asked in earlier matches, excluded from the next draw. */
  setSeenQuestions(ids: Iterable<string>): void {
    this.seenQuestionIds = new Set(ids);
  }

  isAutoMc(): boolean {
    return this.autoMc;
  }

  setAutoMc(on: boolean): void {
    this.autoMc = on;
    this.clearAutoTimer();
    if (on) this.scheduleAuto();
    this.emitSnapshot();
  }

  /**
   * Skip the live question without scoring it. Only valid while it is running:
   * once revealed, the points are already awarded and there is nothing to skip.
   */
  skipQuestion(): void {
    if (this.phase !== 'question' || this.suddenDeath) return;
    this.clearQuestionTimer();
    this.clearAutoTimer();
    this.answers.clear();
    this.doubleArmed.clear();
    this.relayChat('host', 'MC', 'Question passée — aucun point compté.');
    this.nextQuestion();
  }

  private scheduleAuto(): void {
    this.clearAutoTimer();
    if (!this.autoMc) return;

    if (this.phase === 'reveal') {
      this.autoTimer = setTimeout(() => {
        const asked = this.questionIndex + 1;
        const more = asked < this.match.length;
        if (more && asked % GameHost.AUTO_SCOREBOARD_EVERY === 0) {
          this.showScoreboard();
        } else {
          this.nextQuestion();
        }
      }, GameHost.AUTO_REVEAL_MS);
    } else if (this.phase === 'scoreboard') {
      this.autoTimer = setTimeout(() => this.nextQuestion(), GameHost.AUTO_SCOREBOARD_MS);
    }
  }

  togglePause(): void {
    if (this.phase !== 'question') return;
    // Pausing is the MC taking the wheel back; auto-MC must not fire under it.
    this.clearAutoTimer();
    if (!this.paused) {
      this.paused = true;
      this.pausedRemainingMs = Math.max(0, (this.deadline ?? Date.now()) - Date.now());
      this.clearQuestionTimer();
    } else {
      this.paused = false;
      this.deadline = Date.now() + this.pausedRemainingMs;
      this.questionStart = this.deadline - DIFFICULTY_CONFIG[this.match[this.questionIndex]!.difficulty].durationSec * 1000;
      this.questionTimer = setTimeout(() => this.revealAnswer(), this.pausedRemainingMs + 200);
    }
    this.emitSnapshot();
  }

  kick(playerId: string): void {
    const connId = this.playerConn.get(playerId);
    if (connId) {
      const hc = this.conns.get(connId);
      if (hc) {
        this.sendTo(hc, { type: 'kick', reason: 'Expulsé par l’hôte.' });
        hc.conn.close();
      }
    }
    this.players.delete(playerId);
    this.playerConn.delete(playerId);
    this.broadcastPlayers();
    this.emitSnapshot();
  }

  setLocked(locked: boolean): void {
    if (!this.config) return;
    this.config.locked = locked;
    this.broadcast({ type: 'locked', locked });
    this.emitSnapshot();
  }

  sendChat(text: string): void {
    const clean = text.slice(0, 160).trim();
    if (clean) this.relayChat('host', 'MC', clean);
  }

  // ---------------------------------------------------------------------------
  // State machine helpers
  // ---------------------------------------------------------------------------

  private goCountdown(then: () => void, vs?: [string, string]): void {
    this.phase = 'countdown';
    this.emitSnapshot();
    const seconds = 3;
    this.broadcast({ type: 'countdown', seconds, startsAt: Date.now(), vs });
    this.clearCountdown();
    this.countdownTimer = setTimeout(then, seconds * 1000);
  }

  /**
   * Called when the question set is exhausted. If sudden death is enabled and
   * there is a tie for first place, run extra tie-break questions; otherwise
   * finalize the game.
   */
  private goFinished(): void {
    this.clearQuestionTimer();
    const lb = this.buildLeaderboard();
    const topScore = lb[0]?.score ?? 0;
    const tied = lb.filter((e) => e.score === topScore);

    if (
      this.config?.suddenDeathEnabled &&
      topScore > 0 &&
      tied.length >= 2 &&
      this.hasUnusedQuestion()
    ) {
      this.suddenDeath = true;
      this.suddenDeathIds = tied.map((e) => e.playerId);
      this.goCountdown(() => this.suddenDeathQuestion(), this.tiedNames());
      return;
    }
    this.finalizeGame();
  }

  private finalizeGame(): void {
    this.clearTimers();
    this.startHeartbeat(); // keep the connection alive after the match
    this.suddenDeath = false;
    this.phase = 'finished';
    this.mvpPlayerId = this.topPlayerId();
    this.revealedCorrectIndex = null;
    this.deadline = null;
    this.broadcast({
      type: 'gameOver',
      leaderboard: this.buildLeaderboard(),
      mvpPlayerId: this.mvpPlayerId,
    });
    this.emitSnapshot();
  }

  // ---------------------------------------------------------------------------
  // Sudden death (tie-break)
  // ---------------------------------------------------------------------------

  private suddenDeathQuestion(): void {
    const q = this.pickUnusedQuestion();
    if (!q) {
      this.finalizeGame();
      return;
    }
    this.usedQuestionIds.add(q.id);
    this.match.push(q);
    this.questionIndex = this.match.length - 1;
    this.answers.clear();
    this.doubleArmed.clear();
    this.revealedCorrectIndex = null;
    this.phase = 'question';
    this.paused = false;

    const durationMs = DIFFICULTY_CONFIG[q.difficulty].durationSec * 1000;
    this.questionStart = Date.now();
    this.deadline = this.questionStart + durationMs;

    this.broadcast({
      type: 'question',
      question: toPublicQuestion(q),
      index: this.questionIndex,
      total: this.match.length,
      durationMs,
      deadline: this.deadline,
      serverNow: Date.now(),
      suddenDeath: true,
      suddenDeathIds: this.suddenDeathIds,
    });
    this.emitSnapshot();
    this.questionTimer = setTimeout(() => this.revealAnswer(), durationMs + 200);
  }

  private resolveSuddenDeath(): void {
    this.clearQuestionTimer();
    const q = this.match[this.questionIndex];
    if (!q) return;
    this.phase = 'reveal';
    this.revealedCorrectIndex = q.correctIndex;

    const results: AnswerResult[] = [];
    const correctTied: { id: string; at: number }[] = [];
    for (const p of this.players.values()) {
      if (p.isSpectator) continue;
      const ans = this.answers.get(p.id);
      const isTied = this.suddenDeathIds.includes(p.id);
      const correct = !!ans && ans.optionIndex === q.correctIndex && isTied;
      if (correct && ans) correctTied.push({ id: p.id, at: ans.at });
      results.push({
        playerId: p.id,
        optionIndex: ans ? ans.optionIndex : null,
        correct,
        awarded: 0,
        timeMs: ans ? ans.at - this.questionStart : null,
      });
    }

    let decided = false;
    if (correctTied.length > 0) {
      // Fastest correct tied player wins the tie-break.
      correctTied.sort((a, b) => a.at - b.at);
      const winner = this.players.get(correctTied[0]!.id);
      if (winner) {
        winner.score += 1;
        winner.correct += 1;
      }
      decided = true;
    }

    this.broadcast({
      type: 'reveal',
      questionId: q.id,
      correctIndex: q.correctIndex,
      explanation: resolveExplanation(q, useExplanationOverrides.getState().overrides),
      results,
      leaderboard: this.buildLeaderboard(),
      suddenDeath: true,
    });
    this.listeners.onReveal({ questionId: q.id, correctIndex: q.correctIndex, results });
    this.emitSnapshot();

    if (decided || !this.hasUnusedQuestion()) {
      this.suddenDeath = false;
      this.countdownTimer = setTimeout(() => this.finalizeGame(), 3500);
    } else {
      // Still tied — another sudden-death question.
      this.countdownTimer = setTimeout(
        () => this.goCountdown(() => this.suddenDeathQuestion(), this.tiedNames()),
        3500,
      );
    }
  }

  private hasUnusedQuestion(): boolean {
    return allQuestions().some((q) => !this.usedQuestionIds.has(q.id));
  }

  private pickUnusedQuestion(): Question | null {
    const pool = allQuestions().filter((q) => !this.usedQuestionIds.has(q.id));
    if (pool.length === 0) return null;
    // Prefer harder questions for a decisive tie-break.
    const hard = pool.filter((q) => q.difficulty === 'hard' || q.difficulty === 'extreme');
    return shuffle(hard.length > 0 ? hard : pool)[0] ?? null;
  }

  private topTwoNames(): [string, string] | undefined {
    const lb = this.buildLeaderboard();
    if (lb.length >= 2) return [lb[0]!.name, lb[1]!.name];
    return undefined;
  }

  private tiedNames(): [string, string] | undefined {
    const names = this.suddenDeathIds
      .map((id) => this.players.get(id)?.name)
      .filter((n): n is string => !!n);
    if (names.length >= 2) return [names[0]!, names[1]!];
    return undefined;
  }

  // ---------------------------------------------------------------------------
  // Heartbeat & connection health
  // ---------------------------------------------------------------------------

  private startHeartbeat(): void {
    this.clearHeartbeat();
    this.heartbeatTimer = setInterval(() => {
      const now = Date.now();
      for (const hc of this.conns.values()) {
        try {
          hc.conn.send(encodeMessage({ type: 'ping', ts: now }));
        } catch {
          // ignore
        }
      }
      // Mark stale players disconnected.
      let changed = false;
      for (const p of this.players.values()) {
        if (p.connected && now - p.lastSeen > CONNECTION_TIMEOUT_MS) {
          p.connected = false;
          changed = true;
        }
      }
      if (changed) {
        this.broadcastPlayers();
        this.emitSnapshot();
      }
    }, HEARTBEAT_INTERVAL_MS);
  }

  // ---------------------------------------------------------------------------
  // Broadcasting
  // ---------------------------------------------------------------------------

  private relayChat(fromId: string, name: string, text: string): void {
    const ts = Date.now();
    this.broadcast({ type: 'chat', from: fromId, name, text, ts });
    this.listeners.onChat({ from: fromId, name, text, ts });
  }

  private broadcastPlayers(): void {
    this.broadcast({ type: 'players', players: this.publicPlayers() });
  }

  private broadcast(msg: ServerMessage): void {
    const wire = encodeMessage(msg);
    for (const hc of this.conns.values()) {
      if (hc.playerId) hc.conn.send(wire);
    }
  }

  private sendTo(hostConn: HostConn, msg: ServerMessage): void {
    hostConn.conn.send(encodeMessage(msg));
  }

  private emitSnapshot(): void {
    this.listeners.onSnapshot(this.buildSnapshot());
  }

  // ---------------------------------------------------------------------------
  // Derived state
  // ---------------------------------------------------------------------------

  private activePlayers(): Player[] {
    return [...this.players.values()].filter((p) => p.connected && !p.isSpectator);
  }

  private publicPlayers() {
    return [...this.players.values()].map(toPublicPlayer);
  }

  private buildLeaderboard(): LeaderboardEntry[] {
    return [...this.players.values()]
      .filter((p) => !p.isSpectator)
      .sort((a, b) => b.score - a.score || b.bestStreak - a.bestStreak)
      .map((p, i) => ({
        playerId: p.id,
        name: p.name,
        avatar: p.avatar,
        team: p.team,
        score: p.score,
        rank: i + 1,
        correct: p.correct,
        bestStreak: p.bestStreak,
      }));
  }

  private topPlayerId(): string | null {
    const lb = this.buildLeaderboard();
    return lb[0]?.playerId ?? null;
  }

  private lastPlayerId(): string | null {
    const active = this.activePlayers();
    if (active.length === 0) return null;
    return active.sort((a, b) => a.score - b.score)[0]!.id;
  }

  private buildSnapshot(): GameSnapshot {
    const q = this.match[this.questionIndex];
    const showQuestion = this.phase === 'question' || this.phase === 'reveal';
    return {
      sessionCode: this.session?.code ?? '',
      phase: this.phase,
      config: this.config ?? defaultConfigSnapshot(),
      players: this.publicPlayers(),
      question: showQuestion && q ? toPublicQuestion(q) : null,
      questionIndex: this.questionIndex,
      questionTotal: 0,
      deadline: this.paused ? null : this.deadline,
      serverNow: Date.now(),
      leaderboard: this.buildLeaderboard(),
      revealedCorrectIndex: this.revealedCorrectIndex,
      mvpPlayerId: this.mvpPlayerId,
      suddenDeath: this.suddenDeath,
      suddenDeathIds: this.suddenDeathIds,
      answeredCount: this.answeredCount(),
      answerableCount: this.activePlayers().length,
    };
  }

  private withPlayer(hostConn: HostConn, fn: (p: Player) => void): void {
    const p = hostConn.playerId ? this.players.get(hostConn.playerId) : null;
    if (p) fn(p);
  }

  // ---------------------------------------------------------------------------
  // Timer cleanup
  // ---------------------------------------------------------------------------

  private clearTimers(): void {
    this.clearHeartbeat();
    this.clearQuestionTimer();
    this.clearCountdown();
    this.clearAutoTimer();
  }
  private clearHeartbeat(): void {
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = null;
  }
  private clearQuestionTimer(): void {
    if (this.questionTimer) clearTimeout(this.questionTimer);
    this.questionTimer = null;
  }
  private clearCountdown(): void {
    if (this.countdownTimer) clearTimeout(this.countdownTimer);
    this.countdownTimer = null;
  }
  private clearAutoTimer(): void {
    if (this.autoTimer) clearTimeout(this.autoTimer);
    this.autoTimer = null;
  }
}

function defaultConfigSnapshot(): GameConfig {
  return {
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
}
