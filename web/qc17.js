/* القرآن كروما — 2026.12.138: أصل المقطع في مربع صغير كما في يوتيوب، وصفحة «من صنع به»، و«شارك في الأجر» مثل «تبيان القرآن» */
(function(){
const SITE = "https://chromaquran.com/", W = "https://quran-align.www774475437.workers.dev";
const E = s => String(s == null ? "" : s).replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const cap = v => v && v.surah ? "سورة "+SURAH_NAMES[v.surah-1]+(vFrom(v) ? " · "+toAr(vFrom(v))+(v.to > vFrom(v) ? "–"+toAr(v.to) : "") : "") : "مقطع";
window.REMIX17 = {open:v=> MAKE.open(v)};

/* ---------- المربع الصغير أسفل الأزرار: صورة صاحب الأصل، والضغط يفتح كل ما صُنع به ---------- */
const ROOT = new Map();
function rootOf(v){                        // المقطع الأصلي الذي أُخذ منه القالب (قراءة واحدة لكل أصل)
  const og = vSrc(v), r = +(og && og.r) || 0; if (!r || r===+v.num) return Promise.resolve(v);
  if (!ROOT.has(r)) ROOT.set(r, (async ()=>{ for (let i = 0; i < 40 && !(window.QCFB && QCFB.videosWhere); i++) await new Promise(x=>setTimeout(x, 400));
    try{ const L = await QCFB.videosWhere("num", r); return (L && L[0]) || null; }catch(e){ ROOT.delete(r); return null; } })());
  return ROOT.get(r);
}
window.ORIG17 = {add(a, v){
  const sd = a.querySelector(".rSide"); if (!sd || !v.num || sd.querySelector(".rOrig")) return;
  const og = vSrc(v), b = document.createElement("button"); b.type = "button"; b.className = "rOrig"; b.setAttribute("aria-label", "أصل المقطع ومن صنع به");
  b.innerHTML = '<span class="avaL">'+E(REEL2.ini((og && og.a) || v.author))+'</span>';
  b.onclick = e=>{ e.stopPropagation(); try{ hap("tap"); }catch(x){} og && og.r ? TPLV.open(og.r, og.a) : TPLV.open(v.num, v.author); };
  sd.appendChild(b);
  rootOf(v).then(o=>{ if (o && o.uid) AVA.fill(b, o.uid, o.author); });
}};

/* ---------- صفحة الأصل: صورته واسم صاحبه، ثم «شاهد» و«حفظ»، ثم كل ما صُنع به، وزر الاستعمال أسفلها ---------- */
TPLV.open = function(r, a){
  PAGE2.open("صُنع من هذا المقطع", async pg=>{
    pg.body.innerHTML = '<div class="o17"><div class="o17H"><span class="o17P"></span><div><h3>…</h3><button type="button" class="o17A"><span class="ibAv"></span><b data-noi18n></b></button><small></small></div></div>'
      + '<div class="o17B"><button type="button" class="k"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2v13.6c0 .8.9 1.3 1.6.9l10.6-6.8c.6-.4.6-1.4 0-1.8L9.6 4.3C8.900 3.900 8 4.400 8 5.200z"/></svg>شاهد</button><button type="button" class="s">'+svgL("bookmark")+'<span>حفظ</span></button></div>'
      + '<div class="pfGrid2"></div><button type="button" class="btn primary o17U">'+svgL("magic")+'استعمل هذا المقطع</button></div>';
    const q = s=>pg.body.querySelector(s), g = q(".pfGrid2"), f = window.QCFB; if (!f || !f.videosFrom) return;
    let L = []; try{ L = await f.videosFrom(r); }catch(e){}
    L = L.filter(v=>!v.hidden);
    const isR = v=> +v.num===+r, o = L.find(isR) || L[0];
    if (!o){ q(".o17H").remove(); q(".o17B").remove(); q(".o17U").remove(); g.outerHTML = '<div class="hint" style="text-align:center;padding:30px 0">هذا المقطع لم يعد متاحاً.</div>'; return; }
    const pp = q(".o17P"); if (o.th){ const im = document.createElement("img"); im.alt = ""; im.src = o.th; pp.appendChild(im); }
    q("h3").textContent = cap(o); q(".o17A b").textContent = o.author || a || "—"; const n = L.length - (L.some(isR) ? 1 : 0);
    q(".o17H small").textContent = n ? "صُنع به "+(n===1 ? "مقطع واحد" : n===2 ? "مقطعان" : toAr(n)+(n < 11 ? " مقاطع" : " مقطعاً")) : "كن أول من يصنع به";
    const av = q(".o17A .ibAv"); av.textContent = REEL2.ini(o.author); if (o.uid) AVA.fill(av, o.uid, o.author);
    q(".o17A").onclick = ()=>{ if (o.uid) PUB.open(o.uid, o.author); };
    q(".k").onclick = ()=> VIEW1.open(o);
    const sb = q(".s"), isS = ()=>{ try{ return JSON.parse(localStorage.getItem("qc2_saved") || "[]").includes(o.id); }catch(e){ return false; } };
    const card = REEL2.build(o), ps = ()=>{ const on = card.querySelector(".rSave").classList.contains("on"); sb.classList.toggle("on", on); sb.querySelector("span").textContent = on ? "محفوظ" : "حفظ"; }; ps();
    sb.onclick = ()=>{ card.querySelector(".rSave").click(); setTimeout(ps, 60); };
    q(".o17U").onclick = ()=>{ try{ PAGE2.closeAll(); }catch(e){} MAKE.open(o); };
    for (const v of L.slice().sort((x, y)=> (isR(y) - isR(x)) || (y.num - x.num))){ const t = gridTile(v);
      if (isR(v)) t.insertAdjacentHTML("beforeend", '<span class="gO">الأصل</span>');
      else if (v.author){ const s = document.createElement("span"); s.className = "gA"; s.setAttribute("data-noi18n", ""); s.textContent = v.author; t.appendChild(s); }
      g.appendChild(t); }
  });
};

/* ---------- رابط المقطع: بطاقته أول لقطة منه ----------
   بعد نقل النطاق إلى Cloudflare يصير الرابط chromaquran.com/s/<المقطع> وفيه صورة المقطع. الملف links.json على الموقع يشغّله، فلا يلزم تحديث التطبيق */
let CL = 0; try{ CL = +localStorage.getItem("qc_cl") || 0; }catch(e){}
setTimeout(()=>{ if (!navigator.onLine) return; fetch(SITE+"links.json", {cache:"no-store"}).then(r=>r.ok ? r.json() : null).then(j=>{ if (!j) return; CL = j.s ? 1 : 0; try{ localStorage.setItem("qc_cl", CL); }catch(e){} }).catch(()=>{}); }, 4000);
REEL2.appLink = v => SITE+(v && v.id ? (CL ? "s/"+encodeURIComponent(v.id) : "?v="+encodeURIComponent(v.id)) : "");

/* ---------- «شارك في الأجر» ---------- */
function code(){ let c = ""; try{ c = localStorage.getItem("qc_ref") || ""; if (!/^[a-z0-9]{8}$/.test(c)){ c = [...crypto.getRandomValues(new Uint8Array(8))].map(b=>"abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join(""); localStorage.setItem("qc_ref", c); } }catch(e){} return c; }
const link = ()=> SITE+"go.html?r="+code();
async function shareApp(){
  const l = link(), text = "تطبيق «القرآن كروما»: اصنع مقطعاً قرآنياً جميلاً في دقيقة، بصوت القارئ الذي تحب.";
  try{ if (navigator.share) await navigator.share({title:"القرآن كروما", text, url:l}); else { await navigator.clipboard.writeText(text+"\n"+l); tipToast("تم النسخ ✓"); } }catch(e){}
}
const LEAF = '<svg class="s17L" viewBox="0 0 96 96" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M48 88C47 66 48 40 50 10"/><path fill="currentColor" stroke="none" d="M50 30C62 28 72 20 76 8 62 8 51 16 50 30zM49 50c13-1 25-8 30-20-15-1-28 7-30 20zM48 70c13 0 26-7 32-19-16-2-30 6-32 19z"/><path d="M49 34C38 31 29 23 26 12c13 1 22 9 23 22zM48 54C35 53 24 45 19 33c15 0 27 8 29 21zM48 74c-14 0-27-7-33-19 16-2 31 6 33 19z"/></svg>';
window.SHARE17 = {link, open(){
  PAGE2.open("الأجر بالنشر", r=>{
    r.body.innerHTML = '<div class="s17"><div class="s17C top">'+LEAF+'<h3>«مَن دَلَّ على خيرٍ فله مثلُ أجرِ فاعلِه»</h3><small>رواه مسلم</small><p>كل من صنع مقطعاً أو سمع آية بسبب دعوتك فلك مثل أجره بإذن الله.</p></div>'
      + '<div class="s17C num"><b class="n">…</b><span>فتحوا رابطك</span></div>'
      + '<div class="s17C"><span class="lb">رابطك</span><div class="lk"><span dir="ltr"></span><button type="button" aria-label="نسخ">'+svgL("copy")+'</button></div><p class="pt">من يفتحه على الآيفون يذهب إلى App Store، ومن يفتحه على أندرويد يذهب إلى موقع التطبيق.</p></div>'
      + '<button type="button" class="btn primary go">'+svgL("share")+'شارك التطبيق</button></div>';
    r.body.querySelector(".lk span").textContent = link();
    r.body.querySelector(".lk button").onclick = async ()=>{ try{ await navigator.clipboard.writeText(link()); tipToast("تم النسخ ✓"); }catch(e){} };
    r.body.querySelector(".go").onclick = ()=>{ try{ hap("tap"); }catch(e){} shareApp(); };
    fetch(W+"/ref/"+code()).then(x=>x.json()).then(j=>{ if (typeof j.n !== "number") throw 0; r.body.querySelector(".n").textContent = toAr(j.n); }).catch(()=>{ const c = r.body.querySelector(".num"); if (c) c.remove(); });
  });
}};
})();
