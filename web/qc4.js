/* القرآن كروما — 5.8: المنتدى (كما في «منتقيات الشعر»)، جرس الإشعارات في الصفحة الأولى، بطاقة المطوّر، اسم التطبيق في المقطع.
   التخزين كما هناك:
     forum/state        من يكتب، الفاصل، القواعد، الرسالة المثبّتة، المحظورون، الحدود
     forum/d<يوم>_<ج>   رسائل اليوم (جزء جديد بعد ١٥٠ رسالة)
     forum/recent       آخر الرسائل (نحو مئة): يُقرأ مرة عند فتح المنتدى
     forum/pending      رسائل من وُضعوا تحت المراقبة، تنتظر مشرفاً
     forum/sus          نسخ الرسائل المشكوك فيها والبلاغات
     forum/log          كل تنبيه وتجميد وحظر وحذف ورفض
     forum/staff        علامات «مخالف» (للإشراف فقط)
     forum_notes/<uid>  ما يخص عضواً واحداً: الإنذارات، التجميد، الرسائل الخاصة، المراقبة
     fpics/<id>         صورة أرسلها المطوّر أو مشرف مأذون */
(function(){
"use strict";
const $q = (s, r)=> (r || document).querySelector(s);
const esc = t => String(t==null ? "" : t).replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const FB = ()=> window.QCFB || null;
const ar = n => (typeof toAr==="function" ? toAr(n) : String(n));
const toast = m => { try{ tipToast(m); }catch(e){} };
const tap = k => { try{ hap(k || "tap"); }catch(e){} };
const NOW = ()=> Date.now(), DAY = 86400000, today = ()=> Math.floor(NOW()/DAY);
const jl = (k, d)=>{ try{ const v = JSON.parse(localStorage.getItem(k) || "null"); return v==null ? d : v; }catch(e){ return d; } }, js = (k, v)=>{ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} };
const I = p => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';
const IC = {
  bell:'<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 20.5a2.2 2.2 0 0 0 4 0"/>',
  chat:'<path d="M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H11l-4.5 3.5v-3.5a2 2 0 0 1-2-2z"/>',
  send:'<path d="M20.5 3.5 10 14M20.5 3.5l-6.5 17-3.8-7.2L3 9.5z"/>',
  img:'<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="m4.5 17 4.5-4 4 3.5 2.5-2 4 3.5"/>',
  x:'<path d="M6 6l12 12M18 6 6 18"/>', more:'<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', shield:'<path d="M12 3l7 3v5.5c0 4.4-2.9 8.1-7 9.5-4.1-1.4-7-5.1-7-9.5V6z"/>',
  pin:'<path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/>', reply:'<path d="M9 7 4 12l5 5M4.5 12H14a6 6 0 0 1 6 6"/>'
};

/* ================================ المنتدى ================================ */
const FORUM = (function(){
  const KEEP = 30, PER = 150, RECENT = 100;
  let state = {}, notes = {}, staffDoc = {}, msgs = new Map(), partOf = new Map(), oldest = today(), loaded = false, blocked = false, unwatch = null, page = null, reply = null, search = "", unread = 0;
  const f = ()=> FB(), me = ()=>{ const x = f(); return x && x.user ? x.user.uid : ""; };
  const isDev = ()=>{ const x = f(); return !!(x && x.isAdmin && x.isAdmin()); };
  const isMod = ()=>{ const x = f(); return !!(x && x.can && x.can("forum")); };
  const canPic = ()=>{ const x = f(); return !!(x && x.can && (x.can("fmedia") || x.can("forum"))); };
  const N = v => typeof v==="number" ? v : 0;
  const who = ()=>{ const w = String(state.who || "dev"); return (w!=="dev" && N(state.openUntil) <= NOW()) ? "dev" : w; };
  const open = ()=> who()!=="dev";
  const visible = ()=> isMod() || (!!state.who && state.hidden!==true);   // لا يظهر لأحد حتى يفتحه المطوّر أول مرة ثم يُظهره
  const DEF_RULES = "1. الكلام بأدب واحترام، فلا سبّ ولا سخرية من أحد.\n2. موضوع المنتدى القرآن وتلاوته وتصميم مقاطعه وما يخص التطبيق.\n3. لا يُتكلَّم في تفسير آية أو حكم شرعي بغير علم، ومن نقل فلينسب إلى مصدره.\n4. لا يُنشر ما يخالف الشرع، ولا موسيقى ولا صور ذوات الأرواح.\n5. من نشر رابطاً خارجياً أو رقم هاتفه حُظر.\n6. لا إعلانات، ولا يُطلب مال ولا تبرعات.\n7. لا جدال ولا خصومات، ومن اختلف مع أخيه فبالحسنى.\n8. لا تكرّر الرسالة الواحدة.\n9. لا تُنشر معلومات شخصية، لا لك ولا لغيرك.\n10. من رأى مخالفة فليضغط «بلاغ» ولا يردّ عليها بنفسه.\n11. قرار المشرف يُحترم، ومن عنده اعتراض فليراسل المطوّر.\n12. من خالف نُبّه، فإن عاد أُوقف، فإن عاد حُظر.";
  const rules = ()=> String(state.rules || DEF_RULES);

  /* نظرة خفيفة عند فتح التطبيق: حالة المنتدى فقط (قراءة واحدة كل ثلاث ساعات على الأكثر) */
  async function peek(force){
    const x = f(); if (!x || !x.fGet) return;
    const c = jl("qc_fstate", null);
    if (!force && c && NOW() - c.at < 3*3600000){ state = c.s || {}; unread = page ? 0 : newSince(c.r); paintChip(); return; }
    let rc = [];
    try{ state = (await x.fGet("state")) || {}; blocked = false; }catch(e){ blocked = true; }
    // عدد الرسائل الجديدة على الزر: قراءة واحدة لسجل «آخر الرسائل» مع الحالة (كل ثلاث ساعات على الأكثر)، وتُحفظ أوقاتها وحدها
    if (!blocked && visible() && badgeOn()){ try{ const d = await x.fGet("recent"); rc = ((d && d.msgs) || []).filter(m=>m && m.uid!==me()).map(m=>[N(m.at), m.uid]); }catch(e){} }
    if (!blocked) js("qc_fstate", {at:NOW(), s:state, r:rc});
    unread = page ? 0 : newSince(rc);
    paintChip();
  }
  const badgeOn = ()=> jl("qc_fbadge", 1)!==0;
  function newSince(r){ if (!badgeOn() || !Array.isArray(r)) return 0; const seen = jl("qc_fseen", 0) || 0, bl = new Set(blockedBy().map(z=>z.uid)); if (!seen) return 0; return r.filter(z=>z[0] > seen && !bl.has(z[1])).length; }
  function seenNow(){ js("qc_fseen", NOW()); unread = 0; paintChip(); }
  function paintChip(){ document.querySelectorAll(".fChip").forEach(b=>{ b.hidden = !visible() || blocked; b.classList.toggle("on", open());
    let n = b.querySelector(".fN"); if (!n){ n = document.createElement("i"); n.className = "fN"; b.appendChild(n); }
    n.hidden = !(unread > 0); n.textContent = unread > 99 ? "+"+ar(99) : ar(unread); b.setAttribute("aria-label", unread > 0 ? "المنتدى، "+ar(unread)+" رسالة جديدة" : "المنتدى"); }); }

  function put(list, part){ for (const m of list || []){ if (!m || !m.id) continue; if (N(m.at) < NOW() - KEEP*DAY) continue; msgs.set(m.id, m); if (part!=null) partOf.set(m.id, part); } }
  const dayOf = m => Math.floor(N(m.at)/DAY);
  const all = ()=> [...msgs.values()].sort((a, b)=>N(a.at) - N(b.at));
  const blockedBy = ()=> jl("qc_fblock", []);
  const shown = ()=>{ const bl = new Set(blockedBy().map(x=>x.uid)); let L = all().filter(m=>!bl.has(m.uid)); if (search){ const s = search.trim(); L = L.filter(m=>String(m.text||"").includes(s) || String(m.name||"").includes(s)); } return L; };
  const myToday = ()=> all().filter(m=>m.uid===me() && dayOf(m)===today()).length;
  const todayCount = ()=> all().filter(m=>dayOf(m)===today()).length;

  const lim = (p, ms)=> Promise.race([p, new Promise((_, no)=>setTimeout(()=>no(new Error("timeout")), ms))]);
  /* المحفوظ يظهر فوراً، ثم يُحدَّث. وإن تأخرت الشبكة 12 ثانية ظهر زر «أعد المحاولة» بدل «يحمّل…» إلى ما لا نهاية */
  function fromCache(){ const c = jl("qc_fmsgs", null); if (!Array.isArray(c) || !c.length) return false; put(c); const s = jl("qc_fstate", null); if (s && s.s) state = s.s; return true; }
  let late = false;
  async function load(){
    const x = f(); if (!x) return;
    try{
      late = false;
      const [st, rc] = await lim(Promise.all([x.fGet("state"), x.fGet("recent")]), 12000);
      state = st || {}; js("qc_fstate", {at:NOW(), s:state}); blocked = false;
      put(rc && rc.msgs); loaded = true; js("qc_fmsgs", all().slice(-60));
      // ما بقي لا يوقف ظهور الرسائل
      if (me()) x.fNotes(me()).then(n=>{ notes = n || {}; paintBar(); showNotes(); }).catch(()=>{});
      if (isMod()){ x.fGet("staff").then(d=>{ staffDoc = d || {}; paint(false); }).catch(()=>{}); tidy(rc); }
      if (isDev() && !st) x.fSet("state", {who:"dev", openUntil:0, auto:true, gap:30, dayLimit:0, rulesV:1, hidden:true}).catch(()=>{});
      if (isDev()) for (const id of ["pending", "sus", "log", "staff"]) x.fGet(id).then(d=>{ if (!d) x.fSet(id, id==="staff" ? {flag:{}} : {msgs:[]}); }).catch(()=>{});
    }catch(e){ if (/permission|insufficient/i.test(String(e && (e.code || e.message)))) blocked = true; else late = true; }
    const l = all(); oldest = l.length ? Math.min(today(), dayOf(l[0])) : today();
    watch(); paintChip();
  }
  /* المشرف يرتّب عند الفتح: سجل «آخر الرسائل» لا يزيد على مئة، وما مضى عليه ثلاثون يوماً يُحذف (مرة في اليوم) */
  function tidy(rc){
    const x = f();
    try{ const L = (rc && rc.msgs) || []; if (L.length > RECENT + 30) x.fSet("recent", {msgs:L.slice().sort((a, b)=>N(a.at) - N(b.at)).slice(-RECENT)}).catch(()=>{}); }catch(e){}
    if (jl("qc_ftidy", 0)!==today()){ js("qc_ftidy", today()); for (const k of [0, 1]) x.fDel("d"+(today() - KEEP - 1)+"_"+k).catch(()=>{}); }
  }
  function watch(){
    if (unwatch){ try{ unwatch(); }catch(e){} unwatch = null; }
    const x = f(); if (!x || !page) return;
    const part = Math.floor(todayCount()/PER);
    unwatch = x.fWatch("d"+today()+"_"+part, d=>{ if (!d) return; const before = msgs.size; const ids = new Set((d.msgs || []).map(m=>m.id)); for (const [id, m] of msgs) if (dayOf(m)===today() && partOf.get(id)===part && !ids.has(id)) msgs.delete(id); put(d.msgs, part); if (msgs.size!==before || true) paint(true); });
  }
  async function older(){
    const x = f(); let got = 0;
    for (let i = 0; i < 6 && oldest > today() - KEEP; i++){
      oldest--; try{ for (let k = 0; k < 3; k++){ const d = await x.fGet("d"+oldest+"_"+k); if (!d || !(d.msgs || []).length) break; const b = msgs.size; put(d.msgs, k); got += msgs.size - b; if (d.msgs.length < PER) break; } }catch(e){}
      if (got) break;
    }
    if (!got) toast(oldest <= today() - KEEP ? "لا أقدم من ذلك: تُحفظ رسائل ثلاثين يوماً فقط." : "لا رسائل أقدم.");
    paint(false);
  }

  /* لماذا لا يستطيع هذا الحساب الإرسال الآن؟ أو null إن استطاع */
  function cannot(){
    const x = f(); if (!x || !x.user) return "ادخل بحسابك لتكتب.";
    if (state.maint && !isMod()) return String(state.maintMsg || "نرتّب بعض الأشياء، ونعود قريباً إن شاء الله.");
    if (isMod()) return null;
    if ((state.banned || []).includes(me())) return "حُظرتَ من الكتابة في المنتدى. إن رأيت أن ذلك خطأ فراسل المطوّر.";
    if (!open()) return "الكتابة في المنتدى مغلقة الآن.";
    if (who()!=="all") return "الكتابة الآن للمشرفين فقط.";
    if (N(notes.frozenUntil) > NOW()) return "حسابك مجمَّد في المنتدى، ويُرفع بعد "+left(N(notes.frozenUntil) - NOW())+".";
    const nd = N(state.newbieDays); if (nd > 0){ let born = 0; try{ born = Date.parse(x.user.metadata.creationTime) || 0; }catch(e){} if (born && NOW() - born < nd*DAY) return "العضو الجديد يقرأ فقط في أيامه الأولى ("+ar(nd)+" يوم)، ثم تنفتح له الكتابة."; }
    if (state.roOn){ const h = new Date().getHours(), a = N(state.roFrom), b = state.roTo==null ? 6 : N(state.roTo); const inside = a <= b ? (h >= a && h < b) : (h >= a || h < b); if (inside) return "المنتدى للقراءة فقط من "+ar(a)+":00 إلى "+ar(b)+":00، ثم تنفتح الكتابة."; }
    const lim = limitOf(me()); if (lim > 0 && myToday() >= lim) return "بلغتَ حدّ اليوم: "+ar(lim)+" رسالة. اكتب غداً إن شاء الله.";
    return null;
  }
  const limitOf = u => { const l = (state.limits || {})[u]; return l!=null ? N(l) : N(state.dayLimit); };
  const left = ms => ms >= 2*DAY ? ar(Math.ceil(ms/DAY))+" أيام" : ms >= 3600000 ? ar(Math.ceil(ms/3600000))+" ساعة" : ar(Math.max(1, Math.ceil(ms/60000)))+" دقيقة";
  const waitLeft = ()=>{ if (isMod()) return 0; const g = N(state.gap); if (!g) return 0; const last = jl("qc_flast_"+me(), 0); return Math.max(0, Math.ceil((last + g*1000 - NOW())/1000)); };
  /* رابط خارج التطبيق أو رقم هاتف: لا يُرسلان أبداً */
  const LINK = /(https?:\/\/|www\.|[a-z0-9-]+\.(com|net|org|me|io|co|app|ly|tv|info|xyz)\b|t\.me|wa\.me)/i, PHONE = /(\+|00)\s?\d[\d\s-]{7,}|\b\d{9,}\b|[٠-٩]{9,}/;
  const forbidden = t => LINK.test(t) || PHONE.test(t);
  const doubt = t => { if (/\d{6,}|[٠-٩]{6,}/.test(t)) return "فيها رقم طويل"; const w = String(state.words || "").split(/[,،]/).map(x=>x.trim()).filter(Boolean).find(w=>t.includes(w)); return w ? "فيها كلمة من القائمة: "+w : null; };

  function build(text, pic){
    const x = f(), u = x.user; let num = ""; try{ num = String(PROF.id || ""); }catch(e){}
    const m = {id:NOW().toString(36)+Math.random().toString(36).slice(2, 7), uid:u.uid, name:String(u.displayName || "مستخدم").slice(0, 40), num, role:isDev() ? "dev" : isMod() ? "mod" : "", text:String(text||"").slice(0, 500), at:NOW()};
    if (reply) m.re = {id:reply.id, name:String(reply.name||"").slice(0, 40), text:String(reply.text||(reply.pic ? "صورة" : "")).slice(0, 80)};
    if (pic) m.pic = pic;
    return m;
  }
  async function send(text, pic){
    const x = f(); text = String(text||"").trim();
    if (!text && !pic) return "اكتب رسالتك.";
    if (text.length > 500) return "الرسالة طويلة: خمسمئة حرف على الأكثر.";
    const no = cannot(); if (no) return no;
    const w = waitLeft(); if (w > 0) return "انتظر "+ar(w)+" ثانية ثم أرسل.";
    if (!isMod() && forbidden(text)) return await strike();
    const m = build(text, pic);
    try{
      if (!isMod() && notes.review===true){ await x.fPushU("pending", m); js("qc_flast_"+me(), NOW()); return "رسالتك تنتظر موافقة المشرف."; }
      const part = Math.floor(todayCount()/PER);
      await x.fPush("d"+today()+"_"+part, m);
      x.fPush("recent", m).catch(()=>{});
      js("qc_flast_"+me(), NOW()); put([m], part);
      const why = isMod() ? null : doubt(text); if (why) x.fPushU("sus", Object.assign({why}, m)).catch(()=>{});
      reply = null; paint(true); return null;
    }catch(e){
      try{ state = (await x.fGet("state")) || state; }catch(_){}
      return cannot() || "تعذّر الإرسال. تحقّق من الإنترنت.";
    }
  }
  /* أرسل رابطاً أو رقماً: المرة الأولى تنبيه، والثانية تجميد خمس ساعات */
  async function strike(){
    const x = f(), n = N(notes.strikes) + 1, freeze = n >= 2, until = freeze ? NOW() + 5*3600000 : N(notes.frozenUntil);
    const note = freeze ? "جُمِّد حسابك في المنتدى خمس ساعات لتكرار إرسال رابط خارجي أو رقم هاتف. إن تكرر ذلك فقد تُحظر." : "خالفتَ قواعد المنتدى بإرسال رابط خارجي أو رقم هاتف، فلم تُرسل رسالتك. إن كررتَ ذلك جُمِّد حسابك.";
    notes = Object.assign({}, notes, {strikes:n, frozenUntil:until});
    try{ await x.fNotesSet(me(), {strikes:n, frozenUntil:until, name:x.user.displayName || ""}); }catch(e){}
    log(freeze ? "تجميد تلقائي 5 ساعات" : "تنبيه تلقائي", me(), x.user.displayName, "رابط أو رقم هاتف");
    return note;
  }
  function log(act, uid, name, why){ const x = f(); try{ x.fPushU("log", {at:NOW(), by:me(), byName:(x.user && x.user.displayName) || "", act, uid:uid||"", name:name||"", why:String(why||"").slice(0, 200)}).catch(()=>{}); }catch(e){} }
  async function remove(m, why){
    const x = f(), part = partOf.get(m.id);
    try{
      const ids = part!=null ? ["d"+dayOf(m)+"_"+part] : [0, 1, 2].map(k=>"d"+dayOf(m)+"_"+k);
      for (const id of ids) await x.fPull(id, raw(m)).catch(()=>{});
      await x.fPull("recent", raw(m)).catch(()=>{});
      msgs.delete(m.id); paint(false);
      if (m.uid!==me()){ log("حذف رسالة", m.uid, m.name, (why||"")+" — «"+String(m.text||"").slice(0, 80)+"»"); try{ x.log && x.log("منتدى: حذف رسالة", m.name, {why:why||""}); }catch(e){} }
      return true;
    }catch(e){ return false; }
  }
  const raw = m => m;   // الرسالة تُحفظ كما جاءت من الخادم، فتُحذف بمطابقتها

  /* ------------------------------ الصفحة ------------------------------ */
  function openPage(){
    const x = f(); if (!x || !x.fGet){ toast("المنتدى يحتاج الإنترنت"); return; }
    PAGE2.open("المنتدى", r=>{
      page = r; r.pg.classList.add("fPage"); seenNow();
      r.act.innerHTML = '<button type="button" class="fMenuB" aria-label="المزيد">'+I(IC.more)+'</button>'; r.act.firstChild.onclick = menu;
      r.body.innerHTML = '<div class="fTop"></div><div class="fList"><div class="hint" style="text-align:center;padding:30px 0">يحمّل…</div></div>'
        + '<div class="fBar"><div class="fRe" hidden></div><div class="fIn"><button type="button" class="fPic" aria-label="أرسل صورة" hidden>'+I(IC.img)+'</button><textarea rows="1" maxlength="500" placeholder="اكتب رسالتك"></textarea><button type="button" class="fSend" aria-label="إرسال">'+I(IC.send)+'</button></div><div class="fWhy" hidden></div></div>';
      const ta = $q("textarea", r.body); ta.value = jl("qc_fdraft", "") || "";
      ta.addEventListener("input", ()=>{ js("qc_fdraft", ta.value); ta.style.height = "auto"; ta.style.height = Math.min(120, ta.scrollHeight)+"px"; });
      $q(".fSend", r.body).onclick = async ()=>{ const t = ta.value; if (!rulesOk()) return; const b = $q(".fSend", r.body); b.disabled = true; const res = await send(t); b.disabled = false; if (res){ toast(res); if (/تنتظر موافقة/.test(res)){ ta.value = ""; js("qc_fdraft", ""); } } else { ta.value = ""; ta.style.height = "auto"; js("qc_fdraft", ""); tap("success"); } paintBar(); };
      $q(".fPic", r.body).onclick = sendPic;
      if (fromCache()) paint(true);
      load().then(()=>paint(true));
    }, {onClose:()=>{ page = null; seenNow(); if (unwatch){ try{ unwatch(); }catch(e){} unwatch = null; } }});
  }
  function rulesOk(){
    if (isMod()) return true; const v = N(state.rulesV) || 1; if (jl("qc_frules", 0)===v) return true;
    showRules(true); return false;
  }
  function showRules(ask){
    PAGE2.open("قواعد المنتدى", r=>{
      r.body.innerHTML = '<div class="setGroup" style="padding:16px 18px;white-space:pre-wrap;line-height:2;font-size:14.5px">'+esc(rules())+'</div><div class="hint" style="margin:12px 6px">تكتب في المنتدى باسمك ورقمك الشخصي.</div>'+(ask ? '<button type="button" class="btn primary" style="width:100%;margin-top:6px">أوافق عليها</button>' : '');
      const b = $q(".btn", r.body); if (b) b.onclick = ()=>{ js("qc_frules", N(state.rulesV) || 1); tap("success"); r.close(); };
    });
  }
  /* ملاحظات الإشراف الخاصة: تُعرض مرة لصاحبها وحده */
  function showNotes(){
    const L = (notes.notes || []).filter(n=>N(n.at) > N(notes.seen)); if (!L.length) return;
    ACT.open([], "رسالة خاصة من الإشراف\n\n"+L.map(n=>n.t).join("\n\n"));
    try{ f().fNotesSet(me(), {seen:NOW()}); notes.seen = NOW(); }catch(e){}
  }
  function paintBar(){
    if (!page) return; const b = page.body, no = cannot(), why = $q(".fWhy", b), inn = $q(".fIn", b), re = $q(".fRe", b);
    why.hidden = !no; why.textContent = no || "";
    { const x = f(), out = !x || !x.user; why.onclick = out ? ()=>WELC.open("ادخل بحسابك لتكتب في المنتدى.") : null; why.style.cursor = out ? "pointer" : ""; if (out) why.textContent = "ادخل بحسابك لتكتب — اضغط هنا"; } inn.style.display = no ? "none" : "";
    $q(".fPic", b).hidden = !canPic();
    re.hidden = !reply; if (reply){ re.innerHTML = I(IC.reply)+'<span>ردّ على <b>'+esc(reply.name)+'</b>: '+esc(String(reply.text||"صورة").slice(0, 60))+'</span><button type="button" aria-label="إلغاء">'+I(IC.x)+'</button>'; $q("button", re).onclick = ()=>{ reply = null; paintBar(); }; }
  }
  const tm = t => { const d = new Date(t); return ar(String(d.getHours()).padStart(2, "0"))+":"+ar(String(d.getMinutes()).padStart(2, "0")); };
  const dayName = d => d===today() ? "اليوم" : d===today() - 1 ? "أمس" : new Date(d*DAY).toLocaleDateString("ar", {day:"numeric", month:"long"});
  function paint(stick){
    if (!page) return; const b = page.body, list = $q(".fList", b), top = $q(".fTop", b); if (!list) return;
    const sc = page.body, near = sc.scrollHeight - sc.scrollTop - sc.clientHeight < 140;
    top.innerHTML = '<div class="fState '+(open() ? "on" : "")+'">'+(state.maint ? "صيانة" : open() ? "مفتوح" : "مغلق")+'</div>'
      + (state.pin ? '<div class="fPin">'+I(IC.pin)+'<span>'+esc(state.pin)+'</span></div>' : '');
    if (blocked){ list.innerHTML = '<div class="ntfEmpty"><b>المنتدى لم يُفتح بعد.</b><span>يحتاج نشر قواعده في قاعدة البيانات.</span></div>'; paintBar(); return; }
    if (late && !msgs.size){ list.innerHTML = '<div class="ntfEmpty"><b>الشبكة بطيئة أو مقطوعة.</b><span>لم تصل رسائل المنتدى بعد.</span><button type="button" class="reRetry fAgain">أعد المحاولة</button></div>'; $q(".fAgain", list).onclick = ()=>{ list.innerHTML = '<div class="hint" style="text-align:center;padding:30px 0">يحمّل…</div>'; load().then(()=>paint(true)); }; paintBar(); return; }
    const L = shown(); let h = '<button type="button" class="fOlder">'+(oldest > today() - KEEP ? "اعرض الأقدم" : "تُحفظ رسائل ثلاثين يوماً فقط.")+'</button>', last = -1;
    if (!L.length) h += '<div class="ntfEmpty"><b>'+(search ? "لا نتائج." : "لا رسائل بعد.")+'</b></div>';
    const flags = (staffDoc && staffDoc.flag) || {};
    for (const m of L){
      const d = dayOf(m); if (d!==last){ last = d; h += '<div class="fDay"><span>'+esc(dayName(d))+'</span></div>'; }
      const mine = m.uid===me();
      h += '<div class="fMsg'+(mine ? " mine" : "")+'" data-id="'+esc(m.id)+'"><div class="fBub">'
        + '<div class="fHd">'+(window.AVA ? AVA.html(m.uid, m.name, "fAva") : "")+'<b>'+esc(m.name || "قارئ")+'</b>'+(m.role==="dev" ? '<i class="rk dev">المطوّر</i>' : m.role==="mod" ? '<i class="rk mod">مشرف</i>' : '')+(isMod() && flags[m.uid] ? '<i class="rk bad">مخالف</i>' : '')+'<small>'+tm(m.at)+'</small></div>'
        + (m.re ? '<button type="button" class="fQ" data-re="'+esc(m.re.id)+'"><b>'+esc(m.re.name)+'</b>'+esc(m.re.text)+'</button>' : '')
        + (m.pic ? '<div class="fImg" data-pic="'+esc(m.pic)+'"><span>'+I(IC.img)+' صورة</span></div>' : '')
        + (m.text ? '<div class="fTx" dir="auto">'+esc(m.text)+'</div>' : '') + '</div></div>';
    }
    list.innerHTML = h;
    $q(".fOlder", list).onclick = ()=>{ if (oldest > today() - KEEP) older(); };
    list.querySelectorAll(".fMsg").forEach(el=>{ const m = msgs.get(el.dataset.id); let t = 0, moved = false;
      $q(".fBub", el).addEventListener("click", e=>{ if (e.target.closest(".fQ") || e.target.closest(".fImg")) return; msgMenu(m); });
    });
    list.querySelectorAll(".fQ").forEach(q=>q.onclick = ()=>{ const el = list.querySelector('.fMsg[data-id="'+CSS.escape(q.dataset.re)+'"]'); if (!el){ toast("الرسالة أقدم مما حُمّل. اضغط «اعرض الأقدم» في الأعلى."); return; } el.scrollIntoView({block:"center", behavior:"smooth"}); el.classList.add("glow"); setTimeout(()=>el.classList.remove("glow"), 1600); });
    list.querySelectorAll(".fImg").forEach(loadPic);
    paintBar();
    if (stick && near || stick===true && !page._once){ page._once = 1; requestAnimationFrame(()=>{ sc.scrollTop = sc.scrollHeight; }); }
  }
  /* الصورة سجل صغير وحده: يقرؤه الهاتف مرة ويحفظه */
  async function loadPic(el){
    const id = el.dataset.pic; let data = null;
    try{ const c = await caches.open("qc-fpics"), hit = await c.match("https://fpics.local/"+id); if (hit) data = await hit.text(); else { const d = await f().fPicGet(id); if (d && d.data){ data = d.data; c.put("https://fpics.local/"+id, new Response(data)).catch(()=>{}); } } }catch(e){ try{ const d = await f().fPicGet(id); data = d && d.data; }catch(_){} }
    if (!data || !/^data:image\//.test(data)){ el.innerHTML = '<span>تعذّر عرض الصورة</span>'; return; }
    el.innerHTML = ""; const im = new Image(); im.alt = ""; im.src = data; el.appendChild(im);
    im.onclick = ()=>{ PAGE2.open("", r=>{ r.pg.classList.add("dark1"); r.body.innerHTML = ""; const b = new Image(); b.src = data; b.style.cssText = "width:100%;height:auto;border-radius:14px"; r.body.appendChild(b); }); };
  }
  function sendPic(){
    if (!canPic()) return; const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*";
    inp.onchange = async ()=>{ const file = inp.files && inp.files[0]; if (!file) return;
      try{
        const bmp = await new Promise((res, rej)=>{ const im = new Image(); im.onload = ()=>res(im); im.onerror = rej; im.src = URL.createObjectURL(file); });
        const k = Math.min(1, 1280/Math.max(bmp.naturalWidth, bmp.naturalHeight)), c = document.createElement("canvas"); c.width = Math.round(bmp.naturalWidth*k); c.height = Math.round(bmp.naturalHeight*k); c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
        let q = 0.78, data = c.toDataURL("image/jpeg", q); while (data.length > 700000 && q > 0.35){ q -= 0.12; data = c.toDataURL("image/jpeg", q); }
        if (data.length > 900000){ toast("الصورة كبيرة جداً"); return; }
        toast("جاري إرسال الصورة…"); const id = await f().fPicPut(data, "pic"); const ta = $q("textarea", page.body); const res = await send(ta.value || "", id); if (res && !/تنتظر/.test(res)) toast(res); else { ta.value = ""; js("qc_fdraft", ""); }
      }catch(e){ toast("تعذّر إرسال الصورة"); } };
    inp.click();
  }
  function msgMenu(m){
    if (!m) return; tap("select"); const x = f(), mine = m.uid===me(), items = [];
    items.push(["", "ردّ", ()=>{ reply = m; paintBar(); const ta = $q("textarea", page.body); if (ta && !cannot()) ta.focus(); }]);
    if (m.text) items.push(["", "نسخ", async ()=>{ try{ await navigator.clipboard.writeText(m.text+"\n\n— من منتدى «القرآن كروما»"); toast("نُسخت الرسالة"); }catch(e){} }]);
    if (m.text){ const sv = savedL(), has = sv.some(z=>z.id===m.id);
      items.push(["", has ? "أزلها من محفوظاتي" : "حفظ", ()=>{ let L = savedL(); if (has) L = L.filter(z=>z.id!==m.id); else L.push({id:m.id, uid:m.uid, name:m.name||"", text:String(m.text).slice(0, 500), at:N(m.at)}); js("qc_fsaved", L.slice(-200)); toast(has ? "أُزيلت من محفوظاتك" : "حُفظت. تجدها في قائمة المنتدى ← «محفوظاتي»."); }]); }
    items.push(["", "صفحة صاحبها", ()=>{ try{ PUB.open(m.uid, m.name); }catch(e){} }]);
    if (!mine){
      items.push(["", "بلاغ", async ()=>{ if (!x.user){ WELC.open("ادخل بحسابك لترسل البلاغ."); return; } const why = await ACT.choose("ما المخالفة؟", ["إساءة أو سبّ", "كلام بغير علم في الدين", "إعلان أو طلب مال", "رابط أو رقم هاتف", "سبب آخر"]); if (!why) return; try{ await x.fPushU("sus", Object.assign({why:"بلاغ: "+why, rep:me()}, m)); toast("وصل بلاغك إلى المشرفين."); }catch(e){ toast("تعذّر الإرسال."); } }, "red"]);
      items.push(["", "احجب صاحبها", ()=>{ const b = blockedBy(); if (!b.some(z=>z.uid===m.uid)) b.push({uid:m.uid, name:m.name}); js("qc_fblock", b); toast("حُجب. ترفع الحجب من قائمة المنتدى ← «من حجبتهم»."); paint(false); }]);
    }
    if (mine || isMod()) items.push(["", "حذف الرسالة", async ()=>{ let why = ""; if (!mine){ why = (prompt("سبب الحذف (يراه المطوّر في السجل):", "") || "").trim(); if (!why) return; } else if (!confirm("حذف رسالتك؟")) return; toast((await remove(m, why)) ? "حُذفت." : "تعذّر الحذف."); }, "red"]);
    if (isMod() && !mine) items.push(["", "إدارة صاحبها (تنبيه، تجميد، مراقبة، حظر)", ()=>setTimeout(()=>member(m.uid, m.name), 250), "blue"]);
    ACT.open(items, (m.name||"")+" · "+tm(m.at));
  }
  /* ما يفعله المشرف بصاحب رسالة */
  async function member(uid, name){
    const x = f(); let n = {}; try{ n = await x.fNotes(uid); }catch(e){}
    const banned = (state.banned || []).includes(uid), flag = !!((staffDoc.flag || {})[uid]), frozen = N(n.frozenUntil) > NOW(), items = [];
    const done = ok => toast(ok ? "تم." : "تعذّر ذلك. تحقّق من الإنترنت أو من صلاحيتك.");
    items.push(["", "تنبيه خاص (لا يراه غيره)", async ()=>{ const t = (prompt("نص التنبيه:", "") || "").trim(); if (!t) return; try{ await x.fNotesSet(uid, {name, notes:(n.notes || []).concat([{t, at:NOW(), by:me()}]).slice(-20)}); log("تنبيه", uid, name, t); done(true); }catch(e){ done(false); } }]);
    items.push(["", frozen ? "رفع التجميد" : "تجميده مدة", async ()=>{ let until = 0, why = "";
      if (!frozen){ const c = await ACT.choose("مدة التجميد", ["ساعة", "5 ساعات", "24 ساعة", "3 أيام", "7 أيام"]); if (!c) return; until = NOW() + ({"ساعة":1, "5 ساعات":5, "24 ساعة":24, "3 أيام":72, "7 أيام":168}[c])*3600000; why = (prompt("سبب التجميد (يصله في رسالة خاصة):", "") || "").trim(); }
      try{ const up = {name, frozenUntil:until}; if (why) up.notes = (n.notes || []).concat([{t:"جُمِّد حسابك في المنتدى: "+why, at:NOW(), by:me()}]).slice(-20); await x.fNotesSet(uid, up); log(frozen ? "رفع التجميد" : "تجميد", uid, name, why); done(true); }catch(e){ done(false); } }]);
    items.push(["", n.review ? "رفع المراقبة" : "مراقبته: رسائله تمرّ على المشرف أولاً", async ()=>{ try{ await x.fNotesSet(uid, {name, review:!n.review}); log(n.review ? "رفع المراقبة" : "مراقبة", uid, name, ""); done(true); }catch(e){ done(false); } }]);
    items.push(["", flag ? "رفع علامة «مخالف»" : "علامة «مخالف» (يراها الإشراف فقط)", async ()=>{ try{ const fl = Object.assign({}, staffDoc.flag || {}); if (flag) delete fl[uid]; else fl[uid] = name || true; await x.fSet("staff", {flag:fl}); staffDoc.flag = fl; paint(false); done(true); }catch(e){ done(false); } }]);
    if (isDev()) items.push(["", "حدّه اليومي: "+(limitOf(uid) ? ar(limitOf(uid))+" رسالة" : "بلا حدّ")+(((state.limits||{})[uid])!=null ? " (خاص به)" : ""), async ()=>{ const v = prompt("كم رسالة يرسل "+(name||"")+" في اليوم؟ (0 بلا حدّ، واتركها فارغة للعودة إلى حدّ الجميع)", ""); if (v===null) return; const lim = Object.assign({}, state.limits || {}); if (String(v).trim()==="") delete lim[uid]; else lim[uid] = Math.max(0, parseInt(digits(v), 10) || 0); try{ await x.fSet("state", {limits:lim}); state.limits = lim; done(true); }catch(e){ done(false); } }]);
    items.push(["", banned ? "رفع الحظر عنه" : "حظره من المنتدى", async ()=>{ let why = ""; if (!banned){ why = (prompt("سبب الحظر:", "") || "").trim(); if (!why) return; } const b = (state.banned || []).filter(z=>z!==uid); if (!banned) b.push(uid); try{ await x.fSet("state", {banned:b}); state.banned = b; log(banned ? "رفع الحظر" : "حظر من المنتدى", uid, name, why); try{ x.log && x.log(banned ? "منتدى: رفع حظر" : "منتدى: حظر", name, {why}); }catch(e){} done(true); }catch(e){ done(false); } }, "red"]);
    ACT.open(items, "إدارة: "+(name || "عضو")+(N(n.strikes) ? " · إنذارات "+ar(N(n.strikes)) : ""));
  }
  const digits = s => String(s).replace(/[٠-٩]/g, d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d));
  function menu(){
    const items = [["", "ابحث في الرسائل", ()=>{ const q = prompt("كلمة من رسالة، أو اسم كاتبها (اتركها فارغة لإلغاء البحث):", search); if (q===null) return; search = q.trim(); paint(false); }],
      ["", "قواعد المنتدى", ()=>showRules(false)],
      ["", "محفوظاتي", savedPage],
      ["", "من حجبتهم", blockedPage],
      ["", badgeOn() ? "أخفِ عدد الرسائل الجديدة عن زر المنتدى" : "أظهر عدد الرسائل الجديدة على زر المنتدى", ()=>{ js("qc_fbadge", badgeOn() ? 0 : 1); if (badgeOn()) peek(true); else { unread = 0; paintChip(); } toast(badgeOn() ? "سيظهر العدد على الزر" : "أُخفي العدد") }]];
    if (isMod()) items.push(["", "الإشراف", ()=>setTimeout(staffPage, 250), "blue"]);
    ACT.open(items, "المنتدى");
  }
  /* ما حفظه العضو من الرسائل: في هاتفه وحده، ويبقى بعد حذف الرسالة من المنتدى */
  const savedL = ()=>{ const L = jl("qc_fsaved", []); return Array.isArray(L) ? L : []; };
  function savedPage(){
    PAGE2.open("محفوظاتي", r=>{ const draw = ()=>{ const L = savedL().slice().reverse();
      r.body.innerHTML = '<div class="hint" style="margin:2px 6px 10px">ما حفظته من رسائل المنتدى. يبقى في هاتفك وحده.</div>'+(L.length ? L.map(z=>'<div class="setGroup fSv" style="padding:13px 16px;margin-bottom:10px"><div style="font-weight:800;font-size:13.5px;margin-bottom:5px">'+esc(z.name||"قارئ")+' <span style="opacity:.55;font-weight:500">· '+esc((d=>ar(d.getDate())+"/"+ar(d.getMonth()+1))(new Date(z.at))+"، "+tm(z.at))+'</span></div><div style="white-space:pre-wrap;line-height:1.9;font-size:14.5px">'+esc(z.text)+'</div><div style="display:flex;gap:8px;margin-top:10px"><button type="button" class="btn small" data-c="'+esc(z.id)+'" style="width:auto;margin:0">نسخ</button><button type="button" class="btn small" data-d="'+esc(z.id)+'" style="width:auto;margin:0">أزلها</button></div></div>').join("") : '<div class="ntfEmpty"><b>لم تحفظ شيئاً بعد.</b><span>اضغط على رسالة في المنتدى ثم «حفظ».</span></div>');
      r.body.querySelectorAll("[data-d]").forEach(b=>b.onclick = ()=>{ js("qc_fsaved", savedL().filter(z=>z.id!==b.dataset.d)); draw(); });
      r.body.querySelectorAll("[data-c]").forEach(b=>b.onclick = async ()=>{ const z = savedL().find(q=>q.id===b.dataset.c); try{ await navigator.clipboard.writeText(z.text+"\n\n— من منتدى «القرآن كروما»"); toast("نُسخت الرسالة"); }catch(e){} }); };
      draw(); });
  }
  function blockedPage(){
    PAGE2.open("من حجبتهم", r=>{ const draw = ()=>{ const b = blockedBy(); r.body.innerHTML = '<div class="hint" style="margin:2px 6px 10px">لا ترى رسائل من حجبته. ارفع الحجب لتعود رسائله.</div>'+(b.length ? '<div class="setGroup">'+b.map((z, i)=>'<div class="setRow"><span class="tx"><b>'+esc(z.name||"قارئ")+'</b></span><button type="button" class="btn small" data-i="'+i+'" style="width:auto;margin:0">ارفع الحجب</button></div>').join("")+'</div>' : '<div class="ntfEmpty"><b>لم تحجب أحداً.</b></div>');
      r.body.querySelectorAll("[data-i]").forEach(bt=>bt.onclick = ()=>{ const b = blockedBy(); b.splice(+bt.dataset.i, 1); js("qc_fblock", b); draw(); paint(false); }); }; draw(); });
  }

  /* ------------------------------ إشراف المنتدى ------------------------------ */
  function staffPage(){
    const x = f(); if (!isMod()) return;
    PAGE2.open("إشراف المنتدى", r=>{
      const row = (id, t, s, on)=>'<button type="button" class="setRow" data-a="'+id+'"><span class="tx"><b>'+esc(t)+'</b>'+(s ? '<small>'+esc(s)+'</small>' : '')+'</span>'+(on!=null ? '<span class="fSw'+(on ? " on" : "")+'"></span>' : '<span class="chev">‹</span>')+'</button>';
      const draw = ()=>{
        const W = {all:"الجميع", staff:"المشرفون فقط", dev:"أنا وحدي (مغلق)"}, G = {0:"بلا فاصل", 30:"30 ثانية", 50:"50 ثانية", 60:"دقيقة", 120:"دقيقتان", 300:"5 دقائق", 600:"10 دقائق"};
        let h = '<div class="setTitle">المراجعة</div><div class="setGroup">'+row("pending", "بانتظار الموافقة", "رسائل من وُضعوا تحت المراقبة")+row("sus", "مشكوك فيها والبلاغات", "أُرسلت وفيها رقم طويل أو كلمة من القائمة، أو بلّغ عنها عضو")+row("log", "سجلّ التنبيهات والحظر", "من نُبّه أو جُمّد أو حُظر، ومن فعل ذلك، ولماذا")+row("flags", "المعلَّمون «مخالف»", "")+'</div>'
          + '<div class="setTitle">المحتوى</div><div class="setGroup">'+row("pin", "الرسالة المثبّتة", state.pin || "لا شيء")+row("rules", "قواعد المنتدى", "من عدّلها وافق الأعضاء عليها من جديد")+row("words", "كلمات تُعرض في «مشكوك فيها»", state.words || "لا كلمات")+'</div>';
        if (isDev()) h += '<div class="setTitle">التحكم (للمطوّر وحده)</div><div class="setGroup">'
          + row("who", "من يستطيع الإرسال", W[who()] + (open() && state.auto!==false ? " · يُغلق بعد "+left(N(state.openUntil) - NOW()) : ""))
          + row("auto", "يُغلق الإرسال تلقائياً بعد 24 ساعة", "إن نسيته مفتوحاً رجع إليك وحدك حتى تفتحه", state.auto!==false)
          + row("hidden", "إخفاء المنتدى عن الجميع", "لا يراه إلا أنت والمشرفون", state.hidden===true)
          + row("newbie", "العضو الجديد يقرأ فقط في أيامه الأولى", N(state.newbieDays) ? ar(N(state.newbieDays))+" يوم. اضغط لتغيير العدد" : "مطفأ. اضغط لتحديد عدد الأيام")
          + row("ro", "ساعات «للقراءة فقط»", state.roOn ? "تُقفل الكتابة كل يوم من "+ar(N(state.roFrom))+":00 إلى "+ar(state.roTo==null ? 6 : N(state.roTo))+":00 بساعة جوال العضو. المشرفون يكتبون دائماً." : "مطفأة", !!state.roOn)
          + row("maint", "وضع الصيانة", "يقفل الكتابة مؤقتاً، ويرى القرّاء رسالتك بدلها", !!state.maint)
          + row("gap", "الفاصل بين رسالتين للعضو", G[N(state.gap)] || ar(N(state.gap))+" ثانية")
          + row("limit", "الحدّ اليومي لكل عضو", N(state.dayLimit) ? ar(N(state.dayLimit))+" رسالة" : "بلا حدّ")
          + '</div><div class="hint" style="margin:10px 6px">مشرفو المنتدى تضيفهم من «المشرفون وصلاحياتهم» بصلاحية «المنتدى». ولعضو بعينه: اضغط رسالته ثم «إدارة صاحبها».</div>';
        r.body.innerHTML = h;
      };
      const save = async up=>{ try{ await x.fSet("state", up); Object.assign(state, up); js("qc_fstate", {at:NOW(), s:state}); draw(); paintChip(); if (page) paint(false); }catch(e){ toast("لم يُحفظ. تحقّق من الإنترنت أو من صلاحيتك."); } };
      draw();
      r.body.addEventListener("click", async e=>{
        const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a; tap();
        if (a==="pending" || a==="sus" || a==="log") return listPage(a);
        if (a==="flags"){ const fl = staffDoc.flag || {}, ks = Object.keys(fl); return ACT.open(ks.map(u=>["", String(fl[u]===true ? u : fl[u]), ()=>setTimeout(()=>member(u, fl[u]===true ? "" : fl[u]), 250)]), ks.length ? "المعلَّمون «مخالف»" : "لا أحد."); }
        if (a==="pin"){ const t = prompt("الرسالة المثبّتة (إعلان أو موضوع اليوم). اتركها فارغة لإزالتها:", state.pin || ""); if (t!==null) save({pin:t.trim().slice(0, 300)}); }
        if (a==="rules"){ const t = prompt("قواعد المنتدى:", rules()); if (t!==null && t.trim()) save({rules:t.trim().slice(0, 4000), rulesV:(N(state.rulesV) || 1) + 1}); }
        if (a==="words"){ const t = prompt("الكلمات، افصل بينها بفاصلة. الرسالة تُرسل وتُعرض لكم فقط:", state.words || ""); if (t!==null) save({words:t.trim().slice(0, 1500)}); }
        if (!isDev()) return;
        if (a==="who"){ const c = await ACT.choose("من يستطيع الإرسال", ["الجميع", "المشرفون فقط", "أنا وحدي (مغلق)"]); if (!c) return; const w = c==="الجميع" ? "all" : c==="المشرفون فقط" ? "staff" : "dev"; save({who:w, openUntil:w==="dev" ? 0 : NOW() + (state.auto===false ? 3650*DAY : DAY)}); }
        if (a==="auto"){ const on = state.auto===false; save({auto:on, openUntil:who()==="dev" ? 0 : NOW() + (on ? DAY : 3650*DAY)}); }
        if (a==="hidden") save({hidden:state.hidden!==true});
        if (a==="newbie"){ const v = prompt("كم يوماً يقرأ العضو الجديد فقط؟ (0 لإطفائه)", String(N(state.newbieDays))); if (v!==null) save({newbieDays:Math.max(0, parseInt(digits(v), 10) || 0)}); }
        if (a==="ro"){ if (state.roOn) return save({roOn:false}); const a1 = prompt("تُقفل الكتابة من الساعة (0 إلى 23):", String(N(state.roFrom) || 0)); if (a1===null) return; const b1 = prompt("وتنفتح الساعة (0 إلى 23):", String(state.roTo==null ? 6 : N(state.roTo))); if (b1===null) return; save({roOn:true, roFrom:Math.min(23, Math.max(0, parseInt(digits(a1), 10) || 0)), roTo:Math.min(23, Math.max(0, parseInt(digits(b1), 10) || 0))}); }
        if (a==="maint"){ if (state.maint) return save({maint:false}); const t = prompt("رسالة الصيانة للقرّاء:", state.maintMsg || "نرتّب بعض الأشياء، ونعود قريباً إن شاء الله."); if (t!==null) save({maint:true, maintMsg:t.trim().slice(0, 200)}); }
        if (a==="gap"){ const L = ["بلا فاصل", "30 ثانية", "50 ثانية", "دقيقة", "دقيقتان", "5 دقائق", "10 دقائق"], V = [0, 30, 50, 60, 120, 300, 600]; const c = await ACT.choose("الفاصل بين رسالتين للعضو", L); if (c) save({gap:V[L.indexOf(c)]}); }
        if (a==="limit"){ const v = prompt("كم رسالة يرسل كل عضو في اليوم؟ (0 بلا حدّ)", String(N(state.dayLimit))); if (v!==null) save({dayLimit:Math.max(0, parseInt(digits(v), 10) || 0)}); }
      });
    });
  }
  function listPage(kind){
    const x = f(), T = {pending:"بانتظار الموافقة", sus:"مشكوك فيها والبلاغات", log:"سجلّ التنبيهات والحظر"}[kind];
    PAGE2.open(T, async r=>{
      const draw = async ()=>{
        r.body.innerHTML = '<div class="hint" style="text-align:center;padding:20px 0">…</div>'; let L = [];
        try{ const d = await x.fGet(kind); L = ((d && d.msgs) || []).slice().sort((a, b)=>N(b.at) - N(a.at)).slice(0, 200); }catch(e){ r.body.innerHTML = '<div class="hint">تعذّر التحميل</div>'; return; }
        if (!L.length){ r.body.innerHTML = '<div class="ntfEmpty"><b>لا شيء.</b></div>'; return; }
        r.body.innerHTML = ""; const g = document.createElement("div"); g.className = "setGroup"; r.body.appendChild(g);
        for (const m of L){
          const el = document.createElement("div"); el.className = "fLi";
          if (kind==="log"){ el.innerHTML = '<b>'+esc(m.act)+' — '+esc(m.name || "")+'</b><small>'+esc(m.byName || "")+' · '+esc(new Date(N(m.at)).toLocaleString("ar"))+(m.why ? '<br>'+esc(m.why) : '')+'</small>'; if (m.uid) el.onclick = ()=>member(m.uid, m.name); }
          else {
            el.innerHTML = '<b>'+esc(m.name || "قارئ")+'</b><div dir="auto">'+esc(m.text || (m.pic ? "صورة" : ""))+'</div><small>'+esc(new Date(N(m.at)).toLocaleString("ar"))+(m.why ? ' · '+esc(m.why) : '')+'</small><div class="fLiA"></div>';
            const A = $q(".fLiA", el), bt = (t, fn, cls)=>{ const b = document.createElement("button"); b.type = "button"; b.className = "btn small"+(cls ? " "+cls : ""); b.style.cssText = "width:auto;margin:0"; b.textContent = t; b.onclick = fn; A.appendChild(b); };
            if (kind==="pending"){
              bt("اقبلها", async ()=>{ try{ const o = Object.assign({}, m); await x.fPush("d"+today()+"_"+Math.floor(todayCount()/PER), Object.assign(o, {at:NOW()})); x.fPush("recent", o).catch(()=>{}); await x.fPull("pending", m); toast("نُشرت."); draw(); }catch(e){ toast("تعذّر."); } }, "primary");
              bt("ارفضها", async ()=>{ const why = (prompt("سبب الرفض (يصله في رسالة خاصة):", "") || "").trim(); if (!why) return; try{ await x.fPull("pending", m); const n = await x.fNotes(m.uid); await x.fNotesSet(m.uid, {notes:(n.notes || []).concat([{t:"لم تُقبل رسالتك في المنتدى: "+why, at:NOW(), by:me()}]).slice(-20)}); log("رفض رسالة", m.uid, m.name, why); draw(); }catch(e){ toast("تعذّر."); } });
            } else {
              bt("أزلها من القائمة", async ()=>{ try{ await x.fPull("sus", m); draw(); }catch(e){ toast("تعذّر."); } });
              bt("احذف الرسالة", async ()=>{ const why = (prompt("سبب الحذف:", m.why || "") || "").trim(); if (!why) return; const o = Object.assign({}, m); delete o.why; delete o.rep; await remove(msgs.get(m.id) || o, why); await x.fPull("sus", m).catch(()=>{}); draw(); });
            }
            bt("إدارة صاحبها", ()=>member(m.uid, m.name));
          }
          g.appendChild(el);
        }
      };
      draw();
    });
  }
  return {open:openPage, peek, visible, isOpen:open, paintChip, staffPage, get state(){ return state; }};
})();
window.FORUM = FORUM;

/* ================== الجرس وزر المنتدى في أعلى الصفحة الأولى (كما في «منتقيات الشعر») ================== */
function mountTop(){
  const hb = $q(".hdrBtns"); if (!hb || $q(".hBell", hb)) return;
  const bell = document.createElement("button"); bell.type = "button"; bell.className = "themeBtn hBell"; bell.setAttribute("aria-label", "الإشعارات"); bell.innerHTML = I(IC.bell);
  bell.onclick = ()=>{ tap(); try{ NTF.open(); }catch(e){} };
  const chip = document.createElement("button"); chip.type = "button"; chip.className = "fChip"; chip.hidden = true; chip.setAttribute("aria-label", "المنتدى"); chip.classList.add("ico"); chip.innerHTML = I(IC.chat)+'<span>المنتدى</span>';
  chip.onclick = ()=>{ tap(); FORUM.open(); };
  hb.insertBefore(chip, hb.firstChild); hb.insertBefore(bell, hb.firstChild);
  try{ NTF.badge(bell); }catch(e){}
  // وفي صفحة المقاطع: زر المنتدى بجانب الجرس
  const rb = $q("#p-reels .rTabs .rBell");
  if (rb && !$q("#p-reels .fChip")){ const c2 = chip.cloneNode(true); c2.classList.remove("ico"); c2.classList.add("onReels"); c2.onclick = chip.onclick; rb.after(c2); }
}
function wake(){ try{ mountTop(); NTF.poll(); FORUM.peek(); }catch(e){} }
window.addEventListener("qcfb", ()=>setTimeout(wake, 1500));
window.addEventListener("load", ()=>setTimeout(wake, 3000));
if (document.readyState==="complete") setTimeout(wake, 3000);
document.addEventListener("visibilitychange", ()=>{ if (!document.hidden) setTimeout(()=>{ try{ NTF.poll(); FORUM.peek(); }catch(e){} }, 800); });

/* ================== بطاقة المطوّر في أعلى «الإعدادات»: أرقام اليوم بنظرة، واستهلاك Firebase ================== */
const DEVCARD = (function(){
  let el = null, at = 0;
  async function paint(force){
    const x = FB(), isA = !!(x && x.isAdmin && x.isAdmin()), host = $q("#p-settings");
    if (!isA || !host){ if (el){ el.remove(); el = null; } return; }
    if (!el){ el = document.createElement("div"); el.className = "devTop"; el.innerHTML = '<div class="dtH"><b>خانة المطوّر</b><button type="button" class="dtR">حدّث الأرقام</button></div><div class="dtN"><div><b data-k="seen">—</b><small>دخلوا اليوم</small></div><div><b data-k="made">—</b><small>صُمّم اليوم</small></div><div><b data-k="pub">—</b><small>نُشر اليوم</small></div></div><div class="dtA"><button type="button" data-a="hub">الإحصائيات والمشرفون وكل أدواتك</button><button type="button" data-a="use">استهلاك Firebase</button></div>';
      host.insertBefore(el, host.firstChild);
      $q(".dtR", el).onclick = ()=>{ tap(); paint(true); };
      $q('[data-a="hub"]', el).onclick = ()=>{ tap(); if (QC2.devHub) QC2.devHub(); };
      $q('[data-a="use"]', el).onclick = ()=>{ tap(); usage(); }; }
    if (!force && NOW() - at < 30*60000) return; at = NOW();
    try{ const t0 = new Date(); t0.setHours(0, 0, 0, 0); const dk = dayKey(new Date());
      const set = (k, v)=>{ const n = $q('[data-k="'+k+'"]', el); if (n) n.textContent = v==null ? "—" : ar(v); };
      if (x.usersCount) x.usersCount("seen", t0.getTime()).then(v=>set("seen", v)).catch(()=>{});
      getCount("made-"+dk).then(v=>set("made", v)).catch(()=>{});
      if (x.pubsSince) x.pubsSince(t0.getTime()).then(v=>set("pub", v)).catch(()=>{}); }catch(e){}
  }
  function usage(){
    PAGE2.open("استهلاك Firebase", r=>{
      const R = (a, b)=>'<div class="setRow flat" style="cursor:default"><span class="tx"><b>'+a+'</b></span><b style="color:var(--accent)">'+b+'</b></div>';
      r.body.innerHTML = '<div class="setTitle">المجاني في اليوم</div><div class="setGroup">'+R("القراءات", "50,000")+R("الكتابات", "20,000")+R("الحذف", "20,000")+R("التخزين", "1 جيجا")+'</div>'
        + '<div class="hint" style="margin:12px 6px;line-height:1.9">يتجدد العدّ كل يوم قرابة منتصف الليل بتوقيت المحيط الهادئ. إن بلغ الاستهلاك الحد توقفت القراءة والكتابة حتى اليوم التالي. الأرقام الحقيقية عند Google وحده، ولا يستطيع التطبيق قراءتها.</div>'
        + '<a class="btn primary" style="display:block;text-align:center;text-decoration:none" target="_blank" rel="noopener" href="https://console.firebase.google.com/project/quran-chroma/firestore/databases/-default-/usage">افتح أرقام اليوم عند Google</a>';
    });
  }
  setInterval(()=>paint(false), 5000);
  return {paint, usage};
})();
window.DEVCARD = DEVCARD;

/* ================== [5.14] علامة «القرآن كروما» في زاوية المقطع (بدل الاسم المكتوب) ==================
   شعار التطبيق نفسه (الزخرفة وفيها علامة التشغيل) أبيض واضح في أسفل يمين المقطع، صغير غير مزعج.
   مفعّلة من الأصل، وتُخفى من نافذة «إنشاء الفيديو» أو من الإعدادات أو من زر ☰ فوق المعاينة. */
(function(){
  try{
    const on = ()=> localStorage.getItem("qc_wm")!=="0";
    let mark = null;   // الشعار أبيض بحجم ثابت كبير، يُصغَّر عند الرسم
    const im = new Image(); im.decoding = "async";
    im.onload = ()=>{ try{ const S0 = 256, c = document.createElement("canvas"); c.width = c.height = S0; const g = c.getContext("2d");
      g.drawImage(im, 0, 0, S0, S0); g.globalCompositeOperation = "source-in"; g.fillStyle = "#ffffff"; g.fillRect(0, 0, S0, S0);
      // [5.16.5] علامة التشغيل في الوسط بلون ذهبي هادئ، والزخرفة حولها بيضاء واضحة
      try{ g.globalCompositeOperation = "source-over"; const x0 = Math.round(S0*0.34), x1 = Math.round(S0*0.68), y0 = Math.round(S0*0.35), y1 = Math.round(S0*0.66), d = g.getImageData(x0, y0, x1 - x0, y1 - y0), px = d.data;
        for (let i=0; i<px.length; i+=4) if (px[i+3] > 8){ px[i] = 0xd9; px[i+1] = 0xb5; px[i+2] = 0x6c; }
        g.putImageData(d, x0, y0); }catch(e){}
      mark = c;
      try{ if (typeof renderStill==="function" && !(typeof playing!=="undefined" && playing)) renderStill(); }catch(e){} }catch(e){} };
    im.src = "icons/nav-quran.png";
    const _df = drawFrame;
    drawFrame = function(ctx, W, H){
      _df.apply(this, arguments);
      if (!on() || !mark) return;
      try{ const m = Math.min(W, H), sz = Math.max(30, Math.round(m * 0.09)), pad = Math.round(Math.max(10, m * 0.034));
        ctx.save(); ctx.globalAlpha = 1; ctx.shadowColor = "rgba(0,0,0,.7)"; ctx.shadowBlur = Math.max(3, sz * 0.12); ctx.shadowOffsetY = Math.max(1, sz * 0.02);
        ctx.drawImage(mark, W - pad - sz, H - pad - sz, sz, sz); ctx.restore(); }catch(e){}
    };
    const LAB = 'علامة «القرآن كروما» في زاوية المقطع';
    window.QCWM = {on, set(v){ try{ localStorage.setItem("qc_wm", v ? "1" : "0"); }catch(e){} document.querySelectorAll("#wmOn,#wmOn2").forEach(c=>c.checked = !!v); try{ if (typeof renderPreview==="function") renderPreview(); else if (typeof renderStill==="function") renderStill(); }catch(e){} }, LAB};
    const as = document.getElementById("autoSave"), sw = as && as.closest(".switch");
    if (sw && !document.getElementById("wmOn")){ const d = document.createElement("div"); d.className = "switch"; d.innerHTML = '<span>'+LAB+'</span><input type="checkbox" id="wmOn">'; sw.after(d); const c = d.querySelector("input"); c.checked = on(); c.onchange = ()=> QCWM.set(c.checked); }
  }catch(e){ console.warn("wm", e); }
})();
})();

