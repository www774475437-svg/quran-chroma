/* القرآن كروما — 2026.12.102: لوح زجاجي واحد على طريقة «تبيان القرآن»، ولوحة نص واحدة بدل ثلاث،
   ولمس كل نص على المعاينة (الآية والترجمة والتفسير واسم السورة واسم القارئ) في «القرآن» و«للنشر»،
   وقصّ المقطع نفسه، وشرط ألا تُنشر صور ذوات الأرواح. يُحمَّل بعد كل الملفات ولا يغيّر عمل زر قائم. */
"use strict";
const $15 = (s, r)=> (r || document).querySelector(s);
const $$15 = (s, r)=> [...(r || document).querySelectorAll(s)];
const hap15 = k => { try{ hap(k || "select"); }catch(e){} };
const toast15 = m => { try{ tipToast(m); }catch(e){} };
const esc15 = t => String(t==null ? "" : t).replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const draw15 = save => { try{ layoutCache.clear(); }catch(e){} if (save) try{ saveSettings(); }catch(e){} try{ if (!playing) renderStill(); }catch(e){} };

/* ================== ١) اللوح الزجاجي: نافذة تطفو فوق الصفحة، وتُغلق بالضغط خارجها ================== */
const GLASS15 = (function(){
  let box = null, scrim = null, onX = null;
  function ensure(){
    if (box) return;
    scrim = document.createElement("div"); scrim.className = "g15Scrim"; scrim.onclick = ()=>close();
    box = document.createElement("div"); box.className = "g15"; box.setAttribute("role", "dialog"); box.setAttribute("data-noswipe", "");
    document.body.append(scrim, box);
  }
  function open(html, o){
    ensure(); o = o || {}; onX = o.onClose || null; box.className = "g15"+(o.center ? " mid" : ""); box.innerHTML = '<div class="g15In">'+html+'</div>'; box.style.cssText = "";
    scrim.classList.toggle("dim", !!o.center); scrim.dataset.lock = o.lock ? "1" : ""; scrim.onclick = ()=>{ if (!scrim.dataset.lock) close(); };
    if (!o.center && o.at){
      const r = o.at.getBoundingClientRect(), W = innerWidth, w = Math.min(330, W - 24), left = Math.max(12, Math.min(W - w - 12, r.left - 6)), top = r.bottom + 8;
      const nav = document.getElementById("tabs"), bot = nav && nav.getBoundingClientRect().top > 200 ? nav.getBoundingClientRect().top - 10 : innerHeight - 20;
      box.style.width = w+"px"; box.style.left = left+"px"; box.style.top = top+"px"; box.style.maxHeight = Math.max(260, bot - top)+"px"; box.style.transformOrigin = (r.left + r.width/2 - left)+"px 0";
    }
    void box.offsetWidth; box.classList.add("on"); scrim.classList.add("on"); return box;
  }
  function close(){ if (!box || !box.classList.contains("on")) return; box.classList.remove("on"); scrim.classList.remove("on"); const f = onX; onX = null; if (f) f(); }
  return {open, close, get el(){ return box; }};
})();
window.GLASS15 = GLASS15;
/* صف بمفتاح: عنوان وسطر يشرحه */
const sw15 = (k, t, s, on)=> '<button type="button" class="s15 sw" role="switch" aria-checked="'+(on ? "true" : "false")+'" data-k="'+k+'"><span class="tx"><b>'+t+'</b>'+(s ? '<small>'+s+'</small>' : '')+'</span><i class="k15"></i></button>';
const setSw15 = (b, on)=>{ if (b) b.setAttribute("aria-checked", on ? "true" : "false"); };

