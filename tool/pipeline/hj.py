# الشيخ يحيى الحجوري (مداد، المصحف المرتل): لا توقيت للآيات في المصدر، فيُعرف مكان كل آية من صوته:
# تُسمع الآيات دفعةً دفعة (نحو 60 كلمة)، وتُقبل الآيات التي انتهت داخل المقطع، ويبدأ المقطع التالي من بداية آخر آية لم تُقبل.
# ثم تُقاس كلمات كل آية بالطريقة نفسها كبقية القرّاء (main_read)، تحت الرمز mq90001.
#   python3 hj.py            كل السور      python3 hj.py 67 75   سور بعينها
import sys,json,os,re,time,urllib.request
sys.path.insert(0,'/home/claude/quran-chroma/tool'); from word_timing import *
RID=90001; R=f'mq{RID}'; COL='https://midad.com/collection/35652'
W0='/home/claude/work/hajuri'; os.makedirs(W0,exist_ok=True)
def page(u):
    for k in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=60).read().decode('utf8','replace')
        except Exception:
            if k==3: raise
            time.sleep(3*(k+1))
def mp3_of(s):
    """رابط ملف السورة (مؤقت سبعة أيام، فيُؤخذ جديداً من صفحتها)"""
    mp=f'{W0}/pages.json'; m=json.load(open(mp)) if os.path.exists(mp) else {}
    if not m:
        for i in sorted(set(re.findall(r'/recitation/(\d+)',page(COL))),key=int):
            h=page(f'https://midad.com/recitation/{i}'); u=re.search(r'https://[^"\s]*?/(\d{3})\.mp3\?[^"\s]*',h)
            if u: m[str(int(u.group(1)))]=i
            time.sleep(.5)
        json.dump(m,open(mp,'w'))
    h=page(f'https://midad.com/recitation/{m[str(s)]}'); u=re.search(r'https://[^"\s]*?/%03d\.mp3\?[^"\s]*'%s,h)
    return u.group(0).replace('&amp;','&')
def reads_entry():
    f=CACHE+'/reads.json'; L=json.load(open(get('https://mp3quran.net/api/v3/ayat_timing/reads',f)))
    if not any(r['id']==RID for r in L):
        L.append({'id':RID,'name':'يحيى الحجوري','rewaya':'حفص عن عاصم','folder_url':'https://midad.com/collection/35652/','soar_count':114}); json.dump(L,open(f,'w'),ensure_ascii=False)
