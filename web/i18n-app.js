/* i18n-app.js — كتابة التطبيق كله بلغة المستخدم.
   يبدّل النصوص العربية الظاهرة (والعناوين المخفية للأزرار) بما يقابلها في I18N_APP، مطابقةً تامة فقط،
   فلا يمسّ القرآن ولا التفسير ولا أسماء الناس. التصميم والألوان والاتجاه كما هي. */
(function(){
"use strict";
const I = window.I18N, DATA = window.I18N_APP;
if (!I || !DATA) return;
const L = I.lang;
/* قائمة اللغات وزرّها في الإعدادات: يعمل في كل لغة، والعربية أيضاً */
/* القائمة (طلبه 2026-12-22): الإنجليزية أولاً، ثم لغة هاتفه، ثم لغته المختارة، ثم الباقي. فيها بحث لأنها صارت نحو مئة لغة،
   واللغة التي لم تكتمل ترجمتها يظهر بجانبها كم تُرجم منها (والباقي يظهر بالإنجليزية). */
function sheet(){
  let sh = document.getElementById("lngSheet"); if (sh){ sh.remove(); return; }
  const rest = I.langs.slice(), take = c=>{ const i = rest.findIndex(l=>l[0]===c); return i < 0 ? null : rest.splice(i, 1)[0]; };
  const dev = I.device ? I.device() : "";
  const list = [take("en"), dev ? take(dev) : null, take(L)].filter(Boolean).concat(rest);
  sh = document.createElement("div"); sh.id = "lngSheet";
  sh.innerHTML = '<div class="lsBox" role="dialog"><b>'+I.t("Choose a language")+'</b><small>'+I.t("The Quran stays in Arabic. Only the app's wording changes.")+'</small>'
    + '<input class="lsQ" type="search" dir="auto" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="'+I.t("Search")+'" aria-label="'+I.t("Search")+'">'
    + '<div class="lsL">'
    + list.map(l=>'<button type="button" data-c="'+l[0]+'" dir="'+l[2]+'" class="'+(l[0]===L ? "on" : "")+'"><span>'+l[1]+'</span>'+(l[0]===L ? '<i>✓</i>' : '<em></em>')+'</button>').join("") + '</div></div>';
  const q = sh.querySelector(".lsQ");
  q.oninput = ()=>{ const v = q.value.trim().toLowerCase(); sh.querySelectorAll(".lsL button").forEach(b=>{ b.hidden = !!v && b.textContent.toLowerCase().indexOf(v) < 0 && b.dataset.c.indexOf(v) !== 0; }); };
  let busy = false;
  sh.onclick = async e=>{
    const b = e.target.closest("button[data-c]");
    if (b){
      if (busy) return;
      const c = b.dataset.c; if (c===L){ sh.remove(); return; }
      // تُنزَّل حزمة اللغة أولاً (إن كانت من اللغات التي تُنزَّل) ثم يُعاد الفتح بها
      busy = true; b.classList.add("wait");
      try{ if (c!=="ar" && c!=="en" && window.I18N_PACK) await window.I18N_PACK.load(c, 9000); }catch(_){}
      I.set(c); location.reload(); return;
    }
    if (e.target===sh) sh.remove();
  };
  document.body.appendChild(sh);
  if (window.I18N_PACK) window.I18N_PACK.status().then(st=>{ if (!st || !sh.isConnected) return; sh.querySelectorAll(".lsL button").forEach(b=>{ const p = st[b.dataset.c], em = b.querySelector("em"); if (em && p != null && p < 100) em.textContent = I.num(p) + "%"; }); });
}
window.LANG_SHEET = sheet;
window.ARTXT = e=> e ? e.textContent : "";
function settingsRow(){
  if (typeof QC2!=="undefined" && QC2.paintSettings){ const o = document.getElementById("lngRow"); if (o) o.remove(); return; }
  const pg = document.getElementById("p-settings"); if (!pg || document.getElementById("lngRow")) return;
  const r = document.createElement("button"); r.type = "button"; r.id = "lngRow";
  r.innerHTML = '<span class="lrI"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.5 3.6 5.3 3.6 8.5s-1.2 6-3.6 8.5M12 3.5C9.6 6 8.4 8.8 8.4 12s1.2 6 3.6 8.5"/></svg></span><span class="lrT"><b>'+(L==="ar" ? "اللغة" : I.t("Language"))+'</b><small>'+I.meta()[1]+'</small></span>';
  r.onclick = sheet;
  pg.insertBefore(r, pg.firstElementChild ? pg.firstElementChild.nextSibling : null);
}
function onReady(f){ if (document.readyState==="loading") document.addEventListener("DOMContentLoaded", f); else f(); }
onReady(()=>{ settingsRow(); setTimeout(settingsRow, 1500); });
if (L==="ar") return;

const TR = DATA.langs[L] || DATA.langs.en, EN = DATA.langs.en, MAP = new Map();
DATA.ar.forEach((a, i)=>MAP.set(a, TR[i] || EN[i]));
const AD = "٠١٢٣٤٥٦٧٨٩";
const west = s => String(s).replace(/[٠-٩]/g, d=>AD.indexOf(d));
const N = s => I.num(west(s));
const SUR = (typeof SURAH_NAMES!=="undefined" ? SURAH_NAMES : []);
const sName = nm => { const i = SUR.indexOf(nm) + 1; return i ? I.surah(i, nm) : nm; };
/* نصوص فيها أرقام أو أسماء: تُترجم بقوالب */
const PAT = [
  [/^(\d+|[٠-٩]+)\. (.+) \((\d+|[٠-٩]+) آية\)$/, m=>N(m[1])+". "+sName(m[2])+" ("+I.t("{n} verses", {n:N(m[3])})+")"],
  [/^الآية (\d+|[٠-٩]+)$/, m=>I.t("Verse {n}", {n:N(m[1])})],
  [/^الآية (\d+|[٠-٩]+): توقيت تلقائي$/, m=>I.t("Verse {n}: automatic timing", {n:N(m[1])})],
  [/^الآية (\d+|[٠-٩]+): لم تُقسَّم بعد$/, m=>I.t("Verse {n}: not split yet", {n:N(m[1])})],
  [/^(\d+|[٠-٩]+) أجزاء$/, m=>I.t("{n} parts", {n:N(m[1])})],
  [/^(\d+|[٠-٩]+) مقطع$/, m=>I.t("{n} clips", {n:N(m[1])})],
  [/^(\d+|[٠-٩]+) ثانية$|^(\d+|[٠-٩]+) ثوانٍ$/, m=>I.t("{n} seconds", {n:N(m[1]||m[2])})],
  [/^(\d+|[٠-٩]+) خلفيات ✓$/, m=>I.t("{n} backgrounds ✓", {n:N(m[1])})],
  [/^رقمي: (\d+)$/, m=>I.t("My number: {n}", {n:N(m[1])})],
  [/^عضو منذ (.+)$/, m=>I.t("Member since {d}", {d:month(m[1])})],
  [/^شاشة الجوال "(.+)$/, m=>I.t("Phone screen") + ' "' + m[1]],
  [/^(\d+p) \((أسرع|أوضح)\)$/, m=>m[1] + " (" + I.t(m[2]==="أسرع" ? "faster" : "sharper") + ")"],
  [/^(.+ — .+) \(الأدق والأشهر\)$/, m=>m[1] + " (" + I.t("most accurate") + ")"],
  [/^ملفات محفوظة على الجهاز: (\S+) · المساحة المستخدمة: (\S+) ميغابايت\. اترك الصفحة مفتوحة حتى يكتمل التنزيل\.$/, m=>I.t("Files saved on the device: {n} · space used: {s} MB. Keep the page open until the download finishes.", {n:N(m[1]), s:N(m[2])})],
  [/^[◀▶\s٠-٩٫.:+\-−]+$/, m=>N(m[0].replace(/٫/g, "."))],
  [/^أيقونة (\d+)$/, m=>I.t("Icon {n}", {n:N(m[1])})],
  [/^سورة (\S+) بصوت هذا القارئ$/, m=>I.t("Surah {name} by this reciter", {name:sName(m[1])})],
  [/^(.+?)\s*✓ توقيت (مقيس|أصلي)$/, m=>I.reciter(m[1].trim())+"  ✓ "+I.t(m[2]==="أصلي" ? "original timing" : "measured timing")],
  [/^(\d+|[٠-٩]+) آية$/, m=>I.t("{n} verses", {n:N(m[1])})],
  [/^على جهازك · (.+)$/, m=>I.t("On your device · {s}", {s:west(m[1]).replace(/ميغا|م\.ب|ميجا/, "MB")})],
  [/^قبل (دقيقة|ساعة|يوم)$/, m=>I.t({"دقيقة":"{n} min ago", "ساعة":"{n} h ago", "يوم":"{n} d ago"}[m[1]], {n:N(1)})],
  [/^قبل (دقيقتين|ساعتين|يومين)$/, m=>I.t({"دقيقتين":"{n} min ago", "ساعتين":"{n} h ago", "يومين":"{n} d ago"}[m[1]], {n:N(2)})],
  [/^قبل (\d+|[٠-٩]+) (دقائق|دقيقة|ساعات|ساعة|أيام|يومًا|يوماً)$/, m=>I.t(/دق/.test(m[2]) ? "{n} min ago" : /سا/.test(m[2]) ? "{n} h ago" : "{n} d ago", {n:N(m[1])})],
  [/^جاهز ✓ — (\d+|[٠-٩]+) مقطع، المدة ([\d:٠-٩]+)(.*)$/, m=>I.t("Ready ✓ — {n} clips, duration {d}", {n:N(m[1]), d:N(m[2])}) + (m[3] ? (MAP.get(m[3].trim()) ? " " + MAP.get(m[3].trim()) : m[3]) : "")],
  [/^(\d+|[٠-٩]+)٪$/, m=>N(m[1])+"%"]
];
const MON_AR = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
function month(d){ const m = /^(\S+) (\d+|[٠-٩]+)$/.exec(String(d).trim()); const i = m ? MON_AR.indexOf(m[1]) : -1; if (i<0) return d;
  try{ return new Intl.DateTimeFormat(L==="ckb" ? "ckb-IQ" : L, {month:"long", year:"numeric"}).format(new Date(+west(m[2]), i, 15)); }catch(e){ return d; } }
function tr(s){
  const k = s.trim(); if (!k || !/[\u0600-\u06FF]/.test(k)) return null;
  let v = MAP.get(k);
  if (v==null){ for (const [re, f] of PAT){ const m = re.exec(k); if (m){ v = f(m); break; } } }
  if (v==null && !I.arabicScript()){ const r = I.reciter(k); if (r!==k) v = r; else { const si = SUR.indexOf(k); if (si>=0) v = I.surah(si+1, k); } }
  if (v==null) return null;
  return s.replace(k, v);
}
const SKIP = "canvas,script,style,textarea,#nIntro,.niWs,.qw,.rCap,.rTxt,.rName,.rRec,.pfName,.fmMsg,.fmBody,.csHit,.mushafPage,.q2Body .ayah,[data-noi18n]";
function walk(root){
  if (!root || root.nodeType===3){ if (root) text(root); return; }
  if (root.nodeType!==1 || root.closest(SKIP)) return;
  attrs(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT, {acceptNode: n=> n.nodeType===1 && n.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
  let n; while ((n = w.nextNode())){ if (n.nodeType===3) text(n); else attrs(n); }
}
function text(n){ const p = n.parentElement; if (!p || p.closest(SKIP)) return; const o = n.nodeValue, v = tr(o); if (v!=null && v!==o){ p.__ar = (p.__ar || "") + o; n.nodeValue = v; } }
function attrs(e){ for (const a of ["aria-label", "placeholder", "title"]){ const o = e.getAttribute && e.getAttribute(a); if (o){ const v = tr(o); if (v!=null && v!==o) e.setAttribute(a, v); } } }
/* تُجمع التغييرات وتُترجم مرة في كل إطار، فلا يحدث تجاذب مع أجزاء التطبيق التي تراقب نفسها */
let Q = new Set(), A = new Set(), raf = 0; window.__i18nN = 0;
function flush(){ raf = 0; const q = Q, a = A; Q = new Set(); A = new Set(); mo.disconnect(); try{ q.forEach(n=>{ if (n.isConnected){ window.__i18nN++; walk(n); } }); a.forEach(e=>{ if (e.isConnected) attrs(e); }); } finally { observe(); } }
const mo = new MutationObserver(list=>{ for (const m of list){ if (m.type==="characterData") Q.add(m.target); else if (m.type==="attributes") A.add(m.target); else m.addedNodes.forEach(n=>Q.add(n)); } if (!raf) raf = requestAnimationFrame(flush) || 1; setTimeout(()=>{ if (raf===1) flush(); }, 200); });
function observe(){ mo.observe(document.body, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:["aria-label", "placeholder", "title"]}); }
onReady(()=>{ document.documentElement.classList.add("i18n"); if (I.dir==="ltr") document.documentElement.classList.add("i18nLtr"); walk(document.body); observe(); });
/* صفحات وتنبيهات تبني نصها بـ textContent بعد ظهورها: تمرّ عليها المراقبة أيضاً */
window.I18N_TR = tr;
/* النص العربي الأصلي لعنصر تُرجم: لأجزاء التطبيق التي تبحث عن عنصر بنصّه */
window.ARTXT = e=> e ? (e.__ar ? e.__ar + " " + e.textContent : e.textContent) : "";
window.TX = s=>{ const v = tr(String(s)); return v==null ? String(s) : v; };
})();