/* ================== ٢) لوحة النص: عنصر واحد في كل مرة، بخطه وحجمه ولونه ومكانه ================== */
const TXTHUB = (function(){
  const TABS = [["v", "الآية"], ["r", "الترجمة"], ["t", "التفسير"], ["s", "السورة"], ["q", "القارئ"], ["g", "عام"]];
  const PAL = ["#ffffff", "#e6e6e6", "#f1d48a", "#ffe500", "#3ee08f", "#9fd3ff", "#b51a00", "#000000"];
  let cur = "v", hub = null, ready = false;
  const byId = id => document.getElementById(id);
  const row = (t, cls)=>{ const d = document.createElement("div"); d.className = "h15Row"+(cls ? " "+cls : ""); if (t) d.innerHTML = '<label class="h15L">'+t+'</label>'; return d; };
  function chip(k){ return document.querySelector('[data-toggle="'+k+'"]'); }
  function toggle(k){ const c = chip(k); if (c) c.click(); else { S[k] = !S[k]; draw15(true); } }
  /* لون: دوائر جاهزة ودائرة «لون آخر» هي حقل اللون الأصلي نفسه */
  function colorRow(t, k, input){
    const d = row(t, "col"), w = document.createElement("div"); w.className = "h15Pal"; w.dataset.c = k;
    w.innerHTML = PAL.map(c=>'<button type="button" data-v="'+c+'" style="--c:'+c+'" aria-label="لون"></button>').join("");
    const p = document.createElement("label"); p.className = "h15Pick"; p.appendChild(input || Object.assign(document.createElement("input"), {type:"color"})); w.appendChild(p); d.appendChild(w);
    const inp = p.querySelector("input");
    w.addEventListener("click", e=>{ const b = e.target.closest("button[data-v]"); if (!b) return; S[k] = b.dataset.v; inp.value = S[k]; draw15(true); sync(); hap15(); });
    inp.addEventListener("input", ()=>{ S[k] = inp.value; draw15(true); sync(); });
    return d;
  }
  function sizeRow(id, t){ const r = byId(id) && byId(id).closest(".rangeRow"); if (!r) return row(t); const d = row(t, "rng"); d.appendChild(r); return d; }
  function selRow(id, t){ const s = byId(id), d = row(t); if (s) d.appendChild(s); return d; }
  function placeRow(k){ /* مكان النص: أعلى أو وسط أو أسفل، وإرجاعه إلى مكانه */
    const PK = {v:"posV", t:"posT", r:"posR"}[k], d = row("المكان"), w = document.createElement("div"); w.className = "seg h15Pos"; w.dataset.p = PK;
    w.innerHTML = [["", "تلقائي"], ["top", "أعلى"], ["center", "وسط"], ["bottom", "أسفل"]].map(([v, n])=>'<button type="button" data-pos="'+v+'">'+n+'</button>').join("");
    w.addEventListener("click", e=>{ const b = e.target.closest("[data-pos]"); if (!b) return; S[PK] = b.dataset.pos; draw15(true); sync(); hap15(); }); d.appendChild(w); return d; }
  function build(){
    hub = byId("txtHub"); if (!hub || ready) return; ready = true;
    const seg = document.createElement("div"); seg.className = "seg h15Seg"; seg.innerHTML = TABS.map(([k, n])=>'<button type="button" data-h="'+k+'">'+n+'</button>').join("");
    seg.addEventListener("click", e=>{ const b = e.target.closest("[data-h]"); if (!b) return; show(b.dataset.h); hap15(); });
    hub.appendChild(seg);
    const P = {}; for (const [k] of TABS){ const d = document.createElement("div"); d.className = "h15P"; d.dataset.h = k; hub.appendChild(d); P[k] = d; }
    const html = h => { const d = document.createElement("div"); d.className = "h15G"; d.innerHTML = h; return d; };
    // الآية
    P.v.append(selRow("fVerse", "الخط"), sizeRow("sVerse", "الحجم"), colorRow("اللون", "cVerse", byId("cVerse")),
      html(sw15("hiWord", "تلوين الكلمة المقروءة", "تتلوّن كل كلمة وقت نطق القارئ لها")), colorRow("لونها", "cHi", byId("cHi")),
      html(sw15("showNumber", "رقم الآية", "علامة نهاية الآية بعد آخر كلمة")), selRow("markShape", "شكله"), placeRow("v"));
    // الترجمة
    P.r.append(html(sw15("showTrans", "إظهار الترجمة", "تحت الآية، وتختار لغتها من القائمة")), selRow("transSel", "اللغة"), selRow("fTrans", "الخط"), sizeRow("sTrans", "الحجم"), colorRow("اللون", "cTrans", byId("cTrans")), placeRow("r"));
    // التفسير
    P.t.append(html(sw15("showTafsir", "إظهار التفسير", "معنى الآية مختصراً")), selRow("tafsirSel", "الكتاب"), selRow("fTafsir", "الخط"), sizeRow("sTafsir", "الحجم"), colorRow("اللون", "cTafsir", byId("cTafsir")), placeRow("t"));
    // السورة والقارئ: عناصر لوحتهما الأصلية نفسها
    const nm = document.querySelector('#namesCard .nmRow[data-k="sn"]'), rn = document.querySelector('#namesCard .nmRow[data-k="rn"]');
    const wrapR = (inp, t)=>{ const r = inp && inp.closest(".rangeRow"); const d = row(t, "rng"); if (r){ r.querySelectorAll("span").forEach(x=>x.remove()); d.appendChild(r); } return d; };
    const cols = (host, k)=>{ const d = row("اللون", "col"), w = host && host.querySelector(".nmCols"); if (w) w.remove(); return colorRow("اللون", k); };
    P.s.append(html(sw15("showSN", "إظهار اسم السورة", "بخط أسماء السور في المصحف")), wrapR(byId("snS"), "الحجم"), wrapR(byId("snY"), "الارتفاع"), cols(nm, "snC"));
    P.q.append(html(sw15("showRN", "إظهار اسم القارئ", "يُؤخذ من القارئ المختار")), selRow("rnF", "الخط"), wrapR(byId("rnS"), "الحجم"), wrapR(byId("rnY"), "الارتفاع"), cols(rn, "rnC"));
    { const d = row("الاسم"), t = byId("rnText"); if (t){ t.placeholder = "اسم القارئ المختار"; t.style.marginTop = ""; d.appendChild(t); } P.q.append(d); }
    // عام: الخلفية والترتيب والتلاشي
    { const d = row("الخلفية", "col"), pr = byId("bgPresets"), cb = byId("cBg"); const w = document.createElement("div"); w.className = "h15Pal bg"; w.dataset.c = "cBg"; if (pr) [...pr.children].forEach(x=>w.appendChild(x)); const p = document.createElement("label"); p.className = "h15Pick"; if (cb) p.appendChild(cb); w.appendChild(p); d.appendChild(w);
      const o = row("ترتيب النصوص من الأعلى إلى الأسفل", "wide"), ob = document.createElement("div"); ob.className = "h15Ord"; o.appendChild(ob);
      ob.addEventListener("click", e=>{ const b = e.target.closest("[data-mv]"); if (!b) return; const a = ordNow().split(""), i = a.indexOf(b.dataset.k), j = i + (+b.dataset.mv); if (j < 0 || j > 2) return; [a[i], a[j]] = [a[j], a[i]]; S.order = a.join(""); draw15(true); sync(); hap15(); });
      const rs = document.createElement("button"); rs.type = "button"; rs.className = "btn h15Reset"; rs.textContent = "أرجع النموذج الأصلي كاملاً"; rs.onclick = async ()=>{ try{ await applyTpl("orig"); renderTpls(); }catch(e){} sync(); toast15("رجع النموذج الأصلي ✓"); };
      P.g.append(d, o, html(sw15("fade", "تلاشٍ ناعم", "تظهر كل آية وتختفي بهدوء")), rs); }
    hub.addEventListener("click", e=>{ const b = e.target.closest(".s15.sw"); if (!b) return; toggle(b.dataset.k); setTimeout(sync, 0); hap15(); });
    // البطاقات القديمة فرغت: لا تظهر في أي مكان
    for (const t of ["ماذا يظهر في الفيديو؟", "التفسير (", "الترجمة", "الخطوط", "الأحجام", "الألوان", "اسم السورة واسم القارئ"]){ const c = findCard(t); if (c && c.id!=="txtHub") c.style.display = "none"; }
    show(cur);
  }
  const ordNow = ()=> (/^[vtr]{3}$/.test(S.order||"") && new Set(S.order).size===3) ? S.order : "vrt";
  function show(k){ cur = k; if (!hub) return; hub.querySelectorAll(".h15P").forEach(p=>p.classList.toggle("on", p.dataset.h===k)); hub.querySelectorAll(".h15Seg button").forEach(b=>b.classList.toggle("on", b.dataset.h===k)); const sc = hub.closest(".edBody"); if (sc) sc.scrollTop = 0; sync(); }
  function sync(){
    if (!hub || !ready) return;
    hub.querySelectorAll(".s15.sw").forEach(b=>setSw15(b, !!S[b.dataset.k]));
    hub.querySelectorAll(".h15Pal").forEach(w=>{ const v = String(S[w.dataset.c]||"").toLowerCase(); let hit = false; w.querySelectorAll("[data-v]").forEach(b=>{ const on = b.dataset.v.toLowerCase()===v; hit = hit || on; b.classList.toggle("on", on); }); w.querySelectorAll(".preset").forEach(b=>{ const on = b.dataset.c.toLowerCase()===v; hit = hit || on; b.classList.toggle("on", on); });
      const p = w.querySelector(".h15Pick"), i = p && p.querySelector("input"); if (p){ p.classList.toggle("on", !hit); p.style.setProperty("--c", S[w.dataset.c] || "#fff"); } if (i && /^#[0-9a-f]{6}$/i.test(S[w.dataset.c]||"")) i.value = S[w.dataset.c]; });
    hub.querySelectorAll(".h15Pos").forEach(w=>w.querySelectorAll("button").forEach(b=>b.classList.toggle("on", (S[w.dataset.p]||"")===b.dataset.pos)));
    const dim = {r:!S.showTrans, t:!S.showTafsir, s:!S.showSN, q:!S.showRN}; hub.querySelectorAll(".h15P").forEach(p=>p.classList.toggle("off", !!dim[p.dataset.h]));
    const o = hub.querySelector(".h15Ord"); if (o){ const N = {v:"الآية", r:"الترجمة", t:"التفسير"}, a = ordNow(); o.innerHTML = a.split("").map((k, i)=>'<div><b>'+(i+1)+'</b><span>'+N[k]+'</span><button type="button" data-k="'+k+'" data-mv="-1" aria-label="أعلى"'+(i===0 ? " disabled" : "")+'><svg viewBox="0 0 24 24"><path d="m6 14.5 6-6 6 6"/></svg></button><button type="button" data-k="'+k+'" data-mv="1" aria-label="أسفل"'+(i===2 ? " disabled" : "")+'><svg viewBox="0 0 24 24"><path d="m6 9.5 6 6 6-6"/></svg></button></div>').join(""); }
    for (const [k, out] of [["sVerse"], ["sTafsir"], ["sTrans"]]){ const i = byId(k), v = byId(k+"V"); if (i && document.activeElement!==i) i.value = S[k]; if (v) v.textContent = S[k]; }
    for (const k of ["snS", "snY", "rnS", "rnY"]){ const i = byId(k); if (i) i.value = S[k]; } const f = byId("rnF"); if (f) f.value = S.rnF; const t = byId("rnText"); if (t && document.activeElement!==t) t.value = S.rnText || "";
  }
  function openAt(k){ show(k); if (document.body.dataset.tab!=="p-ayat"){ showTab("p-ayat"); setTimeout(()=>ED.open("txt"), 240); } else ED.open("txt"); }
  return {build, paint:()=>{ build(); sync(); }, sync, show, openAt, get cur(){ return cur; }};
})();
window.TXTHUB = TXTHUB;
qcTry("txtHub15", ()=>{ TXTHUB.build(); const _s = syncUI; syncUI = function(){ const r = _s.apply(this, arguments); try{ TXTHUB.sync(); }catch(e){} return r; }; });

/* ================== ٣) لمس النصوص على المعاينة: اضغط النص ثم اسحبه أو كبّره، وفوقه شريط صغير مثل «كاب كت» ==================
   يعمل على الآية والترجمة والتفسير واسم السورة واسم القارئ، في «القرآن» و«للنشر» سواء. */
const TXSEL = (function(){
  const cv = pv, wrap = cv.parentNode;
  const K = {
    verse:{n:"الآية", s:"sVerse", a:40, b:220, y:"offV", x:"offVX", c:"cVerse", h:"v"},
    trans:{n:"الترجمة", s:"sTrans", a:18, b:80, y:"offR", x:"offRX", c:"cTrans", h:"r", hide:"showTrans"},
    tafsir:{n:"التفسير", s:"sTafsir", a:20, b:90, y:"offT", x:"offTX", c:"cTafsir", h:"t", hide:"showTafsir"},
    sn:{n:"اسم السورة", s:"snS", a:50, b:180, y:"snY", x:"snX", c:"snC", h:"s", hide:"showSN", abs:9},
    rn:{n:"اسم القارئ", s:"rnS", a:50, b:180, y:"rnY", x:"rnX", c:"rnC", h:"q", hide:"showRN", abs:93}
  };
  const box = document.createElement("div"); box.className = "txSel x15"; box.innerHTML = "<span></span>";
  const bar = document.createElement("div"); bar.className = "tx15"; bar.setAttribute("data-noswipe", "");
  bar.innerHTML = '<button type="button" data-a="-" aria-label="أصغر">أ<sup>−</sup></button><button type="button" data-a="+" aria-label="أكبر">أ<sup>+</sup></button><label aria-label="اللون"><input type="color"><i></i></label><button type="button" data-a="more" aria-label="الخط والمزيد">الخط</button><button type="button" data-a="back" aria-label="أرجعه إلى مكانه"><svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg></button><button type="button" data-a="hide" aria-label="أخفِه"><svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 6.2A9.8 9.8 0 0 1 12 6c5 0 8.6 4 10 6a16 16 0 0 1-3 3.4M6.6 7.6A16 16 0 0 0 2 12c1.4 2 5 6 10 6a9.6 9.6 0 0 0 4.2-1M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg></button>';
  wrap.appendChild(box); const ctl = document.querySelector(".stage .controls") || wrap; ctl.appendChild(bar);   // الشريط يحلّ محل أزرار التشغيل تحت الشاشة ما دام نص محدَّداً، فلا يغطّي شيئاً من الفيديو
  let pick = null, hideT = 0, keep = false;
  const onTab = ()=>{ const t = document.body.dataset.tab; return (t==="p-ayat" || (t==="p-publish" && S.pubSource!=="chroma")) && !document.body.classList.contains("fs"); };
  const geo = ()=>{ const B = window.__TXB; if (!B) return null; const r = cv.getBoundingClientRect(), w = wrap.getBoundingClientRect(); return {B, r, dx:r.left - w.left, dy:r.top - w.top, sc:r.height / B.H, W:w.width, H:w.height}; };
  function hit(cx, cy){
    const g = geo(); if (!g) return null; const x = (cx - g.r.left)/g.sc, y = (cy - g.r.top)/g.sc, pad = Math.max(10, g.B.H*0.02);
    let best = null, bd = 1e9;
    for (const k in K){ const b = g.B[k]; if (!b) continue; const hw = (b[2] || g.B.W)/2 + pad, mx = g.B.W/2 + (b[3]||0);
      if (y >= b[0] - pad && y <= b[1] + pad && Math.abs(x - mx) <= hw){ const d = Math.abs(y - (b[0] + b[1])/2); if (d < bd){ bd = d; best = k; } } }
    return best;
  }
  function place(k, note){
    const g = geo(), b = g && g.B[k]; if (!b){ hide(); return; }
    const top = g.dy + b[0]*g.sc - 6, h = (b[1] - b[0])*g.sc + 12, w = Math.min(g.r.width - 8, (b[2] || g.B.W)*g.sc + 20), mid = g.dx + (g.B.W/2 + (b[3]||0))*g.sc;
    box.style.top = top+"px"; box.style.height = h+"px"; box.style.width = w+"px"; box.style.left = (mid - w/2)+"px";
    const sp = box.querySelector("span"); sp.textContent = note || ""; sp.style.display = note ? "" : "none"; if (top < 26) { sp.style.top = "auto"; sp.style.bottom = "-24px"; } else { sp.style.top = "-24px"; sp.style.bottom = "auto"; }
    box.classList.add("on");
    const c = bar.querySelector("input"); if (/^#[0-9a-f]{6}$/i.test(S[K[k].c]||"")) c.value = S[K[k].c]; bar.querySelector("i").style.background = S[K[k].c] || "#fff";
    bar.querySelector('[data-a="hide"]').style.display = K[k].hide ? "" : "none";
  }
  function show(k, note, tools){ pick = k; place(k, note); tools = !!tools && !playing; bar.classList.toggle("on", tools); ctl.classList.toggle("txOn", tools); clearTimeout(hideT); hideT = setTimeout(()=>{ if (!keep) hide(); }, tools ? 5200 : 2400); }
  function hide(){ box.classList.remove("on"); bar.classList.remove("on"); ctl.classList.remove("txOn"); guides(false, false); pick = null; keep = false; }
  const gd = document.createElement("div"); gd.className = "gd15"; gd.innerHTML = "<i></i><b></b>"; wrap.appendChild(gd);
  function guides(x, y, k){ const g = geo(); if (g){ gd.style.cssText = "left:"+g.dx+"px;top:"+g.dy+"px;width:"+g.r.width+"px;height:"+g.r.height+"px"; const b = k && g.B[k]; if (b) gd.querySelector("i").style.top = ((b[0] + b[1])/2*g.sc)+"px"; } gd.classList.toggle("x", !!x); gd.classList.toggle("y", !!y); }
  const setSize = (k, v)=>{ const q = K[k]; v = Math.max(q.a, Math.min(q.b, Math.round(v))); if (v === +S[q.s]) return false; S[q.s] = v; draw15(false); try{ TXTHUB.sync(); }catch(e){} return true; };
  const push = ()=>{ try{ saveSettings(); urPush(); }catch(e){} };
  const reset = k =>{ const q = K[k]; S[q.x] = 0; S[q.y] = q.abs || 0; draw15(true); push(); };
  const ptrs = new Map(); let pin = null, drag = null, lastTap = 0, lastK = "";
  cv.addEventListener("pointerdown", e=>{
    if (!onTab()) return; ptrs.set(e.pointerId, {x:e.clientX, y:e.clientY});
    if (ptrs.size===1){
      const k = hit(e.clientX, e.clientY); window.__qcTxtHit = !!k;
      if (!k){ hide(); drag = null; return; }
      show(k, K[k].n, true); const q = K[k]; drag = {k, x0:e.clientX, y0:e.clientY, vx:+S[q.x]||0, vy:q.abs ? (+S[q.y]||q.abs) : (+S[q.y]||0), moved:false, sx:false, sy:false};
      const now = Date.now(); if (now - lastTap < 300 && lastK===k){ drag = null; TXTHUB.openAt(q.h); hide(); } lastTap = now; lastK = k;
      try{ cv.setPointerCapture(e.pointerId); }catch(x){}
    }
    if (ptrs.size===2){ drag = null; const [a, b] = [...ptrs.values()], k = pick || hit((a.x + b.x)/2, (a.y + b.y)/2); if (!k) return;
      e.stopImmediatePropagation(); pin = {k, d0:Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), v0:+S[K[k].s] || 40}; if (playing) stopPreview(); show(k, K[k].n); }
  }, true);
  cv.addEventListener("pointermove", e=>{
    if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, {x:e.clientX, y:e.clientY});
    if (drag && ptrs.size===1){
      const r = cv.getBoundingClientRect(), dx = e.clientX - drag.x0, dy = e.clientY - drag.y0, q = K[drag.k];
      if (!drag.moved && Math.hypot(dx, dy) < 6) return; if (!drag.moved && playing) stopPreview(); drag.moved = true; bar.classList.remove("on"); ctl.classList.remove("txOn");
      let vx = drag.vx + dx/r.width*100, vy = drag.vy + dy/r.height*100; const y0 = q.abs || 0;
      const sx = Math.abs(vx) < 1.6, sy = Math.abs(vy - y0) < 1.6; if (sx) vx = 0; if (sy) vy = y0;   // يلتصق بالوسط وبمكانه الأصلي مع هزّة خفيفة
      if ((sx && !drag.sx) || (sy && !drag.sy)) hap15(); drag.sx = sx; drag.sy = sy;
      S[q.x] = Math.round(Math.max(-45, Math.min(45, vx))*10)/10; S[q.y] = Math.round((q.abs ? Math.max(3, Math.min(97, vy)) : Math.max(-45, Math.min(45, vy)))*10)/10;
      draw15(false); place(drag.k, q.n); guides(sx, sy, drag.k); clearTimeout(hideT); return;
    }
    if (!pin || ptrs.size < 2) return; e.stopImmediatePropagation(); const [a, b] = [...ptrs.values()], d = Math.max(20, Math.hypot(a.x - b.x, a.y - b.y));
    if (setSize(pin.k, pin.v0*d/pin.d0)) show(pin.k, K[pin.k].n+" · "+S[K[pin.k].s]);
  }, true);
  const up = e=>{ ptrs.delete(e.pointerId); guides(false, false);
    if (drag){ const k = drag.k; if (drag.moved) push(); drag = null; show(k, K[k].n, true); }
    if (!ptrs.size) setTimeout(()=>{ window.__qcTxtHit = false; }, 0);
    if (pin && ptrs.size < 2){ const k = pin.k; pin = null; push(); show(k, K[k].n, true); } };
  cv.addEventListener("pointerup", up, true); cv.addEventListener("pointercancel", up, true); cv.style.touchAction = "none";
  cv.addEventListener("wheel", e=>{ if (!onTab() || !(e.ctrlKey || e.metaKey)) return; const k = hit(e.clientX, e.clientY); if (!k) return; e.preventDefault(); e.stopImmediatePropagation(); setSize(k, (+S[K[k].s]||40)*(e.deltaY < 0 ? 1.05 : 0.95)); show(k, K[k].n+" · "+S[K[k].s], true); saveSettings(); }, {passive:false, capture:true});
  bar.addEventListener("pointerdown", e=>{ e.stopPropagation(); clearTimeout(hideT); });
  bar.addEventListener("click", e=>{ const b = e.target.closest("button[data-a]"); if (!b || !pick) return; const k = pick, q = K[k], a = b.dataset.a; e.stopPropagation(); hap15();
    if (a==="+" || a==="-"){ setSize(k, (+S[q.s]||40)*(a==="+" ? 1.07 : 1/1.07) + (a==="+" ? 1 : -1)); push(); show(k, q.n+" · "+S[q.s], true); }
    else if (a==="back"){ reset(k); show(k, "رجع إلى مكانه", true); }
    else if (a==="more"){ hide(); TXTHUB.openAt(q.h); }
    else if (a==="hide"){ hide(); const c = document.querySelector('[data-toggle="'+q.hide+'"]'); if (c) c.click(); else { S[q.hide] = false; draw15(true); } push(); toast15("أُخفي "+q.n+"، وتعيده من لوحة «النص»"); } });
  { const c = bar.querySelector("input"); c.addEventListener("focus", ()=>{ keep = true; }); c.addEventListener("input", ()=>{ if (!pick) return; keep = true; S[K[pick].c] = c.value; draw15(true); try{ TXTHUB.sync(); }catch(e){} bar.querySelector("i").style.background = c.value; }); c.addEventListener("change", ()=>{ keep = false; push(); if (pick) show(pick, K[pick].n, true); }); }
  return {show, hide, K};
})();
window.TXSEL = TXSEL;

/* ================== ٤) قصّ المقطع الحالي نفسه في «للنشر»: مقبضان على موجة الصوت، يقفان عند حدود الآيات ================== */
const CLIPCUT = (function(){
  let root = null, cv = null, mode = "clip", snap = true, drag = null, edges = null;
  const card = ()=>document.getElementById("trimCard");
  const mm = t => { t = Math.max(0, t); return Math.floor(t/60)+":"+String((t%60).toFixed(1)).padStart(4, "0"); };
  const pr = ()=> (typeof project!=="undefined" && project && project.plan && project.plan.length) ? project : null;
  function build(){
    const c = card(); if (!c || root) return; const h = c.querySelector("h3"); if (h) h.textContent = "قصّ المقطع";
    root = document.createElement("div"); root.className = "cc15"; root.setAttribute("data-noswipe", "");
    root.innerHTML = '<div class="seg cc15M"><button type="button" data-m="clip" class="on">المقطع نفسه</button><button type="button" data-m="bg">فيديو الخلفية</button></div>'
      + '<div class="cc15C"><div class="cc15B"><canvas></canvas><i class="da"></i><i class="db"></i><i class="sel"></i><b class="h a" aria-label="بداية المقطع"></b><b class="h b" aria-label="نهاية المقطع"></b><u></u></div>'
      + '<div class="cc15T"><span class="ta"></span><b class="td"><span>المدة</span> <i></i></b><span class="tb"></span></div><div class="cc15V"><span class="va"></span><span class="vb"></span></div>'
      + '<div class="cc15A"><button type="button" class="btn" data-a="s">ابدأ من هنا</button><button type="button" class="btn" data-a="p">شغّل الناتج</button><button type="button" class="btn" data-a="e">أنهِ هنا</button></div>'
      + '<div class="h15G">'+sw15("snap", "قف عند حدود الآيات", "فلا تُقطع كلمة. أطفئه لتقصّ في أي موضع", true)+'</div><button type="button" class="btn cc15R" data-a="x">رجّع المقطع كاملاً</button></div>';
    (h || c.firstChild).after(root); cv = root.querySelector("canvas");
    root.addEventListener("click", e=>{ const m = e.target.closest("[data-m]"), a = e.target.closest("[data-a]"), k = e.target.closest(".s15");
      if (m){ mode = m.dataset.m; hap15(); paint(); } else if (k){ snap = !snap; setSw15(k, snap); hap15(); }
      else if (a){ const p = pr(); if (!p) return; const t = TRIMX.get(), T = p.total; hap15();
        if (a.dataset.a==="x"){ TRIMX.set(0, 0); toast15("رجع المقطع كاملاً ✓"); }
        else if (a.dataset.a==="s") set("a", seekPos); else if (a.dataset.a==="e") set("b", seekPos);
        else if (a.dataset.a==="p"){ if (playing) stopPreview(); else { seekPos = TRIMX.get().s; const b = document.getElementById("playBtn"); b && b.click(); } }
        paint(); } });
    const bar = root.querySelector(".cc15B");
    const at = x => { const r = bar.getBoundingClientRect(); return Math.max(0, Math.min(1, (x - r.left - 12)/Math.max(1, r.width - 24))); };
    bar.addEventListener("pointerdown", e=>{ const p = pr(); if (!p) return; e.preventDefault(); const t = TRIMX.get(), f = at(e.clientX)*p.total, a = t.s, b = p.total - t.e, near = p.total*0.045 + 0.4;
      const h = e.target.closest(".h"); drag = {w: h ? (h.classList.contains("a") ? "a" : "b") : Math.abs(f - a) < near ? "a" : Math.abs(f - b) < near ? "b" : "t"}; if (playing) stopPreview(); try{ bar.setPointerCapture(e.pointerId); }catch(x){} move(e); });
    const move = e =>{ const p = pr(); if (!drag || !p) return; const f = at(e.clientX)*p.total; if (drag.w==="t") seek(f); else set(drag.w, f, true); };
    bar.addEventListener("pointermove", move); const end = ()=>{ if (!drag) return; drag = null; try{ saveSettings(); }catch(e){} paint(); }; bar.addEventListener("pointerup", end); bar.addEventListener("pointercancel", end);
  }
  function seek(t){ const p = pr(); if (!p) return; seekPos = Math.max(0, Math.min(p.total, t)); try{ CX.tView = seekPos; renderStill(); updateTime(seekPos); }catch(e){} heads(); }
  /* حدود الآيات والعبارات: بداية كل عبارة ونهايتها */
  function snapTo(w, t){ const p = pr(); if (!snap || !p) return t; if (!edges || edges.k!==p.key) edges = {k:p.key, a:p.items.map(i=>i.start), b:p.items.map(i=>i.end)};
    const L = w==="a" ? edges.a : edges.b; let best = t, d = 1e9; for (const x of L){ const q = Math.abs(x - t); if (q < d){ d = q; best = x; } } return best; }
  let lastE = null;
  function set(w, t, live){ const p = pr(); if (!p) return; const T = p.total, tr = TRIMX.get(); t = snapTo(w, Math.max(0, Math.min(T, t)));
    if (w==="a"){ if (T - tr.e - t < 1){ if (!live) toast15("أقصر مقطع ثانية واحدة"); return; } if (t < 0.06 || (snap && t===(p.items[0]||{}).start)) t = 0; TRIMX.set(t, tr.e); }
    else { if (t - tr.s < 1){ if (!live) toast15("أقصر مقطع ثانية واحدة"); return; } const lastI = p.items[p.items.length-1]; TRIMX.set(tr.s, (snap && lastI && t===lastI.end) ? 0 : T - t); }
    if (live && lastE!==t){ lastE = t; hap15(); } seek(w==="a" ? t + 0.35 : Math.max(0, t - 0.6)); heads(); }
  const verseAt = (t, end)=>{ const p = pr(); if (!p) return ""; const L = p.items.filter(i=>i.kind==="ayah"); let it = end ? [...L].reverse().find(i=>i.start < t - 0.05) : L.find(i=>i.end > t + 0.05); return it ? String(it.verse||"").replace(/\s*[٠-٩۰-۹0-9]+\s*$/, "").split(/\s+/)[end ? "slice" : "slice"](end ? -3 : 0, end ? undefined : 3).join(" ") + (it.an || it.num ? " ("+(it.an || it.num)+")" : "") : ""; };
  function heads(){
    const p = pr(); if (!root || !p) return; const tr = TRIMX.get(), T = p.total || 1, a = tr.s/T, b = 1 - tr.e/T, q = s=>root.querySelector(s), X = f => "calc(12px + "+(f*100)+"% - "+(24*f)+"px)";
    q(".h.a").style.left = X(a); q(".h.b").style.left = X(b); q(".da").style.width = X(a); q(".db").style.left = X(b); q(".sel").style.left = X(a); q(".sel").style.right = "calc(100% - ("+X(b).replace("calc(", "").replace(/\)$/, "")+"))";
    q("u").style.left = X(Math.max(0, Math.min(1, seekPos/T))); q(".ta").textContent = mm(tr.s); q(".tb").textContent = mm(T - tr.e); q(".td i").textContent = mm(T - tr.s - tr.e);
    q(".va").innerHTML = "<small>أوله</small>"+esc15(verseAt(tr.s, false)); q(".vb").innerHTML = "<small>آخره</small>"+esc15(verseAt(T - tr.e, true)); q(".cc15R").hidden = !TRIMX.on();
  }
  function wave(){
    const p = pr(); if (!p || !cv) return; const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, devicePixelRatio||1); if (!w) return; cv.width = w*d; cv.height = h*d; const g = cv.getContext("2d"); g.scale(d, d); g.clearRect(0, 0, w, h);
    let pk = null; try{ pk = cxPeaks(); }catch(e){} const lt = document.documentElement.classList.contains("light"), col = lt ? "#8a5e24" : "#d2b27a"; g.fillStyle = col; const n = Math.floor((w - 24)/4);
    for (let i = 0; i < n; i++){ let m = 0; if (pk){ const a = Math.floor(i/n*pk.length), b = Math.max(a + 1, Math.floor((i + 1)/n*pk.length)); for (let j = a; j < b; j++) if (pk[j] > m) m = pk[j]; } const bh = Math.max(2.4, m*(h - 16)); g.beginPath(); (g.roundRect ? g.roundRect(12 + i*4, (h - bh)/2, 2.4, bh, 1.2) : g.rect(12 + i*4, (h - bh)/2, 2.4, bh)); g.fill(); }
    // حدود الآيات: خطوط رفيعة
    g.fillStyle = lt ? "rgba(0,0,0,.16)" : "rgba(255,255,255,.2)"; for (const it of p.items) if (it.start > 0.2 && (!it.part || it.part===1)) g.fillRect(12 + it.start/p.total*(w - 24), 4, 1, h - 8);
  }
  function paint(){
    build(); if (!root) return; const vid = typeof bgMedia!=="undefined" && bgMedia && bgMedia.type==="video"; if (!vid) mode = "clip";
    root.querySelector(".cc15M").style.display = vid ? "" : "none"; root.querySelectorAll(".cc15M button").forEach(b=>b.classList.toggle("on", b.dataset.m===mode)); root.querySelector(".cc15C").style.display = mode==="clip" ? "" : "none";
    const c = card(); for (const id of ["trimNone", "trimBox"]){ const e = document.getElementById(id); if (e && (mode==="clip" || id==="trimNone")) e.style.display = "none"; } if (mode==="bg" && vid) document.getElementById("trimBox").style.display = "";
    const p = pr(); c.classList.toggle("wait15", !p); if (mode==="clip" && p) requestAnimationFrame(()=>{ wave(); heads(); });
  }
  let tick = 0; function open(){ mode = "clip"; paint(); clearInterval(tick); tick = setInterval(()=>{ const c = card(); if (!c || !c.closest(".edSheet.open")){ clearInterval(tick); return; } if (!pr()) return; if (c.classList.contains("wait15")) paint(); else if (mode==="clip" && playing && root){ const T = pr().total; root.querySelector("u").style.left = "calc(12px + "+(tlNow()/T*100)+"% - "+(24*tlNow()/T)+"px)"; } }, 120);
    if (!pr() && typeof prepare==="function") prepare().then(()=>paint()).catch(()=>{}); }
  return {open, paint};
})();
window.CLIPCUT = CLIPCUT;

