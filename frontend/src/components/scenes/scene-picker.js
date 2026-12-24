// Chooses an illustrated scene for a chapter or community part. The bundled demo stories
// have hand-picked scenes; any other text is matched by keywords (English and Turkish),
// then by genre, so stories that members write get a fitting scene too.

import { bundledScenes, sceneVariants } from './bundled-scenes.js';

export const SCENE_META = {
  village: { label: 'Village at dusk', mood: 'dusk' },
  forest: { label: 'Paper forest', mood: 'forest' },
  wolf: { label: 'Paper wolf in a clearing', mood: 'forest' },
  tower: { label: 'Inside the clock tower', mood: 'night' },
  rooftops: { label: 'Rooftops at night', mood: 'night' },
  shattered: { label: 'Scattered echoes', mood: 'night' },
  well: { label: 'Looking down the old well', mood: 'deep' },
  tunnel: { label: 'Tunnel under the village', mood: 'warm' },
  river: { label: 'River of ink', mood: 'deep' },
  maproom: { label: 'Room full of maps', mood: 'warm' },
  road: { label: 'An unwritten road', mood: 'light' },
  dawn: { label: 'Sunrise over the village', mood: 'dawn' },
  station: { label: 'Night railway platform', mood: 'night' },
  lighthouse: { label: 'Lighthouse by the sea', mood: 'deep' },
  book: { label: 'Inside a book', mood: 'light' },
  hollow: { label: 'Something watching in the dark', mood: 'night' },
  space: { label: 'Signal beyond the moon', mood: 'night' },
  corridor: { label: 'Corridor of a sleeping ship', mood: 'night' },
  sleepers: { label: 'Hall of the sleepers', mood: 'deep' },
  alongside: { label: 'Between two ships', mood: 'night' },
  garden: { label: 'Garden under glass', mood: 'forest' },
  courtyard: { label: 'Courtyard in the rain', mood: 'night' },
  oldroom: { label: 'A room by lamplight', mood: 'warm' },
  stairwell: { label: 'The old staircase', mood: 'dusk' },
  // Scenes about one thing: the camera keeps it in sight.
  cabin: { label: 'A cup beside the bunk', mood: 'warm', steady: true },
  marks: { label: 'Scratches in the wall', mood: 'night', steady: true },
  logbook: { label: 'The captain’s log', mood: 'warm', steady: true },
  hullknock: { label: 'A clock on the inner hull', mood: 'night', steady: true },
  monitors: { label: 'A wall of screens', mood: 'night', steady: true },
  suits: { label: 'Locker of the spacesuits', mood: 'night', steady: true },
  radio: { label: 'A mended radio', mood: 'warm', steady: true },
  bedroom: { label: 'Light under a door', mood: 'warm', steady: true },
  vitals: { label: 'A heartbeat on a screen', mood: 'night', steady: true },
  drawing: { label: 'A sheet of paper by lamplight', mood: 'warm', steady: true },
  harbour: { label: 'Harbour lights in the dark', mood: 'night', steady: true },
  outerdoor: { label: 'The outer door', mood: 'night', steady: true },
  hullwalk: { label: 'A walk over the hull', mood: 'night', steady: true },
  rope: { label: 'A rope between two ships', mood: 'night', steady: true },
  visor: { label: 'Two helmets face to face', mood: 'night', steady: true },
  flashes: { label: 'Three flashes of a lamp', mood: 'night', steady: true },
  facade: { label: 'Forty windows across the courtyard', mood: 'night', steady: true },
  parcels: { label: 'Something left at the door', mood: 'night', steady: true },
  doorbells: { label: 'A panel of doorbells', mood: 'night', steady: true },
  keys: { label: 'A bunch of keys', mood: 'warm', steady: true },
  keyhole: { label: 'Through a keyhole', mood: 'night', steady: true },
  letter: { label: 'A letter read too late', mood: 'warm', steady: true },
  sewing: { label: 'A sewing machine at night', mood: 'warm', steady: true },
  table: { label: 'A table laid for guests', mood: 'warm', steady: true },
  floor: { label: 'A lamp fallen on the floor', mood: 'night', steady: true },
  shadows: { label: 'Shadows on the wall', mood: 'night', steady: true },
  gramophone: { label: 'An old gramophone', mood: 'warm', steady: true },
  livinglight: { label: 'A light that is alive', mood: 'warm', steady: true },
  visitor: { label: 'Something vast under the sea', mood: 'deep', steady: true },
  tube: { label: 'A brass speaking tube', mood: 'warm', steady: true },
  channel: { label: 'Boat lights on the reef channel', mood: 'deep', steady: true },
  chain: { label: 'A great chain in the shaft', mood: 'deep', steady: true },
  store: { label: 'A store nobody has opened', mood: 'night', steady: true },
  stones: { label: 'Nineteen stones in the snow', mood: 'light', steady: true },
  paperboats: { label: 'Paper boats with a light inside', mood: 'deep', steady: true },
  coats: { label: 'Coats without their people', mood: 'night', steady: true },
  chart: { label: 'A course on a sea chart', mood: 'warm', steady: true },
  bigclock: { label: 'The face of a clock', mood: 'night', steady: true },
  carriage: { label: 'Inside the night express', mood: 'warm', steady: true },
  bridge: { label: 'The bridge over the black river', mood: 'deep', steady: true },
  coupling: { label: 'A hook between two carriages', mood: 'warm', steady: true },
  engine: { label: 'The fire of the engine', mood: 'warm', steady: true },
  levers: { label: 'Twenty levers in a signal box', mood: 'night', steady: true },
  jars: { label: 'Echoes kept in jars', mood: 'warm', steady: true },
  choir: { label: 'A choir in silver water', mood: 'deep', steady: true },
  echo: { label: 'A golden ring over the roofs', mood: 'dusk', steady: true },
  frames: { label: 'A gallery of portraits', mood: 'warm', steady: true },
};

