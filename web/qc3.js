/* القرآن كروما — 5.3: «اصنع مقطعك»، تدفق النشر الجديد (نسبة الرفع في أعلى المقاطع، إعادة الرفع، تنبيه التكرار)،
   قصّ فيديو الخلفية، اللمحات التعليمية، سطر «حُفظ في الصور»، الحجز للمراجعة، أنواع الحظر، ودفعات الإعجاب.
   يعتمد على index.html و qc2.js (يُحمَّل بعدهما). كل جزء في qcTry حتى لا يوقف عطلٌ فيه بقية التطبيق. */
"use strict";
const Q3 = {};
const q3css = t => { const s = document.createElement("style"); s.textContent = t; document.head.appendChild(s); };
const q3esc = t => String(t==null ? "" : t).replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const q3mm = s => { s = Math.max(0, Math.round(s)); return Math.floor(s/60)+":"+String(s%60).padStart(2,"0"); };

q3css(`
.rChip.make{background:var(--accent,#8a5e24) !important;color:#fff !important;border-color:transparent !important}
.rChip.make svg{stroke:#fff}
/* بطاقة الرفع أعلى المقاطع */
#feed > .upCard{position:relative;height:100vh;height:100dvh;scroll-snap-align:start;scroll-snap-stop:always;background:#000;overflow:hidden;display:grid;place-items:center}
.upCard video,.upCard img.upTh{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:.55}
.upBox{position:relative;z-index:2;width:min(300px,78vw);padding:22px 20px 18px;border-radius:28px;text-align:center;color:#fff;background:rgba(30,28,24,.55);-webkit-backdrop-filter:blur(22px) saturate(1.5);backdrop-filter:blur(22px) saturate(1.5);border:1px solid rgba(255,255,255,.18);box-shadow:0 18px 50px rgba(0,0,0,.45)}
.upRing{width:104px;height:104px;margin:0 auto 12px;position:relative}
.upRing svg{width:100%;height:100%;transform:rotate(-90deg)}
.upRing circle{fill:none;stroke-width:7}
.upRing .bg{stroke:rgba(255,255,255,.18)}
.upRing .fg{stroke:#e7c477;stroke-linecap:round;stroke-dasharray:289;stroke-dashoffset:289;transition:stroke-dashoffset .35s ease}
.upCard.spin .upRing svg{animation:upSpin 1.1s linear infinite}
.upCard.spin .upRing .fg{stroke-dashoffset:215}
@keyframes upSpin{to{transform:rotate(270deg)}}
.upRing b{position:absolute;inset:0;display:grid;place-items:center;font-size:22px;font-weight:900}
.upBox h4{margin:0 0 4px;font-size:16.5px;font-weight:900}
.upBox p{margin:0;font-size:13px;line-height:1.7;opacity:.85}
.upBox .upWarn{margin-top:10px;font-size:12.5px;font-weight:800;color:#ffd98a}
.upBox .upBtn{margin-top:14px;display:none;width:100%;border:none;border-radius:999px;padding:12px;font:inherit;font-size:15px;font-weight:900;background:#e7c477;color:#231a0a;cursor:pointer;align-items:center;justify-content:center;gap:8px}
.upBox .upBtn svg{width:19px;height:19px}
.upBox .upX{margin-top:8px;display:none;width:100%;border:none;background:none;color:#fff;opacity:.75;font:inherit;font-size:13px;font-weight:700;padding:8px;cursor:pointer}
.upCard.fail .upRing .fg{stroke:#ff6b5e}.upCard.fail .upBtn,.upCard.fail .upX{display:flex}.upCard.fail .upX{display:block}.upCard.fail .upWarn{display:none}
.upCard.ok .upRing .fg{stroke:#35c46a;stroke-dashoffset:0}.upCard.ok .upWarn{display:none}
.upCard.rev .upRing .fg{stroke:#e7c477;stroke-dashoffset:0}.upCard.rev .upWarn{display:none}.upCard.rev .upX{display:block}
/* شاشة اكتمال الإنشاء */
#mkSavedLine{margin-top:10px;font-size:12.5px;font-weight:700;color:var(--muted);min-height:18px;text-align:center}
#mkSavedLine.ok{color:#2e9e5f}
#mkSavedLine button{border:none;background:none;color:var(--accent);font:inherit;font-weight:900;text-decoration:underline;cursor:pointer;padding:0 4px}
/* قصّ فيديو الخلفية */
.trimBar{position:relative;height:64px;border-radius:14px;overflow:hidden;background:#111;direction:ltr;touch-action:none;margin-top:4px}
.trimBar canvas{position:absolute;inset:0;width:100%;height:100%}
.trimBar .trimDimA,.trimBar .trimDimB{position:absolute;top:0;bottom:0;background:rgba(0,0,0,.62)}
.trimBar .trimDimA{left:0}.trimBar .trimDimB{right:0}
.trimBar .trimSel{position:absolute;top:0;bottom:0;border-block:3px solid #e7c477;pointer-events:none}
.trimBar .trimH{position:absolute;top:0;bottom:0;width:22px;margin-left:-11px;background:#e7c477;border-radius:8px;cursor:ew-resize;display:grid;place-items:center}
.trimBar .trimH::after{content:"";width:3px;height:22px;border-radius:2px;background:#3b2c10}
.trimT{display:flex;justify-content:space-between;direction:ltr;font-size:12.5px;font-weight:800;color:var(--muted);margin-top:6px}
.trimT #trimD{color:var(--accent)}
/* اللمحات: بلورية، لا تختفي وحدها */
.tour.t3 .tourCard{background:color-mix(in srgb,var(--panel,#fff) 82%,transparent) !important;color:var(--text) !important;-webkit-backdrop-filter:blur(26px) saturate(1.7);backdrop-filter:blur(26px) saturate(1.7);border:1px solid color-mix(in srgb,var(--text) 12%,transparent) !important;border-radius:24px !important;padding:16px 18px 14px !important;box-shadow:0 20px 60px rgba(0,0,0,.35) !important}
.tour.t3 .tourCard b{color:var(--accent) !important;font-size:16.5px !important;font-weight:900;display:flex !important;justify-content:space-between;align-items:center}
.tour.t3 .tourCard p{font-size:14.5px !important;line-height:1.85 !important}
.tour.t3 .tourX{width:30px;height:30px;border-radius:50%;border:none;background:color-mix(in srgb,var(--text) 10%,transparent);color:var(--text);font-size:14px;cursor:pointer;flex:none}
.tour.t3 .tourNext{background:var(--accent) !important;color:var(--onaccent,#fff) !important;border:none;border-radius:999px;padding:9px 20px;font:inherit;font-weight:900;cursor:pointer}
.tour.t3 .tourRow span{flex:1;font-size:12px;color:var(--muted);font-weight:700}
.tour.t3 .tourHole{border-color:var(--accent) !important;box-shadow:0 0 0 9999px rgba(0,0,0,.5) !important}
/* دليل السماح بالحفظ في الصور */
.gdStep{display:flex;gap:12px;align-items:flex-start;padding:12px 4px;border-bottom:1px solid var(--line)}
.gdStep:last-child{border-bottom:none}
.gdN{flex:none;width:30px;height:30px;border-radius:50%;background:var(--accent);color:var(--onaccent,#fff);display:grid;place-items:center;font-weight:900}
.gdStep b{display:block;font-size:15px}.gdStep small{display:block;color:var(--muted);font-size:13px;line-height:1.7;margin-top:2px}
.gdMock{margin-top:8px;border-radius:14px;background:color-mix(in srgb,var(--text) 6%,var(--panel));padding:4px 12px;font-size:14px;font-weight:700}
.gdMock div{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid var(--line)}
.gdMock div:last-child{border-bottom:none}.gdMock i{flex:none;width:28px;height:28px;border-radius:8px;display:grid;place-items:center;color:#fff;font-style:normal;font-size:14px}
.gdMock .hl{color:var(--accent)}.gdMock span{flex:1}.gdMock em{font-style:normal;color:var(--muted);font-size:12.5px}
/* شاشة الحظر من التطبيق */
#banWall{position:fixed;inset:0;z-index:99990;background:var(--bg);color:var(--text);display:grid;place-items:center;padding:28px;text-align:center}
#banWall .bw{max-width:380px}
#banWall h2{margin:14px 0 8px;font-size:21px;font-weight:900}
#banWall p{margin:0 0 6px;font-size:14.5px;line-height:1.9;color:var(--muted)}
#banWall .btn{margin-top:16px}
.hubPin{margin:0 0 14px}
.heldCard{border-radius:20px;background:var(--panel);padding:12px;margin-bottom:14px;box-shadow:0 2px 10px rgba(0,0,0,.06)}
.heldCard video{width:100%;max-height:46vh;border-radius:14px;background:#000}
.heldCard .hT{display:flex;justify-content:space-between;gap:8px;margin:10px 2px 4px;font-weight:800;font-size:14.5px}
.heldCard .hS{font-size:12.5px;color:var(--muted);margin:0 2px 10px}
.heldCard .hB{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
.heldCard .hB button{border:none;border-radius:999px;padding:10px 4px;font:inherit;font-weight:900;font-size:13.5px;cursor:pointer;background:color-mix(in srgb,var(--text) 8%,transparent);color:var(--text)}
.heldCard .hB .ok{background:#2e9e5f;color:#fff}.heldCard .hB .no{background:#d1453b;color:#fff}
`);

/* ================== «اصنع مقطعك»: يفتح المقطع بآياته وقارئه وقالبه، ثم صفحة النشر لتضيف صورتك أو فيديوك ================== */
const MAKE = {
  async open(v){
    if (!v || !v.surah){ if (v && v.tpl) return TPLUSE.open(v); tipToast("هذا المقطع قديم، ليس معه آياته"); return; }
    try{ REELPLAY.pauseAll(); }catch(e){}
    // أصل القالب: صاحب التصميم الأول، ولو مرّ عبر مقاطع أخرى
    const og = vSrc(v);
    window.__qcFrom = {r:(og && og.r) || v.num || 0, n:v.num||0, u:v.uid||"", a:(og && og.a) || v.author || "", surah:v.surah};
    try{
      const sel = document.getElementById("reciter"), nm = String(v.reciter||"").split(" — ")[0].trim();
      if (sel && nm){ const o = [...sel.options].find(o=>o.textContent.replace(/^★\s*/, "").trim().indexOf(nm)===0);
        if (o && sel.value!==o.value){ S.audioMode = "reciter"; sel.value = o.value; sel.dispatchEvent(new Event("change", {bubbles:true})); } }
      pickRange(v.surah, vFrom(v) || 1, v.to || vFrom(v) || 1);
      if (v.tpl) await TPLUSE.apply(v, false);
    }catch(e){ console.warn("make:", e); }
    showTab("p-publish"); try{ hap("success"); }catch(e){}
    setTimeout(()=>{ try{ EDP.open("bg"); }catch(e){} tipToast("أضف صورتك أو فيديوك خلف الآيات، ثم اضغط «إنشاء»"); }, 350);
  }
};
/* كل ما صُنع بقالب مقطع واحد */
const TPLV = {open(r, a){
  PAGE2.open(a ? "قالب «"+a+"»" : "مقاطع بالقالب نفسه", async pg=>{
    pg.body.innerHTML = '<div class="hint" style="text-align:center;margin:6px 0 12px">كل المقاطع التي صُنعت بهذا القالب. افتح أي مقطع لتشاهده أو تنزّله جاهزاً.</div><div class="hint tplOwn" style="text-align:center;margin:-6px 0 12px;display:none"></div><button type="button" class="btn primary" style="margin:0 0 14px">اصنع مقطعك بهذا القالب</button><div class="pfGrid2"></div>';
    const f = FB2(), g = pg.body.querySelector(".pfGrid2"), mk = pg.body.querySelector("button"); if (!f || !f.videosFrom) return;
    let list = []; try{ list = await f.videosFrom(r); }catch(e){}
    if (!list.length){ g.innerHTML = '<div class="hint" style="grid-column:1/-1;text-align:center;padding:24px 0">لا توجد مقاطع أخرى بهذا القالب.</div>'; mk.style.display = "none"; return; }
    const root = list.find(v=>v.num===+r) || list[0]; mk.onclick = ()=>{ try{ PAGE2.closeAll ? PAGE2.closeAll() : history.back(); }catch(e){} MAKE.open(root); };
    // الأصل أولاً وعليه علامته، والقالب يبقى لصاحبه مهما تناقلته المقاطع؛ وعلى كل مقطع اسم ناشره
    const isRoot = v=> v.num===+r;
    if (list.some(isRoot)){ const own = pg.body.querySelector(".tplOwn"); own.style.display = ""; own.innerHTML = 'صاحب القالب: <b data-noi18n></b><br>كل من استعمله يُنسب القالب إليه.'; own.querySelector("b").textContent = root.author || a || ("#"+toAr(r)); }
    for (const v of list.slice().sort((x, y)=> (isRoot(y) - isRoot(x)) || (x.num - y.num))){
      const t = gridTile(v);
      if (isRoot(v)) t.insertAdjacentHTML("beforeend", '<span class="gO">الأصل</span>');
      else if (v.author){ const s2 = document.createElement("span"); s2.className = "gA"; s2.setAttribute("data-noi18n", ""); s2.textContent = v.author; t.appendChild(s2); }
      g.appendChild(t);
    }
  });
}};

