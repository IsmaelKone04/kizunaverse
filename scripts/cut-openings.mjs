#!/usr/bin/env node
/**
 * scripts/cut-openings.mjs
 *
 * Pure JS MP3 frame cutter — no ffmpeg, no re-encoding.
 * Reads source files from `opening/`, cuts a segment at the MPEG frame
 * boundary, writes the result to `src/assets/sounds/`.
 *
 * Usage:
 *   node scripts/cut-openings.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'opening');
const SOUNDS = path.join(ROOT, 'src', 'assets', 'sounds');

// ─── MP3 frame parsing ───────────────────────────────────────────────────────

/** Bitrate table [mpeg_version][layer][index] in kbps. 0 = bad/free. */
const BITRATES = {
  1: {
    1: [0, 32, 64, 96, 128, 160, 192, 224, 256, 288, 320, 352, 384, 416, 448, 0],
    2: [0, 32, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 384, 0],
    3: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0],
  },
  2: {
    1: [0, 32, 48, 56, 64, 80, 96, 112, 128, 144, 160, 176, 192, 224, 256, 0],
    2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0],
    3: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0],
  },
};

/** Sample rate table [mpeg_version][index] in Hz. */
const SAMPLE_RATES = {
  1:  [44100, 48000, 32000, 0],
  2:  [22050, 24000, 16000, 0],
  25: [11025, 12000,  8000, 0],
};

/** Samples per frame [mpeg_version][layer]. */
const SPF = {
  1:  { 1: 384, 2: 1152, 3: 1152 },
  2:  { 1: 384, 2: 1152, 3:  576 },
  25: { 1: 384, 2: 1152, 3:  576 },
};

/**
 * Parse one MPEG frame header at `offset`.
 * Returns { frameSize, frameDuration } or null if not a valid frame.
 */
function parseFrame(buf, offset) {
  if (offset + 4 > buf.length) return null;
  const b0 = buf[offset];
  const b1 = buf[offset + 1];
  const b2 = buf[offset + 2];

  // Sync word: first 11 bits = 1
  if (b0 !== 0xFF || (b1 & 0xE0) !== 0xE0) return null;

  const versionBits = (b1 >> 3) & 0x3;
  const version = versionBits === 3 ? 1 : versionBits === 2 ? 2 : versionBits === 0 ? 25 : null;
  if (!version) return null;

  const layerBits = (b1 >> 1) & 0x3;
  const layer = layerBits === 3 ? 1 : layerBits === 2 ? 2 : layerBits === 1 ? 3 : null;
  if (!layer) return null;

  const bitrateIdx = (b2 >> 4) & 0xF;
  const srIdx = (b2 >> 2) & 0x3;
  const padding = (b2 >> 1) & 0x1;

  const bitrateKbps = BITRATES[version === 25 ? 2 : version]?.[layer]?.[bitrateIdx];
  if (!bitrateKbps) return null;

  const sampleRate = SAMPLE_RATES[version]?.[srIdx];
  if (!sampleRate) return null;

  const spf = SPF[version]?.[layer];
  if (!spf) return null;

  let frameSize;
  if (layer === 1) {
    frameSize = (Math.floor(12 * bitrateKbps * 1000 / sampleRate) + padding) * 4;
  } else {
    frameSize = Math.floor(144 * bitrateKbps * 1000 / sampleRate) + padding;
  }

  if (frameSize < 21) return null;

  const frameDuration = spf / sampleRate; // seconds
  return { frameSize, frameDuration };
}

/**
 * Some "mp3" downloads are actually MP4/DASH containers saved with the wrong
 * extension (yt-dlp postprocessing mismatch). Slicing those at raw byte
 * offsets produces syntactically-valid-looking but unplayable garbage,
 * because the frame scanner starts matching false sync words inside the
 * container's binary box data. Detect the `ftyp` box signature up front and
 * bail out instead of silently mis-cutting.
 */
function isMp4Container(buf) {
  return buf.length > 12 && buf.toString('ascii', 4, 8) === 'ftyp';
}

/** Returns the byte offset just past the ID3v2 header (0 if none). */
function skipId3v2(buf) {
  if (buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) {
    // Syncsafe integer: 4 bytes, bit 7 of each byte is 0
    const size =
      ((buf[6] & 0x7F) << 21) |
      ((buf[7] & 0x7F) << 14) |
      ((buf[8] & 0x7F) << 7) |
       (buf[9] & 0x7F);
    return 10 + size;
  }
  return 0;
}

/**
 * Cut a segment from an MP3 buffer at MPEG frame boundaries.
 * @param {Buffer} buf   - full MP3 file
 * @param {number} start - start time in seconds
 * @param {number} dur   - duration in seconds (Infinity = to end)
 * @returns {Buffer} the sliced segment (no re-encoding)
 */
function cutMp3(buf, start, dur) {
  let pos = skipId3v2(buf);
  let time = 0;
  let startOffset = -1;
  let endOffset = buf.length;

  while (pos < buf.length - 4) {
    if (buf[pos] !== 0xFF || (buf[pos + 1] & 0xE0) !== 0xE0) {
      pos++;
      continue;
    }

    const frame = parseFrame(buf, pos);
    if (!frame) {
      pos++;
      continue;
    }

    if (startOffset === -1 && time >= start) {
      startOffset = pos;
    }

    if (startOffset !== -1 && time >= start + dur) {
      endOffset = pos;
      break;
    }

    time += frame.frameDuration;
    pos += frame.frameSize;
  }

  if (startOffset === -1) return buf; // couldn't find start — return original
  return buf.slice(startOffset, endOffset);
}

// ─── File list ───────────────────────────────────────────────────────────────