const BY_TITLE = {
  ...bundledScenes,
  'The Bell at Dusk': 'village',
  'A Forest of Letters': 'forest',
  'The Clock Keeper': 'jars',
  'Letters Delivered': 'dawn',
  'The Last Echo': 'jars',
  'The Well Beneath the Square': 'well',
  'The Unsigned Letter': 'letter',
  'The Paper Wolf': 'wolf',
  'The Stopped Hour': 'bigclock',
  'Stealing the Jar': 'jars',
  'The Drowned Choir': 'choir',
  'The Door Under the Village': 'tunnel',
  'Grandmother’s Secret': 'tower',
  'The River of Ink': 'river',
  'The Wolf’s Name': 'letter',
  'A Bargain of Minutes': 'bigclock',
  'Chase Across the Rooftops': 'rooftops',
  'The Shattered Echo': 'shattered',
  'Song of the Lost': 'choir',
  'The Map Room': 'maproom',
  'Sealed Below': 'tunnel',
  'The Boy Who Was Late': 'stairwell',
  'Two Bells': 'dawn',
  'Written Away': 'river',
  'The Wolf Who Came Home': 'wolf',
  'One More Hour': 'tower',
  'The Bell Rings for Him': 'rooftops',
  'The Cartographer’s Heir': 'maproom',
  'The Unwritten Road': 'road',
  'Dawn Without a Bell': 'dawn',
  'The Boat That Knew Your Name': 'river',
  'The Jar That Whispers': 'jars',
  'The Voice in the Stones': 'well',
  'The Forest Holds Its Breath': 'forest',
  'One Step Too Many': 'stairwell',
  'What Breathes Under the Water': 'chain',
  'The House That Should Not Be Here': 'village',
  'The Face Behind the Clock': 'bigclock',
  'The Hall of Missing Faces': 'frames',
  'Supper for Two': 'table',
  'Two Clock Keepers': 'shadows',
  'The Miller’s Youngest': 'tunnel',
  'The Echo-Eater': 'hollow',
  'Do Not Look Back': 'rooftops',
  'The Empty Square': 'village',
  'Between the Walls': 'jars',
  'The Thief of Your Face': 'hollow',
  'The School of Silence': 'book',
  'The Paper Carnival': 'forest',
  'The Ones Who Chose Differently': 'shattered',
  'The Bridge of Hands': 'well',
  'The Fire That Remembers': 'shattered',
  'The First One Lost': 'road',
  'The Register of the Lost': 'coats',
  'The Name Scratched Out': 'book',
  'Four Minutes': 'bigclock',
  'The Last Echo Begins': 'echo',
  'It Calls Your Name': 'echo',
  'The Edge of the Paper Forest': 'wolf',
  'The Tower Grows Teeth': 'tower',
  'Down the Throat': 'chain',
  'The Last Train at 03:17': 'station',
  'The Map That Remembered': 'maproom',
  'The Second Bell': 'village',
  'Inside the Library Book': 'book',
  'Ask the road for the sea': 'lighthouse',
  'Unlock the lighthouse': 'lighthouse',
  'Follow the milestone with no number': 'road',
  'A Name on the Ticket': 'station',
  'The Conductor Without a Watch': 'station',
  'A Station Called Home': 'dawn',
  'Let the Train Pass': 'station',
  'The Missing Footbridge': 'maproom',
  'A Signal Beyond the Moon': 'space',
  'An Unfamiliar Frequency': 'space',
};

