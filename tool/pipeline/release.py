#!/usr/bin/env python3
"""release one measured reciter: checks, app test, files, push, confirm live. release.py mq20 'خالد الجليل'"""
import json,os,re,subprocess,sys,time,glob
R,NAME=sys.argv[1:3]; rid=R[2:]; Q='/home/claude/quran-chroma'; W='/home/claude/work'
def sh(c,ok=True,t=900):
    r=subprocess.run(c,shell=True,capture_output=True,text=True,errors='replace',timeout=t,cwd=Q); o=(r.stdout+r.stderr).strip(); print('$',c[:90],'\n ',o[-700:],flush=True)
    if ok and r.returncode: stop('command failed')
    return o
def stop(m): sh('git checkout -q -- web docs/CHANGES-2026-12-16-v4.md',False); print('STOPPED:',m,flush=True); open(f'{W}/{R}.failed','w').write(m); sys.exit(1)
DOUBT=[]
# a reciter whose echo runs on past each verse: a longer tail is trimmed without being listed
OVD=int(open(f'{W}/{R}.ovdoubt').read()) if os.path.exists(f'{W}/{R}.ovdoubt') else 60
for p in glob.glob(f'{Q}/data/timings/{R}/[0-9]*.json'):
    d=json.load(open(p))
    for v in d['x'].values():
        f=v[0]
        for i in range(0,len(f)-3,3): f[i+2]=max(f[i+1],min(f[i+2],f[i+4]))
    # the reciter went back to a verse after starting the next one: the next verse keeps its own time
    X=d['x']; n=int(os.path.basename(p)[:-5])
    for k in sorted(map(int,X)):
        if str(k-1) not in X: continue
        u,v=X[str(k-1)],X[str(k)]
        if not u[0] or not v[0]: continue
        st=v[0][1]
        ov=max(u[0][2::3]+[q[2] for q in u[1]])-st
        if ov<=30: continue
        # under 0.6 s is the last word's tail running a little into the next verse: trimmed, not a doubt
        if ov>OVD: DOUBT.append([n,k-1,['عاد القارئ إلى الآية بعد بداية التي تليها، أو الحدّ بينهما غير واضح']])
        u[1]=[q for q in u[1] if q[1]<st-10]
        for q in u[1]: q[2]=min(q[2],st)
        f=u[0]
        for i in range(0,len(f),3): f[i+1]=min(f[i+1],st); f[i+2]=min(f[i+2],st)
    json.dump(d,open(p,'w'),separators=(',',':'))
o=sh(f'python3 {W}/val_r.py {R}'); m=re.search(r"surahs missing \[(.*?)\] verses (\d+) tokens \d+ bad (\d+) (.*) overlap (\d+)",o)
OKA=set()
if os.path.exists(f'{W}/{R}.absent_ok'):
    for ln in open(f'{W}/{R}.absent_ok'):
        a,b=ln.split(':'); lo,hi=b.split('-'); OKA|={(int(a),v) for v in range(int(lo),int(hi)+1)}
allowed=sum(1 for t in re.findall(r"\((\d+), (\d+), 'absent'\)",o) if (int(t[0]),int(t[1])) in OKA) if OKA else 0
allowed=max(allowed,len(OKA))
absent=m.group(4).count("'absent'")-allowed; shape=m.group(4).count("'shape'"); miss=[x for x in m.group(1).split(',') if x.strip()]; verses=int(m.group(2))
if len(DOUBT)>40: stop(f'boundaries {len(DOUBT)}')
for t in sorted({(int(a),int(b)) for a,b,k in re.findall(r"\((\d+), (\d+), '(len|shape)'",o)}):
    DOUBT.append([t[0],t[1],['كلمة طولها غير معتاد (قصيرة جداً أو طويلة جداً)، فراجع توقيتها']])
if shape or absent>12 or int(m.group(5))>(int(open(f'{W}/{R}.ovlimit').read()) if os.path.exists(f'{W}/{R}.ovlimit') else 6) or int(m.group(3))-allowed>(int(open(f'{W}/{R}.badlimit').read()) if os.path.exists(f'{W}/{R}.badlimit') else 40): stop('validation')
srcmiss=open(f'{W}/{R}.log').read().count('"absent"')
if len(miss)>0 and srcmiss<len(miss): stop(f'surahs missing {miss}')
sh(f'python3 {W}/filt.py {R} | cut -c1-200'); L=json.load(open(f'{Q}/data/timings/{R}/review.json'))+DOUBT+[[a,v,['لم تُوقَّت: تسجيل المصدر (MP3Quran) ناقص أو توقيت آياته فيه خاطئ هنا']] for a,v in sorted(OKA)]; L.sort(key=lambda z:(z[0],z[1])); json.dump(L,open(f'{Q}/data/timings/{R}/review.json','w'),ensure_ascii=False); sh(f'python3 {W}/short.py {R}'); rv=len(json.load(open(f'{Q}/data/timings/{R}/review.json')))
if rv>(int(open(f'{W}/{R}.rvlimit').read()) if os.path.exists(f'{W}/{R}.rvlimit') else 400): stop(f'too many doubts {rv}')
sh(f'python3 tool/pack_timing.py {R}')
N='www774475437-svg'; E=f'{N}@users.noreply.github.com'
for k in ('AUTHOR','COMMITTER'): os.environ[f'GIT_{k}_NAME']=N; os.environ[f'GIT_{k}_EMAIL']=E
# 1) the data alone: new files in his own folder, nothing anyone else edits
sh(f"git add docs/timing/{R} data/timings/{R} web/timings/{R}.bin; git diff --cached --quiet || git commit -q -m 'بيانات توقيت {NAME}، {verses} آية [skip ci]'")
def push():
    o=sh('git -c push.negotiate=true push origin HEAD:main',False); return 'rejected' not in o and 'error' not in o and 'fatal' not in o