/* ===== 5.11: مقبض تكبير المعاينة في المحرر (اسحبه إلى الأسفل فتكبر، وإلى الأعلى فتصغر)، وخانة مدة التقديم في الإعدادات ===== */
qcTry("pvGrip", ()=>{
  const g = document.getElementById("pvGrip"), root = document.documentElement; if (!g) return;
  const base = ()=> Math.min(window.innerHeight * 0.30, (window.innerWidth - 24) * 0.5625);
  /* أقصى تكبير: حتى يبقى تحت المعاينة زر التشغيل وخانات السورة والآيات والقارئ فوق شريط الأدوات */
  const maxX = ()=>{ const cw = document.querySelector(".canvasWrap"), stp = document.querySelector('.edStrip[data-for="p-ayat"]');
    const top = cw ? cw.getBoundingClientRect().top : 60, bot = stp && stp.getBoundingClientRect().top > 200 ? stp.getBoundingClientRect().top : window.innerHeight - 150;
    return Math.max(0, Math.round(bot - 176 - top - base())); };
  let x = 0, mine = false; try{ const v = localStorage.getItem("qc_pvx"); mine = v!=null; x = parseInt(v) || 0; }catch(e){}
  /* المقاس الطولي يظهر كبيراً من أول مرة (كان صغيراً في وسط الشاشة)، إلى أن يختار بنفسه حجماً بالمقبض */
  const tall = ()=>{ const a = ASPECTS[S.aspect]; return !!a && a[1] > a[0]*1.1; };
  function apply(save){
    if (!mine) x = tall() ? 130 : 0;
    x = Math.max(0, Math.min(maxX(), x));
    root.style.setProperty("--pvx", x + "px"); document.body.classList.toggle("pvBig", x > 8); g.classList.toggle("big", x > maxX() * 0.5);
    if (save) try{ localStorage.setItem("qc_pvx", String(x)); }catch(e){}
    try{ if (typeof CX!=="undefined"){ CX.dirty = true; CX.actsKey = ""; } }catch(e){}
    fitTl();
  }
  /* إن كبرت المعاينة حتى لم يبقَ للخط الزمني مكان فوق شريط الأدوات يُطوى (ويبقى السورة والآيات والقارئ)، ويرجع حين تصغر */
  function fitTl(){
    const b = document.body; b.classList.remove("pvNoTl");
    if (b.dataset.tab && b.dataset.tab !== "p-ayat") return;
    const sum = document.getElementById("edSum"), stp = document.querySelector('.edStrip[data-for="p-ayat"]');
    if (!sum || !stp || x <= 8) return;
    const room = stp.getBoundingClientRect().top - sum.getBoundingClientRect().bottom;
    if (room < 150) b.classList.add("pvNoTl");
  }
  let st = null, moved = false;
  g.addEventListener("pointerdown", e=>{ st = {y:e.clientY, x0:x}; moved = false; g.classList.add("drag"); try{ g.setPointerCapture(e.pointerId); }catch(x){} e.preventDefault(); });
  window.PVFIT = ()=>{ if (!mine) apply(false); };
  g.addEventListener("pointermove", e=>{ if (!st) return; mine = true; const d = e.clientY - st.y; if (Math.abs(d) > 4) moved = true; x = st.x0 + d; apply(false); });
  const end = ()=>{ if (!st) return; st = null; mine = true; g.classList.remove("drag");
    if (!moved){ x = x > maxX() * 0.5 ? 0 : maxX(); root.classList.add("pvAnim"); }   // ضغطة بلا سحب: تكبير كامل أو رجوع
    apply(true); try{ if (typeof hap==="function") hap("select"); }catch(e){}
    try{ if (typeof cxPaintActs==="function") cxPaintActs(true); if (typeof renderStill==="function" && !playing) renderStill(); }catch(e){} };
  g.addEventListener("pointerup", end); g.addEventListener("pointercancel", end);
  window.addEventListener("resize", ()=>apply(false));
  apply(false);
});
/* ===== [5.14] مدة التقديم والرجوع والعلامة: في الإعدادات (لا في نافذة «إنشاء الفيديو»)، ومعهما زر ☰ فوق المعاينة ===== */
qcTry("skipSetting", ()=>{
  if (typeof QCSKIP==="undefined") return;
  const st = document.querySelector('#setGroups'); if (!st || document.getElementById("skipSel")) return;
  const T = document.createElement("div"); T.className = "setTitle"; T.textContent = "المقطع والمعاينة";
  const G = document.createElement("div"); G.className = "setGroup"; G.id = "setClip";
  G.innerHTML = '<div class="setRow sw switch"><span class="tx"><b>'+(window.QCWM ? QCWM.LAB : "علامة «القرآن كروما»")+'</b><small>شعار التطبيق صغيراً أبيض في أسفل يمين الفيديو</small></span><input type="checkbox" id="wmOn2"></div>'
    + '<div class="setRow sw switch"><span class="tx"><b>مدة زرّي التقديم والرجوع</b><small>في المعاينة الكاملة وصفحة المقاطع. ويُغيَّر أيضاً بالضغط المطوّل على الزر</small></span><select id="skipSel" style="width:auto;min-width:104px">' + QCSKIP.OPTS.map(v=>'<option value="'+v+'">'+QCSKIP.lab(v)+'</option>').join("") + '</select></div>';
  st.before(T, G);
  const c = G.querySelector("#wmOn2"); c.checked = window.QCWM ? QCWM.on() : true; c.onchange = ()=> window.QCWM && QCWM.set(c.checked);
  const s = G.querySelector("#skipSel"); s.value = String(QCSKIP.n()); s.onchange = ()=> QCSKIP.set(+s.value);
});
qcTry("pvMenu", ()=>{
  const wrap = document.querySelector(".canvasWrap"); if (!wrap || document.getElementById("pvMenu")) return;
  const b = document.createElement("button"); b.type = "button"; b.className = "pvMenu"; b.id = "pvMenu"; b.setAttribute("aria-label", "إعدادات المقطع");
  b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h14"/></svg>';
  wrap.appendChild(b);
  const open = ()=>{
    try{ tap("select"); }catch(e){}
    const wm = window.QCWM ? QCWM.on() : true, as = document.getElementById("autoSave"), save = as ? as.checked : true;
    ACT.open([
      ["", "مدة التقديم والرجوع: "+QCSKIP.lab(QCSKIP.n()), ()=>QCSKIP.ask()],
      ["", (wm ? "إخفاء" : "إظهار")+" علامة «القرآن كروما» في زاوية المقطع", ()=>{ window.QCWM && QCWM.set(!wm); toast2(wm ? "أُخفيت العلامة" : "ستظهر العلامة في المقطع"); }],
      ["", (save ? "إيقاف" : "تشغيل")+" حفظ الفيديو في الصور تلقائياً", ()=>{ if (!as) return; as.checked = !save; as.dispatchEvent(new Event("change")); toast2(save ? "لن يُحفظ تلقائياً" : "سيُحفظ في الصور تلقائياً"); }],
      ["", "كل الإعدادات", ()=>{ try{ showTab("p-settings"); setTimeout(()=>{ const g = document.getElementById("setClip"); g && g.scrollIntoView({behavior:"smooth", block:"center"}); }, 350); }catch(e){} }]
    ], "إعدادات المقطع");
  };
  const toast2 = m => { try{ (window.tipToast || window.toast)(m); }catch(e){} };
  b.addEventListener("click", e=>{ e.stopPropagation(); open(); });
});