// Checked in order: the first group with a matching word wins. English words match whole
// words (plurals included); Turkish words match as a prefix, so suffixes such as
// "kulede" or "ormanda" still count.
const KEYWORDS = [
  ['lighthouse', ['lighthouse', 'sea', 'ocean', 'shore', 'beach'], ['deniz', 'okyanus', 'sahil']],
  [
    'station',
    ['train', 'station', 'platform', 'ticket', 'railway'],
    ['tren', 'istasyon', 'peron', 'bilet'],
  ],
  [
    'space',
    ['space', 'moon', 'planet', 'orbit', 'signal', 'rocket'],
    ['uzay', 'gezegen', 'yörünge', 'sinyal', 'roket'],
  ],
  ['corridor', ['spaceship', 'starship', 'airlock', 'corridor'], ['uzay gemisi', 'koridor']],
  ['stairwell', ['stairs', 'staircase', 'landing'], ['merdiven', 'sahanlık']],
  ['courtyard', ['courtyard', 'neighbour', 'neighbor'], ['avlu', 'komşu', 'apartman']],
  ['oldroom', ['grandmother', 'armchair', 'living room'], ['anneanne', 'babaanne', 'koltuk']],
  ['garden', ['garden', 'greenhouse'], ['bahçe', 'sera']],
  ['well', ['well'], ['kuyu']],
  ['tunnel', ['tunnel', 'cave', 'cellar', 'underground'], ['tünel', 'mağara', 'mahzen']],
  ['river', ['river', 'boat', 'ink', 'lake'], ['nehir', 'nehr', 'kayık', 'mürekkep', 'göl']],
  ['wolf', ['wolf', 'wolves'], ['kurt']],
  ['maproom', ['map', 'atlas', 'cartographer'], ['harita']],
  ['rooftops', ['roof', 'rooftop', 'chimney', 'chase'], ['çatı', 'baca', 'kovala']],
  ['tower', ['tower', 'clock'], ['kule', 'saat']],
  ['forest', ['forest', 'tree', 'woods'], ['orman', 'ağaç']],
  ['book', ['book', 'page', 'library'], ['kitap', 'sayfa', 'kütüphane']],
  ['road', ['road', 'path', 'journey'], ['yol']],
  ['dawn', ['dawn', 'sunrise', 'morning', 'home'], ['şafak', 'sabah', 'gün doğumu']],
  ['village', ['bell', 'village', 'square', 'lantern'], ['çan', 'köy', 'meydan', 'fener']],
];

const BY_GENRE = {
  fantasy: 'forest',
  mystery: 'station',
  'science-fiction': 'corridor',
  adventure: 'road',
  'slice-of-life': 'courtyard',
};

// How a chapter's scene is filmed: which variant it shows, and whether the camera holds still.
export function filmingOf(title, scene, language = 'en') {
  const variant = Object.hasOwn(sceneVariants, title) ? sceneVariants[title] : 0;

  return {
    // The warning on the wall is written in the language of the story.
    variant: scene === 'marks' && language === 'tr' ? variant + 2 : variant,
    steady: Boolean(SCENE_META[scene]?.steady),
  };
}

function hasWord(text, word, prefix) {
  const ending = prefix ? '' : '(s|es)?(?![\\p{L}])';

  return new RegExp(`(^|[^\\p{L}])${word}${ending}`, 'iu').test(text);
}

export function pickScene({ title = '', body = '', genre, isEnding = false } = {}) {
  if (Object.hasOwn(BY_TITLE, title)) {
    return BY_TITLE[title];
  }

  // The title says most about the moment; the opening of the text comes next.
  for (const text of [title, body.slice(0, 400)]) {
    for (const [scene, english, turkish] of KEYWORDS) {
      if (
        english.some((word) => hasWord(text, word, false)) ||
        turkish.some((word) => hasWord(text, word, true))
      ) {
        return scene;
      }
    }
  }

  if (genre && BY_GENRE[genre]) {
    return BY_GENRE[genre];
  }

  return isEnding ? 'dawn' : 'book';
}
