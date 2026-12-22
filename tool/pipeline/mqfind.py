# a surah whose MP3Quran verse times are wrong: find every verse in the recording itself (the al-Hajuri search),
# then put those times where the measuring reads them, and measure the surah again
#   python3 mqfind.py mq107 3
import sys,json,os,shutil,subprocess
R,s=sys.argv[1],int(sys.argv[2])
src=open('/home/claude/work/hj.py',encoding='utf8').read().split("if __name__=='__main__'")[0]
exec(src)
R=sys.argv[1]; RID=int(R[2:]); W0=f'/home/claude/work/find_{R}'; os.makedirs(W0,exist_ok=True)
rd=next(r for r in json.load(open(get('https://mp3quran.net/api/v3/ayat_timing/reads',CACHE+'/reads.json'))) if r['id']==RID)
def mp3_of(s): return f"{rd['folder_url']}{s:03d}.mp3"
verses_of(s)
t=f'{W0}/t/{s:03d}.json'; d=f'{CACHE}/{R}/{s:03d}'; os.makedirs(d,exist_ok=True)
shutil.copy(t,f'{d}/t.json')
if not os.path.exists(f'{d}/all.mp3'): os.link(f'{W0}/{s:03d}.mp3',f'{d}/all.mp3')
dst=f'{ROOT}/data/timings/{R}/{s}.json'
if os.path.exists(dst): shutil.move(dst,f'{W0}/{s}.before.json')
env=dict(os.environ,WT_RESUME='1',WT_ONE='1')
subprocess.run(['python3','tool/word_timing.py',R,str(s)],cwd=ROOT,env=env,check=True)
print('measured again',R,s)
