/* القرآن كروما — «نظام تبيان» (٥.٣١): الحركة واللمس كما في «تبيان القرآن».
   ١) نبضة الزر تحت الإصبع: ينخفض قليلاً ثم يرتدّ كالنابض، مع لمسة اهتزاز خفيفة.
   ٢) عدسة تنزلق إلى المختار في كل شريط اختيار.
   ٣) المنزلقات: الجزء الفاعل بلون التطبيق.
   ٤) الصفحة تُسحب من حافتها فتتبع الإصبع وتصغر، ثم ترجع أو تُغلق.
   ٥) سهم بلوري صغير أسفل كل لوحة يبقى تحتها كلام لم يظهر.
   لا يغيّر مكان زر ولا وظيفته. ويعمل داخل «تبيان القرآن» أيضاً منذ 5.31.5 (html.tbx). */
(function(){
"use strict";
const D = document, R = D.documentElement;
if (R.classList.contains("tb")) return;
const T = (n, f)=>{ try{ f(); }catch(e){ try{ console.warn("qc13 "+n+":", e); }catch(x){} } };
const calm = ()=>{ try{ return matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){ return false; } };

/* ---------- ما تحت الصفحة المفتوحة يعتم قليلاً ---------- */
T("dim", ()=>{
  const add = ()=>{ if (D.body && !D.querySelector(".q13Dim")){ const d = D.createElement("div"); d.className = "q13Dim"; D.body.appendChild(d); } };
  if (D.body) add(); else D.addEventListener("DOMContentLoaded", add);
});

/* ---------- ١) النبضة ---------- */
T("pulse", ()=>{
  const PRESS = "button, .btn, label.btn, .chip, [role=button], .sumC";
  const NO = "nav.tabs, .edStrip, .tour, .seg, .rlTabs, .wSeg, .wt3Mode, .rTabsMid, .rTabs, canvas, .cxTl, .tlWrap, .setRow, .actRow, .lsL, .q13NoPulse, .niDots, .csOpt, .pkList, .reel2 .rTap, .wNx, .tplTile, .rlList, [disabled]";
  const SPRING = [{scale:"var(--q13lo)"}, {scale:"1.025", offset:.42}, {scale:".994", offset:.72}, {scale:"1"}];
  let cur = null;
  const pick = t=>{ if (!t || !t.closest) return null; const el = t.closest(PRESS); if (!el || el.closest(NO) || el.disabled) return null; return el; };
  const down = e=>{
    if (e.pointerType === "mouse" && e.button) return;
    const el = pick(e.target); if (!el || calm() || !el.animate) return;
    const r = el.getBoundingClientRect(); if (!r.width) return;
    const lo = (r.width <= 60 && r.height <= 60) ? ".9" : (r.width > 250 && r.height > 90) ? ".98" : ".95";
    up(false);
    let a = null; try{ a = el.animate([{scale:"1"}, {scale:lo}], {duration:90, easing:"ease-out", fill:"forwards"}); }catch(x){ return; }
    cur = {el, a, lo, x:e.clientX, y:e.clientY, moved:false};
  };
  const up = tap=>{
    const c = cur; if (!c) return; cur = null;
    try{ const k = SPRING.map(f=>Object.assign({}, f)); k[0].scale = c.lo; c.el.animate(k, {duration:460, easing:"cubic-bezier(.22,1,.36,1)"}); }catch(x){}
    try{ c.a.cancel(); }catch(x){}
    if (tap && !c.moved){ try{ typeof hap === "function" && hap("tap"); }catch(x){} }
  };
  D.addEventListener("pointerdown", down, {capture:true, passive:true});
  D.addEventListener("pointermove", e=>{ if (cur && !cur.moved && Math.hypot(e.clientX - cur.x, e.clientY - cur.y) > 12){ cur.moved = true; up(false); } }, {capture:true, passive:true});
  D.addEventListener("pointerup", ()=>up(true), {capture:true, passive:true});
  D.addEventListener("pointercancel", ()=>up(false), {capture:true, passive:true});
  // الصفوف (في القوائم المجمّعة والأوراق): تضيء تحت الإصبع بدل النبضة، وتهتز لمسة خفيفة عند اختيارها
  let row = null, rx = 0, ry = 0;
  D.addEventListener("pointerdown", e=>{ const r = e.target.closest && e.target.closest("button.setRow, .actRow, .wNx"); if (!r) return; row = r; rx = e.clientX; ry = e.clientY; r.classList.add("q13Hot"); }, {capture:true, passive:true});
  const rowUp = tap=>{ if (!row) return; const r = row; row = null; setTimeout(()=>r.classList.remove("q13Hot"), tap ? 140 : 0); if (tap){ try{ typeof hap === "function" && hap("tap"); }catch(x){} } };
  D.addEventListener("pointermove", e=>{ if (row && Math.hypot(e.clientX - rx, e.clientY - ry) > 10) rowUp(false); }, {capture:true, passive:true});
  D.addEventListener("pointerup", ()=>rowUp(true), {capture:true, passive:true});
  D.addEventListener("pointercancel", ()=>rowUp(false), {capture:true, passive:true});
});

/* ---------- ٢) العدسة المنزلقة في أشرطة الاختيار ---------- */
T("lens", ()=>{
  const HOSTS = ".seg, .rlTabs, .wSeg, .wt3Mode";
  const fit = h=>{
    const L = h._q13L; if (!L) return;
    if (L.parentNode !== h) h.insertBefore(L, h.firstChild);
    const b = h.querySelector(":scope > button.on");
    if (!b || !b.offsetWidth){ L.style.opacity = "0"; return; }
    L.style.opacity = "1"; L.style.left = b.offsetLeft + "px"; L.style.width = b.offsetWidth + "px"; L.style.top = b.offsetTop + "px"; L.style.height = b.offsetHeight + "px"; L.style.bottom = "auto";
  };
  const still = h=>{ const L = h._q13L; if (!L) return; L.classList.add("no"); fit(h); requestAnimationFrame(()=>requestAnimationFrame(()=>L.classList.remove("no"))); };
  const mount = h=>{
    if (h._q13L || h.closest(".tb")) return;
    if (![...h.children].some(c=>c.tagName === "BUTTON")) return;
    const L = D.createElement("span"); L.className = "q13Lens no"; L.setAttribute("aria-hidden", "true"); h._q13L = L; h.insertBefore(L, h.firstChild); h.classList.add("q13L");
    still(h);
    let q = false;
    new MutationObserver(rs=>{ if (q) return; if (!rs.some(r=>r.target !== L)) return; q = true; requestAnimationFrame(()=>{ q = false; fit(h); }); }).observe(h, {subtree:true, attributes:true, attributeFilter:["class"], childList:true});
    try{ new ResizeObserver(()=>still(h)).observe(h); }catch(e){}
  };
  const scan = ()=> D.querySelectorAll(HOSTS).forEach(mount);
  let t = 0; const later = ()=>{ clearTimeout(t); t = setTimeout(scan, 140); };
  const go = ()=>{ scan(); new MutationObserver(later).observe(D.body, {childList:true, subtree:true}); addEventListener("resize", ()=>D.querySelectorAll(".q13L").forEach(still)); };
  if (D.body) go(); else D.addEventListener("DOMContentLoaded", go);
});

/* ---------- ٣) المنزلقات ---------- */
T("range", ()=>{
  const fill = r=>{
    const min = +r.min || 0, max = r.max === "" ? 100 : +r.max, v = +r.value;
    const p = max > min ? Math.max(0, Math.min(100, (v - min) / (max - min) * 100)) : 0;
    r.style.setProperty("--p", p.toFixed(2) + "%");
    const d = getComputedStyle(r).direction; if (r.dataset.d !== d) r.dataset.d = d;
  };
  D.addEventListener("input", e=>{ const r = e.target; if (r && r.matches && r.matches("input[type=range]")) { r._q13v = r.value + "|" + r.min + "|" + r.max; fill(r); } }, true);
  setInterval(()=>{ D.querySelectorAll("input[type=range]").forEach(r=>{ if (!r.offsetParent) return; const k = r.value + "|" + r.min + "|" + r.max; if (r._q13v !== k){ r._q13v = k; fill(r); } }); }, 300);
});

/* ---------- الرسالة القصيرة: علامة الصح مرسومة، فلا تتكرر في الكلام؛ وعلامة هادئة لما تعذّر ---------- */
T("toast", ()=>{
  if (typeof tipToast !== "function") return;
  const old = tipToast;
  tipToast = function(msg){
    const r = old.apply(this, arguments);
    try{
      const t = D.querySelector(".tipToast"); if (!t) return r;
      const s = String(msg || "").trim();
      t.classList.toggle("bad", /^(تعذّر|تعذر|لا |ليس|لم |فشل|خطأ)|فشل|تعذّر/.test(s));
      const strip = ()=>{ const x = t.textContent, y = x.replace(/^\s*[✓✔]\s*/, "").replace(/\s*[✓✔]\s*$/, ""); if (y !== x) t.textContent = y; };
      strip(); setTimeout(strip, 60); setTimeout(strip, 220);
    }catch(e){}
    return r;
  };
});
/* ---------- مربعات العلامات في الصفوف: لكل علامة لونها من عائلة واحدة (ألوان الهاتف)، ثابت أينما ظهرت ---------- */
T("rowTint", ()=>{
  const TONES = ["#ff9500","#34c759","#00c7be","#30b0c7","#32ade6","#007aff","#5856d6","#af52de","#ff2d55","#8e8e93","#a2845e"];
  const hash = s=>{ let h = 2166136261; for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0); };
  const paint = ()=> D.querySelectorAll(".setRow > .ico:not([data-q13c])").forEach(i=>{
    const sv = i.querySelector("svg"); const key = sv ? sv.innerHTML.slice(0, 160) : (i.parentNode.textContent || "").trim().slice(0, 24);
    i.dataset.q13c = "1"; i.style.setProperty("--q13c", TONES[hash(key) % TONES.length]);
  });
  let t = 0; const later = ()=>{ clearTimeout(t); t = setTimeout(paint, 120); };
  const go = ()=>{ paint(); new MutationObserver(later).observe(D.body, {childList:true, subtree:true}); };
  if (D.body) go(); else D.addEventListener("DOMContentLoaded", go);
});
/* ---------- ٤) الرجوع بالسحب من الحافة: الصفحة تتبع الإصبع وتصغر، ثم ترجع مكانها أو تُغلق (كما في تبيان) ---------- */
T("edgeBack", ()=>{
  let s = null;
  const top = ()=>{ const a = D.querySelectorAll(".q2Page.show"); return a.length ? a[a.length - 1] : null; };
  D.addEventListener("touchstart", e=>{
    s = null; if (e.touches.length !== 1 || calm()) return;
    const pg = top(); if (!pg || !pg.contains(e.target) || !pg.querySelector(".q2Back")) return;
    if (D.querySelector(".q2Sheet.show, .actSheet.show, #welc.show, #lngSheet")) return;
    const t = e.touches[0], rtl = getComputedStyle(pg).direction === "rtl";
    if (!(rtl ? t.clientX > innerWidth - 24 : t.clientX < 24)) return;
    s = {pg, x:t.clientX, y:t.clientY, rtl, on:false, p:0, lx:t.clientX, lt:performance.now(), v:0};
  }, {capture:true, passive:true});
  D.addEventListener("touchmove", e=>{
    if (!s) return; const t = e.touches[0], dx = s.rtl ? s.x - t.clientX : t.clientX - s.x, dy = Math.abs(t.clientY - s.y);
    if (!s.on){
      if (dx > 10 && dx > dy){ s.on = true; s.pg.classList.add("q13Drag"); }
      else { if (dy > 14 || dx < -8) s = null; else e.stopPropagation(); return; }
    }
    e.stopPropagation(); if (e.cancelable) e.preventDefault();
    const W = innerWidth, p = Math.max(0, Math.min(1, dx / W)), now = performance.now();
    s.v = (s.rtl ? s.lx - t.clientX : t.clientX - s.lx) / Math.max(1, now - s.lt); s.lx = t.clientX; s.lt = now; s.p = p;
    s.pg.style.transform = "translateX(" + ((s.rtl ? -1 : 1) * p * W * .42).toFixed(1) + "px) scale(" + (1 - .14 * p).toFixed(4) + ")";
    s.pg.style.borderRadius = "44px"; s.pg.style.opacity = String(1 - Math.max(0, p - .7) / .3);
  }, {capture:true, passive:false});
  const end = ()=>{
    const c = s; s = null; if (!c || !c.on) return;
    const pg = c.pg, back = c.v > .45 || (c.v > -.25 && c.p > .33);
    pg.classList.remove("q13Drag");
    if (back){
      pg.style.transition = "transform .26s cubic-bezier(.33,1,.68,1), opacity .2s ease-out";
      pg.style.transform = "translateX(" + ((c.rtl ? -1 : 1) * innerWidth * .5) + "px) scale(.84)"; pg.style.opacity = "0";
      try{ typeof hap === "function" && hap("select"); }catch(e){}
      const b = pg.querySelector(".q2Back"); if (b){ if (typeof b.onclick === "function"){ try{ b.onclick(new Event("click")); }catch(e){ setTimeout(()=>b.click(), 480); } } else setTimeout(()=>b.click(), 480); }
    } else {
      pg.style.transition = "transform .34s cubic-bezier(.2,.85,.25,1), opacity .2s ease-out, border-radius .3s";
      pg.style.transform = ""; pg.style.opacity = ""; pg.style.borderRadius = "";
      setTimeout(()=>{ pg.style.transition = ""; }, 360);
    }
  };
  D.addEventListener("touchend", end, {capture:true}); D.addEventListener("touchcancel", end, {capture:true});
});

/* ---------- ٥) «يوجد المزيد»: سهم بلوري صغير أسفل اللوحة ما دام تحتها كلام لم يظهر، وضغطه ينزل بها ---------- */
T("moreBelow", ()=>{
  const SC = ".q2Sheet.show .q2Body, .q2Sheet.show .tplEdBody"; // الأوراق الطويلة فقط؛ لوحات المصمّم القصيرة يظهر انقطاع صفوفها وحده
  const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';
  let btn = null, cur = null;
  const mk = ()=>{ if (btn) return btn; btn = D.createElement("button"); btn.type = "button"; btn.className = "q13More"; btn.setAttribute("aria-label", "المزيد في الأسفل"); btn.innerHTML = ARROW;
    btn.addEventListener("click", e=>{ e.stopPropagation(); if (cur) cur.scrollTo({top:Math.min(cur.scrollHeight, cur.scrollTop + cur.clientHeight * .75), behavior:"smooth"}); }); return btn; };
  const check = ()=>{
    let sc = null; for (const el of D.querySelectorAll(SC)){ if (el.offsetParent && el.clientHeight > 120){ sc = el; } }
    if (sc && (sc.querySelector("#exportBtn") || sc.closest(".side"))) sc = null;
    const more = !!sc && sc.scrollHeight - sc.scrollTop - sc.clientHeight > 24;
    if (!sc){ if (btn) btn.classList.remove("on"); cur = null; return; }
    const host = sc.closest(".q2Sheet") || sc.parentNode; mk();
    if (btn.parentNode !== host) host.appendChild(btn);
    cur = sc; btn.classList.toggle("on", more);
  };
  D.addEventListener("scroll", ()=>{ if (cur) requestAnimationFrame(check); }, {capture:true, passive:true});
  setInterval(check, 450);
});
/* ---------- الصفحة تفتح من موضع اللمسة: تكبر خارجةً من الزر الذي ضُغط، وترجع إليه عند الإغلاق ---------- */
T("growFrom", ()=>{
  let lx = 0, ly = 0, lt = 0;
  D.addEventListener("pointerdown", e=>{ lx = e.clientX; ly = e.clientY; lt = performance.now(); }, {capture:true, passive:true});
  const go = ()=> new MutationObserver(rs=>{ for (const r of rs) for (const n of r.addedNodes){
    if (n.nodeType === 1 && n.classList && (n.classList.contains("q2Page") || n.classList.contains("wPage")) && performance.now() - lt < 900){
      const x = Math.max(8, Math.min(92, lx / innerWidth * 100)), y = Math.max(8, Math.min(92, ly / innerHeight * 100));
      n.style.transformOrigin = x.toFixed(1) + "% " + y.toFixed(1) + "%";
    } } }).observe(D.body, {childList:true});
  if (D.body) go(); else D.addEventListener("DOMContentLoaded", go);
});
})();
