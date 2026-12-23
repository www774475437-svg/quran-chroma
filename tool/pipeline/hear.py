# what the model hears in a stretch of a reciter's surah file (20 s at each step): python3 hear.py file.mp3 from to [step]
import sys; sys.path.insert(0,'/home/claude/quran-chroma/tool')
from word_timing import *
Y=load(sys.argv[1]); a,b=int(sys.argv[2]),int(sys.argv[3]); st=int(sys.argv[4]) if len(sys.argv)>4 else 20
print('dur',round(len(Y)/16000))
for t in range(a,b,st): print(t, heard(grid(Y[t*16000:(t+min(st,20))*16000])))
