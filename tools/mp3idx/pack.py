"""يجمع نتائج الفحص (run.py) في web/timings/idx/<رقم التلاوة>.bin: موضع كل ثانية في كل سورة معدلها متغيّر.
الشكل: QMI1، ثم 114 عدداً (u32)، ثم لكل سورة: أول موضع (u32) وفروق المواضع (u16)."""
import os,struct,sys,collections
src,out=sys.argv[1:3]; V=collections.defaultdict(dict)
for f in os.listdir(src):
    t=open(os.path.join(src,f)).read().split('\n')
    if len(t)>2 and t[1].strip(): i,n=f.rsplit('_',1); V[int(i)][int(n)]=list(map(int,t[1].split()))
for i,S in V.items():
    b=b'QMI1'+struct.pack('<114I',*[len(S.get(n,[])) for n in range(1,115)])
    for n in sorted(S):
        o=S[n]; d=[y-x for x,y in zip(o,o[1:])]; assert not d or max(d)<65536,(i,n,max(d)); b+=struct.pack('<I',o[0])+struct.pack('<%dH'%len(d),*d)
    open(f'{out}/{i}.bin','wb').write(b)
print(sorted(V))
