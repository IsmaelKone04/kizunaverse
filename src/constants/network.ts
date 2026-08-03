/** Network tuning constants for the LAN layer. */

/** Default port the host's WebSocket server listens on. */
export const DEFAULT_PORT = 8080;

/** Fallback ports tried if the default is busy. */
export const PORT_CANDIDATES = [8080, 8081, 8090, 9000, 9090];

/**
 * Gateway addresses a phone gives itself when it shares its connection:
 * Android Wi-Fi hotspot, Android USB tethering, Wi-Fi Direct, iOS hotspot.
 * The host probes these to find the address players can actually reach.
 */
export const HOTSPOT_GATEWAYS = ['192.168.43.1', '192.168.42.1', '192.168.49.1', '172.20.10.1'];

/** Maximum simultaneous players (spec: minimum 6 supported). */
export const MAX_PLAYERS = 12;

/** Minimum players required before the host can start a match. */
export const MIN_PLAYERS_TO_START = 1;

/** Heartbeat: host pings each client on this interval (ms). */
export const HEARTBEAT_INTERVAL_MS = 3000;

/** A client is considered stale if no message is received within this window (ms). */
export const CONNECTION_TIMEOUT_MS = 10000;

/** Client: if no ping/data within this window, assume the link dropped (ms). */
export const CLIENT_IDLE_TIMEOUT_MS = 9000;

/** Initial reconnect backoff (ms); doubles up to RECONNECT_MAX_DELAY_MS. */
export const RECONNECT_BASE_DELAY_MS = 800;
export const RECONNECT_MAX_DELAY_MS = 8000;
export const RECONNECT_MAX_ATTEMPTS = 20;

/** Connection attempt timeout for the initial handshake (ms). */
export const CONNECT_TIMEOUT_MS = 6000;

/** Number of recent message ids kept per peer for de-duplication. */
export const DEDUP_WINDOW = 256;

/** Scheme used by the QR/deep-link session URI. */
export const SESSION_URI_SCHEME = 'kizunaverse';

/** WebSocket GUID from RFC 6455 used to compute the handshake accept key. */
export const WS_MAGIC_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
