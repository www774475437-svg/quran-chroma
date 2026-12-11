"""يجلب التفسير الميسر وترجمة Saheeh وترجمة الكلمات لكل سورة، لتجهيز جدول مطابقة العبارات."""
import json, os, time, urllib.request
def get(url, tries=5):
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "quran-chroma-build", "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except Exception as e:
            err = e; time.sleep(3 + 3*k)
    raise err
os.makedirs("out", exist_ok=True)
for s in range(1, 115):
    j = get("https://api.alquran.cloud/v1/surah/%d/editions/ar.muyassar,en.sahih" % s)
    eds = {d["edition"]["identifier"]: [a["text"] for a in d["ayahs"]] for d in j["data"]}
    wbw = {}
    page = 1
    while True:
        q = get("https://api.quran.com/api/v4/verses/by_chapter/%d?words=true&per_page=50&page=%d&language=en&word_fields=text_uthmani" % (s, page))
        for v in q["verses"]:
            wbw[v["verse_number"]] = [[w.get("text_uthmani", ""), (w.get("translation") or {}).get("text", "")] for w in v["words"] if w.get("char_type_name") == "word"]
        nxt = (q.get("pagination") or {}).get("next_page")
        if not nxt: break
        page = nxt
    json.dump({"tafsir": eds["ar.muyassar"], "trans": eds["en.sahih"], "wbw": [wbw.get(i+1, []) for i in range(len(eds["en.sahih"]))]}, open("out/%d.json" % s, "w"), ensure_ascii=False, separators=(",", ":"))
    print(s, len(eds["en.sahih"]), flush=True)
    time.sleep(0.4)
