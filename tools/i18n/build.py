"""يبني web/i18n-app.js من master.tsv (عربي → إنجليزي) وملفات اللغات <lang>.txt (سطر لكل عبارة بنفس الترتيب)."""
import json, os, sys
D = os.path.dirname(os.path.abspath(__file__))
rows = [l.rstrip('\n').split('\t') for l in open(os.path.join(D, 'master.tsv'), encoding='utf-8') if l.strip()]
AR = [r[0] for r in rows]; EN = [r[1] for r in rows]
langs = {'en': EN}
KEYS = [l.rstrip('\n') for l in open(os.path.join(D, 'keys.txt'), encoding='utf-8') if l.strip()]
keyed = {}
for f in sorted(os.listdir(D)):
    if f.endswith('.txt') and f != 'keys.txt':
        lines = [l.rstrip('\n') for l in open(os.path.join(D, f), encoding='utf-8')]
        lines = [l for l in lines if l.strip() != '']
        import re
        if lines and re.match(r'^\d+: ', lines[0]):
            nums = [int(l.split(': ', 1)[0]) for l in lines]
            assert nums == list(range(1, len(nums) + 1)), (f, [ (i+1, n) for i, n in enumerate(nums) if n != i+1 ][:3])
            lines = [l.split(': ', 1)[1] for l in lines]
        code = f[:-4]
        if len(lines) == len(AR) + len(KEYS):
            keyed[code] = dict(zip(KEYS, lines[len(AR):])); lines = lines[:len(AR)]
        if len(lines) != len(AR):
            print('SKIP', code, len(lines), 'of', len(AR)); continue
        langs[code] = lines
EXTRA = ['Search', 'Surah {name}', 'Juz {n}', 'Page {n}', 'Part {n}', 'Part {a} of {b}', 'From verse {a} to {b}', 'Verses {a}–{b}', 'Background {n}', '{n} backgrounds',
         "Tonight's challenge: {t}", 'Make a clip of Surah {name}, verses {a} to {b}, and post it in the challenge.',
         'Surah {name} is waiting for you in Quran Chroma. Tap “Create” to save the clip.', 'Design with the voice of {name}',
         'Pick verses you love, and every word lights up with the voice of {name}.', 'Watch Surah Al-Kahf with the voice of {name}', 'A verse with the voice of {name}',
         '✓ Background: {name}', 'On your device: {n} surahs']   # مفاتيح أضيفت بعد ملفات اللغات: يترجمها المحرّك لكل اللغات (والمضمَّنة أيضاً)، وتظهر بالإنجليزية إلى أن تُترجم
keyed['ar'] = {'Search': 'بحث', 'Choose a language': 'اختر اللغة', "The Quran stays in Arabic. Only the app's wording changes.": 'القرآن يبقى بالعربية، وتتغير كتابة التطبيق فقط.', 'Language': 'اللغة'}
R2 = [l.rstrip('\n').split('\t') for l in open(os.path.join(D, 'master2.tsv'), encoding='utf-8') if l.strip()]
AR += [r[0] for r in R2]; EN += [r[1] for r in R2]
import re as _re
for code, arr in langs.items():
    if code == 'en': continue
    add = [None] * len(R2)
    f2 = os.path.join(D, 'more', code + '.txt')
    if os.path.exists(f2):
        for l in open(f2, encoding='utf-8'):
            m = _re.match(r'^(\d+): (.+)$', l.rstrip('\n'))
            if m and 1 <= int(m[1]) <= len(R2): add[int(m[1]) - 1] = m[2]
    arr += add
