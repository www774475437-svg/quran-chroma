# adds every word that got (almost) no time to the reciter's review list, unless its verse is there already
import json,sys; Q='/home/claude/quran-chroma'; R=sys.argv[1]; p=f'{Q}/data/timings/{R}/review.json'; L=json.load(open(p)); H={(z[0],z[1]) for z in L}; n=0
sys.path.insert(0,f'{Q}/tool'); from word_timing import words
for s in range(1,115):
    try: x=json.load(open(f'{Q}/data/timings/{R}/{s}.json'))['x']
    except FileNotFoundError: continue
    V=json.load(open(f'{Q}/web/quran/{s}.json'))
    for a,(f,_) in x.items():
        W=words(V[int(a)-1])
        for i in range(0,len(f),3):
            w=W[f[i]-1]; w=w if isinstance(w,str) else w[0]
            if f[i+2]-f[i+1]<5 and '۞' not in str(w) and (s,int(a)) not in H: L.append([s,int(a),[f'كلمة قصيرة جداً: {w}']]); H.add((s,int(a))); n+=1
L.sort(key=lambda z:(z[0],z[1])); json.dump(L,open(p,'w'),ensure_ascii=False); print('short words added',n,[z for z in L if 'قصيرة' in z[2][0]][:6])
