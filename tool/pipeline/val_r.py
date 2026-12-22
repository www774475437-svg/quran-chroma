import json,sys,re
R=sys.argv[1]; B='/home/claude/quran-chroma'; n=w=0; bad=[]; ov=[]; miss=[]
def words(v):
    W=v.split(); return W[:-1] if re.fullmatch('[٠-٩۝]+',W[-1]) else W
import os
for s in range(1,115):
    V=json.load(open(f'{B}/web/quran/{s}.json')); f=f'{B}/data/timings/{R}/{s}.json'
    if not os.path.exists(f): miss.append(s); continue
    d=json.load(open(f))['x']; pe=None
    for a,v in enumerate(V,1):
        if str(a) not in d: bad.append((s,a,'absent')); pe=None; continue
        fl,r=d[str(a)]
        if not fl: bad.append((s,a,'absent')); pe=None; continue
        W=words(v); n+=1; w+=len(W); st=fl[1::3]; en=fl[2::3]
        if len(fl)!=3*len(W) or any(y<x for x,y in zip(st,st[1:])) or any(y<x for x,y in zip(st,en)): bad.append((s,a,'shape'))
        e=max(en+[q[2] for q in r])
        if pe is not None and st[0]<pe-60: ov.append((s,a,round((pe-st[0])/100,2)))
        pe=e
        for i,(x,y) in enumerate(zip(st,en)):
            if W[i]!='۞' and (y-x<6 or (y-x>1000 and not (a<=2 and len(W)<3))): bad.append((s,a,'len',W[i],(y-x)/100))
print(R,'surahs missing',miss,'verses',n,'tokens',w,'bad',len(bad),bad[:200],'overlap',len(ov),ov[:12])
