import sys,json,subprocess,numpy as np
sys.path.insert(0, __import__('os').path.dirname(__file__))
from _onset_segs import segs
T='/home/claude/quran-chroma/web/timings/'
MUQ={2,3,7,10,11,12,13,14,15,19,20,26,27,28,29,30,31,32,36,38,40,41,42,43,44,45,46,50,68}
def dec(u):
    assert u[:3]==b'QT1'; p=[3]
    def n():
        v=0;m=1
        while True:
            b=u[p[0]];p[0]+=1; v+=(b&127)*m; m*=128
            if b<=127: return v
    def z():
        v=n(); return -(v+1)//2 if v%2 else v//2
    def ws():
        c=n();o=[];e=0
        for k in range(c):
            s=e+z(); e=s+n(); o.append([s,e])
        return o
    def rs():
        c=n();o=[]
        for k in range(c):
            w=n();s=n();o.append([w,s,s+n()])
        return o
    out=[]
    for s in range(114):
        cnt=n(); A=[]; pc=0
        for a in range(cnt):
            f=n(); it={'f':f,'w':ws()}
            if f&1: it['r']=rs()
            if f&2: it['dc']=z()
            if f&4: it['xw']=ws(); it['xr']=rs()
            A.append(it)
        out.append(A)
    assert p[0]==len(u), (p[0],len(u))
    return out
def enc(out):
    b=bytearray(b'QT1')
    def n(v):
        assert v>=0, v
        while True:
            x=v&127; v>>=7
            if v: b.append(x|128)
            else: b.append(x); return
    def z(v): n(-2*v-1 if v<0 else 2*v)
    def ws(W):
        n(len(W)); e=0
        for s,en in W: z(s-e); n(en-s); e=en
    def rs(R):
        n(len(R))
        for w,s,en in R: n(w); n(s); n(en-s)
    for A in out:
        n(len(A))
        for it in A:
            n(it['f']); ws(it['w'])
            if it['f']&1: rs(it['r'])
            if it['f']&2: z(it['dc'])
            if it['f']&4: ws(it['xw']); rs(it['xr'])
    return bytes(b)
def env(f,s):
    raw=subprocess.run(['ffmpeg','-v','error','-t','32','-i','/tmp/au/%s_%03d.mp3'%(f,s),'-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout
    x=np.frombuffer(raw,dtype=np.int16).astype(np.float32)/32768
    h=160; n=len(x)//h; return np.sqrt((x[:n*h].reshape(n,h)**2).mean(1)+1e-12)
REF={'mq81':(4.93,5.45),'mq137':(5.59,5.79),'mq20':(5.27,5.64),'mq76':(5.76,5.76),'mq243':(4.78,4.78),'mq86':(3.46,3.85),'mq102':(4.88,5.69)}
def newstart(e,st,s,f,en):
    """بداية الآية الأولى: أول الكلام بعد السكتة التي تسبقه. تصحيح صغير (حتى 1.3 ث) دائماً؛ وتصحيح كبير للحروف المقطعة فقط
    حين يوافق موضع بداية الآية المعتاد عند القارئ ويكون طول الحرف بعده معقولاً (حتى لا تدخل البسملة)."""
    for gap in (25,15,9):
        sg,thr=segs(e,None,gap)
        for i,x in enumerate(sg):
            if x[0]-0.02<=st<x[1]:
                on=x[0]; d=st-on
                if d<=0.10: return None
                prev=[y for y in sg[:i] if y[1]-y[0]>=1.5]
                if on<2.0 or not prev: break
                ns=max(on-0.04, sg[i-1][1]+0.02)
                if d<=1.3: return ns
                if gap==25 and s in MUQ and min(abs(on-r) for r in REF[f])<=0.6 and 1.5<=en-on<=9.0: return ns
                break
        if s in MUQ and st-sg[0][0]>1.3 and gap==25 and any(x[0]-0.02<=st<x[1] and st-x[0]>1.3 for x in sg): break
    return None
if __name__=='__main__':
    apply='--apply' in sys.argv; log=[]
    for f in ['mq102','mq81','mq137','mq20','mq76','mq243','mq86']:
        u=open(T+f+'.bin','rb').read(); D=dec(u); assert enc(D)==u, 'roundtrip '+f
        ch=0
        for s in range(1,115):
            it=D[s-1][0]
            if not it['f']&4 or not it['xw']: continue
            st=it['xw'][0][0]/100; e=env(f,s)
            if st>len(e)/100-1: continue
            ns=newstart(e,st,s,f,it['xw'][0][1]/100)
            if ns is None: continue
            v=int(round(ns*100))
            if v>=it['xw'][0][0]: continue
            log.append((f,s,st,ns)); it['xw'][0][0]=v; ch+=1
        print(f,'changed',ch,' '.join('%d:%.2f→%.2f'%(s,a,b) for (g,s,a,b) in log if g==f))
        if apply and ch:
            nb=enc(D); assert dec(nb)==D; open(T+f+'.bin','wb').write(nb)
    json.dump(log,open('/tmp/au/fixlog.json','w'))
