/* القرآن كروما — اسم السورة واسم القارئ على الفيديو، والمشاهدة مثل «تبيان القرآن» (ديسمبر ٢٠٢٦) */
/* الشاشة مضاءة ما دام فيديو أو تلاوة تعمل (ولو كان الجوال على جنبه)، وبعد التوقف تبقى المدة المختارة (٥ دقائق أصلاً) ثم تُترك للقفل */
window.AWAKE = (function(){
  const K = "qc_awake_min", OPTS = [0, 1, 2, 5, 10, 30, -1];
  const lab = m => m===0 ? "حسب الجوال" : m===-1 ? "لا تنطفئ" : m===1 ? "بعد دقيقة" : m===2 ? "بعد دقيقتين" : "بعد "+m+" دقائق";
  const min = ()=>{ const v = parseInt(localStorage.getItem(K), 10); return OPTS.includes(v) ? v : 5; };
  const MEDIA = new Set(), _play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function(){ MEDIA.add(this); return _play.apply(this, arguments); };
  let on = false, lastPlay = Date.now(), lock = null;
  async function set(v){
    if (v===on) return; on = v;
    try{ const I = window.webkit && webkit.messageHandlers && webkit.messageHandlers.qc; if (I){ const r = I.postMessage({op:"awake", on:v}); if (r && r.catch) r.catch(()=>{}); } }catch(e){}
    try{ if (window.QCBridge && QCBridge.awake) QCBridge.awake(v); }catch(e){}
    try{ if (v && navigator.wakeLock){ lock = await navigator.wakeLock.request("screen"); lock.addEventListener && lock.addEventListener("release", ()=>{ lock = null; }); } else if (!v && lock){ await lock.release(); lock = null; } }catch(e){}
  }
  const busy = ()=>{ for (const m of MEDIA){ if (!m.paused && !m.ended && !(m.muted && !m.isConnected)) return true; } return typeof playing!=="undefined" && !!playing; };
  function check(){
    const m = min(); if (busy()) lastPlay = Date.now();
    const want = m===-1 ? true : m===0 ? busy() : (busy() || Date.now() - lastPlay < m*60000);
    set(!document.hidden && want);
  }
  setInterval(check, 2000);
  document.addEventListener("visibilitychange", ()=>{ if (!document.hidden){ lock = null; on = false; } check(); });
  document.addEventListener("play", ()=>{ lastPlay = Date.now(); setTimeout(check, 50); }, true);
  return {OPTS, lab, min, setMin:v=>{ try{ localStorage.setItem(K, String(v)); }catch(e){} check(); }, check};
})();

(function(){
"use strict";
const $q = s => document.querySelector(s);
const redraw = ()=>{ try{ saveSettings(); }catch(e){} try{ if (typeof layoutCache!=="undefined") layoutCache.clear(); }catch(e){} try{ if (!playing) renderStill(); }catch(e){} };

/* ---------- ١) لوحة اسم السورة واسم القارئ ---------- */
const RN_FONTS = [["QC Ruqaa", "الرقعة"], ["Tajawal", "تجوال"], ["Cairo", "القاهرة"], ["Reem Kufi", "الكوفي"], ["Noto Kufi Arabic", "كوفي حديث"], ["Amiri", "الأميري"], ["Noto Naskh Arabic", "النسخ"], ["Lateef", "لطيف"]];
const COLS = ["#ffffff", "#f1d48a", "#ffe500", "#3ee08f", "#9fd3ff", "#e6e6e6", "#000000"];
function paintNames(){
  const c = document; if (!$q("#snY")) return;   // العناصر نفسها قد تكون في لوحة «النص» (qc15.js)
  try{ window.TXTHUB && TXTHUB.sync(); }catch(e){}
  for (const k of ["snY", "snS", "rnY", "rnS"]){ const r = $q("#"+k); if (r) r.value = S[k]; }
  const f = $q("#rnF"); if (f) f.value = S.rnF;
  const t = $q("#rnText"); if (t && document.activeElement!==t) t.value = S.rnText || "";
  c.querySelectorAll(".nmCols").forEach(w=>w.querySelectorAll("button").forEach(b=>b.classList.toggle("on", b.dataset.c===S[w.dataset.for])));
}
function initNames(){
  const c = $q("#namesCard"); if (!c || c.dataset.ok) return; c.dataset.ok = "1";
  const f = $q("#rnF"); f.innerHTML = RN_FONTS.map(([v, n])=>'<option value="'+v+'" style="font-family:\''+v+'\'">'+n+'</option>').join("");
  f.onchange = ()=>{ S.rnF = f.value; try{ document.fonts.load('700 40px "'+S.rnF+'"', "ماهر").then(redraw); }catch(e){} redraw(); };
  for (const k of ["snY", "snS", "rnY", "rnS"]){ const r = $q("#"+k); if (r) r.oninput = ()=>{ S[k] = +r.value; redraw(); }; }
  const t = $q("#rnText"); t.oninput = ()=>{ S.rnText = t.value; redraw(); };
  c.querySelectorAll(".nmCols").forEach(w=>{
    w.innerHTML = COLS.map(x=>'<button type="button" data-c="'+x+'" style="background:'+x+'" aria-label="لون"></button>').join("") + '<label class="nmPick"><input type="color"></label>';
    w.querySelectorAll("button").forEach(b=>b.onclick = ()=>{ S[w.dataset.for] = b.dataset.c; paintNames(); redraw(); });
    const p = w.querySelector("input[type=color]"); p.value = S[w.dataset.for] || "#ffffff"; p.oninput = ()=>{ S[w.dataset.for] = p.value; paintNames(); redraw(); };
  });
  c.querySelectorAll("[data-toggle]").forEach(b=>b.addEventListener("click", ()=>setTimeout(paintNames, 0)));
  try{ document.fonts.load('40px "SurahNames"', "\uE001").then(()=>{ if (S.showSN) redraw(); }); }catch(e){}
  paintNames();
}
window.NAMES = {paint:paintNames, init:initNames};
try{ initNames(); }catch(e){}
document.addEventListener("click", e=>{ if (e.target.closest && e.target.closest("[data-toggle]")) setTimeout(paintNames, 0); }, true);
})();

