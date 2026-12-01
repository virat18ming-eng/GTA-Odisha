import type { DialogueSubtitle, DocumentaryLang } from './types';

export interface OpeningStoryBeat {
  title: string;
  line: string;
  durationSec: number;
  camPos: [number, number, number];
  lookAt: [number, number, number];
}

export interface DocumentaryLineEntry {
  text: string;
  /** Optional phonetic reading used when browser lacks native Odia (or-IN) TTS voice */
  spokenFallback?: string;
}

export const DOCUMENTARY_LANG_LABELS: Record<DocumentaryLang, { code: string; native: string; label: string }> = {
  en: { code: 'EN', native: 'English', label: 'English Documentary' },
  hi: { code: 'हिं', native: 'हिन्दी', label: 'Hindi Documentary' },
  or: { code: 'ଓଡ଼ିଆ', native: 'ଓଡ଼ିଆ', label: 'Odia Documentary' },
};

/**
 * Pure helper: strips any speaker name prefixes ("Narrator:", "RJ Lipi (104.8 FM):", "Street Voice:", etc.)
 * and outer quotation marks so commentary always flows strictly as pure documentary narration.
 */
export function sanitizeDocumentarySpeech(raw: string): string {
  const trimmed = raw.trim();
  // Remove leading "Speaker Name:" or "Speaker (Tag):" prefix if present
  const withoutSpeaker = trimmed.replace(/^[A-Za-z0-9\u0900-\u097F\u0B00-\u0B7F .()\-/]{2,42}:\s*/, '');
  return withoutSpeaker.replace(/^[""'']+|[""'']+$/g, '').replace(/\s+/g, ' ').trim();
}

/**
 * Tri-lingual Opening Story Documentary Beats (English / Hindi / Odia) — strictly zero speaker names.
 */
export const OPENING_STORY_BEATS_I18N: Record<DocumentaryLang, OpeningStoryBeat[]> = {
  en: [
    {
      title: 'ODISHA · LAND OF TEMPLES & THUNDER',
      line: 'From the ancient sandstone spires of Lingaraj in Bhubaneswar to the golden shores of Puri and Konark, Odisha moves to an unforgettable rhythm.',
      durationSec: 5.0,
      camPos: [16, 22, 26],
      lookAt: [-24, 12, -22],
    },
    {
      title: 'HIGHWAYS OF THE EASTERN COAST',
      line: 'Beyond the bustling spice lanes of Cuttack and the glowing steel mills of Rourkela, quiet power struggles stir along the grand coastal highways.',
      durationSec: 5.0,
      camPos: [30, 18, -76],
      lookAt: [6, 8, -122],
    },
    {
      title: 'A NEW CHAPTER IN BHUBANESWAR',
      line: 'From the twelve mountain bends of Kapilash to the peaceful courtyard of Home of B18XSU, every road ahead awaits its legend.',
      durationSec: 5.0,
      camPos: [84, 20, 82],
      lookAt: [108, 16, 104],
    },
  ],
  hi: [
    {
      title: 'ओडिशा · मंदिरों और समंदर की धरती',
      line: 'भुवनेश्वर के प्राचीन लिंगराज शिखरों से लेकर पुरी और कोणार्क के सुनहरे तटों तक, ओडिशा अपनी अनोखी धड़कन के साथ जीवंत है।',
      durationSec: 5.2,
      camPos: [16, 22, 26],
      lookAt: [-24, 12, -22],
    },
    {
      title: 'पूर्वी तट के राजमार्ग',
      line: 'कटक के व्यस्त बाजारों और राउरकेला की स्टील नगरी के बीच, तटीय राजमार्गों पर एक नई कहानी आकार ले रही है।',
      durationSec: 5.2,
      camPos: [30, 18, -76],
      lookAt: [6, 8, -122],
    },
    {
      title: 'भुवनेश्वर में एक नया अध्याय',
      line: 'कपिलाश की बारह पहाड़ी घुमावों से लेकर होम ऑफ बी अठारह एक्स एस यू के शांत आंगन तक, हर रास्ता एक नए सफर का इंतजार कर रहा है।',
      durationSec: 5.2,
      camPos: [84, 20, 82],
      lookAt: [108, 16, 104],
    },
  ],
  or: [
    {
      title: 'ଓଡ଼ିଶା · ମନ୍ଦିର ଓ ସମୁଦ୍ରର ଭୂମି',
      line: 'ଭୁବନେଶ୍ୱରର ପ୍ରାଚୀନ ଲିଙ୍ଗରାଜ ମନ୍ଦିରଠାରୁ ପୁରୀ ଓ କୋଣାର୍କର ସୁନେଲି ବେଳାଭୂମି ପର୍ଯ୍ୟନ୍ତ, ଓଡ଼ିଶା ନିଜର ଅନନ୍ୟ ସ୍ପନ୍ଦନରେ ଜୀବନ୍ତ।',
      durationSec: 5.2,
      camPos: [16, 22, 26],
      lookAt: [-24, 12, -22],
    },
    {
      title: 'ପୂର୍ବ ଉପକୂଳର ରାଜପଥ',
      line: 'କଟକର ଚଳଚଞ୍ଚଳ ବଜାର ଓ ରାଉରକେଲାର ଇସ୍ପାତ ନଗରୀ ମଧ୍ୟରେ, ରାଜପଥରେ ଏକ ନୂତନ କାହାଣୀ ଆରମ୍ଭ ହେଉଛି।',
      durationSec: 5.2,
      camPos: [30, 18, -76],
      lookAt: [6, 8, -122],
    },
    {
      title: 'ଭୁବନେଶ୍ୱରରେ ନୂଆ ଅଧ୍ୟାୟ',
      line: 'କପିଳାଶର ବାରବାଙ୍କ ପାହାଡ଼ରୁ ହୋମ୍ ଅଫ୍ ବି୧୮ଏକ୍ସଏସୟୁ ପର୍ଯ୍ୟନ୍ତ, ପ୍ରତ୍ୟେକ ରାସ୍ତା ଆଜି ନୂତନ ଯାତ୍ରା ପାଇଁ ପ୍ରସ୍ତୁତ।',
      durationSec: 5.2,
      camPos: [84, 20, 82],
      lookAt: [108, 16, 104],
    },
  ],
};

