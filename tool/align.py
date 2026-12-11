"""يجهّز جدول مطابقة العبارات: لكل موضع قصّ بين كلمتين في الآية، أين يُقصّ التفسير الميسر والترجمة الإنجليزية.
المدخل: مجلد النصوص (ناتج fetch_texts.py) ونص المصحف في web/quran. المخرج: web/align/<سورة>.json
كل آية: [عدد كلمات الترجمة، عدد كلمات التفسير، حدود الترجمة (ن-1)، حدود التفسير (ن-1)]"""
import json, os, re, sys

SRC = sys.argv[1] if len(sys.argv) > 1 else "out"
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "web")

STOP = set("""the of and to in a an is are was were be been will shall would should have has had who whom whose those these this that they them their
he him his she her it its we us our you your i me my for with on upon at by from into as or nor not no but so then when if which what there here
do does did o indeed all any some than more most over about up out also only very just while until because can may might must said say says
among between before after against through unto""".split())

def en_tok(w):
    w = re.sub(r"[^a-z']", "", w.lower())
    for suf in ("ings", "ing", "edly", "ed", "es", "s", "ly"):
        if len(w) > len(suf) + 2 and w.endswith(suf):
            w = w[: -len(suf)]; break
    return w

def en_sim(a, b):
    if not a or not b: return 0.0
    if a == b: return 1.0
    if len(a) >= 4 and len(b) >= 4 and (a.startswith(b[:4]) or b.startswith(a[:4])): return 0.7
    return 0.0

MARKS = re.compile(r"[ؐ-ًؚ-ٰٟۖ-ۭـ]")
def ar_skel(w):
    w = MARKS.sub("", w).replace("\u0671", "ا")
    w = re.sub(r"[^\u0621-\u064a]", "", w)
    if re.fullmatch(r"[وفبتك]?(ا|ل)?لله", w) or w in ("اللهم",): return "الله"
    if len(w) > 4: w = re.sub(r"^[وف]?(ال|لل|بال|كال)", "", w)
    elif len(w) > 3: w = re.sub(r"^ال", "", w)
    w = re.sub(r"[اأإآءؤئىيوة]", "", w)
    return w

def lcs(a, b):
    if not a or not b: return 0
    prev = [0] * (len(b) + 1)
    for ch in a:
        cur = [0]
        for j, d in enumerate(b):
            cur.append(prev[j] + 1 if ch == d else max(prev[j + 1], cur[j]))
        prev = cur
    return prev[-1]

def ar_sim(a, b):
    if len(a) < 2 or len(b) < 2: return 0.0
    if a == b: return 1.0
    l = lcs(a, b)
    r = l / max(len(a), len(b))
    if l >= 3 and r >= 0.75: return 0.8
    if l >= 2 and (a in b or b in a) and min(len(a), len(b)) >= 2 and r >= 0.6: return 0.6
    return 0.0

def viterbi(n, m, lex, centers, alpha, stay=0.2):
    """يسند كل كلمة من النص (m) إلى كلمة من الآية (n) إسناداً متصاعداً لا يرجع إلى الخلف.
    المطابقة تُحسب كاملة عند الدخول إلى كلمة الآية فقط، حتى لا تجمع كلمة واحدة متكررة (مثل «الذين») كل ما بعدها."""
    NEG = -1e9
    sc = alpha * min(1.0, 12.0 / m)   # في النص الطويل يضعف أثر الموضع حتى لا يغلب المطابقة اللفظية
    pr = lambda p, j: -sc * abs((p + 0.5) / m - centers[j])
    best = [[NEG] * n for _ in range(m)]
    back = [[0] * n for _ in range(m)]
    for j in range(n): best[0][j] = lex[0][j] + pr(0, j)
    for p in range(1, m):
        run, arg = NEG, 0
        for j in range(n):
            stay_sc = best[p - 1][j] + stay * lex[p][j]
            if run + lex[p][j] > stay_sc: best[p][j] = run + lex[p][j] + pr(p, j); back[p][j] = arg
            else: best[p][j] = stay_sc + pr(p, j); back[p][j] = j
            if best[p - 1][j] > run: run, arg = best[p - 1][j], j
    j = max(range(n), key=lambda x: best[m - 1][x])
    a = [0] * m
    for p in range(m - 1, -1, -1):
        a[p] = j; j = back[p][j]
    return a

def bounds_from(a, n, m):
    out = []
    for i in range(1, n):
        b = m
        for p in range(m):
            if a[p] >= i: b = p; break
        out.append(b)
    return out

PUNCT_EN = re.compile(r"[,;:.!?\u2014\-]\W*$")
PUNCT_AR = re.compile(r"[،؛:.!؟]\W*$")
LEAD_EN = set("and or but so then the a an of to in for with who whom which that not nor when if indeed o upon on from by as while until because yet".split())
LEAD_AR = set("و ف ثم او أو ولا لا ما من في على الى إلى ان أن إن قد لم لن هو هي الذي التي الذين بل حتى اذا إذا لكن ولكن كما عن مع".split())