/* ================== تدفق النشر: تحقق، تنبيه التكرار، الاختيار، ثم بطاقة الرفع أعلى «المقاطع» ================== */
const UP = (function(){
  let it = null, card = null, url = "";
  const feed = ()=> document.getElementById("feed");
  function build(){
    card = document.createElement("article"); card.className = "upCard spin";
    card.innerHTML = '<div class="upBox"><div class="upRing"><svg viewBox="0 0 104 104"><circle class="bg" cx="52" cy="52" r="46"/><circle class="fg" cx="52" cy="52" r="46"/></svg><b>0%</b></div><h4>جاري نشر مقطعك…</h4><p class="upP"></p><div class="upWarn">انتظر، لا تخرج من الصفحة حتى ينتهي</div>'
      + '<button type="button" class="upBtn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg>إعادة الرفع</button><button type="button" class="upX">إخفاء</button></div>';
    card.querySelector(".upBtn").onclick = retry; card.querySelector(".upX").onclick = ()=>{ unmount(); it = null; };
    try{ if (it.blob){ url = URL.createObjectURL(it.blob); const v = document.createElement("video"); v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true; v.src = url; card.insertBefore(v, card.firstChild); v.play().catch(()=>{}); }
      else if (it.thumb){ const im = document.createElement("img"); im.className = "upTh"; im.src = it.thumb; card.insertBefore(im, card.firstChild); } }catch(e){}
    card.querySelector(".upP").textContent = it.cap || "";
  }
  function mount(){
    const f = feed(); if (!it || !f) return;
    if (!card) build();
    if (card.parentNode!==f || f.firstChild!==card) f.insertBefore(card, f.firstChild);
    f.style.display = ""; const em = document.getElementById("reelsEmpty"); if (em) em.style.display = "none";
  }
  function unmount(){ if (card){ card.remove(); card = null; } if (url){ try{ URL.revokeObjectURL(url); }catch(e){} url = ""; } }
  function set(p, spin){ if (!card) return; card.classList.toggle("spin", !!spin); if (!spin){ card.querySelector(".fg").style.strokeDashoffset = String(289*(1 - Math.max(0, Math.min(1, p)))); card.querySelector(".upRing b").textContent = Math.round(p*100)+"%"; } else card.querySelector(".upRing b").textContent = ""; }
  function state(k, title, sub){ if (!card) return; card.classList.remove("fail","ok","rev","spin"); if (k) card.classList.add(k); if (title) card.querySelector("h4").textContent = title; if (sub!=null) card.querySelector(".upP").textContent = sub; }
  async function retry(){
    if (!it) return; it.pubState = "pending"; it.pubErr = ""; it.pubTries = 0;
    try{ await libDb("readwrite", st=>st.put(it)); libCache = null; }catch(e){}
    state("spin", "جاري نشر مقطعك…", it.cap||""); set(0, true); try{ hap("tap"); }catch(e){}
    PUBQ.run();
  }
  function show(item){ unmount(); it = item; mount(); set(0, true); const f = feed(); if (f) f.scrollTop = 0; }
  window.addEventListener("qcpub", e=>{
    const d = e.detail || {}; if (!it || d.id!==it.id) return; mount();
    if (d.st==="up"){ state(null, "جاري نشر مقطعك…"); if (d.p==null) set(0, true); else set(d.p*0.96, false); }
    else if (d.st==="done"){ state("ok", "نُشر مقطعك ✓", "رقم "+toAr(d.num||0)+" — تراه الآن أول المقاطع"); card.querySelector(".upRing b").textContent = "✓"; const mine = it; setTimeout(()=>{ if (it===mine){ unmount(); it = null; } try{ loadFeed(false); const f = feed(); if (f) f.scrollTop = 0; }catch(x){} }, 1500); }
    else if (d.st==="review"){ state("rev", "وصل مقطعك للمراجعة", "صوت هذا المقطع من عندك، ولم يتعرّف التطبيق أنه قرآن. يراجعه المشرف ثم يظهر للناس، وتجده في صفحتك «قيد المراجعة»."); card.querySelector(".upRing b").textContent = "⏳"; card.querySelector(".upX").textContent = "حسناً"; }
    else if (d.st==="retry"){ state(null, "انقطع الرفع — يُعاد وحده", d.err||""); set(0, true); }
    else if (d.st==="fail"){ state("fail", "لم يكتمل رفع المقطع", d.err||"تحقق من الإنترنت ثم أعد الرفع"); card.querySelector(".upRing b").textContent = "!"; }
  });
  // بعد إغلاق التطبيق وفتحه: المقطع الذي لم يكتمل يبقى مكانه بسهم «إعادة الرفع»
  async function restore(){
    if (it) return; let all = []; try{ all = await libList(); }catch(e){ return; }
    const x = all.find(v=>!v.pubNum && (v.pubState==="pending" || v.pubState==="failed")); if (!x) return;
    it = x; mount();
    if (x.pubState==="failed"){ state("fail", "لم يكتمل رفع المقطع", x.pubErr||"تحقق من الإنترنت ثم أعد الرفع"); card.querySelector(".upRing b").textContent = "!"; }
    else set(0, true);
  }
  return {show, mount, restore, get busy(){ return !!it; }};
})();
qcTry("upFeed", ()=>{
  const _fr = feedRender; feedRender = function(list){ _fr(list); try{ UP.mount(); }catch(e){} };
  const _st = showTab; showTab = function(id){ const r = _st.apply(this, arguments); if (id==="p-reels") setTimeout(()=>{ UP.restore().then(()=>UP.mount()); }, 60); return r; };
  setTimeout(()=>{ if (document.body.dataset.tab==="p-reels") UP.restore(); }, 2500);
});

const PUBFLOW = (function(){
  const colName = hex => { const m = /^#?([0-9a-f]{6})$/i.exec(String(hex||"")); if (!m) return ""; const n = parseInt(m[1], 16), r = n>>16, g = (n>>8)&255, b = n&255, l = (r*299 + g*587 + b*114)/1000;
    if (l < 40) return "السوداء"; if (l > 215) return "البيضاء"; if (g > r*1.35 && g > b*1.35) return "الخضراء"; if (b > r*1.3 && b > g*1.15) return "الزرقاء"; return ""; };
  const key = x => JSON.stringify([x.meta ? [x.meta.surah, x.meta.from, x.meta.to] : x.name, x.reciter||"", x.tpl||null, x.bg||"", x.w, x.h, !!x.own]);
  const hasBg = it => it.hasBg!=null ? !!it.hasBg : (!!it.bg || /-نشر\./.test(it.name||""));
  async function go(it){
    it.pubState = "pending"; it.pubErr = ""; it.pubTries = 0;
    try{ await libDb("readwrite", st=>st.put(it)); libCache = null; }catch(e){}
    try{ MK.hide(); }catch(e){}
    showTab("p-reels"); UP.show(it); PUBQ.run(); try{ paintProfile(); }catch(e){}
    try{ STAT3.hit("pubs"); }catch(e){}
  }
  async function start(it){
    const F = FB2(); if (!it){ tipToast("لحظة… يُحفظ المقطع"); return; }
    if (!F){ tipToast("خدمة النشر غير متاحة الآن، تحقق من الإنترنت"); return; }
    if (!F.user){ try{ MK.hide(); }catch(e){} WELC.open("لتنشر مقاطعك في «القرآن كروما» سجّل الدخول مرة واحدة، فتظهر المقاطع باسمك في صفحتك."); return; }
    if (it.pubNum && it.pubState!=="rejected"){ tipToast("هذا المقطع منشور ✓ رقم "+toAr(it.pubNum)); return; }
    if (it.pubState==="pending"){ showTab("p-reels"); UP.show(it); PUBQ.run(); return; }
    try{ if (BAN3.blocksPublish()){ BAN3.explain(); return; } }catch(e){}
    let left = 1; try{ left = await F.left(); }catch(e){}
    if (left <= 0){ tipToast("وصلت حدّ النشر لهذا اليوم. تستطيع النشر غداً إن شاء الله."); return; }
    // التكرار: الشخص نفسه نشر المقطع نفسه (القارئ والآيات والتصميم) من قبل
    try{ const all = await libList(), k = key(it), dup = all.find(x=>x.id!==it.id && (x.pubNum || x.pubState==="pending" || x.pubState==="review") && key(x)===k);
      if (dup){ const c = await ACT.choose("نشرتَ هذا المقطع من قبل"+(dup.pubNum ? " (رقم "+toAr(dup.pubNum)+")" : "")+" بالقارئ والآيات والتصميم نفسها. هل تريد نشره مرة أخرى؟", ["نعم، انشره مرة أخرى"]); if (!c) return; } }catch(e){}
    if (it.meta && !hasBg(it)){
      const cn = colName(it.bgCol);
      ACT.open([
        ["image", "أضف صورة أو فيديو خلف الآيات أولاً", ()=>{ try{ MK.hide(); }catch(e){} showTab("p-publish"); setTimeout(()=>{ try{ EDP.open("bg"); }catch(e){} tipToast("اختر الخلفية، ثم «إنشاء»، وبعدها «انشره في القرآن كروما»"); }, 350); }],
        ["publish", "انشره كما هو على هذه الخلفية"+(cn ? " "+cn : ""), ()=>go(it)]
      ], "انشره في القرآن كروما");
      return;
    }
    go(it);
  }
  return {start};
})();

/* ================== شاشة اكتمال الإنشاء: زر النشر، وسطر «حُفظ في الصور» ================== */
qcTry("mk3", ()=>{
  const ov = document.getElementById("mkOv"); if (!ov) return;
  const acts = ov.querySelector(".acts"), share = document.getElementById("mkShare");
  const pb = document.createElement("button"); pb.className = "btn primary onDone"; pb.id = "mkPub"; pb.type = "button"; pb.textContent = "انشره في القرآن كروما";
  acts.insertBefore(pb, share); if (share) share.classList.remove("primary");
  const line = document.createElement("div"); line.id = "mkSavedLine"; line.className = "onDone"; acts.parentNode.appendChild(line);
  pb.onclick = ()=> PUBFLOW.start(window.__lastLib);
  const where = window.QC_MAC ? "التنزيلات" : "الصور";
  new MutationObserver(()=>{ if (ov.classList.contains("show") && !ov.classList.contains("done")){ line.textContent = ""; line.className = "onDone"; window.__lastLib = null; } }).observe(ov, {attributes:true, attributeFilter:["class"]});
  window.addEventListener("qcsaved", e=>{
    const d = e.detail || {};
    if (d.ok && d.again){ tipToast("هذا المقطع محفوظ في "+where+" من قبل ✓"); return; }
    if (d.ok){ line.className = "onDone ok"; line.textContent = "✓ حُفظ تلقائياً في "+where; try{ STAT3.hit("saves3"); }catch(x){} }
    else { line.className = "onDone"; line.innerHTML = "لم يُحفظ في "+where+" — <button type=\"button\">كيف أسمح بالحفظ؟</button>"; line.querySelector("button").onclick = ()=>GUIDE.open(); }
  });
});
/* خطوات مصوّرة: السماح للتطبيق بالحفظ في الصور من إعدادات الجهاز */
const GUIDE = {open(){
  const ios = !!window.QC_NATIVE && !window.QC_MAC, mock = rows => '<div class="gdMock">'+rows.map(r=>'<div><i style="background:'+r[0]+'">'+r[1]+'</i><span class="'+(r[3] ? "hl" : "")+'">'+r[2]+'</span><em>'+(r[4]||"‹")+'</em></div>').join("")+'</div>';
  const steps = ios ? [
    ["افتح «الإعدادات» في الآيفون", "التطبيق الرمادي ذو الترس، في الشاشة الرئيسية.", mock([["#8e8e93","⚙","الإعدادات",1]])],
    ["انزل إلى آخر الصفحة واضغط «التطبيقات»", "ثم ابحث عن «القرآن كروما» واضغط عليه.", mock([["#5e5ce6","▦","التطبيقات",0],["#8a5e24","▶","القرآن كروما",1]])],
    ["اضغط «الصور»", "", mock([["#ff9f0a","✿","الصور",1,"لا شيء ‹"]])],
    ["اختر «إضافة الصور فقط»", "ثم ارجع إلى التطبيق واضغط «حفظ في الصور».", mock([["#8e8e93"," ","لا شيء",0," "],["#34c759","✓","إضافة الصور فقط",1," "]])]
  ] : [
    ["افتح «الإعدادات» في هاتفك", "", mock([["#8e8e93","⚙","الإعدادات",1]])],
    ["اضغط «التطبيقات» ثم «القرآن كروما»", "", mock([["#5e5ce6","▦","التطبيقات",0],["#8a5e24","▶","القرآن كروما",1]])],
    ["اضغط «الأذونات» ثم «الصور والفيديو»", "", mock([["#ff9f0a","✿","الصور والفيديو",1,"غير مسموح ‹"]])],
    ["اختر «سماح»", "ثم ارجع إلى التطبيق واضغط «حفظ».", mock([["#34c759","✓","سماح",1," "]])]
  ];
  PAGE2.open("السماح بالحفظ في الصور", pg=>{ pg.body.innerHTML = '<div class="hint" style="margin:4px 2px 10px">رفضتَ الإذن أول مرة، فلا يسألك الهاتف ثانية. اسمح به من الإعدادات بهذه الخطوات:</div><div class="card" style="padding:6px 14px">'+steps.map((s, i)=>'<div class="gdStep"><span class="gdN">'+toAr(i+1)+'</span><div style="flex:1;min-width:0"><b>'+s[0]+'</b>'+(s[1] ? '<small>'+s[1]+'</small>' : '')+s[2]+'</div></div>').join("")+'</div>'; });
}};

/* ================== قصّ فيديو الخلفية من الطرف أو الطرفين ================== */
const TRIM = (function(){
  let drawnFor = "";
  const $i = id => document.getElementById(id);
  const vid = ()=> (typeof bgMedia!=="undefined" && bgMedia && bgMedia.type==="video") ? bgMedia : null;
  function paint(){
    const m = vid(), box = $i("trimBox"), none = $i("trimNone"); if (!box) return;
    box.style.display = m ? "" : "none"; none.style.display = m ? "none" : "";
    if (!m) return; const d = m.el.duration||0; if (!d){ m.el.addEventListener("loadedmetadata", paint, {once:true}); return; }
    const a = Math.max(0, Math.min(+m.t0||0, d-0.3)), b = (+m.t1 > a+0.3) ? Math.min(+m.t1, d) : d, bar = $i("trimBar");
    const pa = a/d*100, pb = b/d*100;
    bar.querySelector(".trimH.a").style.left = pa+"%"; bar.querySelector(".trimH.b").style.left = pb+"%";
    bar.querySelector(".trimDimA").style.width = pa+"%"; bar.querySelector(".trimDimB").style.width = (100-pb)+"%";
    const sel = bar.querySelector(".trimSel"); sel.style.left = pa+"%"; sel.style.width = (pb-pa)+"%";
    $i("trimA").textContent = q3mm(a); $i("trimB").textContent = q3mm(b); $i("trimD").textContent = "المدة "+q3mm(b-a);
    if (drawnFor!==m.url){ drawnFor = m.url; strip(m); }
  }
  // شريط صور صغيرة من الفيديو (نسخة صامتة مستقلة حتى لا تتحرك المعاينة)
  async function strip(m){
    const cv = $i("trimCv"), g = cv.getContext("2d"); g.fillStyle = "#111"; g.fillRect(0, 0, cv.width, cv.height);
    try{
      const v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = m.url;
      await new Promise((res, rej)=>{ v.onloadeddata = res; v.onerror = rej; setTimeout(rej, 6000); });
      const n = 8, w = cv.width/n, d = v.duration||0;
      for (let i=0;i<n;i++){ if (drawnFor!==m.url) return; v.currentTime = Math.min(d-0.05, (i+0.5)*d/n); await new Promise(res=>{ v.onseeked = res; setTimeout(res, 1500); });
        const vw = v.videoWidth||16, vh = v.videoHeight||9, sc = Math.max(w/vw, cv.height/vh), dw = vw*sc, dh = vh*sc; g.save(); g.beginPath(); g.rect(i*w, 0, w, cv.height); g.clip(); g.drawImage(v, i*w + (w-dw)/2, (cv.height-dh)/2, dw, dh); g.restore(); }
      v.removeAttribute("src"); try{ v.load(); }catch(e){}
    }catch(e){}
  }
  function init(){
    const bar = $i("trimBar"); if (!bar) return;
    let h = null;
    const at = e => { const r = bar.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left)/r.width)); };
    bar.addEventListener("pointerdown", e=>{ const m = vid(); if (!m) return; const t = e.target.closest(".trimH"); const d = m.el.duration||0; if (!d) return;
      if (t) h = t.dataset.h; else { const x = at(e)*d, a = +m.t0||0, b = +m.t1||d; h = Math.abs(x-a) < Math.abs(x-b) ? "a" : "b"; }
      try{ bar.setPointerCapture(e.pointerId); }catch(x){} move(e); });
    const move = e=>{ if (!h) return; const m = vid(); if (!m) return; const d = m.el.duration||0, x = at(e)*d, a = +m.t0||0, b = (+m.t1 > 0 ? +m.t1 : d);
      if (h==="a") m.t0 = Math.max(0, Math.min(x, b-0.5)); else m.t1 = Math.min(d, Math.max(x, a+0.5));
      if (m.t1 >= d-0.05) m.t1 = 0; if (m.t0 <= 0.05) m.t0 = 0;
      paint(); try{ m.el.currentTime = h==="a" ? (m.t0||0) : Math.max(0, (m.t1||d)-0.05); }catch(x){} };
    bar.addEventListener("pointermove", move);
    const up = ()=>{ if (!h) return; h = null; try{ hap("select"); }catch(e){} try{ refreshStill(); }catch(e){} };
    bar.addEventListener("pointerup", up); bar.addEventListener("pointercancel", up);
    $i("trimReset").onclick = ()=>{ const m = vid(); if (!m) return; m.t0 = 0; m.t1 = 0; paint(); try{ refreshStill(); }catch(e){} };
  }
  return {paint, init};
})();
qcTry("trim", ()=>{ TRIM.init(); });

