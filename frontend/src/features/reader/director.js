// The director reads the story along with the reader and decides what the picture and the
// sound do at that very sentence: a knock shakes the camera, a lamp flashes, somebody runs
// and the pulse races, everybody falls silent and it slows down. It understands both
// languages, so members' own stories are directed too.

// A word start in either language; \b does not know Turkish letters.
const START = '(?<![\\p{L}])';
const words = (...patterns) => new RegExp(`${START}(?:${patterns.join('|')})`, 'iu');

// How a moment moves the pulse: positive runs, negative holds its breath.
const PACE = {
  flash: 0.15,
  knock: 0.2,
  thunder: 0.25,
  crash: 0.35,
  run: 0.45,
  bell: 0.1,
  eyes: 0.25,
  dark: 0.1,
  fire: 0.25,
  water: 0.15,
  shadow: 0.3,
  heart: 0.3,
  frost: -0.1,
  breath: -0.25,
  whisper: -0.2,
  light: -0.35,
  hush: -0.45,
};
export const MOMENT_KINDS = Object.keys(PACE);

// Threads, chains and trains run too, but nobody is in danger when they do.
const SOMEBODY = '(?<!(?:thread|chain|line|rope|wave|train|it|course|express|water|that|and) )';

// Checked in this order in each language; the first that fits directs the sentence.
const MOMENTS = {
  en: {
    flash: words(
      'on[.,] off',
      '(?:lamp|light|window|opposite)[^.]{0,20} blink',
      'blinking like',
      'flash(?:es|ed|ing)',
      'on and off',
      'light your lamp',
    ),
    knock: words('knock', 'raps\\b', 'rapping', 'two slow'),
    thunder: words('thunder', 'lightning', 'whole storm', 'storm at', 'in the storm'),
    crash: words(
      'crash',
      'shatters',
      'bursts\\b',
      'slams?\\b',
      'explodes',
      'collapses',
      'engines? starts?',
    ),
    run: words(
      'you run\\b',
      `${SOMEBODY}runs (?:after|for|toward|past|straight|to warn|through|beside)`,
      'running (?:toward|after|beside|up)',
      'comes? running',
      'run for',
      'chas(?:es|ing)',
      'flees?\\b',
      'hurr(?:y|ies)\\b',
      'jumps?\\b',
      'leaps?\\b',
      'faster and faster',
    ),
    bell: words('bells?\\b', 'toll(?:s|ed|ing)?\\b'),
    eyes: words(
      'eyes? (?:opens?|in the dark|follow)',
      'watching you',
      'star(?:es|ing) (?:at you|back)',
      'looking back at you',
    ),
    dark: words(
      '(?:lamp|light|candle|lantern)s? (?:goes|go|went) (?:out|over|dark)',
      'it is dark',
      'in the dark',
      'then darkness',
      'pitch black',
      'the darkness',
    ),
    fire: words(
      'flames?\\b',
      'catch(?:es)? fire',
      'on fire',
      'fire on',
      '(?:by|from|feed) the fire',
      'the fire is',
      'fire, glass',
      'firelight',
      'blazing',
      'embers?\\b',
    ),
    water: words(
      'drown',
      'the waves?\\b',
      'last wave',
      'under (?:the )?water',
      'the water',
      'the tide',
    ),
    shadow: words(
      'shadow',
      'behind you',
      'footsteps?',
      'figure\\b',
      'some(?:body|one) (?:is|has been) (?:standing|following|sitting)',
      'something (?:is moving|moves|passes|scrapes|slides)',
    ),
    heart: words(
      '(?:your|his|her) heart\\b',
      'heartbeat',
      'terror',
      'scream',
      'blood\\b',
      'trembl',
      'hands? (?:is|are) shaking',
    ),
    frost: words('frost\\b', 'ice\\b', 'icy', 'freezing', 'snow\\b'),
    breath: words('breath\\b', 'breath(?:es?|ing)\\b'),
    whisper: words('whisper', 'murmur', 'hums?\\b', 'humming', 'voices?\\b', 'echo'),
    light: words(
      'sunrise',
      'dawn\\b',
      'first light',
      'the sun\\b',
      'golden',
      'smil(?:es|ing)',
      'laugh(?:s|ing)\\b',
      'kiss',
    ),
    hush: words(
      'silen(?:t|ce)',
      'quiet\\b',
      'nobody (?:speaks|answers|moves)',
      'nothing happens',
      'waits?\\b',
      'waiting',
      'softly',
      'slowly',
    ),
  },
  tr: {
    flash: words(
      'yan(?:ıyor|ıp)[.,;]? ?sön',
      'sönüyor[.] yan',
      '(?:lamba|pencere|ışık)[^.]{0,20}göz kırp',
      '(?:üç|3) (?:kere|kez) (?:yan|yak|kısa)',
      '(?:lamban|ışığ)[^.]{0,8} üç kere',
      '(?:bir )?ışık yanıyor',
    ),
    knock: words(
      'kapı(?:yı|ya|na)? (?:çal|vur)',
      'vuruş',
      'iki ağır',
      'üç hızlı',
      'tıklat',
      '(?:duvara|cama|gövdeye) vur',
    ),
    thunder: words(
      'gök gür',
      'şimşek',
      'yıldırım',
      'koca bir fırtına',
      'fırtınanın',
      'camlarda fırtına',
    ),
    crash: words(
      'gürültüyle',
      'bir gürültü',
      'devriliyor',
      'parçalanıyor',
      'çöküyor',
      'çöktü',
      'patlıyor',
      'patladı',
      'çarpıyor',
      'motor(?:lar)? çalış',
    ),
    run: words(
      'koşuyor',
      'koşarak',
      'koşmaya',
      'koşup',
      'kaçıyor',
      'kaçmaya',
      'kovalı',
      'fırlıyor',
      'fırlayıp',
      'atlıyorsun',
      'acele et',
      'hızlanıyor',
    ),
    bell: words('çan(?:ı|lar|ın|a)?(?![\\p{L}])', 'zil(?:i|in|ler)?(?![\\p{L}])'),
    eyes: words('gözler(?:i|ini)? aç', 'seni izli', 'karanlıkta[^.]{0,20}gözler'),
    dark: words(
      '(?:ışık|ışıklar|lamba|mum|fener)[^.,;]{0,12} sön(?:üyor|dü)',
      'karanlık(?:ta|tan|lar)?(?![\\p{L}])',
      'zifiri',
    ),
    fire: words('ateş(?:in|e|i|ler)?(?![\\p{L}])', 'alev', 'yangın', 'tutuş'),
    water: words(
      'boğul',
      'dalga(?:lar|nın|sı)?(?![\\p{L}])',
      'suyun',
      'suya',
      'sular(?![\\p{L}])',
      'gelgit',
    ),
    shadow: words(
      'gölge',
      'arkanda',
      'karaltı',
      'ayak ses',
      'bir şey (?:geç|dolaş|kımıl|kıpır|sürün)',
      'biri(?:si)? (?:duruyor|geçiyor|izli)',
    ),
    heart: words(
      'kalb(?:in|i)(?![\\p{L}])',
      'yüreğ',
      'korkuyla',
      'dehşet',
      'çığlık',
      'bağırıyor',
      'kan(?:ı|lı)?(?![\\p{L}])',
      'titri',
    ),
    frost: words('buz(?:lu|lar|un)?(?![\\p{L}])', 'donuyor', 'kar(?:ın|lı|da)?(?![\\p{L}])'),
    breath: words('nefes', 'soluk al', 'soluğ'),
    whisper: words('fısıl', 'mırıl', 'ses(?:i|ler)?(?![\\p{L}])', 'yankı'),
    light: words(
      'gün doğ',
      'gün ışı',
      'güneş',
      'şafak',
      'gülümsü',
      'gülüyor',
      'gülerek',
      'öpüyor',
      'altın (?:rengi|ışık|sarı)',
    ),
    hush: words(
      'sessiz',
      'susuyor',
      'sustu',
      'bekliyor',
      'kimse (?:konuş|cevap|kımıl)',
      'usulca',
      'ağır ağır',
      'yavaşça',
    ),
  },
};

