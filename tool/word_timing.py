#!/usr/bin/env python3
"""قياس توقيت كل كلمة من تسجيل القارئ نفسه (everyayah، آية بآية).

النموذج هو نموذج «تبيان القرآن» نفسه (asr-quran-ctc2-a75) من إصدارات smart-mushaf-store، دون أي تعديل عليه.
يسمع الآية في نوافذ قصيرة، ويقبل رجوع القارئ إلى كلمة سابقة (إعادة عبارة)، والدقة 10 أجزاء من الألف.

  pip install onnxruntime kaldi-native-fbank numpy      (ويلزم ffmpeg)
  python3 tool/word_timing.py Yasser_Ad-Dussary_128kbps 53 [54 55 ...]   (آية بآية، مع موضعها في المتصلة)
  python3 tool/word_timing.py mq102 53 ...                               (من التلاوة المتصلة نفسها: رقمها في MP3Quran)

الناتج: data/timings/<القارئ>/<السورة>.json (ويضغطه tool/pack_timing.py للتطبيق) بصيغة بقية القرّاء [آخر كلمة، بداية، نهاية، ...] بأجزاء المئة من الثانية،
ومعه عند الإعادة مفتاح "r": {الآية: [[رقم الكلمة، بداية، نهاية], ...]} لما أُعيدت قراءته.
ومع القارئ الذي له تلاوة متصلة: "c": {الآية: موضع ملفها داخل ملف السورة المتصل}، و"x" لما اختلف تسجيله (أزمنة مطلقة)،
فلا يُقصّ الصوت ولا يُقطع؛ التوقيت وحده هو المضاف.
والتقرير: docs/timing/<القارئ>/<السورة>.md
"""
import difflib, json, os, re, subprocess, sys, time, urllib.request
import numpy as np, kaldi_native_fbank as knf, onnxruntime as ort
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE=os.environ.get('WT_CACHE', os.path.expanduser('~/.cache/word-timing'))
STORE='https://github.com/www774475437-svg/smart-mushaf-store/releases/download/asr-quran-ctc2-a75/'
def get(url,f):
    if not (os.path.exists(f) and os.path.getsize(f)):
        os.makedirs(os.path.dirname(f),exist_ok=True)
        for k in range(5):
            try:
                d=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=60).read(); break
            except Exception:
                if k==4: raise
                time.sleep(2*(k+1))
        open(f+'.part','wb').write(d); os.replace(f+'.part',f)
    return f
