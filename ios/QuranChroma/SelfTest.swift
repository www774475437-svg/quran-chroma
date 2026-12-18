// فحص ذاتي يعمل على محاكي الآيفون فقط (لا يدخل نسخة المتجر): يتأكد أن الصفحات المضمّنة تعمل داخل التطبيق
// كما تعمل من الموقع — التخزين، الجسر، الخطوط، الفيديو، وصناعة مقطع فعلي — ويكتب النتيجة في ملف يُقرأ من خارج المحاكي.
#if targetEnvironment(simulator)
import Foundation
import WebKit

enum SelfTest {
    private static var started = false
    static var on: Bool { ProcessInfo.processInfo.environment["QC_SELFTEST"] != nil }
    /// للمقارنة: يفتح الموقع بدل الصفحات المضمّنة، ليُعرف هل الفرق من المحاكي أم من فتح الصفحات من داخل التطبيق
    static var fromSite: Bool { ProcessInfo.processInfo.environment["QC_SITE"] != nil }

    static func prepare(_ cfg: WKWebViewConfiguration) {
        guard on else { return }
        let js = """
        window.__qcErrs = [];
        window.addEventListener('error', e => { try{ var t = e.target, tag = t && t.tagName ? '<' + t.tagName + ' ' + String(t.src || t.href || '').slice(-60) + '>' : ''; __qcErrs.push(Math.round(performance.now()) + 'ms ' + String(e.message || e.type) + ' ' + tag + ' @' + String(e.filename || '').split('/').pop() + ':' + (e.lineno || '') + ' ' + String(e.error && e.error.stack || '').slice(0, 160)); }catch(x){} }, true);
        window.addEventListener('unhandledrejection', e => { try{ __qcErrs.push('rej ' + String(e.reason && (e.reason.message || e.reason))); }catch(x){} });
        try{ localStorage.setItem('qc_welcome','1'); localStorage.setItem('qc_tour1','1'); localStorage.setItem('qc_intro1','1'); }catch(e){}
        """
        cfg.userContentController.addUserScript(WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }

    static func run(_ web: WKWebView) {
        guard on, !started else { return }
        // الصفحة تُعاد مرة بعد نقل البيانات القديمة؛ ننتظر حتى تستقر ثم نفحص
        DispatchQueue.main.asyncAfter(deadline: .now() + 14) {
            guard !started else { return }
            started = true
            let make = ProcessInfo.processInfo.environment["QC_MAKE"] != nil
            web.callAsyncJavaScript(script, arguments: ["make": make], in: nil, in: .page) { res in
                var out = "{\"fatal\":\"no result\"}"
                switch res {
                case .success(let v): if let s = v as? String { out = s }
                case .failure(let e): out = "{\"fatal\":\"\(String(describing: e).replacingOccurrences(of: "\"", with: "'"))\"}"
                }
                let dir = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
                try? out.write(to: dir.appendingPathComponent("selftest.json"), atomically: true, encoding: .utf8)
                NSLog("QCSELFTEST %@", out)
            }
        }
    }

    private static let script = """
    const R = {};
    const T = async (n, f, ms) => { const t0 = Date.now(); try{ R[n] = await Promise.race([f(), new Promise(r => setTimeout(() => r('timeout'), ms || 25000))]); }catch(e){ R[n] = 'ERR ' + (e && e.message || e); } R.ms = R.ms || {}; R.ms[n] = Date.now() - t0; };
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    R.href = location.href; R.secure = window.isSecureContext; R.online = navigator.onLine; R.ua = navigator.userAgent;
    R.ver = window.QC2 && QC2.VERSION;
    R.native = !!window.QC_NATIVE; R.bridge = !!(window.webkit && webkit.messageHandlers && webkit.messageHandlers.qc);
    await T('haptic', () => webkit.messageHandlers.qc.postMessage({op:'haptic', kind:'tap'}));
    await T('ls', () => { localStorage.setItem('st', '1'); return localStorage.getItem('st'); });
    R.cachesKind = window.__qcCachePoly ? 'idb-polyfill' : (window.caches ? 'native' : 'none');
    await T('caches', async () => { const c = await caches.open('st'); await c.put('https://x.test/a', new Response(new Uint8Array([1,2,3]).buffer)); const m = await c.match('https://x.test/a'); const n = m ? (await m.arrayBuffer()).byteLength : -1; const k = (await c.keys()).length; await c.delete('https://x.test/a'); return n + ' bytes, keys ' + k; });
    await T('idb', () => new Promise((res, rej) => { const r = indexedDB.open('st', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => { const tx = r.result.transaction('s', 'readwrite'); tx.objectStore('s').put(new Blob(['x']), 'k'); tx.oncomplete = () => res('ok'); tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); }));
    R.subtle = !!(window.crypto && crypto.subtle);
    R.api = {VideoEncoder: typeof VideoEncoder, AudioEncoder: typeof AudioEncoder, MediaRecorder: typeof MediaRecorder, AudioContext: typeof (window.AudioContext || window.webkitAudioContext), share: typeof navigator.share, sw: 'serviceWorker' in navigator};
    await T('quran', async () => (await (await fetch('quran/1.json')).json()).length);
    await T('texts', async () => { const j = await (await fetch('texts/2.json')).json(); return Object.keys(j).join(',') + ' ' + (j['ar.muyassar'] || []).length; });
    await T('pages', async () => (await (await fetch('quran/pages.json')).json()).length);
    await T('audioNet', async () => { const r = await fetch('https://everyayah.com/data/Alafasy_128kbps/001001.mp3'); return r.status + ' ' + (await r.arrayBuffer()).byteLength; });
    await T('textNet', async () => (await (await fetch('https://api.alquran.cloud/v1/surah/1/editions/ar.jalalayn')).json()).code);
    await T('worker', async () => (await fetch('https://quran-align.www774475437.workers.dev/')).status);
    await T('fonts', async () => { await document.fonts.ready; const s = new Set(); document.fonts.forEach(f => { if (f.status === 'loaded') s.add(f.family.replace(/"/g, '')); }); return [...s].join(' | '); });
    await T('video', () => new Promise(res => { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.onloadeddata = () => res('ok ' + v.videoWidth + 'x' + v.videoHeight + ' ' + (v.duration || 0).toFixed(1) + 's'); v.onerror = () => res('ERR code ' + (v.error && v.error.code)); v.src = 'samples/sample-1.mp4'; v.load(); }));
    await T('firebase', async () => { for (let i = 0; i < 40; i++){ if (window.QCFB && QCFB.authKnown) break; await sleep(500); } return window.QCFB ? 'QCFB ' + Object.keys(QCFB).length + ' fns, authKnown ' + !!QCFB.authKnown + ', user ' + (QCFB.user ? 'in' : 'out') : 'no QCFB'; });
    await T('feed', async () => { const F = window.QCFB; if (!F) return 'skip'; const fn = F.feed || F.latest || F.videos || F.list; if (!fn) return 'no fn: ' + Object.keys(F).slice(0, 40).join(','); const v = await fn.call(F); return Array.isArray(v) ? v.length + ' clips' : (v && v.length !== undefined ? v.length + ' items' : typeof v); });
    await T('mqReads', async () => { const l = await loadTimedReads(); return l.length + ' reads'; }, 70000);
    await T('mqRange', async () => { const l = await loadTimedReads(); const m = l.find(x => x.name.indexOf('المعيقلي') >= 0) || l[0]; const r = await fetch(m.base + '112.mp3', {headers:{Range:'bytes=0-4999'}}); return m.base + ' ' + r.status + ' ' + (await r.arrayBuffer()).byteLength; }, 40000);
    R.mig = localStorage.getItem('qc_mig1'); R.seed = localStorage.getItem('qc_seedtest');
    R.ui = {title: document.title, nav: document.querySelectorAll('nav button, .nav button, #nav button').length, status: (document.getElementById('status') || {}).textContent || ''};
    if (make) await T('make', async () => {
      pickRange(112, 1, 2); await sleep(4000);
      document.getElementById('exportBtn').click();
      const t0 = Date.now(); let saved = null;
      window.addEventListener('qcsaved', e => { saved = e.detail; });
      const seen = []; for (;;){ await sleep(1000); const st = (document.getElementById('mkSub') || {}).textContent || ''; if (seen[seen.length - 1] !== st) seen.push(st); const it = window.__lastLib; if (it || saved || Date.now() - t0 > 170000) break; }
      await sleep(1500);
      const it = window.__lastLib, mk = document.getElementById('mkOv');
      return {secs: Math.round((Date.now() - t0) / 1000), item: it ? {w: it.w, h: it.h, dur: it.dur, size: it.blob ? it.blob.size : (it.size || 0), type: it.type || (it.blob && it.blob.type) || ''} : null, saved, mk: mk ? mk.className : '', seen: seen.slice(-8), title: (document.getElementById('mkTitle') || {}).textContent || '', status: (document.getElementById('status') || {}).textContent || ''};
    }, 200000);
    await T('reels', async () => {
      const out = {};
      const snap = () => { const f = document.getElementById('feed'); const arts = [...f.querySelectorAll('.reel2')]; return {n: arts.length, top: f.scrollTop, fh: f.clientHeight, active: arts.indexOf(REELPLAY.active), v: arts.slice(0, 3).map(a => { const v = a.querySelector('video'), r = a.getBoundingClientRect(); return {src: !!v.getAttribute('src'), ds: !!v.dataset.src, rs: v.readyState, ns: v.networkState, p: v.paused, t: +v.currentTime.toFixed(1), err: v.error ? v.error.code : 0, cls: a.className, y: Math.round(r.top), h: Math.round(r.height), disp: getComputedStyle(a).display}; })}; };
      showTab('p-reels'); await sleep(2500); out.s2 = snap(); await sleep(5000); out.s7 = snap(); await sleep(3000); out.s10 = snap(); FEED.loading = false; try{ await loadFeed(false); }catch(e){ out.reErr = String(e); } await sleep(300); out.re0 = snap(); await sleep(5000); out.re5 = snap();
      const f = document.getElementById('feed'); f.scrollTo(0, f.clientHeight); await sleep(6000); out.next = snap();
      try{ VIEW1.open(FEED.items[0]); await sleep(7000); const v = document.querySelector('.q2Page.show .reel2.solo video') || [...document.querySelectorAll('.reel2.solo video')].pop(); out.solo = v ? {src: !!v.getAttribute('src'), rs: v.readyState, p: v.paused, t: +v.currentTime.toFixed(1), err: v.error ? v.error.code : 0} : 'no solo'; }catch(e){ out.solo = 'ERR ' + e.message; }
      out.url = (FEED.items[0] || {}).url;
      return out;
    }, 70000);
    R.errs = (window.__qcErrs || []).slice(0, 12);
    return JSON.stringify(R);
    """
}
#endif
