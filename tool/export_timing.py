#!/usr/bin/env python3
"""ملف النشر لقارئ واحد: توقيت كل كلمة في القرآن، جاهز ليستعمله أي مبرمج أو مصمّم.

  python3 tool/export_timing.py Yasser_Ad-Dussary_128kbps "ياسر الدوسري" /path/out
"""
import csv, io, json, os, re, sys, zipfile
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
READ={'Yasser_Ad-Dussary_128kbps':'https://cdn.mp3quran.net/audio/yasser-dosari/r1/','Maher_AlMuaiqly_64kbps':'https://cdn.mp3quran.net/audio/maher-muaiqly/r1/','Fares_Abbad_64kbps':'https://cdn.mp3quran.net/audio/fares-abbad/r1/'}
def words(v):
    W=v.split(); return W[:-1] if W and re.fullmatch('[٠-٩۝]+',W[-1]) else W
def main(R,name,out):
    z=zipfile.ZipFile(f'{out}/توقيت الكلمات - {name}.zip','w',zipfile.ZIP_DEFLATED,compresslevel=9)
    cs=io.StringIO(); c=csv.writer(cs); c.writerow(['surah','ayah','word','text','repeat','ayah_file_start_ms','ayah_file_end_ms','surah_file_start_ms','surah_file_end_ms'])
    na=nw=nr=0
    for s in range(1,115):
        pth=f'{ROOT}/data/timings/{R}/{s}.json'
        if not os.path.exists(pth): continue
        d=json.load(open(pth)); V=json.load(open(f'{ROOT}/web/quran/{s}.json',encoding='utf8')); A=[]
        for a,v in enumerate(V,1):
            W=words(v); k=str(a)
            if R.startswith('mq') and k not in d['x']: continue
            f=d.get(k); r=d.get('r',{}).get(k,[]); x=d.get('x',{}).get(k); o=d.get('c',{}).get(k)
            real=[i for i in range(len(W)) if W[i]!='۞']
            F=[] if f is None else [(i+1,f[3*i+1]*10,f[3*i+2]*10,0) for i in real]+[(q[0],q[1]*10,q[2]*10,1) for q in r]; F.sort(key=lambda q:q[1])
            if x and not x[0]: x=None
            if x: G=[(i+1,x[0][3*i+1]*10,x[0][3*i+2]*10,0) for i in real]+[(q[0],q[1]*10,q[2]*10,1) for q in x[1]]; G.sort(key=lambda q:q[1])
            elif o is not None: G=[(w,p+o*10,e+o*10,t) for w,p,e,t in F]
            else: G=None
            js=lambda L:[dict(word=w,text=W[w-1],start=p,end=e,**({'repeat':True} if t else {})) for w,p,e,t in L]
            A.append(dict(ayah=a,ayah_file=js(F) if F else None,surah_file=js(G) if G else None)); na+=1; nw+=len(real); nr+=bool(r or (x and x[1]))
            if F and G and len(G)==len(F) and [g[0] for g in G]==[q[0] for q in F]:
                for q,g in zip(F,G): c.writerow([s,a,q[0],W[q[0]-1],q[3],q[1],q[2],g[1],g[2]])
            else:
                for q in F: c.writerow([s,a,q[0],W[q[0]-1],q[3],q[1],q[2],'',''])
                for g in G or []: c.writerow([s,a,g[0],W[g[0]-1],g[3],'','',g[1],g[2]])
        z.writestr(f'json/{s:03d}.json',json.dumps(dict(surah=s,reciter=name,unit='ms',ayahs=A),ensure_ascii=False,separators=(',',':')))
    z.writestr('words.csv','\ufeff'+cs.getvalue())
    url=READ.get(R) or next(r['folder_url'] for r in json.load(open(os.path.expanduser('~/.cache/word-timing/reads.json'))) if 'mq%d'%r['id']==R)
    both=not R.startswith('mq')
    A1=f"- ayah_file : داخل ملف الآية الواحدة من everyayah.com/data/{R}/\n" if both else ''
    E1=f"ayah_file_*  : time inside the single-verse file at everyayah.com/data/{R}/SSSAAA.mp3\n" if both else 'ayah_file_* is empty for this reciter (measured on the full-surah files).\n'
    z.writestr('اقرأني.txt',f'''توقيت كلمات القرآن الكريم بصوت القارئ {name}
إعداد: أبو عبد الرحمن الأثري

ما فيه: وقت بداية كل كلمة ونهايتها ({na} آية، {nw} كلمة)، ومنه العبارات التي أعادها القارئ ({nr} آية).
الأوقات بأجزاء الألف من الثانية. النص برواية حفص عن عاصم.

الملفات:
- json/ : ملف لكل سورة.
- words.csv : الجدول كله في ملف واحد، يُفتح ببرنامج الجداول.

التوقيت:
{A1}- surah_file : داخل ملف السورة المتصل من {url}
repeat تعني أن القارئ أعاد قراءة الكلمة.

كيف قيس: سُمع التسجيل بنموذج يتعرّف على حروف التلاوة، ثم طُوبق ما سُمع مع نص الآية.
الدقة: جُرّبت الطريقة على سورة النجم عند أربعة قرّاء آخرين لهم توقيت منشور، فكان الفرق الوسيط نحو 0.03 ثانية،
و90% من الكلمات أو أكثر ضمن 0.1 ثانية. القياس آلي ولم يُراجع كله بالسماع، وقد يقع الخطأ خاصة حيث يعيد القارئ عبارة.

الملف لا يحوي صوتاً، وهو مبذول مجاناً لمن ينتفع به. نسأل الله القبول.
''')
    z.writestr('README.txt',f'''Word-by-word timing of the Quran (Hafs): {R}
{na} verses, {nw} words, times in milliseconds. json/ has one file per surah, words.csv has everything.
{E1}surah_file_* : time inside the full-surah file at {url}SSS.mp3
repeat = the reciter said the word again. Word numbers count the symbol U+06DE as a word where it opens a verse.
Measured automatically (CTC forced alignment, 10 ms grid). On surah 53 of four other reciters with published timings the
median difference was about 0.03 s and 90% or more of the words were within 0.1 s. Not fully checked by ear. No audio included. Free to use.
''')
    z.close(); print(name,na,nw,nr,os.path.getsize(z.filename))
