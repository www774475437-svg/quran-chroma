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
  [/^جاهز ✓ — (\d+|[٠-٩]+) مقطع، المدة ([\d:٠-٩]+)(.*)$/, m=>I.t("Ready ✓ — {n} clips, duration {d}", {n:N(m[1]), d:N(m[2])}) + (m[3] ? (MAP.get(m[3].trim()) ? " " + MAP.get(m[3].trim()) : m[3].split(/(\s*—\s*)/).map((x, i)=> i % 2 ? x : (MAP.get(x.trim()) || x)).join("")) : "")],
  [/^(\d+|[٠-٩]+)٪$/, m=>N(m[1])+"%"],
  /* أجزاء النصوص المركّبة (سورة، جزء، صفحة، آيات، خلفيات) — تُستعمل وحدها أو بين · و — */
  [/^سورة (.+?)\s*▾$/, m=>{ const i = SUR.indexOf(m[1].trim()) + 1; return i ? I.t("Surah {name}", {name:I.surah(i, m[1].trim())}) + " ▾" : null; }],
  [/^سورة (.+)$/, m=>{ const i = SUR.indexOf(m[1].trim()) + 1; return i ? I.t("Surah {name}", {name:I.surah(i, m[1].trim())}) : null; }],
  [/^الجزء (\d+|[٠-٩]+) من (\d+|[٠-٩]+)$/, m=>I.t("Part {a} of {b}", {a:N(m[1]), b:N(m[2])})],
  [/^الجزء (\d+|[٠-٩]+)$/, m=>I.t(CTX && CTX.closest && CTX.closest("#mq") ? "Juz {n}" : "Part {n}", {n:N(m[1])})],
  [/^صفحة (\d+|[٠-٩]+)$/, m=>I.t("Page {n}", {n:N(m[1])})],
  [/^آية (\d+|[٠-٩]+)$/, m=>I.t("Verse {n}", {n:N(m[1])})],
  [/^(\d+|[٠-٩]+) آيات$/, m=>I.t("{n} verses", {n:N(m[1])})],
  [/^من آية (\d+|[٠-٩]+) إلى (\d+|[٠-٩]+)$/, m=>I.t("From verse {a} to {b}", {a:N(m[1]), b:N(m[2])})],
  [/^الآيات (\d+|[٠-٩]+)\s*[–-]\s*(\d+|[٠-٩]+)$/, m=>I.t("Verses {a}–{b}", {a:N(m[1]), b:N(m[2])})],
  [/^(✓ )?خلفيات (\d+|[٠-٩]+)$/, m=>(m[1] || "") + I.t("{n} backgrounds", {n:N(m[2])})],
  [/^(\d+|[٠-٩]+) خلفيات$/, m=>I.t("{n} backgrounds", {n:N(m[1])})],
  [/^الخلفية (\d+|[٠-٩]+)$/, m=>I.t("Background {n}", {n:N(m[1])})],
  [/^✓ الخلفية: (.+)$/, m=>I.t("✓ Background: {name}", {name:MAP.get(m[1].trim()) || m[1]})],
  [/^على جهازك (\d+|[٠-٩]+) سورة$/, m=>I.t("On your device: {n} surahs", {n:N(m[1])})],
  /* نصوص التذكيرات التي تصل إلى الجوال */
  [/^تحدّي الليلة: (.+)$/, m=>I.t("Tonight's challenge: {t}", {t:m[1]})],
  [/^صمّم مقطعاً لسورة (.+) من الآية (\d+|[٠-٩]+) إلى (\d+|[٠-٩]+)، وانشره في التحدّي\.$/, m=>I.t("Make a clip of Surah {name}, verses {a} to {b}, and post it in the challenge.", {name:sName(m[1]), a:N(m[2]), b:N(m[3])})],
  [/^سورة (.+) تنتظرك في «القرآن كروما»\. اضغط «إنشاء» ليُحفظ المقطع\.$/, m=>I.t("Surah {name} is waiting for you in Quran Chroma. Tap “Create” to save the clip.", {name:sName(m[1])})],
  [/^صمّم بصوت (.+)$/, m=>I.t("Design with the voice of {name}", {name:I.reciter(m[1])})],
  [/^اختر آيات تحبها، وكل كلمة تتلوّن مع صوت (.+)\.$/, m=>I.t("Pick verses you love, and every word lights up with the voice of {name}.", {name:I.reciter(m[1])})],
  [/^شاهد سورة الكهف بصوت (.+)$/, m=>I.t("Watch Surah Al-Kahf with the voice of {name}", {name:I.reciter(m[1])})],
  [/^آية بصوت (.+)$/, m=>I.t("A verse with the voice of {name}", {name:I.reciter(m[1])})]
];
let CTX = null;   // العنصر الذي يُترجم نصه الآن: «الجزء ١٦» في المصحف جزء من القرآن، وفي الخلفيات جزء من المقطع
const MON_AR = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
function month(d){ const m = /^(\S+) (\d+|[٠-٩]+)$/.exec(String(d).trim()); const i = m ? MON_AR.indexOf(m[1]) : -1; if (i<0) return d;
  try{ return new Intl.DateTimeFormat(L==="ckb" ? "ckb-IQ" : L, {month:"long", year:"numeric"}).format(new Date(+west(m[2]), i, 15)); }catch(e){ return d; } }
