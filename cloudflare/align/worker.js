// تقسيم العبارات بالذكاء الاصطناعي (Gemini) على Cloudflare.
// لكل آية، ولكل موضع قصّ بين كلمتين: كم كلمة من التفسير أو الترجمة تخص ما قبله.
// يعمل كل دقيقة على دفعات صغيرة، ويحفظ النتائج في R2 (align-ai/<الإصدار>/<السورة>.json)
// بنفس صيغة ملفات التطبيق: لكل آية [عدد كلمات النص، ثم ن-1 حدًّا].
// يبدأ مما أُنجز سابقًا (ملفات الموقع chromaquran.com)، ويقف عند حدّ Gemini اليومي ثم يكمل وحده.
//   GET /status                      → كم أُنجز
//   GET /align-ai/<الإصدار>/<س>.json → النتيجة (يقرؤها التطبيق والموقع)

const SITE = 'https://chromaquran.com';
// المراحل: الميسر والإنجليزية أولاً، ثم بالطريقة نفسها كلها: الأردية والإندونيسية والفرنسية
// بعد الميسر والإنجليزية: لغات العالم، ثلاث لغات في كل مرحلة (اللغات التي تُكتب بلا مسافات كالصينية واليابانية والتايلندية لا تصلح لهذه الطريقة)
const STAGES = [['ar.muyassar', 'en.sahih'], ['fr.hamidullah', 'ur.jalandhry'], ['id.indonesian', 'tr.diyanet'], ['bn.bengali', 'ru.kuliev'],
  ['ms.basmeih', 'ha.gumi'], ['de.bubenheim', 'es.cortes'], ['hi.hindi', 'sw.barwani'], ['en.hilali', 'pt.elhayek'], ['so.abduh', 'uz.sodik'],
  ['az.musayev', 'ku.asan'], ['it.piccardo', 'sq.nahi'], ['ta.tamil', 'ml.abdulhameed'], ['tg.ayati', 'nl.keyzer'], ['en.pickthall', 'en.yusufali'],
  ['ko.korean', 'sv.bernstrom'], ['no.berg', 'pl.bielawskiego'], ['ro.grigore', 'cs.hrbek'], ['dv.divehi', 'sd.amroti'], ['ug.saleh', 'tt.nugman'], ['si.naseemismail']];
let EDITIONS = STAGES[0];
// كل نموذج له حدّ يومي مجاني خاص به؛ إذا انتهى حدّ أحدها انتقل إلى التالي، ويبدأ من الأول كل يوم جديد.
// Gemini 3.5 Flash Lite (500) ← Gemini 3.1 Flash Lite (500) ← Gemma 4 31B (14,400) ← Gemma 4 26B (14,400) ← Gemini Flash (20)
// المسار الأول (يكمل من حيث وصل): Gemma ذو الحد الكبير يملأ كل آية ناقصة في كل اللغات
const MODELS = ['gemma-4-26b-a4b-it', 'gemma-4-31b-it'];
// الدورة 3: كل ما قسّمه Gemma (الأصفر) يعيده Gemini.  الدورة 4: مراجعة المصحف كله من أوله إلى آخره بأقوى نموذج.
// (إعادة النموذج نفسه تعطي الجواب نفسه، فالمراجعة الحقيقية بنموذج أقوى؛ حدّه المجاني 20 في اليوم، ويسرع وحده إن فُعّل الدفع)
const STRONG = ['gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-3.1-flash-lite'];
const BEST = ['gemini-flash-latest'];
const isWeak = (m) => m.startsWith('gemma');
// يبدأ بما بقي (9–77) ثم يمرّ على البقية ليكمل أي آية فاتت
const ORDER = [...Array.from({ length: 69 }, (_, i) => 9 + i), ...Array.from({ length: 8 }, (_, i) => 1 + i), ...Array.from({ length: 37 }, (_, i) => 78 + i)];
const BATCHES_PER_RUN = 3;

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

