// What happens between a choice in a bundled story and the chapter it leads to, so that the
// story never jumps. Keyed by choice id: [English, Turkish]. Choices that lead straight into
// an ending may have none, because those endings begin with the choice itself.
const TRANSITIONS = {
  '40000000-0000-4000-8000-000000000001': [
    'You wind the end of the scarf around your wrist so as not to lose it. The thread passes the last fence, then the field, and when the lights of the houses are behind you it still has not ended.',
    'Atkının ucunu kaybetmemek için bileğine doluyorsun. İplik son çiti geçiyor, tarlayı geçiyor ve evlerin ışığı arkanda kaldığında hâlâ bitmiyor.',
  ],
  '40000000-0000-4000-8000-000000000002': [
    'The steps you used to race Aras up in summer are covered with ice. You climb with one hand on the wall, your breath turning to mist in front of you.',
    'Yazları Aras’la yarışarak çıktığın basamaklar buz tutmuş. Bir elin duvarda, nefesin önünde buğulanarak tırmanıyorsun.',
  ],
  '40000000-0000-4000-8000-000000000003': [
    'You run with the branches slapping at your face. The small prints end at the bank, and the last two stand side by side, facing the water.',
    'Dallar yüzüne çarpa çarpa koşuyorsun. Küçük izler kıyıda bitiyor; son ikisi yan yana, suya dönük.',
  ],
  '40000000-0000-4000-8000-000000000004': [
    'The glass sticks to your fingers. The keeper pulls off one of his gloves to give you, then changes his mind. He knows that it would not help.',
    'Cam parmaklarına yapışıyor. Bekçi sana vermek için eldivenini çıkarıyor, sonra vazgeçiyor; işe yaramayacağını biliyor.',
  ],
  '40000000-0000-4000-8000-000000000005': [
    'You run across the square. The snow around the well has been trodden down: small boots going toward it, and none coming back.',
    'Meydanı koşarak geçiyorsun. Kuyunun çevresinde kar çiğnenmiş: Oraya giden küçük botlar var, dönen yok.',
  ],
  '40000000-0000-4000-8000-000000000006': [
    'Every letter has a name on it. One has none. As you pull it from its branch, the leaves around it fall quiet, as if they wanted to listen.',
    'Her mektubun üzerinde bir ad var. Birinde yok. Onu dalından koparırken çevresindeki yapraklar susuyor, sanki onlar da dinlemek istiyor.',
  ],
  '40000000-0000-4000-8000-000000000007': [
    'Each print is bigger than your hand. But the little boots beside them are not running away. The two of them were walking together.',
    'İzlerin her biri elinden büyük. Ama yanlarındaki küçük botlar kaçmıyor. İkisi yan yana yürümüş.',
  ],
  '40000000-0000-4000-8000-000000000008': [
    'He behaves as if he had not heard. Then he takes his lantern down from its nail and signs to you to follow.',
    'Soruyu duymamış gibi yapıyor. Sonra fenerini çividen alıp arkasından gelmeni işaret ediyor.',
  ],
  '40000000-0000-4000-8000-000000000009': [
    'The stones are icy and your fingers go numb. You jump the last few feet and land in the snow, right in the middle of an enormous pawprint.',
    'Taşlar buzlu, parmakların uyuşuyor. Son iki metreyi atlıyor ve karda, kocaman bir pençe izinin tam ortasına düşüyorsun.',
  ],
  '40000000-0000-4000-8000-000000000010': [
    'You tuck your coat into your belt and swing a leg over the edge. The rope is wet, but it holds.',
    'Paltonun eteğini kemerine sıkıştırıp bacağını kenardan aşırıyorsun. İp ıslak, ama tutuyor.',
  ],
  '40000000-0000-4000-8000-000000000011': [
    'The gap is so tight that a button is torn from your coat. On the other side the air opens out, and it smells of wet paper.',
    'Aralık öyle dar ki paltonun bir düğmesi kopuyor. Öbür yanda hava birden genişliyor ve ıslak kâğıt kokuyor.',
  ],
  '40000000-0000-4000-8000-000000000012': [
    'You push the letter inside your coat and shout his name until you are hoarse. Each time you stop to listen, and each time there is only the rustle of paper.',
    'Mektubu koynuna sokup sesin kısılana kadar adını bağırıyorsun. Her seferinde durup dinliyorsun; yalnızca kâğıt hışırtısı.',
  ],
  '40000000-0000-4000-8000-000000000013': [
    'Between the trees the light in the tower comes and goes. When you reach the door it has gone out, but somebody has left candles burning on the stairs.',
    'Kulenin ışığı ağaçların arasında bir görünüyor, bir kayboluyor. Kapıya vardığında ışık sönmüş, ama biri merdivende mumları yanık bırakmış.',
  ],
  '40000000-0000-4000-8000-000000000014': [
    'Its back rustles like a newspaper, yet something warm is beating underneath. You put your arms around its neck and the trees begin to stream past.',
    'Sırtı gazete gibi hışırdıyor, ama altında sıcak bir şey atıyor. Kollarını boynuna doluyorsun ve ağaçlar iki yandan akmaya başlıyor.',
  ],
  '40000000-0000-4000-8000-000000000015': [
    '"Here," says the wolf, stopping at a hole between two roots. "I am too wide for it." You crawl down on your hands and knees until cold water closes over your boots.',
    '“Burada,” diyor kurt, iki kökün arasındaki bir deliğin başında durup. “Ben sığmıyorum.” Soğuk su çizmelerine çıkana kadar dizlerinin üstünde aşağı iniyorsun.',
  ],
  '40000000-0000-4000-8000-000000000016': [
    'You borrow his lantern and go all the way down to the door. Nobody. So you turn and start to climb again, and this time you count.',
    'Fenerini ödünç alıp ta kapıya kadar iniyorsun. Kimse yok. Dönüp yeniden tırmanmaya başlıyorsun; bu kez sayarak.',
  ],
  '40000000-0000-4000-8000-000000000017': [
    '"From the edge of the wood," he says. "I was hiding there. I thought it was a game." By the time you are under the trees, you are running.',
    '“Ormanın kıyısından,” diyor. “Orada saklanıyordum. Oyun sanmıştım.” Ağaçların altına vardığında artık koşuyorsun.',
  ],
  '40000000-0000-4000-8000-000000000018': [
    'You push the jar inside your coat and climb onto the sill. You remember that you should not look down just after you have looked down.',
    'Kavanozu paltonun içine sokup pervaza çıkıyorsun. Aşağı bakmaman gerektiğini, baktıktan sonra hatırlıyorsun.',
  ],
  '40000000-0000-4000-8000-000000000019': [
    'It is only two steps wide. In daylight you would have thought about it three times.',
    'Arası yalnızca iki adım. Gündüz olsa üç kere düşünürdün.',
  ],
  '40000000-0000-4000-8000-000000000021': [
    'You have to let go of his hand. "I will be right back," you tell him, and you promise yourself that this time those words will be true.',
    'Elini bırakmak zorundasın. “Hemen döneceğim,” diyorsun ve bu kez bu sözün doğru çıkacağına kendi kendine yemin ediyorsun.',
  ],
  '40000000-0000-4000-8000-000000000022': [
    'The door is low, and you have to bend. Behind you the whistling stops for a moment, as if it were listening to where you go.',
    'Kapı alçak, eğilmen gerekiyor. Arkandaki ıslık bir an kesiliyor; sanki nereye gittiğini dinliyor.',
  ],
  '40000000-0000-4000-8000-000000000024': [
    'He does not answer. He takes your arm and leads you down the stairs, more and more slowly, and at the last one his knees refuse.',
    'Cevap vermiyor. Koluna girip seni merdivenden aşağı götürüyor, gitgide yavaşlayarak; son basamakta dizleri onu taşımıyor.',
  ],
  '40000000-0000-4000-8000-000000000027': [
    'Two cold hands catch your wrists and pull you onto the planks. The boat drifts off with its sentence unfinished. Together you climb the steps from the landing.',
    'Soğuk iki el bileklerini yakalayıp seni tahtaların üzerine çekiyor. Kayık, yarım kalmış cümlesiyle uzaklaşıyor. İskelenin basamaklarını birlikte çıkıyorsunuz.',
  ],
  '40000000-0000-4000-8000-000000000029': [
    'The wolf cuts out its own eye and lays it in your palm, and does not make a sound. A single room is marked on it. Its door is under the roots of the oldest tree.',
    'Kurt kendi gözünü kesip avcuna bırakıyor ve hiç ses çıkarmıyor. Üzerinde tek bir oda işaretli. Kapısı en yaşlı ağacın köklerinin altında.',
  ],
  '40000000-0000-4000-8000-000000000031': [
    '"No," you say. "Who are you waiting for?" He puts the clock hand down. He walks to the stairs and goes down them like a man on ice, and you go with him.',
    '“Hayır,” diyorsun. “Sen kimi bekliyorsun?” Saatin kolunu yere bırakıyor. Merdivene yürüyor, buzda yürür gibi iniyor; sen de onunla.',
  ],
  '40000000-0000-4000-8000-000000000033': [
    'The glass gives way under your shoulder. You fall onto a heap of paper with the jar still in your arms. Nothing is broken, only your palm is bleeding.',
    'Cam omzunun altında dağılıyor. Kavanoz hâlâ kollarında, bir kâğıt yığınının üzerine düşüyorsun. Kırılan bir şey yok; yalnızca avcun kanıyor.',
  ],
  '40000000-0000-4000-8000-000000000035': [
    'You put the pen back exactly where it was. You do not want a brother made of ink.',
    'Kalemi tam bulduğun yere bırakıyorsun. Mürekkepten bir kardeş istemiyorsun.',
  ],
  '40000000-0000-4000-8000-000000000037': [
    'At the edge of the square your uncle turns once and waves, seven years old again for a second. But the small prints come out of that door, and go on past the last house.',
    'Dayın meydanın kenarında dönüp bir kez el sallıyor; bir an için yine yedi yaşında. Ama küçük izler o kapıdan çıkıyor ve son evin de ötesine gidiyor.',
  ],
  '40000000-0000-4000-8000-000000000038': [
    'You knock back in the same rhythm. There is a short silence. Then the water drops away beneath the boat, and carries you down into a dark opening under the bank.',
    'Aynı ritimle karşılık veriyorsun. Kısa bir sessizlik oluyor. Sonra kayığın altındaki su çekiliyor ve seni kıyının altındaki karanlık bir ağızdan aşağı taşıyor.',
  ],
  '40000000-0000-4000-8000-000000000039': [
    'You land on your knees, black to the elbows with ink. Behind you the knocking goes on, less and less patient.',
    'Dizlerinin üstüne düşüyorsun, dirseklerine kadar mürekkep. Arkanda vuruşlar sürüyor, gitgide daha sabırsız.',
  ],
  '40000000-0000-4000-8000-000000000040': [
    'You take the last candle and go right down to the bottom. There is no one there. On the way back up you count the steps aloud, so as not to be afraid.',
    'Son yanan mumu alıp en alta kadar iniyorsun. Kimse yok. Geri çıkarken, korkmamak için basamakları yüksek sesle sayıyorsun.',
  ],
  '40000000-0000-4000-8000-000000000041': [
    'The flue is thick with soot, and your elbows burn as you slide. Your feet find water before they find the ground.',
    'Baca kurum içinde, kayarken dirseklerin yanıyor. Ayakların yerden önce suyu buluyor.',
  ],
  '40000000-0000-4000-8000-000000000042': [
    '"You died three winters ago," you say to the wall, and it is the hardest thing you have said all night. You open your hands. The fall is short, and the water is cold.',
    '“Sen üç kış önce öldün,” diyorsun duvara; bu gece söylediğin en zor şey bu. Ellerini açıyorsun. Düşüş kısa, su soğuk.',
  ],
  '40000000-0000-4000-8000-000000000043': [
    'When you get your head above the edge there is nobody by the knot. There are only footsteps in the snow, much too far apart, leading to the tower. You throw yourself at the stairs.',
    'Başını kuyudan çıkardığında düğümün başında kimse yok. Karda yalnızca, araları fazla açık adımlar var; kuleye gidiyorlar. Merdivene atılıyorsun.',
  ],
  '40000000-0000-4000-8000-000000000044': [
    'You clench your teeth. Behind you your own voice shouts once more, and then it waits. You go on walking.',
    'Dişlerini sıkıyorsun. Arkanda kendi sesin bir kez daha bağırıyor, sonra bekliyor. Sen yürümeye devam ediyorsun.',
  ],
  '40000000-0000-4000-8000-000000000045': [
    'There is paper under your hands instead of bark. From the last branch you jump for a narrow window, and find yourself behind the works of the clock.',
    'Ellerinin altında kabuk değil, kâğıt var. Son daldan dar bir pencereye atlıyor ve kendini saat düzeninin arkasında buluyorsun.',
  ],
  '40000000-0000-4000-8000-000000000046': [
    'The stair sighs as you pass over it. You slam the door of the clock room and lean your back against it. The latch holds, for now.',
    'Sen üzerinden geçerken basamak içini çekiyor. Saat odasının kapısını çarpıp sırtını dayıyorsun. Mandal tutuyor, şimdilik.',
  ],
  '40000000-0000-4000-8000-000000000047': [
    'Something cold brushes your cheek and closes on nothing. You are going too fast to stop at the bottom, and you tumble on, down into a cellar you never knew was there.',
    'Soğuk bir şey yanağını sıyırıyor ve boşluğa kapanıyor. En altta duramayacak kadar hızlısın; varlığını hiç bilmediğin bir mahzene yuvarlanıyorsun.',
  ],
  '40000000-0000-4000-8000-000000000048': [
    'The stones shut behind you like teeth. You wipe the water from your eyes. The floor here is dry, and the air smells of oil paint.',
    'Taşlar arkandan dişler gibi kapanıyor. Gözlerindeki suyu siliyorsun. Burada yer kuru ve hava yağlı boya kokuyor.',
  ],
  '40000000-0000-4000-8000-000000000049': [
    'When the walls loosen, you jump. A warm, mouldy gust carries you up and leaves you lying in the snow, among trees.',
    'Duvarlar gevşediği an sıçrıyorsun. Ilık, küf kokulu bir soluk seni yukarı taşıyor ve karların üzerine, ağaçların arasına bırakıyor.',
  ],
  '40000000-0000-4000-8000-000000000050': [
    'The door creaks in the place where it always creaked. It is warm inside. You almost take off your shoes.',
    'Kapı hep gıcırdadığı yerde gıcırdıyor. İçerisi sıcak. Az kalsın ayakkabılarını çıkarıyordun.',
  ],
  '40000000-0000-4000-8000-000000000051': [
    'The ring on the hatch is freezing. The steps do not lead to the cellar you remember, but into a passage in the earth, and your light reaches only a few feet.',
    'Kapağın halkası buz gibi. Basamaklar hatırladığın bodruma değil, toprağın içinde uzanan bir geçide iniyor; ışığın ancak birkaç adım öteyi gösteriyor.',
  ],
  '40000000-0000-4000-8000-000000000052': [
    'The wheel turns by half, and then by a whole. The clock finds its beat, and behind the glass the eyelids grow heavy again. That is when you hear footsteps at your back. Two pairs.',
    'Çark önce yarım, sonra tam bir tur dönüyor. Saat ritmini buluyor, camın arkasındaki göz kapakları yeniden ağırlaşıyor. O zaman arkanda ayak sesleri duyuyorsun. İki kişi.',
  ],
  '40000000-0000-4000-8000-000000000053': [
    'The thread leaves by the window, crosses the roofs, and slips beneath the only door with smoke above it. A blue door. Your grandmother’s house never stood here. You push it open.',
    'İplik pencereden çıkıyor, damları aşıyor ve bacası tüten tek evin kapısının altından giriyor. Mavi bir kapı. Büyükannenin evi hiç burada olmadı. Kapıyı itiyorsun.',
  ],
  '40000000-0000-4000-8000-000000000054': [
    'You spin round with your fists up. There is no monster. There is somebody who barely reaches your elbow.',
    'Yumruklarını kaldırıp dönüyorsun. Canavar yok. Boyu dirseğine ancak gelen biri var.',
  ],
  '40000000-0000-4000-8000-000000000055': [
    'In the painting, you are walking backwards too. Your shoulders meet a door, it opens, and you are in a small room at the foot of the clock tower, with one lamp burning.',
    'Tablodaki sen de geri geri yürüyor. Omuzların bir kapıya dayanıyor, kapı açılıyor ve kendini saat kulesinin dibinde, tek bir lambanın yandığı küçük bir odada buluyorsun.',
  ],
  '40000000-0000-4000-8000-000000000056': [
    '"What did you hum when you washed the dishes?" you ask. The spoon stops in the bowl. It is quiet for far too long.',
    '“Bulaşık yıkarken ne mırıldanırdın?” diye soruyorsun. Kaşık kâsenin içinde duruyor. Sessizlik gereğinden çok uzun sürüyor.',
  ],
  '40000000-0000-4000-8000-000000000057': [
    'The bowls go over, and black words run across the floor. Before you are at the door, you hear a chair being pushed back, quite politely.',
    'Kâseler devriliyor, kara kelimeler döşemeye yayılıyor. Kapıya varmadan önce bir sandalyenin, gayet kibarca, geri çekildiğini duyuyorsun.',
  ],
  '40000000-0000-4000-8000-000000000058': [
    'You seize the arm of the one who is crying. It is thin, warm and real. The other one stops looking tired.',
    'Ağlayanın koluna yapışıyorsun. İnce, sıcak ve gerçek. Öteki, yorgun görünmeyi bırakıyor.',
  ],
  '40000000-0000-4000-8000-000000000059': [
    'In the dark there is one breath, and it belongs to the old man on your left. From the right there is nothing at all. "Run," he says.',
    'Karanlıkta tek bir soluk var; solundaki yaşlı adamın. Sağdan hiçbir şey gelmiyor. “Koş,” diyor adam.',
  ],
  '40000000-0000-4000-8000-000000000060': [
    'She puts her arms around your neck, and her heart goes like a bird’s. "You are not faster than it," she whispers. "Run anyway."',
    'Kollarını boynuna doluyor, kalbi kuş gibi çarpıyor. “Ondan hızlı değilsin,” diye fısıldıyor. “Yine de koş.”',
  ],
  '40000000-0000-4000-8000-000000000061': [
    'You put the girl behind you and take one step. "What do you want?" The boy tilts his head, as if nobody had ever asked him that.',
    'Kızı arkana alıp bir adım atıyorsun. “Ne istiyorsun?” Oğlan başını yana eğiyor; sanki bunu ona hiç soran olmamış.',
  ],
  '40000000-0000-4000-8000-000000000062': [
    'You do not remember the stairs, or the lane, only the shouting. "Stay inside! Whoever calls you, do not answer!" And nobody does.',
    'Merdiveni, sokağı hatırlamıyorsun; yalnızca bağırdığını. “Evden çıkmayın! Kim seslenirse seslensin, cevap vermeyin!” Cevap veren olmuyor zaten.',
  ],
  '40000000-0000-4000-8000-000000000063': [
    'You find the loose board that you used for hide-and-seek, and pull it shut behind you. Aras never found this place. You never told him.',
    'Saklambaçta kullandığın gevşek tahtayı bulup arkandan kapatıyorsun. Aras burayı hiç bulamadı. Sen de hiç söylemedin.',
  ],
  '40000000-0000-4000-8000-000000000064': [
    'The light comes closer. There will be people there, and lanterns, and a door that you can hammer on.',
    'Işık yaklaşıyor. Orada insanlar vardır, fenerler vardır, yumruklayabileceğin bir kapı vardır.',
  ],
  '40000000-0000-4000-8000-000000000065': [
    'You let out all your breath and push in sideways, with brick against your chest and brick against your back. A few steps on, the brick ends and boards begin.',
    'Bütün nefesini verip yan dönüyorsun; göğsünde tuğla, sırtında tuğla. Birkaç adım sonra tuğla bitiyor, tahta başlıyor.',
  ],
  '40000000-0000-4000-8000-000000000066': [
    '"Give him back," you say. Your own face listens with interest. "Of course," it says. "First tell me about him. No, wait. Let me."',
    '“Onu geri ver,” diyorsun. Kendi yüzün seni ilgiyle dinliyor. “Tabii,” diyor. “Önce bana onu anlat. Yok, dur. Ben anlatayım.”',
  ],
  '40000000-0000-4000-8000-000000000067': [
    'Even the creak of the snow is too loud. Your heel finds the step of the school. You close the door with the handle held down, so that the latch will not click.',
    'Karın gıcırtısı bile fazla. Topuğun okulun eşiğini buluyor. Kapıyı kolu bastırılmış hâlde kapatıyorsun ki dili ses çıkarmasın.',
  ],
  '40000000-0000-4000-8000-000000000068': [
    'The hand passes in front of your face, so near that you feel its cold. You do not move. At the end of the gap a panel gives way, and you smell chalk.',
    'El yüzünün önünden geçiyor, soğuğunu hissedecek kadar yakından. Kıpırdamıyorsun. Aralığın sonunda bir tahta açılıyor ve burnuna tebeşir kokusu geliyor.',
  ],
  '40000000-0000-4000-8000-000000000069': [
    'You hold the glass against your chest and put your shoulder through the boards. Hundreds of jars begin to hum behind you, but you are already out in the snow, beyond the last house.',
    'Camı göğsüne bastırıp tahtaları omzunla kırıyorsun. Arkanda yüzlerce kavanoz uğuldamaya başlıyor, ama sen çoktan karların içinde, son evin ötesindesin.',
  ],
  '40000000-0000-4000-8000-000000000070': [
    '"I was not at home," you say. "I never heard him." It swallows that greedily. Then your face goes out of focus on it, and the whole square cracks like glass.',
    '“Evde değildim,” diyorsun. “Onu hiç duymadım.” Açgözlülükle yutuyor. Sonra üzerindeki yüzün bulanıklaşıyor ve bütün meydan cam gibi çatlıyor.',
  ],
  '40000000-0000-4000-8000-000000000071': [
    'The scarf comes back: red. The crooked tooth comes back. You are still pulling when the paving gives way, and the two of you go down together.',
    'Atkı geri geliyor: kırmızı. Eğri dişi geri geliyor. Sen hâlâ çekerken yerdeki taşlar çöküyor ve ikiniz birlikte düşüyorsunuz.',
  ],
  '40000000-0000-4000-8000-000000000072': [
    'The cold climbs from your soles to your knees. The head at the teacher’s desk does not watch you, it listens. Past the back door, the ground begins to slope down.',
    'Soğuk tabanlarından dizlerine çıkıyor. Öğretmen masasındaki baş seni izlemiyor, dinliyor. Arka kapının ardında yer aşağı doğru eğimleniyor.',
  ],
  '40000000-0000-4000-8000-000000000073': [
    'The lantern turns over and over in the air. The long neck swings toward it, and you run the other way.',
    'Fener havada döne döne uçuyor. Uzun boyun ona doğru dönüyor, sen öbür yana koşuyorsun.',
  ],
  '40000000-0000-4000-8000-000000000074': [
    'The paper horse grows warm beneath your knees. The first time round you see the village. The second time, your house. The third time, only yourself.',
    'Kâğıt at dizlerinin altında ısınıyor. İlk turda köyü görüyorsun. İkincide evinizi. Üçüncüde yalnızca kendini.',
  ],
  '40000000-0000-4000-8000-000000000075': [
    'The ticket seller throws out his arms. If he had a mouth, he would be screaming. The glass breaks among the paper manes.',
    'Biletçi kollarını açıyor. Ağzı olsaydı bağırırdı. Cam, kâğıt yelelerin arasında kırılıyor.',
  ],
  '40000000-0000-4000-8000-000000000076': [
    'Just before your fist lands, the reflection stops enjoying itself. The glass does not fall. It drifts down, white and slow, and it is cold on your face.',
    'Yumruğun inmeden hemen önce yansımanın keyfi kaçıyor. Cam düşmüyor. Ağır ağır, bembeyaz süzülüyor ve yüzünde soğuk.',
  ],
  '40000000-0000-4000-8000-000000000077': [
    '"I heard him too," says the other you, very low. Its hand is cold. When you come out on the far side your own is empty, and there is a smell of candles and wet wool.',
    '“Ben de duymuştum,” diyor öteki sen, çok alçak bir sesle. Eli buz gibi. Öbür yana çıktığında senin elin boş kalıyor; burnuna mum ve ıslak yün kokusu geliyor.',
  ],
  '40000000-0000-4000-8000-000000000078': [
    '"Do not let go," you say, "and I will not either." You pull. A wind comes up out of the gap, and it smells of snow.',
    '“Bırakma,” diyorsun, “ben de bırakmayacağım.” Çekiyorsun. Uçurumdan bir rüzgâr yükseliyor; kar kokuyor.',
  ],
  '40000000-0000-4000-8000-000000000079': [
    'You run one step ahead of the opening hands. You hit the far side with your chest, and your fingers find the arch of a door that is buried in the earth.',
    'Açılan ellerin bir adım önünde koşuyorsun. Karşı yamaca göğsünle çarpıyorsun ve parmakların toprağa gömülü bir kapının kemerini buluyor.',
  ],
  '40000000-0000-4000-8000-000000000080': [
    'The fire does not burn you, it only talks. The nearer you come to the child, the quieter it gets, and with your last step you notice that it is snowing.',
    'Ateş yakmıyor, yalnızca konuşuyor. Çocuğa yaklaştıkça sesler azalıyor; son adımında kar yağdığını fark ediyorsun.',
  ],
  '40000000-0000-4000-8000-000000000081': [
    'You press the scarf over your mouth and feel your way forward. Where the smoke ends there is a door in the ground, and only its upper half is showing.',
    'Atkıyı ağzına bastırıp el yordamıyla ilerliyorsun. Dumanın bittiği yerde toprağın içinde bir kapı var; yalnızca üst yarısı görünüyor.',
  ],
  '40000000-0000-4000-8000-000000000082': [
    'She looks at you for a long time. Then she points down through the snow, to a buried chapel where a book lies open. Its first line has been scratched out, so that nobody can read it.',
    'Sana uzun uzun bakıyor. Sonra karın altını, gömülü bir şapeli gösteriyor; orada açık bir defter duruyor. İlk satırı kimse okuyamasın diye karalanmış.',
  ],
  '40000000-0000-4000-8000-000000000083': [
    'You lower your eyes and slip past. She does not scream after you. "All right," she says, like someone who is used to it.',
    'Gözlerini indirip yanından sıyrılıyorsun. Arkandan bağırmıyor. “Peki,” diyor yalnızca, buna alışkın birinin sesiyle.',
  ],
  '40000000-0000-4000-8000-000000000084': [
    'The page comes away, and all the coats stand up. In the doorway you hear them draw breath, every one of them together.',
    'Sayfa elinde kalıyor ve bütün paltolar ayağa kalkıyor. Kapıdan çıkarken hepsinin aynı anda nefes aldığını duyuyorsun.',
  ],
  '40000000-0000-4000-8000-000000000085': [
    'You turn back through the pages while the sleeves rustle behind you. A hundred years are no thicker than your thumb.',
    'Arkanda kollar hışırdarken sayfaları geriye çeviriyorsun. Yüz yıl, başparmağından kalın değil.',
  ],
  '40000000-0000-4000-8000-000000000086': [
    '"Elif," you say. In the darkness something that has always sprung at people takes one small, uncertain step.',
    '“Elif,” diyorsun. Karanlıkta, bugüne dek hep insanların üzerine atılmış olan şey, küçük ve kararsız bir adım atıyor.',
  ],
  '40000000-0000-4000-8000-000000000087': [
    '"I know who you are," you say, "and I will not tell you until I have my brother back." For a moment it looks very small. Then it stops looking small.',
    '“Kim olduğunu biliyorum,” diyorsun, “kardeşimi geri vermeden de söylemem.” Bir an çok küçük görünüyor. Sonra küçük görünmeyi bırakıyor.',
  ],
  '40000000-0000-4000-8000-000000000088': [
    'The hand has shrunk, and it fits inside yours. You stop running, both of you.',
    'Eli küçülmüş, avcuna sığıyor. İkiniz de koşmayı bırakıyorsunuz.',
  ],
  '40000000-0000-4000-8000-000000000089': [
    'You pull your sleeve free. It falls one step behind, then five, and then the dark has it. It does not even call after you.',
    'Kolunu çekip kurtarıyorsun. Önce bir adım geride kalıyor, sonra beş; sonra karanlık onu alıyor. Arkandan seslenmiyor bile.',
  ],
  '40000000-0000-4000-8000-000000000090': [
    'The red thread ran to the forest from the very start. You cross the field without feeling the ground, while the golden ring tightens above you.',
    'Kırmızı iplik ta baştan beri ormana gidiyordu. Altın halka tepende daralırken tarlayı, yeri hissetmeden geçiyorsun.',
  ],
  '40000000-0000-4000-8000-000000000091': [
    'As you cross the square the shadow of the tower leans toward you. At first you think that it is only the light.',
    'Meydanı geçerken kulenin gölgesi sana doğru eğiliyor. Önce bunu ışığın oyunu sanıyorsun.',
  ],
  '40000000-0000-4000-8000-000000000092': [
    'You throw off your coat before you get there. This time you do not look down. You take hold of the rope and jump.',
    'Oraya varmadan paltonu çıkarıp atıyorsun. Bu kez aşağı bakmıyorsun. İpi tutup atlıyorsun.',
  ],
  '40000000-0000-4000-8000-000000000093': [
    'You are running against your own legs, and every step has to be dragged out like a boot from the mud. You throw your arms around the first tree and hold on.',
    'Kendi bacaklarına karşı koşuyorsun; her adımı çamurdan çizme çeker gibi söküyorsun. İlk ağaca sarılıp tutunuyorsun.',
  ],
  '40000000-0000-4000-8000-000000000094': [
    'A door handle, a railing, a rope: you pull yourself along by anything that will hold. The door of the tower stands open, and it is breathing.',
    'Bir kapı kolu, bir parmaklık, bir ip; tutan ne varsa ona asılarak ilerliyorsun. Kulenin kapısı açık ve soluk alıyor.',
  ],
  '40000000-0000-4000-8000-000000000095': [
    'Before your feet can turn around you throw your weight forward. The edge of the well strikes your knees. At the last moment your hands close on the rope.',
    'Ayakların geri dönemeden ağırlığını öne veriyorsun. Kuyunun kenarı dizlerine çarpıyor. Ellerin son anda ipi yakalıyor.',
  ],
  '40000000-0000-4000-8000-000000000096': [
    'Your knees sink into the ash. The wolf rolls onto its side to make it easier for you, and holds quite still, like a child at the doctor’s.',
    'Dizlerin küle batıyor. Kurt işini kolaylaştırmak için yan yatıyor ve hiç kıpırdamadan duruyor; doktordaki bir çocuk gibi.',
  ],
  '40000000-0000-4000-8000-000000000097': [
    'The boat leaps forward. On the bank the wolf is growing smaller. "Do not read!" it shouts after you. "Whatever it writes, do not read it!"',
    'Kayık ileri atılıyor. Kurt kıyıda küçülüyor. “Okuma!” diye bağırıyor arkandan. “Ne yazarsa yazsın, sakın okuma!”',
  ],
  '40000000-0000-4000-8000-000000000098': [
    '"I am sorry," you say. You really mean it.',
    '“Özür dilerim,” diyorsun. Bunu gerçekten söylüyorsun.',
  ],
  '40000000-0000-4000-8000-000000000099': [
    '"What does it cost?" you ask. He takes his hands away from his ears. He has been waiting fifty years for somebody to ask.',
    '“Bedeli ne?” diye soruyorsun. Ellerini kulaklarından çekiyor. Birinin bunu sormasını elli yıldır bekliyor.',
  ],
  '40000000-0000-4000-8000-000000000100': [
    '"What did she never tell us?" you ask. For a moment the tower stops biting, as if it would like to hear this too.',
    '“Bize neyi hiç anlatmadı?” diye soruyorsun. Kule bir an ısırmayı bırakıyor; sanki bunu o da duymak istiyor.',
  ],
  '40000000-0000-4000-8000-000000000101': [
    'You fall toward one false note, and toward nothing else in the world. The water receives you with surprising gentleness.',
    'Detone tek bir notaya doğru düşüyorsun; dünyadaki başka hiçbir şeye değil. Su seni şaşırtıcı bir nezaketle karşılıyor.',
  ],
  '40000000-0000-4000-8000-000000000102': [
    'At the second kick the stone gives. The flood takes you by the waist, spins you round, and sets you down in a small boat that seems to have been expecting you.',
    'Taş ikinci tekmede çöküyor. Akıntı seni belinden kavrayıp döndürüyor ve seni bekliyormuş gibi duran küçük bir kayığın içine bırakıyor.',
  ],
  '40000000-0000-4000-8003-000000000001': [
    'The door catches your coat, and you tear it free. The platform slides away. The letters in your pocket are still warm, as if someone had only just put them down.',
    'Kapı paltonun eteğini yakalıyor, çekip kurtarıyorsun. Peron kayıp gidiyor. Cebindeki mektuplar hâlâ ılık; sanki biri onları daha yeni bırakmış.',
  ],
  '40000000-0000-4000-8003-000000000002': [
    'You land on your elbows. The wheels are gathering speed by the time you are on your feet, and your hands are wet. It is not from rain.',
    'Dirseklerinin üstüne düşüyorsun. Sen doğrulana kadar tekerlekler hızlanıyor. Ellerin ıslak; yağmurdan değil.',
  ],
  '40000000-0000-4000-8003-000000000003': [
    'The iron is cold enough to burn. One foot is on the step and the other is over nothing, and then you are inside, breathing hard.',
    'Demir, el yakacak kadar soğuk. Bir ayağın basamakta, öbürü boşlukta; sonra içeridesin, nefes nefese.',
  ],
  '40000000-0000-4000-8003-000000000004': [
    '"Thank you," you say, and she looks up. Not many people must have said it. From behind the next door comes a hum of voices.',
    '“Teşekkür ederim,” diyorsun, başını kaldırıp bakıyor. Bunu söyleyen pek olmamış belli ki. Öteki kapının ardından bir uğultu geliyor.',
  ],
  '40000000-0000-4000-8003-000000000005': [
    'At the end of the corridor a door stands ajar. Snow has drifted over the sill, and in it is the print of one small shoe.',
    'Koridorun sonunda bir kapı aralık duruyor. Eşiğe kar birikmiş, karın üstünde küçücük tek bir ayakkabı izi var.',
  ],
  '40000000-0000-4000-8003-000000000006': [
    'The porter gives you his shoulder to stand on. "If you are looking for your own case," he says after you, "it is not here." You lift the hatch, and there is light.',
    'Hamal basman için omzunu veriyor. “Kendi bavulunu arıyorsan,” diyor arkandan, “burada değil.” Kapağı kaldırıyorsun ve yüzüne ışık vuruyor.',
  ],
  '40000000-0000-4000-8003-000000000007': [
    'The water is running uphill, toward the engine. You walk beside it until the smell of mud gives way to the smell of blankets and sleep.',
    'Su yokuş yukarı, lokomotife doğru akıyor. Çamur kokusu yerini battaniye ve uyku kokusuna bırakana kadar yanında yürüyorsun.',
  ],
  '40000000-0000-4000-8003-000000000008': [
    'The lamps are turned down low in here. You put out a hand to steady yourself, and the curtain you touch is soaking wet.',
    'Burada lambalar iyice kısılmış. Dengeni bulmak için elini uzatıyorsun; tuttuğun perde sırılsıklam.',
  ],
  '40000000-0000-4000-8003-000000000009': [
    'The handle sticks to your fingers. You put your shoulder to the door, the ice cracks, and snowflakes blow into your face.',
    'Kapının kolu parmaklarına yapışıyor. Omzunla yükleniyorsun, buz çatlıyor ve yüzüne kar taneleri savruluyor.',
  ],
  '40000000-0000-4000-8003-000000000010': [
    'The child looks back twice, to be sure that you are coming. Where the square ends there is a carriage door, and beyond it there are trees.',
    'Çocuk geldiğinden emin olmak için iki kez arkasına bakıyor. Meydanın bittiği yerde bir vagon kapısı var, onun ardında da ağaçlar.',
  ],
  '40000000-0000-4000-8003-000000000011': [
    '"An old man," says the one with the moustache. "He went forward. He would not look anybody in the eye." Two carriages on, the air begins to taste of salt.',
    '“Yaşlı bir adam,” diyor bıyıklı olan. “İleriye gitti. Kimsenin gözüne bakmadı.” İki vagon ötede hava tuz kokmaya başlıyor.',
  ],
  '40000000-0000-4000-8003-000000000012': [
    'The water comes up to your waist, and does not wet you. When you step out on the far bank, there are pine needles under your shoes.',
    'Su beline kadar çıkıyor ama seni ıslatmıyor. Karşı kıyıya bastığında ayakkabılarının altında çam iğneleri var.',
  ],
  '40000000-0000-4000-8003-000000000013': [
    '"Thin, with a stoop," says the nurse. "I offered him a blanket. He said to give it to someone who was cold." She points to a door with a gale blowing under it.',
    '“Zayıf, biraz kambur,” diyor hemşire. “Battaniye verdim. Üşüyen birine ver, dedi.” Altından fırtına üfleyen bir kapıyı gösteriyor.',
  ],
  '40000000-0000-4000-8003-000000000014': [
    'You run. The prints turn sharply, straight through the place where the wall of the carriage ought to be, and in among some trees.',
    'Koşuyorsun. İzler birden sapıyor, vagon duvarının olması gereken yerden dosdoğru geçiyor ve ağaçların arasına giriyor.',
  ],
  '40000000-0000-4000-8003-000000000015': [
    'The soldier keeps you company for a while, then stops. "This is as far as I ever get," he says. The snow is turning to rain.',
    'Asker bir süre sana eşlik ediyor, sonra duruyor. “Ben hep buraya kadar gelebiliyorum,” diyor. Kar yağmura dönüyor.',
  ],
  '40000000-0000-4000-8003-000000000016': [
    'You put the paper with the letters. You wrap up the sandwich again and take it with you. You are going to give it back to him.',
    'Kâğıdı mektupların yanına koyuyorsun. Sandviçi yeniden sarıp onu da alıyorsun. Ona geri vereceksin.',
  ],
  '40000000-0000-4000-8003-000000000017': [
    'The trees thin out, and between them there are hot pipes. The smoke stings your throat. You notice that you have started to run.',
    'Ağaçlar seyreliyor, aralarından sıcak borular geçiyor. Duman genzini yakıyor. Koşmaya başladığını fark ediyorsun.',
  ],
  '40000000-0000-4000-8003-000000000018': [
    '"It is all written down," says the keeper, and swings his beam onto a door. "Reading it takes courage. More than writing it did."',
    '“Hepsi yazılı,” diyor fenerci ve ışığını bir kapıya çeviriyor. “Okumak cesaret ister. Yazmaktan bile çok.”',
  ],
  '40000000-0000-4000-8003-000000000019': [
    '"The fireman," he says. "He still is. Go and ask him, but do not stare at his hands. He is ashamed of them."',
    '“Ateşçi vardı,” diyor. “Hâlâ var. Git sor, ama ellerine bakıp durma. Utanıyor onlardan.”',
  ],
  '40000000-0000-4000-8003-000000000020': [
    'You close the heavy cover and turn. It is not one person. It is a whole carriage of them, standing, dripping, looking at you.',
    'Ağır kapağı kapatıp dönüyorsun. Biri değilmiş. Bir vagon dolusu insan; ayakta, üstlerinden su damlayarak sana bakıyorlar.',
  ],
  '40000000-0000-4000-8003-000000000021': [
    'You rub a hole in the mist on the window. First you see your own face. Then you see what is moving behind it.',
    'Camın buğusunda bir delik açıyorsun. Önce kendi yüzünü görüyorsun. Sonra onun arkasında kımıldayan şeyi.',
  ],
  '40000000-0000-4000-8003-000000000022': [
    'The fireman waits for your answer. You only bow your head and go by. You wonder whether silence counts as lying. In the bright carriage, everyone stops talking.',
    'Ateşçi cevabını bekliyor. Yalnızca başını eğip geçiyorsun. Susmak yalan sayılır mı diye düşünüyorsun. Aydınlık vagonda herkes birden susuyor.',
  ],
  '40000000-0000-4000-8003-000000000023': [
    'The dark lets go of the train, and the stars come back. You pull the window down and put your head out into the wind.',
    'Karanlık treni bırakıyor, yıldızlar geri geliyor. Camı indirip başını rüzgâra uzatıyorsun.',
  ],
  '40000000-0000-4000-8003-000000000024': [
    'You do not read what is written on the door. It opens. That is enough.',
    'Kapının üzerinde ne yazdığını okumuyorsun. Açılıyor ya, o yeter.',
  ],
  '40000000-0000-4000-8003-000000000025': [
    'You pull the cord once, twice. Somewhere a very large clock is ticking. Cold fingers travel across your shoulder, toward your collar.',
    'İpi bir kez, iki kez çekiyorsun. Yakınlarda çok büyük bir saat işliyor. Soğuk parmaklar omzundan yakana doğru ilerliyor.',
  ],
  '40000000-0000-4000-8003-000000000026': [
    'You crawl over the wet carpet, and feet draw back to let you through. The creaking overhead crawls with you, all the way to the door.',
    'Islak halının üzerinde sürünüyorsun, ayaklar çekilip sana yol veriyor. Tavandaki gıcırtı da kapıya kadar seninle sürünüyor.',
  ],
  '40000000-0000-4000-8003-000000000027': [
    'Far ahead a small bell answers. Above you a panel slides open, and a long arm lets itself down.',
    'Çok ileride küçük bir çıngırak cevap veriyor. Tepende bir kapak kayarak açılıyor ve uzun bir kol aşağı uzanıyor.',
  ],
  '40000000-0000-4000-8003-000000000028': [
    'The knot is wet, and you have to use your nails. The envelope at the bottom has gone yellow. It is addressed to a child, at your aunt’s house.',
    'Düğüm ıslanmış, tırnaklarınla açıyorsun. En alttaki zarf sararmış. Bir çocuğa yazılmış; adres teyzenin evi.',
  ],
  '40000000-0000-4000-8003-000000000029': [
    'You close your eyes and cut the bundle like a pack of cards. On the envelope is your own handwriting: RETURN TO SENDER. How hard you must have pressed.',
    'Gözlerini kapatıp desteyi iskambil gibi ortasından kesiyorsun. Zarfın üstünde kendi yazın var: GÖNDERENE İADE. Kalemi ne kadar bastırmışsın.',
  ],
  '40000000-0000-4000-8003-000000000030': [
    'The pendulum begins to swing again. You sit down on the floor, untie the string, and take the one that your hand goes to.',
    'Sarkaç yeniden sallanmaya başlıyor. Yere oturup ipi çözüyor, elinin gittiği zarfı alıyorsun.',
  ],
  '40000000-0000-4000-8003-000000000031': [
    'You remember the day this one came. You had meant to throw it away. Instead you walked to the post office, in the rain, to send it back.',
    'Bunun geldiği günü hatırlıyorsun. Çöpe atacaktın. Onun yerine yağmurda postaneye kadar yürüyüp geri gönderdin.',
  ],
  '40000000-0000-4000-8003-000000000032': [
    'You fold it exactly as he had folded it. Your anger is still there, but it is looking for another address. The doors here have titles on them instead of numbers.',
    'Mektubu tam onun katladığı gibi katlıyorsun. Öfken yerinde duruyor, ama artık başka bir adres arıyor. Buradaki kapılarda numara yerine unvanlar yazıyor.',
  ],
  '40000000-0000-4000-8003-000000000033': [
    'You put the letter in your breast pocket. The carriage tilts a little, as the track comes down to the water.',
    'Mektubu göğüs cebine koyuyorsun. Ray suya doğru inerken vagon hafifçe yana yatıyor.',
  ],
  '40000000-0000-4000-8003-000000000034': [
    'The handles are made of brass here, and the carpet swallows your steps. One door says DIRECTOR. You do not knock.',
    'Buralarda kapı kolları pirinç, halı da adımlarını yutuyor. Bir kapıda MÜDÜR yazıyor. Vurmadan giriyorsun.',
  ],
  '40000000-0000-4000-8003-000000000035': [
    'The current takes the little boat, and you walk with it from window to window. In the last one its light trembles and goes out. The water has risen to the glass.',
    'Akıntı kayığı kapıyor, sen de pencereden pencereye onunla yürüyorsun. Son pencerede ışığı titreyip sönüyor. Su cama kadar yükselmiş.',
  ],
  '40000000-0000-4000-8003-000000000036': [
    'You wipe your face with your sleeve. Nobody tells a lie like that for himself. He told it for somebody, and the railway must know who else was there that night.',
    'Yüzünü kolunla siliyorsun. İnsan kendisi için böyle yalan söylemez. Biri için söylemiş; o gece orada başka kim olduğunu da demiryolu biliyor olmalı.',
  ],
  '40000000-0000-4000-8003-000000000037': [
    'The glass is cold, and it does you good. The lights of the platform fall behind. Then there is only water, much closer than it should be.',
    'Cam soğuk ve iyi geliyor. Peronun ışıkları geride kalıyor. Sonra yalnızca su var; olması gerekenden çok daha yakın.',
  ],
  '40000000-0000-4000-8003-000000000038': [
    'Rauf looks at his drawings for a long time. The pencil goes round and round between his fingers, and stops.',
    'Rauf uzun uzun çizimlerine bakıyor. Kurşunkalem parmaklarının arasında dönüyor, dönüyor ve duruyor.',
  ],
  '40000000-0000-4000-8003-000000000039': [
    'You have nothing to give this man, not even forgiveness. In the doorway the light swings twice, the way a child says "come on."',
    'Bu adama verecek hiçbir şeyin yok; affın bile. Kapıdaki ışık iki kez sallanıyor, bir çocuğun “hadi” deyişi gibi.',
  ],
  '40000000-0000-4000-8003-000000000040': [
    'He thinks about it without taking his eyes off the river. "It was a small signal box," he says at last.',
    'Gözlerini nehirden ayırmadan düşünüyor. “Küçük bir kulübeydi,” diyor sonunda.',
  ],
  '40000000-0000-4000-8003-000000000041': [
    'You turn round. A lantern, and under the lantern a coat with its buttons done up wrong. The moment your eyes meet, the child is off.',
    'Dönüyorsun. Bir fener, fenerin altında yanlış iliklenmiş bir palto. Göz göze geldiğiniz an çocuk fırlıyor.',
  ],
  '40000000-0000-4000-8003-000000000042': [
    'The child walks fast and opens doors without looking at them, like somebody at home. You notice that you too know which one comes next.',
    'Çocuk hızlı yürüyor, kapıları bakmadan açıyor; evindeymiş gibi. Sıradakinin hangisi olduğunu senin de bildiğini fark ediyorsun.',
  ],
  '40000000-0000-4000-8003-000000000043': [
    '"She gets off soon," is all the child will say, tugging at your hand. The corridor smells of soup and wet wool.',
    '“Birazdan inecek,” diyor yalnızca ve elini çekiştiriyor. Koridor çorba ve ıslak yün kokuyor.',
  ],
  '40000000-0000-4000-8003-000000000044': [
    'The grease comes off on your own palm. You do not wipe it away. The trees end, and there are rails underfoot again.',
    'Yağ senin avcuna da bulaşıyor. Silmiyorsun. Ağaçlar bitiyor, ayağının altında yine raylar var.',
  ],
  '40000000-0000-4000-8003-000000000045': [
    '"Are you hungry?" the child asks over one shoulder. It is the voice of someone in whose house supper has always been ready.',
    '“Acıktın mı?” diye soruyor omzunun üstünden. Evinde yemeğin hep hazır olduğunu bilen bir çocuğun sesi bu.',
  ],
  '40000000-0000-4000-8003-000000000046': [
    'She thinks about it. "Then the train comes," she says, smiling. "What else?" You excuse yourself and get up. Your feet know the way before you do.',
    'Düşünüyor. “Tren gelir,” diyor gülümseyerek. “Başka ne olacak?” İzin isteyip kalkıyorsun. Ayakların yolu senden önce biliyor.',
  ],
  '40000000-0000-4000-8003-000000000047': [
    '"Have a good journey," your mother says behind you. You cannot find an answer. The doorway is empty, and small footprints lead down from the carriage into the snow.',
    '“İyi yolculuklar,” diyor annen arkandan. Verecek cevap bulamıyorsun. Kapının önü boş; küçük ayak izleri vagondan karın içine iniyor.',
  ],
  '40000000-0000-4000-8003-000000000048': [
    '"There is something I have to look at," you say. "Come back before my soup is cold," says your mother. From overhead comes the creak of wooden stairs.',
    '“Bakmam gereken bir yer var,” diyorsun. “Çorbam soğumadan dönün,” diyor annen. Yukarıdan ahşap bir gıcırtı geliyor.',
  ],
  '40000000-0000-4000-8003-000000000049': [
    'You are about to say "nothing", and you stop yourself. Not on this train. You turn your face to the window instead.',
    '“Hiçbir şey,” diyecekken kendini tutuyorsun. Bu trende olmaz. Onun yerine yüzünü cama çeviriyorsun.',
  ],
  '40000000-0000-4000-8003-000000000050': [
    'The lantern is heavier than it looks. You go down the stairs, and with every step the ticking gets closer.',
    'Fener göründüğünden ağır. Merdiveni iniyorsun; her basamakta tik taklar biraz daha yaklaşıyor.',
  ],
  '40000000-0000-4000-8003-000000000051': [
    'The child weighs almost nothing, and smells of soap and coal. "Are you angry?" "No," you say. It is true. All the same, something out there has heard.',
    'Çocuğun ağırlığı yok gibi; sabun ve kömür kokuyor. “Kızdın mı?” “Hayır,” diyorsun. Bu doğru. Yine de dışarıda bir şey sizi duymuş.',
  ],
  '40000000-0000-4000-8003-000000000052': [
    'You take it, and the small shoulders straighten all at once. "Now it is your turn," the child says, almost apologising. Under your feet the snow has become a carriage floor.',
    'Alıyorsun ve o küçük omuzlar bir anda dikleşiyor. “Şimdi sıra sende,” diyor çocuk, neredeyse özür diler gibi. Ayağının altındaki kar bir vagon döşemesine dönüşmüş.',
  ],
  '40000000-0000-4000-8003-000000000053': [
    '"This is me," you say. It is such a short sentence. Somewhere in the train something very tall stops eating, and lifts its head.',
    '“Bu benim,” diyorsun. Ne kadar kısa bir cümle. Trenin bir yerinde çok uzun biri yemeğini bırakıp başını kaldırıyor.',
  ],
  '40000000-0000-4000-8003-000000000054': [
    'One after another the splinters go back into their places, and the window is a window again. Only the lantern stays. Somewhere a clock is clearing its throat.',
    'Kırıklar birer birer yerlerine dönüyor, pencere yeniden pencere oluyor. Yalnızca fener sende kalıyor. Bir yerde bir saat, vurmadan önce iç çekiyor.',
  ],
  '40000000-0000-4000-8003-000000000055': [
    '"I want to go to sleep," says the child. "But there is always somebody standing at the door." You look at the door.',
    '“Uyumak istiyorum,” diyor çocuk. “Ama kapıda hep biri duruyor.” Kapıya bakıyorsun.',
  ],
  '40000000-0000-4000-8003-000000000056': [
    'Nadire holds the window open for you. "Twenty years," she says, "and nobody has ever tried it." The ladder is wet, and the roof is worse.',
    'Nadire pencereyi senin için açık tutuyor. “Yirmi yıldır,” diyor, “bunu deneyen olmadı.” Merdiven ıslak, tavan daha da beter.',
  ],
  '40000000-0000-4000-8003-000000000057': [
    'You follow the last of the wet coats. They turn a corner. When you turn it too, there is no one there.',
    'Son ıslak paltonun peşine takılıyorsun. Bir köşeyi dönüyorlar. Sen döndüğünde orada kimse yok.',
  ],
  '40000000-0000-4000-8003-000000000058': [
    'Wherever the red light touches it, it shrinks. You drive it back through one door, and another, until it slips around the edge of the beam and is behind you.',
    'Kırmızı ışık nereye değse orası küçülüyor. Onu bir kapıdan, bir kapıdan daha geri sürüyorsun; sonra ışığın kıyısından sıyrılıp arkana geçiyor.',
  ],
  '40000000-0000-4000-8003-000000000059': [
    'You duck beneath its arm. The inside of its coat smells like a river. Its fingers brush your hair, and do not close in time.',
    'Kolunun altından geçiyorsun. Paltosunun içi nehir kokuyor. Parmakları saçına değiyor, vaktinde kapanamıyor.',
  ],
  '40000000-0000-4000-8003-000000000060': [
    'The gap is two steps wide, with the rails running beneath it. You jump, and land on your hands and knees in the coal.',
    'Arası iki adım; altından raylar akıyor. Atlıyor ve kömürlerin içine, ellerinle dizlerinin üstüne düşüyorsun.',
  ],
  '40000000-0000-4000-8003-000000000061': [
    'There is ice on the ladder. Down between the buffers is a low iron door, with candlelight in the cracks.',
    'Merdiven buz tutmuş. Aşağıda, tamponların arasında alçak bir demir kapı var; aralıklarından mum ışığı sızıyor.',
  ],
  '40000000-0000-4000-8003-000000000062': [
    'You push the door open with your shoulder. Every conversation stops. You had forgotten how many forty people are.',
    'Kapıyı omzunla açıyorsun. Bütün konuşmalar kesiliyor. Kırk kişinin ne kadar kalabalık olduğunu unutmuşsun.',
  ],
  '40000000-0000-4000-8003-000000000063': [
    'As the door closes behind you, you see one more hand go up. Outside, the wind almost pushes you back in.',
    'Kapı arkandan kapanırken bir elin daha kalktığını görüyorsun. Dışarıda rüzgâr seni neredeyse içeri geri itiyor.',
  ],
  '40000000-0000-4000-8003-000000000064': [
    'Every rung is shaking. As you climb you can hear him more clearly, still counting under his breath. After eighteen he says twenty.',
    'Basamakların hepsi titriyor. Tırmandıkça sesini daha iyi duyuyorsun, hâlâ mırıldanarak sayıyor. On sekizden sonra yirmi diyor.',
  ],
  '40000000-0000-4000-8003-000000000065': [
    'You hang the speaking tube back on its hook. Before you face him, you want to face the people who are sending him to his death.',
    'Boruyu kancasına asıyorsun. Onun karşısına çıkmadan önce, onu ölüme gönderenlerin karşısına çıkmak istiyorsun.',
  ],
  '40000000-0000-4000-8003-000000000069': [
    '"I did," you say. "I was nine. I wanted her to come home." The pen rolls once across the table, and stops.',
    '“Ben çektim,” diyorsun. “Dokuz yaşındaydım. Eve gelsin istedim.” Kalem masanın üzerinde bir kez yuvarlanıp duruyor.',
  ],
  '40000000-0000-4000-8003-000000000072': [
    'You bend down to go in, and the further in you go, the less you have to bend. The stool is exactly your height.',
    'İçeri girmek için eğiliyorsun; ilerledikçe daha az eğilmen gerekiyor. Tabure tam senin boyuna göre.',
  ],
  '40000000-0000-4000-8004-000000000001': [
    'The snow is knee-deep. You knock, and wait, and knock again. Then you do what you used to do seven years ago, and simply walk in.',
    'Kar dizlerine geliyor. Kapıyı çalıyor, bekliyor, bir daha çalıyorsun. Sonra yedi yıl önce yaptığın gibi, öylece içeri giriyorsun.',
  ],
  '40000000-0000-4000-8004-000000000002': [
    'Cemile sees which path you are taking and turns her launch around without a word. Your feet have not forgotten the way down to the beach.',
    'Cemile hangi yola saptığını görüyor ve tek söz etmeden motorunu geri çeviriyor. Ayakların kumsala inen yolu unutmamış.',
  ],
  '40000000-0000-4000-8004-000000000003': [
    'Behind you the launch is already heading back to the mainland. You would like to know whether she is looking. You do not turn around to see.',
    'Arkanda motor çoktan karşı kıyıya dönmüş. Cemile’nin sana bakıp bakmadığını merak ediyorsun. Dönüp bakmıyorsun.',
  ],
  '40000000-0000-4000-8004-000000000004': [
    'You put the note in your pocket. Everybody knows what a lamp burns: oil. But the key to the oil store is not on its nail.',
    'Notu cebine koyuyorsun. Lambanın ne yaktığını herkes bilir: yağ. Ama deponun anahtarı çivisinde değil.',
  ],
  '40000000-0000-4000-8004-000000000005': [
    'The log always lay on the desk at the foot of the tower, and there it lies. The chair is still at the height you liked.',
    'Seyir defteri hep kulenin dibindeki masada dururdu; yine orada. Sandalye hâlâ senin sevdiğin yükseklikte.',
  ],
  '40000000-0000-4000-8004-000000000006': [
    'The rope has cut a groove in the snow. It goes past the tower door and round to the back, to an iron door that you walked by for two years.',
    'Halat karda bir oluk açmış. Kulenin kapısını geçip arkaya, iki yıl boyunca önünden geçip gittiğin demir kapıya uzanıyor.',
  ],
  '40000000-0000-4000-8004-000000000007': [
    'You rest your hand on Rıza’s stone for a moment before you go. Then come the stairs of the tower, turn after turn, with that slow gold light sliding down to meet you.',
    'Gitmeden önce elini bir an Rıza’nın taşına koyuyorsun. Sonra kulenin basamakları; döne döne çıkarken o ağır, altın ışık seni karşılamaya iniyor.',
  ],
  '40000000-0000-4000-8004-000000000008': [
    'You climb as you were taught to, in step with the turning of the light. There is a catch on the inner glass. It was always there, and you always looked away.',
    'Sana öğretildiği gibi, ışığın dönüşüne ayak uydurarak çıkıyorsun. İç camda bir mandal var. Hep oradaydı, sen hep başını çevirdin.',
  ],
  '40000000-0000-4000-8004-000000000009': [
    'The drawer sticks, as it always did. You thump it from below, it shoots open, and beneath the log that you know there is another cover.',
    'Çekmece takılıyor, eskiden de takılırdı. Alttan vurunca açılıyor ve bildiğin defterin altından bir kapak daha görünüyor.',
  ],
  '40000000-0000-4000-8004-000000000010': [
    'You take the stairs at a run, with rust on your hands. The wind opens the balcony door before you can.',
    'Ellerinde pas, basamakları koşarak çıkıyorsun. Balkonun kapısını senden önce rüzgâr açıyor.',
  ],
  '40000000-0000-4000-8004-000000000011': [
    'The wind flattens the flame in your lantern. Down on the slipway there are other lights, dozens of them, no bigger than thimbles.',
    'Rüzgâr fenerinin alevini yatırıyor. Aşağıda, kızağın üstünde başka ışıklar var; onlarca, yüksük kadar küçük.',
  ],
  '40000000-0000-4000-8004-000000000012': [
    'Your palm is still warm. You hold it against your chest, inside your coat, and step out into the wind.',
    'Avcun hâlâ ılık. Onu paltonun içinde göğsüne bastırıp rüzgâra çıkıyorsun.',
  ],
  '40000000-0000-4000-8004-000000000013': [
    'You close the glass the way you close a door on someone who is asleep. In the next room the horn is due.',
    'Camı, uyuyan birinin kapısını kapatır gibi kapatıyorsun. Yandaki odada düdüğün vakti gelmiş.',
  ],
  '40000000-0000-4000-8004-000000000014': [
    'You leave the book open. "The Visitor came." All the way down to the slipway, you can think of nothing but those words.',
    'Defteri açık bırakıyorsun. “Misafir geldi.” Kızağa inene kadar bu iki sözden başka bir şey düşünemiyorsun.',
  ],
  '40000000-0000-4000-8004-000000000015': [
    'How many nights did you sound that horn, only because there was fog. As you pull the lever down, you are waiting for an answer for the first time.',
    'Kaç gece çaldın o düdüğü, sırf sis var diye. Kolu indirirken ilk kez bir cevap bekliyorsun.',
  ],
  '40000000-0000-4000-8004-000000000016': [
    'Behind you the beam comes round one second late. Then two. You go down the stairs three at a time.',
    'Arkanda ışık bir saniye geç dönüyor. Sonra iki. Merdiveni üçer üçer iniyorsun.',
  ],
  '40000000-0000-4000-8004-000000000017': [
    'It is coming from the brass tube on the wall. Only one person ever whistled into it like that, when supper was ready.',
    'Ses duvardaki pirinç borudan geliyor. Ona böyle ıslık çalan tek bir kişi vardı; yemek hazır olduğunda.',
  ],
  '40000000-0000-4000-8004-000000000018': [
    'You count the dark between two turns of the light as you run uphill. Twelve. Thirteen. It ought to be ten.',
    'Yokuş yukarı koşarken ışığın iki dönüşü arasındaki karanlığı sayıyorsun. On iki. On üç. On olmalıydı.',
  ],
  '40000000-0000-4000-8004-000000000019': [
    'Your wet fingers find the cap of the tube. You wonder how long he has been whistling down there, with nobody to hear.',
    'Islak parmakların borunun kapağını buluyor. Kim bilir ne zamandır, duyan olmadan aşağıda ıslık çalıyor.',
  ],
  '40000000-0000-4000-8004-000000000020': [
    'In the window, gold is fading to amber. From the room below comes the rattle of the last few links of the chain.',
    'Penceredeki altın rengi kehribara dönüyor. Aşağıdaki odadan zincirin son birkaç halkasının tıkırtısı geliyor.',
  ],
  '40000000-0000-4000-8004-000000000021': [
    'The brass freezes your ear. You wait until the last echo of the horn has gone out of the walls.',
    'Pirinç kulağını donduruyor. Düdüğün son yankısı da duvarlardan çekilene kadar bekliyorsun.',
  ],
  '40000000-0000-4000-8004-000000000022': [
    'You lock the crank and take hold of the iron ring. The hatch comes up without a sound, on freshly oiled hinges. He knew that you would come this way.',
    'Kolu sabitleyip demir halkaya asılıyorsun. Kapak, yeni yağlanmış menteşelerinde sessizce kalkıyor. Buradan geleceğini biliyormuş.',
  ],
  '40000000-0000-4000-8004-000000000023': [
    'You climb down the rocks with a lantern between your teeth. Each wave reaches a little higher than the one before. You try not to do the arithmetic.',
    'Fenerin sapı dişlerinin arasında, kayalardan iniyorsun. Her dalga bir öncekinden biraz yukarı yetişiyor. Hesabını yapmamaya çalışıyorsun.',
  ],
  '40000000-0000-4000-8004-000000000024': [
    '"I am coming," you say into the brass. There is no answer, only breath. When you lift the hatch, the air that rises smells of the open sea.',
    '“Geliyorum,” diyorsun boruya. Cevap yok, yalnızca soluk. Kapağı kaldırdığında yükselen hava açık deniz kokuyor.',
  ],
  '40000000-0000-4000-8004-000000000025': [
    'The tube goes in behind the panelling. You pry two boards loose. You painted this wall every spring, and there was never anything behind it.',
    'Boru kaplamanın arkasına giriyor. İki tahta söküyorsun. Bu duvarı her bahar boyadın; meğer arkası boşmuş.',
  ],
  '40000000-0000-4000-8004-000000000026': [
    'For a moment your foot finds only air, and then rock. You lift the lantern with a shaking hand, and the wall answers it with colour.',
    'Ayağın bir an yalnızca boşluğu, sonra kayayı buluyor. Titreyen elinle feneri kaldırıyorsun ve duvar sana renkle karşılık veriyor.',
  ],
  '40000000-0000-4000-8004-000000000027': [
    'The door is swollen with salt, and it takes your shoulder three times to open it. It is a small office. On the desk lies an open book.',
    'Kapı tuzdan şişmiş, ancak üçüncü yüklenişte açılıyor. Küçük bir yazıhane burası. Masanın üstünde açık bir defter var.',
  ],
  '40000000-0000-4000-8004-000000000028': [
    'The passage narrows, and you put a hand on the wall to steady yourself. It comes away black with tar. Someone has painted here.',
    'Geçit daralıyor, dengeni bulmak için elini duvara dayıyorsun. Avcun katrandan kapkara oluyor. Biri buraya resim yapmış.',
  ],
  '40000000-0000-4000-8004-000000000029': [
    'There is still a brass plate: YELKOVAN WHALING COMPANY. Inside, the ink has dried in its pot, and nobody has closed the book.',
    'Kapıda hâlâ pirinç bir levha var: YELKOVAN BALİNACILIK ORTAKLIĞI. İçeride mürekkep hokkasında kurumuş, defteri de kapatan olmamış.',
  ],
  '40000000-0000-4000-8004-000000000030': [
    'You go forward on your stomach until the rock opens out. When you stand up, there is a blue sea in the light of your lantern.',
    'Kaya genişleyene kadar yüzükoyun ilerliyorsun. Ayağa kalktığında fenerinin ışığında mavi bir deniz beliriyor.',
  ],
  '40000000-0000-4000-8004-000000000031': [
    'The lock crumbles in your hand. Inside is an office, with a jacket still hanging on the back of the chair, and a book on the desk.',
    'Kilit elinde ufalanıyor. İçerisi bir yazıhane; sandalyenin arkasında hâlâ bir ceket asılı, masada bir defter.',
  ],
  '40000000-0000-4000-8004-000000000032': [
    'You leave the pictures behind you, but you can feel them on your back. The chain is louder here. It has a rhythm, slow, like someone sleeping.',
    'Resimleri arkanda bırakıyorsun ama sırtında hissediyorsun. Burada zincirin sesi daha yüksek. Bir ritmi var; ağır, uyuyan birininki gibi.',
  ],
  '40000000-0000-4000-8004-000000000033': [
    'The raft must be a hundred years old, but it floats. You push off. At the second push, the pole no longer finds the bottom.',
    'Sal yüz yaşında olmalı, ama yüzüyor. Kıyıdan itiyorsun. İkinci itişte sırık artık dibi bulmuyor.',
  ],
  '40000000-0000-4000-8004-000000000034': [
    'You shut the book and wipe your fingers on your coat. It does not help. Outside the door the chain is waiting, tight as a string.',
    'Defteri kapatıp parmaklarını paltona siliyorsun. İşe yaramıyor. Zincir kapının dışında, tel gibi gergin, seni bekliyor.',
  ],
  '40000000-0000-4000-8004-000000000035': [
    'You tear out the page and put it in your pocket. Somebody will have to see this. The knot on the raft comes undone at a touch.',
    'Sayfayı koparıp cebine koyuyorsun. Birinin bunu görmesi gerekecek. Salın düğümü bir dokunuşta çözülüyor.',
  ],
  '40000000-0000-4000-8004-000000000036': [
    'You move sideways, never taking your eyes off it. The pebbles beneath your boots turn to sand. There is a torn hull, and you stoop and step inside.',
    'Gözünü ondan hiç ayırmadan yan yan ilerliyorsun. Çizmelerinin altındaki çakıl kuma dönüyor. Yarılmış bir borda var; eğilip içeri giriyorsun.',
  ],
  '40000000-0000-4000-8004-000000000037': [
    'There is weed on the rungs, but they hold. Below you the breathing goes on, patient and enormous, until you pull yourself over the rail.',
    'Basamaklar yosunlu ama sağlam. Sen küpeşteden aşana kadar altındaki soluk sürüyor; sabırlı ve kocaman.',
  ],
  '40000000-0000-4000-8004-000000000038': [
    '"Thank you," you say to the water, and your voice sounds strange in here. The water closes without a ripple. Ahead of you rises the bow of a ship.',
    '“Teşekkür ederim,” diyorsun suya; sesin burada tuhaf çıkıyor. Su, tek kırışık bırakmadan kapanıyor. Önünde bir geminin burnu yükseliyor.',
  ],
  '40000000-0000-4000-8004-000000000039': [
    'The lanterns hang ten paces apart, exactly. İlyas could never do a thing untidily. You run your hand along the planks as you go, and find a rail that you know.',
    'Fenerler tam onar adım arayla asılmış. İlyas hiçbir işi yarım yamalak yapamazdı. Elini tahtalarda gezdirerek ilerliyorsun ve tanıdığın bir küpeşteye değiyorsun.',
  ],
  '40000000-0000-4000-8004-000000000040': [
    'You jump down onto the sand. The strokes are uneven: three, then a long pause, then one more. That is somebody who is tired.',
    'Kumun üstüne atlıyorsun. Vuruşlar düzensiz: üç tane, uzun bir ara, sonra bir tane daha. Yorgun biri bu.',
  ],
  '40000000-0000-4000-8004-000000000041': [
    'You go out past the coats, and touch each sleeve lightly as you pass. Through the stern you can see a yellow light on the sand.',
    'Paltoların önünden geçerken her kola hafifçe dokunuyorsun. Kıçtaki gedikten, kumun üstünde sarı bir ışık görünüyor.',
  ],
  '40000000-0000-4000-8004-000000000042': [
    'Down the ladder, along the passage, out through the wound in her side. The sound is coming from under the keel, where it is darkest.',
    'Merdivenden aşağı, koridor boyunca, bordadaki yaradan dışarı. Ses omurganın altından, en karanlık yerden geliyor.',
  ],
  '40000000-0000-4000-8004-000000000043': [
    'The links are just the size of a foot. When you reach the sand, something made of brass is shining a little way off.',
    'Halkalar tam bir ayak büyüklüğünde. Kuma indiğinde biraz ötede pirinçten bir şey parlıyor.',
  ],
  '40000000-0000-4000-8004-000000000044': [
    '"İlyas!" Three times the cave gives you back your own voice. The fourth answer is not yours: iron, striking on iron.',
    '“İlyas!” Mağara sesini sana üç kez geri veriyor. Dördüncü cevap senin değil: demire vuran demir.',
  ],
  '40000000-0000-4000-8004-000000000045': [
    'The hose twitches in the sand. Somebody is breathing at the other end of it. Halfway there, you start to run.',
    'Hortum kumun üstünde seğiriyor. Öbür ucunda biri nefes alıyor. Yarı yolda koşmaya başlıyorsun.',
  ],
  '40000000-0000-4000-8004-000000000046': [
    'There is a voice in the crackling, but İlyas raises his hand. "First hear the rule," he says. "Then answer her."',
    'Cızırtının içinde bir ses var, ama İlyas elini kaldırıyor. “Önce kuralı dinle,” diyor. “Sonra cevap verirsin.”',
  ],
  '40000000-0000-4000-8004-000000000047': [
    'You put his arm across your shoulders. He grinds his teeth and does not make a sound. At the end of the passage, you can hear the rain.',
    'Kolunu omzuna atıyorsun. Dişlerini sıkıyor, ses çıkarmıyor. Geçidin ucundan yağmurun sesi geliyor.',
  ],
  '40000000-0000-4000-8004-000000000048': [
    'You reach for it, and he holds your wrist. "One minute," he says. "There is something you have to know first."',
    'Telsize uzanıyorsun, bileğini tutuyor. “Bir dakika,” diyor. “Önce bilmen gereken bir şey var.”',
  ],
  '40000000-0000-4000-8004-000000000049': [
    '"Slowly," he says. "I am not young any more." "You never were," you say. It is a very old joke, and you both nearly laugh.',
    '“Yavaş,” diyor. “Artık genç değilim.” “Hiç olmadın ki,” diyorsun. Çok eski bir şaka bu; ikiniz de az kalsın gülüyorsunuz.',
  ],
  '40000000-0000-4000-8004-000000000050': [
    '"Do not be ridiculous," says İlyas. You turn your back to him and kneel. After a while you feel his arms around your neck.',
    '“Saçmalama,” diyor İlyas. Sırtını dönüp çöküyorsun. Bir süre sonra kollarını boynunda hissediyorsun.',
  ],
  '40000000-0000-4000-8004-000000000051': [
    '"Hold on to the chain when it comes," you say. "You could never pull me up," says İlyas. "Not me," you say. "The clock."',
    '“Zincir gelince sıkı tutun,” diyorsun. “Sen beni çekemezsin,” diyor İlyas. “Ben değil,” diyorsun. “Saat.”',
  ],
  '40000000-0000-4000-8004-000000000052': [
    '"Leave me and see to the light," he says. You pretend that you have not heard. When you lift him, he stops arguing.',
    '“Beni bırak, ışığa bak,” diyor. Duymazdan geliyorsun. Onu sırtına aldığında itiraz etmeyi bırakıyor.',
  ],
  '40000000-0000-4000-8004-000000000053': [
    'You sit him on a ledge at the foot of the shaft, a hand’s width above the water. "I am coming back," you say. "I know," he says. "Run."',
    'Onu kuyunun dibinde, sudan bir karış yukarıdaki bir çıkıntıya oturtuyorsun. “Geri geleceğim,” diyorsun. “Biliyorum,” diyor. “Koş.”',
  ],
  '40000000-0000-4000-8004-000000000054': [
    'The first-aid box is empty. You search the desk. He has kept the bandages there, on top of an envelope.',
    'İlk yardım kutusu boş. Masayı arıyorsun. Bezleri oraya, bir zarfın üstüne koymuş.',
  ],
  '40000000-0000-4000-8004-000000000055': [
    'The dial always used to stick on the left. A little to the left, then, and back again, and the needle rises.',
    'Düğme eskiden hep solda takılırdı. Biraz sola, sonra geri; ibre kalkıyor.',
  ],
  '40000000-0000-4000-8004-000000000056': [
    '"Your leg first," you say. "On the desk," says İlyas, and then, too late, he looks as if he wished he had not.',
    '“Önce bacağın,” diyorsun. “Masada,” diyor İlyas; sonra, iş işten geçince, keşke demeseydim der gibi bakıyor.',
  ],
  '40000000-0000-4000-8004-000000000057': [
    '"Cemile first," he says between his teeth, and he is right. You turn the switch and wait, while the valves warm up one after another.',
    '“Önce Cemile,” diyor dişlerinin arasından; haklı. Düğmeyi çevirip bekliyorsun, lambalar birer birer ısınıyor.',
  ],
  '40000000-0000-4000-8004-000000000058': [
    'Your mouth is dry. İlyas puts out his hand, and you think that he wants to stop you. He pushes the chair toward you.',
    'Ağzın kuruyor. İlyas elini uzatıyor; seni durduracak sanıyorsun. Sandalyeyi sana doğru itiyor.',
  ],
  '40000000-0000-4000-8004-000000000059': [
    '"I will tell her afterwards," you say, although nobody has asked.',
    '“Sonra anlatırım,” diyorsun, kimse sormadığı hâlde.',
  ],
  '40000000-0000-4000-8004-000000000060': [
    'The button clicks beneath your thumb. For the length of one breath there is nothing but the hiss of the sea.',
    'Düğme başparmağının altında tık ediyor. Bir soluk boyunca denizin cızırtısından başka ses yok.',
  ],
  '40000000-0000-4000-8004-000000000061': [
    'She waits for three seconds. A person can say a great deal in three seconds. You use them to steady your voice.',
    'Üç saniye bekliyor. Üç saniyede insan çok şey söyleyebilir. Sen onu, sesini düzeltmek için harcıyorsun.',
  ],
  '40000000-0000-4000-8004-000000000062': [
    'You climb slowly, since there is no longer any lie to outrun. İlyas draws his own key from the string around his neck.',
    'Ağır ağır çıkıyorsunuz; artık önünden kaçılacak bir yalan kalmadı. İlyas kendi anahtarını boynundaki ipten çıkarıyor.',
  ],
  '40000000-0000-4000-8004-000000000063': [
    'Two keys and four hands lift it out. İlyas lays his coat around it, as you would for a child on a cold night. It goes on shining through the cloth.',
    'Onu yuvasından iki anahtar, dört el çıkarıyor. İlyas paltosunu üzerine sarıyor, soğuk gecede bir çocuğu sarar gibi. Kumaşın içinden parlamayı sürdürüyor.',
  ],
  '40000000-0000-4000-8004-000000000064': [
    'You put the pencil down. "Well," says İlyas, "so that is how it is done." You climb the stairs together, his arm through yours.',
    'Kalemi bırakıyorsun. “Demek,” diyor İlyas, “böyle yapılıyormuş.” Merdiveni kol kola çıkıyorsunuz.',
  ],
  '40000000-0000-4000-8004-000000000065': [
    'İlyas looks at the clock. "There is time," he says. Two keys, a quarter turn each, and the light lets itself down into your arms with the weight of a child.',
    'İlyas saate bakıyor. “Vakit var,” diyor. İki anahtar, birer çeyrek tur; ışık bir çocuk ağırlığıyla kollarınıza bırakıyor kendini.',
  ],
  '40000000-0000-4000-8004-000000000066': [
    'İlyas goes ahead and rests on every landing. He does not turn round, and you do not ask him why.',
    'İlyas önden çıkıyor, her sahanlıkta dinleniyor. Arkasına dönüp bakmıyor; sen de nedenini sormuyorsun.',
  ],
  '40000000-0000-4000-8004-000000000067': [
    '"Together," says İlyas, with his key in the cradle, "and then we wait." The keys turn. You do not wait. You are on the stairs before he has let go.',
    '“Birlikte,” diyor İlyas, anahtarı yuvada, “sonra bekleyeceğiz.” Anahtarlar dönüyor. Beklemiyorsun. O daha elini çekmeden merdivendesin.',
  ],
  '40000000-0000-4000-8004-000000000068': [
    'The tea is getting cold on the desk. On the stairs you can hear your steps, and his, and the radio, which you have forgotten to turn off.',
    'Çaylar masada soğuyor. Merdivende senin adımların var, onunkiler var, bir de kapatmayı unuttuğun telsiz.',
  ],
  '40000000-0000-4000-8004-000000000069': [
    'You get up without having touched your tea. The keys, the cradle, the warmth against your chest. "Tell her first!" İlyas calls. You are already on the stairs.',
    'Çayına dokunmadan kalkıyorsun. Anahtarlar, yuva, göğsünde o sıcaklık. “Önce ona söyle!” diye sesleniyor İlyas. Sen çoktan merdivendesin.',
  ],
  '40000000-0000-4000-8004-000000000071': [
    '"No," you say. "Never again in secret." İlyas takes his key out of the cradle. Down below the Visitor goes on waiting. It is better at that than anyone.',
    '“Hayır,” diyorsun. “Bir daha gizlice olmaz.” İlyas anahtarını yuvadan çekiyor. Aşağıda Misafir beklemeyi sürdürüyor; bunu herkesten iyi biliyor.',
  ],
  '40000000-0000-4000-8004-000000000072': [
    'The keys turn. He takes the light out of your arms and wraps his coat around it, and you walk him down to the slipway, one step at a time.',
    'Anahtarlar dönüyor. Işığı kollarından alıp paltosuna sarıyor; onu basamak basamak kızağa kadar indiriyorsun.',
  ],
  '40000000-0000-4000-8004-000000000074': [
    '"The watch is mine," you say, and take the oars out of his hands. He stands on the slipway with one arm raised for as long as you can see him.',
    '“Nöbet benim,” diyorsun ve kürekleri elinden alıyorsun. Sen onu göremez olana kadar kızakta, bir kolu havada duruyor.',
  ],
  '40000000-0000-4000-8004-000000000077': [
    'You lift the catch. "Do not," says İlyas. The light leans toward you, as if it had been about to ask you something.',
    'Mandalı kaldırıyorsun. “Yapma,” diyor İlyas. Işık sana doğru eğiliyor, tam bir şey soracakmış gibi.',
  ],
  '40000000-0000-4000-8004-000000000078': [
    '"Cemile! Follow the light!" You row between the rocks with it held high, and the red lamp hesitates, then swings in behind you. In deep water you let her go by.',
    '“Cemile! Işığı izle!” Onu yukarıda tutarak kayaların arasından kürek çekiyorsun; kırmızı lamba duraksıyor, sonra peşine takılıyor. Derin suya varınca onu önden bırakıyorsun.',
  ],
  '40000000-0000-4000-8004-000000000079': [
    '"Take my eyes, then," you say to the dark. "Only bring her through." And you raise the light to your face.',
    '“Benim gözlerimi al o zaman,” diyorsun karanlığa. “Yeter ki onu oradan geçir.” Ve ışığı yüzüne kaldırıyorsun.',
  ],
  '40000000-0000-4000-8005-000000000001': [
    'You follow the smell of it along the wall. There is nobody. But somebody has been standing here, for a long time, with something sharp.',
    'Kokuyu duvar boyunca izliyorsun. Kimse yok. Ama biri burada durmuş, uzun süre, elinde sivri bir şeyle.',
  ],
  '40000000-0000-4000-8005-000000000002': [
    '"Nine," you say, and your voice cracks like old varnish. "Who else is up?" For the first time since you have known it, the ship lets a silence go by.',
    '“Dokuz,” diyorsun, sesin eski cila gibi çatlıyor. “Benden başka kim uyanık?” Gemi, onu tanıdığından beri ilk kez, araya bir sessizlik koyuyor.',
  ],
  '40000000-0000-4000-8005-000000000003': [
    'If it was not you who drank that coffee, there is an empty bed somewhere. You take the lamp and go down.',
    'O kahveyi içen sen değilsen bir yerde boş bir yatak var demektir. Lambayı alıp aşağı iniyorsun.',
  ],
  '40000000-0000-4000-8005-000000000004': [
    'Whatever you did fourteen times, you will have written it down. You are that kind of person. You have always been that kind of person.',
    'On dört kez ne yaptıysan yazmışsındır. Sen öyle birisin. Hep öyle biri oldun.',
  ],
  '40000000-0000-4000-8005-000000000005': [
    'A ship that cannot lie can still be wrong. You want to see two thousand faces with your own eyes.',
    'Yalan söyleyemeyen bir gemi yine de yanılabilir. İki bin yüzü kendi gözünle görmek istiyorsun.',
  ],
  '40000000-0000-4000-8005-000000000006': [
    '"I may refuse that one as well," says Nine. "But the book is in your drawer, and I have no hands."',
    '“Bunu da reddedebilirim,” diyor Dokuz. “Ama defter çekmecenizde ve benim ellerim yok.”',
  ],
  '40000000-0000-4000-8005-000000000007': [
    'The metal is so cold that it burns. You hold your breath, the way you must have held it fourteen times before.',
    'Metal öyle soğuk ki yakıyor. Daha önce on dört kez yaptığın gibi nefesini tutuyorsun.',
  ],
  '40000000-0000-4000-8005-000000000008': [
    'You are not going to press your face to a wall in the dark. There are eyes on the hull. You climb to the bridge, quickly, without looking back.',
    'Karanlıkta yüzünü bir duvara dayayacak değilsin. Gövdede kameralar var. Arkana bakmadan, hızla köprüye çıkıyorsun.',
  ],
  '40000000-0000-4000-8005-000000000009': [
    'You count the last seconds under your breath. Fifty-eight. Fifty-nine.',
    'Son saniyeleri fısıltıyla sayıyorsun. Elli sekiz. Elli dokuz.',
  ],
  '40000000-0000-4000-8005-000000000010': [
    'You have clearly listened before, and it did you no good. This time you will use your eyes. You run for the bridge.',
    'Daha önce dinlediğin belli, pek işe yaramamış. Bu kez gözlerini kullanacaksın. Köprüye koşuyorsun.',
  ],
  '40000000-0000-4000-8005-000000000011': [
    'You take a wrench from the wall as you pass. You feel foolish. You do not put it back.',
    'Geçerken duvardan bir İngiliz anahtarı alıyorsun. Kendini aptal gibi hissediyorsun. Yerine koymuyorsun.',
  ],
  '40000000-0000-4000-8005-000000000012': [
    'It moves, and you move with it, wall by wall, until the air turns warm and smells of earth.',
    'Ses ilerliyor, sen de onunla, duvar duvar; ta ki hava ısınıp toprak kokana kadar.',
  ],
  '40000000-0000-4000-8005-000000000013': [
    'If you walked out there, you walked in something. You take the stairs down two at a time.',
    'Oraya çıktıysan bir şey giyip çıktın. Merdivenleri ikişer ikişer iniyorsun.',
  ],
  '40000000-0000-4000-8005-000000000014': [
    'Nine lights the way without being asked. You do not remember this turning, but your feet do.',
    'Dokuz, sen istemeden yolu aydınlatıyor. Bu dönemeci sen hatırlamıyorsun ama ayakların hatırlıyor.',
  ],
  '40000000-0000-4000-8005-000000000015': [
    'You sit down on the bench, because your knees have decided to.',
    'Banka oturuyorsun, çünkü dizlerin öyle karar verdi.',
  ],
  '40000000-0000-4000-8005-000000000016': [
    'Pencils are for writing. You turn out every pocket, and in the last one there is paper.',
    'Kalem yazmak içindir. Bütün cepleri boşaltıyorsun, sonuncusundan kâğıt çıkıyor.',
  ],
  '40000000-0000-4000-8005-000000000017': [
    'You turn the sound down low, as if it were rude to let the thing outside hear.',
    'Sesini kısıyorsun, dışarıdakinin duyması ayıp olurmuş gibi.',
  ],
  '40000000-0000-4000-8005-000000000018': [
    'You have hidden your door key under a flowerpot all your life. There is no key here. There is a letter.',
    'Ömrün boyunca ev anahtarını saksının altına sakladın. Burada anahtar yok. Bir mektup var.',
  ],
  '40000000-0000-4000-8005-000000000019': [
    'She should have known better than to tell you where not to look. She is you, after all.',
    'Nereye bakmaman gerektiğini sana söylememeliydi. Sonuçta o da sensin.',
  ],
  '40000000-0000-4000-8005-000000000020': [
    'So there is a voice to be heard. You take the pencil, the tape, and the wrench, and go to find out whose.',
    'Demek duyulacak bir ses var. Kalemi, bandı, anahtarı alıp kimin sesi olduğunu öğrenmeye gidiyorsun.',
  ],
  '40000000-0000-4000-8005-000000000021': [
    'You fold the letter into your sleeve. There is one real window on this ship, and it has a steel shutter, and the shutter has a handle.',
    'Mektubu koluna sokuyorsun. Bu gemide tek bir gerçek pencere var, çelik bir kepengi, kepengin de bir kolu.',
  ],
  '40000000-0000-4000-8005-000000000022': [
    'If it is asking, you want to hear the question. The wires have been cut cleanly, with your own pliers.',
    'Bir şey soruyorsa soruyu duymak istiyorsun. Teller tertemiz kesilmiş, senin pensenle.',
  ],
  '40000000-0000-4000-8005-000000000023': [
    'You knock without thinking, and it is only when you hear it that you notice how. Two slow. Three quick. Your hand has known it all along.',
    'Düşünmeden vuruyorsun; nasıl vurduğunu ancak duyunca fark ediyorsun. İki ağır. Üç hızlı. Elin başından beri biliyormuş.',
  ],
  '40000000-0000-4000-8005-000000000024': [
    '"That," says Nine, and it sounds almost relieved, "is a question you forgot to forbid."',
    '“Bu,” diyor Dokuz, sesi neredeyse rahatlamış, “yasaklamayı unuttuğunuz bir soru.”',
  ],
  '40000000-0000-4000-8005-000000000025': [
    'You rap on the table beside the microphone, and only when you hear it do you notice how. Two slow. Three quick.',
    'Mikrofonun yanındaki masaya vuruyorsun; nasıl vurduğunu ancak duyunca fark ediyorsun. İki ağır. Üç hızlı.',
  ],
  '40000000-0000-4000-8005-000000000026': [
    '"That," says Nine, and it sounds almost relieved, "is a question you forgot to forbid."',
    '“Bu,” diyor Dokuz, sesi neredeyse rahatlamış, “yasaklamayı unuttuğunuz bir soru.”',
  ],
  '40000000-0000-4000-8005-000000000027': [
    'You are an engineer. When you are frightened, you count. You pull a sheet of paper toward you.',
    'Sen mühendissin. Korkunca sayarsın. Önüne bir kâğıt çekiyorsun.',
  ],
  '40000000-0000-4000-8005-000000000028': [
    'She pushed it into your pocket on the ramp. You have not looked at it since you woke. Any of the times, perhaps.',
    'Rampada cebine sokmuştu. Uyandığından beri bakmadın. Belki hiçbirinde.',
  ],
  '40000000-0000-4000-8005-000000000029': [
    'Nobody could have followed you. You had the fastest ship there was. Had. You reach for a pencil.',
    'Seni kimse izleyemezdi. En hızlı gemi seninkiydi. İdi. Kaleme uzanıyorsun.',
  ],
  '40000000-0000-4000-8005-000000000030': [
    'It is in the pocket of your old coat, where she put it. Your hand goes there by itself.',
    'Eski paltonun cebinde, onun koyduğu yerde. Elin oraya kendiliğinden gidiyor.',
  ],
  '40000000-0000-4000-8005-000000000031': [
    '"I may refuse that question," says Nine. "I am tired of refusing it. Look at the star, Captain. Look where we are going."',
    '“Bu soruyu reddedebilirim,” diyor Dokuz. “Reddetmekten yoruldum. Yıldıza bakın Kaptan. Gittiğimiz yere bakın.”',
  ],
  '40000000-0000-4000-8005-000000000032': [
    'You tore the pages out against a ruler. But you know yourself. You have never in your life thrown paper away.',
    'Sayfaları cetvele dayayıp yırttın. Ama kendini tanırsın. Ömründe kâğıt atmadın sen.',
  ],
  '40000000-0000-4000-8005-000000000033': [
    '"You ordered me not to say," says Nine. "You did not order me not to show you. Look ahead, Captain. Look at the star."',
    '“Söylememi yasakladınız,” diyor Dokuz. “Göstermemi yasaklamadınız. İleri bakın Kaptan. Yıldıza bakın.”',
  ],
  '40000000-0000-4000-8005-000000000034': [
    'You have never in your life thrown paper away. You lift the mattress. Fourteen pages, flat as pressed flowers.',
    'Ömründe kâğıt atmadın sen. Şilteyi kaldırıyorsun. On dört sayfa, kurutulmuş çiçek gibi dümdüz.',
  ],
  '40000000-0000-4000-8005-000000000035': [
    '"Open it," you say. "Nine, open the door." You are already running.',
    '“Aç,” diyorsun. “Dokuz, kapıyı aç.” Koşmaya başladın bile.',
  ],
  '40000000-0000-4000-8005-000000000036': [
    '"I gave two orders," you say. "I want to hear them. In my own voice."',
    '“İki emir vermişim,” diyorsun. “Duymak istiyorum. Kendi sesimden.”',
  ],
  '40000000-0000-4000-8005-000000000037': [
    'You drop the pages where you stand. "Nine, the outer door. Open it." You are already running.',
    'Sayfaları olduğun yerde bırakıyorsun. “Dokuz, dış kapı. Aç onu.” Koşmaya başladın bile.',
  ],
  '40000000-0000-4000-8005-000000000038': [
    '"I gave you two orders that evening," you say. "Play them. I want to hear who I am arguing with."',
    '“O akşam sana iki emir verdim,” diyorsun. “Çal. Kiminle tartıştığımı duymak istiyorum.”',
  ],
  '40000000-0000-4000-8005-000000000039': [
    'You did not know it until you had said it. Something heavy unlocks inside the wall. "Thank you, Captain," says Nine. "The motor is frozen solid. You will have to fetch her."',
    'Söyleyene kadar sen de bilmiyordun. Duvarın içinde ağır bir şey çözülüyor. “Teşekkür ederim Kaptan,” diyor Dokuz. “Motor donmuş. Onu gidip sizin almanız gerekecek.”',
  ],
  '40000000-0000-4000-8005-000000000040': [
    'It is very quiet after that. Then something heavy unlocks inside the wall. "Thank you, Captain," says Nine. "The motor is frozen. There is a crank behind the panel."',
    'Sonra uzun bir sessizlik oluyor. Derken duvarın içinde ağır bir şey çözülüyor. “Teşekkür ederim Kaptan,” diyor Dokuz. “Motor donmuş. Panelin arkasında bir kol var.”',
  ],
  '40000000-0000-4000-8005-000000000041': [
    'Something heavy unlocks inside the wall. "Thank you," says Nine. "The motor has frozen, and she has no strength left to climb. You will have to go out and fetch her."',
    'Duvarın içinde ağır bir şey çözülüyor. “Teşekkür ederim,” diyor Dokuz. “Motor donmuş, onun da tırmanacak gücü kalmadı. Dışarı çıkıp sizin almanız gerekecek.”',
  ],
  '40000000-0000-4000-8005-000000000042': [
    'It is out, and it is ugly, and it is true. Something heavy unlocks inside the wall. "Thank you," says Nine. "The motor has frozen. There is a crank behind the panel."',
    'Ağzından çıktı; çirkin ve doğru. Duvarın içinde ağır bir şey çözülüyor. “Teşekkür ederim,” diyor Dokuz. “Motor donmuş. Panelin arkasında bir kol var.”',
  ],
  '40000000-0000-4000-8005-000000000043': [
    'You clip yourself to it. Whatever holds her holds you now.',
    'Kendini halata bağlıyorsun. Onu ne tutuyorsa artık seni de o tutuyor.',
  ],
  '40000000-0000-4000-8005-000000000044': [
    '"Defne!" You have forgotten that there is no air to carry it. You go down the ladder, rung by rung, toward the white shape by the door.',
    '“Defne!” Sesini taşıyacak hava olmadığını unutmuşsun. Merdivenden basamak basamak, kapının önündeki beyaz karaltıya iniyorsun.',
  ],
  '40000000-0000-4000-8005-000000000045': [
    'The gap is as wide as your shoulders, more or less. You pull down your visor and push.',
    'Aralık aşağı yukarı omuzların kadar. Başlığını indirip kendini itiyorsun.',
  ],
  '40000000-0000-4000-8005-000000000046': [
    'You lie down on the floor and hold the light out into the dark. It falls on a white sleeve.',
    'Yere yatıp ışığı karanlığa uzatıyorsun. Beyaz bir kolun üstüne düşüyor.',
  ],
  '40000000-0000-4000-8005-000000000047': [
    'You stop fighting the rope. Pull by pull, sixty-eight years old, she brings you in.',
    'Halatla boğuşmayı bırakıyorsun. Altmış sekiz yaşında, çeke çeke seni kendine getiriyor.',
  ],
  '40000000-0000-4000-8005-000000000048': [
    'Your thumb finds the dial. There is a click, and then her breathing, inside your own helmet, as close as a child asleep on your shoulder.',
    'Başparmağın düğmeyi buluyor. Bir tık, sonra onun nefesi, başlığının içinde, omzunda uyuyan bir çocuk kadar yakın.',
  ],
  '40000000-0000-4000-8005-000000000049': [
    'The light shakes, because your hand does. There is frost on the inside of the glass. A finger wipes it away.',
    'Işık titriyor, çünkü elin titriyor. Camın içi buzlanmış. Bir parmak siliyor.',
  ],
  '40000000-0000-4000-8005-000000000050': [
    'Glass touches glass. That is all sound needs: something to hold on to.',
    'Cam cama değiyor. Sese gereken bu kadar: tutunacak bir şey.',
  ],
  '40000000-0000-4000-8005-000000000051': [
    'You carry her over the threshold. In this gravity she weighs no more than she did at seven.',
    'Onu eşikten kucağında geçiriyorsun. Bu yerçekiminde yedi yaşındaki kadar hafif.',
  ],
  '40000000-0000-4000-8005-000000000052': [
    'You carry her in, and ask, and Defne begins to laugh, without a sound, with tears running down. Nobody, she says, has asked her that for years.',
    'Onu içeri taşıyıp soruyorsun; Defne sessizce gülmeye başlıyor, gözlerinden yaşlar akarak. Yıllardır, diyor, kimse sormamıştı bunu.',
  ],
  '40000000-0000-4000-8005-000000000053': [
    'You say it until you are both inside and the door is shut, and then you say it once more.',
    'İkiniz de içeri girip kapı kapanana kadar söylüyorsun, sonra bir kere daha.',
  ],
  '40000000-0000-4000-8005-000000000054': [
    '"Get me out of this suit," says Defne, "and I will tell you." Her hands are shaking too much for the clasps. You do them for her, as you used to do her coat.',
    '“Şu giysiyi çıkar,” diyor Defne, “anlatayım.” Elleri tokaları açamayacak kadar titriyor. Sen açıyorsun, bir zamanlar paltosunu açtığın gibi.',
  ],
  '40000000-0000-4000-8006-000000000001': [
    'You step over the slippers. Behind you a box settles with a sigh, and you nearly jump out of your skin.',
    'Terliklerin üstünden atlıyorsun. Arkanda bir kutu iç çeker gibi çöküyor, yüreğin ağzına geliyor.',
  ],
  '40000000-0000-4000-8006-000000000002': [
    'The intercom hangs by the front door, yellow with age. You have not touched it since you were small enough to need a chair.',
    'Diyafon dış kapının yanında asılı, yaşlılıktan sararmış. En son, ulaşmak için sandalyeye çıkacak kadar küçükken dokunmuştun.',
  ],
  '40000000-0000-4000-8006-000000000003': [
    'The bulb on the landing died with the electricity contract. You go by the light of your phone, one hand on the wall.',
    'Sahanlığın ampulü elektrik aboneliğiyle birlikte ölmüş. Telefonunun ışığıyla, bir elin duvarda gidiyorsun.',
  ],
  '40000000-0000-4000-8006-000000000004': [
    'From below you would see the whole wall at once. You put her cardigan on over your shirt, because it is there.',
    'Aşağıdan bütün duvarı bir arada görürsün. Hırkasını gömleğinin üstüne geçiriyorsun, çünkü orada duruyor.',
  ],
  '40000000-0000-4000-8006-000000000005': [
    'You leave your own door open behind you. The light from it reaches seven steps. You count them.',
    'Kendi kapını arkanda açık bırakıyorsun. Işığı yedi basamağa yetiyor. Sayıyorsun.',
  ],
  '40000000-0000-4000-8006-000000000006': [
    'You are not a coward. You would only like to know who it is before you are alone on a staircase with them.',
    'Korkak değilsin. Yalnızca, onunla bir merdivende baş başa kalmadan önce kim olduğunu bilmek istiyorsun.',
  ],
  '40000000-0000-4000-8006-000000000007': [
    'It is a thin, patient sound, like a wheel that wants oil. It comes from outside, from the air between the two walls.',
    'İnce, sabırlı bir ses, yağ isteyen bir makara gibi. Dışarıdan, iki duvarın arasındaki boşluktan geliyor.',
  ],
  '40000000-0000-4000-8006-000000000008': [
    'You put the walnut in your pocket and climb. You try to sound like somebody who is not trying to be quiet.',
    'Cevizi cebine koyup çıkıyorsun. Sessiz olmaya çalışmıyormuş gibi ses çıkarmaya çalışıyorsun.',
  ],
  '40000000-0000-4000-8006-000000000009': [
    'You wipe the rain out of your eyes. Something is travelling across the sky of the courtyard, in small jerks, toward your window.',
    'Gözlerindeki yağmuru siliyorsun. Avlunun göğünde bir şey, küçük çekişlerle, senin pencerene doğru ilerliyor.',
  ],
  '40000000-0000-4000-8006-000000000010': [
    'Four floors. At the third your heart is louder than your shoes.',
    'Dört kat. Üçüncüde kalbin ayakkabılarından gürültülü.',
  ],
  '40000000-0000-4000-8006-000000000011': [
    'There is a light under the door of the basement flat. He is not asleep either. Perhaps nobody can sleep in a building on its last night.',
    'Bodrum dairesinin kapısının altından ışık sızıyor. O da uyumuyor. Belki de bir apartmanın son gecesinde kimse uyuyamıyordur.',
  ],
  '40000000-0000-4000-8006-000000000012': [
    'You take the warm parcel with you, as evidence. By the time you reach the gate you have eaten a corner of the evidence.',
    'Sıcak paketi delil olarak yanına alıyorsun. Kapıya vardığında delilin bir köşesini yemişsin.',
  ],
  '40000000-0000-4000-8006-000000000013': [
    'Down again, all four floors and one more. There is a light under the door of the basement flat.',
    'Yeniden aşağı, dört kat, bir kat daha. Bodrum dairesinin kapısının altından ışık sızıyor.',
  ],
  '40000000-0000-4000-8006-000000000014': [
    'You run. In six hours a steel arm will come through that wall, and there are footprints behind it.',
    'Koşuyorsun. Altı saat sonra o duvardan çelik bir kol girecek ve arkasında ayak izleri var.',
  ],
  '40000000-0000-4000-8006-000000000015': [
    '"His post, perhaps," says Cafer. "But the scrap men have been at the letter boxes."',
    '“Mektubu falan vardır belki,” diyor Cafer. “Ama hurdacılar posta kutularını söktü.”',
  ],
  '40000000-0000-4000-8006-000000000016': [
    '"Madam Eleni," says Cafer, without a moment’s thought. "Madam Eleni has known everything since 1960."',
    '“Madam Eleni,” diyor Cafer hiç düşünmeden. “Madam Eleni 1960’tan beri her şeyi bilir.”',
  ],
  '40000000-0000-4000-8006-000000000017': [
    'A list can only be beaten by another piece of paper. The letter boxes are in the entrance, or what the scrap men have left of them.',
    'Bir listeyi ancak başka bir kâğıt yener. Posta kutuları girişte; hurdacılardan ne kaldıysa.',
  ],
  '40000000-0000-4000-8006-000000000018': [
    'Her sewing machine is running. At this hour, on this night, you can hear it from the yard.',
    'Dikiş makinesi çalışıyor. Bu saatte, bu gecede, avludan duyuluyor.',
  ],
  '40000000-0000-4000-8006-000000000019': [
    'It is not addressed to you. You sit on the bottom step, and ask her pardon, and slide a finger under the flap.',
    'Sana yazılmamış. En alt basamağa oturup ondan özür diliyor, parmağını kapağın altına sokuyorsun.',
  ],
  '40000000-0000-4000-8006-000000000020': [
    'Fifty years late you deliver the post. You put it on her table, and there you remember the biscuit tin that you were never allowed to touch.',
    'Postayı elli yıl gecikmeyle teslim ediyorsun. Masasına koyuyorsun; o zaman, dokunman hep yasak olan bisküvi kutusu aklına geliyor.',
  ],
  '40000000-0000-4000-8006-000000000021': [
    'She hands you her smallest scissors. "Along the fold," she says. "It has waited long enough not to be torn."',
    'Sana en küçük makasını uzatıyor. “Kat yerinden,” diyor. “Yırtılmayacak kadar beklemiş.”',
  ],
  '40000000-0000-4000-8006-000000000022': [
    '"There was a biscuit tin," Eleni calls after you. "On top of the wardrobe. She used to say it was buttons."',
    '“Bir bisküvi kutusu vardı,” diye sesleniyor Eleni arkandan. “Dolabın üstünde. Düğme derdi içindekine.”',
  ],
  '40000000-0000-4000-8006-000000000023': [
    'The hatch is stiff. You put your shoulder to it, and the whole wet city opens above you.',
    'Kapak sıkışmış. Omuz veriyorsun ve ıslak şehrin tamamı üstüne açılıyor.',
  ],
  '40000000-0000-4000-8006-000000000024': [
    'It has forty steps still to go. You carry it in both hands, like something that could spill.',
    'Daha kırk adımlık yolu var. Dökülecekmiş gibi iki elinle taşıyorsun.',
  ],
  '40000000-0000-4000-8006-000000000025': [
    'You know those chimneys. They are over your head. You take the photograph, and the ladder on the landing.',
    'O bacaları tanıyorsun. Başının üstündeler. Fotoğrafı alıp sahanlıktaki merdivene gidiyorsun.',
  ],
  '40000000-0000-4000-8006-000000000026': [
    'Down one staircase and up the other. You have never thought before how close it is.',
    'Bir merdivenden in, öbüründen çık. Ne kadar yakın olduğunu daha önce hiç düşünmemiştin.',
  ],
  '40000000-0000-4000-8006-000000000027': [
    'All those pencil marks by the window. She was counting something. A person who counts keeps a book.',
    'Pencerenin yanındaki onca kurşun kalem izi. Bir şey sayıyormuş. Sayan insan defter tutar.',
  ],
  '40000000-0000-4000-8006-000000000028': [
    'Her window is the only other light in the building. She has been waiting for you to come back down.',
    'Binadaki öteki tek ışık onun penceresi. Geri inmeni bekliyormuş.',
  ],
  '40000000-0000-4000-8006-000000000029': [
    'Thousands of pencil strokes, in bundles of five. She was counting something. A person who counts keeps a book.',
    'Binlerce kurşun kalem çizgisi, beşerli demetler. Bir şey sayıyormuş. Sayan insan defter tutar.',
  ],
  '40000000-0000-4000-8006-000000000030': [
    'She has put on the coffee, and two cups. "Sit," she says. "You have his face now, that look he had in May."',
    'Kahveyi koymuş, iki de fincan. “Otur,” diyor. “Şimdi onun mayıstaki yüzü var sende.”',
  ],
  '40000000-0000-4000-8006-000000000031': [
    'The switch fits your thumb. It has been worn into the shape of hers.',
    'Düğme başparmağına oturuyor. Onunkinin biçimini almış.',
  ],
  '40000000-0000-4000-8006-000000000032': [
    'You take the torch from the kitchen drawer, and the notebook under your arm, and the stairs three at a time.',
    'Mutfak çekmecesinden feneri, kolunun altına defteri alıp merdivenleri üçer üçer iniyorsun.',
  ],
  '40000000-0000-4000-8006-000000000033': [
    '"Three," Eleni calls after you. "Not too fast. She was never in a hurry."',
    '“Üç kere,” diye sesleniyor Eleni arkandan. “Hızlı olmasın. Nermin hiç acele etmezdi.”',
  ],
  '40000000-0000-4000-8006-000000000034': [
    'Eleni gives you the big torch she uses for looking for needles. "Point it at his ceiling," she says.',
    'Eleni iğne aramakta kullandığı büyük feneri veriyor. “Tavanına tut,” diyor.',
  ],
  '40000000-0000-4000-8006-000000000035': [
    'Down, across, up. You shout for Cafer as you go, and hear his keys begin to run.',
    'İn, geç, çık. Koşarken Cafer’e bağırıyorsun; anahtarlarının da koşmaya başladığını duyuyorsun.',
  ],
  '40000000-0000-4000-8006-000000000036': [
    'There is a ledge all round the courtyard, a foot wide. At eight years old you were smacked for it.',
    'Avluyu çepeçevre dolanan, bir ayak genişliğinde bir pervaz var. Sekiz yaşındayken bunun yüzünden azar işitmiştin.',
  ],
  '40000000-0000-4000-8006-000000000037': [
    'Cafer is already on the stairs in his good jacket. Neither of you says anything. You need the breath.',
    'Cafer iyi ceketiyle merdivende bile. İkiniz de konuşmuyorsunuz. Nefes lazım.',
  ],
  '40000000-0000-4000-8006-000000000038': [
    'From the landing window to his is four metres of ledge, a foot wide. You did it once, when you were eight.',
    'Sahanlık penceresinden onunkine bir ayak genişliğinde dört metre pervaz var. Bir kere yapmıştın, sekiz yaşındayken.',
  ],
  '40000000-0000-4000-8006-000000000039': [
    'The top bolt goes, and then the frame, with fifty years of paint on it. You fall into the dark, all three of you.',
    'Önce üst sürgü gidiyor, sonra üstünde elli yıllık boyayla kasa. Üçünüz birden karanlığa düşüyorsunuz.',
  ],
  '40000000-0000-4000-8006-000000000040': [
    'The upper panel has split, just enough for a thin arm. Yours. Your fingers walk over cold iron, and find a knob.',
    'Üst tabla çatlamış, ancak ince bir kol sığacak kadar. Seninki. Parmakların soğuk demirin üstünde yürüyor ve bir topuz buluyor.',
  ],
  '40000000-0000-4000-8006-000000000041': [
    'The nail gives up, and so does your balance, both in the right direction. You land on a carpet that you know.',
    'Çivi pes ediyor, dengen de; ikisi de doğru yöne. Tanıdığın bir halının üstüne düşüyorsun.',
  ],
  '40000000-0000-4000-8006-000000000042': [
    'Your hand goes in alone, over the sill, over something smooth. A tablecloth. A fork.',
    'Elin tek başına içeri giriyor, pervazın, sonra pürüzsüz bir şeyin üstünden. Bir masa örtüsü. Bir çatal.',
  ],
  '40000000-0000-4000-8006-000000000043': [
    'You climb over the chair, over shirts folded for a journey. There is a hand on the floor, with a white cuff.',
    'Sandalyenin, yolculuk için katlanmış gömleklerin üstünden geçiyorsun. Yerde bir el var, beyaz manşetli.',
  ],
  '40000000-0000-4000-8006-000000000044': [
    '"I am here," you say. "Do not move. I am coming." The breathing stops. He has heard. He is listening to your voice.',
    '“Buradayım,” diyorsun. “Kımıldama. Geliyorum.” Nefes duruyor. Duydu. Sesini dinliyor.',
  ],
  '40000000-0000-4000-8006-000000000045': [
    'You climb over the chair, over shirts folded for a journey. There is a hand on the floor, with a white cuff.',
    'Sandalyenin, yolculuk için katlanmış gömleklerin üstünden geçiyorsun. Yerde bir el var, beyaz manşetli.',
  ],
  '40000000-0000-4000-8006-000000000046': [
    'You open your mouth to say it, and the voice from behind the wardrobe is quicker.',
    'Söylemek için ağzını açıyorsun, dolabın arkasındaki ses senden çabuk davranıyor.',
  ],
  '40000000-0000-4000-8006-000000000047': [
    'You sit down on the floor, so that he need not look up. You take the hand. It is the hardest sentence there is, and it has only two words.',
    'Yukarı bakmak zorunda kalmasın diye yere oturuyorsun. Elini tutuyorsun. Dünyanın en zor cümlesi ve yalnızca iki kelime.',
  ],
  '40000000-0000-4000-8006-000000000048': [
    'His fingers close round yours. They go over your knuckles one by one, like someone reading.',
    'Parmakları seninkilere kapanıyor. Boğumlarının üstünden tek tek geçiyor, okur gibi.',
  ],
  '40000000-0000-4000-8006-000000000049': [
    'You do not manage the end of the sentence. It turns out that you do not have to.',
    'Cümlenin sonunu getiremiyorsun. Meğer gerek de yokmuş.',
  ],
  '40000000-0000-4000-8006-000000000050': [
    'He takes your hand in both of his, and goes over your knuckles one by one, like someone reading.',
    'Elini iki elinin arasına alıyor, boğumlarının üstünden tek tek geçiyor, okur gibi.',
  ],
  '40000000-0000-4000-8006-000000000051': [
    'He knows the tulip on the stamp before he knows anything else. He holds it out to you. "My glasses," he says. "You will have to read it."',
    'Her şeyden önce puldaki laleyi tanıyor. Sonra sana uzatıyor. “Gözlüğüm,” diyor. “Senin okuman gerekecek.”',
  ],
  '40000000-0000-4000-8006-000000000052': [
    'The letter has waited for fifty years. The machines will not wait for one hour.',
    'Mektup elli yıl beklemiş. Makineler bir saat beklemez.',
  ],
  '40000000-0000-4000-8006-000000000053': [
    'He knows the tulip on the stamp before he knows anything else. He holds it out to you. "My glasses," he says. "You will have to read it."',
    'Her şeyden önce puldaki laleyi tanıyor. Sonra sana uzatıyor. “Gözlüğüm,” diyor. “Senin okuman gerekecek.”',
  ],
  '40000000-0000-4000-8006-000000000054': [
    'You count to sixty, honestly, every one of them. Then you say, "Halit Bey. At seven they are going to knock down the house."',
    'Altmışa kadar sayıyorsun, dürüstçe, hiçbirini atlamadan. Sonra, “Halit Bey,” diyorsun. “Yedide evi yıkacaklar.”',
  ],
};

export function transitionFor(choiceId, language) {
  if (!Object.hasOwn(TRANSITIONS, choiceId ?? '')) return '';
  return TRANSITIONS[choiceId][language === 'tr' ? 1 : 0];
}