function one(k){
  let v = MAP.get(k);
  if (v==null){ for (const [re, f] of PAT){ const m = re.exec(k); if (m){ v = f(m); if (v!=null) break; } } }
  if (v==null && !I.arabicScript()){ const r = I.reciter(k); if (r!==k) v = r; else { const si = SUR.indexOf(k); if (si>=0) v = I.surah(si+1, k); } }
  return v;
}
function tr(s){
  const k = s.trim(); if (!k || !/[\u0600-\u06FF]/.test(k)) return null;
  let v = one(k);
  if (v==null){ const m0 = /^([·—|]\s*)(.+)$/.exec(k); if (m0){ const x = one(m0[2]); if (x!=null) v = m0[1] + x; } }   // «· نص» في أول السطر
  if (v==null && /[·—|]/.test(k)){
    // نص مركّب من أجزاء بينها · أو — (مثل «سورة طه · الجزء ١٦»): يُترجم كل جزء وحده، ولا يُبدَّل النص إلا إن تُرجمت أجزاؤه العربية كلها
    const parts = k.split(/(\s*[·—|]\s*)/); let ok = true, did = false;
    const out = parts.map((p, i)=>{ if (i % 2) return p; const t = p.trim(); if (!t || !/[\u0600-\u06FF]/.test(t)) return p; const x = one(t); if (x==null){ ok = false; return p; } did = true; return p.replace(t, x); });
    if (ok && did) v = out.join("");
  }
  if (v==null) return null;
  return s.replace(k, v);
}
const SKIP = "canvas,script,style,textarea,#nIntro,.niWs,.qw,.rCap,.rTxt,.rName,.rRec,.pfName,.fmMsg,.fmBody,.csHit,.mushafPage,.q2Body .ayah,[data-noi18n]";
function walk(root){
  if (!root || root.nodeType===3){ if (root) text(root); return; }
  if (root.nodeType!==1) return;
  if (root.closest(SKIP)){ caps(root.closest(".rCap,.rRec,.pfName")); return; }
  attrs(root);
  if (root.querySelectorAll) root.querySelectorAll(".rCap,.rRec,.pfName").forEach(caps);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT, {acceptNode: n=> n.nodeType===1 && n.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
  let n; while ((n = w.nextNode())){ if (n.nodeType===3) text(n); else attrs(n); }
}
function caps(e){ if (!e) return; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) text(n); }
const CAP = /^سورة .+ · (الآيات|الآية) [\d٠-٩]+(\s*[–-]\s*[\d٠-٩]+)?$/;
function text(n){ const p = n.parentElement; if (!p) return;
  if (p.closest(SKIP)){
    // ما يكتبه الناس لا يُمسّ؛ إلا عنوان المقطع الذي يكتبه التطبيق نفسه (السورة والآيات) واسم القارئ
    const c = p.closest(".rCap,.rRec,.pfName"); if (!c) return; const o0 = n.nodeValue, k0 = o0.trim();
    if (!(c.matches(".pfName") ? k0==="ضيف" : c.matches(".rRec") ? I.reciter(k0)!==k0 : CAP.test(k0))) return;
    const v0 = tr(o0.replace(/(الآية) /, "آية ")); if (v0!=null && v0!==o0){ p.__ar = (p.__ar || "") + o0; n.nodeValue = v0; } return; }
  CTX = p; const o = n.nodeValue, v = tr(o); CTX = null; if (v!=null && v!==o){ p.__ar = (p.__ar || "") + o; n.nodeValue = v; } }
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