// Keep legacy default export aligned with English beats for any existing imports
export const OPENING_STORY_BEATS: OpeningStoryBeat[] = OPENING_STORY_BEATS_I18N.en;

export const DISTRICT_DOCUMENTARY: Record<DocumentaryLang, Record<string, DocumentaryLineEntry[]>> = {
  en: {
    Bhubaneswar: [
      { text: 'Bhubaneswar unfolds ahead — the Temple City where eleventh-century sandstone spires stand alongside wide tree-lined avenues.' },
      { text: 'Along Janpath, children walk past morning tea stalls while city buses and autos weave gracefully through the heart of Odisha.' },
    ],
    Cuttack: [
      { text: 'Crossing the wide waters of the Mahanadi brings Cuttack into view — the thousand-year-old Silver City renowned for filigree craft and street cuisine.' },
      { text: 'Around Barabati, evening breezes carry the warmth of busy bazaars and timeless riverfront life.' },
    ],
    Puri: [
      { text: 'The grand boulevard of Bada Danda stretches toward the sacred spires of Puri, kissed by salt air rolling off the Bay of Bengal.' },
      { text: 'Along Golden Beach, gentle waves meet fishing boats returning beneath the warm coastal horizon.' },
    ],
    Konark: [
      { text: 'On the eastern shoreline rises the monumental stone chariot of Konark, carved centuries ago to trace the daily arc of the sun.' },
      { text: 'Marine Drive curves past whispering casuarina groves where the open sea meets golden sand.' },
    ],
    Dhenkanal: [
      { text: 'Emerald sal forests embrace the winding hill roads of Dhenkanal, leading up toward the legendary twelve circular bends of Kapilash.' },
      { text: 'Cool mountain air drifts across terraced orchards and quiet village courtyards along the forest foothills.' },
    ],
    Sambalpur: [
      { text: 'Westward lies Sambalpur, guarded by the vast waters of Hirakud Dam and celebrated for intricate handloom silk and rhythmic folk melodies.' },
      { text: 'Across the Mahanadi valley, sunlight shimmers over expansive reservoirs and fertile fields.' },
    ],
    Rourkela: [
      { text: 'Towering industrial silhouettes mark Rourkela, the Steel City of northern Odisha where modern expressways cut cleanly through wooded hills.' },
      { text: 'Evening lights shimmer along Biju Expressway as shifts change across the steelworks.' },
    ],
  },
  hi: {
    Bhubaneswar: [
      { text: 'सामने भुवनेश्वर फैला है — मंदिरों का शहर, जहाँ प्राचीन बलुआ पत्थर के शिखर चौड़े हरित मार्गों से मिलते हैं।' },
      { text: 'जनपथ के किनारे बच्चे, युवा और बुजुर्ग सभी सुबह की ताजगी में शहर की रफ्तार के साथ आगे बढ़ रहे हैं।' },
    ],
    Cuttack: [
      { text: 'महानदी के विशाल पुल के पार कटक बसा है — चांदी की कारीगरी और दहीबड़ा आलूदम के लिए प्रसिद्ध ऐतिहासिक नगर।' },
      { text: 'बाराबती के आसपास शाम की हवा में बाजारों की रौनक और नदी किनारे की शांति घुल जाती है।' },
    ],
    Puri: [
      { text: 'बड़ा दांड का भव्य मार्ग पुरी के पावन मंदिरों की ओर बढ़ता है, जहाँ बंगाल की खाड़ी की शीतल हवा बहती है।' },
      { text: 'सुनहरे समुद्री तट पर लहरें धीमे संगीत की तरह किनारे से मिलती हैं।' },
    ],
    Konark: [
      { text: 'पूर्वी तट पर कोणार्क का भव्य सूर्य मंदिर खड़ा है, जिसके पत्थर के पहिए सदियों से समय की गति दर्शाते हैं।' },
      { text: 'मरीन ड्राइव के किनारे पेड़ों की छाया और नीला समंदर मन को शांत कर देता है।' },
    ],
    Dhenkanal: [
      { text: 'ढेंकानाल के हरे साल जंगलों के बीच से कपिलाश पर्वत की बारह घुमावदार चढ़ाई ऊपर शिखर मंदिर तक जाती है।' },
      { text: 'पहाड़ी वादियों की ठंडी हवा और शांत गाँव इस इलाके को बेहद खास बनाते हैं।' },
    ],
    Sambalpur: [
      { text: 'पश्चिम में संबलपुर और विशाल हीराकुंड बांध फैला है, जो अपनी कला, संगीत और संबलपुरी हथकरघा के लिए जाना जाता है।' },
      { text: 'महानदी घाटी के ऊपर ढलती धूप जलाशय के पानी को सुनहरा बना देती है।' },
    ],
    Rourkela: [
      { text: 'उत्तरी ओडिशा की इस्पात नगरी राउरकेला अपनी विशाल भट्ठियों और आधुनिक राजमार्गों के साथ अलग पहचान रखती है।' },
      { text: 'बीजू एक्सप्रेसवे पर शाम की रोशनी पहाड़ियों के बीच चमक उठती है।' },
    ],
  },
  or: {
    Bhubaneswar: [
      {
        text: 'ସାମ୍ନାରେ ଭୁବନେଶ୍ୱର — ମନ୍ଦିର ମାଳିନୀ ସହର, ଯେଉଁଠି ପ୍ରାଚୀନ ସ୍ଥାପତ୍ୟ ଓ ସବୁଜ ରାଜପଥ ଏକାଠି ମିଶିଛି।',
        spokenFallback: 'Samnare Bhubaneswar, mandira malini sahara, jeunthi prachina sthapatya o sabuja rajapatha ekathi misichi.',
      },
      {
        text: 'ଜନପଥର ଦୁଇ ପାର୍ଶ୍ୱରେ ପିଲାଠାରୁ ବୟସ୍କ ପର୍ଯ୍ୟନ୍ତ ସମସ୍ତେ ସହରର ଜୀବନ୍ତ ପରିବେଶରେ ବ୍ୟସ୍ତ ଅଛନ୍ତି।',
        spokenFallback: 'Janpathra dui parshware pilatharu bayaska parjyanta samaste saharara jibanta paribeshare byasta achhanti.',
      },
    ],
    Cuttack: [
      {
        text: 'ମହାନଦୀ ପାରି ହେଲେ ଐତିହାସିକ କଟକ ସହର — ତାରକସି କଳା ଓ ପ୍ରସିଦ୍ଧ ଦହିବରା ଆଳୁଦମର ଭୂମି।',
        spokenFallback: 'Mahanadi pari hele aitihasika Cuttack sahara, tarakasi kala o prasiddha dahibara aloodumra bhumi.',
      },
      {
        text: 'ବାରବାଟୀ ଅଞ୍ଚଳରେ ସନ୍ଧ୍ୟା ପବନ ସହିତ ବଜାରର ଚଳଚଞ୍ଚଳ ଦୃଶ୍ୟ ଅତ୍ୟନ୍ତ ମନୋରମ।',
        spokenFallback: 'Barabati anchalare sandhya pabana sahita bajarara chalachanchala drushya atyanta manorama.',
      },
    ],
    Puri: [
      {
        text: 'ବଡ଼ଦାଣ୍ଡର ବିସ୍ତୃତ ପଥ ଶ୍ରୀକ୍ଷେତ୍ର ପୁରୀ ଆଡ଼କୁ ବଢ଼ିଛି, ଯେଉଁଠି ବଙ୍ଗୋପସାଗରର ଶୀତଳ ପବନ ବହୁଛି।',
        spokenFallback: 'Bada Dandara bistruta patha Shrikhetra Puri adaku badhichi, jeunthi Bangopasagarara shitala pabana bahuchi.',
      },
      {
        text: 'ସୁନେଲି ବେଳାଭୂମିରେ ସମୁଦ୍ରର ଢେଉ ଶାନ୍ତ ସଙ୍ଗୀତ ପରି କୂଳକୁ ଛୁଉଁଛି।',
        spokenFallback: 'Suneli belabhumire samudrara dheu shanta sangita pari kulaku chuunchi.',
      },
    ],
    Konark: [
      {
        text: 'ପୂର୍ବ ଉପକୂଳରେ ବିଶ୍ୱ ପ୍ରସିଦ୍ଧ କୋଣାର୍କ ସୂର୍ଯ୍ୟ ମନ୍ଦିର — ପଥରର ବିଶାଳ ରଥଚକ୍ର ଆଜି ବି ବିସ୍ମୟ ସୃଷ୍ଟି କରେ।',
        spokenFallback: 'Purba upakulare bishwa prasiddha Konark Surya Mandira, patharara bishala rathachakra aji bi bismaya srushti kare.',
      },
      {
        text: 'ମାରିନ ଡ୍ରାଇଭ୍ ରାସ୍ତାରେ ଝାଉଁ ବଣ ଓ ନୀଳ ସମୁଦ୍ରର ସୌନ୍ଦର୍ଯ୍ୟ ଅତୁଳନୀୟ।',
        spokenFallback: 'Marine Drive rastare jhaun bana o nila samudrara saundarya atulaniya.',
      },
    ],
    Dhenkanal: [
      {
        text: 'ଢେଙ୍କାନାଳର ସବୁଜ ଶାଳ ଜଙ୍ଗଲ ମଧ୍ୟରେ କପିଳାଶ ପାହାଡ଼ର ବାରବାଙ୍କ ରାସ୍ତା ଶିଖର ମନ୍ଦିରକୁ ଯାଇଛି।',
        spokenFallback: 'Dhenkanalra sabuja shala jangala madhyare Kapilash pahadara barabanka rasta shikhara mandiraku jaichi.',
      },
      {
        text: 'ପାହାଡ଼ିଆ ଶୀତଳ ପବନ ଓ ଶାନ୍ତ ଗ୍ରାମୀଣ ଜୀବନ ଏହି ଅଞ୍ଚଳକୁ ସ୍ୱତନ୍ତ୍ର କରିଛି।',
        spokenFallback: 'Pahadia shitala pabana o shanta gramina jibana ehi anchalaku swatantra karichi.',
      },
    ],
    Sambalpur: [
      {
        text: 'ପଶ୍ଚିମ ଓଡ଼ିଶାର ସମ୍ବଲପୁର — ବିଶାଳ ହୀରାକୁଦ ବନ୍ଧ ଓ ସମ୍ବଲପୁରୀ ହସ୍ତତନ୍ତର ଗୌରବମୟ ଭୂମି।',
        spokenFallback: 'Paschima Odishara Sambalpur, bishala Hirakud bandha o Sambalpuri hastatantara gaurabamaya bhumi.',
      },
      {
        text: 'ମହାନଦୀ ଉପତ୍ୟକାରେ ସୂର୍ଯ୍ୟାସ୍ତର କିରଣ ଜଳଭଣ୍ଡାରକୁ ସୁନେଲି ରଙ୍ଗରେ ସଜାଇ ଦିଏ।',
        spokenFallback: 'Mahanadi upatyakare surjyastara kirana jalabhandaraku suneli rangare sajai die.',
      },
    ],
    Rourkela: [
      {
        text: 'ଉତ୍ତର ଓଡ଼ିଶାର ଇସ୍ପାତ ନଗରୀ ରାଉରକେଲା — ଆଧୁନିକ ଶିଳ୍ପ ଓ ସବୁଜ ପାହାଡ଼ର ଅପୂର୍ବ ସଙ୍ଗମ।',
        spokenFallback: 'Uttara Odishara ispat nagari Rourkela, adhunika shilpa o sabuja pahadara apurba sangama.',
      },
      {
        text: 'ବିଜୁ ଏକ୍ସପ୍ରେସୱେରେ ସନ୍ଧ୍ୟା ଆଲୋକ ସହରକୁ ଆହୁରି ଆକର୍ଷଣୀୟ କରିଥାଏ।',
        spokenFallback: 'Biju Expresswayre sandhya aloka saharaku ahuri akarshaniya karithae.',
      },
    ],
  },
};