/* ===== [5.14] تجهيز التلاوة: دائرة ونسبة (مثل دائرة الرفع والفحص) في مكان «جاري تجهيز التلاوة»، بلا حجب =====
   تبقى الأزرار كلها تعمل أثناء التجهيز (الخط، الألوان، القالب…)، وتحت الدائرة تنبيه صغير ألا يخرج من الصفحة.
   النسبة حقيقية حيث تُعرف (عدد الآيات المحمّلة، أو حجم ما وصل من التلاوة المتصلة)، وتتقدم ببطء بين ذلك حتى لا تقف. */
const PREPRING = (function(){
  let el = null, host = null, p = 0, floor = 0, cap = 12, t0 = 0, shown = false, fin = 0, bytes = null;
  const ar = n => (typeof toAr==="function" ? toAr(n) : String(n));
  function build(){ if (el) return el; el = document.createElement("div"); el.className = "prepRing"; el.setAttribute("aria-live", "polite");
    el.innerHTML = '<svg viewBox="0 0 54 54"><circle cx="27" cy="27" r="23" class="bg"/><circle cx="27" cy="27" r="23" class="fg" stroke-dasharray="144.5" stroke-dashoffset="144.5" transform="rotate(-90 27 27)"/></svg>'
      + '<div class="prT"><b class="prN"></b><span>جاري تجهيز التلاوة</span><small>لا تخرج من هذه الصفحة حتى يكتمل</small></div>'; return el; }
  function where(){ const tl = document.getElementById("cxTl"); if (tl && tl.offsetParent && tl.clientHeight > 70) return tl; return document.querySelector(".canvasWrap"); }
  function paint(){ const e = build(), h = where(); if (!h) return; if (host !== h || e.parentNode !== h){ host = h; h.appendChild(e); e.classList.toggle("onPv", h.classList.contains("canvasWrap")); }
    const v = Math.max(0, Math.min(100, Math.round(p))); e.querySelector(".fg").style.strokeDashoffset = String(144.5 * (1 - v/100)); e.querySelector(".prN").textContent = ar(v)+" / "+ar(100); }
  function show(){ if (!shown){ shown = true; build().classList.add("show"); document.body.classList.add("prepOn"); } paint(); }
  function hide(){ shown = false; document.body.classList.remove("prepOn"); if (el){ el.classList.remove("show"); } try{ if (typeof cxDraw==="function") cxDraw(); }catch(e){} }
  function fromStatus(t){
    t = String(t || "");
    let m;
    if (/جاري جلب الآيات/.test(t)){ floor = Math.max(floor, 4); cap = Math.max(cap, 14); }
    else if ((m = t.match(/جاري تحميل التلاوة…\s*(\d+)\s*\/\s*(\d+)/))){ const a = +m[1], b = Math.max(1, +m[2]); floor = Math.max(floor, 15 + 72*a/b); cap = Math.max(cap, Math.min(90, 15 + 72*(a+1)/b)); }
    else if (/جاري تحميل التلاوة المتصلة/.test(t)){ floor = Math.max(floor, 15); cap = Math.max(cap, 86); }
  }
  function tick(){
    const busy = typeof preparing!=="undefined" && preparing && !(typeof project!=="undefined" && project && project.key===preparing.key);
    if (busy){
      if (!t0){ t0 = Date.now(); p = 0; floor = 0; cap = 12; bytes = null; fin = 0; }
      if (bytes && bytes.total > 0) floor = Math.max(floor, 15 + 70 * Math.min(1, bytes.got / bytes.total));
      p = Math.max(p, floor); p += Math.max(0, (cap - p)) * 0.035; p = Math.min(p, 97);
      if (Date.now() - t0 > 350) show();   // التجهيز السريع (من الحفظ) لا يُظهر دائرة تومض
      return;
    }
    if (t0){ t0 = 0;
      if (shown){ const ok = typeof project!=="undefined" && project && project.items; if (ok){ p = 100; paint(); fin = setTimeout(hide, 650); } else hide(); } }
  }
  setInterval(tick, 120);
  try{ const _ss = setStatus; setStatus = function(msg){ try{ fromStatus(msg); }catch(e){} return _ss.apply(this, arguments); }; }catch(e){}
  return {bytes(got, total){ bytes = {got, total}; }, get on(){ return shown; }};
})();
window.PREPRING = PREPRING;