/* ================== ٥) لوحة «إنشاء الفيديو»: مرتّبة ولا يتداخل فيها شيء ================== */
qcTry("make15", ()=>{
  const eb = document.getElementById("exportBtn"), c = eb && eb.closest(".card"); if (!c) return; c.classList.add("mk15");
  const q = document.getElementById("quality"); if (q){ const L = q.previousElementSibling; if (L && L.tagName==="LABEL") L.remove();
    const D = {"720":["سريع", "720p · حجمه أصغر"], "1080":["أوضح", "1080p · للنشر"]}; q.classList.remove("seg"); q.classList.add("t15"); q.querySelectorAll("button").forEach(b=>{ const d = D[b.dataset.v]; if (d) b.innerHTML = '<svg viewBox="0 0 48 34"><rect x="1.5" y="1.5" width="45" height="31" rx="6"/>'+(b.dataset.v==="720" ? '<path d="M14 13h20M17 20h14"/>' : '<path d="M10 11h28M10 17h28M14 23h20"/>')+'</svg><b>'+d[0]+'</b><small>'+d[1]+'</small>'; }); }
  const mm = document.getElementById("makeMode"), more = document.createElement("div"); more.className = "h15G mk15M";
  const T = [["fastExport", "صناعة سريعة", "لا تنتظر مدة التلاوة"], ["autoSave", "احفظه في الصور", "وحده حين يكتمل"], ["monitor", "أسمعني الصوت أثناء الصناعة", "يعمل في الصناعة العادية فقط"], ["wmOn", "علامة «القرآن كروما»", "صغيرة في زاوية المقطع"]];
  for (const [id, t, s] of T){ const i = document.getElementById(id), w = i && i.closest(".switch"); if (!i) continue; if (w){ w.classList.add("gone15"); }
    more.insertAdjacentHTML("beforeend", sw15(id, t, s, i.checked)); const b = more.lastElementChild; const up = ()=>setSw15(b, i.checked); b.onclick = ()=>{ i.click(); up(); hap15(); }; i.addEventListener("change", up); setInterval(()=>{ if (b.offsetParent) up(); }, 700); }
  const h = document.createElement("div"); h.className = "mk15T"; h.textContent = "خيارات"; eb.before(q); const anchor = document.getElementById("progPct") || eb; anchor.after(h, more); if (mm) h.before(mm);
  const mo = document.getElementById("mkOpts"); if (mo){ more.after(mo); const mt = mo.querySelector(".mkOptT"); if (mt) mt.remove(); }
  [...c.querySelectorAll(":scope > .hint")].forEach(x=>{ if (/اترك الصفحة مفتوحة/.test(x.textContent)) c.appendChild(x); });
  eb.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M8 5.6v12.8c0 .8.9 1.3 1.6.9l10-6.4c.6-.4.6-1.3 0-1.7l-10-6.4c-.7-.5-1.6 0-1.6.8z"/></svg>أنشئ الفيديو';
});

