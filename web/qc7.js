/* القرآن كروما — 5.17: خلفيات متعددة مثل كاب كت (صفحة «للنشر»)
   - تضيف عدة صور أو مقاطع فيديو خلفيةً، وترتّبها (تقدّم واحدة على الأخرى)، وتحذف منها.
   - لكل فيديو: إبطاء (×٠٫٧٥ ×٠٫٥ ×٠٫٢٥) وقصّ من أوله أو آخره.
   - طريقة التوزيع: بالترتيب على طول الفيديو، أو «لكل آية خلفية»، أو «لكل جزء (شاشة) خلفية»؛ والانتقال بينها بتلاشٍ هادئ.
   - كل القديم باقٍ: خلفية واحدة تعمل كما كانت تماماً، والخلفيات الجاهزة والقصّ والتحريك والتكبير كما هي.
   وأيضاً: خلفية القالب الذهبي سوداء خالصة، والنقطتان فوق المعاينة بالحجم نفسه. */

/* ---------- خلفية القالب الذهبي سوداء خالصة مثل الجوانب ---------- */
qcTry("pureBlack", ()=>{
  try{ if (typeof TEMPLATES!=="undefined" && TEMPLATES.gold) TEMPLATES.gold.cBg = "#000000"; }catch(e){}
  if (String(S.cBg||"").toLowerCase()==="#0b0906"){ S.cBg = "#000000"; saveSettings(); const c = document.getElementById("cBg"); if (c) c.value = "#000000"; try{ refreshStill(); }catch(e){} }
});

/* ---------- لكل خلفية شكلها: التقريب والتحريك والتعتيم (وإلا فالإعدادات العامة كما كانت) ---------- */
const LOOK = (function(){
  const K = [["sc", "bgScale"], ["x", "bgX"], ["y", "bgY"], ["dim", "bgDim"], ["rot", "bgRot"]];
  let sel = null, G = null;
  // يُرسم m بإعداداته هو إن كانت له، ثم تُرجع الإعدادات العامة
  function draw(m, fn){
    if (!m) return fn();
    if (m===sel){ for (const [a, b] of K) m[a] = S[b]; return fn(); }
    if (m.sc===undefined) return fn();
    const keep = {}; for (const [a, b] of K){ keep[b] = S[b]; if (m[a]!==undefined) S[b] = m[a]; }
    try{ return fn(); } finally { for (const [, b] of K) S[b] = keep[b]; }
  }
  function select(m){
    if (sel===m) return;
    if (sel) unselect(true);
    sel = m; G = {}; for (const [a, b] of K){ G[b] = S[b]; if (m.sc!==undefined && m[a]!==undefined) S[b] = m[a]; }
    try{ syncBgInputs(); }catch(e){}
  }
  function unselect(quiet){
    if (!sel) return;
    for (const [a, b] of K) sel[a] = S[b];
    for (const [, b] of K) if (G && b in G) S[b] = G[b];
    sel = null; G = null; try{ syncBgInputs(); }catch(e){}
    if (!quiet){ try{ refreshStill(); }catch(e){} }
  }
  return {draw, select, unselect, get sel(){ return sel; }};
})();

