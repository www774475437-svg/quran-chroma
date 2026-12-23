# which verse is heard at each step of a surah file: python3 vmap.py file.mp3 surah [step]
import sys,difflib; sys.path.insert(0,'/home/claude/quran-chroma/tool')
from word_timing import *
Y=load(sys.argv[1]); s=int(sys.argv[2]); st=int(sys.argv[3]) if len(sys.argv)>3 else 30
V=json.load(open(f'{ROOT}/web/quran/{s}.json',encoding='utf8')); N=[''.join(norm(w) for w in words(v)) for v in V]
out=[]
for t in range(0,int(len(Y)/16000)-12,st):
    h=heard(grid(Y[t*16000:(t+12)*16000])); best=(0,0)
    if len(h)>=8:
        for i,n in enumerate(N):
            m=difflib.SequenceMatcher(None,h,n,autojunk=False).find_longest_match(0,len(h),0,len(n)).size
            if m>best[0]: best=(m,i+1)
    out.append((t,best[1] if best[0]>=8 else 0))
print('dur',round(len(Y)/16000)); print(' '.join(f'{t}:{v}' for t,v in out))
