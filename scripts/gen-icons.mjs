#!/usr/bin/env node
/**
 * Génère les icônes de l'application (marque KizunaVerse).
 *
 * Les fichiers livrés jusqu'ici étaient des carrés unis #0B0B14 : l'application
 * n'avait aucun signe distinctif sur l'écran d'accueil. Le motif est dessiné ici
 * plutôt que téléchargé — c'est le seul moyen d'avoir un visuel dont les droits
 * ne posent aucune question, et il reste modifiable (une constante à changer).
 *
 * Le motif : deux anneaux entrelacés — le lien, « kizuna » — aux deux couleurs
 * de la marque (violet primaire, cyan secondaire).
 *
 *   node scripts/gen-icons.mjs
 *
 * Aucune dépendance : l'encodeur PNG tient en trente lignes au-dessus de zlib.
 */

import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets', 'images');

// ---------------------------------------------------------------- palette ---

const BG = [0x0b, 0x0b, 0x14];
const VIOLET = [
  [0x7c, 0x5c, 0xff],
  [0xb7, 0x94, 0xff],
];
const CYAN = [
  [0x22, 0xd3, 0xee],
  [0x7d, 0xe9, 0xf9],
];

// ------------------------------------------------------------ encodeur PNG ---

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(size, rgba) {
  const stride = size * 4;
  // Filter type 0 (None) on every scanline: the images are small and smooth,
  // the gain from a smarter filter would not justify the code.
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0;
    Buffer.from(rgba.buffer, y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // 8 bits par canal
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ----------------------------------------------------------------- dessin ---

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const lerp = (a, b, t) => a + (b - a) * t;

function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

/** Distance signée à un anneau : négative à l'intérieur du trait. */
function ringSdf(x, y, cx, cy, radius, width) {
  return Math.abs(Math.hypot(x - cx, y - cy) - radius) - width / 2;
}

/**
 * @param size      côté de l'image, en pixels
 * @param opaque    remplir le fond (icône, splash) ou le laisser transparent
 *                  (adaptive-icon : Android compose lui-même le fond)
 * @param scale     taille du motif ; 1 = zone de sécurité d'une icône adaptative
 * @param glow      halo radial derrière le motif (fonds opaques uniquement)
 */
function render(size, { opaque, scale = 1, glow = false }) {
  const px = new Uint8Array(size * size * 4);
  const c = size / 2;
  // Géométrie normalisée sur 1024 px, puis mise à l'échelle.
  const u = (size / 1024) * scale;
  const radius = 150 * u;
  const width = 46 * u;
  const offset = 110 * u;
  const aa = 1.1; // largeur du dégradé d'antialiasing, en pixels

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const fx = x + 0.5;
      const fy = y + 0.5;

      let r = BG[0];
      let g = BG[1];
      let b = BG[2];
      let a = opaque ? 1 : 0;

      if (glow) {
        const d = Math.hypot(fx - c, fy - c) / (0.46 * size);
        const t = 0.16 * Math.exp(-d * d * 2.4);
        r = lerp(r, 0x7c, t);
        g = lerp(g, 0x5c, t);
        b = lerp(b, 0xff, t);
      }

      // Dégradé diagonal commun, pour que les deux anneaux soient éclairés
      // depuis le même point plutôt que chacun dans son coin.
      const t = clamp01((fx + fy) / (2 * size));

      const paint = (cov, [c0, c1]) => {
        if (cov <= 0) return;
        const sr = lerp(c0[0], c1[0], t);
        const sg = lerp(c0[1], c1[1], t);
        const sb = lerp(c0[2], c1[2], t);
        const na = cov + a * (1 - cov);
        // Compositage « source over » en couleurs prémultipliées puis remises
        // à plat : sans ça, les bords sur fond transparent virent au noir.
        r = na === 0 ? 0 : (sr * cov + r * a * (1 - cov)) / na;
        g = na === 0 ? 0 : (sg * cov + g * a * (1 - cov)) / na;
        b = na === 0 ? 0 : (sb * cov + b * a * (1 - cov)) / na;
        a = na;
      };

      const covL = 1 - smoothstep(-aa, aa, ringSdf(fx, fy, c - offset, c, radius, width));
      const covR = 1 - smoothstep(-aa, aa, ringSdf(fx, fy, c + offset, c, radius, width));

      // L'entrelacement tient dans cette inversion d'ordre : au-dessus du
      // centre l'anneau gauche passe devant, en dessous c'est le droit.
      if (fy < c) {
        paint(covR, CYAN);
        paint(covL, VIOLET);
      } else {
        paint(covL, VIOLET);
        paint(covR, CYAN);
      }

      px[i] = Math.round(r);
      px[i + 1] = Math.round(g);
      px[i + 2] = Math.round(b);
      px[i + 3] = Math.round(a * 255);
    }
  }
  return px;
}

// ------------------------------------------------------------------ sortie ---

const targets = [
  // Le motif est plus généreux ici : l'icône classique n'a pas de zone de
  // sécurité à respecter, contrairement à l'adaptative qu'Android recadre.
  ['icon.png', 1024, { opaque: true, scale: 1.45, glow: true }],
  // 1.13 amène le motif à ~651 px de large : Android recadre les icônes
  // adaptatives à un disque central de 66 % (676 px), on reste juste dedans.
  ['adaptive-icon.png', 1024, { opaque: false, scale: 1.13 }],
  ['splash.png', 1024, { opaque: true, scale: 0.95, glow: true }],
  ['favicon.png', 64, { opaque: true, scale: 1.5 }],
];

mkdirSync(OUT, { recursive: true });
for (const [name, size, opts] of targets) {
  const png = encodePng(size, render(size, opts));
  writeFileSync(resolve(OUT, name), png);
  console.log(`${name.padEnd(20)} ${size}×${size}  ${(png.length / 1024).toFixed(1)} Ko`);
}