/* زر «تعديل» في شريط أدوات صفحة النشر: يرجع إلى الصفحة الأولى لتغيير الخط أو التصميم كله، بعد تأكيد */
qcTry("pubEdit", ()=>{
  if (typeof EDP==="undefined" || !EDP.strip) return;
  const b = document.createElement("button"); b.type = "button"; b.dataset.t = "edit3";
  b.innerHTML = '<i><svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 17.25V21h3.75L17.8 9.94l-3.75-3.75L3 17.25zM20.7 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg></i>تعديل';
  b.onclick = async ()=>{ const c = await ACT.choose("تريد تعديل الخط أو الألوان أو التصميم؟ ننتقل إلى صفحة «القرآن»، وخلفيتك تبقى كما هي.", ["نعم، افتح صفحة التعديل"]); if (!c) return; try{ EDP.close(); }catch(e){} showTab("p-ayat"); setTimeout(()=>{ try{ ED.open("tpl"); }catch(e){} }, 300); };
  EDP.strip.appendChild(b);
});

/* ================== اللمحات التعليمية: أول دخول لكل صفحة، ولا تختفي إلا بـ × أو «التالي» ================== */
const HINT3 = (function(){
  let live = null;
  function run(key, steps, force){
    try{ if (!force && localStorage.getItem("qc_tour_"+key)) return; }catch(e){}
    if (live || document.querySelector(".tour")) return;
    steps = steps.filter(s=>!s[0] || document.querySelector(s[0])); if (!steps.length) return;
    try{ localStorage.setItem("qc_tour_"+key, "1"); }catch(e){}
    const wrap = document.createElement("div"); wrap.className = "tour t3"; live = wrap;
    wrap.innerHTML = '<div class="tourHole"></div><div class="tourCard"><b><span></span><button class="tourX" type="button" aria-label="إغلاق">✕</button></b><p></p><div class="tourRow"><span></span><button class="tourNext" type="button">التالي</button></div></div>';
    document.body.appendChild(wrap);
    const hole = wrap.querySelector(".tourHole"), card = wrap.querySelector(".tourCard"); let i = -1;
    const end = ()=>{ wrap.remove(); live = null; };
    const next = ()=>{
      i++; if (i >= steps.length) return end();
      const [sel, title, txt] = steps[i], el = sel && document.querySelector(sel);
      card.querySelector("b span").textContent = title; card.querySelector("p").textContent = txt;
      card.querySelector(".tourRow span").textContent = steps.length > 1 ? toAr(i+1)+" / "+toAr(steps.length) : "";
      wrap.querySelector(".tourNext").textContent = i===steps.length-1 ? "فهمت" : "التالي";
      const r = el ? el.getBoundingClientRect() : null;
      if (r && r.width && r.height){ const pad = 6; Object.assign(hole.style, {display:"block", top:(r.top-pad)+"px", left:(r.left-pad)+"px", width:(r.width+pad*2)+"px", height:(r.height+pad*2)+"px"});
        const ch = card.offsetHeight || 170, below = r.bottom + 14; card.style.bottom = "";
        card.style.top = (below + ch < innerHeight - 10 ? below : Math.max(12, r.top - ch - 14)) + "px"; }
      else { hole.style.display = "none"; card.style.top = ""; card.style.bottom = "calc(120px + env(safe-area-inset-bottom,0px))"; }
    };
    wrap.querySelector(".tourNext").onclick = next; wrap.querySelector(".tourX").onclick = end;
    wrap._end = end; next();
  }
  // تغيير الصفحة يغلق اللمحة (تبقى محسوبة مرئية)
  function end(){ if (live && live._end) live._end(); }
  return {run, end};
})();
qcTry("hints", ()=>{
  const PAGES = {
    "p-publish": ["pub", [
      [null, "صفحة «للنشر»", "هنا تضع صورتك أو فيديوك خلف الآيات، فيخرج مقطعاً جاهزاً للنشر."],
      ['.edStrip[data-for="p-publish"] button[data-t="bg"]', "الخلفية", "اختر صورة أو فيديو من هاتفك، أو خلفية جاهزة. صوت الفيديو يُحذف ويبقى صوت التلاوة."],
      ['.edStrip[data-for="p-publish"] button[data-t="cut"]', "القص", "قصّ فيديو الخلفية من أوله أو آخره أو من الطرفين."],
      ['.edStrip[data-for="p-publish"] button[data-t="edit3"]', "تعديل", "لتغيير الخط أو الألوان أو القالب كله."],
      ["#hdrMake", "إنشاء", "حين تنتهي اضغط «إنشاء»، ثم «انشره في القرآن كروما» أو شاركه."]]],
    "p-reels": ["reels", [
      [null, "المقاطع", "مقاطع الناس. اسحب للأعلى للمقطع التالي، واضغط مرتين للإعجاب، واضغط مطوّلاً لخيارات أكثر."],
      ["#feed .rUse", "اصنع مقطعك", "أعجبك مقطع؟ اضغط هنا فيُفتح بآياته وتصميمه في صفحة النشر، وتضيف صورتك أو فيديوك."],
      ["#feed .rChip.tplUse", "استعمل هذا القالب", "خذ تصميم المقطع فقط، أو احفظه في قوالبك، أو انسخ منه ما تختار."],
      ["#feed .rRec", "القارئ", "اضغط اسم القارئ لترى كل المقاطع المنشورة بصوته."],
      ["#reelsPublish", "انشر مقطعك", "صمّم مقطعك ثم انشره ليراه الناس."]]],
    "p-settings": ["set", [[null, "الإعدادات", "هنا المظهر، وحفظ الفيديو في الصور تلقائياً، وتنزيل القرّاء للعمل بلا إنترنت، ومراسلتنا."]]]
  };
  const fire = id => { const p = PAGES[id]; if (!p) return; setTimeout(()=>{ if (document.body.dataset.tab===id && !document.querySelector("#mkOv.show, #pick.show, .q2Page.show, #mq.show, .actSheet.show, .upCard")) HINT3.run(p[0], p[1]); }, 900); };
  const _st = showTab; showTab = function(id){ try{ if (document.body.dataset.tab!==id) HINT3.end(); }catch(e){} const r = _st.apply(this, arguments); try{ fire(id); }catch(e){} return r; };
  // المصحف: أول فتح
  const M = window.MUSHAF; if (M){ const _o = M.open; M.open = async function(){ const r = await _o.apply(this, arguments); setTimeout(()=>HINT3.run("mq", [
    ["#mqBody", "المصحف", "اضغط على أول آية تريدها، ثم على آخر آية، ثم «اعتماد»."],
    ["#mqRange", "التنقل بين الصفحات", "اسحب هذا الشريط لتنتقل إلى أي صفحة بسرعة."],
    ["#mqTitle", "السور", "اضغط اسم السورة لتنتقل إلى سورة أخرى."],
    ["#mqGear", "طريقة التصفح", "عمودي (تمرير للأسفل) أو أفقي (تقليب كالورق)."]]), 700); return r; }; }
});

/* ================== المقاطع أسرع: صورة تظهر فوراً قبل تحميل المقطع، وتجهيز أول مقطعين قبل فتح الصفحة ================== */
qcTry("fast", ()=>{
  const _b = REEL2.build; if (_b) REEL2.build = function(v){ const a = _b.apply(this, arguments); try{ const el = a.querySelector("video"); if (el && v && v.th) el.poster = v.th; }catch(e){} return a; };
  const warm = ()=>{ try{
    if (navigator.connection && navigator.connection.saveData) return;
    const go = ()=>{ const vs = document.querySelectorAll("#feed .reel2 video"); for (let i=0;i<Math.min(2, vs.length);i++){ const v = vs[i]; if (!v.src && v.dataset.src){ v.preload = i ? "metadata" : "auto"; v.src = v.dataset.src; try{ v.load(); }catch(e){} } } };
    if (!FEED.loaded && !FEED.items.length) loadFeed(false).then(go).catch(()=>{}); else go();
    setTimeout(go, 2500);
  }catch(e){} };
  window.addEventListener("load", ()=>setTimeout(warm, 2200)); if (document.readyState==="complete") setTimeout(warm, 2200);
});

/* ================== الإعجابات: تظهر فوراً وتُرسل دفعة واحدة كل خمس دقائق ================== */
qcTry("likeBatch", ()=>{
  const K = "qc_likeq", load = ()=>{ try{ return JSON.parse(localStorage.getItem(K)||"{}")||{}; }catch(e){ return {}; } }, save = o=>{ try{ localStorage.setItem(K, JSON.stringify(o)); }catch(e){} };
  let patched = false, timer = 0;
  async function flush(){
    const F = FB2(); if (!F || !F.user || !F.likeMany) return; const q = load(), uidk = F.user.uid, mine = q[uidk]; if (!mine || !Object.keys(mine).length) return;
    delete q[uidk]; save(q);
    try{ await F.likeMany(mine); }catch(e){ const q2 = load(); q2[uidk] = Object.assign(mine, q2[uidk]||{}); save(q2); }
    try{ STAT3.flush(); }catch(e){} // الإحصائيات تسافر مع دفعة الإعجابات
  }
  function patch(){
    const F = FB2(); if (!F || !F.like || !F.likeMany || patched) return; patched = true;
    const direct = F.like; F.likeNow = direct;
    F.like = async (vid, on)=>{ const u = F.user && F.user.uid; if (!u) throw new Error("login"); const q = load(), m = q[u] || (q[u] = {});
      if (vid in m && m[vid]!==on) delete m[vid]; else m[vid] = !!on; // إعجاب ثم تراجع يلغي أحدهما الآخر فلا يُرسل شيء
      save(q); clearTimeout(timer); timer = setTimeout(flush, 5*60000); };
    setTimeout(flush, 8000);
  }
  window.addEventListener("qc2fb", patch); patch();
  document.addEventListener("visibilitychange", ()=>{ if (document.visibilityState==="hidden") flush(); });
  window.addEventListener("pagehide", flush);
  Q3.flushLikes = flush;
});

/* ================== الإحصائيات: تتجمّع في الجهاز وتُرسل دفعة واحدة — مع دفعة الإعجابات، أو عند نشر مقطع، وإلا فكل ساعة ==================
   العدّادات العامة (اليوم والكل): صمّموا made، بصوتهم own، حفظوا saves3، نشروا pubs. وأرقام الحساب نفسه تُكتب في كتابة واحدة. */
