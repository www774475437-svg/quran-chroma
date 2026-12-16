#!/usr/bin/env python3
"""قياس توقيت كل كلمة من تسجيل القارئ نفسه (everyayah، آية بآية).

النموذج هو نموذج «تبيان القرآن» نفسه (asr-quran-ctc2-a75) من إصدارات smart-mushaf-store، دون أي تعديل عليه.
يسمع الآية في نوافذ قصيرة، ويقبل رجوع القارئ إلى كلمة سابقة (إعادة عبارة)، والدقة 10 أجزاء من الألف.

  pip install onnxruntime kaldi-native-fbank numpy      (ويلزم ffmpeg)
  python3 tool/word_timing.py Yasser_Ad-Dussary_128kbps 53 [54 55 ...]

الناتج: web/timings/<القارئ>/<السورة>.json بصيغة بقية القرّاء [آخر كلمة، بداية، نهاية، ...] بأجزاء المئة من الثانية،
ومعه عند الإعادة مفتاح "r": {الآية: [[رقم الكلمة، بداية، نهاية], ...]} لما أُعيدت قراءته.
والتقرير: docs/timing/<القارئ>/<السورة>.md
"""
import json, os, re, subprocess, sys, time, urllib.request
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
so=ort.SessionOptions(); so.intra_op_num_threads=2
S=ort.InferenceSession(M,so,providers=['CPUExecutionProvider'])
def load(f):
    p=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True,check=True).stdout
    return np.frombuffer(p,np.float32).copy()
def feats(x):
    o=knf.FbankOptions(); o.frame_opts.dither=0; o.frame_opts.snip_edges=False; o.frame_opts.samp_freq=16000
    o.mel_opts.num_bins=80; o.mel_opts.high_freq=-400
    f=knf.OnlineFbank(o); f.accept_waveform(16000,x.tolist()); f.input_finished()
    return np.stack([f.get_frame(i) for i in range(f.num_frames_ready)])
def logp(x):
    f=feats(x); y,n=S.run(None,{'x':f[None].astype(np.float32),'x_lens':np.array([len(f)],np.int64)})
    return y[0][:n[0]], len(f)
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
def align2(x,W,pen=-10.):
    """-> list of (word index, start, end, confidence, first peak, last peak) in the order heard"""
    real=[(k,norm(w)) for k,w in enumerate(W) if norm(w)]
    g=wgrid(x); path,st,F=viterbi2(g,[[ID[c] for c in w] for _,w in real],pen); D=len(x)/16000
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

def pack(W,o):
    """first reading of every word in the app's format, and what was read again"""
    seen={}; rep=[]
    for v in o:
        if v[0] in seen: rep.append([v[0]+1,round(v[1]*100),round(v[2]*100)])
        else: seen[v[0]]=v
    fl=[]
    for k in range(len(W)):
        if k in seen: s,e=round(seen[k][1]*100),round(seen[k][2]*100)
        else: s=e=round(seen[min(j for j in seen if j>k)][1]*100)       # ۞ is not read: no length
        fl+=[k+1,s,max(s,e)]
    return fl,rep
def main(R,surahs):
    for s in surahs:
        V=json.load(open(f'{ROOT}/web/quran/{s}.json',encoding='utf8')); out={}; reps={}; rows=[]; bad=[]
        for a,v in enumerate(V,1):
            W=words(v); f=get(f'https://everyayah.com/data/{R}/{s:03d}{a:03d}.mp3',f'{CACHE}/{R}/{s:03d}{a:03d}.mp3')
            t0=time.time(); x=load(f); o,_=align2(x,W); dt=time.time()-t0
            need=[k for k in range(len(W)) if norm(W[k])]
            if sorted({p[0] for p in o})!=need or min(p[3] for p in o)<.4: bad.append(a)
            fl,rp=pack(W,o); out[str(a)]=fl
            if rp: reps[str(a)]=rp
            rows.append((a,len(need),len(x)/16000,dt,' '.join(W[p[0]-1] for p in rp)))
        if reps: out['r']=reps
        d=f'{ROOT}/web/timings/{R}'; os.makedirs(d,exist_ok=True)
        json.dump(out,open(f'{d}/{s}.json','w',encoding='utf8'),separators=(',',':'))
        n=sum(r[1] for r in rows); au=sum(r[2] for r in rows); cp=sum(r[3] for r in rows)
        d=f'{ROOT}/docs/timing/{R}'; os.makedirs(d,exist_ok=True)
        L=[f'# توقيت الكلمات: {R}، السورة {s}','',f'- الآيات المكتملة: {len(rows)-len(bad)} من {len(V)}',f'- الكلمات: {n}',f'- مدة التلاوة: {au/60:.1f} دقيقة',f'- زمن القياس: {cp:.0f} ثانية',
           '- آيات تحتاج مراجعة: '+('، '.join(map(str,bad)) or 'لا توجد'),'','| الآية | الكلمات | مدة التلاوة (ث) | زمن القياس (ث) | ما أعاده القارئ |','|---|---|---|---|---|']
        L+=[f'| {a} | {w} | {t:.1f} | {c:.2f} | {r} |' for a,w,t,c,r in rows]
        open(f'{d}/{s}.md','w',encoding='utf8').write('\n'.join(L)+'\n')
        print(s,'ayat',len(rows),'words',n,'audio',round(au,1),'compute',round(cp,1),'review',bad,flush=True)
if __name__=='__main__': main(sys.argv[1],[int(x) for x in sys.argv[2:]])
