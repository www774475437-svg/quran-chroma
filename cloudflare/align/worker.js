// تقسيم العبارات بالذكاء الاصطناعي (Gemini) على Cloudflare — مصدر واحد يقرأ منه «القرآن كروما» و«تبيان القرآن».
// لكل آية، ولكل موضع قصّ بين كلمتين: كم كلمة من التفسير أو الترجمة تخص ما قبله.
// يعمل كل دقيقة على دفعات صغيرة، ويحفظ النتائج في R2 (align-ai/<الإصدار>/<السورة>.json):
//   لكل آية [عدد كلمات النص، ثم ن-1 حدًّا]، وبجانبها قوائم: _weak (النموذج الأخف) _l3 (Flash Lite) _b3 و _best (أقوى نموذج) _na (لا نص لها أو أطول من الحد).
//   الجواب الذي يجعل الآية الطويلة عبارة واحدة يُرفض، وما قُبل منه قديماً («مسطّح») يُعاد. والآية التي رُفض جوابها تُعاد وحدها في طلب.
// ثلاثة مسارات تعمل معاً، كلٌّ بنموذجه وحدّه اليومي المجاني، وتمرّ على الطابور QUEUE بالترتيب:
//   gemma: يملأ الآيات الناقصة سريعاً (ضعيف، يظهر أصفر)   lite: Flash Lite يعيد ما قسّمه الأضعف ويكمل الناقص   best: أقوى نموذج يراجع الكل
// خطأ الخادم (503 وأمثاله) لا يُحسب على الآية: ينتظر المسار ثم يعيد، ولا تُترك آية إلا إذا أجاب النموذج جواباً لا يصلح ثلاث مرات.
//   GET /status                      → الحال: لكل نص كم قُسّم وكم راجعه كل نموذج، وموضع كل مسار
//   GET /align-ai/index.json         → قائمة النصوص المتاحة وأعدادها (للتطبيقين)
//   GET /align-ai/prepare/<الإصدار>  → يجهّز نصوص إصدار من مكتبة تبيان (دفعة في كل طلب)
//   GET /align-ai/<الإصدار>/<س>.json → النتيجة (يقرؤها التطبيق والموقع)

const VERSION = 7; // تغييره يعيد مساري lite و gemma إلى أول المصحف (و best يكمل من موضعه ثم يمرّ مرة ثانية)
const SITE = 'https://chromaquran.com';
// نصوص التفاسير التي ليست في alquran.cloud تُقرأ من مكتبة «تبيان القرآن» نفسها (قراءة فقط)، فيطابق عدد الكلمات ما يعرضه التطبيق
const TB_LIB = 'https://raw.githubusercontent.com/www774475437-svg/smart-mushaf/library/';
const AYAHS = [7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85, 54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13, 14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42, 29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6];

// «المختصر في التفسير» بلغات مكتبة تبيان (اللغات التي تُكتب بلا مسافات كالصينية واليابانية والتايلندية والخميرية لا تصلح لهذه الطريقة)
const MK = ['en', 'id', 'tr', 'fr', 'bn', 'fa', 'ru', 'es', 'hi', 'ps', 'uz', 'ku', 'az', 'ta', 'ml', 'te', 'it', 'bs', 'sr', 'tl', 'vi', 'ky', 'ug', 'as', 'si', 'ff'];
// الإصدار ← ملفه في مكتبة تبيان (قائمة من 6236 نصاً، نصّ لكل آية)
const TB = { 'ar.mukhtasar': 'mukhtasar', 'ar.saadi': 'tafsir/tafsir_saadi', 'ar.zamanin': 'zamanin', 'ar.samani': 'samani', 'ar.baghawi': 'tafsir/tafsir_baghawi', 'tr.ibnkathir': 'ik_tr' };
for (const l of MK) TB[l + '.mukhtasar'] = 'mk_' + l;
// تفاسير طويلة: لا يدخلها النموذج الأخف (طلبه صغير)
const LONG = new Set(['ar.saadi', 'ar.zamanin', 'ar.samani', 'ar.baghawi']);
const chunk = (A, k) => { const o = []; for (let i = 0; i < A.length; i += k) o.push(A.slice(i, i + k)); return o; };

// الطابور بالترتيب: نصوص كل مجموعة تُرسل معاً في الطلب الواحد.
// لإضافة نص: أضف مجموعته في موضعها هنا (واسم ملفه في TB إن كان من مكتبة تبيان). لا تغيّر المجموعة الأولى.
const QUEUE = [
  ['ar.muyassar', 'en.sahih', 'ur.jalandhry', 'id.indonesian', 'fr.hamidullah'],
  // التفاسير العربية
  ['ar.jalalayn'], ['ar.mukhtasar'], ['ar.saadi'], ['ar.zamanin'], ['ar.samani'], ['ar.baghawi'],
  // الترجمات، الأكثر استعمالاً أولاً
  ['tr.diyanet', 'bn.bengali', 'ru.kuliev', 'ms.basmeih', 'ha.gumi'],
  ['de.bubenheim', 'es.cortes', 'hi.hindi', 'sw.barwani', 'en.hilali'],
  ['pt.elhayek', 'so.abduh', 'uz.sodik', 'az.musayev', 'ku.asan'],
  ['it.piccardo', 'sq.nahi', 'ta.tamil', 'ml.abdulhameed', 'tg.ayati'],
  ['nl.keyzer', 'en.pickthall', 'en.yusufali', 'ko.korean', 'sv.bernstrom'],
  ['no.berg', 'pl.bielawskiego', 'ro.grigore', 'cs.hrbek', 'dv.divehi'],
  ['sd.amroti', 'ug.saleh', 'tt.nugman', 'si.naseemismail'],
  // الباقي: «المختصر في التفسير» بلغات مكتبة تبيان، ثم مختصر ابن كثير بالتركية
  ...chunk(MK.map((l) => l + '.mukhtasar'), 2),
  ['tr.ibnkathir'],
];
const ALL_EDS = [...new Set(QUEUE.flat())];

// كل نموذج له حدّ يومي مجاني خاص به؛ إذا انتهى حدّ أحدها انتقل المسار إلى التالي، ثم ينتظر إلى اليوم الجديد.
//   gemma: Gemma (14,400 في اليوم)   lite: Flash Lite (٥٠٠+٥٠٠ في اليوم)   best: أقوى نموذج (٢٠+٢٠ في اليوم، ويسرع وحده إن فُعّل الدفع)
// per: كم نصاً في الطلب.  v/w: أقصى الآيات والكلمات في الطلب (حدّ الكلمات ٩٠٠ هو المجرَّب؛ فالنص الواحد القصير تدخل منه آيات أكثر).  grow: يكبّر الطلب تدريجاً ما دام الجواب سليماً (حتى لا يضيع الحد اليومي الصغير).  hard: أطول آية تُرسل وحدها.
const LANES = [
  { name: 'gemma', models: ['gemma-4-26b-a4b-it', 'gemma-4-31b-it'], mark: null, rank: 0, weak: true, best: false, batches: 3, per: 2, v: 4, w: 360, grow: 1, hard: 700, out: 4096, skipLong: true, hops: 8 },
  { name: 'lite', models: ['gemini-flash-lite-latest', 'gemini-3.1-flash-lite'], mark: '_l3', rank: 2, weak: false, best: false, batches: 2, per: 5, v: 12, w: 900, grow: 1, hard: 4000, out: 4096, hops: 6 },
  { name: 'best', models: ['gemini-flash-latest', 'gemini-3-flash-preview'], mark: '_b3', rank: 3, weak: false, best: true, batches: 1, per: 5, v: 8, w: 900, grow: 1.7, hard: 4000, out: 8192, hops: 6 },
];
const MAX_TEXT = 3500; // نص آية أطول من هذا لا يُقسَّم (يقدّره التطبيق بالطول)
const MAX_FAILS = 3;
const groupsOf = (L) => {
  const G = [];
  for (const g of QUEUE) {
    if (L.skipLong && g.some((ed) => LONG.has(ed))) continue;
    G.push(...chunk(g, L.per));
  }
  return G;
};

const PROMPT = `You align Quran verses with a parallel text (a translation or an Arabic tafsir) phrase by phrase, meaning by meaning.
For every verse you get the Arabic words numbered from 0 (n words), and for each named text its words numbered from 0 (m words).
Split the verse into short meaning units the way a reciter pauses: usually 4 to 6 Arabic words each (never more than 7, at least 2), ending preferably at a waqf mark (ۖ ۗ ۚ ۛ ۘ) or where a sentence or clause ends. For each text return a list of pairs [a, t]:
a = index of the LAST Arabic word of a phrase, t = how many words at the start of the text belong to the verse up to and including that phrase.
Each text segment must carry exactly the meaning of its Arabic phrase, so a viewer reading it under that phrase understands that phrase. Prefer t right after a punctuation mark of the text (, ; : . ، ؛ — ? !) whenever that keeps the meanings matched; never cut a text in the middle of a clause when a nearby punctuation fits.
Rules: a strictly increasing, t non-decreasing, 0 <= t <= m. The last pair must be [n-1, m]. Keep explanatory words, brackets and commentary with the phrase they explain; never split inside [...] or (...).
Answer only JSON: {"verses":[{"a":<verse number>,"texts":{"<text name>":[[a,t],[a,t],...]}}]}`;

// التعليمات القديمة المختصرة: يرجع إليها Gemma إن تكرر بطؤه بالتعليمات الطويلة
const PROMPT_SHORT = `You align Quran verses with a parallel text (a translation or an Arabic tafsir) phrase by phrase.
For every verse you get the Arabic words numbered from 0 (n words), and for each named text its words numbered from 0 (m words).
Split the verse into short meaning units of about 4 to 6 Arabic words. For each text return a list of pairs [a, t]:
a = index of the LAST Arabic word of a phrase, t = how many words at the start of the text belong to the verse up to and including that phrase. Prefer t right after punctuation.
Rules: a strictly increasing, t non-decreasing, 0 <= t <= m. The last pair must be [n-1, m].
Answer only JSON: {"verses":[{"a":<verse number>,"texts":{"<text name>":[[a,t],...]}}]}`;

const CORS = { 'access-control-allow-origin': '*', 'content-type': 'application/json; charset=utf-8' };

function appWords(v) {
  const W = String(v || '').trim().split(/\s+/).filter(Boolean);
  if (W.length && /^[٠-٩۰-۹0-9۝]+$/.test(W[W.length - 1])) W.pop();
  return W;
}
const textWords = (t) => String(t || '').split(/\s+/).filter(Boolean);

async function getJSON(env, key) {
  const o = await env.ALIGN.get(key);
  if (!o) return null;
  try { return await o.json(); } catch (_) { return null; }
}
async function putJSON(env, key, obj) {
  await env.ALIGN.put(key, JSON.stringify(obj), { httpMetadata: { contentType: 'application/json' } });
}

// ما أُنجز للسورة: من R2، وإلا (للميسر والإنجليزية فقط) من ملفات الموقع التي أُنجزت قبل النقل
const SITE_EDS = new Set(['ar.muyassar', 'en.sahih']);
async function loadOut(env, ed, s) {
  let d = await getJSON(env, `align-ai/${ed}/${s}.json`);
  if (!d && SITE_EDS.has(ed)) {
    try {
      const r = await fetch(`${SITE}/align-ai/${ed}/${s}.json`);
      if (r.ok) d = await r.json();
    } catch (_) {}
  }
  return d && typeof d === 'object' && !Array.isArray(d) ? d : {};
}

// نص المصحف للسورة: يُحفظ في R2 أول مرة فلا يُطلب من الموقع كل دقيقة
async function getQuran(env, s) {
  const k = `align-src/quran/${s}.json`;
  let q = await getJSON(env, k);
  if (Array.isArray(q) && q.length === AYAHS[s - 1]) return q;
  q = await (await fetch(`${SITE}/quran/${s}.json`)).json();
  if (!Array.isArray(q) || q.length !== AYAHS[s - 1]) throw new Error('quran ' + s);
  await putJSON(env, k, q);
  return q;
}

// نصوص مكتبة تبيان: يُجلب الملف كله مرة، ويُقسّم سورةً سورة في R2 (align-src/<الإصدار>/<س>.json) على دفعات.
// تُسجَّل المحاولة قبل البدء: إن تعذّر الملف خمس مرات متتالية يُترك هذا النص ولا يعطّل غيره.
async function ensureSrc(env, ed) {
  const path = TB[ed];
  if (!path) return 'ok';
  const mk = `align-src/${ed}/_meta.json`;
  const m = (await getJSON(env, mk)) || { n: 0, tries: 0 };
  if (m.n >= 114) return 'ok';
  if (m.tries >= 5) return 'fail';
  if ((m.lockUntil || 0) > Date.now()) return 'wait';
  m.tries = (m.tries || 0) + 1;
  m.lockUntil = Date.now() + 5 * 60 * 1000;
  await putJSON(env, mk, m);
  const r = await fetch(TB_LIB + path + '.json.gz');
  if (!r.ok) { m.err = 'http ' + r.status; await putJSON(env, mk, m); return 'wait'; }
  const all = JSON.parse(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text());
  if (!Array.isArray(all) || all.length !== 6236) { m.tries = 9; m.err = 'length'; await putJSON(env, mk, m); return 'fail'; }
  let off = 0;
  for (let s = 0; s < m.n; s++) off += AYAHS[s];
  const end = Math.min(114, m.n + 38);
  for (let s = m.n; s < end; s++) {
    await putJSON(env, `align-src/${ed}/${s + 1}.json`, all.slice(off, off + AYAHS[s]).map((x) => String(x || '')));
    off += AYAHS[s];
  }
  m.n = end; m.tries = 0; m.lockUntil = 0; delete m.err;
  await putJSON(env, mk, m);
  return end >= 114 ? 'ok' : 'wait';
}

// نصوص السورة لكل إصدار: من R2، وإلا من alquran.cloud (السورة كاملة مرة واحدة ثم تُحفظ)
async function getTexts(env, eds, s) {
  const out = {}, miss = [];
  for (const ed of eds) {
    const d = await getJSON(env, `align-src/${ed}/${s}.json`);
    if (Array.isArray(d) && d.length === AYAHS[s - 1]) out[ed] = d; else miss.push(ed);
  }
  const cloud = miss.filter((ed) => !TB[ed]);
  if (cloud.length) {
    const tr = await (await fetch(`https://api.alquran.cloud/v1/surah/${s}/editions/${cloud.join(',')}`)).json();
    for (const d of Array.isArray(tr && tr.data) ? tr.data : []) {
      const id = d && d.edition && d.edition.identifier;
      if (!cloud.includes(id) || !Array.isArray(d.ayahs) || d.ayahs.length !== AYAHS[s - 1]) continue;
      const arr = new Array(AYAHS[s - 1]).fill('');
      for (const a of d.ayahs) if (a.numberInSurah >= 1 && a.numberInSurah <= arr.length) arr[a.numberInSurah - 1] = String(a.text || '');
      out[id] = arr;
      await putJSON(env, `align-src/${id}/${s}.json`, arr);
    }
  }
  return out;
}

// يقبل الجواب بصيغتين: أزواج [آخر كلمة في العبارة، عدد كلمات النص حتى هنا] (الجديدة)، أو n-1 رقماً (القديمة).
// من الأزواج يُحسب حدّ كل كلمة بالتقريب بين حدود العبارات، فلا تفشل الآية الطويلة لخطأ في العدّ.
function clean(c, n, m) {
  if (!Array.isArray(c) || n < 2) return null;
  const num = (x) => (typeof x === 'number' && isFinite(x)) || (typeof x === 'string' && x.trim() !== '' && isFinite(+x));
  let cuts = null;
  if (c.length && c.every((x) => Array.isArray(x) && x.length >= 2 && num(x[0]) && num(x[1]))) {
    const P = [[-1, 0]];
    for (const [a0, t0] of c) {
      const a = Math.max(0, Math.min(n - 1, Math.trunc(+a0))), t = Math.max(0, Math.min(m, Math.round(+t0)));
      if (a <= P[P.length - 1][0]) continue;
      P.push([a, Math.max(t, P[P.length - 1][1])]);
    }
    if (P[P.length - 1][0] !== n - 1) P.push([n - 1, m]);
    else P[P.length - 1][1] = m;
    // آية طويلة جاء جوابها عبارة واحدة (أو عبارات قليلة جداً): ليس تقسيماً، فيُرفض ويُعاد
    if (n >= 8 && m >= 8 && P.length - 1 < Math.max(2, Math.ceil(n / 12))) return null;
    cuts = [];
    for (let k = 0; k < n - 1; k++) {
      let r = 1;
      while (P[r][0] < k) r++;
      const [a1, t1] = P[r - 1], [a2, t2] = P[r];
      cuts.push(k === a2 ? t2 : Math.round(t1 + ((t2 - t1) * (k - a1)) / (a2 - a1)));
    }
  } else if (c.length === n - 1 && c.every(num)) cuts = c.map((x) => +x);
  if (!cuts) return null;
  const out = [];
  let prev = 0;
  for (const x of cuts) {
    const v = Math.trunc(Math.max(prev, Math.min(m, x)));
    out.push(v);
    prev = v;
  }
  return out;
}

