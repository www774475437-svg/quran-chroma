/* القرآن كروما — اسم السورة واسم القارئ على الفيديو، والمشاهدة مثل «تبيان القرآن» (ديسمبر ٢٠٢٦) */
(function(){
"use strict";
const $q = s => document.querySelector(s);
const redraw = ()=>{ try{ saveSettings(); }catch(e){} try{ if (typeof layoutCache!=="undefined") layoutCache.clear(); }catch(e){} try{ if (!playing) renderStill(); }catch(e){} };

/* ---------- ١) لوحة اسم السورة واسم القارئ ---------- */
const RN_FONTS = [["QC Ruqaa", "الرقعة"], ["Tajawal", "تجوال"], ["Cairo", "القاهرة"], ["Reem Kufi", "الكوفي"], ["Noto Kufi Arabic", "كوفي حديث"], ["Amiri", "الأميري"], ["Noto Naskh Arabic", "النسخ"], ["Lateef", "لطيف"]];
const COLS = ["#ffffff", "#f1d48a", "#ffe500", "#3ee08f", "#9fd3ff", "#e6e6e6", "#000000"];
function paintNames(){
  const c = $q("#namesCard"); if (!c) return;
  c.querySelector('[data-k="sn"]').hidden = !S.showSN;
  c.querySelector('[data-k="rn"]').hidden = !S.showRN;
  for (const k of ["snY", "snS", "rnY", "rnS"]){ const r = $q("#"+k); if (r) r.value = S[k]; }
  const f = $q("#rnF"); if (f) f.value = S.rnF;
  const t = $q("#rnText"); if (t && document.activeElement!==t) t.value = S.rnText || "";
  c.querySelectorAll(".nmCols").forEach(w=>w.querySelectorAll("button").forEach(b=>b.classList.toggle("on", b.dataset.c===S[w.dataset.for])));
}
function initNames(){
  const c = $q("#namesCard"); if (!c || c.dataset.ok) return; c.dataset.ok = "1";
  const f = $q("#rnF"); f.innerHTML = RN_FONTS.map(([v, n])=>'<option value="'+v+'" style="font-family:\''+v+'\'">'+n+'</option>').join("");
  f.onchange = ()=>{ S.rnF = f.value; try{ document.fonts.load('700 40px "'+S.rnF+'"', "ماهر").then(redraw); }catch(e){} redraw(); };
  for (const k of ["snY", "snS", "rnY", "rnS"]){ const r = $q("#"+k); if (r) r.oninput = ()=>{ S[k] = +r.value; redraw(); }; }
  const t = $q("#rnText"); t.oninput = ()=>{ S.rnText = t.value; redraw(); };
  c.querySelectorAll(".nmCols").forEach(w=>{
    w.innerHTML = COLS.map(x=>'<button type="button" data-c="'+x+'" style="background:'+x+'" aria-label="لون"></button>').join("") + '<label class="nmPick"><input type="color"></label>';
    w.querySelectorAll("button").forEach(b=>b.onclick = ()=>{ S[w.dataset.for] = b.dataset.c; paintNames(); redraw(); });
    const p = w.querySelector("input[type=color]"); p.value = S[w.dataset.for] || "#ffffff"; p.oninput = ()=>{ S[w.dataset.for] = p.value; paintNames(); redraw(); };
  });
  c.querySelectorAll("[data-toggle]").forEach(b=>b.addEventListener("click", ()=>setTimeout(paintNames, 0)));
  try{ document.fonts.load('40px "SurahNames"', "\uE001").then(()=>{ if (S.showSN) redraw(); }); }catch(e){}
  paintNames();
}
window.NAMES = {paint:paintNames, init:initNames};
try{ initNames(); }catch(e){}
document.addEventListener("click", e=>{ if (e.target.closest && e.target.closest("[data-toggle]")) setTimeout(paintNames, 0); }, true);
})();