export const AMBIENT_DOCUMENTARY: Record<DocumentaryLang, DocumentaryLineEntry[]> = {
  en: [
    { text: 'Across the boulevards of Bhubaneswar, generations share the shade — schoolchildren hurrying past elders resting near ancient stone walls.' },
    { text: 'The aroma of freshly brewed ginger tea and warm street snacks drifts softly over the afternoon traffic.' },
    { text: 'Every neighborhood holds its own quiet story, from handloom weavers to coastal fishermen preparing for dusk.' },
    { text: 'Near the Barabati pitch, cheers rise as local youths practice crisp drives under the golden Odisha sky.' },
    { text: 'Along Kalpana Ring Road, modern villas and green courtyards frame the calm residential quarter around Home of B18XSU.' },
    { text: 'High above the plains, the twelve circular bends of Kapilash wind smoothly toward the silent hill shrine.' },
  ],
  hi: [
    { text: 'भुवनेश्वर की सड़कों पर हर पीढ़ी एक साथ दिखाई देती है — स्कूल जाते बच्चे, कॉलेज के युवा और शांत टहलते बुजुर्ग।' },
    { text: 'अदरक वाली गर्म चाय और ताजे व्यंजनों की खुशबू दोपहर की हवा में धीरे-धीरे घुल रही है।' },
    { text: 'हर मोहल्ले की अपनी शांत कहानी है, हथकरघा बुनकरों से लेकर समंदर किनारे के मछुआरों तक।' },
    { text: 'बाराबती मैदान के पास क्रिकेट खेलते युवाओं का उत्साह पूरे माहौल में ऊर्जा भर देता है।' },
    { text: 'कल्पना रिंग रोड के पास होम ऑफ बी अठारह एक्स एस यू का आधुनिक बंगला हर किसी का ध्यान खींचता है।' },
    { text: 'ऊँची पहाड़ियों पर कपिलाश के बारह घुमावदार मोड़ सीधे शांत शिखर मंदिर तक ले जाते हैं।' },
  ],
  or: [
    {
      text: 'ଭୁବନେଶ୍ୱରର ରାସ୍ତାରେ ପ୍ରତ୍ୟେକ ବୟସର ଲୋକ ଦେଖାଯାନ୍ତି — ସ୍କୁଲ ଯାଉଥିବା ପିଲା, ଯୁବକ ଓ ଶାନ୍ତ ଭାବରେ ଚାଲୁଥିବା ବୟସ୍କ।',
      spokenFallback: 'Bhubaneswarara rastare pratyeka bayasara loka dekhajanti, school jauthiba pila, jubaka o shanta bhabare chaluthiba bayaska.',
    },
    {
      text: 'ଅଦା ଚା ଓ ତାଜା ଖାଦ୍ୟର ସୁଗନ୍ଧ ଅପରାହ୍ଣ ପବନରେ ଧୀରେ ଧୀରେ ଭାସି ଆସୁଛି।',
      spokenFallback: 'Ada cha o taja khadyara sugandha aparahna pabanare dhire dhire bhasi asuchi.',
    },
    {
      text: 'ପ୍ରତ୍ୟେକ ଅଞ୍ଚଳର ନିଜସ୍ୱ କାହାଣୀ ଅଛି — ହସ୍ତତନ୍ତ ବୁଣାକାରଙ୍କଠାରୁ ଚିଲିକାର ମତ୍ସ୍ୟଜୀବୀଙ୍କ ପର୍ଯ୍ୟନ୍ତ।',
      spokenFallback: 'Pratyeka anchalara nijaswa kahani achhi, hastatanta bunakarankatharu Chilikara matsyajibinka parjyanta.',
    },
    {
      text: 'କଳ୍ପନା ରିଙ୍ଗ ରୋଡ୍ ପାଖରେ ହୋମ୍ ଅଫ୍ ବି୧୮ଏକ୍ସଏସୟୁ ର ସୁନ୍ଦର ଆବାସ ସହରର ଶୋଭା ବଢ଼ାଉଛି।',
      spokenFallback: 'Kalpana Ring Road pakhare Home of B 18 X S U ra sundara abasa saharara shobha badhauchi.',
    },
    {
      text: 'କପିଳାଶର ବାରବାଙ୍କ ପାହାଡ଼ିଆ ରାସ୍ତା ଉପରେ ଶାନ୍ତିପୂର୍ଣ୍ଣ ଶିବ ମନ୍ଦିର ଶୋଭା ପାଉଛି।',
      spokenFallback: 'Kapilashra barabanka pahadia rasta upare shantipurna Shiva mandira shobha pauchi.',
    },
  ],
};

