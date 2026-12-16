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
        d=json.load(open(f'{ROOT}/data/timings/{R}/{s}.json')); V=json.load(open(f'{ROOT}/web/quran/{s}.json',encoding='utf8')); A=[]
        for a,v in enumerate(V,1):
            W=words(v); k=str(a); f=d[k]; r=d.get('r',{}).get(k,[]); x=d.get('x',{}).get(k); o=d.get('c',{}).get(k)
            real=[i for i in range(len(W)) if W[i]!='۞']
            F=[(i+1,f[3*i+1]*10,f[3*i+2]*10,0) for i in real]+[(q[0],q[1]*10,q[2]*10,1) for q in r]; F.sort(key=lambda q:q[1])
            if x: G=[(i+1,x[0][3*i+1]*10,x[0][3*i+2]*10,0) for i in real]+[(q[0],q[1]*10,q[2]*10,1) for q in x[1]]; G.sort(key=lambda q:q[1])
            elif o is not None: G=[(w,p+o*10,e+o*10,t) for w,p,e,t in F]
            else: G=None
            js=lambda L:[dict(word=w,text=W[w-1],start=p,end=e,**({'repeat':True} if t else {})) for w,p,e,t in L]
            A.append(dict(ayah=a,ayah_file=js(F),surah_file=js(G) if G else None)); na+=1; nw+=len(real); nr+=bool(r)
            if G and len(G)==len(F) and [g[0] for g in G]==[q[0] for q in F]:
                for q,g in zip(F,G): c.writerow([s,a,q[0],W[q[0]-1],q[3],q[1],q[2],g[1],g[2]])
            else:
                for q in F: c.writerow([s,a,q[0],W[q[0]-1],q[3],q[1],q[2],'',''])
                for g in G or []: c.writerow([s,a,g[0],W[g[0]-1],g[3],'','',g[1],g[2]])
        z.writestr(f'json/{s:03d}.json',json.dumps(dict(surah=s,reciter=name,unit='ms',ayahs=A),ensure_ascii=False,separators=(',',':')))
    z.writestr('words.csv','\ufeff'+cs.getvalue())
    z.writestr('اقرأني.txt',f'''توقيت كلمات القرآن الكريم بصوت القارئ {name}
إعداد: أبو عبد الرحمن الأثري

ما فيه: وقت بداية كل كلمة ونهايتها في القرآن كله ({na} آية، {nw} كلمة)، ومنه العبارات التي أعادها القارئ ({nr} آية).
الأوقات بأجزاء الألف من الثانية. النص برواية حفص عن عاصم.

الملفات:
- json/ : ملف لكل سورة.
- words.csv : الجدول كله في ملف واحد، يُفتح ببرنامج الجداول.

لكل كلمة توقيتان:
- ayah_file : داخل ملف الآية الواحدة من everyayah.com/data/{R}/
- surah_file : داخل ملف السورة المتصل من {READ[R]}
repeat تعني أن القارئ أعاد قراءة الكلمة.

كيف قيس: سُمع كل تسجيل بنموذج يتعرّف على حروف التلاوة، ثم طُوبق ما سُمع مع نص الآية.
الدقة: جُرّبت الطريقة على سورة النجم عند أربعة قرّاء آخرين لهم توقيت منشور، فكان الفرق الوسيط نحو 0.03 ثانية،
و90% من الكلمات أو أكثر ضمن 0.1 ثانية. القياس آلي ولم يُراجع كله بالسماع، وقد يقع الخطأ خاصة حيث يعيد القارئ عبارة.

الملف لا يحوي صوتاً، وهو مبذول مجاناً لمن ينتفع به. نسأل الله القبول.
''')
    z.writestr('README.txt',f'''Word-by-word timing of the Quran (Hafs), reciter folder: {R}
{na} verses, {nw} words, times in milliseconds. json/ has one file per surah, words.csv has everything.
ayah_file_*  : time inside the single-verse file at everyayah.com/data/{R}/SSSAAA.mp3
surah_file_* : time inside the full-surah file at {READ[R]}SSS.mp3
repeat = the reciter said the word again. Word numbers count the symbol U+06DE as a word where it opens a verse.
Measured automatically (CTC forced alignment, 10 ms grid). On surah 53 of four other reciters with published timings the
median difference was about 0.03 s and 90% or more of the words were within 0.1 s. Not fully checked by ear. No audio included. Free to use.
''')
    z.close(); print(name,na,nw,nr,os.path.getsize(z.filename))
if __name__=='__main__': main(*sys.argv[1:4])