// أولوية النتائج: ما راجعه أقوى نموذج (٣) ← ما أعاده Flash Lite (٢) ← نتائج Gemini القديمة (١) ← Gemma (٠) ← لا شيء (−١).
// فلا يكتب مسارٌ أضعف فوق ما كتبه مسارٌ أقوى. والآية التي لا نص لها في هذا الإصدار (_na) منتهية (٩).
// تقسيم «مسطّح»: آية طويلة حدودها خط مستقيم، أي أن النموذج أجاب بعبارة واحدة وقُبلت قديماً. تُعدّ غير مقسّمة فتُعاد.
// (ما كُتب منذ هذا الإصدار لا يكون من عبارة واحدة؛ وإن صادف استقامة حدوده عُلّم في _lin)
function flat(e, n) {
  if (!Array.isArray(e) || n < 8 || e.length !== n || !(e[0] >= 8)) return false;
  for (let k = 0; k < n - 1; k++) if (e[k + 1] !== Math.round((e[0] * (k + 1)) / n)) return false;
  return true;
}
// n: عدد كلمات الآية (إن عُرف) لكشف التقسيم المسطّح
function rankOf(O, a, n) {
  if (n && flat(O[String(a)], n) && !(O._lin || []).includes(a)) return -1;
  if ((O._b3 || []).includes(a)) return 3;
  if ((O._l3 || []).includes(a)) return 2;
  if (!(String(a) in O)) return (O._na || []).includes(a) ? 9 : -1;
  return (O._weak || []).includes(a) ? 0 : 1;
}
function setList(O, k, a, on) {
  const S = new Set(O[k] || []);
  if (on) S.add(a); else S.delete(a);
  if (S.size) O[k] = [...S].sort((x, y) => x - y); else delete O[k];
}
function applyOp(O, op) {
  if (op.na) {
    if (String(op.a) in O) return false;
    setList(O, '_na', op.a, true);
    return true;
  }
  const r = rankOf(O, op.a, op.val.length);
  if (r !== 9 && r > op.rank) return false;
  O[String(op.a)] = op.val;
  setList(O, '_na', op.a, false);
  setList(O, '_weak', op.a, !!op.weak);
  setList(O, '_best', op.a, !!op.best);
  setList(O, '_l3', op.a, op.mark === '_l3');
  setList(O, '_b3', op.a, op.mark === '_b3');
  // جواب جديد من عبارتين فأكثر صادف أن حدوده مستقيمة: يُعلَّم حتى لا يُحسب مسطّحاً فيُعاد بلا نهاية
  setList(O, '_lin', op.a, flat(op.val, op.val.length));
  return true;
}
// يُقرأ الملف من جديد قبل الكتابة ثم تُضاف إليه التغييرات، حتى لا يمحو مسارٌ ما كتبه مسارٌ آخر في اللحظة نفسها
async function writeOps(env, ed, s, ops) {
  if (!ops.length) return null;
  const O = await loadOut(env, ed, s);
  for (const op of ops) applyOp(O, op);
  const E = Object.entries(O);
  const sorted = Object.fromEntries([...E.filter(([k]) => /^\d+$/.test(k)).sort((x, y) => +x[0] - +y[0]), ...E.filter(([k]) => !/^\d+$/.test(k))]);
  await putJSON(env, `align-ai/${ed}/${s}.json`, sorted);
  return sorted;
}
// عدّ ملف السورة: [المقسَّم، الضعيف، القديم، Flash Lite، أقوى نموذج، بلا نص، الدقيقة، المسطّح]  (ns: عدد كلمات كل آية)
function census(O, s, ns) {
  const c = [0, 0, 0, 0, 0, 0, Math.floor(Date.now() / 60000), 0];
  for (let a = 1; a <= AYAHS[s - 1]; a++) {
    const r = rankOf(O, a, ns && ns[a - 1]);
    if (r === 9) c[5]++;
    else if (r >= 0) { c[0]++; c[1 + r]++; }
    else if (String(a) in O) c[7]++;
  }
  return c;
}

// جواب النموذج: res (الجواب) أو limit (حدّ اليوم) أو busy (حدّ الدقيقة) أو service (عطل في الخادم: لا يُحسب على الآيات) أو bad (جواب لا يصلح)
async function ask(env, batch, model, L, short) {
  const parts = [];
  for (const [a, W, T] of batch) {
    parts.push(`Verse ${a}\nArabic: ${W.map((w, i) => i + ':' + w).join(' ')}`);
    for (const ed of Object.keys(T)) parts.push(`${ed}: ${T[ed].map((w, i) => i + ':' + w).join(' ')}`);
    parts.push('');
  }
  const body = {
    contents: [{ role: 'user', parts: [{ text: (short ? PROMPT_SHORT : PROMPT) + '\n\n' + parts.join('\n') }] }],
    generationConfig: { temperature: 0, maxOutputTokens: L.out, responseMimeType: 'application/json', thinkingConfig: { thinkingBudget: 0 } },
  };
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_API_KEY}`;
  const post = () => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(45000) });
  let r;
  try {
    r = await post();
    if (r.status === 400) {
      delete body.generationConfig.thinkingConfig;
      r = await post();
    }
    if (r.status === 400) {
      delete body.generationConfig.responseMimeType; // بعض نماذج Gemma لا تقبل وضع JSON
      r = await post();
    }
  } catch (e) {
    return { service: 'no answer' };
  }
  if (r.status === 429) {
    const t = await r.text().catch(() => '');
    return /PerDay|per day|daily/i.test(t) ? { limit: true } : { busy: true }; // حدّ اليوم أم حدّ الدقيقة فقط
  }
  if (r.status === 404) return { limit: true, missing: true }; // النموذج غير متاح: ننتقل إلى التالي
  if (r.status >= 500 || r.status === 401 || r.status === 403 || r.status === 408) return { service: 'gemini ' + r.status };
  if (!r.ok) {
    // مفتاح مرفوض يعود بـ400: عطل لا ذنب للآيات فيه
    const t = await r.text().catch(() => '');
    return /api.?key/i.test(t) ? { service: 'key rejected' } : { bad: 'gemini ' + r.status };
  }
  let j;
  try { j = await r.json(); } catch (_) { return { service: 'cut answer' }; }
  let txt = (j?.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
  const fb = txt.indexOf('{'), ab = txt.indexOf('[');
  const st0 = fb < 0 ? ab : ab < 0 ? fb : Math.min(fb, ab);
  if (st0 > 0) txt = txt.slice(st0);
  txt = txt.replace(/```\s*$/, '').trim();
  // raw: أول الجواب كما جاء، يُحفظ عند الفشل ليُعرف سببه من /status
  const raw = (j?.candidates?.[0]?.finishReason || '') + ' | ' + txt.slice(0, 2500);
  try {
    let res = JSON.parse(txt);
    if (Array.isArray(res)) res = { verses: res };
    if (!res || typeof res !== 'object') return { bad: 'bad json', raw };
    return { res, raw };
  } catch (_) {
    return { bad: 'bad json', raw };
  }
}

const caDay = (now) => new Date(now - 8 * 3600 * 1000).toISOString().slice(0, 10); // يوم كاليفورنيا (يتجدد فيه حدّ Gemini)
const gkey = (g) => g.join('+');

// الانتقال إلى المجموعة التالية؛ وبعد آخر الطابور يعود المسار إلى أوله بعد ست ساعات ليكمل ما تُرك
function nextGroup(st, G, now) {
  let g = G.findIndex((x) => gkey(x) === st.gk) + 1;
  if (g >= G.length) { g = 0; st.sweep = (st.sweep || 0) + 1; st.pausedUntil = now + 6 * 3600 * 1000; st.why = 'sweep'; }
  st.gk = gkey(G[g]); st.idx = 0; st.fails = {}; st.srcErr = 0; st.repass = 0;
}

async function runLane(env, L) {
  if (!env.GEMINI_API_KEY) return L.name + ': no key';
  const key = `align-ai/lane-${L.name}.json`;
  const G = groupsOf(L);
  const st = (await getJSON(env, key)) || { idx: 0, done: 0 };
  const now = Date.now();
  if (st.v !== VERSION) {
    // بداية جديدة: «best» يكمل من موضعه، و«lite» و«gemma» يعودان إلى أول الطابور ليكملا ما تُرك ويعيدا التقسيم المسطّح
    st.v = VERSION; st.gk = gkey(G[0]);
    st.idx = L.name === 'best' ? Math.min(st.idx || 0, 113) : 0;
    st.fails = {}; st.model = 0; st.pausedUntil = 0; st.lockUntil = 0; st.err = 0; st.f = 1; st.srcErr = 0;
    st.repass = 0; st.again = L.name === 'best' ? 1 : 0; // best لم يبدأ من الأول: يمرّ على مجموعته مرة ثانية بعد إتمامها ليعيد ما فاته في أولها
  }
  if (!G.some((x) => gkey(x) === st.gk)) { st.gk = gkey(G[0]); st.idx = 0; st.fails = {}; }
  const day = caDay(now);
  if (st.day !== day) { st.day = day; st.model = 0; st.reqs = 0; st.byModel = {}; if (st.why !== 'sweep') st.pausedUntil = 0; }
  if ((st.pausedUntil || 0) > now || (st.lockUntil || 0) > now) return L.name + ': waiting';
  st.why = '';
  st.lockUntil = now + 55000;
  await putJSON(env, key, st);

  const snapKey = `align-ai/snap-${L.name}.json`;
  let snap = null, snapDirty = false;
  const note = async (ed, s, O, ns) => {
    if (!snap) snap = (await getJSON(env, snapKey)) || {};
    (snap[ed] = snap[ed] || {})[s] = census(O, s, ns);
    snapDirty = true;
  };
  let msg = '';
  try {
    // مصادر نصوص المجموعة (مكتبة تبيان تُجهَّز أول مرة)
    let eds = G.find((x) => gkey(x) === st.gk);
    const ready = [];
    let waiting = false;
    for (const ed of eds) {
      const r = await ensureSrc(env, ed);
      if (r === 'ok') ready.push(ed); else if (r === 'wait') waiting = true;
    }
    if (waiting) msg = 'preparing texts of ' + st.gk;
    else if (!ready.length) { msg = 'no texts for ' + st.gk; nextGroup(st, G, now); }
    else {
      eds = ready;
      // تخطّي السور المكتملة
      let s = 0, q = null, outs = null, todo = [], hops = 0, ns = null;
      const F = () => (st.fails[s] = st.fails[s] || {});
      while (st.idx < 114) {
        s = st.idx + 1;
        q = await getQuran(env, s);
        ns = q.map((v) => appWords(v).length);
        outs = {};
        for (const ed of eds) { outs[ed] = await loadOut(env, ed, s); await note(ed, s, outs[ed], ns); }
        const f = st.fails[s] || {};
        todo = [];
        for (let a = 1; a <= q.length; a++) {
          if ((f[a] || 0) >= MAX_FAILS) continue;
          const want = ns[a - 1] < 2 ? 3 : L.rank; // الآية ذات الكلمة الواحدة لا تحتاج نموذجاً: يكتبها أي مسار
          if (eds.some((ed) => rankOf(outs[ed], a, ns[a - 1]) < want)) todo.push(a);
        }
        if (todo.length) break;
        st.idx++;
        if (++hops >= L.hops) break;
      }
      if (st.idx >= 114) {
        // تُركت آيات (رُفض جوابها ثلاثاً)؟ مرور ثانٍ واحد على المجموعة قبل الانتقال (يأتي غالباً في يوم آخر أو بنموذج آخر)
        const left = Object.values(st.fails || {}).some((F) => Object.values(F).some((n) => n >= MAX_FAILS && n < 99));
        if ((left || st.again) && !st.repass) { st.repass = 1; st.again = 0; st.idx = 0; st.fails = {}; msg = 'second pass on ' + st.gk; }
        else { msg = 'finished ' + st.gk; nextGroup(st, G, now); }
      }
      else if (!todo.length) msg = 'passing complete surahs, now ' + (st.idx + 1);
      else {
        const tx = await getTexts(env, eds, s);
        if (eds.some((ed) => !tx[ed])) {
          // تعذّر جلب نص: يُعاد لاحقاً، وإن تكرر كثيراً تُترك المجموعة إلى المرور التالي
          st.srcErr = (st.srcErr || 0) + 1;
          msg = 'no source text for ' + eds.filter((ed) => !tx[ed]).join(',');
          if (st.srcErr >= 30) nextGroup(st, G, now);
        } else {
          st.srcErr = 0;
          const f = Math.max(0.2, Math.min(L.grow, st.f || 1));
          const maxV = Math.max(1, Math.round(L.v * f)), maxW = Math.round(L.w * f);
          const OPS = {};
          const push = (ed, op) => (OPS[ed] = OPS[ed] || []).push(op);
          let i = 0;
          for (let b = 0; b < L.batches && i < todo.length && Date.now() - now < 30000; b++) {
            const batch = [];
            let words = 0;
            while (i < todo.length && batch.length < maxV) {
              const a = todo[i], W = appWords(q[a - 1]), T = {};
              let w = W.length, stuck = false;
              for (const ed of eds) {
                if (rankOf(outs[ed], a, W.length) >= (W.length < 2 ? 3 : L.rank)) continue;
                const t = textWords(tx[ed][a - 1]);
                if (!t.length || t.length > MAX_TEXT) { if (!(String(a) in outs[ed])) push(ed, { a, na: true }); else stuck = true; continue; }
                if (W.length < 2) { push(ed, { a, val: [t.length], rank: 3, weak: false, best: true, mark: '_b3' }); continue; }
                T[ed] = t; w += t.length;
              }
              if (!Object.keys(T).length) { if (stuck) F()[a] = 99; i++; continue; } // لا نص يُرسل لهذه الآية: لا تُعاد كل دقيقة
              const again = ((st.fails[s] || {})[a] || 0) > 0; // آية رُفض جوابها من قبل: تُعاد وحدها في طلب
              if (again && batch.length) break;
              if (words + w > maxW) {
                if (batch.length) break;
                if (w > L.hard) { F()[a] = 99; i++; continue; } // أطول من طلب هذا المسار: تُترك للمسار الأقوى
              }
              batch.push([a, W, T]); words += w; i++;
              if (again) break;
            }
            if (!batch.length) continue;
            const model = L.models[st.model || 0] || L.models[0];
            st.reqs = (st.reqs || 0) + 1;
            const r = await ask(env, batch, model, L, L.skipLong && (st.err || 0) >= 3);
            if (r.busy) { msg = 'busy ' + model; break; }
            if (r.limit) {
              if ((st.model || 0) + 1 < L.models.length) st.model = (st.model || 0) + 1;
              else { st.model = 0; st.pausedUntil = Date.now() + 60 * 60 * 1000; st.why = 'limit'; } // حدّ اليوم: نعيد المحاولة بعد ساعة
              msg = (r.missing ? 'model missing → ' : 'limit → ') + (L.models[st.model] || L.models[0]);
              break;
            }
            if (r.service) {
              // عطل في خادم النموذج: لا يُحسب على الآيات. ننتظر (دقيقتان ثم تتضاعف حتى نصف ساعة) ونجرّب النموذج الآخر
              st.err = (st.err || 0) + 1;
              st.model = ((st.model || 0) + 1) % L.models.length;
              if (st.err >= 2) { st.pausedUntil = Date.now() + Math.min(30, 2 ** (st.err - 1)) * 60 * 1000; st.why = 'server'; }
              msg = r.service + ' (' + st.err + ')';
              break;
            }
            if (r.bad) {
              // جواب لا يصلح: إن كان الطلب كبيراً نصغّره ونعيد، وإن كان صغيراً حُسبت محاولة على آياته
              msg = r.bad;
              st.bad = { at: new Date().toISOString(), surah: s, verses: batch.map((x) => x[0]), texts: Object.keys(batch[0][2]), why: r.bad, answer: r.raw || '' };
              if (batch.length > 2) st.f = Math.max(0.2, f / 2);
              else for (const [a] of batch) F()[a] = (F()[a] || 0) + 1;
              break;
            }
            st.err = 0;
            st.f = Math.min(L.grow, f + 0.1);
            const got = {};
            for (const v of Array.isArray(r.res.verses) ? r.res.verses : []) {
              if (v && typeof v === 'object') got[parseInt(v.a, 10)] = v.texts && typeof v.texts === 'object' ? v.texts : {};
            }
            const refused = [];
            for (const [a, W, T] of batch) {
              const g = got[a] || {};
              let ok = true;
              for (const ed of Object.keys(T)) {
                const c = clean(g[ed], W.length, T[ed].length);
                if (c) push(ed, { a, val: [T[ed].length, ...c], rank: L.rank, weak: L.weak, best: L.best, mark: L.mark });
                else { ok = false; refused.push(a + ' ' + ed); }
              }
              const bm = ((st.byModel = st.byModel || {})[model] = st.byModel[model] || { ok: 0, refused: 0 });
              if (ok) bm.ok++; else bm.refused++;
              if (ok) { delete F()[a]; st.done = (st.done || 0) + 1; st.days = st.days || {}; st.days[day] = (st.days[day] || 0) + 1; }
              else F()[a] = (F()[a] || 0) + 1;
            }
            if (refused.length) st.bad = { at: new Date().toISOString(), surah: s, verses: batch.map((x) => x[0]), texts: Object.keys(batch[0][2]), why: 'refused ' + refused.slice(0, 12).join(', '), answer: r.raw || '' };
            msg = st.gk.split('+')[0] + ' surah ' + s + ' verses ' + batch[0][0] + '-' + batch[batch.length - 1][0] + (refused.length ? ' (refused ' + refused.length + ')' : '');
          }
          for (const ed of eds) {
            const O = await writeOps(env, ed, s, OPS[ed] || []);
            if (O) await note(ed, s, O, ns);
          }
          if (!msg) msg = st.gk.split('+')[0] + ' surah ' + s;
        }
      }
    }
  } catch (e) {
    msg = 'error ' + String(e && e.message || e).slice(0, 200);
  }
  try { if (snapDirty) await putJSON(env, snapKey, snap); } catch (_) {}
  if (st.days) { const K = Object.keys(st.days).sort(); while (K.length > 10) delete st.days[K.shift()]; }
  st.lockUntil = 0;
  st.last = msg;
  st.at = new Date().toISOString();
  await putJSON(env, key, st);
  return L.name + ': ' + msg;
}