/**
 * Each entry: { src, dest, start, duration }
 * - src    : filename (without extension) inside `opening/`
 * - dest   : path relative to `src/assets/sounds/`
 * - start  : seconds to skip at the beginning
 * - duration: seconds to keep (Infinity = to end)
 */
const FILES = [
  // ── Ambient naruto themes (45 s loop sections) ──────────────────────────
  { src: 'Naruto-Akatsuki-Theme', dest: 'naruto-theme-1.mp3', start: 2, duration: 45 },
  { src: 'naruto-sadness-theme',  dest: 'naruto-theme-2.mp3', start: 2, duration: 45 },

  // ── Record fanfare ───────────────────────────────────────────────────────
  { src: 'dattebayo', dest: 'dattebayo.mp3', start: 0, duration: 10 },

  // ── Naruto openings (12 s blind-test clips) ──────────────────────────────
  { src: 'naruto-blue-bird',  dest: 'openings/naruto-blue-bird.mp3',  start: 2, duration: 12 },
  { src: 'naruto-go',         dest: 'openings/naruto-go.mp3',         start: 2, duration: 12 },
  { src: 'naruto-rocks',      dest: 'openings/naruto-rocks.mp3',      start: 2, duration: 12 },
  { src: 'naruto-sign',       dest: 'openings/naruto-sign.mp3',       start: 2, duration: 12 },
  { src: 'naruto-silhouette', dest: 'openings/naruto-silhouette.mp3', start: 2, duration: 12 },
  { src: 'Naruto-Opening1',   dest: 'openings/naruto-opening1.mp3',   start: 2, duration: 12 },
  { src: 'Naruto-Hotaru-no-Hikari', dest: 'openings/naruto-hotaru-no-hikari.mp3', start: 2, duration: 12 },

  // ── Death Note ───────────────────────────────────────────────────────────
  { src: 'deathnote-the-world',       dest: 'openings/deathnote-the-world.mp3',       start: 2, duration: 12 },
  { src: 'deathnote-whats-up-people', dest: 'openings/deathnote-whats-up-people.mp3', start: 2, duration: 12 },

  // ── Dragon Ball ──────────────────────────────────────────────────────────
  { src: 'dragonball-cha-la-head-cha-la',    dest: 'openings/dragonball-cha-la-head-cha-la.mp3',    start: 2, duration: 12 },
  { src: 'dragonball-chozetsu-dynamic',      dest: 'openings/dragonball-chozetsu-dynamic.mp3',      start: 2, duration: 12 },
  { src: 'dragonball-dan-dan',               dest: 'openings/dragonball-dan-dan.mp3',               start: 2, duration: 12 },
  { src: 'dragonball-makafushigi-adventure', dest: 'openings/dragonball-makafushigi-adventure.mp3', start: 2, duration: 12 },
  { src: 'dragonball-we-gotta-power',        dest: 'openings/dragonball-we-gotta-power.mp3',        start: 2, duration: 12 },

  // ── One Piece ────────────────────────────────────────────────────────────
  { src: 'onepiece-hope',          dest: 'openings/onepiece-hope.mp3',          start: 2, duration: 12 },
  { src: 'onepiece-over-the-top',  dest: 'openings/onepiece-over-the-top.mp3',  start: 2, duration: 12 },
  { src: 'onepiece-share-the-world', dest: 'openings/onepiece-share-the-world.mp3', start: 2, duration: 12 },
  { src: 'onepiece-we-are',        dest: 'openings/onepiece-we-are.mp3',        start: 2, duration: 12 },

  // ── Divers ───────────────────────────────────────────────────────────────
  { src: 'Conan',               dest: 'openings/conan.mp3',               start: 2, duration: 12 },
  { src: 'DAN-DA-DAN-Opening-1',dest: 'openings/dan-da-dan-opening1.mp3', start: 2, duration: 12 },
  { src: 'L-ecole-des-Champions',dest: 'openings/ecole-des-champions.mp3',start: 2, duration: 12 },
  { src: 'Mashle-opening1',     dest: 'openings/mashle-opening1.mp3',     start: 2, duration: 12 },
  { src: 'Nicky_Larson',        dest: 'openings/nicky-larson.mp3',        start: 2, duration: 12 },
  { src: 'Gegege-no-Kitaro',    dest: 'openings/gegege-no-kitaro.mp3',    start: 2, duration: 12 },
  {
    src: 'Seishun-Buta-Yarou-wa-Bunny-Girl-Senpai-no-Yume-wo-Minai-Ending',
    dest: 'openings/bunny-girl-senpai-ending.mp3',
    start: 2, duration: 12,
  },
];

// ─── Run ─────────────────────────────────────────────────────────────────────

fs.mkdirSync(path.join(SOUNDS, 'openings'), { recursive: true });

let ok = 0, skipped = 0;

for (const { src, dest, start, duration } of FILES) {
  const srcPath = path.join(SRC, src + '.mp3');
  if (!fs.existsSync(srcPath)) {
    console.log(`  SKIP  ${src}.mp3`);
    skipped++;
    continue;
  }

  const buf = fs.readFileSync(srcPath);
  if (isMp4Container(buf)) {
    console.log(`  SKIP  ${src}.mp3 (MP4/DASH container, not real MP3 — re-source it)`);
    skipped++;
    continue;
  }
  const cut = cutMp3(buf, start, duration);
  const destPath = path.join(SOUNDS, dest);
  fs.writeFileSync(destPath, cut);

  const kb = (cut.length / 1024).toFixed(0);
  const saved = (((buf.length - cut.length) / buf.length) * 100).toFixed(0);
  console.log(`  OK    ${src}.mp3 → ${dest} (${kb} Ko, −${saved}%)`);
  ok++;
}

console.log(`\n✓ ${ok} fichier(s) traité(s), ${skipped} ignoré(s) (absent).`);