async function getJSON(env, key) {
  const o = await env.ALIGN.get(key);
  return o ? o.json() : null;
}
async function putJSON(env, key, obj) {
  await env.ALIGN.put(key, JSON.stringify(obj), { httpMetadata: { contentType: 'application/json' } });
}

// ما أُنجز للسورة: من R2، وإلا من ملفات الموقع (ما أُنجز قبل النقل)
async function loadOut(env, ed, s) {
  const k = `align-ai/${ed}/${s}.json`;
  let d = await getJSON(env, k);
  if (d) return d;
  try {
    const r = await fetch(`${SITE}/align-ai/${ed}/${s}.json`);
    if (r.ok) d = await r.json();
  } catch (_) {}
  return d && typeof d === 'object' ? d : {};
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


// أولوية النتائج: ما راجعه أقوى نموذج (٣) ← ما أعاده Flash Lite بالطريقة الجديدة (٢) ← نتائج Gemini القديمة (١) ← Gemma (٠)
// فلا يكتب مسارٌ أضعف فوق ما كتبه مسارٌ أقوى، والمسارات الثلاثة تعمل معاً في الوقت نفسه
function rankOf(O, a) {
  if ((O._b3 || []).includes(a)) return 3;
  if ((O._l3 || []).includes(a)) return 2;
  if (!(String(a) in O)) return -1;
  return (O._weak || []).includes(a) ? 0 : 1;
}
function setList(O, k, a, on) {
  const S = new Set(O[k] || []);
  if (on) S.add(a); else S.delete(a);
  if (S.size) O[k] = [...S].sort((x, y) => x - y); else delete O[k];
}
function applyOp(O, op) {
  if (rankOf(O, op.a) > op.rank) return false;
  O[String(op.a)] = op.val;
  setList(O, '_weak', op.a, op.weak);
  setList(O, '_best', op.a, op.best);
  if (op.mark) setList(O, op.mark, op.a, true);
  return true;
}
// يُقرأ الملف من جديد قبل الكتابة ثم تُضاف إليه التغييرات، حتى لا يمحو مسارٌ ما كتبه مسارٌ آخر في اللحظة نفسها
async function writeOps(env, ed, s, ops) {
  if (!ops.length) return;
  const O = await loadOut(env, ed, s);
  for (const op of ops) applyOp(O, op);
  const E = Object.entries(O);
  const sorted = Object.fromEntries([...E.filter(([k]) => /^\d+$/.test(k)).sort((x, y) => +x[0] - +y[0]), ...E.filter(([k]) => !/^\d+$/.test(k))]);
  await putJSON(env, `align-ai/${ed}/${s}.json`, sorted);
}

async function ask(env, batch, model, eds, short) {
  eds = eds || EDITIONS;
  const parts = [];
  for (const [a, W, T] of batch) {
    parts.push(`Verse ${a}\nArabic: ${W.map((w, i) => i + ':' + w).join(' ')}`);
    for (const ed of eds) parts.push(`${ed}: ${T[ed].map((w, i) => i + ':' + w).join(' ')}`);
    parts.push('');
  }
  const body = {
    contents: [{ role: 'user', parts: [{ text: (short ? PROMPT_SHORT : PROMPT) + '\n\n' + parts.join('\n') }] }],
    generationConfig: { temperature: 0, maxOutputTokens: 4096, responseMimeType: 'application/json', thinkingConfig: { thinkingBudget: 0 } },
  };
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_API_KEY}`;
  let r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (r.status === 400) {
    delete body.generationConfig.thinkingConfig;
    r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  }
  if (r.status === 400) {
    delete body.generationConfig.responseMimeType; // بعض نماذج Gemma لا تقبل وضع JSON
    r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  }
  if (r.status === 429) {
    const t = await r.text();
    return /PerDay|per day|daily/i.test(t) ? { limit: true } : { busy: true }; // حدّ اليوم أم حدّ الدقيقة فقط
  }
  if (r.status === 404) return { limit: true, missing: true }; // النموذج غير متاح: ننتقل إلى التالي
  if (!r.ok) return { error: 'gemini ' + r.status };
  const j = await r.json();
  let txt = (j?.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
  const fb = txt.indexOf('{'), ab = txt.indexOf('[');
  const st0 = fb < 0 ? ab : ab < 0 ? fb : Math.min(fb, ab);
  if (st0 > 0) txt = txt.slice(st0);
  txt = txt.replace(/```\s*$/, '').trim();
  try {
    let res = JSON.parse(txt);
    if (Array.isArray(res)) res = { verses: res };
    return { res };
  } catch (_) {
    return { error: 'bad json' };
  }
}

