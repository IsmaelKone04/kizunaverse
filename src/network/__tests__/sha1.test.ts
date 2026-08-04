import { sha1Base64 } from '../sha1';

/**
 * SHA-1 is only used for the WebSocket opening handshake. If it drifts, no
 * client can connect at all — and the failure gives no clue as to why.
 */
describe('sha1Base64', () => {
  it('matches the known digest of the empty string', () => {
    expect(sha1Base64('')).toBe('2jmj7l5rSw0yVb/vlWAYkK/YBwk=');
  });

  it('matches the RFC 3174 test vector "abc"', () => {
    expect(sha1Base64('abc')).toBe('qZk+NkcGgWq6PiVxeFDCbJzQ2J0=');
  });

  // The exact example from RFC 6455 §1.3 — the handshake this code exists for.
  it('produces the accept key from the RFC 6455 example', () => {
    const key = 'dGhlIHNhbXBsZSBub25jZQ==';
    const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
    expect(sha1Base64(key + GUID)).toBe('s3pPLMBiTxaQ9kYGzzhZRbK+xOo=');
  });

  it('handles input longer than one 64-byte block', () => {
    expect(sha1Base64('a'.repeat(1000))).toBe('KR6abGaZSUm1e6XmUDYemPw2sbo=');
  });

  it('is stable across calls', () => {
    expect(sha1Base64('KizunaVerse')).toBe(sha1Base64('KizunaVerse'));
  });
});
