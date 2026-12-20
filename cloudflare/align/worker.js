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