async function runOnce(env) {
  if (!env.GEMINI_API_KEY) return 'no key';
  const st = (await getJSON(env, 'align-ai/state.json')) || { idx: 0, model: 0, pausedUntil: 0, lockUntil: 0, done: 0 };
  const now = Date.now();
  if (!st.v2) { st.v2 = true; st.fails = {}; st.idx = 0; st.phase2 = false; } // الطريقة الجديدة: تبدأ من جديد على كل آية ناقصة
  if (!st.v3) { st.v3 = true; if (st.phase3 || st.phase4) { st.idx = ORDER.length; st.phase2 = true; } } // المراجعة صار لها مساران مستقلان
  const day = new Date(now - 8 * 3600 * 1000).toISOString().slice(0, 10); // يوم كاليفورنيا (يتجدد فيه حدّ Gemini)
  if (st.day !== day) { st.day = day; st.model = 0; st.pausedUntil = 0; }
  if (st.pausedUntil > now || st.lockUntil > now) return 'waiting';
  st.stage = st.stage || 0;
  if (st.mainDone) return 'main done';
  if (st.idx >= ORDER.length) {
    if (st.phase2 || st.phase3 || st.phase4) {
      if (st.stage + 1 < STAGES.length) { st.stage++; st.phase2 = false; st.phase3 = false; st.phase4 = false; st.fails = {}; st.fails3 = {}; } // لغات أخرى بالخطوات نفسها
      else { st.mainDone = true; st.phase3 = false; st.phase4 = false; await putJSON(env, 'align-ai/state.json', st); return 'main done'; }
    } else st.phase2 = true;
    st.idx = 0; st.model = 0;
  }
  EDITIONS = STAGES[st.stage];
  const LIST = MODELS; // الدورة الثانية: الآيات التي فشلت تُعاد وحدها (حتى ١٠ مرات) حتى لا تبقى آية
  st.lockUntil = now + 55000;
  await putJSON(env, 'align-ai/state.json', st);

  let msg = '';
  runOnce.ops = null;
  try {
    // تخطّي السور المكتملة (حتى 6 في الدورة الواحدة)
    let s, q, outs, todo;
    for (let hop = 0; ; hop++) {
      s = ORDER[st.idx];
      q = await (await fetch(`${SITE}/quran/${s}.json`)).json();
      outs = {};
      for (const ed of EDITIONS) outs[ed] = await loadOut(env, ed, s);
      // الآيات التي فشلت مطابقتها مرتين تُترك (يقدّرها التطبيق بالطول)، حتى لا تُعاد كل دقيقة فتستهلك حدّ اليوم
      st.fails = st.fails || {};
      const F = st.fails[s] || {};
      todo = [];
      q.forEach((v, i) => {
        const n = appWords(v).length;
        if (n < 2) return;
        if (st.phase3) {
          const F3 = (st.fails3 || {})[s] || {};
          const need = (ed) => st.phase4 ? !(outs[ed]._rev || []).includes(i + 1) : (outs[ed]._weak || []).includes(i + 1);
          if ((F3[i + 1] || 0) < 3 && EDITIONS.some(need)) todo.push(i + 1);
        } else if ((F[i + 1] || 0) < (st.phase2 ? 10 : 2) && EDITIONS.some((ed) => !(String(i + 1) in outs[ed]))) todo.push(i + 1);
      });
      if (todo.length || hop >= 5) break;
      st.idx++;
      if (st.idx >= ORDER.length) break;
    }
    if (!todo.length) {
      msg = 'surah ' + s + ' complete';
      if (st.idx < ORDER.length && ORDER[st.idx] === s) st.idx++;
    } else {
      let i = 0;
      for (let b = 0; b < BATCHES_PER_RUN && i < todo.length; b++) {
        // نصوص الإصدارين لهذه الدفعة فقط (أخف على الخادم)
        const first = todo[i];
        const batch = [];
        let words = 0;
        const lastPossible = Math.min(todo.length, i + 8);
        const span = todo[lastPossible - 1] - first + 1;
        const tr = await (await fetch(`https://api.alquran.cloud/v1/surah/${s}/editions/${EDITIONS.join(',')}?offset=${first - 1}&limit=${span}`)).json();
        const tx = {}; // الإصدار → رقم الآية → النص
        for (const d of tr.data) {
          tx[d.edition.identifier] = {};
          for (const a of d.ayahs) tx[d.edition.identifier][a.numberInSurah] = a.text;
        }
        while (i < todo.length && batch.length < (st.phase2 ? 1 : 4) && words < 360) {
          const a = todo[i];
          const k = a - first;
          if (k >= span) break;
          const W = appWords(q[a - 1]);
          const T = {};
          for (const ed of EDITIONS) T[ed] = String((tx[ed] || {})[a] || '').split(/\s+/).filter(Boolean);
          if (EDITIONS.some((ed) => !T[ed].length)) { i++; continue; }
          batch.push([a, W, T]);
          words += W.length + EDITIONS.reduce((x, ed) => x + T[ed].length, 0);
          i++;
        }
        const r = await ask(env, batch, LIST[st.model] || LIST[0], null, (st.slow || 0) >= 3);
        if (r.error && /52\d/.test(r.error)) st.slow = (st.slow || 0) + 1; else if (!r.error) st.slow = Math.max(0, (st.slow || 0) - 1);
        if (r.busy) { msg = 'busy ' + LIST[st.model]; break; }
        if (r.limit) {
          if (st.model + 1 < LIST.length) {
            st.model++;
          } else {
            st.model = 0;
            st.pausedUntil = Date.now() + 60 * 60 * 1000; // حدّ اليوم: نعيد المحاولة بعد ساعة
          }
          msg = 'limit → ' + (LIST[st.model] || LIST[0]);
          break;
        }
        if (r.error) {
          // خطأ أو انتهاء مهلة (مثل 524): تُحسب محاولة على آيات الدفعة حتى لا يقف المسار على السورة نفسها
          msg = r.error;
          st.fails = st.fails || {};
          const FE = (st.fails[s] = st.fails[s] || {});
          for (const [a] of batch) FE[a] = (FE[a] || 0) + 1;
          if (/52\d|503|500/.test(r.error)) { st.model = (st.model + 1) % LIST.length; break; } // النموذج بطيء أو مشغول: نجرّب الآخر في الدقيقة التالية
          continue;
        }
        const got = {};
        for (const v of r.res?.verses || []) {
          if (v && typeof v === 'object') got[parseInt(v.a, 10)] = v.texts && typeof v.texts === 'object' ? v.texts : {};
        }
        const model = LIST[st.model] || LIST[0];
        st.fails3 = st.fails3 || {};
        const OPS = (runOnce.ops = runOnce.ops || {});
        const F = st.phase3 ? (st.fails3[s] = st.fails3[s] || {}) : (st.fails[s] = st.fails[s] || {});
        for (const [a, W, T] of batch) {
          const g = got[a] || {};
          let ok = true;
          for (const ed of EDITIONS) {
            const O = outs[ed];
            if (st.phase4 ? (O._rev || []).includes(a) : st.phase3 ? !(O._weak || []).includes(a) : String(a) in O) continue;
            const c = clean(g[ed], W.length, T[ed].length);
            if (c) {
              if (!(String(a) in O)) st.done++;
              O[String(a)] = [T[ed].length, ...c];
              (OPS[ed] = OPS[ed] || []).push({ a, val: [T[ed].length, ...c], rank: isWeak(model) ? 0 : 1, weak: isWeak(model), best: false });
              // ما قسّمه النموذج الأخف (Gemma) يُعلَّم «ضعيفاً» فيظهر في التطبيق بالأصفر حتى يراجعه الأقوى
              const wk = new Set(O._weak || []);
              if (isWeak(model)) wk.add(a); else wk.delete(a);
              if (wk.size) O._weak = [...wk].sort((x, y) => x - y); else delete O._weak;
              // ما قسّمه أو راجعه أقوى نموذج يُعلَّم «أقوى» فيظهر أخضر، وما قسّمه Flash Lite يظهر أخضر مائلاً إلى الصفرة
              const bs = new Set(O._best || []);
              if (BEST.includes(model)) bs.add(a); else bs.delete(a);
              if (bs.size) O._best = [...bs].sort((x, y) => x - y); else delete O._best;
              if (st.phase4) O._rev = [...new Set([...(O._rev || []), a])].sort((x, y) => x - y);
            } else ok = false;
          }
          if (!ok) F[a] = (F[a] || 0) + 1; else delete F[a];
        }
        msg = 'surah ' + s + ' verses ' + batch[0][0] + '-' + batch[batch.length - 1][0];
      }
      const OPS = runOnce.ops || {}; runOnce.ops = null;
      for (const ed of EDITIONS) await writeOps(env, ed, s, OPS[ed] || []);
    }
  } catch (e) {
    msg = 'error ' + String(e).slice(0, 200);
  }
  st.lockUntil = 0;
  st.last = msg;
  st.at = new Date().toISOString();
  await putJSON(env, 'align-ai/state.json', st);
  return msg;
}