const BGL = (function(){
  let L = [];                // الخلفيات بالترتيب: {type, el, url, tag, tagName, name, th, t0, t1, rate}
  let focus = null;          // خلفية مثبّتة في المعاينة (أثناء قصّها مثلاً)
  let cur = {m:null, off:0, prev:null};
  const FADE = 0.45;
  function list(){
    if (typeof bgMedia==="undefined") return [];
    if (!bgMedia){ if (L.length) L = []; return L; }
    if (!L.includes(bgMedia)) L = [bgMedia];
    for (const m of L) if (!m.th) thumbOf(m);
    return L;
  }
  const mode = ()=> list().length > 1 ? (S.bgMode || "seq") : "one";
  const hasVideo = ()=> list().some(m=>m.type==="video");

  /* أي خلفية في الزمن t؟ ومتى بدأت؟ والتي قبلها (للتلاشي) */
  function pick(t, items, total){
    const A = list(), n = A.length;
    if (!n) return {m:null, off:0, prev:null};
    if (LOOK.sel && A.includes(LOOK.sel)) return {m:LOOK.sel, off:0, prev:null};
    if (focus && A.includes(focus)) return {m:focus, off:0, prev:null};
    if (n===1) return {m:A[0], off:0, prev:null};
    const md = mode();
    if (md==="seq" || !items || !items.length){
      const seg = Math.max(0.5, (total||1)/n), i = Math.max(0, Math.min(n-1, Math.floor(t/seg)));
      return {m:A[i], off:i*seg, prev:i > 0 ? A[i-1] : null};
    }
    let gi = -1, last = undefined, gStart = 0, f = {i:0, start:0};
    for (const it of items){
      const key = md==="ayah" ? ((it.base && it.base.num) || it.num || it.ayah || it.text) : it;
      if (key!==last){ gi++; last = key; gStart = it.start; }
      if (t >= it.start - 1e-6) f = {i:gi, start:gStart}; else break;
    }
    const i = f.i % n, p = f.i > 0 ? A[(f.i - 1) % n] : null;
    return {m:A[i], off:f.i > 0 ? f.start : 0, prev:p && p!==A[i] ? p : null};
  }
  function vTime(m, t, off){
    const d = m.el.duration||0; if (!d) return 0;
    const [A0, Ln] = mediaWin(d, +m.t0||0, +m.t1||0), lt = Math.max(0, t - off) * (+m.rate||1);
    return A0 + (lt % Ln);
  }
  function setCur(m){
    if (!m || bgMedia===m) return;
    if (bgMedia && bgMedia.type==="video"){ try{ bgMedia.el.pause(); }catch(e){} }
    bgMedia = m;
  }
  /* يُستدعى قبل رسم كل إطار */
  function at(t, items, total){
    const p = pick(t, items, total); cur = p;
    if (p.m) setCur(p.m);
    // في المعاينة الساكنة: الفيديو يُقدَّم إلى لحظته الصحيحة
    if (p.m && p.m.type==="video" && !playing && !exporting){
      const want = vTime(p.m, t, p.off); if (Math.abs((p.m.el.currentTime||0) - want) > 0.15){ try{ p.m.el.currentTime = want; }catch(e){} }
    }
    return p;
  }

  /* ---------- الربط بالرسم والمزامنة (بلا تغيير في القديم إذا كانت خلفية واحدة) ---------- */
  qcTry("bglHooks", ()=>{
    const _df = drawFrame;
    drawFrame = function(ctx, W, H, t, items, total){ window.__bgC = {t, items, total}; return _df.apply(this, arguments); };
    const _db = drawBg;
    drawBg = function(ctx, W, H){
      const c = window.__bgC, A = list();
      if (!c || A.length < 1) return _db.apply(this, arguments);
      const p = at(c.t, c.items, c.total), k = (c.t - p.off)/FADE;
      if (p.prev && k >= 0 && k < 1 && A.length > 1){
        const keep = bgMedia; bgMedia = p.prev; LOOK.draw(p.prev, ()=>_db.call(this, ctx, W, H)); bgMedia = keep;
        ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, k)); LOOK.draw(bgMedia, ()=>_db.call(this, ctx, W, H)); ctx.restore(); return;
      }
      return LOOK.draw(bgMedia, ()=>_db.apply(this, arguments));
    };
    activeVideos = function(){
      const v = [];
      if (bgMedia && bgMedia.type==="video") v.push({el:bgMedia.el, loop:true, a:+bgMedia.t0||0, b:+bgMedia.t1||0, off:(cur.m===bgMedia ? cur.off : 0), rate:+bgMedia.rate||1});
      if (S.pubSource==="chroma" && chromaClip) v.push({el:chromaClip.el, loop:false, off:0, rate:1});
      return v;
    };
    mediaPlay = function(from){
      if (project) at(from, project.items, project.total);
      for (const {el, loop, a, b, off, rate} of activeVideos()){
        try{ el.playbackRate = rate||1; const d = el.duration||0;
          if (loop && d){ const [A0, Ln] = mediaWin(d, a, b); el.currentTime = A0 + ((Math.max(0, from - (off||0)) * (rate||1)) % Ln); } else el.currentTime = Math.min(from, Math.max(0, d-0.05));
          el.play().catch(()=>{}); }catch(e){}
      }
    };
    mediaSync = function(t){
      if (project && list().length > 1){ const before = bgMedia; at(t, project.items, project.total); if (bgMedia!==before && bgMedia && bgMedia.type==="video"){ try{ bgMedia.el.currentTime = vTime(bgMedia, t, cur.off); }catch(e){} } }
      for (const {el, loop, a, b, off, rate} of activeVideos()){
        const d = el.duration||0; if (!d) continue;
        if (Math.abs((el.playbackRate||1) - (rate||1)) > 0.01){ try{ el.playbackRate = rate||1; }catch(e){} }
        const [A0, Ln, cut] = loop ? mediaWin(d, a, b) : [0, d, false];
        const want = loop ? A0 + ((Math.max(0, t - (off||0)) * (rate||1)) % Ln) : Math.min(t, d);
        if (Math.abs(el.currentTime - want) > 0.3 && !(loop && !cut && (rate||1)===1 && Math.abs(el.currentTime - want) > d-0.4)){ try{ el.currentTime = want; }catch(e){} }
        if (el.paused && (loop || t < d)) el.play().catch(()=>{});
      }
    };
    // التصدير السريع لا يقدر على الفيديو: إن كان في الخلفيات فيديو تُستعمل الطريقة العادية
    const _fe = fastExportOK; fastExportOK = function(){ return _fe.apply(this, arguments) && !hasVideo(); };
    // «إزالة» أو اختيار خلفية واحدة جديدة: تُفرّغ القائمة كلها
    const _cb = clearBg;
    clearBg = function(){
      for (const m of L){ if (m===bgMedia) continue; try{ m.el.pause && m.el.pause(); }catch(e){} try{ URL.revokeObjectURL(m.url); }catch(e){} }
      L = []; focus = null; const r = _cb.apply(this, arguments); setTimeout(paint, 0); return r;
    };
  });

  /* ---------- إضافة عدة صور أو مقاطع ---------- */
  function thumbOf(m){
    if (m.type==="image"){ m.th = m.url; return; }
    try{ const c = document.createElement("canvas"); c.width = 120; c.height = 120; const g = c.getContext("2d"), w = m.el.videoWidth||16, h = m.el.videoHeight||9, s = Math.max(120/w, 120/h);
      g.drawImage(m.el, (120 - w*s)/2, (120 - h*s)/2, w*s, h*s); m.th = c.toDataURL("image/jpeg", 0.7); }catch(e){}
  }
  async function addFiles(files){
    const fs = [...(files||[])].filter(f=>/^(image|video)\//.test(f.type) || /\.(mp4|mov|webm|m4v|jpe?g|png|webp|heic|gif)$/i.test(f.name)); if (!fs.length) return;
    list();
    let added = 0;
    for (const f of fs){
      const url = URL.createObjectURL(f), isV = /^video\//.test(f.type) || /\.(mp4|mov|webm|m4v)$/i.test(f.name);
      try{
        let m;
        if (isV){ const v = await makeVideo(url); v.loop = true; v.addEventListener("seeked", refreshStill); m = {type:"video", el:v, url, name:f.name, t0:0, t1:0, rate:1}; }
        else { const img = await new Promise((res, rej)=>{ const i = new Image(); i.onload = ()=>res(i); i.onerror = rej; i.src = url; }); m = {type:"image", el:img, url, name:f.name}; }
        thumbOf(m); fileTag(f).then(t=>{ m.tag = t; }).catch(()=>{});
        if (!bgMedia){ bgMedia = m; L = [m]; S.bgX = 0; S.bgY = 0; S.bgScale = 100; $("preview").classList.add("drag"); }
        else { if (!L.includes(bgMedia)) L = [bgMedia]; L.push(m); }
        added++;
      }catch(e){ try{ URL.revokeObjectURL(url); }catch(x){} }
    }
    if (L.length > 1 && !S.bgMode) S.bgMode = "seq";
    saveSettings(); try{ syncUI(); }catch(e){} try{ updateMakeMode(); }catch(e){}
    if (added < fs.length) tipToast("تعذّر فتح "+toAr(fs.length - added)+" من الملفات");
    else tipToast(added > 1 ? "أُضيفت "+toAr(added)+" خلفيات ✓" : "أُضيفت الخلفية ✓");
    paint(); refreshStill();
  }
  function move(i, d){ list(); const j = i + d; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; hap("select"); paint(); refreshStill(); }
  function remove(i){
    list(); const m = L[i]; if (!m) return;
    if (L.length===1){ clearBg(); try{ $("bgInfo").textContent = "صوت فيديو الخلفية يُحذف تلقائياً، ويبقى صوت التلاوة فقط."; }catch(e){} refreshStill(); return; }
    if (LOOK.sel===m) LOOK.unselect(true);
    L.splice(i, 1); if (focus===m) focus = null;
    if (bgMedia===m){ try{ m.el.pause && m.el.pause(); }catch(e){} bgMedia = L[0]; }
    try{ URL.revokeObjectURL(m.url); }catch(e){}
    try{ updateMakeMode(); }catch(e){} paint(); refreshStill();
  }
  const RATES = [1, 0.75, 0.5, 0.25];
  function speed(i){ const m = list()[i]; if (!m || m.type!=="video") return; const k = RATES.indexOf(+m.rate||1); m.rate = RATES[(k + 1) % RATES.length]; try{ m.el.playbackRate = m.rate; }catch(e){}
    tipToast(m.rate===1 ? "سرعة الفيديو عادية" : "أُبطئ الفيديو إلى ×"+toAr(m.rate)); hap("select"); paint(); refreshStill(); }
  function trim(i){ const m = list()[i]; if (!m || m.type!=="video") return; focus = m; setCur(m); try{ EDP.open("cut"); }catch(e){} refreshStill(); }
  function show(i){
    const A = list(), m = A[i]; if (!m) return;
    // أول لحظة تظهر فيها هذه الخلفية
    let t = 0; const pr = project;
    if (pr && A.length > 1){ const n = A.length, md = mode();
      if (md==="seq" || !pr.items.length) t = i * (pr.total/n);
      else { let gi = -1, last; for (const it of pr.items){ const key = md==="ayah" ? ((it.base && it.base.num) || it.num || it.ayah || it.text) : it; if (key!==last){ gi++; last = key; if (gi % n===i){ t = it.start; break; } } } } }
    seekPos = Math.min((pr ? pr.total : 3) - 0.05, t + 0.5); refreshStill(); hap("tap");
  }

  /* ---------- الواجهة: في «الخلفية» قائمة الخلفيات، وزر فوق الأدوات ---------- */
  const AY = (pr, i, n, md)=>{ // تسمية كل خلفية حسب التوزيع
    if (n < 2) return "";
    if (md==="seq" || !pr || !pr.items.length) return "الجزء "+toAr(i+1)+" من "+toAr(n);
    const keys = []; let last; for (const it of pr.items){ const key = md==="ayah" ? ((it.base && it.base.num) || it.num || it.ayah) : it; if (key!==last){ keys.push(md==="ayah" ? key : keys.length+1); last = key; } }
    const mine = keys.filter((k, j)=>j % n===i); if (!mine.length) return "لا تظهر";
    const nm = md==="ayah" ? "الآية "+toAr(mine[0]) : "الجزء "+toAr(mine[0]);
    return mine.length > 1 ? nm+" +"+toAr(mine.length-1) : nm;
  };
  function paint(){
    const card = document.getElementById("bgInfo") && document.getElementById("bgInfo").closest(".card"); if (!card) return;
    let box = document.getElementById("bglBox");
    if (!box){
      box = document.createElement("div"); box.id = "bglBox"; box.className = "bglBox";
      const mb = card.querySelector(".mediaBtns"); (mb || card.querySelector("h3")).after(box);
      const inp = document.createElement("input"); inp.type = "file"; inp.id = "bglFiles"; inp.multiple = true; inp.accept = "image/*,video/*,.mp4,.mov,.webm"; inp.style.display = "none";
      inp.addEventListener("change", e=>{ const f = e.target.files; addFiles(f); e.target.value = ""; }); document.body.appendChild(inp);
    }
    const A = list(), n = A.length, md = mode(), pr = project;
    const modeSeg = n > 1 ? '<div class="seg bglMode">'+[["seq","بالترتيب"],["ayah","لكل آية"],["part","لكل جزء"]].map(([v, t])=>'<button type="button" data-v="'+v+'"'+(md===v ? ' class="on"' : '')+'>'+t+'</button>').join("")+'</div>'
      + '<div class="hint bglModeHint">'+(md==="seq" ? "تُقسَّم الخلفيات على طول الفيديو بالتساوي، بالترتيب الذي تراه." : md==="ayah" ? "كل آية لها خلفية: الأولى للآية الأولى، والثانية للتي بعدها، وهكذا (وتُعاد من أولها إن كانت الآيات أكثر)." : "كل جزء (شاشة) من الآيات له خلفية، بالترتيب.")+'</div>' : "";
    const tiles = A.map((m, i)=>'<div class="bglTile'+(m===bgMedia && n > 1 ? " cur" : "")+'" data-i="'+i+'">'
      + '<button type="button" class="bglTh" data-a="show" aria-label="اعرضها">'+(m.th ? '<img alt="" src="'+m.th+'">' : '<span>'+(m.type==="video" ? "فيديو" : "صورة")+'</span>')+'<b>'+toAr(i+1)+'</b>'+(m.type==="video" ? '<i class="bglV">'+svgL("play")+(+m.rate && +m.rate!==1 ? '×'+toAr(m.rate) : '')+'</i>' : '')+'</button>'
      + '<div class="bglLab">'+(n > 1 ? AY(pr, i, n, md) : (m.type==="video" ? "فيديو" : "صورة"))+'</div>'
      + '<div class="bglActs">'
      + (n > 1 ? '<button type="button" data-a="up" aria-label="قدّمها"'+(i===0 ? " disabled" : "")+'>‹</button><button type="button" data-a="down" aria-label="أخّرها"'+(i===n-1 ? " disabled" : "")+'>›</button>' : '')
      + (m.type==="video" ? '<button type="button" data-a="speed" aria-label="السرعة">'+(+m.rate && +m.rate!==1 ? "×"+toAr(m.rate) : "السرعة")+'</button><button type="button" data-a="trim" aria-label="قصّه">قصّ</button>' : '')
      + '<button type="button" data-a="del" class="dang" aria-label="احذفها">✕</button></div></div>').join("");
    box.innerHTML = '<div class="bglHead"><b>'+(n ? "خلفياتك ("+toAr(n)+")" : "خلفيات متعددة")+'</b><small>'+(n > 1 ? "اضغط ‹ › لتقديم واحدة على الأخرى" : "أضف عدة صور أو مقاطع، فتتعاقب في الفيديو")+'</small></div>'
      + modeSeg + (n ? '<div class="bglRow">'+tiles+'</div>' : '')
      + '<button type="button" class="btn bglAdd">＋ أضف صوراً أو مقاطع (أكثر من واحدة)</button>';
    box.querySelector(".bglAdd").onclick = ()=>{ hap("tap"); document.getElementById("bglFiles").click(); };
    box.querySelectorAll(".bglMode button").forEach(b=>b.onclick = ()=>{ S.bgMode = b.dataset.v; saveSettings(); hap("select"); paint(); refreshStill(); paintAyBtn(); });
    box.querySelectorAll(".bglTile").forEach(tl=>{ const i = +tl.dataset.i; tl.querySelectorAll("[data-a]").forEach(b=>b.onclick = e=>{ e.stopPropagation(); const a = b.dataset.a;
      if (a==="show") show(i); else if (a==="up") move(i, -1); else if (a==="down") move(i, 1); else if (a==="speed") speed(i); else if (a==="trim") trim(i); else if (a==="del") remove(i); }); });
    paintAyBtn(); paintTrimPick(); track();
  }
  /* ---------- شريط الخلفيات تحت المعاينة مثل كاب كت ----------
     صورها بالترتيب و«＋» في آخرها؛ تضغط واحدة فتتحدد وتظهر في المعاينة، وتحتها أدواتها:
     التقريب، يمين ويسار، أعلى وأسفل، التعتيم، وتقديم وتأخير، وللفيديو السرعة والقصّ، والحذف. */
  function track(){
    if (typeof EDP==="undefined" || !EDP.home) return;
    let tk = document.getElementById("bgTrack");
    if (!tk){ tk = document.createElement("div"); tk.id = "bgTrack"; tk.className = "bgTrack glass"; const ay = document.getElementById("bglAyBtn"); if (ay) EDP.home.insertBefore(tk, ay); else EDP.home.appendChild(tk); }
    const A = list(), n = A.length, md = mode(), pr = project, sm = LOOK.sel, si = sm ? A.indexOf(sm) : -1;
    if (sm && si < 0) LOOK.unselect(true);
    const tiles = A.map((m, i)=>'<button type="button" class="bgtTile'+(m===sm ? " sel" : "")+(m===bgMedia && n > 1 && !sm ? " cur" : "")+'" data-i="'+i+'" aria-label="الخلفية '+toAr(i+1)+'">'
      + (m.th ? '<img alt="" src="'+m.th+'">' : '<span>'+(m.type==="video" ? "فيديو" : "صورة")+'</span>')
      + '<b>'+toAr(i+1)+'</b>' + (m.type==="video" ? '<i>'+svgL("play")+(+m.rate && +m.rate!==1 ? "×"+toAr(m.rate) : "")+'</i>' : '')
      + (n > 1 ? '<small>'+AY(pr, i, n, md)+'</small>' : '') + '</button>').join("");
    const sl = (k, lab, min, max, v, unit)=>'<label class="bgtSl"><span>'+lab+'</span><input type="range" data-k="'+k+'" min="'+min+'" max="'+max+'" value="'+v+'"><em>'+toAr(Math.round(v))+(unit||"")+'</em></label>';
    const ed = sm ? '<div class="bgtEdit">'
      + '<div class="bgtEH"><b>الخلفية '+toAr(si+1)+(sm.type==="video" ? " — فيديو" : " — صورة")+'</b><button type="button" class="bgtDone">تم</button></div>'
      + sl("bgScale", "التقريب", 50, 400, S.bgScale, "٪") + sl("bgX", "يمين ويسار", -100, 100, S.bgX) + sl("bgY", "أعلى وأسفل", -100, 100, S.bgY) + sl("bgDim", "التعتيم", 0, 85, S.bgDim, "٪")
      + '<div class="bgtActs">'
      + (n > 1 ? '<button type="button" data-a="up"'+(si===0 ? " disabled" : "")+'>‹ قدّمها</button><button type="button" data-a="down"'+(si===n-1 ? " disabled" : "")+'>أخّرها ›</button>' : '')
      + (sm.type==="video" ? '<button type="button" data-a="speed">السرعة '+(+sm.rate && +sm.rate!==1 ? "×"+toAr(sm.rate) : "عادية")+'</button><button type="button" data-a="trim">قصّ</button>' : '')
      + '<button type="button" data-a="reset">توسيط</button><button type="button" data-a="del" class="dang">حذف</button></div></div>' : "";
    tk.innerHTML = '<div class="bgtHead"><b>الخلفيات</b><small>'+(n ? "اضغط خلفية لتعدّلها وحدها" : "أضف صوراً أو مقاطع تتعاقب خلف الآيات")+'</small></div>'
      + '<div class="bgtRow">'+tiles+'<button type="button" class="bgtAdd" aria-label="أضف خلفيات"><span>＋</span><small>أضف</small></button></div>' + ed;
    tk.querySelector(".bgtAdd").onclick = ()=>{ hap("tap"); document.getElementById("bglFiles").click(); };
    tk.querySelectorAll(".bgtTile").forEach(b=>b.onclick = ()=>{ const m = list()[+b.dataset.i]; hap("select");
      if (LOOK.sel===m){ LOOK.unselect(); } else { LOOK.select(m); setCur(m); if (m.type==="video" && !playing){ try{ m.el.currentTime = (+m.t0||0) + 0.05; }catch(e){} } }
      paint(); refreshStill(); });
    if (sm){
      tk.querySelectorAll(".bgtSl input").forEach(inp=>inp.oninput = ()=>{ S[inp.dataset.k] = +inp.value; inp.nextElementSibling.textContent = toAr(Math.round(+inp.value))+(/Scale|Dim/.test(inp.dataset.k) ? "٪" : ""); try{ syncBgInputs(); }catch(e){} refreshStill(); });
      tk.querySelector(".bgtDone").onclick = ()=>{ LOOK.unselect(); hap("select"); paint(); };
      tk.querySelectorAll(".bgtActs [data-a]").forEach(b=>b.onclick = ()=>{ const a = b.dataset.a, i = list().indexOf(LOOK.sel);
        if (a==="up") move(i, -1); else if (a==="down") move(i, 1); else if (a==="speed") speed(i); else if (a==="trim") trim(i);
        else if (a==="reset"){ S.bgX = 0; S.bgY = 0; S.bgScale = 100; S.bgRot = 0; try{ syncBgInputs(); }catch(e){} paint(); refreshStill(); }
        else if (a==="del") remove(i); });
    }
    const row = tk.querySelector(".bgtRow"), on = row && row.querySelector(".sel"); if (on) try{ on.scrollIntoView({inline:"center", block:"nearest"}); }catch(e){}
  }
  // زر فوق شريط الأدوات: «لكل آية خلفية»
  function paintAyBtn(){
    if (typeof EDP==="undefined" || !EDP.home) return;
    let b = document.getElementById("bglAyBtn");
    if (!b){ b = document.createElement("button"); b.type = "button"; b.id = "bglAyBtn"; b.className = "bglAyBtn glass"; EDP.home.appendChild(b);
      b.onclick = ()=>{ hap("tap"); S.bgMode = "ayah"; saveSettings(); try{ EDP.open("bg"); }catch(e){}
        setTimeout(()=>{ paint(); const x = document.getElementById("bglBox"); if (x) x.scrollIntoView({block:"start", behavior:"smooth"}); if (list().length < 2){ tipToast("اختر صورة أو مقطعاً لكل آية، بالترتيب"); document.getElementById("bglFiles").click(); } }, 250); }; }
    const on = list().length > 1 && mode()==="ayah";
    b.innerHTML = svgL("bgs")+'<span>'+(on ? "لكل آية خلفية ✓ — "+toAr(list().length)+" خلفيات" : "اجعل لكل آية خلفية")+'</span>';
    b.classList.toggle("on", on);
  }
  // في «القص»: إن كان في الخلفيات أكثر من فيديو، تختار أيّها تقصّ
  function paintTrimPick(){
    const card = document.getElementById("trimCard"); if (!card) return;
    let row = document.getElementById("bglTrimPick");
    const V = list().filter(m=>m.type==="video");
    if (V.length < 2){ if (row) row.remove(); return; }
    if (!row){ row = document.createElement("div"); row.id = "bglTrimPick"; row.className = "bglTrimPick"; card.querySelector("h3").after(row); }
    const A = list();
    row.innerHTML = '<small>أي فيديو تقصّ؟</small>' + V.map(m=>'<button type="button" data-i="'+A.indexOf(m)+'"'+(m===bgMedia ? ' class="on"' : '')+'>'+(m.th ? '<img alt="" src="'+m.th+'">' : '')+'<b>'+toAr(A.indexOf(m)+1)+'</b></button>').join("");
    row.querySelectorAll("button").forEach(b=>b.onclick = ()=>{ const m = A[+b.dataset.i]; focus = m; setCur(m); hap("select"); try{ TRIM.paint(); }catch(e){} paintTrimPick(); refreshStill(); });
  }

  qcTry("bglUi", ()=>{
    ICL.bgs = '<rect x="3" y="6" width="13" height="12" rx="2.2"/><path d="M7.5 3.5h11a2.5 2.5 0 0 1 2.5 2.5v9"/><path d="M5 15.5l3.2-3.2 2.8 2.8 1.6-1.6 1.4 1.4"/>';
    paint();
    // كل مرة تُفتح «الخلفية» أو «القص» أو يتغيّر شيء
    const sh = typeof EDP!=="undefined" && EDP.sheet;
    if (sh) new MutationObserver(()=>{
      const open = sh.classList.contains("open");
      if (open){ paint(); if (EDP.cur==="cut"){ const V = list().filter(m=>m.type==="video"); if (V.length && !(focus && V.includes(focus))){ focus = (bgMedia && bgMedia.type==="video") ? bgMedia : V[0]; setCur(focus); try{ TRIM.paint(); }catch(e){} } } }
      else if (focus){ focus = null; refreshStill(); }
    }).observe(sh, {attributes:true, attributeFilter:["class"]});
    // الملفات القديمة (صورة واحدة أو فيديو واحد أو خلفية جاهزة) تبقى كما هي، وتظهر في القائمة
    ["bgVideoFile", "bgImageFile"].forEach(id=>{ const e = document.getElementById(id); if (e) e.addEventListener("change", ()=>setTimeout(paint, 600)); });
    const rd = document.getElementById("bgReady"); if (rd) rd.addEventListener("click", ()=>setTimeout(paint, 700));
    // أثناء التشغيل: الخلفية الحالية مميّزة في القائمة
    setInterval(()=>{ if (list().length > 1 && document.querySelector(".edSheet.open #bglBox")){ document.querySelectorAll("#bglBox .bglTile").forEach(t=>t.classList.toggle("cur", list()[+t.dataset.i]===bgMedia)); } }, 400);
    setInterval(()=>{ if (LOOK.sel || list().length < 2) return; document.querySelectorAll("#bgTrack .bgtTile").forEach(t=>t.classList.toggle("cur", list()[+t.dataset.i]===bgMedia)); }, 400);
    const _de = doExport; doExport = function(){ if (LOOK.sel){ LOOK.unselect(true); paint(); } return _de.apply(this, arguments); };
    // سحب الخلفية على المعاينة أو تقريبها بإصبعين: يتحدث شريط التقريب
    document.getElementById("preview").addEventListener("pointerup", ()=>{ if (LOOK.sel) setTimeout(track, 50); });
    // ملخّص «الخلفية» تحت المعاينة: عدد الخلفيات
    const sumFix = ()=>{ const b = document.querySelector('#edSumP [data-t="bg"]'), n = list().length; if (!b || n < 2) return; const t = [...b.childNodes].find(x=>x.nodeType===3); const want = toAr(n)+" خلفيات ✓"; if (t && t.textContent!==want) t.textContent = want; };
    const es = document.getElementById("edSumP"); if (es) new MutationObserver(sumFix).observe(es, {childList:true, subtree:true, characterData:true});
    setInterval(sumFix, 1500);
    // تتغيّر تسمية «الآية» إذا تغيّرت الآيات
    window.addEventListener("qcproject", ()=>paint());
  });

  return {list, mode, pick, addFiles, paint, hasVideo, get focus(){ return focus; }};
})();