M=get(STORE+'model.int8.onnx',CACHE+'/model.int8.onnx')
TOK=[l.rstrip('\n').rsplit(' ',1)[0] for l in open(get(STORE+'tokens.txt',CACHE+'/tokens.txt'),encoding='utf8') if l.strip()]
so=ort.SessionOptions(); so.intra_op_num_threads=int(os.environ.get('WT_THREADS','2'))
S=ort.InferenceSession(M,so,providers=['CPUExecutionProvider'])
def load(f):
    def rd(*o): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,*o,'-ar','16000','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy()
    x=rd('-ac','1')
    # some recordings carry the two channels upside down to each other, so mixing them to mono leaves near silence: read one channel
    n=len(x)//16000
    if n:
        l=rd('-af','pan=mono|c0=c0'); m=min(n,len(l)//16000)
        if m:
            e=lambda y:np.sqrt((y[:m*16000].reshape(m,-1)**2).mean(1)); a,b=e(x),e(l)
            if ((b>.003)&(a<b*.1)).sum()>=max(1,.03*m): return l
    return x
def feats(x):
    o=knf.FbankOptions(); o.frame_opts.dither=0; o.frame_opts.snip_edges=False; o.frame_opts.samp_freq=16000
    o.mel_opts.num_bins=80; o.mel_opts.high_freq=-400
    f=knf.OnlineFbank(o); f.accept_waveform(16000,x.tolist()); f.input_finished()
    return np.stack([f.get_frame(i) for i in range(f.num_frames_ready)])
def logp(x):
    f=feats(x); y,n=S.run(None,{'x':f[None].astype(np.float32),'x_lens':np.array([len(f)],np.int64)})
    return y[0][:n[0]], len(f)
def greedy(lp):
    b=lp.argmax(1); out=[];p=-1
    for i,k in enumerate(b):
        if k!=p and k!=0: out.append((i,TOK[k]))
        p=k
    return out
ID={c:i for i,c in enumerate(TOK)}
MAP={'ٱ':'ا','أ':'ا','إ':'ا','آ':'ا','ؤ':'و','ئ':'ي','ى':'ي','ة':'ه'}
def norm(w):
    return ''.join(c for c in (MAP.get(ch,ch) for ch in w) if c in ID and c not in('▁',))
def isnum(w): return bool(re.fullmatch('[٠-٩۰-۹0-9۝]+',w))
def words(v):
    W=v.split()
    if W and isnum(W[-1]): W=W[:-1]
    return W
SH=4
def grid(x):
    """log-probs on a 10ms grid: four passes, each shifted 10ms"""
    if len(x)<6400: x=np.concatenate([x,np.zeros(6400-len(x),np.float32)])   # the model needs a little length
    L=[]
    for k in range(SH):
        y=np.concatenate([np.zeros(160*k,np.float32),x]); lp,_=logp(y); L.append(lp)
    n=min(len(l) for l in L)
    g=np.empty((n*SH,L[0].shape[1]),np.float32)
    for k in range(SH):            # frame i of pass k sits at i*40-10k ms
        g[(SH-1-k)::SH]=L[k][:n]
    return g                       # row r -> (r-(SH-1))*10 ms
OFF=0.06          # the model marks a letter this much after it starts (measured on reciters with known timing)
WIN,HOP=6.0,2.0
def wgrid(x):
    D=len(x)/16000
    if D<=WIN+1: return grid(x)
    N=int(D*100)+SH; full=np.full((N,len(TOK)),-20,np.float32); full[:,0]=0
    st=[k*HOP for k in range(int((D-WIN)//HOP)+1)]
    if D-WIN-st[-1]>.05: st.append(int((D-WIN)*100)/100)
    for k,t in enumerate(st):
        last=k==len(st)-1; g=grid(x[int(t*16000):None if last else int((t+WIN)*16000)])
        a=0 if k==0 else int((WIN-HOP)/2*100); o=int(round(t*100)); b=min(len(g) if last else int((WIN+HOP)/2*100),N-o)
        full[o+a:o+b]=g[a:b]
    return full
def viterbi2(lp,wordids,pen=-10.):
    st=[0];F=[];S=[]               # F: first-letter state of a word; S: states from which it may step back
    for q,w in enumerate(wordids):
        if q: st+=[ID['▁'],0]; S.append([len(st)-2,len(st)-1])
        F.append(len(st))
        for i in w: st+=[i,0]
    n=len(st); S.append([n-2,n-1]); F=np.array(F); NW=len(F)
    E=lp[:,st]; NEG=-1e9; T=len(lp); st=np.array(st)
    skip=np.zeros(n,bool); skip[3::2]=st[3::2]!=st[1:-2:2]
    d=np.full(n,NEG); d[0]=E[0,0]; d[1]=E[0,1]; bp=np.zeros((T,n),np.int32); idx=np.arange(n); S=np.array(S)
    for t in range(1,T):
        b=np.concatenate([[NEG],d[:-1]]); c=np.where(skip,np.concatenate([[NEG,NEG],d[:-2]]),NEG)
        m=np.stack([d,b,c]); k=m.argmax(0); v=m[k,idx]; fr=idx-k
        sv=d[S]; s1=sv.argmax(1); s0=sv[np.arange(NW),s1]; ss=S[np.arange(NW),s1]
        best=NEG; bs=0
        for j in range(NW-1,-1,-1):
            if s0[j]>best: best=s0[j]; bs=ss[j]
            if best+pen>v[F[j]]: v[F[j]]=best+pen; fr[F[j]]=bs
        d=v+E[t]; bp[t]=fr
    j=int(n-1 if d[n-1]>=d[n-2] else n-2); path=np.empty(T,int)
    for t in range(T-1,-1,-1): path[t]=j; j=int(bp[t,j])
    return path,st,F
def quiet(x):
    """stretches where the reciter is silent (>= 0.15 s), as (start, end)"""
    h=160; n=len(x)//h; e=np.sqrt(np.array([np.mean(x[max(0,i*h-160):i*h+320]**2) for i in range(n)]))+1e-7
    db=20*np.log10(e); ref=np.percentile(db,70); q=db<ref-14; out=[]; s=None
    for i in range(n+1):
        if i<n and q[i]: s=i if s is None else s
        elif s is not None:
            if i-s>=15: out.append((s*.01,i*.01))
            s=None
    return out
def align1(x,W,g,pen=-10.):
    """-> list of (word index, start, end, confidence, first peak, last peak) in the order heard"""
    real=[(k,norm(w)) for k,w in enumerate(W) if norm(w)]
    path,st,F=viterbi2(g,[[ID[c] for c in w] for _,w in real],pen); D=len(x)/16000
    own={}
    for q,(k,w) in enumerate(real):
        for c in range(len(w)): own[F[q]+2*c]=(q,c)
    vis=[]; last=None
    for t,j in enumerate(path):
        o=own.get(int(j))
        if o is None or j==last: 
            if o is not None: vis[-1][2][-1].append(t)
            else: last=None if j!=last else last
            continue
        q,c=o
        if c==0 or not vis or vis[-1][0]!=q: vis.append([q,[],[]])
        vis[-1][1].append(int(j)); vis[-1][2].append([t]); last=j
    out=[]
    for q,js,ts in vis:
        pk=[max(r,key=lambda t:g[t,st[j]]) for j,r in zip(js,ts)]; p=[float(np.exp(g[t,st[j]])) for j,t in zip(js,pk)]
        tt=[(t-(SH-1))*.01 for t in pk]; out.append([real[q][0],max(0,tt[0]-OFF),None,float(np.mean(p)),tt[0],tt[-1]])
    Q=quiet(x)
    for i,o in enumerate(out):
        nx=out[i+1][1] if i+1<len(out) else D
        gaps=[s for s in Q if s[0]>=o[5]-.05 and s[0]<nx]
        o[2]=max(o[5],gaps[0][0]) if gaps else nx
        if i+1<len(out) and gaps and gaps[-1][1]<=out[i+1][4]+.02: out[i+1][1]=max(out[i+1][1],min(gaps[-1][1],out[i+1][4]))
    return out,Q

def spans(x,o,lim=1.3):
    if not o: return []
    P=[(0,o[0][4])]+[(u[5],v[4]) for u,v in zip(o,o[1:])]+[(o[-1][5],len(x)/16000)]
    return [(a+(.1 if i else 0),b-(.1 if i<len(P)-1 else 0)) for i,(a,b) in enumerate(P) if b-a>=lim]
def heard(g): return ''.join(c for _,c in greedy(g[SH-1::SH])).replace('▁','')
def align2(x,W):
    """align, then listen again, alone, to every stretch the words do not explain: the model may have
    dropped a short phrase said twice in a row"""
    g=wgrid(x); o,Q=align1(x,W,g); n0={q[0] for q in o}; done=set()
    again=True
    while again:
        again=False
        for a,b in spans(x,o,1.0):
            if (round(a,1),round(b,1)) in done: continue
            done.add((round(a,1),round(b,1)))
            # the stretch alone, and with a little more around it: what is dropped in one is often heard in the other
            for m in (0,.25,-.2):
                a1,b1=max(0,a-m),min(len(x)/16000,b+m)
                if b1-a1<.6: continue
                h=grid(x[int(a1*16000):int(b1*16000)])
                if len(set(heard(h)))<4: continue
                new=g.copy(); i=int(round(a1*100)); k=min(len(h),len(g)-i); e=int(m*100) if m>0 else 0
                new[i+e:i+k-e]=h[e:k-e]
                p,_=align1(x,W,new)
                # kept only when it is clean: no word lost, and what it adds was heard well
                add=[q for q in p if a-.15<=q[4]<=b+.15]
                if {q[0] for q in p}>=n0 and len(p)>len(o) and add and np.mean([q[3] for q in add])>=.8 and min(q[3] for q in add)>=.6 and min(q[3] for q in p)>=min(.4,min(q[3] for q in o)): g,o=new,p; again=True; break
            if again: break
    return o,Q
def like(a,b): return difflib.SequenceMatcher(None,a,b).ratio()
def check(x,W,o):
    """what a person should look at: a word not heard, a faint one, or speech the words do not account for.
    Each doubt is listened to again alone, and dropped when the second hearing settles it."""
    why=[]; D=len(x)/16000; cut=lambda a,b: heard(grid(x[int(max(0,a)*16000):int(min(D,b)*16000)]))
    miss={k for k in range(len(W)) if norm(W[k])}-{q[0] for q in o}
    if miss: why.append('كلمة لم تُسمع')
    weak=[]
    for n,q in enumerate(o):
        if q[3]>=.45: continue
        w=norm(W[q[0]]); e=min(q[2],q[5]+.15)
        if max(like(w,cut(q[1]-p,e+p)) for p in (.04,.12,.22))>=.6: continue
        # with its neighbours: the model hears a phrase better than a lone word
        a=max(0,n-1); b=min(len(o)-1,n+1); ph=''.join(norm(W[t[0]]) for t in o[a:b+1])
        if like(ph,cut(o[a][1]-.05,min(o[b][2],o[b][5]+.2)))>=.8: continue
        weak.append(W[q[0]])
    if weak: why.append('كلمة خافتة: '+' '.join(weak[:4]))
    for a,b in spans(x,o):
        H=[cut(a+u,b-v) for u,v in ((0,0),(.12,.05),(.05,.2))]; H=[h for h in H if len(set(h))>=4]
        # a long vowel makes the model guess, differently each time; real speech is heard the same
        real=[h for n,h in enumerate(H) if any(like(h,k)>=.6 for m,k in enumerate(H) if m!=n)]
        # in the echo after a verse the model writes stock phrases; a real repeat is made of the verse's own words
        tx=''.join(norm(w) for w in W); real=[h for h in real if max((like(h,tx[i:i+len(h)]) for i in range(0,max(1,len(tx)-len(h)+1),max(1,len(h)//4) if os.environ.get('WT_ONE') else 1)),default=0)>=.65]
        if real: why.append(f'كلام زائد عند {a:.1f}: {real[0][:30]}')
    return why
def from_surah(Y,W,s,e):
    """a verse out of the connected recording, times in the surah file; a wider cut when the edges are in doubt"""
    best=None
    # WT_ONE: verse times found from the reciter's own voice are already close, so one cut is enough
    for m in (.15,.6,1.6):
        # WT_ONE: one good cut is enough (a wider one only when the first gave nothing)
        if os.environ.get('WT_ONE') and best is not None and best[1]: break
        b=max(0,s-m); z=Y[int(b*16000):int((e+m)*16000)]
        if len(z)<4000: continue
        o,_=align2(z,W)
        if not o: continue
        why=check(z,W,o); need=len({k for k in range(len(W)) if norm(W[k])}-{q[0] for q in o})
        # speech of the neighbour verse inside a wider cut is not a doubt about this one
        if m>.15: why=[k for k in why if not (k.startswith('كلام زائد') and (float(k.split('عند ')[1].split(':')[0])<m+.1 or float(k.split('عند ')[1].split(':')[0])>len(z)/16000-2*m-.3))]
        sc=(-need,-len(why),min(q[3] for q in o))
        if best is None or sc>best[0]: best=(sc,[[q[0],q[1]+b,q[2]+b,q[3],q[4]+b,q[5]+b] for q in o],why)
        if not why: break
    if best is None: return [],['كلمة لم تُسمع']
    return best[1],best[2]
def pack(W,o):
    """first reading of every word in the app's format, and what was read again"""
    seen={}; rep=[]
    for v in o:
        if v[0] in seen: rep.append([v[0]+1,round(v[1]*100),round(v[2]*100)])
        else: seen[v[0]]=v
    fl=[]
    for k in range(len(W)):
        if k in seen: s,e=round(seen[k][1]*100),round(seen[k][2]*100)
        elif any(j>k for j in seen): s=e=round(seen[min(j for j in seen if j>k)][1]*100)       # ۞ is not read: no length
        else: s=e=round(seen[max(seen)][2]*100)       # the last words were not heard: no length, at the end of the last heard word
        fl+=[k+1,s,max(s,e)]
    return fl,rep
# القارئ نفسه في التلاوة المتصلة (MP3Quran): رقم التلاوة ومجلدها
READS={'Yasser_Ad-Dussary_128kbps':(92,'https://cdn.mp3quran.net/audio/yasser-dosari/r1/'),
       'Maher_AlMuaiqly_64kbps':(102,'https://cdn.mp3quran.net/audio/maher-muaiqly/r1/'),
       'Fares_Abbad_64kbps':(81,'https://cdn.mp3quran.net/audio/fares-abbad/r1/')}
def find(x,z):
    """where x sits inside z (seconds) and how alike they are"""
    n=1<<int(np.ceil(np.log2(len(x)+len(z)))); c=np.fft.irfft(np.fft.rfft(z,n)*np.conj(np.fft.rfft(x,n)),n)[:max(1,len(z)-len(x)//2)]
    p=int(c.argmax()); y=z[p:p+len(x)]; x=x[:len(y)]
    return p/16000, float(np.dot(x,y)/np.sqrt(np.dot(x,x)*np.dot(y,y)+1e-12))
def place(x,y,s,e):
    """offset of the verse file inside the connected recording, or None when they are not the same take"""
    a=max(0,int((s-4)*16000)); z=y[a:int((e+4)*16000)]; m=min(len(x),6*16000)
    if len(z)<m: return None
    p0,r0=find(x[:m],z); p1,r1=find(x[-m:],z); p1-=(len(x)-m)/16000
    return a/16000+(p0+p1)/2 if min(r0,r1)>.85 and abs(p0-p1)<.03 else None
def main(R,surahs):
    import shutil
    for s in surahs:
        dst=f'{ROOT}/data/timings/{R}/{s}.json'
        if os.environ.get('WT_RESUME') and os.path.exists(dst) and '"c":' in open(dst).read(): continue
        V=json.load(open(f'{ROOT}/web/quran/{s}.json',encoding='utf8')); out={}; reps={}; C={}; X={}; rows=[]; bad=[]
        Y=None; tmp=f'{CACHE}/{R}/{s:03d}'
        if R in READS:
            rid,base=READS[R]; T={t['ayah']:(t['start_time']/1000,t['end_time']/1000) for t in json.load(open(get(f'https://mp3quran.net/api/v3/ayat_timing?surah={s}&read={rid}',f'{tmp}/t.json')))}
            Y=load(get(f'{base}{s:03d}.mp3',f'{tmp}/all.mp3'))
        from concurrent.futures import ThreadPoolExecutor
        F=lambda a: get(f'https://everyayah.com/data/{R}/{s:03d}{a:03d}.mp3',f'{tmp}/{a}.mp3')
        with ThreadPoolExecutor(4) as ex: files=list(ex.map(F,range(1,len(V)+1)))
        for a,v in enumerate(V,1):
            W=words(v); t0=time.time(); x=load(files[a-1]); o,_=align2(x,W); why=check(x,W,o)
            fl,rp=pack(W,o); out[str(a)]=fl
            if rp: reps[str(a)]=rp
            note=''
            if Y is not None and a in T:
                c=place(x,Y,*T[a])
                if c is not None: C[str(a)]=round(c*100)
                else:
                    b=max(0,T[a][0]-.15); z=Y[int(b*16000):int((T[a][1]+.15)*16000)]; o2,_=align2(z,W); w2=check(z,W,o2)
                    for q in o2: q[1]+=b; q[2]+=b
                    f2,r2=pack(W,o2); X[str(a)]=[f2,r2]; note='تسجيل مختلف في التلاوة المتصلة'; why+=['متصلة: '+k for k in w2]
            if why: bad.append((a,why))
            rows.append((a,len({q[0] for q in o}),len(x)/16000,time.time()-t0,' '.join(W[p[0]-1] for p in rp),note))
        if reps: out['r']=reps
        if Y is not None:
            out['c']=C
            if X: out['x']=X
        os.makedirs(os.path.dirname(dst),exist_ok=True); json.dump(out,open(dst,'w',encoding='utf8'),separators=(',',':'))
        n=sum(r[1] for r in rows); au=sum(r[2] for r in rows); cp=sum(r[3] for r in rows)
        d=f'{ROOT}/docs/timing/{R}'; os.makedirs(d,exist_ok=True)
        L=[f'# توقيت الكلمات: {R}، السورة {s}','',f'- الآيات: {len(rows)} من {len(V)}',f'- الكلمات: {n}',f'- مدة التلاوة: {au/60:.1f} دقيقة',f'- زمن القياس: {cp:.0f} ثانية',
           '- للمراجعة: '+('؛ '.join(f'{a} ({"، ".join(w)})' for a,w in bad) or 'لا شيء'),'','| الآية | الكلمات | مدة التلاوة (ث) | زمن القياس (ث) | ما أعاده القارئ | ملاحظة |','|---|---|---|---|---|---|']
        L+=[f'| {a} | {w} | {t:.1f} | {c:.2f} | {r} | {k} |' for a,w,t,c,r,k in rows]
        open(f'{d}/{s}.md','w',encoding='utf8').write('\n'.join(L)+'\n')
        shutil.rmtree(tmp,ignore_errors=True)
        print(json.dumps(dict(s=s,ayat=len(rows),words=n,audio=round(au,1),compute=round(cp,1),reps={k:len(v) for k,v in reps.items()},x=list(X),review=bad),ensure_ascii=False),flush=True)
def main_read(R,surahs):
    """R = mq<read>: the connected recitation itself (MP3Quran), for reciters the app plays that way"""
    import shutil
    rid=int(R[2:]); rd=next(r for r in json.load(open(get('https://mp3quran.net/api/v3/ayat_timing/reads',CACHE+'/reads.json'))) if r['id']==rid)
    for s in surahs:
        dst=f'{ROOT}/data/timings/{R}/{s}.json'
        if os.environ.get('WT_RESUME') and os.path.exists(dst): continue
        V=json.load(open(f'{ROOT}/web/quran/{s}.json',encoding='utf8')); tmp=f'{CACHE}/{R}/{s:03d}'; X={}; rows=[]; bad=[]
        try:
            T={t['ayah']:(t['start_time']/1000,t['end_time']/1000) for t in json.load(open(get(f'https://mp3quran.net/api/v3/ayat_timing?surah={s}&read={rid}',f'{tmp}/t.json')))}
            Y=load(get(f"{rd['folder_url']}{s:03d}.mp3",f'{tmp}/all.mp3'))
        except Exception as e:
            print(json.dumps(dict(s=s,absent=str(e)[:80]),ensure_ascii=False),flush=True); continue
        for a,v in enumerate(V,1):
            if a not in T: bad.append((a,['لا توقيت للآية في المصدر'])); continue
            W=words(v); t0=time.time(); o,why=from_surah(Y,W,*T[a])
            if not o: bad.append((a,['لم تُسمع الآية في موضعها'])); continue
            fl,rp=pack(W,o); X[str(a)]=[fl,rp]
            if why: bad.append((a,why))
            rows.append((a,len({q[0] for q in o}),T[a][1]-T[a][0],time.time()-t0,' '.join(W[p[0]-1] for p in rp)))
        os.makedirs(os.path.dirname(dst),exist_ok=True); json.dump(dict(read=rid,x=X),open(dst,'w',encoding='utf8'),separators=(',',':'))
        n=sum(r[1] for r in rows); au=sum(r[2] for r in rows); cp=sum(r[3] for r in rows); d=f'{ROOT}/docs/timing/{R}'; os.makedirs(d,exist_ok=True)
        L=[f"# توقيت الكلمات: {rd['name']}، السورة {s}",'',f'- الآيات: {len(rows)} من {len(V)}',f'- الكلمات: {n}',f'- مدة التلاوة: {au/60:.1f} دقيقة',f'- زمن القياس: {cp:.0f} ثانية',
           '- للمراجعة: '+('؛ '.join(f'{a} ({"، ".join(w)})' for a,w in bad) or 'لا شيء'),'','| الآية | الكلمات | مدة التلاوة (ث) | ما أعاده القارئ |','|---|---|---|---|']
        L+=[f'| {a} | {w} | {t:.1f} | {r} |' for a,w,t,c,r in rows]
        open(f'{d}/{s}.md','w',encoding='utf8').write('\n'.join(L)+'\n'); shutil.rmtree(tmp,ignore_errors=True)
        print(json.dumps(dict(s=s,ayat=len(rows),words=n,audio=round(au,1),compute=round(cp,1),reps={k:len(v[1]) for k,v in X.items() if v[1]},x=[],review=bad),ensure_ascii=False),flush=True)
if __name__=='__main__': (main_read if re.fullmatch(r'mq\d+',sys.argv[1]) else main)(sys.argv[1],[int(x) for x in sys.argv[2:]])
