/* القرآن كروما — 5.16: صفحة المقاطع وما حولها
   ١) العدّادات: المشاهدات والمشاركات تُجمع في الهاتف وتُرسل كل دقيقتين إلى خادم Cloudflare، وهو يجمع ما وصله من الجميع
      ويكتبه في سجل واحد؛ وقراءة واحدة تجلب أعداد المقاطع كلها.
   ٢) ترتيب «لك»: ما لم يره الشخص أولاً، ثم ما رآه بحسب رواجه؛ و«مقطع اليوم» أولاً لكل الناس.
   ٣) زر الخطوط الثلاثة في أعلى «المقاطع»: وضع الاستماع، التقليب التلقائي، مؤقت النوم، تفسير آيات المقطع، البحث بالسورة والآية، نوع المقاطع.
   ٤) صوت التلاوة من عند الناشر، وتثبيت ثلاثة مقاطع، ومجلدات المحفوظة، وصفحة الخلفية، والمقاسات الثلاثة دفعة واحدة. */

/* ---------- أيقونات جديدة بالخط نفسه ---------- */
qcTry("ic6", ()=>{
  Object.assign(ICL, {
    menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
    headph:'<path d="M4 15.5V12a8 8 0 0 1 16 0v3.5"/><rect x="3" y="14" width="4.6" height="6.6" rx="1.7"/><rect x="16.4" y="14" width="4.6" height="6.6" rx="1.7"/>',
    autoN:'<path d="M6 5.5v13l9-6.5z"/><path d="M18.5 5.5v13"/>',
    tafs:'<path d="M5 4.5h10.5a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10.5M9 8.5h6"/>',
    folder:'<path d="M3.5 7.5a2 2 0 0 1 2-2h3.8l2 2.2h7.2a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
    pin:'<path d="M9 3.5h6l-.9 5.6 3 3H6.9l3-3z"/><path d="M12 12.1V21"/>',
    sizes:'<rect x="3" y="3.5" width="7.5" height="13" rx="1.6"/><rect x="13" y="6" width="8" height="8" rx="1.6"/><rect x="4.5" y="18.5" width="15" height="2.6" rx="1"/>',
    day:'<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    prev:'<path d="M18 5.5v13l-9-6.5z"/><path d="M5.5 5.5v13"/>',
    next:'<path d="M6 5.5v13l9-6.5z"/><path d="M18.5 5.5v13"/>',
    play:'<path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5A.8.8 0 0 0 8 5.2z"/>',
    pause:'<path d="M8 5v14M16 5v14"/>'
  });
});

/* ---------- نافذة صغيرة فيها خانة كتابة (بالشكل الزجاجي نفسه) ---------- */
function ASK6(title, ph, val){
  return new Promise(res=>{
    const sc = document.createElement("div"); sc.className = "q2Scrim";
    const sh = document.createElement("div"); sh.className = "q2Sheet actSheet ask6";
    sh.innerHTML = '<div class="grab"></div><div class="actT"></div><input type="text" class="ask6In" maxlength="60"><button type="button" class="btn primary ask6Ok">حفظ</button><button type="button" class="actX">إلغاء</button>';
    sh.querySelector(".actT").textContent = title; const inp = sh.querySelector("input"); inp.placeholder = ph || ""; inp.value = val || "";
    document.body.append(sc, sh);
    let done = false;
    const end = v=>{ if (done) return; done = true; sh.classList.remove("show"); sc.classList.remove("show"); setTimeout(()=>{ sc.remove(); sh.remove(); }, 300); res(v); };
    sh.querySelector(".ask6Ok").onclick = ()=>{ const v = inp.value.trim(); if (!v){ inp.focus(); return; } end(v); };
    inp.onkeydown = e=>{ if (e.key==="Enter") sh.querySelector(".ask6Ok").click(); };
    sh.querySelector(".actX").onclick = ()=>end(null); sc.onclick = ()=>end(null);
    requestAnimationFrame(()=>{ sh.classList.add("show"); sc.classList.add("show"); setTimeout(()=>{ try{ inp.focus(); }catch(e){} }, 250); });
  });
}

/* ================== ١) العدّادات المجمّعة ================== */
const COUNTS = (function(){
  const W = "https://quran-align.www774475437.workers.dev", KQ = "qc_cq", KA = "qc_call", KS = "qc_seen2";
  const EVERY = 2*60*1000; // كل دقيقتين (يُغيَّر إلى ٥ دقائق إن كثر الناس)
  let all = LS2.get(KA, null) || {v:{}, t:0};
  const seen = new Set(LS2.get(KS, []));
  const pend = ()=> LS2.get(KQ, {}) || {};
  const KEY = k => k==="shares" ? "s" : k==="saves" ? "f" : "v", IDX = k => k==="shares" ? 1 : k==="saves" ? 2 : 0;
  function add(id, k, d){
    if (!id) return; const key = KEY(k);
    // المشاهدة تُحسب مرة واحدة لكل شخص في كل مقطع، مهما فتحه بعد ذلك
    if (key==="v"){ if (seen.has(id)) return; seen.add(id); LS2.set(KS, [...seen].slice(-3000)); }
    const q = pend(), x = q[id] || (q[id] = {}); x[key] = (x[key]||0) + (d==null ? 1 : d); LS2.set(KQ, q);
    paint(id);
  }
  function extra(id, k){ const c = all.v && all.v[id], p = pend()[id]; return (c ? c[IDX(k)]||0 : 0) + (p ? p[KEY(k)]||0 : 0); }
  let sending = false;
  async function flush(keep){
    if (sending) return; const q = pend(), ids = Object.keys(q); if (!ids.length) return;
    sending = true;
    try{
      const r = await fetch(W+"/c/add", {method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({d:q}), keepalive:!!keep});
      if (r.ok){ const now = pend(); for (const id of ids){ const a = now[id], b = q[id]; if (!a) continue; a.v = (a.v||0) - (b.v||0); a.s = (a.s||0) - (b.s||0); a.f = (a.f||0) - (b.f||0); if (a.v <= 0 && a.s <= 0 && !a.f) delete now[id]; }
        LS2.set(KQ, now);
        // ما أُرسل يبقى ظاهراً حتى يصل في السجل الواحد
        for (const id of ids){ const c = all.v[id] || (all.v[id] = [0, 0, 0]); c[0] += q[id].v||0; c[1] += q[id].s||0; c[2] = (c[2]||0) + (q[id].f||0); } all.mine = (all.mine||0) + 1; LS2.set(KA, all); }
    }catch(e){}
    sending = false;
  }
  async function load(){
    if (document.hidden || Date.now() - (all.t||0) < 8*60*1000) return;
    try{ const r = await fetch(W+"/c/all", {cache:"no-store"}); if (!r.ok) return; const j = await r.json(); all = {v:j.v || {}, t:Date.now()}; LS2.set(KA, all); paint(); }catch(e){}
  }
  function paint(id){
    document.querySelectorAll(id ? '.reel2[data-vid="'+CSS.escape(id)+'"] .rViews small' : ".reel2 .rViews small").forEach(s=>{ const a = s.closest(".reel2"), v = a && a.__v; if (v) s.textContent = REEL2.fmtN((v.views||0) + extra(v.id, "views")); });
    try{ window.dispatchEvent(new CustomEvent("qccounts", {detail:id||null})); }catch(e){}
  }
  setInterval(()=>flush(false), EVERY);
  setInterval(load, 60*1000); setTimeout(load, 2500);
  document.addEventListener("visibilitychange", ()=>{ if (document.hidden) flush(true); else load(); });
  window.addEventListener("pagehide", ()=>flush(true));
  // المشاهدات والمشاركات لا تُكتب في Firebase كل مرة بعد الآن: تُجمع هنا
  const hook = ()=>{ const F = window.QCFB; if (F && F.bump && !F.bump.__c){ const f = async (vid, key)=>{ if (key==="views" || key==="shares") add(vid, key); }; f.__c = 1; F.bump = f; } };
  let n = 0; const t = setInterval(()=>{ hook(); if (++n > 60) clearInterval(t); }, 1000); hook();
  window.addEventListener("qcfb", hook); window.addEventListener("qc2fb", hook);
  return {add, extra, flush, load, seen, views:id=>extra(id, "views"), shares:id=>extra(id, "shares"), saves:id=>extra(id, "saves")};
})();

