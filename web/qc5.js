/* القرآن كروما — صفحة «التنزيلات» في الإعدادات (مرتّبة مثل «تبيان القرآن»):
   ما على الجهاز من القرّاء والسور وحجمه، وتنزيل أي قارئ: صفحة لكل قارئ فيها سوره كلها،
   أمام كل سورة علامة تنزيل أو تقدّم أو ✓، و«تحميل الكل». والنصوص (القرآن والتفسير والترجمة) للقرآن كله.
   يستعمل المخزن نفسه (qc-offline-v1) والسجلّ نفسه (qc_dl2) الذي تستعمله بطاقة «تنزيل واستماع بدون إنترنت»،
   فما نُزّل هنا يظهر هناك محمّلاً، والعكس. */
(function(){
"use strict";
const $q = (s, r)=> (r || document).querySelector(s);
const esc = t => String(t==null ? "" : t).replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const ar = n => (typeof toAr==="function" ? toAr(n) : String(n));
const toast = m => { try{ tipToast(m); }catch(e){} };
const tap = k => { try{ hap(k || "tap"); }catch(e){} };
const K = "qc_dl2";
const map = ()=>{ try{ return JSON.parse(localStorage.getItem(K)||"{}") || {}; }catch(e){ return {}; } };
const setMap = m=>{ try{ localStorage.setItem(K, JSON.stringify(m)); }catch(e){} };
const MB = mb => (+mb||0) < 1 ? "أقل من 1 ميغابايت" : ar(Math.round(+mb))+" ميغابايت";

/* القارئ يُعرَف بقيمته في قائمة القرّاء: "t:<رقم>" للتلاوة المتصلة، أو رقمه في قائمة «آية بآية» */
function patch(v){ return String(v).startsWith("t:") ? {audioMode:"reciter", customFolder:"", timedId:+String(v).slice(2), timedNoAyah:false} : {audioMode:"reciter", customFolder:"", reciter:+v, timedId:0, timedNoAyah:false}; }
function under(p, f){ const keep = {}; for (const k in p){ keep[k] = S[k]; S[k] = p[k]; } try{ return f(); } finally{ for (const k in keep) S[k] = keep[k]; } }
function keyOf(v, s){ return under(patch(v), ()=> recKey()+"|"+(S.continuous!==false ? 1 : 0)+"|"+(preciseOn() ? 1 : measOn() ? 2 : 0)+"|"+[S.tafsir, S.trans].join(",")+"|"+s); }
/* من مفتاح محفوظ إلى قيمة القارئ (للتنزيلات القديمة التي لم يُحفظ معها) */
function vOfKey(k){
  const p = k.split("|"); p.splice(-4); const rk = p.join("|").replace(/\|c$/, "");
  if (/^t\d+$/.test(rk)) return "t:"+rk.slice(1);
  const i = RECITERS.findIndex(r=>r.folder===rk); return i >= 0 ? String(i) : null;
}
const surahOfKey = k => +k.split("|").pop();
function label(v){
  if (String(v).startsWith("t:")){ const id = +String(v).slice(2), r = (timedReads||[]).find(x=>x.id===id); return r ? r.name+(READ_KIND[r.id] ? " ("+READ_KIND[r.id]+")" : "") : "قارئ "+id; }
  const r = RECITERS[+v]; return r ? r.name : "قارئ";
}
function sub(v){
  if (String(v).startsWith("t:")){ const id = +String(v).slice(2), r = (timedReads||[]).find(x=>x.id===id); return (r && r.rewaya ? r.rewaya+" · " : "")+(WT_READ.has(id) ? "توقيت كل كلمة مقيس" : "تلاوة متصلة"); }
  const r = RECITERS[+v]; return r && WT_FOLDERS.has(r.folder) ? "توقيت كل كلمة" : "تلاوة";
}

/* ملفات سورة بقارئ: مثل بطاقة السورة تماماً، لكن لقارئ معيّن لا للقارئ المختار */
async function urls(v, s){
  const c = under(patch(v), ()=>{ const rec = RECITERS[S.reciter] || RECITERS[0]; return {rec, folder:rec.folder, timedId:S.timedId, precise:preciseOn(), meas:measOn() ? measFolder() : null, cont:S.continuous!==false, tu:textApiUrl(s), eds:[S.tafsir, S.trans], bas:!!S.addBasmala}; });
  const out = new Set(["quran/"+s+".json", "texts/"+s+".json", "align/"+s+".json"]); if (c.tu) out.add(c.tu);
  for (const ed of c.eds) if (ed){ out.add("align-ai/"+ed+"/"+s+".json"); out.add(ALIGN_CLOUD+"/align-ai/"+ed+"/"+s+".json"); }
  if (c.meas) out.add(TBASE+"timings/"+c.meas+".bin");
  let cont = false;
  if (!c.precise && (c.timedId || c.cont)){
    try{
      const reads = await loadTimedReads(), read = c.timedId ? reads.find(r=>r.id===c.timedId) : timedFor(c.rec, reads);
      if (read && window.AYT && !AYT.has(read, s)){ if (c.timedId) throw AYT.lacks(s); }
      else if (read){ out.add(read.base + pad3(s) + ".mp3"); if ((window.MP3_IDX||[]).includes(read.id)) out.add(TBASE+"timings/idx/"+read.id+".bin"); out.add(typeof timingUrl==="function" ? timingUrl(read, s) : MQ_API+"ayat_timing?surah="+s+"&read="+read.id); cont = true; }
    }catch(e){ if (e && e.noSurah) throw e; }
  }
  if (!cont){
    if (c.timedId) throw new Error("تعذّر الوصول إلى هذه التلاوة، تحقق من الإنترنت");
    for (let a=1; a<=AYAH_COUNTS[s-1]; a++) out.add("https://everyayah.com/data/"+c.folder+"/"+pad3(s)+pad3(a)+".mp3");
    if (c.bas && s!==1 && s!==9) out.add("https://everyayah.com/data/"+c.folder+"/001001.mp3");
    if (c.precise) out.add(TBASE+"timings/"+c.folder+"/"+s+".json");
  }
  return [...out];
}
const isAudio = u => /\.mp3($|\?)|ayat_timing/.test(u);

/* ------------------------------ الطابور: سورة بعد سورة ------------------------------ */
const Q = {list:[], cur:null};
async function store(c, url, it){
  if (await c.match(url)) return;
  let last;
  for (let i=0;i<3;i++){
    try{
      const r = await fetch(url);
      if (r.status===404){ if (isAudio(url)) it.absent = true; return; }
      if (!r.ok) throw new Error("HTTP "+r.status);
      if (!r.body || !r.body.getReader){ await c.put(url, r); return; }
      const rd = r.body.getReader(), parts = [];
      for (;;){ const {done, value} = await rd.read(); if (done) break; parts.push(value); it.bytes += value.length; soon(); if (it.stop){ try{ rd.cancel(); }catch(e){} return; } }
      await c.put(url, new Response(new Blob(parts), {headers:{"content-type": r.headers.get("content-type") || "application/octet-stream"}}));
      return;
    }catch(e){ last = e; await sleep(700*(i+1)); }
  }
  throw last;
}
function queued(key){ return Q.cur && Q.cur.key===key ? Q.cur : Q.list.find(x=>x.key===key) || null; }
function enqueue(v, list){
  if (!window.caches){ toast("هذا الجهاز لا يدعم التنزيل بلا إنترنت"); return 0; }
  try{ navigator.storage && navigator.storage.persist && navigator.storage.persist(); }catch(e){}
  const m = map(); let n = 0;
  for (const s of list){ const key = keyOf(v, s); if (m[key] || queued(key)) continue; Q.list.push({v, s, key}); n++; }
  paint(); run(); return n;
}
let running = false;
async function run(){
  if (running) return; running = true;
  try{
    while (Q.list.length){
      const it = Q.cur = Object.assign(Q.list.shift(), {done:0, total:1, bytes:0, stop:false, failed:0, absent:false}); paint();
      try{
        const list = await urls(it.v, it.s), c = await caches.open(OFF), q = list.slice();
        it.total = list.length; paint();
        const worker = async ()=>{ while (q.length && !it.stop){ const u = q.shift(); try{ await store(c, u, it); }catch(e){ if (isAudio(u)) it.failed++; } it.done++; soon(); } };
        await Promise.all([worker(), worker(), worker()]);
        if (!it.stop && !it.failed && !it.absent){ const m = map(); m[it.key] = {at:Date.now(), mb:+(it.bytes/1048576).toFixed(1), v:it.v}; setMap(m); }
        else if (it.absent) toast("سورة "+SURAH_NAMES[it.s-1]+" غير موجودة في تسجيل هذا القارئ");
        else if (it.failed) toast("لم يكتمل تنزيل سورة "+SURAH_NAMES[it.s-1]+". تحقق من الإنترنت وأعد المحاولة");
      }catch(e){ toast(String(e && e.message || e).slice(0, 90)); }
      Q.cur = null; paint();
      try{ DL.paint(); }catch(e){}
    }
  } finally { running = false; paint(); try{ refreshOffInfo(); }catch(e){} }
}
function stopAll(){ Q.list.length = 0; if (Q.cur) Q.cur.stop = true; paint(); }
async function remove(v, s){
  const key = keyOf(v, s);
  try{ const c = await caches.open(OFF); for (const u of await urls(v, s)) if (isAudio(u)) await c.delete(u); }catch(e){}
  const m = map(); delete m[key]; setMap(m); paint(); try{ DL.paint(); }catch(e){}
}

/* ------------------------------ الرسم ------------------------------ */
const views = new Set();
function paint(){ for (const f of views) try{ f(); }catch(e){} }
let tm = 0; function soon(){ if (tm) return; tm = setTimeout(()=>{ tm = 0; paint(); }, 300); }
const IC = {
  dl:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.2"/><path d="M12 7.5v8m0 0-3.4-3.4M12 15.5l3.4-3.4"/></svg>',
  ok:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.2"/><path d="m8 12.3 2.8 2.7L16.2 9.5"/></svg>',
  wait:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9.2" stroke-dasharray="2.6 3"/></svg>',
  mic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
  book:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/></svg>',
  disk:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M7 14h4"/><circle cx="17" cy="12" r="1.2" fill="currentColor" stroke="none"/></svg>',
  trash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/></svg>',
  play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l10.5-6.5z"/></svg>'
};
const ring = pc => '<span class="dmRing" style="--p:'+pc+'"><i>'+ar(pc)+'</i></span>';
function stateOf(v, s){
  const key = keyOf(v, s), m = map();
  if (m[key]) return {k:"ok", mb:m[key].mb};
  const q = queued(key); if (!q) return {k:"none"};
  if (q===Q.cur) return {k:"run", pc:Math.min(99, Math.round(q.done / Math.max(1, q.total) * 100))};
  return {k:"wait"};
}
/* كل ما على الجهاز، مجموعاً بحسب القارئ */
function byReciter(){
  const m = map(), g = new Map();
  for (const [k, e] of Object.entries(m)){
    if (k.startsWith("txt|")) continue;
    const v = e.v || vOfKey(k); if (v==null) continue;
    const x = g.get(v) || {v, n:0, mb:0, s:new Set()}; if (!x.s.has(surahOfKey(k))){ x.s.add(surahOfKey(k)); x.n++; x.mb += +e.mb || 0; } g.set(v, x);
  }
  return [...g.values()].sort((a,b)=>b.n - a.n);
}

/* ------------------------------ الصفحة الأولى ------------------------------ */
let choices = null;
async function allChoices(){
  if (choices) return choices;
  let reads = []; try{ reads = await loadTimedReads(); }catch(e){}
  const meas = WT_MEAS.map(m=>reads.find(r=>r.id===m.read)).filter(Boolean);
  const L = [];
  for (const r of meas) L.push("t:"+r.id);
  for (const i of recOrder()) if (WT_FOLDERS.has(RECITERS[i].folder)) L.push(String(i));
  for (const r of reads) if (!WT_READ.has(r.id)) L.push("t:"+r.id);
  for (const i of recOrder()) if (!WT_FOLDERS.has(RECITERS[i].folder)) L.push(String(i));
  return choices = L;
}
function open(){
  PAGE2.open("التنزيلات", r=>{
    r.pg.classList.add("dmPage");
    r.body.innerHTML = '<div class="dmTop"></div><div class="dmMine"></div>'
      + '<div class="setTitle">نزّل قارئاً</div><label class="setSearch dmFind"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.6-4.6"/></svg><input type="search" placeholder="ابحث عن قارئ"></label>'
      + '<div class="setGroup dmAll"><div class="hint" style="padding:14px">يحمّل…</div></div>'
      + '<div class="setTitle">النصوص</div><div class="setGroup dmTxt"></div>'
      + '<button type="button" class="dmClear">'+IC.trash+'<span>حذف كل التنزيلات من الجهاز</span></button>'
      + '<div class="hint" style="margin:10px 6px 30px">التنزيل يحفظ صوت القارئ، وتوقيت آياته وكلماته، ونص السورة وتفسيرها وترجمتها، فتصمّم بلا إنترنت. اترك التطبيق مفتوحاً حتى يكتمل.</div>';
    const inp = $q(".dmFind input", r.body); let shown = 30;
    const top = ()=>{
      const g = byReciter(), n = g.reduce((a,x)=>a+x.n, 0), mb = g.reduce((a,x)=>a+x.mb, 0), c = Q.cur;
      $q(".dmTop", r.body).innerHTML = '<div class="dmCard"><span class="dmIco">'+IC.disk+'</span><span class="tx"><b>على جهازك '+ar(n)+' سورة</b><small>'+(g.length ? ar(g.length)+" قارئ · "+MB(mb) : "لم تنزّل شيئاً بعد")+'</small></span></div>'
        + (c ? '<div class="dmNow">'+ring(Math.min(99, Math.round(c.done/Math.max(1,c.total)*100)))+'<span class="tx"><b>يُنزَّل الآن: سورة '+esc(SURAH_NAMES[c.s-1])+'</b><small>'+esc(label(c.v))+(Q.list.length ? " · بقي "+ar(Q.list.length)+" سورة" : "")+'</small></span><button type="button" class="dmStop">إيقاف</button></div>' : '');
      const st = $q(".dmStop", r.body); if (st) st.onclick = ()=>{ tap(); stopAll(); toast("أُوقف التنزيل. ما اكتمل يبقى على جهازك"); };
      $q(".dmMine", r.body).innerHTML = g.length ? '<div class="setTitle">القرّاء على جهازك</div><div class="setGroup">'+g.map(x=>row(x.v, ar(x.n)+" سورة · "+MB(x.mb))).join("")+'</div>' : '';
      $q(".dmMine", r.body).querySelectorAll("[data-v]").forEach(b=>b.onclick = ()=>{ tap(); openReciter(b.dataset.v); });
      const tk = "txt|"+[S.tafsir, S.trans].join(","), tm = map()[tk], busy = Q.txt;
      $q(".dmTxt", r.body).innerHTML = '<button type="button" class="setRow dmTxtB"><span class="ico">'+IC.book+'</span><span class="tx"><b>القرآن والتفسير والترجمة</b><small>'+(busy ? "جاري التنزيل… "+ar(busy.pc)+"٪ — اضغط للإيقاف" : tm ? "على جهازك للقرآن كله ✓" : "نص القرآن كله مع التفسير والترجمة المختارين")+'</small></span><span class="dmSt">'+(busy ? ring(busy.pc) : tm ? IC.ok : IC.dl)+'</span></button>';
      $q(".dmTxtB", r.body).onclick = ()=>{ tap(); if (Q.txt){ Q.txt.stop = true; return; } if (!tm) texts(); else toast("النصوص على جهازك"); };
    };
    const row = (v, small)=> '<button type="button" class="setRow" data-v="'+esc(v)+'"><span class="ico dmMic">'+IC.mic+'</span><span class="tx"><b>'+esc(label(v))+'</b><small>'+esc(small || sub(v))+'</small></span><span class="chev">‹</span></button>';
    const all = async ()=>{
      const L = await allChoices(), q = normName(inp.value || ""), f = q ? L.filter(v=>normName(label(v)).includes(q)) : L, box = $q(".dmAll", r.body);
      box.innerHTML = f.length ? f.slice(0, q ? 80 : shown).map(v=>row(v)).join("") + (!q && f.length > shown ? '<button type="button" class="setRow dmMore"><span class="tx"><b>عرض المزيد ('+ar(f.length - shown)+')</b></span></button>' : '') : '<div class="hint" style="padding:14px">لا يوجد قارئ بهذا الاسم.</div>';
      box.querySelectorAll("[data-v]").forEach(b=>b.onclick = ()=>{ tap(); openReciter(b.dataset.v); });
      const mo = $q(".dmMore", box); if (mo) mo.onclick = ()=>{ shown += 60; all(); };
    };
    inp.addEventListener("input", all);
    $q(".dmClear", r.body).onclick = async ()=>{
      if (Q.cur || Q.txt){ toast("أوقف التنزيل أولاً"); return; }
      if (!confirm("حذف كل التنزيلات من هذا الجهاز؟ يمكنك تنزيلها مرة أخرى متى شئت.")) return;
      try{ await caches.delete(OFF); }catch(e){} try{ localStorage.removeItem(K); }catch(e){}
      tap("success"); toast("حُذفت التنزيلات"); paint(); try{ DL.paint(); refreshOffInfo(); }catch(e){}
    };
    views.add(top); top(); all();
    r.onClose = ()=>views.delete(top);
  }, {onClose:()=>{}});
}
/* النصوص للقرآن كله (تُحفظ مرة، وتنفع كل القرّاء) */
async function texts(){
  if (!window.caches){ toast("هذا الجهاز لا يدعم التنزيل بلا إنترنت"); return; }
  const it = Q.txt = {pc:0, stop:false}; paint();
  let failed = 0;
  try{
    const c = await caches.open(OFF), L = [];
    for (let s=1; s<=114; s++){ L.push("quran/"+s+".json", "texts/"+s+".json", "align/"+s+".json"); const tu = textApiUrl(s); if (tu) L.push(tu); for (const ed of [S.tafsir, S.trans]) if (ed) L.push("align-ai/"+ed+"/"+s+".json"); }
    let done = 0; const q = L.slice(), fake = {bytes:0, stop:false};
    const worker = async ()=>{ while (q.length && !it.stop){ const u = q.shift(); try{ await store(c, u, fake); }catch(e){ if (/alquran|texts\/|quran\//.test(u)) failed++; } done++; const pc = Math.min(99, Math.round(done/L.length*100)); if (pc!==it.pc){ it.pc = pc; soon(); } } };
    await Promise.all([worker(), worker(), worker(), worker()]);
    if (!it.stop && !failed){ const m = map(); m["txt|"+[S.tafsir, S.trans].join(",")] = {at:Date.now()}; setMap(m); toast("✓ نُزّلت نصوص القرآن كله"); tap("success"); }
    else if (failed) toast("لم يكتمل تنزيل "+ar(failed)+" ملف. تحقق من الإنترنت وأعد المحاولة");
  }catch(e){ toast(String(e && e.message || e).slice(0, 90)); }
  Q.txt = null; paint();
}

/* ------------------------------ صفحة القارئ (مثل «تبيان القرآن») ------------------------------ */
function openReciter(v){
  PAGE2.open("", r=>{
    r.pg.classList.add("dmPage");
    r.body.innerHTML = '<div class="dmHead"><h2>'+esc(label(v))+'</h2><span class="dmBig">'+IC.mic+'</span><small>'+esc(sub(v))+'</small>'
      + '<div class="dmBtns"><button type="button" class="btn primary dmUse">'+IC.play+'<span>صمّم بهذا القارئ</span></button><button type="button" class="btn dmAllB"></button></div></div>'
      + '<div class="dmListT"><b>قائمة السور</b><span class="dmSum"></span></div><div class="setGroup dmList"></div><button type="button" class="dmClear dmDelAll" hidden>'+IC.trash+'<span>حذف كل سور هذا القارئ</span></button>';
    const list = $q(".dmList", r.body);
    let h = ""; for (let s=1; s<=114; s++) h += '<button type="button" class="setRow dmS" data-s="'+s+'"><span class="dmN">'+ar(s)+'</span><span class="tx"><b>'+esc(SURAH_NAMES[s-1])+'</b><small></small></span><span class="dmSt"></span></button>';
    list.innerHTML = h;
    const paintMe = ()=>{
      let have = 0, mb = 0, busy = 0;
      list.querySelectorAll(".dmS").forEach(b=>{
        const s = +b.dataset.s, x = stateOf(v, s), sm = b.querySelector("small"), st = b.querySelector(".dmSt");
        const t = x.k==="ok" ? "على جهازك · "+MB(x.mb) : x.k==="run" ? "جاري التنزيل…" : x.k==="wait" ? "في الانتظار" : ar(AYAH_COUNTS[s-1])+" آية";
        if (sm.textContent!==t && sm.textContent!==(window.TX||String)(t)) sm.textContent = t;
        const ic = x.k==="ok" ? IC.ok : x.k==="run" ? ring(x.pc) : x.k==="wait" ? IC.wait : IC.dl;
        if (b._k!==x.k+(x.pc||"")){ st.innerHTML = ic; b._k = x.k+(x.pc||""); }
        b.classList.toggle("on", x.k==="ok");
        if (x.k==="ok"){ have++; mb += +x.mb || 0; } if (x.k==="run" || x.k==="wait") busy++;
      });
      $q(".dmSum", r.body).textContent = have ? ar(have)+" من 114 على جهازك"+" · "+MB(mb) : "";
      const ab = $q(".dmAllB", r.body); ab.innerHTML = busy ? '<span>إيقاف التنزيل</span>' : have===114 ? '<span>القرآن كله على جهازك ✓</span>' : IC.dl+'<span>تحميل الكل</span>';
      ab.dataset.m = busy ? "stop" : have===114 ? "done" : "all";
      $q(".dmDelAll", r.body).hidden = !have || !!busy;
    };
    list.onclick = async e=>{
      const b = e.target.closest(".dmS"); if (!b) return; tap();
      const s = +b.dataset.s, x = stateOf(v, s), key = keyOf(v, s);
      if (x.k==="ok"){ if (confirm("حذف سورة "+SURAH_NAMES[s-1]+" بصوت "+label(v)+" من جهازك؟")){ await remove(v, s); toast("حُذفت السورة"); } return; }
      if (x.k==="run"){ Q.cur.stop = true; return; }
      if (x.k==="wait"){ const i = Q.list.findIndex(q=>q.key===key); if (i >= 0) Q.list.splice(i, 1); paint(); return; }
      enqueue(v, [s]);
    };
    $q(".dmAllB", r.body).onclick = ()=>{
      tap(); const m = $q(".dmAllB", r.body).dataset.m;
      if (m==="stop"){ stopAll(); return; }
      if (m==="done") return;
      if (!confirm("تُنزَّل السور كلها واحدة بعد الأخرى لتصمّم بلا إنترنت. يأخذ ذلك وقتاً ومساحة كبيرة، فالأفضل أن يكون على الواي فاي. أبقِ التطبيق مفتوحاً حتى ينتهي.")) return;
      const n = enqueue(v, Array.from({length:114}, (_,i)=>i+1)); if (n) toast("بدأ التنزيل: "+ar(n)+" سورة");
    };
    $q(".dmDelAll", r.body).onclick = async ()=>{
      if (!confirm("حذف كل سور "+label(v)+" من جهازك؟")) return;
      for (let s=1; s<=114; s++) if (stateOf(v, s).k==="ok") await remove(v, s);
      tap("success"); toast("حُذفت سور هذا القارئ");
    };
    $q(".dmUse", r.body).onclick = ()=>{
      tap(); const sel = $("reciter");
      if (sel && ![...sel.options].some(o=>o.value===v)){ try{ $("recSearch").value = ""; recFilter = "all"; fillReciters(); }catch(e){} }
      if (sel){ sel.value = v; sel.dispatchEvent(new Event("change", {bubbles:true})); }
      try{ qcClosePages(); }catch(e){} try{ showTab && showTab("make"); }catch(e){}
      toast("اخترت "+label(v));
    };
    views.add(paintMe); paintMe();
    r.onClose = ()=>views.delete(paintMe);
  });
}

/* تنسيق الصفحة: على نسق صفحات الإعدادات */
const css = document.createElement("style");
css.textContent = `
.dmPage .dmCard,.dmPage .dmNow{display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:22px;background:var(--card,rgba(127,127,127,.08));margin:4px 0 10px}
.dmPage .dmCard .tx,.dmPage .dmNow .tx{flex:1;display:flex;flex-direction:column;gap:2px;min-width:0}
.dmPage .dmCard small,.dmPage .dmNow small{opacity:.7;font-size:12.5px}
.dmPage .dmIco{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:rgba(46,125,90,.14);color:#2e7d5a}
.dmPage .dmIco svg{width:22px;height:22px}
.dmPage .dmStop{border:0;border-radius:14px;padding:8px 14px;font:inherit;font-weight:700;background:rgba(200,60,60,.12);color:#c0392b}
.dmPage .dmMic svg{width:20px;height:20px}
.dmPage .dmSt{width:30px;height:30px;display:grid;place-items:center;color:var(--accent,#2e7d5a);flex:none}
.dmPage .dmSt svg{width:26px;height:26px}
.dmPage .dmS.on .dmSt{color:#2e9d62}
.dmPage .dmN{width:30px;text-align:center;font-weight:700;opacity:.55;flex:none}
.dmRing{--p:0;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(var(--accent,#2e7d5a) calc(var(--p)*1%),rgba(127,127,127,.22) 0);position:relative;flex:none}
.dmRing::before{content:"";position:absolute;inset:3px;border-radius:50%;background:var(--bg,#fff)}
.dmRing i{position:relative;font-style:normal;font-size:9.5px;font-weight:700}
.dmPage .dmHead{display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:4px 6px 14px}
.dmPage .dmHead h2{margin:0;font-size:27px;line-height:1.45;font-weight:800}
.dmPage .dmBig{width:100px;height:100px;border-radius:50%;display:grid;place-items:center;border:2px solid rgba(46,125,90,.25);box-shadow:0 5px 16px rgba(0,0,0,.08);color:#2e7d5a}
.dmPage .dmBig svg{width:44px;height:44px}
.dmPage .dmHead small{opacity:.7}
.dmPage .dmBtns{display:flex;gap:10px;width:100%;margin-top:8px}
.dmPage .dmBtns .btn{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;min-height:50px;border-radius:18px}
.dmPage .dmBtns svg{width:20px;height:20px}
.dmPage .dmListT{display:flex;align-items:baseline;justify-content:space-between;margin:10px 6px 8px}
.dmPage .dmListT b{font-size:18px}
.dmPage .dmSum{font-size:12.5px;opacity:.7}
.dmPage .dmClear{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin:14px 0 4px;padding:13px;border:0;border-radius:18px;background:rgba(200,60,60,.08);color:#c0392b;font:inherit;font-weight:700}
.dmPage .dmClear svg{width:19px;height:19px}
.dmPage .dmFind{margin:0 0 8px}
`;
document.head.appendChild(css);
window.QCDL = {open, openReciter, enqueue, stop:stopAll};
})();
