import sys,subprocess,os,numpy as np
sys.path.insert(0,'/tmp'); from wt import unpack
SRV={'mq81':'fares-abbad/r1','mq102':'maher-muaiqly/r1','mq20':'khalid-jalil/r1','mq86':'nasser-qatami/r1','mq76':'ali-jaber/r1','mq137':'ahmad-humaid/r1','mq243':'abdullah-mousa/r1','Yasser_Ad-Dussary_128kbps':'yasser-dosari/r1'}
def env(f,s,sec=40):
    fn='%s_%03d.mp3'%(f,s)
    if not os.path.exists(fn):
        subprocess.run(['curl','-sL','-m','40','-r','0-899999','-o',fn,'https://cdn.mp3quran.net/audio/%s/%03d.mp3'%(SRV[f],s)])
    raw=subprocess.run(['ffmpeg','-v','error','-t',str(sec),'-i',fn,'-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout
    x=np.frombuffer(raw,dtype=np.int16).astype(np.float32)/32768
    h=160; n=len(x)//h; e=np.sqrt((x[:n*h].reshape(n,h)**2).mean(1)+1e-12)  # 10ms frames
    return e
def segs(e,thr=None,mingap=25):
    thr=thr or max(0.012, np.percentile(e,95)*0.12)
    on=e>thr; out=[];i=0;n=len(on)
    while i<n:
        if on[i]:
            j=i;last=i
            while j<n and (on[j] or j-last<mingap):
                if on[j]: last=j
                j+=1
            out.append((i/100,(last+1)/100)); i=j
        else: i+=1
    return [s for s in out if s[1]-s[0]>0.15],thr
if __name__=='__main__':
    files=sys.argv[1].split(','); surs=[int(a) for a in sys.argv[2].split(',')]
    for f in files:
        d=unpack(open('/home/claude/quran-chroma/web/timings/%s.bin'%f,'rb').read())
        for s in surs:
            D=d[s-1]
            if 1 in D['x']: w=D['x'][1][0]; st=w[1]/100; en=w[-1]/100
            else: c=D['c'].get(1,0)/100; w=D[1]; st=c+w[1]/100; en=c+w[-1]/100
            e=env(f,s); sg,thr=segs(e)
            a=int(st*100); pre=e[max(0,a-30):a].mean() if a>0 else 0; post=e[a:a+30].mean()
            print(f,s,'start %.2f end %.2f'%(st,en),'pre %.3f post %.3f thr %.3f'%(pre,post,thr),'CUT' if pre>thr*1.5 else '', ' segs',' '.join('%.2f-%.2f'%x for x in sg[:6]))
