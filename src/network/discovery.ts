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