/* ================== «مقطع اليوم»: يختاره المطوّر، فيظهر أولاً لكل من يفتح «المقاطع» ذلك اليوم ================== */
const COTD = (function(){
  const K = "qc_cotd", day = ()=> Math.floor((Date.now() - 5*3600e3)/86400e3);
  function item(){ const c = LS2.get(K, null); return c && c.d===day() && c.v && !c.v.hidden ? c.v : null; }
  async function load(){
    const F = window.QCFB; if (!F || !F.appMeta || !F.videoById) return;
    try{
      const m = await F.appMeta(), c = m && m.cotd;
      if (!c || c.d!==day() || !c.id){ if (LS2.get(K, null)) LS2.set(K, null); return; }
      const cur = LS2.get(K, null); if (cur && cur.id===c.id && cur.d===c.d) return;
      const v = await F.videoById(c.id); if (!v || v.hidden) return;
      LS2.set(K, {d:c.d, id:c.id, v});
      if (document.body.dataset.tab==="p-reels" && REELTABS.mode==="for") loadFeed(false);
    }catch(e){}
  }
  async function set(v, on){
    const F = window.QCFB; if (!F || !F.setAppMeta) return;
    try{ await F.setAppMeta({cotd: on ? {id:v.id, d:day(), at:Date.now()} : null}); LS2.set(K, on ? {d:day(), id:v.id, v} : null); tipToast(on ? "صار «مقطع اليوم» ✓ يظهر أولاً للجميع اليوم" : "أُزيل «مقطع اليوم»"); }
    catch(e){ tipToast("تعذّر، تحقق من الإنترنت"); }
  }
  let started = false; const go = ()=>{ if (started || !window.QCFB) return; started = true; setTimeout(load, 1500); };
  window.addEventListener("qcfb", go); setTimeout(go, 3000);
  return {item, set, load, day};
})();

/* ================== ٢) ترتيب «لك»: ما لم تره أولاً ================== */
qcTry("feedOrder", ()=>{
  const score = v => (v.likes||0)*3 + ((v.shares||0) + COUNTS.shares(v.id))*4 + ((v.views||0) + COUNTS.views(v.id))*0.15;
  const _f = REEL2.filterIds; REEL2.filterRaw = _f;
  REEL2.filterIds = function(list){
    let out = _f.call(this, list);
    const un = out.filter(v=>!COUNTS.seen.has(v.id)), se = out.filter(v=>COUNTS.seen.has(v.id)).sort((a, b)=>score(b) - score(a));
    out = un.concat(se);
    if (FEED.mixing){ const sh = L => L.map(v=>[Math.random(), v]).sort((a, b)=>a[0] - b[0]).map(x=>x[1]); out = sh(un).concat(sh(se)); const i = out.findIndex(v=>v.id===FEED.mixing); if (i > -1 && out.length > 1) out.push(out.splice(i, 1)[0]); return out; }
    const c = COTD.item(); if (c && REELTABS.mode==="for") out = [Object.assign({}, c, {__day:1})].concat(out.filter(v=>v.id!==c.id));
    return out;
  };
});

/* ================== على كل بطاقة مقطع: عدد المشاهدات، وعلامة الصوت من عند الناشر، و«مقطع اليوم» ================== */
qcTry("reel6", ()=>{
  const EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const _b = REEL2.build;
  REEL2.build = function(v){
    const a = _b.apply(this, arguments); a.__v = v;
    try{
      const lk = a.querySelector(".rLike");
      if (lk && !a.querySelector(".rViews")){ const d = document.createElement("div"); d.className = "rBtn rViews"; d.setAttribute("aria-label", "المشاهدات"); d.innerHTML = EYE+'<small>'+REEL2.fmtN((v.views||0) + COUNTS.views(v.id))+'</small>'; lk.after(d); }
      if (v.own){ const rr = a.querySelector(".rRec"); if (rr){ const m = document.createElement("span"); m.className = "rOwn"; m.textContent = v.reciter ? "من عند صاحب الحساب" : "صوت من عند صاحب الحساب"; if (v.reciter) rr.appendChild(m); else { rr.textContent = ""; rr.appendChild(m); } } }
      const c = COTD.item(); if (v.__day || (c && c.id===v.id)){ const info = a.querySelector(".rInfo"); if (info && !info.querySelector(".rDay")) info.insertAdjacentHTML("afterbegin", '<span class="rDay">'+svgL("day")+'مقطع اليوم</span>'); }
    }catch(e){}
    return a;
  };
  // البطاقات المبنية قبل هذا السطر
  document.querySelectorAll(".reel2").forEach(a=>{ if (a.__v) return; const v = (FEED.items||[]).find(x=>x.id===a.dataset.vid); if (!v) return; a.__v = v; const lk = a.querySelector(".rLike"); if (lk && !a.querySelector(".rViews")){ const d = document.createElement("div"); d.className = "rBtn rViews"; d.innerHTML = EYE+'<small>'+REEL2.fmtN((v.views||0) + COUNTS.views(v.id))+'</small>'; lk.after(d); } });
});

/* ================== قائمة «⋯» على المقطع: «مقطع اليوم» للمطوّر، والتثبيت لصاحب المقطع ================== */
const PINS = (function(){
  const K = "qc_pins";
  const mine = ()=> LS2.get(K, []) || [];
  async function toggle(v){
    const F = window.QCFB; if (!F || !F.user || !F.savePins) return;
    let L = mine(); const n = +v.num;
    if (L.includes(n)) L = L.filter(x=>x!==n);
    else { if (L.length >= 3){ tipToast("ثبّتّ ثلاثة مقاطع، وهذا الحدّ. ألغِ تثبيت واحد أولاً"); return; } L = [n].concat(L); }
    LS2.set(K, L);
    try{ await F.savePins(L); tipToast(L.includes(n) ? "ثُبّت في أعلى صفحتك ✓" : "أُلغي التثبيت"); hap("select"); }catch(e){ tipToast("تعذّر، تحقق من الإنترنت"); }
    try{ if (typeof pfMode!=="undefined" && pfMode==="mine" && QC2.pfTab) QC2.pfTab("mine"); }catch(e){}
  }
  const order = (list, pins)=>{ pins = (pins||[]).map(Number); if (!pins.length) return list; const P = [], R = []; for (const v of list){ if (pins.includes(+v.num)){ v.__pin = 1; P.push(v); } else { v.__pin = 0; R.push(v); } } P.sort((a, b)=>pins.indexOf(+a.num) - pins.indexOf(+b.num)); return P.concat(R); };
  return {mine, toggle, order};
})();
qcTry("rmore6", ()=>{
  document.addEventListener("click", e=>{
    const b = e.target.closest && e.target.closest(".reel2 .rMore"); if (!b) return;
    const a = b.closest(".reel2"), v = a && (a.__v || (FEED.items||[]).find(x=>x.id===a.dataset.vid)); if (!v) return;
    setTimeout(()=>{
      const L = document.querySelector(".actSheet.show .actList"); if (!L || document.querySelector(".actSheet.show .r6")) return;
      const LM = document.querySelector('.actSheet.show .actList[data-g="mod"]') || L;
      const F = window.QCFB, add = (ic, col, t, fn, into)=>{ const r = document.createElement("button"); r.type = "button"; r.className = "actRow r6"; r.innerHTML = tile2(ic, col)+'<span>'+esc2(t)+'</span>'; r.onclick = ()=>{ ACT.close(); setTimeout(fn, 180); }; const T = into || L; T.insertBefore(r, T.firstChild); };
      if (F && F.user && F.user.uid===v.uid && v.num){ const on = PINS.mine().includes(+v.num); add("pin", "gold", on ? "إلغاء التثبيت من أعلى صفحتي" : "تثبيت في أعلى صفحتي", ()=>PINS.toggle(v)); }
      if (F && F.isAdmin && F.isAdmin()){ const c = COTD.item(), on = !!(c && c.id===v.id); add("day", "green", on ? "إزالته من «مقطع اليوم»" : "اجعله «مقطع اليوم»", ()=>COTD.set(v, !on), LM); }
    }, 40);
  }, true);
});

/* ================== التثبيت في الصفحات: المثبّت أولاً وعليه علامة ================== */
qcTry("pins6", ()=>{
  const _gt = gridTile;
  gridTile = function(v){ const t = _gt.apply(this, arguments); try{ t.dataset.vid = v.id || ""; if (v.__pin) t.insertAdjacentHTML("beforeend", '<span class="gPin">'+svgL("pin")+'مثبّت</span>'); }catch(e){} return t; };
  const wrap = ()=>{
    const F = window.QCFB; if (!F || F.__pins6) return; if (!F.myPosts || !F.userVideos || !F.userDoc) return; F.__pins6 = 1;
    const ud = new Map(), _ud = F.userDoc;
    F.userDoc = function(u){ const c = ud.get(u); if (c && Date.now() - c.t < 60000) return c.p; const p = _ud.call(F, u); ud.set(u, {t:Date.now(), p}); return p; };
    const _mp = F.myPosts; F.myPosts = async function(){ const L = await _mp.apply(F, arguments); let pins = PINS.mine(); try{ const u = F.user && await F.userDoc(F.user.uid); if (u && Array.isArray(u.pins)){ pins = u.pins; LS2.set("qc_pins", pins); } }catch(e){} return PINS.order(L, pins); };
    const _uv = F.userVideos; F.userVideos = async function(u){ const [L, d] = await Promise.all([_uv.apply(F, arguments), F.userDoc(u).catch(()=>null)]); return PINS.order(L, d && d.pins); };
  };
  const t = setInterval(()=>{ wrap(); if (window.QCFB && window.QCFB.__pins6) clearInterval(t); }, 800); window.addEventListener("qcfb", wrap);
});

