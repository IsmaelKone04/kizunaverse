import * as Network from 'expo-network';
import { PORT_CANDIDATES } from '@/constants';

type TcpModule = typeof import('react-native-tcp-socket').default;
function getTcp(): TcpModule {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require('react-native-tcp-socket') as { default?: TcpModule };
  return (mod.default ?? (mod as unknown as TcpModule)) as TcpModule;
}

/**
 * Detect the device's local Wi-Fi/LAN IPv4 address. On a hotspot host this is
 * typically something like 192.168.43.1. Returns '0.0.0.0' if unavailable.
 */
export async function getLocalIp(): Promise<string> {
  try {
    const ip = await Network.getIpAddressAsync();
    if (ip && ip !== '0.0.0.0') return ip;
  } catch {
    // fall through
  }
  return '0.0.0.0';
}

/** Derive the /24 subnet prefix (e.g. "192.168.43.") for LAN scanning. */
export function subnetPrefix(ip: string): string {
  const parts = ip.split('.');
  if (parts.length === 4) return `${parts[0]}.${parts[1]}.${parts[2]}.`;
  return '';
}

/**
 * Find a free TCP port among the candidates by attempting to bind each.
 * Resolves with the first port that successfully listens (then closed),
 * or the first candidate as a last resort.
 */
export async function findFreePort(): Promise<number> {
  for (const port of PORT_CANDIDATES) {
    const ok = await canBind(port);
    if (ok) return port;
  }
  return PORT_CANDIDATES[0]!;
}

/**
 * Probe a single host:port with a short-lived TCP connection.
 * Resolves true if something accepts the connection (likely a host).
 */
function tcpProbe(host: string, port: number, timeoutMs: number): Promise<boolean> {
  return new Promise((resolve) => {
    let done = false;
    const finish = (result: boolean, sock?: { destroy: () => void }) => {
      if (done) return;
      done = true;
      try {
        sock?.destroy();
      } catch {
        // ignore
      }
      resolve(result);
    };
    try {
      const TcpSocket = getTcp();
      const sock = TcpSocket.createConnection({ host, port }, () => finish(true, sock));
      sock.on('error', () => finish(false, sock));
      setTimeout(() => finish(false, sock), timeoutMs);
    } catch {
      resolve(false);
    }
  });
}

/**
 * Scan the local /24 subnet for a KizunaVerse host (spec §16 — découverte LAN
 * auto). On a phone hotspot the host is usually the gateway (x.x.x.1), which
 * we probe first, then sweep a limited range with bounded concurrency.
 * Returns the first reachable host:port, or null.
 */
export async function scanForHost(
  onProgress?: (percent: number) => void,
): Promise<{ ip: string; port: number } | null> {
  const ip = await getLocalIp();
  const prefix = subnetPrefix(ip);
  if (!prefix) return null;
  const ownLast = Number(ip.split('.')[3]);
  const ports = PORT_CANDIDATES.slice(0, 2); // 8080, 8081

  // 1) Gateway-likely address first (fast path for hotspots).
  for (const port of ports) {
    if (await tcpProbe(`${prefix}1`, port, 600)) return { ip: `${prefix}1`, port };
  }

  // 2) Sweep a limited range with bounded concurrency.
  const lastOctets = Array.from({ length: 40 }, (_, i) => i + 2).filter((n) => n !== ownLast);
  const targets: { host: string; port: number }[] = [];
  for (const n of lastOctets) for (const port of ports) targets.push({ host: `${prefix}${n}`, port });

  const batchSize = 24;
  for (let i = 0; i < targets.length; i += batchSize) {
    const batch = targets.slice(i, i + batchSize);
    const results = await Promise.all(
      batch.map(async (t) => ((await tcpProbe(t.host, t.port, 450)) ? t : null)),
    );
    const hit = results.find((r): r is { host: string; port: number } => r !== null);
    if (hit) return { ip: hit.host, port: hit.port };
    onProgress?.(Math.min(99, Math.round(((i + batchSize) / targets.length) * 100)));
  }
  return null;
}

function canBind(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    let done = false;
    const finish = (result: boolean, server?: { close: () => void }) => {
      if (done) return;
      done = true;
      try {
        server?.close();
      } catch {
        // ignore
      }
      resolve(result);
    };
    try {
      const TcpSocket = getTcp();
      const server = TcpSocket.createServer(() => {});
      server.on('error', () => finish(false, server));
      server.listen({ port, host: '0.0.0.0' }, () => finish(true, server));
      // Safety timeout.
      setTimeout(() => finish(false, server), 1500);
    } catch {
      resolve(false);
    }
  });
}
