// تقسيم العبارات بالذكاء الاصطناعي (Gemini) على Cloudflare.
// لكل آية، ولكل موضع قصّ بين كلمتين: كم كلمة من التفسير أو الترجمة تخص ما قبله.
// يعمل كل دقيقة على دفعات صغيرة، ويحفظ النتائج في R2 (align-ai/<الإصدار>/<السورة>.json)
// بنفس صيغة ملفات التطبيق: لكل آية [عدد كلمات النص، ثم ن-1 حدًّا].
// يبدأ مما أُنجز سابقًا (ملفات الموقع chromaquran.com)، ويقف عند حدّ Gemini اليومي ثم يكمل وحده.
//   GET /status                      → كم أُنجز
//   GET /align-ai/<الإصدار>/<س>.json → النتيجة (يقرؤها التطبيق والموقع)

const SITE = 'https://chromaquran.com';
// المراحل: الميسر والإنجليزية أولاً، ثم بالطريقة نفسها كلها: الأردية والإندونيسية والفرنسية
const STAGES = [['ar.muyassar', 'en.sahih'], ['ur.jalandhry', 'id.indonesian', 'fr.hamidullah']];
let EDITIONS = STAGES[0];
// كل نموذج له حدّ يومي مجاني خاص به؛ إذا انتهى حدّ أحدها انتقل إلى التالي، ويبدأ من الأول كل يوم جديد.
// Gemini 3.5 Flash Lite (500) ← Gemini 3.1 Flash Lite (500) ← Gemma 4 31B (14,400) ← Gemma 4 26B (14,400) ← Gemini Flash (20)
const MODELS = ['gemini-flash-lite-latest', 'gemini-3.1-flash-lite', 'gemma-4-31b-it', 'gemma-4-26b-a4b-it', 'gemini-flash-latest'];
// الدورة 3: كل ما قسّمه Gemma (الأصفر) يعيده Gemini.  الدورة 4: مراجعة المصحف كله من أوله إلى آخره بأقوى نموذج.
// (إعادة النموذج نفسه تعطي الجواب نفسه، فالمراجعة الحقيقية بنموذج أقوى؛ حدّه المجاني 20 في اليوم، ويسرع وحده إن فُعّل الدفع)
const STRONG = ['gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-3.1-flash-lite'];
const BEST = ['gemini-flash-latest'];
const isWeak = (m) => m.startsWith('gemma');
// يبدأ بما بقي (9–77) ثم يمرّ على البقية ليكمل أي آية فاتت
const ORDER = [...Array.from({ length: 69 }, (_, i) => 9 + i), ...Array.from({ length: 8 }, (_, i) => 1 + i), ...Array.from({ length: 37 }, (_, i) => 78 + i)];
const BATCHES_PER_RUN = 3;

const PROMPT = `You align Quran verses with a parallel text (a translation or an Arabic tafsir) phrase by phrase.
For every verse you get the Arabic words numbered from 0 (n words), and for each named text its words numbered from 0 (m words).
Split the verse into its natural phrases (where a reciter would pause, usually 2 to 8 words each). For each text return a list of pairs [a, t]:
a = index of the LAST Arabic word of a phrase, t = how many words at the start of the text belong to the verse up to and including that phrase.
Rules: a strictly increasing, t non-decreasing, 0 <= t <= m. The last pair must be [n-1, m]. Keep explanatory words, brackets and commentary with the phrase they explain; never split inside [...] or (...).
Answer only JSON: {"verses":[{"a":<verse number>,"texts":{"<text name>":[[a,t],[a,t],...]}}]}`;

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

