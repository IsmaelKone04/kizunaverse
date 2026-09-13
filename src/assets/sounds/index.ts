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
  | 'ambient'
  | 'narutoTheme1'
  | 'narutoTheme2'
  | 'dattebayo'
  | 'openingNarutoBlueBird'
  | 'openingNarutoGo'
  | 'openingNarutoRocks'
  | 'openingNarutoSign'
  | 'openingNarutoSilhouette'
  | 'openingNarutoHotaruNoHikari'
  | 'openingNarutoOpening1'
  | 'openingDeathnoteTheWorld'
  | 'openingDeathnoteWhatsUpPeople'
  | 'openingDragonballChaLaHeadChaLa'
  | 'openingDragonballChozetsuDynamic'
  | 'openingDragonballDanDan'
  | 'openingDragonballMakafushigiAdventure'
  | 'openingDragonballWeGottaPower'
  | 'openingOnepieceHope'
  | 'openingOnepieceOverTheTop'
  | 'openingOnepieceShareTheWorld'
  | 'openingOnepieceWeAre'
  | 'openingConan'
  | 'openingDanDaDan'
  | 'openingEcoleDesChampions'
  | 'openingMashle'
  | 'openingGegegeNoKitaro'
  | 'openingNickyLarson'
  | 'openingBunnyGirlSenpaiEnding';

/** Naruto themes used as the ambient loop pool (randomly picked each session). */
export const NARUTO_AMBIENT_KEYS: SoundKey[] = ['narutoTheme1', 'narutoTheme2'];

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
  // Naruto ambient themes — 45 s sections cut by scripts/cut-openings.mjs
  narutoTheme1: require('./naruto-theme-1.mp3'),
  narutoTheme2: require('./naruto-theme-2.mp3'),
  // Dattebayo — plays when the player beats their personal best score
  dattebayo: require('./dattebayo.mp3'),
  // Openings blind-test clips — 12 s extracts cut by scripts/cut-openings.mjs.
  // Only registered here once a question in questions.json actually points
  // at the key via its `audio` field; the rest sit ready for future content.
  openingNarutoBlueBird: require('./openings/naruto-blue-bird.mp3'),
  openingNarutoGo: require('./openings/naruto-go.mp3'),
  openingNarutoRocks: require('./openings/naruto-rocks.mp3'),
  openingNarutoSign: require('./openings/naruto-sign.mp3'),
  openingNarutoSilhouette: require('./openings/naruto-silhouette.mp3'),
  openingNarutoHotaruNoHikari: require('./openings/naruto-hotaru-no-hikari.mp3'),
  openingNarutoOpening1: require('./openings/naruto-opening1.mp3'),
  openingDeathnoteTheWorld: require('./openings/deathnote-the-world.mp3'),
  openingDeathnoteWhatsUpPeople: require('./openings/deathnote-whats-up-people.mp3'),
  openingDragonballChaLaHeadChaLa: require('./openings/dragonball-cha-la-head-cha-la.mp3'),
  openingDragonballChozetsuDynamic: require('./openings/dragonball-chozetsu-dynamic.mp3'),
  openingDragonballDanDan: require('./openings/dragonball-dan-dan.mp3'),
  openingDragonballMakafushigiAdventure: require('./openings/dragonball-makafushigi-adventure.mp3'),
  openingDragonballWeGottaPower: require('./openings/dragonball-we-gotta-power.mp3'),
  openingOnepieceHope: require('./openings/onepiece-hope.mp3'),
  openingOnepieceOverTheTop: require('./openings/onepiece-over-the-top.mp3'),
  openingOnepieceShareTheWorld: require('./openings/onepiece-share-the-world.mp3'),
  openingOnepieceWeAre: require('./openings/onepiece-we-are.mp3'),
  openingConan: require('./openings/conan.mp3'),
  openingDanDaDan: require('./openings/dan-da-dan-opening1.mp3'),
  openingEcoleDesChampions: require('./openings/ecole-des-champions.mp3'),
  openingMashle: require('./openings/mashle-opening1.mp3'),
  openingGegegeNoKitaro: require('./openings/gegege-no-kitaro.mp3'),
  openingNickyLarson: require('./openings/nicky-larson.mp3'),
  openingBunnyGirlSenpaiEnding: require('./openings/bunny-girl-senpai-ending.mp3'),
};