/* ================== ٦) زر ☰ فوق المعاينة: لوح زجاجي فيه خيارات المقطع بأمثلة مرسومة ================== */
qcTry("menu15", ()=>{
  const b = document.getElementById("pvMenu"); if (!b) return;
  const FR = [["16:9", "عرضي", 40, 22], ["9:16", "طولي", 20, 35], ["1:1", "مربع", 29, 29], ["4:5", "منشور", 26, 32]];
  const pic = (w, h)=>{ const x = (48 - w)/2, y = (40 - h)/2; return '<svg viewBox="0 0 48 40"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="4"/><path d="M'+(24 - w*.28)+' '+(20 - 2)+'h'+(w*.56)+'M'+(24 - w*.18)+' '+(20 + 4)+'h'+(w*.36)+'"/></svg>'; };
  const pickAsp = v => { const x = document.querySelector('#aspect button[data-v="'+v+'"]'); if (x) x.click(); else { S.aspect = v; saveSettings(); syncUI(); draw15(true); } try{ paintSum(true); }catch(e){} };
  function open(){
    const as = document.getElementById("autoSave"), save = as ? as.checked : true;
    const bx = GLASS15.open('<div class="g15T">مقاس الفيديو</div><div class="t15 four">'+FR.map(f=>'<button type="button" data-asp="'+f[0]+'"'+(S.aspect===f[0] ? ' class="on"' : '')+'>'+pic(f[2], f[3])+'<b>'+f[1]+'</b><small>'+f[0]+'</small></button>').join("")+'</div>'
      + '<div class="g15T">الجودة</div><div class="seg" data-q><button type="button" data-v="720"'+(S.quality==="720" ? ' class="on"' : '')+'>سريع 720</button><button type="button" data-v="1080"'+(S.quality!=="720" ? ' class="on"' : '')+'>أوضح 1080</button></div>'
      + sw15("wm", "علامة «القرآن كروما»", "صغيرة في زاوية المقطع", window.QCWM ? QCWM.on() : true) + sw15("fade", "تلاشٍ ناعم", "تظهر كل آية وتختفي بهدوء", S.fade) + sw15("save", "احفظ في الصور تلقائياً", "حين يكتمل الفيديو", save)
      + '<button type="button" class="s15" data-go="txt"><span class="tx"><b>النص والخط واللون</b><small>الآية والترجمة والتفسير واسم السورة والقارئ</small></span><svg class="ch" viewBox="0 0 24 24"><path d="m14.5 6-6 6 6 6"/></svg></button>'
      + '<button type="button" class="s15" data-go="skip"><span class="tx"><b>مدة التقديم والرجوع</b><small>'+(typeof QCSKIP!=="undefined" ? QCSKIP.lab(QCSKIP.n()) : "")+'</small></span><svg class="ch" viewBox="0 0 24 24"><path d="m14.5 6-6 6 6 6"/></svg></button>'
      + '<button type="button" class="s15" data-go="set"><span class="tx"><b>كل الإعدادات</b></span><svg class="ch" viewBox="0 0 24 24"><path d="m14.5 6-6 6 6 6"/></svg></button>', {at:b});
    bx.onclick = e=>{ const a = e.target.closest("[data-asp]"), q = e.target.closest("[data-q] button"), s = e.target.closest(".s15.sw"), g = e.target.closest("[data-go]");
      if (a){ pickAsp(a.dataset.asp); bx.querySelectorAll("[data-asp]").forEach(x=>x.classList.toggle("on", x===a)); hap15(); }
      else if (q){ const o = document.querySelector('#quality button[data-v="'+q.dataset.v+'"]'); if (o) o.click(); bx.querySelectorAll("[data-q] button").forEach(x=>x.classList.toggle("on", x===q)); hap15(); }
      else if (s){ const on = s.getAttribute("aria-checked")!=="true"; setSw15(s, on); hap15(); if (s.dataset.k==="wm"){ window.QCWM && QCWM.set(on); draw15(false); } else if (s.dataset.k==="fade"){ const c = document.querySelector('[data-toggle="fade"]'); if (c) c.click(); } else if (as){ as.checked = on; as.dispatchEvent(new Event("change")); } }
      else if (g){ GLASS15.close(); hap15(); const k = g.dataset.go; if (k==="txt") TXTHUB.openAt(TXTHUB.cur); else if (k==="skip") setTimeout(()=>QCSKIP.ask(), 160); else showTab("p-settings"); } };
  }
  b.addEventListener("click", e=>{ e.stopImmediatePropagation(); e.preventDefault(); hap15(); open(); }, true);
});