const STAT3 = (function(){
  const K = "qc_statq", day = ()=> dayKey(new Date());
  const load = ()=>{ try{ return JSON.parse(localStorage.getItem(K)||"{}")||{}; }catch(e){ return {}; } }, save = o=>{ try{ localStorage.setItem(K, JSON.stringify(o)); }catch(e){} };
  let busy = false;
  function hit(k){ const q = load(), d = day(); q[k] = (q[k]||0) + 1; q[k+"-"+d] = (q[k+"-"+d]||0) + 1; if (!q._t) q._t = Date.now(); save(q); }
  function add(k, n){ const q = load(); q[k] = (q[k]||0) + Math.max(1, n||1); if (!q._t) q._t = Date.now(); save(q); }
  async function flush(){
    if (busy || navigator.onLine===false) return; const q = load(); const keys = Object.keys(q).filter(k=>k!=="_t" && q[k] > 0); if (!keys.length) return;
    busy = true; save({});
    try{
      for (const k of keys){ let n = q[k]; while (n > 0){ track(k, Math.min(60, n)); n -= 60; } }
      try{ if (window.MKN) MKN.flush(); }catch(e){}
      const f = FB2(); if (f && f.user && f.statUser) await f.statUser({made:q.made||0, own:q.own||0, saves:q.saves3||0, pubs:q.pubs||0}).catch(()=>{});
    }catch(e){} busy = false;
  }
  setInterval(()=>{ const q = load(); if (q._t && Date.now() - q._t >= 3600000) flush(); }, 5*60000);
  setTimeout(()=>{ const q = load(); if (q._t && Date.now() - q._t >= 3600000) flush(); }, 20000);
  window.STAT3Q = add;
  return {hit, add, flush, day};
})();
qcTry("stat3", ()=>{
  // «صمّموا» و«بصوتهم»: عند حفظ كل مقطع جديد في «مقاطعي»
  const _la = libAdd; libAdd = async function(){ const r = await _la.apply(this, arguments); try{ STAT3.hit("made"); try{ window.GEO9 && GEO9.ev("made"); }catch(e){} const it = window.__lastLib; if (it && it.own) STAT3.hit("own"); if (it && window.MKN) MKN.add(it); }catch(e){} return r; };
  // تُرسل مع دفعة الإعجابات، ومع نشر مقطع
  window.addEventListener("qcpub", e=>{ const d = e.detail || {}; if (d.st==="done" || d.st==="review") STAT3.flush(); });
});
/* صفحة الإحصائيات: من دخلوا اليوم (الاسم والرقم وآخر اتصال وكم صمّم ونشر)، وأكثر الناشرين — والضغط يفتح صفحة صاحبها */
const STATX3 = {async fill(body){
  const f = FB2(); if (!f) return;
  const row = (u, sub, right)=>{ const d = document.createElement("button"); d.type = "button"; d.className = "stU"; d.style.cssText = "width:100%;border:none;background:none;color:inherit;font:inherit;text-align:start;cursor:pointer";
    try{ if ("photo" in u) AVA.know(u.id || u.uid, u); }catch(e){} d.innerHTML = '<span class="ibAv" data-ava="'+q3esc(u.id || u.uid || "")+'">'+q3esc(REEL2.ini(u.name))+'</span><span class="tx"><b>'+q3esc(u.name||"—")+(u.num ? " · "+q3esc(u.num) : "")+'</b><small>'+sub+'</small></span>'+(right ? '<b style="margin-inline-start:auto;color:var(--accent)">'+right+'</b>' : '');
    d.onclick = ()=>PUB.open(u.id, u.name); return d; };
  const sb = body.querySelector("#st3Seen");
  if (sb && f.seenSince){ try{ const t0 = new Date(); t0.setHours(0,0,0,0); const L = await f.seenSince(t0.getTime());
    sb.innerHTML = '<b class="stT2">دخلوا اليوم · '+toAr(L.length)+(L.length>=60 ? "+" : "")+'</b>'; if (!L.length) sb.insertAdjacentHTML("beforeend", '<div class="hint" style="padding:8px 2px">لا أحد بعد.</div>');
    for (const u of L) sb.appendChild(row(u, 'آخر اتصال: '+ago2(u.seen)+' · صمّم '+toAr(u.made||0)+' · نشر '+toAr(u.pubs||0)+((u.own||0) ? ' · بصوته '+toAr(u.own) : ''), "")); }catch(e){ sb.innerHTML = '<b class="stT2">دخلوا اليوم</b><div class="hint" style="padding:8px 2px">تعذّر التحميل</div>'; } }
  // الأجهزة والبلدان واللغات: أعداد مجمّعة من GEO9 (بلا عنوان ولا هوية ولا إذن موقع)، والبلد يعرفه الخادم من الاتصال
  const db = body.querySelector("#st3Dev"), gb = body.querySelector("#st3Geo");
  if ((db || gb) && window.GEO9){ try{
    const D = await GEO9.days(14), t = D[0] || {}, sum = (k, n)=>{ const o = {}; D.slice(0, n).forEach(d=>{ const m = d[k] || {}; for (const x in m) o[x] = (o[x]||0) + m[x]; }); return o; };
    const top = (o, n)=> Object.entries(o).sort((a, b)=>b[1]-a[1]).slice(0, n), tot = o=> Object.values(o).reduce((a, b)=>a+b, 0);
    const bar = (name, v, all)=>'<div class="stR"><span>'+q3esc(name)+'</span><b>'+toAr(v)+' <small style="font-weight:600;opacity:.6">'+(all ? toAr(Math.round(100*v/all))+"٪" : "")+'</small></b></div>';
    const DN = {iphone:"آيفون", ipad:"آيباد", android:"أندرويد", mac:"ماك", web:"الموقع"}, BN = {samsung:"سامسونج", xiaomi:"شاومي", huawei:"هواوي", oppo:"أوبو", vivo:"فيفو", pixel:"بكسل", realme:"ريلمي", oneplus:"ون بلس", tecno:"تكنو", infinix:"إنفينكس", other:"أخرى"};
    let rn = null; try{ rn = new Intl.DisplayNames(["ar"], {type:"region"}); }catch(e){}
    const cn = c=>{ if (c==="XX" || c==="T1") return "غير معروف"; try{ return (rn && rn.of(c)) || c; }catch(e){ return c; } };
    let ln = null; try{ ln = new Intl.DisplayNames(["ar"], {type:"language"}); }catch(e){}
    const lnm = c=>{ try{ return (ln && ln.of(c==="ckb" ? "ckb" : c==="zht" ? "zh-Hant" : c)) || c; }catch(e){ return c; } };
    if (db){
      const d0 = t.dev || {}, a0 = tot(d0), w = sum("dev", 7), aw = tot(w), br = sum("br", 7), lg = sum("lg", 7);
      db.innerHTML = '<b class="stT2">من أين دخلوا اليوم · '+toAr(t.n||0)+' <small style="font-weight:600;opacity:.6">(جدد: '+toAr(t.nw||0)+')</small></b>'
        + (a0 ? top(d0, 6).map(([k, v])=>bar(DN[k] || k, v, a0)).join("") : '<div class="hint" style="padding:8px 2px">لا شيء بعد اليوم.</div>')
        + '<b class="stT2" style="margin-top:10px">آخر 7 أيام · '+toAr(aw)+'</b>' + top(w, 6).map(([k, v])=>bar(DN[k] || k, v, aw)).join("")
        + (tot(br) ? '<b class="stT2" style="margin-top:10px">أجهزة أندرويد (7 أيام)</b>' + top(br, 6).map(([k, v])=>bar(BN[k] || k, v, tot(br))).join("") : "")
        + (tot(lg) ? '<b class="stT2" style="margin-top:10px">لغة التطبيق عندهم (7 أيام)</b>' + top(lg, 8).map(([k, v])=>bar(lnm(k), v, tot(lg))).join("") : "")
        + '<div class="hint" style="margin:6px 2px 0">يُحسب كل جهاز مرة في اليوم. العدّ بدأ مع الإصدار الذي أُضيف فيه هذا القسم.</div>';
    }
    if (gb){
      const c0 = t.cc || {}, c7 = sum("cc", 7), c14 = sum("cc", 14), mk = sum("madecc", 14), nw = sum("ncc", 14);
      gb.innerHTML = '<b class="stT2">البلدان اليوم</b>' + (tot(c0) ? top(c0, 8).map(([k, v])=>bar(cn(k), v, tot(c0))).join("") : '<div class="hint" style="padding:8px 2px">لا شيء بعد اليوم.</div>')
        + '<b class="stT2" style="margin-top:10px">أكثر البلدان (آخر 7 أيام)</b>' + (tot(c7) ? top(c7, 12).map(([k, v])=>bar(cn(k), v, tot(c7))).join("") : '<div class="hint" style="padding:8px 2px">لا شيء بعد.</div>')
        + (tot(mk) ? '<b class="stT2" style="margin-top:10px">أكثر البلدان تصميماً (14 يوماً)</b>' + top(mk, 10).map(([k, v])=>bar(cn(k), v, tot(mk))).join("") : "")
        + (tot(nw) ? '<b class="stT2" style="margin-top:10px">مستخدمون جدد حسب البلد (14 يوماً)</b>' + top(nw, 10).map(([k, v])=>bar(cn(k), v, tot(nw))).join("") : "")
        + '<div class="hint" style="margin:6px 2px 0">البلد تقريبي من الاتصال نفسه، بلا إذن الموقع، ولا يُحفظ إلا العدد.</div>';
    }
  }catch(e){ if (db) db.innerHTML = '<b class="stT2">من أين دخلوا اليوم</b><div class="hint" style="padding:8px 2px">تعذّر التحميل</div>'; if (gb) gb.innerHTML = '<b class="stT2">البلدان</b><div class="hint" style="padding:8px 2px">تعذّر التحميل</div>'; } }
  const tp = body.querySelector("#st3Tpl");
  if (tp && f.topTemplates){ try{
    const L = await f.topTemplates(12);
    tp.innerHTML = '<b class="stT2">أكثر القوالب استعمالاً</b>' + (L.length ? "" : '<div class="hint" style="padding:8px 2px">لم يُستعمل قالب بعد.</div>');
    for (const v of L){ const d = document.createElement("button"); d.type = "button"; d.className = "stU"; d.style.cssText = "width:100%;border:none;background:none;color:inherit;font:inherit;text-align:start;cursor:pointer";
      d.innerHTML = '<span class="ibAv">#</span><span class="tx"><b>قالب المقطع '+toAr(v.num||0)+(v.author ? " · "+q3esc(v.author) : "")+'</b><small>'+(v.surah ? "سورة "+q3esc(SURAH_NAMES[v.surah-1]) : "")+'</small></span><b style="margin-inline-start:auto;color:var(--accent)">'+toAr(v.tplUses||0)+' استعمال</b>';
      d.onclick = ()=>TPLV.open(v.num, v.author); tp.appendChild(d); }
  }catch(e){ tp.innerHTML = '<b class="stT2">أكثر القوالب استعمالاً</b><div class="hint" style="padding:8px 2px">تعذّر التحميل</div>'; } }
  const tb = body.querySelector("#st3Top");
  if (tb && f.topPublishers){ try{
    let c = null; try{ c = JSON.parse(localStorage.getItem("qc_top3")||"null"); }catch(e){}
    if (!c || Date.now() - c.at > 3600000){ c = Object.assign({at:Date.now()}, await f.topPublishers()); try{ localStorage.setItem("qc_top3", JSON.stringify(c)); }catch(e){} }
    tb.innerHTML = '<b class="stT2">أكثر الناشرين <small style="font-weight:600;opacity:.6">(من آخر '+toAr(c.total||0)+' مقطع)</small></b>';
    for (const u of c.list) tb.appendChild(row(u, 'مجموع الإعجابات: '+toAr(u.likes||0), toAr(u.n)+' مقطع')); }catch(e){ tb.innerHTML = '<b class="stT2">أكثر الناشرين</b><div class="hint" style="padding:8px 2px">تعذّر التحميل</div>'; } }
}};
/* حدّ البلاغات: بعد كم بلاغ يُخفى المقطع وحده حتى يراجعه المطوّر */
const REP3 = {async open(){
  const f = FB2(); if (!f || !f.repHide) return; let cur = 3; try{ cur = await f.repHide(); }catch(e){}
  const O = [["2","بلاغان"],["3","3 بلاغات"],["5","5 بلاغات"],["10","10 بلاغات"],["20","20 بلاغاً"],["0","لا يُخفى وحده أبداً"]];
  const c = await ACT.choose("بعد كم بلاغ يُخفى المقطع وحده؟ (يُحسب لكل حساب بلاغ واحد، والمخفي يبقى في «المخفيات» حتى تراجعه)", O.map(o=>o[1]), null, (O.find(o=>+o[0]===cur)||[])[1]);
  if (!c) return; const n = +O.find(o=>o[1]===c)[0];
  try{ await f.setRepHide(n); tipToast(n ? "الحدّ الآن: "+c+" ✓" : "أُوقف الإخفاء التلقائي ✓"); }catch(e){ tipToast("تعذّر الحفظ"); }
}};

/* حدّ النشر: كم مقطعاً ينشر الشخص الواحد في اليوم (الأصل خمسة) */
const DAY3 = {async open(){
  const F = window.QCFB; if (!F || !F.setDaily){ tipToast("تحقق من الإنترنت"); return; } let n = 5; try{ n = await F.daily(true); }catch(e){}
  const bx = GLASS15.open('<div class="g15H">حدّ النشر في اليوم</div><p class="d15P">كم مقطعاً ينشر الشخص الواحد في اليوم؟ يسري على الجميع خلال دقائق، وحدّك أنت 10 دائماً.</p><div class="d15"><button type="button" data-d="-1" aria-label="أقل">−</button><b></b><button type="button" data-d="1" aria-label="أكثر">+</button></div><button type="button" class="btn primary r15Y">احفظ</button>', {center:true});
  const p = ()=>{ bx.querySelector(".d15 b").textContent = n; bx.querySelector('[data-d="-1"]').disabled = n <= 1; bx.querySelector('[data-d="1"]').disabled = n >= 10; }; p();
  bx.querySelector(".d15").onclick = e=>{ const b = e.target.closest("[data-d]"); if (!b) return; n = Math.max(1, Math.min(10, n + +b.dataset.d)); p(); try{ hap("select"); }catch(x){} };
  bx.querySelector(".r15Y").onclick = async ()=>{ try{ await F.setDaily(n); GLASS15.close(); tipToast("صار الحدّ "+n+" في اليوم ✓"); }catch(e){ tipToast("تعذّر الحفظ"); } };
}};

/* ================== كشف الموسيقى تحت التلاوة (للصوت الذي يرفعه المستخدم) ==================
   لا يرفض شيئاً وحده: إن اشتبه أُرسل المقطع إلى «قيد المراجعة». نموذج YAMNet الصغير (4 م.ب) يعمل على الجهاز ولا يُرسل الصوت إلى أي مكان.
   القياس (docs/music-check.md): 76 تلاوة لعشرين قارئاً لم يُشتبه في أيٍّ منها؛ والموسيقى الواضحة تحت التلاوة تُكشف غالباً، والخافتة جداً قد تمرّ. */
window.MUSIC3 = (function(){
  const VER = "0.10.14", CDN = new URL("lib/mediapipe", location.href).href; // داخل التطبيق: يعمل بلا إنترنت
  const MODEL = "https://raw.githubusercontent.com/www774475437-svg/quran-chroma/main/asr/yamnet.tflite";
  const MUSIC = 132, T_MEAN = 0.40, T_FRAC = 0.33; // رقم صنف «Music» في YAMNet، والحدّان من القياس
  const R = new WeakMap(); let clsP = null;
  async function modelBytes(){
    if (!window.__qcMusicModel) try{ const l = await fetch("asr/yamnet.tflite"); if (l.ok) return new Uint8Array(await l.arrayBuffer()); }catch(e){}
    const url = window.__qcMusicModel || MODEL; let c = null;
    try{ c = await caches.open("qc-asr-v1"); const h = await c.match(url); if (h) return new Uint8Array(await h.arrayBuffer()); }catch(e){}
    const r = await fetch(url); if (!r.ok) throw new Error("model "+r.status); const u = new Uint8Array(await r.arrayBuffer());
    if (c) try{ await c.put(url, new Response(u.slice().buffer)); }catch(e){}
    return u;
  }
  function classifier(){
    if (!clsP) clsP = (async ()=>{ const m = await import(CDN+"/audio_bundle.mjs"); const fs = await m.FilesetResolver.forAudioTasks(CDN+"/wasm");
      return m.AudioClassifier.createFromOptions(fs, {baseOptions:{modelAssetBuffer: await modelBytes()}, maxResults:-1}); })().catch(e=>{ clsP = null; throw e; });
    return clsP;
  }
  /* يُرجع {mean, frac, n, flag} */
  async function analyze(buf){
    const ac = await classifier(), sr = buf.sampleRate, n = Math.min(buf.length, Math.floor(sr*180)), a = buf.getChannelData(0).subarray(0, n);
    const step = Math.floor(sr*10); let sum = 0, hot = 0, cnt = 0; // عشر ثوانٍ في كل مرة حتى لا تتوقف الصفحة
    for (let o=0; o<n; o+=step){
      const part = a.subarray(o, Math.min(n, o+step)); if (part.length < sr*0.5) break;
      const res = ac.classify(part, sr);
      for (const r of res){ const cats = r.classifications && r.classifications[0] && r.classifications[0].categories || []; let m = 0; for (const c of cats) if (c.index===MUSIC){ m = c.score; break; } sum += m; if (m > 0.5) hot++; cnt++; }
      await new Promise(r=>setTimeout(r, 0));
    }
    const mean = cnt ? sum/cnt : 0, frac = cnt ? hot/cnt : 0;
    return {mean, frac, n:cnt, flag: cnt >= 3 && (mean >= T_MEAN || frac >= T_FRAC)};
  }
  function check(buf){ if (!buf || R.has(buf)) return; R.set(buf, {state:"run"}); analyze(buf).then(x=>R.set(buf, Object.assign({state:"done"}, x))).catch(e=>{ console.warn("music:", e); R.set(buf, {state:"err"}); }); }
  /* 1 = يُشتبه بموسيقى، 0 = نظيف، null = لم يكتمل الفحص */
  function result(buf){ const x = buf && R.get(buf); return x && x.state==="done" ? (x.flag ? 1 : 0) : null; }
  return {check, result, analyze};
})();