export const POLICE_DOCUMENTARY: Record<DocumentaryLang, DocumentaryLineEntry[]> = {
  en: [
    { text: 'Sirens echo down the boulevard as patrol units converge to restore order along the highway.' },
    { text: 'Flashing lights cut through the traffic as interceptors close in across the district.' },
    { text: 'Peaceful streets turn tense under the pursuit, leaving only skilled driving or a quiet safehouse to cool the heat.' },
  ],
  hi: [
    { text: 'राजमार्ग पर सायरन की गूँज सुनाई दे रही है और गश्ती वाहन व्यवस्था बहाल करने के लिए आगे बढ़ रहे हैं।' },
    { text: 'ट्रैफिक के बीच चमकती बत्तियों के साथ पुलिस वाहन पीछा कर रहे हैं।' },
    { text: 'शहर की शांत सड़कों पर हलचल बढ़ गई है, सुरक्षित घर पहुँचकर ही यह तनाव शांत होगा।' },
  ],
  or: [
    {
      text: 'ରାଜପଥରେ ସାଇରନ୍ ଶବ୍ଦ ପ୍ରତିଧ୍ୱନିତ ହେଉଛି ଏବଂ ପୋଲିସ ଗାଡ଼ି ଶାନ୍ତି ଫେରାଇ ଆଣିବାକୁ ଆଗେଇ ଆସୁଛି।',
      spokenFallback: 'Rajapathare siren shabda pratidhwanita heuchi ebam police gadi shanti pherai anibaku agei asuchi.',
    },
    {
      text: 'ଟ୍ରାଫିକ୍ ମଧ୍ୟରେ ଆଲୋକ ଝଲସାଇ ଗାଡ଼ିଗୁଡ଼ିକ ପିଛା କରୁଛନ୍ତି।',
      spokenFallback: 'Traffic madhyare aloka jhalasai gadigudika picha karuchanti.',
    },
  ],
};