// الحال لكل نص: يُجمع من لقطات المسارات الثلاثة (لكل سورة أحدث لقطة)
async function progress(env) {
  const snaps = await Promise.all(LANES.map((L) => getJSON(env, `align-ai/snap-${L.name}.json`)));
  const eds = {};
  for (const ed of ALL_EDS) {
    const t = { split: 0, weak: 0, old: 0, lite: 0, best: 0, flat: 0, none: 0, surahs: 0 };
    for (let s = 1; s <= 114; s++) {
      let c = null;
      for (const S of snaps) { const x = S && S[ed] && S[ed][s]; if (x && (!c || x[6] > c[6])) c = x; }
      if (!c) continue;
      t.surahs++; t.split += c[0]; t.weak += c[1]; t.old += c[2]; t.lite += c[3]; t.best += c[4]; t.none += c[5]; t.flat += c[7] || 0;
    }
    if (t.surahs) eds[ed] = t;
  }
  return eds;
}
async function statusJSON(env) {
  const lanes = {};
  for (const L of LANES) {
    const t = (await getJSON(env, `align-ai/lane-${L.name}.json`)) || {};
    lanes[L.name] = {
      group: t.gk || '', surah: (t.idx || 0) + 1, model: L.models[t.model || 0] || L.models[0], done: t.done || 0, requestsToday: t.reqs || 0, perDay: t.days || {}, byModelToday: t.byModel || {}, secondPass: !!t.repass,
      sweep: t.sweep || 0, waiting: (t.pausedUntil || 0) > Date.now() ? { until: new Date(t.pausedUntil).toISOString(), why: t.why || '' } : null,
      failed: Object.entries(t.fails || {}).flatMap(([x, F]) => Object.entries(F).filter(([, n]) => n >= MAX_FAILS && n < 99).map(([a]) => x + ':' + a)), last: t.last, at: t.at, lastBad: t.bad || null,
    };
  }
  const src = {};
  for (const ed of Object.keys(TB)) { const m = await getJSON(env, `align-src/${ed}/_meta.json`); if (m) src[ed] = m.n >= 114 ? 'ready' : m.tries >= 5 ? 'failed' : 'preparing ' + m.n + '/114'; }
  return { version: VERSION, now: new Date().toISOString(), key: !!env.GEMINI_API_KEY, verses: 6236, note: 'counts cover the surahs the lanes have passed since their last restart; none = verses with no text in that edition; flat = long verses whose old answer was one phrase only (not counted as split, redone by the lanes)', editions: await progress(env), queue: QUEUE, lanes, sources: src };
}

