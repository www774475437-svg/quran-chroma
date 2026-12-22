import asyncio, os, re, sys, json
from urllib.parse import urlparse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__)); UI=os.environ.get('UI','ar'); OUT=os.environ.get('OUT','/tmp/st2/raw/'); VDIR=os.environ.get('VDIR',''); W=int(os.environ.get('VW',390)); H=int(os.environ.get('VH',844)); TAG=os.environ.get('TAG','p'); THEME=os.environ.get('THEME','dark'); DSF=int(os.environ.get('DSF',3))
ONLY=set(filter(None,os.environ.get('ONLY','').split(',')))
async def route(r):
    u=r.request.url
    m=re.search(r'/v/videos/[^/]+/(\d+)\.mp4', u)
    if m and VDIR:   # متصفح بلا H.264 (محلياً): بديل webm محفوظ. على خادم البناء يُستعمل Chrome الحقيقي فلا حاجة
        for f in (VDIR+'/%s.webm'%m.group(1), VDIR+'/10.webm'):
            if os.path.exists(f): return await r.fulfill(status=200, body=open(f,'rb').read(), headers={'Content-Type':'video/webm','Access-Control-Allow-Origin':'*'})
    m=re.search(r'/__bg/(\d)\.jpg', u)
    if m: return await r.fulfill(status=200, body=open(HERE+'/assets/bg/%s.jpg'%m.group(1),'rb').read(), headers={'Content-Type':'image/jpeg'})
    return await r.fallback()
