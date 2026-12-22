#!/usr/bin/env python3
"""آية أخذت كلمة من آخر التي قبلها (تداخل في الزمن): تُقاس من جديد من بعد نهاية السابقة، ويُقبل ما كان أوضح.
  python3 tool/fix_edges.py mq102"""
import shutil, sys
from word_timing import *
R=sys.argv[1]; rid=int(R[2:]); rd=next(r for r in json.load(open(get('https://mp3quran.net/api/v3/ayat_timing/reads',CACHE+'/reads.json'))) if r['id']==rid); n=0; left=[]
E=lambda v: max(v[0][2::3]+[q[2] for q in v[1]])
for s in range(1,115):
    p=f'{ROOT}/data/timings/{R}/{s}.json'
    if not os.path.exists(p): continue
    d=json.load(open(p)); X=d['x']; V=json.load(open(f'{ROOT}/web/quran/{s}.json',encoding='utf8'))
    over=[a for a in range(2,len(V)+1) if str(a) in X and str(a-1) in X and X[str(a)][0][1]<E(X[str(a-1)])-30]
    if not over: continue
    # a surah whose verses were found again from the voice (mqfind.py): those times, not the wrong ones of the source
    ft=os.environ.get('WT_FIND',f'/home/claude/work/find_{R}')+f'/t/{s:03d}.json'
    T={t['ayah']:(t['start_time']/1000,t['end_time']/1000) for t in json.load(open(ft if os.path.exists(ft) else get(f'https://mp3quran.net/api/v3/ayat_timing?surah={s}&read={rid}',f'{CACHE}/{R}/fix/{s}.json')))}
    Y=load(get(f"{rd['folder_url']}{s:03d}.mp3",f'{CACHE}/{R}/fix/{s}.mp3'))
    for a in over:
        done=False
        for v in (a,a-1):          # الآية نفسها، ثم التي قبلها إن كانت هي المتجاوزة
            if v not in T: continue            # no time for this verse in the source
            W=words(V[v-1]); b,e=T[v]; z=Y[int(max(0,b-.1)*16000):int((e+.1)*16000)]
            if len(z)<4000: continue            # nothing to hear there
            o,_=align2(z,W)
            if {q[0] for q in o}!={k for k in range(len(W)) if norm(W[k])} or min(q[3] for q in o)<.3: continue
            for q in o: q[1]+=max(0,b-.1); q[2]+=max(0,b-.1)
            new=list(pack(W,o)); old=X[str(v)]; X[str(v)]=new
            if X[str(a)][0][1]>=E(X[str(a-1)])-30: done=True; break
            X[str(v)]=old
        if not done and a-1 in T and a in T:               # حدّ الآيتين في المصدر غير دقيق: تُقاسان معاً، فيُعرف الحدّ من الكلمات
            W1,W2=words(V[a-2]),words(V[a-1]); b,e=T[a-1][0],T[a][1]; k1=len(W1); t=max(0,b-.15); z=Y[int(t*16000):int((e+.15)*16000)]; o,_=align2(z,W1+W2) if len(z)>=4000 else ([],None)
            if o and {q[0] for q in o}=={k for k,w in enumerate(W1+W2) if norm(w)} and np.mean([q[3] for q in o])>.8:
                for q in o: q[1]+=t; q[2]+=t
                A=[q for q in o if q[0]<k1]; B=[[q[0]-k1]+q[1:] for q in o if q[0]>=k1]; old=X[str(a-1)],X[str(a)]
                X[str(a-1)],X[str(a)]=list(pack(W1,A)),list(pack(W2,B)); done=X[str(a)][0][1]>=E(X[str(a-1)])-30
                if not done: X[str(a-1)],X[str(a)]=old
        for lo,hi in ((a-2,a),(a-1,a+1),(a-2,a+1),(a-3,a+2)):   # مجموعة أوسع من الآيات المتجاورة
            if done: break
            G=[v for v in range(max(1,lo),min(len(V),hi)+1) if v in T]; WW=[]; at=[]
            for v in G:
                for k,w in enumerate(words(V[v-1])): WW.append(w); at.append((v,k))
            if not G: continue
            t=max(0,T[G[0]][0]-.1); z=Y[int(t*16000):int((T[G[-1]][1]+.1)*16000)]
            if len(z)>240*16000 or len(z)<4000: continue
            o,_=align2(z,WW)
            if {q[0] for q in o}!={k for k,w in enumerate(WW) if norm(w)} or np.mean([q[3] for q in o])<.6: continue
            old={v:X.get(str(v)) for v in G}
            for v in G:
                mine=[[at[q[0]][1],q[1]+t,q[2]+t]+q[3:] for q in o if at[q[0]][0]==v]; X[str(v)]=list(pack(words(V[v-1]),mine))
            ok=all(X[str(v)][0][1]>=E(X[str(v-1)])-30 for v in range(G[0],G[-1]+2) if str(v) in X and str(v-1) in X)
            if ok: done=True
            else:
                for v in G:
                    if old[v] is None: X.pop(str(v),None)       # it had no timing before: none is left, not an empty one
                    else: X[str(v)]=old[v]
        n+=done
        if not done: left.append((s,a,round((E(X[str(a-1)])-X[str(a)][0][1])/100,2)))
    json.dump(d,open(p,'w',encoding='utf8'),separators=(',',':')); shutil.rmtree(f'{CACHE}/{R}/fix',ignore_errors=True)
print(R,'fixed',n,'left',left)