/* ================== مجلدات المحفوظة ================== */
const SFOLD = (function(){
  const K = "qc_sfold";
  const all = ()=> LS2.get(K, []) || [];
  const save = L => LS2.set(K, L);
  let cur = "";
  function of(id){ const f = all().find(x=>x.ids.includes(id)); return f ? f.n : ""; }
  function put(id, name){ const L = all(); L.forEach(f=>f.ids = f.ids.filter(x=>x!==id)); if (name){ let f = L.find(x=>x.n===name); if (!f){ f = {n:name, ids:[]}; L.push(f); } f.ids.push(id); } save(L); }
  async function choose(id, title){
    const L = all(), opts = ["بلا مجلد"].concat(L.map(f=>f.n), ["+ مجلد جديد"]), now = of(id);
    const c = await ACT.choose(title || "في أي مجلد؟", opts, null, now || "بلا مجلد"); if (!c) return;
    if (c==="+ مجلد جديد"){ const n = await ASK6("اسم المجلد الجديد", "مثل: قبل النوم، يوم الجمعة"); if (!n) return; if (all().some(f=>f.n===n)){ put(id, n); } else { const L2 = all(); L2.push({n, ids:[]}); save(L2); put(id, n); } tipToast("حُفظ في «"+n+"» ✓"); }
    else { put(id, c==="بلا مجلد" ? "" : c); tipToast(c==="بلا مجلد" ? "في المحفوظة بلا مجلد" : "حُفظ في «"+c+"» ✓"); }
    paint();
  }
  async function manage(name){
    const c = await ACT.choose("مجلد «"+name+"»", ["إعادة التسمية", "حذف المجلد (تبقى مقاطعه في المحفوظة)"]); if (!c) return;
    const L = all(), f = L.find(x=>x.n===name); if (!f) return;
    if (c.startsWith("إعادة")){ const n = await ASK6("الاسم الجديد", "", name); if (!n || n===name) return; if (L.some(x=>x.n===n)){ tipToast("يوجد مجلد بهذا الاسم"); return; } f.n = n; save(L); if (cur===name) cur = n; }
    else { save(L.filter(x=>x!==f)); if (cur===name) cur = ""; }
    paint();
  }
  // شريط المجلدات فوق «المحفوظة» في صفحتك، وزر صغير على كل مقطع لنقله إلى مجلد
  function paint(){
    const g = document.getElementById("pfGrid"); if (!g) return;
    let bar = document.getElementById("sfBar");
    if (typeof pfMode==="undefined" || pfMode!=="saved"){ if (bar) bar.remove(); g.querySelectorAll(".gTile").forEach(t=>t.style.display = ""); return; }
    if (!bar){ bar = document.createElement("div"); bar.id = "sfBar"; bar.className = "sfBar"; g.before(bar); }
    const L = all(); if (cur && !L.some(f=>f.n===cur)) cur = "";
    bar.innerHTML = '<button type="button" data-f=""'+(cur ? "" : ' class="on"')+'>الكل</button>' + L.map(f=>'<button type="button" data-f="'+esc2(f.n)+'"'+(cur===f.n ? ' class="on"' : '')+'>'+svgL("folder")+esc2(f.n)+'<b>'+toAr(f.ids.length)+'</b></button>').join("") + '<button type="button" class="sfNew" data-new="1">+ مجلد</button>';
    bar.querySelectorAll("button[data-f]").forEach(b=>{
      let lp = 0; b.onpointerdown = ()=>{ lp = setTimeout(()=>{ lp = -1; if (b.dataset.f) manage(b.dataset.f); }, 520); };
      b.onpointerup = b.onpointerleave = ()=>{ if (lp > 0) clearTimeout(lp); };
      b.onclick = ()=>{ if (lp===-1){ lp = 0; return; } cur = b.dataset.f; hap("select"); paint(); };
    });
    bar.querySelector("[data-new]").onclick = async ()=>{ const n = await ASK6("اسم المجلد الجديد", "مثل: قبل النوم، يوم الجمعة"); if (!n) return; const L2 = all(); if (!L2.some(f=>f.n===n)){ L2.push({n, ids:[]}); save(L2); } cur = n; paint(); tipToast("أُنشئ «"+n+"» — اضغط علامة المجلد على أي مقطع لتنقله إليه"); };
    const f = L.find(x=>x.n===cur);
    g.querySelectorAll(".gTile").forEach(t=>{
      const id = t.dataset.vid; if (!id) return;
      t.style.display = f && !f.ids.includes(id) ? "none" : "";
      if (!t.querySelector(".gFold")){ const b = document.createElement("span"); b.className = "gFold"; b.setAttribute("role", "button"); b.setAttribute("aria-label", "انقله إلى مجلد"); b.innerHTML = svgL("folder"); b.onclick = e=>{ e.stopPropagation(); choose(id, "انقله إلى مجلد"); }; t.appendChild(b); }
    });
  }
  qcTry("sfold", ()=>{
    const g = document.getElementById("pfGrid"); if (g){ let t = 0; new MutationObserver(()=>{ clearTimeout(t); t = setTimeout(paint, 60); }).observe(g, {childList:true}); }
    // حفظ مقطع من صفحة المقاطع: إن كانت عندك مجلدات يُسأل في أيّها
    document.addEventListener("click", e=>{
      const b = e.target.closest && e.target.closest(".reel2 .rSave"); if (!b) return;
      const a = b.closest(".reel2"), id = a && a.dataset.vid; if (!id) return;
      setTimeout(()=>{ if (!REEL2.saved.has(id)){ put(id, ""); return; } if (all().length) choose(id, "حُفظ ✓ — في أي مجلد؟"); }, 120);
    }, true);
  });
  return {all, choose, paint, of};
})();

/* ================== صفحة الخلفية: أول من استعملها ================== */
qcTry("bgv6", ()=>{
  BGV.open = function(tag, name){
    PAGE2.open(name ? "خلفية «"+name+"»" : "مقاطع بالخلفية نفسها", async r=>{
      r.body.innerHTML = '<div class="bgFirst"></div><div class="hint" style="text-align:center;margin:6px 0 12px">كل المقاطع المنشورة بهذه الخلفية</div><div class="pfGrid2"></div>';
      const f = F2(); if (!f) return;
      const list = await f.videosWhere("bg", tag).catch(()=>[]), g = r.body.querySelector(".pfGrid2");
      if (!list.length) g.innerHTML = '<div class="hint" style="grid-column:1/-1;text-align:center;padding:24px 0">لا توجد مقاطع أخرى بها.</div>';
      for (const v of list) g.appendChild(gridTile(v));
      const first = list.slice().sort((a, b)=>a.num - b.num)[0];
      if (first && first.uid){
        const box = r.body.querySelector(".bgFirst");
        box.innerHTML = '<button type="button" class="bgFirstB glass"><span class="ibAv" data-ava="'+esc2(first.uid)+'">'+esc2(REEL2.ini(first.author))+'</span><span class="tx"><small>أول من أضاف هذه الخلفية</small><b></b></span><span class="chev">‹</span></button><div class="hint" style="text-align:center;margin:6px 0 0">'+toAr(list.length)+' مقطع بها</div>';
        box.querySelector("b").textContent = first.author && first.author!=="—" ? first.author : "صاحب الخلفية";
        box.querySelector("button").onclick = ()=>PUB.open(first.uid, first.author);
        try{ AVA.fill(box.querySelector(".ibAv"), first.uid, first.author); }catch(e){}
      }
    });
  };
});