// ===== مقاطع الناس للعامة: تُحفظ في R2 (videos/<السنة-الشهر>/<الرقم>.mp4)، عشرة مقاطع في اليوم لكل شخص =====
const FB_PROJECT = 'quran-chroma';
// الحدّ اليومي يضبطه المطوّر (meta/config.daily)، والأصل خمسة. يُقرأ كل خمس دقائق
let V_D = 5, V_DAT = 0;
async function vDaily() {
  if (Date.now() - V_DAT > 300e3) { try { const r = await fetch(`https://firestore.googleapis.com/v1/projects/quran-chroma/databases/(default)/documents/meta/config`); const n = r.ok ? fsVal(((await r.json()).fields || {}).daily || {}) : ''; V_D = Math.max(1, Math.min(10, +n || 5)); V_DAT = Date.now(); } catch (_) {} }
  return V_D;
}
const V_MAX = 40 * 1048576;
let JWKS = null, JWKS_AT = 0;
const b64uStr = (s) => atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
const b64uBytes = (s) => Uint8Array.from(b64uStr(s), (c) => c.charCodeAt(0));
// يتحقق من دخول المستخدم بحسابه في Firebase (توقيع Google)
async function verifyFb(token, proj = FB_PROJECT) {
  try {
    const [h, p, sg] = String(token || '').split('.');
    const hdr = JSON.parse(b64uStr(h)), pl = JSON.parse(b64uStr(p));
    if (pl.aud !== proj || pl.iss !== 'https://securetoken.google.com/' + proj || !pl.sub || pl.exp * 1000 < Date.now()) return null;
    if (!JWKS || Date.now() - JWKS_AT > 3600e3) {
      JWKS = (await (await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')).json()).keys;
      JWKS_AT = Date.now();
    }
    const jwk = JWKS.find((k) => k.kid === hdr.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64uBytes(sg), new TextEncoder().encode(h + '.' + p));
    return ok ? pl : null;
  } catch (_) {
    return null;
  }
}
// بصمات تلاوة الشيخ يحيى الحجوري (من «مداد»)، لا يُقبل رفع غيرها
const AUDIO_SHA = {"audio/hajuri/001.mp3":"5c72e7f308e9a0ade389ad5a2551e1f3728a03a4326befcdd5632a8b4c682105","audio/hajuri/002.mp3":"24aeb25af3dfec4ff956e7dd8c710a0f90f7f928a702b719b1a10d2bb169baca","audio/hajuri/003.mp3":"5dcfc572dd15a295732789ef1f00070863bf8001fecb39151bcd8ceb2bc00ef3","audio/hajuri/004.mp3":"5796247d3f5a25890259f68e2ccd2418bacb81bd088cd93338b613d77c994a4c","audio/hajuri/005.mp3":"82b035f6883ddf0ca0880da8f19a9189ff21e7d11a286b198e29e4722d8336ac","audio/hajuri/006.mp3":"380bc3e2def18206faac724f4b88dbfba5d831019fc8a0e96d68a3ffcb42f56c","audio/hajuri/007.mp3":"8eadb59adc2f30863bf09780a50e21bcea6a080d924446d37ce38446c61f77b3","audio/hajuri/008.mp3":"b931b7ecf03a7ee1b5d763fe9c7bafd179ee57725e742a7d54865f327482a71c","audio/hajuri/009.mp3":"ea9b5a40f46b3622bbcb8b4afc89c78281e3f239b010b9beec62847a8674ef2a","audio/hajuri/010.mp3":"39cbc9d58e8484fd4e197163edf8e820f3e9f82b9805a3ab3c4f90bacb1f4ffc","audio/hajuri/011.mp3":"3fe093d38813cf3be6db36a302811c30e7040bf4eab847aab2fa596f9f74178f","audio/hajuri/012.mp3":"6c16682edd8cf4992bdb16532b49f816133f066a8efe1a8eac27ba6680f39e14","audio/hajuri/013.mp3":"0c0d2347dce74c380e9f933378ac21744ce3fd7a8f06f4cbdb98d541eaed416c","audio/hajuri/014.mp3":"63658a228d80ab4f6357fbe98116b4c6a3b419ba7b61fd1eef810bc33babdccf","audio/hajuri/015.mp3":"cf43f4fde0445f24cc72b8288338cc730b4232a7abcd69aa3f37cb06bd36800c","audio/hajuri/016.mp3":"32c8c1cabf4ed35f4103a7d0481472039f159473ab64a2c079967b4a8109c696","audio/hajuri/017.mp3":"585cb8b3e063fd90adc1cdfc8112de236ab5b4f1e36c54871a23336a3d05b382","audio/hajuri/018.mp3":"39c59860ccdc5522808604a3e9175aeaa93ccd7f819ba39bd9ee03a3784a9733","audio/hajuri/019.mp3":"633371f3608c58e2ce9524a9d23b8f8469f281b088e40bac9b4715c0193c1562","audio/hajuri/020.mp3":"2c3a1466c5909a424789407d8ae62cd1f2bc8eb3060f32a5a41e46092b0fe344","audio/hajuri/021.mp3":"bf2656d8fc199a4e51dbf15b11e3cb44b7d0c32063b550f6d97a9dac4163f4f1","audio/hajuri/022.mp3":"2fcf0385bcd95d85920b53a57840b53721090b4dbd52aa584abecd821389242f","audio/hajuri/023.mp3":"593d66c8926728226dc0aeec8a4599886f87f176199decc3fecc123f74c2c4d2","audio/hajuri/024.mp3":"f32eb7cb0726056c4750134180009085d204a92753d405ae5a90f63191f150f5","audio/hajuri/025.mp3":"298cd273d7122d00c65e78f62a7467acbd8fe05c258960b0d7cba97378eaf20a","audio/hajuri/026.mp3":"5d5d6c407aee689cfaf9691653c26f6b1bdcdfc9c6c34d0095dd17b15afda1b6","audio/hajuri/027.mp3":"747ffe8b661863ee62a034ab822042c4ac5f190eccd86d50d0dd22fc62b72cb9","audio/hajuri/028.mp3":"d7a1ed1aa0472c62acda8d3bb8db8d8035bed98e61954fe478364ec7b067d09d","audio/hajuri/029.mp3":"86f42b75d039d852731f749b29eff3bc714811f2880311fded21cc2329e2d28d","audio/hajuri/030.mp3":"6ca3eda63b4087b90466389be0472f56bac69604dbf637989fcf5531874c6912","audio/hajuri/031.mp3":"b99b4bafa7e19394144be3b0fd51ca34584404af8eaec0dc75a197684b56917e","audio/hajuri/032.mp3":"d8d0ae89dddbc3351b4b3354857e1fdaeea0a3efec71410de55513b3fd8c3afa","audio/hajuri/033.mp3":"3b9f2b104ce9159be6f0a348696b4d9ef63203dd473337915bbe58f0fe12d449","audio/hajuri/034.mp3":"f05ef2ba414e11fc947a2daf45942f4fd59fc2062b1461c4e74554cf6f8b2b0a","audio/hajuri/035.mp3":"fc958cd1d1c42e86fd1ba6a160daa4150068c02bffde828e0e86b0b168dbceb6","audio/hajuri/036.mp3":"6404bf0e55436d3ec6c1accda667111af9d38030a5ec398426a53d7217cddbd7","audio/hajuri/037.mp3":"8cd3b024499c8a871558de1bcd2f3af1db2d7481872daded87fbf29c16f4fba8","audio/hajuri/038.mp3":"c1df4284661a341249e62e54b1f0ce804c5e5f005003b38cdc4bba0ac1d598e3","audio/hajuri/039.mp3":"f91a4ba7e04f6ef262d72749ad1d5a7cc8c548f0cb5c374485f76fe9ef567c57","audio/hajuri/040.mp3":"df885e962bb0f50502c3dc8fd5efa9af164cbc0e71ca8232b693df34f2e6dcaf","audio/hajuri/041.mp3":"f4cfa2f03e49754f8c62b882d7d095c38a270325cc1ea0091201628cefb895da","audio/hajuri/042.mp3":"e836363bb91ce2e57addaa6f3addc8729c6e107994fc25e85c49469265b84373","audio/hajuri/043.mp3":"86ae60dc858acdf9d045dc0df7e619057ab00b434b3bc9d0222bc4d19da77de8","audio/hajuri/044.mp3":"6f2d4ee2bdbce6966e24b64f6275a68ce77afc2ebb369e29c0da03aea7c953b5","audio/hajuri/045.mp3":"99d2724c12b1e23cebb8fc850fcf6b00319de7a04bf032968641c5ccc4a3f698","audio/hajuri/046.mp3":"7d3142b62aa14942b75f3df43483acd53f11c3edab04cacc87905b32ae976393","audio/hajuri/047.mp3":"1aa12edb949ab5d1fdfe4b0de2a715254c5d4b9933c6be2494aa5f9102d4ae24","audio/hajuri/048.mp3":"2c7bf8ab546317ecd1db214d8e49007579f568299453413033d589e95a03b783","audio/hajuri/049.mp3":"96fc37dcfe012ff0f322f27198ade9ae96673aec946cd23f7e4e1f21a9f69bcf","audio/hajuri/050.mp3":"2feac290741fe86ba8009f1546d5383682f2c9f4d4e2e564fd5cba670e4958ce","audio/hajuri/051.mp3":"71af311546a494990a8275b758db766148437aa07da08cace29ec773ecbd3bff","audio/hajuri/052.mp3":"ad65458b67562d93d2b51ab54947aff244b7d08377979206efd4171d49a568f1","audio/hajuri/053.mp3":"d308e38e396cc92f7a22ba1f5575aa43908b4c760d90be4e7bdbe9e43e1a9ded","audio/hajuri/054.mp3":"ac5584d7f22e8030c8c8726f1db35516bbec6cab336f01424c1803d561ff4563","audio/hajuri/055.mp3":"249cadd7a5ec6f0eb69cc9326366ddadc01ec7ac3874d71c992620dbec97c5f9","audio/hajuri/056.mp3":"e4e569e6f65ad0511fa2c2f96af12288ab286371c9f1f99b7be02bbcac696140","audio/hajuri/057.mp3":"4a7f7ffa47cba81711295c02fd3795ef3727108e1e5c4471b10ce43e5f1b8852","audio/hajuri/058.mp3":"ca314870672d65ff8cea23d77fef5b828d5a6f579a7d84082efd21c77df41f79","audio/hajuri/059.mp3":"4db670b4c19d01d74b9475b8c8cf69735c35af1405b7eca6b7637791fe6a5952","audio/hajuri/060.mp3":"5f157824821aa5bf13d1b6945b16e2b287a57f99c22cff84ffde243582950130","audio/hajuri/061.mp3":"db5824c9ddc641d99e3fd580916d00754eacd77ccc492025140898571246c821","audio/hajuri/062.mp3":"160806a477d6d05e96a6eca0d9dfe7f4f10d626803f4df6c3fff06346917dae9","audio/hajuri/063.mp3":"c2562d70bd89911287eb7711733207c942368bafca82179eb34ea361819e719f","audio/hajuri/064.mp3":"49c3213689e895af34efe11dc10b48dac1653184c0557d8c113f150d94586947","audio/hajuri/065.mp3":"4786bd10ae29eafe9dbd3354d3527febe317dd87e56ae65f3ed7d47844e92407","audio/hajuri/066.mp3":"4ad92632661e58f60cdb2bae1b2c9bbcd4509b3bcf6632a0975420ec61b4ff5b","audio/hajuri/067.mp3":"05438f0fc1862dbb03ac5b186bd42ebbcc96954733b0412a2680c5bdc0033ff4","audio/hajuri/068.mp3":"34f8c0a8818bef0bcfcf9504a3c01c0735d42a3eb1c6766170ba5015efcbeab5","audio/hajuri/069.mp3":"eb15b00c4bc1a1e0790d599c722438046cbc3c870d305852d5c408adcbfb26e6","audio/hajuri/070.mp3":"be671289f3a3becddbf9e3b5aef644d24924e8328f4a36976f6de42f0d491a93","audio/hajuri/071.mp3":"1d9575cb30e6c276d17f70b426ef84a3d3754617a9b42300cf7d86a523eeb993","audio/hajuri/072.mp3":"23ce931d0b4693b39edcfb127efe2439de3120078a8ae897d520b63f1079a415","audio/hajuri/073.mp3":"f676a3fd0b509ad964692f072a9f3dc3684fb93c56a3b862326abafad51ce8ef","audio/hajuri/074.mp3":"26a4aa1ebfef549eb17d62bdd96232c5bcfb8338e03a7292d38aa05f548a6b1d","audio/hajuri/075.mp3":"450a7ce651a457d80b3293aacad773fc6a3542d2848d1a4381e50992dff7d551","audio/hajuri/076.mp3":"a42d17df93ede43e43be362ef64b4773c46fe444ef617a8cb3c80aaf2098772c","audio/hajuri/077.mp3":"a2c854d385e5053ca50977dfee43be6d4022c3e78a24d3bdc8901829420fb77e","audio/hajuri/078.mp3":"636c342928f55fba61a6ccec883ad700ca806c33d82b71221de0c999b99a20c9","audio/hajuri/079.mp3":"884e6ecd0414db5873e5c7795e04b5daef1c219f0ea4d35de9b749bd183be3e5","audio/hajuri/080.mp3":"172cd32c8487f00e074bae9eaf65dbd8facf04d92e5c5496e54c41c98a690079","audio/hajuri/081.mp3":"2ed52f9a5c420177f424f158060dd527ac550402a9aac9486772117b5fe9ead0","audio/hajuri/082.mp3":"7da0a6f23b65f56e94d2eeebf07d07112ef5ad4bb31638f23076941703b1e487","audio/hajuri/083.mp3":"ea44ac7953f33a9509707fe8ab980a460647c12afef2c42a37211413f11de3ac","audio/hajuri/084.mp3":"e5dfc28d2651d949d7ff49c873ffd483af7c1a9697fbe0f252bb9eafdcb1d40e","audio/hajuri/085.mp3":"4ea43bedcebeb0d69fa7503f4251127958b3cbf81155c053d6a581391811646b","audio/hajuri/086.mp3":"5416094a9109d2fa375b3ed39a870b730327add99f2885908ae18a297905fe37","audio/hajuri/087.mp3":"27bad8f427490897e7b3b795c86e2f32e6b8adf72613ab0e3aad06f45efda079","audio/hajuri/088.mp3":"0676994396dfa7c8ddaa814f7aa7cfc471fec360ed968fa0a779c2fe983658f6","audio/hajuri/089.mp3":"3bdd85a8ea61b2571bb95994b78f85030d3b0ac6b0d6f918e6e71fd70d526834","audio/hajuri/090.mp3":"5806f927d25083ac94c58d30c2db8e9dd19b70590deaf7aa0e4cb4165d32eaff","audio/hajuri/091.mp3":"b055fb04b9605a77693da6326b2d26bbcff09c35972c03b2f87bc345cca8b0d9","audio/hajuri/092.mp3":"58641afa400d5b5a66c6b34be6406f65cb478d6a2c3ca17b4ab06163b8cda7b4","audio/hajuri/093.mp3":"08dd497dfcbc593ddcf8855ab295c022b59ea369a58fa96766bde2174fee268d","audio/hajuri/094.mp3":"9c9cfe1e784ef276dcc2c3ad63ebd56ae12a2a5b1e9b0d245aefbc18f9e8a129","audio/hajuri/095.mp3":"29c55dd73d2257fff99d9fe2154067f46cd0d01eda521025573033a3c9a4c79b","audio/hajuri/096.mp3":"d8dca4e3cbef0310725cdae685ec6ab7ed7112176ae81b5fd0e57d4d8f537b39","audio/hajuri/097.mp3":"63704f37b94c1180995f23e87674ab0f98b38281382b9e1500181a4aac8ea508","audio/hajuri/098.mp3":"82a19aaf410f265d2adc14a5431c51df256d2b2f010955864193c23c46969fa8","audio/hajuri/099.mp3":"295ec7f03bb0195802d85bf6ca36c2965e07f053e95045acb7f9333ac6544a11","audio/hajuri/100.mp3":"f13ccbacd0f97847c2ed0e3010466a0cbf640c6609ffdb90a5f2425c403012b6","audio/hajuri/101.mp3":"1cf21b6b205cdbc21a93e7cc4d2b4f9eee9c45abd1d3953df3e8179125cdd4d4","audio/hajuri/102.mp3":"8a916c9f697c51b877e11689405fb6299fa571ea5c8cc100b49a8f66b48accef","audio/hajuri/103.mp3":"0800076c4f009611a6a73dcedb738dd62f2324f9592835707569e9f2b86bed36","audio/hajuri/104.mp3":"333c2377b7a2bc9e32d32c0502aac4f380a3b880d1085a399575e4aed4cab1b7","audio/hajuri/105.mp3":"604f8bc3b811f90145ae680a9a8ade90a461059a3c36184c4859f89eb24eca86","audio/hajuri/106.mp3":"252e1a115fc0303a49c8734d0d34e11888366859af4b4e4c433b7a78b1dce31c","audio/hajuri/107.mp3":"e0aa15b00e7a985d58961addbe0209ba4c21a2a4af8a846d9166dd4b52cbdf50","audio/hajuri/108.mp3":"c24b69b44ef2f9285ade6d9b4f13aa996cfba7bdcb019fa47016416afcbdaaa2","audio/hajuri/109.mp3":"5c00e0c8c9422a49bc0a1d8e7d516a1acb482625a09c9d75ea9759e64732a462","audio/hajuri/110.mp3":"a1b92fa9d6b08f61d057736bde087ac88b470a8bb412c98e0666b45fbd2c6779","audio/hajuri/111.mp3":"f567ec6c5a7ebffedfefb0aab6b53a37bb9bb7b6bf57046ba70bd5dadab8b57b","audio/hajuri/112.mp3":"6521f017024636dca141765de2de5facb68fb84827c6187be6e76463037a4c44","audio/hajuri/113.mp3":"be2e3d265713a24588c9ae6acb216ffb1a8659141e40fce4c1487c5dfe42474f","audio/hajuri/114.mp3":"bbf04e7def2a6b6f41e5b81f3f696f635a9919f4a0a807830fa3a5e438eed379"};
const VCORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type, range', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-expose-headers': 'content-range, content-length, accept-ranges' };
async function vUpload(req, env, url) {
  const user = await verifyFb((req.headers.get('authorization') || '').replace(/^Bearer\s+/i, ''));
  if (!user) return new Response(JSON.stringify({ error: 'login' }), { status: 401, headers: { ...VCORS, 'content-type': 'application/json' } });
  const num = parseInt(url.searchParams.get('num'), 10);
  if (!(num > 0)) return new Response(JSON.stringify({ error: 'num' }), { status: 400, headers: { ...VCORS, 'content-type': 'application/json' } });
  const len = +req.headers.get('content-length') || 0;
  if (len > V_MAX) return new Response(JSON.stringify({ error: 'big' }), { status: 413, headers: { ...VCORS, 'content-type': 'application/json' } });
  const day = Math.floor((Date.now() - 5 * 3600e3) / 86400e3);
  const qk = `v-quota/${user.sub}.json`, q = (await getJSON(env, qk)) || {};
  const used = q.d === day ? q.n || 0 : 0;
  const V_DAILY = user.email === ADMIN_MAIL ? 10 : await vDaily();
  if (used >= V_DAILY) return new Response(JSON.stringify({ error: 'limit' }), { status: 429, headers: { ...VCORS, 'content-type': 'application/json' } });
  const buf = await req.arrayBuffer();
  if (!buf.byteLength || buf.byteLength > V_MAX) return new Response(JSON.stringify({ error: 'big' }), { status: 413, headers: { ...VCORS, 'content-type': 'application/json' } });
  const d = new Date(), key = `videos/${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}/${num}.mp4`;
  await env.ALIGN.put(key, buf, { httpMetadata: { contentType: 'video/mp4', cacheControl: 'public, max-age=31536000, immutable' }, customMetadata: { uid: user.sub, num: String(num) } });
  await putJSON(env, qk, { d: day, n: used + 1 });
  // تليجرام للنشر فقط: نسخة المقطع تدخل طابوراً يُرسَل منه 15 مقطعاً في الدقيقة على الأكثر (لا يُجلب من تليجرام شيء)
  let tgq = false;
  if (tgOn(env) && buf.byteLength <= 49 * 1048576 && url.searchParams.get('notg') !== '1') { // notg: نسخة مصحَّحة من مقطع منشور، لا تُرسل إلى تليجرام ثانية
    const cap = (url.searchParams.get('cap') || '').slice(0, 1000);
    // hold: مقطع محجوز للمراجعة، لا يدخل القناة حتى يقبله المشرف (/v/tg)
    if (url.searchParams.get('hold') === '1') await putJSON(env, `tgh/${num}.json`, { key, num, cap, uid: user.sub });
    else await putJSON(env, `tgq/${String(Date.now()).padStart(14, '0')}-${num}.json`, { key, num, cap, tries: 0 });
    tgq = true;
  }
  return new Response(JSON.stringify({ key, url: `${url.origin}/v/${key}`, size: buf.byteLength, left: V_DAILY - used - 1, tgq }), { headers: { ...VCORS, 'content-type': 'application/json' } });
}
// طابور تليجرام: كل دقيقة يُرسَل 15 مقطعاً على الأكثر بالترتيب، والباقي ينتظر دوره؛ وإن رفض تليجرام مؤقتاً يُعاد لاحقاً
const TG_PER_MIN = 15;
async function runTgQueue(env) {
  if (!tgOn(env)) return;
  const pause = (await getJSON(env, 'tgq-state/pause.json')) || {};
  if (pause.until && Date.now() < pause.until) return;
  const list = await env.ALIGN.list({ prefix: 'tgq/', limit: TG_PER_MIN });
  for (const o of list.objects) {
    const job = await getJSON(env, o.key); if (!job) { await env.ALIGN.delete(o.key); continue; }
    const v = await env.ALIGN.get(job.key); if (!v) { await env.ALIGN.delete(o.key); continue; }
    const fd = new FormData();
    fd.append('chat_id', env.TG_CHAT_ID || '');
    if (job.cap) fd.append('caption', job.cap);
    fd.append('supports_streaming', 'true');
    const vb = await v.arrayBuffer(), dm = mp4Dims(vb);
    // بلا العرض والارتفاع يمطّ تيليجرام المقطع مربعاً (رآه في القناة 2026-12-25)
    if (dm.w && dm.h) { fd.append('width', String(dm.w)); fd.append('height', String(dm.h)); }
    if (dm.dur) fd.append('duration', String(Math.round(dm.dur)));
    const cv = await tgCover(env, job.num); if (cv) { fd.append('thumbnail', cv, 'cover.jpg'); }
    fd.append('video', new File([vb], `quran-chroma-${job.num}.mp4`, { type: 'video/mp4' }));
    const r = await tgCall(env, 'sendVideo', fd), d = r.d;
    if (d.ok) {
      await putJSON(env, `tgd/${job.num}.json`, { file_id: d.result && d.result.video ? d.result.video.file_id : '', message_id: d.result ? d.result.message_id : 0, dim: 1, at: Date.now() });
      await env.ALIGN.delete(o.key);
    } else if (r && r.status === 429) {
      const wait = ((d.parameters && d.parameters.retry_after) || 60) * 1000;
      await putJSON(env, 'tgq-state/pause.json', { until: Date.now() + wait });
      return;
    } else {
      job.tries = (job.tries || 0) + 1;
      if (job.tries >= 8) await env.ALIGN.delete(o.key); else await putJSON(env, o.key, job);
    }
  }
}
// أبعاد المقطع ومدته من ملف MP4 نفسه (صندوقا tkhd وmvhd)، فلا يُعتمد على ما يرسله التطبيق
function mp4Dims(ab) {
  const d = new DataView(ab), L = ab.byteLength, out = { w: 0, h: 0, dur: 0 };
  const T = (o) => String.fromCharCode(d.getUint8(o), d.getUint8(o + 1), d.getUint8(o + 2), d.getUint8(o + 3));
  const walk = (a, b) => {
    for (let o = a; o + 8 <= b;) {
      let n = d.getUint32(o), hd = 8; const t = T(o + 4);
      if (n === 1) { n = Number(d.getBigUint64(o + 8)); hd = 16; } else if (n === 0) n = b - o;
      if (n < hd || o + n > b) break;
      if (t === 'moov' || t === 'trak') walk(o + hd, o + n);
      else if (t === 'mvhd') { const v1 = d.getUint8(o + hd) === 1, q = o + hd + (v1 ? 20 : 12), ts = d.getUint32(q), du = v1 ? Number(d.getBigUint64(q + 4)) : d.getUint32(q + 4); if (ts) out.dur = du / ts; }
      else if (t === 'tkhd') { const w = d.getUint32(o + n - 8) / 65536, h = d.getUint32(o + n - 4) / 65536; if (w > 0 && h > 0 && !out.w) { out.w = Math.round(w); out.h = Math.round(h); } }
      o += n;
    }
  };
  try { walk(0, L); } catch (_) {}
  return out;
}
// صورة الغلاف: بطاقة المقطع إن كانت ضمن حدّ تيليجرام (320 بكسل و200 ك.ب للمصغّرة)
async function tgCover(env, num) {
  const o = await env.ALIGN.get(`thumbs/${num}.jpg`);
  return o ? new File([await o.arrayBuffer()], 'cover.jpg', { type: 'image/jpeg' }) : null;
}
// رمز البوت عند الوسيط quran-chroma-tg وحده؛ وهذا الخادم يكلّمه من الداخل (ربط الخدمة TGW)
const tgOn = (env) => !!(env.TGW || (env.TG_BOT_TOKEN && env.TG_CHAT_ID));
const tgCall = async (env, m, fd) => { try { const r = env.TGW ? await env.TGW.fetch('https://tg.internal/' + m, { method: 'POST', body: fd }) : await fetch(`https://api.telegram.org/bot${env.TG_BOT_TOKEN}/${m}`, { method: 'POST', body: fd, signal: AbortSignal.timeout(50000) }); return { status: r.status, d: await r.json().catch(() => ({})) }; } catch (e) { return { status: 0, d: { description: String(e && e.message || e) } }; } };
const fsVal = (x) => x.stringValue ?? x.integerValue ?? x.booleanValue ?? x.doubleValue ?? '';
const FS_BASE = `https://firestore.googleapis.com/v1/projects/quran-chroma/databases/(default)/documents`;
async function fsVideos(field, op, value, limit) {
  const r = await fetch(FS_BASE + ':runQuery', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'videos' }], where: { fieldFilter: { field: { fieldPath: field }, op, value } }, limit: limit || 200 } }) });
  if (!r.ok) throw new Error('fs ' + r.status);
  return (await r.json()).filter((x) => x.document).map((x) => { const o = { id: x.document.name.split('/').pop() }; for (const [k, v] of Object.entries(x.document.fields || {})) o[k] = fsVal(v); return o; });
}
async function fsUser(uid) { try { const r = await fetch(`${FS_BASE}/users/${uid}`); if (!r.ok) return {}; const o = {}; for (const [k, v] of Object.entries((await r.json()).fields || {})) o[k] = fsVal(v); return o; } catch (_) { return {}; } }
const tgTag = (t) => '#' + String(t).replace(/[ًٌٍَُِّْـ]/g, '').replace(/[^ء-ي0-9A-Za-z]+/g, '_').replace(/^_+|_+$/g, '');
// نص المنشور في القناة من بيانات المقطع نفسها، وباسم الناشر الحالي
function tgCaption(v, u) {
  let rec = String(v.reciter || '').split(' — ')[0].replace(/\s*\(مرت[ّ]?ل[^)]*\)\s*$/, ''); if (v.own === true && rec && rec === v.author) rec = 'تلاوة الناشر';
  const name = u.name || v.author || '—', cap = String(v.cap || ''), sur = cap.split(' · ')[0];
  const a = +v.from || 0, b = +v.to || 0;
  const where = +v.surah ? `سورة ${sur} — ` + (b > a ? `الآيات ${a} إلى ${b}` : `الآية ${a}`) : cap;
  return `🎬 فيديو رقم ${v.num}\n📖 ${where}\n🎙 القارئ: ${rec || '—'}\n👤 الناشر: ${name}${u.num ? ' — رقمه: ' + u.num : ''}\n\n`
    + [+v.surah ? tgTag('سورة ' + sur) : '', rec ? tgTag(rec) : '', name !== '—' ? tgTag(name) : '', u.num ? '#رقم_' + u.num : ''].filter((x, i, l) => x && x !== '#' && l.indexOf(x) === i).join(' ');
}
// إصلاح ما نُشر في القناة في مكانه (لا يُحذف ولا يُعاد نشره): الأبعاد الصحيحة، والنص باسم الناشر والقارئ الحاليين
async function runTgFix(env) {
  if (!tgOn(env)) return;
  const SEED = 'tgq-state/fix-seed-2.json';
  if (!(await env.ALIGN.head(SEED))) {
    const all = await fsVideos('num', 'GREATER_THAN', { integerValue: '0' }, 300);
    for (const v of all) if (v.hidden !== true && v.url && +v.num !== 15) { /* 15: ينتظر قرار صاحب التطبيق */ await putJSON(env, `tgfix/${v.num}.json`, { num: +v.num, media: 1, tries: 0 }); await env.ALIGN.delete(`tgbad/${v.num}.json`); }
    await putJSON(env, SEED, { at: Date.now(), n: all.length });
  }
  if (!(await env.ALIGN.head('tgq-state/photo-2.json'))) {
    const ic = await fetch(`${SITE}/tg-photo.jpg`);
    if (ic.ok && /image/.test(ic.headers.get('content-type') || '')) {
      const fd = new FormData(); fd.append('chat_id', env.TG_CHAT_ID || ''); fd.append('photo', new File([await ic.arrayBuffer()], 'photo.jpg', { type: 'image/jpeg' }));
      const r = await tgCall(env, 'setChatPhoto', fd);
      await putJSON(env, 'tgq-state/photo-2.json', { ok: !!r.d.ok, why: r.d.description || r.d.error || 'http ' + r.status, at: Date.now() });
    }
  }
  const list = await env.ALIGN.list({ prefix: 'tgfix/', limit: 3 });
  for (const o of list.objects) {
    const job = await getJSON(env, o.key); if (!job) { await env.ALIGN.delete(o.key); continue; }
    const v = (await fsVideos('num', 'EQUAL', { integerValue: String(job.num) }, 1))[0], done = (await getJSON(env, `tgd/${job.num}.json`)) || {};
    const mid = done.message_id || (v && +v.msg) || 0;
    if (!v || v.hidden === true || !mid) { await env.ALIGN.delete(o.key); continue; }
    const cap = tgCaption(v, await fsUser(v.uid)), fd = new FormData(); fd.append('chat_id', env.TG_CHAT_ID || ''); fd.append('message_id', String(mid));
    let r;
    if (job.media) {
      const key = String(v.url).split('/v/')[1], f = key && (await env.ALIGN.get(decodeURIComponent(key)));
      if (!f) { await env.ALIGN.delete(o.key); continue; }
      const ab = await f.arrayBuffer(), dm = mp4Dims(ab), md = { type: 'video', media: 'attach://vid', caption: cap, supports_streaming: true };
      if (dm.w && dm.h) { md.width = dm.w; md.height = dm.h; } if (dm.dur) md.duration = Math.round(dm.dur);
      const cv = await tgCover(env, job.num); if (cv) { fd.append('thumb', cv, 'cover.jpg'); md.thumbnail = 'attach://thumb'; }
      fd.append('media', JSON.stringify(md)); fd.append('vid', new File([ab], `quran-chroma-${job.num}.mp4`, { type: 'video/mp4' }));
      r = await tgCall(env, 'editMessageMedia', fd);
    } else { fd.append('caption', cap); r = await tgCall(env, 'editMessageCaption', fd); }
    const why = String(r.d.description || r.d.error || 'http ' + r.status);
    if (r.d.ok || /not modified/i.test(why)) { await putJSON(env, `tgd/${job.num}.json`, { ...done, message_id: mid, dim: 1, fixedAt: Date.now() }); await env.ALIGN.delete(o.key); }
    else if (r.status === 429) return;
    else { job.tries = (job.tries || 0) + 1; job.why = why.slice(0, 200); if (job.tries >= 5) { await putJSON(env, `tgbad/${job.num}.json`, job); await env.ALIGN.delete(o.key); } else await putJSON(env, o.key, job); }
  }
}
// حال القناة للفحص: بلا أسرار
async function tgStatus(env) {
  const on = tgOn(env); const n = async (p) => (await env.ALIGN.list({ prefix: p, limit: 1000 })).objects.map((o) => o.key.slice(p.length).replace('.json', ''));
  const bad = []; for (const k of (await n('tgbad/')).slice(0, 10)) bad.push(await getJSON(env, `tgbad/${k}.json`));
  return jres({ on, waiting: (await n('tgq/')).length, held: (await n('tgh/')).length, fixing: await n('tgfix/'), bad, seed: await getJSON(env, 'tgq-state/fix-seed-2.json'), photo: await getJSON(env, 'tgq-state/photo-2.json') });
}
const ADMIN_MAIL = 'www774475437@gmail.com';
const bearer = (req) => verifyFb((req.headers.get('authorization') || '').replace(/^Bearer\s+/i, ''));
// صاحب المقطع غيّر اسمه: تُحدَّث نصوص منشوراته في القناة. والمشرف يقبل محجوزاً فيدخل القناة، أو يرفض منشوراً فيُحذف منها
async function vRecap(req, env) {
  const user = await bearer(req); if (!user) return jres({ error: 'login' }, 401);
  const L = await fsVideos('uid', 'EQUAL', { stringValue: user.sub }, 300);
  for (const v of L) if (v.hidden !== true) await putJSON(env, `tgfix/${v.num}.json`, { num: +v.num, media: 0, tries: 0 });
  return jres({ ok: true, n: L.length });
}
async function vTg(req, env, url) {
  const user = await bearer(req); if (!user) return jres({ error: 'login' }, 401);
  const num = parseInt(url.searchParams.get('num'), 10); if (!(num > 0)) return jres({ error: 'num' }, 400);
  let mod = user.email === ADMIN_MAIL && user.email_verified === true;
  if (!mod) { // المشرف: تُقرأ وثيقته برمزه هو، فالقواعد نفسها تحكم
    try { const r = await fetch(`${FS_BASE}/staff/${user.sub}`, { headers: { authorization: req.headers.get('authorization') } }); if (r.ok) { const f = (await r.json()).fields || {}; mod = !(f.off && f.off.booleanValue) && !!(f.perms && f.perms.mapValue && f.perms.mapValue.fields && f.perms.mapValue.fields.hide && f.perms.mapValue.fields.hide.booleanValue); } } catch (_) {}
  }
  if (!mod) return jres({ error: 'no' }, 403);
  const hk = `tgh/${num}.json`;
  if (url.searchParams.get('do') === 'send') { const j = await getJSON(env, hk); if (j) { await putJSON(env, `tgq/${String(Date.now()).padStart(14, '0')}-${num}.json`, { key: j.key, num, cap: j.cap, tries: 0 }); await env.ALIGN.delete(hk); } return jres({ ok: true, had: !!j }); }
  await env.ALIGN.delete(hk); await env.ALIGN.delete(`tgfix/${num}.json`);
  const d = (await getJSON(env, `tgd/${num}.json`)) || {}, v = d.message_id ? null : (await fsVideos('num', 'EQUAL', { integerValue: String(num) }, 1))[0], mid = d.message_id || (v && +v.msg) || 0;
  if (!mid) return jres({ ok: true, had: false });
  const fd = new FormData(); fd.append('chat_id', env.TG_CHAT_ID || ''); fd.append('message_id', String(mid));
  const r = await tgCall(env, 'deleteMessage', fd);
  if (r.d.ok) await env.ALIGN.delete(`tgd/${num}.json`);
  return jres({ ok: !!r.d.ok, why: r.d.description || r.d.error || 'http ' + r.status });
}
// ===== فحص الخلفية: هل فيها صورة ذات روح؟ (طلبه 2026-12-25) — صورة واحدة فيها لقطات من المقطع، تُفحص قبل النشر =====
// الجواب: 1 فيها، 0 ليس فيها، null لم يُعرف. لا يَرفض وحده: ما اشتُبه به يُحجز حتى يراجعه المشرف.
const LIVE_MODELS = ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-2.5-flash-lite', 'gemini-2.5-flash', 'gemini-3.5-flash', 'gemini-3.6-flash', 'gemini-3.7-flash', 'gemini-3-flash-preview', 'gemma-4-31b-it'];
const LIVE_PROMPT = 'The image is one or more frames from a video of Quran text over a background. Ignore all written text, calligraphy, ornaments and logos. Does any background show a living creature with a soul: a human (whole or part, including face, hands, a silhouette, a person from behind, a crowd), an animal, a bird, a fish or an insect, whether photographed, drawn or a statue? Trees, plants, mountains, sky, sea, buildings, mosques, books and empty roads are NOT living creatures. Distant specks that cannot be recognised are NOT. Answer JSON only: {"living": true or false, "what": "one to three words in Arabic naming it, or empty"}';
async function liveCheck(env, b64) {
  if (!env.GEMINI_API_KEY) return { v: null, why: 'key' };
  let why = ''; const t0 = Date.now();
  for (const m of LIVE_MODELS) {
    if (Date.now() - t0 > 25000) break;
    const body = { contents: [{ role: 'user', parts: [{ inlineData: { mimeType: 'image/jpeg', data: b64 } }, { text: LIVE_PROMPT }] }], generationConfig: { temperature: 0, maxOutputTokens: 900 } };
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${env.GEMINI_API_KEY}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(11000) });
      if (!r.ok) { why += m + ' ' + r.status + '; '; continue; }
      const t = (((await r.json()).candidates || [])[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
      const x = t.match(/\{[^{}]*"living"[^{}]*\}/); if (!x) { why += m + ' format; '; continue; }
      const j = JSON.parse(x[0]); return { v: j.living === true || j.living === 'true' ? 1 : 0, what: String(j.what || '').slice(0, 40), m };
    } catch (e) { why += m + ' ' + String(e && e.name || e) + '; '; }
  }
  return { v: null, why };
}
const abB64 = (ab) => { const u = new Uint8Array(ab); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
async function vLive(req, env) {
  const user = await bearer(req); if (!user) return jres({ error: 'login' }, 401);
  const day = new Date().toISOString().slice(0, 10), qk = `live-quota/${user.sub}.json`, q = (await getJSON(env, qk)) || {}, n = q.d === day ? q.n || 0 : 0;
  if (n >= 40) return jres({ v: null, why: 'limit' }, 429);
  const ab = await req.arrayBuffer(); if (!ab.byteLength || ab.byteLength > 900 * 1024) return jres({ v: null, why: 'size' }, 413);
  await putJSON(env, qk, { d: day, n: n + 1 });
  return jres(await liveCheck(env, abB64(ab)));
}
// فحص مقطع منشور من بطاقته، والجواب يُحفظ فلا يُسأل مرتين
async function vLiveNum(env, num) {
  const k = `live/${num}.json`, had = await getJSON(env, k); if (had) return jres(had);
  const c = await env.ALIGN.get(`cards/${num}.jpg`); if (!c) return jres({ v: null, why: 'no card' }, 404);
  const r = await liveCheck(env, abB64(await c.arrayBuffer())); if (r.v !== null) await putJSON(env, k, { ...r, at: Date.now() });
  return jres(r);
}
// غلاف صغير للقناة (320 بكسل) يرفعه التطبيق مع النشر
async function vThumb(req, env, url) {
  const user = await bearer(req); if (!user) return jres({ error: 'login' }, 401);
  const num = parseInt(url.searchParams.get('num'), 10); if (!(num > 0)) return jres({ error: 'num' }, 400);
  const k = `thumbs/${num}.jpg`; if (await env.ALIGN.head(k)) return jres({ ok: true, had: true });
  const ab = await req.arrayBuffer(); if (!ab.byteLength || ab.byteLength > 190 * 1024) return jres({ error: 'big' }, 413);
  await env.ALIGN.put(k, ab, { httpMetadata: { contentType: 'image/jpeg' }, customMetadata: { uid: user.sub } });
  return jres({ ok: true });
}
// تشغيل المقطع: يدعم طلب جزء من الملف (Range) ليعمل في الآيفون
async function vServe(req, env, key, ct) {
  ct = ct || 'video/mp4';
  const rg = (req.headers.get('range') || '').match(/bytes=(\d*)-(\d*)/);
  if (rg) {
    const head = await env.ALIGN.head(key);
    if (!head) return new Response('not found', { status: 404, headers: VCORS });
    const size = head.size;
    let a = rg[1] === '' ? Math.max(0, size - (+rg[2] || 0)) : +rg[1];
    let b = rg[1] === '' ? size - 1 : rg[2] === '' ? size - 1 : Math.min(+rg[2], size - 1);
    if (a > b || a >= size) return new Response('', { status: 416, headers: { ...VCORS, 'content-range': `bytes */${size}` } });
    const o = await env.ALIGN.get(key, { range: { offset: a, length: b - a + 1 } });
    return new Response(o.body, { status: 206, headers: { ...VCORS, 'content-type': ct, 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${b}/${size}`, 'content-length': String(b - a + 1), 'cache-control': 'public, max-age=31536000, immutable' } });
  }
  const o = await env.ALIGN.get(key);
  if (!o) return new Response('not found', { status: 404, headers: VCORS });
  return new Response(o.body, { headers: { ...VCORS, 'content-type': ct, 'accept-ranges': 'bytes', 'content-length': String(o.size), 'cache-control': 'public, max-age=31536000, immutable' } });
}

// ===== عدّادات المشاهدات والمشاركات: كل هاتف يرسل دفعته كل دقيقتين، والخادم يجمع ما وصله من الجميع ويكتبه مرة واحدة في سجل واحد =====
const CNT_KEY = 'counts/all.json';
const jres = (o, st) => new Response(JSON.stringify(o), { status: st || 200, headers: { ...VCORS, 'content-type': 'application/json' } });
async function cAdd(req, env) {
  let b = null;
  try { b = await req.json(); } catch (_) {}
  const d = b && b.d;
  if (!d || typeof d !== 'object') return jres({ ok: false }, 400);
  const out = {};
  let n = 0;
  for (const [id, x] of Object.entries(d)) {
    if (n >= 300) break;
    if (!/^[A-Za-z0-9_-]{6,40}$/.test(id) || !x) continue;
    // v المشاهدات، s المشاركات، f الحفظ (+١ عند الحفظ و−١ عند إلغائه)
    const v = Math.min(3, Math.max(0, x.v | 0)), s = Math.min(5, Math.max(0, x.s | 0)), f = Math.min(3, Math.max(-3, x.f | 0));
    if (v || s || f) { out[id] = [v, s, f]; n++; }
  }
  if (n) await env.ALIGN.put(`cq/${String(Date.now()).padStart(14, '0')}-${Math.random().toString(36).slice(2, 8)}.json`, JSON.stringify(out));
  return jres({ ok: true, n });
}
// كل دقيقتين: تُجمع الدفعات المنتظرة كلها وتُكتب في السجل الواحد، ثم تُحذف
async function cMerge(env) {
  if (new Date().getUTCMinutes() % 2) return;
  const list = await env.ALIGN.list({ prefix: 'cq/', limit: 400 });
  if (!list.objects.length) return;
  const all = (await getJSON(env, CNT_KEY)) || { v: {} };
  if (!all.v) all.v = {};
  const done = [];
  for (const o of list.objects) {
    const x = await getJSON(env, o.key);
    done.push(o.key);
    if (!x) continue;
    for (const [id, c] of Object.entries(x)) {
      const t = all.v[id] || (all.v[id] = [0, 0, 0]);
      t[0] += c[0] | 0; t[1] += c[1] | 0;
      if (c[2]) t[2] = Math.max(0, (t[2] | 0) + (c[2] | 0));
    }
  }
  all.at = Date.now();
  await putJSON(env, CNT_KEY, all);
  await env.ALIGN.delete(done);
}
async function cAll(env) {
  const o = await env.ALIGN.get(CNT_KEY);
  return new Response(o ? o.body : '{"v":{}}', { headers: { ...VCORS, 'content-type': 'application/json', 'cache-control': 'public, max-age=60' } });
}
// ===== رابط مشاركة المقطع: صفحة صغيرة فيها بطاقة واتساب (صورة من المقطع واسم السورة) ثم تنقل إلى المقطع في التطبيق =====
async function vDoc(id) {
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(id)) return null;
  try {
    const r = await fetch(`https://firestore.googleapis.com/v1/projects/${FB_PROJECT}/databases/(default)/documents/videos/${id}`);
    if (!r.ok) return null;
    const f = (await r.json()).fields || {};
    const o = {};
    for (const [k, x] of Object.entries(f)) o[k] = x.stringValue ?? x.integerValue ?? x.booleanValue ?? x.doubleValue ?? '';
    return o;
  } catch (_) {
    return null;
  }
}
const escH = (t) => String(t || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
async function sPage(env, url, id) {
  const to = `${SITE}/?v=${encodeURIComponent(id)}`, d = await vDoc(id);
  if (!d || d.hidden === true) return Response.redirect(to, 302);
  const rec = String(d.reciter || '').split(' — ')[0];
  const title = 'القرآن كروما — ' + (d.cap ? 'سورة ' + d.cap : 'مقطع');
  const desc = [rec ? 'بصوت ' + rec : '', d.author && d.author !== '—' ? 'نشره ' + d.author : ''].filter(Boolean).join(' · ') || 'آيات بصوت القرّاء في فيديو جميل';
  const img = `${url.origin}/s/${id}.jpg`;
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escH(title)}</title><meta property="og:type" content="video.other"><meta property="og:site_name" content="القرآن كروما">
<meta property="og:title" content="${escH(title)}"><meta property="og:description" content="${escH(desc)}">
<meta property="og:image" content="${escH(img)}"><meta property="og:url" content="${escH(url.origin + '/s/' + id)}"><meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0;url=${escH(to)}"></head><body style="background:#14110c;color:#f3ead8;font-family:system-ui;text-align:center;padding:40px">
<p>جاري فتح المقطع…</p><p><a style="color:#e2b25f" href="${escH(to)}">اضغط هنا إن لم يفتح</a></p><script>location.replace(${JSON.stringify(to)})</script></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' } });
}
async function sImg(env, id) {
  const d = await vDoc(id);
  if (d && d.num) {
    const o = await env.ALIGN.get(`cards/${d.num}.jpg`);
    if (o) return new Response(o.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=86400' } });
  }
  const m = d && /^data:image\/(jpeg|png);base64,(.+)$/.exec(String(d.th || ''));
  if (m) return new Response(Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0)), { headers: { 'content-type': 'image/' + m[1], 'cache-control': 'public, max-age=86400' } });
  return Response.redirect(`${SITE}/og.jpg`, 302);
}
// صورة البطاقة تُرفع مرة واحدة مع النشر (أكبر من الصورة الصغيرة المحفوظة مع المقطع)
async function vCard(req, env, url) {
  const user = await verifyFb((req.headers.get('authorization') || '').replace(/^Bearer\s+/i, ''));
  if (!user) return jres({ error: 'login' }, 401);
  const num = parseInt(url.searchParams.get('num'), 10);
  if (!(num > 0)) return jres({ error: 'num' }, 400);
  const key = `cards/${num}.jpg`;
  if (await env.ALIGN.head(key)) return jres({ ok: true, had: true });
  const buf = await req.arrayBuffer();
  if (!buf.byteLength || buf.byteLength > 600 * 1024) return jres({ error: 'big' }, 413);
  await env.ALIGN.put(key, buf, { httpMetadata: { contentType: 'image/jpeg' }, customMetadata: { uid: user.sub } });
  return jres({ ok: true });
}

// ===================== i18n: ترجمة واجهة التطبيقات إلى لغات كثيرة =====================
// طلبه 2026-12-22: «أغلب لغات العالم… حتى لو مئة لغة… وأي لغة ليس لها ترجمة تكون بالإنجليزية».
// المصدر: ملفات صغيرة في مستودع كل تطبيق على GitHub (index.json وقطع العبارات)، يكتبها tools/i18n/build.py.
// كل دقيقة تُترجَم قطعة أو قطعتان بنموذج Gemma (حدّه المجاني 14,400 طلباً في اليوم لكل نموذج، ومسار التقسيم يأخذ منه قليلاً)
// وتُضاف إلى حزمة اللغة في R2:  i18n/<app>/<lang>.json   (نص JSON: قائمة قطع، كل قطعة {"s": المجرى, "t": {المعرّف: الترجمة}})
// التطبيق ينزّل حزمة لغته وحدها:  GET /i18n/<app>/<lang>.json      والحال:  GET /i18n/<app>/status
// العبارة التي لا تنجح ترجمتها (قالب ناقص أو جواب معطوب ثلاث مرات) تُترك، فيعرضها التطبيق بالإنجليزية.
const I18N_APPS = {
  chroma: 'https://raw.githubusercontent.com/www774475437-svg/quran-chroma/main/tools/i18n/src/',
  tibyan: 'https://raw.githubusercontent.com/www774475437-svg/smart-mushaf/main/tool/i18n/src/',
  // نصوص صفحة المتجر وعناوين صوره (tools/i18n/store.py)
  chromastore: 'https://raw.githubusercontent.com/www774475437-svg/quran-chroma/main/tools/i18n/store-src/',
};
// Gemma أولاً (حدّه اليومي واسع)، وإن كان مشغولاً (503) فنماذج لا يستعملها مسار التقسيم، فلا تأخذ من حصّته. النموذج غير الموجود يُتخطّى.
// Gemma أولاً (حصّته اليومية واسعة)، ثم نماذج لا يستعملها مسار التقسيم (أسماؤها من /i18n/models: ما يتيحه المفتاح فعلاً)
const I18N_MODELS = ['gemma-4-31b-it', 'gemma-4-26b-a4b-it', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite-preview', 'gemini-3.5-flash', 'gemini-3.6-flash'];
const I18N_PER_DAY = 5000; // أقصى طلبات الترجمة في اليوم
const I18N_PER_TICK = 4; // في الدقيقة
const I18N_STATE = 'i18n/_state.json';
const i18nSrcMem = new Map(); // ما قُرئ من المصدر قريباً (يبقى ما بقيت النسخة حيّة)
async function i18nSrc(app, file) {
  const k = app + '/' + file, hit = i18nSrcMem.get(k);
  if (hit && Date.now() - hit.at < 5 * 60 * 1000) return hit.v;
  let v = null;
  try {
    const r = await fetch(I18N_APPS[app] + file, { signal: AbortSignal.timeout(15000) });
    if (r.ok) v = await r.json();
  } catch (_) {}
  // قراءة فاشلة لا تُحفظ إلا نصف دقيقة (كانت تُحفظ خمساً فتُسقط لغات كثيرة معها)
  if (v != null) i18nSrcMem.set(k, { at: Date.now(), v });
  else if (!hit) i18nSrcMem.set(k, { at: Date.now() - 4.5 * 60 * 1000, v });
  if (i18nSrcMem.size > 60) i18nSrcMem.delete(i18nSrcMem.keys().next().value);
  return v != null ? v : hit ? hit.v : null;
}
const i18nTotals = (idx, lang) => {
  const t = idx.todo && idx.todo[lang];
  return { keys: t ? t.keys || 0 : idx.streams.keys || 0, app: t ? t.app || 0 : idx.streams.app || 0, miss: !!t };
};
function i18nPrompt(idx, langName, items) {
  return `You are localizing the interface of the app "${idx.app}" — ${idx.about}
Translate each item into ${langName}.

Rules:
1. ${idx.rule1 || 'Write what a native speaker expects on a button, a title or a short hint in a well-made mobile app: natural, short, correct. Not word for word.'}
2. Use the Islamic terms that Muslims who speak this language normally use (Quran, surah, verse/ayah, tafsir, reciter).
3. Keep exactly as they are: placeholders in braces such as {n} or {name}; HTML tags such as <br> and <b>; symbols such as ✓ · — ← → + and quotation marks; digits.
4. The app name "${idx.app}" is written the way the name is normally written in this language and its script.
5. Never translate or change Quranic verses. An item that is only a name, a number or a symbol is returned unchanged.
6. No explanations and no notes.

Input: a JSON array. In each item "en" is the English text and "ar" (when present) is the original Arabic text it was translated from; use both to get the meaning right.
${JSON.stringify(items.map((x) => ({ en: x[1] || undefined, ar: x[2] || undefined, max: x[3] || undefined })))}

Return ONLY a JSON array of ${items.length} strings: the translations, in the same order.`;
}
function i18nOk(src, tr) {
  if (typeof tr !== 'string') return false;
  const t = tr.trim();
  if (!t) return false;
  const ph = (x) => (x.match(/\{\w+\}/g) || []).sort().join('|');
  const tg = (x) => (x.match(/<\/?[a-z]+[^>]*>/gi) || []).map((y) => y.toLowerCase()).sort().join('|');
  if (ph(src) !== ph(t) || tg(src) !== tg(t)) return false;
  return t.length <= Math.max(60, src.length * 4);
}
async function i18nAsk(env, model, text) {
  const body = { contents: [{ role: 'user', parts: [{ text }] }], generationConfig: { temperature: 0.2, maxOutputTokens: 8192, responseMimeType: 'application/json' } };
  if (!/^gemma/.test(model)) body.generationConfig.thinkingConfig = { thinkingBudget: 0 };
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_API_KEY}`;
  const post = () => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(50000) });
  let r;
  try {
    r = await post();
    if (r.status === 400 && body.generationConfig.thinkingConfig) {
      delete body.generationConfig.thinkingConfig;
      r = await post();
    }
    if (r.status === 400) {
      delete body.generationConfig.responseMimeType; // بعض نماذج Gemma لا تقبل وضع JSON
      r = await post();
    }
  } catch (e) {
    return { busy: true, why: 'no answer' };
  }
  if (r.status === 429) {
    const t = await r.text().catch(() => '');
    return /PerDay|per day|daily/i.test(t) ? { limit: true, why: '429 day' } : { busy: true, why: '429 minute' };
  }
  if (r.status === 404) return { limit: true, why: '404 model' };
  if (!r.ok) {
    if (r.status >= 500 || r.status === 401 || r.status === 403 || r.status === 408) return { busy: true, why: 'http ' + r.status };
    const t = await r.text().catch(() => '');
    return { refuse: true, why: 'http ' + r.status + ' ' + t.replace(/\s+/g, ' ').slice(0, 140) }; // 400 ونحوه: هذا النموذج لا يقبل الطلب، يُجرَّب غيره
  }
  let j;
  try { j = await r.json(); } catch (_) { return { bad: 'cut' }; }
  const txt = (j?.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
  const a = txt.indexOf('['), b = txt.lastIndexOf(']');
  if (a < 0 || b <= a) return { bad: 'no array' };
  try {
    const arr = JSON.parse(txt.slice(a, b + 1));
    return Array.isArray(arr) ? { arr } : { bad: 'not array' };
  } catch (_) {
    return { bad: 'bad json' };
  }
}
// اللغة التالية التي لها عمل: ما طلبه الناس فعلاً أولاً (i18n/want/…)، ثم بترتيب index.json
async function i18nNext(env, st, day) {
  let want = [];
  try {
    const l = await env.ALIGN.list({ prefix: 'i18n/want/', limit: 200 });
    want = l.objects.sort((a, b) => new Date(a.uploaded) - new Date(b.uploaded)).map((o) => o.key.slice('i18n/want/'.length));
  } catch (_) {}
  // التطبيقات تتناوب: كل طلب يبدأ بالتطبيق التالي، فلا ينتظر «تبيان» حتى تنتهي «كروما»
  const apps = Object.keys(I18N_APPS);
  st.turn = ((st.turn || 0) + 1) % apps.length;
  for (let a = 0; a < apps.length; a++) {
    const app = apps[(st.turn + a) % apps.length];
    const idx = await i18nSrc(app, 'index.json');
    if (!idx || !idx.streams || !Array.isArray(idx.langs)) continue;
    const A = (st.apps[app] = st.apps[app] || { p: {} });
    const names = Object.fromEntries(idx.langs);
    const order = [...new Set([...want.filter((w) => w.startsWith(app + '/')).map((w) => w.slice(app.length + 1)).filter((l) => names[l]), ...idx.langs.map((x) => x[0])])];
    for (const lang of order) {
      let p = A.p[lang];
      if (!p || p.rev !== idx.rev) p = A.p[lang] = { rev: idx.rev, keys: 0, app: 0, n: 0, fresh: true };
      if ((p.skipUntil || 0) > Date.now()) continue; // تعذّر جلب مصدرها قبل قليل: تُعاد بعد دقائق، لا في الغد
      const T = i18nTotals(idx, lang);
      const stream = p.keys < T.keys ? 'keys' : p.app < T.app ? 'app' : null;
      if (!stream) {
        if (want.includes(app + '/' + lang)) env.ALIGN.delete('i18n/want/' + app + '/' + lang).catch(() => {});
        continue;
      }
      return { app, idx, lang, name: names[lang], p, stream, total: T[stream], miss: T.miss };
    }
  }
  return null;
}
async function i18nDo(env, st, job, day) {
  const { app, idx, lang, p, stream } = job, size = idx.size || 40;
  let ids;
  if (job.miss) {
    const list = await i18nSrc(app, `miss-${stream}-${lang}.json`);
    if (!Array.isArray(list)) { p.skipUntil = Date.now() + 8 * 60 * 1000; return 'src'; }
    ids = list.slice(p[stream], p[stream] + size);
  } else {
    ids = [];
    for (let i = p[stream]; i < Math.min(job.total, p[stream] + size); i++) ids.push(i);
  }
  const c0 = Math.floor(ids[0] / size);
  ids = ids.filter((i) => Math.floor(i / size) === c0); // قطعة مصدر واحدة في الطلب
  const chunk = await i18nSrc(app, `${stream}-${c0}.json`);
  if (!Array.isArray(chunk)) { p.skipUntil = Date.now() + 8 * 60 * 1000; return 'src'; }
  const items = ids.map((i) => chunk[i - c0 * size]).filter(Boolean);
  if (!items.length) { p[stream] += ids.length || 1; return 'empty'; }
  let res = null;
  const ask = i18nPrompt(idx, job.name, items), now = Date.now();
  st.off = st.off || {}; st.errs = st.errs || {};
  for (const model of I18N_MODELS) {
    if ((st.off[model] || 0) > now) continue; // اعتذر قبل قليل: لا يُسأل حتى تمضي مهلته
    const r = await i18nAsk(env, model, ask);
    if (r.arr || r.bad) { res = r; st.model = model; delete st.errs[model]; delete st.off[model]; break; }
    // مشغول الآن: 3 دقائق. لا يقبل الطلب: 30 دقيقة. انتهى حدّه اليومي: ساعتان. اسمه غير موجود: 12 ساعة
    st.off[model] = now + (r.busy ? 3 * 60 * 1000 : r.refuse ? 30 * 60 * 1000 : /404/.test(r.why || '') ? 12 * 3600 * 1000 : 2 * 3600 * 1000);
    st.lastErr = { model, why: r.why || (r.limit ? 'limit' : 'busy'), at: new Date().toISOString() };
    st.errs[model] = st.lastErr.why + ' ' + st.lastErr.at.slice(11, 16); // آخر اعتذار لكل نموذج، للتشخيص
  }
  if (!res) {
    // كل النماذج معتذرة: نعود عند أقرب مهلة تنتهي (بين دقيقتين وساعتين)
    const next = Math.min(...I18N_MODELS.map((m) => st.off[m] || now));
    st.stop = Math.min(now + 2 * 3600 * 1000, Math.max(now + 2 * 60 * 1000, next)); st.why = st.stop - now > 20 * 60 * 1000 ? 'daily limit' : 'busy';
    return 'stop';
  }
  if (!res.arr || res.arr.length !== items.length) {
    p.bad = (p.bad || 0) + 1;
    st.lastBad = { app, lang, stream, at: new Date().toISOString(), why: res.bad || 'length ' + (res.arr ? res.arr.length : 0) + '/' + items.length };
    if (p.bad >= 3) { p[stream] += ids.length; p.bad = 0; p.gaveUp = (p.gaveUp || 0) + items.length; } // تُترك هذه العبارات بالإنجليزية
    return 'bad';
  }
  const t = {};
  let ok = 0;
  items.forEach((it, i) => {
    if (i18nOk(it[1] || it[2], res.arr[i]) && (!it[3] || res.arr[i].trim().length <= it[3])) { t[it[0]] = res.arr[i].trim(); ok++; } // ما تجاوز الطول المسموح يُترك
  });
  // ما زاد عن طوله المسموح (اسم التطبيق وسطره في المتجر 30 حرفاً): يُطلب مرة واحدة بصياغة أقصر، وإلا بقي بالإنجليزية
  const long = items.map((it, i) => ({ it, a: res.arr[i] })).filter((x) => x.it[3] && typeof x.a === 'string' && x.a.trim().length > x.it[3]);
  if (long.length) {
    const ask2 = `These ${job.name} texts were written for the app "${idx.app}" and each one is longer than its limit.
Rewrite each one in ${job.name}: same meaning, natural wording, and at most "max" characters (count every character, spaces included). Drop less important words rather than cutting a word. Keep tags such as <br> and placeholders such as {n}.
${JSON.stringify(long.map((x) => ({ text: x.a.trim(), en: x.it[1], max: x.it[3] })))}

Return ONLY a JSON array of ${long.length} strings, in the same order.`;
    const r2 = await i18nAsk(env, st.model, ask2);
    if (r2.arr && r2.arr.length === long.length) {
      long.forEach((x, i) => {
        const v = r2.arr[i];
        if (i18nOk(x.it[1] || x.it[2], v) && v.trim().length <= x.it[3]) { t[x.it[0]] = v.trim(); ok++; }
      });
    }
  }
  const key = `i18n/${app}/${lang}.json`, piece = JSON.stringify({ s: stream, t });
  let text = '';
  if (!p.fresh) { const o = await env.ALIGN.get(key); if (o) text = await o.text(); }
  const cut = text.lastIndexOf(']');
  text = cut > 0 && text.trim().length > 2 ? text.slice(0, cut) + ',' + piece + ']' : '[' + piece + ']';
  await env.ALIGN.put(key, text, { httpMetadata: { contentType: 'application/json; charset=utf-8' } });
  delete p.fresh;
  p[stream] += ids.length; p.n += ok; p.bad = 0; p.at = new Date().toISOString();
  return 'ok';
}
async function i18nTick(env) {
  if (!env.GEMINI_API_KEY || !env.ALIGN) return;
  const now = Date.now(), day = caDay(now);
  const st = (await getJSON(env, I18N_STATE)) || {};
  if (st.day !== day) { st.day = day; st.used = 0; st.stop = 0; }
  st.apps = st.apps || {};
  if ((st.stop || 0) > now || (st.used || 0) >= I18N_PER_DAY) return;
  let did = 0;
  for (let k = 0; k < I18N_PER_TICK; k++) {
    const job = await i18nNext(env, st, day);
    if (!job) break;
    const r = await i18nDo(env, st, job, day);
    did++;
    if (r === 'ok' || r === 'bad') st.used = (st.used || 0) + 1;
    if (r === 'stop' || r === 'src') break;
  }
  if (did) await env.ALIGN.put(I18N_STATE, JSON.stringify(st));
}
async function i18nFetch(url, env) {
  const H = { ...CORS, 'cache-control': 'public, max-age=900' };
  const m = url.pathname.match(/^\/i18n\/([a-z]+)\/([a-z-]{2,8})\.json$/);
  if (m && I18N_APPS[m[1]]) {
    const idx = await i18nSrc(m[1], 'index.json');
    if (!idx || !idx.langs.some((x) => x[0] === m[2])) return new Response('[]', { status: 404, headers: CORS });
    const o = await env.ALIGN.get(`i18n/${m[1]}/${m[2]}.json`);
    const st = (await getJSON(env, I18N_STATE)) || {}, p = st.apps?.[m[1]]?.p?.[m[2]], T = i18nTotals(idx, m[2]);
    const done = !!p && p.rev === idx.rev && p.keys >= T.keys && p.app >= T.app;
    if (!done) await env.ALIGN.put(`i18n/want/${m[1]}/${m[2]}`, '1').catch(() => {}); // يطلبها أحدهم: تُقدَّم في الدور
    return new Response(o ? o.body : '[]', { headers: { ...H, 'x-i18n-done': done ? '1' : '0', 'access-control-expose-headers': 'x-i18n-done' } });
  }
  // أسماء النماذج المتاحة لمفتاح Gemini (أسماء عامة لا سرّ فيها): لاختيار البدائل الصحيحة حين ينشغل Gemma
  if (url.pathname === '/i18n/models') {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=300&key=${env.GEMINI_API_KEY}`, { signal: AbortSignal.timeout(15000) });
      const j = await r.json();
      const names = (j.models || []).filter((x) => (x.supportedGenerationMethods || []).includes('generateContent')).map((x) => String(x.name || '').replace('models/', ''));
      return new Response(JSON.stringify({ status: r.status, models: names }), { headers: { ...CORS, 'cache-control': 'public, max-age=600' } });
    } catch (e) {
      return new Response(JSON.stringify({ error: 'no answer' }), { status: 502, headers: CORS });
    }
  }
  const sm = url.pathname.match(/^\/i18n\/([a-z]+)\/status$/);
  if (sm && I18N_APPS[sm[1]]) {
    const idx = await i18nSrc(sm[1], 'index.json');
    if (!idx) return new Response(JSON.stringify({ error: 'no source' }), { status: 404, headers: CORS });
    const st = (await getJSON(env, I18N_STATE)) || {}, P = st.apps?.[sm[1]]?.p || {};
    const langs = {};
    for (const [code] of idx.langs) {
      // النسبة من كل عبارات التطبيق: المضمَّن فيه أصلاً محسوب، فالفرنسية مثلاً تبدأ من نحو النصف
      const T = i18nTotals(idx, code), p = P[code] && P[code].rev === idx.rev ? P[code] : null;
      const all = (idx.streams.keys || 0) + (idx.streams.app || 0), left = T.keys + T.app - (p ? Math.min(p.keys, T.keys) + Math.min(p.app, T.app) : 0);
      langs[code] = all ? Math.floor((100 * (all - left)) / all) : 100;
    }
    return new Response(JSON.stringify({ rev: idx.rev, day: st.day, used: st.used || 0, perDay: I18N_PER_DAY, waiting: (st.stop || 0) > Date.now() ? st.why || 'wait' : '', model: st.model || '', lastErr: st.lastErr || null, errs: st.errs || {}, lastBad: st.lastBad || null, langs }), { headers: { ...CORS, 'cache-control': 'public, max-age=60' } });
  }
  return new Response('not found', { status: 404, headers: CORS });
}