/* ===== 5.12: بلا إنترنت كما في «تبيان القرآن» =====
   حيثما احتاج التطبيق الشبكة ولم يجدها: علامة شبكة مشطوبة في لوح وسط الصفحة وتحتها «تأكد من اتصال الشبكة»، تختفي بعد ثوانٍ.
   وصفحة المقاطع بلا شبكة لا تقول «جاري التحميل» ولا «لا توجد مقاطع»، بل تقول الحقيقة ومعها زر «إعادة المحاولة» */
const NET = (function(){
  const WIFI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M8.5 16.4a5 5 0 0 1 7 0"/><path d="M5 12.9a10 10 0 0 1 5.2-2.7"/><path d="M19 12.9a10 10 0 0 0-2.2-1.6"/><path d="M2 9.2a15 15 0 0 1 4.2-2.7"/><path d="M22 9.2A15 15 0 0 0 10.6 5.1"/><path d="M12 20h.01"/></svg>';
  const off = ()=> navigator.onLine === false;
  let el = null, t = 0;
  function notice(){
    if (!el){ el = document.createElement("div"); el.className = "netNote"; el.innerHTML = '<div class="nnBox">'+WIFI+'<b>تأكد من اتصال الشبكة</b></div>'; document.body.appendChild(el); }
    el.classList.remove("show"); void el.offsetWidth; el.classList.add("show");
    clearTimeout(t); t = setTimeout(()=> el.classList.remove("show"), 4200);
  }
  return {off, notice, WIFI};
})();
window.NET = NET;
qcTry("netToast", ()=>{
  // كل رسالة «تحقق من الإنترنت» في التطبيق تصير اللوح نفسه حين تكون الشبكة مقطوعة فعلاً
  const old = tipToast;
  tipToast = function(msg){ if (NET.off() && /الإنترنت|الانترنت|الاتصال|الشبكة/.test(String(msg||""))){ NET.notice(); return; } return old.apply(this, arguments); };
  window.addEventListener("offline", ()=>{ const b = document.getElementById("reelsEmpty"); if (document.body.dataset.tab === "p-reels" && b && b.style.display !== "none") return; /* الصفحة نفسها تقولها */ NET.notice(); });
});
qcTry("netReels", ()=>{
  const box = document.getElementById("reelsEmpty"), T = document.getElementById("reelsEmptyT"), D = document.getElementById("reelsEmptyD"); if (!box || !T || !D) return;
  const CLIP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="4"/><path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor"/></svg>';
  const ic = box.firstElementChild; if (ic){ ic.className = "reIc"; ic.removeAttribute("style"); ic.innerHTML = CLIP; }
  const btn = document.createElement("button"); btn.type = "button"; btn.className = "reRetry"; btn.textContent = "إعادة المحاولة"; btn.style.display = "none"; box.appendChild(btn);
  const t0 = Date.now(); let busy = false;
  const noNet = ()=> NET.off() || (!window.QCFB && Date.now() - t0 > 7000);
  function apply(){
    if (busy || box.style.display === "none") return; busy = true;
    const o = noNet(); box.classList.toggle("netOff", o);
    if (ic){ const w = o ? NET.WIFI : CLIP; if (ic.dataset.k !== (o ? "w" : "c")){ ic.dataset.k = o ? "w" : "c"; ic.innerHTML = w; } }
    if (o){ const X = window.TX || String, t = "لا يوجد اتصال بالإنترنت", d = "تحقق من اتصال الإنترنت، وستظهر المقاطع حين يعود."; if (T.textContent !== t && T.textContent !== X(t)) T.textContent = t; if (D.textContent !== d && D.textContent !== X(d)) D.textContent = d; }
    btn.style.display = o ? "" : "none";
    busy = false;
  }
  function retry(user){
    if (NET.off()){ if (user) NET.notice(); return; }
    if (!window.QCFB){ try{ sessionStorage.setItem("qc_goTab", "p-reels"); }catch(e){} location.reload(); return; }  // فُتح التطبيق بلا شبكة فلم تُحمَّل خدمة المقاطع: يُعاد فتح الصفحة
    try{ T.textContent = "جاري تحميل المقاطع…"; D.textContent = ""; FEED.loaded = false; REELTABS.set(REELTABS.mode || "for"); }catch(e){ try{ loadFeed(false); }catch(x){} }
  }
  btn.onclick = ()=> retry(true);
  new MutationObserver(apply).observe(box, {childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:["style"]});
  window.addEventListener("online", ()=>{ if (document.body.dataset.tab === "p-reels" && box.style.display !== "none" && typeof playing !== "undefined" && !playing) retry(false); else apply(); });
  window.addEventListener("offline", apply);
  setTimeout(apply, 7200); apply();
  try{ if (sessionStorage.getItem("qc_goTab")){ const g = sessionStorage.getItem("qc_goTab"); sessionStorage.removeItem("qc_goTab"); setTimeout(()=>{ try{ showTab(g); }catch(e){} }, 300); } }catch(e){}
});

