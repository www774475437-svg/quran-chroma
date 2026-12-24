# عيّنتان من وسط كل ملف ثابت المعدل: إن اختلف طول إطاراته عن أوله فُهرس كاملاً
import run,os,json,sys,subprocess,concurrent.futures as cf,urllib.request,math
W='/tmp/idx'
def rng(u,a,b):
    for _ in range(3):
        try:
            r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0','Range':f'bytes={a}-{b}'}),timeout=60); return r.read(),int((r.headers.get('Content-Range') or '/0').split('/')[1])
        except Exception as e: err=e
    return b'',0
def seq(d,skip1=0):
    i=0
    while i<len(d)-3000:
        a=run.fr(d,i)
        if a and (b:=run.fr(d,i+a[0])) and run.fr(d,i+a[0]+b[0]): break
        i+=1
    else: return None
    if skip1: i+=a[0]
    s=n=0; brs=set(); f0=None
    while (f:=run.fr(d,i)):
        s+=f[0]; n+=1; brs.add(f[1]); f0=f0 or f; sr=(d[i+2]>>2)&3; i+=f[0]
    if n<20: return None
    S=[44100,48000,32000][sr]>>(0 if f0[2]==3 else 1 if f0[2]==2 else 2); full=(144 if f0[2]==3 else 72)*f0[1]*1000/S; bare=math.floor(full)
    return (tuple(sorted(brs)), 'eq' if full-bare<.01 else 'bare' if abs(s/n-bare)<abs(s/n-full) else 'full', round(s/n,2))
def job(a):
    x,n=a; k='%s_%03d'%(x['id'],n); o=f'{W}/o/{k}'
    if open(o).read().split('\n')[0]!='cbr' or os.path.exists(f'{W}/m/{k}'): return
    u=x['folder_url'].replace('http:','https:')+'%03d.mp3'%n; h,T=rng(u,0,32767); h=h[:32768]; sk=0
    if h[:3]==b'ID3':
        sk=10+((h[6]&127)<<21|(h[7]&127)<<14|(h[8]&127)<<7|(h[9]&127)); h=h[sk:] if sk<len(h)-9000 else rng(u,sk,sk+32767)[0]
    r=[seq(h,1)]
    if T>200000:
        for q in (.35,.65,.93): c=int(sk+(T-sk)*q); r.append(seq(rng(u,c,c+24575)[0]))
    ok=r[0] and all(z and z[:2]==r[0][:2] and abs(z[2]-r[0][2])<.35 for z in r); res='ok' if ok else 'odd '+str(r)
    if not ok:
        d=run.get(u); t=f'{W}/{k}.mp3'
        if d: open(t,'wb').write(d); open(o,'w').write('odd\n'+subprocess.run([W+'/scan',t],capture_output=True,text=True).stdout); os.replace(t,W+'/last.mp3')
    open(f'{W}/m/{k}','w').write(res)
os.makedirs(W+'/m',exist_ok=True); r=json.load(open('/tmp/mq_reads.json')); r=r if isinstance(r,list) else r['reads']
with cf.ThreadPoolExecutor(32) as ex: list(ex.map(job,[(x,n) for x in r if x['id']!=90001 for n in range(1,115)]))
print('DONE')
