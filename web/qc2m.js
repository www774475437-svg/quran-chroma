/* القرآن كروما — التحديث الكبير: وظائف Firebase الجديدة (الإعجابات، الرسائل، الإشراف، البلاغات، التوقيت، المساهمون)
   تستعمل تطبيق Firebase نفسه الذي يجهّزه الكود الأساسي، فلا تُنشئ تطبيقاً ثانياً. */
const V = "10.14.1", B = "https://www.gstatic.com/firebasejs/"+V+"/";
const ADMIN = "www774475437@gmail.com";
try{
  // انتظار تجهيز الكود الأساسي لـ Firebase
  for (let i=0; i<150 && !window.QCFB; i++) await new Promise(r=>setTimeout(r, 100));
  const [A, AU, FS] = await Promise.all([import(B+"firebase-app.js"), import(B+"firebase-auth.js"), import(B+"firebase-firestore.js")]);
  const app = A.getApps()[0]; if (!app) throw new Error("no firebase app");
  const auth = AU.getAuth(app), db = FS.getFirestore(app);
  const F = window.QCFB || {};
  const D = (...p)=> FS.doc(db, ...p), C = (...p)=> FS.collection(db, ...p);
  const uid = ()=> auth.currentUser ? auth.currentUser.uid : null;
  const now = ()=> Date.now();
  const isAdmin = ()=> !!(auth.currentUser && String(auth.currentUser.email||"").toLowerCase()===ADMIN);
  const G = {ready:true, staff:null, perms:{}, staffOff:false};

  /* ---------- الصلاحيات: المطوّر يملك كل شيء، والمشرف ما أُعطي فقط، وزر «أوقف الجميع» يوقف المشرفين ---------- */
  const PERMS = [["chal","التحدّي"],["msgs","الرسائل"],["reports","البلاغات"],["hide","إخفاء المقاطع وإظهارها"],["ban","الحظر والإيقاف"],["timing","ضبط توقيت القرّاء ونشره"],["contrib","طلبات المساهمين"],["badges","التوثيق والأوسمة"],["announce","الإعلان للجميع"],["stats","الإحصائيات"],["modlog","سجلّ المشرفين"],["pics","مراجعة الصور والخلفيات"],["fix","تعديل المقاطع المنشورة وتصحيح تقسيمها"],["forum","المنتدى: إدارته وحذف رسائله وتنبيه أعضائه"],["fmedia","إرسال الصور في المنتدى"]];
  // سطر تحت كل صلاحية يشرح ما تسمح به (كما في «منتقيات الشعر»)
  const PERM_HELP = {chal:"يبدأ تحدّياً جديداً بآية ومدة، ويُنهيه.", msgs:"يقرأ رسائل المستخدمين في «راسلنا» ويردّ عليها.", reports:"يرى البلاغات على المقاطع ويقرّر فيها.", hide:"يُخفي المقطع المخالف عن الجميع ويُعيد إظهاره، ويراجع المقاطع المحجوزة.", ban:"يحظر الحساب أو يوقفه أياماً، ويرفع الحظر.", timing:"يضبط توقيت كلمات القرّاء وينشره للجميع.", contrib:"يقبل طلبات المساهمين في التوقيت أو يرفضها.", badges:"يوثّق الحساب ويمنح الأوسمة وينزعها.", announce:"يكتب الإعلان الذي يظهر لكل المستخدمين.", stats:"يرى أرقام التحميلات والحسابات والدخول.", modlog:"يرى سجلّ ما فعله كل مشرف.", pics:"يراجع الصور والخلفيات المرفوعة فيقبلها أو يرفضها.", fix:"يفتح أي مقطع منشور في المحرر ويصحّح تقسيمه ثم يستبدل ملفه.", forum:"يحذف رسائل المنتدى بسبب، وينبّه العضو ويجمّده ويراقبه ويحظره منه، ولا يغيّر إعدادات المطوّر.", fmedia:"يرسل الصور في المنتدى (غيره يكتب نصاً فقط)."};
  const TEMPLATES = {"مشرف كامل":PERMS.map(p=>p[0]).filter(p=>p!=="modlog"), "مراقب المقاطع":["reports","hide","ban"], "ضابط التوقيت":["timing","contrib"], "خدمة المستخدمين":["msgs","reports"], "مراجع الصور":["pics"]};
  async function loadMe(){
    G.staff = null; G.perms = {}; G.staffOff = false;
    const u = uid(); if (!u) return;
    try{ const m = await FS.getDoc(D("meta","staff")); G.staffOff = !!(m.exists() && m.data().off); }catch(e){}
    try{ const s = await FS.getDoc(D("staff", u)); if (s.exists()){ G.staff = s.data(); G.perms = (G.staff.perms)||{}; } }catch(e){}
    try{ const c = await FS.getDoc(D("contrib", u)); G.contrib = c.exists() ? c.data() : null; }catch(e){ G.contrib = null; }
    try{ const b = await FS.getDoc(D("bans", u)); G.ban = b.exists() ? b.data() : null; }catch(e){ G.ban = null; }
    // آخر دخول (مرة في اليوم) للإحصائيات
    try{ const k = "qc2_seen_"+u, d = Math.floor(now()/86400000); if (localStorage.getItem(k)!==String(d)){ await FS.setDoc(D("users", u), {seen:now(), name:auth.currentUser.displayName||"مستخدم"}, {merge:true}); localStorage.setItem(k, String(d)); } }catch(e){}
    window.dispatchEvent(new Event("qc2me"));
  }
  F.can = p => isAdmin() || (!!G.staff && !G.staffOff && !G.staff.off && !!G.perms[p]);
  F.isStaff = ()=> isAdmin() || (!!G.staff && !G.staffOff && !G.staff.off);
  F.isContrib = ()=> F.can("timing") || !!(G.contrib && G.contrib.state==="ok");
  F.contribState = ()=> G.contrib ? G.contrib.state : "";
  F.banState = ()=> G.ban;
  F.PERMS = PERMS; F.PERM_HELP = PERM_HELP; F.PERM_TPL = TEMPLATES; F.isAdmin = isAdmin; F.uid = uid;
  F.me = ()=> auth.currentUser;
  AU.onAuthStateChanged(auth, ()=>{ loadMe(); });
  async function log(act, target, extra){ try{ if (!F.isStaff()) return; await FS.addDoc(C("modlog"), Object.assign({by:uid(), name:(auth.currentUser.displayName||"—"), act:String(act).slice(0,80), target:String(target||"").slice(0,120), at:now()}, extra||{})); }catch(e){} }
  F.log = log;

  /* ---------- الإعجاب بالقلب: عدد حقيقي يراه الجميع ---------- */
  F.likeState = async vid=>{ const u = uid(); if (!u) return false; try{ return (await FS.getDoc(D("likes", vid+"_"+u))).exists(); }catch(e){ return false; } };
  F.like = async (vid, on)=>{
    const u = uid(); if (!u) throw new Error("login");
    const b = FS.writeBatch(db), lr = D("likes", vid+"_"+u), vr = D("videos", vid);
    if (on){ b.set(lr, {u, v:vid, at:now()}); b.update(vr, {likes:FS.increment(1)}); }
    else { b.delete(lr); b.update(vr, {likes:FS.increment(-1)}); }
    await b.commit();
    if (on){ try{ const v = (await FS.getDoc(vr)).data(); if (v && v.uid && v.uid!==u) F.notify(v.uid, "like", {vid, num:v.num||0}); }catch(e){} }
  };
  F.likers = async vid=>{ const s = await FS.getDocs(FS.query(C("likes"), FS.where("v","==",vid), FS.limit(200))); return s.docs.map(d=>d.data()).sort((x, y)=>(y.at||0) - (x.at||0)); };
  F.myLikes = async ()=>{ const u = uid(); if (!u) return []; const s = await FS.getDocs(FS.query(C("likes"), FS.where("u","==",u))); return s.docs.map(d=>d.data().v); };
  F.videoById = async id=>{ const s = await FS.getDoc(D("videos", id)); return s.exists() ? Object.assign({id:s.id}, s.data()) : null; };
  F.userVideos = async u=>{ const s = await FS.getDocs(FS.query(C("videos"), FS.where("uid","==",u))); return s.docs.map(d=>Object.assign({id:d.id}, d.data())).filter(v=>!v.hidden).sort((a,b)=>b.num-a.num); };
  F.savePins = async ids=>{ const u = uid(); if (!u) throw new Error("login"); await FS.setDoc(D("users", u), {pins:(ids||[]).slice(0, 3)}, {merge:true}); };
  F.userDoc = async u=>{ try{ const s = await FS.getDoc(D("users", u)); return s.exists() ? s.data() : null; }catch(e){ return null; } };
  F.saveMe = async o=>{ const u = uid(); if (!u) return; const ok = {}; for (const k of ["name","fav","bio","num"].concat(F.isStaff() ? ["photo","cover"] : [])) if (k in o) ok[k] = o[k]; await FS.setDoc(D("users", u), ok, {merge:true}); if (o.name){ try{ await AU.updateProfile(auth.currentUser, {displayName:o.name}); }catch(e){} } };


  /* ---------- الصور والخلفيات: تُراجَع قبل أن تظهر، ولكل شخص تغييران في اليوم ---------- */
  const today = ()=> Math.floor((now() - 18000000)/86400000);
  F.PIC_PER_DAY = 2;
  F.myPic = async ()=>{ const u = uid(); if (!u) return null; try{ const s = await FS.getDoc(D("pics", u)); return s.exists() ? s.data() : null; }catch(e){ return null; } };
  F.picLeft = async ()=>{ if (F.isStaff()) return 99; const p = await F.myPic(); if (p && p.blocked) return -1; return p && p.d===today() ? Math.max(0, F.PIC_PER_DAY - (p.n||0)) : F.PIC_PER_DAY; };
  // kind: "photo" أو "cover"، و img صورة مصغّرة بصيغة data:image/jpeg
  F.picSubmit = async (kind, img)=>{
    const u = uid(); if (!u) throw new Error("login");
    if (kind!=="photo" && kind!=="cover") throw new Error("kind");
    if (F.isStaff()){ await FS.setDoc(D("users", u), {[kind]: img}, {merge:true}); return "live"; }
    const p = await F.myPic(); if (p && p.blocked) throw new Error("blocked");
    const n = p && p.d===today() ? (p.n||0) : 0; if (n >= F.PIC_PER_DAY) throw new Error("limit");
    await FS.setDoc(D("pics", u), {[kind]: img, state:"wait", kind, at:now(), d:today(), n:n+1, name:auth.currentUser.displayName||"مستخدم", rej:(p && p.rej)||0}, {merge:false});
    return "wait";
  };
  F.picsQueue = async ()=>{ const s = await FS.getDocs(FS.query(C("pics"), FS.where("state","==","wait"))); return s.docs.map(d=>Object.assign({id:d.id}, d.data())).sort((a,b)=>a.at-b.at); };
  F.picDecide = async (p, ok, why)=>{
    if (ok){
      const b = FS.writeBatch(db);
      b.set(D("users", p.id), {[p.kind]: p[p.kind]}, {merge:true});
      b.set(D("pics", p.id), {state:"ok", rej:0, by:uid(), done:now(), [p.kind]: FS.deleteField()}, {merge:true});
      await b.commit();
    } else {
      const rej = (p.rej||0) + 1;
      await FS.setDoc(D("pics", p.id), {state:"no", why:String(why||"").slice(0,120), rej, blocked: rej >= 3, by:uid(), done:now(), [p.kind]: FS.deleteField()}, {merge:true});
    }
    log(ok ? "قبل صورة" : "رفض صورة", p.name||p.id);
  };
  F.picUnblock = async id=>{ await FS.setDoc(D("pics", id), {blocked:false, rej:0, state:"ok"}, {merge:true}); log("أعاد الصور لـ", id); };

  /* ---------- المشاهدات والمشاركات: عدد يزيد واحداً ---------- */
  /* استُعمل قالب هذا المقطع: يزيد عدّاده، وعدّاد المقطع الأصلي إن كان مصنوعاً من قالب غيره */
  F.tplUsed = async v=>{ if (!v || !v.id) return; try{ if (v.uid) F.notify(v.uid, "tpl", {vid:v.id, num:v.num||0}); }catch(e){}
    try{ await FS.updateDoc(D("videos", v.id), {tplUses: FS.increment(1)}); }catch(e){}
    try{ const og = v.src && v.src.r ? v.src : (v.from && typeof v.from==="object" ? v.from : null);
      if (og && og.r && +og.r!==+v.num){ const s = await FS.getDocs(FS.query(C("videos"), FS.where("num","==",+og.r), FS.limit(1))); const d = s.docs[0]; if (d && d.id!==v.id) await FS.updateDoc(D("videos", d.id), {tplUses: FS.increment(1)}); } }catch(e){} };
  F.bump = async (vid, key)=>{ if (key!=="views" && key!=="shares") return; try{ await FS.updateDoc(D("videos", vid), {[key]: FS.increment(1)}); }catch(e){} };
  /* ---------- مقاطع بحسب القارئ أو الخلفية أو التحدّي ---------- */
  const vids = snap=> snap.docs.map(d=>Object.assign({id:d.id}, d.data())).filter(v=>!v.hidden && (v.url || v.tg));
  F.videosWhere = async (field, val)=>{ if (!["reciter","bg","ch","uid","surah","num"].includes(field) || !val) return []; const s = await FS.getDocs(FS.query(C("videos"), FS.where(field,"==",val), FS.limit(120))); return vids(s).sort((a,b)=>b.num-a.num); };
  F.countWhere = async (field, val)=>{ try{ const r = await FS.getCountFromServer(FS.query(C("videos"), FS.where(field,"==",val))); return r.data().count; }catch(e){ return (await F.videosWhere(field, val)).length; } };

  /* ---------- المتابعة: قرّاء ومصمّمون ---------- */
  const fkey = t=> String(t||"").replace(/\//g, "-").slice(0, 110);
  F.follow = async (k, t, name, on)=>{
    const u = uid(); if (!u) throw new Error("login"); t = fkey(t); const ref = D("follows", u+"_"+k+"_"+t);
    if (on){
      // متابَع من قبل: السجل موجود، والقواعد لا تسمح بكتابته ثانية، فلا يُعدّ ذلك خطأ
      try{ if ((await FS.getDoc(ref)).exists()){ MYF = null; return; } }catch(e){}
      try{ await FS.setDoc(ref, {u, k, t, name:String(name||"").slice(0, 80), at:now()}); }
      catch(e){ let had = false; try{ had = (await FS.getDoc(ref)).exists(); }catch(x){} if (!had) throw e; MYF = null; return; }
      if (k==="u") F.notify(t, "follow", {});
    }
    else await FS.deleteDoc(ref);
    MYF = null;
  };
  let MYF = null;
  F.myFollows = async (force)=>{ const u = uid(); if (!u) return []; if (MYF && !force) return MYF; const s = await FS.getDocs(FS.query(C("follows"), FS.where("u","==",u))); MYF = s.docs.map(d=>d.data()); return MYF; };
  F.isFollowing = async (k, t)=> (await F.myFollows()).some(f=>f.k===k && f.t===fkey(t));
  F.followers = async (k, t)=>{ try{ const r = await FS.getCountFromServer(FS.query(C("follows"), FS.where("k","==",k), FS.where("t","==",fkey(t)))); return r.data().count; }catch(e){ return 0; } };
  /* مقاطع من تتابعهم (مصمّمين وقرّاء)، الأحدث أولاً */
  F.followingFeed = async ()=>{
    const fs = await F.myFollows(true), us = fs.filter(f=>f.k==="u").map(f=>f.t), rs = fs.filter(f=>f.k==="r").map(f=>f.name || f.t), out = new Map();
    const run = async (field, list)=>{ for (let i=0; i<list.length; i+=10){ const s = await FS.getDocs(FS.query(C("videos"), FS.where(field,"in",list.slice(i, i+10)), FS.limit(60))); for (const v of vids(s)) out.set(v.id, v); } };
    await Promise.all([run("uid", us), run("reciter", rs)]);
    return [...out.values()].sort((a,b)=>b.num-a.num).slice(0, 80);
  };

  /* ---------- الإشعارات: إعجاب بمقطعك أو متابعة لك ---------- */
  F.notify = async (to, kind, extra)=>{ const u = uid(); if (!u || !to || to===u) return; try{ await FS.addDoc(C("notifs"), Object.assign({to, from:u, fromName:auth.currentUser.displayName||"مستخدم", kind, read:false, at:now()}, extra||{})); }catch(e){} };
  F.myNotifs = async ()=>{ const u = uid(); if (!u) return []; const s = await FS.getDocs(FS.query(C("notifs"), FS.where("to","==",u), FS.limit(200))); return s.docs.map(d=>Object.assign({id:d.id}, d.data())).sort((a,b)=>b.at-a.at); };
  F.notifsRead = async list=>{ const b = FS.writeBatch(db); let n = 0; for (const x of list) if (!x.read){ b.update(D("notifs", x.id), {read:true}); n++; } if (n) await b.commit(); };

  /* ---------- التحدّي: آية أو سورة يختارها المطوّر، ومدة يحدّدها ---------- */
  F.challenges = async ()=>{ const s = await FS.getDocs(FS.query(C("chal"), FS.limit(50))); return s.docs.map(d=>Object.assign({id:d.id}, d.data())).sort((a,b)=>b.start-a.start); };
  F.activeChallenge = async ()=>{ const t = now(); return (await F.challenges()).find(c=>c.start <= t && c.end > t && !c.off) || null; };
  F.chalSave = async (id, o)=>{ if (id) await FS.setDoc(D("chal", id), o, {merge:true}); else await FS.addDoc(C("chal"), Object.assign({at:now(), by:uid()}, o)); log("تحدّي", o.title||id); };

  /* ---------- راسل المطوّر: محادثة لكل مستخدم، والردّ من المطوّر أو المشرف ---------- */
  F.myThread = async ()=>{ const u = uid(); if (!u) return null; const s = await FS.getDoc(D("msgs", u)); return s.exists() ? s.data() : null; };
  F.thread = async (tu)=>{ const s = await FS.getDocs(FS.query(C("msgs", tu, "m"), FS.orderBy("at","asc"), FS.limit(300))); return s.docs.map(d=>Object.assign({id:d.id}, d.data())); };
  F.send = async (tu, text, extra)=>{
    const u = uid(); if (!u) throw new Error("login"); text = String(text||"").trim().slice(0, 2000); if (!text) return;
    const staffSide = tu !== u, me = auth.currentUser, b = FS.writeBatch(db), m = FS.doc(C("msgs", tu, "m"));
    b.set(m, {by:u, role:staffSide ? (isAdmin() ? "dev" : "mod") : "user", name:me.displayName||"—", t:text, at:now()});
    const th = {last:text.slice(0, 140), at:now(), wait:!staffSide};
    if (!staffSide){ th.uid = u; th.name = me.displayName||"—"; th.num = (extra && extra.num) || ""; th.kind = (extra && extra.kind) || "msg"; th.n = FS.increment(1); th.seenU = now(); }
    else { th.n = FS.increment(1); th.ans = me.displayName||"—"; th.ansAt = now(); }
    b.set(D("msgs", tu), th, {merge:true});
    await b.commit();
    if (staffSide) log("ردّ على رسالة", tu);
  };
  F.inbox = async ()=>{ const s = await FS.getDocs(FS.query(C("msgs"), FS.orderBy("at","desc"), FS.limit(200))); return s.docs.map(d=>Object.assign({id:d.id}, d.data())); };
  F.threadMeta = async (tu, o)=>{ await FS.setDoc(D("msgs", tu), o, {merge:true}); };

  /* ---------- البلاغات والإخفاء والحظر ---------- */
  F.reports = async ()=>{ const s = await FS.getDocs(FS.query(C("reports"), FS.orderBy("at","desc"), FS.limit(200))); return s.docs.map(d=>Object.assign({id:d.id}, d.data())); };
  F.reportSet = async (id, o)=>{ await FS.updateDoc(D("reports", id), o); log("بلاغ: "+(o.state||""), id); };
  F.reportDel = async id=>{ await FS.deleteDoc(D("reports", id)); };
  F.report2 = async (v, why, kind)=>{ await FS.addDoc(C("reports"), {v:v.id, num:v.num||0, why:String(why||"").slice(0,200), by:uid()||"", at:now(), kind:kind||"video", owner:v.uid||"", state:"new"}); };
  F.setHidden = async (vid, on)=>{ await FS.updateDoc(D("videos", vid), {hidden:!!on}); log(on ? "إخفاء مقطع" : "إظهار مقطع", vid); };
  F.hiddenVideos = async ()=>{ const s = await FS.getDocs(FS.query(C("videos"), FS.where("hidden","==",true))); return s.docs.map(d=>Object.assign({id:d.id}, d.data())).sort((a,b)=>b.num-a.num); };
  F.ban = async (tu, o)=>{ if (o){ await FS.setDoc(D("bans", tu), Object.assign({at:now(), by:uid()}, o)); log(o.until ? "إيقاف مؤقت" : "حظر", tu); } else { await FS.deleteDoc(D("bans", tu)); log("رفع الحظر", tu); } };
  F.bans = async ()=>{ const s = await FS.getDocs(C("bans")); return s.docs.map(d=>Object.assign({id:d.id}, d.data())); };

  /* ---------- المشرفون: إضافة وصلاحيات وقوالب، وزر «أوقف الجميع»، والسجلّ، والمحادثة بينهم ---------- */
  F.staffList = async ()=>{ const s = await FS.getDocs(C("staff")); return s.docs.map(d=>Object.assign({id:d.id}, d.data())); };
  F.staffSet = async (tu, o)=>{ await FS.setDoc(D("staff", tu), Object.assign({at:now(), by:uid()}, o), {merge:true}); log("صلاحيات مشرف", tu); };
  F.staffDel = async tu=>{ await FS.deleteDoc(D("staff", tu)); log("إزالة مشرف", tu); };
  F.staffAllOff = async on=>{ await FS.setDoc(D("meta","staff"), {off:!!on, at:now()}); G.staffOff = !!on; };
  F.staffAllState = async ()=>{ try{ const m = await FS.getDoc(D("meta","staff")); return !!(m.exists() && m.data().off); }catch(e){ return false; } };
  F.modlog = async ()=>{ const s = await FS.getDocs(FS.query(C("modlog"), FS.orderBy("at","desc"), FS.limit(300))); return s.docs.map(d=>Object.assign({id:d.id}, d.data())); };
  F.modchat = async ()=>{ const s = await FS.getDocs(FS.query(C("modchat"), FS.orderBy("at","desc"), FS.limit(150))); return s.docs.map(d=>Object.assign({id:d.id}, d.data())).reverse(); };
  F.modsay = async t=>{ t = String(t||"").trim().slice(0, 1500); if (!t) return; await FS.addDoc(C("modchat"), {by:uid(), name:auth.currentUser.displayName||"—", role:isAdmin() ? "dev" : "mod", t, at:now()}); };
  F.findUser = async q=>{
    q = String(q||"").trim(); if (!q) return [];
    const out = new Map();
    try{ const s = await FS.getDoc(D("users", q)); if (s.exists()) out.set(s.id, Object.assign({id:s.id}, s.data())); }catch(e){}
    for (const [f, v] of [["num", q], ["name", q]]){ try{ const s = await FS.getDocs(FS.query(C("users"), FS.where(f,"==",v), FS.limit(10))); s.docs.forEach(d=>out.set(d.id, Object.assign({id:d.id}, d.data()))); }catch(e){} }
    return [...out.values()];
  };

  /* ---------- الإحصائيات ---------- */
  F.stats = async ()=>{
    const cnt = async q=>{ try{ return (await FS.getCountFromServer(q)).data().count; }catch(e){ return null; } };
    const d = 86400000, t = now();
    const [users, d1, d7, d30, j1, j7, j30, vids, staff, contrib] = await Promise.all([
      cnt(C("users")), cnt(FS.query(C("users"), FS.where("seen",">=", t-d))), cnt(FS.query(C("users"), FS.where("seen",">=", t-7*d))), cnt(FS.query(C("users"), FS.where("seen",">=", t-30*d))),
      cnt(FS.query(C("users"), FS.where("at",">=", t-d))), cnt(FS.query(C("users"), FS.where("at",">=", t-7*d))), cnt(FS.query(C("users"), FS.where("at",">=", t-30*d))),
      cnt(C("videos")), cnt(C("staff")), cnt(FS.query(C("contrib"), FS.where("state","==","ok")))]);
    let newest = []; try{ const s = await FS.getDocs(FS.query(C("users"), FS.orderBy("at","desc"), FS.limit(25))); newest = s.docs.map(x=>Object.assign({id:x.id}, x.data())); }catch(e){}
    let apk = null; try{ const r = await fetch("https://api.github.com/repos/www774475437-svg/quran-chroma/releases?per_page=100"); if (r.ok){ const rel = await r.json(); apk = rel.reduce((s, x)=>s + (x.assets||[]).reduce((a, b)=>a + (b.download_count||0), 0), 0); } }catch(e){}
    return {users, d1, d7, d30, j1, j7, j30, vids, staff, contrib, newest, apk};
  };

  /* ---------- إعلان للجميع، والتحديث الإجباري، والشارات ---------- */
  F.announce = async ()=>{ try{ const s = await FS.getDoc(D("meta","announce")); return s.exists() ? s.data() : null; }catch(e){ return null; } };
  F.setAnnounce = async o=>{ await FS.setDoc(D("meta","announce"), o ? Object.assign({at:now(), by:uid()}, o) : {on:false, at:now()}); log(o ? "إعلان للجميع" : "إيقاف الإعلان", o ? o.t : ""); };
  F.appMeta = async ()=>{ try{ const s = await FS.getDoc(D("meta","app")); return s.exists() ? s.data() : null; }catch(e){ return null; } };
  F.setAppMeta = async o=>{ await FS.setDoc(D("meta","app"), Object.assign({at:now()}, o), {merge:true}); };
  F.setBadge = async (tu, badge)=>{ await FS.setDoc(D("users", tu), {badge:badge||""}, {merge:true}); log(badge ? "شارة: "+badge : "إزالة شارة", tu); };
  F.badged = async ()=>{ const s = await FS.getDocs(FS.query(C("users"), FS.where("badge",">",""))); return s.docs.map(d=>Object.assign({id:d.id}, d.data())); };

  /* ---------- توقيت القرّاء كلمة بكلمة: يُنشر فيصل لكل من يفتح هذه الآيات بهذا القارئ ---------- */
  const wkey = (rk, s)=> String(rk).replace(/[\/#?\[\]]/g, "_")+"|"+s;
  F.getTiming = async (rk, s)=>{ try{ const x = await FS.getDoc(D("wtime", wkey(rk, s))); return x.exists() ? x.data() : null; }catch(e){ return null; } };
  F.putTiming = async (rk, s, ayah, words, label)=>{
    const ref = D("wtime", wkey(rk, s)), a = {}; a["a"+ayah] = {w:words.map(x=>[+x[0].toFixed(3), +x[1].toFixed(3)]), by:uid(), name:auth.currentUser.displayName||"—", at:now()};
    await FS.setDoc(ref, Object.assign({rk:String(rk), s, label:label||"", at:now()}, a), {merge:true});
    await FS.addDoc(C("modlog"), {by:uid(), name:auth.currentUser.displayName||"—", act:"نشر توقيت", target:(label||rk)+" — سورة "+s+" آية "+ayah, at:now(), kind:"timing", rk:String(rk), s, ayah, prev:null}).catch(()=>{});
  };
  F.delTiming = async (rk, s, ayah)=>{ await FS.updateDoc(D("wtime", wkey(rk, s)), {["a"+ayah]:FS.deleteField()}); log("حذف توقيت", rk+" — "+s+":"+ayah); };

  /* ---------- برنامج «ساهم في توقيت القرّاء» ---------- */
  F.contribAsk = async (note)=>{ const u = uid(); if (!u) throw new Error("login"); await FS.setDoc(D("contrib", u), {uid:u, name:auth.currentUser.displayName||"—", note:String(note||"").slice(0,300), at:now(), state:"wait"}); G.contrib = {state:"wait"};
    await F.send(u, "طلب المساهمة في توقيت القرّاء" + (note ? ":\n"+note : ""), {kind:"contrib"}); };
  F.contribs = async ()=>{ const s = await FS.getDocs(FS.query(C("contrib"), FS.orderBy("at","desc"), FS.limit(200))); return s.docs.map(d=>Object.assign({id:d.id}, d.data())); };
  F.contribSet = async (tu, state)=>{ await FS.setDoc(D("contrib", tu), {state, dec:now(), decBy:uid()}, {merge:true}); log(state==="ok" ? "قبول مساهم" : "رفض مساهم", tu); };

  /* ---------- 5.3: «اصنع مقطعك»، الحجز للمراجعة، حظر الجهاز، ودفعة الإعجابات ---------- */
  // كل ما صُنع من قالب مقطع (مع الأصل نفسه)
  F.videosFrom = async r=>{ r = +r||0; if (!r) return []; const out = new Map();
    try{ const s = await FS.getDocs(FS.query(C("videos"), FS.where("src.r","==",r), FS.limit(120))); vids(s).forEach(v=>out.set(v.id, v)); }catch(e){}
    try{ const s = await FS.getDocs(FS.query(C("videos"), FS.where("from.r","==",r), FS.limit(40))); vids(s).forEach(v=>out.set(v.id, v)); }catch(e){} // مقاطع 5.3–5.5
    try{ const s = await FS.getDocs(FS.query(C("videos"), FS.where("num","==",r), FS.limit(1))); vids(s).forEach(v=>out.set(v.id, v)); }catch(e){}
    return [...out.values()].sort((a,b)=>a.num-b.num); };
  // المحجوز للمراجعة: مقاطع بصوت من عند أصحابها لم يتعرف التطبيق أنها قرآن
  F.heldVideos = async ()=>{ const s = await FS.getDocs(FS.query(C("videos"), FS.where("hold","==","review"))); return s.docs.map(d=>Object.assign({id:d.id}, d.data())).sort((a,b)=>a.num-b.num); };
  F.holdDecide = async (v, ok, why)=>{ await FS.updateDoc(D("videos", v.id), ok ? {hidden:false, hold:"ok"} : {hidden:true, hold:"no", holdWhy:String(why||"").slice(0,120), holdAt:now()}); log(ok ? "قبل مقطعاً محجوزاً" : "رفض مقطعاً محجوزاً", "#"+(v.num||"")+" "+(v.author||"")); };
  // كم مرة حُذف لهذا الناشر مقطع بهذا السبب؟ (تدرّج المخالفة في LIVING)
  F.countWhy = async (tu, why)=>{ const s = await FS.getDocs(FS.query(C("videos"), FS.where("uid","==",tu))); return s.docs.filter(d=>{ const x = d.data(); return x.hold==="no" && String(x.holdWhy||"")===why; }).length; };
  F.okPic = async ()=>{ const u = uid(); if (u) await FS.setDoc(D("users", u), {okPic:now()}, {merge:true}); };
  // الإيقاف المؤقت إذا انتهت مدته يُرفع وحده حين يفتح المطوّر أو المشرف التطبيق (قواعد الخادم تمنع النشر ما بقي السجل)
  F.sweepBans = async ()=>{ if (!F.can("ban")) return; try{ for (const b of await F.bans()) if (b.until && b.until < now() && !b.noMsg){ await FS.deleteDoc(D("bans", b.id)); if (b.dev){ const ud = await F.userDoc(b.id).catch(()=>null); if (ud && ud.dev) await FS.deleteDoc(D("dbans", ud.dev)).catch(()=>{}); } } }catch(e){} };
  window.addEventListener("qc2me", ()=>setTimeout(()=>{ let d = 0; try{ d = +localStorage.getItem("qc_sweep")||0; }catch(e){} if (now() - d < 6*3600000) return; if (!F.can || !F.can("ban")) return; try{ localStorage.setItem("qc_sweep", String(now())); }catch(e){} F.sweepBans(); }, 4000));
  F.myVideoStates = async ()=>{ const u = uid(); if (!u) return []; const s = await FS.getDocs(FS.query(C("videos"), FS.where("uid","==",u))); return s.docs.map(d=>{ const x = d.data(); return {num:x.num, hidden:!!x.hidden, hold:x.hold||"", why:x.holdWhy||""}; }); };
  // معرّف الجهاز: رقم عشوائي يُحفظ في الجهاز، ويُسجَّل مع الحساب ليتمكن المطوّر من حظر الجهاز كله
  F.devId = ()=>{ let d = ""; try{ d = localStorage.getItem("qc_dev")||""; if (!d){ d = "d"+Date.now().toString(36)+Math.random().toString(36).slice(2, 12); localStorage.setItem("qc_dev", d); } }catch(e){} return d; };
  F.devBanOf = async dev=>{ try{ const s = await FS.getDoc(D("dbans", dev || F.devId())); return s.exists() ? s.data() : null; }catch(e){ return null; } };
  F.devBanSet = async (dev, o)=>{ if (!dev) return; if (o) await FS.setDoc(D("dbans", dev), Object.assign({at:now(), by:uid()}, o)); else await FS.deleteDoc(D("dbans", dev)); };
  F.devBans = async ()=>{ const s = await FS.getDocs(C("dbans")); return s.docs.map(d=>Object.assign({id:d.id}, d.data())); };
  // حظر الحساب مع جهازه: جهازه المسجّل يُحظر الآن، وإن لم يُعرف بعدُ سجّله تطبيقه عند أول فتح
  const _ban = F.ban;
  F.ban = async (tu, o)=>{
    await _ban(tu, o);
    try{
      if (o && o.dev){ const ud = await F.userDoc(tu); if (ud && ud.dev) await F.devBanSet(ud.dev, {u:tu, name:o.name||"", why:o.why||"", scope:o.scope||"pub", until:o.until||0}); }
      if (!o){ const s = await FS.getDocs(FS.query(C("dbans"), FS.where("u","==",tu))); for (const d of s.docs) await FS.deleteDoc(d.ref); }
    }catch(e){}
  };
  F.selfDevBan = async ()=>{ const u = uid(), b = G.ban; if (!u || !b || !b.dev) return; try{ await FS.setDoc(D("dbans", F.devId()), {u, name:b.name||"", why:b.why||"", scope:b.scope||"pub", until:b.until||0, at:now(), self:true}); }catch(e){} };
  AU.onAuthStateChanged(auth, async usr=>{ if (!usr) return; try{ const k = "qc_dev_saved_"+usr.uid, d = F.devId(); if (d && localStorage.getItem(k)!==d){ await FS.setDoc(D("users", usr.uid), {dev:d}, {merge:true}); localStorage.setItem(k, d); } }catch(e){} });
  // دفعة إعجابات: كل ما تجمّع يُكتب في طلب واحد
  F.likeMany = async map=>{
    const u = uid(); if (!u) throw new Error("login"); const ids = Object.keys(map||{}); if (!ids.length) return;
    for (let i=0; i<ids.length; i+=200){ const b = FS.writeBatch(db);
      for (const vid of ids.slice(i, i+200)){ const lr = D("likes", vid+"_"+u), vr = D("videos", vid); if (map[vid]){ b.set(lr, {u, v:vid, at:now()}); b.update(vr, {likes:FS.increment(1)}); } else { b.delete(lr); b.update(vr, {likes:FS.increment(-1)}); } }
      try{ await b.commit(); }
      catch(e){ for (const vid of ids.slice(i, i+200)){ try{ await F.like(vid, map[vid]); }catch(x){} } } // إن رُفضت الدفعة (إعجاب مكرر مثلاً) يُكتب كلٌّ وحده
    }
  };
  // تصحيح مقطع منشور (المطوّر أو مشرف له صلاحية «تعديل المقاطع»): يُرفع الملف المصحَّح ويُستبدل به ملف المقطع، ويبقى رقمه وناشره وإعجاباته
  F.fixUpload = async (blob, num, onP)=>{
    const u = auth.currentUser; if (!u) throw new Error("login");
    const tok = await u.getIdToken(), key = (+num||0)*100000 + (Math.floor(now()/1000) % 100000);
    const r = await new Promise((res, rej)=>{ const x = new XMLHttpRequest(); x.open("POST", "https://quran-align.www774475437.workers.dev/v/up?num="+key+"&notg=1"); x.setRequestHeader("authorization", "Bearer "+tok); x.setRequestHeader("content-type", "video/mp4");
      x.upload.onprogress = e=>{ if (e.lengthComputable && onP) onP(e.loaded/e.total); }; x.onload = ()=>res(x); x.onerror = ()=>rej(new Error("انقطع الاتصال أثناء الرفع")); x.send(blob); });
    if (r.status===429) throw new Error("وصلت حدّ الرفع اليومي في الخادم — جرّب غداً");
    if (r.status===413) throw new Error("المقطع أكبر من 40 ميغابايت");
    if (r.status<200 || r.status>=300) throw new Error("رفع المقطع: "+r.status);
    return JSON.parse(r.responseText);
  };
  F.fixVideo = async (v, o)=>{ const d = {url:o.url, size:o.size||0, w:o.w||0, h:o.h||0, dur:Math.round(o.dur||0), fixedBy:uid(), fixedAt:now()}; if (o.tpl) d.tpl = o.tpl; if (o.th) d.th = o.th; await FS.updateDoc(D("videos", v.id), d); log("تعديل مقطع", "#"+(v.num||"")+" "+(v.author||"")); };
  /* البلاغات: كل حساب يُحسب بلاغه مرة واحدة على المقطع، وإذا بلغ العدد الحدَّ الذي يضعه المطوّر أُخفي المقطع وحده حتى يُراجَع */
  let _cfg = null, _cfgAt = 0;
  F.repHide = async ()=>{ if (!_cfg || now() - _cfgAt > 600000){ try{ const s = await FS.getDoc(D("meta","config")); _cfg = s.exists() ? s.data() : {}; _cfgAt = now(); }catch(e){ _cfg = _cfg || {}; } } const n = _cfg.repHide; return n==null ? 3 : +n; };
  F.setRepHide = async n=>{ await FS.setDoc(D("meta","config"), {repHide:+n||0}, {merge:true}); _cfg = null; log("حدّ البلاغات", String(n)); };
  F.reportCount = async v=>{
    const u = uid(); if (!u || !v || !v.id || String(v.id).indexOf("pic:")===0) return;
    const N = await F.repHide(), vr = D("videos", v.id), sn = await FS.getDoc(vr); if (!sn.exists()) return;
    const cur = sn.data(), b = FS.writeBatch(db);
    b.set(D("repmark", v.id+"_"+u), {u, v:v.id, at:now()});
    if (N > 0 && (cur.reps||0) + 1 >= N && !cur.hidden) b.update(vr, {reps:FS.increment(1), hidden:true, hold:"reports"}); else b.update(vr, {reps:FS.increment(1)});
    await b.commit();
  };
  /* إحصائيات: من دخلوا اليوم بأسمائهم وأرقامهم، وأكثر الناشرين (من آخر ٣٠٠ مقطع) */
  F.seenSince = async t=>{ const s = await FS.getDocs(FS.query(C("users"), FS.where("seen",">=",t), FS.orderBy("seen","desc"), FS.limit(60))); return s.docs.map(d=>Object.assign({id:d.id}, d.data())); };
  // أكثر القوالب استعمالاً: المقاطع الأعلى في عدّاد «استعمل هذا القالب» (قراءة واحدة صغيرة)
  F.topTemplates = async (n)=>{ const s = await FS.getDocs(FS.query(C("videos"), FS.orderBy("tplUses","desc"), FS.limit(n||12))); return vids(s).filter(v=>(v.tplUses||0) > 0); };
  F.topPublishers = async ()=>{ const s = await FS.getDocs(FS.query(C("videos"), FS.orderBy("num","desc"), FS.limit(300))); const m = new Map(); s.docs.forEach(d=>{ const x = d.data(); if (!x.uid) return; const o = m.get(x.uid) || {id:x.uid, name:x.author||"", n:0, likes:0}; o.n++; o.likes += x.likes||0; if (!o.name && x.author) o.name = x.author; m.set(x.uid, o); }); return {total:s.size, list:[...m.values()].sort((a,b)=>b.n-a.n).slice(0, 15)}; };
  // أرقام الحساب نفسه (كم صمّم، كم حفظ، كم بصوته، كم نشر): تُكتب كلها في كتابة واحدة مع دفعة الإحصائيات
  /* ===== المنتدى (كما في «منتقيات الشعر»): رسائل كل يوم في سجل واحد، وآخر الرسائل في سجل يُقرأ مرة عند الفتح ===== */
  const FD = id => D("forum", id);
  F.fGet = async id=>{ const s = await FS.getDoc(FD(id)); return s.exists() ? s.data() : null; };
  F.fSet = (id, data)=> FS.setDoc(FD(id), data, {merge:true});
  F.fPush = (id, m)=> FS.setDoc(FD(id), {msgs:FS.arrayUnion(m)}, {merge:true});
  F.fPushU = (id, m)=> FS.updateDoc(FD(id), {msgs:FS.arrayUnion(m)});
  F.fPull = (id, m)=> FS.updateDoc(FD(id), {msgs:FS.arrayRemove(m)});
  F.fDel = id=> FS.deleteDoc(FD(id));
  F.fWatch = (id, cb)=>{ try{ return FS.onSnapshot(FD(id), s=>cb(s.exists() ? s.data() : null), ()=>{}); }catch(e){ return ()=>{}; } };
  F.fNotes = async u=>{ try{ const s = await FS.getDoc(D("forum_notes", u)); return s.exists() ? s.data() : {}; }catch(e){ return {}; } };
  F.fNotesSet = (u, data)=> FS.setDoc(D("forum_notes", u), data, {merge:true});
  F.fPicPut = async (data, kind)=>{ const r = await FS.addDoc(C("fpics"), {uid:uid(), data, kind:kind||"pic", at:now()}); return r.id; };
  F.fPicGet = async id=>{ const s = await FS.getDoc(D("fpics", id)); return s.exists() ? s.data() : null; };
  F.unreadCount = async ()=>{ const u = uid(); if (!u) return 0; try{ return (await FS.getCountFromServer(FS.query(C("notifs"), FS.where("to","==",u), FS.where("read","==",false)))).data().count; }catch(e){ return 0; } };
  F.usersCount = async (field, since)=>{ try{ return (await FS.getCountFromServer(FS.query(C("users"), FS.where(field,">=",since)))).data().count; }catch(e){ return null; } };
  F.topMakers = async ()=>{ const s = await FS.getDocs(FS.query(C("users"), FS.orderBy("made","desc"), FS.limit(20))); return s.docs.map(d=>Object.assign({id:d.id}, d.data())); };
  F.statUser = async o=>{ const u = uid(); if (!u) return; const inc = {}; for (const k of ["made","own","saves","pubs","mins"]) if (+o[k]) inc[k] = FS.increment(+o[k]); if (Object.keys(inc).length) await FS.setDoc(D("users", u), inc, {merge:true}); };
  F.pubsSince = async t=>{ try{ return (await FS.getCountFromServer(FS.query(C("videos"), FS.where("at",">=",t)))).data().count; }catch(e){ return null; } };

  window.QCFB = Object.assign(F, {});
  window.QC2FB = G;
  loadMe();
  window.dispatchEvent(new Event("qc2fb"));
}catch(e){ console.warn("qc2 firebase:", e); }