// ─── نسخ تلاوات القرّاء المختارين من mp3quran إلى مخزننا (طلبه 2026-12-22) ───
// المفتاح رقم التلاوة في mp3quran (هو نفسه رقم توقيت الآيات tm/mq في التطبيقين)، والقيمة مجلدها هناك.
// لا يُسحب إلى المخزن إلا من هذه المجلدات، ولا يُكتب فوق ملف موجود، ولا يُتبع تحويل (السورة الناقصة
// يحوّلها ذلك الخادم إلى قارئ آخر، فلا تُحفظ).
const MIRROR_ON = true; // فُتح 2026-12-22 بعد التأكد من أن طريقة الدفع موجودة في حساب Cloudflare (طلبه: «تأكد أولاً»)
const MIRROR = {
  133: 'maher-muaiqly/r3', 102: 'maher-muaiqly/r1', 81: 'fares-abbad/r1', 92: 'yasser-dosari/r1', 109: 'muhammad-ayyub/r1', 74: 'ali-hudhaifi/r1', 76: 'ali-jaber/r1', 56: 'abdulaziz-zahrani/r1', 53: 'abdulbasit-abdulsamad/r3', 51: 'abdulbasit-abdulsamad/r1', 55: 'abdulaziz-ahmad/r1', 46: 'salah-bukhatir/r1', 86: 'nasser-qatami/r1', 30: 'saad-ghamdi/r1', 20: 'khalid-jalil/r1', 112: 'muhammad-minshawi/r1', 118: 'mahmoud-husary/r1', 54: 'abdulrahman-sudais/r1', 31: 'saud-shuraim/r1', 243: 'abdullah-mousa/r1', 137: 'ahmad-humaid/r1', 231: 'hazza-balushi/r1',
};
async function aPull(env, url) {
  const m = url.pathname.match(/^\/a\/pull\/mq(\d+)\/(\d{3})$/);
  const src = m && MIRROR[m[1]];
  const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...VCORS, 'content-type': 'application/json' } });
  if (!src || +m[2] < 1 || +m[2] > 114) return J({ error: 'not found' }, 404);
  if (!MIRROR_ON) return J({ error: 'off' }, 403);
  const key = `audio/mq${m[1]}/${m[2]}.mp3`;
  const have = await env.ALIGN.head(key);
  if (have) return J({ ok: true, key, kept: true, size: have.size });
  const r = await fetch(`https://cdn.mp3quran.net/audio/${src}/${m[2]}.mp3`, { redirect: 'manual' });
  const len = Number(r.headers.get('content-length') || 0);
  if (r.status !== 200 || !len || !/audio|octet/.test(r.headers.get('content-type') || '')) return J({ error: 'source', status: r.status }, 502);
  await env.ALIGN.put(key, r.body, { httpMetadata: { contentType: 'audio/mpeg', cacheControl: 'public, max-age=31536000, immutable' }, customMetadata: { src: `mp3quran:${src}` } });
  const put = await env.ALIGN.head(key);
  if (!put || put.size !== len) { await env.ALIGN.delete(key); return J({ error: 'size', want: len, got: put && put.size }, 502); }
  return J({ ok: true, key, size: len });
}