/* ---------- ٢) مكتبة الخلفيات الحقيقية (صور ومشاهد متحركة من الطبيعة والمساجد، بلا ذوات أرواح) — هي نفسها التي في «تبيان القرآن» ---------- */
const BGLIB = (function(){
  const BASE = "https://raw.githubusercontent.com/www774475437-svg/smart-mushaf/watch-bg", K = "qc_bglib";
  let items = []; try{ const c = JSON.parse(localStorage.getItem(K) || "null"); if (c && c.items) items = c.items; }catch(e){}
  const isV = it => it.t==="vid";
  const thumb = it => BASE + (isV(it) ? "/v/" : "/") + it.id + "_t.jpg";
  const full = it => BASE + (isV(it) ? "/v/" + it.id + ".mp4" : "/" + it.id + ".jpg");
  let loading = null;
  function load(){
    if (loading) return loading;
    loading = fetch(BASE + "/index.json", {cache:"no-cache"}).then(r=>r.ok ? r.json() : null).then(j=>{ if (j && j.items && j.items.length){ items = j.items; try{ localStorage.setItem(K, JSON.stringify({items, at:Date.now()})); }catch(e){} } return items; }).catch(()=>items);
    return loading;
  }
  // مشهد متحرك أولاً، ثم واحد بعد كل أربع صور (مثل تبيان)
  function ordered(){ const v = items.filter(isV), p = items.filter(x=>!isV(x)), out = []; let f = 0; p.forEach((x, i)=>{ if (i%4===0 && f < v.length) out.push(v[f++]); out.push(x); }); while (f < v.length) out.push(v[f++]); return out; }
  async function blobOf(url){
    try{ if (window.caches){ const c = await caches.open(typeof OFF!=="undefined" ? OFF : "qc-offline-v1"), m = await c.match(url); if (m) return await m.blob(); } }catch(e){}
    const r = await fetch(url); if (!r.ok) throw new Error("HTTP "+r.status);
    try{ if (window.caches){ const c = await caches.open(typeof OFF!=="undefined" ? OFF : "qc-offline-v1"); await c.put(url, r.clone()); } }catch(e){}
    return await r.blob();
  }
  // في المصمّم: تصير خلفية الفيديو
  async function use(it){
    try{
      tipToast("جاري تحميل الخلفية…");
      const url = URL.createObjectURL(await blobOf(full(it)));
      if (isV(it)){ const v = await makeVideo(url); v.loop = true; v.addEventListener("seeked", refreshStill); clearBg(); bgMedia = {type:"video", el:v, url, tag:"n:"+it.id, tagName:it.n}; }
      else { await new Promise((res, rej)=>{ const img = new Image(); img.onload = ()=>{ clearBg(); bgMedia = {type:"image", el:img, url, tag:"n:"+it.id, tagName:it.n}; res(); }; img.onerror = rej; img.src = url; }); }
      setTimeout(()=>{ try{ updateMakeMode(); }catch(e){} }, 0);
      S.bgX = 0; S.bgY = 0; S.bgScale = 100; if (!(S.bgDim > 0)) S.bgDim = 30; saveSettings(); try{ syncUI(); }catch(e){}
      try{ $("bgInfo").textContent = "✓ الخلفية: "+it.n; }catch(e){}
      try{ $("preview").classList.add("drag"); }catch(e){}
      paint(); refreshStill(); return true;
    }catch(e){ tipToast("تعذّر تحميل الخلفية، تحقق من الإنترنت"); return false; }
  }
  function paint(){ document.querySelectorAll(".bgLib button").forEach(b=>b.classList.toggle("on", !!(bgMedia && bgMedia.tag==="n:"+b.dataset.id))); }
  // صف الصور والمشاهد في «الخلفية» من المصمّم
  async function mount(){
    const box = document.getElementById("bgReady"); if (!box || document.querySelector(".bgLibW")) return;
    const w = document.createElement("div"); w.className = "bgLibW";
    w.innerHTML = '<div class="bgLibH"><b>صور ومشاهد جاهزة</b><small>طبيعة ومساجد، والمتحرّك عليه علامة ▶</small></div><div class="bgLib"></div>';
    box.parentNode.insertBefore(w, box);
    await load(); const L = w.querySelector(".bgLib");
    L.innerHTML = ordered().map(it=>'<button type="button" data-id="'+it.id+'"><img loading="lazy" alt="" src="'+thumb(it)+'">'+(isV(it) ? '<i class="bgV">▶</i>' : '')+'<span>'+esc2(it.n||"")+'</span></button>').join("");
    L.onclick = e=>{ const b = e.target.closest("button"); if (!b) return; const it = items.find(x=>x.id===b.dataset.id); if (it){ try{ hap("tap"); }catch(x){} use(it); } };
    paint();
  }
  return {load, ordered, thumb, full, use, mount, paint, blobOf, isV, get items(){ return items; }};
})();
window.BGLIB = BGLIB;
setTimeout(()=>{ try{ BGLIB.mount(); }catch(e){} }, 1200);

