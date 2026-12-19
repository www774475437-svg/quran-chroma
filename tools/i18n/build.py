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
keyed['ar'] = {'Choose a language': 'اختر اللغة', "The Quran stays in Arabic. Only the app's wording changes.": 'القرآن يبقى بالعربية، وتتغير كتابة التطبيق فقط.', 'Language': 'اللغة'}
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
out = '/* مولَّد من tools/i18n */\n(function(){var D=window.I18N_DATA=window.I18N_DATA||{};var K=' + json.dumps(keyed, ensure_ascii=False) + ';D.en=Object.assign(D.en||{},' + json.dumps({k: k for k in KEYS}, ensure_ascii=False) + ');for(var l in K)D[l]=Object.assign(D[l]||{},K[l]);})();\n' + '/* مولَّد من tools/i18n — لا تعدّله باليد */\nwindow.I18N_APP = ' + json.dumps({'ar': AR, 'langs': langs}, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(os.path.join(D, '..', '..', 'web', 'i18n-app-data.js'), 'w', encoding='utf-8').write(out)
print('built', {k: len(v) for k, v in langs.items()})