/* ================== خانة المطوّر: لا تختفي من حساب المطوّر، وصفحات المراجعة والحظر الجديدة ================== */
const HELD = {open(){
  const f = FB2();
  PAGE2.open("قيد المراجعة", async pg=>{
    const paint = async ()=>{
      pg.body.innerHTML = '<div class="hint q2g" style="margin:4px 4px 12px">مقاطع حُجزت قبل أن تظهر للناس: خلفية يُشتبه أن فيها ذات روح، أو صوت لم يتعرّف التطبيق أنه قرآن. انظر إليها ثم اقبلها أو ارفضها. لا يُحذف شيء وحده.</div><div class="heldL"></div>';
      const L = pg.body.querySelector(".heldL"); let list = [];
      try{ list = await f.heldVideos(); }catch(e){ L.innerHTML = '<div class="hint">تعذّر التحميل</div>'; return; }
      if (!list.length){ L.innerHTML = '<div class="hint" style="text-align:center;padding:30px 0">لا شيء ينتظر المراجعة ✓</div>'; return; }
      for (const v of list){
        const c = document.createElement("div"); c.className = "heldCard";
        c.innerHTML = '<video controls playsinline preload="metadata"></video><div class="hT"><span></span><span>#'+toAr(v.num||0)+'</span></div><div class="hS"></div><div class="hB"><button type="button" class="ok">قبول ونشر</button><button type="button" class="no">رفض</button><button type="button" class="who">الناشر</button></div>';
        c.querySelector("video").src = f.videoUrl(v); if (v.th) c.querySelector("video").poster = v.th;
        c.querySelector(".hT span").textContent = v.author || "—"; c.querySelector(".hS").textContent = (v.hr==="living" ? "يُشتبه أن في الخلفية ذات روح"+(v.lw ? " ("+v.lw+")" : "") : v.hr==="bg" ? "لم يكتمل فحص الخلفية" : v.hr==="music" ? "يُشتبه أن تحت التلاوة موسيقى" : "لم يتعرّف التطبيق أنه قرآن")+" · "+(v.cap||"")+" · "+ago2(v.at);
        c.querySelector(".ok").onclick = async ()=>{ try{ await f.holdDecide(v, true); if (window.QCFB && QCFB.tgAct) QCFB.tgAct(v.num, "send"); c.remove(); tipToast("قُبل ونُشر ✓"); }catch(e){ tipToast("تعذّر"); } };
        c.querySelector(".no").onclick = async ()=>{ const why = await ACT.choose("سبب الرفض", ["فيه ذوات أرواح", "فيه موسيقى أو غناء", "كلام غير القرآن", "محتوى مخالف", "الصوت غير واضح", "سبب آخر"]); if (!why) return;
          if (why==="فيه ذوات أرواح" && window.LIVING){ if (await LIVING.strike(v)) c.remove(); return; }
          try{ await f.holdDecide(v, false, why); c.remove(); tipToast("رُفض — يبقى محفوظاً ولا يظهر للناس"); }catch(e){ tipToast("تعذّر"); return; }
          const more = await ACT.choose("هل تريد إجراءً مع الناشر «"+(v.author||"")+"»؟", ["تحذير أو حظر…"]); if (more) BAN3.flow(v.uid, v.author, {vnum:v.num, why}); };
        c.querySelector(".who").onclick = ()=>PUB.open(v.uid, v.author);
        L.appendChild(c);
      }
    };
    paint();
  });
}};
const BAN3 = (function(){
  let dev = null; // حظر هذا الجهاز إن وُجد
  const acct = ()=>{ const f = FB2(), b = f && f.banState ? f.banState() : null; return b && (!b.until || b.until > Date.now()) && !b.noReport ? b : null; };
  const onlyMsg = b => b && b.noMsg && !b.scope && !b.until && /مراسل/.test(b.why||"");
  const live = ()=>{ const a = acct(), d = dev && (!dev.until || dev.until > Date.now()) ? dev : null; return (a && !onlyMsg(a) ? a : null) || d; };
  const blocksPublish = ()=> !!live();
  const blocksApp = ()=>{ const b = live(); return !!(b && b.scope==="app"); };
  const until = b => b.until ? "حتى "+new Date(b.until).toLocaleDateString("ar") : "حتى يُرفع";
  function contact(){ const f = FB2(), b = acct(); if (b && b.noMsg){ tipToast("مراسلتك لنا موقوفة"); return; } if (!f || !f.user){ WELC.open("سجّل الدخول لتراسلنا، ويصلك الرد في التطبيق."); return; } QC2.contact && QC2.contact("report"); }
  function explain(){
    const b = live(); if (!b) return;
    ACT.open([["mail", "راسلنا لعرض مشكلتك", contact]], "حسابك موقوف عن النشر "+until(b)+(b.why ? " — السبب: "+b.why : "")+". تستطيع التصميم والحفظ في هاتفك كما تشاء.");
  }
  function wall(){
    let w = document.getElementById("banWall"); const b = live();
    if (!blocksApp()){ if (w) w.remove(); return; }
    if (FB2() && FB2().isAdmin && FB2().isAdmin()) return;
    if (!w){ w = document.createElement("div"); w.id = "banWall"; document.body.appendChild(w); }
    const a = acct();
    w.innerHTML = '<div class="bw"><img alt="" src="icon-192.png" width="84" height="84" style="border-radius:22px"><h2>أُوقف استعمال التطبيق</h2><p>'+(dev && !a ? "أُوقف هذا الجهاز" : "أُوقف حسابك")+' '+until(b)+'.</p>'+(b.why ? '<p>السبب: '+q3esc(b.why)+'</p>' : '')+((a && a.noMsg) ? '' : '<button type="button" class="btn primary">راسلنا لعرض مشكلتك</button>')+'</div>';
    const bt = w.querySelector("button"); if (bt) bt.onclick = ()=>{ const f = FB2(); if (!f || !f.user){ WELC.open("سجّل الدخول بحسابك لتراسلنا."); return; } w.style.display = "none"; QC2.contact && QC2.contact("report"); const iv = setInterval(()=>{ if (!document.querySelector(".q2Page.show")){ clearInterval(iv); w.style.display = ""; } }, 1500); };
  }
  async function check(){
    const f = FB2(); if (!f || !f.devBanOf) return;
    try{ dev = await f.devBanOf(); }catch(e){ dev = null; }
    try{ const b = acct(); if (b && b.dev && !dev){ await f.selfDevBan(); dev = await f.devBanOf(); } }catch(e){}
    wall();
  }
  /* المطوّر أو المشرف: تحذير، أو حظر بأحد الأنواع الأربعة، ثم المدة والسبب */
  async function flow(tu, name, ctx){
    const f = FB2(); if (!tu || !f) return; ctx = ctx || {};
    const K = ["تحذير فقط (رسالة تصله)", "حظر حسابه من النشر", "حظر جهازه كله من النشر", "حظر حسابه من التطبيق", "حظر جهازه كله من التطبيق", "إيقاف مراسلته لنا"];
    const c = await ACT.choose("الإجراء مع «"+(name||"المستخدم")+"»", K); if (!c) return;
    const i = K.indexOf(c);
    let why = ctx.why || "";
    if (!why){ why = await ACT.choose("السبب", ["فيه موسيقى أو غناء", "كلام غير القرآن", "محتوى مخالف", "سبّ أو إساءة", "تكرار مزعج", "سبب آخر"]); if (!why) return; }
    if (i===0){ try{ await f.send(tu, "تحذير من إدارة «القرآن كروما»: "+why+(ctx.vnum ? " (المقطع رقم "+ctx.vnum+")" : "")+". تكرار المخالفة يوقف حسابك عن النشر."); tipToast("أُرسل التحذير ✓"); }catch(e){ tipToast("تعذّر إرسال التحذير"); } return; }
    if (i===5){ try{ const old = (await f.bans()).find(b=>b.id===tu); await f.ban(tu, Object.assign({name:name||"", why:"إيقاف مراسلته"}, old||{}, {noMsg:true})); tipToast("أُوقفت مراسلته ✓"); }catch(e){ tipToast("تعذّر"); } return; }
    const D = ["يوم واحد", "أسبوع", "شهر", "دائم حتى أرفعه"], dc = await ACT.choose("المدة", D); if (!dc) return;
    const day = 86400000, o = {name:name||"", why, scope:i>=3 ? "app" : "pub"};
    if (i===2 || i===4) o.dev = true;
    const di = D.indexOf(dc); if (di===0) o.until = Date.now()+day; else if (di===1) o.until = Date.now()+7*day; else if (di===2) o.until = Date.now()+30*day;
    if (ctx.vnum) o.vnum = ctx.vnum;
    try{ await f.ban(tu, o); tipToast("تم ✓ "+c); }catch(e){ tipToast("تعذّر الحظر"); }
  }
  return {flow, check, explain, blocksPublish, blocksApp, wall};
})();
qcTry("ban3", ()=>{
  const run = ()=> setTimeout(()=>BAN3.check(), 1200);
  window.addEventListener("qc2fb", run); window.addEventListener("qc2me", ()=>setTimeout(()=>BAN3.check(), 300));
  if (FB2() && FB2().devBanOf) run();
});

/* الناشر: حال مقاطعه المحجوزة (قُبلت أو رُفضت)، وبعد ثلاثة رفضات متتالية يُعرض عليه «راسلنا لعرض مشكلتك» */
qcTry("heldMine", ()=>{
  async function sync(){
    const f = FB2(); if (!f || !f.user || !f.myVideoStates) return;
    let all = []; try{ all = await libList(); }catch(e){ return; }
    const wait = all.filter(x=>x.pubState==="review" && x.pubNum); if (!wait.length) return;
    let st = []; try{ st = await f.myVideoStates(); }catch(e){ return; }
    let changed = false, rejectedNow = 0;
    for (const it of wait){ const s = st.find(x=>x.num===it.pubNum); if (!s) continue;
      if (!s.hidden && s.hold!=="review"){ it.pubState = "done"; changed = true; await libDb("readwrite", t=>t.put(it)); tipToast("قُبل مقطعك ونُشر ✓ رقم "+toAr(it.pubNum)); }
      else if (s.hold==="no"){ it.pubState = "rejected"; it.pubErr = s.why||""; changed = true; rejectedNow++; await libDb("readwrite", t=>t.put(it)); } }
    if (!changed) return; libCache = null; try{ paintProfile(); }catch(e){}
    if (rejectedNow){
      const mine = (await libList()).filter(x=>x.pubNum && (x.pubState==="rejected" || x.pubState==="done")).sort((a,b)=>b.pubNum-a.pubNum);
      let run = 0; for (const x of mine){ if (x.pubState==="rejected") run++; else break; }
      const msg = "لم يُقبل مقطعك للنشر العام"+(wait[0].pubErr ? " — السبب: "+wait[0].pubErr : "")+". التصميم والحفظ في هاتفك لا يمنعه أحد.";
      if (run >= 3) ACT.open([["mail", "راسلنا لعرض مشكلتك", ()=>{ try{ QC2.contact && QC2.contact("report"); setTimeout(()=>{ const t = document.querySelector(".q2Page.show textarea, .q2Page.show input[type=text]"); if (t && !t.value){ t.value = "السلام عليكم، أردت نشر مقاطعي للعامة ورُفضت أكثر من مرة، وأرجو مراجعتها."; t.dispatchEvent(new Event("input", {bubbles:true})); } }, 700); }catch(e){} }]], msg+" رُفضت لك "+toAr(run)+" مقاطع متتالية.");
      else tipToast(msg);
    }
  }
  setInterval(sync, 4*60000); setTimeout(sync, 15000); Q3.heldSync = sync;
});

/* خانة المطوّر تظهر دائماً لحساب المطوّر والمشرفين في أول الإعدادات والصفحة الشخصية، ومعها «قيد المراجعة» */
qcTry("devPin", ()=>{
  function pin(){
    const f = FB2(), on = !!(f && f.isStaff && f.isStaff());
    for (const host of [document.getElementById("p-settings"), document.getElementById("p-profile")]){
      if (!host) continue; let el = host.querySelector(":scope > .hubPin");
      if (!on){ if (el) el.remove(); continue; }
      const A = f.isAdmin(), one = A && host.id==="p-settings", top = host.querySelector(":scope > .devTop");   // المطوّر في الإعدادات: بطاقته الكبيرة تكفي، فلا يتكرر الزر تحتها
      if (one && !f.can("hide")){ if (el) el.remove(); continue; }
      if (!el){ el = document.createElement("div"); el.className = "hubPin setGroup"; } if (top){ if (top.nextSibling!==el) top.after(el); } else if (!el.parentNode) host.insertBefore(el, host.firstChild);
      el.innerHTML = (one ? "" : '<button type="button" class="setRow set2Row" data-k="hub">'+tile2("shield", "gold")+'<span class="tx"><b>'+(A ? "خانة المطوّر" : "خانة المشرف")+'</b><small>الإشراف، البلاغات، المشرفون، الإحصائيات</small></span><span class="chev">‹</span></button>')
        + (f.can("hide") ? '<button type="button" class="setRow set2Row" data-k="held">'+tile2("timer", "orange")+'<span class="tx"><b>قيد المراجعة</b><small>مقاطع حُجزت تنتظر قبولك أو رفضك</small></span><span class="hubN"></span><span class="chev">‹</span></button>' : '');
      if (!one) el.querySelector('[data-k="hub"]').onclick = ()=>{ const d = document.getElementById("devRow"); if (A && d) d.click(); else MOD.hub(); };
      const hb = el.querySelector('[data-k="held"]'); if (hb){ hb.onclick = ()=>HELD.open(); if (f.heldVideos) f.heldVideos().then(l=>{ if (l.length) hb.querySelector(".hubN").textContent = toAr(l.length); }).catch(()=>{}); }
    }
  }
  window.addEventListener("qc2me", ()=>setTimeout(pin, 200)); window.addEventListener("qc2fb", ()=>setTimeout(pin, 1500)); setTimeout(pin, 3000);
  Q3.pin = pin;
});