// فهرس ما في مخزننا من التلاوات: GET /a/index.json ← {v, reads:{رقم التلاوة:[أرقام السور]}}
// يقرؤه التطبيق مرة ليعرف أي تلاوة يطلبها من هنا، وما ليس فيه يبقى على مصدره الأصلي.
async function aIndex(env) {
  const reads = {};
  await Promise.all(Object.keys(MIRROR).map(async (id) => {
    const l = await env.ALIGN.list({ prefix: `audio/mq${id}/`, limit: 200 });
    const ss = l.objects.map(o => +(o.key.match(/(\d{3})\.mp3$/) || [])[1]).filter(Boolean).sort((a, b) => a - b);
    if (ss.length) reads[id] = ss;
  }));
  return new Response(JSON.stringify({ v: 1, reads }), { headers: { ...VCORS, 'content-type': 'application/json', 'cache-control': 'public, max-age=3600' } });
}
// كم نُسخ من كل تلاوة حتى الآن (للمتابعة): GET /a/have
async function aHave(env) {
  const out = {};
  await Promise.all(Object.keys(MIRROR).map(async (id) => {
    const l = await env.ALIGN.list({ prefix: `audio/mq${id}/`, limit: 200 });
    out[id] = { n: l.objects.length, mb: Math.round(l.objects.reduce((a, o) => a + o.size, 0) / 1048576) };
  }));
  return new Response(JSON.stringify(out), { headers: { ...VCORS, 'content-type': 'application/json', 'cache-control': 'no-store' } });
}