export const RADIO_DOCUMENTARY: Record<DocumentaryLang, Record<string, DocumentaryLineEntry>> = {
  en: {
    sambalpuri_fm: { text: 'Warm rhythms of Sambalpuri dhol and folk flute fill the cabin, celebrating the musical spirit of western Odisha.' },
    janpath_synth: { text: 'Deep midnight synths pulse softly as the boulevard lights glide past the windshield.' },
    puri_chill: { text: 'Gentle coastal melodies drift through the air, evoking twilight over Puri Golden Beach and Chilika Lagoon.' },
    off: { text: 'The cabin falls quiet, letting the natural sounds of Odisha streets and coastal winds take over.' },
  },
  hi: {
    sambalpuri_fm: { text: 'संबलपुरी ढोल और बांसुरी की मधुर धुन सफर को उत्सव के रंग में रंग देती है।' },
    janpath_synth: { text: 'रात की रोशनी के साथ आधुनिक धुनों की गूंज जनपथ के सफर को जीवंत बनाती है।' },
    puri_chill: { text: 'समुद्री लहरों जैसी शांत धुन पुरी तट और चिलिका झील की सुकून भरी शाम याद दिलाती है।' },
    off: { text: 'रेडियो शांत हो गया है और अब केवल ओडिशा की सड़कों की प्राकृतिक आवाजें सुनाई दे रही हैं।' },
  },
  or: {
    sambalpuri_fm: {
      text: 'ସମ୍ବଲପୁରୀ ଢୋଲ ଓ ବଂଶୀର ମଧୁର ତାଳ ଯାତ୍ରାକୁ ଆନନ୍ଦମୟ କରି ତୋଳୁଛି।',
      spokenFallback: 'Sambalpuri dhol o banshira madhura tala jatraku anandamaya kari toluchi.',
    },
    janpath_synth: {
      text: 'ରାତିର ଆଲୋକ ମଧ୍ୟରେ ଆଧୁନିକ ସଙ୍ଗୀତ ଜନପଥର ଯାତ୍ରାକୁ ଆକର୍ଷଣୀୟ କରୁଛି।',
      spokenFallback: 'Ratira aloka madhyare adhunika sangita Janpathra jatraku akarshaniya karuchi.',
    },
    puri_chill: {
      text: 'ଶାନ୍ତ ଉପକୂଳ ସଙ୍ଗୀତ ପୁରୀ ବେଳାଭୂମି ଓ ଚିଲିକାର ସନ୍ଧ୍ୟା ସ୍ମୃତିକୁ ତାଜା କରୁଛି।',
      spokenFallback: 'Shanta upakula sangita Puri belabhumi o Chilikara sandhya smrutiku taja karuchi.',
    },
    off: {
      text: 'ରେଡିଓ ବନ୍ଦ ହୋଇଯାଇଛି, ଏବେ କେବଳ ଓଡ଼ିଶା ସହରର ପ୍ରାକୃତିକ ଶବ୍ଦ ଶୁଣାଯାଉଛି।',
      spokenFallback: 'Radio banda hoijaichi, ebe kebala Odisha saharara prakrutika shabda shunajauchi.',
    },
  },
};