/* الإبلاغ عن صورة ناشر: بالضغط على صورته في صفحته */
qcTry("picReport", ()=>{
  document.addEventListener("click", e=>{
    const im = e.target.closest && e.target.closest(".pubAv img"); if (!im) return;
    const pg = im.closest(".q2Page"), f = FB2(); if (!f || !f.report2) return;
    ACT.open([["flag", "إبلاغ عن هذه الصورة", async ()=>{ const why = await ACT.choose("سبب الإبلاغ", ["فيها ذوات أرواح", "مخالفة للأدب أو الشرع", "رموز مخالفة", "سبب آخر"]); if (!why) return;
      const who = pg && pg.dataset.uid || ""; try{ await f.report2({id:"pic:"+who, num:0, uid:who}, "صورة الحساب: "+why, "pic"); tipToast("وصل بلاغك ✓ شكراً لك"); }catch(x){ tipToast("تعذّر إرسال البلاغ"); } }, "red"]], "صورة الحساب");
  });
});

/* ================== تعديل مقطع منشور (المطوّر، أو مشرف له صلاحية «تعديل المقاطع») ==================
   يُفتح المقطع في المحرر بآياته وقارئه وقالبه، يُصحَّح تقسيمه، ثم «إنشاء»، ثم «استبدل المقطع المنشور»:
   يُرفع الملف المصحَّح ويحلّ محل القديم، ويبقى رقم المقطع وناشره وإعجاباته كما هي. */
const FIX3 = (function(){
  let cur = null;
  const can = v => !!v.surah && !!v.reciter && !(v.bg && String(v.bg).indexOf("p:")!==0) && !v.own;
  async function start(v){
    const f = FB2(); if (!f || !f.can || !f.can("fix")){ tipToast("هذه للمطوّر والمشرفين"); return; }
    if (!can(v)){ ACT.open([["eyeoff", "إخفاؤه عن الجميع", async ()=>{ try{ await f.setHidden(v.id, true); tipToast("أُخفي المقطع"); }catch(e){ tipToast("تعذّر"); } }, "orange"]], "هذا المقطع بصوت أو خلفية من عند صاحبه، فلا يُعاد صنعه من هنا. يمكنك إخفاؤه ومراسلة صاحبه."); return; }
    cur = {id:v.id, num:v.num, author:v.author||"", surah:v.surah, from:v.from, to:v.to, w:v.w, h:v.h};
    window.__qcFrom = null;
    try{ PAGE2.closeAll(); }catch(e){}
    try{ if (+v.w && +v.h){ const asp = v.w > v.h*1.2 ? "16:9" : v.h > v.w*1.2 ? "9:16" : "1:1"; const b = document.querySelector('#aspect button[data-v="'+asp+'"], [data-asp="'+asp+'"]'); if (b && !b.classList.contains("on")) b.click(); } }catch(e){}
    await USECLIP.open(v);
    setTimeout(()=>{ try{ ED.open("cut"); }catch(e){} tipToast("صحّح التقسيم، ثم «إنشاء»، وبعدها «استبدل المقطع المنشور #"+toAr(v.num||0)+"»"); }, 500);
    paintBtn();
  }
  function match(it){ return !!(cur && it && it.meta && it.meta.surah===cur.surah && it.meta.from===cur.from && it.meta.to===cur.to); }
  function paintBtn(){
    const ov = document.getElementById("mkOv"); if (!ov) return; let b = document.getElementById("mkFix");
    if (!b){ b = document.createElement("button"); b.id = "mkFix"; b.type = "button"; b.className = "btn primary onDone"; const acts = ov.querySelector(".acts"); acts.insertBefore(b, acts.firstChild); b.onclick = replace; }
    const it = window.__lastLib, on = match(it);
    b.style.display = on ? "" : "none"; if (on) b.textContent = "استبدل المقطع المنشور #"+toAr(cur.num||0);
    const pb = document.getElementById("mkPub"); if (pb) pb.classList.toggle("primary", !on);
  }
  async function replace(){
    const f = FB2(), it = window.__lastLib, b = document.getElementById("mkFix"); if (!f || !match(it) || !b || b.disabled) return;
    const c = await ACT.choose("استبدال المقطع المنشور #"+toAr(cur.num||0)+" («"+cur.author+"») بهذا المقطع المصحَّح؟ يبقى رقمه وناشره وإعجاباته.", ["نعم، استبدله"]); if (!c) return;
    b.disabled = true; const t0 = b.textContent;
    try{
      const blob = await MP4.fix(it.blob);
      if (blob.size > 40*1048576) throw new Error("المقطع أكبر من 40 ميغابايت. اصنعه بجودة 720");
      const up = await f.fixUpload(blob, cur.num, p=>{ b.textContent = "جاري الرفع… "+Math.round(p*100)+"%"; });
      b.textContent = "جاري الحفظ…";
      await f.fixVideo({id:cur.id, num:cur.num, author:cur.author}, {url:up.url, size:up.size, w:it.w, h:it.h, dur:it.dur, tpl:it.tpl, th:it.th});
      tipToast("استُبدل المقطع #"+toAr(cur.num||0)+" ✓ يراه الجميع مصحَّحاً"); try{ hap("success"); }catch(e){}
      cur = null; b.style.display = "none"; try{ MK.hide(); }catch(e){} try{ localStorage.removeItem("qc_feed1"); loadFeed(false); }catch(e){}
    }catch(e){ tipToast("تعذّر الاستبدال: "+String(e && e.message || e).slice(0, 90)); b.textContent = t0; }
    b.disabled = false;
  }
  qcTry("fix3", ()=>{ const ov = document.getElementById("mkOv"); if (ov) new MutationObserver(()=>{ if (ov.classList.contains("done")) setTimeout(paintBtn, 300); }).observe(ov, {attributes:true, attributeFilter:["class"]}); });
  return {start, get cur(){ return cur; }};
})();