/* ================== ٣) وضع الاستماع، التقليب التلقائي، مؤقت النوم ================== */
const LISTEN = (function(){
  let on = false, au = null, list = [], idx = 0, panel = null;
  const cur = ()=> list[idx];
  function feedList(){ return (FEED.items||[]).filter(v=>v && (v.url || (window.QCFB && QCFB.videoUrl && QCFB.videoUrl(v)))); }
  function title(v){ return v ? (v.surah ? "سورة "+SURAH_NAMES[v.surah-1]+(v.from ? " · "+(v.to>v.from ? toAr(v.from)+"–"+toAr(v.to) : toAr(v.from)) : "") : (v.cap||"مقطع")) : ""; }
  function ui(){
    if (!panel){
      panel = document.createElement("div"); panel.id = "lsPanel"; panel.className = "lsPanel glass";
      panel.innerHTML = '<div class="lsHead">'+svgL("headph")+'<b>وضع الاستماع</b><span class="lsSleep"></span></div><div class="lsT"></div><div class="lsR"></div>'
        + '<div class="lsBtns"><button type="button" data-a="prev" aria-label="السابق">'+svgL("prev")+'</button><button type="button" data-a="pp" class="lsPP" aria-label="تشغيل أو إيقاف">'+svgL("pause")+'</button><button type="button" data-a="next" aria-label="التالي">'+svgL("next")+'</button></div>'
        + '<div class="lsBar"><i></i></div><button type="button" class="lsOff">أوقف وضع الاستماع</button><div class="hint lsHint">تستطيع إطفاء الشاشة أو الخروج من التطبيق، ويستمر الصوت مقطعاً بعد مقطع.</div>';
      document.getElementById("p-reels").appendChild(panel);
      panel.querySelector("[data-a=prev]").onclick = ()=>go(idx - 1);
      panel.querySelector("[data-a=next]").onclick = ()=>go(idx + 1);
      panel.querySelector("[data-a=pp]").onclick = ()=>{ if (!au) return; if (au.paused) au.play().catch(()=>{}); else au.pause(); };
      panel.querySelector(".lsOff").onclick = ()=>stop(true);
    }
    const v = cur(); panel.querySelector(".lsT").textContent = title(v);
    panel.querySelector(".lsR").textContent = v ? [String(v.reciter||"").split(" — ")[0], v.author && v.author!=="—" ? "نشره "+v.author : ""].filter(Boolean).join(" · ") : "";
    panel.querySelector(".lsPP").innerHTML = au && !au.paused ? svgL("pause") : svgL("play");
    const sl = SLEEP.left(); panel.querySelector(".lsSleep").textContent = sl ? "يتوقف بعد "+toAr(Math.ceil(sl/60000))+" د" : "";
  }
  function session(v){
    try{ if (!("mediaSession" in navigator)) return;
      navigator.mediaSession.metadata = new MediaMetadata({title:title(v), artist:String(v.reciter||"").split(" — ")[0] || "القرآن كروما", album:"القرآن كروما", artwork:[{src:"https://chromaquran.com/icon-512.png", sizes:"512x512", type:"image/png"}]});
      navigator.mediaSession.setActionHandler("nexttrack", ()=>go(idx + 1));
      navigator.mediaSession.setActionHandler("previoustrack", ()=>go(idx - 1));
      navigator.mediaSession.setActionHandler("play", ()=>au && au.play());
      navigator.mediaSession.setActionHandler("pause", ()=>au && au.pause());
    }catch(e){}
  }
  async function go(i){
    if (!on) return;
    if (i < 0) i = 0;
    if (i >= list.length){ if (!FEED.done){ try{ await loadFeed(true); }catch(e){} list = feedList(); } if (i >= list.length){ tipToast("انتهت المقاطع — تُعاد من أولها"); i = 0; } }
    idx = i; const v = cur(); if (!v){ stop(); return; }
    try{ COUNTS.add(v.id, "views"); }catch(e){}
    const url = v.url || (window.QCFB && QCFB.videoUrl(v));
    au.src = url; au.currentTime = 0; const p = au.play(); if (p && p.catch) p.catch(()=>{});
    session(v); ui();
  }
  function start(){
    if (on) return true;
    list = feedList(); if (!list.length){ tipToast("لا مقاطع بعد — افتح «المقاطع» حتى تتحمّل"); return false; }
    const a = REELPLAY.active, at = a ? list.findIndex(v=>v.id===a.dataset.vid) : 0;
    on = true; LS2.set("qc_listen", 1); REELPLAY.pauseAll(); document.body.classList.add("lsOn");
    if (!au){ au = new Audio(); au.preload = "auto"; au.setAttribute("playsinline", ""); au.onended = ()=>go(idx + 1); au.onplay = au.onpause = ()=>ui();
      au.ontimeupdate = ()=>{ if (panel && au.duration) panel.querySelector(".lsBar i").style.width = (100*au.currentTime/au.duration)+"%"; }; au.onerror = ()=>{ if (on) setTimeout(()=>go(idx + 1), 800); }; }
    go(Math.max(0, at)); RMENU.dot(); return true;
  }
  function stop(resume){
    on = false; LS2.set("qc_listen", 0); document.body.classList.remove("lsOn");
    if (au){ try{ au.pause(); au.removeAttribute("src"); au.load(); }catch(e){} }
    if (panel){ panel.remove(); panel = null; }
    try{ navigator.mediaSession.metadata = null; }catch(e){}
    RMENU.dot();
    if (resume && document.body.dataset.tab==="p-reels"){ const a = document.querySelector("#feed .reel2"); try{ const t = list[idx] && document.querySelector('#feed .reel2[data-vid="'+CSS.escape(list[idx].id)+'"]'); (t || a) && (t || a).scrollIntoView({block:"start"}); }catch(e){} }
  }
  function pause(){ if (au && !au.paused) au.pause(); }
  /* el/next/prev: لجسر ساعة أبل (qcw.js) */
  return {start, stop, pause, ui, get on(){ return on; }, el:()=>au, next:()=>go(idx + 1), prev:()=>go(idx - 1)};
})();
const AUTONEXT = (function(){
  const on = ()=> LS2.get("qc_autonext", 0)===1;
  const vids = ()=> document.querySelectorAll("#feed .reel2 video, .feedN .reel2 video");
  function set(v){ LS2.set("qc_autonext", v ? 1 : 0); vids().forEach(x=>x.loop = !v); }
  document.addEventListener("play", e=>{ const v = e.target; if (v && v.tagName==="VIDEO" && v.closest && v.closest(".reel2")) v.loop = !on(); }, true);
  document.addEventListener("ended", e=>{
    const v = e.target; if (!on() || !v || v.tagName!=="VIDEO" || !v.closest) return;
    const a = v.closest(".reel2"); if (!a) return;
    const nx = a.nextElementSibling; if (nx && nx.classList.contains("reel2")) nx.scrollIntoView({behavior:"smooth", block:"start"});
    else { try{ v.currentTime = 0; v.play().catch(()=>{}); }catch(x){} }
  }, true);
  return {on, set};
})();
const SLEEP = (function(){
  let until = 0, t = 0;
  function set(min){
    clearTimeout(t); until = min ? Date.now() + min*60000 : 0;
    if (min) t = setTimeout(fire, min*60000);
    RMENU.dot(); try{ LISTEN.ui(); }catch(e){}
  }
  function fire(){ until = 0; try{ if (LISTEN.on) LISTEN.pause(); }catch(e){} try{ const a = window.RLISTEN && RLISTEN.el(); if (a && !a.paused) a.pause(); }catch(e){} try{ REELPLAY.pauseAll(); document.querySelectorAll("video").forEach(v=>{ try{ v.pause(); }catch(e){} }); }catch(e){} tipToast("انتهى مؤقت النوم — توقف الصوت"); RMENU.dot(); }
  setInterval(()=>{ if (until && LISTEN.on) LISTEN.ui(); }, 30000);
  return {set, left:()=> until ? Math.max(0, until - Date.now()) : 0, get on(){ return !!until; }};
})();

