"""نصوص صفحة المتجر وعناوين صوره بكل اللغات (طلبه 2026-12-22: «الاسم والوصف والصور بلغة الهاتف، في أبل وجوجل والماك»).
يكتب مصدراً لمحرّك الترجمة (tools/i18n/store-src/، يقرؤه worker.js باسم chromastore) وخريطة لغات كل متجر (docs/store/locales.json).
الرفع: smart-mushaf/tool/chroma_store.py (آيفون وآيباد) و chroma_mac_page.py (ماك) و chroma-play.yml (جوجل)، كلها تقرأ الحزمة من
https://quran-align.www774475437.workers.dev/i18n/chromastore/<lang>.json ، وما في docs/store/texts/<lang>.json (مكتوب باليد) مقدَّم عليها، وما نقص فبالإنجليزية.
التشغيل: python3 tools/i18n/store.py"""
import json, os
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(D, '..', '..')
T = lambda l: json.load(open(os.path.join(ROOT, 'docs', 'store', 'texts', l + '.json'), encoding='utf-8'))
AR, EN = T('ar'), T('en')
FULL_EN = EN['full'].replace('The app speaks fourteen languages; the Quran always stays in Arabic.', 'The app speaks about a hundred languages; the Quran always stays in Arabic.')
assert 'about a hundred' in FULL_EN
# [المعرّف، الإنجليزية، العربية، أقصى طول]
F = [
 ['title', 'Quran Chroma', 'القرآن كروما', 30],
 ['subtitle', 'Quran clips with your reciter', 'مقاطع قرآنية بصوت قارئك', 30],
 ['short', EN['short'], AR['short'], 80],
 ['promo', 'Make a Quran clip ready to share in a minute: choose the verses, the reciter and the size.', 'اصنع مقطعاً قرآنياً للنشر في دقيقة: اختر الآيات والقارئ والمقاس.', 170],
 ['keywords', 'quran,video,reels,clips,recitation,verses,ayah,islam,muslim,tafsir,status,editor', '', 100],
 ['news', 'A new look for the whole app. Watch a whole surah, the surah and reciter names in the video, ready backgrounds, phone reminders, word-by-word timing for more reciters, the app in about a hundred languages, and many fixes.',
  'مظهر جديد للتطبيق كله. «مشاهدة» للسورة كاملة، واسم السورة والقارئ في الفيديو، وخلفيات جاهزة، وتذكيرات على الجوال، وتوقيت كل كلمة بأصوات قرّاء جدد، والتطبيق بنحو مئة لغة، وإصلاحات كثيرة.', 600],
 ['full', FULL_EN, AR['full'], 3800],
 # عناوين الصور التسع (docs/store/tools/make3.py)، ثم الشارتان
 ['s1t', "Make a Quran clip<br>in your reciter's voice", 'اصنع مقطعاً قرآنياً<br>بصوت قارئك', 60],
 ['s1s', 'Every word lights up the moment the reciter says it', 'كل كلمة تتلوّن لحظة ينطقها القارئ', 90],
 ['s2t', 'Listen and watch<br>the whole Quran', 'استمع وشاهد<br>القرآن كاملاً', 60],
 ['s2s', "Every surah in your reciter's voice, the verse written as he recites", 'كل سورة بصوت قارئك، والآية مكتوبة مع القارئ', 90],
 ['s3t', "Watch people's clips<br>and publish yours", 'شاهد مقاطع الناس<br>وانشر مقطعك', 60],
 ['s3s', 'Follow, save what you like, and make your clip from any template', 'تابِع، واحفظ ما يعجبك، واصنع مقطعك من أي قالب', 90],
 ['s4t', 'A background<br>for every verse', 'لكل آية خلفيتها', 60],
 ['s4s', 'Add your photos and videos, order them, and adjust each one', 'أضف صورك ومقاطعك ورتّبها، وعدّل كل واحدة وحدها', 90],
 ['s5t', 'Font and colours<br>the way you like', 'الخط والألوان<br>كما تحب', 60],
 ['s5s', 'Change the colour of the verse, the tafsir, the translation and the word being recited', 'غيّر لون الآية والتفسير والترجمة والكلمة المقروءة', 100],
 ['s6t', 'Upload your own<br>recitation', 'ارفع تلاوتك أنت', 60],
 ['s6s', 'The app finds the verses and times every word', 'والتطبيق يعرف الآيات ويوقّت كل كلمة', 90],
 ['s7t', 'Ready templates<br>in one tap', 'قوالب جاهزة<br>بلمسة واحدة', 60],
 ['s7s', 'A template changes the font and all the colours; save your own', 'قالب يغيّر الخط والألوان كلها، واحفظ قالبك', 90],
 ['s8t', 'A page for<br>every reciter', 'صفحة لكل قارئ', 60],
 ['s8s', "All the surahs in his voice, and people's clips from his recitation", 'سور القرآن كلها بصوته، ومقاطع الناس من تلاوته', 90],
 ['s9t', 'Pick the verses<br>from the Mushaf', 'اختر الآيات<br>من المصحف', 60],
 ['s9s', 'Tap the first verse, then the last, and the app does the rest', 'اضغط أول آية ثم آخر آية، والتطبيق يكمل الباقي', 90],
 ['b1', 'With AI: it finds the verses, times every word and splits them by itself', 'بالذكاء الاصطناعي: يعرف الآيات ويوقّت كل كلمة ويقسّمها تلقائياً', 110],
 ['b6', 'With AI: it recognizes what you recited, word by word, and arranges it by itself', 'بالذكاء الاصطناعي: يعرف ما قرأت كلمة كلمة ويرتّبه وحده', 120],
]
assert all(len(x[1]) <= x[3] for x in F), [(x[0], len(x[1])) for x in F if len(x[1]) > x[3]]
# لغات كل متجر: رمز المتجر ← رمز اللغة عندنا. بلا العبرية بطلبه.
APPLE = {'ar-SA': 'ar', 'bn-BD': 'bn', 'ca': 'ca', 'zh-Hans': 'zh', 'zh-Hant': 'zht', 'hr': 'hr', 'cs': 'cs', 'da': 'da', 'nl-NL': 'nl', 'en-AU': 'en', 'en-CA': 'en', 'en-GB': 'en', 'en-US': 'en',
 'fi': 'fi', 'fr-FR': 'fr', 'fr-CA': 'fr', 'de-DE': 'de', 'el': 'el', 'gu-IN': 'gu', 'hi': 'hi', 'hu': 'hu', 'id': 'id', 'it': 'it', 'ja': 'ja', 'kn-IN': 'kn', 'ko': 'ko', 'ms': 'ms', 'ml-IN': 'ml',
 'mr-IN': 'mr', 'no': 'no', 'or-IN': 'or', 'pl': 'pl', 'pt-BR': 'pt', 'pt-PT': 'pt', 'pa-IN': 'pa', 'ro': 'ro', 'ru': 'ru', 'sk': 'sk', 'sl-SI': 'sl', 'es-MX': 'es', 'es-ES': 'es', 'sv': 'sv',
 'ta-IN': 'ta', 'te-IN': 'te', 'th': 'th', 'tr': 'tr', 'uk': 'uk', 'ur-PK': 'ur', 'vi': 'vi'}