/* ===== [5.6.3] صفحة «عن التطبيق» بترتيب «تبيان القرآن»: المطوّر، التحديثات، التطبيق، المصادر والتراخيص، ثم الاسم والإصدار ===== */
window.ABOUT3 = (function(){
  const I = p=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';
  const ICO = {
    person:'<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.6-3.6 3.4-5.6 7-5.6s6.4 2 7 5.6"/>',
    send:'<path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5z"/>',
    news:'<circle cx="12" cy="12" r="9"/><path d="M12 16V8.2M8.4 11.6 12 8l3.6 3.6"/>',
    play:'<rect x="3.2" y="5" width="17.6" height="14" rx="3.4"/><path d="M10.4 9.3v5.4l4.5-2.7z" fill="currentColor"/>',
    shield:'<path d="M12 3l7 3v5.5c0 4.4-2.9 8.1-7 9.5-4.1-1.4-7-5.1-7-9.5V6z"/><path d="m9 12 2.2 2.2L15.2 10"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.2"/>',
    doc:'<path d="M7 3h7l4 4v14H7zM14 3v4h4M9.8 12h4.6M9.8 16h4.6"/>',
    down:'<path d="M12 4v11M7.5 11 12 15.5 16.5 11M5 20h14"/>',
    phone:'<rect x="6.5" y="2.8" width="11" height="18.4" rx="2.8"/><path d="M12 9v5M9.5 11.5h5"/>',
    look:'<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor"/>',
    code:'<path d="m8.5 8-4 4 4 4M15.5 8l4 4-4 4M13.4 5.5l-2.8 13"/>'
  };
  const esc = t=>String(t).replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  function row(k, t, s, o){
    o = o || {};
    const tag = o.href ? "a" : (o.fn ? "button" : "div");
    const at = o.href ? ' href="'+esc(o.href)+'"'+(o.same ? '' : ' target="_blank" rel="noopener"')+(o.dl ? ' download' : '') : (o.fn ? ' type="button"' : '');
    return '<'+tag+' class="setRow ab3Row'+(o.href || o.fn ? '' : ' flat')+'"'+at+(o.id ? ' data-a="'+o.id+'"' : '')+'><span class="ico">'+I(ICO[k])+'</span><span class="tx"><b>'+esc(t)+'</b>'+(s ? '<small>'+esc(s)+'</small>' : '')+'</span>'+(o.href || o.fn ? '<span class="chev">‹</span>' : '')+'</'+tag+'>';
  }
  const shown = id=>{ const e = document.getElementById(id); return !!(e && e.style.display!=="none"); };
  const ver = ()=>{ try{ return QC2.VERSION || ""; }catch(e){ return ""; } };

  /* ما أضيف في آخر تحديث: يُحدَّث مع كل نسخة */
  const NEWS = {v:"5.31", items:[
    ["مظهر واحد مثل «تبيان القرآن»","الأزرار والمفاتيح والمنزلقات وأشرطة الاختيار والأوراق الصاعدة بشكل واحد في كل الصفحات، فاتحاً وليلياً."],
    ["الصفحات تفتح في مكانها","تكبر الصفحة وتتضح بدل أن تدخل من الجانب. واسحب من حافة الشاشة لترجع، فتتبع الصفحة إصبعك."],
    ["صوت المقدمة يتبع قارئ الصفحة","إذا قلبت إلى صفحة بقارئ آخر انتقل الصوت إليه فوراً، وإن رجعت إليه بدأ من أوله."],
    ["«مشاهدة» من صفحة القارئ","السورة كاملة على خلفية حقيقية، وتحفظها فيديو أو تفتحها في المصمّم لتعدّلها."],
    ["اسم السورة واسم القارئ في الفيديو","من لوحة «النص»: اسم السورة بخط المصحف في الأعلى، واسم القارئ في الأسفل بالخط واللون الذي تختاره."],
    ["خلفيات جاهزة","صور ومقاطع حقيقية في لوحة «الخلفية»، تضغط إحداها فتصير خلف الآيات."],
    ["القالب يغيّر كل شيء","الخط والألوان والأحجام وتلوين الكلمة، لا التفسير والترجمة وحدهما. وزر «أضف قالبي الحالي» في أول القوالب."],
    ["الشاشة لا تنطفئ وأنت تشاهد","تبقى مضاءة ما دام المقطع يعمل، وخمس دقائق بعد توقفه. والمدة من الإعدادات."],
    ["تذكيرات على الجوال","تذكير بتحدّي الأسبوع، وبتصميم لم تكمله، وبقارئ جديد. الضغط عليه يفتح مكانه في التطبيق."],
    ["الأرقام 1 2 3","في كل الصفحات والمقدمة، بشكل واحد واضح."],
    ["خلفيات متعددة في «للنشر»","أضف عدة صور أو مقاطع، ورتّبها كما تريد، فتتعاقب في الفيديو بتلاشٍ هادئ."],
    ["لكل آية خلفية","زر فوق الأدوات: كل آية لها صورتها أو مقطعها، والتي بعدها لها غيرها. أو لكل جزء، أو بالترتيب على طول الفيديو."],
    ["إبطاء فيديو الخلفية وقصّه","لكل فيديو في الخلفيات: السرعة (×0.75 و×0.5 و×0.25) والقصّ من أوله أو آخره."],
    ["الأسود أسود خالص","خلفية القالب الذهبي صارت سوداء تماماً مثل الجوانب."],
    ["زر الخطوط الثلاثة في «المقاطع»","بطاقة واحدة فيها كل الخيارات: وضع الاستماع، والتقليب التلقائي، ومؤقت النوم، والتفسير، والبحث، ونوع المقاطع."],
    ["وضع الاستماع","المقاطع بالصوت وحده، واحداً بعد الآخر، ولو أطفأت الشاشة أو خرجت من التطبيق. ومعه مؤقت يوقفه بعد مدة تختارها."],
    ["التقليب التلقائي","إذا شغّلته ينتهي المقطع فينتقل وحده إلى الذي بعده. وهو مغلق حتى تفتحه."],
    ["تفسير آيات المقطع","تفسير الآيات التي تُتلى الآن، من الميسّر أو السعدي أو ابن كثير أو غيرها، والمقطع مستمر خلفه."],
    ["البحث بالسورة أو الآية","اكتب «طه 25» أو كلمات من الآية، فتظهر كل المقاطع التي فيها، من كل القرّاء."],
    ["ما لم تره أولاً","تظهر لك المقاطع الجديدة عليك أولاً، وما شاهدته يتأخر إلا الرائج. واضغط «لك» وأنت فيها لترجع إلى الأعلى وتحدّث."],
    ["مقطع اليوم","مقطع يختاره المطوّر، فيظهر أولاً لكل من يفتح «المقاطع» ذلك اليوم."],
    ["المشاهدات بجانب المقطع","عددها تحت أيقونة العين، وتُجمع وتُرسل مرة واحدة كل دقيقتين."],
    ["ثبّت ثلاثة من مقاطعك","من «⋯» على مقطعك: «تثبيت في أعلى صفحتي»، فيراه زوّار صفحتك أولاً."],
    ["مجلدات المحفوظة","رتّب ما حفظته في مجلدات بأسماء تختارها، مثل «قبل النوم»."],
    ["صوت التلاوة من عندك","عند النشر تختار: صوتي أنا، أو قارئ من القائمة، أو اسم آخر. ويظهر تحت المقطع «من عند صاحب الحساب»."],
    ["ضع خلفيتك خلف أي كروما","من زر «ضع خلفيتك» تحت المقطع: تنتقل الآيات والقارئ والتصميم، وتختار أنت الخلفية."],
    ["أصل المقطع","المربع الصغير أسفل الأزرار فيه صورة صاحب الأصل. اضغطه لترى كل ما صُنع به."],
    ["رابط المقطع ببطاقة","المشاركة في واتساب تظهر بصورة من المقطع واسم السورة، وتفتح المقطع نفسه."],
    ["المقاسات الثلاثة دفعة واحدة","من نافذة الإنشاء: طولي ومربع وعرضي، واحداً بعد الآخر."],
    ["البسملة وقصّ الطرفين","إذا بدأ المقطع من أول السورة يظهر زر «بسم الله الرحمن الرحيم». ومن «أدوات القصّ» تقصّ من أول الفيديو أو آخره."],
    ["علامة «القرآن كروما» في الزاوية","شعار التطبيق صغيراً أبيض في أسفل يمين المقطع بدل الاسم المكتوب، ويُخفى من الإعدادات أو من زر ☰ فوق المعاينة."],
    ["زر ☰ فوق المعاينة","فيه مدة التقديم والرجوع، والعلامة، والحفظ التلقائي، وكل الإعدادات."],
    ["نسبة تجهيز التلاوة","دائرة ورقم يتقدم حتى تجهز التلاوة، وتبقى الأزرار تعمل أثناءها."],
    ["السحب بين الصفحات","اسحب بإصبعك من اليمين إلى اليسار لتنتقل إلى الأيقونة التالية في الشريط السفلي، وبالعكس للسابقة."],
    ["صورة كل شخص في مكانها","صورة الناشر تظهر على مقطعه وفي المنتدى والرسائل والإحصائيات، وتُحفظ في هاتفك فلا تُحمَّل كل مرة."],
    ["الدخول بجوجل بضغطة واحدة","تضغط «ادخل بحساب جوجل» فتظهر صفحة اختيار الحساب مباشرة."],
    ["محفوظاتي في المنتدى","اضغط على رسالة ثم «حفظ»، وتجدها في قائمة المنتدى ← «محفوظاتي». تبقى في هاتفك وحده."],
    ["عدد الرسائل الجديدة على زر المنتدى","رقم صغير على الزر بعدد ما كُتب منذ آخر مرة فتحت المنتدى، ويمكن إيقافه من قائمة المنتدى."],
    ["خط المقطع يُسحب", "صار أسمك: اضغط أي موضع فيه أو اسحبه فينتقل المقطع إليه، ويظهر الوقت فوق إصبعك."],
    ["بلا إنترنت", "صفحة المقاطع تخبرك حين تنقطع الشبكة، وتعود وحدها حين يرجع الاتصال."],
    ["أول السورة لا يُقطع", "كانت «الم» تُسمع «لام ميم» عند بعض القرّاء؛ صُحّح توقيت بدايات السور، وأُضيف فحص للصوت نفسه."],
    ["المقاطع تعمل من أول فتح", "أُصلح خطأ كان يُبقي المقطع صورة مغبّشة ومؤشراً يدور بلا نهاية."],
    ["اسمك أنت", "لا يأخذ أحد اسم غيره: الاسم من حسابك، وإن لم يوجد تُسأل عنه مرة."],
    ["المعاينة بملء الشاشة", "المقطع يغطي الشاشة كلها كما في تيك توك، وكل مقاس يظهر بشكله الحقيقي."],
    ["كبّر المعاينة وأنت تصمّم", "اسحب المقبض الذي تحت المعاينة إلى الأسفل فتكبر، وإلى الأعلى فتصغر."],
    ["أدوات القصّ في زر واحد", "التقسيم الذكي والذاتي والقصّ والضبط الدقيق تظهر حين تضغط «أدوات القصّ»."],
    ["زرّا التقديم والرجوع", "شكل واحد أوضح، واضغط مطوّلاً لتختار 5 أو 10 أو 20 ثانية (أو من الإعدادات)."],
    ["المقاطع تبدأ أسرع", "المقطع الظاهر يُحمَّل وحده أولاً، وأول مقطع يُجهَّز قبل أن تفتح الصفحة."],
    ["الدخول بضغطة واحدة", "بحساب Apple أو جوجل فقط، بلا كلمة مرور. ومن له حساب قديم بالبريد يدخل به من السطر الصغير."],
    ["تسجيل الخروج في آخر صفحتك", "وتحته حذف الحساب، ولا يتم إلا بعد كتابة كلمة «حذف»."],
    ["المنتدى", "صفحة يتحدث فيها المطوّر مع الأعضاء، بقواعدها ومشرفيها. زره بجانب الجرس."],
    ["الإشعارات", "الجرس في أعلى الصفحة الأولى، وعليه عدد الجديد: إعجاب، متابعة، ومن استعمل قالبك."],
    ["المقاطع تبدأ أسرع", "المقطع الظاهر يُعاد تشغيله وحده إن تأخر، ولمسة واحدة تكفي إن منعه الهاتف."],
    ["رقم المقطع", "اضغط مطوّلاً على اسم الناشر لترى رقم المقطع في النشر ورقمه بين كل ما صُمّم."],
    ["يعمل بلا إنترنت", "صفحات التطبيق ونص القرآن والتفسير الميسر والترجمة الإنجليزية صارت كلها داخله."],
    ["اصنع مقطعك", "من أي مقطع يعجبك في «المقاطع»: يُفتح بآياته وتصميمه لتضيف صورتك أو فيديوك."],
    ["استعمل هذا القالب", "خذ تصميم المقطع فقط، أو احفظه في قوالبك، أو انسخ منه ما تختار: القارئ والآيات والقالب."],
    ["بحث أسهل", "بحث الآيات والقرّاء في ورقة من الأسفل، ومصحف كامل لاختيار الآيات."],
    ["النشر في القرآن كروما", "نسبة الرفع أمامك، وإعادة الرفع إن انقطع."],
    ["حفظ تلقائي في الصور", "يُحفظ المقطع في الصور فور انتهائه، ويمكن إيقاف ذلك من الإعدادات."],
    ["توقيت كل كلمة", "قرّاء أكثر تُلوَّن كلماتهم مع التلاوة كلمة كلمة."]
  ]};
  function openNews(){
    PAGE2.open("ما الجديد", r=>{
      r.body.innerHTML = '<div class="setTitle">الإصدار '+esc(ver() || NEWS.v)+'</div><div class="setGroup ab3List">'
        + NEWS.items.map(x=>'<div class="ab3Li"><i></i><span><b>'+esc(x[0])+'</b><small>'+esc(x[1])+'</small></span></div>').join("") + '</div>';
    });
  }
  const LIC = [
    ["التفسير الميسر", "مجمع الملك فهد لطباعة المصحف الشريف", "نخبة من العلماء. محفوظ داخل التطبيق."],
    ["Saheeh International", "ترجمة معاني القرآن إلى الإنجليزية", "محفوظة داخل التطبيق."],
    ["alquran.cloud", "واجهة مفتوحة", "نص القرآن، والتفاسير والترجمات الأخرى التي تُجلب عند اختيارها."],
    ["Quran.com", "واجهة مفتوحة", "ترتيب أسطر صفحات المصحف."],
    ["quran-align", "Creative Commons Attribution 4.0 (CC BY 4.0)", "توقيت الكلمات لبعض القرّاء. github.com/cpfair/quran-align"],
    ["EveryAyah و MP3Quran", "تلاوات القرّاء", "تُشغَّل من مواقعها، وتُحفظ في جهازك إن نزّلتها."],
    ["نموذج التعرّف على التلاوة", "MIT License", "النموذج الصغير في «تبيان القرآن»، أصله quran-asr-tiny لصاحبه Abdou ثم دُرّب على تلاوات إضافية. يعمل على جهازك."],
    ["ONNX Runtime Web — Microsoft", "MIT License", "المحرّك الذي يشغّل نموذج التعرّف داخل التطبيق."],
    ["YAMNet و MediaPipe — Google", "Apache License 2.0", "كشف الموسيقى في الصوت الذي تضيفه، على جهازك."],
    ["الخطوط", "SIL Open Font License وترخيص مجمع الملك فهد", "خط حفص (KFGQPC)، Amiri و Amiri Quran، Tajawal، Noto Naskh Arabic، Poppins، Michroma، Share Tech Mono."],
    ["Firebase — Google", "Apache License 2.0", "الحساب والمقاطع المنشورة."]
  ];
  function openLic(){
    PAGE2.open("التراخيص", r=>{
      r.body.innerHTML = '<div class="hint" style="margin:2px 6px 12px">أصحاب المصادر المفتوحة التي يقوم عليها التطبيق، جزاهم الله خيراً.</div><div class="setGroup ab3List">'
        + LIC.map(x=>'<div class="ab3Li lic"><span><b dir="auto">'+esc(x[0])+'</b><em dir="auto">'+esc(x[1])+'</em><small dir="auto">'+esc(x[2])+'</small></span></div>').join("") + '</div>';
    });
  }
  function open(){
    PAGE2.open("عن التطبيق", r=>{
      let h = '<div class="setTitle">المطوّر</div><div class="setGroup">'
        + row("person", "أبو عبد الرحمن الأثري", "المطوّر")
        + row("send", "تواصل مع المطوّر", "تيليجرام", {href:"https://t.me/alhsaar4"}) + '</div>';
      h += '<div class="setTitle">التحديثات</div><div class="setGroup">' + row("news", "ما الجديد", "ما أضيف في آخر تحديث", {fn:1, id:"news"}) + '</div>';
      h += '<div class="setTitle">التطبيق</div><div class="setGroup ab3App">'
        + row("play", "المقدمة والمميزات", "شاهد ما يقدّمه التطبيق", {fn:1, id:"intro"})
        + (shown("lookRow") ? row("look", "مظهر المحرر", (document.getElementById("lookSub") || {}).textContent || "", {fn:1, id:"look"}) : "")
        + (shown("apkRow") ? row("down", "تحميل تطبيق الأندرويد", "ملف APK للتثبيت المباشر", {href:(document.getElementById("apkRow") || {}).getAttribute ? document.getElementById("apkRow").getAttribute("href") : "quran-chroma.apk", same:1, dl:1}) : "")
        + (shown("installRow") ? row("phone", "أضِف التطبيق إلى الشاشة الرئيسية", "من Safari: زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»") : "")
        + row("shield", "سياسة الخصوصية وشروط الاستعمال", "ما نجمعه وكيف تحذف بياناتك", {href:"privacy.html"})
        + (shown("devRow") ? row("code", "خانة المطوّر", "القوالب، الإحصائيات، المشرفون", {fn:1, id:"dev"}) + row("doc", "سجلّ تشغيل المقاطع", "للمطوّر: ما حدث عند تشغيل آخر المقاطع", {fn:1, id:"rdbg"}) : "") + '</div>';
      h += '<div class="setTitle">المصادر والتراخيص</div><div class="setGroup">'
        + row("info", "المصادر", "نص القرآن والتفاسير والترجمات من alquran.cloud، والتفسير الميسر لمجمع الملك فهد، والتلاوات من EveryAyah و MP3Quran")
        + row("doc", "التراخيص", "أصحاب نماذج الصوت والمصادر المفتوحة ورخصهم", {fn:1, id:"lic"}) + '</div>';
      h += '<div class="ab3Foot" data-a="ver">القرآن كروما • الإصدار '+esc(ver())+'</div>';
      r.body.innerHTML = h;
      r.body.classList.add("ab3");
      const click = id=>{ const e = document.getElementById(id); if (e) e.click(); };
      r.body.addEventListener("click", e=>{
        const a = e.target.closest("[data-a]"); if (!a) return;
        const k = a.dataset.a;
        if (k==="news") openNews(); else if (k==="lic") openLic(); else if (k==="intro") click("showIntro");
        else if (k==="rdbg") REELDBG.open(); else if (k==="look") click("lookRow"); else if (k==="dev") click("devRow");
        else if (k==="ver"){ click("verRow");                   // ١٥ ضغطة تفتح خانة المطوّر كما كانت
          setTimeout(()=>{ const g = r.body.querySelector(".ab3App"); if (g && shown("devRow") && !g.querySelector('[data-a="dev"]')) g.insertAdjacentHTML("beforeend", row("code", "خانة المطوّر", "القوالب، الإحصائيات، المشرفون", {fn:1, id:"dev"})); }, 1500); }
      });
    });
  }
  return {open, openNews, openLic};
})();

/* ===== [5.6.3] الآيفون: لون كتابة شريط الحالة يتبع الصفحة (داكن على الفاتح، أبيض على الداكن) ===== */
(function(){
  const h = window.webkit && webkit.messageHandlers && webkit.messageHandlers.qc;
  if (!h || window.TibyanHost) return;
  let last = null;
  function send(){
    const d = document.documentElement, b = document.body; if (!b) return;
    const reelDark = b.dataset.tab==="p-reels" && b.classList.contains("reels2") && !b.classList.contains("reelLand") && !b.classList.contains("pgOpen");
    const light = d.classList.contains("light") && !reelDark && !document.querySelector("#mkOv.show");
    if (light===last) return; last = light;
    try{ const p = h.postMessage({op:"theme", light:light}); if (p && p.catch) p.catch(()=>{}); }catch(e){}
  }
  try{
    new MutationObserver(send).observe(document.documentElement, {attributes:true, attributeFilter:["class"]});
    new MutationObserver(send).observe(document.body, {attributes:true, attributeFilter:["class", "data-tab"]});
    const mk = document.getElementById("mkOv"); if (mk) new MutationObserver(send).observe(mk, {attributes:true, attributeFilter:["class"]});
  }catch(e){}
  send(); setTimeout(send, 1200);
})();