/* ================== تفسير آيات المقطع: بطاقة من الأسفل، والكتب مرتّبة كما في «تبيان القرآن» ================== */
const TF6 = (function(){
  const BOOKS = [
    ["muyassar", "التفسير الميسر", {local:1}], ["saadi", "تفسير السعدي", {q:91}], ["ibnkathir", "تفسير ابن كثير", {q:14}], ["tabari", "تفسير الطبري", {q:15}],
    ["baghawi", "تفسير البغوي", {c:"ar.baghawi", q:94}], ["qurtubi", "تفسير القرطبي", {c:"ar.qurtubi", q:90}], ["jalalayn", "تفسير الجلالين", {c:"ar.jalalayn"}], ["waseet", "التفسير الوسيط", {c:"ar.waseet", q:93}]
  ];
  const memo = new Map();
  const clean = s => String(s||"").replace(/<\s*br\s*\/?>/gi, "\n").replace(/<\/\s*p\s*>/gi, "\n").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n\n").trim();
  async function text(id, s, a){
    const k = id+"|"+s+":"+a; if (memo.has(k)) return memo.get(k);
    const B = BOOKS.find(b=>b[0]===id) || BOOKS[0], o = B[2];
    const p = (async ()=>{
      if (o.local){ const j = await fetchWithRetry("texts/"+s+".json", "json"); return (j["ar.muyassar"]||[])[a-1] || ""; }
      if (o.q){ try{ const r = await fetch("https://api.quran.com/api/v4/tafsirs/"+o.q+"/by_ayah/"+s+":"+a); if (r.ok){ const j = await r.json(); const t = clean(j.tafsir && j.tafsir.text); if (t || !o.c) return t; } }catch(e){ if (!o.c) throw e; } }
      const r = await fetch("https://api.alquran.cloud/v1/ayah/"+s+":"+a+"/"+o.c); const j = await r.json(); return clean(j.data && j.data.text);
    })();
    memo.set(k, p); p.catch(()=>memo.delete(k)); return p;
  }
  let sh = null, sc = null, vv = null;
  function close(){ if (!sh) return; sh.classList.remove("show"); sc.classList.remove("show"); const a = sh, b = sc; sh = sc = null; setTimeout(()=>{ a.remove(); b.remove(); }, 300); }
  async function fill(){
    if (!sh || !vv) return;
    const id = LS2.get("qc_tfbook", "muyassar"), s = vv.surah, a0 = Math.max(1, vv.from||1), a1 = Math.min(AYAH_COUNTS[s-1], Math.max(a0, vv.to||a0), a0 + 39);
    sh.querySelectorAll(".tfChips button").forEach(b=>b.classList.toggle("on", b.dataset.b===id));
    const L = sh.querySelector(".tfList"); L.innerHTML = "";
    let q = []; try{ q = await fetchWithRetry("quran/"+s+".json", "json"); }catch(e){}
    let prev = null;
    for (let a=a0; a<=a1; a++){
      const d = document.createElement("div"); d.className = "tfAy";
      d.innerHTML = '<div class="tfV"></div><div class="tfX"><span class="skl" style="display:block;height:14px;margin:6px 0"></span><span class="skl" style="display:block;height:14px;width:70%"></span></div>';
      d.querySelector(".tfV").textContent = (q[a-1] || "").replace(/\s*[٠-٩]+\s*$/, "") + " ﴿"+toAr(a)+"﴾";
      L.appendChild(d);
      const x = d.querySelector(".tfX");
      text(id, s, a).then(t=>{ if (!sh) return; if (!t || t===prev){ x.textContent = "تفسير هذه الآية مذكور مع الآيات التي قبلها في هذا التفسير."; x.classList.add("hint"); } else { x.textContent = t; } prev = t || prev; })
        .catch(()=>{ if (sh) x.innerHTML = '<span class="hint">تعذّر جلب التفسير، تحقق من الإنترنت</span>'; });
      await new Promise(r=>setTimeout(r, 0));
    }
  }
  function open(v){
    if (!v || !v.surah){ tipToast("هذا المقطع بلا آيات معروفة"); return; }
    close(); vv = v;
    sc = document.createElement("div"); sc.className = "q2Scrim tfScrim"; sc.onclick = close;
    sh = document.createElement("div"); sh.className = "q2Sheet actSheet tfSheet";
    sh.innerHTML = '<div class="grab"></div><div class="actT"></div><div class="tfChips"></div><div class="tfList q2Body"></div><button type="button" class="actX">إغلاق</button>';
    sh.querySelector(".actT").textContent = "تفسير سورة "+SURAH_NAMES[v.surah-1]+" · "+(v.to > v.from ? "الآيات "+toAr(v.from)+"–"+toAr(v.to) : "الآية "+toAr(v.from||1));
    const ch = sh.querySelector(".tfChips"); ch.innerHTML = BOOKS.map(b=>'<button type="button" data-b="'+b[0]+'">'+b[1]+'</button>').join("");
    ch.onclick = e=>{ const b = e.target.closest("button[data-b]"); if (!b) return; LS2.set("qc_tfbook", b.dataset.b); hap("select"); fill(); };
    sh.querySelector(".actX").onclick = close;
    document.body.append(sc, sh);
    requestAnimationFrame(()=>{ sh.classList.add("show"); sc.classList.add("show"); const on = ch.querySelector(".on"); if (on) on.scrollIntoView({inline:"center", block:"nearest"}); });
    fill();
  }
  return {open, close, BOOKS};
})();

/* ================== البحث في المقاطع بالسورة أو الآية ================== */
const CSRCH = (function(){
  const dig = s => String(s).replace(/[٠-٩]/g, d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d));
  const NAMES = SURAH_NAMES.map((n, i)=>[normAr(n).replace(/^ال/, ""), i+1]).sort((a, b)=>b[0].length - a[0].length);
  function parse(q){
    let t = normAr(dig(q)).replace(/^سوره\s*/, "").trim();
    const num = (t.match(/(\d+)\s*$/)||[])[1]; let rest = t.replace(/\d+\s*$/, "").trim().replace(/^ال/, "");
    for (const [n, s] of NAMES) if (rest===n || (rest.length >= 2 && n.startsWith(rest) && rest.length >= n.length - 1)) return {s, a: num ? Math.min(+num, AYAH_COUNTS[s-1]) : 0};
    if (!rest && num && +num >= 1 && +num <= 114) return {s:+num, a:0};
    return null;
  }
  const QC = new Map();
  async function verseSearch(q, onProg){
    const w = normAr(q).replace(/[^\u0621-\u064A ]/g, "").trim(); if (w.length < 4) return [];
    const out = [];
    for (let s=1; s<=114 && out.length < 12; s++){
      let L = QC.get(s); if (!L){ try{ L = (await fetchWithRetry("quran/"+s+".json", "json")).map(x=>normAr(x).replace(/[^\u0621-\u064A ]/g, "")); }catch(e){ L = []; } QC.set(s, L); }
      L.forEach((x, i)=>{ if (out.length < 12 && x.includes(w)) out.push({s, a:i+1}); });
      if (onProg && s % 10===0) onProg(s);
    }
    return out;
  }
  function open(){
    PAGE2.open("ابحث في المقاطع", r=>{
      r.body.innerHTML = '<div class="csBox"><input type="search" class="csIn" placeholder="اسم السورة، ومعه رقم الآية إن شئت — أو كلمات من الآية"><button type="button" class="btn primary csGo">ابحث</button></div>'
        + '<div class="hint csHint">مثال: «طه 25» أو «الكهف» أو «رب اشرح لي صدري». تظهر كل المقاطع المنشورة التي فيها الآية، من كل القرّاء، ولو كانت في وسط المقطع.</div><div class="csPick"></div><div class="csSay hint"></div><div class="pfGrid2 csGrid"></div>';
      const inp = r.body.querySelector(".csIn"), say = r.body.querySelector(".csSay"), grid = r.body.querySelector(".csGrid"), pick = r.body.querySelector(".csPick");
      async function show(s, a){
        pick.innerHTML = ""; grid.innerHTML = ""; say.textContent = "جاري البحث في مقاطع سورة "+SURAH_NAMES[s-1]+"…";
        const f = F2(); if (!f){ say.textContent = "تحقق من الإنترنت"; return; }
        let L = []; try{ L = await f.videosWhere("surah", s); }catch(e){ say.textContent = "تعذّر البحث، تحقق من الإنترنت"; return; }
        L = REEL2.filterRaw(L.filter(v=>!v.hidden && (!a || ((v.from||1) <= a && (v.to||v.from||1) >= a))));
        say.textContent = L.length ? toAr(L.length)+" مقطع في سورة "+SURAH_NAMES[s-1]+(a ? " فيه الآية "+toAr(a) : "") : "لا توجد مقاطع منشورة "+(a ? "فيها الآية "+toAr(a)+" من" : "من")+" سورة "+SURAH_NAMES[s-1]+" بعد.";
        L.forEach(v=>grid.appendChild(gridTile(v)));
      }
      async function go(){
        const q = inp.value.trim(); if (!q) return; inp.blur(); hap("tap");
        const p = parse(q); if (p) return show(p.s, p.a);
        pick.innerHTML = ""; grid.innerHTML = ""; say.textContent = "جاري البحث عن الآية…";
        const R = await verseSearch(q, s=>{ say.textContent = "جاري البحث عن الآية… "+toAr(Math.round(s/114*100))+"٪"; });
        if (!R.length){ say.textContent = "لم أجد سورة أو آية بهذا. جرّب اسم السورة، أو كلمات أكثر من الآية."; return; }
        if (R.length===1) return show(R[0].s, R[0].a);
        say.textContent = "اختر الآية التي تقصدها:";
        pick.innerHTML = R.map(x=>'<button type="button" class="csHit glass" data-s="'+x.s+'" data-a="'+x.a+'">سورة '+SURAH_NAMES[x.s-1]+' · الآية '+toAr(x.a)+'</button>').join("");
        pick.onclick = e=>{ const b = e.target.closest(".csHit"); if (b) show(+b.dataset.s, +b.dataset.a); };
      }
      r.body.querySelector(".csGo").onclick = go; inp.onkeydown = e=>{ if (e.key==="Enter") go(); };
      setTimeout(()=>{ try{ inp.focus(); }catch(e){} }, 380);
    });
  }
  return {open, parse};
})();

