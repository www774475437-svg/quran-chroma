/* القرآن كروما — 2026.12.105: إشعارات الجوال المجمّعة (المتابعون كل 4 ساعات، والإعجابات مرة في اليوم، وجديد من تتابعهم لمن غاب).
   الهاتف يعطي رمزه، والخادم quran-align (/push/reg) يحفظه ويرسل. لا يعمل في الموقع ولا في نسخة قديمة من التطبيق (لا رمز فيها). */
const PUSH = (function(){
  const W = "https://quran-align.www774475437.workers.dev/push/reg", KI = "qc_pid", KR = "qc_preg", KS = "qc_pon";
  const LS = (k, d)=>{ try{ return JSON.parse(localStorage.getItem(k)) ?? d; }catch(e){ return d; } }, SV = (k, v)=>{ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} };
  const ios = ()=> !!(window.webkit && webkit.messageHandlers && webkit.messageHandlers.qc), and = ()=> !!(window.QCBridge && QCBridge.pushToken);
  const T = v=>{ try{ return window.TX ? window.TX(v) : v; }catch(e){ return v; } };
  let tok = "", busy = false, wait = null, bad = 0;
  function pid(){ let i = LS(KI, ""); if (!/^[a-f0-9]{32}$/.test(i)){ i = [...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2, "0")).join(""); SV(KI, i); } return i; }
  const prefs = ()=> Object.assign({f:1, l:1, w:1}, LS(KS, {}));
  window.qcPushToken = t=>{ tok = String(t||""); if (wait){ const w = wait; wait = null; w(tok); } };
  async function token(){
    if (tok) return tok;
    if (ios()){ try{ const r = webkit.messageHandlers.qc.postMessage({op:"pushToken"}); const t = r && r.then ? await r : ""; tok = typeof t==="string" ? t : ""; }catch(e){ tok = ""; } return tok; }
    if (and()) return await new Promise(res=>{ wait = res; try{ QCBridge.pushToken(); }catch(e){ wait = null; res(""); } setTimeout(()=>{ if (wait===res){ wait = null; res(""); } }, 15000); });
    return "";
  }
  const lang = ()=>{ try{ return localStorage.getItem("qc_lang") || "ar"; }catch(e){ return "ar"; } };
  function texts(){
    if (/^ar/.test(lang())) return {};
    return {f:T("متابعون جدد: {n}"), l:T("إعجابات جديدة: {n}"), u:T("من استعمل قالبك: {n}"), p:T("{a} نشر مقطعاً جديداً"), n:T("قالب جديد تصمّم به"), n2:T("افتح التطبيق واصنع مقطعك وانشره."), h:T("افتح التطبيق لترى التفاصيل.")};
  }
  /* يُستدعى عند فتح التطبيق وبعد الدخول والخروج وعند تغيير الاختيارات. الخادم يعدّ آخر نداء آخرَ دخول */
  async function reg(force){
    if (busy || !(ios() || and())) return; busy = true;
    try{
      const on = !window.NOTES || NOTES.on(), last = LS(KR, null), p = prefs();
      if (!on || !(p.f || p.l || p.w)){ if (last && !last.off){ const r = await fetch(W, {method:"POST", body:JSON.stringify({id:pid(), off:1})}); if (r.ok) SV(KR, {off:1}); } busy = false; return; }
      const t = await token(); if (!t){ busy = false; return; }
      const row = document.getElementById("pushRow"); if (row) row.hidden = false;
      const F = window.QCFB, u = F && F.user, body = JSON.stringify({id:pid(), t, p:ios() ? "ios" : "android", lang:lang(), tz:-new Date().getTimezoneOffset(), on:p, tx:texts()}), sg = body+"|"+(u ? u.uid : "");
      if (!force && last && last.sg===sg && Date.now() - last.at < 20*60000){ busy = false; return; }
      const h = {}; if (u) try{ h.authorization = "Bearer "+await u.getIdToken(); }catch(e){}
      const r = await fetch(W, {method:"POST", headers:h, body}); if (r.ok){ SV(KR, {sg, at:Date.now()}); bad = 0; } else if (++bad < 3) setTimeout(()=>reg(true), 60000*bad);
    }catch(e){ if (++bad < 3) setTimeout(()=>reg(true), 60000*bad); }
    busy = false;
  }
  /* ماذا يصلني؟ */
  function panel(){
    const p = prefs();
    const bx = GLASS15.open('<div class="g15H">ماذا يصلك؟</div>'
      + sw15("f", "المتابعون الجدد", "إشعار واحد كل 4 ساعات على الأكثر", !!p.f)
      + sw15("l", "الإعجابات واستعمال قوالبك", "إشعار واحد في اليوم", !!p.l)
      + sw15("w", "جديد من تتابعهم", "إذا غبت عن التطبيق يوماً أو أكثر", !!p.w)
      + '<p class="d15P" style="margin-top:12px">لا يصلك شيء في الليل.</p><button type="button" class="btn primary r15Y pTry">جرّب إشعاراً الآن</button>', {center:true});
    bx.querySelector(".pTry").onclick = async e=>{
      const b = e.currentTarget; b.disabled = true;
      try{
        if (!tok && window.NOTES) await NOTES.ask(); await reg(true); if (!LS(KR, null) || LS(KR, {}).off){ tipToast("اسمح بالإشعارات من إعدادات الهاتف أولاً"); b.disabled = false; return; }
        const r = await fetch(W.replace("/reg", "/test"), {method:"POST", body:JSON.stringify({id:pid(), t:T("القرآن كروما"), b:T("الإشعارات تعمل على هاتفك.")})});
        tipToast(r.ok ? "أُرسل، يصلك خلال ثوانٍ" : r.status===429 ? "جرّبت كثيراً اليوم، أعد غداً" : "لم يُرسل الإشعار، أعد المحاولة بعد قليل");
      }catch(x){ tipToast("تحقق من الإنترنت"); }
      b.disabled = false;
    };
    bx.querySelectorAll(".s15").forEach(b=> b.onclick = ()=>{ const q = prefs(), k = b.dataset.k; q[k] = q[k] ? 0 : 1; SV(KS, q); setSw15(b, !!q[k]); try{ hap("select"); }catch(e){} clearTimeout(panel.t); panel.t = setTimeout(()=>reg(true), 900); });
  }
  const supported = ()=> !!tok || !!LS(KR, null);
  /* فتح ما في الإشعار: b = صفحة الإشعارات، v_<المقطع> */
  function open(id){
    const F = ()=> window.QCFB; let n = 0;
    const run = async ()=>{
      if (!F() || !F().authKnown){ if (++n < 60) setTimeout(run, 250); return; }
      showTab("p-reels");
      if (id==="bell"){ NTF.open(); return; }
      try{ const v = await F().videoById(id.slice(2)); if (v && !v.hidden) VIEW1.open(v); }catch(e){}
    };
    run();
  }
  if (window.NOTES){
    const _g = NOTES.go; let lastO = "";
    const go2 = id=>{ id = String(id||""); if (id==="bell" || /^v_[A-Za-z0-9]{6,38}$/.test(id)){ if (id===lastO) return; lastO = id; setTimeout(()=>{ lastO = ""; }, 4000); try{ if (window.INTRO8 && INTRO8.isOpen) INTRO8.close && INTRO8.close(); }catch(e){} try{ qcClosePages(); }catch(e){} return open(id); }
      if (id==="reels"){ try{ qcClosePages(); }catch(e){} return showTab("p-reels"); } return _g(id); };
    NOTES.go = go2;
    const _qa = window.qcAction; window.qcAction = function(a){ const s = String(a||""); if (/^note_(bell|reels|v_)/.test(s)) return go2(s.slice(5)); return _qa && _qa.apply(this, arguments); };
    const _set = NOTES.set; NOTES.set = v=>{ _set(v); setTimeout(()=>reg(true), 400); };
    const _ask = NOTES.ask; NOTES.ask = async ()=>{ const r = await _ask(); setTimeout(()=>reg(true), 1500); return r; };
  }
  window.addEventListener("qcfb", ()=> setTimeout(()=>reg(false), 2500));
  document.addEventListener("visibilitychange", ()=>{ if (!document.hidden) setTimeout(()=>reg(false), 1500); });
  setTimeout(()=>reg(false), 12000);
  return {reg, panel, prefs, open, supported};
})();
window.PUSH = PUSH;