/* ===== [5.7] المقاطع: مراقب يعيد تشغيل المقطع الظاهر إن لم يبدأ، وسجلّ صغير لما يحدث (للمطوّر) ===== */
window.REELDBG = (function(){
  const K = "qc_reeldbg";
  function log(ev, a, v, extra){
    try{
      const L = JSON.parse(localStorage.getItem(K) || "[]");
      L.push({t:Date.now(), ev, id:a && a.dataset ? a.dataset.vid : "", rs:v ? v.readyState : -1, ns:v ? v.networkState : -1, p:v ? v.paused : null, m:v ? v.muted : null, err:v && v.error ? v.error.code : 0, x:extra || ""});
      localStorage.setItem(K, JSON.stringify(L.slice(-40)));
    }catch(e){}
  }
  const list = ()=>{ try{ return JSON.parse(localStorage.getItem(K) || "[]"); }catch(e){ return []; } };
  function open(){
    PAGE2.open("سجلّ تشغيل المقاطع", r=>{
      const L = list().reverse();
      const txt = L.map(x=>new Date(x.t).toLocaleTimeString("en-GB")+" "+x.ev+" #"+String(x.id).slice(0, 6)+" rs"+x.rs+" ns"+x.ns+(x.p ? " paused" : "")+(x.m ? " muted" : "")+(x.err ? " err"+x.err : "")+(x.x ? " "+x.x : "")).join("\n");
      r.body.innerHTML = '<div class="hint" style="margin:2px 6px 10px">ما حدث عند تشغيل آخر المقاطع على هذا الهاتف. انسخه وأرسله عند وجود مشكلة.</div><button type="button" class="btn" id="rdCopy">نسخ السجل</button><pre dir="ltr" style="white-space:pre-wrap;font-size:11.5px;line-height:1.7;padding:12px;border-radius:16px;background:var(--panel);color:var(--text);margin-top:10px"></pre>';
      r.body.querySelector("pre").textContent = txt || "لا شيء بعد";
      r.body.querySelector("#rdCopy").onclick = async ()=>{ try{ await navigator.clipboard.writeText(txt); tipToast("نُسخ ✓"); }catch(e){} };
    });
  }
  return {log, list, open};
})();
qcTry("reelWatch", ()=>{
  const _act = REELPLAY.activate;
  REELPLAY.activate = function(a, v){
    _act.apply(this, arguments);
    clearTimeout(a._w1); clearTimeout(a._w2);
    const mine = ()=> REELPLAY.active===a && a.isConnected && !a.classList.contains("paused") && document.body.dataset.tab==="p-reels" || (REELPLAY.active===a && a.isConnected && a.classList.contains("solo"));
    a._w1 = setTimeout(()=>{
      if (!mine() || (!v.paused && v.readyState >= 2)) return;
      REELDBG.log("retry", a, v);
      try{
        if (!v.getAttribute("src") && v.dataset.src){ v.src = v.dataset.src; }
        else if (v.error || v.networkState===3 || (v.readyState===0 && v.networkState!==2)){ const u = v.dataset.src || v.currentSrc; v.removeAttribute("src"); v.load(); v.src = u; }
        v.preload = "auto";
        const p = v.play(); if (p && p.catch) p.catch(e=>{ REELDBG.log("reject", a, v, e && e.name); v.muted = true; a.classList.add("muted"); const q = v.play(); if (q && q.catch) q.catch(e2=>REELDBG.log("reject2", a, v, e2 && e2.name)); });
      }catch(e){ REELDBG.log("throw", a, v, String(e).slice(0, 40)); }
    }, 1600);
    a._w2 = setTimeout(()=>{
      if (!mine()) return;
      if (v.paused){ REELDBG.log("stuck", a, v); a.classList.add("paused"); a.classList.remove("buf"); }   // يظهر زر التشغيل، فلمسة واحدة تشغّله
      else if (v.readyState < 2){ REELDBG.log("slow", a, v); a.classList.add("buf"); }
    }, 5200);
  };
  // أخطاء المقطع نفسه
  const _b = REEL2.build; REEL2.build = function(x){ const a = _b.apply(this, arguments); try{ const v = a.querySelector("video"); v.addEventListener("error", ()=>REELDBG.log("error", a, v)); v.addEventListener("stalled", ()=>{ if (REELPLAY.active===a) REELDBG.log("stalled", a, v); }); }catch(e){} return a; };
  /* الآيفون قد يمنع بدء المقطع من غير لمسة (وضع توفير الطاقة مثلاً). فكل لمسة في صفحة المقاطع «تأذن» للمقطع الظاهر ولجاريه:
     يُطلب تشغيلهما داخل اللمسة نفسها، ويوقف غير الظاهر فوراً، فيبدأ بعدها وحده حين يصل دوره. */
  const blessed = new WeakSet();
  function bless(){
    try{
      const f = document.getElementById("feed"); if (!f || document.body.dataset.tab!=="p-reels") return;
      const all = [...f.querySelectorAll(".reel2")], fr = f.getBoundingClientRect();
      let i = all.findIndex(x=>{ const r = x.getBoundingClientRect(); return r.height && r.bottom > fr.top + 40; }); if (i < 0) return;
      for (const a of [all[i], all[i+1], all[i-1], all[i+2]]){
        if (!a) continue; const v = a.querySelector("video"); if (!v || blessed.has(v)) continue;
        if (!v.getAttribute("src")){ if (!v.dataset.src) continue; v.preload = "auto"; v.src = v.dataset.src; }
        blessed.add(v);
        if (REELPLAY.active===a){ if (v.paused && !a.classList.contains("paused")){ const p = v.play(); if (p && p.catch) p.catch(()=>{}); } continue; }
        const was = v.muted; v.muted = true; const p = v.play();
        const stop = ()=>{ if (REELPLAY.active!==a){ try{ v.pause(); }catch(e){} v.muted = was; } }; // لا يُعاد المقطع إلى أوله: يكمل من حيث وقف // صار هو الظاهر قبل أن يعود الطلب: لا يُعاد كتمه (كان سبب انقطاع الصوت)
        if (p && p.then) p.then(stop).catch(()=>{ blessed.delete(v); if (REELPLAY.active!==a) v.muted = was; }); else stop();
      }
    }catch(e){}
  }
  document.addEventListener("touchend", e=>{ if (e.target.closest && e.target.closest("#p-reels")) bless(); }, {capture:true, passive:true});
  document.addEventListener("click", e=>{ if (e.target.closest && (e.target.closest("#p-reels") || e.target.closest('#tabs [data-p="p-reels"]'))) bless(); });
  // عند الرجوع إلى التطبيق أو إلى صفحة المقاطع: المقطع الظاهر يُشغَّل من جديد
  const kick = ()=>{ if (document.body.dataset.tab!=="p-reels" || document.hidden) return; const f = document.getElementById("feed"); if (!f) return; const fr = f.getBoundingClientRect(); const a = [...f.querySelectorAll(".reel2")].find(x=>{ const r = x.getBoundingClientRect(); return r.height && Math.abs(r.top - fr.top) < r.height*0.4; }); if (!a) return; const v = a.querySelector("video"); if (v && v.paused && !a.classList.contains("paused")){ if (!v.getAttribute("src") && v.dataset.src) v.src = v.dataset.src; REELPLAY.activate(a, v); } };
  document.addEventListener("visibilitychange", ()=>setTimeout(kick, 300));
  const _st = showTab; showTab = function(id){ const r = _st.apply(this, arguments); if (id==="p-reels") setTimeout(kick, 500); return r; };
  document.querySelectorAll("#tabs button").forEach(b=>b.addEventListener("click", ()=>{ if (b.dataset.p==="p-reels") setTimeout(kick, 600); }));
});


/* ===== [5.7] رقم المقطع بين كل ما صُمّم في التطبيق، وإحصائيات التصميم (القرّاء الأكثر تصميماً، والدقائق لكل شخص) =====
   كل مقطع يُنشأ يُسجَّل في الهاتف أولاً، ثم يُرسل مع دفعة الإعجابات أو عند النشر أو كل ساعة: لا تكرار ولا نسيان. */
window.MKN = (function(){
  const BASE = 95;   // ما صُمّم قبل هذا التحديث (عدّاد «videos» + «publish» يوم ١٧ ديسمبر ٢٠٢٦)
  const KQ = "qc_mkq", KN = "qc_mknum";
  const jl = (k, d)=>{ try{ return JSON.parse(localStorage.getItem(k) || "") || d; }catch(e){ return d; } }, js = (k, v)=>{ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} };
  const recName = n => String(n||"").split(" — ")[0].replace(/^★\s*/, "").trim();
  const recKey = n => { let h = 0; for (const c of recName(n)) h = (h*31 + c.codePointAt(0)) >>> 0; return "rec-" + h.toString(36); };
  function add(it){ if (!it || !it.id) return; const q = jl(KQ, []); if (q.some(x=>x.id===it.id) || jl(KN, {})[it.id]) return; q.push({id:it.id, mins:Math.max(1, Math.round((it.dur||0)/60)), rec:it.own ? "" : recName(it.reciter)}); js(KQ, q.slice(-300)); }
  let busy = null;
  const flush = ()=> busy || (busy = run().finally(()=>{ busy = null; }));
  async function run(){
    if (navigator.onLine===false) return;
    let q = jl(KQ, []), mins = 0, n = 0;
    while (q.length){
      const x = q[0]; let val = 0;
      try{ const r = await fetch(STATS_API+"/hit/"+STATS_NS+"/mknum"); if (!r.ok) break; val = +(await r.json()).value || 0; }catch(e){ break; }
      if (!val) break;
      const m = jl(KN, {}); m[x.id] = BASE + val; const ks = Object.keys(m); if (ks.length > 300) delete m[ks[0]]; js(KN, m);
      q = jl(KQ, []).filter(y=>y.id!==x.id); js(KQ, q);
      if (x.rec) track(recKey(x.rec));
      mins += x.mins || 0; n++;
    }
    if (n){ const f = FB2(); if (f && f.user && f.statUser) f.statUser({mins}).catch(()=>{}); }
  }
  const numOf = id => jl(KN, {})[id] || 0;
  setTimeout(()=>{ if (jl(KQ, []).length > 5) flush(); }, 30000);
  return {add, flush, numOf, recKey, recName, BASE};
})();
qcTry("mk", ()=>{
  // عند النشر: يُرسل ما في الهاتف أولاً فيحمل المقطع رقمه
  const wrap = ()=>{ const F = window.QCFB; if (!F || !F.publish || F.__mk) return; F.__mk = 1; const _p = F.publish;
    F.publish = async function(it){ try{ await Promise.race([MKN.flush(), new Promise(r=>setTimeout(r, 6000))]); const m = it && MKN.numOf(it.id); if (m) it.mk = m; }catch(e){} return _p.apply(this, arguments); }; };
  wrap(); window.addEventListener("qcfb", wrap);
  // الرقم بجانب الاسم لا يظهر؛ الضغط المطوّل على الاسم يُظهر رقم المقطع في النشر ورقمه في التصميم
  const _b = REEL2.build; REEL2.build = function(v){ const a = _b.apply(this, arguments); try{ a._v = v; }catch(e){} return a; };
  let t = 0, held = false;
  document.addEventListener("pointerdown", e=>{ const w = e.target.closest && e.target.closest(".reel2 .rWho"); if (!w) return; held = false; clearTimeout(t);
    t = setTimeout(()=>{ held = true; const a = w.closest(".reel2"), v = a && (a._v || (FEED.items||[]).find(x=>x.id===a.dataset.vid)); if (!v) return; try{ hap("select"); }catch(x){}
      const lines = "المقطع رقم "+toAr(v.num||0)+" في النشر" + (v.mk ? " · ورقم "+toAr(v.mk)+" بين كل ما صُمّم في التطبيق" : "");
      ACT.open([["person", "صفحة الناشر: "+(v.author||"…"), ()=>PUB.open(v.uid, v.author)]], lines); }, 480); }, true);
  ["pointerup", "pointercancel", "pointermove"].forEach(n=>document.addEventListener(n, e=>{ if (n==="pointermove" && Math.abs(e.movementX||0) + Math.abs(e.movementY||0) < 6) return; clearTimeout(t); }, true));
  document.addEventListener("click", e=>{ if (held && e.target.closest && e.target.closest(".reel2 .rWho")){ held = false; e.stopPropagation(); e.preventDefault(); } }, true);
});
/* خانة المطوّر ← الإحصائيات: كم صُمّم في المجموع، وكم دقيقة، والقرّاء الأكثر تصميماً، والأشخاص الأكثر تصميماً بساعاتهم */
qcTry("mkStats", ()=>{
  const _fill = STATX3.fill;
  STATX3.fill = async function(body){
    try{ _fill.apply(this, arguments); }catch(e){}
    const f = FB2(); const box = document.createElement("div"); box.className = "stBox"; box.innerHTML = '<b class="stT2">التصميم (كل ما أُنشئ، نُشر أو لم يُنشر)</b><div class="hint" style="padding:8px 2px">جاري الحساب…</div>';
    const b2 = document.createElement("div"); b2.className = "stBox"; b2.innerHTML = '<b class="stT2">الأكثر تصميماً</b><div class="hint" style="padding:8px 2px">جاري التحميل…</div>';
    const b3 = document.createElement("div"); b3.className = "stBox"; b3.innerHTML = '<b class="stT2">القرّاء الأكثر تصميماً بهم</b><div class="hint" style="padding:8px 2px">جاري التحميل…</div>';
    const anchor = body.querySelector("#st3Seen"); if (anchor){ anchor.before(box); anchor.before(b2); anchor.before(b3); } else { body.appendChild(box); body.appendChild(b2); body.appendChild(b3); }
    const n = x=> x==null ? "—" : toAr(x), hrs = m=>{ m = +m || 0; return m >= 60 ? toAr((m/60).toFixed(m >= 600 ? 0 : 1))+" ساعة" : toAr(m)+" دقيقة"; };
    const R = (a, b)=>'<div class="stR"><span>'+a+'</span><b>'+b+'</b></div>';
    try{ const [mk, mins, dev] = await Promise.all([getCount("mknum"), getCount("minutes"), getCount("users")]);
      box.innerHTML = '<b class="stT2">التصميم (كل ما أُنشئ، نُشر أو لم يُنشر)</b>' + R("كل المقاطع التي أُنشئت", n(MKN.BASE + (mk||0))) + R("قبل هذا التحديث", n(MKN.BASE)) + R("منذ هذا التحديث", n(mk||0)) + R("مدة ما أُنشئ", hrs(mins)) + R("الأجهزة التي فتحت التطبيق", n(dev))
        + '<div class="hint" style="margin:6px 2px 0">كل هاتف يسجّل ما أنشأه ثم يرسله مع الإعجابات أو النشر أو كل ساعة. رقم المقطع في التصميم يظهر بالضغط المطوّل على اسم الناشر.</div>'; }catch(e){}
    try{ if (f && f.topMakers){ const L = (await f.topMakers()).filter(u=>(u.made||0) > 0);
      b2.innerHTML = '<b class="stT2">الأكثر تصميماً</b>' + (L.length ? "" : '<div class="hint" style="padding:8px 2px">لا أحد بعد. العدّ لكل شخص بدأ من النسخة 5.5.</div>');
      for (const u of L){ const d = document.createElement("button"); d.type = "button"; d.className = "stU"; d.style.cssText = "width:100%;border:none;background:none;color:inherit;font:inherit;text-align:start;cursor:pointer";
        try{ if ("photo" in u) AVA.know(u.id || u.uid, u); }catch(e){} d.innerHTML = '<span class="ibAv" data-ava="'+q3esc(u.id || u.uid || "")+'">'+q3esc(REEL2.ini(u.name))+'</span><span class="tx"><b>'+q3esc(u.name||"—")+(u.num ? " · "+q3esc(u.num) : "")+'</b><small>'+(u.mins ? hrs(u.mins)+' · ' : '')+'نشر '+toAr(u.pubs||0)+((u.own||0) ? ' · بصوته '+toAr(u.own) : '')+'</small></span><b style="margin-inline-start:auto;color:var(--accent)">'+toAr(u.made)+' مقطع</b>';
        d.onclick = ()=>PUB.open(u.id, u.name); b2.appendChild(d); } } }catch(e){ b2.innerHTML = '<b class="stT2">الأكثر تصميماً</b><div class="hint" style="padding:8px 2px">تعذّر التحميل</div>'; }
    try{ let c = null; try{ c = JSON.parse(localStorage.getItem("qc_rectop") || "null"); }catch(e){}
      if (!c || Date.now() - c.at > 3600000){
        const names = [...new Set([...document.querySelectorAll("#reciter option")].map(o=>MKN.recName(o.textContent)).filter(Boolean))], out = [];
        for (let i = 0; i < names.length; i += 8){ const part = names.slice(i, i + 8); const vals = await Promise.all(part.map(x=>getCount(MKN.recKey(x)))); part.forEach((x, j)=>{ if (vals[j] > 0) out.push([x, vals[j]]); }); }
        out.sort((a, b)=>b[1] - a[1]); c = {at:Date.now(), list:out.slice(0, 25)}; try{ localStorage.setItem("qc_rectop", JSON.stringify(c)); }catch(e){} }
      b3.innerHTML = '<b class="stT2">القرّاء الأكثر تصميماً بهم</b>' + (c.list.length ? c.list.map(x=>R(q3esc(x[0]), toAr(x[1])+' مقطع')).join("") : '<div class="hint" style="padding:8px 2px">لا شيء بعد. يبدأ العدّ من هذا التحديث.</div>'); }catch(e){ b3.innerHTML = '<b class="stT2">القرّاء الأكثر تصميماً بهم</b><div class="hint" style="padding:8px 2px">تعذّر التحميل</div>'; }
  };
});