/* ================== زر الخطوط الثلاثة في أعلى «المقاطع»: بطاقة زجاجية فيها كل الخيارات ================== */
const RMENU = (function(){
  let btn = null;
  function dot(){ if (btn) btn.classList.toggle("dot", LISTEN.on || SLEEP.on); }
  function curV(){ const a = REELPLAY.active || document.querySelector("#feed .reel2"); return a ? (a.__v || (FEED.items||[]).find(x=>x.id===a.dataset.vid)) : null; }
  function open(){
    hap("tap");
    const sc = document.createElement("div"); sc.className = "q2Scrim";
    const sh = document.createElement("div"); sh.className = "q2Sheet actSheet rmSheet";
    const typeB = document.querySelector('#reelsType button.on'), typeL = typeB ? typeB.textContent : "الكل";
    const sl = SLEEP.left(), slL = sl ? "بعد "+toAr(Math.ceil(sl/60000))+" دقيقة" : "مغلق";
    const row = (k, ic, col, t, s, right)=> '<div class="actRow rmRow" data-k="'+k+'" role="button" tabindex="0">'+tile2(ic, col)+'<span class="tx"><b>'+t+'</b><small>'+s+'</small></span>'+right+'</div>';
    const sw = on => '<input type="checkbox" class="rmSw"'+(on ? " checked" : "")+'>';
    sh.innerHTML = '<div class="grab"></div><div class="actT">خيارات المقاطع</div><div class="actList">'
      + row("listen", "headph", "purple", "وضع الاستماع", "المقاطع بالصوت وحده، واحداً بعد الآخر، ولو أطفأت الشاشة أو خرجت من التطبيق", sw(LISTEN.on))
      + row("auto", "autoN", "blue", "التقليب التلقائي", "ينتهي المقطع فينتقل وحده إلى الذي بعده", sw(AUTONEXT.on()))
      + row("sleep", "moon", "navy", "مؤقت النوم", "يوقف الصوت بعد المدة التي تختارها", '<span class="rmVal">'+slL+'</span>')
      + row("tafs", "tafs", "gold", "تفسير آيات المقطع", "تفسير الآيات التي تُتلى الآن، من الكتاب الذي تختاره", '<span class="chev">‹</span>')
      + row("find", "search", "teal", "ابحث بالسورة أو الآية", "كل المقاطع التي فيها الآية، من كل القرّاء", '<span class="chev">‹</span>')
      + row("type", "filter", "gray", "نوع المقاطع", "الريلز أو اليوتيوب أو المربع", '<span class="rmVal">'+esc2(typeL)+'</span>')
      + '</div><button type="button" class="actX">تم</button>';
    document.body.append(sc, sh);
    const close = ()=>{ sh.classList.remove("show"); sc.classList.remove("show"); setTimeout(()=>{ sc.remove(); sh.remove(); }, 300); };
    sc.onclick = close; sh.querySelector(".actX").onclick = close;
    sh.querySelectorAll(".rmRow").forEach(r=>{
      const k = r.dataset.k, inp = r.querySelector(".rmSw");
      const act = async ()=>{
        if (k==="listen"){ const want = !LISTEN.on; if (want){ if (!LISTEN.start()){ inp.checked = false; return; } close(); } else LISTEN.stop(true); inp.checked = LISTEN.on; }
        else if (k==="auto"){ const v = !AUTONEXT.on(); AUTONEXT.set(v); inp.checked = v; tipToast(v ? "التقليب التلقائي مفعّل ✓" : "أُغلق التقليب التلقائي"); }
        else if (k==="sleep"){ const O = [["مغلق", 0], ["15 دقيقة", 15], ["30 دقيقة", 30], ["45 دقيقة", 45], ["ساعة", 60]]; close(); const c = await ACT.choose("مؤقت النوم: يتوقف الصوت بعد…", O.map(x=>x[0]), null, SLEEP.on ? null : "مغلق"); if (!c) return; const m = O.find(x=>x[0]===c)[1]; SLEEP.set(m); tipToast(m ? "سيتوقف الصوت بعد "+c+" ✓" : "أُغلق مؤقت النوم"); }
        else if (k==="tafs"){ close(); setTimeout(()=>TF6.open(curV()), 200); }
        else if (k==="find"){ close(); setTimeout(()=>CSRCH.open(), 200); }
        else if (k==="type"){ close(); const L = [["all","الكل"],["reel","الريلز (طولي)"],["yt","اليوتيوب (عرضي)"],["sq","المربع"]]; const curB = document.querySelector('#reelsType button.on'), curL = (L.find(x=>curB && x[0]===curB.dataset.v) || L[0])[1]; const c = await ACT.choose("نوع المقاطع", L.map(x=>x[1]), ["tpl","reels","src","size"], curL); if (!c) return; const v = L.find(x=>x[1]===c)[0]; const b = document.querySelector('#reelsType button[data-v="'+v+'"]'); if (b) b.click(); }
        dot();
      };
      r.onclick = e=>{ if (e.target===inp) e.preventDefault(); hap("select"); act(); };
      r.onkeydown = e=>{ if (e.key==="Enter" || e.key===" "){ e.preventDefault(); act(); } };
    });
    requestAnimationFrame(()=>{ sh.classList.add("show"); sc.classList.add("show"); });
  }
  function build(){
    const bar = document.querySelector(".rTabs"); if (!bar || bar.querySelector(".rMenu")) return !!bar;
    const f = bar.querySelector(".rFilt");
    btn = document.createElement("button"); btn.type = "button"; btn.className = "rIco rMenu"; btn.setAttribute("aria-label", "خيارات المقاطع"); btn.innerHTML = svgL("menu");
    btn.onclick = open;
    if (f) f.replaceWith(btn); else bar.appendChild(btn);
    dot(); return true;
  }
  qcTry("rmenu", ()=>{ if (!build()){ let n = 0; const t = setInterval(()=>{ if (build() || ++n > 40) clearInterval(t); }, 500); } });
  return {open, dot};
})();

/* ================== الضغط في الأعلى («لك» أو أيقونة «المقاطع» وهي مفتوحة): يرجع إلى أول الصفحة ويحدّث ================== */
qcTry("topRefresh", ()=>{
  function top(){
    const f = document.getElementById("feed"); if (!f) return;
    hap("select"); try{ f.scrollTo({top:0, behavior:"smooth"}); }catch(e){ f.scrollTop = 0; }
    setTimeout(()=>{ try{ loadFeed(false); }catch(e){} }, 420);
  }
  document.addEventListener("click", e=>{
    const t = e.target.closest && e.target.closest('.rTabs [data-m="for"], #tabs button[data-p="p-reels"]'); if (!t) return;
    if (document.body.dataset.tab!=="p-reels") return;
    if (t.dataset.m==="for" && REELTABS.mode!=="for") return;
    if (LISTEN.on) return;
    e.stopImmediatePropagation(); e.preventDefault(); top();
  }, true);
});