/* ---------- ٣) «مشاهدة» مثل «تبيان القرآن»: السورة كاملة بصوت القارئ فوق خلفية، واسم السورة بخطها، والآية وتفسيرها ---------- */
const WATCH = (function(){
  let pg = null, tick = 0, timing = null, tKey = "", texts = {}, curA = 0, bgEl = null;
  const K = "qc_wbg";
  const fmtT = t => !isFinite(t) || t < 0 ? "0:00" : Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2, "0");
  const st = ()=> window.RLISTEN && RLISTEN.cur;
  const au = ()=> window.RLISTEN && RLISTEN.el();
  async function textOf(s){
    if (texts[s]) return texts[s];
    const [q, t] = await Promise.all([tfetch("quran/"+s+".json").then(r=>r.json()).catch(()=>[]), tfetch("texts/"+s+".json").then(r=>r.json()).catch(()=>({}))]);
    return texts[s] = {q, tf:t["ar.muyassar"]||[], tr:t["en.sahih"]||[]};
  }
  async function timingOf(c){
    if (!c || !c.read || c.q.length > 1) return null;
    const k = c.read.id+"|"+c.s; if (tKey===k) return timing; tKey = k; timing = null;
    try{ timing = await loadTiming(c.read, c.s); }catch(e){ timing = null; } return timing;
  }
  function ayahNow(c){
    if (!c) return 1; const a = au();
    if (c.q.length > 1) return Math.min(AYAH_COUNTS[c.s-1], c.i + 1);
    if (timing && a){ const ms = a.currentTime*1000; let n = 1; for (const x of timing){ if (ms >= x.s - 60) n = x.a; else break; } return Math.max(1, n); }
    return 1;
  }
  const wbg = ()=>{ const id = LS2.get(K, ""); return BGLIB.items.find(x=>x.id===id) || BGLIB.ordered()[0] || null; };
  async function setBg(it){
    if (!pg || !it) return; LS2.set(K, it.id);
    const stage = pg.querySelector(".wStage"), old = stage.querySelector(".wBg");
    let el;
    if (BGLIB.isV(it)){ el = document.createElement("video"); el.muted = true; el.loop = true; el.playsInline = true; el.setAttribute("playsinline", ""); el.autoplay = true; el.poster = BGLIB.thumb(it); }
    else { el = document.createElement("img"); el.alt = ""; el.src = BGLIB.thumb(it); }
    el.className = "wBg"; stage.insertBefore(el, stage.firstChild); if (old) old.remove(); bgEl = el;
    try{ const u = URL.createObjectURL(await BGLIB.blobOf(BGLIB.full(it))); if (bgEl===el){ el.src = u; if (el.play) el.play().catch(()=>{}); } }catch(e){}
    pg.querySelectorAll(".wTpl button").forEach(b=>b.classList.toggle("on", b.dataset.id===it.id));
  }
  async function paintAyah(force){
    const c = st(); if (!pg || !c) return;
    await timingOf(c);
    const n = ayahNow(c); if (!force && n===curA) return; curA = n;
    const T = await textOf(c.s); if (!pg) return;
    const v = pg.querySelector(".wV"), f = pg.querySelector(".wTf");
    v.textContent = T.q[n-1] || ""; // النص فيه رقم الآية، والخط يرسمه في علامتها
    const len = (T.q[n-1]||"").length; v.style.fontSize = len > 260 ? "17px" : len > 160 ? "20px" : len > 90 ? "24px" : "28px";
    f.textContent = T.tf[n-1] || "";
    pg.querySelector(".wSub").innerHTML = '<b>'+esc2(c.o.short)+'</b> · الآية '+toAr(n);
  }
  function paint(){
    const c = st(); if (!pg) return; if (!c){ close(); return; }
    const a = au();
    pg.querySelector(".wSn").textContent = snGlyph(c.s) + snGlyph(0);
    pg.querySelector(".wRec").textContent = c.o.short;
    pg.querySelector(".wTitle").textContent = "سورة " + SURAH_NAMES[c.s-1];
    pg.querySelector(".wPP").innerHTML = a && !a.paused ? svgL("pause") : svgL("play");
    let cur = 0, dur = 0;
    if (a){ if (c.q.length > 1){ dur = c.q.length; cur = c.i + (a.duration ? a.currentTime/a.duration : 0); } else { cur = a.currentTime||0; dur = a.duration||0; } }
    const r = pg.querySelector(".wSeek"); if (!r.matches(":active")){ r.max = 1000; r.value = dur ? Math.round(cur/dur*1000) : 0; }
    r.style.setProperty("--p", (dur ? cur/dur*100 : 0)+"%");
    pg.querySelector(".wT0").textContent = c.q.length > 1 ? toAr(c.i + 1)+" / "+toAr(c.q.length) : fmtT(cur);
    pg.querySelector(".wT1").textContent = c.q.length > 1 ? "آية" : "-"+fmtT(dur - cur);
    paintAyah(false);
  }
  function nextList(){
    const c = st(); if (!pg || !c) return;
    const L = pg.querySelector(".wNext"), bgs = BGLIB.ordered().filter(x=>!BGLIB.isV(x)); let h = "";
    for (let k = 1; k <= 8 && c.s + k <= 114; k++){
      const s = c.s + k, b = bgs[(s*7) % Math.max(1, bgs.length)];
      h += '<button type="button" class="wNx" data-s="'+s+'"><span class="wNxT"><b>'+esc2(SURAH_NAMES[s-1])+'</b><small>'+esc2(c.o.short)+'</small><em>'+(k===1 ? "السورة التالية · القارئ نفسه" : esc2(b ? b.n : ""))+'</em></span>'
        + '<span class="wNxA">'+(b ? '<img loading="lazy" alt="" src="'+BGLIB.thumb(b)+'">' : '')+'<i class="wNxS">'+snGlyph(s)+snGlyph(0)+'</i><small>'+toAr(AYAH_COUNTS[s-1])+' آية</small>'+(k===1 ? '<u>التالي</u>' : '')+'</span></button>';
    }
    L.innerHTML = h;
  }
  async function design(save){
    const c0 = st(); if (!c0) return; const c = {o:c0.o, read:c0.read, s:c0.s};
    const sel = document.getElementById("reciter"); let val = c.o.idx >= 0 ? String(c.o.idx) : (c.read ? "t:"+c.read.id : null);
    if (sel && val!=null && ![...sel.options].some(x=>x.value===val)){ try{ const rs = document.getElementById("recSearch"); if (rs) rs.value = ""; if (typeof fillReciters==="function") fillReciters(); }catch(e){} }
    if (!sel || val==null || ![...sel.options].some(x=>x.value===val)){ tipToast("هذا القارئ ليس في قائمة التصميم بعد"); return; }
    try{ RLISTEN.stop(); }catch(e){} // شريط السورة لا يبقى فوق أدوات المصمّم
    sel.value = val; sel.dispatchEvent(new Event("change", {bubbles:true}));
    S.surah = c.s; S.from = 1; S.to = AYAH_COUNTS[c.s-1]; S.aspect = S.aspect || "16:9"; S.showSN = true; S.showRN = true; S.hiWord = true;
    saveSettings(); try{ syncUI(); }catch(e){} try{ onRangeChange(); }catch(e){} try{ NAMES.paint(); }catch(e){}
    const it = wbg(); close(); try{ qcClosePages(); }catch(e){} try{ showTab("p-ayat"); }catch(e){}
    if (it) await BGLIB.use(it);
    tipToast(save ? "جاهز — اضغط «إنشاء» ليُحفظ الفيديو في جهازك" : "السورة كاملة في المصمّم — غيّر ما تريد ثم «إنشاء»");
    if (save) setTimeout(()=>{ const b = document.getElementById("hdrMake"); b && b.classList.add("pulse"); setTimeout(()=>b && b.classList.remove("pulse"), 2400); }, 600);
  }
  function open(){
    const c = st(); if (!c){ tipToast("اختر سورة من صفحة القارئ أولاً"); return; }
    if (pg) close(true); try{ hap("select"); }catch(e){}
    pg = document.createElement("div"); pg.className = "wPage"; pg.setAttribute("role", "dialog");
    pg.innerHTML = '<div class="wTop"><button type="button" class="wX gl3Btn" aria-label="إغلاق">'+'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></button>'
      + '<div class="wSeg"><button type="button" data-m="l">استماع</button><button type="button" data-m="w" class="on">مشاهدة</button></div>'
      + '<button type="button" class="wStop gl3Btn" aria-label="إيقاف"><i></i></button></div>'
      + '<div class="wScroll"><div class="wStage"><div class="wDim"></div><div class="wSn"></div><div class="wMid"><div class="wV"></div><div class="wTf"></div></div><div class="wFoot"><span class="wRec"></span><span class="wBrand">القرآن كروما</span></div></div>'
      + '<div class="wBarRow"><span class="wT1"></span><input type="range" class="wSeek" min="0" max="1000" value="0"><span class="wT0"></span></div>'
      + '<div class="wHead"><h2 class="wTitle"></h2><div class="wSub"></div></div>'
      + '<div class="wCtl"><button type="button" data-a="ps" aria-label="السورة السابقة">'+svgL("next")+'</button><button type="button" data-a="b10" aria-label="رجوع 10 ثوانٍ">−10</button><button type="button" class="wPP" data-a="pp" aria-label="تشغيل"></button><button type="button" data-a="f10" aria-label="تقديم 10 ثوانٍ">+10</button><button type="button" data-a="ns" aria-label="السورة التالية">'+svgL("next")+'</button></div>'
      + '<div class="wActs"><button type="button" class="wDo" data-a="edit">'+svgL("tpl")+'<span>صمّمه وعدّله</span></button><button type="button" class="wDo pri" data-a="save">'+svgL("download")+'<span>احفظه فيديو</span></button></div>'
      + '<h3 class="wH">النماذج</h3><div class="wTpl"></div>'
      + '<h3 class="wH">التالي</h3><div class="wNext"></div><div style="height:40px"></div></div>';
    document.body.appendChild(pg); requestAnimationFrame(()=>pg && pg.classList.add("show"));
    pg.querySelector(".wX").onclick = ()=>close();
    pg.querySelector(".wStop").onclick = ()=>{ try{ RLISTEN.stop(); }catch(e){} close(); };
    pg.querySelector(".wSeg").onclick = e=>{ const b = e.target.closest("button"); if (!b || b.dataset.m!=="l") return; close(); setTimeout(()=>{ const t = document.querySelector(".rlBar .rlT"); t && t.click(); }, 280); };
    pg.querySelector(".wCtl").onclick = e=>{ const b = e.target.closest("button"); if (!b) return; const c = st(), a = au(); if (!c || !a) return; try{ hap("tap"); }catch(x){}
      const k = b.dataset.a;
      if (k==="pp"){ if (a.paused) a.play().catch(()=>{}); else a.pause(); }
      else if (k==="b10" || k==="f10"){ const d = k==="f10" ? 10 : -10; if (c.q.length > 1) RLISTEN.seekAyah(Math.max(0, Math.min(c.q.length-1, c.i + (d > 0 ? 1 : -1)))); else a.currentTime = Math.max(0, Math.min((a.duration||0) - 0.5, a.currentTime + d)); }
      else if (k==="ns") RLISTEN.next();
      else if (k==="ps" && c.s > 1) RLISTEN.play(c.o, c.s - 1);
      setTimeout(()=>paintAyah(true), 300);
    };
    const r = pg.querySelector(".wSeek");
    r.oninput = ()=>{ const c = st(), a = au(); if (!c || !a) return; if (c.q.length > 1){ const i = Math.min(c.q.length-1, Math.floor(r.value/1000*c.q.length)); if (i!==c.i) RLISTEN.seekAyah(i); } else if (a.duration) a.currentTime = r.value/1000*a.duration; paintAyah(true); };
    pg.querySelector(".wActs").onclick = e=>{ const b = e.target.closest("button"); if (b){ try{ hap("select"); }catch(x){} design(b.dataset.a==="save"); } };
    pg.querySelector(".wNext").onclick = e=>{ const b = e.target.closest(".wNx"); const c = st(); if (!b || !c) return; try{ hap("tap"); }catch(x){} RLISTEN.play(c.o, +b.dataset.s); setTimeout(()=>{ nextList(); paintAyah(true); pg && pg.querySelector(".wScroll").scrollTo({top:0, behavior:"smooth"}); }, 300); };
    BGLIB.load().then(()=>{
      if (!pg) return; const T = pg.querySelector(".wTpl");
      T.innerHTML = BGLIB.ordered().slice(0, 24).map(it=>'<button type="button" data-id="'+it.id+'"><span class="wTi"><img loading="lazy" alt="" src="'+BGLIB.thumb(it)+'">'+(BGLIB.isV(it) ? '<i>▶</i>' : '')+'</span><small>'+esc2(it.n||"")+'</small></button>').join("");
      T.onclick = e=>{ const b = e.target.closest("button"); if (!b) return; const it = BGLIB.items.find(x=>x.id===b.dataset.id); if (it){ try{ hap("tap"); }catch(x){} setBg(it); } };
      setBg(wbg()); nextList();
    });
    curA = 0; paint(); paintAyah(true);
    clearInterval(tick); tick = setInterval(paint, 400);
    const a = au(); if (a && a.paused) a.play().catch(()=>{});
  }
  function close(now){
    clearInterval(tick); if (!pg) return; const p = pg; pg = null; bgEl = null;
    p.classList.remove("show"); p.querySelectorAll("video").forEach(v=>{ try{ v.pause(); }catch(e){} });
    setTimeout(()=>p.remove(), now ? 0 : 320);
  }
  return {open, close, design, get on(){ return !!pg; }};
})();
window.WATCH = WATCH;