// المساران الآخران يمرّان على المصحف كله من أوله بالطريقة الجديدة (من معنى إلى معنى) وعلى اللغات الخمس معاً:
//   lite: Gemini Flash Lite (٥٠٠+٥٠٠ في اليوم)  ← نتيجته أقوى من Gemma
//   best: أقوى نموذج (٢٠ في اليوم، بطيء)        ← نتيجته الأقوى، ولا يكتب فوقها أحد
const LANES = [
  { name: 'lite', models: ['gemini-flash-lite-latest', 'gemini-3.1-flash-lite'], mark: '_l3', rank: 2, best: false, batches: 2 },
  { name: 'best', models: ['gemini-flash-latest', 'gemini-3-flash-preview'], mark: '_b3', rank: 3, best: true, batches: 1 },
];
const ALL_ED = ['ar.muyassar', 'en.sahih', 'ur.jalandhry', 'id.indonesian', 'fr.hamidullah']; // المساران الأقوى يبقيان على اللغات الخمس الأولى حتى لا يكبر الطلب
const ORDER_ALL = Array.from({ length: 114 }, (_, i) => i + 1);
async function runLane(env, L) {
  const key = `align-ai/lane-${L.name}.json`;
  const st = (await getJSON(env, key)) || { idx: 0, model: 0, pausedUntil: 0, lockUntil: 0, done: 0, fails: {} };
  const now = Date.now();
  const day = new Date(now - 8 * 3600 * 1000).toISOString().slice(0, 10);
  if (st.day !== day) { st.day = day; st.model = 0; st.pausedUntil = 0; }
  if (st.idx >= ORDER_ALL.length) return L.name + ': all done';
  if (st.pausedUntil > now || st.lockUntil > now) return L.name + ': waiting';
  st.lockUntil = now + 55000;
  await putJSON(env, key, st);
  let msg = '';
  try {
    let s, q, outs, todo;
    for (let hop = 0; ; hop++) {
      s = ORDER_ALL[st.idx];
      q = await (await fetch(`${SITE}/quran/${s}.json`)).json();
      outs = {};
      for (const ed of ALL_ED) outs[ed] = await loadOut(env, ed, s);
      const F = (st.fails[s] = st.fails[s] || {});
      todo = [];
      q.forEach((v, i) => {
        const a = i + 1;
        if (appWords(v).length < 2 || (F[a] || 0) >= 3) return;
        if (ALL_ED.some((ed) => rankOf(outs[ed], a) < L.rank)) todo.push(a);
      });
      if (todo.length || hop >= 8) break;
      st.idx++;
      if (st.idx >= ORDER_ALL.length) break;
    }
    if (!todo.length) msg = 'surah ' + s + ' complete';
    else {
      let i = 0;
      const OPS = {};
      for (let b = 0; b < L.batches && i < todo.length; b++) {
        const first = todo[i], lastPossible = Math.min(todo.length, i + 6), span = todo[lastPossible - 1] - first + 1;
        const tr = await (await fetch(`https://api.alquran.cloud/v1/surah/${s}/editions/${ALL_ED.join(',')}?offset=${first - 1}&limit=${span}`)).json();
        const tx = {};
        for (const d of tr.data) { tx[d.edition.identifier] = {}; for (const a of d.ayahs) tx[d.edition.identifier][a.numberInSurah] = a.text; }
        const batch = [];
        let words = 0;
        while (i < todo.length && batch.length < 6 && words < 900) {
          const a = todo[i];
          if (a - first >= span) break;
          const W = appWords(q[a - 1]), T = {};
          for (const ed of ALL_ED) T[ed] = String((tx[ed] || {})[a] || '').split(/\s+/).filter(Boolean);
          i++;
          if (ALL_ED.some((ed) => !T[ed].length)) continue;
          batch.push([a, W, T]);
          words += W.length + ALL_ED.reduce((x, ed) => x + T[ed].length, 0);
        }
        if (!batch.length) continue;
        const model = L.models[st.model] || L.models[0];
        const r = await ask(env, batch, model, ALL_ED);
        if (r.busy) { msg = 'busy ' + model; break; }
        if (r.limit) {
          if (st.model + 1 < L.models.length) st.model++;
          else { st.model = 0; st.pausedUntil = Date.now() + 60 * 60 * 1000; }
          msg = 'limit → ' + (L.models[st.model] || L.models[0]);
          break;
        }
        if (r.error) { msg = r.error; for (const [a] of batch) st.fails[s][a] = (st.fails[s][a] || 0) + 1; continue; }
        const got = {};
        for (const v of r.res?.verses || []) if (v && typeof v === 'object') got[parseInt(v.a, 10)] = v.texts && typeof v.texts === 'object' ? v.texts : {};
        for (const [a, W, T] of batch) {
          const g = got[a] || {};
          let ok = true;
          for (const ed of ALL_ED) {
            const c = clean(g[ed], W.length, T[ed].length);
            if (c) (OPS[ed] = OPS[ed] || []).push({ a, val: [T[ed].length, ...c], rank: L.rank, weak: false, best: L.best, mark: L.mark });
            else ok = false;
          }
          if (ok) { delete st.fails[s][a]; st.done = (st.done || 0) + 1; } else st.fails[s][a] = (st.fails[s][a] || 0) + 1;
        }
        msg = 'surah ' + s + ' verses ' + batch[0][0] + '-' + batch[batch.length - 1][0];
      }
      for (const ed of ALL_ED) await writeOps(env, ed, s, OPS[ed] || []);
    }
  } catch (e) {
    msg = 'error ' + String(e).slice(0, 200);
  }
  st.lockUntil = 0;
  st.last = msg;
  st.at = new Date().toISOString();
  await putJSON(env, key, st);
  return L.name + ': ' + msg;
}