export const B18XSU_DOCUMENTARY: Record<DocumentaryLang, DocumentaryLineEntry> = {
  en: {
    text: 'This is Home of B18XSU — a private sanctuary in Bhubaneswar with a courtyard pool, personal armory, and dedicated target range.',
  },
  hi: {
    text: 'यह है होम ऑफ बी अठारह एक्स एस यू — भुवनेश्वर में एक निजी आलीशान निवास, जहाँ शांत आंगन, स्विमिंग पूल और निजी शूटिंग रेंज मौजूद है।',
  },
  or: {
    text: 'ଏହା ହେଉଛି ହୋମ୍ ଅଫ୍ ବି୧୮ଏକ୍ସଏସୟୁ — ଭୁବନେଶ୍ୱରରେ ଏକ ବିଳାସପୂର୍ଣ୍ଣ ନିଜସ୍ୱ ଘର, ଯେଉଁଠି ପୁଲ୍ ଓ ସୁଟିଂ ରେଞ୍ଜ୍ ଅଛି।',
    spokenFallback: 'Eha heuchi Home of B 18 X S U, Bhubaneswarare eka bilasapurna nijaswa ghara, jeunthi pool o shooting range achhi.',
  },
};

export function getDistrictDocumentaryLine(lang: DocumentaryLang, district: string): DocumentaryLineEntry {
  const map = DISTRICT_DOCUMENTARY[lang] ?? DISTRICT_DOCUMENTARY.en;
  const key = Object.keys(map).find((k) => district.toLowerCase().includes(k.toLowerCase())) ?? 'Bhubaneswar';
  const list = map[key] ?? map.Bhubaneswar;
  return list[Math.floor(Math.random() * list.length)];
}

