# when the source's verse times do not fit the recording (past its end, or far off), find every verse in the
# recording itself: the whole surah is aligned word by word, and each verse gets the span of its own words
import sys,json,os,shutil; sys.path.insert(0,'/home/claude/quran-chroma/tool'); from word_timing import *
R,s=sys.argv[1],int(sys.argv[2]); d=f'{CACHE}/{R}/{s:03d}'; Y=load(f'{d}/all.mp3'); D=len(Y)/16000
T=json.load(open(f'{d}/t.json')); V=json.load(open(f'{ROOT}/web/quran/{s}.json',encoding='utf8'))
W=[];own=[]
for a,v in enumerate(V,1):
    for w in words(v): W.append(w); own.append(a)
o,_=align2(Y,W); span={}
for q in o:
    a=own[q[0]]; b,e=span.get(a,(9e9,0)); span[a]=(min(b,q[1]),max(e,q[2]))
got=sorted(span); print('surah',s,'length',round(D,1),'verses found',len(got),'of',len(V))
if len(got)<len(V): print('missing',[a for a in range(1,len(V)+1) if a not in span])
if not os.path.exists(f'{d}/t.orig.json'): shutil.copy(f'{d}/t.json',f'{d}/t.orig.json')
for t in T:
    a=t['ayah']
    if a in span: 
        old=(t['start_time'],t['end_time']); t['start_time'],t['end_time']=int(span[a][0]*1000)-150,int(span[a][1]*1000)+150
        if abs(old[0]-t['start_time'])>1500: print(a,'source',old,'heard',(t['start_time'],t['end_time']))
json.dump(T,open(f'{d}/t.json','w'))