// ===== مقاطع الناس للعامة: تُحفظ في R2 (videos/<السنة-الشهر>/<الرقم>.mp4)، عشرة مقاطع في اليوم لكل شخص =====
const FB_PROJECT = 'quran-chroma';
const V_DAILY = 10, V_MAX = 40 * 1048576;
let JWKS = null, JWKS_AT = 0;
const b64uStr = (s) => atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
const b64uBytes = (s) => Uint8Array.from(b64uStr(s), (c) => c.charCodeAt(0));
// يتحقق من دخول المستخدم بحسابه في Firebase (توقيع Google)
async function verifyFb(token) {
  try {
    const [h, p, sg] = String(token || '').split('.');
    const hdr = JSON.parse(b64uStr(h)), pl = JSON.parse(b64uStr(p));
    if (pl.aud !== FB_PROJECT || pl.iss !== 'https://securetoken.google.com/' + FB_PROJECT || !pl.sub || pl.exp * 1000 < Date.now()) return null;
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
  if (used >= V_DAILY) return new Response(JSON.stringify({ error: 'limit' }), { status: 429, headers: { ...VCORS, 'content-type': 'application/json' } });
  const buf = await req.arrayBuffer();
  if (!buf.byteLength || buf.byteLength > V_MAX) return new Response(JSON.stringify({ error: 'big' }), { status: 413, headers: { ...VCORS, 'content-type': 'application/json' } });
  const d = new Date(), key = `videos/${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}/${num}.mp4`;
  await env.ALIGN.put(key, buf, { httpMetadata: { contentType: 'video/mp4', cacheControl: 'public, max-age=31536000, immutable' }, customMetadata: { uid: user.sub, num: String(num) } });
  await putJSON(env, qk, { d: day, n: used + 1 });
  // تليجرام للنشر فقط: نسخة المقطع تدخل طابوراً يُرسَل منه 15 مقطعاً في الدقيقة على الأكثر (لا يُجلب من تليجرام شيء)
  let tgq = false;
  if (env.TG_BOT_TOKEN && env.TG_CHAT_ID && buf.byteLength <= 49 * 1048576 && url.searchParams.get('notg') !== '1') { // notg: نسخة مصحَّحة من مقطع منشور، لا تُرسل إلى تليجرام ثانية
    const cap = (url.searchParams.get('cap') || '').slice(0, 1000);
    await putJSON(env, `tgq/${String(Date.now()).padStart(14, '0')}-${num}.json`, { key, num, cap, tries: 0 });
    tgq = true;
  }
  return new Response(JSON.stringify({ key, url: `${url.origin}/v/${key}`, size: buf.byteLength, left: V_DAILY - used - 1, tgq }), { headers: { ...VCORS, 'content-type': 'application/json' } });
}
// طابور تليجرام: كل دقيقة يُرسَل 15 مقطعاً على الأكثر بالترتيب، والباقي ينتظر دوره؛ وإن رفض تليجرام مؤقتاً يُعاد لاحقاً
const TG_PER_MIN = 15;
async function runTgQueue(env) {
  if (!env.TG_BOT_TOKEN || !env.TG_CHAT_ID) return;
  const pause = (await getJSON(env, 'tgq-state/pause.json')) || {};
  if (pause.until && Date.now() < pause.until) return;
  const list = await env.ALIGN.list({ prefix: 'tgq/', limit: TG_PER_MIN });
  for (const o of list.objects) {
    const job = await getJSON(env, o.key); if (!job) { await env.ALIGN.delete(o.key); continue; }
    const v = await env.ALIGN.get(job.key); if (!v) { await env.ALIGN.delete(o.key); continue; }
    const fd = new FormData();
    fd.append('chat_id', env.TG_CHAT_ID);
    if (job.cap) fd.append('caption', job.cap);
    fd.append('supports_streaming', 'true');
    fd.append('video', new File([await v.arrayBuffer()], `quran-chroma-${job.num}.mp4`, { type: 'video/mp4' }));
    let r, d = {};
    try { r = await fetch(`https://api.telegram.org/bot${env.TG_BOT_TOKEN}/sendVideo`, { method: 'POST', body: fd }); d = await r.json().catch(() => ({})); } catch (_) {}
    if (r && r.ok && d.ok) {
      await putJSON(env, `tgd/${job.num}.json`, { file_id: d.result && d.result.video ? d.result.video.file_id : '', message_id: d.result ? d.result.message_id : 0, at: Date.now() });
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

export default {
  async scheduled(_event, env, ctx) {
    // المسارات الثلاثة تعمل معاً كل دقيقة، كلٌّ بنموذجه وحدّه اليومي
    ctx.waitUntil(Promise.allSettled([runOnce(env), runTgQueue(env), cMerge(env), ...LANES.map((L) => runLane(env, L))]));
  },
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/c/')) {
      if (req.method === 'OPTIONS') return new Response(null, { headers: VCORS });
      if (req.method === 'POST' && url.pathname === '/c/add') return cAdd(req, env);
      if (url.pathname === '/c/all') return cAll(env);
      return jres({ error: 'not found' }, 404);
    }
    const sm = url.pathname.match(/^\/s\/([A-Za-z0-9_-]{6,40})(\.jpg)?$/);
    if (sm) return sm[2] ? sImg(env, sm[1]) : sPage(env, url, sm[1]);
    // تلاوات القرّاء المحفوظة هنا (مثل الشيخ يحيى الحجوري): /a/<القارئ>/<السورة>.mp3
    if (url.pathname.startsWith('/a/')) {
      if (req.method === 'OPTIONS') return new Response(null, { headers: VCORS });
      const key = 'audio/' + decodeURIComponent(url.pathname.slice(3));
      if (!/^audio\/[a-z0-9-]+\/\d{3}\.mp3$/.test(key)) return new Response('not found', { status: 404, headers: VCORS });
      // الرفع بمفتاح الرفع الخاص (AUDIO_UPLOAD_KEY في إعدادات الـ Worker) فقط
      if (req.method === 'PUT') {
        if (!env.AUDIO_UPLOAD_KEY || req.headers.get('x-upload-key') !== env.AUDIO_UPLOAD_KEY) return new Response('no', { status: 403, headers: VCORS });
        const buf = await req.arrayBuffer();
        await env.ALIGN.put(key, buf, { httpMetadata: { contentType: 'audio/mpeg', cacheControl: 'public, max-age=31536000, immutable' } });
        return new Response(JSON.stringify({ ok: true, key, size: buf.byteLength }), { headers: { ...VCORS, 'content-type': 'application/json' } });
      }
      return vServe(req, env, key, 'audio/mpeg');
    }
    if (url.pathname.startsWith('/v/')) {
      if (req.method === 'OPTIONS') return new Response(null, { headers: VCORS });
      if (req.method === 'POST' && url.pathname === '/v/up') return vUpload(req, env, url);
      if (req.method === 'POST' && url.pathname === '/v/card') return vCard(req, env, url);
      const key = decodeURIComponent(url.pathname.slice(3));
      if (/^videos\/\d{4}-\d{2}\/\d+\.mp4$/.test(key)) return vServe(req, env, key);
      return new Response('not found', { status: 404, headers: VCORS });
    }
    if (url.pathname === '/status') {
      const st = (await getJSON(env, 'align-ai/state.json')) || {};
      const s = ORDER[st.idx || 0];
      return new Response(
        JSON.stringify({ surah: st.mainDone ? 'done' : s || 'done', position: (st.idx || 0) + 1, of: ORDER.length, phase: st.phase2 ? 2 : 1, stage: (st.stage || 0) + 1, editions: STAGES[st.stage || 0], model: MODELS[st.model || 0], done: st.done, failed: Object.entries(st.fails || {}).flatMap(([x, F]) => Object.keys(F).map((a) => x + ':' + a)), last: st.last, at: st.at, key: !!env.GEMINI_API_KEY,
          lanes: Object.fromEntries(await Promise.all(LANES.map(async (L) => { const t = (await getJSON(env, `align-ai/lane-${L.name}.json`)) || {}; return [L.name, { surah: ORDER_ALL[t.idx || 0] || 'done', model: L.models[t.model || 0], done: t.done || 0, failed: Object.entries(t.fails || {}).flatMap(([x, F]) => Object.entries(F).filter(([, n]) => n >= 3).map(([a]) => x + ':' + a)), last: t.last, at: t.at }]; }))) }),
        { headers: CORS },
      );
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
