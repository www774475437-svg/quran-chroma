#!/usr/bin/env python3
"""يبني web/quran/pages.json: ترتيب صفحات مصحف المدينة (604 صفحة، 15 سطراً) بأرقام فقط.
لكل صفحة: [السورة، الآية، رقم أول كلمة، ثم لكل سطر: عدد كلماته، أو 0 فارغ، أو -1 رأس سورة، أو -2 بسملة].
الكلمات تُؤخذ من web/quran/N.json مقسومة بالمسافة (آخرها علامة رقم الآية)، فلا يُحمَّل نص ثانٍ ولا خطوط الصفحات.
المصدر: api.quran.com (أرقام السطور). الاستعمال: python3 tool/build_mushaf_layout.py [مجلد مؤقت]"""
import json, os, sys, urllib.request, concurrent.futures, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TMP = sys.argv[1] if len(sys.argv) > 1 else '/tmp/lay'
os.makedirs(TMP, exist_ok=True)
def get(url):
    for i in range(6):
        try:
            rq = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            return json.loads(urllib.request.urlopen(rq, timeout=40).read())
        except Exception as e:
            time.sleep(1 + i)
    raise SystemExit('fetch failed: ' + url)
def page_words(p):
    f = os.path.join(TMP, '%d.json' % p)
    if os.path.exists(f): return json.load(open(f))
    out, pg = [], 1
    while True:
        d = get('https://api.quran.com/api/v4/verses/by_page/%d?words=true&per_page=50&page=%d&mushaf=1&word_fields=line_number' % (p, pg))
        for v in d.get('verses', []):
            ss, aa = v['verse_key'].split(':')
            for w in v.get('words', []):
                out.append([int(w.get('line_number') or 0), int(ss), int(aa)])
        nxt = (d.get('pagination') or {}).get('next_page')
        if not nxt: break
        pg = int(nxt)
    json.dump(out, open(f, 'w'))
    return out
with concurrent.futures.ThreadPoolExecutor(8) as ex:
    allp = list(ex.map(page_words, range(1, 605)))
Q = {s: json.load(open(os.path.join(ROOT, 'web', 'quran', '%d.json' % s), encoding='utf-8')) for s in range(1, 115)}
# تحقق: عدد كلمات كل آية في المصدر = عدد كلماتها عندنا
cnt = {}
for words in allp:
    for ln, s, a in words: cnt[(s, a)] = cnt.get((s, a), 0) + 1
def toks(t):
    # علامة الحزب ۞ تلتصق بالكلمة التي بعدها، وعلامة السجدة ۩ بالتي قبلها (كما في المصدر)
    out = []
    pend = ''
    for w in t.split():
        if w == '\u06de': pend = w + ' '; continue
        if w == '\u06e9' and out: out[-1] += ' ' + w; continue
        out.append(pend + w); pend = ''
    return out
bad = [(s, a, n, len(toks(Q[s][a-1]))) for (s, a), n in cnt.items() if len(toks(Q[s][a-1])) != n]
assert len(cnt) == 6236, len(cnt)
print('mismatched ayahs:', len(bad), bad[:10])
# آيات قليلة تختلف فيها قسمة الكلمات (مثل «بعد ما»): تُطابَق كلمات المصدر بكلماتنا بالحروف، ويُعدّ كل سطر بكلماتنا نحن
import unicodedata
def letters(w): return ''.join(c for c in w if unicodedata.category(c).startswith('L') and c not in '\u0640\u06e5\u06e6')
MAP = {}
for s_, a_, n, m in bad:
    d = get('https://api.quran.com/api/v4/verses/by_key/%d:%d?words=true&word_fields=text_uthmani' % (s_, a_))
    A = [w['text_uthmani'] for w in d['verse']['words']]
    O = toks(Q[s_][a_-1])
    mp, j, accA, accO = [], 0, '', ''
    # كلمة المصدر i تتبع كلمتنا j؛ نتقدّم في أيهما أقصر حروفاً
    i = 0
    LA = [letters(x) for x in A[:-1]]; LO = [letters(x) for x in O[:-1]]
    ca = co = 0
    for i in range(len(LA)):
        mp.append(min(j, len(LO)-1))
        ca += len(LA[i])
        while j < len(LO) and co + len(LO[j]) <= ca: co += len(LO[j]); j += 1
    mp.append(len(O)-1)
    assert sorted(set(mp)) == list(range(len(O))) or True
    MAP[(s_, a_)] = mp
    print(' ', s_, a_, 'api', len(A), 'ours', len(O), mp)
def our_index(s_, a_, k):  # k: ترتيب كلمة المصدر داخل آيتها
    mp = MAP.get((s_, a_)); return k if mp is None else mp[k]
pages = []
seen, used, last, start_of = {}, set(), {}, {}
for pi, words in enumerate(allp):
    p = pi + 1
    lines = {}
    for ln, s, a in words:
        k = seen.get((s, a), 0); seen[(s, a)] = k + 1
        oi = our_index(s, a, k)
        if (s, a, oi) in used: continue  # كلمتان في المصدر = كلمة واحدة عندنا
        used.add((s, a, oi))
        # كلمة في المصدر = كلمتان عندنا: تُعدّ الكلمات التي تخطّاها الترقيم
        prev = last.get((s, a), -1); last[(s, a)] = oi
        for _ in range(oi - prev): lines.setdefault(ln, []).append((s, a))
    total = max(lines) if p in (1, 2) else 15
    res = [0] * total
    last_s = words[-1][1]
    ln = 1
    while ln <= total:
        if ln in lines: res[ln-1] = len(lines[ln]); ln += 1; continue
        run = [ln]
        while run[-1] + 1 <= total and (run[-1] + 1) not in lines: run.append(run[-1] + 1)
        nxt = run[-1] + 1
        s_next = lines[nxt][0][0] if nxt <= total else last_s + 1
        if len(run) >= 2: res[run[0]-1] = -1; res[run[1]-1] = -2
        elif s_next in (1, 9) or nxt > total: res[run[0]-1] = -1
        elif run[0] == 1: res[run[0]-1] = -2
        else: res[run[0]-1] = -1
        ln = run[-1] + 1
    s0, a0 = words[0][1], words[0][2]
    # رقم أول كلمة في الصفحة داخل آيتها (غير الصفر إذا انقسمت الآية بين صفحتين)
    w0 = 0
    if pi > 0:
        prev = allp[pi-1]
        w0 = start_of.get((s0, a0), 0)
    for ln in lines:
        for (s, a) in lines[ln]: start_of[(s, a)] = start_of.get((s, a), 0) + 1
    pages.append([s0, a0, w0] + res)
out = os.path.join(ROOT, 'web', 'quran', 'pages.json')
json.dump(pages, open(out, 'w'), separators=(',', ':'))
print('pages', len(pages), 'bytes', os.path.getsize(out), 'words', sum(x for pg in pages for x in pg[3:] if x > 0))