/* ================== ٧) لا تُنشر صور ذوات الأرواح: موافقة أول مرة، وفحص قبل النشر، وتدرّج في المخالفة ================== */
const LIVING = (function(){
  const WHY = "فيه ذوات أرواح";
  const fb = ()=>window.QCFB, f2 = ()=>{ try{ return FB2(); }catch(e){ return null; } };
  const key = ()=> "qc_okpic_"+((fb() && fb().user && fb().user.uid) || "");
  const RULE = [["لا تُنشر صور ذوات الأرواح", "إنسان أو حيوان أو طير، حقيقية أو مرسومة، ولو من خلفه أو ظله."], ["ما يصلح للخلفية", "السماء والبحر والجبال والأشجار والمساجد والزخارف والمصاحف."], ["تُفحص الخلفية قبل النشر", "وما يُشتبه به يُحجز حتى يراجعه المشرف."], ["من كرّر أُوقف", "الأولى تنبيه، والثانية إيقاف أسبوع عن النشر، والثالثة حظر عن النشر."]];
  /* الموافقة: مرة واحدة لكل حساب */
  function agree(){
    try{ if (localStorage.getItem(key())) return Promise.resolve(true); }catch(e){}
    return new Promise(res=>{
      const bx = GLASS15.open('<div class="g15H">شرط النشر</div><ol class="r15">'+RULE.map(r=>'<li><b>'+r[0]+'</b><small>'+r[1]+'</small></li>').join("")+'</ol><button type="button" class="btn primary r15Y">أوافق وألتزم</button><button type="button" class="r15N">ليس الآن</button>', {center:true, lock:true, onClose:()=>res(false)});
      bx.querySelector(".r15Y").onclick = ()=>{ try{ localStorage.setItem(key(), String(Date.now())); }catch(e){} hap15("success"); try{ const F = f2(); if (F && F.okPic) F.okPic().catch(()=>{}); }catch(e){} res(true); GLASS15.close(); };
      bx.querySelector(".r15N").onclick = ()=>GLASS15.close();
    });
  }
  /* ست لقطات من المقطع في صورة واحدة */
  async function frames(blob){
    const v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "auto"; const url = URL.createObjectURL(blob); v.src = url;
    const wait = (ev, ms)=> new Promise((ok, no)=>{ const t = setTimeout(()=>no(new Error(ev)), ms); v.addEventListener(ev, ()=>{ clearTimeout(t); ok(); }, {once:true}); });
    try{
      if (!(v.readyState >= 2)) await wait("loadeddata", 9000);
      const D = v.duration || 1, ar = v.videoWidth/v.videoHeight || 1, cw = ar >= 1 ? 400 : 260, ch = Math.round(cw/ar), c = document.createElement("canvas"); c.width = cw*3; c.height = ch*2; const g = c.getContext("2d");
      for (let i = 0; i < 6; i++){ v.currentTime = Math.min(D - 0.1, D*[.04, .22, .42, .6, .8, .95][i]); await wait("seeked", 4000); g.drawImage(v, (i%3)*cw, Math.floor(i/3)*ch, cw, ch); }
      return await new Promise(r=>c.toBlob(r, "image/jpeg", .72));
    } finally { v.removeAttribute("src"); try{ v.load(); }catch(e){} URL.revokeObjectURL(url); }
  }
  /* it.live: 1 يُشتبه بذات روح، 0 سليم، 2 لم يكتمل الفحص */
  async function check(it, say){
    if (it.live===0 || it.live===1) return; const tags = it.bgAll || (it.bg ? [it.bg] : []);
    if (!it.bgOn && !it.hasBg && !it.bg && !(it.own && !it.meta)){ it.live = 0; return; }
    if (it.meta && tags.length && tags.every(t=>/^n:/.test(t))){ it.live = 0; return; }   // خلفيات التطبيق الجاهزة: رُوجعت سلفاً
    try{ say && say("جاري فحص الخلفية…"); }catch(e){}
    let img = null; try{ img = await frames(it.blob); }catch(e){} if (!img && it.card) try{ img = await (await fetch(it.card)).blob(); }catch(e){}
    if (!img){ it.live = 2; return; }
    for (let i = 0; i < 2; i++){ try{ const r = await fb().liveCheck(img); if (r && (r.v===0 || r.v===1)){ it.live = r.v; it.liveWhat = r.what || ""; return; } if (r && r.why==="limit") break; }catch(e){} }
    it.live = 2;
  }
  /* المشرف يثبت المخالفة: يُخفى المقطع ويُحذف من القناة، ثم تنبيه، ثم أسبوع، ثم حظر دائم عن النشر */
  async function strike(v){
    const F = f2(); if (!F) return false;
    try{ await F.holdDecide(v, false, WHY); }catch(e){ toast15("تعذّر، تحقق من الإنترنت"); return false; }
    try{ fb().tgAct(v.num, "del"); }catch(e){}
    let n = 1; try{ n = await F.countWhy(v.uid, WHY); }catch(e){} n = Math.max(1, n); const day = 86400000, name = v.author || "", tail = " (المقطع رقم "+(v.num||0)+")";
    try{
      if (n===1) await F.send(v.uid, "حُذف مقطعك"+tail+" لأن في خلفيته صورة ذات روح، وقد وافقتَ عند النشر ألا تُنشر. هذا تنبيه، وتكرارها يوقف حسابك عن النشر أسبوعاً ثم دائماً. اجعل الخلفية منظراً أو زخرفة وأعد النشر، وبارك الله فيك.");
      else { await F.ban(v.uid, {name, why:"نشر صور ذوات الأرواح", scope:"pub", vnum:v.num||0, ...(n===2 ? {until:Date.now() + 7*day} : {})}); await F.send(v.uid, "حُذف مقطعك"+tail+" لأن في خلفيته صورة ذات روح، وهذه المرة "+(n===2 ? "الثانية، فأُوقف حسابك عن النشر أسبوعاً." : "الثالثة، فحُظر حسابك عن النشر.")+" تستطيع التصميم والحفظ في هاتفك، ومراسلتنا إن رأيت خطأ."); }
    }catch(e){ toast15("حُذف المقطع، وتعذّر إرسال التنبيه"); return true; }
    toast15(n===1 ? "حُذف، ووصله تنبيه (المرة الأولى)" : n===2 ? "حُذف، وأُوقف أسبوعاً (المرة الثانية)" : "حُذف، وحُظر عن النشر (المرة "+n+")"); return true;
  }
  return {agree, check, strike, frames, WHY};
})();
window.LIVING = LIVING;
qcTry("living15", ()=>{
  const st = PUBFLOW.start;
  PUBFLOW.start = async function(it){ const F = fb15(); if (it && F && F.user && !it.pubNum && it.pubState!=="pending"){ try{ MK.hide(); }catch(e){} if (!(await LIVING.agree())) return; } return st.apply(this, arguments); };
  function fb15(){ return window.QCFB; }
});

