// خدمة بسيطة لتثبيت الموقع كتطبيق على الماك والجوال
const CACHE = "qc-v326";
const CORE = ["./", "index.html", "qc2.js", "qc2.css", "qc2m.js", "mushaf.js", "qc3.js", "qc4.js", "qc5.js", "qc6.js", "qc7.js", "qc8.js", "i18n-langs.js", "i18n-rec.js", "i18n.js", "i18n-intro.js", "i18n-app-data.js", "i18n-more.js", "i18n-app.js", "qc9.js","qc10.js","qc11.css","qc12.js","qc13.css","qc13.js","qcw.js","qc14.js","qc15.js","qc16.js","qc17.js","qc15.css","quran/passages.json","fonts/SurahNames.woff2","apps/tibyan.png","apps/library.png", "asr.js", "quran/pages.json", "fonts/hafs.18.woff2", "fonts/ArefRuqaa-Bold.woff2", "icon-192.png", "icon-512.png", "manifest.webmanifest", "fonts/Tajawal-Medium.woff2", "fonts/Tajawal-Bold.woff2", "fonts/Poppins-Regular.woff2", "fonts/Poppins-Medium.woff2", "fonts/Amiri-Regular.woff2", "fonts/Amiri-Bold.woff2", "fonts/ShareTechMono-Regular.woff2", "fonts/Michroma-Regular.woff2"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(()=>{})); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== "qc-offline-v1" && k !== "qc-asr-v1").map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || /\.apk$/i.test(u.pathname)) return;
  // الشبكة أولاً حتى تصل التحديثات، والنسخة المحفوظة عند انقطاع الإنترنت
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)).catch(()=>{}); return r; }).catch(() => caches.match(e.request)));
});
