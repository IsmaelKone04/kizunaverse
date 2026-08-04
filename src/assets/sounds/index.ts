/**
 * Local audio asset registry (strict offline — no remote/CDN audio).
 *
 * Audio files are NOT bundled by default to keep the repo light and avoid
 * shipping copyrighted material. Drop your own `.mp3` / `.wav` files into this
 * folder and uncomment the matching `require(...)` line below. Any key left
 * `undefined` is simply skipped at play time (the game stays fully functional
 * without sound).
 *
 * For the "Openings" blind-test category, add clips here and reference their
 * key via the `audio` field of a question in `src/data/questions.json`.
 */
export type SoundKey =
  | 'click'
  | 'select'
  | 'join'
  | 'countdown'
  | 'question'
  | 'tick'
  | 'correct'
  | 'wrong'
  | 'reveal'
  | 'victory'
  | 'defeat'
  | 'gage'
  | 'ambient';

export const SOUND_ASSETS: Partial<Record<SoundKey, number>> = {
  click: require('./click.wav'),
  select: require('./select.wav'),
  countdown: require('./countdown.wav'),
  tick: require('./tick.wav'),
  question: require('./question.wav'),
  correct: require('./correct.wav'),
  wrong: require('./wrong.wav'),
  reveal: require('./reveal.wav'),
  victory: require('./victory.wav'),
  defeat: require('./defeat.wav'),
  gage: require('./gage.wav'),
  join: require('./join.wav'),
  // Boucle synthétisée par `scripts/gen-ambient.mjs` — raccordable à
  // l'échantillon près, et sans ayant droit.
  ambient: require('./ambient.wav'),
};
