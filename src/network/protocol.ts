import { DEDUP_WINDOW } from '@/constants';
import type { AnyMessage, NetEnvelope } from '@/types';
import { PROTOCOL_VERSION } from '@/types';
import { uid } from '@/utils/id';

/** Wrap a message in an envelope and serialize it for the wire. */
export function encodeMessage(payload: AnyMessage): string {
  const env: NetEnvelope = {
    v: PROTOCOL_VERSION,
    mid: uid('m'),
    ts: Date.now(),
    payload,
  };
  return JSON.stringify(env);
}

/** Parse an incoming wire string into an envelope, or null if invalid. */
export function decodeMessage(text: string): NetEnvelope | null {
  try {
    const parsed = JSON.parse(text) as unknown;
    if (
      parsed &&
      typeof parsed === 'object' &&
      'payload' in parsed &&
      'mid' in parsed &&
      typeof (parsed as NetEnvelope).mid === 'string' &&
      (parsed as NetEnvelope).payload &&
      typeof (parsed as NetEnvelope).payload === 'object' &&
      typeof (parsed as { payload: { type?: unknown } }).payload.type === 'string'
    ) {
      return parsed as NetEnvelope;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Tracks recently-seen message ids to drop duplicates (anti-duplication,
 * spec §15). Duplicates occur after a reconnection/retry replays messages.
 */
export class DedupTracker {
  private seen = new Set<string>();
  private order: string[] = [];

  /** Returns true if this is a NEW message (should be processed). */
  accept(mid: string): boolean {
    if (this.seen.has(mid)) return false;
    this.seen.add(mid);
    this.order.push(mid);
    if (this.order.length > DEDUP_WINDOW) {
      const old = this.order.shift();
      if (old) this.seen.delete(old);
    }
    return true;
  }

  reset(): void {
    this.seen.clear();
    this.order = [];
  }
}
