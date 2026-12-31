/* qc9.js — 5.21.0
   ١) فتح مقطع من صفحة ناشر أو قارئ أو من «المحفوظة»: تقلّب مقاطع الصفحة كلها صعوداً ونزولاً مثل تيك توك.
   ٢) على كل مقطع: عدد الحفظ وعدد المشاركات تحت زريهما، وفي شبكة الصفحة عدد المشاهدات والإعجابات على كل مقطع.
   ٣) الإعجاب يُقرأ من الحساب نفسه، فلا يضيع اللون إذا خرجت ورجعت، ولا تُلغى الإعجابة بضغطة ثانية.
   ٤) صفحة القارئ: «صمّم بصوت هذا القارئ»، وقائمة السور تستمع إليها كاملة بصوته (بالإنترنت أو مما نزّلته)، ولو أطفأت الشاشة،
      مع الانتقال إلى السورة التالية إن أردت. */
(function(){
"use strict";
const N = n => REEL2.fmtN(Math.max(0, n||0));
if (!ICL.book) ICL.book = '<path d="M5 4.5h9.5a2 2 0 0 1 2 2V20H7a2 2 0 0 1-2-2z"/><path d="M5 18a2 2 0 0 1 2-2h9.5M19 7v13"/>';

/* ---------- ١) تقليب مقاطع الصفحة ---------- */
VIEW1.open = function(v, list){
  list = (list && list.length ? list : [v]).filter(Boolean);
  let at = Math.max(0, list.findIndex(x=>x.id===v.id));
  PAGE2.open("", r=>{
    r.pg.classList.add("dark1", "v1Pg");
    const box = document.createElement("div"); box.className = "v1Feed"; r.body.appendChild(box);
    list.forEach(x=>{ const a = REEL2.build(x); a.classList.add("solo"); if ((x.w||0) > (x.h||0)) a.classList.add("land"); box.appendChild(a); });
    requestAnimationFrame(()=>{ const t = box.children[at]; if (t) box.scrollTop = t.offsetTop; });
    if (list.length > 1 && !LS2.get("qc_v1hint", 0)){ LS2.set("qc_v1hint", 1); setTimeout(()=>tipToast("اسحب للأعلى أو للأسفل لتنتقل بين المقاطع"), 700); }
  });
};
const _gt = gridTile;
gridTile = function(v){
  const t = _gt.apply(this, arguments); t.__v = v;
  if ((v.w||0) > (v.h||0)) t.classList.add("land");
  const L = t.querySelector(".gL");
  if (L) L.innerHTML = '<span>'+svgL("eye")+N((v.views||0) + COUNTS.views(v.id))+'</span><span>'+svg2("heart")+N(v.likes)+'</span>';
  t.onclick = ()=>{ const g = t.parentElement, all = g ? [...g.querySelectorAll(".gTile")].filter(x=>x.style.display!=="none").map(x=>x.__v).filter(Boolean) : [v]; VIEW1.open(v, all); };
  return t;
};

/* ---------- ٢) عدد الحفظ والمشاركات على المقطع ---------- */
function paintCounts(a){
  const v = a.__v || (FEED.items||[]).find(x=>x.id===a.dataset.vid); if (!v) return;
  const sv = a.querySelector(".rSave small"), sh = a.querySelector(".rShare small");
  const ns = (v.saves||0) + COUNTS.saves(v.id), nh = (v.shares||0) + COUNTS.shares(v.id);
  if (sv) sv.textContent = ns > 0 ? N(ns) : "حفظ";
  if (sh) sh.textContent = nh > 0 ? N(nh) : "مشاركة";
}
const _b = REEL2.build;
REEL2.build = function(v){
  const a = _b.apply(this, arguments); a.__v = a.__v || v;
  const sv = a.querySelector(".rSave");
  if (sv) sv.addEventListener("click", ()=>{ const on = REEL2.saved.has(v.id); COUNTS.add(v.id, "saves", on ? 1 : -1); paintCounts(a); });
  const lk = a.querySelector(".rLike"); if (lk) lk.classList.toggle("on", REEL2.liked.has(v.id));
  paintCounts(a);
  return a;
};
window.addEventListener("qccounts", e=>{ const id = e.detail; document.querySelectorAll(id ? '.reel2[data-vid="'+CSS.escape(id)+'"]' : ".reel2").forEach(paintCounts); });

/* ---------- ٣) الإعجابات من الحساب نفسه ---------- */
const LIKESYNC = (function(){
  let busy = false;
  async function sync(force){
    const F = window.QCFB; if (busy || !F || !F.user || !F.myLikes) return;
    const k = "qc_likesync_"+F.user.uid, last = LS2.get(k, 0);
    if (!force && Date.now() - last < 6*3600e3) return;
    busy = true;
    try{
      const ids = await F.myLikes(); const set = REEL2.liked;
      set.clear(); ids.forEach(id=>set.add(id)); LS2.set("qc2_liked", [...set].slice(-800)); LS2.set(k, Date.now());
      document.querySelectorAll(".reel2").forEach(a=>{ const b = a.querySelector(".rLike"); if (b) b.classList.toggle("on", set.has(a.dataset.vid)); });
    }catch(e){}
    busy = false;
  }
  // إعجاب مكرّر أو إلغاء ما أُلغي: الحساب هو المرجع، فلا يظهر خطأ ولا يضيع الإعجاب
  function wrap(){
    const F = window.QCFB; if (!F || !F.like || F.like.__s) return;
    const _l = F.like, f = async (vid, on)=>{
      try{ return await _l(vid, on); }
      catch(e){ let st = null; try{ st = await F.likeState(vid); }catch(x){} if (st===on) return; throw e; }
    };
    f.__s = 1; F.like = f;
  }
  const go = ()=>{ wrap(); sync(false); };
  window.addEventListener("qcfb", go); window.addEventListener("qc2fb", go); window.addEventListener("qcauth", ()=>sync(true));
  let n = 0; const t = setInterval(()=>{ go(); if (++n > 30) clearInterval(t); }, 2000);
  return {sync};
})();
window.LIKESYNC = LIKESYNC;

/* ---------- ٤) الاستماع إلى السور بصوت القارئ ---------- */
function recOf(name){
  const short = String(name||"").split(" — ")[0].split("(")[0].trim(), n = normName(short);
  const i = RECITERS.findIndex(r=>normName(r.name.split("(")[0])===n);
  return {short, idx:i, rec:i >= 0 ? RECITERS[i] : null};
}
async function readOf(o){
  try{
    const reads = await loadTimedReads();
    if (o.rec) return timedFor(o.rec, reads);
    const n = normName(o.short); return reads.find(r=>normName(r.name)===n) || reads.find(r=>normName(r.name).includes(n)) || null;
  }catch(e){ return null; }
}
// سورة لم يسجّلها في تلاوته المتصلة: تُقرأ آية بآية إن وُجدت له، ولا تُؤخذ تلاوة غيره
const HASS = (read, s)=> !window.AYT || AYT.has(read, s);
const SURL = (o, read, s)=> read && HASS(read, s) ? [read.base + pad3(s) + ".mp3"]
  : o.rec ? Array.from({length:AYAH_COUNTS[s-1]}, (_, k)=>"https://everyayah.com/data/"+o.rec.folder+"/"+pad3(s)+pad3(k + 1)+".mp3") : [];
async function local(u){ try{ const c = await caches.open(OFF), m = await c.match(u); if (m) return URL.createObjectURL(await m.blob()); }catch(e){} return u; }

const RLISTEN = (function(){
  let au = null, bar = null, st = null, tok = 0; // tok: آخر ما طُلب، فلا يغلبه طلب أقدم تأخر   st = {o, read, s, q, i}
  const auto = ()=> LS2.get("qc_rlnext", 1)===1;
  function ui(){
    if (!st){ if (bar){ bar.remove(); bar = null; } return; }
    if (!bar){
      bar = document.createElement("div"); bar.className = "rlBar glass";
      bar.innerHTML = '<button type="button" class="rlPP" aria-label="تشغيل أو إيقاف"></button><div class="rlT"><b></b><small></small><div class="rlLine"><i></i></div></div>'
        + '<button type="button" class="rlNx" aria-label="السورة التالية">'+svgL("next")+'</button><button type="button" class="rlX" aria-label="إغلاق">✕</button>';
      document.body.appendChild(bar);
      bar.querySelector(".rlPP").onclick = ()=>{ if (!au) return; if (au.paused) au.play().catch(()=>{}); else au.pause(); };
      bar.querySelector(".rlNx").onclick = ()=>next();
      bar.querySelector(".rlX").onclick = ()=>stop();
    }
    bar.querySelector(".rlT b").textContent = "سورة "+SURAH_NAMES[st.s-1];
    bar.querySelector(".rlT small").textContent = st.o.short;
    bar.querySelector(".rlPP").innerHTML = au && !au.paused ? svgL("pause") : svgL("play");
    document.querySelectorAll(".rlList .setRow").forEach(b=>b.classList.toggle("on", +b.dataset.s===st.s && st.o.short===b.closest(".rlList").dataset.r));
  }
  function session(){
    try{ if (!("mediaSession" in navigator) || !st) return;
      navigator.mediaSession.metadata = new MediaMetadata({title:"سورة "+SURAH_NAMES[st.s-1], artist:st.o.short, album:"القرآن كروما", artwork:[{src:"https://chromaquran.com/icon-512.png", sizes:"512x512", type:"image/png"}]});
      navigator.mediaSession.setActionHandler("nexttrack", ()=>next());
      navigator.mediaSession.setActionHandler("previoustrack", ()=>{ if (!st) return; let n = st.s - 1; while (n >= 1 && !SURL(st.o, st.read, n).length) n--; if (n >= 1) play(st.o, n); });
      navigator.mediaSession.setActionHandler("play", ()=>au && au.play());
      navigator.mediaSession.setActionHandler("pause", ()=>au && au.pause());
    }catch(e){}
  }
  async function src(){ const my = tok, u = st.q[st.i], f = await local(u); if (my !== tok || !st) return; au.src = f; const p = au.play(); if (p && p.catch) p.catch(()=>{}); }
  async function play(o, s){
    const my = ++tok;
    try{ if (typeof LISTEN!=="undefined" && LISTEN.on) LISTEN.stop(false); }catch(e){}
    try{ REELPLAY.pauseAll(); }catch(e){}
    if (!au){ au = new Audio(); au.preload = "auto"; au.setAttribute("playsinline", "");
      au.onplay = au.onpause = ()=>ui();
      au.ontimeupdate = ()=>{ if (bar && au.duration && st && st.q.length===1) bar.querySelector(".rlLine i").style.width = (100*au.currentTime/au.duration)+"%"; };
      au.onended = ()=>{ if (!st) return; if (st.i + 1 < st.q.length){ st.i++; if (bar) bar.querySelector(".rlLine i").style.width = (100*st.i/st.q.length)+"%"; src(); } else if (auto()) next(); else ui(); };
      au.onerror = ()=>{ if (st){ tipToast("تعذّر تشغيل السورة، تحقق من الإنترنت"); au.pause(); ui(); } };
    }
    const read = st && st.o.short===o.short ? st.read : await readOf(o);
    if (my !== tok) return;
    const q = SURL(o, read, s); if (!q.length){ tipToast(read ? AYT.lacks(s).message : "لا تلاوة كاملة لهذا القارئ في التطبيق"); return; }
    st = {o, read, s, q, i:0}; ui(); session(); src();
  }
  function next(){ if (!st) return; let n = st.s + 1; while (n <= 114 && !SURL(st.o, st.read, n).length) n++; if (n > 114){ tipToast("انتهى المصحف — ختمة مباركة"); stop(); return; } play(st.o, n); }
  function stop(){ tok++; if (au){ try{ au.pause(); au.removeAttribute("src"); au.load(); }catch(e){} } st = null; ui(); try{ navigator.mediaSession.metadata = null; }catch(e){} }
  return {el:()=>au, seekAyah:i=>{ if (!st) return; st.i = i; src(); }, play, stop, next, auto, setAuto:v=>LS2.set("qc_rlnext", v ? 1 : 0), get cur(){ return st; }, ui};
})();
window.RLISTEN = RLISTEN;

/* صفحة القارئ من «المقاطع»: تبويب «المقاطع» وتبويب «السور»، وزر التصميم بصوته */
const _ro = REC.open;
REC.open = function(name){
  _ro.apply(this, arguments);
  const tryAdd = (n)=>{
    const pg = document.querySelector(".q2Page.show:last-of-type") || [...document.querySelectorAll(".q2Page.show")].pop();
    const head = pg && pg.querySelector(".recHead");
    if (!head){ if (n < 40) setTimeout(()=>tryAdd(n + 1), 60); return; }
    if (head.querySelector(".rlActs")) return;
    const o = recOf(name), grid = pg.querySelector(".pfGrid2");
    const acts = document.createElement("div"); acts.className = "rlActs";
    acts.innerHTML = (o.idx >= 0 || true ? '<button type="button" class="btn rlDesign">'+svgL("tpl")+'<span>صمّم بصوت هذا القارئ</span></button>' : '');
    head.appendChild(acts);
    const tabs = document.createElement("div"); tabs.className = "rlTabs";
    tabs.innerHTML = '<button type="button" data-t="clips" class="on">المقاطع</button><button type="button" data-t="sur">السور</button>';
    head.after(tabs);
    const box = document.createElement("div"); box.className = "rlBox"; box.hidden = true;
    box.innerHTML = '<label class="rlAuto"><span><b>انتقل إلى السورة التالية تلقائياً</b><small>إذا انتهت السورة تبدأ التي بعدها بصوت القارئ نفسه</small></span><input type="checkbox"'+(RLISTEN.auto() ? " checked" : "")+'></label>'
      + '<div class="hint rlHint">اضغط أي سورة فتسمعها كاملة. تستطيع الخروج من الصفحة أو إطفاء الشاشة ويستمر الصوت، وما نزّلته من السور يعمل بلا إنترنت.</div>'
      + '<div class="setGroup rlList" data-r="'+esc2(o.short)+'"></div>';
    tabs.after(box);
    box.querySelector(".rlAuto input").onchange = e=>{ RLISTEN.setAuto(e.target.checked); hap("tap"); };
    let h = ""; for (let s = 1; s <= 114; s++) h += '<button type="button" class="setRow" data-s="'+s+'"><span class="dmN">'+toAr(s)+'</span><span class="tx"><b>'+esc2(SURAH_NAMES[s-1])+'</b><small>'+toAr(AYAH_COUNTS[s-1])+' آية</small></span><span class="rlPlay">'+svgL("play")+'</span></button>';
    box.querySelector(".rlList").innerHTML = h;
    box.querySelector(".rlList").onclick = e=>{ const b = e.target.closest(".setRow"); if (!b) return; hap("tap"); const s = +b.dataset.s, c = RLISTEN.cur;
      if (c && c.s===s && c.o.short===o.short){ document.querySelector(".rlBar .rlPP") && document.querySelector(".rlBar .rlPP").click(); return; }
      RLISTEN.play(o, s); };
    tabs.onclick = e=>{ const b = e.target.closest("button"); if (!b) return; hap("tap");
      tabs.querySelectorAll("button").forEach(x=>x.classList.toggle("on", x===b)); const sur = b.dataset.t==="sur";
      box.hidden = !sur; if (grid) grid.hidden = sur; };
    acts.querySelector(".rlDesign").onclick = async ()=>{
      hap("tap"); const sel = document.getElementById("reciter");
      let val = o.idx >= 0 ? String(o.idx) : null;
      if (val==null){ const rd = await readOf(o); if (rd) val = "t:"+rd.id; }
      if (!sel || val==null){ tipToast("هذا القارئ ليس في قائمة التطبيق بعد"); return; }
      if (![...sel.options].some(x=>x.value===val)){ try{ const rs = document.getElementById("recSearch"); if (rs) rs.value = ""; if (typeof fillReciters==="function") fillReciters(); }catch(e){} }
      sel.value = val; sel.dispatchEvent(new Event("change", {bubbles:true}));
      try{ qcClosePages(); }catch(e){} try{ showTab("p-ayat"); }catch(e){}
      tipToast("اخترت "+o.short+" — اختر الآيات ثم «إنشاء»");
    };
    RLISTEN.ui();
  };
  tryAdd(0);
};


/* ---------- ٥) «تطبيقاتنا»: في الآيفون يفتح متجر أبل، وفي سامسونج متجر جوجل ---------- */
const OURAPPS = (function(){
  const ios = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent);
  const APPS = [
    {n:"تبيان القرآن", d:"مصحف بتلاوات وتفسير وتسميع وحفظ", ic:"quran", c:"green", ios:"https://apps.apple.com/app/id6840276566", and:"https://play.google.com/store/apps/details?id=com.abualathari.smart_mushaf"},
    {n:"مكتبة العلماء السلفية", d:"كتب العلماء تقرؤها بلا إنترنت، مع الفوائد والبحث", ic:"book", c:"navy", ios:"https://apps.apple.com/app/id6840545771", and:null},
    {n:"المزيد", d:"كل تطبيقاتنا في المتجر", ic:"apps", c:"gold", ios:"https://apps.apple.com/developer/id6840247270", and:"https://play.google.com/store/apps/developer?id=Abu+Abdulrahman+Al-Athari"}
  ];
  function go(u){ hap("tap"); try{ const w = window.open(u, "_blank"); if (!w) location.href = u; }catch(e){ location.href = u; } }
  function open(){
    PAGE2.open("تطبيقاتنا", r=>{
      const list = APPS.filter(a=> ios ? a.ios : a.and);
      r.body.innerHTML = '<div class="hint" style="margin:2px 4px 12px">تطبيقات أخرى من صنعنا، تفتح في '+(ios ? "متجر أبل" : "متجر جوجل")+'.</div><div class="setGroup oaList"></div>';
      const g = r.body.querySelector(".oaList");
      for (const a of list){ const b = document.createElement("button"); b.type = "button"; b.className = "setRow set2Row";
        b.innerHTML = tile2(a.ic, a.c)+'<span class="tx"><b>'+esc2(a.n)+'</b><small>'+esc2(a.d)+'</small></span><span class="chev">‹</span>';
        b.onclick = ()=>go(ios ? a.ios : a.and); g.appendChild(b); }
    });
  }
  return {open};
})();
window.OURAPPS = OURAPPS;

/* التنسيق */
const css = document.createElement("style");
css.textContent = `
.v1Feed{height:100dvh;overflow-y:auto;scroll-snap-type:y mandatory;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scrollbar-width:none}
.v1Feed::-webkit-scrollbar{display:none}
.v1Feed>.reel2{scroll-snap-align:start;scroll-snap-stop:always}
.gTile.land video{object-fit:contain;background:#000}
.gTile .gL{gap:8px}
.gTile .gL span{display:inline-flex;align-items:center;gap:3px}
.gTile .gL svg{width:13px;height:13px}
.gTile:has(.gS) .gL{display:none}
.rlActs{display:flex;gap:10px;width:100%;margin-top:10px}
.rlActs .btn{flex:1;display:flex;align-items:center;justify-content:center;gap:7px;min-height:48px;border-radius:18px;font-weight:800}
.rlActs svg{width:19px;height:19px}
.rlTabs{display:flex;gap:6px;margin:14px 2px 10px;padding:4px;border-radius:16px;background:var(--card,rgba(127,127,127,.08))}
.rlTabs button{flex:1;border:0;background:transparent;color:inherit;font:inherit;font-weight:800;padding:10px 0;border-radius:12px;cursor:pointer}
.rlTabs button.on{background:var(--bg,#fff);box-shadow:0 2px 8px rgba(0,0,0,.08)}
html:not(.light) .rlTabs button.on{background:rgba(255,255,255,.1)}
.rlAuto{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:18px;background:var(--card,rgba(127,127,127,.08));margin-bottom:8px}
.rlAuto span{flex:1;display:flex;flex-direction:column;gap:2px}.rlAuto small{opacity:.65;font-size:12px}
.rlAuto input{width:22px;height:22px;accent-color:#c9a55c}
.rlHint{margin:4px 6px 10px;font-size:12.5px}
.rlList .setRow{display:flex;align-items:center;gap:10px;width:100%}
.rlList .dmN{width:30px;text-align:center;font-weight:700;opacity:.55;flex:none}
.rlList .tx{flex:1;display:flex;flex-direction:column;text-align:start}
.rlList .tx small{opacity:.6;font-size:12px}
.rlList .rlPlay{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:rgba(201,165,92,.14);color:#b8924a;flex:none}
.rlList .rlPlay svg{width:16px;height:16px}
.rlList .setRow.on .rlPlay{background:#c9a55c;color:#1d1408}
.rlBar{position:fixed;left:12px;right:12px;bottom:calc(92px + env(safe-area-inset-bottom));z-index:260;display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:22px;
  background:rgba(30,26,20,.92);color:#f5efe3;box-shadow:0 8px 28px rgba(0,0,0,.28);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px)}
html.light .rlBar{background:rgba(255,253,248,.95);color:#1d1a15}
.rlBar button{border:0;background:transparent;color:inherit;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;cursor:pointer;font:inherit;font-size:16px;flex:none}
.rlBar .rlPP{background:#c9a55c;color:#1d1408}
.rlBar svg{width:18px;height:18px}
.rlBar .rlT{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.35}
.rlBar .rlT b{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rlBar .rlT small{font-size:12px;opacity:.7}
.rlLine{height:3px;border-radius:3px;background:rgba(127,127,127,.25);margin-top:5px;overflow:hidden}
.rlLine i{display:block;height:100%;width:0;background:#c9a55c;transition:width .4s linear}
body:has(.q2Page.show.dark1) .rlBar{bottom:calc(16px + env(safe-area-inset-bottom))}
`;
document.head.appendChild(css);
})();
