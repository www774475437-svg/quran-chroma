/* qc14.js — «مقاطع مختارة» جاهزة بقرّائها، وبطاقة «عودة» (طلبه 2026-12-22، بدل «اقتراح اليوم» وحده).
   المقاطع من quran/passages.json: ركوعات المصحف (كل مقطع تامّ المعنى) ومختارات مشهورة مع قرّائها.
   الضغط على مقطع يفتحه جاهزاً: الآيات، والقارئ، وقالب من أكثر القوالب استعمالاً. وبطاقة «عودة» تُرجع قالبك وقارئك وآياتك كما كانت. */
window.READY9 = (function(){
"use strict";
const KP = "qc_rdyPrev", KT = "qc_rdyTpl", KPG = "qc_rdyPg";
const WISH = ["ناصر القطامي", "ماهر المعيقلي", "ياسر الدوسري", "فارس عباد", "سعد الغامدي", "عبد الرحمن السديس", "سعود الشريم", "مشاري", "محمد صديق المنشاوي", "عبد الباسط عبد الصمد",
  "خالد الجليل", "عبد الله الجهني", "أحمد", "إدريس أبكر", "هزاع البلوشي", "محمود خليل الحصري", "علي جابر", "محمد أيوب", "علي الحذيفي", "صلاح البدير"];
const FK = ["fVerse", "fTafsir", "fTrans"];
const SNAP = ["template", "surah", "from", "to", "reciter", "timedId", "audioMode"];
let DATA = null, row = null, page = 0, follows = [], list = [], sh = null, btn = null;
const shut = ()=>{ if (sh && sh.classList.contains("show")){ sh.classList.remove("show"); btn.classList.remove("on"); btn.setAttribute("aria-expanded", "false"); } };
function openPop(){
  const c = document.querySelector(".controls"), st = c.closest(".stage") || c, r = c.getBoundingClientRect(), w = st.getBoundingClientRect();
  sh.style.top = Math.round(r.bottom + 8)+"px"; sh.style.left = Math.round(Math.max(8, w.left + 8))+"px"; sh.style.width = Math.round(Math.min(innerWidth - 16, w.width - 16))+"px";
  sh.classList.add("show"); btn.classList.add("on"); btn.setAttribute("aria-expanded", "true");
}
const el = id => document.getElementById(id);
const nrm = s => { try{ return normName(s); }catch(e){ return String(s||"").replace(/\s+/g, ""); } };
const day = () => Math.floor((Date.now() - new Date().getTimezoneOffset()*60000) / 86400000);
function rng(seed){ let x = (seed >>> 0) || 1; return ()=>{ x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }

/* القرّاء الموجودون فعلاً في قائمة التطبيق (الاسم بلا نجمة ولا علامة التوقيت) */
function recs(){
  const sel = el("reciter"); if (!sel) return [];
  const seen = new Set(), out = [];
  for (const o of sel.options){
    const raw = o.textContent || "", n = raw.replace(/^★\s*/, "").replace(/\s*✓.*$/, "").replace(/\s*\(.*$/, "").split(" — ")[0].trim();
    if (!n || !o.value) continue; const k = nrm(n);
    const it = {v:o.value, n, k, star:/^★/.test(raw), wt:/✓/.test(raw)};
    if (seen.has(k)){ const p = out.find(x=>x.k===k); if (p && !p.wt && it.wt) Object.assign(p, it); continue; }   // النسخة التي لها توقيت كل كلمة أولى
    seen.add(k); out.push(it);
  }
  return out;
}
const findRec = (name, R) => { const k = nrm(name); return (R || recs()).find(o=>o.k.indexOf(k)===0 || k.indexOf(o.k)===0) || null; };

async function data(){
  if (DATA) return DATA;
  DATA = await fetchWithRetry("quran/passages.json", "json");
  return DATA;
}
/* قائمة اليوم: مختارات مشهورة بقرّائها، ثم مقاطع من المصحف؛ ومن تتابعهم من القرّاء لهم النصيب الأكبر */
function build(){
  const R = recs(); if (!DATA || !R.length) return [];
  const rnd = rng(day()*7919 + page*104729 + 17), out = [], seen = new Set();
  const fol = follows.map(n=>findRec(n, R)).filter(Boolean).concat(R.filter(o=>o.star));
  const pool = WISH.map(n=>findRec(n, R)).filter(Boolean); if (!pool.length) pool.push(...R.slice(0, 8));
  const pickRec = ()=> (fol.length && rnd() < 0.6) ? fol[Math.floor(rnd()*fol.length)] : pool[Math.floor(rnd()*Math.min(pool.length, 12))];
  const add = (s, f, t, r, tag)=>{ const k = s+":"+f+":"+t; if (seen.has(k) || !r) return; seen.add(k); out.push({s, f, t, r:r.n, rv:r.v, tag:tag||""}); };
  try{ const g = CFG.sug; if (g && g.s >= 1 && g.s <= 114 && page===0){ const cur = R.find(o=>o.v===el("reciter").value) || pool[0]; add(g.s, g.f, Math.max(g.f, g.t), cur, "sug"); } }catch(e){}
  const F = DATA.fam || [], P = DATA.p || [], base = (day()*4 + page*4) % Math.max(1, F.length);
  for (let i = 0; i < Math.min(4, F.length); i++){
    const x = F[(base + i) % F.length], cand = x[3].map(n=>findRec(n, R)).filter(Boolean);
    const mine = cand.filter(c=>fol.some(o=>o.k===c.k));
    add(x[0], x[1], x[2], (mine.length ? mine : cand)[Math.floor(rnd()*Math.max(1, (mine.length ? mine : cand).length))] || pickRec(), "fam");
  }
  let guard = 0;
  while (out.length < 13 && guard++ < 80){
    const x = P[Math.floor(rnd()*P.length)]; if (!x) break;
    if (x[2] - x[1] > 29 && rnd() < 0.8) continue;      // المقاطع الطويلة جداً أقل ظهوراً
    add(x[0], x[1], x[2], pickRec(), "");
  }
  return out;
}

function paint(){
  if (!row) return;
  list = build();
  const box = row.querySelector(".rdyS"); if (!box) return;
  if (btn) btn.hidden = !list.length;
  if (!list.length){ row.style.display = "none"; return; }
  row.style.display = "";
  box.innerHTML = list.map((x, i)=>'<button type="button" class="rdyC glass'+(x.tag==="sug" ? " sug" : "")+'" data-i="'+i+'">'
    + (x.tag==="sug" ? '<i class="rdyT">اقتراح اليوم</i>' : x.tag==="fam" ? '<i class="rdyT">مشهور</i>' : "")
    + '<b>سورة '+esc2(SURAH_NAMES[x.s-1])+'</b><span class="rdyV">'+(x.t > x.f ? toAr(x.f)+" – "+toAr(x.t) : toAr(x.f))+'</span>'
    + '<small>'+svgL("rec")+'<em>'+esc2(x.r)+'</em></small></button>').join("");
  box.scrollLeft = 0;
}

/* من أكثر القوالب استعمالاً في «المقاطع» (تُحفظ نصف يوم)، وبلا إنترنت: من قوالب التطبيق */
async function tops(){
  let c = null; try{ c = JSON.parse(localStorage.getItem(KT) || "null"); }catch(e){}
  if (c && Date.now() - c.at < 12*3600000 && c.list && c.list.length) return c.list;
  const f = FB2(); if (!f || !f.topTemplates) return (c && c.list) || [];
  const L = (await f.topTemplates(10)).filter(v=>v.tpl).map(v=>({num:v.num||0, author:v.author||"", tpl:v.tpl}));
  try{ localStorage.setItem(KT, JSON.stringify({at:Date.now(), list:L})); }catch(e){}
  return L;
}
const haveFont = f => !f || FK.some(id=>{ const s = el(id); return s && [...s.options].some(o=>o.value===f); });
async function applyPopular(seed){
  let L = []; try{ L = await Promise.race([tops(), new Promise(r=>setTimeout(()=>r([]), 2500))]); }catch(e){}
  const ok = (L || []).filter(v=>FK.every(k=>haveFont(v.tpl[k])));
  if (ok.length){
    const v = ok[seed % Math.min(ok.length, 6)], t = v.tpl, before = Object.assign({}, S);
    for (const k of TPL_KEYS) if (k in t && k in DEFAULTS && typeof t[k]===typeof DEFAULTS[k] && !["tafsir", "trans"].includes(k)) S[k] = t[k];
    saveSettings(); try{ syncUI(); }catch(e){} applyChange(before); try{ await ensureFonts(); }catch(e){} layoutCache.clear(); if (!playing) renderStill();
    try{ TPL2.paint(); }catch(e){}
    return;
  }
  const ids = tplIds().filter(id=>!((CFG.hide||[]).includes(id)));
  if (ids.length){ await applyTpl(ids[seed % ids.length]); try{ renderTpls(); }catch(e){} }
}

/* ---------- بطاقة «عودة»: القالب والقارئ والآيات كما كانت قبل أول مقطع مختار ---------- */
function snap(){
  const o = {}; for (const k of TPL_KEYS.concat(SNAP)) if (k in S) o[k] = S[k];
  const sel = el("reciter");
  return {S:o, sel:sel ? sel.value : "", at:Date.now()};
}
function backCard(label){
  let c = el("rdyBack");
  if (!c){
    c = document.createElement("div"); c.id = "rdyBack"; c.className = "glass";
    c.innerHTML = '<span class="tx"><b>مقطع مختار جاهز</b><small></small></span><button type="button" class="rdyBk">عودة</button><button type="button" class="rdyX" aria-label="إغلاق">✕</button>';
    c.querySelector(".rdyBk").onclick = back;
    c.querySelector(".rdyX").onclick = ()=>{ try{ localStorage.removeItem(KP); }catch(e){} c.remove(); try{ hap("tap"); }catch(e){} };
    const home = ED.home; home.insertBefore(c, home.firstChild);
  }
  c.querySelector("small").textContent = label || "عودة: يرجع قالبك وقارئك وآياتك كما كانت";
}
async function back(){
  let p = null; try{ p = JSON.parse(localStorage.getItem(KP) || "null"); }catch(e){}
  const c = el("rdyBack"); if (c) c.remove();
  try{ localStorage.removeItem(KP); }catch(e){}
  if (!p || !p.S) return;
  try{ hap("success"); }catch(e){}
  const before = Object.assign({}, S), sel = el("reciter");
  for (const k in p.S) if (k in S || k in DEFAULTS) S[k] = p.S[k];
  saveSettings(); try{ syncUI(); }catch(e){}
  try{ if (sel && p.sel && [...sel.options].some(o=>o.value===p.sel) && sel.value!==p.sel){ sel.value = p.sel; sel.dispatchEvent(new Event("change", {bubbles:true})); } }catch(e){}
  for (const k in p.S) if (k in S || k in DEFAULTS) S[k] = p.S[k];        // تغيير القارئ لا يغيّر ما رجع
  saveSettings(); try{ syncUI(); }catch(e){}
  try{ onRangeChange(); }catch(e){}
  try{ applyChange(before); }catch(e){} try{ await ensureFonts(); }catch(e){} try{ layoutCache.clear(); if (!playing) renderStill(); }catch(e){}
  try{ TPL2.paint(); }catch(e){} try{ renderTpls(); }catch(e){} try{ paintSum(true); }catch(e){}
  tipToast("رجع قالبك وقارئك وآياتك ✓");
}

async function use(x){
  if (!x) return;
  try{ hap("tap"); }catch(e){}
  try{ if (!localStorage.getItem(KP)) localStorage.setItem(KP, JSON.stringify(snap())); }catch(e){}   // أول مرة فقط: «عودة» ترجع إلى ما قبل أول مقطع
  const sel = el("reciter");
  try{ if (sel && x.rv && [...sel.options].some(o=>o.value===x.rv) && sel.value!==x.rv){ S.audioMode = "reciter"; sel.value = x.rv; sel.dispatchEvent(new Event("change", {bubbles:true})); } }catch(e){}
  try{ pickRange(x.s, x.f, x.t); }catch(e){}
  if (x.tag!=="sug") try{ await applyPopular(day() + x.s + x.f); }catch(e){ console.warn("ready tpl:", e); }
  backCard("سورة "+SURAH_NAMES[x.s-1]+" · "+(x.t > x.f ? toAr(x.f)+"–"+toAr(x.t) : toAr(x.f))+" · "+x.r);
  try{ paintSum(true); }catch(e){}
  try{ window.scrollTo({top:0, behavior:"smooth"}); }catch(e){}
  tipToast("جاهز ✓ — اضغط ▶ للمعاينة ثم «إنشاء»");
  try{ if (window.STAT3) STAT3.hit("ready"); }catch(e){}
}

async function init(){
  if (row || typeof ED==="undefined" || !ED.home) return;
  row = document.createElement("div"); row.id = "rdyRow"; row.style.display = "none";
  row.innerHTML = '<div class="rdyH"><b>مقاطع مختارة</b><small>آيات تامة المعنى بأصوات القرّاء</small><button type="button" class="rdyMore">غيرها</button></div><div class="rdyS"></div>';
  // طلبه 2026-12-23: لا تأخذ مساحة من الصفحة الأولى. رأس سهم صغير في شريط التشغيل، وضغطه يُظهرها بطاقةً
  // بلورية طافية فوق الصفحة تُحرَّك يميناً ويساراً، وأي لمسة خارجها تخفيها
  sh = document.createElement("div"); sh.id = "rdyPop"; sh.setAttribute("data-noswipe", "1"); sh.appendChild(row); document.body.appendChild(sh);
  btn = document.createElement("button"); btn.type = "button"; btn.id = "rdyUp"; btn.hidden = true; btn.setAttribute("aria-label", "مقاطع مختارة"); btn.setAttribute("aria-expanded", "false");
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>';
  btn.onclick = ()=>{ try{ hap("tap"); }catch(e){} if (sh.classList.contains("show")) shut(); else openPop(); };
  document.addEventListener("pointerdown", e=>{ if (sh.classList.contains("show") && !sh.contains(e.target) && !btn.contains(e.target)) shut(); }, true);
  window.addEventListener("resize", shut);
  document.addEventListener("scroll", e=>{ if (!sh.contains(e.target)) shut(); }, true);
  const ctl = document.querySelector(".controls"); if (ctl) ctl.appendChild(btn);
  document.documentElement.classList.add("rdyOn");             // «اقتراح اليوم» صار أول بطاقة في الصف
  row.querySelector(".rdyS").onclick = e=>{ const b = e.target.closest(".rdyC"); if (b){ shut(); use(list[+b.dataset.i]); } };
  row.querySelector(".rdyMore").onclick = ()=>{ page++; try{ hap("select"); }catch(e){} paint(); };
  try{ const p = JSON.parse(localStorage.getItem(KP) || "null"); if (p && Date.now() - p.at < 24*3600000) backCard(""); else localStorage.removeItem(KP); }catch(e){}
  try{ await data(); }catch(e){ return; }
  // قائمة القرّاء تكتمل بعد قليل (القرّاء ذوو التلاوة المتصلة يُجلبون من الإنترنت): نرسم الآن ثم نعيد عند اكتمالها
  paint();
  let n0 = recs().length, tries = 0;
  const t = setInterval(()=>{ tries++; const n = recs().length; if (n !== n0){ n0 = n; paint(); } if (tries > 20) clearInterval(t); }, 1500);
  try{ const f = FB2(); if (f && f.user && f.myFollows){ const fs = await f.myFollows(); follows = fs.filter(x=>x.k==="r").map(x=>x.name || x.t).filter(Boolean); if (follows.length) paint(); } }catch(e){}
}
function start(){ try{ init(); }catch(e){ console.warn("ready:", e); } }
if (document.readyState==="complete") setTimeout(start, 900); else window.addEventListener("load", ()=>setTimeout(start, 900));
return {init, paint, use, back, build, recs};
})();

/* ================== مشاركة مباشرة إلى واتساب (الحالة) وإنستغرام بعد اكتمال المقطع (طلبه 2026-12-22) ==================
   في تطبيقي الأندرويد والآيفون فقط. الزر العام «مشاركة» يبقى كما هو لكل التطبيقات الأخرى. */
(function(){
  function add(){
    const ov = document.getElementById("mkOv"), share = document.getElementById("mkShare"); if (!ov || !share || document.getElementById("mkTo")) return;
    const native = !!window.QCBridge || (!!window.QC_NATIVE && !window.QC_MAC); if (!native) return;
    const box = document.createElement("div"); box.id = "mkTo"; box.className = "onDone";
    box.innerHTML = '<button type="button" class="btn" data-app="whatsapp">واتساب</button><button type="button" class="btn" data-app="instagram">إنستغرام</button>';
    share.parentNode.insertBefore(box, share.nextSibling);
    box.onclick = e=>{ const b = e.target.closest("[data-app]"); if (!b) return; window.__shareApp = b.dataset.app; try{ if (window.STAT3) STAT3.hit("to-"+b.dataset.app); }catch(x){} document.getElementById("shareBtn").click(); };
    // يظهران متى ظهر زر المشاركة نفسه
    new MutationObserver(()=>{ box.style.display = share.style.display==="none" ? "none" : ""; }).observe(share, {attributes:true, attributeFilter:["style"]});
  }
  if (document.readyState==="complete") setTimeout(add, 1200); else window.addEventListener("load", ()=>setTimeout(add, 1200));
})();