// "There is no flame" must not set the picture on fire.
const DENIED = {
  en: [/(?:^|[^\p{L}])(?:no|not|never|without|nobody|cannot)(?: [\p{L}’']+){0,2} $/iu, null],
  tr: [
    null,
    /^[\p{L}’']*(?:m[ıiuü]yor|mad[ıi]|med[ıi]|maz|mez|mayan|meyen)|^[^.,;:!?]{0,14}(?:yok|değil)(?![\p{L}])/iu,
  ],
};
const SILENCES = new Set(['hush', 'breath']);

// The language that a text is written in, whatever language the interface speaks.
export function languageOf(text) {
  return /(?:^|[^\p{L}])(?:the|and|you|is|it|of|to|he|she)(?![\p{L}])/iu.test(text ?? '') ||
    !/[çğıöşü]|[ei]yor|yok/iu.test(text ?? '')
    ? 'en'
    : 'tr';
}

function denied(language, text, found) {
  const [before, after] = DENIED[language];
  return Boolean(
    before?.test(text.slice(0, found.index)) ||
    after?.test(text.slice(found.index + found[0].length)),
  );
}

// `except` is the moment that has just been shown: the next sentence brings another one.
export function momentFor(text, except = null, language = languageOf(text)) {
  const sentence = String(text ?? '');
  for (const [kind, pattern] of Object.entries(MOMENTS[language])) {
    if (kind === except) continue;
    const found = pattern.exec(sentence);
    if (found && (SILENCES.has(kind) || !denied(language, sentence, found)))
      return { kind, pace: PACE[kind] };
  }
  return { kind: null, pace: 0 };
}

// How fast the story breathes at a sentence, 0 (almost still) to 1 (running for your life).
// It climbs toward the end of every chapter and over the whole journey.
export function paceFor({ text, position = 0, count = 1, tension = 0, language }) {
  const climb = count > 1 ? (position / (count - 1)) * 0.18 : 0;
  const shout = /!/.test(text ?? '') ? 0.1 : 0;
  const pace = 0.12 + tension * 0.38 + climb + shout + momentFor(text, null, language).pace;
  return Math.min(Math.max(pace, 0.02), 1);
}

// Beats per minute of the pulse under the story; 0 means that it falls silent.
export function tempoFor(pace) {
  return pace < 0.08 ? 0 : Math.round(42 + Math.min(pace, 1) * 104);
}

const INDOORS = new Set([
  'tower',
  'tunnel',
  'maproom',
  'book',
  'corridor',
  'sleepers',
  'garden',
  'oldroom',
  'stairwell',
  'well',
  'cabin',
  'marks',
  'logbook',
  'hullknock',
  'monitors',
  'suits',
  'radio',
  'bedroom',
  'vitals',
  'drawing',
  'harbour',
  'outerdoor',
  'parcels',
  'doorbells',
  'keys',
  'keyhole',
  'letter',
  'sewing',
  'table',
  'floor',
  'shadows',
  'gramophone',
  'livinglight',
  'tube',
  'chain',
  'store',
  'coats',
  'chart',
  'bigclock',
  'carriage',
  'coupling',
  'engine',
  'levers',
  'jars',
  'choir',
  'frames',
]);
const AIRLESS = new Set(['space', 'alongside', 'hullwalk', 'rope', 'visor']);

// What hangs in the air of a chapter, by the first subject it mentions.
const AIR = [
  ['snow', words('snow', 'blizzard')],
  ['paper', words('letter', 'paper', 'page', 'drawing', 'envelope')],
  ['embers', words('fire', 'flame', 'burn', 'ash(?:es)?\\b', 'ember', 'stoker', 'candle', 'coal')],
  ['rain', words('rain', 'storm', 'thunder')],
  ['spray', words('sea\\b', 'waves?\\b', 'river', 'water', 'drown', 'tide')],
  ['wisps', words('echo', 'ghost', 'whisper', 'soul')],
  ['fog', words('fog', 'mist', 'smoke', 'steam', 'breath')],
];
const PLAIN_AIR = ['dust', 'fog', 'wisps', 'dust'];

const LIGHTS = [
  ['blood', words('blood', 'kill', 'murder', 'teeth', 'dead\\b', 'red\\b')],
  ['ice', words('snow', 'frost', 'ice\\b', 'cold', 'frozen')],
  ['gold', words('dawn', 'sunrise', 'gold', 'candle', 'supper', 'warm')],
  ['sea', words('sea\\b', 'river', 'drown', 'water', 'ink\\b')],
];
const PLAIN_LIGHTS = ['plain', 'moon', 'gold', 'plain', 'sea'];

function hash(text) {
  let value = 5381;
  for (const character of text) value = ((value * 33) ^ character.charCodeAt(0)) >>> 0;
  return value;
}

// The look of one chapter: what floats in the air and how the light falls. It is read from
// the original text, so both languages see the same picture, and a chapter keeps its look.
export function lookFor({ id = '', title = '', body = '', scene } = {}) {
  const text = `${title}. ${body}`;
  const seed = hash(id || title);
  const earliest = (list) =>
    list
      .map(([name, pattern]) => [name, text.search(pattern)])
      .filter(([, index]) => index >= 0)
      .sort((a, b) => a[1] - b[1])[0]?.[0];

  let air = earliest(AIR) ?? PLAIN_AIR[seed % PLAIN_AIR.length];
  if (AIRLESS.has(scene)) air = 'dust';
  else if (!INDOORS.has(scene) && words('snow').test(text)) air = 'snow';
  else if (air === 'rain' && (INDOORS.has(scene) || scene === 'courtyard')) air = 'fog';
  else if (air === 'rain' && scene === 'road') air = 'snow'; // it is winter there
  const light = earliest(LIGHTS) ?? PLAIN_LIGHTS[(seed >>> 4) % PLAIN_LIGHTS.length];
  return { air, light };
}