/* ================== إحصاءات الدخول اليومية (طلبه 2026-12-22): الجهاز والبلد واللغة ==================
   أعداد مجمّعة فقط: لا يُحفظ عنوان ولا هوية ولا يُطلب إذن الموقع. البلد يعرفه Cloudflare من الاتصال نفسه (request.cf.country).
   GET /st/open?d=iphone|ipad|android|mac|web&b=<صانع الجهاز>&l=<اللغة>&v=<الإصدار>&n=1(أول فتح)&e=open|made|pub
   GET /st/get?n=14  أيام مضت، يقرؤها المطوّر من داخل التطبيق */
const ST_DEV = new Set(['iphone', 'ipad', 'android', 'mac', 'web']);
async function stOpen(req, url, env) {
  const q = url.searchParams, day = new Date().toISOString().slice(0, 10);
  const dev = ST_DEV.has(q.get('d')) ? q.get('d') : 'web';
  const cc = String((req.cf && req.cf.country) || 'XX').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 2) || 'XX';
  const br = (q.get('b') || '').toLowerCase().replace(/[^a-z]/g, '').slice(0, 12);
  const lg0 = (q.get('l') || '').toLowerCase(), lg = /^[a-z]{2,3}(-[a-z]{2,4})?$/.test(lg0) ? lg0 : '';
  const ver = (q.get('v') || '').replace(/[^0-9.]/g, '').slice(0, 12);
  const ev = ['made', 'pub'].includes(q.get('e')) ? q.get('e') : 'open';
  const key = 'st/' + day + '.json';
  for (let k = 0; k < 4; k++) {
    const o = await env.ALIGN.get(key);
    let j = {};
    if (o) { try { j = JSON.parse(await o.text()); } catch (_) { j = {}; } }
    const inc = (m, x) => { if (!x) return; const t = (j[m] = j[m] || {}); if (Object.keys(t).length < 300 || x in t) t[x] = (t[x] || 0) + 1; };
    if (ev === 'open') {
      j.n = (j.n || 0) + 1; inc('dev', dev); inc('cc', cc); inc('br', br); inc('lg', lg); inc('ver', ver);
      if (q.get('n') === '1') { j.nw = (j.nw || 0) + 1; inc('ncc', cc); inc('ndev', dev); }
    } else { j[ev] = (j[ev] || 0) + 1; inc(ev + 'cc', cc); inc(ev + 'dev', dev); }
    // كتابة مشروطة بأن الملف لم يتغير منذ قراءته، فلا تضيع زيادة إن تزامن طلبان
    const r = await env.ALIGN.put(key, JSON.stringify(j), o ? { onlyIf: { etagMatches: o.etag }, httpMetadata: { contentType: 'application/json' } } : { httpMetadata: { contentType: 'application/json' } });
    if (r) break;
  }
  return new Response('{"ok":1}', { headers: { ...CORS, 'cache-control': 'no-store' } });
}
async function stGet(url, env) {
  const n = Math.max(1, Math.min(31, +url.searchParams.get('n') || 14)), days = [];
  for (let i = 0; i < n; i++) days.push(new Date(Date.now() - i * 86400000).toISOString().slice(0, 10));
  const out = await Promise.all(days.map(async (d) => { const j = await getJSON(env, 'st/' + d + '.json'); return Object.assign({ day: d }, j || {}); }));
  return new Response(JSON.stringify({ days: out }), { headers: { ...CORS, 'cache-control': 'public, max-age=60' } });
}

