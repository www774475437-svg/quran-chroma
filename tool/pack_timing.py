#!/usr/bin/env python3
"""يضغط توقيت القارئ كله (data/timings/<القارئ>/*.json) في ملف صغير واحد يقرؤه التطبيق: web/timings/<القارئ>.bin

  python3 tool/pack_timing.py Yasser_Ad-Dussary_128kbps

الملف سلسلة أعداد بطول متغيّر بعد "QT1"؛ وفكّه في web/index.html (unpackWT).
"""
import json, os, sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def pack(R):
    b=bytearray(b'QT1'); miss=[]
    def u(n):
        assert n>=0,n
        while n>127: b.append(n&127|128); n>>=7
        b.append(n)
    z=lambda n: u(n<<1 if n>=0 else (-n<<1)-1)
    def ws(fl):
        u(len(fl)//3); p=0
        for k in range(0,len(fl),3): assert fl[k]==k//3+1; z(fl[k+1]-p); u(fl[k+2]-fl[k+1]); p=fl[k+2]
    def rs(r):
        u(len(r)); 
        for k,s,e in r: u(k); u(s); u(e-s)
    for s in range(1,115):
        f=f'{ROOT}/data/timings/{R}/{s}.json'
        if not os.path.exists(f): miss.append(s); u(0); continue
        d=json.load(open(f)); n=max(int(k) for k in list(d)+list(d.get('x',{})) if k.isdigit()); u(n); pc=0
        for a in map(str,range(1,n+1)):
            r=d.get('r',{}).get(a); c=d.get('c',{}).get(a); x=d.get('x',{}).get(a)
            u((1 if r else 0)|(2 if c is not None else 0)|(4 if x else 0)); ws(d.get(a,[]))
            if r: rs(r)
            if c is not None: z(c-pc); pc=c
            if x: ws(x[0]); rs(x[1])
    out=f'{ROOT}/web/timings/{R}.bin'; open(out,'wb').write(b); print(R,len(b),'bytes, missing surahs',miss)
if __name__=='__main__':
    for r in sys.argv[1:]: pack(r)
