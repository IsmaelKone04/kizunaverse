import { create } from 'zustand';
import { GameHost } from '@/network';
import { audioManager, haptics } from '@/services';
import { DEFAULT_GAME_CONFIG } from '@/types';
import type { GameConfig, GamePhase, GameSnapshot, Question, SessionInfo } from '@/types';
import { uid } from '@/utils';
import type { LiveReaction, RevealData } from './clientStore';

export interface ChatMessage {
  id: string;
  from: string;
  name: string;
  text: string;
  ts: number;
}

interface HostState {
  host: GameHost | null;
  status: 'idle' | 'starting' | 'connected' | 'error';
  errorDetail: string | null;
  session: SessionInfo | null;
  snapshot: GameSnapshot | null;
  /** The MC sees the full question including the correct answer. */
  fullQuestion: Question | null;
  chat: ChatMessage[];
  reactions: LiveReaction[];
  gage: { text: string; targetPlayerId: string } | null;
  /** Last question outcome, so the MC sees what everyone actually answered. */
  lastReveal: RevealData | null;
  config: GameConfig;

  setConfig: (partial: Partial<GameConfig>) => void;
  startHosting: () => Promise<void>;
  startMatch: () => void;
  reveal: () => void;
  next: () => void;
  scoreboard: () => void;
  kick: (playerId: string) => void;
  setLocked: (locked: boolean) => void;
  launchGage: (targetPlayerId?: string) => void;
  togglePause: () => void;
  sendChat: (text: string) => void;
  stopHosting: () => void;
}

let lastPhase: GamePhase | null = null;

export const useHost = create<HostState>()((set, get) => ({
  host: null,
  status: 'idle',
  errorDetail: null,
  session: null,
  snapshot: null,
  fullQuestion: null,
  chat: [],
  reactions: [],
  gage: null,
  lastReveal: null,
  config: { ...DEFAULT_GAME_CONFIG },

  setConfig: (partial) => set((s) => ({ config: { ...s.config, ...partial } })),

  startHosting: async () => {
    // Tear down any previous host.
    get().host?.stop();
    lastPhase = null;
    set({ status: 'starting', errorDetail: null, chat: [], reactions: [], gage: null, lastReveal: null });

    const host = new GameHost({
      onSnapshot: (snapshot) => {
        const fullQuestion = host.getCurrentFullQuestion();
        const prevCount = get().snapshot?.players.length ?? 0;
        if (snapshot.players.length > prevCount) {
          void audioManager.play('join');
        }
        // MC-side audio/haptic cues on phase changes.
        if (snapshot.phase !== lastPhase) {
          onPhaseFeedback(snapshot.phase);
          lastPhase = snapshot.phase;
        }
        set({ snapshot, fullQuestion });
      },
      onChat: (msg) =>
        set((s) => ({ chat: [...s.chat, { id: uid('c'), ...msg }].slice(-100) })),
      onReaction: (msg) =>
        set((s) => ({ reactions: [...s.reactions, { id: uid('r'), ...msg }].slice(-30) })),
      onGage: (text, targetPlayerId) => set({ gage: { text, targetPlayerId } }),
      onReveal: (data) => set({ lastReveal: data }),
      onStatus: (status, detail) =>
        set({ status, errorDetail: detail ?? null }),
    });

    try {
      const session = await host.start({ ...get().config });
      set({ host, session, status: 'connected' });
    } catch (err) {
      set({ status: 'error', errorDetail: (err as Error).message });
      throw err;
    }
  },

  startMatch: () => {
    get().host?.startMatch();
  },
  reveal: () => {
    haptics.medium();
    get().host?.revealAnswer();
  },
  next: () => {
    haptics.light();
    set({ gage: null, lastReveal: null });
    get().host?.nextQuestion();
  },
  scoreboard: () => get().host?.showScoreboard(),
  kick: (playerId) => {
    haptics.warning();
    get().host?.kick(playerId);
  },
  setLocked: (locked) => {
    haptics.light();
    get().host?.setLocked(locked);
  },
  launchGage: (targetPlayerId) => {
    haptics.heavy();
    get().host?.launchGage(targetPlayerId);
  },
  togglePause: () => {
    haptics.light();
    get().host?.togglePause();
  },
  sendChat: (text) => get().host?.sendChat(text),

  stopHosting: () => {
    get().host?.stop();
    lastPhase = null;
    set({
      host: null,
      status: 'idle',
      session: null,
      snapshot: null,
      fullQuestion: null,
      chat: [],
      reactions: [],
      gage: null,
      lastReveal: null,
    });
  },
}));

function onPhaseFeedback(phase: GamePhase): void {
  switch (phase) {
    case 'countdown':
      void audioManager.play('countdown');
      haptics.medium();
      break;
    case 'question':
      void audioManager.play('question');
      break;
    case 'reveal':
      void audioManager.play('reveal');
      break;
    case 'gage':
      void audioManager.play('gage');
      break;
    case 'finished':
      void audioManager.play('victory');
      haptics.success();
      break;
    default:
      break;
  }
}
