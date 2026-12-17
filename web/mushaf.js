/* المصحف لاختيار الآيات: صفحات مصحف المدينة (604 صفحة، 15 سطراً) كما في «تبيان القرآن»،
   بخط المصحف الخفيف الموجود في التطبيق (لا خطوط الصفحات الثقيلة)، وترتيب الأسطر من quran/pages.json (28 ك.ب).
   عمودي في الأصل (تمرير للأسفل)، وأفقي من الإعدادات (تقليب كالورق). رقم الصفحة تحتها، وشريط للتنقل في الأسفل. */
(function(){
"use strict";
const JUZ = [1,22,42,62,82,102,121,142,162,182,201,222,242,262,282,302,322,342,362,382,402,422,442,462,482,502,522,542,562,582];
const LS = { get(){ try{ return Object.assign({dir:"v", frame:false}, JSON.parse(localStorage.getItem("qc_mq")||"{}")); }catch(e){ return {dir:"v", frame:false}; } }, set(o){ try{ localStorage.setItem("qc_mq", JSON.stringify(o)); }catch(e){} } };
let CFG = LS.get(), PAGES = null, built = false, root, scroller, cur = 1, sel = {surah:0, a:0, b:0}, stage = 0, io = null, dims = {W:0, H:0, lineH:0}, dragging = false, backPage = 0;
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html!=null) e.innerHTML = html; return e; };
const AR = n => (typeof toAr==="function" ? toAr(n) : String(n));
const juzOf = p => { let j = 1; for (let i=0;i<30;i++) if (p >= JUZ[i]) j = i+1; return j; };
function toks(t){ const out = []; let pend = ""; for (const w of String(t).trim().split(/\s+/)){ if (w==="\u06de"){ pend = w+" "; continue; } if (w==="\u06e9" && out.length){ out[out.length-1] += " "+w; continue; } out.push(pend+w); pend = ""; } return out; }
const SUR = new Map();
async function surah(n){
  if (SUR.has(n)) return SUR.get(n);
  let q = (typeof textCache!=="undefined") ? textCache.get("q|"+n) : null;
  if (!q){ q = await fetchWithRetry("quran/"+n+".json","json"); if (typeof textCache!=="undefined") textCache.set("q|"+n, q); }
  const t = q.map(toks); SUR.set(n, t); return t;
}
async function loadPages(){ if (!PAGES) PAGES = await fetchWithRetry("quran/pages.json","json"); return PAGES; }
function pageOf(s, a){ let lo = 0, hi = PAGES.length-1, ans = 0; while (lo<=hi){ const m = (lo+hi)>>1, p = PAGES[m]; if (p[0]<s || (p[0]===s && (p[1]<a || (p[1]===a && p[2]===0)))){ ans = m; lo = m+1; } else hi = m-1; } return ans+1; }
function firstSurahOf(p){ const g = PAGES[p-1]; return (g[3]===-1 && g[2]===0) ? g[0] : g[0]; }

