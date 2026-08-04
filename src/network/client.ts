import {
  CLIENT_IDLE_TIMEOUT_MS,
  CONNECT_TIMEOUT_MS,
  RECONNECT_BASE_DELAY_MS,
  RECONNECT_MAX_ATTEMPTS,
  RECONNECT_MAX_DELAY_MS,
} from '@/constants';
import type { ClientMessage, ConnectionStatus, PowerupKind, ServerMessage } from '@/types';
import { PROTOCOL_VERSION } from '@/types';
import { clamp } from '@/utils';
import { DedupTracker, decodeMessage, encodeMessage } from './protocol';

export interface ClientListeners {
  onStatus: (status: ConnectionStatus, detail?: string) => void;
  onMessage: (msg: ServerMessage) => void;
}

interface ConnectParams {
  ip: string;
  port: number;
  name: string;
  avatar: string;
  asSpectator?: boolean;
}

/**
 * GameClient connects a player to a host using the platform-native WebSocket.
 * It handles the join handshake, heartbeat (ping/pong), clock-skew correction,
 * de-duplication, and automatic reconnection with exponential backoff
 * (spec §4 & §15 — reconnexion automatique, resynchronisation).
 */
export class GameClient {
  playerId: string | null = null;
  /** server clock - local clock, in ms; add to Date.now() for server time. */
  clockOffset = 0;

  private listeners: ClientListeners;
  private ws: WebSocket | null = null;
  private params: ConnectParams | null = null;
  private dedup = new DedupTracker();
  private status: ConnectionStatus = 'idle';

  private intentionalClose = false;
  /** Identity proof for reconnection, handed out by the host in `welcome`. */
  private resumeToken: string | null = null;
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private idleTimer: ReturnType<typeof setInterval> | null = null;
  private lastSeen = 0;

  constructor(listeners: ClientListeners) {
    this.listeners = listeners;
  }

  getStatus(): ConnectionStatus {
    return this.status;
  }

  connect(params: ConnectParams): Promise<void> {
    this.params = params;
    this.intentionalClose = false;
    this.reconnectAttempts = 0;
    this.dedup.reset();
    return this.open();
  }

  disconnect(): void {
    this.intentionalClose = true;
    this.clearReconnect();
    this.stopIdleCheck();
    try {
      this.send({ type: 'leave' });
    } catch {
      // ignore
    }
    try {
      this.ws?.close();
    } catch {
      // ignore
    }
    this.ws = null;
    this.setStatus('idle');
  }

  answer(questionId: string, optionIndex: number): void {
    this.send({ type: 'answer', questionId, optionIndex });
  }
  setReady(ready: boolean): void {
    this.send({ type: 'ready', ready });
  }
  chat(text: string): void {
    this.send({ type: 'chat', text });
  }
  reaction(emoji: string): void {
    this.send({ type: 'reaction', emoji });
  }
  powerup(kind: PowerupKind, questionId: string): void {
    this.send({ type: 'powerup', powerup: kind, questionId });
  }
  requestState(): void {
    this.send({ type: 'requestState' });
  }

  /** Convert a server-absolute deadline (ms) to local ms remaining. */
  remainingMs(deadline: number | null): number {
    if (deadline == null) return 0;
    const localNow = Date.now() + this.clockOffset;
    return Math.max(0, deadline - localNow);
  }

  // ---------------------------------------------------------------------------

