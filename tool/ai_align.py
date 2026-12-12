"""تقسيم العبارات بالذكاء الاصطناعي (Gemini): لكل آية، ولكل موضع قصّ بين كلمتين، كم كلمة من التفسير أو الترجمة تخص ما قبله.
المخرج: web/align-ai/<الإصدار>/<السورة>.json  وصيغة كل آية: [عدد كلمات النص، ثم ن-1 حدّاً]
يعمل على دفعات ويحفظ ما أنجزه، ويتوقف بهدوء عند حدّ الاستعمال اليومي ليكمل في الدورة التالية."""
import json, os, re, sys, time, urllib.request, urllib.error

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "web")
KEY = os.environ.get("GEMINI_API_KEY", "")
GROUPS = [["ar.muyassar", "en.sahih"], ["ar.jalalayn", "en.hilali"], ["en.pickthall", "en.yusufali"], ["fr.hamidullah", "ur.jalandhry"],
          ["id.indonesian", "tr.diyanet"], ["ru.kuliev", "ms.basmeih"], ["de.bubenheim", "es.cortes"], ["bn.bengali"]]
_ENV = (os.environ.get("EDITIONS") or "auto").strip()
EDITIONS = GROUPS[0] if _ENV == "auto" else _ENV.split(",")
BUDGET = float(os.environ.get("MINUTES", "40")) * 60
MODELS = ["gemini-flash-lite-latest", "gemini-flash-latest"]
ORDER = list(range(78, 115)) + [1] + list(range(2, 78))
T0 = time.time()
STOP = False

def http(url, body=None, tries=4, timeout=180):
    for k in range(tries):
        try:
            req = urllib.request.Request(url, data=json.dumps(body).encode() if body else None,
                                         headers={"Content-Type": "application/json", "User-Agent": "quran-chroma-build"})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 429: raise
            if e.code in (500, 502, 503, 504) and k < tries - 1: time.sleep(8 * (k + 1)); continue
            raise RuntimeError("HTTP %d: %s" % (e.code, e.read()[:300]))
        except Exception:
            if k == tries - 1: raise
            time.sleep(6 * (k + 1))

_texts = {}
def texts(s):
    k = (s, ",".join(EDITIONS))
    if k not in _texts:
        j = http("https://api.alquran.cloud/v1/surah/%d/editions/%s" % (s, ",".join(EDITIONS)))
        _texts[k] = {d["edition"]["identifier"]: [a["text"] for a in d["ayahs"]] for d in j["data"]}
    return _texts[k]

def app_words(v):
    W = v.replace(" ", " ").split()
    if W and re.fullmatch(r"[٠-٩۰-۹0-9۝]+", W[-1]): W = W[:-1]
    return W

PROMPT = """You align Quran verses with a parallel text (a translation or an Arabic tafsir) phrase by phrase.
For every verse you get the Arabic words numbered from 0, and for each named text its words numbered from 0.
For each text return "cuts": exactly n-1 integers (n = number of Arabic words). cuts[k] is the number of words at the start of that text that express Arabic words 0..k, so the rest of the text belongs to Arabic words k+1 onward.
Rules: cuts are non-decreasing, between 0 and the text's word count. Keep explanatory words, brackets and commentary with the Arabic phrase they explain. When the text reorders meaning, pick the split a careful human editor would pick so each piece reads naturally beside its Arabic phrase. Never split inside [...] or (...).
Answer only JSON: {"verses":[{"a":<verse number>,"texts":{"<text name>":[cuts...]}}]}"""

THINK = {"thinkingBudget": 0}