export function getAmbientDocumentaryLine(lang: DocumentaryLang): DocumentaryLineEntry {
  const list = AMBIENT_DOCUMENTARY[lang] ?? AMBIENT_DOCUMENTARY.en;
  return list[Math.floor(Math.random() * list.length)];
}

export function getPoliceDocumentaryLine(lang: DocumentaryLang): DocumentaryLineEntry {
  const list = POLICE_DOCUMENTARY[lang] ?? POLICE_DOCUMENTARY.en;
  return list[Math.floor(Math.random() * list.length)];
}

export function getRadioDocumentaryLine(lang: DocumentaryLang, station: string): DocumentaryLineEntry {
  const map = RADIO_DOCUMENTARY[lang] ?? RADIO_DOCUMENTARY.en;
  return map[station] ?? map.off;
}

/**
 * Scores available browser SpeechSynthesisVoice objects to pick the most natural,
 * warm, human-sounding voice for the requested documentary language.
 */
export function selectHumanizedVoice(
  voices: SpeechSynthesisVoice[],
  lang: DocumentaryLang
): { voice: SpeechSynthesisVoice | null; hasNativeOdia: boolean } {
  if (!voices || voices.length === 0) {
    return { voice: null, hasNativeOdia: false };
  }

  const hasNativeOdia = voices.some((v) => /^or(-|$)/i.test(v.lang) || /odia|oriya/i.test(v.name));

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;

  for (let i = 0; i < voices.length; i++) {
    const v = voices[i];
    const vLang = (v.lang || '').toLowerCase();
    const vName = (v.name || '').toLowerCase();
    let score = 0;

    if (lang === 'en') {
      if (vLang === 'en-in') score += 60;
      else if (vLang.startsWith('en-gb') || vLang.startsWith('en-us')) score += 42;
      else if (vLang.startsWith('en')) score += 30;
      else continue;
    } else if (lang === 'hi') {
      if (vLang.startsWith('hi')) score += 70;
      else if (vLang === 'en-in') score += 28;
      else continue;
    } else {
      // Odia ('or'): strongly prefer native Odia voice; otherwise fall back to warm Indian Hindi/English voice for phonetic reading
      if (vLang.startsWith('or') || /odia|oriya/.test(vName)) score += 90;
      else if (vLang.startsWith('hi')) score += 48;
      else if (vLang === 'en-in') score += 44;
      else if (vLang.startsWith('en')) score += 18;
      else continue;
    }

    // Strongly reward modern neural / natural human-like voices over legacy robotic voices
    if (/natural|neural|wavenet|online|premium|enhanced/i.test(vName)) score += 35;
    if (/google|microsoft/i.test(vName)) score += 18;
    if (/neerja|prabhat|swara|madhur|ravi|heera|lekha|kalpana|veena|rishi|samantha|aria|guy/i.test(vName)) {
      score += 22;
    }
    if (/espeak|festival|robot/i.test(vName)) score -= 40;

    if (score > bestScore) {
      bestScore = score;
      best = v;
    }
  }

  return { voice: best, hasNativeOdia };
}

/**
 * Humanized Documentary Voice & Subtitle Engine:
 * - Strictly documentary tone with ZERO speaker names in subtitles or spoken voice.
 * - Supports English (en), Hindi (hi), and Odia (or).
 * - Selects neural/natural human voices when available and splits sentences into smooth, breath-paced clauses.
 */
export class OdishaVoiceSystem {
  private voiceEnabled = true;
  private muted = false;
  private lang: DocumentaryLang = 'en';
  private seq = 1;
  private currentSubtitle: DialogueSubtitle | null = null;
  private subtitleTimer = 0;
  private lastSpeakMs = 0;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private clauseTimeouts: number[] = [];

