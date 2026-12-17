#!/usr/bin/env python3
"""يعيد سماع ما عُلّم للمراجعة في تقارير قارئ قيس آية بآية، ويكتب ما بقي مشكوكاً فيه: python3 tool/recheck.py <القارئ>"""
import glob, sys
from word_timing import *
R=sys.argv[1]; left=[]; n=0
for s in range(1,115):
    t=open(f'{ROOT}/docs/timing/{R}/{s}.md',encoding='utf8').read(); l=next(x for x in t.split('\n') if x.startswith('- للمراجعة'))
    A=[int(a) for a in re.findall(r'(?:: |؛ )(\d+) \(',l)]
    if not A: continue
    V=json.load(open(f'{ROOT}/web/quran/{s}.json',encoding='utf8'))
    for a in A:
        n+=1; x=load(get(f'https://everyayah.com/data/{R}/{s:03d}{a:03d}.mp3',f'{CACHE}/re/{R}/{s:03d}{a:03d}.mp3')); W=words(V[a-1]); o,_=align2(x,W); w=check(x,W,o)
        if w: left.append((s,a,w))
json.dump(left,open(f'{ROOT}/data/timings/{R}/review.json','w',encoding='utf8'),ensure_ascii=False); print(R,'rechecked',n,'left',len(left))