/* ===== 5.12.1: خط تقدّم المقطع أسمك ويُسحب: اضغط أي موضع فيه أو اسحبه فينتقل المقطع إليه، ويظهر الوقت فوق الإصبع ===== */
qcTry("reelSeek", ()=>{
  const fmtT = t=>{ t = Math.max(0, Math.floor(t||0)); return Math.floor(t/60)+":"+String(t%60).padStart(2, "0"); };
  let st = null;
  const fracAt = (bar, x)=>{ const r = bar.getBoundingClientRect(), rtl = getComputedStyle(bar).direction === "rtl"; return Math.max(0, Math.min(1, (rtl ? r.right - x : x - r.left) / Math.max(1, r.width))); };
  function paint(f){
    const {bar, v} = st, d = v.duration || 0; bar.querySelector("i").style.width = (f*100)+"%";
    let l = bar.querySelector(".rSeekT"); if (!l){ l = document.createElement("span"); l.className = "rSeekT"; bar.appendChild(l); }
    l.textContent = fmtT(f*d)+" / "+fmtT(d); { const rtl = getComputedStyle(bar).direction === "rtl", pos = "clamp(48px, "+(f*100)+"%, calc(100% - 48px))"; l.style.right = rtl ? pos : "auto"; l.style.left = rtl ? "auto" : pos; l.style.transform = "translateX("+(rtl ? "50%" : "-50%")+")"; }
  }
  document.addEventListener("pointerdown", e=>{
    const bar = e.target.closest && e.target.closest(".reel2 .rBar"); if (!bar) return;
    const a = bar.closest(".reel2"), v = a && a.querySelector("video"); if (!v || !(v.duration > 0)) return;
    e.preventDefault(); e.stopPropagation();
    st = {bar, v, was:!v.paused, f:fracAt(bar, e.clientX), last:0}; bar.classList.add("rSeeking"); try{ bar.setPointerCapture(e.pointerId); }catch(x){}
    paint(st.f); try{ if (typeof hap==="function") hap("select"); }catch(x){}
  }, true);
  document.addEventListener("pointermove", e=>{
    if (!st) return; e.preventDefault(); st.f = fracAt(st.bar, e.clientX); paint(st.f);
    const now = Date.now(); if (now - st.last > 140){ st.last = now; try{ st.v.currentTime = st.f * st.v.duration; }catch(x){} }   // الصورة تتبع الإصبع
  }, true);
  const end = ()=>{ if (!st) return; const s = st; st = null;
    try{ s.v.currentTime = Math.min(s.v.duration - 0.05, s.f * s.v.duration); }catch(x){}
    s.bar.classList.remove("rSeeking"); const l = s.bar.querySelector(".rSeekT"); if (l) l.remove();
    if (s.was && s.v.paused) s.v.play().catch(()=>{}); };
  document.addEventListener("pointerup", end, true); document.addEventListener("pointercancel", end, true);
});


