import * as Network from 'expo-network';
import { HOTSPOT_GATEWAYS, PORT_CANDIDATES } from '@/constants';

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

/**
 * The address to advertise to players (QR code, "adresse locale" label).
 *
 * `getLocalIp` cannot answer this: `getIpAddressAsync` reports a single
 * interface — the Wi-Fi *client* one. A host that is both connected to a Wi-Fi
 * network and sharing its connection gets the Wi-Fi address, unreachable from
 * the hotspot subnet; a host with Wi-Fi off gets nothing at all. Neither case
 * ever yields the access-point address, so we probe the known tethering
 * gateways instead and fall back to the single-interface answer.
 */
export async function getHostAdvertiseIp(): Promise<string> {
  for (const ip of HOTSPOT_GATEWAYS) {
    if (await ownsAddress(ip)) return ip;
  }
  return getLocalIp();
}

/**
 * True if the address looks like a tethering gateway, i.e. an address players
 * on the hotspot can reach. Android 12+ sometimes randomizes the third octet
 * of its hotspot subnet, so any 192.168.x.1 counts. Used to warn the host when
 * the advertised address is one no player will be able to reach.
 */
export function isHotspotGateway(ip: string): boolean {
  if (HOTSPOT_GATEWAYS.includes(ip)) return true;
  return /^192\.168\.\d{1,3}\.1$/.test(ip);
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
 * auto). Known hotspot gateways are probed first (covers Android hotspot hosts
 * even when `getLocalIp` returns the wrong interface), then the local /24.
 * Returns the first reachable host:port, or null.
 */
export async function scanForHost(
  onProgress?: (percent: number) => void,
): Promise<{ ip: string; port: number } | null> {
  const ports = PORT_CANDIDATES.slice(0, 2); // 8080, 8081

  // 1) Well-known hotspot gateways first: the client's getLocalIp() may return
  // the mobile-data interface, not the hotspot interface, on some Android
  // versions — probing gateways directly bypasses that.
  for (const gw of HOTSPOT_GATEWAYS) {
    for (const port of ports) {
      if (await tcpProbe(gw, port, 600)) return { ip: gw, port };
    }
  }

  // 2) Fall back to sweeping the local /24 subnet.
  const ip = await getLocalIp();
  const prefix = subnetPrefix(ip);
  if (!prefix) return null;
  const ownLast = Number(ip.split('.')[3]);

  // 3) Sweep a limited range with bounded concurrency.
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

/**
 * Whether this device owns `host`: binding a listening socket to an address the
 * device does not hold fails with EADDRNOTAVAIL. Same technique as `canBind`,
 * applied to the address rather than the port. A busy port says nothing about
 * the address, so that case is retried elsewhere.
 */
async function ownsAddress(host: string): Promise<boolean> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const outcome = await probeBind(host, randomHighPort());
    if (outcome === 'owned') return true;
    if (outcome === 'not-owned') return false;
  }
  return false;
}

/** Ephemeral port, picked in the IANA dynamic range. */
function randomHighPort(): number {
  return 49152 + Math.floor(Math.random() * (65535 - 49152));
}

function probeBind(host: string, port: number): Promise<'owned' | 'not-owned' | 'port-busy'> {
  return new Promise((resolve) => {
    let done = false;
    const finish = (
      outcome: 'owned' | 'not-owned' | 'port-busy',
      server?: { close: () => void },
    ) => {
      if (done) return;
      done = true;
      try {
        server?.close();
      } catch {
        // ignore
      }
      resolve(outcome);
    };
    try {
      const TcpSocket = getTcp();
      const server = TcpSocket.createServer(() => {});
      server.on('error', (err: unknown) => {
        const code = (err as { code?: string } | null)?.code;
        finish(code === 'EADDRINUSE' ? 'port-busy' : 'not-owned', server);
      });
      server.listen({ port, host }, () => finish('owned', server));
      // Safety timeout.
      setTimeout(() => finish('not-owned', server), 800);
    } catch {
      resolve('not-owned');
    }
  });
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