/* ================== ٨) الخانات فوق الخط الزمني: يصغر الخط وحده حتى لا ينقطع الكلام ================== */
qcTry("fit15", ()=>{
  const g = document.createElement("canvas").getContext("2d"); let q = 0;
  function fit(){
    q = 0; const L = $$15("#edSum > button, #edSumP > button").filter(b=>b.offsetParent), M = [];
    for (const b of L){ let v = b.querySelector("b"); if (!v){ const t = [...b.childNodes].find(n=>n.nodeType===3 && n.textContent.trim()); if (!t) continue; v = document.createElement("b"); v.textContent = t.textContent; t.replaceWith(v); const sm = b.querySelector("small"); if (sm) sm.textContent = sm.textContent.replace(/:$/, ""); }
      const k = v.textContent+"|"+b.clientWidth; if (v.dataset.k!==k) M.push([b, v, k]); }
    if (!M.length) return;
    // القراءة كلها أولاً ثم الكتابة، حتى لا يُعاد حساب الصفحة لكل خانة
    const R = M.map(([b, v, k])=>{ v.style.fontSize = ""; const cs = getComputedStyle(b), vs = getComputedStyle(v), room = b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), s = parseFloat(vs.fontSize) || 14; g.font = vs.fontWeight+" "+s+"px "+vs.fontFamily; return [v, k, s, room, g.measureText(v.textContent).width*1.02]; });
    for (const [v, k, s, room, w] of R){ v.dataset.k = k; if (w > room && room > 20){ const z = s*room/w; v.style.fontSize = Math.max(9.5, Math.floor(z*10)/10)+"px"; v.style.whiteSpace = z < 9.5 ? "normal" : "nowrap"; v.style.lineHeight = z < 9.5 ? "1.15" : ""; } else { v.style.whiteSpace = ""; v.style.lineHeight = ""; } }
  }
  const soon = ()=>{ if (!q) q = requestAnimationFrame(fit); };
  const _p = paintSum; paintSum = function(){ const r = _p.apply(this, arguments); soon(); return r; };
  const _t = showTab; showTab = function(){ const r = _t.apply(this, arguments); setTimeout(soon, 60); return r; };
  addEventListener("resize", soon); setTimeout(soon, 800); setTimeout(soon, 3000); try{ document.fonts.ready.then(soon); }catch(e){}
});