/* المداخل: «مشاهدة» في مشغّل السورة، وتبويب «مشاهدة» في صفحة القارئ، وزر صغير في شريط السورة */
new MutationObserver(()=>{
  const r = document.querySelector(".rl3Back .rl3"); if (r && !r.querySelector(".wSeg")){
    const seg = document.createElement("div"); seg.className = "wSeg rl3Seg"; seg.innerHTML = '<button type="button" data-m="l" class="on">استماع</button><button type="button" data-m="w">مشاهدة</button>';
    const g = r.querySelector(".rl3Grab"); (g || r.firstChild).after(seg);
    seg.onclick = e=>{ const b = e.target.closest("button"); if (!b || b.dataset.m!=="w") return; const back = r.closest(".rl3Back"); const x = back && back.querySelector(".rl3X"); if (x) x.click(); else if (back) back.remove(); setTimeout(()=>WATCH.open(), 260); };
  }
  const bar = document.querySelector(".rlBar"); if (bar && !bar.querySelector(".rlW")){
    const b = document.createElement("button"); b.type = "button"; b.className = "rlW"; b.setAttribute("aria-label", "مشاهدة");
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9.5 4.5 2.5-4.5 2.5z" fill="currentColor"/></svg>';
    b.onclick = e=>{ e.stopPropagation(); WATCH.open(); };
    const nx = bar.querySelector(".rlNx"); bar.insertBefore(b, nx);
  }
  // صفحة القارئ: تبويب «مشاهدة» فيه سوره بطاقات فيديو
  document.querySelectorAll(".rlTabs").forEach(tabs=>{
    if (tabs.querySelector('[data-t="watch"]')) return;
    const b = document.createElement("button"); b.type = "button"; b.dataset.t = "watch"; b.textContent = "مشاهدة"; tabs.appendChild(b);
    const box = tabs.parentNode.querySelector(".rlBox"), list = box && box.querySelector(".rlList");
    tabs.addEventListener("click", e=>{
      const t = e.target.closest("button"); if (!t || !box) return;
      const w = t.dataset.t==="watch"; box.classList.toggle("rlWatch", w);
      if (w){ tabs.querySelectorAll("button").forEach(x=>x.classList.toggle("on", x===t)); box.hidden = false; const grid = tabs.parentNode.querySelector(".pfGrid2"); if (grid) grid.hidden = true;
        if (!box.dataset.wl){ box.dataset.wl = "1"; BGLIB.load().then(()=>{ const bgs = BGLIB.ordered().filter(x=>!BGLIB.isV(x)); list.querySelectorAll(".setRow").forEach(row=>{ const s = +row.dataset.s, it = bgs[(s*7) % Math.max(1, bgs.length)]; if (it && !row.querySelector(".wRowA")) row.insertAdjacentHTML("afterbegin", '<span class="wRowA"><img loading="lazy" alt="" src="'+BGLIB.thumb(it)+'"><i>'+snGlyph(s)+snGlyph(0)+'</i></span>'); }); }); }
      }
    });
    if (list) list.addEventListener("click", e=>{ if (!box.classList.contains("rlWatch")) return; const row = e.target.closest(".setRow"); if (!row) return; const s = +row.dataset.s; let n = 0;
      const t = setInterval(()=>{ const c = RLISTEN.cur; if ((c && c.s===s) || ++n > 40){ clearInterval(t); if (c && c.s===s) WATCH.open(); } }, 150); }, true);
  });
}).observe(document.body, {childList:true, subtree:true});