out = '/* مولَّد من tools/i18n */\n(function(){var D=window.I18N_DATA=window.I18N_DATA||{};var K=' + json.dumps(keyed, ensure_ascii=False) + ';D.en=Object.assign(D.en||{},' + json.dumps({k: k for k in KEYS + EXTRA}, ensure_ascii=False) + ');for(var l in K)D[l]=Object.assign(D[l]||{},K[l]);})();\n' + '/* مولَّد من tools/i18n — لا تعدّله باليد */\nwindow.I18N_APP = ' + json.dumps({'ar': AR, 'langs': langs}, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(os.path.join(D, '..', '..', 'web', 'i18n-app-data.js'), 'w', encoding='utf-8').write(out)
print('built', {k: len(v) for k, v in langs.items()})

# ===== لغات كثيرة (طلبه 2026-12-22): قائمة اللغات الإضافية + مصدر محرّك الترجمة =====
# اللغات الإضافية لا تُضمَّن في التطبيق: يترجمها المحرّك (cloudflare/align/worker.js، /i18n/chroma/…) وتُنزَّل لغة الشخص وحدها.
# المصدر يقرؤه المحرّك من GitHub مباشرة (tools/i18n/src)، فلا يدخل حجم التطبيق ولا الموقع.
def fnv(s):
    """FNV-1a على وحدات UTF-16، كما في web/i18n-more.js تماماً"""
    h = 0x811c9dc5
    b = s.encode('utf-16-le')
    for i in range(0, len(b), 2):
        h ^= b[i] | (b[i + 1] << 8)
        h = (h * 0x01000193) & 0xffffffff
    d = '0123456789abcdefghijklmnopqrstuvwxyz'; o = ''
    while True:
        o = d[h % 36] + o; h //= 36
        if not h: break
    return o
MORE = [l.rstrip('\n').split('\t') for l in open(os.path.join(D, 'langs.tsv'), encoding='utf-8') if l.strip() and not l.startswith('#')]
assert all(len(m) >= 5 for m in MORE) and 'he' not in [m[0] for m in MORE]
assert not set(m[0] for m in MORE) & set(langs), 'لغة إضافية مضمَّنة أصلاً'
open(os.path.join(D, '..', '..', 'web', 'i18n-langs.js'), 'w', encoding='utf-8').write(
    '/* مولَّد من tools/i18n/langs.tsv — لا تعدّله باليد. [الرمز، الاسم، الاتجاه، الأرقام، حرف عربي؟] */\nwindow.I18N_MORE = '
    + json.dumps([[m[0], m[1], m[2], m[3], 1 if len(m) > 5 and m[5] == 'a' else 0] for m in MORE], ensure_ascii=False, separators=(',', ':')) + ';\n')
BUNDLED = {'fr': 'French', 'ur': 'Urdu', 'id': 'Indonesian', 'tr': 'Turkish', 'ms': 'Malay', 'bn': 'Bengali', 'fa': 'Persian', 'ckb': 'Central Kurdish (Sorani, Arabic script)',
           'ha': 'Hausa (Latin script)', 'sw': 'Swahili', 'ps': 'Pashto', 'so': 'Somali'}
assert set(BUNDLED) == set(langs) - {'en'}, set(langs)
intro = open(os.path.join(D, '..', '..', 'web', 'i18n-intro.js'), encoding='utf-8').read()
blk = intro[intro.index('const KEYS = ['):]; blk = blk[:blk.index('];')]
IKEYS = [json.loads(x) for x in _re.findall(r'/\*\d+\*/\s*("(?:[^"\\\\]|\\\\.)*")', blk)]
assert len(IKEYS) > 20, len(IKEYS)
ALLK = []
for k in IKEYS + KEYS + EXTRA:
    if k not in ALLK: ALLK.append(k)
SIZE = 40
SRC = os.path.join(D, 'src'); os.makedirs(SRC, exist_ok=True)
for f in os.listdir(SRC): os.remove(os.path.join(SRC, f))
def dump(name, obj): open(os.path.join(SRC, name), 'w', encoding='utf-8').write(json.dumps(obj, ensure_ascii=False, separators=(',', ':')))
app_items = [[fnv(a), e, a] for a, e in zip(AR, EN)]
assert len(set(x[0] for x in app_items)) == len(set(AR)), 'تصادم في البصمة'
key_items = [[k, k, ''] for k in ALLK]
for name, items in (('app', app_items), ('keys', key_items)):
    for c in range(0, len(items), SIZE): dump('%s-%d.json' % (name, c // SIZE), items[c:c + SIZE])
todo = {}
for code in BUNDLED:
    miss = [i for i, v in enumerate(langs[code]) if not v]
    mk = [i for i, k in enumerate(ALLK) if (k in KEYS or k in EXTRA) and k not in keyed.get(code, {})]
    todo[code] = {'app': len(miss), 'keys': len(mk)}
    dump('miss-app-%s.json' % code, miss); dump('miss-keys-%s.json' % code, mk)
dump('index.json', {'rev': 1, 'size': SIZE, 'app': 'Quran Chroma',
    'about': 'a mobile app that makes Quran video clips: the user picks a surah, verses and a reciter, every word lights up as it is recited, and the clip is exported or published to a feed of clips.',
    'streams': {'keys': len(key_items), 'app': len(app_items)},
    'langs': [[c, n] for c, n in BUNDLED.items()] + [[m[0], m[4]] for m in MORE], 'todo': todo})
print('langs', len(MORE), '+', len(BUNDLED) + 2, '| src', len(os.listdir(SRC)), 'files | keys', len(key_items), 'app', len(app_items), '| todo', todo)