def ask(batch, model):
    parts = []
    for a, W, T in batch:
        parts.append("Verse %d\nArabic: %s" % (a, " ".join("%d:%s" % (i, w) for i, w in enumerate(W))))
        for ed, words in T.items():
            parts.append("%s: %s" % (ed, " ".join("%d:%s" % (i, w) for i, w in enumerate(words))))
        parts.append("")
    body = {"contents": [{"role": "user", "parts": [{"text": PROMPT + "\n\n" + "\n".join(parts)}]}],
            "generationConfig": {"temperature": 0, "responseMimeType": "application/json"}}
    url = "https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s" % (model, KEY)
    # Fast answers: no long "thinking" (it made each request time out). If the
    # model does not know the setting, ask again without it.
    global THINK
    if THINK:
        body["generationConfig"]["thinkingConfig"] = THINK
    try:
        j = http(url, body, tries=2, timeout=120)
    except RuntimeError as e:
        if THINK and "HTTP 400" in str(e):
            print("model refused the speed setting; asking without it"); THINK = None
            body["generationConfig"].pop("thinkingConfig", None)
            j = http(url, body, tries=2, timeout=150)
        else:
            raise
    txt = "".join(p.get("text", "") for p in j["candidates"][0]["content"]["parts"])
    return json.loads(txt)

def clean(c, n, m):
    if not isinstance(c, list) or len(c) != n - 1: return None
    out, prev = [], 0
    for x in c:
        if not isinstance(x, (int, float)): return None
        x = int(max(prev, min(m, x))); out.append(x); prev = x
    return out

def main():
    if not KEY: sys.exit("GEMINI_API_KEY missing")
    done_any = 0; mi = 0
    for s in ORDER:
        q = json.load(open(os.path.join(ROOT, "quran", "%d.json" % s), encoding="utf8"))
        outs = {}
        for ed in EDITIONS:
            p = os.path.join(ROOT, "align-ai", ed, "%d.json" % s)
            outs[ed] = json.load(open(p)) if os.path.exists(p) else {}
        todo = [i + 1 for i, v in enumerate(q) if len(app_words(v)) >= 2 and any(str(i + 1) not in outs[ed] for ed in EDITIONS)]
        if not todo: continue
        tx = texts(s)
        i = 0
        while i < len(todo):
            if time.time() - T0 > BUDGET: print("time budget reached"); return done_any
            batch, words = [], 0
            while i < len(todo) and len(batch) < 8 and words < 520:
                a = todo[i]; W = app_words(q[a - 1]); T = {ed: tx[ed][a - 1].split() for ed in EDITIONS}
                batch.append((a, W, T)); words += len(W) + sum(len(x) for x in T.values()); i += 1
            try:
                res = ask(batch, MODELS[mi])
            except urllib.error.HTTPError as e:
                if e.code == 429:
                    if mi + 1 < len(MODELS): mi += 1; i -= len(batch); print("switching model:", MODELS[mi]); time.sleep(20); continue
                    global STOP
                    STOP = True; print("daily limit reached; will continue next run"); return done_any
                raise
            except Exception as e:
                print("batch failed:", s, [b[0] for b in batch], str(e)[:200]); time.sleep(5); continue
            if isinstance(res, list): res = {"verses": res}
            if not isinstance(res, dict): res = {}
            got = {}
            for v in res.get("verses", []) or []:
                if not isinstance(v, dict): continue
                try: got[int(v.get("a", -1))] = v.get("texts", {}) if isinstance(v.get("texts", {}), dict) else {}
                except Exception: pass
            for a, W, T in batch:
                r = got.get(a) or {}
                for ed in EDITIONS:
                    try: c = clean(r.get(ed), len(W), len(T[ed]))
                    except Exception: c = None
                    if c is not None: outs[ed][str(a)] = [len(T[ed])] + c; done_any += 1
            for ed in EDITIONS:
                d = os.path.join(ROOT, "align-ai", ed); os.makedirs(d, exist_ok=True)
                json.dump(dict(sorted(outs[ed].items(), key=lambda kv: int(kv[0]))), open(os.path.join(d, "%d.json" % s), "w"), separators=(",", ":"))
            print("surah", s, "verses", [b[0] for b in batch][0], "-", [b[0] for b in batch][-1], "ok")
            time.sleep(4.5)
    print("ALL DONE"); return done_any

if __name__ == "__main__":
    if _ENV != "auto":
        main()
    else:
        # الإصدارات كلها بالترتيب: كل مجموعة تكمل مرورها على القرآن ثم تبدأ التالية، والأخطاء القليلة تُعاد في الدورات اللاحقة
        for g in GROUPS:
            EDITIONS = g
            print("== editions:", ",".join(g))
            main()
            if STOP or time.time() - T0 > BUDGET: break
