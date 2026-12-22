# surahs of a reciter whose source verse times are missing or wrong (to be re-found from the voice)
import json,os,sys
R=sys.argv[1]; D=f'/home/claude/quran-chroma/data/timings/{R}'
V={s:len(json.load(open(f'/home/claude/quran-chroma/web/quran/{s}.json'))) for s in range(1,115)}
E=lambda v: max(v[0][2::3]+[q[2] for q in v[1]])
bad=[]
for s in range(1,115):
    p=f'{D}/{s}.json'
    if not os.path.exists(p): bad.append(s); continue
    X=json.load(open(p))['x']
    if len(X)<V[s]*0.9: bad.append(s); continue
    z=t=0
    for v in X.values():
        for a,b in zip(v[0][1::3],v[0][2::3]): t+=1; z+=(b-a)<6
    ov=sum(1 for a in range(2,V[s]+1) if str(a) in X and str(a-1) in X and X[str(a)][0][1]<E(X[str(a-1)])-60)
    if (t and z/t>0.03) or ov>max(8,V[s]*0.1): bad.append(s)
print(' '.join(map(str,bad)))
