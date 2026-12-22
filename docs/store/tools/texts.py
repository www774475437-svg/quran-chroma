"""نصوص صفحة المتجر بكل لغة: يجمعها من docs/store/locales.json (العربية والإنجليزية وخريطة لغات أبل وجوجل)
ومن حزم محرّك الترجمة  https://quran-align.www774475437.workers.dev/i18n/chromastore/<lang>.json
ومن docs/store/texts/<lang>.json إن وُجد (نص مكتوب باليد يُقدَّم على ترجمة المحرّك).
الحقل الذي لم يُترجم بعد يبقى بالإنجليزية (طلبه: «وأي لغة ليس لديها تكون بالإنجليزية»).

  python3 texts.py <out.json> [رموز…]        يكتب {code: {dir, done, title, subtitle, short, promo, keywords, news, full, s1t…}}
"""
import json, os, sys, time, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__))
ST = os.path.normpath(HERE + '/..') + '/'
L = json.load(open(ST + 'locales.json', encoding='utf-8'))
API = 'https://quran-align.www774475437.workers.dev/i18n/chromastore/'
RTL = {'ar', 'ur', 'fa', 'ps', 'ckb', 'sd', 'ug', 'dv', 'ks'}
CAPS = [f for f in L['fields'] if f[0] in 'sb' and f[1:2].isdigit()]   # عناوين الصور وشاراتها


def pack(code):
    for k in range(4):
        try:
            rq = urllib.request.Request(API + code + '.json', headers={'User-Agent': 'Mozilla/5.0 chroma-store'})
            P = json.load(urllib.request.urlopen(rq, timeout=40))
            t = {}
            for piece in P:
                t.update(piece.get('t') or {})
            return t
        except Exception as x:
            err = x; time.sleep(3 + 3 * k)
    print('pack NOT read', code, str(err)[:80]); return {}


def main():
    out = sys.argv[1]; want = sys.argv[2:]
    codes = sorted(set(L['apple'].values()) | set(L['play'].values()))
    if want: codes = [c for c in codes if c in want]
    T = {}
    for c in codes:
        if c == 'ar': t = dict(L['ar']); src = 'arabic'
        elif c == 'en': t = dict(L['en']); src = 'english'
        else:
            p = pack(c); t = dict(L['en']); n = 0
            for f in L['fields']:
                v = (p.get(f) or '').strip()
                # ما بلغ حدّه بالضبط في الاسم والسطر والوصف القصير غالباً قُطع من آخره: يُترك للإنجليزية
                if v and len(v) <= L['max'].get(f, 10 ** 6) and not (f in ('title', 'subtitle', 'short') and len(v) == L['max'][f]): t[f] = v; n += 1
                else: p.pop(f, None)
            hand = ST + 'texts/' + c + '.json'
            if os.path.exists(hand):
                hj = json.load(open(hand, encoding='utf-8')); full = hj.get('_v', 1) >= 2   # ملف كامل مكتوب باليد: يُقدَّم على المحرّك؛ والقديم الناقص يسدّ ما نقص فقط
                for f, v in hj.items():
                    if f in L['max'] and isinstance(v, str) and v.strip() and len(v.strip()) <= L['max'][f] and (full or f not in p):
                        if full and f not in p: n += 1
                        t[f] = v.strip(); p.setdefault(f, t[f]) if full else None
            src = '%d/%d' % (n, len(L['fields']))
            t['caps'] = sum(1 for f in CAPS if p.get(f))
            t['done'] = n
        t['dir'] = 'rtl' if c in RTL else 'ltr'
        t.setdefault('done', len(L['fields'])); t.setdefault('caps', len(CAPS))
        T[c] = t
        print('%-4s %-9s title=%s | %s' % (c, src, t['title'], t['subtitle']))
    json.dump(T, open(out, 'w', encoding='utf-8'), ensure_ascii=False)
    full = [c for c in T if T[c]['done'] >= len(L['fields']) - 1]
    print('languages', len(T), '| complete', len(full), '| with picture captions', sum(1 for c in T if T[c]['caps'] >= len(CAPS) - 1))
    print('not complete yet:', ' '.join(c for c in T if c not in full) or '-')


main()
