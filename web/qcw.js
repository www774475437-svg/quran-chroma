/* qcw.js — جسر ساعة أبل (2026-12-22، بطلبه: «تطبيق للساعة للاستماع»).
   تطبيق الساعة يعرض ما يُستمع إليه الآن على الآيفون (السورة والقارئ) ويتحكم فيه:
   تشغيل/إيقاف، السورة التالية والسابقة، ومؤقت النوم.
   الصفحة تخبر التطبيق بالحال (op: "watch") كلما تغيّر، والتطبيق ينفّذ أوامر الساعة بـ QCWATCH.cmd.
   يعمل داخل تطبيق الآيفون فقط؛ في المتصفح والأندرويد لا يرسل شيئاً.
   المشغّلان: RLISTEN (سور القارئ كاملة، qc9.js) و LISTEN (وضع الاستماع في «المقاطع»، qc6.js). */
(function(){
"use strict";
const I = (function(){ try{ return (window.webkit && webkit.messageHandlers && webkit.messageHandlers.qc) || null; }catch(e){ return null; } })();
const rl = ()=>{ try{ return window.RLISTEN && RLISTEN.cur ? RLISTEN : null; }catch(e){ return null; } };
const ls = ()=>{ try{ return typeof LISTEN!=="undefined" && LISTEN.on ? LISTEN : null; }catch(e){ return null; } };
let lastSurah = null; // آخر سورة استُمع إليها: زر التشغيل في الساعة يعيدها بعد الإغلاق

function state(){
  const r = rl(), l = r ? null : ls();
  let title = "", reciter = "", playing = false;
  try{
    if (r){
      const c = r.cur, a = r.el();
      title = "سورة "+SURAH_NAMES[c.s-1]; reciter = String(c.o.short||""); playing = !!(a && !a.paused);
      lastSurah = {o:c.o, s:c.s};
    } else if (l){
      const m = navigator.mediaSession && navigator.mediaSession.metadata, a = l.el && l.el();
      title = String((m && m.title) || "مقطع"); reciter = String((m && m.artist) || ""); playing = !!(a && !a.paused);
    }
  }catch(e){}
  let sleep = 0; try{ const s = SLEEP.left(); sleep = s ? Math.ceil(s/60000) : 0; }catch(e){}
  return {has: !!(r || l), title, reciter, playing, sleep};
}

let sent = "";
function push(){
  if (!I) return;
  const s = state(), j = JSON.stringify(s); if (j===sent) return; sent = j;
  try{ const p = I.postMessage({op:"watch", s}); if (p && p.catch) p.catch(()=>{}); }catch(e){}
}

function cmd(c, n){
  const r = rl(), l = r ? null : ls();
  try{
    if (c==="toggle"){
      const a = r ? r.el() : (l && l.el && l.el());
      if (a && (r || l)){ if (a.paused){ const p = a.play(); if (p && p.catch) p.catch(()=>{}); } else a.pause(); }
      else if (lastSurah && window.RLISTEN) RLISTEN.play(lastSurah.o, lastSurah.s);
    }
    else if (c==="next"){ if (r) r.next(); else if (l && l.next) l.next(); }
    else if (c==="previous"){ if (r){ if (r.cur.s > 1) r.play(r.cur.o, r.cur.s - 1); } else if (l && l.prev) l.prev(); }
    else if (c==="sleep"){ SLEEP.set(Math.max(0, Math.min(180, Math.round(+n||0)))); }
  }catch(e){}
  setTimeout(push, 250); setTimeout(push, 1500);
}

window.QCWATCH = {state, cmd, push};
if (I){ setInterval(push, 1500); document.addEventListener("visibilitychange", push); }
})();
