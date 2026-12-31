/* ================== [5.22] شكل الآيفون الجديد: إعدادات مرتبة مثل «صدى»، أزرار بلورية، صوت واحد، ومشغّل السورة ================== */
(function(){
const $ = (s, r)=> (r || document).querySelector(s);
const E = s => String(s == null ? "" : s).replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const IOS = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent);
const tapH = k=>{ try{ hap(k || "tap"); }catch(e){} };

/* ---------- ١) أقسام خاصة في الإعدادات ---------- */
const APPS = [
  {n:"تبيان القرآن", img:"apps/tibyan.png", ios:"https://apps.apple.com/app/id6840276566", and:"https://play.google.com/store/apps/details?id=com.abualathari.smart_mushaf"},
  {n:"المكتبة السلفية", img:"apps/library.png", ios:"https://apps.apple.com/app/id6840545771", and:null}
];
const MORE = {ios:"https://apps.apple.com/developer/id6840247270", and:"https://play.google.com/store/apps/developer?id=Abu+Abdulrahman+Al-Athari"};
function go(u){ tapH(); try{ const w = window.open(u, "_blank"); if (!w) location.href = u; }catch(e){ location.href = u; } }

let clipRows = null;
function special(g, sec, grp, repaint){
  if (g.seg){
    const L = [["auto","حسب الجهاز"],["light","فاتح"],["paper","ورقي"],["dark","ليلي"]];
    const cur = THEME.mode();
    grp.classList.add("set3Seg");
    grp.innerHTML = '<div class="seg3">'+L.map(x=>'<button type="button" data-m="'+x[0]+'"'+(x[0]===cur ? ' class="on"' : '')+'>'+E(x[1])+'</button>').join("")+'</div>';
    grp.onclick = e=>{ const b = e.target.closest("button[data-m]"); if (!b) return;
      try{ localStorage.setItem("qc_theme", b.dataset.m); }catch(e){} THEME.apply(); tapH("select");
      grp.querySelectorAll("button").forEach(x=>x.classList.toggle("on", x===b)); };
    return;
  }
  if (g.clip){
    if (!clipRows){ const c = document.getElementById("setClip"); if (c){ clipRows = [...c.children]; const t = c.previousElementSibling; if (t && t.classList.contains("setTitle")) t.remove(); c.remove(); } }
    (clipRows || []).forEach(r=>{
      r.classList.add("set3Sw");
      const b = r.querySelector(".tx b"), sm = r.querySelector(".tx small");
      if (r.querySelector("#wmOn2")){ if (b) b.textContent = "علامة التطبيق في زاوية المقطع"; if (sm) sm.remove(); if (!r.querySelector(".ico2")) r.insertAdjacentHTML("afterbegin", tile2("star", "gold")); }
      if (r.querySelector("#skipSel")){ if (b) b.textContent = "مدة التقديم والرجوع"; if (sm) sm.remove(); if (!r.querySelector(".ico2")) r.insertAdjacentHTML("afterbegin", tile2("tune", "blue")); }
      grp.appendChild(r);
    });
    const v = document.createElement("label"); v.className = "setRow sw switch set3Sw";
    v.innerHTML = tile2("hands", "teal")+'<span class="tx"><b>الاهتزاز الخفيف</b></span><input type="checkbox"'+(hapOn() ? " checked" : "")+'>';
    v.querySelector("input").onchange = e=>{ try{ localStorage.setItem("qc_hap", e.target.checked ? "1" : "0"); }catch(x){} tapH("success"); };
    grp.appendChild(v);
    // الشاشة لا تنطفئ أثناء المشاهدة والاستماع، وبعد التوقف تُترك المدة التي يختارها الشخص
    if (window.AWAKE){ const w = document.createElement("div"); w.className = "setRow sw switch set3Sw";
      w.innerHTML = tile2("moon", "navy")+'<span class="tx"><b>إطفاء الشاشة بعد التوقف</b></span><select style="width:auto;min-width:112px">'+AWAKE.OPTS.map(m=>'<option value="'+m+'">'+AWAKE.lab(m)+'</option>').join("")+'</select>';
      const sl = w.querySelector("select"); sl.value = String(AWAKE.min()); sl.onchange = ()=>{ AWAKE.setMin(+sl.value); tapH("select"); };
      grp.appendChild(w); }
    if (window.NOTES && NOTES.native()){ const n = document.createElement("label"); n.className = "setRow sw switch set3Sw";
      n.innerHTML = tile2("bell", "orange")+'<span class="tx"><b>تذكيرات على الجوال</b></span><input type="checkbox"'+(NOTES.on() ? " checked" : "")+'>';
      n.querySelector("input").onchange = e=>{ NOTES.set(e.target.checked); if (e.target.checked) NOTES.ask(); tapH("select"); };
      grp.appendChild(n);
      { const p = document.createElement("button"); p.type = "button"; p.id = "pushRow"; p.hidden = !(window.PUSH && PUSH.supported()); p.className = "setRow set2Row"; p.innerHTML = tile2("bell", "red")+'<span class="tx"><b>ماذا يصلك؟</b><small>المتابعون، والإعجابات، وجديد من تتابعهم</small></span><span class="chev">‹</span>'; p.onclick = ()=>{ tapH("select"); PUSH.panel(); }; grp.appendChild(p); } }
    return;
  }
  if (g.ajr){
    const b = document.createElement("button"); b.type = "button"; b.className = "setRow set2Row";
    b.innerHTML = tile2("share", "gold")+'<span class="tx"><b>الأجر بالنشر</b><small>ادعُ غيرك إلى التطبيق</small></span><span class="chev">‹</span>';
    b.onclick = ()=>{ tapH(); SHARE17.open(); }; grp.appendChild(b); return;
  }
  if (g.apps){
    grp.classList.add("set3Apps");
    let h = "";
    for (const a of APPS){ const u = IOS ? a.ios : a.and; if (!u) continue;
      h += '<button type="button" class="app3" data-u="'+E(u)+'"><img src="'+a.img+'" alt="" loading="lazy"><span>'+E(a.n)+'</span></button>'; }
    h += '<button type="button" class="app3 more" data-u="'+E(IOS ? MORE.ios : MORE.and)+'"><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 7.5h12M6 12h12M6 16.5h12"/></svg></i><span>المزيد</span></button>';
    grp.innerHTML = h;
    grp.onclick = e=>{ const b = e.target.closest(".app3"); if (b) go(b.dataset.u); };
    // رقم الإصدار تحت كل شيء، مثل «صدى»
    let ver = document.getElementById("set3Ver");
    if (!ver){ ver = document.createElement("div"); ver.id = "set3Ver"; const f = document.querySelector("#p-settings footer"); f ? f.before(ver) : sec.after(ver); }
    const sv = ()=>{ ver.textContent = (window.TX ? TX("الإصدار") : "الإصدار")+" "+((typeof QC2!=="undefined" && QC2.VERSION) || ""); };
    sv(); setTimeout(sv, 800);
  }
}
window.SET3 = {special};
try{ if (QC2.paintSettings) QC2.paintSettings(); }catch(e){}

/* ---------- ٢) صوت واحد فقط في كل وقت ---------- */
document.addEventListener("play", e=>{
  const el = e.target; if (!(el instanceof HTMLMediaElement)) return;
  const mine = window.RLISTEN && RLISTEN.el && RLISTEN.el()===el;
  if (mine){ document.querySelectorAll("video, audio").forEach(m=>{ if (m!==el && !m.paused && !m.muted) try{ m.pause(); }catch(x){} });
    try{ if (typeof LISTEN!=="undefined" && LISTEN.on) LISTEN.stop(false); }catch(x){} }
  else if (!el.muted && window.RLISTEN && RLISTEN.el && RLISTEN.el() && !RLISTEN.el().paused){ try{ RLISTEN.el().pause(); }catch(x){} }
}, true);

/* ---------- ٣) مشغّل السورة: يفتح بالضغط على الشريط، بحجم معتدل ---------- */
const fmt = t => !isFinite(t) ? "--:--" : Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0");
let sh = null, tick = null;
function openPlayer(){
  const st = RLISTEN.cur; if (!st) return; tapH();
  if (sh) sh.remove();
  sh = document.createElement("div"); sh.className = "rl3Back";
  sh.innerHTML = '<div class="rl3 glass3" role="dialog"><i class="rl3Grab"></i>'
    + '<button type="button" class="rl3X gl3Btn" aria-label="إغلاق">'+'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>'+'</button>'
    + '<div class="rl3Art"><img src="icon-512.png" alt=""></div>'
    + '<b class="rl3T"></b><small class="rl3R"></small>'
    + '<input type="range" class="rl3Bar" min="0" max="1000" value="0"><div class="rl3Tm"><span class="a"></span><span class="b"></span></div>'
    + '<div class="rl3Ctl"><button type="button" class="gl3Btn rl3Pv" aria-label="السورة السابقة">'+svgL("prev")+'</button><button type="button" class="rl3PP" aria-label="تشغيل أو إيقاف"></button><button type="button" class="gl3Btn rl3Nx" aria-label="السورة التالية">'+svgL("next")+'</button></div>'
    + '<label class="rl3Auto"><span>انتقل إلى السورة التالية تلقائياً</span><input type="checkbox"'+(RLISTEN.auto() ? " checked" : "")+'></label>'
    + '<button type="button" class="rl3Des">'+svgL("tpl")+'<span>صمّم بصوت هذا القارئ</span></button></div>';
  document.body.appendChild(sh);
  const close = ()=>{ if (!sh) return; const s = sh; sh = null; s.classList.remove("show"); clearInterval(tick); setTimeout(()=>s.remove(), 260); };
  requestAnimationFrame(()=>sh && sh.classList.add("show"));
  sh.onclick = e=>{ if (e.target===sh) close(); };
  sh.querySelector(".rl3X").onclick = close;
  sh.querySelector(".rl3PP").onclick = ()=>{ const a = RLISTEN.el(); if (!a) return; tapH(); a.paused ? a.play().catch(()=>{}) : a.pause(); };
  sh.querySelector(".rl3Nx").onclick = ()=>{ tapH(); RLISTEN.next(); };
  sh.querySelector(".rl3Pv").onclick = ()=>{ const s = RLISTEN.cur; if (!s) return; tapH(); const a = RLISTEN.el();
    if (a && a.currentTime > 4 && s.q.length===1){ a.currentTime = 0; return; } if (s.s > 1) RLISTEN.play(s.o, s.s - 1); };
  sh.querySelector(".rl3Auto input").onchange = e=>{ RLISTEN.setAuto(e.target.checked); tapH(); };
  const bar = sh.querySelector(".rl3Bar"); let drag = false;
  bar.oninput = ()=>{ drag = true; };
  bar.onchange = ()=>{ const a = RLISTEN.el(), s = RLISTEN.cur; drag = false; if (!a || !s) return;
    if (s.q.length===1){ if (a.duration) a.currentTime = a.duration * bar.value / 1000; }
    else RLISTEN.seekAyah(Math.min(s.q.length - 1, Math.floor(s.q.length * bar.value / 1000))); };
  sh.querySelector(".rl3Des").onclick = ()=>{ const s = RLISTEN.cur; if (!s) return; close(); try{ REC.open(s.o.short || s.o.name); setTimeout(()=>{ const d = document.querySelector(".q2Page.show .rlDesign"); d && d.click(); }, 400); }catch(e){} };
  const paint = ()=>{
    if (!sh) return; const s = RLISTEN.cur, a = RLISTEN.el(); if (!s){ close(); return; }
    sh.querySelector(".rl3T").textContent = "سورة "+SURAH_NAMES[s.s-1];
    sh.querySelector(".rl3R").textContent = s.o.short || "";
    sh.querySelector(".rl3PP").innerHTML = a && !a.paused ? svgL("pause") : svgL("play");
    const one = s.q.length===1, tA = sh.querySelector(".rl3Tm .a"), tB = sh.querySelector(".rl3Tm .b");
    if (one){ tA.textContent = fmt(a ? a.currentTime : 0); tB.textContent = fmt(a ? a.duration : NaN); if (!drag && a && a.duration) bar.value = 1000 * a.currentTime / a.duration; }
    else { tA.textContent = "الآية "+toAr(s.i + 1); tB.textContent = "من "+toAr(s.q.length); if (!drag) bar.value = 1000 * (s.i + (a && a.duration ? a.currentTime / a.duration : 0)) / s.q.length; }
  };
  paint(); tick = setInterval(paint, 400);
}
window.RL3 = {open:openPlayer};
// الشريط الصغير: الضغط على الاسم يفتح المشغّل
document.addEventListener("click", e=>{ const t = e.target.closest(".rlBar .rlT"); if (t) openPlayer(); });

/* ---------- ٤) التنسيق ---------- */
const css = `
/* البلّور: مثل iOS 26 */
.glass3,nav.tabs,.rlBar,.q2Back,.gl3Btn,.themeBtn,.rIco,.dlX,.tfX,.actSheet,.rlX{
  -webkit-backdrop-filter:blur(24px) saturate(185%);backdrop-filter:blur(24px) saturate(185%)}
nav.tabs,.rlBar,.glass3{background:color-mix(in srgb,var(--panel) 62%,transparent) !important;
  border:1px solid rgba(255,255,255,.22) !important;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.35),inset 0 -1px 0 rgba(255,255,255,.06),0 12px 34px -14px rgba(0,0,0,.55) !important}
html.light nav.tabs,html.light .rlBar,html.light .glass3{background:rgba(255,255,255,.58) !important;border-color:rgba(255,255,255,.75) !important;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 12px 34px -16px rgba(60,45,20,.35) !important}
.q2Back,.gl3Btn,.themeBtn,.rIco,.dlX,.tfX,.rlBar .rlX,.rlBar .rlNx{background:color-mix(in srgb,var(--text) 7%,transparent) !important;
  border:1px solid rgba(255,255,255,.16) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 6px 16px -10px rgba(0,0,0,.5) !important}
html.light .q2Back,html.light .gl3Btn,html.light .themeBtn,html.light .rIco,html.light .dlX,html.light .tfX,html.light .rlBar .rlX,html.light .rlBar .rlNx{
  background:rgba(255,255,255,.62) !important;border-color:rgba(255,255,255,.9) !important;box-shadow:inset 0 1px 0 #fff,0 6px 16px -10px rgba(60,45,20,.4) !important}
.q2PTop{-webkit-backdrop-filter:blur(20px) saturate(180%);backdrop-filter:blur(20px) saturate(180%);background:color-mix(in srgb,var(--bg) 70%,transparent) !important}

/* الإعدادات مثل «المزيد» في «صدى» */
#p-settings .meRow{border-radius:24px !important;padding:16px !important;margin-bottom:6px}
#p-settings .meRow .meAv{width:58px !important;height:58px !important;font-size:24px !important}
#p-settings .meRow .meName{font-size:19px !important}
#set2 .setTitle{margin:26px 16px 9px;font-size:17px;font-weight:900;color:#a8803f}
html:not(.light) #set2 .setTitle{color:#d2ad66}
#set2 .set2Grp{border-radius:22px}
#set2 .set2Row,#set2 .set3Sw{min-height:58px;padding:10px 16px;gap:14px}
#set2 .set2Row .tx b,#set2 .set3Sw .tx b{font-size:16.5px;font-weight:600}
#set2 .set2Row .tx small{font-size:13px}
#set2 .ico2{width:36px;height:36px;border-radius:10px}
#set2 .val{font-size:15px;color:var(--muted);margin-inline-start:auto;white-space:nowrap}
#set2 .chev{font-size:24px !important;opacity:.38 !important}
#set2 .set3Sw{display:flex;align-items:center}
#set2 .set3Sw .tx{flex:1;min-width:0}
#set2 .set3Sw select{min-width:92px;border-radius:12px}
.set3Seg{padding:8px !important}
.seg3{display:flex;gap:4px;padding:4px;border-radius:999px;background:color-mix(in srgb,var(--text) 7%,transparent)}
.seg3 button{flex:1;white-space:nowrap;border:0;background:none;color:var(--muted);font:inherit;font-size:14px;font-weight:700;padding:11px 2px;border-radius:999px;cursor:pointer;transition:background .2s,color .2s}
.seg3 button.on{background:var(--panel);color:#a8803f;box-shadow:0 2px 10px -3px rgba(0,0,0,.25),inset 0 1px 0 rgba(255,255,255,.6)}
html:not(.light) .seg3 button.on{color:#d2ad66;background:color-mix(in srgb,var(--text) 14%,var(--panel))}
.set3Apps{display:flex !important;gap:14px;padding:16px 14px !important;overflow-x:auto}
.app3{flex:none;width:76px;border:0;background:none;color:var(--text);font:inherit;display:flex;flex-direction:column;align-items:center;gap:7px;cursor:pointer}
.app3 img,.app3 i{width:62px;height:62px;border-radius:15px;display:grid;place-items:center;box-shadow:0 6px 16px -8px rgba(0,0,0,.45),inset 0 0 0 1px rgba(0,0,0,.06)}
.app3 i{background:linear-gradient(145deg,#d8bd82,#b08d4f);color:#fff}
.app3 i svg{width:28px;height:28px}
.app3 span{font-size:12.5px;font-weight:600;line-height:1.3;text-align:center}
.app3:active img,.app3:active i{transform:scale(.94)}
#set3Ver{text-align:center;margin:26px 0 4px;font-size:14px;color:var(--muted);font-weight:600}
#p-settings > .hint:last-of-type{display:none}
#p-settings footer{font-size:11.5px;opacity:.75}

/* الشريط الصغير */
.rlBar .rlT{cursor:pointer}
/* المشغّل */
.rl3Back{position:fixed;inset:0;z-index:420;background:rgba(0,0,0,0);display:flex;align-items:flex-end;justify-content:center;transition:background .25s}
.rl3Back.show{background:rgba(0,0,0,.35)}
.rl3{width:min(430px,calc(100% - 20px));margin-bottom:calc(10px + env(safe-area-inset-bottom));border-radius:30px;padding:12px 20px 20px;position:relative;
  display:flex;flex-direction:column;align-items:center;color:var(--text);transform:translateY(110%);transition:transform .3s cubic-bezier(.2,.9,.25,1)}
.rl3Back.show .rl3{transform:none}
.rl3Grab{width:38px;height:5px;border-radius:9px;background:color-mix(in srgb,var(--text) 22%,transparent);margin-bottom:8px}
.rl3X{position:absolute;top:12px;inset-inline-start:14px;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;color:var(--text);cursor:pointer}
.rl3X svg{width:18px;height:18px}
.rl3Art img{width:92px;height:92px;border-radius:22px;margin:6px 0 12px;box-shadow:0 10px 26px -12px rgba(0,0,0,.6)}
.rl3T{font-size:19px;font-weight:800}
.rl3R{font-size:14px;color:var(--muted);margin-top:3px}
.rl3Bar{width:100%;margin:16px 0 4px;accent-color:#c9a55c}
.rl3Tm{width:100%;display:flex;justify-content:space-between;font-size:12px;color:var(--muted)}
.rl3Ctl{display:flex;align-items:center;gap:22px;margin:12px 0 14px}
.rl3Ctl .gl3Btn{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;color:var(--text);cursor:pointer}
.rl3Ctl svg{width:20px;height:20px}
.rl3PP{width:60px;height:60px;border-radius:50%;border:0;display:grid;place-items:center;background:#c9a55c;color:#1d1408;cursor:pointer;box-shadow:0 10px 22px -10px rgba(201,165,92,.9)}
.rl3PP svg{width:24px;height:24px}
.rl3Auto{width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 14px;border-radius:16px;background:color-mix(in srgb,var(--text) 6%,transparent);font-size:14.5px;font-weight:600}
.rl3Des{margin-top:10px;width:100%;display:flex;align-items:center;justify-content:center;gap:8px;border:0;border-radius:16px;padding:12px;font:inherit;font-size:14.5px;font-weight:700;color:var(--text);background:color-mix(in srgb,var(--text) 6%,transparent);cursor:pointer}
.rl3Des svg{width:18px;height:18px}
`;
const st = document.createElement("style"); st.id = "qc10css"; st.textContent = css; document.head.appendChild(st);
})();
