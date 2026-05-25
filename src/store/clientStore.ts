import { create } from 'zustand';
import { GameClient } from '@/network';
import { audioManager, haptics } from '@/services';
import type {
  AnswerResult,
  ConnectionStatus,
  GameConfig,
  GamePhase,
  LeaderboardEntry,
  PublicPlayer,
  PublicQuestion,
  ServerMessage,
} from '@/types';
import { uid } from '@/utils';
import type { ChatMessage } from './hostStore';

export interface RevealData {
  questionId: string;
  correctIndex: number;
  explanation?: string;
  results: AnswerResult[];
}

interface JoinParams {
  ip: string;
  port: number;
  name: string;
  avatar: string;
  asSpectator?: boolean;
}

interface ClientState {
  client: GameClient | null;
  status: ConnectionStatus;
  statusDetail: string | null;
  playerId: string | null;
  kicked: string | null;
  error: string | null;

  sessionCode: string;
  config: GameConfig | null;
  phase: GamePhase;
  players: PublicPlayer[];
  leaderboard: LeaderboardEntry[];
  mvpPlayerId: string | null;

  question: PublicQuestion | null;
  questionIndex: number;
  questionTotal: number;
  durationMs: number;
  deadline: number | null;
  myAnswerIndex: number | null;
  answered: boolean;

  reveal: RevealData | null;
  countdown: { seconds: number; startsAt: number } | null;
  gage: { text: string; targetPlayerId: string } | null;
  gameOver: { leaderboard: LeaderboardEntry[]; mvpPlayerId: string | null } | null;
  chat: ChatMessage[];

  join: (params: JoinParams) => Promise<void>;
  answer: (index: number) => void;
  setReady: (ready: boolean) => void;
  sendChat: (text: string) => void;
  leave: () => void;
  remainingMs: () => number;
}

export const useClient = create<ClientState>()((set, get) => ({
  client: null,
  status: 'idle',
  statusDetail: null,
  playerId: null,
  kicked: null,
  error: null,

  sessionCode: '',
  config: null,
  phase: 'lobby',
  players: [],
  leaderboard: [],
  mvpPlayerId: null,

  question: null,
  questionIndex: -1,
  questionTotal: 0,
  durationMs: 0,
  deadline: null,
  myAnswerIndex: null,
  answered: false,

  reveal: null,
  countdown: null,
  gage: null,
  gameOver: null,
  chat: [],

  join: async (params) => {
    get().client?.disconnect();
    set({
      status: 'connecting',
      statusDetail: null,
      kicked: null,
      error: null,
      chat: [],
      reveal: null,
      gameOver: null,
      gage: null,
    });

    const client = new GameClient({
      onStatus: (status, detail) => set({ status, statusDetail: detail ?? null }),
      onMessage: (msg) => handleMessage(set, get, msg),
    });
    set({ client });

    await client.connect(params);
  },

  answer: (index) => {
    const { answered, question, client, phase } = get();
    if (answered || phase !== 'question' || !question || !client) return;
    set({ myAnswerIndex: index, answered: true });
    haptics.medium();
    client.answer(question.id, index);
  },

  setReady: (ready) => get().client?.setReady(ready),
  sendChat: (text) => get().client?.chat(text),

  leave: () => {
    get().client?.disconnect();
    set({
      client: null,
      status: 'idle',
      playerId: null,
      phase: 'lobby',
      question: null,
      reveal: null,
      countdown: null,
      gage: null,
      gameOver: null,
      players: [],
      leaderboard: [],
      chat: [],
    });
  },

  remainingMs: () => {
    const { client, deadline } = get();
    return client ? client.remainingMs(deadline) : 0;
  },
}));

type SetFn = (partial: Partial<ClientState>) => void;
type GetFn = () => ClientState;

function handleMessage(set: SetFn, get: GetFn, msg: ServerMessage): void {
  switch (msg.type) {
    case 'welcome': {
      const s = msg.snapshot;
      set({
        playerId: msg.playerId,
        sessionCode: s.sessionCode,
        config: s.config,
        phase: s.phase,
        players: s.players,
        leaderboard: s.leaderboard,
        mvpPlayerId: s.mvpPlayerId,
        question: s.question,
        questionIndex: s.questionIndex,
        questionTotal: s.questionTotal,
        deadline: s.deadline,
        // Resync answered flag conservatively on (re)connect.
        answered: false,
        myAnswerIndex: null,
      });
      break;
    }
    case 'snapshot': {
      const s = msg.snapshot;
      set({
        sessionCode: s.sessionCode,
        config: s.config,
        phase: s.phase,
        players: s.players,
        leaderboard: s.leaderboard,
        mvpPlayerId: s.mvpPlayerId,
        question: s.question,
        questionIndex: s.questionIndex,
        questionTotal: s.questionTotal,
        deadline: s.deadline,
      });
      break;
    }
    case 'players':
      set({ players: msg.players });
      break;
    case 'countdown':
      set({
        phase: 'countdown',
        // Use local receipt time so the visual countdown is robust to device
        // clock differences (a 3s countdown can't rely on the server clock).
        countdown: { seconds: msg.seconds, startsAt: Date.now() },
        reveal: null,
        gage: null,
        gameOver: null,
        answered: false,
        myAnswerIndex: null,
      });
      break;
    case 'question':
      set({
        phase: 'question',
        question: msg.question,
        questionIndex: msg.index,
        questionTotal: msg.total,
        durationMs: msg.durationMs,
        deadline: msg.deadline,
        answered: false,
        myAnswerIndex: null,
        reveal: null,
        gage: null,
        countdown: null,
      });
      void audioManager.play('question');
      break;
    case 'answerAck':
      set({ answered: true });
      break;
    case 'reveal': {
      set({
        phase: 'reveal',
        reveal: {
          questionId: msg.questionId,
          correctIndex: msg.correctIndex,
          explanation: msg.explanation,
          results: msg.results,
        },
        leaderboard: msg.leaderboard,
      });
      const me = get().playerId;
      const mine = msg.results.find((r) => r.playerId === me);
      if (mine) {
        if (mine.correct) {
          void audioManager.play('correct');
          haptics.success();
        } else {
          void audioManager.play('wrong');
          haptics.error();
        }
      }
      break;
    }
    case 'scoreboard':
      set({
        phase: 'scoreboard',
        leaderboard: msg.leaderboard,
        mvpPlayerId: msg.mvpPlayerId,
        gage: null,
      });
      break;
    case 'gage':
      set({ phase: 'gage', gage: { text: msg.text, targetPlayerId: msg.targetPlayerId } });
      haptics.heavy();
      break;
    case 'gameOver':
      set({
        phase: 'finished',
        gameOver: { leaderboard: msg.leaderboard, mvpPlayerId: msg.mvpPlayerId },
        leaderboard: msg.leaderboard,
        mvpPlayerId: msg.mvpPlayerId,
      });
      void audioManager.play('victory');
      haptics.success();
      break;
    case 'locked': {
      const cfg = get().config;
      if (cfg) set({ config: { ...cfg, locked: msg.locked } });
      break;
    }
    case 'chat':
      set({
        chat: [
          ...get().chat,
          { id: uid('c'), from: msg.from, name: msg.name, text: msg.text, ts: msg.ts },
        ].slice(-100),
      });
      break;
    case 'kick':
      set({ kicked: msg.reason });
      break;
    case 'error':
      set({ error: msg.message });
      break;
    case 'ping':
      // handled inside GameClient
      break;
  }
}
