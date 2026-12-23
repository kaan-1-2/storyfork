// Chooses an illustrated scene for a chapter or community part. The bundled demo stories
// have hand-picked scenes; any other text is matched by keywords (English and Turkish),
// then by genre, so stories that members write get a fitting scene too.

import { bundledScenes } from './bundled-scenes.js';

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
};

const BY_TITLE = {
  ...bundledScenes,
  'The Bell at Dusk': 'village',
  'A Forest of Letters': 'forest',
  'The Clock Keeper': 'tower',
  'Letters Delivered': 'dawn',
  'The Last Echo': 'village',
  'The Well Beneath the Square': 'well',
  'The Unsigned Letter': 'forest',
  'The Paper Wolf': 'wolf',
  'The Stopped Hour': 'tower',
  'Stealing the Jar': 'rooftops',
  'The Drowned Choir': 'well',
  'The Door Under the Village': 'tunnel',
  'Grandmother’s Secret': 'tower',
  'The River of Ink': 'river',
  'The Wolf’s Name': 'wolf',
  'A Bargain of Minutes': 'tower',
  'Chase Across the Rooftops': 'rooftops',
  'The Shattered Echo': 'shattered',
  'Song of the Lost': 'well',
  'The Map Room': 'maproom',
  'Sealed Below': 'tunnel',
  'The Boy Who Was Late': 'tower',
  'Two Bells': 'dawn',
  'Written Away': 'river',
  'The Wolf Who Came Home': 'wolf',
  'One More Hour': 'tower',
  'The Bell Rings for Him': 'rooftops',
  'The Cartographer’s Heir': 'maproom',
  'The Unwritten Road': 'road',
  'Dawn Without a Bell': 'dawn',
  'The Boat That Knew Your Name': 'river',
  'The Jar That Whispers': 'tower',
  'The Voice in the Stones': 'well',
  'The Forest Holds Its Breath': 'forest',
  'One Step Too Many': 'tower',
  'What Breathes Under the Water': 'well',
  'The House That Should Not Be Here': 'village',
  'The Face Behind the Clock': 'tower',
  'The Hall of Missing Faces': 'tunnel',
  'Supper for Two': 'hollow',
  'Two Clock Keepers': 'tower',
  'The Miller’s Youngest': 'tunnel',
  'The Echo-Eater': 'hollow',
  'Do Not Look Back': 'rooftops',
  'The Empty Square': 'village',
  'Between the Walls': 'tunnel',
  'The Thief of Your Face': 'hollow',
  'The School of Silence': 'book',
  'The Paper Carnival': 'forest',
  'The Ones Who Chose Differently': 'hollow',
  'The Bridge of Hands': 'well',
  'The Fire That Remembers': 'shattered',
  'The First One Lost': 'road',
  'The Register of the Lost': 'tunnel',
  'The Name Scratched Out': 'book',
  'Four Minutes': 'rooftops',
  'The Last Echo Begins': 'village',
  'It Calls Your Name': 'hollow',
  'The Edge of the Paper Forest': 'wolf',
  'The Tower Grows Teeth': 'tower',
  'Down the Throat': 'well',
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
