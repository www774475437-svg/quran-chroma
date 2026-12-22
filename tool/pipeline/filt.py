import json,sys; sys.path.insert(0,'/home/claude/quran-chroma/tool')
from word_timing import *
R=sys.argv[1]; L=[]; n=0
for l in open(f'/home/claude/work/{R}.log'):
    if not l.startswith('{'): continue
    d=json.loads(l)
    if 'review' not in d: continue
    V=json.load(open(f"{ROOT}/web/quran/{d['s']}.json"))
    for a,w in d['review']:
        n+=1; tx=''.join(norm(k) for k in words(V[a-1])); keep=[]
        for k in w:
            if k.startswith('كلام زائد'):
                h=k.split(': ')[1]
                if max((like(h,tx[i:i+len(h)]) for i in range(max(1,len(tx)-len(h)+1))),default=0)<.65: continue
            keep.append(k)
        if keep: L.append([d['s'],a,keep])
L.sort(key=lambda x:(x[0],x[1])); json.dump(L,open(f'{ROOT}/data/timings/{R}/review.json','w'),ensure_ascii=False); print(R,n,'->',len(L)); print(L[:12])