/* ================== ٤) صوت التلاوة من عند الناشر: لمن هو؟ ================== */
qcTry("recOwn", ()=>{
  function recNames(){ const s = new Set(); document.querySelectorAll("#reciter option").forEach(o=>{ const n = String(o.textContent||"").split(" — ")[0].replace(/^★\s*/, "").replace(/\s*✓$/, "").trim(); if (n) s.add(n); }); return [...s]; }
  function pickReciter(){
    return new Promise(res=>{ let done = false;
      PAGE2.open("اختر القارئ", r=>{
        r.body.innerHTML = '<input type="search" class="csIn rpIn" placeholder="ابحث باسم القارئ…"><div class="setGroup rpList"></div>';
        const L = r.body.querySelector(".rpList"), inp = r.body.querySelector(".rpIn"), names = recNames();
        const paint = ()=>{ const q = normAr(inp.value); L.innerHTML = names.filter(n=>!q || normAr(n).includes(q)).slice(0, 80).map(n=>'<button type="button" class="setRow" data-n="'+esc2(n)+'"><span class="tx"><b>'+esc2(n)+'</b></span><span class="chev">‹</span></button>').join("") || '<div class="hint" style="padding:12px">لا قارئ بهذا الاسم — ارجع واختر «اسم قارئ آخر»</div>'; };
        inp.oninput = paint; paint();
        L.onclick = e=>{ const b = e.target.closest("[data-n]"); if (!b) return; done = true; res(b.dataset.n); r.close(); };
      }, {onClose:()=>{ if (!done) res(null); }});
    });
  }
  async function ask(it){
    const F = FB2(), me = F && F.user ? (F.user.displayName || "") : "";
    let name = null;
    await new Promise(res=>{
      ACT.open([
        ["person", "الصوت صوتي أنا"+(me ? " ("+me+")" : ""), ()=>{ name = "تلاوة الناشر"; res(); }],
        ["rec", "قارئ معروف من القائمة", async ()=>{ name = await pickReciter(); res(); }],
        ["plus", "اسم قارئ آخر", async ()=>{ name = await ASK6("اسم القارئ", "اكتب اسم القارئ"); res(); }],
        ["eyeoff", "لا أعرف اسمه", ()=>{ name = ""; res(); }]
      ], "صوت التلاوة من عندك: لمن هو؟");
      const shA = [...document.querySelectorAll(".actSheet")].find(e=>!e.classList.contains("rmSheet") && !e.classList.contains("tfSheet") && !e.classList.contains("ask6"));
      const x = shA && shA.querySelector(".actX"), s = shA && shA.previousElementSibling && shA.previousElementSibling.classList.contains("q2Scrim") ? shA.previousElementSibling : null;
      const cancel = ()=> setTimeout(()=>{ if (name===null) res(); }, 450);
      if (x) x.addEventListener("click", cancel, {once:true}); if (s) s.addEventListener("click", cancel, {once:true});
    });
    if (name===null) return false;
    it.reciter = String(name).trim().slice(0, 60); it.recSet = 1;
    try{ await libDb("readwrite", st=>st.put(it)); libCache = null; }catch(e){}
    return true;
  }
  const _st = PUBFLOW.start;
  PUBFLOW.start = async function(it){
    try{ if (it && it.own && it.meta && !it.recSet && !it.pubNum && it.pubState!=="pending"){ try{ MK.hide(); }catch(e){} if (!(await ask(it))) return; } }catch(e){}
    return _st.apply(this, arguments);
  };
});

/* ================== رابط المشاركة: صفحة فيها بطاقة واتساب (صورة من المقطع واسم السورة) ثم المقطع نفسه ================== */
qcTry("share6", ()=>{
  const W = "https://quran-align.www774475437.workers.dev";
  REEL2.appLink = v => "https://chromaquran.com/" + (v && v.id ? "?v="+encodeURIComponent(v.id) : ""); // الرابط باسم القرآن كروما وحده
  REEL2.share = async function(v, url, where){
    const link = REEL2.appLink(v);
    try{ if (navigator.share) await navigator.share({title:"القرآن كروما — "+(where||""), url:link}); else { await navigator.clipboard.writeText(link); tipToast("تم نسخ الرابط ✓"); } COUNTS.add(v.id, "shares"); }catch(e){}
  };
  // زر المشاركة على البطاقة يستعمل الرابط الجديد
  document.addEventListener("click", e=>{
    const b = e.target.closest && e.target.closest(".reel2 .rShare"); if (!b) return;
    const a = b.closest(".reel2"), v = a && a.__v; if (!v) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const where = (v.surah && v.from) ? "سورة "+SURAH_NAMES[v.surah-1] : (v.cap||"");
    REEL2.share(v, v.url, where);
  }, true);
});

/* ================== المقاسات الثلاثة دفعة واحدة (من نافذة الإنشاء) ================== */
const SIZES3 = (function(){
  const L = [["9:16", "طولي — تيك توك والريلز"], ["1:1", "مربع"], ["16:9", "عرضي — يوتيوب"]];
  let busy = false;
  function pickAspect(a){
    const seg = document.body.dataset.tab==="p-publish" ? "pubAspect" : "aspect";
    const b = document.querySelector("#"+seg+' button[data-v="'+a+'"]') || document.querySelector('#aspect button[data-v="'+a+'"]');
    if (b) b.click(); else { S.aspect = a; saveSettings(); sizePreview(); invalidate(); }
  }
  async function run(){
    if (busy || exporting) return; busy = true;
    const orig = S.aspect;
    try{
      for (let i=0; i<L.length; i++){
        pickAspect(L[i][0]); await sleep(250);
        const p = doExport({publish: !!bgMedia || S.pubSource==="chroma"});
        setTimeout(()=>{ const t = document.getElementById("mkTitle"); if (t && !MK.done) t.textContent = "المقاس "+toAr(i+1)+" من "+toAr(3)+": "+L[i][1]; }, 80);
        await p;
        if (!MK.done) break; // أُوقف أو تعذّر
        const t = document.getElementById("mkTitle"); if (t) t.textContent = i < L.length-1 ? "اكتمل المقاس "+toAr(i+1)+" ✓ — يبدأ التالي…" : "اكتملت المقاسات الثلاثة ✓";
        if (i < L.length-1) await sleep(1400);
      }
    }finally{ pickAspect(orig); busy = false; }
  }
  qcTry("sizes3", ()=>{
    const eb = document.getElementById("exportBtn"); if (!eb || document.getElementById("mkOpts")) return;
    const box = document.createElement("div"); box.id = "mkOpts"; box.className = "mkOpts";
    box.innerHTML = '<div class="mkOptT">خيارات أخرى</div><button type="button" class="mkOpt glass" id="mk3Sizes">'+tile2("sizes", "teal")+'<span class="tx"><b>المقاسات الثلاثة دفعة واحدة</b><small>يصنع الفيديو طولياً (تيك توك والريلز) ثم مربعاً ثم عرضياً (يوتيوب)، واحداً بعد الآخر، ويحفظها كلها في «المسودّة»'+(S.autoSave!==false ? " وفي الصور" : "")+'.</small></span></button>';
    const after = document.getElementById("progPct") || document.getElementById("cancelBtn");
    (after && after.parentNode ? after : eb).after(box);
    box.querySelector("#mk3Sizes").onclick = ()=>{ hap("tap"); run(); };
  });
  return {run};
})();

/* ================== زر + على صورة الناشر: يختفي عمّن تتابعه فعلاً ==================
   البطاقات تُبنى أحياناً قبل أن يعرف التطبيق حسابك، فكان + يبقى على من تتابعه، وضغطه يقول «تحقق من الإنترنت» */
const PLUS6 = (function(){
  let t = 0;
  async function sync(force){
    const F = window.QCFB; if (!F || !F.user || !F.myFollows) return;
    let L = []; try{ L = await F.myFollows(!!force); }catch(e){ return; }
    const fol = new Set(L.filter(f=>f.k==="u").map(f=>f.t));
    document.querySelectorAll(".reel2").forEach(a=>{ const u = a.dataset.uid; if (u && (fol.has(u) || u===F.user.uid)) a.querySelectorAll(".rPlus").forEach(p=>{ if (!p.classList.contains("done")) p.remove(); }); });
  }
  const later = (force)=>{ clearTimeout(t); t = setTimeout(()=>sync(force), 400); };
  qcTry("plus6", ()=>{
    window.addEventListener("qcfb", ()=>later(true)); window.addEventListener("qc2fb", ()=>later(true)); window.addEventListener("qc2me", ()=>later(true));
    const f = document.getElementById("feed"); if (f) new MutationObserver(()=>later(false)).observe(f, {childList:true});
    new MutationObserver(ms=>{ if (ms.some(m=>[...m.addedNodes].some(n=>n.nodeType===1 && (n.classList.contains("q2Page") || n.querySelector && n.querySelector(".reel2"))))) later(false); }).observe(document.body, {childList:true});
    // متابعة أو إلغاؤها من صفحة الناشر تُحدّث كل البطاقات
    document.addEventListener("click", e=>{ if (e.target.closest && e.target.closest(".pubFol, .rPlus, .recFol")) setTimeout(()=>sync(true), 1500); }, true);
    setTimeout(()=>sync(true), 3000);
  });
  return {sync};
})();