/* ================== علامة التطبيق في زاوية المقطع: زر ملء الشاشة بجانبها لا فوقها ================== */
qcTry("fs15", ()=>{ const w = pv.parentNode, f = ()=>{ const r = pv.getBoundingClientRect(), q = w.getBoundingClientRect(); const on = !!(window.QCWM && QCWM.on()) && q.right - r.right < 44; w.classList.toggle("wm15", on); if (on) w.style.setProperty("--wm15", Math.round(q.right - r.right + 14 + r.height*0.115)+"px"); }; f(); setInterval(f, 900); });

/* المعاينة تكبر مع المقاس الطولي وترجع مع العرضي */
qcTry("pvfit15", ()=>{ let a = S.aspect; const _r = renderStill; renderStill = function(){ if (S.aspect!==a){ a = S.aspect; try{ window.PVFIT && PVFIT(); }catch(e){} } return _r.apply(this, arguments); }; });

/* ================== ٩) «للنشر»: تراجع وإعادة بجانب الملاحظة ================== */
qcTry("undo15", ()=>{
  const h = EDP.home.querySelector(".hint"); if (!h) return; const d = document.createElement("div"); d.className = "un15"; h.before(d); d.appendChild(h); h.textContent = "اضغط أي نص على الشاشة لتحرّكه أو تكبّره.";
  const mk = (id, l)=>{ const o = document.getElementById(id), b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", l); b.innerHTML = o ? o.innerHTML : ""; b.onclick = ()=>{ o && o.click(); hap15(); setTimeout(up, 60); }; d.appendChild(b); return [b, o]; };
  const L = [mk("urUndo", "تراجع"), mk("urRedo", "إعادة")]; const up = ()=>L.forEach(([b, o])=>{ b.disabled = !o || o.disabled; }); setInterval(()=>{ if (d.offsetParent) up(); }, 500); up();
});

/* ================== ١٠) أسرع في الجلب: صفحة الناشر تفتح بما حُفظ فوراً ثم تُحدَّث خلفها ================== */
qcTry("swr15", ()=>{
  const M = new Map(), K = "qc_pubc", N = 8; try{ for (const [k, v] of JSON.parse(localStorage.getItem(K) || "[]")) M.set(k, v); }catch(e){}
  const save = ()=>{ try{ while (M.size > N) M.delete(M.keys().next().value); localStorage.setItem(K, JSON.stringify([...M].map(([k, v])=>[k, {t:v.t, d:v.d.slice(0, 30).map((x, i)=>{ const o = Object.assign({}, x); if (i > 8 || String(o.th||"").length > 9000) delete o.th; return o; })}]))); }catch(e){ try{ localStorage.removeItem(K); }catch(x){} } };
  const hook = ()=>{ const F = window.QCFB; if (!F || !F.userVideos || F.userVideos.__c15) return; const old = F.userVideos;
    const get = async u =>{ const d = await old.call(F, u); M.delete(u); M.set(u, {t:Date.now(), d}); save(); return d; };
    const f = async function(u){ const me = F.user && F.user.uid===u, c = M.get(u); if (!me && c && Date.now() - c.t < 24*3600000){ if (Date.now() - c.t > 60000) get(u).catch(()=>{}); return c.d; } return get(u); }; f.__c15 = 1; F.userVideos = f; };
  addEventListener("qc2fb", ()=>setTimeout(hook, 0)); addEventListener("qcfb", ()=>setTimeout(hook, 0)); setTimeout(hook, 5000);
});
