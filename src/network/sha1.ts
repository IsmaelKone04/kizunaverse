import { Buffer } from 'buffer';

/**
 * Pure-JS SHA-1 used only for the WebSocket handshake (RFC 6455 §1.3).
 * Returns the base64 of SHA-1(input). Input is treated as Latin-1/ASCII,
 * which is correct for a Sec-WebSocket-Key (base64) + GUID concatenation.
 */
export function sha1Base64(input: string): string {
  const bytes = sha1Bytes(input);
  return Buffer.from(bytes).toString('base64');
}

function rotl(n: number, s: number): number {
  return (n << s) | (n >>> (32 - s));
}

function sha1Bytes(message: string): Uint8Array {
  // Convert string to byte array (Latin-1).
  const msg: number[] = [];
  for (let i = 0; i < message.length; i++) {
    msg.push(message.charCodeAt(i) & 0xff);
  }

  const ml = msg.length * 8;
  msg.push(0x80);
  while (msg.length % 64 !== 56) msg.push(0);

  // Append 64-bit big-endian length.
  const hi = Math.floor(ml / 0x100000000);
  const lo = ml >>> 0;
  msg.push((hi >>> 24) & 0xff, (hi >>> 16) & 0xff, (hi >>> 8) & 0xff, hi & 0xff);
  msg.push((lo >>> 24) & 0xff, (lo >>> 16) & 0xff, (lo >>> 8) & 0xff, lo & 0xff);

  let h0 = 0x67452301;
  let h1 = 0xefcdab89;
  let h2 = 0x98badcfe;
  let h3 = 0x10325476;
  let h4 = 0xc3d2e1f0;

  const w = new Array<number>(80);

  for (let chunk = 0; chunk < msg.length; chunk += 64) {
    for (let i = 0; i < 16; i++) {
      const j = chunk + i * 4;
      w[i] =
        ((msg[j]! << 24) | (msg[j + 1]! << 16) | (msg[j + 2]! << 8) | msg[j + 3]!) >>> 0;
    }
    for (let i = 16; i < 80; i++) {
      w[i] = rotl(w[i - 3]! ^ w[i - 8]! ^ w[i - 14]! ^ w[i - 16]!, 1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;

    for (let i = 0; i < 80; i++) {
      let f: number;
      let k: number;
      if (i < 20) {
        f = (b & c) | (~b & d);
        k = 0x5a827999;
      } else if (i < 40) {
        f = b ^ c ^ d;
        k = 0x6ed9eba1;
      } else if (i < 60) {
        f = (b & c) | (b & d) | (c & d);
        k = 0x8f1bbcdc;
      } else {
        f = b ^ c ^ d;
        k = 0xca62c1d6;
      }
      const temp = (rotl(a, 5) + f + e + k + w[i]!) >>> 0;
      e = d;
      d = c;
      c = rotl(b, 30) >>> 0;
      b = a;
      a = temp;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
  }

  const out = new Uint8Array(20);
  const hs = [h0, h1, h2, h3, h4];
  for (let i = 0; i < 5; i++) {
    out[i * 4] = (hs[i]! >>> 24) & 0xff;
    out[i * 4 + 1] = (hs[i]! >>> 16) & 0xff;
    out[i * 4 + 2] = (hs[i]! >>> 8) & 0xff;
    out[i * 4 + 3] = hs[i]! & 0xff;
  }
  return out;
}
