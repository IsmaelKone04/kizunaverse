import { SESSION_WORDS, SESSION_URI_SCHEME } from '@/constants';
import type { SessionInfo } from '@/types';

/** Build a memorable session code, e.g. "OTAKU-7281". */
export function generateSessionCode(): string {
  const word = SESSION_WORDS[Math.floor(Math.random() * SESSION_WORDS.length)]!;
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${word}-${num}`;
}

/**
 * Encode the connection info into a deep-link URI carried by the QR code:
 *   kizunaverse://join?ip=192.168.43.1&port=8080&code=OTAKU-7281
 */
export function buildSessionUri(ip: string, port: number, code: string): string {
  const params = `ip=${encodeURIComponent(ip)}&port=${port}&code=${encodeURIComponent(code)}`;
  return `${SESSION_URI_SCHEME}://join?${params}`;
}

/** Parse a scanned QR / typed URI back into connection parameters. */
export function parseSessionUri(
  uri: string,
): { ip: string; port: number; code: string } | null {
  try {
    const trimmed = uri.trim();
    // Accept full URIs, bare host:port, or just an IP.
    const qIndex = trimmed.indexOf('?');
    if (qIndex !== -1) {
      const query = trimmed.slice(qIndex + 1);
      const map = new Map<string, string>();
      for (const pair of query.split('&')) {
        const [k, v] = pair.split('=');
        if (k) map.set(k, decodeURIComponent(v ?? ''));
      }
      const ip = map.get('ip');
      const port = Number(map.get('port'));
      if (ip && Number.isFinite(port) && port > 0) {
        return { ip, port, code: map.get('code') ?? '' };
      }
      return null;
    }

    // host:port form
    const hostPort = trimmed.replace(/^\w+:\/\//, '');
    const [ip, portStr] = hostPort.split(':');
    if (ip && isValidIp(ip)) {
      const port = portStr ? Number(portStr) : 8080;
      if (Number.isFinite(port) && port > 0) return { ip, port, code: '' };
    }
    return null;
  } catch {
    return null;
  }
}

export function isValidIp(ip: string): boolean {
  const parts = ip.split('.');
  if (parts.length !== 4) return false;
  return parts.every((p) => {
    if (!/^\d{1,3}$/.test(p)) return false;
    const n = Number(p);
    return n >= 0 && n <= 255;
  });
}

export function makeSessionInfo(ip: string, port: number, code: string): SessionInfo {
  return { ip, port, code, uri: buildSessionUri(ip, port, code) };
}