/* ================== [v5.13] السحب بين أيقونات الشريط السفلي ==================
   من اليمين إلى اليسار: الأيقونة التالية بترتيب الشريط (القرآن ← للنشر ← المقاطع ← الإعدادات ← ثم من الأول)،
   ومن اليسار إلى اليمين: السابقة. لا يعمل فوق ما يُسحب أفقياً (الخط الزمني، المعاينة، الشرائط، خانات الكتابة)
   ولا والصفحات الفرعية أو البطاقات مفتوحة. بطاقة المقطع لها سحبها الخاص (qc2.js) فتُترك له. */
(function tabSwipe(){
  let st = null;
  /* طلبه 2026-12-24: التنقّل بالسحب من أيقونات الشريط السفلي فقط، لا من وسط الصفحة ولا أعلاها ولا أسفلها */
  const skip = el => !(el.closest && el.closest("#tabs")) || document.body.classList.contains("fs");
  document.addEventListener("touchstart", e=>{
    st = null; if (e.touches.length !== 1) return; const t = e.touches[0];
    if (t.clientX < 14 || t.clientX > innerWidth - 14) return;   // حافة الشاشة لإيماءات النظام
    try{ if (skip(e.target)) return; }catch(x){ return; }
    st = {x:t.clientX, y:t.clientY, t:Date.now()};
  }, {passive:true});
  document.addEventListener("touchmove", e=>{ if (!st) return; if (e.touches.length !== 1){ st = null; return; } const t = e.touches[0]; if (Math.abs(t.clientY - st.y) > 46) st = null; }, {passive:true});
  document.addEventListener("touchcancel", ()=>{ st = null; }, {passive:true});
  document.addEventListener("touchend", e=>{
    if (!st) return; const s0 = st; st = null; const t = e.changedTouches[0], dx = t.clientX - s0.x, dy = t.clientY - s0.y;
    if (Math.abs(dx) < 64 || Math.abs(dy) > 46 || Math.abs(dx) < Math.abs(dy)*2.2 || Date.now() - s0.t > 650) return;
    const tabs = [...document.querySelectorAll("#tabs button[data-p]")].filter(b=>b.offsetParent !== null); if (tabs.length < 2) return;
    const i = tabs.findIndex(b=>b.dataset.p === document.body.dataset.tab); if (i < 0) return;
    const nx = tabs[(i + (dx < 0 ? 1 : -1) + tabs.length) % tabs.length];
    window.__swDir = dx < 0 ? "pgR" : "pgL";   // الصفحة تدخل من جهة حركة الإصبع
    try{ tap("select"); }catch(x){}
    try{ showTab(nx.dataset.p); }catch(x){}
  }, {passive:true});
})();