  private open(): Promise<void> {
    const params = this.params;
    if (!params) return Promise.reject(new Error('no params'));

    return new Promise<void>((resolve, reject) => {
      this.setStatus(this.reconnectAttempts > 0 ? 'reconnecting' : 'connecting');
      let settled = false;

      const timeout = setTimeout(() => {
        if (settled) return;
        settled = true;
        try {
          this.ws?.close();
        } catch {
          // ignore
        }
        reject(new Error('Connexion expirée'));
        this.scheduleReconnect();
      }, CONNECT_TIMEOUT_MS);

      try {
        const ws = new WebSocket(`ws://${params.ip}:${params.port}`);
        this.ws = ws;

        ws.onopen = () => {
          this.setStatus('handshaking');
          this.lastSeen = Date.now();
          this.send({
            type: 'join',
            name: params.name,
            avatar: params.avatar,
            version: PROTOCOL_VERSION,
            asSpectator: params.asSpectator,
            // Empty on a first connection; set from `welcome` afterwards, so a
            // reconnection is matched on identity and not on the pseudo.
            resumeToken: this.resumeToken ?? undefined,
          });
        };

        ws.onmessage = (event) => {
          this.lastSeen = Date.now();
          const data = typeof event.data === 'string' ? event.data : '';
          const env = decodeMessage(data);
          if (!env) return;
          if (!this.dedup.accept(env.mid)) return;
          const payload = env.payload as ServerMessage;
          this.handleServerMessage(payload, () => {
            if (!settled) {
              settled = true;
              clearTimeout(timeout);
              resolve();
            }
          });
        };

        ws.onerror = () => {
          if (!settled) {
            settled = true;
            clearTimeout(timeout);
            reject(new Error('Erreur de connexion'));
          }
        };

        ws.onclose = () => {
          this.stopIdleCheck();
          if (this.intentionalClose) {
            this.setStatus('disconnected');
            return;
          }
          this.scheduleReconnect();
        };

        this.startIdleCheck();
      } catch (err) {
        clearTimeout(timeout);
        reject(err as Error);
        this.scheduleReconnect();
      }
    });
  }

  private handleServerMessage(payload: ServerMessage, onWelcome: () => void): void {
    // Clock-skew correction from any message carrying serverNow.
    if (payload.type === 'welcome') {
      this.playerId = payload.playerId;
      if (payload.resumeToken) this.resumeToken = payload.resumeToken;
      this.clockOffset = payload.snapshot.serverNow - Date.now();
      this.reconnectAttempts = 0;
      this.setStatus('connected');
      onWelcome();
    } else if (payload.type === 'snapshot') {
      this.clockOffset = payload.snapshot.serverNow - Date.now();
    } else if (payload.type === 'question') {
      this.clockOffset = payload.serverNow - Date.now();
    } else if (payload.type === 'ping') {
      this.send({ type: 'pong', ts: payload.ts });
      return; // ping is internal, don't surface it
    } else if (payload.type === 'kick') {
      this.intentionalClose = true;
    }
    this.listeners.onMessage(payload);
  }

  private send(payload: ClientMessage): void {
    const ws = this.ws;
    if (ws && ws.readyState === 1 /* OPEN */) {
      try {
        ws.send(encodeMessage(payload));
      } catch {
        // ignore; reconnection will resync
      }
    }
  }

  private scheduleReconnect(): void {
    if (this.intentionalClose) return;
    if (this.reconnectAttempts >= RECONNECT_MAX_ATTEMPTS) {
      this.setStatus('disconnected', 'Reconnexion impossible');
      return;
    }
    this.setStatus('reconnecting');
    const delay = clamp(
      RECONNECT_BASE_DELAY_MS * 2 ** this.reconnectAttempts,
      RECONNECT_BASE_DELAY_MS,
      RECONNECT_MAX_DELAY_MS,
    );
    this.reconnectAttempts++;
    this.clearReconnect();
    this.reconnectTimer = setTimeout(() => {
      this.open().catch(() => {
        // open() already schedules the next attempt on failure
      });
    }, delay);
  }

  private startIdleCheck(): void {
    this.stopIdleCheck();
    this.idleTimer = setInterval(() => {
      if (this.status !== 'connected') return;
      if (Date.now() - this.lastSeen > CLIENT_IDLE_TIMEOUT_MS) {
        // Link looks dead — force a reconnect cycle.
        try {
          this.ws?.close();
        } catch {
          // ignore
        }
      }
    }, 2500);
  }

  private stopIdleCheck(): void {
    if (this.idleTimer) clearInterval(this.idleTimer);
    this.idleTimer = null;
  }

  private clearReconnect(): void {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
  }

  private setStatus(status: ConnectionStatus, detail?: string): void {
    this.status = status;
    this.listeners.onStatus(status, detail);
  }
}