for k in range(5):
    o=sh('git fetch -q origin main && git rebase -q origin/main',False)
    if 'CONFLICT' in o: sh('git rebase --abort',False); stop('data rebase conflict')
    if push(): break
    time.sleep(10)
else: stop('data push')
# 2) switching him on: always written on top of the newest main, whoever pushed it
def enable():
    global nv
    p=f'{Q}/web/index.html'; s=open(p,encoding='utf8').read()
    if f'{{read:{rid},' not in s:
        rec=json.load(open(f'{W}/recmap.json')).get(rid); i=s.index('const WT_MEAS = ['); j=s.index('\n];',i)
        s=s[:j]+f',\n  {{read:{rid}, file:"{R}"'+(f', rec:"{rec}"' if rec else '')+'}'+s[j:]
    s=re.sub(r'qc2\.js\?v=(\d+)',lambda m:f'qc2.js?v={int(m.group(1))+1}',s); open(p,'w',encoding='utf8').write(s)
    # the list «تبيان القرآن» reads to follow every timed reciter word by word (reading number → file)
    i=s.index('const WT_MEAS = ['); j=s.index('\n];',i)
    lst={m[1]:m[2] for m in re.finditer(r'\{read:(\d+), *file:"(mq\d+)"',s[i:j])}
    json.dump(lst,open(f'{Q}/web/timings/list.json','w'),ensure_ascii=False,separators=(',',':'))
    p=f'{Q}/web/sw.js'; s=open(p,encoding='utf8').read(); s=re.sub(r'qc-v(\d+)',lambda m:f'qc-v{int(m.group(1))+1}',s,count=1); open(p,'w',encoding='utf8').write(s)
    p=f'{Q}/web/qc2.js'; s=open(p,encoding='utf8').read(); ver=re.search(r'QC2\.VERSION = "(\d+)\.(\d+)\.(\d+)"',s); nv=f'{ver[1]}.{ver[2]}.{int(ver[3])+1}'; s=s.replace(ver[0],f'QC2.VERSION = "{nv}"'); open(p,'w',encoding='utf8').write(s)
    open(f'{Q}/docs/CHANGES-2026-12-16-v4.md','a',encoding='utf8').write(f'\n## {nv}\n- {NAME}: توقيت كل كلمة، {verses} آية.\n')
for k in range(5):
    sh('git fetch -q origin main && git merge -q --ff-only origin/main'); enable()
    o=sh(f'cd {W} && timeout 600 node auto_t.js {rid}',False)
    if not re.search(r'^OK ',o,re.M):
        # only a few words inside a passage the reciter read again: accept, and list those verses for review
        if not re.search(r'^FAIL \d+$',o,re.M): stop('app test did not run')
        bads=re.findall(r'^(\d+) \d+ \d+ \d+ bad (\d+) (\[.*?\]) ',o,re.M); allrep=all(b=='0' or ('"rep"' in t and t.count('[')-1==t.count('"rep"')) for _,b,t in bads)
        nb=sum(int(b) for _,b,_ in bads)
        if not (allrep and nb<=(int(open(f'{W}/{R}.applimit').read()) if os.path.exists(f'{W}/{R}.applimit') else 12)): stop('app test')
        for sr,b,t in bads:
            if b!='0':
                for a in sorted({int(z[0]) for z in json.loads(t)}): DOUBT.append([int(sr),a,['تكرار القارئ هنا لا يُلوَّن كله في التطبيق']])
        L=json.load(open(f'{Q}/data/timings/{R}/review.json'))+[d for d in DOUBT if d[2][0].startswith('تكرار')]; L.sort(key=lambda z:(z[0],z[1])); json.dump(L,open(f'{Q}/data/timings/{R}/review.json','w'),ensure_ascii=False)
    sh(f"git add web docs/CHANGES-2026-12-16-v4.md data/timings/{R}/review.json && git commit -q -m '{nv}: توقيت كل كلمة للقرآن بصوت {NAME}'")
    if push(): break
    # someone pushed while we were testing: drop this one local commit and write it again on the new main
    sh('git reset -q --soft HEAD~1 && git restore --staged --worktree web docs/CHANGES-2026-12-16-v4.md')
else: stop('push')
os.makedirs('/home/claude/out',exist_ok=True); sh(f"python3 tool/export_timing.py {R} '{NAME}' /home/claude/out")
live=False
for k in range(40):
    time.sleep(15); r=subprocess.run(f'curl -sS "https://chromaquran.com/qc2.js?x={time.time()}" | grep -c "{nv}"; curl -sS https://chromaquran.com/timings/{R}.bin | cmp -s - {Q}/web/timings/{R}.bin && echo same',shell=True,capture_output=True,text=True).stdout
    if 'same' in r and r.strip()[0]!='0': live=True; break
open(f'{W}/{R}.released','w').write(json.dumps(dict(name=NAME,version=nv,verses=verses,review=rv,missing=miss,live=live),ensure_ascii=False)); print('RELEASED',NAME,nv,'verses',verses,'review',rv,'missing',miss,'live',live)