/* ---------- ٤) تذكيرات تصل إلى الجوال (آيفون وسامسونج) في وقتها، بلا خادم: يجدولها التطبيق نفسه كلما فُتح ----------
   «صمّم بصوت ناصر القطامي»، «تحدّي الليلة»، «شاهد سورة الكهف»، «لم تُكمل تصميمك»… والضغط عليها يفتح ما فيها.
   وما يكتبه المطوّر في خانته («تذكيرات الجوال») يصل إلى الجميع حين يفتحون التطبيق ثم يأتيهم في وقته. */
const NOTES = (function(){
  const KO = "qc_notes_on", KM = "qc_notes_map", KA = "qc_nask";
  const ios = ()=> !!(window.webkit && webkit.messageHandlers && webkit.messageHandlers.qc), and = ()=> !!(window.QCBridge && QCBridge.notifSet);
  const native = ()=> ios() || and();
  const on = ()=> localStorage.getItem(KO)!=="0";
  // القرّاء الذين يُذكَّر بهم: الموجودون فعلاً في قائمة التطبيق فقط، حتى لا يفتح التذكير قارئاً لا تلاوة له هنا
  const REC_WISH = ["ناصر القطامي", "ماهر المعيقلي", "فارس عباد", "ياسر الدوسري", "سعد الغامدي", "عبد الله الجهني", "مشاري راشد العفاسي", "أحمد بن علي العجمي", "عبد الرحمن السديس", "سعود الشريم", "محمد صديق المنشاوي", "عبد الباسط عبد الصمد", "محمود خليل الحصري"];
  const REC_POOL = (()=>{ let have = []; try{ const base = RECITERS.map(r=>String(r.name||"").split("(")[0].split(" — ")[0].trim()); have = REC_WISH.filter(n=>base.includes(n)); }catch(e){} return have.length >= 3 ? have : ["ماهر المعيقلي"]; })();
  const post = (op, extra)=> new Promise(res=>{ try{ const r = webkit.messageHandlers.qc.postMessage(Object.assign({op}, extra||{})); if (r && r.then) r.then(res, ()=>res(false)); else res(false); }catch(e){ res(false); } });
  async function ask(){ if (!native()) return false; if (ios()) return await post("notifAsk"); try{ return QCBridge.notifAsk(); }catch(e){ return false; } }
  // الوقت: الثامنة مساءً تقريباً كل يومين، والدقائق تختلف قليلاً حتى لا تأتي الرسائل كلها في الدقيقة نفسها
  function slot(dayOff, h){ const d = new Date(); d.setDate(d.getDate() + dayOff); d.setHours(h, 3 + ((d.getDate()*7) % 40), 0, 0); return d.getTime(); }
  async function build(){
    const out = [], day = Math.floor(Date.now()/86400000);
    const add = (k, t, b, link, at)=>{ out.push({id:"n"+day+"_"+k, t, b, link, at}); };
    // ١) ما يكتبه المطوّر للجميع
    let meta = null; try{ const f = window.QCFB || (typeof FB2==="function" && FB2()); if (f && f.appMeta) meta = await f.appMeta(); }catch(e){}
    const dev = (meta && Array.isArray(meta.notes) ? meta.notes : []).filter(n=>n && n.t && (!n.until || n.until > Date.now())).slice(0, 4);
    dev.forEach((n, i)=> add("d"+i, n.t, n.b || "", n.link || "", Math.max(Date.now() + 3600000, +n.at || slot(i ? i*2 : 0, 20))));
    // ٢) التحدّي القائم
    let ch = null; try{ if (typeof CHAL!=="undefined") ch = await CHAL.active(); }catch(e){}
    if (ch && ch.end > Date.now() + 86400000) add("c", "تحدّي الليلة: "+(ch.title || "تحدّي"), "صمّم مقطعاً لسورة "+SURAH_NAMES[ch.surah-1]+" من الآية "+toAr(ch.from)+" إلى "+toAr(ch.to)+"، وانشره في التحدّي.", "chal", slot(1, 20));
    // ٣) تصميم لم يكتمل (صمّم ولم يُنشئ بعد)
    try{ const last = +localStorage.getItem("qc_lastEdit") || 0, made = +localStorage.getItem("qc_lastMade") || 0; if (last > made && Date.now() - last < 5*86400000) add("u", "لم تُكمل تصميمك", "سورة "+SURAH_NAMES[S.surah-1]+" تنتظرك في «القرآن كروما». اضغط «إنشاء» ليُحفظ المقطع.", "design", slot(1, 21)); }catch(e){}
    // ٤) تذكيرات متنوعة لأسبوعين
    const r0 = Math.floor(day/2) % REC_POOL.length;
    const pool = [
      k=>{ const n = REC_POOL[(r0 + k) % REC_POOL.length]; return ["صمّم بصوت "+n, "اختر آيات تحبها، وكل كلمة تتلوّن مع صوت "+n+".", "rec:"+n]; },
      ()=>["مقاطع جديدة في «المقاطع»", "شاهد ما صنعه الناس من آيات بأصوات القرّاء، وانشر مقطعك.", "reels"],
      k=>{ const n = REC_POOL[(r0 + k + 3) % REC_POOL.length]; return ["شاهد سورة الكهف بصوت "+n, "السورة كاملة فوق خلفية جميلة، واحفظها فيديو إن شئت.", "watch:"+n+":18"]; },
      ()=>["مقطع اليوم", "مقطع اختير لك اليوم في «المقاطع».", "reels"],
      k=>{ const n = REC_POOL[(r0 + k + 6) % REC_POOL.length]; return ["آية بصوت "+n, "مقطع قرآني في دقيقة: الآية والتفسير والترجمة بصوته.", "rec:"+n]; },
    ];
    for (let k = 0; k < 7; k++){ const dOff = 2 + k*2, dow = new Date(slot(dOff, 20)).getDay();
      const [t, b, link] = dow===4 ? pool[2](k) : pool[[0, 1, 3, 4][k % 4]](k); // سورة الكهف ليلة الجمعة وحدها
      add("p"+k, t, b, link, slot(dOff, dow===4 ? 21 : 20)); }
    return out.sort((a, b)=>a.at - b.at).slice(0, 30);
  }
  async function schedule(){
    if (!native()) return;
    const items = on() ? await build() : [];
    const map = {}; items.forEach(x=>map[x.id] = x.link); try{ const old = JSON.parse(localStorage.getItem(KM) || "{}"); Object.keys(old).slice(-40).forEach(k=>{ if (!(k in map)) map[k] = old[k]; }); localStorage.setItem(KM, JSON.stringify(map)); }catch(e){}
    const TXs = v=>{ try{ return window.TX ? window.TX(v) : v; }catch(e){ return v; } };   // التذكير بلغة التطبيق (ما يكتبه المطوّر يبقى كما كتبه)
    const send = items.map(x=>({id:x.id, t:TXs(x.t), b:TXs(x.b), at:x.at}));
    if (ios()) await post("notifSet", {items:send}); else try{ QCBridge.notifSet(JSON.stringify(send)); }catch(e){}
  }
  // فتح ما في التذكير
  let lastOpen = "";
  function go(id){
    if (!id || id===lastOpen) return; lastOpen = id; setTimeout(()=>{ lastOpen = ""; }, 4000);
    let link = ""; try{ link = (JSON.parse(localStorage.getItem(KM) || "{}"))[id] || ""; }catch(e){}
    try{ if (window.INTRO8 && INTRO8.isOpen) INTRO8.close && INTRO8.close(); }catch(e){}
    try{ qcClosePages(); }catch(e){}
    const m = /^(rec|watch):([^:]+)(?::(\d+))?$/.exec(link);
    if (m){ showTab("p-reels"); setTimeout(()=>{ try{ REC.open(m[2]); }catch(e){}
        // ينتظر ظهور تبويب «مشاهدة» ثم صف السورة (قد يتأخران مع شبكة بطيئة) بدل مهلة ثابتة
        if (m[1]==="watch"){ const want = +m[3] || 18; let n = 0, tab = false; const iv = setInterval(()=>{
            if (++n > 60){ clearInterval(iv); return; }
            if (!tab){ const t = document.querySelector('.rlTabs [data-t="watch"]'); if (t){ tab = true; if (!t.classList.contains("on")) t.click(); } return; }
            const row = document.querySelector('.rlList .setRow[data-s="'+want+'"]'); if (row){ clearInterval(iv); row.click(); }
          }, 200); }
      }, 300); return; }
    if (link==="chal"){ try{ REELTABS.set("chal"); }catch(e){} showTab("p-reels"); return; }
    if (link==="reels"){ showTab("p-reels"); return; }
    if (/^https:\/\//.test(link)){ try{ window.open(link, "_blank"); }catch(e){} return; }
    showTab("p-ayat");
  }
  const _qa = window.qcAction; window.qcAction = function(a){ if (/^note_/.test(String(a||""))) return go(String(a).slice(5)); return _qa && _qa.apply(this, arguments); };
  // إذن الإشعارات أول مرة: بعد المقدمة، بكلمة تشرح لماذا
  function firstAsk(){
    if (!native() || localStorage.getItem(KA)) return;
    if (window.INTRO8 && INTRO8.isOpen) return setTimeout(firstAsk, 4000);
    localStorage.setItem(KA, "1");
    window.NOTES.ask().then(()=>schedule());
  }
  function start(){
    try{ if (and() && QCBridge.takeNote){ const n = QCBridge.takeNote(); if (n) setTimeout(()=>window.NOTES.go(n), 1200); } }catch(e){}
    setTimeout(firstAsk, 6000);
    setTimeout(schedule, 9000);
    document.addEventListener("visibilitychange", ()=>{ if (document.hidden) schedule(); else try{ if (and() && QCBridge.takeNote){ const n = QCBridge.takeNote(); if (n) window.NOTES.go(n); } }catch(e){} });
    // «لم تُكمل تصميمك»: متى عدّل آخر مرة، ومتى أنشأ آخر مقطع
    document.addEventListener("click", e=>{ const t = e.target; if (!t.closest) return; if (t.closest("#p-ayat, .edStrip, .edSheet, .panel")) try{ localStorage.setItem("qc_lastEdit", String(Date.now())); }catch(x){} if (t.closest("#hdrMake")) try{ localStorage.setItem("qc_lastMade", String(Date.now())); }catch(x){} }, true);
  }
  // خانة المطوّر: رسالة لكل الجوالات
  function dev(){
    const f = window.QCFB || (typeof FB2==="function" && FB2()); if (!f || !f.setAppMeta) return;
    PAGE2.open("تذكيرات الجوال", async r=>{
      r.body.innerHTML = '<div class="card"><h3>رسالة تصل إلى جوالات الجميع</h3>'
        + '<label class="f">العنوان</label><input type="text" class="nT" placeholder="مثلاً: نزل توقيت جديد لناصر القطامي">'
        + '<label class="f">النص</label><input type="text" class="nB" placeholder="سطر قصير يشرح">'
        + '<label class="f">عند الضغط يفتح</label><select class="nL"><option value="">التصميم</option><option value="reels">المقاطع</option><option value="chal">التحدّي</option><option value="rec">صفحة قارئ</option><option value="watch">مشاهدة سورة بصوت قارئ</option></select>'
        + '<input type="text" class="nR" placeholder="اسم القارئ كما في التطبيق" style="margin-top:8px" hidden><input type="number" class="nS" placeholder="رقم السورة" min="1" max="114" style="margin-top:8px" hidden>'
        + '<label class="f">متى (اتركه فارغاً: هذا المساء)</label><input type="datetime-local" class="nAt">'
        + '<button type="button" class="btn primary nGo">أرسل للجميع</button>'
        + '<div class="hint">تصل الرسالة إلى من يفتح التطبيق من الآن حتى موعدها، ثم تأتيه على جواله في وقتها. وتبقى أربعة أيام بعده لمن تأخر.</div></div><div class="setTitle">المرسلة</div><div class="setGroup nList"></div>';
      const L = r.body.querySelector(".nL"), R = r.body.querySelector(".nR"), Sn = r.body.querySelector(".nS");
      L.onchange = ()=>{ R.hidden = !/rec|watch/.test(L.value); Sn.hidden = L.value!=="watch"; };
      let notes = []; try{ const m = await f.appMeta(); notes = (m && Array.isArray(m.notes)) ? m.notes : []; }catch(e){}
      const paint = ()=>{ const g = r.body.querySelector(".nList"); g.innerHTML = notes.length ? "" : '<div class="hint" style="padding:12px">لا شيء بعد.</div>';
        notes.forEach((n, i)=>{ const row = document.createElement("div"); row.className = "setRow"; row.innerHTML = '<span class="tx"><b></b><small></small></span><button type="button" class="chip">حذف</button>'; row.querySelector("b").textContent = n.t; row.querySelector("small").textContent = (n.b||"") + " · " + new Date(n.at).toLocaleString("ar");
          row.querySelector("button").onclick = async ()=>{ notes.splice(i, 1); try{ await f.setAppMeta({notes}); paint(); }catch(e){ tipToast("تعذّر"); } }; g.appendChild(row); }); };
      paint();
      r.body.querySelector(".nGo").onclick = async ()=>{
        const t = r.body.querySelector(".nT").value.trim(), b = r.body.querySelector(".nB").value.trim(); if (!t){ tipToast("اكتب العنوان"); return; }
        let link = L.value; if (link==="rec" || link==="watch"){ const n = R.value.trim(); if (!n){ tipToast("اكتب اسم القارئ"); return; } link += ":"+n + (link==="watch" ? ":"+(+Sn.value || 18) : ""); }
        const v = r.body.querySelector(".nAt").value, at = v ? new Date(v).getTime() : slot(0, 20) < Date.now() + 3600000 ? slot(1, 20) : slot(0, 20);
        notes = notes.filter(n=>n.until > Date.now()).concat([{t, b, link, at, until:at + 4*86400000}]).slice(-6);
        try{ await f.setAppMeta({notes}); tipToast("أُرسلت ✓ تصل في وقتها"); paint(); schedule(); }catch(e){ tipToast("تعذّر الإرسال"); }
      };
    });
  }
  setTimeout(start, 500);
  return {schedule, ask, go, dev, on, set:v=>{ localStorage.setItem(KO, v ? "1" : "0"); schedule(); }, native};
})();
window.NOTES = NOTES;

/* ---------- ٥) السحب لا يُحسب ضغطة في أي مكان: إذا تحرّك الإصبع أكثر من قليل ثم رُفع، لا يُفتح ما تحته ---------- */
(function(){
  let x0 = 0, y0 = 0, moved = false, endAt = 0;
  document.addEventListener("touchstart", e=>{ const t = e.touches[0]; if (!t || e.touches.length > 1) return; x0 = t.clientX; y0 = t.clientY; moved = false; }, {capture:true, passive:true});
  document.addEventListener("touchmove", e=>{ const t = e.touches[0]; if (t && !moved && Math.hypot(t.clientX - x0, t.clientY - y0) > 10) moved = true; }, {capture:true, passive:true});
  document.addEventListener("touchend", ()=>{ endAt = Date.now(); }, {capture:true, passive:true});
  document.addEventListener("click", e=>{
    if (!moved || Date.now() - endAt > 450) return;
    const t = e.target; if (t && t.closest && t.closest('input[type="range"], canvas, .tl, .tlWrap, .edTl')) return; // أدوات تعمل بالسحب نفسها
    e.stopPropagation(); e.preventDefault(); moved = false;
  }, true);
})();

/* ================== إحصاء الدخول: الجهاز والبلد واللغة (طلبه 2026-12-22) ==================
   نداء واحد في اليوم لكل جهاز إلى خادم التطبيق: نوع الجهاز، صانعه إن كان أندرويد، لغة التطبيق، الإصدار.
   لا اسم ولا رقم ولا معرّف، ولا إذن موقع: البلد يعرفه الخادم من الاتصال نفسه ولا يحفظ إلا العدد. */
window.GEO9 = (function(){
  const API = "https://quran-align.www774475437.workers.dev/st/", K = "qc_geoDay";
  function dev(){
    const ua = navigator.userAgent || "";
    if (window.QCBridge) return "android";
    if (window.QC_NATIVE) return window.QC_MAC ? "mac" : (/iPad/.test(ua) || (navigator.platform==="MacIntel" && navigator.maxTouchPoints > 1)) ? "ipad" : "iphone";
    return "web";
  }
  function brand(){
    if (!window.QCBridge) return ""; const ua = navigator.userAgent || "";
    const T = [["samsung", /SM-|SAMSUNG|Galaxy/i], ["xiaomi", /Xiaomi|Redmi|POCO|\bMi \w|\bM2\d{3}/i], ["huawei", /HUAWEI|HONOR/i], ["oppo", /OPPO|CPH\d{4}/i], ["vivo", /vivo|\bV\d{4}[A-Z]?\b/i],
      ["realme", /realme|RMX\d{4}/i], ["oneplus", /OnePlus/i], ["pixel", /Pixel/i], ["tecno", /TECNO/i], ["infinix", /Infinix/i]];
    for (const [n, re] of T) if (re.test(ua)) return n; return "other";
  }
  const q = e=> "d="+dev()+"&b="+brand()+"&l="+encodeURIComponent((window.I18N && I18N.lang) || "ar")+"&v="+encodeURIComponent(typeof QC2!=="undefined" && QC2.VERSION ? QC2.VERSION : "")+(e ? "&e="+e : "");
  function open(){
    try{
      const d = new Date().toISOString().slice(0, 10); if (localStorage.getItem(K)===d) return;
      const first = !localStorage.getItem(K); localStorage.setItem(K, d);
      fetch(API+"open?"+q("")+(first ? "&n=1" : ""), {cache:"no-store", keepalive:true}).catch(()=>{ try{ localStorage.setItem(K, first ? "" : "x"); }catch(e){} });   // لم يصل: يُعاد عند الفتح التالي
    }catch(e){}
  }
  function ev(e){ try{ fetch(API+"open?"+q(e), {cache:"no-store", keepalive:true}).catch(()=>{}); }catch(x){} }
  async function days(n){ const r = await fetch(API+"get?n="+(n||14), {cache:"no-store"}); if (!r.ok) throw new Error("st "+r.status); return (await r.json()).days || []; }
  setTimeout(open, 6000);
  return {open, ev, days, dev, brand};
})();
