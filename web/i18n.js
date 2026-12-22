/* i18n.js — لغات التطبيق. اللغة = ما اختاره المستخدم (qc_lang) أو لغة الجهاز، وإلا الإنجليزية.
   القرآن يبقى عربياً دائماً؛ تتغير الكتابة فقط، لا التصميم ولا الألوان.
   الترجمات في I18N_DATA (ملفات i18n-*.js)، ومفاتيحها نصوص إنجليزية قصيرة. */
(function(){
"use strict";
const LANGS = [
  ["ar", "العربية", "rtl", "ar"], ["en", "English", "ltr", "en"], ["fr", "Français", "ltr", "en"],
  ["ur", "اردو", "rtl", "fa"], ["id", "Bahasa Indonesia", "ltr", "en"], ["tr", "Türkçe", "ltr", "en"],
  ["ms", "Bahasa Melayu", "ltr", "en"], ["bn", "বাংলা", "ltr", "bn"], ["fa", "فارسی", "rtl", "fa"],
  ["ckb", "کوردی", "rtl", "ar"], ["ha", "Hausa", "ltr", "en"], ["sw", "Kiswahili", "ltr", "en"],
  ["ps", "پښتو", "rtl", "fa"], ["so", "Soomaali", "ltr", "en"]
];
/* لغات كثيرة أخرى (طلبه 2026-12-22: «أغلب لغات العالم»): قائمتها في i18n-langs.js (مولَّد من tools/i18n/langs.tsv)،
   وترجمتها لا تُضمَّن في التطبيق: يترجمها المحرّك على Cloudflare وتُنزَّل لغة الشخص وحدها (i18n-more.js).
   وما لم يُترجم بعد يظهر بالإنجليزية. */
const MORE = Array.isArray(window.I18N_MORE) ? window.I18N_MORE : [];
MORE.forEach(m=>{ if (!LANGS.some(l=>l[0]===m[0])) LANGS.push([m[0], m[1], m[2], m[3] || "en"]); });
const ARSCRIPT = ["ar", "ur", "fa", "ckb", "ps"].concat(MORE.filter(m=>m[4]).map(m=>m[0]));
const CODES = LANGS.map(l=>l[0]);
const ALIAS = {ku:"ckb", sdh:"ckb", zsm:"ms", in:"id", prs:"fa", pes:"fa", tl:"fil", nb:"no", nn:"no"};
/* لغة الجهاز كما يعرفها التطبيق (أو "" إن لم تكن من لغاته) */
function device(){
  const list = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "en"]);
  for (const raw of list){
    const tag = String(raw||"").toLowerCase().replace(/_/g, "-");
    if (/^zh-(hant|tw|hk|mo)/.test(tag) && CODES.includes("zht")) return "zht";
    let c = tag.split("-")[0]; c = ALIAS[c] || c; if (CODES.includes(c)) return c;
  }
  return "";
}
function detect(){
  let s = ""; try{ s = localStorage.getItem("qc_lang") || ""; }catch(e){}
  if (CODES.includes(s)) return s;
  return device() || "en";
}
let cur = detect();
const DIG = {fa:"۰۱۲۳۴۵۶۷۸۹", bn:"০১২৩৪৫৬৭৮৯"}; // العربية: أرقام الواجهة 1 2 3 كما في التطبيق كله
function meta(c){ return LANGS.find(l=>l[0]===(c||cur)) || LANGS[1]; }
/* الأرقام بخط اللغة: عربية مشرقية للعربية والكردية، فارسية للفارسية والأردية والبشتو، بنغالية للبنغالية، وغربية لغيرها */
function num(n){ const d = DIG[meta()[3]]; const s = String(n==null ? "" : n); return d ? s.replace(/\d/g, x=>d[+x]) : s; }
function t(key, vars){
  const D = window.I18N_DATA || {};
  let s = cur==="ar" ? (D.ar && D.ar[key]) : (D[cur] && D[cur][key]);
  if (s==null && cur!=="en") s = D.en && D.en[key];
  if (s==null) s = key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k)=> k in vars ? vars[k] : m);
  return s;
}
function set(c){ if (!CODES.includes(c)) return; cur = c; try{ localStorage.setItem("qc_lang", c); }catch(e){} apply(); try{ window.dispatchEvent(new CustomEvent("qclang", {detail:c})); }catch(e){} }
function apply(){ try{ document.documentElement.setAttribute("data-lang", cur); }catch(e){} }
/* أسماء السور بالحروف اللاتينية لمن لغته غير العربية وما يُكتب بحروفها */
const SUR_LAT = "Al-Fatihah,Al-Baqarah,Al-Imran,An-Nisa,Al-Ma'idah,Al-An'am,Al-A'raf,Al-Anfal,At-Tawbah,Yunus,Hud,Yusuf,Ar-Ra'd,Ibrahim,Al-Hijr,An-Nahl,Al-Isra,Al-Kahf,Maryam,Ta-Ha,Al-Anbiya,Al-Hajj,Al-Mu'minun,An-Nur,Al-Furqan,Ash-Shu'ara,An-Naml,Al-Qasas,Al-Ankabut,Ar-Rum,Luqman,As-Sajdah,Al-Ahzab,Saba,Fatir,Ya-Sin,As-Saffat,Sad,Az-Zumar,Ghafir,Fussilat,Ash-Shura,Az-Zukhruf,Ad-Dukhan,Al-Jathiyah,Al-Ahqaf,Muhammad,Al-Fath,Al-Hujurat,Qaf,Adh-Dhariyat,At-Tur,An-Najm,Al-Qamar,Ar-Rahman,Al-Waqi'ah,Al-Hadid,Al-Mujadilah,Al-Hashr,Al-Mumtahanah,As-Saff,Al-Jumu'ah,Al-Munafiqun,At-Taghabun,At-Talaq,At-Tahrim,Al-Mulk,Al-Qalam,Al-Haqqah,Al-Ma'arij,Nuh,Al-Jinn,Al-Muzzammil,Al-Muddaththir,Al-Qiyamah,Al-Insan,Al-Mursalat,An-Naba,An-Nazi'at,Abasa,At-Takwir,Al-Infitar,Al-Mutaffifin,Al-Inshiqaq,Al-Buruj,At-Tariq,Al-A'la,Al-Ghashiyah,Al-Fajr,Al-Balad,Ash-Shams,Al-Layl,Ad-Duha,Ash-Sharh,At-Tin,Al-Alaq,Al-Qadr,Al-Bayyinah,Az-Zalzalah,Al-Adiyat,Al-Qari'ah,At-Takathur,Al-Asr,Al-Humazah,Al-Fil,Quraysh,Al-Ma'un,Al-Kawthar,Al-Kafirun,An-Nasr,Al-Masad,Al-Ikhlas,Al-Falaq,An-Nas".split(",");
function arabicScript(){ return ARSCRIPT.includes(cur); }
/* اسم السورة كما يقرؤه صاحب اللغة: بحروف عربية لمن يكتب بها، وإلا باللاتينية */
function surah(i, arName){ return arabicScript() ? arName : (SUR_LAT[i-1] || arName); }
/* أسماء القرّاء باللاتينية */
const REC_LAT = {"مشاري العفاسي":"Mishary Alafasy", "عبد الرحمن السديس":"Abdul Rahman Al-Sudais", "محمد صديق المنشاوي":"Muhammad Siddiq Al-Minshawi", "سعود الشريم":"Saud Al-Shuraim", "ماهر المعيقلي":"Maher Al-Muaiqly", "هاني الرفاعي":"Hani Ar-Rifai", "فارس عباد":"Fares Abbad", "ياسر الدوسري":"Yasser Al-Dosari", "محمد محمود الطبلاوي":"Muhammad Mahmoud Al-Tablawi", "عبد الباسط عبد الصمد":"Abdul Basit Abdus Samad", "محمود خليل الحصري":"Mahmoud Khalil Al-Husary", "سعد الغامدي":"Saad Al-Ghamdi", "أحمد العجمي":"Ahmed Al-Ajmi", "ناصر القطامي":"Nasser Al-Qatami", "إدريس أبكر":"Idrees Abkar", "أبو بكر الشاطري":"Abu Bakr Al-Shatri", "أحمد بن علي العجمي":"Ahmed ibn Ali Al-Ajmi", "خالد القحطاني":"Khalid Al-Qahtani", "صلاح بو خاطر":"Salah Bukhatir", "عبد الله الجهني":"Abdullah Al-Juhany", "عبد الله بصفر":"Abdullah Basfar", "علي جابر":"Ali Jaber", "محمد أيوب":"Muhammad Ayyub", "مشاري راشد العفاسي":"Mishary Rashid Alafasy", "أكرم العلاقمي":"Akram Al-Alaqimy", "أيمن سويد":"Ayman Suwayd", "إبراهيم الأخضر":"Ibrahim Al-Akhdar", "سهل ياسين":"Sahl Yasin", "عبد الله المطرود":"Abdullah Al-Matroud", "عزيز عليلي":"Aziz Alili", "علي الحذيفي":"Ali Al-Hudhaifi", "محسن القاسم":"Muhsin Al-Qasim", "محمد جبريل":"Muhammad Jibreel", "محمود علي البنا":"Mahmoud Ali Al-Banna", "مصطفى إسماعيل":"Mustafa Ismail", "ياسر سلامة":"Yasser Salamah"};
const REC_SUF = {"مجود":"Mujawwad", "مرتل":"Murattal", "مجوّد":"Mujawwad", "مرتّل":"Murattal"};
function reciter(n){
  if (arabicScript()) return n;
  if (REC_LAT[n]) return REC_LAT[n];
  const m = /^(.+?)\s*\((.+)\)$/.exec(n || "");
  if (m && REC_LAT[m[1]]) return REC_LAT[m[1]] + " (" + (REC_SUF[m[2]] || m[2]) + ")";
  const X = window.I18N_REC || {}, k = String(n || "").replace(/\s+/g, " ").trim();
  if (X[k]) return X[k];
  if (m && X[m[1].trim()]) return X[m[1].trim()] + " (" + (REC_SUF[m[2]] || m[2]) + ")";
  return n;
}
window.I18N = {langs:LANGS, get lang(){ return cur; }, get dir(){ return meta()[2]; }, meta, t, set, num, surah, reciter, arabicScript, SUR_LAT, device};
window.I18N_DATA = window.I18N_DATA || {};
apply();
})();