PLAY = {'af': 'af', 'sq': 'sq', 'am': 'am', 'ar': 'ar', 'hy-AM': 'hy', 'az-AZ': 'az', 'bn-BD': 'bn', 'eu-ES': 'eu', 'be': 'be', 'bg': 'bg', 'my-MM': 'my', 'ca': 'ca', 'zh-HK': 'zht', 'zh-CN': 'zh', 'zh-TW': 'zht',
 'hr': 'hr', 'cs-CZ': 'cs', 'da-DK': 'da', 'nl-NL': 'nl', 'en-AU': 'en', 'en-CA': 'en', 'en-US': 'en', 'en-GB': 'en', 'en-IN': 'en', 'en-SG': 'en', 'en-ZA': 'en', 'et': 'et', 'fil': 'fil', 'fi-FI': 'fi',
 'fr-CA': 'fr', 'fr-FR': 'fr', 'gl-ES': 'gl', 'ka-GE': 'ka', 'de-DE': 'de', 'el-GR': 'el', 'gu': 'gu', 'hi-IN': 'hi', 'hu-HU': 'hu', 'is-IS': 'is', 'id': 'id', 'it-IT': 'it', 'ja-JP': 'ja', 'kn-IN': 'kn',
 'kk': 'kk', 'km-KH': 'km', 'ko-KR': 'ko', 'ky-KG': 'ky', 'lo-LA': 'lo', 'lv': 'lv', 'lt': 'lt', 'mk-MK': 'mk', 'ms-MY': 'ms', 'ms': 'ms', 'ml-IN': 'ml', 'mr-IN': 'mr', 'mn-MN': 'mn', 'ne-NP': 'ne',
 'no-NO': 'no', 'fa': 'fa', 'fa-AE': 'fa', 'fa-AF': 'fa', 'fa-IR': 'fa', 'pl-PL': 'pl', 'pt-BR': 'pt', 'pt-PT': 'pt', 'pa': 'pa', 'ro': 'ro', 'ru-RU': 'ru', 'sr': 'sr', 'si-LK': 'si', 'sk': 'sk', 'sl': 'sl',
 'es-419': 'es', 'es-ES': 'es', 'es-US': 'es', 'sw': 'sw', 'sv-SE': 'sv', 'ta-IN': 'ta', 'te-IN': 'te', 'th': 'th', 'tr-TR': 'tr', 'uk': 'uk', 'ur': 'ur', 'vi': 'vi', 'zu': 'zu'}
