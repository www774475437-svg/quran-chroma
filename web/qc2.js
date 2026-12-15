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
const vib2 = p=>{ try{ navigator.vibrate && navigator.vibrate(p||6); }catch(e){} };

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
    sh.innerHTML = '<div class="aspRow" id="aspRow"></div><div class="aspFoot"><button type="button" class="aspOk" aria-label="تم"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.6 4.5L19 7.5"/></svg></button><b>الأبعاد</b><span></span></div>';
    document.body.appendChild(sh);
    sh.querySelector(".aspOk").onclick = close;
    let y0 = null; sh.addEventListener("touchstart", e=>{ y0 = e.touches[0].clientY; }, {passive:true}); sh.addEventListener("touchmove", e=>{ if (y0!=null && e.touches[0].clientY - y0 > 70){ y0 = null; close(); } }, {passive:true});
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
  function open(){ if (!sh) build(); paint(); sh.classList.add("show"); scrim.classList.add("show"); }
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
      if (open){ if (window.scrollY > 0) window.scrollTo({top:0, behavior:"instant"}); requestAnimationFrame(()=>fit(sh)); }
      else { sh.style.height = ""; }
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
  function band(clientY){
    const B = window.__TXB; if (!B) return null;
    const r = cv.getBoundingClientRect(); const y = (clientY - r.top) * (B.H / r.height);
    let best = null, bd = 1e9;
    for (const k of ["verse", "tafsir", "trans"]){ const b = B[k]; if (!b) continue; const d = y < b[0] ? b[0] - y : y > b[1] ? y - b[1] : 0; if (d < bd){ bd = d; best = k; } }
    return bd < B.H*0.12 ? best : null;
  }
  function show(k, note){
    const B = window.__TXB; if (!B || !B[k]){ box.classList.remove("on"); return; }
    const r = cv.getBoundingClientRect(), wr = wrap.getBoundingClientRect(), sc = r.height / B.H;
    box.style.top = (r.top - wr.top + B[k][0]*sc - 6) + "px"; box.style.height = ((B[k][1] - B[k][0])*sc + 12) + "px";
    box.style.left = (r.left - wr.left + 8) + "px"; box.style.width = (r.width - 16) + "px";
    box.querySelector("span").textContent = note || (KEYS[k][3] + " · قرّب أو بعّد بإصبعين");
    box.classList.add("on"); clearTimeout(hideT); hideT = setTimeout(()=>box.classList.remove("on"), 2600);
  }
  const ptrs = new Map(); let pin = null;
  const onTab = ()=> document.body.dataset.tab==="p-ayat" && !document.body.classList.contains("fs");
  cv.addEventListener("pointerdown", e=>{
    if (!onTab()) return;
    ptrs.set(e.pointerId, {x:e.clientX, y:e.clientY});
    if (ptrs.size===1){ pick = band(e.clientY); if (pick) show(pick); }
    if (ptrs.size===2){
      const [a, b] = [...ptrs.values()], k = band((a.y + b.y)/2) || pick; if (!k) return;
      e.stopImmediatePropagation();
      const K = KEYS[k]; pin = {k, d0:Math.max(20, Math.hypot(a.x-b.x, a.y-b.y)), v0:+S[K[0]] || 40};
      if (playing) stopPreview(); show(k);
    }
  }, true);
  cv.addEventListener("pointermove", e=>{
    if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, {x:e.clientX, y:e.clientY});
    if (!pin || ptrs.size < 2) return; e.stopImmediatePropagation();
    const [a, b] = [...ptrs.values()], K = KEYS[pin.k], d = Math.max(20, Math.hypot(a.x-b.x, a.y-b.y));
    const v = clamp(Math.round(pin.v0 * d / pin.d0), K[1], K[2]);
    if (v !== +S[K[0]]){ S[K[0]] = v; const inp = q2(K[0]), out = q2(K[0]+"V"); if (inp) inp.value = v; if (out) out.textContent = v; layoutCache.clear(); renderStill(); show(pin.k, K[3]+" · الحجم "+toAr(v)); }
  }, true);
  const up = e=>{ ptrs.delete(e.pointerId); if (pin && ptrs.size < 2){ pin = null; saveSettings(); try{ urPush(); }catch(x){} } };
  cv.addEventListener("pointerup", up, true); cv.addEventListener("pointercancel", up, true);
  cv.style.touchAction = "none";
  // على الكمبيوتر: ⌘ أو Ctrl مع عجلة الفأرة فوق النص
  cv.addEventListener("wheel", e=>{
    if (!onTab() || !(e.ctrlKey || e.metaKey)) return; const k = band(e.clientY); if (!k) return;
    e.preventDefault(); e.stopImmediatePropagation(); const K = KEYS[k];
    const v = clamp(Math.round((+S[K[0]]||40) * (e.deltaY < 0 ? 1.05 : 0.95)), K[1], K[2]);
    S[K[0]] = v; const inp = q2(K[0]), out = q2(K[0]+"V"); if (inp) inp.value = v; if (out) out.textContent = v; layoutCache.clear(); renderStill(); show(k, K[3]+" · الحجم "+toAr(v)); saveSettings();
  }, {passive:false, capture:true});
});