const CSS = `
#mq{position:fixed;inset:0;z-index:8600;background:var(--bg);color:var(--text);display:none;flex-direction:column;opacity:0;transform:translateY(26px);transition:opacity .28s ease,transform .36s cubic-bezier(.2,.9,.25,1)}
#mq.show{display:flex}#mq.in{opacity:1;transform:none}
#mq .mqTop{flex:none;display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top,0px) + 8px) 12px 8px;background:color-mix(in srgb,var(--bg) 78%,transparent);-webkit-backdrop-filter:blur(18px) saturate(1.5);backdrop-filter:blur(18px) saturate(1.5);border-bottom:1px solid color-mix(in srgb,var(--text) 8%,transparent);position:relative;z-index:3}
#mq .mqB{flex:none;width:42px;height:42px;border-radius:50%;border:none;background:color-mix(in srgb,var(--text) 8%,transparent);color:var(--text);display:grid;place-items:center;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .18s ease}
#mq .mqB:active{transform:scale(.9)}#mq .mqB svg{width:21px;height:21px}
#mq .mqTitle{flex:1;min-width:0;border:none;background:none;color:var(--text);font:inherit;text-align:center;cursor:pointer;padding:2px 4px;line-height:1.25}
#mq .mqTitle b{display:inline-flex;align-items:center;gap:5px;font-size:17px;font-weight:900}
#mq .mqTitle b svg{width:13px;height:13px;opacity:.55}
#mq .mqTitle small{display:block;font-size:12px;font-weight:700;color:var(--muted)}
#mq .mqBody{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;position:relative}
#mq.h .mqBody{overflow-y:hidden;overflow-x:auto;display:flex;scroll-snap-type:x mandatory;scrollbar-width:none;direction:rtl}
#mq.h .mqBody::-webkit-scrollbar{display:none}
#mq .mqP{box-sizing:border-box;padding:6px 14px 0;display:flex;flex-direction:column;direction:rtl}
#mq.h .mqP{flex:none;width:100%;height:100%;scroll-snap-align:center;scroll-snap-stop:always;justify-content:center}
#mq.v .mqP + .mqP{border-top:1px solid color-mix(in srgb,var(--text) 9%,transparent)}
#mq .mqHd{flex:none;height:24px;display:flex;justify-content:space-between;align-items:center;font-size:12.5px;font-weight:800;color:var(--accent);padding:0 4px}
#mq .mqFt{flex:none;height:34px;display:grid;place-items:center}
#mq .mqFt span{font-size:12.5px;font-weight:700;padding:1px 14px;border-radius:999px;border:1px solid color-mix(in srgb,var(--accent) 45%,transparent);color:var(--text)}
#mq .mqTx{flex:none;display:flex;flex-direction:column;justify-content:center;border-radius:12px}
#mq.fr .mqTx{box-shadow:0 0 0 1.2px color-mix(in srgb,var(--accent) 45%,transparent);padding:0 6px;margin:0 -6px}
#mq .mqL{white-space:nowrap;text-align:justify;text-align-last:justify;font-family:"KFGQPC Hafs","Amiri",serif;direction:rtl;overflow:visible}
#mq .mqL.c{text-align:center;text-align-last:center}
#mq .mqP.meas .mqL{width:max-content;text-align:start;text-align-last:start;position:absolute;visibility:hidden}
#mq .mqL i{font-style:normal;cursor:pointer;-webkit-tap-highlight-color:transparent;padding:.18em 0;border-radius:0}
#mq .mqL i.e{color:var(--accent)}
#mq .mqL i.s{background:color-mix(in srgb,var(--accent) 24%,transparent)}
#mq .mqL i.s.f{border-start-start-radius:.45em;border-end-start-radius:.45em}
#mq .mqL i.s.l{border-start-end-radius:.45em;border-end-end-radius:.45em}
#mq .mqSu{display:grid;place-items:center}
#mq .mqSu span{display:grid;place-items:center;width:100%;height:78%;border-radius:10px;font-weight:900;font-family:"Amiri",serif;color:var(--text);
  background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--accent) 16%,transparent) 18%,color-mix(in srgb,var(--accent) 16%,transparent) 82%,transparent);
  border-block:1.5px solid color-mix(in srgb,var(--accent) 60%,transparent);position:relative}
#mq .mqSu span::before,#mq .mqSu span::after{content:"";position:absolute;top:50%;width:9px;height:9px;transform:translateY(-50%) rotate(45deg);border:1.5px solid color-mix(in srgb,var(--accent) 70%,transparent)}
#mq .mqSu span::before{inset-inline-start:12%}#mq .mqSu span::after{inset-inline-end:12%}
#mq .mqBs{text-align:center;font-family:"KFGQPC Hafs","Amiri",serif;white-space:nowrap}
#mq .mqWait{flex:1;display:grid;place-items:center;color:var(--muted);font-size:13px}
#mq .mqBot{flex:none;padding:8px 12px calc(env(safe-area-inset-bottom,0px) + 10px);background:color-mix(in srgb,var(--bg) 78%,transparent);-webkit-backdrop-filter:blur(18px) saturate(1.5);backdrop-filter:blur(18px) saturate(1.5);border-top:1px solid color-mix(in srgb,var(--text) 8%,transparent);position:relative;z-index:3}
#mq .mqSel{display:flex;align-items:center;gap:10px;margin-bottom:8px}
#mq .mqInfo{flex:1;min-width:0;font-size:13.5px;font-weight:700;color:var(--muted);line-height:1.45}
#mq .mqInfo b{color:var(--text)}
#mq .mqOk{flex:none;border:none;border-radius:999px;padding:11px 22px;font:inherit;font-size:15px;font-weight:900;background:var(--accent);color:var(--onaccent,#fff);cursor:pointer;transition:transform .18s ease,opacity .2s}
#mq .mqOk:disabled{opacity:.35}#mq .mqOk:not(:disabled):active{transform:scale(.94)}
#mq .mqX{flex:none;border:none;background:color-mix(in srgb,var(--text) 8%,transparent);color:var(--text);border-radius:999px;padding:11px 14px;font:inherit;font-size:13.5px;font-weight:800;cursor:pointer}
#mq .mqNav{display:flex;align-items:center;gap:10px;direction:ltr}
#mq .mqNav .n{font-size:12px;font-weight:800;color:var(--muted);min-width:24px;text-align:center}
#mq .mqNav .pg{font-size:13px;font-weight:900;min-width:44px;text-align:center;padding:3px 10px;border-radius:12px;background:var(--text);color:var(--bg)}
#mq .mqBack{border:none;background:color-mix(in srgb,var(--text) 8%,transparent);color:var(--text);border-radius:12px;padding:3px 9px;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer;display:none;align-items:center;gap:3px}
#mq .mqBack.on{display:inline-flex}
#mq input[type=range]{flex:1;min-width:0;direction:rtl;-webkit-appearance:none;appearance:none;height:28px;background:transparent;margin:0;padding:0;border:none;box-shadow:none}
#mq input[type=range]::-webkit-slider-runnable-track{height:10px;border-radius:6px;background:color-mix(in srgb,var(--text) 14%,transparent)}
#mq input[type=range]::-moz-range-track{height:10px;border-radius:6px;background:color-mix(in srgb,var(--text) 14%,transparent)}
#mq input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:20px;height:20px;border-radius:50%;background:var(--text);margin-top:-5px;box-shadow:0 2px 6px rgba(0,0,0,.3)}
#mq input[type=range]::-moz-range-thumb{width:20px;height:20px;border:none;border-radius:50%;background:var(--text)}
#mq .mqBub{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%) scale(.9);z-index:5;pointer-events:none;opacity:0;transition:opacity .18s,transform .18s;background:color-mix(in srgb,var(--panel) 88%,transparent);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);border-radius:22px;padding:16px 26px;text-align:center;box-shadow:0 14px 40px rgba(0,0,0,.25)}
#mq .mqBub.on{opacity:1;transform:translate(-50%,-50%)}
#mq .mqBub b{display:block;font-size:30px;font-weight:900}#mq .mqBub span{font-size:14px;font-weight:800;color:var(--muted)}
#mq .mqSet{position:absolute;z-index:6;top:calc(env(safe-area-inset-top,0px) + 58px);inset-inline-end:12px;width:min(300px,84vw);background:color-mix(in srgb,var(--panel) 92%,transparent);-webkit-backdrop-filter:blur(24px) saturate(1.6);backdrop-filter:blur(24px) saturate(1.6);border-radius:22px;padding:14px;box-shadow:0 18px 50px rgba(0,0,0,.28);transform-origin:top left;transform:scale(.9);opacity:0;pointer-events:none;transition:transform .22s cubic-bezier(.2,.9,.25,1),opacity .18s}
#mq .mqSet.on{transform:none;opacity:1;pointer-events:auto}
#mq .mqSet h4{margin:2px 4px 8px;font-size:13px;font-weight:800;color:var(--muted)}
#mq .mqSeg{display:flex;background:color-mix(in srgb,var(--text) 8%,transparent);border-radius:14px;padding:4px;gap:4px;margin-bottom:12px}
#mq .mqSeg button{flex:1;border:none;background:none;color:var(--text);font:inherit;font-size:14px;font-weight:800;padding:10px 6px;border-radius:11px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px}
#mq .mqSeg button svg{width:17px;height:17px}
#mq .mqSeg button.on{background:var(--accent);color:var(--onaccent,#fff)}
#mq .mqRow{display:flex;align-items:center;justify-content:space-between;padding:6px 4px;font-size:14.5px;font-weight:700}
#mq .mqSw{width:50px;height:30px;border-radius:999px;border:none;background:color-mix(in srgb,var(--text) 18%,transparent);position:relative;cursor:pointer;transition:background .2s}
#mq .mqSw::after{content:"";position:absolute;top:3px;inset-inline-start:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.3);transition:transform .22s cubic-bezier(.2,.9,.25,1)}
#mq .mqSw.on{background:var(--accent)}#mq .mqSw.on::after{transform:translateX(-20px)}
@media (min-width:900px){#mq .mqBody{scrollbar-width:thin}#mq.v .mqP{max-width:560px;margin:0 auto}}
`;
const IC = {
  down:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
  search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.6-4.6"/></svg>',
  gear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.3"/><circle cx="8" cy="17" r="2.3"/></svg>',
  v:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v16m0 0-4-4m4 4 4-4M12 4 8 8m4-4 4 4"/></svg>',
  h:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16m0 0-4-4m4 4-4 4M4 12l4-4m-4 4 4 4"/></svg>',
  undo:'<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 7 4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2"/></svg>'
};
function build(){
  if (built) return; built = true;
  document.head.appendChild(el("style", "", CSS));
  root = el("div"); root.id = "mq"; root.setAttribute("role","dialog"); root.setAttribute("aria-modal","true");
  root.innerHTML =
    '<div class="mqTop"><button type="button" class="mqB" id="mqClose" aria-label="إغلاق">'+IC.down+'</button>'
    + '<button type="button" class="mqTitle" id="mqTitle"><b><span id="mqSn"></span>'+IC.down+'</b><small id="mqSub"></small></button>'
    + '<button type="button" class="mqB" id="mqFind" aria-label="بحث">'+IC.search+'</button><button type="button" class="mqB" id="mqGear" aria-label="إعدادات المصحف">'+IC.gear+'</button></div>'
    + '<div class="mqBody" id="mqBody"></div><div class="mqBub" id="mqBub"><b></b><span></span></div>'
    + '<div class="mqSet" id="mqSet"><h4>طريقة التصفح</h4><div class="mqSeg" id="mqDir"><button type="button" data-d="v">'+IC.v+'عمودي</button><button type="button" data-d="h">'+IC.h+'أفقي</button></div>'
    + '<div class="mqRow"><span>إطار حول الصفحة</span><button type="button" class="mqSw" id="mqFrame" aria-label="إطار الصفحة"></button></div></div>'
    + '<div class="mqBot"><div class="mqSel"><div class="mqInfo" id="mqInfo"></div><button type="button" class="mqX" id="mqClear" hidden>مسح</button><button type="button" class="mqOk" id="mqOk" disabled>اعتماد</button></div>'
    + '<div class="mqNav"><button type="button" class="mqBack" id="mqBack"></button><span class="n">604</span><input type="range" id="mqRange" min="1" max="604" step="1" value="1" aria-label="الصفحة"><span class="pg" id="mqPg">1</span></div></div>'
    + '<select id="mushafSurah" hidden></select>';
  document.body.appendChild(root);
  scroller = root.querySelector("#mqBody");
  const q = id => root.querySelector("#"+id);
  q("mqClose").onclick = close;
  q("mqFind").onclick = ()=>{ close(); setTimeout(()=>{ try{ openAyahSearch(); }catch(e){} }, 200); };
  q("mqGear").onclick = e=>{ e.stopPropagation(); q("mqSet").classList.toggle("on"); };
  root.addEventListener("click", e=>{ if (!e.target.closest("#mqSet, #mqGear")) q("mqSet").classList.remove("on"); });
  q("mqDir").onclick = e=>{ const b = e.target.closest("button"); if (!b || b.dataset.d===CFG.dir) return; CFG.dir = b.dataset.d; LS.set(CFG); layout(true); try{ hap("select"); }catch(x){} };
  q("mqFrame").onclick = ()=>{ CFG.frame = !CFG.frame; LS.set(CFG); paintCfg(); };
  const ms = q("mushafSurah");
  q("mqTitle").onclick = ()=>{ if (!ms.options.length) ms.innerHTML = $("surah").innerHTML; ms.value = String(PAGES ? PAGES[cur-1][0] : 1); if (window.openPicker) window.openPicker(ms); };
  ms.addEventListener("change", ()=>{ const s = +ms.value; go(pageOf(s, 1), false); });
  q("mqOk").onclick = ()=>{ if (!sel.a) return; const s = Object.assign({}, sel); close(); try{ const sr = document.getElementById("searchResults"); if (sr) sr.style.display = "none"; }catch(e){} pickRange(s.surah, s.a, s.b); };
  q("mqClear").onclick = ()=>{ sel = {surah:0, a:0, b:0}; stage = 0; paintSel(); };
  const rg = q("mqRange"), bub = q("mqBub");
  let from = 1;
  const showBub = p => { bub.querySelector("b").textContent = AR(p); bub.querySelector("span").textContent = "سورة "+SURAH_NAMES[PAGES[p-1][0]-1]+" · الجزء "+AR(juzOf(p)); q("mqPg").textContent = AR(p); };
  rg.addEventListener("pointerdown", ()=>{ from = cur; dragging = true; });
  rg.addEventListener("input", ()=>{ dragging = true; bub.classList.add("on"); showBub(+rg.value); });
  const end = ()=>{ if (!dragging) return; dragging = false; bub.classList.remove("on"); const p = +rg.value; if (Math.abs(p-from) > 1){ backPage = from; paintBack(); } go(p, false); };
  rg.addEventListener("change", end); rg.addEventListener("pointerup", ()=>setTimeout(end, 0));
  q("mqBack").onclick = ()=>{ const t = backPage; backPage = cur; go(t, false); paintBack(); };
  scroller.addEventListener("click", onTap);
  let raf = 0; scroller.addEventListener("scroll", ()=>{ if (raf) return; raf = requestAnimationFrame(()=>{ raf = 0; track(); }); }, {passive:true});
  // السحب للأسفل من الشريط العلوي يغلق
  let y0 = null; const top = root.querySelector(".mqTop");
  top.addEventListener("touchstart", e=>{ y0 = e.touches[0].clientY; }, {passive:true});
  top.addEventListener("touchmove", e=>{ if (y0==null) return; const d = e.touches[0].clientY - y0; if (d > 0){ root.style.transition = "none"; root.style.transform = "translateY("+d+"px)"; } }, {passive:true});
  top.addEventListener("touchend", e=>{ if (y0==null) return; const d = (e.changedTouches[0].clientY - y0); y0 = null; root.style.transition = ""; root.style.transform = ""; if (d > 120) close(); });
  window.addEventListener("resize", ()=>{ if (root.classList.contains("show")) layout(true); });
  document.addEventListener("keydown", e=>{ if (e.key==="Escape" && root.classList.contains("show") && !document.querySelector("#pick.show")) close(); });
}
function paintCfg(){
  root.classList.toggle("h", CFG.dir==="h"); root.classList.toggle("v", CFG.dir!=="h"); root.classList.toggle("fr", !!CFG.frame);
  root.querySelectorAll("#mqDir button").forEach(b=>b.classList.toggle("on", b.dataset.d===CFG.dir));
  root.querySelector("#mqFrame").classList.toggle("on", !!CFG.frame);
}
function paintBack(){ const b = root.querySelector("#mqBack"); b.classList.toggle("on", !!backPage && backPage!==cur); b.innerHTML = IC.undo + AR(backPage||""); }
/* مقاس الصفحة: ارتفاع السطر من عرض الشاشة، وفي الأفقي لا يزيد على ما يسع 15 سطراً في الارتفاع */
function measure(){
  const W = Math.min(scroller.clientWidth, CFG.dir==="h" ? 9999 : (innerWidth>=900 ? 560 : 9999)) - 28, availH = scroller.clientHeight;
  let lineH = W * 0.106;
  if (CFG.dir==="h") lineH = Math.min(lineH, (availH - 24 - 34 - 10) / 15);
  lineH = Math.max(22, Math.floor(lineH*10)/10);
  dims = {W, lineH, H: 6 + 24 + 15*lineH + 34};
}
function layout(keep){
  const p = cur; paintCfg(); measure();
  if (io) io.disconnect();
  scroller.innerHTML = "";
  const frag = document.createDocumentFragment();
  for (let i=1;i<=604;i++){ const d = el("div", "mqP"); d.dataset.p = i; if (CFG.dir!=="h") d.style.height = dims.H+"px"; frag.appendChild(d); }
  scroller.appendChild(frag);
  io = new IntersectionObserver(es=>{ for (const e of es){ const d = e.target; if (e.isIntersecting){ if (!d.dataset.r) render(d); } else if (d.dataset.r && Math.abs(+d.dataset.p - cur) > 6){ d.innerHTML = ""; delete d.dataset.r; } } }, {root:scroller, rootMargin: CFG.dir==="h" ? "0px 150% 0px 150%" : "120% 0px 120% 0px"});
  scroller.querySelectorAll(".mqP").forEach(d=>io.observe(d));
  go(p, false);
}
function go(p, smooth){
  p = Math.max(1, Math.min(604, p|0)); const d = scroller.children[p-1]; if (!d) return;
  if (CFG.dir==="h") d.scrollIntoView({inline:"center", block:"nearest", behavior: smooth ? "smooth" : "auto"}); else scroller.scrollTop = d.offsetTop;
  setCur(p);
}
function setCur(p){
  if (p===cur && root.querySelector("#mqSn").textContent) return; cur = p;
  const g = PAGES[p-1]; root.querySelector("#mqSn").textContent = "سورة "+SURAH_NAMES[g[0]-1];
  root.querySelector("#mqSub").textContent = "الجزء "+AR(juzOf(p))+" · صفحة "+AR(p);
  if (!dragging){ root.querySelector("#mqRange").value = p; root.querySelector("#mqPg").textContent = AR(p); }
  paintBack();
}
function track(){
  let p;
  if (CFG.dir==="h"){ const w = scroller.clientWidth || 1; p = Math.round(Math.abs(scroller.scrollLeft) / w) + 1; }
  else p = Math.floor((scroller.scrollTop + scroller.clientHeight*0.35) / dims.H) + 1;
  p = Math.max(1, Math.min(604, p)); if (p!==cur) setCur(p);
}
async function render(d){
  const p = +d.dataset.p, g = PAGES[p-1]; d.dataset.r = "1";
  let s = g[0], a = g[1], w = g[2];
  const lines = g.slice(3), nL = lines.length;
  try{
    let T = await surah(s);
    if (!d.dataset.r || +d.dataset.p!==p) return;
    const lh = dims.lineH, F0 = Math.floor(lh/1.78*10)/10;
    const hd = el("div","mqHd"), tx = el("div","mqTx"), ft = el("div","mqFt",'<span>'+AR(p)+'</span>');
    tx.style.height = (15*lh)+"px"; tx.style.fontSize = F0+"px";
    let firstS = 0, started = !(a===1 && w===0); // هل بدأت السورة قبل هذه الصفحة
    let pendS = started ? 0 : s; // رأس السورة القادم
    for (let li=0; li<nL; li++){
      const n = lines[li];
      if (n===0){ continue; }
      if (n===-1){ const sn = pendS || (s+1); const L = el("div","mqSu"); L.style.height = lh+"px"; L.innerHTML = '<span style="font-size:'+(lh*0.5).toFixed(1)+'px">سورة '+SURAH_NAMES[sn-1]+'</span>'; tx.appendChild(L); if (!firstS) firstS = sn; continue; }
      if (n===-2){ const L = el("div","mqBs"); L.style.height = lh+"px"; L.style.lineHeight = lh+"px"; L.textContent = (typeof BASMALA!=="undefined" ? BASMALA : "بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ"); tx.appendChild(L); continue; }
      const L = el("div","mqL"); L.style.height = lh+"px"; L.style.lineHeight = lh+"px";
      for (let k=0;k<n;k++){
        if (a > T.length){ s++; a = 1; w = 0; T = await surah(s); if (!d.dataset.r || +d.dataset.p!==p) return; }
        pendS = 0;
        const ws = T[a-1], last = w===ws.length-1, i = document.createElement("i");
        i.dataset.s = s; i.dataset.a = a; if (last) i.className = "e";
        i.textContent = ws[w] + (k<n-1 ? " " : "");
        L.appendChild(i);
        if (!firstS) firstS = s;
        w++; if (w >= ws.length){ w = 0; a++; if (a > T.length){ pendS = s+1; } }
      }
      tx.appendChild(L);
    }
    hd.innerHTML = '<span>سورة '+SURAH_NAMES[(firstS||g[0])-1]+'</span><span>الجزء '+AR(juzOf(p))+'</span>';
    d.innerHTML = ""; d.appendChild(hd); d.appendChild(tx); d.appendChild(ft);
    fit(d, tx, F0); paintSel(d);
  }catch(e){ d.innerHTML = '<div class="mqWait">تعذّر تحميل الصفحة — تأكد من الاتصال</div>'; delete d.dataset.r; }
}
/* يُصغَّر الخط حتى يسع أعرض سطر، والسطور القصيرة (آخر السورة والفاتحة) تتوسط */
function fit(d, tx, F0){
  const Ls = [...tx.querySelectorAll(".mqL")]; if (!Ls.length) return;
  const W = tx.clientWidth || dims.W;
  d.classList.add("meas"); const ws = Ls.map(l=>l.offsetWidth); d.classList.remove("meas");
  const mx = Math.max.apply(null, ws), sc = Math.min(1, (W-2)/mx), F = Math.floor(F0*sc*10)/10;
  tx.style.fontSize = F+"px";
  const p = +d.dataset.p;
  Ls.forEach((l,i)=>{ const nat = ws[i]*sc; if (p<=2 || nat < W*0.74) l.classList.add("c"); else if (nat < W*0.93){ l.style.fontSize = Math.min(1.07, W/nat*0.985).toFixed(3)+"em"; } });
  tx.querySelectorAll(".mqBs").forEach(b=>{ b.style.fontSize = "1.02em"; });
}
function paintSel(only){
  const scope = only || scroller, {surah:S0, a, b} = sel;
  scope.querySelectorAll(".mqL i").forEach(i=>{ const on = a>0 && +i.dataset.s===S0 && +i.dataset.a>=a && +i.dataset.a<=b; if (on !== i.classList.contains("s")) i.classList.toggle("s", on); i.classList.remove("f","l"); });
  if (a>0) scope.querySelectorAll(".mqL").forEach(L=>{ const on = L.querySelectorAll("i.s"); if (on.length){ on[0].classList.add("f"); on[on.length-1].classList.add("l"); } });
  if (only) return;
  const info = root.querySelector("#mqInfo"), ok = root.querySelector("#mqOk"), cl = root.querySelector("#mqClear");
  ok.disabled = !a; cl.hidden = !a;
  if (!a) info.innerHTML = "اضغط على <b>أول آية</b> ثم على <b>آخر آية</b> تريدها.";
  else if (a===b) info.innerHTML = "<b>سورة "+SURAH_NAMES[S0-1]+" · آية "+AR(a)+"</b><br>"+(stage===1 ? "اضغط آخر آية، أو «اعتماد»." : "آية واحدة");
  else info.innerHTML = "<b>سورة "+SURAH_NAMES[S0-1]+"</b><br>من آية "+AR(a)+" إلى "+AR(b)+" · "+AR(b-a+1)+" آيات";
}
function onTap(e){
  const i = e.target.closest(".mqL i"); if (!i) return;
  const s = +i.dataset.s, n = +i.dataset.a;
  if (!sel.a || stage===2 || sel.surah!==s || sel.a!==sel.b){ sel = {surah:s, a:n, b:n}; stage = 1; }
  else { if (n < sel.a){ sel.b = sel.a; sel.a = n; } else sel.b = n; stage = 2; }
  try{ hap("select"); }catch(x){}
  paintSel();
}
/* open(سورة، آية، إلى): «إلى» تُظلِّل المدى المختار الآن (والضغطة التالية تبدأ اختياراً جديداً)، وبدونها تُفتح صفحة الآية بلا اختيار */
async function open(s, a, to){
  build();
  try{ if (typeof playing!=="undefined" && playing) stopPreview(); }catch(e){}
  root.classList.add("show"); requestAnimationFrame(()=>requestAnimationFrame(()=>root.classList.add("in")));
  document.body.classList.add("mqOpen");
  if (!PAGES){ scroller.innerHTML = '<div class="mqWait" style="height:100%">جاري فتح المصحف…</div>'; try{ await loadPages(); }catch(e){ scroller.innerHTML = '<div class="mqWait" style="height:100%">تعذّر فتح المصحف — تأكد من الاتصال</div>'; return; } }
  try{ await document.fonts.load('20px "KFGQPC Hafs"', "بسم"); }catch(e){}
  s = s || 1; sel = (a && to) ? {surah:s, a:a, b:Math.max(a,to)} : {surah:0, a:0, b:0}; stage = (a && to) ? 2 : 0; backPage = 0;
  cur = pageOf(s, a || 1); root.querySelector("#mqSn").textContent = "";
  layout(true); paintSel();
}
function close(){ if (!root) return; root.classList.remove("in"); document.body.classList.remove("mqOpen"); setTimeout(()=>{ root.classList.remove("show"); scroller.innerHTML = ""; if (io) io.disconnect(); }, 300); }
window.MUSHAF = {open, close, pageOf:(s,a)=>PAGES ? pageOf(s,a) : 0};
})();