HIDE="document.querySelectorAll('.tour,.hint3,.tourDim,[class*=hint3],.tipToast,#pubPill,.rMuteH,.tipBub,.q13More,.netNote').forEach(e=>e.remove())"
async def main():
    kw={'args':['--autoplay-policy=no-user-gesture-required']}
    if os.environ.get('HTTPS_PROXY'):
        px=urlparse(os.environ['HTTPS_PROXY']); kw['proxy']={'server':f'{px.scheme}://{px.hostname}:{px.port}'}
    if os.environ.get('CHROME'): kw['channel']='chrome'   # Chrome الحقيقي: يشغّل فيديو الخلفيات (H.264)
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b=await p.chromium.launch(**kw)
        ctx=await b.new_context(ignore_https_errors=True, viewport={'width':W,'height':H}, device_scale_factor=DSF, has_touch=(W<700), service_workers='block')
        pg=await ctx.new_page(); await pg.route('**/*', route)
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.add_init_script("try{['qc_welcome','qc_tour1','qc_intro1','qc_h3','qc_rate'].forEach(k=>localStorage.setItem(k,'9'));localStorage.setItem('qc_intro1','1');localStorage.setItem('qc_theme','%s');localStorage.setItem('qc_lang','%s')}catch(e){}"%(THEME,UI))
        await pg.goto('https://chromaquran.com/?s=20&from=25&to=28&t=%d'%os.getpid(), timeout=90000); await pg.wait_for_timeout(14000)
        await pg.evaluate(HIDE)
        print('ver', await pg.evaluate("QC2.VERSION"), 'items', await pg.evaluate("project?project.items.length:-1"), 'cls', await pg.evaluate("document.documentElement.className"))
        async def sh(n):
            if ONLY and n not in ONLY: return
            await pg.evaluate(HIDE); await pg.wait_for_timeout(250); await pg.screenshot(path=OUT+TAG+'_'+n+'.png')
        async def strip(tab, txt):
            return await pg.evaluate("(()=>{const tx=e=>[e,...e.querySelectorAll('*')].map(x=>(x.__ar||'')+' '+x.textContent).join(' '); const b=[...document.querySelectorAll('.edStrip[data-for=\"%s\"] button')].find(b=>tx(b).includes('%s')); if(b){b.click(); return 1} return 0})()"%(tab,txt))
        closeSheet="document.querySelectorAll('.edSheet.open .edDone, .edSheet.open .edHead button').forEach(b=>b.click())"
        ASP=os.environ.get('ASPECT','9:16')
        await pg.evaluate("(()=>{const b=[...document.querySelectorAll('#aspect button')].find(b=>(b.dataset.v||b.textContent).trim()==='%s'); b&&b.click();})()"%ASP); await pg.wait_for_timeout(900)
        await pg.evaluate("setTimeout(()=>showTab('p-publish'),0)"); await pg.wait_for_timeout(1500)
        order=json.loads(os.environ.get('BGS','[2,1,3]'))
        await pg.evaluate("(async(o)=>{const fs=[]; for (const i of o){ const b=await (await fetch('/__bg/'+i+'.jpg')).blob(); fs.push(new File([b],'bg'+i+'.jpg',{type:'image/jpeg'})); } await BGL.addFiles(fs);})(%s)"%json.dumps(order)); await pg.wait_for_timeout(4000)
        await pg.evaluate("(()=>{const d=document.querySelector('#bgTrack .bgtDone'); d&&d.click();})()"); await pg.wait_for_timeout(500)
        await pg.evaluate("setTimeout(()=>showTab('p-ayat'),0)"); await pg.wait_for_timeout(900)
        await pg.evaluate("cxSetView(project.items[0].start+0.2)"); await pg.wait_for_timeout(600); await pg.evaluate("document.getElementById('playBtn').click()"); await pg.wait_for_timeout(int(os.environ.get('PLAYMS','1900'))); await pg.evaluate("document.getElementById('playBtn').click()"); await pg.wait_for_timeout(700); await sh('ed')
        for nm,txt in [('rec','القارئ'),('tpl','القالب'),('col','الألوان'),('font','الخط')]:
            ok=await strip('p-ayat',txt); await pg.wait_for_timeout(1300)
            if ok: await sh(nm)
            await pg.evaluate(closeSheet); await pg.wait_for_timeout(500)
        await pg.evaluate("setTimeout(()=>showTab('p-publish'),0)"); await pg.wait_for_timeout(1500); await sh('pub2')
        await pg.evaluate("(()=>{const t=document.querySelectorAll('#bgTrack .bgtTile')[0]; t&&t.click();})()"); await pg.wait_for_timeout(1200); await sh('pub')
        await pg.evaluate("(()=>{const d=document.querySelector('#bgTrack .bgtDone'); d&&d.click();})()"); await pg.wait_for_timeout(600)
        await pg.evaluate("document.getElementById('fsBtn').click()"); await pg.wait_for_timeout(1500); await sh('fs')
        await pg.evaluate("(()=>{const c=document.querySelector('#fsClose,.fsX,#fsX,.fsClose'); c&&c.click();})()"); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(800)
        # timing page
        await pg.evaluate("setTimeout(()=>showTab('p-ayat'),0)"); await pg.wait_for_timeout(800)
        await pg.evaluate("setTimeout(()=>TIMING.open(),0)"); await pg.wait_for_timeout(3500); await sh('timing')
        await pg.evaluate("PAGE2.closeAll()"); await pg.wait_for_timeout(800)
        # mushaf picker
        try:
            await pg.evaluate("setTimeout(()=>{window.MUSHAF&&MUSHAF.open&&MUSHAF.open(20,25,28)},0)"); await pg.wait_for_timeout(5000); await sh('mushaf')
            await pg.evaluate("(()=>{const x=document.querySelector('.mshClose,#mshClose,.mBack,.msX'); x&&x.click(); window.MUSHAF&&MUSHAF.close&&MUSHAF.close();})()"); await pg.wait_for_timeout(700)
        except Exception as e: print('mushaf err',e)
        # reciter page and watch
        try:
            await pg.evaluate("setTimeout(()=>REC.open('ماهر المعيقلي'),0)"); await pg.wait_for_timeout(3500); await sh('reciter')
            await pg.evaluate("document.querySelector('.rlTabs [data-t=watch]').click()"); await pg.wait_for_timeout(2500); await sh('recwatch')
            await pg.evaluate("document.querySelector('.rlList .setRow[data-s=\"20\"]').click()")
            for _ in range(40):
                await pg.wait_for_timeout(300)
                if await pg.evaluate("!!document.querySelector('.wPage.show')"): break
            await pg.wait_for_timeout(int(os.environ.get('WATCHMS','6000'))); await sh('watch')
            await pg.evaluate("WATCH.close(); RLISTEN.stop&&RLISTEN.stop()"); await pg.wait_for_timeout(500); await pg.evaluate("PAGE2.closeAll()"); await pg.wait_for_timeout(600)
        except Exception as e: print('watch err',e)
        # settings
        await pg.evaluate("setTimeout(()=>showTab('p-settings'),0)"); await pg.wait_for_timeout(1500); await sh('set')
        # reels
        await pg.evaluate("setTimeout(()=>showTab('p-reels'),0)"); await pg.wait_for_timeout(6000); await pg.evaluate("(()=>{const v=document.querySelector('.reel2.on video, .reel2 video'); if(v){v.muted=true; v.play();}})()"); await pg.wait_for_timeout(7000)
        # المقطع المعروض في صورة «المقاطع» ثابت (رقمه في REEL)، لا ما يتصدّر الصفحة ساعة التصوير
        try:
            got = await pg.evaluate("""async (n)=>{ try{ const f = FB2(); const L = await f.videosFrom(n); const v = L.find(x=>x.num===n); const first = document.querySelector('#feed article.reel');
              if (!v || !first) return 'none'; const a = REEL2.build(v); a.className = first.className; first.replaceWith(a);
              document.querySelectorAll('#feed video').forEach(x=>{ if (!a.contains(x)) try{ x.pause(); }catch(e){} });
              const vd = a.querySelector('video'); if (vd){ vd.muted = true; vd.loop = true; try{ await vd.play(); }catch(e){} } return 'ok'; }catch(e){ return String(e); } }""", int(os.environ.get('REEL', '10')))
            print('fixed reel', got); await pg.wait_for_timeout(int(os.environ.get('REELMS', '7000')))
        except Exception as e: print('reel err', e)
        # اسم الناشر وصورته في صور المتجر: «القرآن كروما» وأيقونته دائماً، لا اسم حساب أحد (طلبه 2026-12-21)
        await pg.evaluate("(n)=>{document.querySelectorAll('.reel .rWho b').forEach(e=>e.textContent=n); document.querySelectorAll('.reel .rWho .rNum').forEach(e=>e.remove()); document.querySelectorAll('.reel .rAv').forEach(b=>{ let i=b.querySelector('img'); if(!i){ b.querySelectorAll('span').forEach(x=>x.remove()); i=document.createElement('img'); i.className='avaI'; b.prepend(i); } i.src='icon-512.png'; });}", 'القرآن كروما' if UI=='ar' else 'Quran Chroma'); await pg.wait_for_timeout(700)
        await sh('reels')
        print('errors', errs[:5]); await b.close()
asyncio.run(main())
