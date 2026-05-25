import { Buffer } from 'buffer';
import { WS_MAGIC_GUID } from '@/constants';
import { sha1Base64 } from './sha1';
import { uid } from '@/utils/id';

// Lazily resolved so the native TCP module is only touched when a server is
// actually started (keeps the menu usable even where the module is absent,
// e.g. Expo Go).
type TcpModule = typeof import('react-native-tcp-socket').default;
function getTcp(): TcpModule {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require('react-native-tcp-socket') as { default?: TcpModule };
  return (mod.default ?? (mod as unknown as TcpModule)) as TcpModule;
}

/**
 * Minimal RFC 6455 WebSocket SERVER implemented over a raw TCP socket
 * (react-native-tcp-socket). Clients use the platform-native `WebSocket`,
 * so we only implement the server half: the HTTP upgrade handshake and
 * frame encode/decode. This is what makes a genuine "serveur WebSocket
 * local" possible on-device, fully offline.
 */

// The native socket type from react-native-tcp-socket is loosely typed; we
// only rely on this subset.
interface RawSocket {
  on(event: 'data', cb: (data: Buffer | string) => void): void;
  on(event: 'error', cb: (err: Error) => void): void;
  on(event: 'close', cb: () => void): void;
  write(data: Buffer | string): boolean;
  destroy(): void;
  setNoDelay?(noDelay: boolean): void;
}

const OPCODE_TEXT = 0x1;
const OPCODE_CLOSE = 0x8;
const OPCODE_PING = 0x9;
const OPCODE_PONG = 0xa;

export class WSConnection {
  readonly id: string = uid('conn');
  /** Remote address if exposed by the platform. */
  remoteAddress = '';

  onMessage: (text: string) => void = () => {};
  onClose: () => void = () => {};

  private socket: RawSocket;
  private buf: Buffer = Buffer.alloc(0);
  private handshakeDone = false;
  private closed = false;
  // Accumulator for fragmented text messages.
  private fragOpcode = 0;
  private fragData: Buffer = Buffer.alloc(0);

  constructor(socket: RawSocket) {
    this.socket = socket;
    socket.setNoDelay?.(true);
    socket.on('data', (data) => this.handleData(data));
    socket.on('error', () => this.terminate());
    socket.on('close', () => this.terminate());
  }

  send(text: string): void {
    if (!this.handshakeDone || this.closed) return;
    try {
      this.socket.write(encodeFrame(OPCODE_TEXT, Buffer.from(text, 'utf8')));
    } catch {
      this.terminate();
    }
  }

  close(): void {
    if (this.closed) return;
    try {
      if (this.handshakeDone) {
        this.socket.write(encodeFrame(OPCODE_CLOSE, Buffer.alloc(0)));
      }
    } catch {
      // ignore
    }
    this.terminate();
  }

  private terminate(): void {
    if (this.closed) return;
    this.closed = true;
    try {
      this.socket.destroy();
    } catch {
      // ignore
    }
    this.onClose();
  }

  private handleData(data: Buffer | string): void {
    if (this.closed) return;
    const chunk = Buffer.isBuffer(data) ? data : Buffer.from(data, 'latin1');
    this.buf = Buffer.concat([this.buf, chunk]);

    if (!this.handshakeDone) {
      if (!this.tryHandshake()) return;
    }
    this.parseFrames();
  }

  /** Returns true once the HTTP upgrade has completed. */
  private tryHandshake(): boolean {
    const headerEnd = this.buf.indexOf('\r\n\r\n');
    if (headerEnd === -1) {
      // Guard against malformed/huge headers.
      if (this.buf.length > 16 * 1024) this.terminate();
      return false;
    }
    const header = this.buf.subarray(0, headerEnd).toString('utf8');
    const match = /sec-websocket-key:\s*(.+)\r?\n/i.exec(header);
    if (!match) {
      this.socket.write('HTTP/1.1 400 Bad Request\r\n\r\n');
      this.terminate();
      return false;
    }
    const key = match[1]!.trim();
    const accept = sha1Base64(key + WS_MAGIC_GUID);
    const response =
      'HTTP/1.1 101 Switching Protocols\r\n' +
      'Upgrade: websocket\r\n' +
      'Connection: Upgrade\r\n' +
      `Sec-WebSocket-Accept: ${accept}\r\n\r\n`;
    this.socket.write(response);
    this.handshakeDone = true;
    // Keep any bytes that arrived after the header for frame parsing.
    this.buf = this.buf.subarray(headerEnd + 4);
    return true;
  }