/* ================== الضغط على رقم الإعجابات: من أعجبهم المقطع (الضغط على الإبهام يبقى للإعجاب) ================== */
const LIKERS6 = (function(){
  async function open(v){
    const F = window.QCFB; if (!F || !F.likers){ tipToast("تحقق من الإنترنت"); return; }
    hap("tap");
    PAGE2.open("أعجبهم هذا المقطع", async r=>{
      r.body.innerHTML = '<div class="hint" style="text-align:center;margin:4px 0 12px">جاري التحميل…</div><div class="setGroup lkList"></div>';
      let L = []; try{ L = await F.likers(v.id); }catch(e){ r.body.querySelector(".hint").textContent = "تعذّر التحميل، تحقق من الإنترنت"; return; }
      const hint = r.body.querySelector(".hint"), box = r.body.querySelector(".lkList");
      if (!L.length){ hint.textContent = "لا إعجابات بعد"; return; }
      hint.textContent = toAr(L.length)+" أعجبهم";
      for (const x of L){
        const row = document.createElement("button"); row.type = "button"; row.className = "setRow lkRow";
        row.innerHTML = '<span class="ibAv" data-ava="'+esc2(x.u)+'">…</span><span class="tx"><b>…</b></span><span class="chev">‹</span>';
        box.appendChild(row);
        AVA.get(x.u).then(e=>{ const n = (e && e.n) || "مستخدم"; row.querySelector("b").textContent = n; row.querySelector(".ibAv").textContent = REEL2.ini(n); try{ AVA.fill(row.querySelector(".ibAv"), x.u, n); }catch(z){} row.onclick = ()=>PUB.open(x.u, n); }).catch(()=>{ row.querySelector("b").textContent = "مستخدم"; row.onclick = ()=>PUB.open(x.u, ""); });
      }
    });
  }
  qcTry("likers6", ()=>{
    document.addEventListener("click", e=>{
      const s = e.target.closest && e.target.closest(".reel2 .rLike small"); if (!s) return;
      const a = s.closest(".reel2"), v = a && (a.__v || (FEED.items||[]).find(x=>x.id===a.dataset.vid)); if (!v) return;
      if (!/\d|[٠-٩]/.test(s.textContent)) return; // «أعجبني» بلا رقم: الضغط للإعجاب كما هو
      e.stopImmediatePropagation(); e.preventDefault(); open(v);
    }, true);
  });
  return {open};
})();

/* ================== تغيير الآيات وصوت التلاوة من عندك: ينتقل إلى قارئ من التطبيق ==================
   صوتك كان لآيات أخرى، فإن غيّرت السورة أو الآيات صار القارئ أول مفضّليك، وإلا ماهر المعيقلي (أو فارس عباد).
   وإن كان القارئ من التطبيق أصلاً فلا يتغيّر شيء. */
qcTry("ownToRec", ()=>{
  const K = ()=> [S.surah, S.from, S.to].join("|");
  let key = K(), busy = false;
  function pick(){
    const sel = document.getElementById("reciter"); if (!sel) return null;
    const opts = [...sel.options].filter(o=>o.value!=="" && !o.disabled);
    let o = null;
    try{ for (const f of loadRecFavs()){ o = opts.find(x=>x.value===f); if (o) break; } }catch(e){}
    o = o || opts.find(x=>/المعيقلي/.test(x.__ar||x.textContent) && x.value.startsWith("t:")) || opts.find(x=>/المعيقلي/.test(x.__ar||x.textContent)) || opts.find(x=>/فارس عباد/.test(x.__ar||x.textContent)) || opts[0];
    return o || null;
  }
  function toReciter(){
    if (busy || S.audioMode!=="upload" || S.pubSource==="chroma") return;
    busy = true;
    try{
      const b = document.querySelector('#audioMode button[data-v="reciter"]'); if (b) b.click(); else { S.audioMode = "reciter"; saveSettings(); }
      // القائمة قد تكون مصفّاة: تُرجع إلى «الكل» حتى يوجد القارئ المطلوب
      const all = document.querySelector('#recFilter button[data-f="all"]'); if (all && !all.classList.contains("on")) all.click();
      const o = pick();
      if (o){ const sel = document.getElementById("reciter"); sel.value = o.value; sel.dispatchEvent(new Event("change", {bubbles:true})); }
      const nm = o ? String(o.textContent).split(" — ")[0].replace(/^★\s*/, "").replace(WT_TAG, "").trim() : "قارئ من التطبيق";
      tipToast("تغيّرت الآيات، فصار القارئ «"+nm+"» بدل صوتك. وتعود إلى صوتك من «القارئ».");
      try{ paintSum(true); }catch(e){}
    }catch(e){ console.warn("ownToRec", e); }
    busy = false;
  }
  const _inv = invalidate;
  invalidate = function(){
    const k = K();
    if (k !== key){ key = k; if (S.audioMode==="upload" && S.pubSource!=="chroma" && typeof uploadBuf!=="undefined" && uploadBuf) setTimeout(toReciter, 0); }
    return _inv.apply(this, arguments);
  };
  // بعد رفع صوت جديد تُحفظ آياته الحالية مرجعاً
  document.addEventListener("change", e=>{ if (e.target && e.target.type==="file") setTimeout(()=>{ key = K(); }, 0); }, true);
});

/* ================== المعاينة الكبيرة لا تضغط لوحات الأدوات ==================
   إذا كبّرت المعاينة بسحب المقبض ثم فتحت «إنشاء» أو أي أداة، كانت اللوحة تنضغط صغيرة تحتها.
   الآن تصغر المعاينة إلى حجمها العادي ما دامت اللوحة مفتوحة، وترجع كما كانت حين تُغلق. */
qcTry("pvSheet", ()=>{
  const root = document.documentElement;
  let held = false;
  function check(){
    const open = !!document.querySelector(".edSheet.open");
    if (open && !held){
      const x = parseInt(getComputedStyle(root).getPropertyValue("--pvx")) || 0; if (x <= 8) return;
      held = true; root.style.setProperty("--pvx", "0px"); document.body.classList.remove("pvBig"); document.body.classList.add("pvHeld");
      try{ CX.dirty = true; CX.actsKey = ""; }catch(e){}
    } else if (!open && held){
      held = false; document.body.classList.remove("pvHeld");
      let x = 0; try{ x = parseInt(localStorage.getItem("qc_pvx")) || 0; }catch(e){}
      root.style.setProperty("--pvx", x + "px"); document.body.classList.toggle("pvBig", x > 8);
      try{ CX.dirty = true; CX.actsKey = ""; }catch(e){}
    }
  }
  const mo = new MutationObserver(()=>check());
  const watch = ()=> document.querySelectorAll(".edSheet").forEach(s=>{ if (!s.__pvw){ s.__pvw = 1; mo.observe(s, {attributes:true, attributeFilter:["class"]}); } });
  watch(); setTimeout(watch, 1500); setTimeout(watch, 4000);
});

/* ================== صوت مقطع واحد فقط في صفحة المقاطع ==================
   كان الصوت ينقطع أحياناً أو يُسمع قارئ مقطع آخر: مقطع غير الظاهر يبدأ (تجهيز مسبق، أو لمسة أذنت له، أو مقطع رُفع من الصفحة وهو يعمل).
   فكل مقطع يُعرف من حين يُبنى، وأي مقطع يبدأ وهو ليس الظاهر يُكتم ويوقف فوراً، ويُراجع ذلك كل ثانية ما دامت الصفحة مفتوحة. */
qcTry("oneSound6", ()=>{
  const ALL = new Set();
  const _b = REEL2.build; REEL2.build = function(){ const a = _b.apply(this, arguments); try{ const v = a.querySelector("video"); if (v) ALL.add(v); }catch(e){} return a; };
  document.querySelectorAll(".reel2 video").forEach(v=>ALL.add(v));
  const isActive = v => { const a = v.closest && v.closest(".reel2"); return !!(a && a.isConnected && REELPLAY.active===a); };
  const hush = v => { try{ v.muted = true; v.pause(); }catch(e){} };
  document.addEventListener("play", e=>{
    const v = e.target; if (!(v instanceof HTMLVideoElement) || !v.closest || !v.closest(".reel2")) return;
    ALL.add(v);
    if (!v.closest("#feed, .feedN")) return;                  // مقاطع الصفحات الأخرى (الناشر، المعاينة) لها شأنها
    if (!isActive(v)) hush(v);
    else ALL.forEach(x=>{ if (x!==v && !x.paused) hush(x); }); // الظاهر وحده يُسمع
  }, true);
  setInterval(()=>{
    ALL.forEach(v=>{
      if (!v.isConnected){ if (!v.paused) hush(v); if (v.paused) ALL.delete(v); return; }
      if (!v.paused && v.closest("#feed, .feedN") && !isActive(v)) hush(v);
      if (!v.paused && document.body.dataset.tab!=="p-reels" && v.closest("#p-reels")) hush(v);
    });
  }, 1000);
});