/* ================== [٨][١٢] القوالب مرنة بالكامل: صور مصغّرة، بحث وتصنيفات، حفظ 🔖، تعديل وإضافة وترتيب وتسمية وتلوين ================== */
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
    if (!list.length) grid.innerHTML = '<div class="hint" style="grid-column:1/-1;text-align:center;padding:18px 0">'+(cat==="saved" ? "لم تحفظ قالباً بعد. اضغط 🔖 على أي قالب." : cat==="mine" ? "لا قوالب لك بعد. اضغط «قالب جديد»." : "لا توجد نتيجة")+'</div>';
    const bar = root.querySelector(".tplBar");
    bar.innerHTML = (selId && !editMode ? '<button type="button" class="glass" data-a="edit">✏️ تعديل «'+esc2(nameOf(selId))+'»</button><button type="button" class="glass" data-a="dup">＋ إضافة نسخة منه</button>' : '')
      + '<button type="button" class="glass pri" data-a="new">＋ قالب جديد</button><button type="button" class="glass'+(editMode ? " on" : "")+'" data-a="order">'+(editMode ? "✓ تم الترتيب" : "↕ ترتيب")+'</button>';
    bar.querySelectorAll("button").forEach(b=>b.onclick = ()=>act(b.dataset.a));
  }
  function move(id, d){ const o = ids(), i = o.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; ORD = o; save(); paint(); vib2(4); }
  async function use(id){
    if (isUser(id)){
      const u = U.find(t=>t.id===id), set = u.set||{};
      for (const k in set) if (k in DEFAULTS && typeof set[k]===typeof DEFAULTS[k]) S[k] = set[k];
      if (u.rec!=null && u.rec!==""){ if (String(u.rec).indexOf("t:")===0) S.timedId = +String(u.rec).slice(2)||0; else { S.reciter = +u.rec||0; S.timedId = 0; } }
      S.template = id; saveSettings(); syncUI(); try{ fillReciters(); }catch(e){}
      invalidate(); await ensureFonts(); layoutCache.clear(); if (!playing) renderStill();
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
    const COLS = [["cBg","الخلفية"],["cVerse","الآية"],["cTafsir","التفسير"],["cTrans","الترجمة"],["cHi","الكلمة المقروءة"]];
    function build(){
      scrim = document.createElement("div"); scrim.className = "q2Scrim"; scrim.onclick = close; document.body.appendChild(scrim);
      sh = document.createElement("div"); sh.className = "q2Sheet"; document.body.appendChild(sh);
    }
    function open(tid){
      if (!sh) build(); id = tid; const s = setOf(id), user = isUser(id);
      sh.innerHTML = '<div class="grab"></div><div class="q2Head"><b>تعديل القالب</b><button type="button" class="x" aria-label="إغلاق">✕</button></div>'
        + '<div class="q2Body"><label class="f">اسم القالب</label><input type="text" class="tnm" maxlength="30">'
        + '<label class="f">الألوان</label><div class="tCols">'+COLS.map(([k, n])=>'<label class="tCol"><input type="color" data-k="'+k+'" value="'+esc2(s[k]||DEFAULTS[k])+'"><span>'+n+'</span></label>').join("")+'</div>'
        + '<label class="f">مكان النص</label><div class="seg tPos">'+[["top","أعلى"],["center","وسط"],["bottom","أسفل"]].map(([v,n])=>'<button type="button" data-v="'+v+'" class="'+((s.position||"center")===v ? "on" : "")+'">'+n+'</button>').join("")+'</div>'
        + '<div class="hint q2g" style="margin:10px 2px">'+(user ? "تُحفظ قوالبك على هذا الجهاز. «حفظ» يأخذ معه الخط والأحجام والمقاس والقارئ الحاليين أيضاً." : "هذا قالب من التطبيق: يمكنك تسميته باسمك ولونه هنا، و«حفظ نسخة لي» يجعله من قوالبك فتغيّر فيه ما شئت.")+'</div>'
        + '<div class="tActs"><button type="button" class="btn primary" data-a="save">'+(user ? "حفظ القالب" : "حفظ نسخة لي")+'</button>'+(user ? '<button type="button" class="btn" data-a="cur">حفظ إعداداتي الحالية فيه</button><button type="button" class="btn dang" data-a="del">حذف القالب</button>' : '<button type="button" class="btn" data-a="rn">حفظ الاسم فقط</button>')+'</div></div>';
      sh.querySelector(".tnm").value = nameOf(id);
      sh.querySelector(".x").onclick = close;
      sh.querySelectorAll(".tPos button").forEach(b=>b.onclick = ()=>{ sh.querySelectorAll(".tPos button").forEach(x=>x.classList.toggle("on", x===b)); });
      sh.querySelectorAll(".tActs button").forEach(b=>b.onclick = ()=>doAct(b.dataset.a));
      sh.classList.add("show"); scrim.classList.add("show");
    }
    function read(){ const o = {}; sh.querySelectorAll(".tCols input").forEach(i=>o[i.dataset.k] = i.value); const p = sh.querySelector(".tPos button.on"); if (p) o.position = p.dataset.v; return o; }
    function doAct(a){
      const name = sh.querySelector(".tnm").value.trim() || nameOf(id);
      if (a==="rn"){ NAMES[id] = name; save(); }
      else if (a==="save"){
        if (isUser(id)){ const u = U.find(t=>t.id===id); u.name = name; delete NAMES[id]; Object.assign(u.set, read()); }
        else { const nid = "u"+Date.now().toString(36), set = Object.assign({}, setOf(id), read()), s2 = {}; for (const k of TPL_KEYS) s2[k] = set[k]; U.push({id:nid, name, set:s2}); id = nid; selId = nid; }
        save(); use(id);
      }
      else if (a==="cur"){ const u = U.find(t=>t.id===id); if (u){ u.name = name; u.set = snap(); u.rec = curRecVal(); save(); } }
      else if (a==="del"){ if (!confirm("حذف القالب «"+name+"»؟")) return; U = U.filter(t=>t.id!==id); ORD = ORD.filter(x=>x!==id); SAV = SAV.filter(x=>x!==id); if (selId===id) selId = null; save(); if (S.template===id){ S.template = "orig"; saveSettings(); } }
      close(); paint(); vib2(6);
    }
    function close(){ if (!sh) return; sh.classList.remove("show"); scrim.classList.remove("show"); }
    return {open, close};
  })();
  return {paint, use, nameOf, ids};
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
      r.innerHTML = '<span class="t"><span class="nm"></span><small class="pv">'+(sid==="fTrans" ? "Say, I seek refuge in the Lord of mankind" : "قُلۡ أَعُوذُ بِرَبِّ ٱلنَّاسِ")+'</small></span><button type="button" class="fBtn" data-a="pv" aria-label="معاينة">👁</button><button type="button" class="fBtn dl" data-a="dl" aria-label="تنزيل"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14"/></svg></button>';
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