def gap_bounds(a, n, m, lex, toks, punct, lead, thr):
    """حدّ كل عبارة: بعد آخر كلمة مطابقة للعبارة السابقة وقبل أول كلمة مطابقة للتالية.
    ما بينهما (شرح أو حروف ربط) يُقطع عند آخر علامة ترقيم فيه، وإلا فتنتقل حروف الربط إلى العبارة التالية."""
    strong = [lex[p][a[p]] >= thr for p in range(m)]
    out = []
    for i in range(1, n):
        lo = out[-1] if out else 0
        first_right = next((p for p in range(m) if a[p] >= i and strong[p]), None)
        hi = first_right if first_right is not None else m
        last_left = max([p for p in range(hi) if a[p] < i and strong[p]] or [-1])
        left = max(lo, last_left + 1)
        if first_right is None:
            # لا مطابقة في العبارة التالية: أول علامة ترقيم بعد آخر مطابقة سابقة، وإلا موضع الإسناد
            x = next((p + 1 for p in range(max(left - 1, 0), m - 1) if punct.search(toks[p])), None)
            if x is None: x = next((p for p in range(m) if a[p] >= i), m)
        else:
            cands = [y for y in range(left, hi + 1) if y > 0 and punct.search(toks[y - 1])]
            if cands: x = cands[-1]
            else:
                x = hi
                while x - 1 >= left and not strong[x - 1] and lead(toks[x - 1]): x -= 1
        out.append(max(lo, min(x, m)))
    return out

def align_trans(glosses, R):
    n, m = len(glosses), len(R)
    if n < 2 or m < 1: return [min(m, 1)] * max(0, n - 1)
    G = [[en_tok(t) for t in re.sub(r"[()\[\]]", " ", g).split()] for g in glosses]
    G = [[t for t in g if t] for g in G]
    Rt = [en_tok(w) for w in R]
    lens = [max(1, len(g)) for g in G]; tot = sum(lens); acc = 0; centers = []
    for L in lens: centers.append((acc + L / 2) / tot); acc += L
    lex = [[0.0] * n for _ in range(m)]
    for p in range(m):
        w = 0.25 if (Rt[p] in STOP or len(Rt[p]) < 3) else 1.0
        for j in range(n):
            s = max([en_sim(Rt[p], g) for g in G[j]] or [0.0])
            lex[p][j] = s * w
    a = viterbi(n, m, lex, centers, 1.6)
    b = gap_bounds(a, n, m, lex, R, PUNCT_EN, lambda t: en_tok(t) in LEAD_EN or t.startswith("["), 0.6)
    # لا قصّ داخل قوسين مربعين
    for k in range(len(b)):
        lo = b[k - 1] if k else 0
        x = b[k]; depth = 0
        for p in range(x): depth += R[p].count("[") - R[p].count("]")
        if depth > 0:
            y = x
            while y > lo and "[" not in R[y]: y -= 1
            if "[" in R[y] and y >= lo: x = y
        b[k] = max(lo, x)
    return b

def align_tafsir(W, T):
    n, m = len(W), len(T)
    if n < 2 or m < 1: return [min(m, 1)] * max(0, n - 1)
    Ws = [ar_skel(w) for w in W]; Ts = [ar_skel(w) for w in T]
    centers = [(j + 0.5) / n for j in range(n)]
    lex = [[0.0] * n for _ in range(m)]
    for p in range(m):
        for j in range(n):
            lex[p][j] = ar_sim(Ts[p], Ws[j])
    a = viterbi(n, m, lex, centers, 0.5)
    strip = lambda t: MARKS.sub("", re.sub(r"[^\u0621-\u064a\u064b-\u0652]", "", t))
    return gap_bounds(a, n, m, lex, T, PUNCT_AR, lambda t: strip(t) in LEAD_AR, 0.6)

def app_words(verse):
    W = verse.replace(" ", " ").split()
    if W and re.fullmatch(r"[٠-٩۰-۹0-9۝]+", W[-1]): W = W[:-1]
    return W

def map_glosses(W, wbw):
    """يوفّق كلمات نص التطبيق مع كلمات مصدر الترجمة الكلمية إن اختلف العدد (كلمة مفصولة هنا وموصولة هناك)."""
    if len(wbw) == len(W): return [g for _, g in wbw]
    out = []; j = 0
    sk = lambda s: ar_skel(s)
    k = 0
    while k < len(W) and j < len(wbw):
        t = sk(wbw[j][0])
        if k + 1 < len(W) and sk(W[k]) != t and sk(W[k] + W[k + 1]) == t:
            out.append(wbw[j][1]); out.append(""); k += 2; j += 1
        elif j + 1 < len(wbw) and sk(W[k]) == sk(wbw[j][0] + wbw[j + 1][0]) and sk(W[k]) != t:
            out.append(wbw[j][1] + " " + wbw[j + 1][1]); k += 1; j += 2
        else:
            out.append(wbw[j][1]); k += 1; j += 1
    if k == len(W) and j == len(wbw): return out
    return None

def main():
    os.makedirs(os.path.join(ROOT, "align"), exist_ok=True)
    stats = {"ayahs": 0, "nogloss": 0}
    for s in range(1, 115):
        d = json.load(open(os.path.join(SRC, "%d.json" % s), encoding="utf8"))
        q = json.load(open(os.path.join(ROOT, "quran", "%d.json" % s), encoding="utf8"))
        out = {}
        for i, verse in enumerate(q):
            W = app_words(verse); n = len(W)
            if n < 2: continue
            R = d["trans"][i].split(); T = d["tafsir"][i].split()
            G = map_glosses(W, d["wbw"][i])
            stats["ayahs"] += 1
            if G is None:
                stats["nogloss"] += 1
                br = [round(len(R) * k / n) for k in range(1, n)]
            else:
                br = align_trans(G, R)
            bt = align_tafsir(W, T)
            out[str(i + 1)] = [len(R), len(T)] + br + bt
        json.dump(out, open(os.path.join(ROOT, "align", "%d.json" % s), "w"), separators=(",", ":"))
    print(stats)

if __name__ == "__main__":
    main()
