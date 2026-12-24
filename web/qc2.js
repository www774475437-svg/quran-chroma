/* القرآن كروما — التحديث الكبير (ديسمبر ٢٠٢٦)
   يُحمَّل بعد الكود الأساسي ويستعمل متغيّراته (S، project، ED، CX…). كل جزء هنا مستقل، فإن تعطّل جزءٌ لم يتأثر الباقي.
   الأرقام بين قوسين [١]… هي أرقام التعديلات في طلب المطوّر. */
"use strict";
const QC2 = {};
function qcTry(name, fn){ try{ fn(); }catch(e){ console.warn("qc2 "+name+":", e); } }
const q2 = id => document.getElementById(id);
const esc2 = s => String(s==null ? "" : s).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const LS2 = {
  get(k, d){ try{ const v = localStorage.getItem(k); return v==null ? d : JSON.parse(v); }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
};
const vib2 = p=>{ try{ hap(p && p >= 8 ? "select" : "tap"); }catch(e){} }; // اهتزاز خفيف موحّد (يُطفأ من الإعدادات)
/* ================== المظهر: نهاري، ليلي، أو تلقائي يتبع الجهاز ================== */
const THEME = (function(){
  const mq = matchMedia("(prefers-color-scheme: light)");
  const mode = ()=>{ try{ return localStorage.getItem("qc_theme") || "auto"; }catch(e){ return "auto"; } }; // الأصل: يتبع الجهاز
  function apply(){
    if (/(^| )tbx?( |$)/.test(document.documentElement.className)) return; // داخل «تبيان»: الفاتح والليلي يتبعانه
    const m = mode(), paper = m==="paper", light = paper || m==="light" || (m==="auto" && mq.matches);
    document.documentElement.classList.toggle("light", light);
    document.documentElement.classList.toggle("paper", paper);
    const tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.content = paper ? "#f5efe3" : light ? "#f3f2ee" : "#000000";
    try{ layoutCache.clear(); CX.dirty = true; if (!playing) renderStill(); }catch(e){}
  }
  mq.addEventListener ? mq.addEventListener("change", ()=>{ if (mode()==="auto") apply(); }) : mq.addListener(()=>{ if (mode()==="auto") apply(); });
  const NAMES = {light:"فاتح", paper:"ورقي", dark:"داكن", auto:"تلقائي — يتبع الجهاز"};
  function label(){ return NAMES[mode()] || "تلقائي — يتبع الجهاز"; }
  async function choose(after){
    const L = [["auto","تلقائي — يتبع الجهاز","thAuto"],["light","فاتح","thSun"],["paper","ورقي","thPaper"],["dark","داكن","thMoon"]];
    const cur = L.find(x=>x[0]===mode()) || L[0];
    const c = await ACT.choose("المظهر", L.map(x=>x[1]), L.map(x=>x[2]), cur[1]); if (!c) return;
    const m = (L.find(x=>x[1]===c) || L[0])[0];
    try{ localStorage.setItem("qc_theme", m); }catch(e){} apply(); hap("select"); after && after();
  }
  return {apply, label, choose, mode};
})();

/* ================== [١٣] تلوين الكلمة المقروءة يعمل من البداية (ويظهر فقط مع القارئ المؤقَّت كلمة بكلمة) ================== */
qcTry("hiword", ()=>{
  if (!localStorage.getItem("qc2_hw")){ localStorage.setItem("qc2_hw", "1"); if (!S.hiWord){ S.hiWord = true; saveSettings(); syncUI(); } }
  const h = document.querySelector('#p-text .hint'); if (h && /تلوين الكلمة/.test(h.textContent)) h.textContent = "«تلوين الكلمة المقروءة»: تتلوّن كل كلمة وقت نطقها، مع القرّاء المؤقَّتين كلمة بكلمة فقط (أو الذين ضُبط توقيتهم). لونها تغيّره من «الألوان».";
});

/* ================== [٩] المقاسات: أسماء ومقاسات جديدة مثل كاب كت ================== */
const ASP2 = [
  {v:"orig",   n:"أصلي",  ic:"orig"},
  {v:"9:16",   n:"9:16",  ic:"tiktok", lbl:"طولي 9:16"},
  {v:"1:1",    n:"1:1",   ic:"insta",  lbl:"مربع 1:1"},
  {v:"16:9",   n:"16:9",  ic:"yt",     lbl:"عرضي 16:9"},
  {v:"4:3",    n:"4:3",   ic:"yt",     lbl:"عرضي 4:3"},
  {v:"4:5",    n:"4:5",   ic:"insta",  lbl:"طولي 4:5"},
  {v:"3:4",    n:"3:4",   ic:"",       lbl:"طولي 3:4"},
  {v:"5.8",    n:'"5.8',  ic:"phone",  lbl:'شاشة الجوال "5.8'},
  {v:"2:1",    n:"2:1",   ic:"",       lbl:"عرضي 2:1"},
  {v:"2.35:1", n:"2.35:1",ic:"",       lbl:"سينمائي 2.35:1"},
  {v:"1.85:1", n:"1.85:1",ic:"",       lbl:"سينمائي 1.85:1"}
];
qcTry("aspects", ()=>{
  ASPECTS["2:1"] = [2,1]; ASPECTS["2.35:1"] = [2.35,1]; ASPECTS["1.85:1"] = [1.85,1]; ASPECTS["5.8"] = [9,19.5];
  // «أصلي»: مقاس الخلفية أو الفيديو الذي اخترته، وإلا ١٦:٩
  Object.defineProperty(ASPECTS, "orig", {enumerable:true, configurable:true, get(){
    try{
      const el = (typeof bgMedia!=="undefined" && bgMedia && bgMedia.el) || (typeof chromaClip!=="undefined" && chromaClip && chromaClip.el) || null;
      const w = el ? (el.videoWidth || el.naturalWidth || 0) : 0, h = el ? (el.videoHeight || el.naturalHeight || 0) : 0;
      if (w > 0 && h > 0) return [w, h];
    }catch(e){}
    return [16, 9];
  }});
  // أزرار المقاسات الجديدة في قائمة «المقاس» القديمة أيضاً (حتى يبقى كل شيء متصلاً)
  for (const id of ["aspect", "pubAspect"]){
    const seg = q2(id); if (!seg) continue;
    for (const a of ASP2){ if (seg.querySelector('button[data-v="'+a.v+'"]')) continue; const b = document.createElement("button"); b.dataset.v = a.v; b.textContent = a.lbl || a.n; b.style.display = "none"; seg.appendChild(b); }
  }
});
function aspLabel(v){ const a = ASP2.find(x=>x.v===v); return a ? (a.lbl || a.n) : v; }
const ASP_IC = {
  orig:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M10 20H4v-6M20 4l-6.5 6.5M4 20l6.5-6.5"/></svg>',
  tiktok:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14.2 3h2.7c.3 2 1.6 3.4 3.6 3.6v2.8c-1.4 0-2.6-.4-3.6-1.1v6.4a5.4 5.4 0 1 1-5.4-5.4c.3 0 .6 0 .9.1v2.9a2.6 2.6 0 1 0 1.8 2.4z"/></svg>',
  insta:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none"/></svg>',
  yt:'<svg viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="M21.6 7.2c-.2-.9-.9-1.6-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4c-.9.2-1.6.9-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8c.2.9.9 1.6 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4c.9-.2 1.6-.9 1.8-1.8.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15.2V8.8l5.2 3.2z"/></svg>',
  phone:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="2.5" width="10" height="19" rx="2.6"/><path d="M10.5 5h3" stroke-linecap="round"/></svg>'
};
const ASP_SHEET = (function(){
  let sh = null, scrim = null;
  function build(){
    scrim = document.createElement("div"); scrim.className = "q2Scrim"; scrim.onclick = close; document.body.appendChild(scrim);
    sh = document.createElement("div"); sh.className = "aspSheet"; sh.setAttribute("role", "dialog");
    sh.innerHTML = '<div class="edGrab"></div><div class="aspHead"><b>الأبعاد</b><button type="button" class="aspOk edDone" aria-label="تم"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.6 4.5L19 7.5"/></svg></button></div><div class="aspRow" id="aspRow"></div>';
    document.body.appendChild(sh);
    sh.querySelector(".aspOk").onclick = close;
  }
  function paint(){
    const row = sh.querySelector("#aspRow"); row.innerHTML = "";
    for (const a of ASP2){
      const [w, h] = ASPECTS[a.v] || [16, 9], r = w/h;
      const bw = r >= 1 ? 62 : Math.max(24, Math.round(62*r)), bh = r >= 1 ? Math.max(26, Math.round(62/r)) : 62;
      const b = document.createElement("button"); b.type = "button"; b.className = "aspCard" + (S.aspect===a.v ? " on" : "");
      b.innerHTML = '<span class="box" style="width:'+Math.min(110, Math.round(bw*1.12))+'px;height:'+bh+'px">'+(ASP_IC[a.ic] || "")+'</span><small>'+esc2(a.n)+'</small>';
      b.onclick = ()=>{ set(a.v); row.querySelectorAll(".aspCard").forEach(x=>x.classList.toggle("on", x===b)); vib2(5); };
      row.appendChild(b);
    }
    const on = row.querySelector(".on"); if (on) setTimeout(()=>on.scrollIntoView({inline:"center", block:"nearest"}), 30);
  }
  function set(v){
    S.aspect = v; saveSettings();
    try{ syncSeg("aspect", v); syncSeg("pubAspect", v); }catch(e){}
    try{ syncUI(); }catch(e){}
    layoutCache.clear(); if (!playing) renderStill(); else sizePreview();
    paintTag(); try{ paintSum(true); }catch(e){}
  }
  function open(){ if (!sh) build(); paint();
    // بمكان نوافذ الأدوات نفسه: فوق شريط الأدوات وبعرضه، ولا يغبّش المعاينة
    try{ const E = document.body.dataset.tab==="p-publish" ? EDP : ED; const low = document.body.classList.contains("ed") && !ED_WIDE.matches && E && E.strip;
      sh.classList.toggle("low", !!low); scrim.classList.toggle("aspClear", !!low);
      if (low){ E.place(); sh.style.bottom = (innerHeight - E.strip.getBoundingClientRect().top + 8) + "px"; } else sh.style.bottom = ""; }catch(e){}
    sh.classList.add("show"); scrim.classList.add("show"); }
  function close(){ if (!sh) return; sh.classList.remove("show"); scrim.classList.remove("show"); }
  return {open, close, set};
})();
function paintTag(){
  const t = q2("sizeTag"); if (!t) return;
  t.innerHTML = '<span>'+esc2(aspLabel(S.aspect))+'</span><i>▾</i>';
}
qcTry("sizeTag", ()=>{
  const t = q2("sizeTag"); if (!t) return;
  t.setAttribute("role", "button"); t.setAttribute("aria-label", "المقاس");
  t.addEventListener("click", e=>{ e.stopPropagation(); ASP_SHEET.open(); });
  const _sp = sizePreview; sizePreview = function(){ _sp.apply(this, arguments); paintTag(); };
  paintTag();
  // قائمة «المقاس» في الأدوات تفتح لوحة الأبعاد نفسها
  QC2.openAspect = ASP_SHEET.open;
});

/* ================== [١٢] لوحات الأدوات لا تغطي الفيديو: الفيديو واضح في الأعلى، واللوحة ثابتة تملأ ما تحته ================== */
qcTry("sheets", ()=>{
  const fit = sh=>{
    if (!sh || ED_WIDE.matches) return;
    const st = document.querySelector(".stage"); if (!st) return;
    const sb = parseFloat(sh.style.bottom) || 0, top = st.getBoundingClientRect().bottom;
    const hgt = Math.max(220, window.innerHeight - top - sb - 10);
    sh.style.maxHeight = hgt + "px"; sh.style.height = hgt + "px";
  };
  for (const E of [ED, EDP]){
    const sh = E.sheet; if (!sh) continue;
    new MutationObserver(()=>{
      const open = sh.classList.contains("open");
      document.body.classList.toggle("edOpen", !!document.querySelector(".edSheet.open"));
      // عند فتح أداة: تصغر المعاينة ويختفي الشريط السفلي، فترتفع اللوحة وتتسع ليكون كل شيء في متناول اليد
      const re = ()=>{ try{ ED.place(); EDP.place(); }catch(e){} if (sh.classList.contains("open")) fit(sh); };
      if (open){ if (window.scrollY > 0) window.scrollTo({top:0, behavior:"instant"}); requestAnimationFrame(re); setTimeout(re, 200); setTimeout(re, 420); }
      else { sh.style.height = ""; requestAnimationFrame(re); setTimeout(re, 420); }
    }).observe(sh, {attributes:true, attributeFilter:["class"]});
    window.addEventListener("resize", ()=>{ if (sh.classList.contains("open")) fit(sh); });
  }
  // «المقاس» في الأدوات يفتح لوحة الأبعاد بدل البطاقة القديمة
  const sb = ED.strip && ED.strip.querySelector('button[data-t="size"]');
  if (sb) sb.addEventListener("click", e=>{ e.stopImmediatePropagation(); e.preventDefault(); ED.close(); ASP_SHEET.open(); }, true);
  const sbp = EDP.strip && EDP.strip.querySelector('button[data-t="size"]');
  if (sbp) sbp.addEventListener("click", e=>{ e.stopImmediatePropagation(); e.preventDefault(); EDP.close(); ASP_SHEET.open(); }, true);
});

/* ================== [١٢] تكبير النص في المعاينة وتصغيره بإصبعين: الآية أو التفسير أو الترجمة ================== */
qcTry("pinchText", ()=>{
  const cv = pv, wrap = cv.parentNode;
  const KEYS = {verse:["sVerse", 40, 140, "الآية"], tafsir:["sTafsir", 20, 90, "التفسير"], trans:["sTrans", 18, 80, "الترجمة"]};
  const box = document.createElement("div"); box.className = "txSel"; box.innerHTML = '<span></span>'; wrap.appendChild(box);
  let pick = null, hideT = 0;
  // لمس دقيق: داخل حدود الحروف نفسها (طولها وعرضها) مع هامش صغير فقط، لا الفراغ حولها
  function band(clientY, clientX){
    const B = window.__TXB; if (!B) return null;
    const r = cv.getBoundingClientRect(), sx = B.W / r.width, sy = B.H / r.height;
    const y = (clientY - r.top) * sy, x = clientX==null ? B.W/2 : (clientX - r.left) * sx, pad = Math.max(10, B.H*0.018);
    for (const k of ["verse", "tafsir", "trans"]){ const b = B[k]; if (!b) continue; const hw = (b[2] || B.W)/2 + pad;
      if (y >= b[0] - pad && y <= b[1] + pad && Math.abs(x - B.W/2) <= hw) return k; }
    return null;
  }
  function show(k, note){
    const B = window.__TXB; if (!B || !B[k]){ box.classList.remove("on"); return; }
    const r = cv.getBoundingClientRect(), wr = wrap.getBoundingClientRect(), sc = r.height / B.H;
    box.style.top = (r.top - wr.top + B[k][0]*sc - 6) + "px"; box.style.height = ((B[k][1] - B[k][0])*sc + 12) + "px";
    const bw = Math.min(r.width - 8, ((B[k][2] || B.W)*sc) + 20); box.style.left = (r.left - wr.left + (r.width - bw)/2) + "px"; box.style.width = bw + "px";
    box.querySelector("span").textContent = note || (KEYS[k][3] + " · اسحبه أو كبّره بإصبعين");
    box.classList.add("on"); clearTimeout(hideT); hideT = setTimeout(()=>box.classList.remove("on"), 2600);
  }
  // خط أحمر رفيع جداً في المعاينة فقط (لا يدخل في الفيديو) حين يلتصق النص بمكانه الأصلي
  function textSnap(on, k){
    const g = wrap.querySelector(".pvGuide"); if (!g) return;
    let t = g.querySelector(".gt"); if (!t){ t = document.createElement("i"); t.className = "gt"; g.appendChild(t); }
    const B = window.__TXB;
    if (on && B && B[k]){
      const r = cv.getBoundingClientRect(), wr = wrap.getBoundingClientRect(), sc = r.height / B.H;
      g.style.left = (r.left - wr.left)+"px"; g.style.top = (r.top - wr.top)+"px"; g.style.width = r.width+"px"; g.style.height = r.height+"px";
      t.style.top = Math.round((B[k][0] + B[k][1]) / 2 * sc) + "px"; g.classList.add("on", "t");
    } else { g.classList.remove("t"); if (!g.classList.contains("x") && !g.classList.contains("y")) g.classList.remove("on"); }
  }
  const ptrs = new Map(); let pin = null, drag = null, lastTap = 0, lastK = "";
  const onTab = ()=> document.body.dataset.tab==="p-ayat" && !document.body.classList.contains("fs");
  cv.addEventListener("pointerdown", e=>{
    if (!onTab()) return;
    ptrs.set(e.pointerId, {x:e.clientX, y:e.clientY});
    if (ptrs.size===1){
      pick = band(e.clientY, e.clientX); window.__qcTxtHit = !!pick;
      if (pick){ show(pick); const ok = {verse:"offV", tafsir:"offT", trans:"offR"}[pick]; drag = {k:pick, key:ok, y0:e.clientY, v0:+S[ok]||0, moved:false};
        const now = Date.now(); if (now - lastTap < 300 && lastK===pick){ S[ok] = 0; saveSettings(); layoutCache.clear(); renderStill(); show(pick, KEYS[pick][3]+" · رجع إلى مكانه"); try{ hap("select"); }catch(x){} drag = null; }
        lastTap = now; lastK = pick; try{ cv.setPointerCapture(e.pointerId); }catch(x){} }
      else { box.classList.remove("on"); drag = null; }
    }
    if (ptrs.size===2){ drag = null;
      const [a, b] = [...ptrs.values()], k = band((a.y + b.y)/2, (a.x + b.x)/2) || pick; if (!k) return;
      e.stopImmediatePropagation();
      const K = KEYS[k]; pin = {k, d0:Math.max(20, Math.hypot(a.x-b.x, a.y-b.y)), v0:+S[K[0]] || 40};
      if (playing) stopPreview(); show(k);
    }
  }, true);
  cv.addEventListener("pointermove", e=>{
    if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, {x:e.clientX, y:e.clientY});
    if (drag && ptrs.size===1){
      const r = cv.getBoundingClientRect(), dy = e.clientY - drag.y0;
      if (!drag.moved && Math.abs(dy) < 5) return; if (!drag.moved && playing) stopPreview(); drag.moved = true;
      let v = Math.round((drag.v0 + dy / r.height * 100)*10)/10;
      // يلتصق بمكانه الأصلي مع هزّة خفيفة
      if (Math.abs(v) < 1.5){ if (+S[drag.key] !== 0) try{ hap("select"); }catch(x){} v = 0; }
      S[drag.key] = clamp(v, -45, 45); layoutCache.clear(); renderStill(); show(drag.k, KEYS[drag.k][3] + (v===0 ? " · في مكانه" : "")); textSnap(v===0, drag.k); return;
    }
    if (!pin || ptrs.size < 2) return; e.stopImmediatePropagation();
    const [a, b] = [...ptrs.values()], K = KEYS[pin.k], d = Math.max(20, Math.hypot(a.x-b.x, a.y-b.y));
    const v = clamp(Math.round(pin.v0 * d / pin.d0), K[1], K[2]);
    if (v !== +S[K[0]]){ S[K[0]] = v; const inp = q2(K[0]), out = q2(K[0]+"V"); if (inp) inp.value = v; if (out) out.textContent = v; layoutCache.clear(); renderStill(); show(pin.k, K[3]+" · الحجم "+toAr(v)); }
  }, true);
  const up = e=>{ ptrs.delete(e.pointerId); textSnap(false); if (drag && drag.moved){ saveSettings(); try{ urPush(); }catch(x){} } if (!ptrs.size){ drag = null; setTimeout(()=>{ window.__qcTxtHit = false; }, 0); } if (pin && ptrs.size < 2){ pin = null; saveSettings(); try{ urPush(); }catch(x){} } };
  cv.addEventListener("pointerup", up, true); cv.addEventListener("pointercancel", up, true);
  cv.style.touchAction = "none";
  // على الكمبيوتر: ⌘ أو Ctrl مع عجلة الفأرة فوق النص
  cv.addEventListener("wheel", e=>{
    if (!onTab() || !(e.ctrlKey || e.metaKey)) return; const k = band(e.clientY, e.clientX); if (!k) return;
    e.preventDefault(); e.stopImmediatePropagation(); const K = KEYS[k];
    const v = clamp(Math.round((+S[K[0]]||40) * (e.deltaY < 0 ? 1.05 : 0.95)), K[1], K[2]);
    S[K[0]] = v; const inp = q2(K[0]), out = q2(K[0]+"V"); if (inp) inp.value = v; if (out) out.textContent = v; layoutCache.clear(); renderStill(); show(k, K[3]+" · الحجم "+toAr(v)); saveSettings();
  }, {passive:false, capture:true});
});

/* ================== [٨][١٢] القوالب مرنة بالكامل: صور مصغّرة، بحث وتصنيفات، حفظ 🔖، تعديل وإضافة وترتيب وتسمية وتلوين ================== */
/* ================== ترتيب النصوص ومكان كل نص (نفسه في أداة «النص» وفي تعديل القالب) ================== */
const TXTLAY = (function(){
  const NM = {v:"الآية", t:"التفسير", r:"الترجمة"}, PK = {v:"posV", t:"posT", r:"posR"}, SHOW = {t:"showTafsir", r:"showTrans"};
  const POS = [["","تلقائي"],["top","أعلى"],["center","وسط"],["bottom","أسفل"]];
  const views = new Set();
  const ord = ()=> (/^[vtr]{3}$/.test(S.order||"") && new Set(S.order).size===3) ? S.order : "vtr";
  function html(){
    const o = ord();
    return '<div class="tlHint">الترتيب من الأعلى إلى الأسفل، ولكل نص مكانه. «تلقائي» يتبع مكان النص العام.</div>'
      + o.split("").map((k, i)=>{
        const hid = SHOW[k] && !S[SHOW[k]], cur = S[PK[k]] || "";
        return '<div class="tlRow'+(hid ? " off" : "")+'" data-k="'+k+'"><span class="tlN">'+NM[k]+(hid ? ' <small>(مخفي)</small>' : '')+'</span>'
          + '<span class="tlMv"><button type="button" data-mv="-1" aria-label="أعلى"'+(i===0 ? " disabled" : "")+'>▲</button><button type="button" data-mv="1" aria-label="أسفل"'+(i===2 ? " disabled" : "")+'>▼</button></span>'
          + '<span class="seg tlPos">'+POS.map(([v,n])=>'<button type="button" data-pos="'+v+'" class="'+(cur===v ? "on" : "")+'">'+n+'</button>').join("")+'</span></div>';
      }).join("");
  }
  function paint(){ for (const v of views){ if (!v.isConnected){ views.delete(v); continue; } v.innerHTML = html(); } }
  function live(){ saveSettings(); layoutCache.clear(); if (!playing) renderStill(); paint(); vib2(4); }
  function onClick(e){
    const r = e.target.closest(".tlRow"); if (!r) return; const k = r.dataset.k;
    const mv = e.target.closest("[data-mv]"), ps = e.target.closest("[data-pos]");
    if (mv){ const o = ord().split(""), i = o.indexOf(k), j = i + (+mv.dataset.mv); if (j < 0 || j > 2) return; [o[i], o[j]] = [o[j], o[i]]; S.order = o.join(""); live(); }
    else if (ps){ S[PK[k]] = ps.dataset.pos; live(); }
  }
  function mount(el){ if (!el) return; el.classList.add("tLayBox"); views.add(el); el.onclick = onClick; el.innerHTML = html(); }
  return {mount, paint};
})();
qcTry("txtlay", ()=>{
  // في أداة «النص» تحت «ماذا يظهر في الفيديو؟»
  const chip = document.querySelector('[data-toggle="showTafsir"]'), card = chip && chip.closest(".card"); if (!card) return;
  const h = document.createElement("label"); h.className = "f"; h.textContent = "ترتيب النصوص ومكان كل نص";
  const box = document.createElement("div"); card.append(h, box); TXTLAY.mount(box);
  document.querySelectorAll('[data-toggle="showTafsir"],[data-toggle="showTrans"]').forEach(c=>c.addEventListener("click", ()=>setTimeout(TXTLAY.paint, 0)));
});
const TPL2 = (function(){
  const K_U = "qc2_utpl", K_ORD = "qc2_tplord", K_SAVE = "qc2_tplsave", K_NAME = "qc2_tplname";
  let U = LS2.get(K_U, []), ORD = LS2.get(K_ORD, []), SAV = LS2.get(K_SAVE, []), NAMES = LS2.get(K_NAME, {});
  let cat = "all", query = "", editMode = false, selId = null;
  const isUser = id => U.some(t=>t.id===id);
  const setOf = id => { const u = U.find(t=>t.id===id); if (u) return Object.assign({}, DEFAULTS, u.set); return Object.assign({}, DEFAULTS, TEMPLATES[id]||{}, (CFG.sets && CFG.sets[id])||{}); };
  const nameOf = id => NAMES[id] || (U.find(t=>t.id===id)||{}).name || tplName(id);
  function ids(){
    const all = tplIds().filter(id=>!(CFG.hide||[]).includes(id) || id===S.template).concat(U.map(t=>t.id));
    const o = ORD.filter(x=>all.includes(x)); for (const x of all) if (!o.includes(x)) o.push(x); return o;
  }
  function kind(id){ const a = setOf(id).aspect || "16:9"; const [w, h] = ASPECTS[a] || [16,9]; return h > w*1.1 ? "reel" : w > h*1.1 ? "yt" : "sq"; }
  function save(){ LS2.set(K_U, U); LS2.set(K_ORD, ORD); LS2.set(K_SAVE, SAV); LS2.set(K_NAME, NAMES); }
  function snap(){ const o = {}; for (const k of TPL_KEYS) o[k] = S[k]; return o; }
  /* صورة مصغّرة حقيقية للقالب: الخلفية والآية والتفسير والترجمة بألوانها وخطوطها ومقاسها */
  function thumb(id, cv){
    const s = setOf(id), [aw, ah] = ASPECTS[s.aspect] || [16,9], H = 120, W = Math.round(Math.min(170, Math.max(64, H*aw/ah)));
    const dpr = Math.min(2, window.devicePixelRatio||1); cv.width = W*dpr; cv.height = H*dpr; cv.style.width = W+"px"; cv.style.height = H+"px";
    const g = cv.getContext("2d"); g.setTransform(dpr,0,0,dpr,0,0);
    g.fillStyle = s.cBg || "#000"; g.fillRect(0, 0, W, H);
    const lines = []; lines.push({t:"قُلۡ أَعُوذُ بِرَبِّ ٱلنَّاسِ", f:'"'+(s.fVerse||"KFGQPC Hafs")+'",serif', px:Math.max(9, Math.round(W*0.11*(s.sVerse||88)/88)), c:s.cVerse||"#fff", rtl:true});
    if (s.showTafsir) lines.push({t:"قل -أيها الرسول-: أعوذ بربّ الناس", f:'700 '+'"'+(s.fTafsir||"Tajawal")+'",sans-serif', px:Math.max(6, Math.round(W*0.06*(s.sTafsir||42)/42)), c:s.cTafsir||"#ffe500", rtl:true});
    if (s.showTrans) lines.push({t:"Say, I seek refuge in the Lord of mankind", f:'"'+(s.fTrans||"Poppins")+'",sans-serif', px:Math.max(5, Math.round(W*0.048*(s.sTrans||34)/34)), c:s.cTrans||"#e6e6e6", rtl:false});
    let tot = 0; for (const l of lines) tot += l.px*1.5;
    let y = s.position==="top" ? H*0.12 : s.position==="bottom" ? H*0.88 - tot : (H - tot)/2;
    g.textAlign = "center"; g.textBaseline = "middle";
    for (const l of lines){ g.font = (/^\d/.test(l.f) ? l.f.replace(/^(\d+) /, "$1 "+l.px+"px ") : l.px+"px "+l.f); g.direction = l.rtl ? "rtl" : "ltr"; g.fillStyle = l.c; let t = l.t; while (g.measureText(t).width > W - 8 && t.length > 4) t = t.slice(0, -2); g.fillText(t, W/2, y + l.px*0.75); y += l.px*1.5; }
  }
  const BM = on=>'<svg viewBox="0 0 24 24" fill="'+(on ? "currentColor" : "none")+'" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6.5 3.5h11a1 1 0 0 1 1 1v16l-6.5-4.2L5.5 20.5v-16a1 1 0 0 1 1-1z"/></svg>';
  let root = null;
  function build(){
    const card = findCard("النموذج"); if (!card) return null;
    const seg = q2("template"); if (seg) seg.style.display = "none";
    const old = card.querySelector("p.hint"); if (old) old.style.display = "none";
    root = document.createElement("div"); root.className = "tpl2";
    root.innerHTML = '<label class="setSearch tplFind"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.6-4.6"/></svg><input type="search" placeholder="البحث عن القوالب" autocomplete="off"></label>'
      + '<div class="tplCats"></div><div class="tplGrid"></div><div class="tplBar"></div>';
    card.appendChild(root);
    root.querySelector("input").addEventListener("input", e=>{ query = e.target.value.trim(); paint(); });
    return root;
  }
  function paint(){
    if (!root && !build()) return;
    const cats = [["all","الكل"],["saved","المحفوظة"],["mine","قوالبي"],["reel","ريلز وحالات"],["yt","يوتيوب"],["sq","مربع"]];
    root.querySelector(".tplCats").innerHTML = cats.map(([v, n])=>'<button type="button" data-c="'+v+'" class="'+(cat===v ? "on" : "")+'">'+(v==="saved" ? BM(true) : "")+n+'</button>').join("");
    root.querySelectorAll(".tplCats button").forEach(b=>b.onclick = ()=>{ cat = b.dataset.c; paint(); vib2(4); });
    const grid = root.querySelector(".tplGrid"); grid.innerHTML = ""; grid.classList.toggle("edit", editMode);
    const nz = t => String(t||"").replace(/[ً-ْٰـ]/g,"").replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").toLowerCase();
    let list = ids();
    if (cat==="saved") list = list.filter(id=>SAV.includes(id)); else if (cat==="mine") list = list.filter(isUser); else if (cat!=="all") list = list.filter(id=>kind(id)===cat);
    if (query) list = list.filter(id=>nz(nameOf(id)).includes(nz(query)));
    const cur = S.template || "orig";
    for (const id of list){
      const t = document.createElement("div"); t.className = "tplTile" + (id===cur ? " on" : "") + (id===selId ? " sel" : ""); t.dataset.id = id;
      t.innerHTML = '<div class="th"><canvas></canvas><button type="button" class="bm'+(SAV.includes(id) ? " on" : "")+'" aria-label="حفظ">'+BM(SAV.includes(id))+'</button>'+(editMode ? '<span class="mv"><button type="button" data-m="-1" aria-label="قبل">‹</button><button type="button" data-m="1" aria-label="بعد">›</button></span>' : '')+'</div><b></b>';
      t.querySelector("b").textContent = nameOf(id);
      grid.appendChild(t);
      try{ thumb(id, t.querySelector("canvas")); }catch(e){}
      t.querySelector(".bm").onclick = e=>{ e.stopPropagation(); SAV = SAV.includes(id) ? SAV.filter(x=>x!==id) : [id].concat(SAV); save(); paint(); vib2(5); };
      t.querySelectorAll(".mv button").forEach(b=>b.onclick = e=>{ e.stopPropagation(); move(id, +b.dataset.m); });
      t.onclick = ()=>{ if (editMode) return; selId = id; use(id); };
    }
    if (!list.length) grid.innerHTML = '<div class="hint" style="grid-column:1/-1;text-align:center;padding:18px 0">'+(cat==="saved" ? "لم تحفظ قالباً بعد. اضغط علامة الحفظ على أي قالب." : cat==="mine" ? "لا قوالب لك بعد. صمّم كما تحب ثم اضغط «أضف قالبي الحالي»." : "لا توجد نتيجة")+'</div>';
    const bar = root.querySelector(".tplBar");
    bar.innerHTML = '<button type="button" class="glass pri" data-a="new">＋ أضف قالبي الحالي</button>'
      + (selId && !editMode ? '<button type="button" class="glass" data-a="edit">تعديل «'+esc2(nameOf(selId))+'»</button><button type="button" class="glass" data-a="dup">＋ نسخة منه</button>' : '')
      + '<button type="button" class="glass'+(editMode ? " on" : "")+'" data-a="order">'+(editMode ? "تم الترتيب" : "ترتيب")+'</button>';
    bar.querySelectorAll("button").forEach(b=>b.onclick = ()=>act(b.dataset.a));
  }
  function move(id, d){ const o = ids(), i = o.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; ORD = o; save(); paint(); vib2(4); }
  async function use(id){
    if (isUser(id)){
      const before = Object.assign({}, S);
      const u = U.find(t=>t.id===id), set = u.set||{};
      for (const k of TPL_RESET) if (!(k in set)) S[k] = DEFAULTS[k];
      for (const k in set) if (k in DEFAULTS && typeof set[k]===typeof DEFAULTS[k]) S[k] = set[k];
      if (u.rec!=null && u.rec!==""){ if (String(u.rec).indexOf("t:")===0) S.timedId = +String(u.rec).slice(2)||0; else { S.reciter = +u.rec||0; S.timedId = 0; } }
      S.template = id; saveSettings(); syncUI(); try{ fillReciters(); }catch(e){}
      applyChange(before); await ensureFonts(); layoutCache.clear(); if (!playing) renderStill();
    } else await applyTpl(id);
    try{ urPush(); }catch(e){} paint(); try{ paintSum(true); }catch(e){} paintTag();
  }
  function act(a){
    if (a==="order"){ editMode = !editMode; paint(); return; }
    if (a==="new" || a==="dup"){
      const base = a==="dup" && selId ? setOf(selId) : snap(), set = {}; for (const k of TPL_KEYS) set[k] = base[k];
      const id = "u"+Date.now().toString(36), name = (a==="dup" ? nameOf(selId)+" — نسخة" : "قالبي "+toAr(U.length+1));
      U.push({id, name, set, rec:curRecVal()}); ORD = ids(); save(); selId = id; cat = "all";
      S.template = id; saveSettings(); paint(); EDIT.open(id); return;
    }
    if (a==="edit" && selId) EDIT.open(selId);
  }
  /* لوحة تعديل القالب: الاسم والألوان ومكان النص والمقاس، والحفظ والحذف */
  const EDIT = (function(){
    let sh = null, scrim = null, id = null;
    const COLS = [["cBg","الخلفية"],["cVerse","الآية"],["cTafsir","التفسير"],["cTrans","الترجمة"]];
    const SIZES = [["sVerse","حجم الآية",40,140],["sTafsir","حجم التفسير",20,90],["sTrans","حجم الترجمة",18,80]];
    const FONTS = [["fVerse","خط الآيات"],["fTafsir","خط التفسير"],["fTrans","خط الترجمة"]];
    const selText = k=>{ const el = document.getElementById(k), o = el && el.options[el.selectedIndex]; return o ? o.textContent.replace(/\s*—.*$/, "").replace(/\s*\(.*\)\s*$/, "") : ""; };
    const row = (k, n)=>'<button type="button" class="tRow" data-sel="'+k+'"><span>'+n+'</span><b></b><i>‹</i></button>';
    const chip = (k, n)=>'<button type="button" class="chip" data-tog="'+k+'">'+n+'</button>';
    const sec = (t, body)=>'<section class="tSec"><h4>'+t+'</h4>'+body+'</section>';
    function build(){
      scrim = document.createElement("div"); scrim.className = "q2Scrim"; scrim.onclick = close; document.body.appendChild(scrim);
      sh = document.createElement("div"); sh.className = "q2Sheet tplEd"; document.body.appendChild(sh);
      sh.addEventListener("click", onClick); sh.addEventListener("input", onInput);
      // ما يُختار من المنتقي (خط أو علامة) يظهر هنا فوراً
      document.addEventListener("change", ()=>{ if (sh.classList.contains("show")) refresh(); }, true);
    }
    function render(){
      const user = isUser(id), timed = (typeof preciseOn==="function" && (preciseOn() || measOn())) || !!S.timedId;
      sh.innerHTML = '<div class="grab"></div><div class="q2Head"><b>تعديل القالب</b><button type="button" class="x" aria-label="إغلاق">✕</button></div>'
        + '<div class="q2Body"><label class="f">اسم القالب</label><input type="text" class="tnm" maxlength="30">'
        + sec("الخطوط", FONTS.map(([k,n])=>row(k,n)).join(""))
        + sec("علامة نهاية الآية", row("markShape","الشكل")+'<div class="chips">'+chip("showNumber","إظهار رقم الآية")+'</div>')
        + sec("ما يظهر، وترتيبه، ومكان كل نص", '<div class="chips">'+chip("showTafsir","التفسير")+chip("showTrans","الترجمة")+'</div><div class="tLay"></div>')
        + sec("الألوان", '<div class="tCols">'+COLS.map(([k,n])=>'<label class="tCol"><input type="color" data-col="'+k+'"><span>'+n+'</span></label>').join("")+'</div>')
        + sec("تلوين الكلمة المقروءة", '<div class="chips">'+chip("hiWord","تلوين كل كلمة وقت نطقها")+'</div><label class="tCol tColRow"><input type="color" data-col="cHi"><span>لون الكلمة</span></label><div class="hint q2g">'+(timed ? "✓ قارئك الحالي مؤقَّت كلمة بكلمة، فيعمل التلوين." : "يعمل مع القرّاء المؤقَّتين كلمة بكلمة فقط (✓ توقيت دقيق في قائمة القرّاء)، ويُحفظ في القالب لهم.")+'</div>')
        + sec("الأحجام", SIZES.map(([k,n,a,b])=>'<label class="tSize"><span>'+n+'</span><input type="range" data-size="'+k+'" min="'+a+'" max="'+b+'"><b></b></label>').join(""))
        + '<div class="hint q2g" style="margin:12px 2px 4px">'+(user ? "تغييراتك تظهر مباشرة على الفيديو. «حفظ» يحفظها في هذا القالب مع القارئ الحالي." : "هذا من قوالب التطبيق: غيّر ما شئت ثم «حفظ نسخة لي» فيصير من قوالبك.")+'</div>'
        + '<div class="tActs">'+(user ? '<button type="button" class="btn primary" data-a="save">حفظ القالب</button><button type="button" class="btn" data-a="dup">حفظ نسخة جديدة</button><button type="button" class="btn dang" data-a="del">حذف القالب</button>' : '<button type="button" class="btn primary" data-a="save">حفظ نسخة لي</button>')+'</div></div>';
      sh.querySelector(".tnm").value = nameOf(id);
      sh.querySelector(".x").onclick = close;
      TXTLAY.mount(sh.querySelector(".tLay"));
    }
    function refresh(){
      if (!sh) return;
      sh.querySelectorAll("[data-sel]").forEach(b=>{ b.querySelector("b").textContent = selText(b.dataset.sel); });
      sh.querySelectorAll("[data-tog]").forEach(b=>b.classList.toggle("on", !!S[b.dataset.tog]));
      sh.querySelectorAll("[data-col]").forEach(i=>{ i.value = S[i.dataset.col] || DEFAULTS[i.dataset.col] || "#ffffff"; });
      sh.querySelectorAll("[data-size]").forEach(i=>{ i.value = S[i.dataset.size]; i.nextElementSibling.textContent = S[i.dataset.size]; });
      TXTLAY.paint();
    }
    function live(){ saveSettings(); try{ syncUI(); }catch(e){} layoutCache.clear(); if (!playing) renderStill(); }
    function onClick(e){
      const r = e.target.closest("[data-sel]"), t = e.target.closest("[data-tog]"), a = e.target.closest("[data-a]");
      if (r){ window.openPicker && window.openPicker(document.getElementById(r.dataset.sel)); return; }
      if (t){ S[t.dataset.tog] = !S[t.dataset.tog]; live(); refresh(); vib2(4); return; }
      if (a) doAct(a.dataset.a);
    }
    function onInput(e){
      const el = e.target;
      if (el.dataset.col){ S[el.dataset.col] = el.value; live(); }
      else if (el.dataset.size){ S[el.dataset.size] = +el.value; el.nextElementSibling.textContent = el.value; live(); }
    }
    async function open(tid){
      if (!sh) build();
      id = tid;
      if (S.template!==tid) await use(tid); // يُطبَّق القالب أولاً فتظهر تعديلاتك على الفيديو نفسه
      render(); refresh();
      requestAnimationFrame(()=>{ sh.classList.add("show"); scrim.classList.add("show"); });
    }
    function doAct(a){
      const name = sh.querySelector(".tnm").value.trim() || nameOf(id);
      if (a==="save"){
        if (isUser(id)){ const u = U.find(t=>t.id===id); u.name = name; delete NAMES[id]; u.set = snap(); u.rec = curRecVal(); }
        else { const nid = "u"+Date.now().toString(36); U.push({id:nid, name: name===nameOf(id) ? name+" (نسختي)" : name, set:snap(), rec:curRecVal()}); ORD = ids(); id = nid; }
        S.template = id; saveSettings(); selId = id; tipToast("حُفظ القالب ✓");
      }
      else if (a==="dup"){ const nid = "u"+Date.now().toString(36); U.push({id:nid, name:name+" — نسخة", set:snap(), rec:curRecVal()}); ORD = ids(); id = nid; S.template = id; saveSettings(); selId = id; tipToast("حُفظت نسخة جديدة ✓"); }
      else if (a==="del"){ if (!confirm("حذف القالب «"+name+"»؟")) return; U = U.filter(t=>t.id!==id); ORD = ORD.filter(x=>x!==id); SAV = SAV.filter(x=>x!==id); if (selId===id) selId = null; if (S.template===id){ S.template = "orig"; saveSettings(); } }
      save(); close(); paint(); vib2(6);
    }
    function close(){ if (!sh) return; sh.classList.remove("show"); scrim.classList.remove("show"); }
    return {open, close};
  })();
  function addUser(name, set){ const id = "u"+Date.now().toString(36); U.push({id, name, set, rec:curRecVal()}); ORD = ids(); save(); try{ paint(); }catch(e){} return id; }
  return {paint, use, nameOf, ids, addUser};
})();
qcTry("tpl2", ()=>{
  const _r = renderTpls; renderTpls = function(){ try{ _r(); }catch(e){} try{ TPL2.paint(); }catch(e){ console.warn(e); } };
  TPL2.paint();
  // ملخص الاختيارات: «القالب» يعرض اسم القالب الحقيقي وسهماً ▾
  const _ps = paintSum; paintSum = function(force){ _ps(force); try{ const b = document.querySelector('#edSum button[data-t="tpl"]'); if (b){ b.innerHTML = '<small>القالب:</small>'+esc2(TPL2.nameOf(S.template||"orig"))+'<span class="chev">▾</span>'; } }catch(e){} };
  try{ paintSum(true); }catch(e){}
});

/* ================== [٨] ترتيب أزرار الأدوات كما تحب (ضغطة مطوّلة على الشريط، أو من الإعدادات) ================== */
const STRIP2 = (function(){
  const K = "qc2_strip";
  function apply(){
    const st = ED.strip; if (!st) return; const ord = LS2.get(K, null); if (!Array.isArray(ord)) return;
    const btns = [...st.querySelectorAll("button[data-t]")]; ord.forEach(id=>{ const b = btns.find(x=>x.dataset.t===id); if (b) st.appendChild(b); });
  }
  let sh = null, scrim = null;
  function open(){
    if (!sh){ scrim = document.createElement("div"); scrim.className = "q2Scrim"; scrim.onclick = close; document.body.appendChild(scrim); sh = document.createElement("div"); sh.className = "q2Sheet"; document.body.appendChild(sh); }
    paint(); sh.classList.add("show"); scrim.classList.add("show");
  }
  function paint(){
    const btns = [...ED.strip.querySelectorAll("button[data-t]")];
    sh.innerHTML = '<div class="grab"></div><div class="q2Head"><b>ترتيب أزرار الأدوات</b><button type="button" class="x">✕</button></div><div class="q2Body"><div class="hint q2g" style="margin:0 2px 10px">قدّم الزر أو أخّره بالسهمين، فيظهر في الشريط بالترتيب الذي تختاره.</div><div class="ordList">'
      + btns.map((b, i)=>'<div class="ordRow"><span class="ic">'+b.querySelector("i").innerHTML+'</span><b>'+esc2(b.textContent)+'</b><button type="button" data-i="'+i+'" data-d="-1" '+(i===0 ? "disabled" : "")+'>↑</button><button type="button" data-i="'+i+'" data-d="1" '+(i===btns.length-1 ? "disabled" : "")+'>↓</button></div>').join("")
      + '</div><button type="button" class="btn" data-reset="1" style="margin-top:12px">إرجاع الترتيب الأصلي</button></div>';
    sh.querySelector(".x").onclick = close;
    sh.querySelectorAll(".ordRow button").forEach(b=>b.onclick = ()=>{ const i = +b.dataset.i, j = i + +b.dataset.d; const bs = [...ED.strip.querySelectorAll("button[data-t]")]; if (j < 0 || j >= bs.length) return; if (j < i) ED.strip.insertBefore(bs[i], bs[j]); else ED.strip.insertBefore(bs[j], bs[i]); LS2.set(K, [...ED.strip.querySelectorAll("button[data-t]")].map(x=>x.dataset.t)); paint(); vib2(4); });
    sh.querySelector("[data-reset]").onclick = ()=>{ localStorage.removeItem(K); location.reload(); };
  }
  function close(){ if (sh){ sh.classList.remove("show"); scrim.classList.remove("show"); } }
  return {apply, open};
})();
qcTry("strip2", ()=>{
  STRIP2.apply();
  let t = 0; const st = ED.strip;
  st.addEventListener("touchstart", ()=>{ clearTimeout(t); t = setTimeout(()=>{ vib2(12); STRIP2.open(); }, 650); }, {passive:true});
  ["touchend","touchmove","touchcancel"].forEach(ev=>st.addEventListener(ev, ()=>clearTimeout(t), {passive:true}));
});

/* ================== [١١] الخطوط من الإنترنت ومن ملف: بحث، معاينة، تنزيل ================== */
const FONT2 = (function(){
  const AR = ["Amiri","Amiri Quran","Scheherazade New","Noto Naskh Arabic","Noto Kufi Arabic","Noto Sans Arabic","Lateef","Aref Ruqaa","Aref Ruqaa Ink","Reem Kufi","Reem Kufi Fun","Reem Kufi Ink","Cairo","Tajawal","Almarai","Changa","El Messiri","Harmattan","IBM Plex Sans Arabic","Kufam","Lalezar","Lemonada","Markazi Text","Mada","Mirza","Rakkas","Readex Pro","Baloo Bhaijaan 2","Vibes","Marhey","Noto Nastaliq Urdu","Gulzar","Alkalami","Blaka","Blaka Ink","Qahiri","Katibeh","Jomhuria","Zain","Alexandria","Beiruti","Playpen Sans Arabic","Handjet","Noto Naskh Arabic UI","Badeen Display","Kalame","Ruwudu","Rubik","Noto Sans Arabic UI","Sofia Sans","Messiri"];
  const LA = ["Inter","Poppins","Montserrat","Lato","Roboto","Open Sans","Playfair Display","Merriweather","Lora","Raleway","Nunito","Oswald","Bebas Neue","DM Sans","Space Grotesk","Josefin Sans","Cormorant Garamond","EB Garamond","Libre Baskerville","Crimson Text","Source Serif 4","Ubuntu","Quicksand","Comfortaa","Anton","Archivo Black","Courier Prime","Special Elite","Caveat","Dancing Script","Great Vibes","Manrope","Outfit","Sora","Work Sans","Cinzel","Abril Fatface","Righteous","Pacifico","Spectral"];
  const AR_NAMES = {"Amiri":"أميري","Amiri Quran":"أميري قرآن","Scheherazade New":"شهرزاد","Noto Naskh Arabic":"نوتو نسخ","Noto Kufi Arabic":"نوتو كوفي","Noto Sans Arabic":"نوتو سانس","Lateef":"لطيف","Aref Ruqaa":"عارف رقعة","Aref Ruqaa Ink":"عارف رقعة (حبر)","Reem Kufi":"ريم كوفي","Reem Kufi Fun":"ريم كوفي مرح","Reem Kufi Ink":"ريم كوفي (حبر)","Cairo":"القاهرة","Tajawal":"تجوّل","Almarai":"المراعي","Changa":"تشانجا","El Messiri":"المسيري","Harmattan":"هرمتان","IBM Plex Sans Arabic":"آي بي إم بلكس","Kufam":"كوفام","Lalezar":"لاله‌زار","Lemonada":"ليموناضة","Markazi Text":"مركزي","Mada":"مدى","Mirza":"ميرزا","Rakkas":"رقّاص","Readex Pro":"ريدكس","Baloo Bhaijaan 2":"بالو","Vibes":"فايبز","Marhey":"مرحى","Noto Nastaliq Urdu":"نستعليق","Gulzar":"كلزار (نستعليق)","Alkalami":"القلمي","Blaka":"بلاكا","Blaka Ink":"بلاكا (حبر)","Qahiri":"قاهري","Katibeh":"كاتبة","Jomhuria":"جمهورية","Zain":"زين","Alexandria":"الإسكندرية","Beiruti":"بيروتي","Playpen Sans Arabic":"بلاي بن","Handjet":"هاندجت","Rubik":"روبيك","Ruwudu":"رودو","Kalame":"كلامي","Badeen Display":"بديع","Noto Naskh Arabic UI":"نوتو نسخ UI","Noto Sans Arabic UI":"نوتو سانس UI","Sofia Sans":"صوفيا","Messiri":"مسيري"};
  const K = "qc2_fonts", KF = "qc2_ffiles";
  let MY = LS2.get(K, []); // [{f, kind:"g"|"file", name}]
  const loaded = new Set();
  function linkFor(f){ if (loaded.has(f)) return; loaded.add(f); const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family="+encodeURIComponent(f).replace(/%20/g,"+")+":wght@400;700&display=swap"; document.head.appendChild(l); }
  async function ready(f){ try{ await document.fonts.load('20px "'+f+'"', "بسم الله Abc"); return document.fonts.check('20px "'+f+'"', "بسم"); }catch(e){ return false; } }
  /* ملفات الخطوط تُحفظ داخل الجهاز (IndexedDB) فتعمل بلا إنترنت */
  const idb = ()=> new Promise((res, rej)=>{ const r = indexedDB.open("qc2", 1); r.onupgradeneeded = ()=> r.result.createObjectStore("fonts"); r.onsuccess = ()=> res(r.result); r.onerror = ()=> rej(r.error); });
  async function putFile(name, buf){ const db = await idb(); return new Promise((res, rej)=>{ const tx = db.transaction("fonts", "readwrite"); tx.objectStore("fonts").put(buf, name); tx.oncomplete = res; tx.onerror = ()=> rej(tx.error); }); }
  async function getFile(name){ const db = await idb(); return new Promise((res)=>{ const tx = db.transaction("fonts"); const r = tx.objectStore("fonts").get(name); r.onsuccess = ()=> res(r.result); r.onerror = ()=> res(null); }); }
  async function loadFile(name){ const buf = await getFile(name); if (!buf) return false; try{ const ff = new FontFace(name, buf); await ff.load(); document.fonts.add(ff); return true; }catch(e){ return false; } }
  const SELS = ["fVerse","fTafsir","fTrans"];
  function addOptions(){
    for (const id of SELS){ const sel = q2(id); if (!sel) continue;
      for (const m of MY){ if ([...sel.options].some(o=>o.value===m.f)) continue; const o = document.createElement("option"); o.value = m.f; o.textContent = (AR_NAMES[m.f] ? AR_NAMES[m.f]+" — " : "") + m.f + (m.kind==="file" ? " — من ملفك" : " — خطوط Google"); sel.appendChild(o); }
      if (S[id] && [...sel.options].some(o=>o.value===S[id])) sel.value = S[id];
    }
  }
  function add(f, kind){ if (!MY.some(m=>m.f===f)){ MY.push({f, kind}); LS2.set(K, MY); } addOptions(); }
  async function boot(){
    for (const m of MY){ if (m.kind==="file") await loadFile(m.f); else linkFor(m.f); }
    addOptions();
    // الخط المختار قد يكون من الإنترنت: يُحمَّل قبل الرسم
    for (const id of SELS) if (S[id] && MY.some(m=>m.f===S[id])) { await ready(S[id]); layoutCache.clear(); if (!playing) renderStill(); }
  }
  /* داخل صفحة اختيار الخط: قسم «من الإنترنت» ببحث ومعاينة وتنزيل، وزر «إضافة خط من ملف» */
  function curSel(){ const t = (q2("pkTitle")||{}).textContent || ""; return t==="خط الآيات" ? "fVerse" : t==="خط التفسير" ? "fTafsir" : t==="خط الترجمة" ? "fTrans" : null; }
  function extend(){
    const sid = curSel(), list = q2("pkList"); if (!sid || !list) return;
    list.querySelectorAll(".pkNet").forEach(x=>x.remove());
    const qv = (q2("pkFind").value||"").trim(), nz = t => String(t||"").toLowerCase().replace(/[ً-ْـ]/g,"").replace(/[أإآ]/g,"ا");
    const pool = (sid==="fTrans" ? LA.concat(AR) : AR.concat(LA)).filter(f=>!MY.some(m=>m.f===f) && ![...q2(sid).options].some(o=>o.value===f));
    let hits = pool.filter(f=>!qv || nz(f).includes(nz(qv)) || nz(AR_NAMES[f]||"").includes(nz(qv))).slice(0, qv ? 30 : 14);
    const wrap = document.createElement("div"); wrap.className = "pkNet";
    wrap.innerHTML = '<div class="pkGrp">من الإنترنت — خطوط Google المجانية</div>';
    if (qv && !hits.some(f=>nz(f)===nz(qv)) && /^[A-Za-z0-9 ]{3,40}$/.test(qv)) hits.unshift(qv.replace(/\b\w/g, c=>c.toUpperCase()));
    for (const f of hits){
      const r = document.createElement("div"); r.className = "pkRow pkF";
      r.innerHTML = '<span class="t"><span class="nm"></span><small class="pv">'+(sid==="fTrans" ? "Say, I seek refuge in the Lord of mankind" : "قُلۡ أَعُوذُ بِرَبِّ ٱلنَّاسِ")+'</small></span><button type="button" class="fBtn" data-a="pv" aria-label="معاينة">'+svgL("eye")+'</button><button type="button" class="fBtn dl" data-a="dl" aria-label="تنزيل"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14"/></svg></button>';
      r.querySelector(".nm").textContent = (AR_NAMES[f] ? AR_NAMES[f]+" · " : "") + f;
      const pvEl = r.querySelector(".pv");
      r.querySelector('[data-a="pv"]').onclick = async ()=>{ linkFor(f); pvEl.style.fontFamily = '"'+f+'", system-ui'; pvEl.classList.add("on"); const ok = await ready(f); if (!ok){ pvEl.textContent = "لم يُعثر على هذا الخط في خطوط Google"; } };
      r.querySelector('[data-a="dl"]').onclick = async e=>{
        const b = e.currentTarget; b.disabled = true; b.textContent = "…"; linkFor(f);
        const ok = await ready(f); if (!ok){ b.textContent = "✕"; tipToast("تعذّر تنزيل الخط — تأكد من الاسم والإنترنت"); return; }
        add(f, "g"); const sel = q2(sid); sel.value = f; sel.dispatchEvent(new Event("change", {bubbles:true})); tipToast("نُزّل الخط «"+(AR_NAMES[f]||f)+"» ✓"); q2("pkClose").click();
      };
      wrap.appendChild(r);
    }
    const fb = document.createElement("label"); fb.className = "pkRow pkFile";
    fb.innerHTML = '<span class="t">＋ إضافة خط من ملف<small>ملف TTF أو OTF أو WOFF نزّلته من الإنترنت</small></span><input type="file" accept=".ttf,.otf,.woff,.woff2,font/*" hidden>';
    fb.querySelector("input").onchange = async e=>{
      const file = e.target.files && e.target.files[0]; if (!file) return;
      const name = file.name.replace(/\.(ttf|otf|woff2?)$/i, "").replace(/[_-]+/g, " ").trim().slice(0, 40) || "خطي";
      try{ const buf = await file.arrayBuffer(); const ff = new FontFace(name, buf); await ff.load(); document.fonts.add(ff); await putFile(name, buf); add(name, "file"); const sel = q2(sid); sel.value = name; sel.dispatchEvent(new Event("change", {bubbles:true})); tipToast("أُضيف الخط «"+name+"» ✓"); q2("pkClose").click(); }
      catch(x){ tipToast("هذا الملف ليس خطاً صالحاً"); }
    };
    wrap.appendChild(fb);
    list.appendChild(wrap);
    list.querySelectorAll(".pkNone").forEach(x=>{ x.textContent = "لا يوجد في خطوطك — انظر خطوط الإنترنت تحت"; });
  }
  return {boot, extend, add};
})();
qcTry("font2", ()=>{
  FONT2.boot();
  const hook = ()=>{ const pick = q2("pick"), find = q2("pkFind");
    if (pick) new MutationObserver(()=>{ if (pick.classList.contains("show")) setTimeout(FONT2.extend, 0); }).observe(pick, {attributes:true, attributeFilter:["class"]});
    if (find) find.addEventListener("input", ()=>setTimeout(FONT2.extend, 0)); };
  if (document.readyState==="loading") document.addEventListener("DOMContentLoaded", hook); else hook();
  // ensureFonts يحمّل خطوط الإنترنت المختارة قبل الصناعة
  const _ef = ensureFonts; ensureFonts = async function(){ try{ for (const k of ["fVerse","fTafsir","fTrans"]) if (S[k]) await document.fonts.load('40px "'+S[k]+'"', "بسم Abc"); }catch(e){} return _ef.apply(this, arguments); };
});

/* ================== أيقونات موحّدة (بنمط أيقونات «تبيان القرآن» المستديرة) ================== */
const IC2 = {
  quran:'<path d="M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1z"/>',
  publish:'<path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/>',
  reels:'<path d="M17 2H7C5.9 2 5 2.9 5 4v16c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM10 15.5v-7l5.2 3.5z"/>',
  settings:'<path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/>',
  person:'<path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v1c0 .55.45 1 1 1h14c.55 0 1-.45 1-1v-1c0-2.66-5.33-4-8-4z"/>',
  heart:'<path d="M13.35 20.13c-.76.69-1.93.69-2.69-.01l-.11-.1C5.3 15.27 1.87 12.16 2 8.28c.06-1.7.93-3.33 2.34-4.29 2.64-1.8 5.9-.96 7.66 1.1 1.76-2.06 5.02-2.91 7.66-1.1 1.41.96 2.28 2.59 2.34 4.29.14 3.88-3.3 6.99-8.55 11.76l-.1.09z"/>',
  mail:'<path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-.4 4.25-7.07 4.42c-.32.2-.74.2-1.06 0L4.4 8.25c-.25-.16-.4-.43-.4-.72 0-.67.73-1.07 1.3-.72L12 11l6.7-4.19c.57-.35 1.3.05 1.3.72 0 .29-.15.56-.4.72z"/>',
  palette:'<path d="M12 3a9 9 0 0 0 0 18c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c2.76 0 5-2.24 5-5 0-4.42-4.03-8-9-8zm-5.5 9c-.83 0-1.5-.67-1.5-1.5S5.67 9 6.5 9 8 9.67 8 10.5 7.33 12 6.5 12zm3-4C8.67 8 8 7.33 8 6.5S8.67 5 9.5 5s1.5.67 1.5 1.5S10.33 8 9.5 8zm5 0c-.83 0-1.5-.67-1.5-1.5S13.67 5 14.5 5s1.5.67 1.5 1.5S15.33 8 14.5 8zm3 4c-.83 0-1.5-.67-1.5-1.5S16.67 9 17.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/>',
  apps:'<path d="M4 8h4V4H4v4zm6 12h4v-4h-4v4zm-6 0h4v-4H4v4zm0-6h4v-4H4v4zm6 0h4v-4h-4v4zm6-10v4h4V4h-4zm-6 4h4V4h-4v4zm6 6h4v-4h-4v4zm0 6h4v-4h-4v4z"/>',
  tune:'<path d="M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z"/>',
  download:'<path d="M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z"/>',
  star:'<path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>',
  info:'<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/>',
  shield:'<path d="M12 1 3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z"/>',
  code:'<path d="M9.4 16.6 4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0 4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z"/>',
  moon:'<path d="M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.39 5.39 0 0 1-4.4 2.26 5.4 5.4 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z"/>',
  timer:'<path d="M15 1H9v2h6V1zm-4 13h2V8h-2v6zm8.03-6.61 1.42-1.42c-.43-.51-.9-.99-1.41-1.41l-1.42 1.42A8.96 8.96 0 0 0 12 4c-4.97 0-9 4.03-9 9s4.02 9 9 9 9-4.03 9-9c0-2.12-.74-4.07-1.97-5.61zM12 20c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z"/>',
  flag:'<path d="M14.4 6 14 4H5v17h2v-7h5.6l.4 2h7V6z"/>',
  chat:'<path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/>',
  link:'<path d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z"/>',
  eyeoff:'<path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46A11.8 11.8 0 0 0 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78 3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/>',
  trash:'<path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>',
  camera:'<path d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z"/><path d="M9 2 7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z"/>',
  image:'<path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/>',
  eye:'<path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>',
  share:'<path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11A2.99 2.99 0 0 0 21 5c0-1.66-1.34-3-3-3s-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81A2.99 2.99 0 0 0 3 12c0 1.66 1.34 3 3 3 .79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z"/>',
  draft:'<path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>',
  grid:'<path d="M3 3h8v8H3zm10 0h8v8h-8zM3 13h8v8H3zm10 0h8v8h-8z"/>',
  bookmark:'<path d="M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z"/>',
  hands:'<path d="M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3z"/>'
};
/* أيقونات التطبيق كلها: رسم خطّي واحد مرسوم باليد (سماكة واحدة وأطراف مستديرة)، بدل أيقونات المكتبات الجاهزة */
const ICL = {
  globe:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.5 3.6 5.3 3.6 8.5s-1.2 6-3.6 8.5M12 3.5C9.6 6 8.4 8.8 8.4 12s1.2 6 3.6 8.5"/>',
  store:'<path d="M4.5 9h15l-1 10.5a1.5 1.5 0 0 1-1.5 1.4H7a1.5 1.5 0 0 1-1.5-1.4z"/><path d="M8.5 9V7.5a3.5 3.5 0 0 1 7 0V9"/>',
  quran:'<path d="M12 6.4C10.3 4.9 7.6 4.4 4.3 4.7v9.6c3.3-.3 6 .2 7.7 1.7 1.7-1.5 4.4-2 7.7-1.7V4.7c-3.3-.3-6 .2-7.7 1.7zM12 6.4V16"/><path d="M6.5 17.6 17.5 21M17.5 17.6 6.5 21"/>',
  publish:'<rect x="3.5" y="4.5" width="17" height="15" rx="3.6"/><circle cx="9" cy="9.6" r="1.6"/><path d="m4.2 17.2 4.4-4.2a1.5 1.5 0 0 1 2.1 0l4.9 4.8M13.6 15l1.7-1.6a1.5 1.5 0 0 1 2.1 0l2.8 2.7"/>',
  reels:'<rect x="5" y="2.8" width="14" height="18.4" rx="3.8"/><path d="M10.3 9.4v5.2c0 .5.5.8.9.5l4-2.6a.6.6 0 0 0 0-1l-4-2.6c-.4-.3-.9 0-.9.5z"/>',
  settings:'<path d="M18.75 10.13 L21.10 10.61 L21.10 13.39 L18.75 13.87 L18.09 15.45 L19.41 17.45 L17.45 19.41 L15.45 18.09 L13.87 18.75 L13.39 21.10 L10.61 21.10 L10.13 18.75 L8.55 18.09 L6.55 19.41 L4.59 17.45 L5.91 15.45 L5.25 13.87 L2.90 13.39 L2.90 10.61 L5.25 10.13 L5.91 8.55 L4.59 6.55 L6.55 4.59 L8.55 5.91 L10.13 5.25 L10.61 2.90 L13.39 2.90 L13.87 5.25 L15.45 5.91 L17.45 4.59 L19.41 6.55 L18.09 8.55Z"/><circle cx="12" cy="12" r="3"/>',
  ayat:'<path d="M12 6.2C10.2 4.7 7.4 4.2 3.8 4.6v13c3.6-.4 6.4.1 8.2 1.6 1.8-1.5 4.6-2 8.2-1.6v-13c-3.6-.4-6.4.1-8.2 1.6zM12 6.2v13"/><path d="M6.6 8.6h2.6M6.6 11.6h2.6M14.8 8.6h2.6M14.8 11.6h2.6"/>',
  rec:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6"/>',
  tpl:'<rect x="3.5" y="3.5" width="7" height="9" rx="2.2"/><rect x="13.5" y="3.5" width="7" height="5" rx="2.2"/><rect x="3.5" y="15.5" width="7" height="5" rx="2.2"/><rect x="13.5" y="11.5" width="7" height="9" rx="2.2"/>',
  cut:'<circle cx="6" cy="6.5" r="2.5"/><circle cx="6" cy="17.5" r="2.5"/><path d="M8.1 7.9 20 17M8.1 16.1 20 7"/>',
  txt:'<path d="M4 6h16M4 10.5h16M8 15h12M11.5 19.5H20"/>',
  font:'<text x="12" y="18.2" text-anchor="middle" font-size="17" font-family="Amiri,\'Amiri Quran\',serif" font-weight="700" fill="currentColor" stroke="none">ع</text>',
  col:'<path d="M12 3.5a8.5 8.5 0 0 0 0 17c1 0 1.6-.8 1.3-1.7-.4-1.2.4-2.3 1.6-2.3H17a3.5 3.5 0 0 0 3.5-3.5c0-5.3-3.8-9.5-8.5-9.5z"/><circle cx="7.8" cy="11.2" r="1.1"/><circle cx="10.6" cy="7.5" r="1.1"/><circle cx="15.1" cy="7.7" r="1.1"/>',
  size:'<path d="M4 8.5V6a2 2 0 0 1 2-2h2.5M15.5 4H18a2 2 0 0 1 2 2v2.5M20 15.5V18a2 2 0 0 1-2 2h-2.5M8.5 20H6a2 2 0 0 1-2-2v-2.5"/><rect x="8" y="9" width="8" height="6" rx="1.6"/>',
  src:'<rect x="3" y="5" width="18" height="14" rx="3.6"/><path d="M10.3 9.6v4.8c0 .4.5.7.9.4l3.5-2.4a.5.5 0 0 0 0-.8l-3.5-2.4c-.4-.3-.9 0-.9.4z"/>',
  make:'<path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14"/>',
  person:'<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20c.8-3.6 3.9-5.8 7.5-5.8s6.7 2.2 7.5 5.8"/>',
  heart:'<path d="M12 19.8s-7.5-4.5-7.5-10.1A4.2 4.2 0 0 1 12 7.1a4.2 4.2 0 0 1 7.5 2.6c0 5.6-7.5 10.1-7.5 10.1z"/>',
  mail:'<rect x="3" y="5.5" width="18" height="13" rx="3.2"/><path d="m4.2 7.6 7.8 5.4 7.8-5.4"/>',
  apps:'<rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2"/>',
  tune:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  download:'<path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14"/>',
  star:'<path d="m12 3.8 2.5 5.1 5.6.8-4 3.9 1 5.6-5.1-2.7-5 2.7 1-5.6-4.1-3.9 5.6-.8z"/>',
  info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8h.01"/>',
  shield:'<path d="M12 3.5 5 6.3v5.2c0 4.3 3 7.7 7 9 4-1.3 7-4.7 7-9V6.3z"/><path d="m9 12 2.2 2.2L15.3 10"/>',
  code:'<path d="m8.5 7.5-4.5 4.5 4.5 4.5M15.5 7.5l4.5 4.5-4.5 4.5"/>',
  moon:'<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z"/>',
  timer:'<circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13l2.5 1.8M9.5 2.8h5"/>',
  flag:'<path d="M5.5 21V4.5M5.5 4.8h11l-2.2 4 2.2 4h-11"/>',
  chat:'<path d="M20 11.5c0 4-3.6 7-8 7-1.2 0-2.3-.2-3.3-.6L4 19l1.2-3.6A6.6 6.6 0 0 1 4 11.5c0-4 3.6-7 8-7s8 3 8 7z"/>',
  hands:'<path d="M7.5 12V6.8a1.4 1.4 0 0 1 2.8 0V11M10.3 10.5V5.2a1.4 1.4 0 0 1 2.8 0v5.3M13.1 10.5V6.5a1.4 1.4 0 0 1 2.8 0v6.8c0 3.9-2.5 6.9-6 6.9-2.4 0-3.9-1.3-5.1-3.3L3.6 14.6a1.4 1.4 0 0 1 2.3-1.6l1.6 1.9"/>',
  link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  eyeoff:'<path d="M9.9 5.4A9.5 9.5 0 0 1 12 5.2c5.5 0 8.8 6.8 8.8 6.8a15 15 0 0 1-2.6 3.5M6.4 6.5C4.3 8 3.2 12 3.2 12s3.3 6.8 8.8 6.8c1.6 0 3-.4 4.2-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2M4 4l16 16"/>',
  trash:'<path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.9 11.6a2 2 0 0 0 2 1.9h5.2a2 2 0 0 0 2-1.9L17.5 7M10 11v5.5M14 11v5.5"/>',
  camera:'<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.8L9.8 4h4.4l1.5 2h1.8A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.3"/>',
  eye:'<path d="M2.8 12S6 5.8 12 5.8 21.2 12 21.2 12 18 18.2 12 18.2 2.8 12 2.8 12z"/><circle cx="12" cy="12" r="3"/>',
  share:'<path d="M12 15V3.8M8 7.5l4-3.7 4 3.7M6 11.5v6.7a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-6.7"/>',
  draft:'<path d="M14.5 5.5l4 4M4 20l1-4.2L15.8 5a1.9 1.9 0 0 1 2.7 0l.5.5a1.9 1.9 0 0 1 0 2.7L8.2 19z"/>',
  bookmark:'<path d="M6.5 4.5h11v15.5L12 16.5 6.5 20z"/>',
  search:'<circle cx="10.8" cy="10.8" r="6.3"/><path d="m15.5 15.5 4.5 4.5"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4"/>'
};
ICL.image = ICL.publish; ICL.grid = ICL.apps; ICL.palette = ICL.col; ICL.bg = ICL.publish;
const svgL = (k, cls)=>'<svg class="ln '+(cls||"")+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICL[k]||"")+'</svg>';
/* أيقونات ممتلئة بأسلوب أيقونات أبل/تبيان: كتلة واحدة، زوايا مستديرة، فراغات داخلية بقاعدة evenodd */
const ICF = {
  quran:'<path fill-rule="evenodd" d="M6.2 2.6h11.3c.9 0 1.6.7 1.6 1.6v13.1c0 .5-.4.9-.9.9H7.1a1.35 1.35 0 0 0 0 2.7h11.4c.4 0 .7.3.7.7s-.3.8-.7.8H7.1A2.9 2.9 0 0 1 4.2 19V4.6c0-1.1.9-2 2-2zM12 6.1 14.6 8.7 12 11.3 9.4 8.7z"/>',
  ayat:'<path d="M2.6 5.6c0-.7.5-1.3 1.2-1.4 2.7-.5 5.4 0 7.5 1.4.3.2.5.6.5 1v12.6c0 .6-.7 1-1.2.7-2-1.2-4.4-1.6-6.8-1.2-.6.1-1.2-.4-1.2-1z"/><path d="M21.4 5.6c0-.7-.5-1.3-1.2-1.4-2.7-.5-5.4 0-7.5 1.4-.3.2-.5.6-.5 1v12.6c0 .6.7 1 1.2.7 2-1.2 4.4-1.6 6.8-1.2.6.1 1.2-.4 1.2-1z"/>',
  publish:'<path fill-rule="evenodd" d="M6.3 3.3h11.4a3 3 0 0 1 3 3v11.4a3 3 0 0 1-3 3H6.3a3 3 0 0 1-3-3V6.3a3 3 0 0 1 3-3zM5.6 17.4l3.6-4.3a1 1 0 0 1 1.5 0l2.3 2.7 1.5-1.8a1 1 0 0 1 1.5 0l2.5 3.4zM16 10.4a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z"/>',
  reels:'<path fill-rule="evenodd" d="M8.2 2.4h7.6a3.2 3.2 0 0 1 3.2 3.2v12.8a3.2 3.2 0 0 1-3.2 3.2H8.2A3.2 3.2 0 0 1 5 18.4V5.6a3.2 3.2 0 0 1 3.2-3.2zM10.3 8.9v6.2c0 .6.6.9 1.1.6l4.6-3.1c.4-.3.4-.9 0-1.2l-4.6-3.1c-.5-.3-1.1 0-1.1.6z"/>',
  settings:'<path fill-rule="evenodd" d="M19.5 12c0-.23-.01-.45-.03-.68l1.86-1.41c.4-.3.51-.86.26-1.3l-1.87-3.23c-.25-.44-.79-.62-1.25-.42l-2.15.91c-.37-.26-.76-.49-1.17-.68l-.29-2.31c-.06-.5-.49-.88-.99-.88h-3.73c-.51 0-.94.38-1 .88l-.29 2.31c-.41.19-.8.42-1.17.68l-2.15-.91c-.46-.2-1-.02-1.25.42L2.41 8.62c-.25.44-.14.99.26 1.3l1.86 1.41c-.02.22-.03.44-.03.67s.01.45.03.68l-1.86 1.41c-.4.3-.51.86-.26 1.3l1.87 3.23c.25.44.79.62 1.25.42l2.15-.91c.37.26.76.49 1.17.68l.29 2.31c.06.5.49.88.99.88h3.73c.5 0 .93-.38.99-.88l.29-2.31c.41-.19.8-.42 1.17-.68l2.15.91c.46.2 1 .02 1.25-.42l1.87-3.23c.25-.44.14-.99-.26-1.3l-1.86-1.41c.03-.23.04-.45.04-.68zM12.04 15.5c-1.93 0-3.5-1.57-3.5-3.5s1.57-3.5 3.5-3.5 3.5 1.57 3.5 3.5-1.57 3.5-3.5 3.5z"/>',
  rec:'<path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.91-3c-.49 0-.9.36-.98.85C16.52 14.2 14.47 16 12 16s-4.52-1.8-4.93-4.15c-.08-.49-.49-.85-.98-.85-.61 0-1.09.54-1 1.14.49 3 2.89 5.35 5.91 5.78V20c0 .55.45 1 1 1s1-.45 1-1v-2.08c3.02-.43 5.42-2.78 5.91-5.78.1-.6-.39-1.14-1-1.14z"/>',
  tpl:'<rect x="3" y="3" width="8" height="10" rx="2.4"/><rect x="13" y="3" width="8" height="6" rx="2.4"/><rect x="3" y="15" width="8" height="6" rx="2.4"/><rect x="13" y="11" width="8" height="10" rx="2.4"/>',
  cut:'<rect x="2.5" y="6" width="8" height="12" rx="2.6"/><rect x="13.5" y="6" width="8" height="12" rx="2.6"/><rect x="11.2" y="2.5" width="1.6" height="19" rx=".8"/>',
  txt:'<rect x="3" y="4.5" width="18" height="2.6" rx="1.3"/><rect x="3" y="10.7" width="18" height="2.6" rx="1.3"/><rect x="8" y="16.9" width="13" height="2.6" rx="1.3"/>',
  font:'<rect x="2.5" y="4" width="11.5" height="3" rx="1.5"/><rect x="6.75" y="4" width="3" height="16" rx="1.5"/><rect x="13" y="10" width="8.5" height="2.6" rx="1.3"/><rect x="15.95" y="10" width="2.6" height="10" rx="1.3"/>',
  col:'<path d="M12 2C6.49 2 2 6.49 2 12s4.49 10 10 10c1.38 0 2.5-1.12 2.5-2.5 0-.61-.23-1.2-.64-1.67-.08-.1-.13-.21-.13-.33 0-.28.22-.5.5-.5H16c3.31 0 6-2.69 6-6 0-4.96-4.49-9-10-9zm5.5 11c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm-3-4c-.83 0-1.5-.67-1.5-1.5S13.67 6 14.5 6s1.5.67 1.5 1.5S15.33 9 14.5 9zM5 11.5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5S7.33 13 6.5 13 5 12.33 5 11.5zm6-4c0 .83-.67 1.5-1.5 1.5S8 8.33 8 7.5 8.67 6 9.5 6s1.5.67 1.5 1.5z"/>',
  size:'<path fill-rule="evenodd" d="M5.5 4h13A2.5 2.5 0 0 1 21 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-11A2.5 2.5 0 0 1 5.5 4zM6.6 7.4c-.3 0-.6.3-.6.6v2.6h1.7V9.1h2.2V7.4zM17.4 16.6c.3 0 .6-.3.6-.6v-2.6h-1.7v1.5h-2.2v1.7z"/>',
  src:'<path fill-rule="evenodd" d="M5.5 4.5h13a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-13a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3zM10.2 9.2v5.6c0 .6.6.9 1.1.6l4.3-2.8c.4-.3.4-.9 0-1.2l-4.3-2.8c-.5-.3-1.1 0-1.1.6z"/>'
};
Object.assign(ICF, {
  thSun:'<circle cx="12" cy="12" r="4.6"/><path d="M12 1.8a1 1 0 0 1 1 1v1.6a1 1 0 1 1-2 0V2.8a1 1 0 0 1 1-1zm0 16.8a1 1 0 0 1 1 1v1.6a1 1 0 1 1-2 0v-1.6a1 1 0 0 1 1-1zM22.2 12a1 1 0 0 1-1 1h-1.6a1 1 0 1 1 0-2h1.6a1 1 0 0 1 1 1zM5.4 12a1 1 0 0 1-1 1H2.8a1 1 0 1 1 0-2h1.6a1 1 0 0 1 1 1zm13.8-7.2a1 1 0 0 1 0 1.4l-1.1 1.1a1 1 0 1 1-1.4-1.4l1.1-1.1a1 1 0 0 1 1.4 0zM7.3 16.7a1 1 0 0 1 0 1.4l-1.1 1.1a1 1 0 1 1-1.4-1.4l1.1-1.1a1 1 0 0 1 1.4 0zm11.9 2.5a1 1 0 0 1-1.4 0l-1.1-1.1a1 1 0 1 1 1.4-1.4l1.1 1.1a1 1 0 0 1 0 1.4zM7.3 7.3a1 1 0 0 1-1.4 0L4.8 6.2a1 1 0 1 1 1.4-1.4l1.1 1.1a1 1 0 0 1 0 1.4z"/>',
  thMoon:'<path d="M20.6 14.6A8.6 8.6 0 0 1 9.4 3.4a.6.6 0 0 0-.8-.7A9.4 9.4 0 1 0 21.3 15.4a.6.6 0 0 0-.7-.8z"/>',
  thPaper:'<path fill-rule="evenodd" d="M6.4 2.5h7.8l5.3 5.3v11.6a2.1 2.1 0 0 1-2.1 2.1H6.4a2.1 2.1 0 0 1-2.1-2.1V4.6a2.1 2.1 0 0 1 2.1-2.1zM13.6 3.9v3.4c0 .6.5 1 1 1h3.4zM7.8 12.2h8.4v1.6H7.8zm0 3.5h6.2v1.6H7.8z"/>',
  thAuto:'<path fill-rule="evenodd" d="M8.2 1.8h7.6a2.6 2.6 0 0 1 2.6 2.6v15.2a2.6 2.6 0 0 1-2.6 2.6H8.2a2.6 2.6 0 0 1-2.6-2.6V4.4a2.6 2.6 0 0 1 2.6-2.6zM12 7.4a4.6 4.6 0 0 0 0 9.2z"/><circle cx="12" cy="12" r="4.6" fill="none" stroke="currentColor" stroke-width="1.4"/>'
});
Object.assign(ICF, {
  // أيقونة «القرآن» في الشريط السفلي: أيقونة التطبيق نفسها (الإطار المزخرف وفي وسطه زر التشغيل) بلون واحد مثل أخواتها
  navApp:'<defs><mask id="qcNavM" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24" style="mask-type:alpha"><image href="icons/nav-quran.png" x="-1.8" y="-1.8" width="27.6" height="27.6"/></mask></defs><rect x="0" y="0" width="24" height="24" fill="currentColor" mask="url(#qcNavM)"/>',
  // «للنشر»: صورتان فوق بعض تتبدّلان عند الضغط
  pub2:'<g class="pb"><path fill-rule="evenodd" d="M8.6 2.4h9.8a3 3 0 0 1 3 3v9.8a3 3 0 0 1-1.7 2.7V6.2c0-1.3-1-2.3-2.3-2.3H6a3 3 0 0 1 2.6-1.5z"/></g><g class="pf"><path fill-rule="evenodd" d="M5.4 5.4h10.4a2.8 2.8 0 0 1 2.8 2.8v10.4a2.8 2.8 0 0 1-2.8 2.8H5.4a2.8 2.8 0 0 1-2.8-2.8V8.2a2.8 2.8 0 0 1 2.8-2.8zM4.8 18.2l3.3-3.9a.9.9 0 0 1 1.4 0l2.1 2.4 1.3-1.6a.9.9 0 0 1 1.4 0l2.3 3.1zM13.6 11.4a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2z"/></g>',
  // «الآيات» في شريط الأدوات: المصحف مفتوحاً على كرسيّه مثل «تبيان القرآن»
  ayat:'<path d="M11.25 8.3C9.4 6.3 6.6 5.3 3.7 5.6c-.6.06-1 .55-1 1.15v7.3c0 .62.55 1.08 1.16 1 2.65-.33 5.2.45 7.39 2.15z"/><path d="M12.75 8.3c1.85-2 4.65-3 7.55-2.7.6.06 1 .55 1 1.15v7.3c0 .62-.55 1.08-1.16 1-2.65-.33-5.2.45-7.39 2.15z"/><rect x="4.74" y="18.5" width="14.13" height="2.1" rx="1.05" transform="rotate(26.13 11.8 19.55)"/><rect x="5.14" y="18.5" width="14.13" height="2.1" rx="1.05" transform="rotate(-26.13 12.2 19.55)"/>'
});
const svgF = (k, cls)=>'<svg class="ln f '+(cls||"")+'" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'+(ICF[k]||"")+'</svg>';
/* أيقونات إضافية بالرسم نفسه */
Object.assign(ICL, {
  bell:'<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.8H5l1.5-1.8z"/><path d="M10 20.3a2.2 2.2 0 0 0 4 0"/>',
  image:'<rect x="3.5" y="4.5" width="17" height="15" rx="3.2"/><circle cx="9" cy="10" r="1.7"/><path d="m4.5 17.5 4.8-4.6 3.4 3.1 2.6-2.3 4.2 3.8"/>',
  magic:'<path d="m4.5 19.5 10-10"/><path d="m13 6.5 1.2-1.2 3.5 3.5-1.2 1.2z"/><path d="M18.5 3.5v2.4M17.3 4.7h2.4M6.5 4.5v2M5.5 5.5h2M19.5 14v2M18.5 15h2"/>',
  trophy:'<path d="M7.5 4.5h9v3.8a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 6.2H4.8v1.2a3 3 0 0 0 3 3M16.5 6.2h2.7v1.2a3 3 0 0 1-3 3"/><path d="M12 12.8v3.4"/><path d="M8.5 19.5h7l-.8-3.3H9.3z"/>',
  plus:'<path d="M12 5.5v13M5.5 12h13"/>',
  filter:'<path d="M4.5 6.5h15M7.5 12h9M10.5 17.5h3"/>',
  check:'<path d="m5.5 12.5 4.3 4.2L18.5 8"/>',
  refresh:'<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4h-4"/>',
  reply:'<path d="M10 7 5 11.5 10 16"/><path d="M5.5 11.5H14a5 5 0 0 1 5 5V18"/>',
  copy:'<rect x="8.5" y="8.5" width="11" height="11" rx="2.6"/><path d="M15.5 8.5V6.6a2.1 2.1 0 0 0-2.1-2.1H6.6a2.1 2.1 0 0 0-2.1 2.1v6.8c0 1.2.9 2.1 2.1 2.1h1.9"/>'
});
const svg2 = (k, cls)=> ICL[k] ? svgL(k, cls) : '<svg class="'+(cls||"")+'" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'+(IC2[k]||"")+'</svg>';
/* أيقونة صغيرة بتدرّج لوني هادئ (مثل إعدادات الآيفون و«تبيان القرآن») */
const GRAD2 = {gold:["#d8bd82","#b08d4f"], green:["#8fcaa4","#5a9e76"], blue:["#94b6e6","#5f86c4"], red:["#ec9a90","#cf6a5f"], purple:["#b8a8de","#8975bd"], teal:["#8fcfcb","#559f9a"], gray:["#c4c4c9","#929298"], brown:["#d3ac8c","#9d6c50"], orange:["#efbd86","#d48d4e"], navy:["#a3b1d6","#6676a6"]};
const tile2 = (k, c)=>{ const g = GRAD2[c] || GRAD2.gold; return '<span class="ico2" style="background:linear-gradient(145deg,'+g[0]+','+g[1]+')">'+svg2(k)+'</span>'; };

/* ================== [٥] شريط التنقل السفلي بأيقونات «تبيان القرآن»، وأيقونات أدوات المحرر بتدرّج هادئ ================== */
qcTry("nav2", ()=>{
  const map = {"p-ayat":"navApp", "p-publish":"pub2", "p-reels":"reels", "p-settings":"settings"};
  document.querySelectorAll("#tabs button[data-p]").forEach(b=>{ const k = map[b.dataset.p]; const sv = b.querySelector("svg"); if (k && sv){ const n = document.createElement("span"); n.innerHTML = svgF(k, "nv"); const ns = n.firstChild;
    // كل الرسم داخل مجموعة واحدة تتحرك عند الضغط (والأيقونة نفسها تكبر بالقطرة، فلا تتعارض الحركتان)
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.setAttribute("class", "ga"); while (ns.firstChild) g.appendChild(ns.firstChild); ns.appendChild(g); ns.dataset.k = k; sv.replaceWith(ns); } });
  // حركة كل أيقونة عند الضغط: المصحف يُقلَّب كالورق، والصورتان تتبدّلان، والمقطع يصعد ويأتي غيره، والترس يدور
  const navEl = document.getElementById("tabs");
  if (navEl) navEl.addEventListener("click", e=>{ const b = e.target.closest && e.target.closest("button[data-p]"); if (!b) return; const sv = b.querySelector("svg.nv"); if (!sv) return;
    sv.classList.remove("nAnim"); void sv.getBoundingClientRect(); sv.classList.add("nAnim"); clearTimeout(sv._t); sv._t = setTimeout(()=>sv.classList.remove("nAnim"), 700); }, true);
});
/* أزرار العمل تحت الخط الزمني: رموز مرسومة بدل الوجوه التعبيرية */
qcTry("acts2", ()=>{
  const R = [[/^💡\s*/, '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z"/></svg>'],
    [/^📖\s*/, svg2("quran")], [/^✂\s*/, '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9.64 7.64c.23-.5.36-1.05.36-1.64 0-2.21-1.79-4-4-4S2 3.79 2 6s1.79 4 4 4c.59 0 1.14-.13 1.64-.36L10 12l-2.36 2.36C7.14 14.13 6.59 14 6 14c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4c0-.59-.13-1.14-.36-1.64L12 14l7 7h3v-1L9.64 7.64zM6 8c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm0 12c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm6-7.5c-.28 0-.5-.22-.5-.5s.22-.5.5-.5.5.22.5.5-.22.5-.5.5zM19 3l-6 6 2 2 7-7V3h-3z"/></svg>'],
    [/^⚙\s*/, svg2("tune")], [/^▶\s*/, '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v13.72a1 1 0 0 0 1.53.85l10.8-6.86a1 1 0 0 0 0-1.7L9.53 4.29A1 1 0 0 0 8 5.14z"/></svg>'],
    [/^↺\s*/, '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"/></svg>']];
  const fix = ()=>{ cxActs.querySelectorAll("button:not([data-q2])").forEach(b=>{ b.dataset.q2 = "1"; for (const [re, ic] of R){ if (re.test(b.textContent)){ b.innerHTML = '<span class="bi">'+ic+'</span>' + esc2(b.textContent.replace(re, "")); break; } } }); };
  new MutationObserver(fix).observe(cxActs, {childList:true}); fix();
});

/* ================== صفحة فرعية تنزلق مثل الآيفون (للإعدادات وغيرها) ================== */
const PAGE2 = (function(){
  const stack = [];
  function open(title, fill, opts){
    opts = opts || {};
    const pg = document.createElement("div"); pg.className = "q2Page";
    pg.innerHTML = '<div class="q2PTop"><button type="button" class="q2Back" aria-label="رجوع"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg></button><b></b><span class="q2PAct"></span></div><div class="q2PBody"></div>';
    pg.querySelector(".q2PTop b").textContent = title;
    document.body.appendChild(pg);
    const body = pg.querySelector(".q2PBody"), marks = [];
    const move = el=>{ if (!el || !el.parentNode) return; const m = document.createComment("q2"); m.q2h = el.classList.contains("q2Hidden"); el.classList.remove("q2Hidden"); el.parentNode.insertBefore(m, el); marks.push([m, el]); body.appendChild(el); if (el.tagName==="DETAILS") el.open = true; };
    const rec = {pg, body, move, act:pg.querySelector(".q2PAct"), close, marks, onClose:opts.onClose};
    try{ fill && fill(rec); }catch(e){ console.warn(e); }
    requestAnimationFrame(()=>pg.classList.add("show")); document.body.classList.add("pgOpen");
    pg.querySelector(".q2Back").onclick = close;
    // سحب من الحافة للرجوع
    let x0 = null; pg.addEventListener("touchstart", e=>{ const t = e.touches[0]; x0 = (t.clientX < 28 || t.clientX > innerWidth - 28) ? t.clientX : null; }, {passive:true});
    pg.addEventListener("touchmove", e=>{ if (x0!=null && Math.abs(e.touches[0].clientX - x0) > 80){ x0 = null; close(); } }, {passive:true});
    stack.push(rec);
    function close(){
      const i = stack.indexOf(rec); if (i < 0) return; stack.splice(i, 1); if (!stack.length) document.body.classList.remove("pgOpen");
      pg.classList.remove("show");
      setTimeout(()=>{ marks.forEach(([m, el])=>{ if (m.parentNode){ m.parentNode.insertBefore(el, m); if (m.q2h) el.classList.add("q2Hidden"); m.remove(); } }); pg.remove(); try{ rec.onClose && rec.onClose(); }catch(e){} }, 340);
    }
    return rec;
  }
  function closeAll(){ for (const r of stack.slice().reverse()) r.close(); }
  window.qcClosePages = closeAll;
  return {open, closeAll, top:()=>stack[stack.length-1]};
})();

/* ================== [٢] الإعدادات: منظمة مثل «تبيان القرآن»، أزرار أقل، وما تشابه داخل زر واحد ================== */
qcTry("settings2", ()=>{
  const P = q2("p-settings"); if (!P) return;
  const me = P.querySelector(".meRow"), find0 = q2("setFind");
  // البحث القديم يُستبدل ببحث في الصفوف الجديدة
  let find = find0; if (find0){ find = find0.cloneNode(true); find0.replaceWith(find); }
  const box = document.createElement("div"); box.id = "set2";
  me.after(box);
  // كل ما كان ممدوداً في الصفحة يُخبّأ، ويظهر داخل زرّه حين يُفتح
  const hide = [...P.children].filter(el=>el!==box && !el.matches(".bigTitle,.setSearch,#setNone,.meRow,#setJoin,footer"));
  { const sj = q2("setJoin"); if (sj) me.after(sj); } // بطاقة «ادخل بحسابك» في مقدمة الإعدادات لمن لم يدخل
  hide.forEach(el=>el.classList.add("q2Hidden"));
  const appGrp = q2("apkRow") ? q2("apkRow").parentNode : null;
  const offEls = ()=>{ const t = [...P.querySelectorAll(".setTitle")].find(x=>/التنزيل بلا إنترنت/.test(x.__ar||x.textContent)); const out = []; if (!t) return out; let n = t.nextElementSibling; while (n && !n.classList.contains("setTitle")){ out.push(n); n = n.nextElementSibling; } return out; };
  const grpOf = title => [...P.querySelectorAll("#setGroups > details")].find(d=>d.querySelector("summary").textContent.trim()===title);
  const G = [
    {t:"الحساب", rows:[
      {k:"person", c:"brown", t:"صفحتي الشخصية", kw:"حساب ملف اسم رقم مقاطعي", fn:()=>openProfile("mine")},
      {k:"heart", c:"red", t:"ما أعجبني", v:()=>String(Object.values(LIKES).filter(Boolean).length), kw:"اعجاب قلب", fn:()=>openProfile("likes")},
      {k:"bell", c:"red", t:"الإشعارات", kw:"اشعار تنبيه متابعة اعجاب", fn:()=>NTF.open()}
    ]},
    {t:"المظهر", seg:true, rows:[]},
    {t:"التصميم", rows:[
      {k:"palette", c:"purple", t:"التصميم والألوان", s:"المقاس، الألوان، الخطوط", kw:"مقاس الوان خط خطوط حجم احجام مكان النص قالب", fn:()=>PAGE2.open("التصميم والألوان", r=>{ const d = grpOf("التصميم والألوان"); if (d){ const body = d.querySelector(".grpBody"); [...body.children].filter(c=>!/أيقونة التطبيق/.test((c.querySelector("h3")||{}).textContent||"")).forEach(r.move); } })},
      {k:"apps", c:"navy", t:"أيقونة التطبيق", kw:"ايقونة شعار", fn:()=>PAGE2.open("أيقونة التطبيق", r=>{ const c = findCard("أيقونة التطبيق"); r.move(c); })},
      {k:"tune", c:"teal", t:"ترتيب أزرار الأدوات", kw:"ترتيب ادوات شريط", fn:()=>STRIP2.open()}
    ]},
    {t:"المقطع", clip:true, rows:[]},
    {t:"القرّاء والتنزيل", rows:[
      {k:"download", c:"blue", t:"التنزيلات", s:"القرّاء والسور على جهازك", kw:"تنزيل تحميل انترنت حفظ سورة قارئ قراء اصوات مساحة حذف", fn:()=>window.QCDL ? QCDL.open() : PAGE2.open("التنزيل بلا إنترنت", r=>offEls().forEach(r.move))},
      {k:"star", c:"gold", t:"المفضلة", kw:"مفضلة حفظ", fn:()=>PAGE2.open("المفضلة", r=>{ const d = grpOf("المفضلة"); if (d) [...d.querySelector(".grpBody").children].forEach(r.move); })}
    ]},
    {t:"التواصل والتطبيق", rows:[
      {k:"globe", c:"teal", t:"اللغة", v:()=> window.I18N ? I18N.meta()[1] : "العربية", kw:"لغة language انجليزي ترجمة", fn:()=> window.LANG_SHEET && LANG_SHEET()},
      {k:"mail", c:"green", t:"راسل المطوّر", s:"اقتراح أو مشكلة، ويصلك الردّ هنا", kw:"تواصل رسالة مطور دعم", fn:()=>QC2.contact && QC2.contact()},
      {k:"info", c:"gray", t:"عن التطبيق", kw:"اصدار مقدمة اندرويد تحميل تيليجرام تثبيت", fn:()=> window.ABOUT3 ? ABOUT3.open() : PAGE2.open("عن التطبيق", r=>{ if (appGrp) r.move(appGrp); const f = P.querySelector("footer"); if (f){ const c = f.cloneNode(true); c.style.marginTop = "18px"; r.body.appendChild(c); } })},
      {k:"shield", c:"green", t:"الخصوصية والشروط", kw:"خصوصية شروط سياسة", fn:()=>window.open("privacy.html", "_blank")}
    ]},
    {t:"تطبيقاتنا", apps:true, rows:[]},
    {t:"الإدارة", id:"set2Admin", rows:[
      {k:"code", c:"orange", t:"خانة المطوّر", s:"الرسائل، البلاغات، المشرفون، الإحصائيات", kw:"مطور ادارة مشرف بلاغ", fn:()=>{ const d = q2("devRow"); if (d && d.style.display!=="none") d.click(); else if (QC2.devHub) QC2.devHub(); }}
    ]}
  ];
  function paint(){
    box.innerHTML = "";
    for (const g of G){
      const sec = document.createElement("div"); sec.className = "set2Sec"; if (g.id) sec.id = g.id;
      sec.innerHTML = '<div class="setTitle">'+esc2(g.t)+'</div><div class="setGroup set2Grp"></div>';
      const grp = sec.querySelector(".set2Grp");
      if (g.seg || g.clip || g.apps){ box.appendChild(sec); try{ window.SET3 && SET3.special(g, sec, grp, paint); }catch(e){} continue; }
      for (const r of g.rows){
        const b = document.createElement("button"); b.type = "button"; b.className = "setRow set2Row"; b.dataset.kw = r.t+" "+(r.kw||"");
        const sub = typeof r.s==="function" ? r.s() : r.s;
        const val = r.v ? r.v() : "";
        b.innerHTML = tile2(r.k, r.c)+'<span class="tx"><b>'+esc2(r.t)+'</b>'+(sub ? '<small>'+esc2(sub)+'</small>' : '')+'</span>'+(val ? '<span class="val">'+esc2(val)+'</span>' : '')+'<span class="chev">‹</span>';
        b.onclick = ()=>{ vib2(4); r.fn(); };
        grp.appendChild(b);
      }
      box.appendChild(sec);
    }
    syncAdmin();
  }
  function syncAdmin(){ const a = q2("set2Admin"), d = q2("devRow"); const on = !!(d && d.style.display!=="none") || !!(QC2.isStaff && QC2.isStaff()); if (a) a.style.display = on ? "" : "none"; }
  setInterval(syncAdmin, 1500);
  QC2.paintSettings = paint;
  paint();
  // البحث في الإعدادات
  if (find){
    const nz = t => String(t||"").replace(/[ً-ْٰـ]/g,"").replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").toLowerCase();
    find.addEventListener("input", ()=>{
      const qv = nz(find.value.trim()); let any = false;
      box.querySelectorAll(".set2Sec").forEach(sec=>{ let vis = 0; sec.querySelectorAll(".set2Row").forEach(r=>{ const ok = !qv || nz(r.dataset.kw + " " + r.textContent).includes(qv); r.classList.toggle("qHide", !ok); if (ok) vis++; }); sec.classList.toggle("qHide", !vis); if (vis) any = true; });
      if (me) me.classList.toggle("qHide", !!qv && !nz(me.textContent).includes(qv));
      q2("setNone").style.display = any || !qv ? "none" : "";
    });
  }
  // صفحة «الإعدادات» من زر الحساب في الصفحة الشخصية
  window.addEventListener("qcfb", ()=>setTimeout(paint, 300));
});

/* ================== [٣] صفحة المقاطع مثل تيك توك ويوتيوب: ملء الشاشة، ثابتة، سريعة، قلب وعدده، ضغط مطوّل، صفحة الناشر ================== */
const FB2 = ()=> window.QCFB || null;
/* ===== تشغيل المقاطع مثل تيك توك: مقطع واحد يعمل، والصوت يبقى مفعّلاً بعد أول لمسة ===== */
const REELPLAY = (function(){
  let active = null, on = !!(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.qc) || !!window.QCBridge; // التطبيق يسمح بالصوت من البداية
  try{ if (sessionStorage.getItem("qc_rsnd")==="1") on = true; }catch(e){}
  const feedVids = ()=>document.querySelectorAll("#feed video");
  function soundOn(){ on = true; try{ sessionStorage.setItem("qc_rsnd", "1"); }catch(e){} }
  function pauseOthers(a){ feedVids().forEach(x=>{ if (x.closest(".reel2")!==a && !x.paused) x.pause(); }); }
  function activate(a, v){
    active = a; pauseOthers(a); mode(a);
    if (typeof playing!=="undefined" && playing) try{ stopPreview(); }catch(e){} // لا يجتمع صوتان
    if (window.qcStopSample) window.qcStopSample();
    v.muted = !on; a.classList.toggle("muted", !on);
    const p = v.play();
    if (p && p.catch) p.then(()=>{ if (active!==a || !a.isConnected) v.pause(); }).catch(()=>{ if (active!==a) return; v.muted = true; a.classList.add("muted"); v.play().catch(()=>{}); });
  }
  function guard(a, v){ if (active!==a || !a.isConnected) try{ v.pause(); }catch(e){} }
  function left(a){ if (active===a) active = null; }
  // مقطع عرضي أو مربع: يظهر في إطار مستدير على لون التطبيق (مثل يوتيوب)؛ الطولي يملأ الشاشة بالأسود
  function mode(a){ document.body.classList.toggle("reelLand", !!(a && a.classList.contains("land"))); }
  function pauseAll(){ active = null; feedVids().forEach(x=>{ if (!x.paused) x.pause(); }); }
  // أول لمسة في صفحة المقاطع تفتح الصوت (المتصفح يمنعه قبلها)
  document.addEventListener("pointerdown", e=>{ if (!on && e.target.closest && e.target.closest("#p-reels") && !e.target.closest(".rTap")){ /* لمسة المقطع نفسه تعالجها tap */ soundOn(); const v = active && active.querySelector("video"); if (v){ v.muted = false; active.classList.remove("muted"); } } }, true);
  return {activate, guard, left, pauseAll, soundOn, mode, get active(){ return active; }};
})();
/* ================== [v5.13] صورة الشخص في كل موضع يظهر فيه ==================
   تُقرأ وثيقة الشخص مرة واحدة ثم تُحفظ صورته مصغّرة (96) مع اسمه في الهاتف ثلاثة أيام،
   فالمقاطع والمنتدى والرسائل والإحصائيات كلها تأخذ من الحفظ نفسه بلا قراءة جديدة. */
const AVA = (function(){
  const K = "qc_ava", TTL = 3*86400000, TTL0 = 86400000, MAX = 60, wait = new Map();
  let store = null;
  const load = ()=>{ if (!store){ try{ store = JSON.parse(localStorage.getItem(K) || "{}") || {}; }catch(e){ store = {}; } } return store; };
  const old = s => Object.keys(s).sort((a, b)=>(s[a].at||0) - (s[b].at||0));
  function save(){ const s = load(); let ks = old(s); if (ks.length > MAX) ks.slice(0, ks.length - MAX).forEach(k=>delete s[k]);
    for (let i = 0; i < 4; i++){ try{ localStorage.setItem(K, JSON.stringify(s)); return; }catch(e){ ks = old(s); ks.slice(0, Math.max(1, Math.ceil(ks.length/2))).forEach(k=>delete s[k]); } } }
  const thumb = src => new Promise(res=>{ if (!src || !/^data:image\//.test(src)) return res("");
    const im = new Image(); im.onload = ()=>{ try{ const c = document.createElement("canvas"), S = 96; c.width = c.height = S; const g = c.getContext("2d"), m = Math.min(im.width, im.height); g.drawImage(im, (im.width - m)/2, (im.height - m)/2, m, m, 0, 0, S, S); res(c.toDataURL("image/jpeg", .74)); }catch(e){ res(""); } }; im.onerror = ()=>res(""); im.src = src; });
  const whenFB = ()=> new Promise(res=>{ const f = FB2(); if (f && f.userDoc) return res(f); let n = 0; const t = setInterval(()=>{ const x = FB2(); if ((x && x.userDoc) || ++n > 60){ clearInterval(t); res(x && x.userDoc ? x : null); } }, 500); });
  const me = ()=>{ const f = FB2(); return (f && f.user && f.user.uid) || ""; };
  const good = n => (typeof nmGood==="function" ? nmGood(n) : !!n) ? String(n) : "";
  async function put(uid, d){ if (!uid) return {p:"", n:""}; const e = {p:await thumb(d && d.photo), n:good(d && d.name), at:Date.now()}; load()[uid] = e; save(); return e; }
  function peek(uid){ if (!uid) return null; if (uid===me() && typeof PROF!=="undefined") return {p:PROF.photo || "", n:good(PROF.name), at:Date.now()}; return load()[uid] || null; }
  function get(uid){
    if (!uid) return Promise.resolve({p:"", n:""});
    const s = peek(uid), fresh = s && Date.now() - (s.at||0) < (s.p ? TTL : TTL0);
    if (fresh) return Promise.resolve(s);
    if (!wait.has(uid)) wait.set(uid, whenFB().then(f=> f ? f.userDoc(uid) : Promise.reject(0)).then(d=>put(uid, d)).catch(()=> s || {p:"", n:""}).finally(()=>wait.delete(uid)));
    return s ? Promise.resolve(s) : wait.get(uid);   // القديم يظهر فوراً ويتجدد في الخلف
  }
  const letter = n => { const m = String(n||"").match(/\p{L}/u); return m ? m[0] : "ح"; };
  function fill(el, uid, name){ if (!el) return; el.classList.add("ava"); if (!el.querySelector(".avaL") && !el.firstElementChild && !el.textContent.trim()) el.innerHTML = '<span class="avaL">'+esc2(letter(name))+'</span>';
    get(uid).then(e=>{ if (!e || !e.p || !el.isConnected && !el.parentNode) return; let im = el.querySelector("img.avaI"); if (!im){ im = document.createElement("img"); im.className = "avaI"; im.alt = ""; im.decoding = "async"; el.insertBefore(im, el.firstChild); } if (im.getAttribute("src")!==e.p) im.src = e.p; }); }
  const html = (uid, name, cls)=> '<span class="ava '+(cls||"")+'" data-ava="'+esc2(uid||"")+'"><span class="avaL">'+esc2(letter(name))+'</span></span>';
  function scan(root){ (root || document).querySelectorAll("[data-ava]").forEach(el=>{ const u = el.dataset.ava; el.removeAttribute("data-ava"); if (u) fill(el, u); }); }
  function forget(uid){ if (uid){ delete load()[uid]; save(); } }
  // وثيقة شخص قُرئت لسبب آخر (الإحصائيات، صفحة الناشر): تُحفظ منها الصورة والاسم بلا قراءة ثانية
  function know(uid, d){ if (!uid || !d || uid===me()) return; const s = load()[uid]; if (s && Date.now() - (s.at||0) < TTL0) return; if (!wait.has(uid)) wait.set(uid, put(uid, d).catch(()=>({p:"", n:""})).finally(()=>wait.delete(uid))); }
  // كل عنصر عليه data-ava يُملأ بصورة صاحبه أينما رُسم
  try{ let st = 0; new MutationObserver(()=>{ if (st) return; st = setTimeout(()=>{ st = 0; try{ scan(document); }catch(e){} }, 140); }).observe(document.documentElement, {childList:true, subtree:true}); }catch(e){}
  return {get, put, peek, fill, html, scan, letter, forget, know};
})();
window.AVA = AVA;

const REEL2 = (function(){
  const K_CACHE = "qc2_feedcache";
  const liked = new Set(LS2.get("qc2_liked", []));
  const saveLiked = ()=> LS2.set("qc2_liked", [...liked].slice(-800));
  const HEART = '<svg viewBox="0 0 24 24" fill="currentColor">'+IC2.heart+'</svg>';
  // «لايك» بإبهام مرفوع مثل «منتقيات الشعر»: مفرّغ قبل الإعجاب، وممتلئ بلون التطبيق بعده
  const THUMB_P = 'M2.4 20.4h2.2c.6 0 1-.4 1-1v-9c0-.6-.4-1-1-1H2.4zM21.8 13.2c.1-.3.2-.6.2-.9V11c0-1.1-.9-2-2-2h-5.5l.9-4.6c.1-.5-.1-1-.4-1.4l-.9-.9a.7.7 0 0 0-1 0L7.6 7.9c-.4.4-.6.9-.6 1.4v8.3c0 1.5 1.2 2.8 2.7 2.8h7.9c.8 0 1.5-.4 1.8-1.1z';
  const THUMB = '<span class="rTh"><svg class="o" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="'+THUMB_P+'"/></svg><svg class="f" viewBox="0 0 24 24" fill="currentColor"><path d="'+THUMB_P+'"/></svg></span>';
  const MUTE_I = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3.5 9.3v5.4c0 .6.4 1 1 1h3.2l4.1 3.7c.6.6 1.7.1 1.7-.8V5.4c0-.9-1.1-1.4-1.7-.8L7.7 8.3H4.5c-.6 0-1 .4-1 1z"/><path d="m16.6 9.4 4.6 4.6m0-4.6-4.6 4.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  const SHARE = svgL("share");
  const SAVE = svgL("bookmark");
  const MORE = '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/></svg>';
  const saved = new Set(LS2.get("qc2_saved", []));
  const fmtN = n => n >= 1000 ? toAr((n/1000).toFixed(n >= 10000 ? 0 : 1)) + "ألف" : toAr(n||0);
  function ini(n){ const m = String(n||"").match(/\p{L}/u); return m ? m[0] : "ح"; }
  const realName = n => (n && /\p{L}/u.test(String(n))) ? String(n) : ""; // «—» ليس اسماً
  // اسم الناشر إن لم يُحفظ مع المقطع: يُؤخذ من حسابه مرة واحدة
  const AUTH = new Map(), PHO = new Map();
  function authorOf(u){ if (!AUTH.has(u)) AUTH.set(u, AVA.get(u).then(e=>(e && e.n) || "").catch(()=>"")); return AUTH.get(u); }
  /* بطاقة مقطع جديدة: الفيديو يملأ الشاشة، والأزرار عمود على الجانب، والناشر والوصف أسفل */
  function build(v){
    /* عنوان المقطع من المقطع نفسه لا من خدمة الحساب: البطاقات المرسومة من القائمة المحفوظة تُبنى عند فتح التطبيق قبل أن تجهز
       الخدمة، فكانت تُبنى بلا عنوان — صورة مغبّشة ومؤشر يدور بلا نهاية — ثم تُترك كما هي حين تصل القائمة نفسها من الإنترنت */
    const F = FB2(), url = v.url || (F ? F.videoUrl(v) : ""), vid = v.id;
    const a = document.createElement("article"); a.className = "reel reel2"; a.dataset.f = feedKind(v); a.dataset.vid = vid;
    const where = (v.surah && vFrom(v)) ? "سورة "+SURAH_NAMES[v.surah-1]+" · "+(v.to>v.from ? "الآيات "+toAr(v.from)+"–"+toAr(v.to) : "الآية "+toAr(v.from)) : (v.cap||"");
    a.innerHTML = '<video muted loop playsinline preload="none"></video><div class="rTap"></div><div class="rHeart"><span class="rHG">'+THUMB+'</span></div><div class="rMuteH">'+MUTE_I+'<span>المس لتسمع الصوت</span></div><div class="rPause"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v13.72a1 1 0 0 0 1.53.85l10.8-6.86a1 1 0 0 0 0-1.7L9.53 4.29A1 1 0 0 0 8 5.14z"/></svg></div>'
      + '<div class="rSide"><button type="button" class="rAv" aria-label="صفحة الناشر"><span>'+esc2(ini(v.author))+'</span></button>'
      + '<button type="button" class="rBtn rLike" aria-label="أعجبني">'+THUMB+'<small>'+((v.likes||0) > 0 ? fmtN(v.likes) : "أعجبني")+'</small></button>'
      + '<button type="button" class="rBtn rSave" aria-label="حفظ">'+SAVE+'<small>حفظ</small></button>'
      + '<button type="button" class="rBtn rUse" aria-label="اصنع مقطعك من هذا المقطع">'+svgL("tpl")+'<small>اصنع مقطعك</small></button>'
      + '<button type="button" class="rBtn rShare" aria-label="مشاركة">'+SHARE+'<small>مشاركة</small></button>'
      + '<button type="button" class="rBtn rMore" aria-label="المزيد">'+MORE+'</button></div>'
      + '<div class="rInfo"><button type="button" class="rWho"><b></b><span class="rNum"></span></button><div class="rCap"></div><div class="rRec"></div></div><div class="rBar"><i></i></div>';
    const vEl = a.querySelector("video"); vEl.dataset.src = url; if (v.th) vEl.poster = v.th; // صورة تظهر فوراً قبل تحميل المقطع
    if (!realName(v.author)) v.author = "";
    a.querySelector(".rWho b").textContent = v.author || "…";
    if (!v.author && v.uid) authorOf(v.uid).then(n=>{ if (!n) return; v.author = n; a.querySelector(".rWho b").textContent = n; const sp = a.querySelector(".rAv span"); if (sp) sp.textContent = ini(n); });
    // صورة الناشر المقبولة واسمه الحالي: من حفظ الهاتف، وتُقرأ وثيقته مرة كل ثلاثة أيام على الأكثر (وتنتظر Firebase إن لم يجهز بعد)
    if (v.uid){ const av = a.querySelector(".rAv"); AVA.fill(av, v.uid, v.author);
      AVA.get(v.uid).then(e=>{ if (!e || !e.n || e.n===v.author) return; v.author = e.n; const b = a.querySelector(".rWho b"); if (b) b.textContent = e.n; const sp = a.querySelector(".rAv > span:not(.rPlus)"); if (sp && !sp.querySelector("svg")) sp.textContent = ini(e.n); }); }
    a.querySelector(".rNum").textContent = "#"+toAr(v.num||0);
    a.querySelector(".rCap").textContent = where;
    { const rr = a.querySelector(".rRec"); if (v.reciter){ rr.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true" style="vertical-align:-2px;margin-inline-end:5px"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5.3-3a.7.7 0 0 0-.7.6A4.7 4.7 0 0 1 12 15.7a4.7 4.7 0 0 1-4.6-4.1.7.7 0 0 0-1.4.2A6.1 6.1 0 0 0 11.3 17v2.3a.7.7 0 0 0 1.4 0V17a6.1 6.1 0 0 0 5.3-5.2.7.7 0 0 0-.7-.8z"/></svg>'; rr.appendChild(document.createTextNode(String(v.reciter).split(" — ")[0])); } else rr.textContent = ""; }
    const likeB = a.querySelector(".rLike"), cnt = likeB.querySelector("small");
    let count = v.likes||0;
    const paintLike = ()=>{ likeB.classList.toggle("on", liked.has(vid)); cnt.textContent = count > 0 ? fmtN(count) : "أعجبني"; };
    paintLike();
    async function toggleLike(force){
      const F = FB2(); const on = force!=null ? force : !liked.has(vid);
      if (on===liked.has(vid)) return;
      if (!F || !F.user){ WELC.open("سجّل الدخول ليُحسب إعجابك. بضغطة واحدة بحساب Apple أو جوجل، وتبقى في مكانك."); return; }
      if (on) liked.add(vid); else liked.delete(vid); count += on ? 1 : -1; saveLiked(); paintLike(); vib2(on ? [5, 30, 8] : 5);
      likeB.classList.remove("pop", "unpop"); void likeB.offsetWidth; likeB.classList.add(on ? "pop" : "unpop");
      LIKES["p"+v.num] = on; try{ localStorage.setItem("qc_likes", JSON.stringify(LIKES)); }catch(e){}
      try{ await F.like(vid, on); }catch(e){ if (on) liked.delete(vid); else liked.add(vid); count += on ? -1 : 1; saveLiked(); paintLike(); tipToast("تعذّر حفظ الإعجاب، تحقق من الإنترنت"); }
    }
    likeB.onclick = ()=>toggleLike();
    const sv = a.querySelector(".rSave"); const paintSave = ()=> sv.classList.toggle("on", saved.has(vid)); paintSave();
    const ub = a.querySelector(".rUse"); if (ub) ub.onclick = e=>{ e.stopPropagation(); try{ hap("tap"); }catch(x){} try{ (typeof MAKE!=="undefined" ? MAKE : USECLIP).open(v); }catch(x){} };
    sv.onclick = ()=>{ if (saved.has(vid)) saved.delete(vid); else saved.add(vid); LS2.set("qc2_saved", [...saved]); paintSave(); vib2(5); tipToast(saved.has(vid) ? "حُفظ في «المحفوظة» بصفحتك ✓" : "أُزيل من المحفوظة"); };
    a.querySelector(".rShare").onclick = ()=>share(v, url, where);
    a.querySelector(".rMore").onclick = ()=>menu(v, a, url, where);
    a.querySelector(".rAv").onclick = a.querySelector(".rWho").onclick = ()=>PUB.open(v.uid, v.author);
    // ضغطة: إيقاف/تشغيل، ضغطتان: إعجاب بقلب كبير، ضغط مطوّل: قائمة الإبلاغ وغيره
    const tap = a.querySelector(".rTap"); let lt = 0, lpT = 0, lp = false, sx = 0, sy = 0;
    tap.addEventListener("pointerdown", e=>{ lp = false; sx = e.clientX; sy = e.clientY; clearTimeout(lpT); lpT = setTimeout(()=>{ lp = true; if (typeof REELCTX!=="undefined") REELCTX.open(v, a, url, where); else { vib2(14); menu(v, a, url, where); } }, 480); });
    tap.addEventListener("pointermove", e=>{ if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 10) clearTimeout(lpT); });
    tap.addEventListener("pointerup", e=>{
      clearTimeout(lpT); if (lp) return;
      const now = Date.now();
      if (now - lt < 300){ lt = 0; clearTimeout(tap._t); const h = a.querySelector(".rHeart"), ar = a.getBoundingClientRect(); h.style.left = (e.clientX - ar.left)+"px"; h.style.top = (e.clientY - ar.top)+"px"; vib2(8); h.classList.remove("go"); void h.offsetWidth; h.classList.add("go"); toggleLike(true); return; }
      lt = now; tap._t = setTimeout(()=>{
        // صامت بسبب منع المتصفح؟ الضغطة تُشغّل الصوت ولا توقف المقطع
        if (!vEl.paused && vEl.muted){ REELPLAY.soundOn(); vEl.muted = false; a.classList.remove("muted"); return; }
        if (vEl.paused){ REELPLAY.soundOn(); REELPLAY.activate(a, vEl); a.classList.remove("paused"); } else { vEl.pause(); a.classList.add("paused"); }
      }, 280);
    });
    tap.addEventListener("pointercancel", ()=>clearTimeout(lpT));
    vEl.addEventListener("timeupdate", ()=>{ const d = vEl.duration||0; if (d && !a.querySelector(".rBar").classList.contains("rSeeking")) a.querySelector(".rBar i").style.width = (100*vEl.currentTime/d)+"%"; });
    vEl.addEventListener("play", ()=>REELPLAY.guard(a, vEl)); // مقطع بدأ بعد أن تركته: يتوقف فوراً، فلا يبقى صوته
    vEl.addEventListener("waiting", ()=>a.classList.add("buf")); vEl.addEventListener("playing", ()=>a.classList.remove("buf", "paused"));
    io.observe(a);
    return a;
  }
  // رابط المشاركة دائماً على موقع التطبيق نفسه (يفتح المقطع داخل التطبيق)، لا رابط الملف ولا أي موقع آخر
  function appLink(v){ return "https://chromaquran.com/" + (v && v.id ? "?v="+encodeURIComponent(v.id) : ""); }
  async function share(v, url, where){
    const link = appLink(v), F = FB2();
    try{ if (navigator.share) await navigator.share({title:"القرآن كروما — "+where, url:link}); else { await navigator.clipboard.writeText(link); tipToast("تم نسخ الرابط ✓"); } F && F.bump && F.bump(v.id, "shares"); }catch(e){}
  }
  /* القائمة: إبلاغ ونسخ رابط وتنزيل وصفحة الناشر — وللمشرف: إخفاء وحظر */
  function menu(v, a, url, where){
    const F = FB2(), canHide = F && F.can && F.can("hide"), canBan = F && F.can && F.can("ban"), canFix = F && F.can && F.can("fix"), mine = F && F.user && F.user.uid===v.uid;
    // مجموعة لكل نوع: ما يفعله الشخص بالمقطع، ثم ما يخصّه هو، ثم الإشراف وحده تحت عنوانه
    const items = [
      ["share", "مشاركة", ()=>share(v, url, where)],
      ["link", "نسخ الرابط", async ()=>{ try{ await navigator.clipboard.writeText(appLink(v)); FB2() && FB2().bump && FB2().bump(v.id, "shares"); tipToast("تم نسخ الرابط ✓"); }catch(e){} }],
      ["download", "تنزيل المقطع", ()=>{ if (url) DLREEL.go(v, url); }],
      ["person", "صفحة الناشر: "+(v.author||"…"), ()=>PUB.open(v.uid, v.author)],
      ["-", "", "me"],
      ["eyeoff", "لا يهمّني، أخفِه عني", ()=>{ const h = LS2.get("qc2_nothx", []); h.push(v.id); LS2.set("qc2_nothx", h.slice(-500)); a.remove(); tipToast("لن يظهر لك هذا المقطع"); }]
    ];
    if (!mine) items.push(["flag", "إبلاغ عن هذا المقطع", ()=>reportFlow(v), "red"]);
    if (mine) items.push(["trash", "حذف مقطعي", async ()=>{ if (!confirm("حذف مقطعك من المقاطع؟")) return; try{ await F.deletePost(v); a.remove(); }catch(e){ tipToast("تعذّر الحذف"); } }, "red"]);
    const isAdm = F && F.isAdmin && F.isAdmin();
    if (canHide || canFix || (canBan && !mine) || isAdm) items.push(["-", "الإشراف", "mod"]);
    if (canFix) items.push(["cut", "تعديل المقطع وتصحيح تقسيمه", ()=>FIX3.start(v), "blue"]);
    if (canHide) items.push(["eyeoff", "إخفاؤه عن الجميع", async ()=>{ if (!confirm("إخفاء هذا المقطع عن الجميع؟")) return; try{ await F.setHidden(v.id, true); a.remove(); tipToast("أُخفي المقطع"); }catch(e){ tipToast("تعذّر الإخفاء"); } }, "orange"]);
    if (canBan && !mine) items.push(["flag", "حظر الناشر عن النشر", ()=>MOD.banFlow(v.uid, v.author), "red"]);
    ACT.open(items, where);
  }
  async function reportFlow(v){
    const F = FB2(); const why = await ACT.choose("سبب الإبلاغ", ["خطأ في الآية أو التلاوة", "خطأ في التفسير أو الترجمة", "محتوى غير لائق", "مكرر أو مزعج", "سبب آخر"]);
    if (!why) return;
    try{ if (F.report2) await F.report2(v, why); else await F.report(v, why); tipToast("وصل البلاغ، جزاك الله خيراً ✓"); }catch(e){ tipToast("تعذّر إرسال البلاغ"); return; }
    try{ if (F.reportCount && F.user) await F.reportCount(v); }catch(e){} // يُحسب بلاغ الحساب مرة واحدة، وعند حدّ المطوّر يُخفى المقطع حتى يُراجَع
  }
  const SEEN = new Set();
  /* تشغيل الظاهر فقط، وتجهيز التالي مسبقاً حتى لا تظهر شاشة سوداء */
  const io = new IntersectionObserver(es=>es.forEach(e=>{
    const a = e.target, v = a.querySelector("video");
    if (e.isIntersecting && e.intersectionRatio >= 0.6){
      if (!v.dataset.src){ const it = FEED.items.find(x=>x.id===a.dataset.vid); if (it && it.url) v.dataset.src = it.url; }
      if (!v.src && v.dataset.src) v.src = v.dataset.src; v.preload = "auto";
      const id = a.dataset.vid; if (id && !SEEN.has(id)){ SEEN.add(id); setTimeout(()=>{ if (a.isConnected && !v.paused){ const F = FB2(); F && F.bump && F.bump(id, "views"); } }, 1500); }
      REELPLAY.activate(a, v);
      // التالي يُجهَّز كاملاً، والاثنان بعده بدايتهما فقط، والبعيد يُفرَّغ (مثل تيك توك)
      try{ REEL3.windowAt(a); }catch(x){}
    } else { if (!v.paused) v.pause(); REELPLAY.left(a); }
  }), {threshold:[0, 0.6]});
  function filterIds(list){ const h = new Set(LS2.get("qc2_nothx", [])); return list.filter(v=>!h.has(v.id)); }
  return {build, menu, io, liked, saved, cacheKey:K_CACHE, filterIds, fmtN, ini, authorOf, share, appLink};
})();
qcTry("reels2", ()=>{
  const io0 = reelIO; // المراقب القديم لا يعمل بعد الآن
  reelEl = function(v){ return REEL2.build(v); };
  // عرض فوري من آخر تحميل (بلا انتظار)، ثم التحديث من الإنترنت
  const cache = LS2.get(REEL2.cacheKey, null);
  if (cache && Array.isArray(cache) && cache.length && !FEED.loaded){
    const f = q2("feed"); f.innerHTML = ""; FEED.items = [];
    for (const v of REEL2.filterIds(cache)){ FEED.items.push(v); f.appendChild(REEL2.build(v)); }
    if (FEED.items.length){ f.style.display = ""; q2("reelsEmpty").style.display = "none"; }
  }
  const _lf = loadFeed;
  loadFeed = async function(more){
    const F = FB2(); if (!F || FEED.loading || (more && FEED.done)) return;
    if (!more){
      FEED.loading = true;
      try{
        const got = (await F.feed(null)).filter(v=>!v.hidden && (v.url || v.tg));
        LS2.set(REEL2.cacheKey, got.slice(0, 15));
        const f = q2("feed"), old = [...f.querySelectorAll(".reel2")], list = REEL2.filterIds(got);
        FEED.last = got.length ? got[got.length-1].num : null; FEED.done = got.length < 15;
        /* القائمة نفسها بالترتيب نفسه: لا تُمسّ البطاقات (نزع مقطع يعمل من الصفحة ثم إرجاعه يوقفه في الآيفون فيبقى أسود).
           وإن تغيّرت: تُبنى بطاقات جديدة نظيفة، ولا يُعاد استعمال بطاقة نُزعت */
        if (old.length && old.length===list.length && old.every((a, i)=>a.dataset.vid===list[i].id)){
          FEED.items = list;
          old.forEach((a, i)=>{ const v = a.querySelector("video"); if (v && !v.dataset.src && list[i].url) v.dataset.src = list[i].url; }); // بطاقة بقيت بلا عنوان تأخذه الآن
        } else {
          FEED.items = [];
          const frag = document.createDocumentFragment();
          for (const v of list){ FEED.items.push(v); frag.appendChild(REEL2.build(v)); }
          old.forEach(a=>{ try{ REEL2.io.unobserve(a); const v = a.querySelector("video"); if (v){ v.pause(); v.removeAttribute("src"); v.load(); } }catch(e){} });
          f.innerHTML = ""; f.appendChild(frag);
        }
        FEED.loaded = true; const has = FEED.items.length > 0;
        f.style.display = has ? "" : "none"; q2("reelsEmpty").style.display = has ? "none" : "";
        if (!has) q2("reelsEmptyT").textContent = "لا توجد مقاطع منشورة بعد";
        q2("feedMore").style.display = "none"; filterReels(FEED.filter);
        // إعجاباتي الحقيقية من الإنترنت
        if (F.user && F.myLikes){ F.myLikes().then(ids=>{ ids.forEach(x=>REEL2.liked.add(x)); LS2.set("qc2_liked", [...REEL2.liked]); document.querySelectorAll(".reel2").forEach(a=>a.querySelector(".rLike").classList.toggle("on", REEL2.liked.has(a.dataset.vid))); }).catch(()=>{}); }
      }catch(e){ console.warn(e); if (!FEED.items.length){ q2("reelsEmptyT").textContent = "تعذّر تحميل المقاطع"; q2("reelsEmptyD").textContent = "تحقق من الإنترنت ثم افتح الصفحة مرة أخرى."; } }
      FEED.loading = false; return;
    }
    return _lf(more);
  };
  // شريط التصنيفات وزر النشر فوق الفيديو
  document.body.classList.add("reels2");
  try{ paintLikes = function(){ document.querySelectorAll(".reel2 .rLike").forEach(b=>{ const a = b.closest(".reel2"); b.classList.toggle("on", REEL2.liked.has(a.dataset.vid)); }); if (window.__profReady) paintProfile(); }; }catch(e){}
});

/* ================== [v4.3] كل اللوحات تُسحب باليد: من المقبض أو من رأسها، أو من محتواها إن كان في أعلاه.
   تتبع الإصبع، فإن تجاوزت نصفها (أو سُحبت بسرعة) نزلت واختفت، وإلا رجعت مكانها بنعومة ================== */
const SHDRAG = (function(){
  const KINDS = [
    {sel:".edSheet.open", mover:e=>e, close:e=>{ const b = e.querySelector(".edDone"); b && b.click(); }, ok:e=>!e.closest(".side")},
    {sel:".aspSheet.show", mover:e=>e, close:e=>{ const b = e.querySelector(".aspOk"); b && b.click(); }},
    {sel:".rgSheet.show", mover:e=>e.querySelector(".rgCard"), close:e=>{ const b = e.querySelector(".rgBack"); b && b.click(); }},
    {sel:"#pick.show", mover:e=>e, close:()=>{ const b = document.getElementById("pkClose"); b && b.click(); }},
    {sel:".q2Sheet.show", mover:e=>e, close:e=>{ const x = e.querySelector(".actX"); if (x){ x.click(); return; } const p = e.previousElementSibling; if (p && p.classList.contains("q2Scrim")) p.click(); },
      ok:e=>!!(e.querySelector(".actX") || (e.previousElementSibling && e.previousElementSibling.classList.contains("q2Scrim")))}
  ];
  const SCROLL = ".edBody, .pkList, .actList, .q2Body, .tplEdBody, .rgPrev";
  let st = null;
  function find(t){
    for (const k of KINDS){ const e = t.closest && t.closest(k.sel); if (e && (!k.ok || k.ok(e))){ const m = k.mover(e); if (m) return {k, e, m}; } }
    return null;
  }
  function begin(x, y, t){
    const f = find(t); if (!f) return;
    if (t.closest(".rgWheel, .aspRow, input, textarea, select, [type=range], canvas")) { // عناصر تتحرّك بنفسها: من المقبض والرأس فقط
      const r0 = f.m.getBoundingClientRect(); if (y - r0.top > 64) return; }
    const r = f.m.getBoundingClientRect(), head = y - r.top < 64, sc = t.closest(SCROLL);
    st = {f, x0:x, y0:y, t0:performance.now(), head, sc:(sc && f.m.contains(sc)) ? sc : null, on:false, dy:0, h:r.height};
  }
  function move(x, y, ev){
    if (!st) return;
    const dx = x - st.x0, dy = y - st.y0;
    if (!st.on){
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)){ st = null; return; }
      if (dy > 7 && (st.head || !st.sc || st.sc.scrollTop <= 0)){ st.on = true; st.y0 = y; st.f.m.style.transition = "none"; st.f.m.classList.add("shDrag"); }
      else if (dy < -7 && !st.head){ st = null; return; }
      else return;
    }
    if (ev && ev.cancelable) ev.preventDefault();
    const d = y - st.y0; st.dy = d;
    st.f.m.style.transform = "translateY(" + (d >= 0 ? d : -Math.min(14, Math.sqrt(-d) * 2)) + "px)";
  }
  function end(){
    if (!st) return; const s0 = st; st = null; if (!s0.on) return;
    const m = s0.f.m, dt = Math.max(1, performance.now() - s0.t0), v = s0.dy / dt;
    m.classList.remove("shDrag");
    if (s0.dy > s0.h * 0.5 || (v > 0.55 && s0.dy > 36)){
      m.style.transition = "transform .24s cubic-bezier(.3,.6,.4,1)"; m.style.transform = "translateY(" + (s0.h + 60) + "px)";
      try{ vib2 && vib2(4); }catch(e){}
      setTimeout(()=>{ s0.f.k.close(s0.f.e); setTimeout(()=>{ m.style.transition = "none"; m.style.transform = ""; void m.offsetWidth; m.style.transition = ""; }, 60); }, 230);
    } else {
      m.style.transition = "transform .38s cubic-bezier(.34,1.4,.64,1)"; m.style.transform = "";
      setTimeout(()=>{ if (!m.classList.contains("shDrag")) m.style.transition = ""; }, 400);
    }
  }
  document.addEventListener("touchstart", e=>{ if (e.touches.length === 1) begin(e.touches[0].clientX, e.touches[0].clientY, e.target); else st = null; }, {passive:true, capture:true});
  document.addEventListener("touchmove", e=>{ if (st && e.touches.length === 1) move(e.touches[0].clientX, e.touches[0].clientY, e); }, {passive:false, capture:true});
  document.addEventListener("touchend", end, {capture:true}); document.addEventListener("touchcancel", end, {capture:true});
  // بالفأرة (الماك والمتصفح): من المقبض والرأس
  document.addEventListener("pointerdown", e=>{ if (e.pointerType !== "mouse" || e.button) return; begin(e.clientX, e.clientY, e.target); if (st && !st.head) st = null; }, true);
  document.addEventListener("pointermove", e=>{ if (e.pointerType === "mouse" && st) move(e.clientX, e.clientY, null); }, true);
  document.addEventListener("pointerup", e=>{ if (e.pointerType === "mouse") end(); }, true);
  return {KINDS};
})();

/* لوحة أوامر صغيرة تنبثق من الأسفل (للضغط المطوّل وغيره) */
const ACT = (function(){
  let sh = null, scrim = null;
  function ensure(){ if (sh) return; scrim = document.createElement("div"); scrim.className = "q2Scrim"; scrim.onclick = close; document.body.appendChild(scrim); sh = document.createElement("div"); sh.className = "q2Sheet actSheet"; document.body.appendChild(sh); }
  function open(items, title){
    ensure();
    sh.innerHTML = '<div class="grab"></div>'+(title ? '<div class="actT">'+esc2(title)+'</div>' : '')+'<div class="actList"></div><button type="button" class="actX">إلغاء</button>';
    let L = sh.querySelector(".actList");
    for (const [ic, t, fn, col, on] of items){
      // فاصل مجموعة: ["-", "عنوان"] يبدأ مجموعة جديدة (مثل قوائم الآيفون)، وعنوانها صغير فوقها
      if (ic==="-"){ if (!L.children.length) { if (t){ L.insertAdjacentHTML("beforebegin", '<div class="actGT">'+esc2(t)+'</div>'); L.dataset.g = fn || ""; } continue; }
        if (t) L.insertAdjacentHTML("afterend", '<div class="actGT">'+esc2(t)+'</div>');
        const n = document.createElement("div"); n.className = "actList"; n.dataset.g = fn || ""; (L.nextElementSibling && L.nextElementSibling.classList.contains("actGT") ? L.nextElementSibling : L).after(n); L = n; continue; }
      const b = document.createElement("button"); b.type = "button"; b.className = "actRow"+(col==="red" ? " red" : "")+(on ? " on" : "");
      const icon = !ic ? "" : (typeof ICF!=="undefined" && ICF[ic] && !col) ? '<span class="actIco">'+svgF(ic)+'</span>' : tile2(ic, col || "gray");
      b.innerHTML = icon+'<span>'+esc2(t)+'</span>'+(on ? '<span class="actCk">'+svgL("check")+'</span>' : ''); b.onclick = ()=>{ close(); setTimeout(fn, 180); }; L.appendChild(b); }
    sh.querySelector(".actX").onclick = close;
    requestAnimationFrame(()=>{ sh.classList.add("show"); scrim.classList.add("show"); });
  }
  // اختيار واحد: بلا أيقونة مكرّرة لا معنى لها؛ ولكل خيار أيقونته إن أُعطيت، و✓ عند المختار
  function choose(title, opts, icons, cur){ return new Promise(res=>{ open(opts.map((o, i)=>{ const clean = String(o).replace(/\s*✓$/, ""), on = cur!=null ? o===cur : /✓$/.test(String(o)); return [icons && icons[i] || "", clean, ()=>res(o), null, on]; }), title); const x = ()=>{ setTimeout(()=>res(null), 400); }; sh.querySelector(".actX").addEventListener("click", x); scrim.addEventListener("click", x, {once:true}); }); }
  function close(){ if (sh){ sh.classList.remove("show"); scrim.classList.remove("show"); } }
  return {open, close, choose};
})();

/* ================== صفحة الناشر (يمكن الدخول إليها من أي مقطع) ================== */
const PUB = (function(){
  async function open(uid, name){
    if (!uid){ tipToast("هذا المقطع بلا صفحة ناشر"); return; }
    const F = FB2();
    PAGE2.open(name || "الناشر", async r=>{
      // الخروج بالسحب من اليمين إلى اليسار (مثل تيك توك)، فيرجع إلى المقطع وهو يعمل
      { let sx = null, sy = 0, st = 0; r.pg.addEventListener("touchstart", e=>{ const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); }, {passive:true});
        r.pg.addEventListener("touchend", e=>{ if (sx==null) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; sx = null; if (dx < -80 && Math.abs(dy) < 60 && Date.now() - st < 700){ hap("select"); r.close(); } }, {passive:true}); }
      // مثل صفحتك الشخصية تماماً: غلاف «كروما» أو صورة الغلاف، الصورة بحلقة ذهبية، الاسم بالخط الجميل، الأرقام في بطاقة، ثم المقاطع
      r.body.innerHTML = '<div class="pub pub3"><div class="pf3Head"><div class="pf3Cover"><span class="pf3Mark">كروما</span></div><div class="pf3AvW"><div class="pfAv pubAv"><span>'+esc2(REEL2.ini(name))+'</span></div></div></div>'
        + '<h2 class="pfName pubN"><span class="skl" style="display:inline-block;width:150px;height:26px"></span></h2><div class="pf3Sub pubSub"></div>'
        + '<div class="pubActs"><button type="button" class="pf3Soft pubFol primary" hidden>متابعة</button><button type="button" class="pf3Soft pubShare">'+svgL("share")+'مشاركة الصفحة</button></div>'
        + '<div class="pfStats2 pubStats"><div><b class="pv">–</b><span>مقاطع</span></div><div><b class="pf">–</b><span>متابِعون</span></div><div><b class="pl">–</b><span>إعجابات</span></div><div><b class="pw">–</b><span>مشاهدات</span></div></div>'
        + '<div class="pfGrid2"></div></div>';
      r.body.querySelector(".pubShare").onclick = async ()=>{ const link = "https://chromaquran.com/?u="+encodeURIComponent(uid); try{ if (navigator.share) await navigator.share({title:"القرآن كروما", text:"صفحة «"+(name||"")+"» في القرآن كروما", url:link}); else { await navigator.clipboard.writeText(link); tipToast("تم نسخ رابط الصفحة ✓"); } }catch(e){} };
      try{ r.pg.dataset.uid = uid; }catch(e){}
      // متابعة المصمّم
      (async ()=>{ const f = FB2(); if (!f || !f.followers) return; const fb = r.body.querySelector(".pubFol"), pf = r.body.querySelector(".pf"); let n = await f.followers("u", uid).catch(()=>0); pf.textContent = toAr(n);
        if (f.user && f.user.uid===uid) return; let on = false; try{ on = f.user ? await f.isFollowing("u", uid) : false; }catch(e){}
        const paint = ()=>{ fb.textContent = on ? "✓ تتابعه" : "متابعة"; fb.classList.toggle("primary", !on); }; fb.hidden = false; paint();
        fb.onclick = async ()=>{ if (!f.user) return REEL3.needLogin("سجّل الدخول لتتابع المصمّمين"); on = !on; n += on ? 1 : -1; paint(); pf.textContent = toAr(Math.max(0, n)); hap(on ? "success" : "tap");
          try{ await f.follow("u", uid, name, on); }catch(e){ on = !on; n += on ? 1 : -1; paint(); pf.textContent = toAr(Math.max(0, n)); tipToast("تعذّر، تحقق من الإنترنت"); } }; })();
      if (name && /\p{L}/u.test(name)) r.body.querySelector(".pubN").textContent = name;
      if (!name) REEL2.authorOf(uid).then(n=>{ if (n){ r.body.querySelector(".pubN").textContent = n; const t = r.pg.querySelector(".q2PTop b"); if (t) t.textContent = n; } });
      if (F && F.can && (F.can("ban") || F.can("badges") || F.can("msgs"))){ r.act.innerHTML = '<button type="button" aria-label="إشراف">'+svg2("shield")+'</button>'; r.act.firstChild.onclick = ()=>MOD.userMenu(uid, name); }
      if (!F) return;
      const [u, vids] = await Promise.all([F.userDoc ? F.userDoc(uid) : null, F.userVideos ? F.userVideos(uid) : []]);
      if (u){ try{ AVA.know(uid, u); }catch(e){} if (u.photo){ r.body.querySelector(".pubAv").innerHTML = '<img alt="" src="'+esc2(u.photo)+'">'; }
        const cov = u.cover || u.coverUrl; if (cov){ const c = r.body.querySelector(".pf3Cover"); c.classList.add("hasImg"); c.style.backgroundImage = 'url("'+String(cov).replace(/"/g, "")+'")'; }
        if (u.name && !/\p{L}/u.test(r.body.querySelector(".pubN").textContent)) r.body.querySelector(".pubN").textContent = u.name; r.body.querySelector(".pubSub").textContent = (u.num ? "#"+u.num+" · " : "") + (u.at ? "عضو منذ "+new Date(u.at).toLocaleDateString("ar", {month:"long", year:"numeric"}) : ""); if (u.badge) r.body.querySelector(".pubN").insertAdjacentHTML("beforeend", ' <span class="vBadge" title="'+esc2(u.badge)+'">✓</span>'); if (u.fav) favCard(r.body.querySelector(".pubFav"), u.fav, false); }
      r.body.querySelector(".pv").textContent = toAr(vids.length); r.body.querySelector(".pl").textContent = REEL2.fmtN(vids.reduce((s, v)=>s + (v.likes||0), 0));
      r.body.querySelector(".pw").textContent = REEL2.fmtN(vids.reduce((s, v)=>s + (v.views||0), 0));
      const nm = r.body.querySelector(".pubN"); if (nm.querySelector(".skl")) nm.textContent = name || "ناشر";
      const g = r.body.querySelector(".pfGrid2");
      if (!vids.length) g.innerHTML = '<div class="hint" style="grid-column:1/-1;text-align:center;padding:24px 0">لم ينشر مقاطع بعد.</div>';
      for (const v of vids) g.appendChild(gridTile(v));
    });
  }
  return {open};
})();
function gridTile(v){
  const F = FB2(), t = document.createElement("button"); t.type = "button"; t.className = "gTile";
  const vd = document.createElement("video"); vd.muted = true; vd.playsInline = true; vd.preload = "metadata"; vd.src = (v.url || (F ? F.videoUrl(v) : "")) + "#t=0.5";
  t.appendChild(vd); t.insertAdjacentHTML("beforeend", '<span class="gT">'+(v.surah ? esc2(SURAH_NAMES[v.surah-1]) : "")+'</span><span class="gL">'+svg2("heart")+REEL2.fmtN(v.likes||0)+'</span>');
  t.onclick = ()=> VIEW1.open(v);
  return t;
}
/* عرض مقطع واحد بملء الشاشة (من صفحة الناشر أو الصفحة الشخصية) */
const VIEW1 = {open(v){ PAGE2.open("", r=>{ r.pg.classList.add("dark1"); const a = REEL2.build(v); a.classList.add("solo"); r.body.appendChild(a); }); }};

/* ================== «آيتي المفضّلة» (مقابل «بيتي المفضّل») ================== */
async function favCard(el, fav, mine){
  if (!el || !fav || !fav.s) { if (el) el.innerHTML = ""; return; }
  let txt = ""; try{ const q = await fetchWithRetry("quran/"+fav.s+".json", "json"); txt = (q[(fav.a||1)-1]||"").replace(/\s*[٠-٩]+\s*$/, ""); }catch(e){}
  el.innerHTML = '<div class="favAy"><small>'+(mine ? "آيتي المفضّلة" : "آيته المفضّلة")+'</small><div class="fa"></div><div class="fr hint"></div></div>';
  el.querySelector(".fa").textContent = txt; el.querySelector(".fr").textContent = "سورة "+SURAH_NAMES[fav.s-1]+" · الآية "+toAr(fav.a||1);
}

/* ================== [٤] الصفحة الشخصية: أقوى وأجمل، مبنية على صفحة «منتقيات الشعر» وأفضل منها ================== */
qcTry("profile2", ()=>{
  const P = q2("p-profile"); if (!P) return;
  // الشريط العلوي: رجوع، الاسم في الوسط، ⋯ للخيارات
  const top = P.querySelector(".pfTop"); const sb = q2("pfSettings");
  if (sb){ const nb = sb.cloneNode(false); nb.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2.1"/><circle cx="12" cy="12" r="2.1"/><circle cx="19" cy="12" r="2.1"/></svg>'; nb.setAttribute("aria-label", "الخيارات"); sb.replaceWith(nb); nb.onclick = menu; }
  const tb = top && top.querySelector("b"); if (tb) tb.id = "pfTopName";
  // الصورة والاسم والشارة وتاريخ العضوية
  const hero = P.querySelector(".pfHero");
  hero.querySelector(".pfMail") && (hero.querySelector(".pfMail").style.display = "none");
  const bd = hero.querySelector(".pfBadges"); if (bd) bd.innerHTML = '<span class="pfSince" id="pfSince"></span>';
  const ed = q2("pfEdit"); if (ed){ ed.style.display = "none"; }
  const acts = document.createElement("div"); acts.className = "pfActs";
  acts.innerHTML = '<button type="button" class="pfEditBtn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg>حرّر صفحتك</button><button type="button" class="pfShareBtn" aria-label="مشاركة صفحتي"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg></button>';
  hero.appendChild(acts);
  acts.querySelector(".pfEditBtn").onclick = editSheet;
  acts.querySelector(".pfShareBtn").onclick = async ()=>{ const t = "صفحتي في «القرآن كروما»: "+pfDisp()+" — رقمي "+PROF.id; try{ if (navigator.share) await navigator.share({title:"القرآن كروما", text:t, url:"https://chromaquran.com/"}); else { await navigator.clipboard.writeText(t); tipToast("تم النسخ ✓"); } }catch(e){} };
  // الأرقام في بطاقة واحدة أنيقة
  const st = P.querySelector(".pfStats");
  if (st) st.innerHTML = '<div><b id="pfVids">0</b><span>مقاطع</span></div><div><b id="pfPostsN">0</b><span>منشورات</span></div><div><b id="pfLikes">0</b><span>إعجابات</span></div><div><b id="pfDays">1</b><span>يوماً معنا</span></div>';
  // آيتي المفضّلة
  const fav = document.createElement("div"); fav.id = "pfFav"; st.after(fav);
  // التبويبات: مقاطعي، منشوراتي، أعجبني، المحفوظة
  const tabs = q2("pfTabs");
  if (tabs && !tabs.querySelector('[data-v="saved"]')){ const b = document.createElement("button"); b.dataset.v = "saved"; b.textContent = "المحفوظة"; tabs.appendChild(b); b.addEventListener("click", ()=>{ pfMode = "saved"; tabs.querySelectorAll("button").forEach(x=>x.classList.toggle("on", x===b)); renderPfGrid(); }); }
  // الحساب والخصوصية يُنقل إلى صفحته (من ⋯)، فلا يمتد أسفل الصفحة
  const accEls = [P.querySelector(".grpT"), q2("acctCard"), q2("acMsg")].filter(Boolean); // تسجيل الخروج وحذف الحساب يبقيان في آخر صفحة الحساب
  accEls.forEach(el=>el.classList.add("q2Hidden"));
  const note = P.querySelector(".pfNote"); if (note) note.classList.add("q2g");
  function accountPage(){ PAGE2.open("الحساب والخصوصية", r=>{ accEls.forEach(r.move); }); }
  QC2.accountPage = accountPage;
  function menu(){
    const F = FB2(), inn = !!(F && F.user);
    const items = [["settings", "الإعدادات", ()=>showTab("p-settings"), "gray"], ["shield", "الحساب والخصوصية", accountPage, "green"], ["mail", "راسل المطوّر", ()=>QC2.contact && QC2.contact(), "blue"], ["timer", "ساهم في توقيت القرّاء", ()=>QC2.contribAsk && QC2.contribAsk(), "teal"], ["flag", "إبلاغ عن مشكلة أو محتوى مسيء", ()=>QC2.contact && QC2.contact("report"), "orange"]];
    if (!inn) items.unshift(["person", "ادخل بحسابك", ()=>WELC.open(), "gold"]); // الخروج وحذف الحساب في آخر الصفحة لا في القائمة، حتى لا يُضغطا بالخطأ
    ACT.open(items, pfDisp());
  }
  /* تحرير الصفحة: الاسم والصورة والآية المفضّلة */
  function editSheet(){
    const F = FB2();
    PAGE2.open("حرّر صفحتك", r=>{
      r.body.innerHTML = '<div class="pfEd"><div class="pfAv2 big"><span></span><label class="ph"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z"/><path d="M9 2 7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z"/></svg><input type="file" accept="image/*" hidden></label></div>'
        + '<label class="f">الاسم الظاهر</label><input type="text" class="pfNm" maxlength="40">'
        + '<label class="f">آيتي المفضّلة</label><div class="row"><div style="flex:2"><select class="pfFs"></select></div><div style="flex:1"><input type="number" class="pfFa" min="1" inputmode="numeric" placeholder="الآية"></div></div>'
        + '<div class="hint q2g" style="margin:8px 2px">تظهر الآية في صفحتك لكل من يزورها.</div>'
        + '<button type="button" class="btn primary pfSave" style="margin-top:14px">حفظ</button>'
        + (PROF.photo ? '<button type="button" class="btn pfNoPh">إزالة الصورة</button>' : '') + '</div>';
      const av = r.body.querySelector(".pfAv2"); let photo = PROF.photo || "";
      const paintAv = ()=>{ av.querySelector("span").innerHTML = photo ? '<img alt="" src="'+esc2(photo)+'">' : esc2(REEL2.ini(PROF.name)); }; paintAv();
      r.body.querySelector(".pfNm").value = PROF.name;
      const fs = r.body.querySelector(".pfFs"); fs.innerHTML = '<option value="0">— بلا آية —</option>' + q2("surah").innerHTML; fs.value = (PROF.fav && PROF.fav.s) || 0;
      r.body.querySelector(".pfFa").value = (PROF.fav && PROF.fav.a) || "";
      av.querySelector("input").onchange = e=>{ const f = e.target.files && e.target.files[0]; if (!f) return; const im = new Image(); im.onload = ()=>{ const c = document.createElement("canvas"), s = 180; c.width = c.height = s; const g = c.getContext("2d"), m = Math.min(im.width, im.height); g.drawImage(im, (im.width-m)/2, (im.height-m)/2, m, m, 0, 0, s, s); photo = c.toDataURL("image/jpeg", 0.78); paintAv(); URL.revokeObjectURL(im.src); }; im.src = URL.createObjectURL(f); };
      const np = r.body.querySelector(".pfNoPh"); if (np) np.onclick = ()=>{ photo = ""; paintAv(); };
      r.body.querySelector(".pfSave").onclick = async ()=>{
        const nm = r.body.querySelector(".pfNm").value.trim() || PROF.name, s = +fs.value, a = clamp(+r.body.querySelector(".pfFa").value || 1, 1, s ? AYAH_COUNTS[s-1] : 1);
        PROF.name = nm; PROF.photo = photo; PROF.fav = s ? {s, a} : null; saveProf(); paintProfile();
        if (F && F.user && F.saveMe){ try{ await F.saveMe({name:nm, photo, fav:PROF.fav, num:PROF.id}); }catch(e){ tipToast("حُفظ على جهازك، وتعذّر رفعه الآن"); } }
        r.close(); vib2(8); tipToast("حُفظت صفحتك ✓");
      };
    });
  }
  QC2.editProfile = editSheet;
  // تحسين الرسم: الصورة، الشارة، المنشورات، الإعجابات المستلمة، الآية المفضّلة، المحفوظة
  const _pp = paintProfile;
  paintProfile = function(){
    _pp();
    const F = FB2(), ph = PROF.photo;
    const setAv = el=>{ if (!el) return; if (ph){ el.innerHTML = '<img alt="" src="'+esc2(ph)+'">'; el.classList.add("hasPh"); } else el.classList.remove("hasPh"); };
    setAv(q2("pfAv")); document.querySelectorAll(".meAv").forEach(setAv); setAv(q2("avatarBtn"));
    const tn = q2("pfTopName"); if (tn) tn.textContent = pfDisp();
    const since = q2("pfSince"); if (since) since.textContent = "عضو منذ "+new Date(PROF.since).toLocaleDateString("ar", {month:"long", year:"numeric"});
    const nm = q2("pfName"); if (nm && F && F.isStaff && F.isStaff() && !nm.querySelector(".vBadge")) nm.insertAdjacentHTML("beforeend", ' <span class="vBadge">✓</span>');
    favCard(q2("pfFav"), PROF.fav, true);
    if (F && F.user && F.myPosts){ F.myPosts().then(list=>{ const pn = q2("pfPostsN"); if (pn) pn.textContent = String(list.length); const lk = list.reduce((s, v)=>s + (v.likes||0), 0); const pl = q2("pfLikes"); if (pl) pl.textContent = REEL2.fmtN(lk); }).catch(()=>{}); }
  };
  const _rg = renderPfGrid;
  renderPfGrid = async function(){
    if (pfMode==="saved" || pfMode==="likes"){
      const g = q2("pfGrid"), Pp = q2("pfPosts"); Pp.style.display = "none"; g.style.display = ""; g.innerHTML = ""; g.classList.add("pfGrid2");
      const ids = pfMode==="saved" ? [...REEL2.saved] : [...REEL2.liked];
      const F = FB2(); const empty = q2("pfEmpty");
      if (!ids.length){ empty.style.display = ""; empty.textContent = pfMode==="saved" ? "لم تحفظ مقطعاً بعد. اضغط «حفظ» على أي مقطع." : "لم تُعجب بأي مقطع بعد."; return; }
      empty.style.display = "none";
      const known = new Map((FEED.items||[]).map(v=>[v.id, v]));
      for (const id of ids.slice().reverse()){ let v = known.get(id); if (!v && F && F.videoById){ try{ v = await F.videoById(id); }catch(e){} } if (v && !v.hidden) g.appendChild(gridTile(v)); }
      return;
    }
    q2("pfGrid").classList.toggle("pfGrid2", pfMode==="mine");
    return _rg.apply(this, arguments);
  };
  const syncMe = ()=>{
    const F = FB2(); if (!F || !F.user || !F.userDoc) return;
    // رقمك واحد في كل أجهزتك: يُحفظ مع حسابك أول مرة، ويُؤخذ منه بعد ذلك
    if (F.userDoc) F.userDoc(F.user.uid).then(u=>{ if (u && u.num && u.num!==PROF.id){ PROF.id = String(u.num); if (u.photo && !PROF.photo) PROF.photo = u.photo; if (u.fav && !PROF.fav) PROF.fav = u.fav; saveProf(); paintProfile(); } else if (F.saveMe && (!u || !u.num)) F.saveMe(Object.assign({num:PROF.id}, nmGood(F.user.displayName||PROF.name) ? {name:F.user.displayName||PROF.name} : {})).catch(()=>{}); }).catch(()=>{});
  };
  window.addEventListener("qc2fb", syncMe); window.addEventListener("qc2me", syncMe);
  paintProfile();
});

/* ================== [٧] راسل المطوّر: محادثة لكل مستخدم ================== */
const ago2 = t=>{ const s = Math.max(0, (Date.now() - (t||0))/1000);
  const n = (k, one, two, few, many)=> k===1 ? one : k===2 ? two : (k<=10 ? toAr(k)+" "+few : toAr(k)+" "+many);
  if (s < 60) return "الآن"; if (s < 3600) return "قبل "+n(Math.floor(s/60), "دقيقة", "دقيقتين", "دقائق", "دقيقة");
  if (s < 86400) return "قبل "+n(Math.floor(s/3600), "ساعة", "ساعتين", "ساعات", "ساعة");
  return "قبل "+n(Math.floor(s/86400), "يوم", "يومين", "أيام", "يومًا"); };
function chatPage(tu, title, staffSide, kind){
  const F = FB2();
  PAGE2.open(title, r=>{
    r.pg.classList.add("chatPg"); r.body.classList.add("chatBody");
    const dKey = "qc_chatDraft_"+(staffSide ? tu : (kind||"msg"));
    // مثل «منتقيات الشعر»: سطر تنبيه أحمر ثابت في الأعلى، ثم الرسائل، ثم خانة الكتابة فوق الشريط السفلي
    const note = staffSide ? "" : (kind==="report"
      ? "صف المشكلة أو المحتوى المسيء بوضوح، ويراجعه المطوّر والمشرفون ويردّون عليك هنا."
      : "يقرأ هذه الرسائل المطوّر والمشرفون ويردّون عليها هنا، فالتزم الأدب وعدم المخالفة.");
    r.body.innerHTML = (note ? '<div class="chatNote">'+esc2(note)+'</div>' : '') + '<div class="chatList"><div class="chatWait"><i></i></div></div>';
    const bar = document.createElement("div"); bar.className = "chatBar";
    bar.innerHTML = '<div class="chatRe" hidden><span></span><button type="button" aria-label="إلغاء الرد">✕</button></div><div class="chatRow"><textarea rows="1" placeholder="'+(staffSide ? "اكتب ردّك" : (kind==="report" ? "صف المشكلة أو المحتوى المسيء" : "اكتب رسالتك"))+'"></textarea><button type="button" class="chatSend" aria-label="إرسال"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M3.4 20.4 20.85 12.92a1 1 0 0 0 0-1.84L3.4 3.6a.99.99 0 0 0-1.39.91L2 9.12c0 .5.37.93.87.99L17 12 2.87 13.88c-.5.07-.87.5-.87 1l.01 4.61c0 .71.73 1.2 1.39.91z"/></svg></button></div>';
    r.pg.appendChild(bar);
    const ta = bar.querySelector("textarea"), L = r.body.querySelector(".chatList"), reBox = bar.querySelector(".chatRe"), send = bar.querySelector(".chatSend");
    let re = "";
    const grow = ()=>{ ta.style.height = "auto"; ta.style.height = Math.min(140, ta.scrollHeight)+"px"; send.classList.toggle("on", !!ta.value.trim()); fitPad(); };
    const fitPad = ()=>{ const br = bar.getBoundingClientRect(); r.body.style.setProperty("padding-bottom", Math.max(120, innerHeight - br.top + 12) + "px", "important"); };
    try{ ta.value = localStorage.getItem(dKey) || ""; }catch(e){}
    ta.addEventListener("input", ()=>{ grow(); try{ localStorage.setItem(dKey, ta.value); }catch(e){} });
    const setRe = q=>{ re = q; reBox.hidden = !q; reBox.querySelector("span").textContent = q ? "ردّ على: "+q : ""; fitPad(); if (q) ta.focus(); };
    reBox.querySelector("button").onclick = ()=>setRe("");
    // لوحة المفاتيح: الخانة ترتفع معها، والشريط السفلي يختفي أثناء الكتابة
    const vv = window.visualViewport;
    const kb = ()=>{ if (!vv) return; const off = Math.max(0, innerHeight - vv.height - vv.offsetTop); const on = document.activeElement===ta && off > 60;
      document.body.classList.toggle("chatKb", on); if (on) bar.style.setProperty("bottom", (off + 8)+"px", "important"); else bar.style.removeProperty("bottom"); fitPad(); if (on) r.body.scrollTop = r.body.scrollHeight; };
    if (vv){ vv.addEventListener("resize", kb); vv.addEventListener("scroll", kb); }
    ta.addEventListener("focus", ()=>setTimeout(kb, 60)); ta.addEventListener("blur", ()=>setTimeout(()=>{ document.body.classList.remove("chatKb"); bar.style.removeProperty("bottom"); fitPad(); }, 60));
    const prevClose = r.onClose; r.onClose = ()=>{ document.body.classList.remove("chatKb"); if (vv){ vv.removeEventListener("resize", kb); vv.removeEventListener("scroll", kb); } prevClose && prevClose(); };
    const RE = /^↩︎ «([^»]{0,160})»\n/;
    function bubble(m){
      const mine = staffSide ? m.role!=="user" : m.role==="user";
      const d = document.createElement("div"); d.className = "msg"+(mine ? " me" : "");
      const who = !mine || staffSide ? (m.role==="dev" ? "المطوّر" : m.role==="mod" ? "مشرف · "+(m.name||"") : (m.name||"")) : "";
      let txt = String(m.t||""), q = ""; const mm = txt.match(RE); if (mm){ q = mm[1]; txt = txt.slice(mm[0].length); }
      d.innerHTML = (who ? '<small>'+esc2(who)+'</small>' : '')+'<div class="bub">'+(q ? '<span class="bq"></span>' : '')+'<span class="bt"></span></div><span class="t">'+ago2(m.at)+'</span>';
      if (q) d.querySelector(".bq").textContent = q; d.querySelector(".bt").textContent = txt;
      // ضغطة مطوّلة على الرسالة: ردّ عليها أو انسخها
      let lp = 0; const b = d.querySelector(".bub");
      b.addEventListener("pointerdown", ()=>{ clearTimeout(lp); lp = setTimeout(()=>{ vib2(8); ACT.open([["reply","ردّ على هذه الرسالة",()=>setRe(txt.replace(/\s+/g," ").slice(0, 80)),"blue"],["copy","نسخ",()=>{ try{ navigator.clipboard.writeText(txt); tipToast("تم النسخ ✓"); }catch(e){} },"gray"]]); }, 480); });
      ["pointerup","pointercancel","pointerleave","pointermove"].forEach(ev=>b.addEventListener(ev, ()=>clearTimeout(lp)));
      b.addEventListener("contextmenu", e=>e.preventDefault());
      return d;
    }
    async function load(){
      let ms = []; try{ ms = await F.thread(tu); }catch(e){ L.innerHTML = '<div class="chatEmpty"><b>تعذّر التحميل</b><span class="hint">تحقق من الإنترنت ثم اسحب الصفحة للأسفل لتحديثها.</span></div>'; return; }
      L.innerHTML = "";
      if (!ms.length) L.innerHTML = '<div class="chatEmpty"><span class="chatIco">'+svgL("mail")+'</span><b>'+(staffSide ? "لا رسائل" : "لا رسائل بعد")+'</b><span class="hint">'+(staffSide ? "" : "اكتب رسالتك في الأسفل: اقتراح، مشكلة، سؤال، أو تصحيح في آية أو تفسير — ويصلك الردّ هنا.")+'</span></div>';
      let day = "";
      for (const m of ms){
        const dd = new Date(m.at||0), dk = dd.toDateString();
        if (dk !== day){ day = dk; const sep = document.createElement("div"); sep.className = "chatDay"; const t0 = new Date(); t0.setHours(0,0,0,0);
          sep.textContent = (m.at >= t0.getTime()) ? "اليوم" : (m.at >= t0.getTime()-86400000) ? "أمس" : dd.toLocaleDateString("ar-EG-u-nu-latn", {day:"numeric", month:"long"}); L.appendChild(sep); }
        L.appendChild(bubble(m));
      }
      r.body.scrollTop = r.body.scrollHeight;
      if (staffSide && F.threadMeta) F.threadMeta(tu, {seenS:Date.now()}).catch(()=>{});
    }
    r.refresh = load;
    send.onclick = async ()=>{ const t0 = ta.value.trim(); if (!t0) return; const t = (re ? "↩︎ «"+re.replace(/[«»\n]/g," ")+"»\n" : "") + t0;
      ta.value = ""; grow(); send.disabled = true;
      try{ await F.send(tu, t, {num:PROF.id, kind:kind||"msg"}); vib2(6); try{ localStorage.removeItem(dKey); }catch(e){} setRe(""); load(); }
      catch(e){ ta.value = t0; grow(); tipToast(e && e.message==="login" ? "سجّل الدخول أولاً" : "تعذّر الإرسال، تحقق من الإنترنت"); }
      send.disabled = false; };
    if (staffSide){ r.act.innerHTML = '<button type="button" aria-label="خيارات">'+svg2("shield")+'</button>'; r.act.firstChild.onclick = ()=>MOD.userMenu(tu, title); }
    else { r.act.innerHTML = '<button type="button" aria-label="تحديث">'+svgL("refresh")+'</button>'; r.act.firstChild.onclick = ()=>{ vib2(4); load(); }; }
    grow(); load(); setTimeout(fitPad, 50);
  });
}
QC2.contact = function(kind){
  const F = FB2();
  if (!F || !F.user){ WELC.open("سجّل الدخول ليصلك ردّ المطوّر. بضغطة واحدة بحساب Apple أو جوجل."); return; }
  if (F.banState && F.banState() && F.banState().noMsg){ tipToast("مراسلتك للمطوّر موقوفة"); return; }
  chatPage(F.user.uid, kind==="report" ? "إبلاغ عن مشكلة" : "راسلنا", false, kind);
};

/* ================== [٧] خانة المطوّر والمشرفين: أقسام ملوّنة مثل «منتقيات الشعر» وأفضل ================== */
const MOD = (function(){
  const F = ()=> FB2();
  function sec(title, col, rows){ return '<div class="hubSec" style="--hc:'+col+'"><div class="hubT"><i style="background:'+col+'"></i>'+esc2(title)+'</div><div class="setGroup hubG">'+rows.map(r=>'<button type="button" class="setRow set2Row hubRow" data-k="'+r[0]+'"'+(r[5] ? ' style="display:none"' : '')+'>'+tile2(r[1], r[2])+'<span class="tx"><b>'+esc2(r[3])+'</b><small>'+esc2(r[4])+'</small></span><span class="hubN" data-n="'+r[0]+'"></span><span class="chev">‹</span></button>').join("")+'</div></div>'; }
  function hub(){
    const f = F(); if (!f || !f.isStaff || !f.isStaff()){ tipToast("هذه الخانة للمطوّر والمشرفين"); return; }
    const A = f.isAdmin(), can = p=> f.can(p);
    PAGE2.open(A ? "خانة المطوّر" : "خانة المشرف", r=>{
      r.body.innerHTML = (A ? '<div class="killSw"><div><b>زر الطوارئ</b><small>يوقف صلاحيات كل المشرفين فوراً، أو يعيدها.</small></div><button type="button" class="killBtn">أوقف الجميع</button></div>' : '')
        + (A ? sec("القوالب والصفحة الرئيسية", "#8a5e24", [["addTpl","tpl","gold","أضف التصميم الحالي قالباً","يظهر للجميع، تسمّيه وتختار مكانه بين القوالب", false], ["tpls","apps","orange","القوالب: ترتيب وتسمية وإخفاء وحذف","وتحديد القالب الرئيسي لمن يفتح التطبيق أول مرة", false], ["sug","star","gold","اقتراح اليوم","آيات تقترحها على الجميع في الصفحة الرئيسية", false], ["alfix","cut","blue","مراجعة تقسيم الآيات للجميع","ما تصحّحه يعتمده الجميع بدل تقسيم النظام، وما لم تصحّحه يبقى كما هو", false]]) : "")
        + sec("الإشراف", "#d1453b", [["msgs","mail","green","الرسائل","رسائل المستخدمين وطلباتهم", !can("msgs")], ["reports","flag","red","البلاغات","المقاطع المبلَّغ عنها، ومحظورو الإبلاغ، والأرشيف", !can("reports")], ["repn","flag","orange","حدّ البلاغات","بعد كم بلاغ يُخفى المقطع وحده حتى تراجعه", !A], ["pics","image","purple","الصور والخلفيات","صور المستخدمين وخلفياتهم بانتظار المراجعة", !can("pics")], ["held","timer","orange","قيد المراجعة","مقاطع بصوت أصحابها لم يتعرّف التطبيق أنها قرآن", !can("hide")], ["hidden","shield","orange","المخفيات","المقاطع المخفية وإظهارها", !can("hide")], ["bans","flag","gray","المحظورون والموقوفون","الحظر الدائم والإيقاف المؤقت", !can("ban")]])
        + sec("المشرفون", "#2e8b57", [["staff","shield","green","المشرفون وصلاحياتهم","إضافة مشرف، وقوالب الصلاحيات", !A], ["modlog","timer","teal","سجلّ المشرفين","كل ما فعله كل مشرف، مع البحث", !can("modlog")], ["modchat","chat","blue","رسائل المشرفين","حديث المطوّر والمشرفين فيما بينهم", false]])
        + sec("المحتوى والتوقيت", "#2d6fd6", [["chal","trophy","orange","التحدّي","آية يصمّم لها الجميع، والأكثر إعجاباً أولاً، بمدة تحدّدها", !can("chal")], ["timing","timer","blue","ضبط توقيت القرّاء","اضبط قارئاً كلمة كلمة وانشره للجميع", !f.isContrib()], ["contrib","hands","purple","طلبات المساهمين","من طلب المساهمة في توقيت القرّاء", !can("contrib")], ["badges","star","gold","الشارات وأصحابها","التوثيق والأوسمة", !can("badges")]])
        + sec("أخرى", "#b0812f", [["stats","apps","navy","الإحصائيات","التحميلات والحسابات والدخول والمسجّلون", !can("stats")], ["announce","mail","orange","إعلان للجميع","رسالة قصيرة تظهر لكل من يفتح التطبيق", !can("announce")], ["notes","bell","gold","تذكيرات الجوال","رسالة تصل إلى جوالات الجميع في وقتها، وتفتح قارئاً أو صفحة", !A], ["force","download","red","التحديث الإجباري","إلزام النسخ القديمة بالتحديث", !A], ["tpl","palette","purple","القوالب واقتراح اليوم","قوالب التطبيق العامة والقالب الرئيسي", !A], ["backup","download","gray","نسخة احتياطية لتعديلاتي","تنزيل القوالب والإعدادات العامة في ملف", !A]]);
      r.body.querySelectorAll(".hubRow").forEach(b=>b.onclick = ()=>{ vib2(4); open(b.dataset.k); });
      const kb = r.body.querySelector(".killBtn");
      if (kb){ const paint = on=>{ kb.textContent = on ? "أعِد المشرفين" : "أوقف الجميع"; kb.classList.toggle("on", on); }; f.staffAllState().then(paint); kb.onclick = async ()=>{ const on = !kb.classList.contains("on"); if (on && !confirm("إيقاف صلاحيات كل المشرفين الآن؟")) return; try{ await f.staffAllOff(on); paint(on); tipToast(on ? "أُوقف كل المشرفين" : "رجعت صلاحيات المشرفين"); }catch(e){ tipToast("تعذّر"); } }; }
      // أرقام صغيرة: ما ينتظر الردّ، والبلاغات الجديدة
      if (can("hide") && f.heldVideos) f.heldVideos().then(l=>{ const el = r.body.querySelector('[data-n="held"]'); if (el && l.length) el.textContent = toAr(l.length); }).catch(()=>{});
      if (can("pics") && f.picsQueue) f.picsQueue().then(l=>{ const el = r.body.querySelector('[data-n="pics"]'); if (el && l.length) el.textContent = toAr(l.length); }).catch(()=>{});
      if (can("msgs")) f.inbox().then(l=>{ const n = l.filter(t=>t.wait).length; const el = r.body.querySelector('[data-n="msgs"]'); if (el && n) el.textContent = toAr(n); }).catch(()=>{});
      if (can("reports")) f.reports().then(l=>{ const n = l.filter(x=>!x.state || x.state==="new").length; const el = r.body.querySelector('[data-n="reports"]'); if (el && n) el.textContent = toAr(n); }).catch(()=>{});
    });
  }
  /* مراجعة الصور والخلفيات: قبول فتظهر للجميع، أو رفض بسبب */
  function pics(){
    const f = F();
    PAGE2.open("الصور والخلفيات", async r=>{
      const paint = async ()=>{
        r.body.innerHTML = '<div class="hint q2g" style="margin:4px 4px 12px">الشرط: لا ذوات أرواح (إنسان أو حيوان أو طير، حقيقية أو مرسومة)، ولا ما يخالف الأدب والشرع. من رُفضت صوره ثلاث مرات متتالية أُوقف عن الصور.</div><div class="picQ"></div>';
        const L = r.body.querySelector(".picQ"); let list = [];
        try{ list = await f.picsQueue(); }catch(e){ L.innerHTML = '<div class="hint">تعذّر التحميل</div>'; return; }
        if (!list.length){ L.innerHTML = '<div class="hint" style="text-align:center;padding:30px 0">لا شيء ينتظر المراجعة ✓</div>'; return; }
        for (const p of list){
          const c = document.createElement("div"); c.className = "picCard "+p.kind;
          c.innerHTML = '<div class="picImg"><img alt=""></div><div class="picTx"><b></b><small></small></div><div class="picBtns"><button type="button" class="ok">قبول</button><button type="button" class="no">رفض</button><button type="button" class="who">صفحته</button></div>';
          c.querySelector("img").src = p[p.kind] || "";
          c.querySelector("b").textContent = p.name || p.id;
          c.querySelector("small").textContent = (p.kind==="cover" ? "خلفية الصفحة" : "صورة الدائرة")+" · "+ago2(p.at)+(p.rej ? " · رُفض له "+toAr(p.rej) : "");
          c.querySelector(".ok").onclick = async ()=>{ try{ await f.picDecide(p, true); c.remove(); tipToast("قُبلت ✓"); }catch(e){ tipToast("تعذّر"); } };
          c.querySelector(".no").onclick = async ()=>{ const why = await ACT.choose("سبب الرفض", ["فيها ذوات أرواح", "مخالفة للأدب أو الشرع", "رموز دينية مخالفة", "غير واضحة", "سبب آخر"]); if (!why) return; try{ await f.picDecide(p, false, why); c.remove(); tipToast("رُفضت"); }catch(e){ tipToast("تعذّر"); } };
          c.querySelector(".who").onclick = ()=>PUB.open(p.id, p.name);
          L.appendChild(c);
        }
      };
      paint();
    });
  }
  /* التحدّي: آية أو آيات يختارها المطوّر، ومدة بالأيام */
  function chal(){
    const f = F();
    PAGE2.open("التحدّي", async r=>{
      const paint = async ()=>{
        r.body.innerHTML = '<div class="card"><h3>تحدٍّ جديد</h3><label class="f">العنوان</label><input type="text" class="chT" maxlength="40" placeholder="مثال: تحدّي آية الكرسي">'
          + '<label class="f">السورة</label><select class="chS">'+SURAH_NAMES.map((n,i)=>'<option value="'+(i+1)+'">'+toAr(i+1)+'. '+n+'</option>').join("")+'</select>'
          + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div><label class="f">من الآية</label><input type="number" class="chF" min="1" value="1"></div><div><label class="f">إلى الآية</label><input type="number" class="chTo" min="1" value="1"></div></div>'
          + '<label class="f">المدة بالأيام</label><input type="number" class="chD" min="1" max="60" value="5">'
          + '<div class="hint q2g" style="margin:8px 2px">كل مقطع يُنشر لهذه الآيات أثناء المدة يدخل التحدّي تلقائياً: يظهر في المقاطع بشارة «تحدّي»، وفي صفحة التحدّي مرتباً بالإعجابات، بلا تكرار.</div>'
          + '<button type="button" class="btn primary chGo">ابدأ التحدّي الآن</button></div><div class="setTitle">التحدّيات</div><div class="setGroup chList"></div>';
        const sS = r.body.querySelector(".chS"), fF = r.body.querySelector(".chF"), tT = r.body.querySelector(".chTo");
        const lim = ()=>{ const n = AYAH_COUNTS[+sS.value-1]; fF.max = tT.max = n; if (+fF.value > n) fF.value = n; if (+tT.value > n) tT.value = n; if (+tT.value < +fF.value) tT.value = fF.value; };
        sS.onchange = fF.onchange = tT.onchange = lim; lim();
        r.body.querySelector(".chGo").onclick = async ()=>{
          lim(); const d = Math.max(1, Math.min(60, +r.body.querySelector(".chD").value || 5)), t = Date.now();
          const o = {title:(r.body.querySelector(".chT").value.trim() || "تحدّي"), surah:+sS.value, from:+fF.value, to:+tT.value, start:t, end:t + d*86400000, off:false};
          if (!confirm("بدء «"+o.title+"» لمدة "+d+" يوم؟")) return;
          try{ await f.chalSave(null, o); tipToast("بدأ التحدّي ✓"); paint(); }catch(e){ tipToast("تعذّر الحفظ"); }
        };
        const L = r.body.querySelector(".chList"); let list = []; try{ list = await f.challenges(); }catch(e){}
        if (!list.length) L.innerHTML = '<div class="hint" style="padding:14px">لا تحدّيات بعد.</div>';
        for (const c of list){
          const live = c.start <= Date.now() && c.end > Date.now() && !c.off;
          const row = document.createElement("div"); row.className = "setRow"; row.style.cssText = "display:flex;align-items:center;gap:10px";
          row.innerHTML = '<span class="tx" style="flex:1"><b></b><small></small></span>'+(live ? '<button type="button" class="btn small" style="width:auto">إنهاء الآن</button>' : '');
          row.querySelector("b").textContent = (live ? "● " : "")+(c.title||"تحدّي"); row.querySelector("small").textContent = CHAL.where(c)+" · "+(live ? CHAL.left(c) : "انتهى");
          const b = row.querySelector("button"); if (b) b.onclick = async ()=>{ if (!confirm("إنهاء التحدّي الآن؟")) return; try{ await f.chalSave(c.id, {end:Date.now(), off:true}); paint(); }catch(e){ tipToast("تعذّر"); } };
          L.appendChild(row);
        }
      };
      paint();
    });
  }
  function open(k){
    const f = F();
    if (k==="notes"){ if (window.NOTES) NOTES.dev(); return; }
    if (k==="chal") return chal();
    if (k==="msgs") return inbox();
    if (k==="pics") return pics();
    if (k==="held") return HELD.open();
    if (k==="repn") return REP3.open();
    if (k==="reports") return reports();
    if (k==="hidden") return list("المخفيات", async ()=> (await f.hiddenVideos()).map(v=>({t:"#"+toAr(v.num)+" · "+(v.author||""), s:(v.cap||"")+" · "+ago2(v.at), v, acts:[["إظهار", async ()=>{ await f.setHidden(v.id, false); }], ["فتح", ()=>VIEW1.open(Object.assign({}, v, {hidden:false}))]]})));
    if (k==="bans") return list("المحظورون والموقوفون", async ()=> (await f.bans()).map(b=>({t:b.name||b.id, s:(b.scope==="app" ? "من التطبيق" : "من النشر")+(b.dev ? " · الجهاز كله" : " · الحساب")+" · "+(b.until ? "حتى "+new Date(b.until).toLocaleDateString("ar") : "دائم")+(b.why ? " · "+b.why : "")+(b.vnum ? " · المقطع #"+b.vnum : "")+(b.noMsg ? " · بلا مراسلة" : ""), acts:[["رفع الحظر", async ()=>{ await f.ban(b.id, null); }], ["صفحته", ()=>PUB.open(b.id, b.name)]]})));
    if (k==="staff") return staff();
    if (k==="modlog") return modlog();
    if (k==="modchat") return modchat();
    if (k==="timing") return TIMING.open();
    if (k==="tpls") return window.qcDev && window.qcDev.open("القوالب");
    if (k==="sug") return window.qcDev && window.qcDev.open("اقتراح اليوم");
    if (k==="alfix") return window.qcDev && window.qcDev.open("مراجعة التقسيم");
    if (k==="addTpl") return (async ()=>{
      const D = window.qcDev; if (!D) return;
      const name = (prompt("اسم القالب الجديد (يراه الجميع):", "") || "").trim(); if (!name) return;
      const L = D.ids(), opts = ["في الأول"].concat(L.map(id=>"بعد «"+D.name(id)+"»"));
      const c = await ACT.choose("مكان القالب بين القوالب", opts); if (!c) return;
      const ok = await D.addCurrent(name, opts.indexOf(c)); if (ok !== false) tipToast("أُضيف «"+name+"» للجميع ✓");
    })();
    if (k==="contrib") return list("طلبات المساهمين", async ()=> (await f.contribs()).map(c=>({t:c.name||c.id, s:({wait:"ينتظر",ok:"مقبول",no:"مرفوض"}[c.state]||c.state)+" · "+ago2(c.at)+(c.note ? " · "+c.note : ""), tag:c.state==="wait" ? "ينتظر ردّك" : "", acts:[["قبول", async ()=>{ await f.contribSet(c.id, "ok"); await f.send(c.id, "قُبل طلبك للمساهمة في توقيت القرّاء ✓ تجد «ضبط توقيت القرّاء» في الإعدادات. جزاك الله خيراً.").catch(()=>{}); }], ["رفض", async ()=>{ await f.contribSet(c.id, "no"); }], ["مراسلته", ()=>chatPage(c.id, c.name||"مستخدم", true)], ["اجعله مشرفاً", ()=>staffEdit(c.id, c.name)]]})));
    if (k==="badges") return badges();
    if (k==="stats") return stats();
    if (k==="announce") return announce();
    if (k==="force") return force();
    if (k==="tpl"){ const d = q2("devRow"); if (d) d.click(); return; }
    if (k==="backup"){ const blob = new Blob([JSON.stringify({cfg:CFG, at:new Date().toISOString(), myTemplates:LS2.get("qc2_utpl", [])}, null, 2)], {type:"application/json"}); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "quran-chroma-backup-"+new Date().toISOString().slice(0,10)+".json"; a.click(); tipToast("نُزّلت النسخة الاحتياطية ✓"); }
  }
  /* قائمة عامة: صفوف بأزرار */
  function list(title, load){
    PAGE2.open(title, async r=>{
      const paint = async ()=>{ r.body.innerHTML = '<div class="hint" style="text-align:center;padding:20px 0">جاري التحميل…</div>'; let rows = []; try{ rows = await load(); }catch(e){ r.body.innerHTML = '<div class="hint" style="text-align:center">تعذّر التحميل (تحقق من الصلاحية والإنترنت)</div>'; return; }
        r.body.innerHTML = rows.length ? "" : '<div class="hint" style="text-align:center;padding:30px 0">لا شيء هنا الآن.</div>';
        for (const x of rows){ const c = document.createElement("div"); c.className = "hubCard"; c.innerHTML = '<div class="hcTop"><b></b>'+(x.tag ? '<span class="hcTag">'+esc2(x.tag)+'</span>' : '')+'</div><div class="hcSub"></div><div class="hcActs"></div>'; c.querySelector("b").textContent = x.t; c.querySelector(".hcSub").textContent = x.s||"";
          for (const [n, fn] of (x.acts||[])){ const b = document.createElement("button"); b.type = "button"; b.textContent = n; b.onclick = async ()=>{ b.disabled = true; try{ await fn(); tipToast("تم ✓"); if (/رفع|إظهار|قبول|رفض|حذف|عولج|أرشيف|تجاهل/.test(n)) paint(); }catch(e){ tipToast("تعذّر: "+String(e && e.message || e).slice(0,60)); } b.disabled = false; }; c.querySelector(".hcActs").appendChild(b); }
          r.body.appendChild(c); } };
      paint();
    });
  }
  function inbox(){
    const f = F();
    PAGE2.open("الرسائل", async r=>{
      r.body.innerHTML = '<label class="setSearch"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.6-4.6"/></svg><input type="search" placeholder="ابحث في الرسائل: كلمة أو اسم أو رقم"></label><div class="hint ibSum"></div><div class="tplCats ibF"></div><div class="ibList"></div>';
      let all = [], flt = "all";
      const F2 = [["all","الكل"],["wait","ينتظر ردّي"],["pv","شخصية"],["fw","حوّلها مشرف"],["contrib","طلبات المساهمة"]];
      const paint = ()=>{
        const q = r.body.querySelector("input").value.trim().toLowerCase();
        const cnt = k=> all.filter(t=> k==="all" || (k==="wait" && t.wait) || (k==="pv" && t.pv) || (k==="fw" && t.fw) || (k==="contrib" && t.kind==="contrib")).length;
        r.body.querySelector(".ibSum").textContent = toAr(all.length)+" محادثة · "+toAr(cnt("wait"))+" تنتظر ردّك";
        r.body.querySelector(".ibF").innerHTML = F2.map(([k, n])=>'<button type="button" data-k="'+k+'" class="'+(flt===k ? "on" : "")+'">'+n+(k!=="all" && cnt(k) ? " "+toAr(cnt(k)) : "")+'</button>').join("");
        r.body.querySelectorAll(".ibF button").forEach(b=>b.onclick = ()=>{ flt = b.dataset.k; paint(); });
        const L = r.body.querySelector(".ibList"); L.innerHTML = "";
        const rows = all.filter(t=> (flt==="all" || (flt==="wait" && t.wait) || (flt==="pv" && t.pv) || (flt==="fw" && t.fw) || (flt==="contrib" && t.kind==="contrib")) && (!q || (String(t.name||"")+" "+(t.num||"")+" "+(t.last||"")).toLowerCase().includes(q)));
        if (!rows.length) L.innerHTML = '<div class="hint" style="text-align:center;padding:30px 0">لا رسائل هنا.</div>';
        for (const t of rows){
          const late = t.wait && Date.now() - (t.at||0) > 86400000;
          const c = document.createElement("button"); c.type = "button"; c.className = "ibRow";
          c.innerHTML = '<span class="ibAv" data-ava="'+esc2(t.id||"")+'">'+esc2(REEL2.ini(t.name))+'</span><span class="ibTx"><span class="ibTop"><b></b><small>'+ago2(t.at)+'</small></span><span class="ibLast"></span><small class="ibMeta">'+(t.num ? "رقمه: "+esc2(t.num)+" · " : "")+toAr(t.n||1)+' رسالة</small>'+(late ? '<small class="ibLate">ينتظر منذ أكثر من يوم</small>' : '')+(t.pv ? '<small class="ibPv">شخصية: لك وحدك</small>' : '')+(t.fw ? '<small class="ibFw">حوّلها مشرف إليك</small>' : '')+'</span>'+(t.wait ? '<span class="ibWait">ينتظر ردّك</span>' : '');
          c.querySelector(".ibTop b").textContent = t.name || "مستخدم"; c.querySelector(".ibLast").textContent = t.last || "";
          c.onclick = ()=>chatPage(t.id, t.name||"مستخدم", true);
          L.appendChild(c);
        }
      };
      r.body.querySelector("input").addEventListener("input", paint);
      try{ all = await f.inbox(); }catch(e){ r.body.querySelector(".ibList").innerHTML = '<div class="hint" style="text-align:center">تعذّر التحميل</div>'; return; }
      paint();
      r.act.innerHTML = '<button type="button" aria-label="تحديث"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg></button>';
      r.act.firstChild.onclick = async ()=>{ all = await f.inbox(); paint(); };
    });
  }
  function reports(){
    const f = F();
    PAGE2.open("البلاغات", async r=>{
      r.body.innerHTML = '<div class="tplCats rpT"></div><div class="rpList"></div>';
      let all = [], tab = "new";
      const T = [["new","البلاغات"],["done","عولجت"],["arch","الأرشيف"]];
      const paint = ()=>{
        r.body.querySelector(".rpT").innerHTML = T.map(([k, n])=>'<button type="button" data-k="'+k+'" class="'+(tab===k ? "on" : "")+'">'+n+" "+toAr(all.filter(x=>(x.state||"new")===k).length)+'</button>').join("");
        r.body.querySelectorAll(".rpT button").forEach(b=>b.onclick = ()=>{ tab = b.dataset.k; paint(); });
        const L = r.body.querySelector(".rpList"); L.innerHTML = "";
        const rows = all.filter(x=>(x.state||"new")===tab);
        if (!rows.length) L.innerHTML = '<div class="hint" style="text-align:center;padding:30px 0">لا بلاغات هنا.</div>';
        for (const x of rows){
          const c = document.createElement("div"); c.className = "hubCard rp";
          const nRep = all.filter(y=>y.v===x.v).length; // كم بلاغاً على هذا المقطع نفسه
          c.innerHTML = '<div class="hcTop"><span class="hcTag red">'+(x.kind==="pic" ? "صورة حساب" : "مقطع رقم "+toAr(x.num||0))+(nRep > 1 ? " · "+toAr(nRep)+" بلاغات" : "")+'</span><small>'+ago2(x.at)+'</small></div><div class="hcSub"></div><div class="hcActs"></div>';
          c.querySelector(".hcSub").textContent = "السبب: "+(x.why||"—");
          const A = [["فتح المقطع", async ()=>{ const v = await f.videoById(x.v); if (v) VIEW1.open(Object.assign({}, v, {hidden:false})); else tipToast("حُذف المقطع"); }],
            ["احذف المقطع (إخفاء)", async ()=>{ await f.setHidden(x.v, true); await f.reportSet(x.id, {state:"done", res:"hidden", by2:f.uid()}); }],
            ["احظر صاحبه", async ()=>{ const v = await f.videoById(x.v); if (v) await banFlow(v.uid, v.author); }],
            ["احظر بلاغاته", async ()=>{ if (x.by) await f.ban(x.by, {noReport:true, why:"بلاغات كثيرة", name:"مبلّغ"}); }],
            ["عولج", async ()=>{ await f.reportSet(x.id, {state:"done", by2:f.uid()}); }],
            ["إلى الأرشيف", async ()=>{ await f.reportSet(x.id, {state:"arch"}); }]];
          for (const [n, fn] of A){ const b = document.createElement("button"); b.type = "button"; b.textContent = n; b.onclick = async ()=>{ b.disabled = true; try{ await fn(); all = await f.reports(); paint(); }catch(e){ tipToast("تعذّر"); } b.disabled = false; }; c.querySelector(".hcActs").appendChild(b); }
          L.appendChild(c);
        }
      };
      try{ all = await f.reports(); }catch(e){ r.body.querySelector(".rpList").innerHTML = '<div class="hint" style="text-align:center">تعذّر التحميل</div>'; return; }
      paint();
    });
  }
  async function banFlow(tu, name){
    if (typeof BAN3!=="undefined") return BAN3.flow(tu, name); // 5.3: تحذير، وأنواع الحظر الأربعة (الحساب أو الجهاز × النشر أو التطبيق)
    const f = F(); if (!tu) return;
    const c = await ACT.choose("حظر «"+(name||"المستخدم")+"»", ["إيقاف يوم واحد", "إيقاف أسبوع", "إيقاف شهر", "حظر دائم عن النشر", "إيقاف مراسلته للمطوّر"]);
    if (!c) return;
    const d = 86400000, o = {name:name||"", why:c};
    if (/يوم/.test(c)) o.until = Date.now() + d; else if (/أسبوع/.test(c)) o.until = Date.now() + 7*d; else if (/شهر/.test(c)) o.until = Date.now() + 30*d; else if (/مراسلته/.test(c)) o.noMsg = true;
    try{ await f.ban(tu, o); tipToast("تم ✓"); }catch(e){ tipToast("تعذّر الحظر"); }
  }
  async function userMenu(tu, name){
    const f = F(), items = [];
    if (f.can("msgs")) items.push(["mail", "مراسلته", ()=>chatPage(tu, name||"مستخدم", true), "green"]);
    items.push(["person", "صفحته", ()=>PUB.open(tu, name), "brown"]);
    if (f.can("badges")) items.push(["star", "توثيقه أو منحه وساماً", async ()=>{ const b = await ACT.choose("الشارة", ["موثّق", "مساهم في التوقيت", "ناشر مميز", "إزالة الشارة"]); if (b) await f.setBadge(tu, b==="إزالة الشارة" ? "" : b); }, "gold"]);
    if (f.can("ban")) items.push(["flag", "حظر أو إيقاف", ()=>banFlow(tu, name), "red"]);
    if (f.isAdmin()) items.push(["shield", "اجعله مشرفاً", ()=>staffEdit(tu, name), "green"]);
    if (f.can("msgs")) items.push(["chat", "اجعل محادثته شخصية (لك وحدك)", ()=>f.threadMeta(tu, {pv:true}), "blue"], ["chat", "حوّلها إلى المطوّر", ()=>f.threadMeta(tu, {fw:true}), "orange"]);
    ACT.open(items, name);
  }
  function staff(){
    const f = F();
    list("المشرفون وصلاحياتهم", async ()=>{
      const L = await f.staffList();
      const rows = L.map(s=>({t:(s.name||s.id)+(s.off ? " — موقوف" : ""), s:Object.keys(s.perms||{}).filter(k=>s.perms[k]).map(k=>(f.PERMS.find(p=>p[0]===k)||[k,k])[1]).join("، ") || "بلا صلاحيات", acts:[["الصلاحيات", ()=>staffEdit(s.id, s.name)], [s.off ? "إعادته" : "إيقافه", async ()=>{ await f.staffSet(s.id, {off:!s.off}); }], ["إزالته", async ()=>{ if (confirm("إزالة المشرف؟")) await f.staffDel(s.id); }]]}));
      rows.unshift({t:"＋ إضافة مشرف", s:"ابحث برقمه أو اسمه كما في صفحته", acts:[["بحث وإضافة", async ()=>{ const q = prompt("رقم الشخص أو اسمه:"); if (!q) return; const us = await f.findUser(q); if (!us.length){ tipToast("لم أجده — تأكد من الرقم"); return; } const u = us[0]; staffEdit(u.id, u.name); }]]});
      return rows;
    });
  }
  function staffEdit(tu, name){
    const f = F();
    PAGE2.open("صلاحيات "+(name||"المشرف"), async r=>{
      let cur = {}; try{ const L = await f.staffList(); const s = L.find(x=>x.id===tu); cur = (s && s.perms) || {}; }catch(e){}
      r.body.innerHTML = '<div class="hint q2g" style="margin:0 2px 10px">اختر قالباً جاهزاً أو شغّل الصلاحيات واحدة واحدة.</div><div class="tplCats stT">'+Object.keys(f.PERM_TPL).map(k=>'<button type="button" data-t="'+esc2(k)+'">'+esc2(k)+'</button>').join("")+'</div><div class="setGroup stG"></div><button type="button" class="btn primary stSave" style="margin-top:14px">حفظ الصلاحيات</button>';
      const G = r.body.querySelector(".stG");
      const paint = ()=>{ G.innerHTML = f.PERMS.map(([k, n])=>'<div class="setRow sw"><span class="tx"><b>'+n+'</b>'+((f.PERM_HELP||{})[k] ? '<small>'+f.PERM_HELP[k]+'</small>' : '')+'</span><input type="checkbox" data-k="'+k+'"'+(cur[k] ? " checked" : "")+'></div>').join(""); G.querySelectorAll("input").forEach(i=>i.onchange = ()=>{ cur[i.dataset.k] = i.checked; }); };
      paint();
      r.body.querySelectorAll(".stT button").forEach(b=>b.onclick = ()=>{ cur = {}; for (const k of f.PERM_TPL[b.dataset.t]) cur[k] = true; paint(); });
      r.body.querySelector(".stSave").onclick = async ()=>{ try{ await f.staffSet(tu, {perms:cur, name:name||"", off:false}); tipToast("حُفظت الصلاحيات ✓"); r.close(); }catch(e){ tipToast("تعذّر الحفظ"); } };
    });
  }
  function modlog(){
    const f = F();
    PAGE2.open("سجلّ المشرفين", async r=>{
      r.body.innerHTML = '<label class="setSearch"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.6-4.6"/></svg><input type="search" placeholder="ابحث باسم المشرف أو العمل"></label><div class="lgList"></div>';
      let all = []; try{ all = await f.modlog(); }catch(e){}
      const paint = ()=>{ const q = r.body.querySelector("input").value.trim(); const L = r.body.querySelector(".lgList"); L.innerHTML = "";
        const rows = all.filter(x=>!q || (x.name+" "+x.act+" "+x.target).includes(q));
        if (!rows.length) L.innerHTML = '<div class="hint" style="text-align:center;padding:30px 0">لا شيء في السجلّ.</div>';
        for (const x of rows){ const d = document.createElement("div"); d.className = "lgRow"; d.innerHTML = '<b></b><span></span><small>'+ago2(x.at)+'</small>'; d.querySelector("b").textContent = x.name||"—"; d.querySelector("span").textContent = x.act+(x.target ? " — "+x.target : ""); L.appendChild(d); } };
      r.body.querySelector("input").addEventListener("input", paint); paint();
      // إحصائيات كل مشرف
      const by = {}; all.forEach(x=>{ by[x.name||"—"] = (by[x.name||"—"]||0) + 1; });
      const top = Object.entries(by).sort((a, b)=>b[1]-a[1]).slice(0, 6);
      if (top.length) r.body.insertAdjacentHTML("afterbegin", '<div class="lgStats">'+top.map(([n, c])=>'<span><b>'+toAr(c)+'</b>'+esc2(n)+'</span>').join("")+'</div>');
    });
  }
  function modchat(){
    const f = F();
    PAGE2.open("رسائل المشرفين", r=>{
      r.body.classList.add("chatBody"); r.body.innerHTML = '<div class="chatList"></div>';
      const bar = document.createElement("div"); bar.className = "chatBar"; bar.innerHTML = '<textarea rows="1" placeholder="اكتب للمشرفين…"></textarea><button type="button">➤</button>'; r.pg.appendChild(bar);
      const L = r.body.querySelector(".chatList"), ta = bar.querySelector("textarea");
      const load = async ()=>{ let ms = []; try{ ms = await f.modchat(); }catch(e){} L.innerHTML = ms.length ? "" : '<div class="hint" style="text-align:center;padding:30px 0">ابدأ الحديث مع المشرفين.</div>'; for (const m of ms){ const mine = m.by===f.uid(); const d = document.createElement("div"); d.className = "msg"+(mine ? " me" : ""); d.innerHTML = '<small>'+esc2((m.role==="dev" ? "المطوّر · " : "")+(m.name||""))+'</small><div class="bub"></div><span class="t">'+ago2(m.at)+'</span>'; d.querySelector(".bub").textContent = m.t; L.appendChild(d); } r.body.scrollTop = r.body.scrollHeight; };
      bar.querySelector("button").onclick = async ()=>{ const t = ta.value.trim(); if (!t) return; ta.value = ""; try{ await f.modsay(t); load(); }catch(e){ tipToast("تعذّر الإرسال"); } };
      load();
    });
  }
  function badges(){
    const f = F();
    list("الشارات وأصحابها", async ()=>{
      const L = await f.badged();
      const rows = L.map(u=>({t:(u.name||u.id), s:"الشارة: "+u.badge+(u.num ? " · رقمه "+u.num : ""), acts:[["تغيير", async ()=>{ const b = await ACT.choose("الشارة", ["موثّق", "مساهم في التوقيت", "ناشر مميز", "إزالة الشارة"]); if (b) await f.setBadge(u.id, b==="إزالة الشارة" ? "" : b); }], ["صفحته", ()=>PUB.open(u.id, u.name)]]}));
      rows.unshift({t:"＋ منح شارة", s:"ابحث برقم الشخص أو اسمه", acts:[["بحث", async ()=>{ const q = prompt("رقم الشخص أو اسمه:"); if (!q) return; const us = await f.findUser(q); if (!us.length){ tipToast("لم أجده"); return; } const b = await ACT.choose("الشارة لـ"+(us[0].name||""), ["موثّق", "مساهم في التوقيت", "ناشر مميز"]); if (b) await f.setBadge(us[0].id, b); }]]});
      return rows;
    });
  }
  function stats(){
    const f = F();
    PAGE2.open("الإحصائيات", async r=>{
      r.body.innerHTML = '<div class="hint" style="text-align:center;padding:20px 0">جاري الحساب…</div>';
      let s; try{ s = await f.stats(); }catch(e){ r.body.innerHTML = '<div class="hint">تعذّر</div>'; return; }
      // 5.3: اليوم والكل — صمّموا، حفظوا في هواتفهم، بصوتهم، نشروا (تُقرأ مرة واحدة عند فتح الصفحة)
      setTimeout(()=>{ try{ STATX3.fill(r.body); }catch(e){} }, 80);
      setTimeout(async ()=>{ try{ const bx = r.body.querySelector("#st3Box"); if (!bx) return; const dk = dayKey(new Date()), g = k=>getCount(k), t0 = new Date(); t0.setHours(0,0,0,0);
        const [m1, m0, o1, o0, s1, s0, p1, v0, p0] = await Promise.all([g("made-"+dk), g("made"), g("own-"+dk), g("own"), g("saves3-"+dk), g("saves3"), f.pubsSince ? f.pubsSince(t0.getTime()) : null, g("videos"), g("pubs")]);
        const nn = x=> x==null ? "—" : toAr(x), row = (a, b, c)=>'<div class="stR"><span>'+a+'</span><b><span style="color:#d9541e">'+nn(b)+'</span> <small style="font-weight:600;opacity:.6">اليوم ·</small> '+nn(c)+'</b></div>';
        bx.innerHTML = '<b class="stT2">التصميم والنشر</b>'+row("صمّموا مقطعاً", m1, Math.max(m0||0, v0||0))+row("حفظوا في هواتفهم", s1, s0)+row("صمّموا بصوت من عندهم", o1, o0)+row("نشروا للعامة", p1, s.vids)+'<div class="hint" style="margin:6px 2px 0">العدّ الجديد يبدأ من النسخة 5.3. الرقم الأول لليوم والثاني للكل.</div>'; }catch(e){} }, 50);
      const n = x=> x==null ? "—" : toAr(x);
      const box = (t, rows)=>'<div class="stBox"><b class="stT2">'+t+'</b>'+rows.map(([a, b, c])=>'<div class="stR"><span>'+a+'</span><b'+(c ? ' style="color:'+c+'"' : '')+'>'+b+'</b></div>').join("")+'</div>';
      r.body.innerHTML = '<div class="stBig"><small>كل التحميلات (أندرويد)</small><b>'+n(s.apk)+'</b></div>'
        + box("أصحاب الحسابات", [["كل من سجّل", n(s.users)], ["دخلوا اليوم", n(s.d1), "#2e8b57"], ["دخلوا هذا الأسبوع", n(s.d7)], ["دخلوا آخر 30 يوماً", n(s.d30)]])
        + box("سجّلوا حديثاً", [["اليوم", n(s.j1), "#d9541e"], ["هذا الأسبوع", n(s.j7)], ["آخر 30 يوماً", n(s.j30)]])
        + '<div class="stBox" id="st3Box"><b class="stT2">التصميم والنشر</b><div class="stR"><span>جاري الحساب…</span><b></b></div></div>'
        + '<div class="stBox" id="st3Dev"><b class="stT2">من أين دخلوا اليوم</b><div class="hint" style="padding:8px 2px">جاري التحميل…</div></div>'
        + '<div class="stBox" id="st3Geo"><b class="stT2">البلدان</b><div class="hint" style="padding:8px 2px">جاري التحميل…</div></div>'
        + '<div class="stBox" id="st3Tpl"><b class="stT2">أكثر القوالب استعمالاً</b><div class="hint" style="padding:8px 2px">جاري التحميل…</div></div>'
        + '<div class="stBox" id="st3Seen"><b class="stT2">دخلوا اليوم</b><div class="hint" style="padding:8px 2px">جاري التحميل…</div></div>'
        + '<div class="stBox" id="st3Top"><b class="stT2">أكثر الناشرين</b><div class="hint" style="padding:8px 2px">جاري التحميل…</div></div>'
        + box("المحتوى", [["المقاطع المنشورة", n(s.vids)], ["المشرفون", n(s.staff)], ["المساهمون في التوقيت", n(s.contrib)]])
        + '<div class="stBox"><b class="stT2">أحدث المسجّلين</b>'+(s.newest||[]).map(u=>{ AVA.know(u.id, u); return '<div class="stU"><span class="ibAv" data-ava="'+esc2(u.id||"")+'">'+esc2(REEL2.ini(u.name))+'</span><span class="tx"><b>'+esc2(u.name||"—")+(u.num ? " · "+esc2(u.num) : "")+'</b><small style="color:#d9541e">سجّل: '+(u.at ? ago2(u.at) : "—")+'</small><small style="color:#2e8b57">آخر اتصال: '+(u.seen ? ago2(u.seen) : "—")+'</small></span></div>'; }).join("")+'</div>';
    });
  }
  function announce(){
    const f = F();
    PAGE2.open("إعلان للجميع", async r=>{
      const a = (await f.announce()) || {};
      r.body.innerHTML = '<div class="hint q2g" style="margin:0 2px 10px">سطر قصير يظهر أعلى التطبيق لكل من يفتحه، ويغلقه كل شخص لنفسه.</div><textarea class="anT" maxlength="160" rows="3" placeholder="نص الإعلان"></textarea><small class="hint anC">0/160</small>'
        + '<label class="f">مدة بقائه</label><div class="tplCats anD">'+[["1","يوم"],["3","ثلاثة أيام"],["7","أسبوع"],["0","حتى أغلقه"]].map(([v, n])=>'<button type="button" data-v="'+v+'">'+n+'</button>').join("")+'</div>'
        + '<label class="f">متى يبدأ</label><div class="tplCats anS">'+[["0","الآن"],["1","غداً"],["2","بعد يومين"]].map(([v, n])=>'<button type="button" data-v="'+v+'">'+n+'</button>').join("")+'</div>'
        + '<div class="setGroup"><div class="setRow sw"><span class="tx"><b>الإعلان ظاهر</b></span><input type="checkbox" class="anOn"'+(a.on ? " checked" : "")+'></div></div><button type="button" class="btn primary anSave" style="margin-top:14px">حفظ</button>';
      const ta = r.body.querySelector(".anT"); ta.value = a.t || ""; const cnt = ()=>{ r.body.querySelector(".anC").textContent = toAr(ta.value.length)+"/160"; }; ta.oninput = cnt; cnt();
      let dur = "3", st = "0"; const pick = (sel, v, set)=>{ r.body.querySelectorAll(sel+" button").forEach(b=>{ b.classList.toggle("on", b.dataset.v===v); b.onclick = ()=>{ set(b.dataset.v); pick(sel, b.dataset.v, set); }; }); };
      pick(".anD", dur, v=>dur = v); pick(".anS", st, v=>st = v);
      r.body.querySelector(".anSave").onclick = async ()=>{ const on = r.body.querySelector(".anOn").checked, from = Date.now() + (+st)*86400000; try{ await f.setAnnounce(on && ta.value.trim() ? {on:true, t:ta.value.trim(), from, until: +dur ? from + (+dur)*86400000 : 0, id:Date.now()} : null); tipToast("حُفظ ✓"); r.close(); }catch(e){ tipToast("تعذّر الحفظ"); } };
    });
  }
  function force(){
    const f = F();
    PAGE2.open("التحديث الإجباري", async r=>{
      const m = (await f.appMeta()) || {};
      r.body.innerHTML = '<div class="hint q2g" style="margin:0 2px 10px">كل نسخة أقدم من الرقم الذي تكتبه هنا تُطالَب بالتحديث قبل أن تعمل. نسخة الموقع تتحدث وحدها، فهذا للتطبيقات المثبّتة.</div><label class="f">أقل إصدار مسموح</label><input type="text" class="fvV" dir="ltr" placeholder="مثال: 2.0"><label class="f">رسالة التحديث</label><input type="text" class="fvM" maxlength="120" placeholder="نسخة جديدة فيها تحسينات كثيرة — حدّث الآن"><label class="f">رابط التحديث (اختياري)</label><input type="text" class="fvU" dir="ltr" placeholder="https://…"><div class="setTitle" style="margin-top:16px">«قيّمنا» بعد أسبوع من الاستعمال</div><label class="f">رابط التطبيق في App Store</label><input type="text" class="fvI" dir="ltr" placeholder="https://apps.apple.com/app/id…"><label class="f">رابط التطبيق في Google Play</label><input type="text" class="fvA" dir="ltr" placeholder="https://play.google.com/store/apps/details?id=…"><div class="switch"><span>اعرض «قيّمنا» للمستخدمين (بعد نشر التطبيق في المتاجر)</span><input type="checkbox" class="fvR"></div><button type="button" class="btn primary fvS" style="margin-top:14px">حفظ</button><button type="button" class="btn fvX">إلغاء التحديث الإجباري</button><div class="hint">الإصدار الحالي: '+QC2.VERSION+'</div>';
      r.body.querySelector(".fvV").value = m.minVer || ""; r.body.querySelector(".fvM").value = m.msg || ""; r.body.querySelector(".fvU").value = m.url || "";
      r.body.querySelector(".fvI").value = m.iosStore || ""; r.body.querySelector(".fvA").value = m.androidStore || ""; r.body.querySelector(".fvR").checked = !!m.rate;
      r.body.querySelector(".fvS").onclick = async ()=>{ try{ await f.setAppMeta({minVer:r.body.querySelector(".fvV").value.trim(), msg:r.body.querySelector(".fvM").value.trim(), url:r.body.querySelector(".fvU").value.trim(), iosStore:r.body.querySelector(".fvI").value.trim(), androidStore:r.body.querySelector(".fvA").value.trim(), rate:r.body.querySelector(".fvR").checked}); tipToast("حُفظ ✓"); }catch(e){ tipToast("تعذّر"); } };
      r.body.querySelector(".fvX").onclick = async ()=>{ try{ await f.setAppMeta({minVer:""}); tipToast("أُلغي ✓"); r.close(); }catch(e){ tipToast("تعذّر"); } };
    });
  }
  return {hub, open, userMenu, banFlow, staffEdit};
})();
QC2.devHub = MOD.hub;
QC2.isStaff = ()=>{ const f = FB2(); return !!(f && f.isStaff && f.isStaff()); };
/* رقم الإصدار على طريقة «تبيان القرآن» (طلبه بالاسم، 2026-12-22): السنة.الشهر.رقم الإصدار في ذلك الشهر.
   مثال: 2026.12.1 ثم 2026.12.2 …، وفي يناير يبدأ 2027.1.1. لا يُرجَع إلى 5.x ولا إلى 1.0.x.
   من هذا السطر تأخذ نسخة الأندرويد (build.yml) ونسخة الآيفون (chroma-ios.yml) رقمهما في المتجر، فلا يُكتب في مكان آخر. */
QC2.VERSION = "2026.12.101";
qcTry("ver2", ()=>{ const v = q2("verRow"); if (v){ const sm = v.querySelector("small"); if (sm) sm.textContent = QC2.VERSION; } });

/* ================== [١٤] ضبط توقيت القرّاء كلمة كلمة، والنشر للجميع ================== */
const TIMING = (function(){
  const K = "qc2_wt"; const local = LS2.get(K, {}); const remote = new Map(), asked = new Set();
  const key = ()=>{ try{ return recKey()+"|"+S.surah; }catch(e){ return ""; } };
  function get(k, ayah){ const L = local[k] && local[k]["a"+ayah]; if (L) return L; const R = remote.get(k); return R && R["a"+ayah] ? R["a"+ayah].w : null; }
  function covered(){ const k = key(); if (!k || S.audioMode!=="reciter") return false; for (let a=S.from; a<=S.to; a++) if (!get(k, a)) return false; return true; }
  async function fetchRemote(){
    const k = key(), F = FB2(); if (!k || !F || !F.getTiming || asked.has(k)) return; asked.add(k);
    const d = await F.getTiming(recKey(), S.surah); if (!d) return; remote.set(k, d);
    // إن كانت آيات المشروع الحالي بلا توقيت ووصل توقيتها: يُعاد التجهيز مرة واحدة
    if (project && project.base && project.base.some(b=>b.kind==="ayah" && (!b.wt || b.wtM) && get(k, b.num))){ invalidate(); try{ paintSum(true); }catch(e){} }
  }
  // التوقيت المنشور أو المحفوظ يُطبَّق على الآيات قبل التقسيم، فيعمل التلوين والتقسيم الدقيق معه
  qcTry("wtApply", ()=>{
    const _aa = attachAlign;
    attachAlign = async function(items){
      try{ const k = key();
        for (const it of items){ if (it.kind!=="ayah" || (it.wt && !it.wtM)) continue; const w = get(k, it.num); if (!w) continue; const n = realCount(wordsOf(it.verse)); if (w.length!==n) continue;
          const b0 = it.b0!=null ? it.b0 : it.start; // ما ضُبط باليد مقدَّم على القياس
          it.wt = w.map(x=>[clamp(b0 + x[0], it.start, it.end), clamp(b0 + x[1], it.start, it.end)]); it.wtUser = true; delete it.wtr; delete it.wtM; }
      }catch(e){ console.warn(e); }
      return _aa.apply(this, arguments);
    };
    window.addEventListener("qc2fb", fetchRemote);
    setInterval(()=>{ if (document.body.dataset.tab==="p-ayat") fetchRemote().catch(()=>{}); }, 2500);
  });
  /* ================== [v4.3] استوديو ضبط التوقيت: موجة صوت القارئ في الأسفل تمشي مع التلاوة، وعلامة لكل كلمة تُسحب باليد،
     نقر مع التلاوة أو تعديل كلمة كلمة (أبكر/أتأخّر)، تراجع وإعادة، تغيير القارئ والسورة والآيات من الصفحة نفسها، وحالة كل آية، وسجلّ يُسترجع منه ================== */
  const HK = "qc2_wtHist", hist = LS2.get(HK, []);
  function histAdd(o){ hist.unshift(Object.assign({at:Date.now()}, o)); if (hist.length > 80) hist.length = 80; LS2.set(HK, hist); }
  async function open(){
    let pr; try{ pr = await prepare(); }catch(e){ showError(e); return; }
    if (!pr.base){ tipToast("اختر قارئاً من القائمة أولاً"); return; }
    const F = FB2(), canPub = ()=> !!(F && F.isContrib && F.isContrib());
    PAGE2.open("ضبط توقيت القارئ", r=>{
      r.pg.classList.add("wt3Pg");
      let ayahs = [], idx = 0, marks = [], undo = [], redo = [], dirty = false, sel = -1, mode = "edit", tap = null, raf = 0, alive = true;
      let v0 = 0, v1 = 1, zoom = 1, cvW = 0, cvH = 0, drag = null, k = key();
      r.body.innerHTML =
        '<div class="wt3Tip">اسحب العلامات على الموجة حتى تطابق بداية كل كلمة صوتَ القارئ، أو اختر «النقر مع التلاوة» واضغط عند بداية كل كلمة.</div>'
        + '<div class="wt3Pick"><label class="wt3Sel"><small>القارئ</small><select class="wtRecS"></select></label><label class="wt3Sel"><small>السورة</small><select class="wtSurS"></select></label>'
        + '<label class="wt3Sel sm"><small>من</small><select class="wtFromS"></select></label><label class="wt3Sel sm"><small>إلى</small><select class="wtToS"></select></label></div>'
        + '<div class="wt3Ay"></div>'
        + '<div class="wt3St"></div>'
        + '<div class="wt3Words"></div>'
        + '<div class="wt3Mode"><button type="button" data-m="edit" class="on">التعديل باليد</button><button type="button" data-m="tap">النقر مع التلاوة</button></div>'
        + '<div class="wt3Edit"><div class="wt3Nudge"><button type="button" data-n="-0.05">أبكر</button><span class="wt3Cur">اختر كلمة</span><button type="button" data-n="0.05">أتأخّر</button></div></div>'
        + '<button type="button" class="wt3Tap" hidden>ابدأ</button>'
        + '<div class="wt3Save"><button type="button" class="btn" data-a="save">احفظ على جهازي</button><button type="button" class="btn pri" data-a="pub">انشر للجميع</button></div>';
      // اللوحة السفلية الثابتة: الموجة والتشغيل (مثل المذكرات الصوتية)
      const dock = document.createElement("div"); dock.className = "wt3Dock";
      dock.innerHTML = '<div class="wt3Wave"><canvas></canvas><div class="wt3Time"></div></div>'
        + '<div class="wt3Ctl"><button type="button" data-c="undo" aria-label="تراجع">'+svgL("reply")+'</button><button type="button" data-c="zo" aria-label="تصغير">−</button>'
        + '<button type="button" data-c="back" aria-label="من أول الآية"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.6 6.2v11.6c0 .8-.9 1.3-1.6.8L8.4 13a1.2 1.2 0 0 1 0-2l7.6-5.6c.7-.5 1.6 0 1.6.8zM6.4 5.5c.7 0 1.2.5 1.2 1.2v10.6a1.2 1.2 0 1 1-2.4 0V6.7c0-.7.5-1.2 1.2-1.2z"/></svg></button>'
        + '<button type="button" data-c="play" class="wt3Play" aria-label="تشغيل"></button>'
        + '<button type="button" data-c="next" aria-label="الآية التالية"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.4 6.2v11.6c0 .8.9 1.3 1.6.8l7.6-5.6a1.2 1.2 0 0 0 0-2L8 5.4c-.7-.5-1.6 0-1.6.8zM17.6 5.5c-.7 0-1.2.5-1.2 1.2v10.6a1.2 1.2 0 1 0 2.4 0V6.7c0-.7-.5-1.2-1.2-1.2z"/></svg></button>'
        + '<button type="button" data-c="zi" aria-label="تكبير">+</button><button type="button" data-c="redo" aria-label="إعادة" class="flip">'+svgL("reply")+'</button></div>';
      r.pg.appendChild(dock);
      const $b = sel2=> r.body.querySelector(sel2), cv = dock.querySelector("canvas"), g = cv.getContext("2d");
      const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.6v12.8c0 .8.9 1.3 1.6.9l10-6.4c.6-.4.6-1.3 0-1.7l-10-6.4C8.9 4.3 8 4.8 8 5.6z"/></svg>';
      const PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6.2" y="5" width="4.2" height="14" rx="1.4"/><rect x="13.6" y="5" width="4.2" height="14" rx="1.4"/></svg>';
      // ---- الاختيارات: القارئ والسورة والمدى، من عناصر المحرر نفسها فلا يختلف شيء
      function fillPick(){
        const rs = $b(".wtRecS"), src = document.getElementById("reciter"); rs.innerHTML = src ? src.innerHTML : ""; if (src) rs.value = src.value;
        const ss = $b(".wtSurS"), su = document.getElementById("surah"); ss.innerHTML = su ? su.innerHTML : ""; ss.value = String(S.surah);
        const mx = AYAH_COUNTS[S.surah-1], o = n=>'<option value="'+n+'">'+n+'</option>'; let h = ""; for (let i=1;i<=mx;i++) h += o(i);
        $b(".wtFromS").innerHTML = h; $b(".wtToS").innerHTML = h; $b(".wtFromS").value = String(S.from); $b(".wtToS").value = String(S.to);
      }
      const reload = async (keepNum)=>{ stop(); try{ pr = await prepare(); }catch(e){ showError(e); return; } k = key(); asked.delete(k); fetchRemote().then(()=>{ if (alive){ paintAy(); paintSt(); } }).catch(()=>{});
        ayahs = (pr.base||[]).filter(x=>x.kind==="ayah"); idx = Math.max(0, ayahs.findIndex(x=>x.num===keepNum)); fillPick(); loadAyah(); };
      const guard = async ()=>{ if (!dirty) return true; const c = await ACT.choose("لم تحفظ تعديل هذه الآية", ["احفظه على جهازي", "تجاهله"]); if (c==="احفظه على جهازي"){ doSave(); return true; } if (c==="تجاهله"){ dirty = false; return true; } return false; };
      $b(".wtRecS").onchange = async e=>{ const v = e.target.value; if (!await guard()){ fillPick(); return; } const src = document.getElementById("reciter"); src.value = v; src.dispatchEvent(new Event("change")); reload(ayahs[idx] && ayahs[idx].num); };
      $b(".wtSurS").onchange = async e=>{ const v = e.target.value; if (!await guard()){ fillPick(); return; } const su = document.getElementById("surah"); su.value = v; su.dispatchEvent(new Event("change")); reload(1); };
      $b(".wtFromS").onchange = $b(".wtToS").onchange = async ()=>{ if (!await guard()){ fillPick(); return; } let f = +$b(".wtFromS").value, t = +$b(".wtToS").value; if (t < f) t = f; if (t - f > 39) t = f + 39; setRange(f, t); reload(f); };
      // ---- العلامات: بداية كل كلمة (زمن مطلق على مقطع التلاوة)
      const W = ()=>{ const b = ayahs[idx]; const ww = wordsOf(b.verse); return ww.slice(0, realCount(ww)); };
      const ref = b=> b.b0!=null ? b.b0 : b.start;
      function initMarks(){
        const b = ayahs[idx], n = W().length, saved = get(k, b.num);
        if (saved && saved.length===n) return saved.map(x=>ref(b) + x[0]);
        if (b.wt && b.wt.length===n) return b.wt.map(x=>x[0]);
        // بلا توقيت: تقسيم تقريبي على طول الكلمات، ثم تسحبه بيدك
        const L = W().map(w=>Math.max(2, w.replace(/[ً-ٰٟۖ-ۭ]/g, "").length)), tot = L.reduce((a,c)=>a+c, 0), d = Math.max(.1, b.end - b.start - .15);
        let acc = 0; return L.map(l=>{ const t = b.start + .08 + d*acc/tot; acc += l; return t; });
      }
      const relW = ()=>{ const b = ayahs[idx]; const z = ref(b), lo = Math.min(0, b.start - z); return marks.map((m, i)=>[Math.max(lo, m - z), Math.max(lo, (i+1 < marks.length ? marks[i+1] : b.end) - z)]); };
      const snap = ()=>{ undo.push(marks.slice()); if (undo.length > 60) undo.shift(); redo = []; };
      function loadAyah(){ const b = ayahs[idx]; if (!b) return; marks = initMarks(); undo = []; redo = []; dirty = false; sel = -1; tap = null;
        v0 = b.start - .3; v1 = b.end + .3; zoom = 1; paintAy(); paintWords(); paintSt(); paintCur(); fitCv(); draw(); }
      // ---- أرقام الآيات بحالها
      function stOf(num){ const R = remote.get(k), L = local[k] && local[k]["a"+num]; return L ? "mine" : (R && R["a"+num]) ? "pub" : (ayahs.find(x=>x.num===num)||{}).wt ? "auto" : "none"; }
      function paintAy(){
        $b(".wt3Ay").innerHTML = ayahs.map((b, i)=>'<button type="button" data-i="'+i+'" class="'+(i===idx ? "on " : "")+stOf(b.num)+'"><b>'+toAr(b.num)+'</b><i></i></button>').join("")
          + '<div class="wt3Leg"><span class="pub"><i></i>منشور للجميع</span><span class="mine"><i></i>على جهازك</span><span class="auto"><i></i>تلقائي</span><span class="none"><i></i>بلا توقيت</span></div>';
        $b(".wt3Ay").querySelectorAll("button").forEach(x=>x.onclick = async ()=>{ if (+x.dataset.i===idx) return; if (!await guard()) return; stop(); idx = +x.dataset.i; loadAyah(); x.scrollIntoView({inline:"center", block:"nearest", behavior:"smooth"}); });
        const on = $b(".wt3Ay .on"); if (on) on.scrollIntoView({inline:"center", block:"nearest"});
      }
      function paintSt(){
        const b = ayahs[idx]; if (!b) return; const R = remote.get(k), e = R && R["a"+b.num], st = stOf(b.num);
        $b(".wt3St").innerHTML = '<b>الآية '+toAr(b.num)+'</b> · '+(dirty ? '<span class="dirty">تعديل لم يُحفظ</span>' : st==="mine" ? "محفوظ على جهازك" : st==="pub" ? "منشور للجميع"+(e && e.name ? " — "+esc2(e.name) : "")+(e && e.at ? " "+ago2(e.at) : "") : st==="auto" ? "توقيت تلقائي من القارئ — تستطيع تحسينه" : "بلا توقيت بعد — اسحب العلامات أو انقر مع التلاوة");
        $b(".wt3Save [data-a=pub]").textContent = canPub() ? "انشر للجميع" : "اطلب صلاحية النشر";
      }
      function paintWords(hl){
        const ws = W(); $b(".wt3Words").innerHTML = ws.map((w, i)=>'<span data-i="'+i+'" class="'+(i===sel ? "sel " : "")+(i===hl ? "now " : "")+(tap && i < tap.n ? "done" : "")+'">'+esc2(w)+'</span>').join(" ");
        $b(".wt3Words").querySelectorAll("span").forEach(x=>x.onclick = ()=>{ const i = +x.dataset.i; sel = i; paintCur(); paintWords(); draw(); playFrom(marks[i] - .05); });
      }
      function paintCur(){ $b(".wt3Cur").textContent = sel < 0 ? "اختر كلمة أو علامة" : "الكلمة "+toAr(sel+1)+" · "+fmtD(marks[sel] - ayahs[idx].start); }
      // ---- التشغيل
      async function playFrom(t){ stop(); seekPos = Math.max(0, t); try{ await togglePlay(); }catch(e){} loop(); paintPlay(); }
      function stop(){ if (playing) stopPreview(); paintPlay(); }
      const paintPlay = ()=>{ dock.querySelector(".wt3Play").innerHTML = playing ? PAUSE : PLAY; };
      function loop(){ cancelAnimationFrame(raf); const f = ()=>{ if (!alive) return; const b = ayahs[idx]; if (!b) return; const t = tlNow();
          if (playing && t > b.end + .25 && !tap){ stop(); }
          // تبقى رأس التشغيل ظاهرة حين تكبّر الموجة
          if (playing && (t < v0 || t > v1)){ const w = v1 - v0; v0 = Math.max(b.start - .3, t - w*.3); v1 = v0 + w; }
          let hl = -1; for (let i=0;i<marks.length;i++) if (t >= marks[i]) hl = i; if (playing && hl !== r._hl){ r._hl = hl; paintWords(hl); }
          draw(); paintPlay(); if (playing) raf = requestAnimationFrame(f); else { r._hl = -1; paintWords(); } }; raf = requestAnimationFrame(f); }
      // ---- الموجة والعلامات (الزمن يجري من اليمين إلى اليسار مثل القراءة)
      function fitCv(){ const r0 = cv.parentNode.getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio||1); cvW = r0.width; cvH = r0.height; cv.width = Math.round(cvW*dpr); cv.height = Math.round(cvH*dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); }
      const X = t=> cvW - (t - v0) / (v1 - v0) * cvW, T = x=> v0 + (cvW - x) / cvW * (v1 - v0);
      const css = n=> getComputedStyle(document.documentElement).getPropertyValue(n).trim();
      function draw(){
        if (!cvW) return; const b = ayahs[idx]; if (!b) return; const pk = cxPeaks(); g.clearRect(0, 0, cvW, cvH);
        const acc = css("--accent") || "#8a5e24", tx = css("--text") || "#1f1b14", mid = cvH*.52, hh = cvH*.36, now = tlNow();
        // خارج الآية باهت
        g.fillStyle = "rgba(127,127,127,.08)"; const xa = X(b.start), xb = X(b.end); g.fillRect(xa, 0, cvW - xa, cvH); g.fillRect(0, 0, xb, cvH);
        if (pk){ const step = 4, R = 100; for (let x=1; x<cvW; x+=step){ const t0 = T(x+step), t1 = T(x); let m = 0; for (let i=Math.floor(t0*R); i<=Math.ceil(t1*R); i++) if (pk[i] > m) m = pk[i];
            const h = Math.max(1.5, m*hh); g.fillStyle = (playing && T(x) <= now) ? acc : "rgba(127,127,127,.55)"; g.beginPath(); g.roundRect ? g.roundRect(x, mid - h, 2.4, h*2, 1.2) : g.rect(x, mid - h, 2.4, h*2); g.fill(); } }
        // علامة كل كلمة: خط ومقبض برقمها
        g.font = "800 11px Tajawal, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
        marks.forEach((m, i)=>{ const x = X(m); if (x < -20 || x > cvW + 20) return; const on = i===sel || (drag && drag.i===i);
          g.strokeStyle = on ? acc : tx; g.globalAlpha = on ? 1 : .55; g.lineWidth = on ? 2 : 1.3; g.beginPath(); g.moveTo(x, 18); g.lineTo(x, cvH - 4); g.stroke(); g.globalAlpha = 1;
          g.fillStyle = on ? acc : "rgba(127,127,127,.9)"; g.beginPath(); g.arc(x, 11, 9.5, 0, 7); g.fill(); g.fillStyle = "#fff"; g.fillText(String(i+1), x, 11.5); });
        // رأس التشغيل
        const xp = X(now); if (xp >= 0 && xp <= cvW){ g.fillStyle = "#ff3b30"; g.fillRect(xp - 1, 0, 2, cvH); }
        dock.querySelector(".wt3Time").textContent = fmtD(Math.max(0, now - b.start)) + " / " + fmtD(b.end - b.start);
      }
      // السحب: علامة → تتحرك بين جارتيها، مكان فارغ → تحريك الموجة (إن كانت مكبّرة)، نقرة → تشغيل من هناك
      cv.style.touchAction = "none";
      cv.addEventListener("pointerdown", e=>{ const r0 = cv.getBoundingClientRect(), x = e.clientX - r0.left; let best = -1, bd = 22;
        marks.forEach((m, i)=>{ const d = Math.abs(X(m) - x); if (d < bd){ bd = d; best = i; } });
        drag = {x0:x, i:best, moved:false, v0, v1, t0:best >= 0 ? marks[best] : 0}; try{ cv.setPointerCapture(e.pointerId); }catch(z){}
        if (best >= 0){ sel = best; paintCur(); paintWords(); draw(); } });
      cv.addEventListener("pointermove", e=>{ if (!drag) return; const r0 = cv.getBoundingClientRect(), x = e.clientX - r0.left;
        if (!drag.moved && Math.abs(x - drag.x0) < 4) return; if (!drag.moved){ drag.moved = true; if (drag.i >= 0){ snap(); if (playing) stop(); } }
        if (drag.i >= 0){ const b = ayahs[idx], i = drag.i, lo = i > 0 ? marks[i-1] + .06 : b.start - .3, hi = i+1 < marks.length ? marks[i+1] - .06 : b.end - .05;
          const t = clamp(drag.t0 + (drag.x0 - x) / cvW * (v1 - v0), lo, hi); if (Math.abs(t - marks[i]) > .001){ marks[i] = t; dirty = true; paintCur(); paintSt(); } }
        else { const d = (x - drag.x0) / cvW * (drag.v1 - drag.v0); v0 = drag.v0 + d; v1 = drag.v1 + d; }
        draw(); });
      const up = ()=>{ const d = drag; drag = null; if (!d) return; if (!d.moved){ if (d.i >= 0){ playFrom(marks[d.i] - .05); } else { playFrom(T(d.x0)); } } else if (d.i >= 0){ vib2(4); } draw(); };
      cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", ()=>{ drag = null; draw(); });
      // تكبير بإصبعين أو بالأزرار
      const zoomBy = (f, ct)=>{ const b = ayahs[idx]; const full = (b.end - b.start) + .6, w = clamp((v1 - v0) / f, .6, full); ct = ct==null ? (v0 + v1)/2 : ct; v0 = ct - w/2; v1 = ct + w/2;
        if (v0 < b.start - .3){ v1 += (b.start - .3) - v0; v0 = b.start - .3; } if (v1 > b.end + .3){ v0 -= v1 - (b.end + .3); v1 = b.end + .3; } draw(); };
      cv.addEventListener("wheel", e=>{ e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.25 : .8, T(e.clientX - cv.getBoundingClientRect().left)); }, {passive:false});
      { const pts = new Map(); let d0 = 0; cv.addEventListener("pointerdown", e=>{ pts.set(e.pointerId, e.clientX); if (pts.size===2){ const [a1, a2] = [...pts.values()]; d0 = Math.abs(a1 - a2); drag = null; } });
        cv.addEventListener("pointermove", e=>{ if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e.clientX); if (pts.size===2 && d0 > 10){ const [a1, a2] = [...pts.values()], d = Math.abs(a1 - a2); if (Math.abs(d/d0 - 1) > .04){ zoomBy(d/d0); d0 = d; } } });
        const rm = e=>{ pts.delete(e.pointerId); }; cv.addEventListener("pointerup", rm); cv.addEventListener("pointercancel", rm); }
      // ---- الأزرار
      dock.querySelectorAll(".wt3Ctl button").forEach(x=>x.onclick = async ()=>{ const c = x.dataset.c, b = ayahs[idx]; vib2(4);
        if (c==="play"){ if (playing){ stop(); return; } let t = tlNow(); if (t < b.start - .3 || t > b.end) t = b.start - .1; playFrom(t); }
        if (c==="back"){ playFrom(b.start - .1); }
        if (c==="next"){ if (!await guard()) return; if (idx < ayahs.length - 1){ stop(); idx++; loadAyah(); } else tipToast("هذه آخر آية في المدى"); }
        if (c==="zi") zoomBy(1.6, playing ? tlNow() : (sel >= 0 ? marks[sel] : null)); if (c==="zo") zoomBy(1/1.6);
        if (c==="undo" && undo.length){ redo.push(marks.slice()); marks = undo.pop(); dirty = true; paintCur(); paintSt(); draw(); }
        if (c==="redo" && redo.length){ undo.push(marks.slice()); marks = redo.pop(); dirty = true; paintCur(); paintSt(); draw(); } });
      r.body.querySelectorAll(".wt3Nudge button").forEach(x=>x.onclick = ()=>{ if (sel < 0){ tipToast("اختر كلمة أولاً (اضغطها أو اضغط علامتها)"); return; }
        const b = ayahs[idx], i = sel, lo = i > 0 ? marks[i-1] + .06 : b.start - .3, hi = i+1 < marks.length ? marks[i+1] - .06 : b.end - .05;
        snap(); marks[i] = clamp(marks[i] + (+x.dataset.n), lo, hi); dirty = true; vib2(4); paintCur(); paintSt(); draw(); playFrom(marks[i] - .05); });
      // ---- النقر مع التلاوة
      r.body.querySelectorAll(".wt3Mode button").forEach(x=>x.onclick = ()=>{ mode = x.dataset.m; r.body.querySelectorAll(".wt3Mode button").forEach(y=>y.classList.toggle("on", y===x));
        $b(".wt3Edit").hidden = mode!=="edit"; $b(".wt3Tap").hidden = mode!=="tap"; tap = null; stop(); paintTap(); paintWords(); });
      const paintTap = ()=>{ const n = W().length; $b(".wt3Tap").textContent = !tap ? "ابدأ — ثم اضغط هنا عند بداية كل كلمة" : tap.n < n ? "الكلمة "+toAr(tap.n+1)+" من "+toAr(n) : "انتهت ✓"; };
      let starting = false;
      $b(".wt3Tap").onclick = async ()=>{ if (starting) return; const b = ayahs[idx], n = W().length;
        if (!tap){ starting = true; snap(); tap = {n:0, m:marks.slice()}; paintTap(); try{ await playFrom(b.start - .15); }finally{ starting = false; } return; }
        if (tap.n >= n) return; const t = tlNow(); tap.m[tap.n] = t; tap.n++; vib2(5);
        // ما بعدها يُزاح ليبقى الترتيب صحيحاً
        for (let i = tap.n; i < n; i++) if (tap.m[i] <= tap.m[i-1] + .06) tap.m[i] = Math.min(b.end - .05, tap.m[i-1] + .06);
        marks = tap.m.slice(); dirty = true; paintTap(); paintWords(); paintSt(); draw();
        if (tap.n === n) setTimeout(()=>{ stop(); tap = null; paintTap(); }, Math.max(300, (b.end - t)*1000 + 200)); };
      // ---- الحفظ والنشر
      function doSave(){ const b = ayahs[idx], w = relW(); local[k] = local[k] || {}; local[k]["a"+b.num] = w; LS2.set(K, local);
        histAdd({k, rec:(document.querySelector("#reciter option:checked")||{}).textContent||"", s:S.surah, a:b.num, w, kind:"save"}); dirty = false; invalidate(); try{ paintSum(true); }catch(e){} paintAy(); paintSt(); refresh(); }
      // بعد الحفظ يُعاد تجهيز التلاوة بالتوقيت الجديد، وتبقى الآية والعلامات كما هي
      function refresh(){ const num = ayahs[idx] && ayahs[idx].num; prepare().then(p=>{ if (!alive) return; pr = p; ayahs = (pr.base||[]).filter(x=>x.kind==="ayah"); const i = ayahs.findIndex(x=>x.num===num); if (i >= 0) idx = i; paintAy(); draw(); }).catch(()=>{}); }
      r.body.querySelectorAll(".wt3Save button").forEach(x=>x.onclick = async ()=>{ const b = ayahs[idx];
        if (x.dataset.a==="save"){ doSave(); vib2(8); tipToast("حُفظ توقيت الآية "+toAr(b.num)+" على جهازك ✓"); return; }
        if (!canPub()){ QC2.contribAsk && QC2.contribAsk(); return; }
        const w = relW(), recName = ((document.querySelector("#reciter option:checked")||{}).textContent||"").split(" — ")[0];
        try{ await F.putTiming(recKey(), S.surah, b.num, w, recName); const R = remote.get(k) || {}; R["a"+b.num] = {w, name:(F.user && F.user.displayName)||"", at:Date.now()}; remote.set(k, R);
          if (local[k]) delete local[k]["a"+b.num]; LS2.set(K, local); histAdd({k, rec:recName, s:S.surah, a:b.num, w, kind:"pub"}); dirty = false; invalidate(); try{ paintSum(true); }catch(e){} paintAy(); paintSt(); refresh(); vib2(12); tipToast("نُشر توقيت الآية "+toAr(b.num)+" للجميع ✓"); }
        catch(e){ tipToast("تعذّر النشر، تحقق من الإنترنت"); } });
      // ---- السجلّ: ما ضبطتَه ومتى، والرجوع إلى أي توقيت سابق
      r.act.innerHTML = '<button type="button" aria-label="السجلّ">'+svgL("timer")+'</button>';
      r.act.firstChild.onclick = ()=>{ const H = hist.filter(h=>h.k===k).slice(0, 30), R = remote.get(k) || {};
        const rows = H.map(h=>["timer", "الآية "+toAr(h.a)+" · "+(h.kind==="pub" ? "نشرتَه للجميع" : "حفظتَه على جهازك")+" · "+ago2(h.at), ()=>{ const i = ayahs.findIndex(x=>x.num===h.a);
            if (i < 0){ tipToast("الآية "+toAr(h.a)+" خارج المدى الحالي — غيّر «من/إلى» أولاً"); return; } stop(); idx = i; loadAyah(); const b = ayahs[idx]; snap(); marks = h.w.map(x=>b.start + x[0]); dirty = true; paintSt(); paintWords(); draw(); tipToast("رجع التوقيت السابق — احفظه أو انشره"); }, "gray"]);
        Object.keys(R).filter(x=>/^a\d+$/.test(x)).slice(0, 20).forEach(x=>{ const e = R[x]; if (e && e.name) rows.push(["person", "الآية "+toAr(+x.slice(1))+" · نشرها "+e.name+(e.at ? " "+ago2(e.at) : ""), ()=>{}, "green"]); });
        if (!rows.length){ tipToast("لا شيء في السجلّ بعد لهذا القارئ وهذه السورة"); return; } ACT.open(rows, "السجلّ"); };
      // ---- البداية
      const onRs = ()=>{ fitCv(); draw(); }; addEventListener("resize", onRs);
      r.onClose = ()=>{ alive = false; cancelAnimationFrame(raf); removeEventListener("resize", onRs); stop(); };
      ayahs = pr.base.filter(x=>x.kind==="ayah"); fillPick(); paintPlay(); paintTap();
      requestAnimationFrame(()=>{ loadAyah(); fetchRemote().then(()=>{ if (alive){ paintAy(); paintSt(); } }).catch(()=>{}); });
    }, {onClose:()=>{ if (playing) stopPreview(); }});
  }
  return {open, covered, key, get, fetchRemote};
})();
/* ================== [١٥] ساهم في توقيت القرّاء ================== */
QC2.contribAsk = async function(){
  const F = FB2();
  if (!F || !F.user){ WELC.open("سجّل الدخول أولاً، بضغطة واحدة بحساب Apple أو جوجل."); return; }
  if (F.isContrib && F.isContrib()){ TIMING.open(); return; }
  const st = F.contribState ? F.contribState() : "";
  if (st==="wait"){ tipToast("طلبك وصل وينتظر موافقة المطوّر — يصلك الردّ في «راسل المطوّر»"); return; }
  const note = prompt("ساهم في ضبط توقيت كلمات القرّاء ليقرأ الجميع بتلوين دقيق.\nاكتب نبذة قصيرة عنك (اختياري):", "");
  if (note===null) return;
  try{ await F.contribAsk(note); tipToast("وصل طلبك ✓ ويصلك الردّ في «راسل المطوّر»"); }catch(e){ tipToast("تعذّر إرسال الطلب"); }
};
QC2.timing = ()=>TIMING.open();
/* زر الضبط في الصفحة الرئيسية: يظهر إن لم يكن القارئ مؤقّتاً ولا موزوناً، ويختفي إن كان كذلك؛ و«التقسيم التلقائي» أخضر إن كان موزوناً */
qcTry("timingUI", ()=>{
  const timed = ()=> S.audioMode==="reciter" && (wtAvail() || TIMING.covered());
  const _ps = paintSum;
  paintSum = function(force){
    _ps(force);
    try{ const sum = q2("edSum"); if (!sum || document.body.dataset.tab!=="p-ayat") return;
      // لا يُعاد البناء كل ربع ثانية إن لم يتغيّر شيء (كان يحذف ويضيف بلا توقف)
      const want = S.audioMode!=="reciter" ? "" : (!wtAvail() && TIMING.covered()) ? "wtUser" : !wtAvail() ? "wtFix" : "";
      const has = sum.querySelector(".wtUser") ? "wtUser" : sum.querySelector(".wtFix") ? "wtFix" : "";
      if (want===has) return;
      sum.querySelectorAll(".wtUser,.wtFix").forEach(x=>x.remove());
      if (S.audioMode!=="reciter") return;
      if (!wtAvail() && TIMING.covered()){ const b = document.createElement("button"); b.type = "button"; b.className = "glass wtBadge wtUser"; b.textContent = "⏱ توقيت مضبوط ✓"; b.onclick = ()=>showBubble(b, "توقيت مضبوط ومراجع", "ضُبط توقيت كلمات هذه الآيات بهذا القارئ يدوياً، فالتلوين والتقسيم الذكي دقيقان."); sum.appendChild(b); }
      else if (!wtAvail()){ const b = document.createElement("button"); b.type = "button"; b.className = "glass wtFix"; b.textContent = "⏱ اضبط توقيت الكلمات"; b.onclick = ()=>TIMING.open(); sum.appendChild(b); }
    }catch(e){}
  };
  const mark = ()=>{ const b = cxActs.querySelector('button[data-a="smart"]'); if (!b) return; const on = timed() && S.autoSplit; b.classList.toggle("q2timed", on);
  };
  new MutationObserver(mark).observe(cxActs, {childList:true});
  setInterval(()=>{ try{ paintSum(false); }catch(e){} }, 3000);
});

/* ================== إعلان للجميع، والتحديث الإجباري، وإشعار الحظر ================== */
qcTry("announce", ()=>{
  const cmpV = (a, b)=>{ const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number); for (let i=0;i<Math.max(x.length, y.length);i++){ const d = (x[i]||0) - (y[i]||0); if (d) return d; } return 0; };
  async function run(){
    const F = FB2(); if (!F || !F.announce) return;
    const a = await F.announce(), now = Date.now();
    if (a && a.on && a.t && now >= (a.from||0) && (!a.until || now < a.until) && LS2.get("qc2_anx", 0)!==a.id && !q2("q2Ann")){
      const d = document.createElement("div"); d.id = "q2Ann"; d.className = "q2Ann"; d.innerHTML = '<span>'+svg2("mail")+'</span><p></p><button type="button" aria-label="إغلاق">✕</button>'; d.querySelector("p").textContent = a.t;
      d.querySelector("button").onclick = ()=>{ LS2.set("qc2_anx", a.id); d.remove(); }; document.body.appendChild(d); requestAnimationFrame(()=>d.classList.add("show"));
    }
    const m = await F.appMeta();
    if (m && m.minVer && cmpV(QC2.VERSION, m.minVer) < 0 && !q2("q2Force")){
      const d = document.createElement("div"); d.id = "q2Force"; d.className = "q2Force"; d.innerHTML = '<div><img alt="" src="icon-192.png"><b>تحديث جديد</b><p></p><a class="btn primary" target="_blank" rel="noopener">حدّث الآن</a></div>';
      d.querySelector("p").textContent = m.msg || "نزلت نسخة جديدة من «القرآن كروما». حدّث التطبيق لتكمل."; const l = d.querySelector("a"); l.href = m.url || ((window.QC_SITE || (location.origin + location.pathname)) + "?r=" + Date.now()); document.body.appendChild(d);
    }
  }
  window.addEventListener("qc2fb", ()=>setTimeout(run, 800));
});

/* الإعدادات: صفوف التوقيت والمساهمة */
qcTry("settingsTiming", ()=>{
  const add = ()=>{
    const sec = [...document.querySelectorAll("#set2 .set2Sec")].find(s=>/المحتوى|القرّاء والتنزيل/.test(s.querySelector(".setTitle").__ar||s.querySelector(".setTitle").textContent)); if (!sec || sec.querySelector('[data-q2="timing"]')) return;
    const grp = sec.querySelector(".set2Grp");
    const mk = (k, c, t, s, fn, id)=>{ const b = document.createElement("button"); b.type = "button"; b.className = "setRow set2Row"; b.dataset.q2 = id; b.dataset.kw = t+" توقيت كلمات قارئ مساهم ضبط"; b.innerHTML = tile2(k, c)+'<span class="tx"><b>'+t+'</b><small>'+s+'</small></span><span class="chev">‹</span>'; b.onclick = fn; grp.appendChild(b); };
    mk("timer", "teal", "ضبط توقيت القرّاء", "اضبط كلمات القارئ لتتلوّن وتنقسم بدقة", ()=>TIMING.open(), "timing");
    mk("hands", "purple", "ساهم في توقيت القرّاء", "اطلب أن تنشر توقيتك للجميع", ()=>QC2.contribAsk(), "contrib");
  };
  add(); const _p = QC2.paintSettings; if (_p) QC2.paintSettings = function(){ _p(); add(); };
  setInterval(add, 2000);
});

/* فتح مقطع مشارَك: chromaquran.com/?v=ID */
qcTry("openShared", ()=>{
  const id = new URLSearchParams(location.search).get("v"); if (!id || !/^[A-Za-z0-9_-]{6,40}$/.test(id)) return;
  let done = false;
  const go = async ()=>{ const f = window.QCFB; if (done || !f || !f.videoById) return; done = true;
    try{ history.replaceState(null, "", location.pathname); }catch(e){}
    try{ const v = await f.videoById(id); if (v && !v.hidden) VIEW1.open(v); else tipToast("هذا المقطع لم يعد متاحاً"); }catch(e){} };
  window.addEventListener("qc2fb", go); setTimeout(go, 2500); setTimeout(go, 6000);
});

/* ================== أيقونات المحرر بالرسم الخطّي الموحّد ================== */
qcTry("icons3", ()=>{
  const fix = ()=> document.querySelectorAll(".edStrip button[data-t]").forEach(b=>{ const i = b.querySelector("i"); const k = b.dataset.t; if (i && (ICF[k] || ICL[k]) && !i.querySelector("svg.f")) i.innerHTML = ICF[k] ? svgF(k) : svgL(k); });
  fix(); setTimeout(fix, 800); setTimeout(fix, 2500);
});

/* ================== فقاعة شريط التنقل: دائرة تنزلق تحت الأيقونة المختارة مثل «تبيان القرآن» ================== */
qcTry("navBubble", ()=>{
  const nav = q2("tabs"); if (!nav) return;
  // مكان الفقاعة يحسبه navLens وحده (كان حسابان يتنازعان فتنزاح الفقاعة عن الأيقونة)
  const place = ()=>{ if (typeof window.qcNavLens==="function" && !nav.classList.contains("drag")) window.qcNavLens(); };
  nav.querySelectorAll("button").forEach(b=>new MutationObserver(()=>requestAnimationFrame(place)).observe(b, {attributes:true, attributeFilter:["class"]}));
  addEventListener("resize", place); setTimeout(place, 300);
});

/* ================== الصفحة الشخصية مثل «تبيان القرآن» وأجمل: غلاف، اسم بخط الرقعة، أرقام حقيقية، تبويبات تُسحب ================== */
const PIC = (function(){
  const K = "qc2_picpend";
  const pend = ()=> LS2.get(K, null);
  async function flow(kind){
    const F = FB2();
    if (!F || !F.user){ WELC.open("سجّل الدخول لتضع صورتك."); return; }
    let left = 2; try{ left = await F.picLeft(); }catch(e){}
    if (left < 0){ tipToast("أُوقف تغيير الصور في حسابك لتكرار المخالفة"); return; }
    if (left === 0){ tipToast("استعملت تغييريك اليوم، جرّب غداً"); return; }
    const staff = F.isStaff && F.isStaff();
    PAGE2.open(kind==="cover" ? "خلفية صفحتك" : "صورتك", r=>{
      r.body.innerHTML = '<div class="picRules"><div class="prIc">'+svgL(kind==="cover" ? "image" : "camera")+'</div><h3>شروط الصورة</h3>'
        + '<ol><li>بلا ذوات الأرواح (إنسان أو حيوان أو طير، حقيقية أو مرسومة). تصلح المناظر والسماء والبحر والزخارف والخطوط والمصاحف.</li>'
        + '<li>لا عري ولا ما يخالف الأدب والشرع، ولا رموز دينية مخالفة كالصليب.</li>'
        + '<li>'+(staff ? 'تظهر صورتك فوراً لأنك من المشرفين.' : 'كل صورة تُراجَع قبل أن تظهر للناس (من خمس ساعات إلى يوم). لك تغييران في اليوم (بقي لك '+toAr(left)+')، ومن رُفضت صوره ثلاث مرات متتالية أُوقف عن الصور.')+'</li></ol>'
        + '<label class="prOk"><input type="checkbox"><span>قرأت الشروط وألتزم بها</span></label>'
        + '<button type="button" class="btn primary prPick" disabled>اختر '+(kind==="cover" ? "الخلفية" : "الصورة")+'</button><input type="file" accept="image/*" hidden></div>';
      const cb = r.body.querySelector(".prOk input"), pk = r.body.querySelector(".prPick"), fi = r.body.querySelector('input[type=file]');
      cb.onchange = ()=>{ pk.disabled = !cb.checked; };
      pk.onclick = ()=> fi.click();
      fi.onchange = ()=>{
        const f = fi.files && fi.files[0]; if (!f) return;
        const im = new Image();
        im.onload = async ()=>{
          const c = document.createElement("canvas"), g = c.getContext("2d");
          if (kind==="cover"){ const W = 1080, H = 400; c.width = W; c.height = H; const sc = Math.max(W/im.width, H/im.height), w = im.width*sc, h = im.height*sc; g.drawImage(im, (W-w)/2, (H-h)/2, w, h); }
          else { const S = 320; c.width = c.height = S; const m = Math.min(im.width, im.height); g.drawImage(im, (im.width-m)/2, (im.height-m)/2, m, m, 0, 0, S, S); }
          URL.revokeObjectURL(im.src);
          const img = c.toDataURL("image/jpeg", kind==="cover" ? 0.7 : 0.78);
          pk.disabled = true; pk.textContent = "جارٍ الرفع…";
          try{
            const res = await F.picSubmit(kind, img);
            if (res==="live"){ PROF[kind] = img; saveProf(); LS2.set(K, null); tipToast("تم ✓"); }
            else { LS2.set(K, {kind, img, at:Date.now()}); tipToast("أُرسلت للمراجعة — قد تأخذ من خمس ساعات إلى يوم، وتظهر للناس بعد قبولها"); }
            r.close(); vib2(8); paintProfile();
          }catch(e){ const m = String(e && e.message || e); tipToast(m==="limit" ? "استعملت تغييريك اليوم" : m==="blocked" ? "أُوقف تغيير الصور في حسابك" : "تعذّر الرفع، تحقق من الإنترنت"); pk.disabled = false; pk.textContent = "اختر مرة أخرى"; }
        };
        im.src = URL.createObjectURL(f);
      };
    });
  }
  function choose(){
    const items = [["camera", "تغيير صورة الدائرة", ()=>flow("photo"), "gold"], ["image", "تغيير خلفية الصفحة", ()=>flow("cover"), "blue"]];
    ACT.open(items, "صورتك وخلفيتك");
  }
  return {flow, choose, pend, K};
})();
QC2.picFlow = PIC.flow;

qcTry("profile3", ()=>{
  const P = q2("p-profile"); if (!P) return;
  P.classList.add("pf3");
  const hero = P.querySelector(".pfHero"), av = q2("pfAv");
  // الغلاف والصورة على حافته
  const head = document.createElement("div"); head.className = "pf3Head";
  head.innerHTML = '<div class="pf3Cover"><span class="pf3Mark">كروما</span></div><div class="pf3AvW"><button type="button" class="pf3Cam" aria-label="تغيير الصورة">'+svgL("camera")+'</button></div>';
  hero.insertBefore(head, hero.firstChild);
  head.querySelector(".pf3AvW").insertBefore(av, head.querySelector(".pf3Cam"));
  head.querySelector(".pf3Cam").onclick = e=>{ e.stopPropagation(); PIC.choose(); };
  av.onclick = ()=> PIC.choose();
  head.querySelector(".pf3Cover").onclick = ()=>{ const F = FB2(); if (F && F.user) PIC.flow("cover"); };
  // سطر الانتظار، ثم الرقم وتاريخ العضوية في سطر واحد
  const pend = document.createElement("div"); pend.className = "pf3Pend"; q2("pfName").after(pend);
  const idb = q2("pfIdBtn"); const sub = document.createElement("div"); sub.className = "pf3Sub"; idb.after(sub); sub.appendChild(idb); const since = q2("pfSince"); if (since) sub.appendChild(since);
  const mail = q2("pfMail"); if (mail) mail.classList.add("pf3NoMail");
  // الأزرار: حرّر صفحتك + راسل المطوّر
  const acts = hero.querySelector(".pfActs");
  if (acts){ const sh = acts.querySelector(".pfShareBtn"); const cm = document.createElement("button"); cm.type = "button"; cm.className = "pf3Soft"; cm.innerHTML = svgL("mail")+"راسل المطوّر"; cm.onclick = ()=>QC2.contact && QC2.contact(); if (sh) sh.replaceWith(cm); else acts.appendChild(cm); }
  // الأرقام: مقاطع، إعجابات، مشاهدات، مشاركات
  const st = P.querySelector(".pfStats");
  st.innerHTML = '<div><b id="pfVids">0</b><span>مقاطع</span></div><div><b id="pfLikes">0</b><span>الإعجابات</span></div><div><b id="pfViews">0</b><span>المشاهدات</span></div><div><b id="pfShares">0</b><span>المشاركات</span></div><b id="pfDays" hidden></b><b id="pfPostsN" hidden></b>';
  // التبويبات: مقاطعي، أعجبني، المحفوظة، المسودّة
  const oldTabs = q2("pfTabs"); oldTabs.style.display = "none";
  const T = [["mine","grid","مقاطعي"],["likes","heart","أعجبني"],["saved","bookmark","المحفوظة"],["draft","draft","المسودّة"]];
  const bar = document.createElement("div"); bar.className = "pf3Tabs";
  bar.innerHTML = T.map(t=>'<button type="button" data-v="'+t[0]+'">'+svgL(t[1])+'<span>'+t[2]+'</span></button>').join("") + '<i class="pf3Ind"></i>';
  oldTabs.after(bar);
  const note = P.querySelector(".pfNote"); if (note) note.style.display = "none";
  const g = q2("pfGrid"), empty = q2("pfEmpty"), posts = q2("pfPosts");
  const box = document.createElement("div"); box.className = "pf3Box"; g.before(box); box.append(g, empty); posts.style.display = "none";
  let MY = [];
  function setTab(v, dir){
    pfMode = v; const i = T.findIndex(t=>t[0]===v);
    bar.querySelectorAll("button").forEach((b, k)=>b.classList.toggle("on", k===i));
    const ind = bar.querySelector(".pf3Ind"); ind.style.transform = "translateX("+(-i*100)+"%)";
    if (dir){ box.classList.remove("inL","inR"); void box.offsetWidth; box.classList.add(dir > 0 ? "inL" : "inR"); }
    render3();
  }
  bar.querySelectorAll("button").forEach((b, k)=> b.onclick = ()=>{ const cur = T.findIndex(t=>t[0]===pfMode); vib2(4); setTab(b.dataset.v, k - cur); });
  // السحب يميناً ويساراً بين التبويبات مثل إنستغرام
  let sx = null, sy = 0;
  box.addEventListener("touchstart", e=>{ sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, {passive:true});
  box.addEventListener("touchend", e=>{ if (sx==null) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null; if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy)*1.4) return; const cur = T.findIndex(t=>t[0]===pfMode); const nx = cur + (dx > 0 ? 1 : -1); if (nx < 0 || nx >= T.length) return; setTab(T[nx][0], dx > 0 ? 1 : -1); }, {passive:true});
  const fmtN = n=> REEL2.fmtN(n||0);
  function tile(v, i, list){
    const t = gridTile(v);
    t.querySelector(".gL") && t.querySelector(".gL").remove();
    t.insertAdjacentHTML("beforeend", '<span class="gS"><span>'+svgL("eye")+fmtN(v.views)+'</span><span>'+svgL("heart")+fmtN(v.likes)+'</span><span>'+svgL("share")+fmtN(v.shares)+'</span></span>');
    t.onclick = ()=> VIEWN.open(list, i);
    return t;
  }
  async function render3(){
    const F = FB2(), mode = pfMode;
    g.innerHTML = ""; g.className = "pfGrid pfGrid2"; empty.style.display = "none";
    const say = (t, btn)=>{ empty.style.display = ""; empty.innerHTML = '<div class="pf3Empty">'+esc2(t)+'</div>'; if (btn){ const b = document.createElement("button"); b.type = "button"; b.className = "btn primary"; b.style.marginTop = "12px"; b.textContent = btn[0]; b.onclick = btn[1]; empty.firstChild.appendChild(b); } };
    if (mode==="mine"){
      if (!F || !F.user){ say("سجّل الدخول لتظهر هنا مقاطعك المنشورة باسمك.", ["تسجيل الدخول", ()=>WELC.open("سجّل الدخول لتظهر هنا مقاطعك المنشورة باسمك.")]); return; }
      say("جاري التحميل…");
      try{ MY = await F.myPosts(); }catch(e){ say("تعذّر التحميل، تحقق من الإنترنت."); return; }
      if (pfMode!==mode) return;
      if (!MY.length){ say("لم تنشر مقطعاً بعد. ما تصنعه تجده في «المسودّة»، ومنه تنشره."); return; }
      empty.style.display = "none"; MY.forEach((v, i)=> g.appendChild(tile(v, i, MY)));
      paintStats(); return;
    }
    if (mode==="likes" || mode==="saved"){
      const ids = [...(mode==="saved" ? REEL2.saved : REEL2.liked)].reverse();
      if (!ids.length){ say(mode==="saved" ? "ما تحفظه بعلامة الحفظ تجده هنا، ولا يراه غيرك." : "ما يعجبك تجده هنا، ولا يراه غيرك."); return; }
      const known = new Map((FEED.items||[]).map(v=>[v.id, v])), L = [];
      for (const id of ids){ let v = known.get(id); if (!v && F && F.videoById){ try{ v = await F.videoById(id); }catch(e){} } if (pfMode!==mode) return; if (v && !v.hidden) L.push(v); }
      L.forEach((v, i)=> g.appendChild(tile(v, i, L))); if (!L.length) say("لا شيء هنا الآن."); return;
    }
    if (mode==="draft"){
      const list = (await libList()).filter(it=>!it.pubNum);
      if (pfMode!==mode) return;
      if (!list.length){ say("المسودّة: ما صمّمته ولم تنشره بعد يُحفظ هنا تلقائياً على جهازك.", ["اصنع مقطعاً", ()=>showTab("p-publish")]); return; }
      g.className = "pfGrid pfGrid2 drafts";
      for (const it of list){
        const t = document.createElement("button"); t.type = "button"; t.className = "gTile dTile";
        if (it.thumb) t.innerHTML = '<img alt="" src="'+esc2(it.thumb)+'">';
        t.insertAdjacentHTML("beforeend", '<span class="gT">'+esc2(it.cap||"")+'</span><span class="gS"><span>'+fmt(it.dur||0)+'</span>'+(it.pubState==="pending" ? '<span>يُنشر الآن…</span>' : '<span>'+svgL("draft")+'مسودّة</span>')+'</span>');
        t.onclick = ()=> libOpen(it); g.appendChild(t);
      }
      const h = document.createElement("div"); h.className = "hint q2g pf3Hint"; h.textContent = "افتح المقطع واضغط «نشر للمجتمع» لينتقل إلى «مقاطعي». تُحفظ المسودّات على هذا الجهاز (آخر 24)."; g.after(h); setTimeout(()=>{ if (pfMode!=="draft") h.remove(); }, 0);
      return;
    }
  }
  function paintStats(){
    const F = FB2();
    const set = (id, n)=>{ const el = q2(id); if (el) el.textContent = fmtN(n); };
    if (!F || !F.user){ set("pfVids", 0); set("pfLikes", 0); set("pfViews", 0); set("pfShares", 0); return; }
    const L = MY; set("pfVids", L.length); set("pfLikes", L.reduce((s, v)=>s + (v.likes||0), 0)); set("pfViews", L.reduce((s, v)=>s + (v.views||0), 0)); set("pfShares", L.reduce((s, v)=>s + (v.shares||0), 0));
  }
  renderPfGrid = render3;
  QC2.pfTab = setTab;
  // الرسم: الغلاف والصورة (المعتمدة، أو المنتظرة لصاحبها فقط) والاسم
  const _pp = paintProfile;
  paintProfile = function(){
    _pp.apply(this, arguments);
    const pd = PIC.pend(), cov = head.querySelector(".pf3Cover");
    const cover = pd && pd.kind==="cover" ? pd.img : PROF.cover;
    cov.style.backgroundImage = cover ? 'url("'+cover+'")' : ""; cov.classList.toggle("hasImg", !!cover);
    if (pd && pd.kind==="photo") q2("pfAv").innerHTML = '<img alt="" src="'+esc2(pd.img)+'">';
    pend.textContent = pd ? (pd.kind==="cover" ? "خلفيتك" : "صورتك")+" بانتظار المراجعة، ولا يراها غيرك الآن" : "";
    pend.style.display = pd ? "" : "none";
    const F = FB2(); head.querySelector(".pf3Cam").style.display = F && F.user ? "" : "none";
    paintStats();
  };
  // المزامنة: الصورة والخلفية المعتمدتان من الحساب، ونتيجة المراجعة
  const sync = async ()=>{
    const F = FB2(); if (!F || !F.user || !F.userDoc) return;
    try{
      const u = await F.userDoc(F.user.uid);
      if (u){ PROF.photo = u.photo || ""; PROF.cover = u.cover || ""; if (u.name && nmGood(u.name)) PROF.name = u.name; saveProf(); }
      const p = F.myPic ? await F.myPic() : null, pd = PIC.pend();
      if (pd && p && p.state!=="wait"){ LS2.set(PIC.K, null); if (p.state==="no") tipToast("لم تُقبل "+(pd.kind==="cover" ? "خلفيتك" : "صورتك")+(p.why ? ": "+p.why : "")); else tipToast("قُبلت "+(pd.kind==="cover" ? "خلفيتك" : "صورتك")+" ✓"); }
      paintProfile();
    }catch(e){}
  };
  addEventListener("qc2fb", sync); addEventListener("qc2me", sync);
  // ⋯: نُقلت المشاركة إليه
  const more = P.querySelector('.pfTop button[aria-label="الخيارات"]');
  if (more){ const old = more.onclick; more.onclick = ()=>{ old && old(); setTimeout(()=>{ const L = document.querySelector(".actSheet .actList"); if (!L || L.querySelector(".shareMe")) return; const b = document.createElement("button"); b.type = "button"; b.className = "actRow shareMe"; b.innerHTML = tile2("share", "blue")+'<span>مشاركة صفحتي</span>'; b.onclick = async ()=>{ ACT.close(); const t = "صفحتي في «القرآن كروما»: "+pfDisp()+" — رقمي "+PROF.id; try{ if (navigator.share) await navigator.share({title:"القرآن كروما", text:t, url:"https://chromaquran.com/"}); else { await navigator.clipboard.writeText(t); tipToast("تم النسخ ✓"); } }catch(e){} }; L.insertBefore(b, L.children[1] || null); }, 30); }; }
  const tn = P.querySelector(".pfTop b"); if (tn) tn.id = "pfTopName";
  setTab("mine");
});
/* عرض مقاطع متتالية بملء الشاشة (من الصفحة الشخصية): تقليب للأعلى والأسفل */
const VIEWN = {open(list, idx){ PAGE2.open("", r=>{ r.pg.classList.add("dark1", "feedN"); const f = document.createElement("div"); f.className = "feedN"; list.forEach(v=>{ const a = REEL2.build(v); f.appendChild(a); }); r.body.appendChild(f); requestAnimationFrame(()=>{ const a = f.children[idx]; if (a) f.scrollTop = a.offsetTop; }); }); }};

/* ================== المقاطع مثل تيك توك وإنستغرام ويوتيوب ==================
   خلفية مموّهة من ألوان المقطع نفسه، سحب أفقي لصفحة الناشر، صفحة القارئ وصفحة الخلفية، ضغط مطوّل بمعاينة صغيرة،
   متابعة القرّاء والمصمّمين وتبويب «المتابعة»، الإشعارات، التحدّي، «استعمل هذا القالب»، وتجهيز المقاطع التالية مسبقاً. */
const REEL3 = (function(){
  const F = ()=>window.QCFB || null;
  const me = ()=>{ const f = F(); return f && f.user ? f.user.uid : null; };
  const recKey2 = r => String(r||"").trim();
  const needLogin = msg => { try{ WELC.open(msg || "سجّل الدخول أولاً"); }catch(e){ tipToast(msg || "سجّل الدخول أولاً"); } };

  /* ١) الخلفية المموّهة: لوحة صغيرة تُرسم من إطار المقطع، وتُكبَّر مموّهة خلفه */
  function blur(a, meta){
    const v = a.querySelector("video"); if (!v || a.querySelector(".rBlur")) return;
    const setAr = (w, h)=>{ if (!w || !h) return; a.classList.toggle("land", w/h > 0.72); a.style.setProperty("--ar", w+"/"+h); a.style.setProperty("--arn", (w/h).toFixed(4)); if (REELPLAY.active===a) REELPLAY.mode(a); };
    if (meta && +meta.w && +meta.h) setAr(+meta.w, +meta.h); // قبل التحميل: من مقاسه المحفوظ
    // صورة صغيرة جداً من إطار المقطع تُكبَّر فتصير ضبابية وحدها، بلا تمويه ثقيل يبطئ التقليب
    const c = document.createElement("canvas"); c.className = "rBlur"; c.width = 36; c.height = 64; a.insertBefore(c, v);
    const t = document.createElement("canvas"); t.width = 5; t.height = 9; // تصغير شديد ثم تكبير ناعم = ضباب بلا كلفة
    const g = c.getContext("2d"), gt = t.getContext("2d"); g.imageSmoothingQuality = "high";
    const paint = ()=>{ if (v.readyState >= 2){ try{ gt.drawImage(v, 0, 0, t.width, t.height); g.drawImage(t, 0, 0, c.width, c.height); g.fillStyle = "rgba(0,0,0,.38)"; g.fillRect(0, 0, c.width, c.height); a.classList.add("hasBlur"); }catch(e){} } };
    v.addEventListener("loadeddata", paint); v.addEventListener("seeked", paint);
    v.addEventListener("loadedmetadata", ()=>setAr(v.videoWidth, v.videoHeight));
    let iv = 0;
    v.addEventListener("playing", ()=>{ clearInterval(iv); paint(); iv = setInterval(()=>{ if (v.paused || !a.isConnected){ clearInterval(iv); return; } paint(); }, 4000); });
    v.addEventListener("pause", ()=>clearInterval(iv));
  }
  /* ٢) السحب أفقياً على المقطع يفتح صفحة الناشر */
  function swipe(a, v){
    const tap = a.querySelector(".rTap"); if (!tap) return;
    let x0 = 0, y0 = 0, t0 = 0, on = false;
    a.addEventListener("pointerdown", e=>{ if (e.target!==tap) return; x0 = e.clientX; y0 = e.clientY; t0 = Date.now(); on = true; }, true);
    a.addEventListener("pointercancel", ()=>{ on = false; }, true);
    a.addEventListener("pointerup", e=>{
      if (!on) return; on = false;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (Math.abs(dx) > 70 && Math.abs(dy) < 60 && Date.now() - t0 < 800){
        e.stopPropagation(); hap("select");
        // من اليسار إلى اليمين: صفحة ناشر المقطع (مثل تيك توك). من اليمين إلى اليسار: الصفحة المجاورة من الشريط السفلي، بالترتيب ثم من الأول
        if (dx > 0) PUB.open(v.uid, v.author);
        else { const tabs = [...document.querySelectorAll("#tabs button[data-p]")].filter(b=>b.offsetParent!==null), i = tabs.findIndex(b=>b.dataset.p==="p-reels"), nx = tabs[(i + 1) % tabs.length];
          if (nx){ try{ window.qcNavLens && navLive && navLive(nx); }catch(x){} window.__swDir = "pgR"; showTab(nx.dataset.p); } }
      }
    }, true);
  }
  /* ٣) المتابعة: زر + على صورة الناشر */
  async function followPlus(a, v){
    const av = a.querySelector(".rAv"); if (!av || !v.uid) return;
    const f = F(); if (f && f.user && f.user.uid===v.uid) return;
    const plus = document.createElement("span"); plus.className = "rPlus"; plus.innerHTML = svgL("plus"); av.appendChild(plus);
    try{ if (f && f.user && f.isFollowing && await f.isFollowing("u", v.uid)) plus.remove(); }catch(e){}
    plus.addEventListener("click", async e=>{
      e.stopPropagation(); const f = F();
      if (!f || !f.user) return needLogin("سجّل الدخول لتتابع المصمّمين");
      plus.classList.add("done"); plus.innerHTML = svgL("check"); hap("success");
      try{ await f.follow("u", v.uid, v.author, true); tipToast("تتابع «"+(v.author||"الناشر")+"» ✓"); setTimeout(()=>plus.remove(), 900); document.querySelectorAll('.reel2[data-uid="'+CSS.escape(v.uid)+'"] .rPlus').forEach(x=>x!==plus && x.remove()); }
      catch(x){ plus.classList.remove("done"); plus.innerHTML = svgL("plus"); tipToast("تعذّرت المتابعة، تحقق من الإنترنت"); }
    });
  }
  /* ٤) أسفل المقطع: القارئ يفتح صفحته، وأزرار: التحدّي، الخلفية، استعمل هذا القالب */
  function extras(a, v){
    a.dataset.uid = v.uid || "";
    const rr = a.querySelector(".rRec");
    if (rr && v.reciter){ rr.classList.add("link"); rr.setAttribute("role", "button"); rr.onclick = e=>{ e.stopPropagation(); REC.open(v.reciter); }; }
    const info = a.querySelector(".rInfo"); if (!info) return;
    const ch = document.createElement("div"); ch.className = "rChips";
    if (v.ch) ch.insertAdjacentHTML("beforeend", '<button type="button" class="rChip gold" data-x="ch">'+svgL("trophy")+'تحدّي</button>');
    if (v.bg) ch.insertAdjacentHTML("beforeend", '<button type="button" class="rChip" data-x="bg">'+svgL("image")+esc2(v.bgName || "الخلفية")+'</button>');
    const og = vSrc(v);
    if (og) ch.insertAdjacentHTML("beforeend", '<button type="button" class="rChip" data-x="from">'+svgL("apps")+'قالب '+esc2(og.a || ("#"+toAr(og.r)))+'</button>');
    if (v.tpl || v.surah) ch.insertAdjacentHTML("beforeend", '<button type="button" class="rChip tplUse" data-x="tpl">'+svgL("magic")+'استعمل هذا القالب'+(v.tplUses > 0 ? '<b class="tplN" title="عدد من استعملوا هذا القالب">'+toAr(v.tplUses)+'</b>' : '')+'</button>');
    // صاحب القالب الأصلي يرى من استعمل قالبه (طلبه 2026-12-22): تفتح صفحة كل المقاطع المصنوعة به
    if (!og && v.tplUses > 0 && v.num) ch.insertAdjacentHTML("beforeend", '<button type="button" class="rChip tplWho" data-x="who">'+svgL("apps")+'من استعمله<b class="tplN">'+toAr(v.tplUses)+'</b></button>');
    if (!ch.children.length) return;
    ch.onclick = e=>{ const b = e.target.closest("[data-x]"); if (!b) return; e.stopPropagation(); hap("tap"); const x = b.dataset.x;
      if (x==="ch") CHAL.open(); else if (x==="bg") BGV.open(v.bg, v.bgName); else if (x==="from") TPLV.open(og.r, og.a); else if (x==="who") TPLV.open(v.num, v.author); else TPLUSE.open(v); };
    info.appendChild(ch);
  }
  function enhance(a, v){ try{ blur(a, v); swipe(a, v); extras(a, v); followPlus(a, v); }catch(e){ console.warn("reel3", e); } return a; }

  /* ٥) تجهيز المقاطع كما في تيك توك: التالي كاملاً، والاثنان بعده بدايتهما فقط، والبعيد يُفرَّغ من الذاكرة (ويبقى إطاره المموّه) */
  /* المقطع الظاهر أولاً: لا يُحمَّل شيء معه حتى يبدأ هو (كان التالي والذي بعده يُحمَّلان معه كاملين فيقتسمون الشبكة معه
     ويتأخر ظهوره، ولهذا كان المقطع المفتوح من صفحة الناشر أسرع: هناك يُحمَّل وحده). بعد أن يبدأ يُجهَّز التالي كاملاً والذي بعده بدايته فقط */
  function windowAt(a){
    const all = [...document.querySelectorAll("#feed .reel2")], i = all.indexOf(a); if (i < 0) return;
    const cur = a.querySelector("video");
    all.forEach((x, j)=>{ const v = x.querySelector("video"); if (!v) return; const d = j - i;
      if (Math.abs(d) > 5 && v.src){ try{ v.pause(); }catch(e){} v.removeAttribute("src"); try{ v.load(); }catch(e){} }
      else if (d !== 0 && v.src && v.readyState < 3 && v.preload !== "none"){ v.preload = "none"; }   // ما لم يكتمل من الجيران ينتظر دوره
    });
    const next = ()=>{
      if (!a.isConnected || REELPLAY.active !== a) return;
      const now = [...document.querySelectorAll("#feed .reel2")], k = now.indexOf(a);
      const n1 = now[k+1] && now[k+1].querySelector("video"), n2 = now[k+2] && now[k+2].querySelector("video");
      if (n1){ n1.preload = "auto"; if (!n1.src && n1.dataset.src){ n1.src = n1.dataset.src; try{ n1.load(); }catch(e){} } }
      if (n2 && !n2.src && n2.dataset.src){ n2.preload = "metadata"; n2.src = n2.dataset.src; }
    };
    if (cur && !cur.paused && cur.readyState >= 3) next();
    else if (cur){ let done = false; const go = ()=>{ if (done) return; done = true; cur.removeEventListener("playing", go); next(); }; cur.addEventListener("playing", go); setTimeout(go, 9000); }
  }
  /* أول مقطع في الصفحة يُجهَّز من حين تُعرف القائمة، قبل أن يفتح المستخدم تبويب المقاطع، فيبدأ فور فتحه */
  function warm(){
    try{
      if (navigator.onLine === false) return;
      const a = document.querySelector("#feed .reel2"), v = a && a.querySelector("video");
      if (v && !v.src && v.dataset.src){ v.preload = "auto"; v.src = v.dataset.src; try{ v.load(); }catch(e){} }
    }catch(e){}
  }
  try{ const f = document.getElementById("feed"); let t = 0; if (f) new MutationObserver(()=>{ clearTimeout(t); t = setTimeout(warm, 500); }).observe(f, {childList:true}); setTimeout(warm, 1500); }catch(e){}
  return {enhance, windowAt, needLogin, recKey2};
})();

/* ===== الضغط المطوّل: معاينة صغيرة للمقطع وتحتها حفظ ومشاركة ونسخ الرابط (مثل الآيفون) ===== */
const REELCTX = (function(){
  let ov = null;
  function close(){ if (!ov) return; const o = ov; ov = null; o.classList.remove("show"); const v = o.querySelector("video"); try{ v.pause(); }catch(e){} setTimeout(()=>o.remove(), 260); }
  function open(v, a, url, where){
    close(); hap("select");
    const src = a.querySelector("video"), r = (+v.w && +v.h) ? v.w / v.h : 9/16, saved = REEL2.saved.has(v.id);
    ov = document.createElement("div"); ov.className = "ctxOv";
    ov.innerHTML = '<div class="ctxBox"><div class="ctxCard" style="aspect-ratio:'+r+'"><video muted playsinline loop autoplay></video></div><div class="ctxList glass"></div></div>';
    const vid = ov.querySelector("video"); vid.src = url; try{ vid.currentTime = src && src.currentTime || 0; }catch(e){} vid.play().catch(()=>{});
    const L = ov.querySelector(".ctxList");
    const rows = [
      [saved ? "bookmark" : "bookmark", saved ? "إزالة من المحفوظة" : "حفظ", ()=>{ const b = a.querySelector(".rSave"); b && b.click(); }],
      ["share", "مشاركة", ()=>REEL2.share(v, url, where)],
      ["link", "نسخ الرابط", async ()=>{ try{ await navigator.clipboard.writeText(REEL2.appLink(v)); const f = FB2(); f && f.bump && f.bump(v.id, "shares"); tipToast("تم نسخ الرابط ✓"); }catch(e){} }]
    ];
    if (v.tpl || v.surah) rows.push(["plus", "اصنع مقطعك", ()=>MAKE.open(v)]);
    if (v.tpl || v.surah) rows.push(["magic", "استعمل هذا القالب", ()=>TPLUSE.open(v)]);
    rows.push(["person", "صفحة الناشر", ()=>PUB.open(v.uid, v.author)], ["apps", "المزيد…", ()=>REEL2.menu(v, a, url, where)]);
    for (const [ic, t, fn] of rows){ const b = document.createElement("button"); b.type = "button"; b.className = "ctxRow"; b.innerHTML = '<span>'+esc2(t)+'</span>'+svgL(ic); b.onclick = e=>{ e.stopPropagation(); close(); hap("tap"); setTimeout(fn, 120); }; L.appendChild(b); }
    ov.addEventListener("click", e=>{ if (e.target===ov || e.target.classList.contains("ctxBox")) close(); });
    document.body.appendChild(ov); requestAnimationFrame(()=>ov && ov.classList.add("show"));
  }
  return {open, close};
})();

/* ===== صفحة القارئ: غلاف واسمه وعدد مقاطعه ومتابعته ===== */
const REC = (function(){
  function open(name){
    const f = F2(), key = REEL3.recKey2(name), short = String(name).split(" — ")[0];
    PAGE2.open(short, async r=>{
      r.body.innerHTML = '<div class="recHead"><div class="recCover"><span>'+svgL("rec")+'</span></div><h2></h2><div class="recSub hint"></div>'
        + '<div class="pfStats2"><div><b class="rv">…</b><span>مقطع بصوته</span></div><div><b class="rf">…</b><span>متابِع</span></div></div>'
        + '<button type="button" class="btn primary recFol">متابعة</button></div><div class="pfGrid2"></div>';
      r.body.querySelector("h2").textContent = short;
      const sub = String(name).split(" — ").slice(1).join(" — "); r.body.querySelector(".recSub").textContent = sub;
      if (!f) return;
      const fb = r.body.querySelector(".recFol");
      let on = false; try{ on = f.user ? await f.isFollowing("r", key) : false; }catch(e){}
      const paint = ()=>{ fb.textContent = on ? "✓ تتابعه" : "متابعة"; fb.classList.toggle("primary", !on); };
      paint();
      fb.onclick = async ()=>{ if (!f.user) return REEL3.needLogin("سجّل الدخول لتتابع القرّاء"); on = !on; paint(); hap(on ? "success" : "tap");
        try{ await f.follow("r", key, name, on); const c = r.body.querySelector(".rf"); c.textContent = toAr(Math.max(0, (+c.dataset.n||0) + (on ? 1 : -1))); c.dataset.n = Math.max(0, (+c.dataset.n||0) + (on ? 1 : -1)); }catch(e){ on = !on; paint(); tipToast("تعذّر، تحقق من الإنترنت"); } };
      const [list, fol] = await Promise.all([f.videosWhere("reciter", name).catch(()=>[]), f.followers("r", key).catch(()=>0)]);
      r.body.querySelector(".rv").textContent = toAr(list.length); const rf = r.body.querySelector(".rf"); rf.textContent = toAr(fol); rf.dataset.n = fol;
      const g = r.body.querySelector(".pfGrid2");
      if (!list.length) g.innerHTML = '<div class="hint" style="grid-column:1/-1;text-align:center;padding:24px 0">لا مقاطع منشورة بصوته بعد.</div>';
      for (const v of list) g.appendChild(gridTile(v));
    });
  }
  return {open};
})();
function F2(){ return window.QCFB || null; }

/* ===== مقاطع بالخلفية نفسها ===== */
const BGV = {open(tag, name){
  PAGE2.open(name ? "خلفية «"+name+"»" : "مقاطع بالخلفية نفسها", async r=>{
    r.body.innerHTML = '<div class="hint" style="text-align:center;margin:6px 0 12px">كل المقاطع التي صُمّمت بهذه الخلفية</div><div class="pfGrid2"></div>';
    const f = F2(); if (!f) return;
    const list = await f.videosWhere("bg", tag).catch(()=>[]), g = r.body.querySelector(".pfGrid2");
    if (!list.length) g.innerHTML = '<div class="hint" style="grid-column:1/-1;text-align:center;padding:24px 0">لا توجد مقاطع أخرى بها.</div>';
    for (const v of list) g.appendChild(gridTile(v));
  });
}};

/* ===== «استعمل هذا القالب»: نفس الخط والألوان والأحجام والترتيب لتغيّر الآيات فقط، أو حفظه في قوالبك ===== */
const TPLUSE = (function(){
  const FK = ["fVerse","fTafsir","fTrans"];
  const haveFont = f => !f || [...document.getElementById("fVerse").options, ...document.getElementById("fTafsir").options, ...document.getElementById("fTrans").options].some(o=>o.value===f);
  async function ensureFontsOf(tpl){
    const miss = [...new Set(FK.map(k=>tpl[k]).filter(f=>f && !haveFont(f)))];
    if (!miss.length) return true;
    const ok = await ACT.choose("هذا القالب يستعمل خطاً ليس عندك: «"+miss.join("»، «")+"». ننزّله الآن؟", ["نزّل الخط واستعمل القالب"]);
    if (!ok) return false;
    for (const f of miss){ try{ FONT2.add(f, "g"); }catch(e){} }
    try{ await Promise.race([Promise.all(miss.map(f=>document.fonts.load('40px "'+f+'"', "بسم الله Abc"))), sleep(5000)]); }catch(e){}
    tipToast("نُزّل الخط ✓"); return true;
  }
  /* عدّاد «كم استعمل هذا القالب»: يزيد مرة واحدة لكل جهاز لكل قالب، ويُحسب لصاحب القالب الأصلي أيضاً */
  function countUse(v){
    try{
      if (!v || !v.id || !v.tpl) return; const f = FB2(); if (!f || !f.tplUsed) return;
      if (f.user && f.user.uid===v.uid) return;                         // صاحب المقطع لا يُحسب لنفسه
      const og = vSrc(v), key = String((og && og.r) || v.num || v.id), seen = LS2.get("qc_tplUsed", []);
      if (seen.includes(key)) return; seen.push(key); LS2.set("qc_tplUsed", seen.slice(-300));
      f.tplUsed(v); v.tplUses = (v.tplUses||0) + 1;
    }catch(e){}
  }
  async function apply(v, keep){
    const t = v.tpl || {}; if (!(await ensureFontsOf(t))) return;
    countUse(v);
    const before = Object.assign({}, S);
    for (const k of TPL_KEYS) if (k in t && k in DEFAULTS && typeof t[k]===typeof DEFAULTS[k] && !["tafsir","trans"].includes(k)) S[k] = t[k];
    if (keep){ const id = TPL2.addUser("قالب #"+toAr(v.num||0)+(v.author ? " — "+v.author : ""), (()=>{ const o = {}; for (const k of TPL_KEYS) o[k] = S[k]; return o; })()); S.template = id; }
    saveSettings(); try{ syncUI(); }catch(e){} applyChange(before); try{ await ensureFonts(); }catch(e){} layoutCache.clear(); if (!playing) renderStill();
    try{ TPL2.paint(); }catch(e){}
    showTab("p-ayat"); hap("success");
    tipToast(keep ? "حُفظ في قوالبك واستُعمل ✓ — غيّر الآيات كما تحب" : "استُعمل القالب ✓ — غيّر الآيات كما تحب");
  }
  /* الخيار الثالث: ينسخ من المقطع ما تختاره ثم ينتقل إلى صفحة التصميم */
  async function copy(v, w){
    try{ REELPLAY.pauseAll(); }catch(e){}
    if (w.rec && v.reciter){
      const sel = document.getElementById("reciter"), nm = String(v.reciter||"").split(" — ")[0].trim();
      if (sel && nm){ const o = [...sel.options].find(o=>o.textContent.replace(/^★\s*/, "").trim().indexOf(nm)===0);
        if (o && sel.value!==o.value){ S.audioMode = "reciter"; sel.value = o.value; sel.dispatchEvent(new Event("change", {bubbles:true})); } }
    }
    if (w.ay && v.surah) pickRange(v.surah, vFrom(v) || 1, v.to || vFrom(v) || 1);
    if (w.tpl && v.tpl) await apply(v, false); else { showTab("p-ayat"); hap("success"); }
    const got = [w.rec && v.reciter ? "القارئ" : "", w.ay && v.surah ? "الآيات" : "", w.tpl && v.tpl ? "القالب" : ""].filter(Boolean);
    tipToast("نُسخ: " + got.join("، ") + " ✓ — عدّل ما تحب ثم «إنشاء»");
  }
  function open(v){
    if (!v || (!v.tpl && !v.surah)){ tipToast("هذا المقطع قديم، ليس معه قالبه ولا آياته"); return; }
    const items = v.tpl ? [["magic", "استعمله في تصميمي الآن", ()=>apply(v, false)], ["bookmark", "احفظه في قوالبي واستعمله", ()=>apply(v, true)]] : [];
    ACT.open(items, "قالب المقطع #"+toAr(v.num||0)+" — الخط والألوان والأحجام والترتيب");
    const sh = document.querySelector(".q2Sheet.actSheet"); if (!sh) return;
    const list = sh.querySelector(".actList"), has = {rec:!!v.reciter, ay:!!v.surah, tpl:!!v.tpl}, on = {rec:has.rec, ay:has.ay, tpl:has.tpl};
    // تعليمات أول مرة: تبقى حتى يغلقها المستخدم
    if (!LS2.get("qc_tuHint")){
      const h = document.createElement("div"); h.className = "tuHint";
      h.innerHTML = '<button type="button" aria-label="إغلاق">✕</button><b>ثلاث طرق لاستعمال هذا المقطع</b>'
        + '<p><i>استعمله في تصميمي:</i> يأخذ الخط والألوان والترتيب فقط، وتبقى آياتك وقارئك كما هي.</p>'
        + '<p><i>احفظه في قوالبي:</i> يبقى عندك في القوالب لتستعمله متى شئت.</p>'
        + '<p><i>انسخ المقطع:</i> ضع ✓ على ما تريد أخذه منه — القارئ والآيات والقالب — ثم ينتقل بك إلى صفحة التصميم.</p>';
      h.querySelector("button").onclick = ()=>{ LS2.set("qc_tuHint", "1"); h.remove(); };
      list.parentNode.insertBefore(h, list);
    }
    const box = document.createElement("div"); box.className = "tu3";
    const names = {rec:"القارئ", ay:"الآيات", tpl:"القالب"};
    box.innerHTML = '<div class="tu3T">'+tile2("copy", "gray")+'<span>انسخ المقطع إلى صفحة التصميم</span></div><div class="tu3C">'
      + ["rec","ay","tpl"].map(k=>'<button type="button" class="tu3k'+(on[k] ? " on" : "")+'" data-k="'+k+'"'+(has[k] ? "" : " disabled")+'><span class="ck">'+svgL("check")+'</span>'+names[k]+'</button>').join("")
      + '</div><button type="button" class="btn primary tu3Go">انسخ وانتقل</button>';
    const go = box.querySelector(".tu3Go");
    box.querySelector(".tu3C").onclick = e=>{ const b = e.target.closest(".tu3k"); if (!b || b.disabled) return; const k = b.dataset.k; on[k] = !on[k]; b.classList.toggle("on", on[k]); try{ hap("select"); }catch(x){} go.disabled = !(on.rec || on.ay || on.tpl); };
    go.onclick = ()=>{ const w = Object.assign({}, on); ACT.close(); setTimeout(()=>copy(v, w), 180); };
    list.appendChild(box);
  }
  return {open, apply, copy};
})();
/* تنزيل المقطع داخل التطبيق: دائرة تقدّم زجاجية، ثم يُحفظ في الصور أو يُشارَك — لا يُفتح متصفح ولا يظهر أي رابط */
const DLREEL = (function(){
  let ov = null, ctl = null;
  function ui(){
    if (ov) return ov;
    ov = document.createElement("div"); ov.className = "dlOv";
    ov.innerHTML = '<div class="dlCard"><svg viewBox="0 0 120 120" class="dlRing"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg"/></svg><b class="dlPct">0%</b><span class="dlTx">جاري تنزيل المقطع</span><button type="button" class="dlX">إلغاء</button></div>';
    document.body.appendChild(ov); ov.querySelector(".dlX").onclick = ()=>{ try{ ctl && ctl.abort(); }catch(e){} hide(); };
    return ov;
  }
  const set = p=>{ const o = ui(); o.querySelector(".fg").style.strokeDashoffset = String(326.7*(1 - p)); o.querySelector(".dlPct").textContent = Math.round(p*100)+"%"; };
  const hide = ()=>{ if (ov) ov.classList.remove("show"); };
  async function go(v, url){
    const o = ui(); set(0); o.querySelector(".dlTx").textContent = "جاري تنزيل المقطع"; requestAnimationFrame(()=>o.classList.add("show"));
    ctl = new AbortController();
    try{
      const r = await fetch(url, {signal:ctl.signal}); if (!r.ok) throw new Error("http "+r.status);
      const total = +r.headers.get("content-length") || 0, rd = r.body && r.body.getReader ? r.body.getReader() : null, parts = []; let got = 0;
      if (rd){ for (;;){ const {done, value} = await rd.read(); if (done) break; parts.push(value); got += value.length; if (total) set(Math.min(.99, got/total)); } }
      const blob = rd ? new Blob(parts, {type:"video/mp4"}) : await r.blob(); set(1);
      const name = "quran-chroma-"+(v.num||"")+".mp4";
      o.querySelector(".dlTx").textContent = "جاري الحفظ…";
      if (typeof NB!=="undefined" && NB || window.QCBridge){ await saveViaBridge(blob, name, "video/mp4"); }
      else {
        const file = new File([blob], name, {type:"video/mp4"});
        if (navigator.canShare && navigator.canShare({files:[file]})) await navigator.share({files:[file], title:name}).catch(()=>{});
        else { const u = URL.createObjectURL(blob), x = document.createElement("a"); x.href = u; x.download = name; document.body.appendChild(x); x.click(); x.remove(); setTimeout(()=>URL.revokeObjectURL(u), 30000); }
      }
      try{ FB2() && FB2().bump && FB2().bump(v.id, "shares"); }catch(e){}
      hide(); hap("success"); tipToast("نُزّل المقطع ✓");
    }catch(e){ hide(); if (e && e.name==="AbortError") return; hap("warning"); tipToast("تعذّر تنزيل المقطع — تحقق من الإنترنت"); }
  }
  return {go};
})();

/* «استعمل هذا المقطع»: يفتحه في المحرّر بآياته وقارئه وقالبه وخلفيته، فتضيف صوراً وتعدّل ثم تنزّله إلى هاتفك */
const USECLIP = {
  async open(v){
    if (!v || !v.surah){ tipToast("هذا المقطع ليس معه آياته"); return; }
    try{ REELPLAY.pauseAll(); }catch(e){}
    const sel = document.getElementById("reciter"), nm = String(v.reciter||"").split(" — ")[0].trim();
    if (sel && nm){ const o = [...sel.options].find(o=>o.textContent.replace(/^★\s*/, "").trim().indexOf(nm)===0);
      if (o && sel.value!==o.value){ S.audioMode = "reciter"; sel.value = o.value; sel.dispatchEvent(new Event("change", {bubbles:true})); } }
    if (v.bg && String(v.bg).indexOf("p:")===0){ try{ const p = BG_PRESETS.find(x=>x.id===String(v.bg).slice(2)); if (p) bgPresetUse(p); }catch(e){} }
    pickRange(v.surah, vFrom(v) || 1, v.to || vFrom(v) || 1);
    if (v.tpl) await TPLUSE.apply(v, false); else showTab("p-ayat");
    hap("success"); tipToast("فُتح المقطع في المحرّر ✓ — أضف صوراً وعدّل ما تحب، ثم «إنشاء» لتنزّله إلى هاتفك");
  }
};

/* ===== الإشعارات: إعجاب بمقاطعك، ومتابعة لك (مرتبة مثل «منتقيات الشعر») ===== */
const NTF = (function(){
  let unread = 0;
  const badges = new Set();
  function paintBadges(){ for (const b of badges){ if (!b.isConnected){ badges.delete(b); continue; } b.textContent = unread > 9 ? "9+" : toAr(unread); b.hidden = !unread; } }
  /* عدد الجديد: قراءة واحدة (عدّ)، مرة كل ثلاث ساعات على الأكثر أو عند الطلب — كما في «منتقيات الشعر» */
  async function poll(force){ const f = F2(); if (!f || !f.user) { unread = 0; paintBadges(); return; }
    try{ const k = "qc_ntf_"+f.user.uid, c = LS2.get(k, null); if (!force && c && Date.now() - c.at < 3*3600000){ unread = c.n; paintBadges(); return; }
      unread = f.unreadCount ? await f.unreadCount() : (await f.myNotifs()).filter(x=>!x.read).length; LS2.set(k, {at:Date.now(), n:unread}); paintBadges(); }catch(e){} }
  function bucket(t){ const d = new Date(t), n = new Date(), day = 86400000, start = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime(); if (t >= start) return "اليوم"; if (t >= start - day) return "أمس"; if (t >= start - 6*day) return "هذا الأسبوع"; return "أقدم"; }
  function open(){
    const f = F2();
    PAGE2.open("الإشعارات", async r=>{
      if (!f || !f.user){ r.body.innerHTML = '<div class="ntfEmpty">'+svgL("bell")+'<b>سجّل الدخول لترى إشعاراتك</b><span>يصلك إشعار حين يعجب أحدٌ بمقطعك أو يتابعك.</span></div>'; return; }
      r.body.innerHTML = '<div class="hint" style="text-align:center;padding:20px 0">…</div>';
      let list = []; try{ list = await f.myNotifs(); }catch(e){}
      if (!list.length){ r.body.innerHTML = '<div class="ntfEmpty">'+svgL("bell")+'<b>لا إشعارات بعد</b><span>يصلك إشعار حين يعجب أحدٌ بمقطعك أو يتابعك.</span></div>'; return; }
      r.body.innerHTML = ""; let last = "";
      let grp = null;
      for (const x of list){
        const b = bucket(x.at); if (b!==last){ last = b; r.body.insertAdjacentHTML("beforeend", '<div class="setTitle">'+b+'</div>'); grp = document.createElement("div"); grp.className = "setGroup ntfGroup"; r.body.appendChild(grp); }
        const row = document.createElement("button"); row.type = "button"; row.className = "ntfRow"+(x.read ? "" : " new");
        const txt = x.kind==="like" ? "أعجبه مقطعك"+(x.num ? " رقم "+toAr(x.num) : "") : x.kind==="tpl" ? "استعمل قالب مقطعك"+(x.num ? " رقم "+toAr(x.num) : "") : "بدأ يتابعك";
        row.innerHTML = '<span class="ntfAv" data-ava="'+esc2(x.from||"")+'">'+esc2(REEL2.ini(x.fromName))+'<i class="'+(x.kind==="like" ? "lk" : "fl")+'">'+(x.kind==="like" ? svg2("heart") : svgL("plus"))+'</i></span><span class="ntfTx"><b></b> '+txt+'<small>'+new Date(x.at).toLocaleTimeString("ar", {hour:"numeric", minute:"2-digit"})+'</small></span>';
        row.querySelector("b").textContent = x.fromName || "مستخدم";
        row.onclick = async ()=>{ hap("tap"); if ((x.kind==="like" || x.kind==="tpl") && x.vid){ try{ const v = await f.videoById(x.vid); if (v) VIEW1.open(v); }catch(e){} } else PUB.open(x.from, x.fromName); };
        grp.appendChild(row);
      }
      try{ await f.notifsRead(list); unread = 0; paintBadges(); LS2.set("qc_ntf_"+f.user.uid, {at:Date.now(), n:0}); }catch(e){}
    });
  }
  function badge(el){ const s = document.createElement("span"); s.className = "ntfBadge"; s.hidden = true; el.appendChild(s); badges.add(s); paintBadges(); }
  window.addEventListener("qcfb", ()=>setTimeout(poll, 1500));
  setInterval(()=>{ if (document.body.dataset.tab==="p-reels" && !document.hidden) poll(); }, 60000);
  return {open, poll, badge};
})();

/* ===== التحدّي: صفحة الآية المختارة، والأكثر إعجاباً أولاً ===== */
const CHAL = (function(){
  let cur = null;
  const left = c => { const ms = c.end - Date.now(); if (ms <= 0) return "انتهى"; const d = Math.floor(ms/86400000), h = Math.floor(ms%86400000/3600000); if (d===1) return "بقي يوم واحد"; if (d===2) return "بقي يومان"; if (d) return "بقي "+toAr(d)+(d<=10 ? " أيام" : " يوماً"); if (h===1) return "بقيت ساعة واحدة"; if (h===2) return "بقيت ساعتان"; return h ? "بقي "+toAr(h)+(h<=10 ? " ساعات" : " ساعة") : "ينتهي قريباً"; };
  const where = c => "سورة "+SURAH_NAMES[c.surah-1]+" · "+(c.to>c.from ? "الآيات "+toAr(c.from)+"–"+toAr(c.to) : "الآية "+toAr(c.from));
  async function active(){ const f = F2(); if (!f || !f.activeChallenge) return null; try{ cur = await f.activeChallenge(); }catch(e){ cur = null; } return cur; }
  function join(c){ S.surah = c.surah; S.from = c.from; S.to = c.to; saveSettings(); try{ syncUI(); }catch(e){} invalidate(); showTab("p-ayat"); tipToast("صمّم مقطعك لآيات التحدّي، ثم انشره ✓"); }
  function head(c){
    const h = document.createElement("article"); h.className = "reel reel2 chHead";
    h.innerHTML = '<div class="chIn">'+svgL("trophy")+'<small>التحدّي</small><h2></h2><div class="chW"></div><div class="chL"></div><p>صمّم مقطعاً لهذه الآيات بأسلوبك وانشره، والأكثر إعجاباً يظهر أولاً. اسحب للأعلى لترى المشاركات.</p><button type="button" class="btn primary">شارك في التحدّي</button></div>';
    h.querySelector("h2").textContent = c.title || "تحدّي الأسبوع"; h.querySelector(".chW").textContent = where(c); h.querySelector(".chL").textContent = left(c);
    h.querySelector("button").onclick = ()=>join(c);
    return h;
  }
  async function list(){ const c = cur || await active(); if (!c) return {c:null, vids:[]}; const vids = await F2().videosWhere("ch", c.id).catch(()=>[]); vids.sort((a,b)=>(b.likes||0)-(a.likes||0) || b.num-a.num); return {c, vids}; }
  function open(){ REELTABS.set("chal"); showTab("p-reels"); }
  return {active, head, list, open, where, left, get cur(){ return cur; }};
})();

/* ===== تبويبات أعلى المقاطع: «لك» و«المتابعة» و«التحدّي»، والإشعارات، والتصنيف ===== */
const REELTABS = (function(){
  let mode = "for", bar = null;
  async function render(m){
    const f = F2(), feed = q2("feed"), empty = q2("reelsEmpty");
    const show = (els, msg, sub)=>{ feed.innerHTML = ""; FEED.items = []; for (const x of els) feed.appendChild(x); const has = !!els.length; feed.style.display = has ? "" : "none"; empty.style.display = has ? "none" : ""; if (!has){ q2("reelsEmptyT").textContent = msg; q2("reelsEmptyD").textContent = sub || ""; } feed.scrollTop = 0; };
    if (m==="for"){ FEED.loaded = false; feed.innerHTML = ""; q2("reelsEmptyT").textContent = "جاري تحميل المقاطع…"; empty.style.display = ""; feed.style.display = "none"; loadFeed(); return; }
    if (m==="fol"){
      if (!f || !f.user) return show([], "سجّل الدخول لترى من تتابعهم", "تابع القرّاء والمصمّمين فتظهر مقاطعهم الجديدة هنا.");
      show([], "جاري التحميل…");
      let vids = []; try{ vids = REEL2.filterIds(await f.followingFeed()); }catch(e){}
      if (mode!=="fol") return;
      FEED.items = vids.slice();
      return show(vids.map(v=>REEL2.build(v)), "لا مقاطع ممن تتابعهم بعد", "اضغط + على صورة أي ناشر، أو افتح صفحة قارئ واضغط «متابعة».");
    }
    if (m==="chal"){
      show([], "جاري التحميل…");
      const {c, vids} = await CHAL.list(); if (mode!=="chal") return;
      if (!c) return show([], "لا يوجد تحدٍّ الآن", "يعلن المطوّر التحدّي القادم هنا إن شاء الله.");
      FEED.items = vids.slice();
      show([CHAL.head(c)].concat(vids.map(v=>REEL2.build(v))));
    }
  }
  function set(m){ if (!bar) return; mode = m; bar.querySelectorAll("[data-m]").forEach(b=>b.classList.toggle("on", b.dataset.m===m)); hap("select"); render(m); }
  async function build(){
    const rb = document.querySelector("#p-reels .reelsBar"); if (!rb || bar) return;
    bar = document.createElement("div"); bar.className = "rTabs";
    bar.innerHTML = '<button type="button" class="rIco rBell" aria-label="الإشعارات">'+svgL("bell")+'</button>'
      + '<div class="rTabsMid"><button type="button" data-m="fol">المتابعة</button><button type="button" data-m="for" class="on">لك</button><button type="button" data-m="chal" hidden>'+svgL("trophy")+'التحدّي</button></div>'
      + '<button type="button" class="rIco rFilt" aria-label="التصنيف">'+svgL("filter")+'</button>';
    rb.prepend(bar);
    bar.querySelectorAll("[data-m]").forEach(b=>b.onclick = ()=>set(b.dataset.m));
    const bell = bar.querySelector(".rBell"); NTF.badge(bell); bell.onclick = ()=>{ hap("tap"); NTF.open(); };
    bar.querySelector(".rFilt").onclick = async ()=>{ const L = [["all","الكل"],["reel","الريلز (طولي)"],["yt","اليوتيوب (عرضي)"],["sq","المربع"]]; const curB = document.querySelector('#reelsType button.on'), curL = (L.find(x=>curB && x[0]===curB.dataset.v) || L[0])[1]; const c = await ACT.choose("نوع المقاطع", L.map(x=>x[1]), ["tpl","reels","src","size"], curL); if (!c) return; const v = L.find(x=>x[1]===c)[0]; const b = document.querySelector('#reelsType button[data-v="'+v+'"]'); if (b) b.click(); };
    const c = await CHAL.active(); if (c) bar.querySelector('[data-m="chal"]').hidden = false;
  }
  return {build, set, get mode(){ return mode; }};
})();
qcTry("reelsStop", ()=>{
  const _st = showTab; showTab = function(id){ if (id!=="p-reels") REELPLAY.pauseAll(); return _st.apply(this, arguments); };
  document.querySelectorAll("#tabs button").forEach(b=>b.addEventListener("click", ()=>{ if (b.dataset.p!=="p-reels") REELPLAY.pauseAll(); }, true));
  const feed = q2("feed");
  if (feed) new MutationObserver(ms=>ms.forEach(m=>m.removedNodes.forEach(n=>{ if (n.querySelectorAll && !n.isConnected) n.querySelectorAll("video").forEach(v=>{ try{ v.pause(); v.removeAttribute("src"); v.load(); }catch(e){} }); }))).observe(feed, {childList:true});
});
qcTry("reels3", ()=>{
  // كل مقطع يُبنى يحصل على الإضافات
  const _b = REEL2.build; REEL2.build = function(v){ return REEL3.enhance(_b(v), v); };
  // المقاطع التي بُنيت قبل هذا السطر (من الذاكرة)
  document.querySelectorAll("#feed .reel2").forEach(a=>{ const v = (FEED.items||[]).find(x=>x.id===a.dataset.vid); if (v) REEL3.enhance(a, v); });
  REELTABS.build();
  window.addEventListener("qcfb", ()=>setTimeout(async ()=>{ const c = await CHAL.active(); const b = document.querySelector('.rTabs [data-m="chal"]'); if (b) b.hidden = !c; }, 1200));
});

/* ================== اهتزاز خفيف عند الضغط على الأزرار (مثل الآيفون) ================== */
qcTry("hapTap", ()=>{
  document.addEventListener("click", e=>{
    const b = e.target.closest && e.target.closest("button,.chip,.setRow,summary,[role=button],label.btn,.preset"); if (!b || b.disabled) return;
    hap("tap");
  }, true);
});
/* ================== «قيّمنا»: بعد أسبوع من الاستعمال، نافذة زجاجية، ثم متجر الآيفون أو أندرويد ================== */
const RATE = (function(){
  const K = "qc_rate", WEEK = 7*86400000;
  try{ if (!localStorage.getItem("qc_first")) localStorage.setItem("qc_first", String(Date.now())); }catch(e){}
  const inIOS = ()=> !!(window.webkit && webkit.messageHandlers && webkit.messageHandlers.qc), inAnd = ()=> !!window.QCBridge;
  async function maybe(afterClip){
    try{
      if (!inIOS() && !inAnd()) return;
      const first = +localStorage.getItem("qc_first") || Date.now(), st = localStorage.getItem(K) || "";
      // بعد أسبوع من الاستعمال، أو بعد حفظ المقطع الثاني فما بعده (لحظة رضا) إن مضى يومان (طلبه 2026-12-22)
      if (Date.now() - first < (afterClip===true ? 2*86400000 : WEEK) || st==="done" || (st.indexOf("later:")===0 && Date.now() < +st.slice(6))) return;
      if (document.querySelector(".rateOv")) return;
      const f = window.QCFB; if (!f || !f.appMeta) return;
      const m = await f.appMeta(); if (!m || !m.rate) return;
      if (inIOS() && !m.iosStore) return; if (inAnd() && !m.androidStore) return;
      show(m);
    }catch(e){}
  }
  function show(m){
    const ov = document.createElement("div"); ov.className = "rateOv";
    ov.innerHTML = '<div class="rateBox glass"><img src="icon-192.png" alt=""><b>هل أعجبك «القرآن كروما»؟</b><p>تقييمك في المتجر يساعد غيرك على أن يجده، وينفعنا كثيراً. جزاك الله خيراً.</p><div class="rateStars">★★★★★</div><button type="button" class="btn primary rGo">قيّمنا الآن</button><button type="button" class="btn rLater">لاحقاً</button></div>';
    document.body.appendChild(ov); requestAnimationFrame(()=>ov.classList.add("show")); hap("select");
    const close = ()=>{ ov.classList.remove("show"); setTimeout(()=>ov.remove(), 300); };
    ov.querySelector(".rLater").onclick = ()=>{ try{ localStorage.setItem(K, "later:"+(Date.now() + 14*86400000)); }catch(e){} close(); };
    ov.querySelector(".rGo").onclick = async ()=>{
      try{ localStorage.setItem(K, "done"); }catch(e){} close(); hap("success");
      if (inIOS()){
        let ok = false; try{ ok = await webkit.messageHandlers.qc.postMessage({op:"rate"}); }catch(e){}
        if (!ok && m.iosStore) window.open(m.iosStore.replace(/\?.*$/, "")+"?action=write-review", "_blank");
      } else if (inAnd()){
        try{ if (QCBridge.openStore) QCBridge.openStore(m.androidStore); else window.open(m.androidStore, "_blank"); }catch(e){ window.open(m.androidStore, "_blank"); }
      }
    };
  }
  window.addEventListener("qcfb", ()=>setTimeout(maybe, 8000));
  window.addEventListener("qcsaved", e=>{ try{ const d = e.detail || {}; if (!d.ok || d.again) return; const n = (+localStorage.getItem("qc_savedN") || 0) + 1; localStorage.setItem("qc_savedN", String(n)); if (n >= 2) setTimeout(()=>maybe(true), 3500); }catch(x){} });
  return {maybe, show};
})();

/* ================== [v4] «قِس ورتّب توقيت الكلمات» في أداة القارئ، و«لون الكلمة المقروءة» في أداة النص ================== */
qcTry("v4tools", ()=>{
  const add = ()=>{
    const sel = document.getElementById("reciter"), card = sel && sel.closest(".card");
    if (card && !card.querySelector(".v4Timing")){
      const b = document.createElement("button"); b.type = "button"; b.className = "btn v4Timing";
      b.innerHTML = '<span>قِس ورتّب توقيت الكلمات</span><small>إن كان تلوين كلمة متأخراً أو مبكراً تضبطه هنا، ويُحفظ لهذا القارئ</small>';
      b.onclick = ()=>{ try{ if (S.audioMode!=="reciter"){ tipToast("اختر قارئاً أولاً"); return; } TIMING.open(); }catch(e){} };
      card.appendChild(b);
    }
    const hw = document.querySelector('[data-toggle="hiWord"]'), tc = hw && hw.closest(".card");
    if (tc && !tc.querySelector(".v4Hi")){
      const l = document.createElement("label"); l.className = "v4Hi";
      l.innerHTML = '<span>لون الكلمة المقروءة</span><input type="color">';
      const inp = l.querySelector("input"); inp.value = S.cHi || "#3ee08f";
      inp.addEventListener("input", ()=>{ S.cHi = inp.value; const o = document.getElementById("cHi"); if (o) o.value = inp.value; saveSettings(); if (!playing) renderStill(); });
      (hw.parentElement && hw.parentElement.classList.contains("chips") ? hw.parentElement : hw).insertAdjacentElement("afterend", l);
    }
  };
  add(); setTimeout(add, 1500);
});

/* ================== [v4] السحب من الأعلى للتحديث: أيقونة التطبيق في دائرة تمتلئ حلقتها مع السحب، ثم تدور وهي تُحدِّث (مثل «تبيان») ================== */
qcTry("ptr", ()=>{
  const el = document.createElement("div"); el.className = "ptr";
  el.innerHTML = '<svg viewBox="0 0 60 60" class="ptrRing"><circle cx="30" cy="30" r="26" class="bg"/><circle cx="30" cy="30" r="26" class="fg"/></svg><img alt="" class="ptrIco">';
  document.body.appendChild(el);
  const fg = el.querySelector(".fg"), ico = el.querySelector(".ptrIco"), MAX = 120, GO = 78, C = 163.4;
  const scroller = t=>{ for (let n = t; n && n !== document.body; n = n.parentElement){ const cs = getComputedStyle(n); if (/(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 2) return n; } return document.scrollingElement; };
  const blocked = t=> !t.closest || t.closest("canvas, #cxWrap, .edSheet, .edStrip, #pick, .q2Sheet, .aspSheet, nav.tabs, input, textarea, select, .reel2 .rSide, .dlOv, .rgSheet, body.fs *");
  let st = null, busy = false;
  function paint(d){ const p = Math.min(1, d/GO); el.style.transform = "translate(-50%, "+(Math.min(MAX, d) - 64)+"px) scale("+(.6 + .4*p)+")"; el.style.opacity = String(Math.min(1, d/30)); fg.style.strokeDashoffset = String(C*(1 - p)); el.classList.toggle("ready", p >= 1); }
  function reset(){ el.classList.remove("spin", "ready"); el.style.transition = "transform .3s cubic-bezier(.2,.8,.2,1), opacity .25s"; el.style.transform = "translate(-50%, -64px) scale(.6)"; el.style.opacity = "0"; setTimeout(()=>{ el.style.transition = ""; }, 320); }
  async function refresh(){
    busy = true; el.classList.add("spin"); el.style.transition = "transform .25s"; el.style.transform = "translate(-50%, 46px) scale(1)"; fg.style.strokeDashoffset = String(C*.72); hap("success");
    const tab = document.body.dataset.tab, t0 = Date.now();
    try{
      if (document.querySelector(".q2Page.show")){ const r = PAGE2.top && PAGE2.top(); if (r && r.refresh) await r.refresh(); }
      else if (tab==="p-reels"){ FEED.loaded = false; FEED.done = false; FEED.last = null; await loadFeed(false); }
      else if (tab==="p-profile"){ try{ paintProfile(); }catch(e){} }
      else { try{ paintSum && paintSum(true); }catch(e){} }
      document.dispatchEvent(new CustomEvent("qcRefresh", {detail:{tab}}));
    }catch(e){}
    await sleep(Math.max(0, 700 - (Date.now() - t0)));
    busy = false; reset();
  }
  document.addEventListener("touchstart", e=>{
    if (busy || e.touches.length !== 1 || document.body.classList.contains("fs") || blocked(e.target)) { st = null; return; }
    const sc = scroller(e.target); if (!sc || sc.scrollTop > 0) { st = null; return; }
    // صفحة المقاطع: من أول مقطع فقط
    if (sc.id === "feed" && sc.scrollTop > 0) { st = null; return; }
    ico.src = (document.querySelector('link[rel="apple-touch-icon"]') || {}).href || "apple-touch-icon.png";
    st = {y:e.touches[0].clientY, x:e.touches[0].clientX, sc, d:0, on:false};
  }, {passive:true});
  document.addEventListener("touchmove", e=>{
    if (!st) return; const t = e.touches[0], dy = t.clientY - st.y, dx = t.clientX - st.x;
    if (!st.on){ if (dy > 8 && dy > Math.abs(dx)*1.4 && st.sc.scrollTop <= 0) st.on = true; else if (dy < 0 || Math.abs(dx) > 12){ st = null; return; } else return; }
    st.d = Math.max(0, dy*0.55); paint(st.d);
    if (st.d >= GO && !st.hapd){ st.hapd = true; hap("select"); } else if (st.d < GO) st.hapd = false;
  }, {passive:true});
  const end = ()=>{ if (!st) return; const go = st.on && st.d >= GO; st = null; if (go) refresh(); else reset(); };
  document.addEventListener("touchend", end, {passive:true}); document.addEventListener("touchcancel", end, {passive:true});
});


/* ================== [v4.2] عدسة زجاجية تنزلق وتتبع الإصبع في شريط الأدوات (بلا ألوان) ================== */
const V4LENS = function(host, sel, onPick){
  if (!host || host.querySelector(":scope > .v4Lens")) return;
  host.classList.add("v4LensHost"); if (getComputedStyle(host).position==="static") host.style.position = "relative";
  const L = document.createElement("span"); L.className = "v4Lens"; host.insertBefore(L, host.firstChild);
  const btns = ()=>[...host.querySelectorAll(":scope > "+sel)].filter(b=>b.offsetParent!==null);
  const put = (b, live)=>{ if (!b){ if (L.classList.contains("on")) L.classList.remove("on"); return; } if (!L.classList.contains("on")) L.classList.add("on"); const g = live ? 9 : 0; L.style.left = (b.offsetLeft - g) + "px"; L.style.width = (b.offsetWidth + 2*g) + "px"; };
  const rest = ()=>{ if (L.classList.contains("live")) L.classList.remove("live"); host.querySelectorAll(".liv").forEach(x=>x.classList.remove("liv")); put(host.querySelector(":scope > "+sel+".on")); };
  // أثناء حركة القطرة لا نعيدها مكانها (كان ذلك يطفئها بعد إطار واحد فلا تُرى حركتها)
  // يُعاد مكانها فقط حين يتغيّر زر (لا حين تتغيّر القطرة نفسها — كان ذلك يدور بلا توقف ٢٤٠ مرة في الثانية)
  let qd = false;
  new MutationObserver(rs=>{
    if (L.classList.contains("live") || qd) return;
    if (!rs.some(r=>r.target !== L && !(r.target.classList && r.target.classList.contains("liv")) && r.target.closest && r.target.closest(sel))) return;
    qd = true; requestAnimationFrame(()=>{ qd = false; if (!L.classList.contains("live")) rest(); });
  }).observe(host, {subtree:true, attributes:true, attributeFilter:["class"]});
  host.addEventListener("click", e=>{ const b = e.target.closest && e.target.closest(sel); if (!b || b.parentNode!==host) return; L.classList.add("live"); host.querySelectorAll(".liv").forEach(x=>x.classList.remove("liv")); b.classList.add("liv"); put(b, true); clearTimeout(L._t); L._t = setTimeout(rest, 380); }, true);
  let d = null;
  host.addEventListener("pointerdown", e=>{ d = {x:e.clientX, moved:false, over:null}; });
  host.addEventListener("pointermove", e=>{
    if (!d) return;
    if (!d.moved && Math.abs(e.clientX - d.x) > 10){ d.moved = true; host.classList.add("drag"); L.classList.add("live", "on"); try{ host.setPointerCapture(e.pointerId); }catch(x){} }
    if (!d.moved) return;
    let best = null, bd = 1e9; for (const b of btns()){ const r = b.getBoundingClientRect(), dd = Math.abs(e.clientX - (r.left + r.width/2)); if (dd < bd){ bd = dd; best = b; } }
    if (!best) return; const hr = host.getBoundingClientRect(), w = best.offsetWidth + 18;
    L.style.width = w + "px"; L.style.left = (e.clientX - hr.left + host.scrollLeft - w/2) + "px";
    if (best !== d.over){ d.over = best; host.querySelectorAll(".liv").forEach(x=>x.classList.remove("liv")); best.classList.add("liv"); try{ hap("select"); }catch(x){} }
  });
  const end = ()=>{ const x = d; d = null; if (!x || !x.moved) return; host.classList.remove("drag"); if (x.over){ onPick ? onPick(x.over) : x.over.click(); } setTimeout(rest, 30); };
  host.addEventListener("pointerup", end); host.addEventListener("pointercancel", ()=>{ d = null; host.classList.remove("drag"); rest(); });
  window.addEventListener("resize", rest); setTimeout(rest, 300);
};
qcTry("v4lens", ()=>{
  const go = ()=>{ for (const E of [ED, EDP]) if (E && E.strip) V4LENS(E.strip, "button[data-t]"); };
  go(); setTimeout(go, 1200);
});

/* ================== [v4.3] شريط «حمّل التطبيق» حين يُفتح الموقع من الهاتف: يعرف الآيفون من سامسونج وأندرويد ==================
   الروابط في store.json (تُضاف حين يُنشر التطبيق في المتجر) — لا يظهر داخل التطبيق نفسه، ويُغلق بـ✕ */
qcTry("storeBanner", ()=>{
  const inApp = !!(window.QCBridge || (window.webkit && webkit.messageHandlers && webkit.messageHandlers.qc));
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (inApp || standalone) return;
  try{ if (+localStorage.getItem("qc_sbX") > Date.now()) return; }catch(e){}
  const ua = navigator.userAgent || "", ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform==="MacIntel" && navigator.maxTouchPoints > 1), and = /Android/i.test(ua);
  // الروابط من خانة المطوّر («رابط التطبيق في App Store / Google Play») أو من store.json
  const metaLinks = ()=> new Promise(res=>{ let n = 0; const t = setInterval(async ()=>{ const F = window.QCFB; n++;
    if (F && F.appMeta){ clearInterval(t); try{ const m = await F.appMeta(); res(m ? {ios:m.iosStore||"", android:m.androidStore||""} : {}); }catch(e){ res({}); } } else if (n > 40){ clearInterval(t); res({}); } }, 300); });
  Promise.all([fetch("store.json", {cache:"no-cache"}).then(r=>r.ok ? r.json() : {}).catch(()=>({})), metaLinks()]).then(([J, M])=>{
    const ok = u=> /^https:\/\/(apps\.apple\.com|play\.google\.com|testflight\.apple\.com)\//.test(String(u||"")) ? String(u).replace(/"/g, "") : "";
    const L = {ios:ok((M && M.ios) || (J && J.ios)), android:ok((M && M.android) || (J && J.android))}; const desk = !ios && !and;
    const btns = [];
    const apple = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.4 12.6c0-2.5 2-3.7 2.1-3.8-1.2-1.7-3-1.9-3.6-1.9-1.5-.2-3 .9-3.8.9s-2-.9-3.3-.9c-1.7 0-3.3 1-4.2 2.5-1.8 3.1-.5 7.7 1.3 10.2.8 1.2 1.8 2.6 3.1 2.5 1.3 0 1.7-.8 3.2-.8s1.9.8 3.2.8c1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.6-1-2.6-4.3zM14 5.3c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1 .1 2.1-.6 2.8-1.4z"/></svg>';
    const play = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4.2 2.6c-.3.3-.4.7-.4 1.2v16.4c0 .5.1.9.4 1.2l9.1-9.4zM14.6 13.2l2.9 2.9-11.6 6.6c-.3.2-.6.2-.9.2zM14.6 10.8 5 1.1c.3 0 .6 0 .9.2l11.6 6.6zM18.9 8.7l2.4 1.4c.9.5.9 1.4 0 1.9l-2.4 1.4-3.1-3.2z"/></svg>';
    if ((ios || desk) && L.ios) btns.push('<a class="sbGo" href="'+L.ios+'" target="_blank" rel="noopener">'+apple+'<span>'+(ios ? "افتح في App Store" : "App Store")+'</span></a>');
    if ((and || desk) && L.android) btns.push('<a class="sbGo" href="'+L.android+'" target="_blank" rel="noopener">'+play+'<span>'+(and ? "حمّل من Google Play" : "Google Play")+'</span></a>');
    if (!btns.length) return;
    const b = document.createElement("div"); b.className = "storeBar";
    b.innerHTML = '<button type="button" class="sbX" aria-label="إغلاق">✕</button><img src="icon-192.png" alt=""><div class="sbT"><b>القرآن كروما</b><small>'+(ios ? "التطبيق على الآيفون — أسرع وأجمل" : and ? "التطبيق على هاتفك — أسرع وأجمل" : "حمّل التطبيق على هاتفك")+'</small></div><div class="sbBtns">'+btns.join("")+'</div>';
    document.body.appendChild(b); requestAnimationFrame(()=>b.classList.add("show"));
    b.querySelector(".sbX").onclick = ()=>{ b.classList.remove("show"); setTimeout(()=>b.remove(), 400); try{ localStorage.setItem("qc_sbX", String(Date.now() + 7*86400000)); }catch(e){} };
  }).catch(()=>{});
});
