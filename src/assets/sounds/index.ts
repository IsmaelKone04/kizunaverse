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

// Example once you add files:
//   click: require('./click.mp3'),
export const SOUND_ASSETS: Partial<Record<SoundKey, number>> = {
  // click: require('./click.mp3'),
  // select: require('./select.mp3'),
  // correct: require('./correct.mp3'),
  // wrong: require('./wrong.mp3'),
  // victory: require('./victory.mp3'),
  // defeat: require('./defeat.mp3'),
  // countdown: require('./countdown.mp3'),
};
