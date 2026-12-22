/* qc8.js — مقدّمة التطبيق (أول ما يفتحه المستخدم، ومن الإعدادات ← «المقدمة والمميزات»).
   تسع صفحات. المقاطع التي فيها مقاطع حقيقية منشورة في صفحة «المقاطع»، تُجلب عند الفتح،
   والصوت مغلق حتى يضغط المستخدم. إن لم يكن إنترنت ظهرت معاينة مكتوبة مكان المقطع. */
(function(){
"use strict";
const LSK = "qc_intro1";
const I = window.I18N, T = (k, v)=> I ? I.t(k, v) : k;
const AR = n => I ? I.num(n) : (typeof toAr==="function" ? toAr(n) : String(n));
const brand = ()=> I && !I.arabicScript() ? 'Quran <span>Chroma</span>' : (I && I.lang!=="ar" ? T("Quran Chroma") : 'القرآن <span>كروما</span>');
const arD = s => String(s==null ? "" : s).replace(/\d+/g, m=>AR(m));
const esc = s => String(s==null ? "" : s).replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const mmss = t => { t = Math.max(0, Math.floor(t||0)); return AR(Math.floor(t/60)) + ":" + AR(String(t%60).padStart(2, "0")); };
const sv = (d, f)=>'<svg viewBox="0 0 24 24" '+(f ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"')+' aria-hidden="true">'+d+'</svg>';
const IC = {
  sndOn: sv('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>'),
  sndOff: sv('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>'),
  play: sv('<path d="M8 5.2v13.6a.6.6 0 0 0 .9.5l11-6.8a.6.6 0 0 0 0-1L8.9 4.7a.6.6 0 0 0-.9.5z"/>', 1),
  pause: sv('<rect x="6" y="5" width="4.2" height="14" rx="1.2"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.2"/>', 1),
  heart: sv('<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.2 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>'),
  save: sv('<path d="M6.5 4h11v16l-5.5-4-5.5 4z"/>'),
  share: sv('<path d="M12 15V4M8 7.5L12 4l4 3.5M5 13v6h14v-6"/>'),
  head: sv('<path d="M4.5 14.5v-2a7.5 7.5 0 0 1 15 0v2"/><rect x="3.5" y="13.5" width="4" height="6" rx="1.6"/><rect x="16.5" y="13.5" width="4" height="6" rx="1.6"/>'),
  book: sv('<path d="M12 6.5c-2-1.4-4.6-1.8-7.5-1.5v13c2.9-.3 5.5.1 7.5 1.5 2-1.4 4.6-1.8 7.5-1.5V5c-2.9-.3-5.5.1-7.5 1.5zM12 6.5v13"/>'),
  eye: sv('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),
  next: sv('<path d="M14.5 5.5L8 12l6.5 6.5"/>'),
  plus: sv('<path d="M12 5v14M5 12h14"/>'),
  globe: sv('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.5 3.6 5.3 3.6 8.5s-1.2 6-3.6 8.5M12 3.5C9.6 6 8.4 8.8 8.4 12s1.2 6 3.6 8.5"/>'),
  check: sv('<path d="M5 12.5l4.5 4.5L19 7.5"/>')
};

/* ---------- الآية التي تُتلى في صفحة التوقيت: الرعد ٢٨ ---------- */
const AY = {s:13, a:28, name:"سورة الرعد · 28", W:["ٱلَّذِينَ", "ءَامَنُواْ", "وَتَطۡمَئِنُّ", "قُلُوبُهُم", "بِذِكۡرِ", "ٱللَّهِۗ", "أَلَا", "بِذِكۡرِ", "ٱللَّهِ", "تَطۡمَئِنُّ", "ٱلۡقُلُوبُ"],
  tf:"ألا بطاعة الله وذكره تسكن القلوب وتستأنس.", tf2:"ويهدي الذين تسكن قلوبهم بتوحيد الله وذكره فتطمئن، ألا بطاعة الله وذكره وثوابه تسكن القلوب وتستأنس.", tr2:"Those who have believed and whose hearts are assured by the remembrance of Allah. Unquestionably, by the remembrance of Allah hearts are assured.", tr:"Unquestionably, by the remembrance of Allah hearts are assured."};
const RECS = [["Nasser_Alqatami_128kbps", "ناصر القطامي"], ["Maher_AlMuaiqly_64kbps", "ماهر المعيقلي"], ["Minshawy_Murattal_128kbps", "محمد صديق المنشاوي"], ["Saood_ash-Shuraym_128kbps", "سعود الشريم"]];
/* توقيت كلمات الآية من تسجيل القارئ نفسه (نموذج تبيان)، وماهر يعيد أول الآية والقطامي آخرها، فيُتابَع التلوين في الإعادة أيضاً */
const TM = {"Maher_AlMuaiqly_64kbps":[1,0,81,2,81,157,3,157,300,4,300,470,5,470,534,6,534,683,1,683,771,2,771,852,3,852,992,4,992,1157,5,1157,1221,6,1221,1371,7,1371,1418,8,1418,1480,9,1480,1541,10,1541,1685,11,1685,1849],
  "Nasser_Alqatami_128kbps":[1,13,132,2,132,243,3,243,424,4,424,739,5,739,825,6,825,1026,7,1056,1113,8,1113,1196,9,1196,1281,10,1281,1458,11,1458,1814,7,1814,1880,8,1880,1964,9,1964,2047,10,2047,2195,11,2195,2539],
  "Alafasy_128kbps":[1, 6, 143, 2, 144, 262, 3, 263, 471, 4, 472, 662, 5, 663, 754, 6, 755, 1089, 7, 1090, 1153, 8, 1154, 1253, 9, 1254, 1335, 10, 1336, 1550, 11, 1551, 1795]};
/* صفحة الخلفيات: أربع خلفيات حقيقية (مكتبة «تبيان القرآن») لأربع آيات من طه، كل واحدة ١٫٧٥ ثانية = ٧ ثوانٍ */
const BGB = "https://raw.githubusercontent.com/www774475437-svg/smart-mushaf/watch-bg", SLIDE = 1750;
const BGS = [{id:"vforest1", v:1}, {id:"night1"}, {id:"mosque2"}, {id:"sea2"}];
const BGR = [["قَالَ رَبِّ ٱشۡرَحۡ لِي صَدۡرِي ٢٥", "قال موسى: رب وسِّع لي صدري،"], ["وَيَسِّرۡ لِيٓ أَمۡرِي ٢٦", "وسَهِّل لي أمري،"], ["وَٱحۡلُلۡ عُقۡدَةٗ مِّن لِّسَانِي ٢٧", "وأطلق لساني بفصيح المنطق؛"], ["يَفۡقَهُواْ قَوۡلِي ٢٨", "ليفهموا كلامي."]];
/* عبارات صفحة المعنى: طه ١٠ مقسّمة عند وقفاتها */
const ROWS = [["إِذۡ رَءَا نَارٗا فَقَالَ لِأَهۡلِهِ", "حين رأى في الليل نارًا موقدة فقال لأهله:", "When he saw a fire and said to his family,"],
  ["ٱمۡكُثُوٓاْ إِنِّيٓ ءَانَسۡتُ نَارٗا", "انتظروا لقد أبصرت نارًا،", "“Stay here; indeed, I have perceived a fire;"],
  ["لَّعَلِّيٓ ءَاتِيكُم مِّنۡهَا بِقَبَسٍ", "لعلي أجيئكم منها بشعلة تستدفئون بها،", "perhaps I can bring you a torch"],
  ["أَوۡ أَجِدُ عَلَى ٱلنَّارِ هُدٗى", "أو أجد عندها هاديًا يدلنا على الطريق.", "or find at the fire some guidance.”"]];

let el = null, built = false, isOpen = false, onClose = null, cur = 0, snd = false, timers = [], clips = null, pick = {};
const q = s => el.querySelector(s), qa = s => el.querySelectorAll(s);
const later = (f, ms)=>{ const t = setTimeout(f, ms); timers.push(t); return t; };
const every = (f, ms)=>{ const t = setInterval(f, ms); timers.push(t); return t; };
const clearT = ()=>{ timers.forEach(t=>{ clearTimeout(t); clearInterval(t); }); timers = []; };

/* ---------- المقاطع الحقيقية ---------- */
async function loadClips(){
  const mask = ["num","cap","reciter","author","views","likes","dur","w","h","url","th","hidden"].map(f=>"mask.fieldPaths="+f).join("&");
  const r = await fetch("https://firestore.googleapis.com/v1/projects/quran-chroma/databases/(default)/documents/videos?pageSize=80&"+mask);
  const j = await r.json(), seen = {};
  const val = v => !v ? null : v.stringValue!==undefined ? v.stringValue : v.integerValue!==undefined ? +v.integerValue : v.doubleValue!==undefined ? +v.doubleValue : v.booleanValue!==undefined ? v.booleanValue : null;
  return (j.documents||[]).map(d=>{ const f = d.fields||{}, g = k => val(f[k]);
      return {id:d.name.split("/").pop(), cap:g("cap")||"", reciter:g("reciter")||"", author:g("author")||"", views:g("views")||0, likes:g("likes")||0, dur:g("dur")||0, w:g("w")||16, h:g("h")||9, url:g("url")||"", th:g("th")||"", hidden:!!g("hidden")}; })
    .filter(v=>!v.hidden && /^https:\/\//.test(v.url))
    .sort((a, b)=>(b.views - a.views) || (b.th.length - a.th.length))
    .filter(v=>{ const k = v.cap+"|"+v.reciter; if (seen[k]) return false; seen[k] = 1; return true; });
}
function choose(){
  const L = clips||[]; if (!L.length){ pick = {}; return; }
  const land = L.filter(v=>v.w >= v.h), port = L.filter(v=>v.h > v.w).sort((a, b)=>b.dur - a.dur);
  const hero = land[0] || L[0], watch = land.find(v=>v!==hero) || hero;
  pick = {hero, watch, port:port[0] || hero, next:L.filter(v=>v!==watch).slice(0, 3)};
}
/* «طه · ٢٥–٣٦» → «سورة طه · ٢٥–٣٦» بلغة المستخدم */
const SNAMES = (typeof SURAH_NAMES!=="undefined" ? SURAH_NAMES : []);
function title(v){ if (!v) return ""; const m = /^\s*([^·\d٠-٩]+?)\s*·\s*(.+)$/.exec(String(v.cap||"")); if (!m) return arD(v.cap);
  const nm0 = m[1].trim(), i = SNAMES.indexOf(nm0) + 1, nm = I && i ? I.surah(i, nm0) : nm0, rng = String(m[2]).replace(/[٠-٩]/g, d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\d+/g, x=>AR(x));
  return T("Surah {name} · {n}", {name:nm, n:rng}); }
const REC = n => I ? I.reciter(n) : n;

/* ---------- مشغّل واحد يتنقل بين الصفحات ---------- */
const V = document.createElement("video");
V.playsInline = true; V.setAttribute("playsinline", ""); V.setAttribute("webkit-playsinline", ""); V.muted = true; V.loop = true; V.preload = "auto"; V.className = "niV";
let vClip = null, vMute = false;
/* صوت المقدمة: تلاوات الإعلان نفسها في ملف واحد (intro-bg.m4a) */
const SEG = [1.15, 17.75, 44.9, 61.9, 74.65, 88.15, 98.4, 110.4, 126.65, 146.4, 155.4, 160.5]; // صفحة التوقيت صارت مقطع فارس عباد (٢٧٫١٥ ث)
const BG = new Audio(); BG.preload = "auto"; BG.setAttribute("playsinline", "");
let bgSrc = false, own = false, autoOff = false;
function bgOn(){ return snd && !own; }
// موضع كل صفحة في الإعلان (بحسب نوع الصفحة، لا رقمها، فبعض الصفحات قد تغيب)
const AD = ["niHero","niSync","niUpl","niMean","niDes","niBg","niSz","niWatch","niMore","niEnd"];
function segI(){ const st = el && el.querySelector(".niP.on .niStage"); if (st) for (let k = 0; k < AD.length; k++) if (st.classList.contains(AD[k])) return k; return Math.min(cur, SEG.length-2); }
/* [5.31] صوت المقدمة يتبع قارئ الصفحة. في الملف أربع تلاوات متتابعة، ولكل تلاوة صفحاتها:
   - الانتقال إلى صفحة بقارئ آخر ينقل الصوت إليه فوراً، من أول تلاوته.
   - التقليب بين صفحات القارئ نفسه لا يقطع تلاوته ولا يعيدها.
   - الرجوع إلى قارئ سبق يبدأ تلاوته من أولها.
   - وإن طال البقاء أعاد تلاوته حين تنتهي. */
const REC_SEG = [[1.15, 17.72], [17.75, 44.88], [44.95, 117.3], [117.56, 160.45]];
const PG_REC = {niHero:0, niSync:1, niUpl:2, niMean:2, niDes:2, niBg:2, niSz:2, niWatch:3, niMore:3, niEnd:3};
let bgRec = -1, bgLoopT = 0;
function recI(){ const st = el && el.querySelector(".niP.on .niStage"); if (st) for (const k in PG_REC) if (st.classList.contains(k)) return PG_REC[k]; return 0; }
function bgSeek(t){ const set = ()=>{ try{ BG.currentTime = t; }catch(e){} }; if (BG.readyState >= 1) set(); else BG.addEventListener("loadedmetadata", set, {once:true}); }
function bgGo(){
  if (!bgOn() || !isOpen){ try{ BG.pause(); }catch(e){} return; }
  if (!bgSrc){ bgSrc = true; BG.src = (typeof TBASE!=="undefined" ? TBASE : "") + "intro-bg.m4a?v=4"; }
  const r = recI();
  if (r !== bgRec){ bgRec = r; bgSeek(REC_SEG[r][0]); }
  if (BG.paused){ const p = BG.play(); if (p && p.catch) p.catch(()=>{ autoOff = true; setSnd(false); }); }
  // كل تلاوة تدور داخل حدّيها: إذا بلغت آخرها عادت إلى أولها
  if (!bgLoopT) bgLoopT = setInterval(()=>{ if (!isOpen || bgRec < 0 || BG.paused || BG.seeking) return; const s = REC_SEG[bgRec], t = BG.currentTime; if (t >= s[1] - 0.04 || t < s[0] - 0.6){ try{ BG.currentTime = s[0]; }catch(e){} } }, 40);
}
BG.addEventListener("ended", ()=>{ if (bgRec >= 0){ try{ BG.currentTime = REC_SEG[bgRec][0]; }catch(e){} } if (bgOn() && isOpen){ const p = BG.play(); if (p && p.catch) p.catch(()=>{}); } });
function mount(slot, clip, mute){
  if (!slot || !clip) return false;
  vMute = !!mute;
  if (V.parentNode!==slot) slot.insertBefore(V, slot.firstChild);
  if (vClip!==clip){ vClip = clip; if (clip.th) V.poster = clip.th; else V.removeAttribute("poster"); V.src = clip.url; }
  const sy = slot.querySelector(".niSy"); if (sy) sy.remove();
  V.muted = !snd || vMute || bgOn(); const p = V.play();
  // إن منع النظام الصوت بلا ضغطة: يعمل المقطع صامتاً ويعود زر «اضغط لتسمع»
  if (p && p.catch) p.catch(()=>{ if (!V.muted){ setSnd(false); const p2 = V.play(); if (p2 && p2.catch) p2.catch(()=>{}); } });
  slot.classList.add("has"); return true;
}
function vStop(){ try{ V.pause(); }catch(e){} }
function synth(slot){ if (slot && !slot.querySelector(".niSy")) slot.insertAdjacentHTML("beforeend", '<div class="niSy"><b>'+AY.W.slice(6).join(" ")+'</b><span>'+AY.tf+'</span></div>'); }
function setSnd(on){
  snd = !!on; V.muted = !snd || vMute || bgOn(); bgGo();
  const b = q("#niSnd"); if (b){ b.innerHTML = snd ? IC.sndOn : IC.sndOff; b.classList.toggle("on", snd); b.setAttribute("aria-label", snd ? T("Turn sound off") : T("Turn sound on")); }
  el.classList.toggle("snd", snd);
  const P = PG[cur]; if (P && P.onSnd) P.onSnd();
}
function flash(pl, ic){ const f = pl.querySelector(".niFl"); if (!f) return; f.innerHTML = ic; f.classList.remove("go"); void f.offsetWidth; f.classList.add("go"); }
function plTap(pl){ if (!vClip) return; if (!snd){ setSnd(true); if (V.paused){ const p = V.play(); if (p && p.catch) p.catch(()=>{}); } flash(pl, IC.sndOn); return; }
  if (V.paused){ const p = V.play(); if (p && p.catch) p.catch(()=>{}); flash(pl, IC.play); } else { V.pause(); flash(pl, IC.pause); } }
const plHTML = (id, note)=>'<div class="niPl" id="'+id+'"><div class="niSlot"></div><span class="niFl"></span>'
  + '<button type="button" class="niUnm">'+IC.sndOff+'<span>'+T("Tap to listen")+'</span></button>'
  + (note ? '<span class="niReal">'+note+'</span>' : '') + '<span class="niPlT"></span><div class="niPlBar"><i></i></div></div>';
function plSize(pl, clip, maxH){ const st = pl.parentNode, W = st.clientWidth, r = clip ? clip.w/clip.h : 16/9; let w = W, h = w/r; if (h > maxH){ h = maxH; w = h*r; } pl.style.width = Math.round(w)+"px"; pl.style.height = Math.round(h)+"px"; }
function plTick(){ const pl = el.querySelector(".niP.on .niPl"); if (!pl || V.parentNode!==pl.querySelector(".niSlot")) return;
  const d = V.duration || (vClip && vClip.dur) || 0, t = V.currentTime || 0;
  pl.querySelector(".niPlBar i").style.width = (d ? Math.min(100, t/d*100) : 0) + "%"; pl.querySelector(".niPlT").textContent = d ? mmss(t) + " / " + mmss(d) : ""; }

/* ---------- الصفحات ---------- */
const head = (n, ov, h, p)=>'<div class="niTxt"><div class="niOv rv" style="--d:.05s"><i>'+AR("0"+n)+'</i>'+ov+'</div><h2 class="rv" style="--d:.12s">'+h+'</h2><p class="rv" style="--d:.2s">'+p+'</p></div>';
const PG = [
/* ١ — الغلاف: مقطع حقيقي يعمل */
{ vid:1, html: ()=>'<div class="niStage niHero"><canvas class="niAmb" width="32" height="18"></canvas>' + plHTML("niHeroPl", T("Real clip made with the app"))
    + '<div class="niPop pp niWho" style="--d:.9s"></div></div>'
    + '<div class="niTxt"><div class="niOv rv" style="--d:.05s"><i>'+AR("01")+'</i>'+T("Quran Chroma")+'</div><h1 class="rv" style="--d:.12s">'+T("Make a Quran clip<br>in your reciter's voice")+'</h1><p class="rv" style="--d:.2s">'+T("Pick the verses and the reciter. The app writes every word at its moment and gives you a clip ready to share.")+'</p></div>',
  enter(){ const pl = q("#niHeroPl"), slot = pl.querySelector(".niSlot"), c = pick.hero;
    plSize(pl, c, Math.max(150, pl.parentNode.clientHeight - 30));
    if (c){ mount(slot, c); const w = q(".niWho"); w.innerHTML = '<u>'+esc((c.author||"م").trim().charAt(0))+'</u><span><b>'+esc(title(c))+'</b><small>'+esc(c.reciter ? T("Recited by {name}", {name:REC(c.reciter)}) : c.author)+'</small></span>'; w.hidden = false;
      const cv = q(".niAmb"), cx = cv.getContext("2d"); every(()=>{ if (V.readyState >= 2){ try{ cx.drawImage(V, 0, 0, 32, 18); cv.classList.add("on"); }catch(e){} } }, 160);
      // مقطع الإعلان نفسه (طه بصوت الطبلاوي): الصورة تتبع صوت المقدمة، فيبدأ معاً من «وَيَسِّرۡ لِيٓ أَمۡرِي»
      if (/طه/.test(title(c)) && /الطبلاوي/.test(c.reciter||"")) every(()=>{ if (!bgOn() || BG.paused || BG.currentTime >= SEG[1]) return; const want = BG.currentTime + 3.08; if (V.readyState >= 1 && Math.abs((V.currentTime||0) - want) > 0.35) try{ V.currentTime = want; }catch(e){} }, 200);
    } else { synth(slot); q(".niWho").hidden = true; } },
  leave(){} },
/* ٢ — التوقيت: مقطع حقيقي صُنع بالتطبيق (سورة النجم بصوت فارس عباد)، صوته في موسيقى المقدمة نفسها فيبقى متزامناً */
{ html: ()=>'<div class="niStage niSync"><div class="niFr niSyF"><video class="niSyV" muted playsinline preload="auto" src="'+(typeof TBASE!=="undefined" ? TBASE : "")+'intro-sync.mp4"></video><div class="niFrBar"><i></i></div></div>'
    + '<div class="niRecs"><span class="niRec on pp" style="--d:.45s">'+REC("فارس عباد")+'</span></div>'
    + '<div class="niHint rv" style="--d:.9s">'+T("Surah {name} · {n}", {name:I ? I.surah(53, "النجم") : "النجم", n:AR(1)+"–"+AR(8)})+' · '+T("Real clip made with the app")+'</div></div>'
    + head(2, T("Timing"), T("Every word at its moment"), T("{n} reciters, and each word lights up the moment the reciter says it. No manual adjusting.", {n:AR(typeof RECITERS!=="undefined" ? RECITERS.length : 40)})),
  st:{t0:0}, D:27.15,
  tick(){ const v = q(".niSyV"); if (!v) return;
    // مع الصوت: الفيديو يتبع موسيقى المقدمة (فيها تلاوته)؛ وبلا صوت: يعمل وحده ويعيد من أوله
    let t; if (snd && !BG.paused && BG.currentTime >= SEG[1] - 0.2 && BG.currentTime < SEG[2]){ t = Math.max(0, BG.currentTime - SEG[1]); if (Math.abs((v.currentTime||0) - t) > 0.35) try{ v.currentTime = t; }catch(e){} }
    else { t = v.currentTime || 0; if (t >= this.D - 0.05){ try{ v.currentTime = 0; }catch(e){} } }
    if (v.paused){ const p = v.play(); if (p && p.catch) p.catch(()=>{}); }
    q(".niFrBar i").style.width = Math.min(100, t/this.D*100)+"%"; },
  enter(){ const v = q(".niSyV"); if (v){ v.muted = true; const p = v.play(); /* يكمل من حيث وقف */ if (p && p.catch) p.catch(()=>{}); } every(()=>this.tick(), 120); },
  onSnd(){ },
  leave(){ const v = q(".niSyV"); if (v) try{ v.pause(); }catch(e){} },
  init(){ } },
/* — تلاوتك أنت: ترفع صوتاً أو فيديو، والتطبيق يستخرج الصوت ويعرف الآيات ويوقّت الكلمات */
{ html: ()=>'<div class="niStage niUpl"><div class="niFile pp" style="--d:.15s"><i>'+IC.sndOn+'</i><span><b>'+T("My recitation")+'</b><small>MP3 · MP4 · M4A</small></span><em class="niWv">'+Array.from({length:22}, (_, i)=>'<u style="--h:'+(25+((i*37)%70))+'%;--d:'+(-((i*0.13)%1.1)).toFixed(2)+'s"></u>').join("")+'</em></div>'
    + '<ol class="niPipe">'+[[T("Extracts the audio"), T("From an audio or video file")], [T("Recognizes the verses you recited"), T("Surah {name} · {n}", {name:I ? I.surah(20, "طه") : "طه", n:AR(25)+"–"+AR(28)})], [T("Times every word"), T("And splits the verses at your pauses")], [T("The chroma is ready"), T("In minutes")]].map(r=>'<li><i></i><span><b>'+r[0]+'</b><small>'+r[1]+'</small></span></li>').join("")+'</ol></div>'
    + head(3, T("Your recitation"), T("Or upload your own recitation"), T("Audio or video from your phone. The app knows what you recited and arranges it by itself, with no typing and no adjusting.")),
  enter(){ const L = qa(".niPipe li"); L.forEach(x=>{ x.className = ""; }); let i = 0; const step = ()=>{ if (i > 0) L[i-1].className = "ok"; if (i < L.length){ L[i].className = "run"; i++; later(step, i===L.length ? 1500 : 2600); } else later(()=>{ L.forEach(x=>{ x.className = ""; }); i = 0; later(step, 500); }, 7000); }; later(step, 900); },
  leave(){} },
/* ٣ — المعنى: التفسير والترجمة والتقسيم */
{ html: ()=>'<div class="niStage niMean"><div class="niFr"><span class="niFrT">'+T("Surah {name} · {n}", {name:I ? I.surah(20, "طه") : "طه", n:AR(10)})+'</span><div class="niM"><div class="mA"></div><div class="mT"></div><div class="mE"></div></div><div class="niSeg">'+ROWS.map(()=>'<i></i>').join("")+'</div></div>'
    + '<div class="niSws">' + [["tf", T("Tafsir (Al-Muyassar)"), T("Shown under every phrase")], ["tr", T("Translation"), T("In many languages")], ["sp", T("Splitting long verses"), T("At the reciter's pauses")]].map((r, i)=>'<button type="button" class="niSw on pp" style="--d:'+(0.4+i*0.1).toFixed(2)+'s" data-k="'+r[0]+'"><span><b>'+r[1]+'</b><small>'+r[2]+'</small></span><em></em></button>').join("") + '</div></div>'
    + head(3, T("Meaning"), T("The meaning under the verse"), T("Tafsir and translation appear with every phrase, and long verses are split by themselves. Try the switches.")),
  st:{tf:true, tr:true, sp:true, i:0},
  draw(sw){ const s = this.st, m = q(".niM"), put = ()=>{ const r = s.sp ? ROWS[s.i] : [ROWS.map(x=>x[0]).join(" "), ROWS.map(x=>x[1]).join(" "), ROWS.map(x=>x[2]).join(" ")];
      m.classList.toggle("all", !s.sp); m.querySelector(".mA").textContent = r[0]; const t = m.querySelector(".mT"), e = m.querySelector(".mE"); t.textContent = r[1]; e.textContent = r[2]; t.hidden = !s.tf; e.hidden = !s.tr;
      qa(".niSeg i").forEach((x, k)=>x.classList.toggle("on", !s.sp || k===s.i)); m.classList.remove("o"); };
    if (sw){ m.classList.add("o"); later(put, 260); } else put(); },
  enter(){ this.st.i = 0; this.draw(); every(()=>{ if (!this.st.sp) return; this.st.i = (this.st.i+1) % ROWS.length; this.draw(true); }, 2700); },
  leave(){},
  init(){ qa(".niSw").forEach(b=>b.onclick = ()=>{ const k = b.dataset.k; this.st[k] = !this.st[k]; b.classList.toggle("on", this.st[k]); this.draw(k==="sp"); }); } },
/* — التصميم: الخط واللون والقالب والترجمة، كلها تتغير */
{ html: ()=>'<div class="niStage niDes"><div class="niFr niDf"><div class="dA">'+AY.W.slice(6).join(" ")+'</div><div class="dT">'+AY.tf+'</div><div class="dE"></div></div>'
    + '<div class="niDc">'
    + '<div class="niDr"><small>'+T("Font")+'</small><span>'+[[T("Hafs"), '"KFGQPC Hafs","Amiri Quran",serif'], [T("Amiri"), '"Amiri",serif'], [T("Ruqaa"), '"QC Ruqaa","Aref Ruqaa",serif']].map((r, i)=>'<button type="button" class="'+(i ? "" : "on")+'" data-g="f" data-v=\''+r[1]+'\'>'+r[0]+'</button>').join("")+'</span></div>'
    + '<div class="niDr"><small>'+T("Colour")+'</small><span>'+["#ffffff", "#f1d48a", "#9be7c0", "#a9d4ff", "#ffb4a8"].map((c, i)=>'<button type="button" class="dot'+(i ? "" : " on")+'" data-g="c" data-v="'+c+'" style="background:'+c+'" aria-label="'+T("Colour")+'"></button>').join("")+'</span></div>'
    + '<div class="niDr"><small>'+T("Template")+'</small><span>'+[[T("Black"), "#000000"], [T("Chroma"), "#00b140"], [T("Gold"), "#17120a"], [T("Night"), "#0b1626"]].map((r, i)=>'<button type="button" class="'+(i ? "" : "on")+'" data-g="b" data-v="'+r[1]+'">'+r[0]+'</button>').join("")+'</span></div>'
    + '<div class="niDr"><small>'+T("Translation")+'</small><span>'+["English", "Français", "Türkçe"].map((r, i)=>'<button type="button" class="'+(i ? "" : "on")+'" data-g="t" data-v="'+i+'">'+r+'</button>').join("")+'</span></div>'
    + '</div></div>'
    + head(5, T("Design"), T("Adjust everything"), T("Font and size, colours, template, translations and the place of every line. Try the buttons.")),
  TR:["Unquestionably, by the remembrance of Allah hearts are assured.", "N’est-ce point par l’évocation d’Allah que se tranquillisent les cœurs ?", "Bilesiniz ki, kalpler ancak Allah’ı anmakla huzur bulur."],
  st:{auto:true, n:0},
  pick(b){ const g = b.dataset.g, v = b.dataset.v, f = q(".niDf"); qa('.niDc [data-g="'+g+'"]').forEach(x=>x.classList.toggle("on", x===b));
    if (g==="f") f.querySelector(".dA").style.fontFamily = v; else if (g==="c") f.querySelector(".dA").style.color = v; else if (g==="b"){ f.style.background = v; } else f.querySelector(".dE").textContent = this.TR[+v]; },
  enter(){ const s = this.st; s.auto = true; s.n = 0; qa(".niDc [data-g]").forEach(b=>{ if (b.matches(":first-child")) this.pick(b); });
    const seq = [["f", 1], ["c", 1], ["t", 1], ["b", 2], ["f", 2], ["c", 2], ["b", 3], ["t", 2], ["c", 3], ["f", 0], ["b", 0], ["c", 0], ["t", 0]];
    every(()=>{ if (!s.auto) return; const [g, i] = seq[s.n % seq.length]; s.n++; this.pick(qa('.niDc [data-g="'+g+'"]')[i]); }, 1150); },
  leave(){},
  init(){ qa(".niDc [data-g]").forEach(b=>b.onclick = ()=>{ this.st.auto = false; this.pick(b); }); } },
/* ٤ — الخلفيات: مقطع قصير (٧ ثوانٍ) بخلفيات حقيقية من الطبيعة والمساجد، لكل آية خلفيتها، والشريط تحته هو خلفياته */
{ html: ()=>'<div class="niStage niBg"><div class="niPh niBgPh"><div class="niBgL"></div><div class="niBgDim"></div><div class="niBgSn">'+String.fromCodePoint(0xE020)+String.fromCodePoint(0xE000)+'</div><div class="niBgT"><b></b><span></span></div><div class="niBgBar"><i></i></div><em class="niBgSec">7 ث</em></div>'
    + '<div class="niStrip">'+BGS.map((b, i)=>'<button type="button" class="niTl got" data-i="'+i+'"><img alt="" src="'+BGB+(b.v ? "/v/" : "/")+b.id+'_t.jpg">'+(b.v ? '<i class="niTlV">▶</i>' : '')+'<b>'+AR(i+1)+'</b></button>').join("")+'<span class="niTl add">'+IC.plus+'</span></div>'
    + '<div class="niPop pp niTool" style="--d:1.2s">'+T("Zoom · Dim · Speed · Trim")+'</div></div>'
    + head(4, T("Backgrounds"), T("A background for every verse"), T("Add photos and clips from your phone and arrange them, then zoom, dim or trim each one on its own.")),
  st:{i:0, t0:0, ok:false},
  show(i, keep){ const s = this.st; s.i = i; if (!keep) s.t0 = performance.now();
    qa(".niBgL > *").forEach((e, k)=>{ e.classList.toggle("on", k===i); if (e.tagName==="VIDEO"){ if (k===i){ if (!keep) try{ e.currentTime = 0; }catch(x){} const p = e.play(); if (p && p.catch) p.catch(()=>{}); } } });
    const r = BGR[i]; q(".niBgT b").textContent = r[0]; q(".niBgT span").textContent = r[1];
    const t = q(".niBgT"); t.classList.remove("in"); void t.offsetWidth; t.classList.add("in");
    qa(".niTl[data-i]").forEach((b, k)=>b.classList.toggle("on", k===i)); },
  enter(){ const s = this.st, ph = q(".niBgPh"), H = Math.max(160, ph.parentNode.clientHeight - 112);
    ph.style.height = H+"px"; ph.style.width = Math.round(H*9/16)+"px"; ph.style.setProperty("--pw", Math.round(H*9/16)+"px");
    const L = q(".niBgL"); if (!L.children.length){ L.innerHTML = BGS.map(b=>b.v ? '<video muted playsinline loop preload="auto" poster="'+BGB+'/v/'+b.id+'_t.jpg" src="'+BGB+'/v/'+b.id+'.mp4"></video>' : '<img alt="" src="'+BGB+'/'+b.id+'.jpg">').join(""); L.querySelectorAll("video").forEach(v=>{ v.muted = true; v.setAttribute("playsinline", ""); }); }
    if (s.ok){ s.t0 = performance.now() - (s.k||0)*SLIDE; this.show(s.i, true); } else { s.ok = true; this.show(0); } // يكمل من حيث وقف
    every(()=>{ const k = (performance.now() - s.t0)/SLIDE; s.k = k; q(".niBgBar i").style.width = Math.min(100, ((s.i + Math.min(1, k))/BGS.length)*100)+"%"; if (k >= 1) this.show((s.i + 1) % BGS.length); }, 60); },
  leave(){ qa(".niBgL video").forEach(v=>{ try{ v.pause(); }catch(e){} }); },
  init(){ qa(".niTl[data-i]").forEach(b=>b.onclick = ()=>this.show(+b.dataset.i)); } },
/* ٥ — المقاسات */
{ html: ()=>'<div class="niStage niSz"><div class="niSzBox"><div class="niSzF"><div><b>'+AY.W.slice(6).join(" ")+'</b><span>'+AY.tf+'</span></div><em></em></div></div>'
    + '<div class="niSzSeg">'+[["9:16", T("Vertical"), T("Reels and TikTok")], ["1:1", T("Square"), T("Posts")], ["16:9", T("Landscape"), T("YouTube")]].map((r, i)=>'<button type="button" class="pp'+(i ? "" : " on")+'" style="--d:'+(0.35+i*0.09).toFixed(2)+'s" data-r="'+r[0]+'"><b>'+r[1]+'</b><small>'+r[2]+'</small></button>').join("")+'</div>'
    + '<div class="niPop pp niAll" style="--d:1.1s">'+T("Or all three at once")+'</div></div>'
    + head(5, T("Sizes"), T("A size for every platform"), T("The same clip vertical, square and landscape, in high quality, saved straight to your phone.")),
  st:{i:0, auto:true},
  set(i){ const R = [[9, 16], [1, 1], [16, 9]][i], box = q(".niSzBox"), W = box.clientWidth, H = box.clientHeight, f = q(".niSzF"); let h = H, w = h*R[0]/R[1]; if (w > W){ w = W; h = w*R[1]/R[0]; }
    if (i===1){ const m = Math.min(W, H)*0.86; w = h = m; } f.style.width = Math.round(w)+"px"; f.style.height = Math.round(h)+"px"; f.querySelector("em").textContent = AR(R[0])+":"+AR(R[1]); f.dataset.r = i;
    this.st.i = i; qa(".niSzSeg button").forEach((b, k)=>b.classList.toggle("on", k===i)); },
  enter(){ this.st.auto = true; this.set(0); every(()=>{ if (this.st.auto) this.set((this.st.i+1) % 3); }, 2100); },
  leave(){},
  init(){ qa(".niSzSeg button").forEach((b, k)=>b.onclick = ()=>{ this.st.auto = false; this.set(k); }); } },
/* ٦ — صفحة المقاطع: مشاهدة ومتابعة وحفظ */
{ vid:1, k:"watch", html: ()=>'<div class="niStage niWatch">' + plHTML("niWatchPl", "")
    + '<div class="niMeta"><b class="niMt"></b><div class="niCh"><u></u><span><b class="niCn"></b><small class="niCv"></small></span><button type="button" class="niFo">'+T("Follow")+'</button></div>'
    + '<div class="niActs"><button type="button" class="niLk">'+IC.heart+'<span></span></button><button type="button" class="niSv">'+IC.save+'<span>'+T("Save")+'</span></button><button type="button" data-t="l">'+IC.head+'<span>'+T("Listen")+'</span></button><button type="button" data-t="t">'+IC.book+'<span>'+T("Tafsir")+'</span></button><button type="button" data-t="s">'+IC.share+'<span>'+T("Share")+'</span></button></div></div>'
    + '<div class="niUp"></div><div class="niPop pp niToast" hidden></div></div>'
    + head(6, T("Clips"), T("And a page where people see you"), T("Publish your clip, watch and follow what others make, save what you like, or listen with the screen off.")),
  st:{c:null, liked:false},
  toast(t){ const p = q(".niToast"); p.textContent = t; p.hidden = false; p.classList.remove("go"); void p.offsetWidth; p.classList.add("go"); },
  show(c){ const s = this.st; s.c = c; s.liked = false; const pl = q("#niWatchPl");
    plSize(pl, c, Math.min(pl.parentNode.clientHeight*0.42, pl.parentNode.clientWidth*9/16));
    q(".niMt").textContent = title(c) + (c.reciter ? " — " + REC(c.reciter) : ""); q(".niCh u").textContent = (c.author||"م").trim().charAt(0); q(".niCn").textContent = c.author || T("Quran Chroma");
    q(".niCv").innerHTML = (c.views ? T("{n} views", {n:AR(c.views)}) : T("New clip")); q(".niLk span").textContent = AR(c.likes||0); q(".niLk").classList.remove("on"); q(".niSv").classList.remove("on"); q(".niSv span").textContent = T("Save");
    mount(pl.querySelector(".niSlot"), c);
    const up = (clips||[]).filter(v=>v!==c).slice(0, 3);
    q(".niUp").innerHTML = up.map((v, i)=>'<button type="button" class="niUpR pp" style="--d:'+(0.5+i*0.1).toFixed(2)+'s" data-id="'+esc(v.id)+'"><span class="th'+(v.h > v.w ? " po" : "")+'">'+(v.th ? '<img alt="" src="'+esc(v.th)+'">' : '')+'<i>'+mmss(v.dur)+'</i></span><span class="tx"><b>'+esc(title(v))+'</b><small>'+esc(v.reciter ? REC(v.reciter) : v.author)+'</small><small>'+(v.views ? T("{n} views", {n:AR(v.views)}) : T("New"))+'</small></span></button>').join("");
    qa(".niUpR").forEach(b=>b.onclick = ()=>{ const v = (clips||[]).find(x=>x.id===b.dataset.id); if (v) this.show(v); }); },
  enter(){ const pl = q("#niWatchPl"); if (pick.watch){ q(".niMeta").hidden = false; this.show(this.st.c || pick.watch); } else { plSize(pl, null, pl.parentNode.clientHeight*0.42); synth(pl.querySelector(".niSlot")); q(".niMeta").hidden = true; } },
  leave(){},
  init(){ q(".niLk").onclick = ()=>{ const s = this.st; if (!s.c) return; s.liked = !s.liked; const b = q(".niLk"); b.classList.toggle("on", s.liked); b.querySelector("span").textContent = AR((s.c.likes||0) + (s.liked ? 1 : 0)); };
    q(".niSv").onclick = ()=>{ const b = q(".niSv"), on = !b.classList.contains("on"); b.classList.toggle("on", on); b.querySelector("span").textContent = on ? T("Saved") : T("Save"); if (on) this.toast(T("This is how a clip is kept in your saved list")); };
    q(".niFo").onclick = ()=>{ const b = q(".niFo"), on = !b.classList.contains("on"); b.classList.toggle("on", on); b.textContent = on ? T("Following") : T("Follow"); };
    qa(".niActs button:not(.niLk):not(.niSv)").forEach(b=>b.onclick = ()=>this.toast(b.dataset.t==="l" ? T("Listening: the audio alone, with the screen off") : b.dataset.t==="t" ? T("Tafsir of the clip's verses from any book you choose") : T("A link with a beautiful card on WhatsApp and elsewhere"))); } },
/* ٧ — البداية */
{ html: ()=>'<div class="niStage niEnd"><img class="niLogo pp" style="--d:.1s" alt="" src="icon-192.png">'
    + '<ol class="niSteps">'+[[T("Choose the surah and verses"), T("From anywhere in the Mushaf")], [T("Choose the reciter and background"), T("Or upload your own recitation")], [T("Tap “Create”"), T("And the clip is on your phone moments later")]].map((r, i)=>'<li class="rv" style="--d:'+(0.3+i*0.14).toFixed(2)+'s"><i>'+AR(i+1)+'</i><span><b>'+r[0]+'</b><small>'+r[1]+'</small></span></li>').join("")+'</ol></div>'
    + '<div class="niTxt"><div class="niOv rv" style="--d:.05s"><i>'+AR("07")+'</i>'+T("Start")+'</div><h2 class="rv" style="--d:.12s">'+T("Three steps,<br>and your first clip.")+'</h2><p class="rv" style="--d:.2s">'+T("You will always find this intro in Settings, under “Intro and features”.")+'</p></div>',
  enter(){}, leave(){} }
];

/* صفحتان للإعلان المصوَّر فقط (?ad=1): بقية المميزات، وبطاقة الختام */
if (/[?&]ad=1/.test(location.search)){
  const F8 = [["head", T("Listening with the screen off"), T("The audio alone, with a sleep timer")], ["book", T("Tafsir of the clip's verses"), T("From the tafsir books you choose")], ["eye", T("Search by verse"), T("Type the surah or a word from the verse")], ["save", T("Folders for saved clips"), T("Arrange what you save your way")], ["sndOff", T("Trim the recitation at both ends"), T("Start and finish where you want")], ["share", T("A link with a beautiful card"), T("On WhatsApp and elsewhere")]];
  PG.splice(PG.length-1, 0, { html: ()=>'<div class="niStage niMore"><ul class="niFt">'+F8.map((r, i)=>'<li class="rv" style="--d:'+(0.3+i*0.55).toFixed(2)+'s"><i>'+IC[r[0]]+'</i><span><b>'+r[1]+'</b><small>'+r[2]+'</small></span></li>').join("")+'</ul></div>'
      + '<div class="niTxt"><div class="niOv rv" style="--d:.05s"><i>'+AR("07")+'</i>'+T("And more")+'</div><h2 class="rv" style="--d:.12s">'+T("It also has")+'</h2></div>', enter(){}, leave(){} });
  PG.push({ html: ()=>'<div class="niStage niFin"><img class="niLogo pp" style="--d:.1s" alt="" src="icon-192.png"><h2 class="rv" style="--d:.3s">'+brand()+'</h2><p class="rv" style="--d:.5s">'+T("Try it now")+'</p><b class="rv niUrl" style="--d:.75s">chromaquran.com</b></div>', enter(){ el.classList.add("fin"); }, leave(){ el.classList.remove("fin"); } });
}

/* ---------- الهيكل والتنقل ---------- */
function build(){
  if (built) return; built = true;
  el = document.createElement("div"); el.id = "nIntro"; el.setAttribute("dir", I ? I.dir : "rtl"); el.setAttribute("lang", I ? I.lang : "ar"); if (I) el.dataset.lang = I.lang;
  let host = !!window.TibyanHost; try{ host = host || localStorage.getItem("qc_host")==="tibyan"; }catch(e){}
  if (host) el.classList.add("host"); // داخل «تبيان القرآن»: شريطه السفلي يغطي أسفل الصفحة، فيُرفع الزر فوقه
  el.innerHTML = '<div class="niIn"><div class="niBars">'+PG.map(()=>'<i></i>').join("")+'</div>'
    + '<div class="niTop"><div class="niBrand">'+brand()+'</div><div class="niTR"><button type="button" id="niLng" class="niLng" aria-label="'+T("Language")+'">'+IC.globe+'<span>'+(I ? I.meta()[1] : "العربية")+'</span></button><button type="button" id="niSnd" class="niIcB" aria-label="'+T("Turn sound on")+'">'+IC.sndOff+'</button></div></div>'
    + '<div class="niTrack">'+PG.map((p, i)=>'<section class="niP" data-i="'+i+'">'+p.html()+'</section>').join("")+'</div>'
    + '<div class="niBot"><span class="niCnt"></span><button type="button" id="niNext" class="niNext"><span>'+T("Next")+'</span>'+IC.next+'</button></div></div>';
  document.body.appendChild(el);
  PG.forEach(p=>{ if (p.init) p.init(); });
  qa(".niP").forEach((s, k)=>{ const i = s.querySelector(".niOv i"); if (i) i.textContent = AR(String(k+1).padStart(2, "0")); });
  qa(".niPl").forEach(pl=>{ pl.addEventListener("click", e=>{ if (e.target.closest(".niPlBar")) return; plTap(pl); }); });
  q("#niSnd").onclick = ()=>setSnd(!snd);
  q("#niLng").onclick = langSheet;
  q("#niNext").onclick = ()=>{ try{ typeof hap==="function" && hap("tap"); }catch(e){} if (cur < PG.length-1) go(cur+1); else close(); };
  let sx = null, sy = 0;
  el.addEventListener("touchstart", e=>{ sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, {passive:true});
  el.addEventListener("touchend", e=>{ if (sx==null) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null; if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)*1.5) go(cur + ((dx > 0) === (el.getAttribute("dir")!=="ltr") ? 1 : -1)); });
  document.addEventListener("keydown", e=>{ if (!isOpen) return; const ltr = el.getAttribute("dir")==="ltr"; if (e.key==="ArrowLeft") go(cur + (ltr ? -1 : 1)); else if (e.key==="ArrowRight") go(cur + (ltr ? 1 : -1)); else if (e.key==="Escape") close(); });
  V.addEventListener("timeupdate", plTick);
  window.addEventListener("resize", ()=>{ if (isOpen) go(cur); });
}
/* اختيار اللغة: قائمة بأسماء اللغات بحروفها، والاختيار يغيّر كتابة التطبيق كله */
function langSheet(){
  if (!I) return;
  let sh = el.querySelector(".niLs"); if (sh){ sh.remove(); return; }
  sh = document.createElement("div"); sh.className = "niLs";
  sh.innerHTML = '<div class="niLsBox" role="dialog" aria-label="'+T("Choose a language")+'"><b>'+T("Choose a language")+'</b><small>'+T("The Quran stays in Arabic. Only the app's wording changes.")+'</small><div class="niLsL">'
    + I.langs.map(l=>'<button type="button" data-c="'+l[0]+'" dir="'+l[2]+'" class="'+(l[0]===I.lang ? "on" : "")+'"><span>'+l[1]+'</span>'+(l[0]===I.lang ? IC.check : "")+'</button>').join("") + '</div></div>';
  sh.onclick = e=>{ const b = e.target.closest("button[data-c]"); if (b){ const keep = cur; I.set(b.dataset.c); rebuild(keep); return; } if (e.target===sh) sh.remove(); };
  el.querySelector(".niIn").appendChild(sh);
}
function rebuild(at){
  clearT(); const P = PG[cur]; if (P && P.leave) P.leave(); vStop();
  const was = snd; if (V.parentNode) V.parentNode.removeChild(V); vClip = null;
  el.remove(); el = null; built = false; build(); el.classList.add("show");
  setSnd(was); go(at||0);
}
function go(i){
  i = Math.max(0, Math.min(PG.length-1, i));
  const old = PG[cur]; clearT(); if (old && old.leave) old.leave();
  if (i!==cur || !PG[i].keepV) vStop();
  cur = i;
  q(".niTrack").style.transform = "translateX(" + (cur*100*(el.getAttribute("dir")==="ltr" ? -1 : 1)) + "%)";
  qa(".niP").forEach((s, k)=>{ s.classList.remove("on"); if (k===cur){ void s.offsetWidth; s.classList.add("on"); } });
  qa(".niBars i").forEach((b, k)=>b.classList.toggle("on", k <= cur));
  q(".niCnt").textContent = AR(cur+1) + " / " + AR(PG.length);
  const nx = q("#niNext"); nx.querySelector("span").textContent = cur===PG.length-1 ? T("Start now") : T("Next"); nx.classList.toggle("last", cur===PG.length-1);
  vMute = false; own = false; try{ PG[cur].enter(); }catch(e){}
  bgGo();
  every(plTick, 250);
}
function open(){
  build(); isOpen = true; el.classList.add("show"); document.documentElement.classList.remove("ni0");
  autoOff = false; setSnd(true); PG.find(p=>p.k==="watch").st.c = null; go(0);
  el.addEventListener("pointerdown", e=>{ if (autoOff && !snd && !e.target.closest("#niSnd")){ autoOff = false; setSnd(true); } }, {capture:true});
  if (!clips) loadClips().then(L=>{ clips = L; choose(); if (isOpen && PG[cur].vid) go(cur); }).catch(()=>{ clips = null; });
}
function close(){
  if (!el) return;
  clearT(); const P = PG[cur]; if (P && P.leave) P.leave();
  vStop(); try{ V.removeAttribute("src"); V.load(); }catch(e){} vClip = null; try{ BG.pause(); }catch(e){} bgRec = -1;
  el.classList.remove("show"); isOpen = false; document.documentElement.classList.remove("ni0");
  try{ localStorage.setItem(LSK, "1"); }catch(e){}
  if (onClose){ const f = onClose; onClose = null; setTimeout(f, 300); }
}
window.INTRO8 = {bg:t=>{ if (typeof t==="number"){ try{ BG.currentTime = t; }catch(e){} } return [BG.paused, +BG.currentTime.toFixed(2), BG.src.split("/").pop(), bgRec]; }, open, close, go:i=>go(i), snd:b=>setSnd(b), pg:()=>PG[cur], v:V, get isOpen(){ return isOpen; }, set onClose(f){ onClose = f; }};
let seen = false; try{ seen = localStorage.getItem(LSK)==="1"; }catch(e){}
if (!seen) open(); else document.documentElement.classList.remove("ni0");
})();
