#!/usr/bin/env python3
"""يتأكد من الإعادات القصيرة (كلمة أو كلمتان) بسماع كل قراءة وحدها؛ ما لم يتأكد يُضمّ إلى الكلمة نفسها.
  python3 tool/confirm_repeats.py <القارئ>"""
import difflib, sys
from multiprocessing import Pool
from word_timing import *
def base(R):
    if R in READS: return READS[R][1]
    return next(r['folder_url'] for r in json.load(open(get('https://mp3quran.net/api/v3/ayat_timing/reads',CACHE+'/reads.json'))) if 'mq%d'%r['id']==R)
def groups(r):
    G=[]
    for q in r:
        if G and q[0]==G[-1][-1][0]+1 and q[1]-G[-1][-1][2]<150: G[-1].append(q)
        else: G.append([q])
    return G
def good(x,W,f,g):
    w=[q[0] for q in g]; exp=''.join(norm(W[k-1]) for k in w); m=1
    for a,b in ((f[3*(w[0]-1)+1],f[3*(w[-1]-1)+2]),(g[0][1],g[-1][2])):
        best=0
        for p in (.08,.25):
            h=heard(grid(x[max(0,int((a/100-p)*16000)):int((b/100+p)*16000)])); best=max(best,difflib.SequenceMatcher(None,exp,h).ratio())
        m=min(m,best)
    return m>=.5
def one(t):
    R,s=t; p=f'{ROOT}/data/timings/{R}/{s}.json'; d=json.load(open(p)); V=json.load(open(f'{ROOT}/web/quran/{s}.json',encoding='utf8')); log=[]; Y=None; n=0
    def fix(x,W,f,r):
        nonlocal n
        out=[]
        for g in groups(r):
            if len(g)<3:
                n+=1
                if not good(x,W,f,g):
                    for q in g:
                        i=3*(q[0]-1)
                        if q is g[-1]: f[i+2]=max(f[i+2],q[2])      # read once: it lasts to its real end
                    log.append((s,a,' '.join(W[q[0]-1] for q in g))); continue
            out+=g
        return out
    for a,v in enumerate(V,1):
        k=str(a); r=d.get('r',{}).get(k); W=words(v)
        if r and any(len(g)<3 for g in groups(r)):
            x=load(get(f'https://everyayah.com/data/{R}/{s:03d}{a:03d}.mp3',f'{CACHE}/rep/{R}/{s:03d}{a:03d}.mp3')); r=fix(x,W,d[k],r)
            if r: d['r'][k]=r
            else: del d['r'][k]
        z=d.get('x',{}).get(k)
        if z and any(len(g)<3 for g in groups(z[1])):
            if Y is None: Y=load(get(f'{base(R)}{s:03d}.mp3',f'{CACHE}/rep/{R}/{s:03d}.mp3'))
            z[1]=fix(Y,W,z[0],z[1])
    if 'r' in d and not d['r']: del d['r']
    json.dump(d,open(p,'w',encoding='utf8'),separators=(',',':')); return n,log
if __name__=='__main__':
    with Pool(2) as P: L=P.map(one,[(sys.argv[1],s) for s in range(1,115) if os.path.exists(f"{ROOT}/data/timings/{sys.argv[1]}/{s}.json")],chunksize=1)
    print('checked',sum(n for n,_ in L),'merged',sum(len(l) for _,l in L)); print(sum((l for _,l in L),[]))