def review(R,name,out):
    """الآيات المشكوك فيها في ملف واحد"""
    N=[x.replace('_',' ') for x in re.search(r'SURAH_NAMES\s*=\s*"([^"]+)"',open(ROOT+'/web/index.html',encoding='utf8').read()).group(1).split()]
    f=f'{ROOT}/data/timings/{R}/review.json'
    if os.path.exists(f): L=json.load(open(f))
    else:
        L=[]
        for s in range(1,115):
            p=f'{ROOT}/docs/timing/{R}/{s}.md'
            if not os.path.exists(p): continue
            l=next(x for x in open(p,encoding='utf8') if x.startswith('- للمراجعة'))
            for a,w in re.findall(r'(?:: |؛ )(\d+) \((.*?)\)(?=؛ |$)',l.strip()): L.append([s,int(a),[w]])
    T=[f'الآيات المشكوك فيها في توقيت {name}: {len(L)} من 6236','','ليس معناه أن فيها خطأ أكيداً: لم تتأكد الأداة من موضع فيها. اسمعها في التطبيق، وعدّلها من «ضبط التوقيت» إن احتاجت.','']
    last=0
    for s,a,w in L:
        if s!=last: T+=['',f'سورة {N[s-1]}']; last=s
        T.append(f"  الآية {a}: {'، '.join(w)}")
    open(f'{out}/آيات للمراجعة - {name}.txt','w',encoding='utf8').write('\n'.join(T)+'\n'); print('review',name,len(L))
if __name__=='__main__': main(*sys.argv[1:4]); review(*sys.argv[1:4])