assert 'he' not in APPLE and 'iw-IL' not in PLAY
NAMES = dict(l.rstrip('\n').split('\t')[0:5:4] for l in open(os.path.join(D, 'langs.tsv'), encoding='utf-8') if l.strip() and not l.startswith('#'))
NAMES.update({'fr': 'French', 'ur': 'Urdu', 'id': 'Indonesian', 'tr': 'Turkish', 'ms': 'Malay', 'bn': 'Bengali', 'fa': 'Persian', 'sw': 'Swahili'})
codes = []
for c in list(APPLE.values()) + list(PLAY.values()):
    if c not in ('ar', 'en') and c not in codes: codes.append(c)
assert all(c in NAMES for c in codes), [c for c in codes if c not in NAMES]
# الأكثر مسلمين واستعمالاً أولاً
FIRST = ['fr', 'ur', 'id', 'tr', 'ms', 'bn', 'fa', 'hi', 'es', 'zh', 'ru', 'pt', 'de', 'ja', 'ko', 'it', 'sw', 'az', 'kk', 'nl']
codes.sort(key=lambda c: (FIRST.index(c) if c in FIRST else 99))
SRC = os.path.join(D, 'store-src'); os.makedirs(SRC, exist_ok=True)
for f in os.listdir(SRC): os.remove(os.path.join(SRC, f))
dump = lambda n, o: open(os.path.join(SRC, n), 'w', encoding='utf-8').write(json.dumps(o, ensure_ascii=False, separators=(',', ':')))
dump('app-0.json', F)
dump('index.json', {'rev': 2, 'size': 40, 'app': 'Quran Chroma',
 'about': 'a mobile app that makes Quran video clips: the user picks a surah, verses and a reciter, every word lights up as it is recited, and the clip is exported or published to a feed of clips.',
 'rule1': 'These items are the app\'s page on the App Store and Google Play: its name, subtitle, short and full description, keywords, and the captions written on its screenshots. Write them the way a good native copywriter would: clear, warm, inviting, faithful to the meaning. Each item has "max": its length in characters must not exceed it (name and subtitle: 30). The first item is the app name "Quran Chroma": write the word "Quran" the way this language normally writes it and "Chroma" in the script of the language (for example French "Coran Chroma", Turkish "Kur\'an Chroma", Russian "Коран Хрома", Urdu "قرآن کروما", Hindi "क़ुरआन क्रोमा"); a language that normally keeps such names in Latin letters keeps "Quran Chroma". The item "keywords" is a comma-separated list of search words with no spaces after the commas: give the words people who speak this language would type to find such an app. In the full description keep the line breaks and the bullet marks (•).',
 'streams': {'app': len(F)}, 'langs': [[c, NAMES[c]] for c in codes]})
json.dump({'apple': APPLE, 'play': PLAY, 'fields': [x[0] for x in F], 'en': {x[0]: x[1] for x in F}, 'ar': {x[0]: x[2] or x[1] for x in F}, 'max': {x[0]: x[3] for x in F}},
          open(os.path.join(ROOT, 'docs', 'store', 'locales.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('store languages', len(codes), '| apple locales', len(APPLE), '| play locales', len(PLAY), '| fields', len(F))
