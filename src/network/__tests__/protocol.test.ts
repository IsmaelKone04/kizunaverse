import { PROTOCOL_VERSION } from '@/types';
import { DedupTracker, decodeMessage, encodeMessage } from '../protocol';

describe('encodeMessage / decodeMessage', () => {
  it('round-trips a message with its envelope', () => {
    const wire = encodeMessage({ type: 'ready', ready: true });
    const env = decodeMessage(wire);

    expect(env).not.toBeNull();
    expect(env!.v).toBe(PROTOCOL_VERSION);
    expect(typeof env!.mid).toBe('string');
    expect(env!.payload).toEqual({ type: 'ready', ready: true });
  });

  it('gives every message a distinct id', () => {
    const ids = new Set(
      Array.from({ length: 500 }, () => decodeMessage(encodeMessage({ type: 'leave' }))!.mid),
    );
    expect(ids.size).toBe(500);
  });

  // Anything can arrive on a socket. Decoding must fail quietly, never throw:
  // a crash here takes the whole connection down.
  it.each([
    ['not json at all', 'hello'],
    ['truncated json', '{"v":1,"mid":"m1","payload":{"typ'],
    ['an array', '[]'],
    ['null', 'null'],
    ['no payload', '{"v":1,"mid":"m1"}'],
    ['no mid', '{"v":1,"payload":{"type":"leave"}}'],
    ['a numeric mid', '{"v":1,"mid":7,"payload":{"type":"leave"}}'],
    ['a payload without a type', '{"v":1,"mid":"m1","payload":{}}'],
    ['a non-string type', '{"v":1,"mid":"m1","payload":{"type":3}}'],
    ['an empty string', ''],
  ])('rejects %s', (_label, input) => {
    expect(decodeMessage(input)).toBeNull();
  });
});

describe('DedupTracker', () => {
  it('accepts a message once', () => {
    const d = new DedupTracker();
    expect(d.accept('m1')).toBe(true);
    expect(d.accept('m1')).toBe(false);
    expect(d.accept('m2')).toBe(true);
  });

  it('forgets ids beyond its window, so an old id is accepted again', () => {
    const d = new DedupTracker();
    d.accept('first');
    for (let i = 0; i < 5000; i++) d.accept(`m${i}`);
    // Not a bug: the window is finite by design, and a replay that far back
    // cannot happen within one reconnection.
    expect(d.accept('first')).toBe(true);
  });

  it('starts clean after a reset', () => {
    const d = new DedupTracker();
    d.accept('m1');
    d.reset();
    expect(d.accept('m1')).toBe(true);
  });
});