// ===== إشعارات الجوال (طلبه: مجموعة، لا إشعار لكل واحدة) =====
// المفتاح FCM_KEY (ملف حساب Firebase) سرّ في إعدادات الـ Worker لا يُكتب هنا. أبل وجوجل كلاهما من طريق Firebase.
// كل جهاز ملف واحد: push/t/<رقم الجهاز>.json ، وأحداث آخر ٣ أيام: push/ev.json
//   المتابعات: كل ٤ ساعات. الإعجابات واستعمال القوالب: مرة في اليوم مساءً. من غاب: «فلان نشر» كل يومين على الأكثر، ثم «انشر مقطعك» بعد أسبوعين.
//   لا يُرسل شيء بين التاسعة مساءً والتاسعة صباحاً بتوقيت صاحب الجهاز، ولا عمّا جرى قبل آخر دخول له.
let GTK = null, GTK_AT = 0;
const b64u = (x) => btoa(typeof x === 'string' ? x : String.fromCharCode(...new Uint8Array(x))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function gToken(env) {
  if (GTK && Date.now() - GTK_AT < 3000e3) return GTK;
  const k = JSON.parse(env.FCM_KEY), now = Math.floor(Date.now() / 1000);
  const der = Uint8Array.from(atob(k.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const s = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64u(JSON.stringify({ iss: k.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sg = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(s));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + s + '.' + b64u(sg) });
  const d = await r.json(); if (!d.access_token) throw new Error('google ' + r.status + ' ' + (d.error || ''));
  GTK = d.access_token; GTK_AT = Date.now(); return GTK;
}
// رمز أبل ← رمز Firebase (فلا يحتاج تطبيق الآيفون مكتبة Firebase)
async function apnsToFcm(env, hex, sandbox) {
  const r = await fetch('https://iid.googleapis.com/iid/v1:batchImport', { method: 'POST', headers: { authorization: 'Bearer ' + (await gToken(env)), access_token_auth: 'true', 'content-type': 'application/json' }, body: JSON.stringify({ application: 'com.abualathari.quranChroma', sandbox: !!sandbox, apns_tokens: [hex] }) });
  const d = await r.json().catch(() => ({})), x = (d.results || [])[0] || {};
  return { status: r.status, tok: x.registration_token || '', why: x.status || d.error || '' };
}
async function fcmSend(env, tok, title, body, link, dry) {
  const m = { token: tok, notification: { title, body }, data: { a: link || 'reels', qc_note: link || 'reels' }, android: { notification: { channel_id: 'qc_notes', icon: 'ic_stat_note', color: '#C9A24A' } }, apns: { payload: { aps: { sound: 'default' } } } };
  const r = await fetch('https://fcm.googleapis.com/v1/projects/quran-chroma/messages:send', { method: 'POST', headers: { authorization: 'Bearer ' + (await gToken(env)), 'content-type': 'application/json' }, body: JSON.stringify({ message: m, validate_only: !!dry }) });
  const d = await r.json().catch(() => ({})); return { status: r.status, ok: r.ok, why: (d.error && ((((d.error.details || [])[0] || {}).errorCode) || d.error.status)) || '' };
}
async function gQuery(env, q) {
  const r = await fetch(FS_BASE + ':runQuery', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + (await gToken(env)) }, body: JSON.stringify({ structuredQuery: q }) });
  if (!r.ok) throw new Error('fs ' + r.status);
  return (await r.json()).filter((x) => x.document).map((x) => { const o = { id: x.document.name.split('/').pop() }; for (const [k, v] of Object.entries(x.document.fields || {})) o[k] = fsVal(v); return o; });
}
// ===== الدخول بحساب «تبيان القرآن» (صفحة كروما داخله) =====
// التطبيق يرسل رمز دخول صاحبه في تبيان، ويُتحقق من توقيعه عند Google، ثم يُعطى رمز دخول إلى حسابه نفسه في كروما:
// يُعرف أولاً برقم حسابه عند Google أو Apple (واحد في التطبيقين)، ثم ببريده الموثَّق، فإن لم يكن له حساب أُنشئ له.
const SSO_FROM = 'tibyan-quran', IDT = 'https://identitytoolkit.googleapis.com/v1/projects/' + FB_PROJECT + '/accounts';
async function saSign(env, claims, aud) {
  const k = JSON.parse(env.FCM_KEY), now = Math.floor(Date.now() / 1000);
  const der = Uint8Array.from(atob(k.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const s = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64u(JSON.stringify({ iss: k.client_email, aud, iat: now, exp: now + 3600, ...claims(k) }));
  return s + '.' + b64u(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(s)));
}
const customToken = (env, uid) => saSign(env, (k) => ({ sub: k.client_email, uid }), 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit');
let ATK = null, ATK_AT = 0;
async function idt(env, path, body) {
  if (!ATK || Date.now() - ATK_AT > 3000e3) {
    const a = await saSign(env, () => ({ scope: 'https://www.googleapis.com/auth/identitytoolkit' }), 'https://oauth2.googleapis.com/token');
    const d = await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + a })).json();
    if (!d.access_token) throw new Error('google ' + (d.error || ''));
    ATK = d.access_token; ATK_AT = Date.now();
  }
  const r = await fetch(IDT + path, { method: 'POST', headers: { authorization: 'Bearer ' + ATK, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((d.error && d.error.message) || 'auth ' + r.status);
  return d;
}
async function ssoFind(env, feds, email) {
  for (const f of feds) { const u = ((await idt(env, ':lookup', { federatedUserId: [f] })).users || [])[0]; if (u) return u; }
  return email ? ((await idt(env, ':lookup', { email: [email] })).users || [])[0] || null : null;
}
async function vSso(req, env) {
  const pl = await verifyFb((req.headers.get('authorization') || '').replace(/^Bearer\s+/i, ''), SSO_FROM);
  if (!pl) return jres({ error: 'login' }, 401);
  const ids = (pl.firebase && pl.firebase.identities) || {};
  const feds = ['google.com', 'apple.com'].flatMap((p) => (ids[p] || []).slice(0, 1).map((rawId) => ({ providerId: p, rawId: String(rawId) })));
  if (!feds.length) return jres({ error: 'guest' }, 403); // زائر بلا حساب
  const email = pl.email && pl.email_verified === true ? String(pl.email).toLowerCase() : '';
  // الاسم الذي اختاره في تبيان؛ ومن أخفى اسمه هناك لا يُكتب له هنا اسم حسابه في Google
  let name = null; try { const b = await req.json(); if (typeof b.name === 'string') name = b.name; } catch (_) {}
  name = cut(name === null ? pl.name : name, 40).replace(/[\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff\u00ad\u115f\u1160\u3164]/g, '').trim();
  try {
    let u = await ssoFind(env, feds, email);
    if (!u) {
      try {
        const n = await idt(env, '', { ...(email ? { email, emailVerified: true } : {}), ...(name ? { displayName: name } : {}) });
        u = { localId: n.localId };
        // يُربط بحساب Google أو Apple نفسه، فإذا دخل من تطبيق كروما وجد الحساب ذاته
        for (const f of feds) await idt(env, ':update', { localId: n.localId, linkProviderUserInfo: { ...f, ...(email ? { email } : {}) } }).catch(() => {});
      } catch (e) {
        u = await ssoFind(env, feds, email); if (!u) throw e; // طلبان في لحظة واحدة
      }
    }
    if (u.disabled) return jres({ error: 'disabled' }, 403);
    return jres({ token: await customToken(env, u.localId) });
  } catch (e) { return jres({ error: 'server', why: cut(e.message, 80) }, 502); }
}
// فحص بلا أسرار: هل يستطيع المفتاح أن يبحث عن حساب ويفتح دخولاً؟ يُجرَّب مرة على حساب فحص يُحذف في الحال، ثم يُحفظ الجواب
async function ssoCheck(env) {
  const was = await getJSON(env, 'sso/check.json'); if (was && was.ok) return 'ok';
  let at = 'lookup';
  try {
    await idt(env, ':lookup', { email: ['sso-check@chromaquran.com'] });
    at = 'token'; const token = await customToken(env, 'sso-check');
    const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=AIzaSyBh7TcG9G91e8qkGUrUYLG3yqFUDRNS2k4', { method: 'POST', headers: { 'content-type': 'application/json', referer: 'https://chromaquran.com/' }, body: JSON.stringify({ token, returnSecureToken: true }) });
    const d = await r.json(); if (!r.ok) throw new Error((d.error && d.error.message) || r.status);
    at = 'delete'; await idt(env, ':delete', { localId: 'sso-check' });
    await putJSON(env, 'sso/check.json', { ok: true, at: Date.now() }); return 'ok';
  } catch (e) { return at + ': ' + cut(e.message, 120); }
}
const PID = /^[a-f0-9]{24,40}$/, cut = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').slice(0, n);
async function pushReg(req, env) {
  let b; try { b = JSON.parse((await req.text()).slice(0, 6000)); } catch (_) { return jres({ error: 'json' }, 400); }
  if (!PID.test(b.id || '')) return jres({ error: 'id' }, 400);
  const key = `push/t/${b.id}.json`, old = (await getJSON(env, key)) || {}, user = await bearer(req), now = Date.now();
  if (b.off) { await env.ALIGN.delete(key); return jres({ ok: true, off: 1 }); }
  const raw = String(b.t || ''), ios = b.p === 'ios'; let tok = old.tok || '', why = '';
  if (ios && !/^[a-f0-9]{64,200}$/.test(raw)) return jres({ error: 'token' }, 400);
  if (!ios && !/^[A-Za-z0-9:_-]{60,400}$/.test(raw)) return jres({ error: 'token' }, 400);
  if (old.raw !== raw || !tok) { if (ios) { const c = await apnsToFcm(env, raw); tok = c.tok; why = c.why; if (!tok) return jres({ error: 'apns', why: cut(why, 80) }, 502); } else tok = raw; }
  const tx = {}; if (b.tx && typeof b.tx === 'object') for (const k of ['f', 'l', 'u', 'p', 'n', 'n2', 'h']) if (b.tx[k]) tx[k] = cut(b.tx[k], 160);
  const on = b.on && typeof b.on === 'object' ? { f: b.on.f !== 0, l: b.on.l !== 0, w: b.on.w !== 0 } : (old.on || { f: true, l: true, w: true });
  const uid = user ? user.sub : '';
  await putJSON(env, key, { ...old, id: b.id, raw, tok, p: ios ? 'ios' : 'android', uid, lang: /^[a-z]{2,3}(-[A-Za-z]{2,4})?$/.test(b.lang || '') ? b.lang : 'ar', tz: Math.max(-840, Math.min(840, +b.tz || 0)), tx, on, at: now, first: old.first || now, nb: 0 });
  return jres({ ok: true });
}
// «جرّب إشعاراً»: يُرسل إلى الجهاز الذي طلبه وحده، 5 مرات في اليوم على الأكثر
async function pushTest(req, env) {
  let b; try { b = JSON.parse((await req.text()).slice(0, 400)); } catch (_) { return jres({ error: 'json' }, 400); }
  const key = `push/t/${b.id}.json`, d = PID.test(b.id || '') ? await getJSON(env, key) : null, day = Math.floor(Date.now() / 86400e3);
  if (!d || !d.tok) return jres({ error: 'none' }, 404);
  const n = d.td === day ? d.tn || 0 : 0; if (n >= 5) return jres({ error: 'limit' }, 429);
  const r = await fcmSend(env, d.tok, cut(b.t, 80) || 'القرآن كروما', cut(b.b, 160) || 'الإشعارات تعمل على هاتفك.', 'bell');
  await putJSON(env, key, { ...d, td: day, tn: n + 1 }); return jres({ ok: r.ok, why: r.why }, r.ok ? 200 : 502);
}
const arN = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`;
function pushText(d, k, o) {
  const ar = !d.tx || !d.tx.f || /^ar/.test(d.lang || 'ar'), T = (s) => String(s).replace('{n}', o.n).replace('{a}', o.a || '');
  if (k === 'f') return [ar ? (o.n === 1 && o.a ? `تابعك ${o.a}` : 'تابعك ' + arN(o.n, 'شخص', 'شخصان', 'أشخاص', 'شخصاً')) : T(d.tx.f), ar ? 'افتح الإشعارات لترى من تابعك.' : d.tx.h, 'bell'];
  if (k === 'l') { const p = []; if (o.l) p.push(ar ? 'أعجبت مقاطعك ' + arN(o.l, 'شخصاً واحداً', 'شخصين', 'أشخاص', 'شخصاً') : d.tx.l.replace('{n}', o.l)); if (o.u) p.push(ar ? 'واستعمل قالبك ' + arN(o.u, 'شخص', 'شخصان', 'أشخاص', 'شخصاً') : d.tx.u.replace('{n}', o.u)); if (ar && !o.l) p[0] = p[0].slice(1); return [p.join(ar ? '، ' : ' · '), ar ? 'هذا ما جرى اليوم على مقاطعك.' : d.tx.h, 'bell']; }
  if (k === 'p') return [ar ? `${o.a} نشر مقطعاً جديداً` : T(d.tx.p), o.s || '', 'v_' + o.id];
  return ar ? ['قالب جديد تصمّم به', 'افتح التطبيق واصنع مقطعك وانشره.', 'reels'] : [d.tx.n, d.tx.n2, 'reels'];
}
async function pushEvents(env) { // ما جرى منذ آخر مرة يُضاف إلى أحداث آخر ٣ أيام، فلا يُقرأ الحدث من القاعدة إلا مرة
  const K = 'push/ev.json', now = Date.now(), e = (await getJSON(env, K)) || { n: [], v: [], at: now - 6 * 3600e3 }, lo = now - 72 * 3600e3;
  const q = (c, f, x) => gQuery(env, { from: [{ collectionId: c }], where: { fieldFilter: { field: { fieldPath: 'at' }, op: 'GREATER_THAN', value: { [f]: x } } }, orderBy: [{ field: { fieldPath: 'at' }, direction: 'ASCENDING' }], limit: 1500 });
  const N = await q('notifs', 'integerValue', String(e.at)), V = await q('videos', 'integerValue', String(e.at));
  let max = e.at; for (const x of N) { max = Math.max(max, +x.at || 0); e.n.push({ to: x.to, f: x.from, a: cut(x.fromName, 40), k: x.kind, v: x.vid || x.v || '', at: +x.at }); }
  for (const x of V) { max = Math.max(max, +x.at || 0); if (x.hidden === true) continue; const fo = await gQuery(env, { from: [{ collectionId: 'follows' }], where: { fieldFilter: { field: { fieldPath: 't' }, op: 'EQUAL', value: { stringValue: x.uid } } }, limit: 500 }); e.v.push({ id: x.id, uid: x.uid, a: cut(x.author, 40), at: +x.at, cap: cut(x.cap, 60), fo: fo.filter((y) => y.k === 'u').map((y) => y.u) }); }
  e.at = Math.min(max, now); e.n = e.n.filter((x) => x.at > lo).slice(-6000); e.v = e.v.filter((x) => x.at > lo).slice(-400); e.run = now; await putJSON(env, K, e); return e;
}
function pushPick(d, e, now) { // ماذا يُرسل إلى هذا الجهاز الآن؟ شيء واحد على الأكثر في المرة
  const h = new Date(now + d.tz * 60e3).getUTCHours(); if (h < 9 || h >= 21) return null;
  const mine = d.uid ? e.n.filter((x) => x.to === d.uid && x.at > d.at) : [], uniq = (L, f) => [...new Map(L.map((x) => [f(x), x])).values()];
  if (d.on.l && h >= 19 && now - (d.ll || 0) > 20 * 3600e3) { const L = mine.filter((x) => x.at > (d.ll || 0)), l = uniq(L.filter((x) => x.k === 'like'), (x) => x.f).length, u = uniq(L.filter((x) => x.k === 'tpl'), (x) => x.f).length; if (l + u) return ['l', { l, u }, { ll: now }]; }
  if (d.on.f && now - (d.lf || 0) >= 4 * 3600e3 - 60e3) { const L = uniq(mine.filter((x) => x.k === 'follow' && x.at > (d.lf || 0)), (x) => x.f); if (L.length) return ['f', { n: L.length, a: L[0].a }, { lf: now }]; }
  if (d.on.w && h >= 17 && now - d.at > 24 * 3600e3 && now - (d.lw || 0) > 47 * 3600e3) {
    const p = d.uid && e.v.filter((x) => x.fo.includes(d.uid) && x.at > Math.max(d.at, d.lw || 0)).pop(); if (p) return ['p', { a: p.a, id: p.id, s: p.cap }, { lw: now }];
    if (now - d.at > 14 * 86400e3 && now - (d.lw || 0) > 7 * 86400e3 && (d.nb || 0) < 3) return ['n', {}, { lw: now, nb: (d.nb || 0) + 1 }];
  }
  return null;
}
async function runPush(env) {
  if (!env.FCM_KEY) return; const now = Date.now(), m = new Date(now).getUTCMinutes(); if (m % 30 !== 7) return;
  const e = await pushEvents(env); let cur, sent = 0, dead = 0, n = 0;
  do {
    const L = await env.ALIGN.list({ prefix: 'push/t/', cursor: cur, limit: 500 }); cur = L.truncated ? L.cursor : null;
    for (let i = 0; i < L.objects.length; i += 20) await Promise.all(L.objects.slice(i, i + 20).map(async (o) => {
      const d = await getJSON(env, o.key); if (!d || !d.tok) return; n++; const p = pushPick(d, e, now); if (!p || sent > 800) return;
      const [t, b, link] = pushText(d, p[0], p[1]), r = await fcmSend(env, d.tok, t, b, link);
      if (r.ok) { sent++; await putJSON(env, o.key, { ...d, ...p[2] }); } else if (r.status === 404 || r.why === 'UNREGISTERED') { dead++; await env.ALIGN.delete(o.key); }
    }));
  } while (cur);
  await putJSON(env, 'push/state.json', { at: now, devices: n, sent, dead });
}
// فحص بلا إرسال ولا أسرار: هل المفتاح يعمل مع Firebase والقاعدة؟
async function pushStatus(env) {
  const o = { key: !!env.FCM_KEY }; if (!o.key) return jres(o);
  try { const k = JSON.parse(env.FCM_KEY); o.project = k.project_id; await gToken(env); o.google = true; } catch (e) { o.error = cut(e.message, 120); return jres(o); }
  try { const r = await fcmSend(env, 'x'.repeat(140), 'x', 'x', '', true); o.fcm = r.status === 400 ? 'ok' : r.status + ' ' + r.why; } catch (e) { o.fcm = cut(e.message, 80); }
  try { const r = await apnsToFcm(env, 'a'.repeat(64)); o.apns = r.status + ' ' + cut(r.why, 80); } catch (e) { o.apns = cut(e.message, 80); }
  try { await gQuery(env, { from: [{ collectionId: 'notifs' }], limit: 1 }); o.db = true; } catch (e) { o.db = cut(e.message, 80); }
  o.sso = await ssoCheck(env).catch((e) => cut(e.message, 80));
  { const L = await env.ALIGN.list({ prefix: 'push/t/', limit: 1000 }); o.phones = L.objects.length + (L.truncated ? '+' : ''); }
  o.last = await getJSON(env, 'push/state.json'); return jres(o);
}

export default {
  async scheduled(_event, env, ctx) {
    // المسارات الثلاثة تعمل معاً كل دقيقة، كلٌّ بنموذجه وحدّه اليومي
    ctx.waitUntil(Promise.allSettled([runPush(env), runTgQueue(env).then(() => runTgFix(env)), cMerge(env), ...LANES.map((L) => runLane(env, L)), i18nTick(env)]));
  },
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/i18n/')) return i18nFetch(url, env);
    if (url.pathname === '/st/open') return stOpen(req, url, env);
    if (url.pathname === '/st/get') return stGet(url, env);
    if (url.pathname.startsWith('/c/')) {
      if (req.method === 'OPTIONS') return new Response(null, { headers: VCORS });
      if (req.method === 'POST' && url.pathname === '/c/add') return cAdd(req, env);
      if (url.pathname === '/c/all') return cAll(env);
      return jres({ error: 'not found' }, 404);
    }
    if (url.pathname.startsWith('/push/')) {
      if (req.method === 'OPTIONS') return new Response(null, { headers: VCORS });
      if (req.method === 'POST' && url.pathname === '/push/reg') return pushReg(req, env);
      if (req.method === 'POST' && url.pathname === '/push/test') return pushTest(req, env);
      if (url.pathname === '/push/status') return pushStatus(env);
      return jres({ error: 'not found' }, 404);
    }
    const sm = url.pathname.match(/^\/s\/([A-Za-z0-9_-]{6,40})(\.jpg)?$/);
    if (sm) return sm[2] ? sImg(env, sm[1]) : sPage(env, url, sm[1]);
    // تلاوات القرّاء المحفوظة هنا (مثل الشيخ يحيى الحجوري): /a/<القارئ>/<السورة>.mp3
    if (url.pathname === '/a/have') return aHave(env);
    if (url.pathname === '/a/index.json') return aIndex(env);
    if (url.pathname.startsWith('/a/pull/')) return aPull(env, url);
    if (url.pathname.startsWith('/a/')) {
      if (req.method === 'OPTIONS') return new Response(null, { headers: VCORS });
      const key = 'audio/' + decodeURIComponent(url.pathname.slice(3));
      if (!/^audio\/[a-z0-9-]+\/\d{3}\.mp3$/.test(key)) return new Response('not found', { status: 404, headers: VCORS });
      // الرفع بلا مفتاح: لا يُقبل إلا ملف بصمته (SHA-256) مسجّلة هنا سلفاً، ولا يُكتب فوق ملف موجود
      if (req.method === 'PUT') {
        const want = AUDIO_SHA[key];
        if (!want) return new Response('no', { status: 403, headers: VCORS });
        if (await env.ALIGN.head(key)) return new Response(JSON.stringify({ ok: true, key, kept: true }), { headers: { ...VCORS, 'content-type': 'application/json' } });
        const buf = await req.arrayBuffer();
        const got = [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map(b => b.toString(16).padStart(2, '0')).join('');
        if (got !== want) return new Response('hash', { status: 403, headers: VCORS });
        await env.ALIGN.put(key, buf, { httpMetadata: { contentType: 'audio/mpeg', cacheControl: 'public, max-age=31536000, immutable' } });
        return new Response(JSON.stringify({ ok: true, key, size: buf.byteLength }), { headers: { ...VCORS, 'content-type': 'application/json' } });
      }
      return vServe(req, env, key, 'audio/mpeg');
    }
    if (url.pathname.startsWith('/v/')) {
      if (req.method === 'OPTIONS') return new Response(null, { headers: VCORS });
      if (req.method === 'POST' && url.pathname === '/v/up') return vUpload(req, env, url);
      if (req.method === 'POST' && url.pathname === '/v/card') return vCard(req, env, url);
      if (req.method === 'POST' && url.pathname === '/v/thumb') return vThumb(req, env, url);
      if (req.method === 'POST' && url.pathname === '/v/live') return vLive(req, env);
      if (req.method === 'POST' && url.pathname === '/v/recap') return vRecap(req, env);
      if (req.method === 'POST' && url.pathname === '/v/sso') return vSso(req, env);
      if (req.method === 'POST' && url.pathname === '/v/tg') return vTg(req, env, url);
      if (url.pathname === '/v/tg/status') return tgStatus(env);
      { const lm = url.pathname.match(/^\/v\/live\/(\d{1,7})$/); if (lm) return vLiveNum(env, +lm[1]); }
      const key = decodeURIComponent(url.pathname.slice(3));
      if (/^videos\/\d{4}-\d{2}\/\d+\.mp4$/.test(key)) return vServe(req, env, key);
      return new Response('not found', { status: 404, headers: VCORS });
    }
    if (url.pathname === '/status') return new Response(JSON.stringify(await statusJSON(env)), { headers: { ...CORS, 'cache-control': 'public, max-age=30' } });
    // تجهيز نصوص إصدار من مكتبة تبيان عند الطلب (ما يفعله المسار وحده حين يصل إليه): للفحص، أو لتجهيزها مسبقاً
    const pm = url.pathname.match(/^\/align-ai\/prepare\/([a-z.]+)$/);
    if (pm && TB[pm[1]]) {
      let r;
      try { r = await ensureSrc(env, pm[1]); } catch (e) { r = 'error ' + String((e && e.message) || e).slice(0, 200); }
      return new Response(JSON.stringify({ edition: pm[1], result: r, meta: await getJSON(env, `align-src/${pm[1]}/_meta.json`) }), { headers: CORS });
    }
    if (url.pathname === '/align-ai/index.json') {
      return new Response(JSON.stringify({ format: 'align-ai/<edition>/<surah>.json → {"<ayah>": [text words, then one cut per Arabic word boundary], "_weak": [...], "_l3": [...], "_b3": [...], "_best": [...], "_na": [...]}', verses: 6236, editions: await progress(env), queue: QUEUE }), { headers: { ...CORS, 'cache-control': 'public, max-age=300' } });
    }
    const m = url.pathname.match(/^\/align-ai\/([a-z.]+)\/(\d+)\.json$/);
    if (m) {
      const o = await env.ALIGN.get(`align-ai/${m[1]}/${m[2]}.json`);
      if (!o) return new Response('{}', { status: 404, headers: CORS });
      return new Response(o.body, { headers: { ...CORS, 'cache-control': 'public, max-age=300' } });
    }
    return new Response(JSON.stringify({ ok: true }), { headers: CORS });
  },
};