async function ask(env, batch, model) {
  const parts = [];
  for (const [a, W, T] of batch) {
    parts.push(`Verse ${a}\nArabic: ${W.map((w, i) => i + ':' + w).join(' ')}`);
    for (const ed of EDITIONS) parts.push(`${ed}: ${T[ed].map((w, i) => i + ':' + w).join(' ')}`);
    parts.push('');
  }
  const body = {
    contents: [{ role: 'user', parts: [{ text: PROMPT + '\n\n' + parts.join('\n') }] }],
    generationConfig: { temperature: 0, responseMimeType: 'application/json', thinkingConfig: { thinkingBudget: 0 } },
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
  const day = new Date(now - 8 * 3600 * 1000).toISOString().slice(0, 10); // يوم كاليفورنيا (يتجدد فيه حدّ Gemini)
  if (st.day !== day) { st.day = day; st.model = 0; st.pausedUntil = 0; }
  if (st.pausedUntil > now || st.lockUntil > now) return 'waiting';
  st.stage = st.stage || 0;
  if (st.idx >= ORDER.length) {
    if (st.phase4) return 'all done';
    if (st.phase3 && st.stage + 1 < STAGES.length) { st.stage++; st.phase2 = false; st.phase3 = false; st.fails = {}; st.fails3 = {}; } // لغات أخرى بالخطوات نفسها
    else if (st.phase3) { st.phase4 = true; st.fails3 = {}; }
    else if (st.phase2) { st.phase3 = true; st.fails3 = {}; }
    else st.phase2 = true;
    st.idx = 0; st.model = 0;
  }
  EDITIONS = st.phase4 ? STAGES.flat() : STAGES[st.stage]; // المراجعة الأخيرة بأقوى نموذج على كل اللغات
  const LIST = st.phase4 ? BEST : st.phase3 ? STRONG : MODELS; // الدورة الثانية: الآيات التي فشلت تُعاد وحدها (حتى ١٠ مرات) بالنموذج نفسه ذي الحد الكبير حتى لا تبقى آية
  st.lockUntil = now + 55000;
  await putJSON(env, 'align-ai/state.json', st);

  let msg = '';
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
        while (i < todo.length && batch.length < (st.phase2 ? 1 : 8) && words < 520) {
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
        const r = await ask(env, batch, LIST[st.model] || LIST[0]);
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
          msg = r.error;
          continue;
        }
        const got = {};
        for (const v of r.res?.verses || []) {
          if (v && typeof v === 'object') got[parseInt(v.a, 10)] = v.texts && typeof v.texts === 'object' ? v.texts : {};
        }
        const model = LIST[st.model] || LIST[0];
        st.fails3 = st.fails3 || {};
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
      for (const ed of EDITIONS) {
        const E = Object.entries(outs[ed]);
        const sorted = Object.fromEntries([...E.filter(([k]) => /^\d+$/.test(k)).sort((x, y) => +x[0] - +y[0]), ...E.filter(([k]) => !/^\d+$/.test(k))]);
        await putJSON(env, `align-ai/${ed}/${s}.json`, sorted);
      }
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

export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(runOnce(env));
  },
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/status') {
      const st = (await getJSON(env, 'align-ai/state.json')) || {};
      const s = ORDER[st.idx || 0];
      return new Response(
        JSON.stringify({ surah: s || 'done', position: (st.idx || 0) + 1, of: ORDER.length, phase: st.phase4 ? 4 : st.phase3 ? 3 : st.phase2 ? 2 : 1, editions: st.phase4 ? STAGES.flat() : STAGES[st.stage || 0], model: (st.phase4 ? BEST : st.phase3 ? STRONG : MODELS)[st.model || 0], done: st.done, failed: Object.entries(st.fails || {}).flatMap(([x, F]) => Object.keys(F).map((a) => x + ':' + a)), last: st.last, at: st.at, key: !!env.GEMINI_API_KEY }),
        { headers: CORS },
      );
    }
    const m = url.pathname.match(/^\/align-ai\/([a-z.]+)\/(\d+)\.json$/);
    if (m) {
      const o = await env.ALIGN.get(`align-ai/${m[1]}/${m[2]}.json`);
      if (!o) return new Response('{}', { status: 404, headers: CORS });
      return new Response(o.body, { headers: { ...CORS, 'cache-control': 'public, max-age=300' } });
    }
    // اختبار مؤقت: فرّغ ملف صوت من رابط عام بـGemini (للتجربة فقط)
    if (url.pathname === '/tx') {
      const u = url.searchParams.get('u');
      const model = url.searchParams.get('m') || 'gemini-flash-lite-latest';
      if (!u) return new Response('no url', { status: 400, headers: CORS });
      try {
        const ar = await fetch(u);
        if (!ar.ok) return new Response('fetch ' + ar.status, { status: 502, headers: CORS });
        const buf = new Uint8Array(await ar.arrayBuffer());
        let bin = ''; for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
        const b64 = btoa(bin);
        const mime = u.endsWith('.oga') || u.endsWith('.ogg') ? 'audio/ogg' : u.endsWith('.mp3') ? 'audio/mp3' : u.endsWith('.m4a') ? 'audio/mp4' : 'audio/ogg';
        const PT = 'فرّغ هذا المقطع الصوتي حرفياً بالعربية الفصحى، بكل كلماته كما نُطقت، مع علامات الترقيم، دون تلخيص ولا شرح ولا زيادة. اكتب النص فقط.';
        const body = { contents: [{ role: 'user', parts: [{ text: PT }, { inline_data: { mime_type: mime, data: b64 } }] }], generationConfig: { temperature: 0 } };
        const gu = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_API_KEY}`;
        const r = await fetch(gu, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
        const j = await r.json();
        const txt = (j?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
        return new Response(JSON.stringify({ status: r.status, bytes: buf.length, model, text: txt, err: j?.error || null }, null, 1), { headers: { ...CORS, 'content-type': 'application/json; charset=utf-8' } });
      } catch (e) {
        return new Response('error ' + String(e).slice(0, 300), { status: 500, headers: CORS });
      }
    }
    return new Response(JSON.stringify({ ok: true }), { headers: CORS });
  },
};
