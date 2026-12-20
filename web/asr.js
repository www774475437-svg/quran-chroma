/* التعرّف التلقائي على الآيات في الصوت الذي يرفعه المستخدم، وتوقيت كل كلمة منه.
   يعمل كله على جهاز المستخدم: لا يُرسل الصوت إلى أي مكان.
   النموذج: asr-quran-ctc2-a75 (نموذج «تبيان القرآن» نفسه)، والطريقة هي طريقة tool/word_timing.py */
window.ASR = (function(){
  // المحرّك والنموذج داخل التطبيق نفسه، فيعمل بلا إنترنت من أول مرة؛ والموقع يجلب النموذج من GitHub إن لم يجده
  const ORT_BASE = new URL("lib/ort/", location.href).href;
  const MODEL_LOCAL = "asr/model.int8.onnx";
  const MODEL_URL = "https://raw.githubusercontent.com/www774475437-svg/quran-chroma/main/asr/model.int8.onnx", MODEL_BYTES = 18850806;
  const CACHE = "qc-asr-v1";
  const TOK = ["", "ء","ا","ب","ت","ث","ج","ح","خ","د","ذ","ر","ز","س","ش","ص","ض","ط","ظ","ع","غ","ف","ق","ك","ل","م","ن","ه","و","ي"," "];
  const V = 31, SEP = 30, ID = {}; TOK.forEach((c,i)=>{ if (i) ID[c] = i; });
  const MAP = {"ٱ":"ا","أ":"ا","إ":"ا","آ":"ا","ؤ":"و","ئ":"ي","ى":"ي","ة":"ه"};
  const norm = w => { let o = ""; for (const c of w){ const k = MAP[c] || c; if (k !== " " && ID[k]) o += k; } return o; };
  const isNum = w => /^[٠-٩۰-۹0-9۝]+$/.test(w||"");
  const wordsOf = v => { const w = String(v||"").trim().split(/\s+/); if (w.length && isNum(w[w.length-1])) w.pop(); return w; };
  const pause = ()=> new Promise(r=>setTimeout(r, 0));
  let sess = null, Q = null;

  /* ---------- التنزيل مرة واحدة ثم الحفظ على الجهاز ---------- */
  async function fetchKeep(url, total, onP, local){
    if (local){ try{ const r = await fetch(local); if (r.ok){ const u = new Uint8Array(await r.arrayBuffer()); if (u.length===total || !total){ onP && onP(1); return u; } } }catch(e){} }
    let c = null; try{ c = await caches.open(CACHE); const h = await c.match(url); if (h) return new Uint8Array(await h.arrayBuffer()); }catch(e){}
    const r = await fetch(url); if (!r.ok) throw new Error("HTTP "+r.status);
    const rd = r.body && r.body.getReader ? r.body.getReader() : null; let u;
    if (rd){ const parts = []; let n = 0; for (;;){ const {done, value} = await rd.read(); if (done) break; parts.push(value); n += value.length; onP && onP(Math.min(1, n/total)); }
      u = new Uint8Array(n); let o = 0; for (const p of parts){ u.set(p, o); o += p.length; } }
    else u = new Uint8Array(await r.arrayBuffer());
    if (c) try{ await c.put(url, new Response(u.slice().buffer)); }catch(e){}
    return u;
  }
  function script(src){ return new Promise((res, rej)=>{ const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = ()=>rej(new Error("تعذّر تحميل "+src)); document.head.appendChild(s); }); }
  async function load(onP){
    if (sess) return sess;
    if (!window.ort) await script(ORT_BASE+"ort.wasm.min.js");
    ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = ORT_BASE; ort.env.logLevel = "error";
    const wasm = await fetchKeep(ORT_BASE+"ort-wasm-simd-threaded.wasm", 11246032, p=>onP(p*0.37)); ort.env.wasm.wasmBinary = wasm.buffer;
    const m = await fetchKeep(MODEL_URL, MODEL_BYTES, p=>onP(0.37+p*0.63), MODEL_LOCAL);
    if (m.length !== MODEL_BYTES){ try{ (await caches.open(CACHE)).delete(MODEL_URL); }catch(e){} throw new Error("ملف النموذج ناقص"); }
    return sess = await ort.InferenceSession.create(m, {executionProviders:["wasm"], graphOptimizationLevel:"all"});
  }

  /* ---------- الصوت إلى سمات (fbank كما في Kaldi) ---------- */
  const N = 512, WL = 400, HS = 160, BINS = 80;
  const WIN = new Float64Array(WL); for (let i=0;i<WL;i++) WIN[i] = Math.pow(0.5 - 0.5*Math.cos(2*Math.PI*i/(WL-1)), 0.85);
  const MEL = (()=>{ const mel = f=>1127*Math.log(1+f/700), lo = mel(20), hi = mel(7600), d = (hi-lo)/(BINS+1), out = [];
    for (let b=0;b<BINS;b++){ const l = lo+b*d, c = l+d, r = c+d, w = []; let s = -1; for (let k=0;k<N/2;k++){ const m = mel(k*16000/N); if (m>l && m<r){ if (s<0) s = k; w.push(m<=c ? (m-l)/(c-l) : (r-m)/(r-c)); } } out.push([Math.max(0, s), Float64Array.from(w)]); } return out; })();
  const COS = new Float64Array(N/2), SIN = new Float64Array(N/2), REV = new Uint16Array(N);
  for (let i=0;i<N/2;i++){ COS[i] = Math.cos(2*Math.PI*i/N); SIN[i] = Math.sin(2*Math.PI*i/N); }
  for (let i=0;i<N;i++){ let r = 0; for (let b=0;b<9;b++) if (i>>b&1) r |= 1<<(8-b); REV[i] = r; }
  const RE = new Float64Array(N), IM = new Float64Array(N), FR = new Float64Array(WL);
  function fbank(x){
    const L = x.length, T = Math.floor((L + HS/2)/HS), out = new Float32Array(T*BINS);
    for (let t=0;t<T;t++){
      const st = t*HS + HS/2 - WL/2; let mean = 0;
      for (let i=0;i<WL;i++){ let j = st+i; while (j<0 || j>=L) j = j<0 ? -j-1 : 2*L-1-j; FR[i] = x[j]; mean += x[j]; }
      mean /= WL; for (let i=0;i<WL;i++) FR[i] -= mean;
      for (let i=WL-1;i>0;i--) FR[i] -= 0.97*FR[i-1]; FR[0] -= 0.97*FR[0];
      RE.fill(0); IM.fill(0); for (let i=0;i<WL;i++) RE[REV[i]] = FR[i]*WIN[i];
      for (let sz=2; sz<=N; sz<<=1){ const h = sz>>1, q = N/sz; for (let i=0;i<N;i+=sz) for (let j=0,k=0;j<h;j++,k+=q){ const a = i+j, b = a+h, wr = COS[k], wi = -SIN[k], tr = RE[b]*wr - IM[b]*wi, ti = RE[b]*wi + IM[b]*wr; RE[b] = RE[a]-tr; IM[b] = IM[a]-ti; RE[a] += tr; IM[a] += ti; } }
      for (let b=0;b<BINS;b++){ const [s, w] = MEL[b]; let e = 0; for (let k=0;k<w.length;k++){ const i = s+k; e += w[k]*(RE[i]*RE[i]+IM[i]*IM[i]); } out[t*BINS+b] = Math.log(Math.max(e, 1.1920929e-7)); }
    }
    return {f:out, T};
  }
  async function run(x){
    const {f, T} = fbank(x);
    const r = await sess.run({x:new ort.Tensor("float32", f, [1, T, BINS]), x_lens:new ort.Tensor("int64", BigInt64Array.from([BigInt(T)]), [1])});
    return {p:r.log_probs.data, T:r.log_probs.dims[1]};
  }
  /* احتمال كل حرف كل 20 جزءاً من الألف: النافذة قصيرة حتى لا تضيع عبارة أعادها القارئ */
  const SH = 2, DT = 0.02, WS = 6, HOP = 3;
  async function grid(x, onP, stop){
    const D = x.length/16000, T = Math.ceil(D/DT)+SH, g = new Float32Array(T*V); for (let t=0;t<T;t++){ for (let k=1;k<V;k++) g[t*V+k] = -20; }
    const st = []; if (D <= WS+1) st.push(0); else { for (let s=0; s<=D-WS; s+=HOP) st.push(s); if (D-WS-st[st.length-1] > .05) st.push(Math.floor((D-WS)*50)/50); }
    for (let n=0;n<st.length;n++){
      const last = n===st.length-1, s0 = st[n], y = x.subarray(Math.round(s0*16000), last ? x.length : Math.round((s0+WS)*16000)), o = Math.round(s0/DT);
      const a = n ? Math.round((WS-HOP)/2/DT) : 0, b = last ? 1e9 : Math.round((WS+HOP)/2/DT);
      for (let k=0;k<SH;k++){
        let z = y; if (k){ z = new Float32Array(y.length+320*k); z.set(y, 320*k); }
        const r = await run(z);
        for (let i=0;i<r.T;i++){ const row = i*SH + (SH-1-k); if (row < a || row >= b) continue; const t = o+row; if (t < T) g.set(r.p.subarray(i*V, i*V+V), t*V); }
        onP && onP((n+(k+1)/SH)/st.length); await pause(); if (stop && stop()) throw new Error("stopped");
      }
    }
    return {g, T};
  }
  function greedy(G){ const out = []; let p = 0; for (let t=0;t<G.T;t++){ let k = 0, m = -1e9; for (let j=0;j<V;j++){ const v = G.g[t*V+j]; if (v>m){ m = v; k = j; } } if (k && k!==p && k!==SEP) out.push([TOK[k], (t-(SH-1))*DT]); p = k; } return out; }

  /* ---------- أي آيات هذه؟ ---------- */
  async function quran(){
    if (Q) return Q;
    const L = await Promise.all(Array.from({length:114}, (_,i)=>fetch("quran/"+(i+1)+".json").then(r=>r.json())));
    let s = ""; const ay = [], wd = []; // ay: [بداية، سورة، آية، أول كلمة]، wd: [بداية، رقم الآية في ay، رقم الكلمة]
    L.forEach((vs, si)=>vs.forEach((v, ai)=>{ ay.push([s.length, si+1, ai+1, wd.length]); wordsOf(v).forEach((w, k)=>{ const c = norm(w); if (c){ wd.push([s.length, ay.length-1, k]); s += c; } }); }));
    return Q = {s, ay, wd, text:L};
  }
  const at = (arr, p)=>{ let a = 0, b = arr.length-1; while (a<b){ const m = (a+b+1)>>1; if (arr[m][0] <= p) a = m; else b = m-1; } return a; };
  function lev(a, b){ const m = b.length, d = new Uint16Array(m+1); for (let j=0;j<=m;j++) d[j] = j; for (let i=1;i<=a.length;i++){ let p = d[0]; d[0] = i; for (let j=1;j<=m;j++){ const q = d[j]; d[j] = Math.min(q+1, d[j-1]+1, p+(a[i-1]===b[j-1]?0:1)); p = q; } } return d[m]; }
  const IST = "أَعُوذُ بِٱللَّهِ مِنَ ٱلشَّيۡطَٰنِ ٱلرَّجِيمِ", BAS = "بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ";
  function opening(h, text){ // هل يبدأ المسموع بهذه العبارة؟ يعيد عدد حروفها فيه أو 0
    const w = wordsOf(text).map(norm).join(""); let best = 0, bd = w.length*0.3; for (let n=w.length-4;n<=w.length+4;n++){ if (n<1 || n>h.length) continue; const d = lev(h.slice(0, n), w); if (d < bd){ bd = d; best = n; } } return best; }
  function locate(H){
    const K = 7; let h = H.map(x=>x[0]).join(""), skip = 0, ist = 0, bas = 0;
    ist = opening(h, IST); if (ist){ skip += ist; }
    const b0 = opening(h.slice(skip), BAS);
    const find = from=>{
      const m = new Map(); for (let i=from;i+K<=h.length;i++){ const k = h.substr(i, K), a = m.get(k); if (a) a.push(i); else m.set(k, [i]); }
      const hits = new Map(), S = Q.s; for (let q=0;q+K<=S.length;q++){ const a = m.get(S.substr(q, K)); if (a){ const l = hits.get(S.substr(q, K)) || []; l.push(q); hits.set(S.substr(q, K), l); } }
      const bins = new Map(); for (const [k, qs] of hits) for (const i of m.get(k)) for (const q of qs){ const b = Math.floor((q-i)/60); bins.set(b, (bins.get(b)||0) + 1/qs.length); }
      let bb = null, bs = 0; for (const [b, v] of bins){ const s = v + (bins.get(b+1)||0); if (s > bs){ bs = s; bb = b; } }
      if (bb===null) return null;
      // من الموضع الأقوى يميناً ويساراً: القارئ قد يعيد عبارة فينزاح الموضع قليلاً كل مرة
      const pr = []; for (const [k, qs] of hits) for (const i of m.get(k)) for (const q of qs) pr.push([i, q]);
      pr.sort((x,y)=>x[0]-y[0]); const seed = pr.filter(p=>{ const b = Math.floor((p[1]-p[0])/60); return b===bb || b===bb+1; });
      if (!seed.length) return null;
      const keep = []; const walk = (list, d0)=>{ let d = d0, li = null; const w = 220; for (const p of list){ const e = p[1]-p[0]; if (Math.abs(e-d) <= w + (li===null ? 0 : Math.abs(p[0]-li)*0.2)){ keep.push(p); if (Math.abs(e-d) < 160) d = e; li = p[0]; } } };
      const mid = seed[seed.length>>1]; walk(pr.filter(p=>p[0] >= mid[0]), mid[1]-mid[0]); walk(pr.filter(p=>p[0] < mid[0]).reverse(), mid[1]-mid[0]);
      const cov = new Set(); for (const p of keep) for (let j=0;j<K;j++) cov.add(p[0]+j);
      return {keep:keep.sort((x,y)=>x[0]-y[0]), cov:cov.size/Math.max(1, h.length-from)};
    };
    let r = find(skip + b0), from = skip + b0; bas = b0;
    if (!r || !r.keep.length){ r = find(skip); from = skip; bas = 0; }
    if (!r || !r.keep.length || r.cov < 0.4) return null;
    let q0 = Infinity, q1 = 0, i0 = 0, i1 = 0; for (const [i, q] of r.keep){ if (q < q0){ q0 = q; i0 = i; } if (q > q1){ q1 = q; i1 = i; } }
    const head = Math.min(12, Math.max(0, i0-from)), tail = Math.min(12, Math.max(0, h.length-(i1+K)));
    const mainS = Q.ay[at(Q.ay, r.keep[r.keep.length>>1][1])][1]; // سورة واحدة: التي فيها أكثر التلاوة
    let a = at(Q.ay, Math.max(0, q0-head)), b = at(Q.ay, Math.min(Q.s.length-1, q1+K-1+Math.max(0, tail-1)));
    while (Q.ay[a][1] < mainS) a++; while (Q.ay[b][1] > mainS) b--;
    const bound = k=> k < Q.ay.length ? Q.ay[k][0] : Q.s.length;
    let wa = Math.max(Q.ay[a][3], at(Q.wd, Math.max(bound(a), q0-head))), wb = at(Q.wd, Math.min(bound(b+1)-1, q1+K-1+tail));
    // بقي من أول كلمة أو آخرها حرفان أو أقل: ليست من القراءة
    if (bound(a+1) - Math.max(bound(a), q0-head) < 3 && a < b){ a++; wa = Q.ay[a][3]; }
    if (wa - Q.ay[a][3] <= 1 && q0-head - bound(a) <= 4) wa = Q.ay[a][3];
    const lastW = (b+1 < Q.ay.length ? Q.ay[b+1][3] : Q.wd.length)-1; if (lastW - wb <= 1 && bound(b+1) - (q1+K+tail) <= 4) wb = lastW;
    if (mainS===1 && Q.ay[a][2]===1) bas = 0;
    return {surah:mainS, a, b, wa, wb, ist:!!ist, bas:!!bas, cov:r.cov, hits:r.keep.map(p=>[H[p[0]][1], p[1]])};
  }

  /* ---------- وقت كل كلمة: أفضل مسار في نطاق حول الموضع المتوقع، ويُسمح بالرجوع إلى كلمة سابقة ---------- */
  function align(G, W, centre){
    const st = [0], F = [], S0 = [], ow = [-1]; W.forEach((w, q)=>{ if (q){ st.push(SEP, 0); ow.push(-1, -1); S0.push(st.length-2); } F.push(st.length); for (const c of w){ st.push(ID[c], 0); ow.push(q, -1); } });
    const n = st.length; S0.push(n-2); const NW = W.length, T = G.T, g = G.g, NEG = -1e9, PEN = -10, R = 200;
    // النطاق يتّسع حيث يقفز الموضع (إعادة عبارة): يشمل ما قبل اللحظة وما بعدها بثانيتين
    const LO = new Int32Array(T), HI = new Int32Array(T), C = new Float32Array(T); for (let t=0;t<T;t++) C[t] = centre ? centre(t*DT) : t/T*n;
    let BW = 1; { const K = 100; for (let t=0;t<T;t++){ let a = C[t], b = C[t]; for (let k=Math.max(0, t-K); k<=Math.min(T-1, t+K); k+=5){ if (C[k] < a) a = C[k]; if (C[k] > b) b = C[k]; } LO[t] = Math.max(0, Math.min(n-1, Math.round(a)-R)); HI[t] = Math.max(0, Math.min(n-1, Math.round(b)+R)); BW = Math.max(BW, HI[t]-LO[t]+1); } LO[0] = 0; }
    const bp = new Uint8Array(T*BW), wlo = new Int32Array(T), MW = 130, js = new Int32Array(T*MW);
    let d = new Float32Array(n+2).fill(NEG), e = new Float32Array(n+2).fill(NEG); d[0] = g[0]; d[1] = g[st[1]];
    let pl = 0, ph = 1, xl = 0, xh = n-1;
    for (let t=1;t<T;t++){
      const lo = LO[t], hi = HI[t];
      const o = t*V, row = t*BW; e.fill(NEG, xl, xh+1);
      for (let s=lo;s<=hi;s++){ let m = d[s], k = 0; if (s>0 && d[s-1] > m){ m = d[s-1]; k = 1; } if (s>2 && (s&1) && st[s]!==st[s-2] && d[s-2] > m){ m = d[s-2]; k = 2; } e[s] = m; bp[row+s-lo] = k; }
      let w0 = 0, w1 = NW-1; { let a = 0, b = NW-1; while (a<b){ const m = (a+b)>>1; if (F[m] >= lo) b = m; else a = m+1; } w0 = a; a = 0; b = NW-1; while (a<b){ const m = (a+b+1)>>1; if (F[m] <= hi) a = m; else b = m-1; } w1 = a; }
      wlo[t] = w0; let best = NEG, src = 0;
      for (let j=Math.min(w1, w0+MW-1); j>=w0; j--){ const s = S0[j]; for (let z=s; z<=s+1 && z<n; z++) if (z>=pl && z<=ph && d[z] > best){ best = d[z]; src = z; } if (F[j]>=lo && F[j]<=hi && best+PEN > e[F[j]]){ e[F[j]] = best+PEN; bp[row+F[j]-lo] = 3; js[t*MW+j-w0] = src; } }
      for (let s=lo;s<=hi;s++) e[s] += g[o+st[s]];
      const tmp = d; d = e; e = tmp; xl = pl; xh = ph; pl = lo; ph = hi;
    }
    let s = d[n-1] >= d[n-2] ? n-1 : n-2; if (d[s] <= NEG/2) return null;
    const path = new Int32Array(T); for (let t=T-1;t>=0;t--){ path[t] = s; if (!t) break; const k = bp[t*BW+s-LO[t]]; if (k===3){ let j = 0, a = 0, b = NW-1; while (a<b){ const m = (a+b)>>1; if (F[m] >= s) b = m; else a = m+1; } j = a; s = js[t*MW+j-wlo[t]]; } else s -= k; }
    const out = []; let last = -1;
    for (let t=0;t<T;t++){ const s = path[t], q = ow[s]; if (q < 0){ continue; } const v = g[t*V+st[s]];
      if (s!==last){ if (s===F[q] || !out.length || out[out.length-1].w!==q) out.push({w:q, pk:[]}); out[out.length-1].pk.push([t, v]); last = s; } else { const p = out[out.length-1].pk, z = p[p.length-1]; if (v > z[1]){ z[0] = t; z[1] = v; } } }
    return out.map(o=>({w:o.w, a:(o.pk[0][0]-(SH-1))*DT, b:(o.pk[o.pk.length-1][0]-(SH-1))*DT, c:o.pk.reduce((x, y)=>x+Math.exp(y[1]), 0)/o.pk.length}));
  }
  function quiet(x){ const n = Math.floor(x.length/160), db = new Float32Array(n); for (let i=0;i<n;i++){ let e = 0, c = 0; for (let j=Math.max(0, i*160-160); j<Math.min(x.length, i*160+320); j++){ e += x[j]*x[j]; c++; } db[i] = 10*Math.log10(e/c + 1e-14); }
    const s = Array.from(db).sort((a,b)=>a-b), ref = s[Math.floor(n*0.7)] - 14, out = []; let a = -1; for (let i=0;i<=n;i++){ if (i<n && db[i] < ref){ if (a<0) a = i; } else if (a>=0){ if (i-a >= 15) out.push([a*.01, i*.01]); a = -1; } } return out; }

  async function to16k(buf){
    const len = Math.ceil(buf.duration*16000), C = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const c = new C(1, len, 16000), s = c.createBufferSource(); s.buffer = buf; s.connect(c.destination); s.start();
    const r = await new Promise((res, rej)=>{ const p = c.startRendering(); if (p && p.then) p.then(res, rej); else c.oncomplete = e=>res(e.renderedBuffer); });
    return r.getChannelData(0);
  }
  /* buf: AudioBuffer. on(مرحلة، نسبة). يعيد {surah, from, to, ist, bas, items:[{kind, num, w0, w1, start, end, wt, wtr}]} أو null إن لم تُعرف الآيات */
  async function recognize(buf, on, stop){
    on = on || (()=>{}); on("model", 0); await load(p=>on("model", p)); await quran();
    const x = await to16k(buf), D = x.length/16000; on("listen", 0); const G = await grid(x, p=>on("listen", p), stop), H = greedy(G);
    if (H.length < 8) return null;
    const L = locate(H); if (!L) return null; on("align", 1); await pause();
    // الاستعاذة والبسملة قبل التلاوة قد يتجاوزهما النموذج وهو يسمع ما بعدهما: تُسمعان وحدهما
    const t0 = L.hits[0][0]-.1; if (!L.bas && t0 > 1.4 && !(L.surah===1 && Q.ay[L.a][2]===1)){
      const P = await grid(x.subarray(0, Math.floor(t0*16000))), h = greedy(P).map(z=>z[0]).join(""); let k = 0, got = false;
      if (!L.ist){ k = opening(h, IST); if (k) L.ist = got = true; } else k = opening(h, IST);
      if (opening(h.slice(k), BAS)) L.bas = got = true;
      if (got) G.g.set(P.g.subarray(0, Math.min(P.T-SH, G.T)*V), 0);
    }
    const W = [], own = []; const add = (kind, num, ws, k0)=>ws.forEach((w, k)=>{ const c = norm(w); if (c){ W.push(c); own.push({kind, num, k:k+k0}); } });
    if (L.ist) add("istiadha", null, wordsOf(IST), 0); if (L.bas) add("basmala", null, wordsOf(BAS), 0);
    const pre = W.length; for (let i=L.wa;i<=L.wb;i++){ const [p, ai, k] = Q.wd[i], e = i+1 < Q.wd.length ? Q.wd[i+1][0] : Q.s.length; W.push(Q.s.slice(p, e)); own.push({kind:"ayah", num:Q.ay[ai][2], k}); }
    // الموضع المتوقع في كل لحظة من الحروف التي عُرف مكانها
    const first = Q.wd[L.wa][0], cum = [0]; { let s = 1; W.forEach((w, q)=>{ if (q) s += 2; cum.push(0); cum[q] = s; s += 2*w.length; }); cum[W.length] = s; }
    const pos = q=>{ const wi = at(Q.wd, q), k = Math.max(0, Math.min(W.length-pre-1, wi-L.wa)); return cum[pre+k] + 2*Math.max(0, q-Q.wd[L.wa+k][0]); };
    const A = L.hits.map(h=>[h[0], pos(h[1])]).sort((a,b)=>a[0]-b[0]); let ci = 0;
    const centre = t=>{ while (ci+1 < A.length && A[ci+1][0] <= t) ci++; if (t <= A[0][0]) return A[0][1]*Math.max(0, t)/Math.max(.1, A[0][0]); const a = A[ci], b = A[ci+1]; if (!b) return a[1] + (cum[W.length]-a[1])*Math.min(1, (t-a[0])/Math.max(.5, D-a[0])); return a[1] + (b[1]-a[1])*(t-a[0])/Math.max(.02, b[0]-a[0]); };
    const o = align(G, W, centre); if (!o) return null;
    const Z = quiet(x), OFF = 0.06; o.forEach(v=>{ v.s = Math.max(0, v.a-OFF); });
    o.forEach((v, i)=>{ const nx = o[i+1] ? o[i+1].s : Math.min(D, v.b+1.2), gap = Z.filter(z=>z[0] >= v.b-.05 && z[0] < nx); v.e = gap.length ? Math.max(v.b, gap[0][0]) : nx; if (o[i+1] && gap.length && gap[gap.length-1][1] <= o[i+1].a+.02) o[i+1].s = Math.max(o[i+1].s, Math.min(gap[gap.length-1][1], o[i+1].a)); });
    const items = []; let cur = null; const seen = new Set();
    W.forEach((_, q)=>{ const w = own[q]; if (!cur || cur.kind!==w.kind || cur.num!==w.num){ cur = {kind:w.kind, num:w.num, w0:w.k, w1:w.k+1, first:{}, wtr:[], q0:q}; items.push(cur); } cur.w1 = w.k+1; w.it = cur; });
    for (const v of o){ const w = own[v.w]; if (!seen.has(v.w)){ seen.add(v.w); w.it.first[w.k] = [v.s, v.e, v.c]; } else w.it.wtr.push([w.k, v.s, v.e]); }
    for (const it of items){ const wt = []; let l = null; for (let k=it.w1-1;k>=it.w0;k--){ const f = it.first[k]; if (f) l = f[0]; wt.unshift(f ? [f[0], f[1]] : [l, l]); } if (wt.some(z=>z[0]==null)) return null; it.wt = wt; it.conf = Object.values(it.first).reduce((a, f)=>a+f[2], 0)/Math.max(1, Object.keys(it.first).length);
      it.s = wt[0][0]; it.l = Math.max(...wt.map(z=>z[1]), ...it.wtr.map(z=>z[2])); delete it.first; delete it.q0; }
    items.forEach((it, i)=>{ const p = items[i-1], nx = items[i+1]; it.start = p ? p.end : Math.max(0, it.s-.15); it.end = nx ? Math.max(it.s+.2, Math.min(nx.s, Math.max(it.l, nx.s-.1))) : Math.min(D, it.l+.25); });
    const ay = items.filter(i=>i.kind==="ayah");
    return {surah:L.surah, from:ay[0].num, to:ay[ay.length-1].num, ist:L.ist, bas:L.bas, cov:L.cov, conf:ay.reduce((a, i)=>a+i.conf, 0)/ay.length, items};
  }
  return {recognize, load, _t:{fbank, norm}};
})();