def verses_of(s):
    os.makedirs(f'{W0}/t',exist_ok=True); tj=f'{W0}/t/{s:03d}.json'; mp=f'{W0}/{s:03d}.mp3'
    if os.path.exists(tj): return
    old=f'{CACHE}/{R}/{s:03d}/all.mp3'
    if not os.path.exists(mp) and os.path.exists(old): os.link(old,mp)
    if not os.path.exists(mp): get(mp3_of(s),mp)
    Y=load(mp); D=len(Y)/16000; V=json.load(open(f'{ROOT}/web/quran/{s}.json',encoding='utf8'))
    WV=[words(v) for v in V]; T={}; cur=0.0; a=0; miss=[]
    # verses the recording itself lacks (<R>.absent_ok, lines «surah:from-to»): not looked for, so the search is not lost after them
    skip=set(); ok=f'/home/claude/work/{R}.absent_ok'
    for ln in (open(ok) if os.path.exists(ok) else []):
        if ln.strip() and int(ln.split(':')[0])==s: lo,hi=ln.split(':')[1].split('-'); skip|=set(range(int(lo)-1,int(hi)))
    seq=[k for k in range(len(V)) if k not in skip]
    # a file that holds other readings before the surah's own full one (<R>.find_from, lines «surah:seconds»): the search begins there
    ff=f'/home/claude/work/{R}.find_from'; t0=0.0
    for ln in (open(ff) if os.path.exists(ff) else []):
        if ln.strip() and int(ln.split(':')[0])==s: t0=float(ln.split(':')[1])
    cur=t0
    pace=(D-t0)/max(1,sum(len(WV[k]) for k in seq)); CH=10**6 if D-t0<=600 else 60   # سورة قصيرة: تُسمع كلها مرة واحدة
    G=wgrid(Y)      # the model listens to the whole surah once; every search below reuses what it heard
    def run(g,st,en):
        i0=int(st*100); i1=min(int(en*100),len(G)-SH); x=Y[i0*160:i1*160]; W=[]; own=[]
        for k in g:
            for w in WV[k]: W.append(w); own.append(k)
        try: o,_=align1(x,W,G[i0:i1+SH])
        except Exception: o=[]
        got={}; cf={}
        for q in o:
            k=own[q[0]]; u,v=got.get(k,(9e9,0)); got[k]=(min(u,q[1]),max(v,q[2])); cf.setdefault(k,[]).append(q[3])
        return got,{k:sum(v)/len(v) for k,v in cf.items()}
    moved=set()
    while a<len(seq):
        g=[]; n=0
        while a+len(g)<len(seq) and (n<CH or len(g)<2): n+=len(WV[seq[a+len(g)]]); g.append(seq[a+len(g)])
        last=g[-1]==seq[-1]; span=n*pace*1.25+6
        for grow in (1,1.4,2):
            b=min(D,cur+span*grow); got,cf=run(g,cur,b)
            keep=[k for k in g if k in got]
            if b>=D-.5 or (keep and keep[-1]==g[-1] and got[g[-1]][1]<(b-cur)-2 and cf.get(g[-1],0)>=.5): break
        if cf.get(g[0],0)<.5 and a not in moved and a>0:   # the first verse is at the start; a short one like «طه» would be found anywhere
            # lost: the first verse of this batch is not where we looked; find it alone nearby, then try again from there
            moved.add(a); L=max(15,len(WV[g[0]])*pace*2+8); best=(0,None); t=max(t0,cur-240)
            while t<min(D,cur+600):
                gg,cc=run([g[0]],t,min(D,t+L))
                if g[0] in gg and cc[g[0]]>best[0]: best=(cc[g[0]],t+gg[g[0]][0])
                t+=L/3
            print(json.dumps({'s':s,'lost_at':g[0]+1,'cur':round(cur),'found':round(best[1]) if best[1] is not None else None,'conf':round(best[0],2)}),flush=True)
            if best[0]>=.5: cur=max(0,best[1]-.4); continue
        # the batch's last verse is kept only in the surah's last batch: a cut that ran to the end of the recording holds later verses too, and would stretch it over them
        acc=g if last else g[:-1]
        if not acc: acc=g[:1]
        for k in acc:
            if k in got and cf.get(k,0)>=.4: T[k+1]=(cur+got[k][0],cur+got[k][1])
            else: miss.append(k+1)
        nxt=g[len(acc)] if len(acc)<len(g) else None
        if nxt is not None and nxt in got and cf.get(nxt,0)>=.4: cur=max(cur,cur+got[nxt][0]-.4)
        elif acc and acc[-1] in got: cur=cur+got[acc[-1]][1]-.2
        a+=len(acc)
        if CH<10**6: print(json.dumps({'s':s,'to':acc[-1]+1,'at':round(cur),'cf':[round(cf.get(k,0),2) for k in acc]}),flush=True)
    # آية لم تُسمع: بين جارتيها
    for k in sorted(miss):
        p=T.get(k-1,(0,0))[1]; nx=min([T[j][0] for j in T if j>k] or [D]); T[k]=(p,nx)
    out=[{'ayah':k,'start_time':int(max(0,T[k][0]-.15)*1000),'end_time':int((T[k][1]+.15)*1000)} for k in sorted(T)]
    for p,q in zip(out,out[1:]):     # a verse ends where the next begins: a later repeat of its words is not its end
        if q['start_time']>p['start_time']: p['end_time']=min(p['end_time'],q['start_time']+300)
    json.dump(out,open(tj,'w')); print(json.dumps({'s':s,'found':len(seq)-len(miss),'of':len(V),'miss':miss[:10],'audio':round(D)}),flush=True)
def stage():
    """الملفات الدائمة تُربط حيث تبحث عنها أدوات القياس (وهي تحذف نسختها بعد العمل)"""
    for f in sorted(os.listdir(f'{W0}/t')):
        s=int(f[:3]); mp=f'{W0}/{s:03d}.mp3'
        for a,b in ((f'{W0}/t/{f}',f'{CACHE}/{R}/{s:03d}/t.json'),(mp,f'{CACHE}/{R}/{s:03d}/all.mp3'),(f'{W0}/t/{f}',f'{CACHE}/{R}/fix/{s}.json'),(mp,f'{CACHE}/{R}/fix/{s}.mp3'),(mp,f'{CACHE}/rep/{R}/{s:03d}.mp3')):
            os.makedirs(os.path.dirname(b),exist_ok=True)
            if os.path.exists(b) and not os.path.samefile(a,b): os.remove(b)   # a stale copy from an earlier, failed download
            if not os.path.exists(b): os.link(a,b)
if __name__=='__main__' and sys.argv[1:]==['stage']: reads_entry(); stage(); sys.exit()
if __name__=='__main__':
    reads_entry(); SS=[int(x) for x in sys.argv[1:]] or list(range(1,115))
    for s in SS:
        try: verses_of(s)
        except Exception as e: print(json.dumps({'s':s,'fail':str(e)[:120]}),flush=True)
