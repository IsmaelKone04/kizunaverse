#!/usr/bin/env node
/**
 * Génère la boucle d'ambiance du salon (`ambient`).
 *
 * Le son est synthétisé plutôt que téléchargé, pour deux raisons concrètes :
 *
 *  1. Une boucle doit boucler. Un morceau récupéré ailleurs claque au point de
 *     raccord, et sans ffmpeg sur la machine il n'y a aucun moyen de le
 *     recouper proprement.
 *  2. Aucune question de droits ne se pose sur un fichier calculé.
 *
 * La boucle est exactement raccordable par construction : toutes les fréquences
 * et tous les LFO sont des multiples entiers de 1/DUREE Hz, donc chaque
 * oscillateur revient à sa phase de départ à la fin du fichier. Pas de fondu,
 * pas de clic.
 *
 *   node scripts/gen-ambient.mjs
 */

import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  'src',
  'assets',
  'sounds',
  'ambient.wav',
);

const RATE = 22050; // le pad ne monte pas au-delà de ~2 kHz ; inutile d'aller plus haut
const DUR = 16; // secondes
const N = RATE * DUR;
const TAU = Math.PI * 2;

/** Aligne une fréquence sur la grille harmonique de la boucle (1/DUR Hz). */
const grid = (f) => Math.round(f * DUR) / DUR;

/**
 * Un accord de la mineur neuvième : assez ouvert pour ne pas fatiguer sur la
 * durée d'un salon, assez coloré pour ne pas sonner comme une tonalité
 * d'attente téléphonique.
 *
 * `k` est le nombre de cycles du LFO d'amplitude sur la boucle — entier, donc
 * raccordable. Des valeurs premières entre elles évitent que les voix
 * respirent toutes ensemble.
 */
const VOICES = [
  { f: 110.0, a: 0.55, k: 1 }, // La2
  { f: 164.81, a: 0.38, k: 2 }, // Mi3
  { f: 220.0, a: 0.34, k: 3 }, // La3
  { f: 261.63, a: 0.26, k: 5 }, // Do4
  { f: 329.63, a: 0.2, k: 3 }, // Mi4
  { f: 493.88, a: 0.13, k: 7 }, // Si4 — la neuvième
  { f: 659.25, a: 0.06, k: 5 }, // Mi5 — le scintillement
];

const DETUNE = 1.0015; // léger désaccord : deux voix par note, ça donne la largeur
const HARM2 = 0.11; // octave
const HARM3 = 0.045; // quinte de l'octave

const buf = new Float64Array(N);

for (const { f, a, k } of VOICES) {
  const pair = [grid(f), grid(f * DETUNE)];
  const lfoPhase = (k * Math.PI) / 3; // décale les respirations les unes des autres
  for (const base of pair) {
    const f2 = grid(base * 2);
    const f3 = grid(base * 3);
    for (let i = 0; i < N; i++) {
      const t = i / RATE;
      const lfo = 0.68 + 0.32 * Math.sin((TAU * k * t) / DUR + lfoPhase);
      buf[i] +=
        a *
        0.5 *
        lfo *
        (Math.sin(TAU * base * t) +
          HARM2 * Math.sin(TAU * f2 * t) +
          HARM3 * Math.sin(TAU * f3 * t));
    }
  }
}

// Respiration d'ensemble, un aller-retour sur la boucle.
for (let i = 0; i < N; i++) {
  const t = i / RATE;
  buf[i] *= 0.86 + 0.14 * Math.sin((TAU * t) / DUR);
}

// Passe-bas à un pôle pour arrondir les harmoniques. L'état du filtre diffère
// entre le début et la fin, ce qui rouvrirait un clic : on le fait tourner sur
// deux boucles d'affilée et on ne garde que la seconde, déjà stabilisée.
const fc = 2400;
const alpha = 1 - Math.exp((-TAU * fc) / RATE);
let z = 0;
for (let pass = 0; pass < 2; pass++) {
  for (let i = 0; i < N; i++) {
    z += alpha * (buf[i] - z);
    if (pass === 1) buf[i] = z;
  }
}

// Un lit d'ambiance ne doit jamais couvrir la voix ni les effets : on vise
// large sous le plein niveau, le réglage de volume fait le reste.
let peak = 0;
for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(buf[i]));
const gain = (peak > 0 ? 0.34 / peak : 0) * 32767;

const data = Buffer.alloc(N * 2);
for (let i = 0; i < N; i++) data.writeInt16LE(Math.round(buf[i] * gain), i * 2);

const header = Buffer.alloc(44);
header.write('RIFF', 0, 'ascii');
header.writeUInt32LE(36 + data.length, 4);
header.write('WAVE', 8, 'ascii');
header.write('fmt ', 12, 'ascii');
header.writeUInt32LE(16, 16); // taille du bloc fmt
header.writeUInt16LE(1, 20); // PCM
header.writeUInt16LE(1, 22); // mono
header.writeUInt32LE(RATE, 24);
header.writeUInt32LE(RATE * 2, 28); // octets par seconde
header.writeUInt16LE(2, 32); // alignement de bloc
header.writeUInt16LE(16, 34); // bits par échantillon
header.write('data', 36, 'ascii');
header.writeUInt32LE(data.length, 40);

const wav = Buffer.concat([header, data]);
writeFileSync(OUT, wav);
console.log(
  `ambient.wav  ${DUR}s  ${RATE} Hz mono  ${(wav.length / 1024).toFixed(0)} Ko  ` +
    `(raccord : échantillon 0 = ${data.readInt16LE(0)}, dernier = ${data.readInt16LE((N - 1) * 2)})`,
);