  private parseFrames(): void {
    // Loop while a complete frame is buffered.
    for (;;) {
      if (this.buf.length < 2) return;
      const b0 = this.buf[0]!;
      const b1 = this.buf[1]!;
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f;
      let offset = 2;

      if (len === 126) {
        if (this.buf.length < 4) return;
        len = this.buf.readUInt16BE(2);
        offset = 4;
      } else if (len === 127) {
        if (this.buf.length < 10) return;
        // We never send/expect payloads above 32 bits; high word ignored.
        const low = this.buf.readUInt32BE(6);
        len = low;
        offset = 10;
      }

      let maskKey: Buffer | null = null;
      if (masked) {
        if (this.buf.length < offset + 4) return;
        maskKey = this.buf.subarray(offset, offset + 4);
        offset += 4;
      }

      if (this.buf.length < offset + len) return;
      let payload = this.buf.subarray(offset, offset + len);
      if (maskKey) {
        const unmasked = Buffer.allocUnsafe(len);
        for (let i = 0; i < len; i++) {
          unmasked[i] = payload[i]! ^ maskKey[i % 4]!;
        }
        payload = unmasked;
      }
      // Consume this frame.
      this.buf = this.buf.subarray(offset + len);

      this.handleFrame(fin, opcode, payload);
    }
  }

  private handleFrame(fin: boolean, opcode: number, payload: Buffer): void {
    switch (opcode) {
      case OPCODE_PING:
        // Respond with a pong echoing the payload.
        try {
          this.socket.write(encodeFrame(OPCODE_PONG, payload));
        } catch {
          this.terminate();
        }
        return;
      case OPCODE_PONG:
        return;
      case OPCODE_CLOSE:
        this.close();
        return;
      case 0x0: // continuation
        this.fragData = Buffer.concat([this.fragData, payload]);
        if (fin) {
          const full = this.fragData;
          this.fragData = Buffer.alloc(0);
          if (this.fragOpcode === OPCODE_TEXT) {
            this.emitText(full);
          }
          this.fragOpcode = 0;
        }
        return;
      case OPCODE_TEXT:
        if (fin) {
          this.emitText(payload);
        } else {
          this.fragOpcode = OPCODE_TEXT;
          this.fragData = Buffer.from(payload);
        }
        return;
      default:
        // Binary or unsupported opcodes are ignored (protocol is JSON/text).
        return;
    }
  }

  private emitText(payload: Buffer): void {
    try {
      this.onMessage(payload.toString('utf8'));
    } catch {
      // A bad message must never crash the server.
    }
  }
}

function encodeFrame(opcode: number, payload: Buffer): Buffer {
  const len = payload.length;
  let header: Buffer;
  if (len < 126) {
    header = Buffer.from([0x80 | opcode, len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeUInt32BE(0, 2);
    header.writeUInt32BE(len, 6);
  }
  return Buffer.concat([header, payload]);
}

export interface WSServerHandle {
  close: () => void;
  port: number;
}

/**
 * Create and start a WebSocket server.
 * @returns a promise resolving to a handle once the server is listening.
 */
export function createWebSocketServer(
  port: number,
  onConnection: (conn: WSConnection) => void,
): Promise<WSServerHandle> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const TcpSocket = getTcp();

    const server = TcpSocket.createServer((socket) => {
      const conn = new WSConnection(socket as unknown as RawSocket);
      // remoteAddress when available
      const addr = (socket as { remoteAddress?: string }).remoteAddress;
      if (addr) conn.remoteAddress = addr;
      onConnection(conn);
    });

    server.on('error', (err: Error) => {
      if (!settled) {
        settled = true;
        reject(err);
      }
    });

    server.listen({ port, host: '0.0.0.0' }, () => {
      settled = true;
      resolve({
        port,
        close: () => {
          try {
            server.close();
          } catch {
            // ignore
          }
        },
      });
    });
  });
}
