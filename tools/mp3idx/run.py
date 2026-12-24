import json,subprocess,urllib.request,os,struct,collections,concurrent.futures as cf,threading,sys
W='/tmp/idx'; BR1=[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320]; BR2=[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160]
def get(u,rng=None,n=3):
    for i in range(n):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0',**({'Range':'bytes=%d-%d'%rng} if rng else {})}),timeout=120).read()
        except urllib.error.HTTPError as e:
            if e.code in(404,410,302): return None
        except Exception: pass
    return None
def fr(d,p):
    if p+4>len(d) or d[p]!=255 or d[p+1]&0xe0!=0xe0: return None
    v=(d[p+1]>>3)&3;l=(d[p+1]>>1)&3;b=d[p+2]>>4;s=(d[p+2]>>2)&3
    if v==1 or l!=1 or b in(0,15) or s==3: return None
    sr=[44100,48000,32000][s]>>(0 if v==3 else 1 if v==2 else 2);br=(BR1 if v==3 else BR2)[b]
    return (144 if v==3 else 72)*br*1000//sr+((d[p+2]>>1)&1),br,v,(d[p+3]>>6)==3
def head(u):
    d=get(u,(0,32767))
    if not d: return 'missing'
    d=d[:32768]; sk=0
    if d[:3]==b'ID3':
        sk=10+((d[6]&127)<<21|(d[7]&127)<<14|(d[8]&127)<<7|(d[9]&127))
        if sk>len(d)-9000: d=get(u,(sk,sk+24575)); 
        else: d=d[sk:]
        if not d: return 'missing'
    i=0
    while i<len(d)-2000:
        a=fr(d,i)
        if a and fr(d,i+a[0]): break
        i+=1
    else: return 'noframe'
    L,br,v,m=fr(d,i); x=i+4+((17 if m else 32) if v==3 else (9 if m else 17)); tag=d[x:x+4]
    if tag==b'Xing': return 'vbr'
    p=i+(L if tag==b'Info' else 0); s=set()
    while (f:=fr(d,p)): s.add(f[1]); p+=f[0]
    return 'vbr' if len(s)>1 else 'cbr'
lock=threading.Lock()
def job(a):
    x,n=a; u=x['folder_url'].replace('http:','https:')+'%03d.mp3'%n; k='%s_%03d'%(x['id'],n); o=f'{W}/o/{k}'
    if os.path.exists(o): return
    h=head(u); r=h
    if h in('vbr','noframe'):
        d=get(u)
        if d:
            t=f'{W}/{k}.mp3'; open(t,'wb').write(d); r=h+'\n'+subprocess.run([W+'/scan',t],capture_output=True,text=True).stdout; os.replace(t,W+'/last.mp3')
    open(o,'w').write(r)
if __name__=='__main__':
    os.makedirs(W+'/o',exist_ok=True)
    r=json.load(open('/tmp/mq_reads.json')); r=r if isinstance(r,list) else r['reads']
    r=[{'id':90001,'folder_url':'https://quran-align.www774475437.workers.dev/a/hajuri/'}]+[x for x in r if x['id']!=90001]
    with cf.ThreadPoolExecutor(24) as ex: list(ex.map(job,[(x,n) for x in r for n in range(1,115)]))
    print('DONE')
