/* i18n-more.js — حزمة لغة المستخدم من محرّك الترجمة (طلبه 2026-12-22: «أغلب لغات العالم… وما لا ترجمة له يكون بالإنجليزية»).
   كل لغة غير العربية والإنجليزية تُنزَّل حزمتها وحدها من المحرّك (cloudflare/align/worker.js، /i18n/chroma/<lang>.json)
   وتُحفظ في الجهاز، فتُطبَّق فوراً عند كل فتح بلا إنترنت. المضمَّن في التطبيق مقدَّم على الحزمة، والحزمة تملأ ما نقص.
   يُحمَّل بعد i18n-app-data.js وقبل i18n-app.js. */
(function(){
"use strict";
const I = window.I18N, D = window.I18N_APP;
if (!I || !D) return;
const API = "https://quran-align.www774475437.workers.dev/i18n/chroma/";
const KEY = c => "qc_i18n_" + c;
/* بصمة العبارة العربية: FNV-1a على وحدات UTF-16، كما في tools/i18n/build.py تماماً */
function fnv(s){ let h = 0x811c9dc5; for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); }
function read(c){ try{ const o = JSON.parse(localStorage.getItem(KEY(c)) || "null"); return o && Array.isArray(o.p) ? o : null; }catch(e){ return null; } }
function write(c, o){
  const s = JSON.stringify(o);
  try{ localStorage.setItem(KEY(c), s); return true; }catch(e){}
  // امتلأت الذاكرة: تُحذف حزم اللغات الأخرى ثم يُعاد
  try{ Object.keys(localStorage).filter(k=>k.indexOf("qc_i18n_")===0 && k!==KEY(c)).forEach(k=>localStorage.removeItem(k)); localStorage.setItem(KEY(c), s); return true; }catch(e){ return false; }
}
/* تطبيق الحزمة على بيانات الترجمة قبل أن يقرأها i18n-app.js */
function apply(c, pack){
  const T = {}, K = {};
  for (const piece of pack){ if (!piece || !piece.t) continue; Object.assign(piece.s==="keys" ? K : T, piece.t); }
  const base = D.langs[c] || [];
  D.langs[c] = D.ar.map((a, i)=> base[i] || T[fnv(a)] || null);
  const ID = window.I18N_DATA = window.I18N_DATA || {};
  ID[c] = Object.assign({}, K, ID[c] || {});
  return Object.keys(T).length + Object.keys(K).length;
}
/* تنزيل حزمة لغة وحفظها. يعيد عدد ما فيها (0 = لا شيء بعد) */
async function load(c, ms){
  if (c==="ar" || c==="en") return 0;
  const ctl = new AbortController(), tm = setTimeout(()=>ctl.abort(), ms || 12000);
  try{
    const r = await fetch(API + encodeURIComponent(c) + ".json", {signal:ctl.signal, cache:"no-store"});
    if (!r.ok) return 0;
    const p = await r.json(); if (!Array.isArray(p)) return 0;
    let n = 0; for (const x of p) if (x && x.t) n += Object.keys(x.t).length;
    const old = read(c);
    if (n || !old) write(c, {p, n, at:Date.now(), done:r.headers.get("x-i18n-done")==="1", total:D.ar.length});
    return n;
  }catch(e){ return 0; } finally { clearTimeout(tm); }
}
const L = I.lang;
let had = 0;
if (L!=="ar" && L!=="en"){
  const c = read(L);
  if (c){ try{ had = apply(L, c.p); }catch(e){} }
  /* تحديث في الخلفية: أول مرة فوراً، والناقصة كل ست ساعات، والكاملة كل ثلاثة أيام أو حين تزيد عبارات التطبيق */
  const age = c ? Date.now() - (c.at || 0) : Infinity;
  const due = !c || (!c.done && age > 6*3600*1000) || age > 3*86400*1000 || (c.total || 0) !== D.ar.length;
  if (due && navigator.onLine !== false){
    let touched = false; const mark = ()=>{ touched = true; };
    window.addEventListener("pointerdown", mark, {once:true, capture:true});
    setTimeout(async ()=>{
      const n = await load(L);
      // أول فتح بلغة لم تُحفظ حزمتها: إن وصلت سريعاً وقبل أن يلمس الشاشة أُعيد الفتح مرة واحدة ليراها بلغته
      let again = false; try{ again = !sessionStorage.getItem("qc_i18n_rl"); }catch(e){}
      if (n && !had && !touched && again && performance.now() < 9000){ try{ sessionStorage.setItem("qc_i18n_rl", "1"); }catch(e){} location.reload(); }
    }, c ? 5000 : 300);
  }
}
/* نسبة ما تُرجم من كل لغة (لقائمة اللغات) */
let stAt = 0, stVal = null;
async function status(){
  if (stVal && Date.now() - stAt < 60000) return stVal;
  try{ const ctl = new AbortController(); setTimeout(()=>ctl.abort(), 6000); const r = await fetch(API + "status", {signal:ctl.signal}); if (r.ok){ stVal = (await r.json()).langs || null; stAt = Date.now(); } }catch(e){}
  return stVal;
}
/* «الإنجليزية أولاً، ثم لغته»: ترتيب قائمة الترجمات في المحرر */
function orderTrans(){
  const sel = document.getElementById("transSel"); if (!sel || sel.__ord) return; sel.__ord = 1;
  const mine = [I.device ? I.device() : "", L].filter((c, i, a)=> c && c!=="en" && c!=="ar" && a.indexOf(c)===i);
  if (!mine.length) return;
  const opts = Array.from(sel.options), en = opts.filter(o=>/^en\./.test(o.value)); let after = en[en.length - 1]; if (!after) return;
  const cur = sel.value;
  for (const c of mine){ const b = c==="zht" ? "zh" : c==="kmr" ? "ku" : c; for (const o of opts.filter(o=>o.value.split(".")[0]===b)){ after.after(o); after = o; } }
  sel.value = cur;
}
if (document.readyState==="loading") document.addEventListener("DOMContentLoaded", orderTrans); else orderTrans();
window.I18N_PACK = {load, status, fnv};
})();