  constructor() {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      const refresh = () => {
        try {
          this.cachedVoices = window.speechSynthesis.getVoices() || [];
        } catch {
          this.cachedVoices = [];
        }
      };
      refresh();
      try {
        window.speechSynthesis.onvoiceschanged = refresh;
      } catch {
        // ignore if unsupported
      }
    }
  }

  public setLanguage(lang: DocumentaryLang): void {
    this.lang = lang;
    this.cancelSpeech();
  }

  public getLanguage(): DocumentaryLang {
    return this.lang;
  }

  public cycleLanguage(): DocumentaryLang {
    const order: DocumentaryLang[] = ['en', 'hi', 'or'];
    const next = order[(order.indexOf(this.lang) + 1) % order.length];
    this.setLanguage(next);
    return next;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) this.cancelSpeech();
  }

  public setVoiceEnabled(enabled: boolean): void {
    this.voiceEnabled = enabled;
    if (!enabled) this.cancelSpeech();
  }

  public isVoiceEnabled(): boolean {
    return this.voiceEnabled;
  }

  public getSubtitle(): DialogueSubtitle | null {
    return this.currentSubtitle;
  }

  public tick(dt: number): boolean {
    if (this.subtitleTimer > 0) {
      this.subtitleTimer -= dt;
      if (this.subtitleTimer <= 0) {
        this.currentSubtitle = null;
        return true;
      }
    }
    return false;
  }

  /**
   * Speaks pure documentary narration without announcing any speaker name.
   * The optional `_unusedSpeaker` first argument is accepted for call-site compatibility but never displayed or spoken.
   */
  public speak(
    _unusedSpeaker: string,
    text: string,
    role: DialogueSubtitle['role'],
    durationSec = 5.0,
    priority = false,
    spokenFallback?: string
  ): DialogueSubtitle {
    const cleanText = sanitizeDocumentarySpeech(text);
    const sub: DialogueSubtitle = {
      id: this.seq++,
      speaker: '', // Strictly documentary: never display who spoke
      role,
      text: cleanText,
    };
    this.currentSubtitle = sub;
    this.subtitleTimer = durationSec;

    if (this.muted || !this.voiceEnabled || typeof window === 'undefined') {
      return sub;
    }

    const now = performance.now();
    if (!priority && now - this.lastSpeakMs < 3400) {
      return sub;
    }

    try {
      const synth = window.speechSynthesis;
      if (!synth) return sub;
      if (priority) {
        this.cancelSpeech();
      } else if (synth.speaking) {
        return sub;
      }

      const voices = this.cachedVoices.length > 0 ? this.cachedVoices : synth.getVoices ? synth.getVoices() : [];
      const { voice, hasNativeOdia } = selectHumanizedVoice(voices, this.lang);

      // Use authentic Odia text if a native Odia voice exists; otherwise read phonetic Odia via Indian voice
      const speechSource =
        this.lang === 'or' && !hasNativeOdia && spokenFallback
          ? sanitizeDocumentarySpeech(spokenFallback)
          : cleanText;

      // Split into natural breath-paced clauses (on em-dash, period, or Devanagari/Odia purna viram)
      const clauses = speechSource
        .split(/(?<=[.।!?—])\s+/)
        .map((c) => c.trim())
        .filter((c) => c.length > 0);
      const chunks = clauses.length > 0 ? clauses : [speechSource];

      this.lastSpeakMs = now;
      const baseRate = role === 'police' ? 0.98 : role === 'story' ? 0.9 : 0.93;
      const basePitch = role === 'story' ? 0.95 : 0.97;

      const speakChunk = (idx: number) => {
        if (idx >= chunks.length || this.muted || !this.voiceEnabled) return;
        const utter = new SpeechSynthesisUtterance(chunks[idx]);
        if (voice) {
          utter.voice = voice;
          utter.lang = voice.lang;
        } else {
          utter.lang = this.lang === 'hi' ? 'hi-IN' : this.lang === 'or' && hasNativeOdia ? 'or-IN' : 'en-IN';
        }
        // Subtle natural micro-inflection across clauses so narration feels calm and human
        utter.rate = Math.max(0.84, Math.min(1.04, baseRate + (idx % 2 === 0 ? 0 : -0.02)));
        utter.pitch = Math.max(0.88, Math.min(1.04, basePitch + (idx === chunks.length - 1 ? -0.02 : 0)));
        utter.volume = 0.78;
        utter.onend = () => {
          if (idx + 1 < chunks.length) {
            const t = window.setTimeout(() => speakChunk(idx + 1), 185);
            this.clauseTimeouts.push(t);
          }
        };
        synth.speak(utter);
      };

      speakChunk(0);
    } catch {
      // Gracefully fall back to live documentary subtitle bar if browser blocks TTS
    }

    return sub;
  }

  public cancelSpeech(): void {
    for (const t of this.clauseTimeouts) {
      window.clearTimeout(t);
    }
    this.clauseTimeouts = [];
    try {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
  }
}
