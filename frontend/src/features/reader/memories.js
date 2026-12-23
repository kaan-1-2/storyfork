// The bundled stories remember. When the reader comes to one of these chapters after having
// made one of the named choices, a line tells how that earlier choice still matters. Each
// entry: chapter, the choices that lead to it, and the line in English and Turkish.
const chapter = (story, number) =>
  `30000000-0000-4000-${story}-${String(number).padStart(12, '0')}`;
const choice = (story, number) => `40000000-0000-4000-${story}-${String(number).padStart(12, '0')}`;

const BELL = '8000';
const LEVER = '8003';
const DARK = '8004';
const WAKING = '8005';
const FLASHES = '8006';

const MEMORIES = [
  // The Bell at Dusk
  [
    BELL,
    58,
    [4],
    'The jar that the keeper gave you is humming under your coat. It knows that voice.',
    'Bekçinin verdiği kavanoz paltonun altında uğulduyor. O sesi tanıyor.',
  ],
  [
    BELL,
    58,
    [14, 15],
    'Among the trees, paper rustles. The wolf has come as far as it dares, and is waiting to see where you run.',
    'Ağaçların arasında kâğıt hışırdıyor. Kurt cesaret edebildiği yere kadar gelmiş, nereye koşacağını bekliyor.',
  ],
  [
    BELL,
    59,
    [83],
    'You had walked past the smallest of them without a word. It keeps her voice for last.',
    'En küçüklerinin yanından tek kelime etmeden geçmiştin. Onun sesini en sona saklıyor.',
  ],
  [
    BELL,
    27,
    [8],
    'You once asked him who had not come for him. Nobody had ever asked. Now he tells it to every child who will listen, and at the end of the story somebody always comes.',
    'Ona bir kere, kimin gelmediğini sormuştun. Kimse sormamıştı. Şimdi dinleyen her çocuğa anlatıyor ve hikâyenin sonunda hep biri geliyor.',
  ],
  [
    BELL,
    28,
    [82],
    'You had promised her that you would find out who she was. It takes you all winter. In spring there is a name on the first line of the register, and nobody scratches it out.',
    'Ona kim olduğunu bulacağına söz vermiştin. Bütün kışını alıyor. Baharda kayıt defterinin ilk satırında bir ad var ve kimse onu kazımıyor.',
  ],
  // Lever Nineteen
  [
    LEVER,
    33,
    [28, 32, 33],
    'In your pocket is the first letter he ever wrote to you. You know now what the other thing was, the one that is worse than being angry.',
    'Cebinde sana yazdığı ilk mektup var. Öfkeli olmaktan daha kötü olan o öteki şeyin ne olduğunu artık biliyorsun.',
  ],
  [
    LEVER,
    33,
    [31, 36, 37],
    'You think of him on the platform, last spring, wrapping up one half of a sandwich again. You had not come. You are here now.',
    'Onu geçen bahar peronda, sandviçin yarısını yeniden sararken düşünüyorsun. Gelmemiştin. Şimdi buradasın.',
  ],
  [
    LEVER,
    34,
    [16, 18],
    'You have seen the book that they will write it in. Forty-one people told the truth there, all of them, about a green light.',
    'Bunu yazacakları defteri gördün. Orada kırk bir kişi doğruyu söylemişti, hepsi, yeşil bir ışık için.',
  ],
  [
    LEVER,
    36,
    [28, 29, 30, 31],
    'That evening you read the rest of the letters aloud, in order. He listens as if somebody else had written them, and corrects the spelling.',
    'O akşam geri kalan mektupları sırayla, yüksek sesle okuyorsun. Başkası yazmış gibi dinliyor, yazım yanlışlarını düzeltiyor.',
  ],
  // Eleven Minutes of Dark
  [
    DARK,
    35,
    [5, 9],
    'You had read it in the second logbook, night after night, in the same square hand: "It did no harm."',
    'İkinci defterde okumuştun, gece gece, hep aynı köşeli yazıyla: “Bir zararı olmadı.”',
  ],
  [
    DARK,
    35,
    [2],
    'Behind you, above the tideline, stand the nineteen. You had read every name tonight, stone by stone. You say them again now, under your breath.',
    'Arkanda, gelgit çizgisinin üstünde on dokuzu duruyor. Bu gece adları taş taş okumuştun. Şimdi içinden bir daha söylüyorsun.',
  ],
  [
    DARK,
    40,
    [2],
    'You do not need the list. You had learned the names that night in the snow, stone by stone.',
    'Listeye ihtiyacın yok. Adları o gece karın içinde, taş taş öğrenmiştin.',
  ],
  // The Fifteenth Waking
  [
    WAKING,
    28,
    [39, 41],
    'You had told Nine what you were afraid of: that she had forgiven you. She has. It is exactly as hard as you thought it would be.',
    'Neden korktuğunu Dokuz’a söylemiştin: seni affetmiş olmasından. Affetmiş. Tam düşündüğün kadar zor.',
  ],
  [
    WAKING,
    28,
    [40, 42],
    'You had told Nine what you were afraid of: that you would leave her again. You look at her hands around the cup, and you know the answer now.',
    'Neden korktuğunu Dokuz’a söylemiştin: onu yine bırakmaktan. Fincanı saran ellerine bakıyorsun ve cevabı artık biliyorsun.',
  ],
  [
    WAKING,
    30,
    [1],
    'The coffee is still too strong. But nobody has to wonder any more who made it. There are two cups, and both of them are warm.',
    'Kahve hâlâ fazla sert. Ama kimin yaptığını artık kimsenin düşünmesi gerekmiyor. İki fincan var, ikisi de sıcak.',
  ],
  [
    WAKING,
    32,
    [4, 6],
    'In the cabin a torn page is lying, in your own hand. You were about to read it, and then you forget what you came in for.',
    'Kabinde, senin yazınla yırtık bir sayfa duruyor. Tam okuyacaktın, sonra içeri niye girdiğini unutuyorsun.',
  ],
  // Three Flashes
  [
    FLASHES,
    29,
    [12, 14],
    'You remember what Rıfat told you over the warm pastry. "Show him to me at a window, a living man." You look at the shutter, and at the nails in it.',
    'Rıfat’ın sıcak böreğin başında söylediği aklına geliyor. “Bir pencerede göster bana, canlı bir adam.” Panjura bakıyorsun, üstündeki çivilere.',
  ],
  [
    FLASHES,
    32,
    [52, 54],
    'Only then do you remember the letter in your pocket. He reads it himself, the next evening, with somebody else’s glasses, and laughs so loudly that three windows open.',
    'Cebindeki mektup ancak o zaman aklına geliyor. Ertesi akşam, başkasının gözlüğüyle kendisi okuyor ve öyle yüksek sesle gülüyor ki üç pencere açılıyor.',
  ],
  [
    FLASHES,
    33,
    [52, 54],
    'You gave him the letter on the first Sunday. He has had it framed. "It was only late," he says. "It was not lost."',
    'Mektubu ona ilk pazar verdin. Çerçeveletti. “Geç kaldı yalnızca,” diyor. “Kaybolmadı.”',
  ],
  [
    FLASHES,
    34,
    [52, 54],
    'The letter was still in your pocket. You read it to the two of them, standing between the forty steps, and you answered for her.',
    'Mektup hâlâ cebindeydi. Kırk adımın ortasında durup ikisine okudun ve onun yerine cevabı sen verdin.',
  ],
].map(([story, number, choices, en, tr]) => ({
  chapterId: chapter(story, number),
  choiceIds: choices.map((each) => choice(story, each)),
  en,
  tr,
}));

export { MEMORIES };

// One line at most: the memory of the most recent choice weighs the most.
export function memoryFor(chapterId, takenChoiceIds, language) {
  const order = new Map(takenChoiceIds.map((id, index) => [id, index]));
  const latest = (memory) => Math.max(...memory.choiceIds.map((id) => order.get(id) ?? -1));
  const [found] = MEMORIES.filter(
    (memory) => memory.chapterId === chapterId && latest(memory) >= 0,
  ).sort((a, b) => latest(b) - latest(a));
  return found ? found[language === 'tr' ? 'tr' : 'en'] : '';
}
