import asyncio, json, sys, os
from playwright.async_api import async_playwright
RAW='/tmp/st2/raw/'
LIFT={'tpl':250,'colors':130,'timing':90,'bgs':60}
BULB='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>'
# name, main raw, second raw, title, sub, tilt, paper?, badge
SH=[
 ('hero','d_fs','d_ed','اصنع مقطعاً قرآنياً<br>بصوت قارئك','كل كلمة تتلوّن لحظة ينطقها القارئ',-7,0,'بالذكاء الاصطناعي: يعرف الآيات ويوقّت كل كلمة ويقسّمها تلقائياً'),
 ('watch','l_watch','l_recwatch','استمع وشاهد<br>القرآن كاملاً','كل سورة بصوت قارئك، والآية مكتوبة مع القارئ',6,1,''),
 ('reels','d_reels','d_reciter','شاهد مقاطع الناس<br>وانشر مقطعك','تابِع، واحفظ ما يعجبك، واصنع مقطعك من أي قالب',-6,0,''),
 ('bgs','d_pub2','d_pub','لكل آية خلفيتها','أضف صورك ومقاطعك ورتّبها، وعدّل كل واحدة وحدها',7,0,''),
 ('colors','l_col','l_font','الخط والألوان<br>كما تحب','غيّر لون الآية والتفسير والترجمة والكلمة المقروءة',-7,1,''),
 ('timing','d_timing','d_rec','ارفع تلاوتك أنت','والتطبيق يعرف الآيات ويوقّت كل كلمة',6,0,'بالذكاء الاصطناعي: يعرف ما قرأت كلمة كلمة ويرتّبه وحده'),
 ('tpl','d_tpl','d_col','قوالب جاهزة<br>بلمسة واحدة','قالب يغيّر الخط والألوان كلها، واحفظ قالبك',-6,0,''),
 ('reciter','d_recwatch','d_reciter','صفحة لكل قارئ','سور القرآن كلها بصوته، ومقاطع الناس من تلاوته',7,0,''),
 ('mushaf','l_mushaf','l_ed','اختر الآيات<br>من المصحف','اضغط أول آية ثم آخر آية، والتطبيق يكمل الباقي',-7,1,''),
]
MAC=['ed','watch','reels','bgs','colors','timing','tpl','mushaf']
MACRAW={'hero':'d_ed','ed':'d_ed'}
CSS=open('/tmp/st2/comp/base.css').read()+open('/tmp/st2/comp/add.css').read()
def page(mode,sh,W,H,k,pre):
    name,raw,raw2,t,s,tilt,paper,bd=sh
    if mode=='mc':
        t=t.replace('<br>',' '); cls=' '.join(filter(None,['mc','pp' if paper else '',name])); lt=' lt' if raw.startswith('l_') else ''
        src='file://'+RAW+'m'+raw[0]+'_'+raw[2:]+'.png'
        bdg=('<div class="bdg">'+BULB+bd+'</div>') if bd else ''
        return f'''<!doctype html><html dir="rtl"><head><meta charset="utf-8"><style>{CSS}
body{{width:{W}px;height:{H}px;--k:{k}}}</style></head><body class="{cls}"><div class="pat"></div><div class="glow"></div>
<div class="tx"><h1>{t}</h1><p>{s}</p>{bdg}</div>
<div class="win{lt}"><div class="bar"><i></i><i></i><i></i><span>القرآن كروما</span></div><img src="{src}"></div></body></html>'''
    if mode=='fg':
        return f'''<!doctype html><html dir="rtl"><head><meta charset="utf-8"><style>{CSS}
body{{width:{W}px;height:{H}px;--k:1}}</style></head><body class="fg"><div class="pat"></div><div class="glow"></div>
<div class="ph2" style="--r2:-11deg;--x2:18px"><div class="scr2"><img src="file://{RAW}pd_ed.png"></div></div>
<div class="tx"><h1>القرآن كروما</h1><p>اصنع مقطعاً قرآنياً بصوت قارئك</p></div>
<div class="ph" style="--r:6deg"><div class="scr"><img src="file://{RAW}pd_fs.png"></div><i class="isl"></i></div></body></html>'''
    dev='p' if mode in ('ph','fg') else ('t' if mode=='tb' else 'm')
    f=lambda r: 'file://'+RAW+dev+r[0]+'_'+r[2:]+'.png'
    if mode=='tb': tilt=tilt*0.45
    side=-1 if tilt<0 else 1
    r2=9 if side<0 else -9; x2=('calc(860px*var(--k))' if side<0 else 'calc(-300px*var(--k))'); x1=('42%' if side<0 else '58%')
    cls=' '.join(filter(None,['' if mode=='ph' else mode,'sg' if pre=='play' else '','pp' if paper else '',name]))
    lt=' lt' if raw.startswith('l_') else ''; lt2=' lt' if raw2.startswith('l_') else ''
    bdg=('<div class="bdg">'+BULB+bd+'</div>') if bd and mode!='fg' else ''
    return f'''<!doctype html><html dir="rtl"><head><meta charset="utf-8"><style>{CSS}
body{{width:{W}px;height:{H}px;--k:{k}}}</style></head><body class="{cls}"><div class="pat"></div><div class="glow"></div>
<div class="ph2{lt2}" style="--r2:{r2}deg;--x2:{x2}"><div class="scr2"><img src="{f(raw2)}"></div></div><div class="tx"><img class="ico" src="file:///tmp/st2/comp/icon-512.png"><h1>{t}</h1><p>{s}</p>{bdg}</div>
<div class="ph{lt}" style="--r:{tilt}deg;--x1:{x1};--lift:calc({LIFT.get(name,0) if mode in ('ph',) else 0}px*var(--k))"><div class="scr"><img src="{f(raw)}"></div><i class="isl"></i></div></body></html>'''
async def main():
    W,H,pre=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]; mode=sys.argv[4] if len(sys.argv)>4 else 'ph'; n=int(sys.argv[5]) if len(sys.argv)>5 else len(SH)
    k=W/1320 if mode=='ph' else (W/2732 if mode=='tb' else (W/2880 if mode=='mc' else 1.0))
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await (await b.new_context(viewport={'width':W,'height':H})).new_page()
        L=SH[:n]
        if mode=='mc':
            D={x[0]:x for x in SH}; L=[]
            for nm in MAC:
                if nm=='ed': L.append(('hero','d_ed','','اصنع مقطعاً قرآنياً بصوت قارئك','كل كلمة تتلوّن لحظة ينطقها القارئ',0,0,'بالذكاء الاصطناعي: يعرف الآيات ويوقّت كل كلمة ويقسّمها تلقائياً'))
                else: L.append(D[nm])
        if mode=='fg': L=SH[:1]
        for i,sh in enumerate(L):
            open('/tmp/st2/comp/p.html','w').write(page(mode,sh,W,H,k,pre))
            await pg.goto('file:///tmp/st2/comp/p.html'); await pg.wait_for_timeout(600)
            await (pg.screenshot(path=f'/tmp/st2/out/{pre}{i+1}.png') if mode=='mc' else pg.screenshot(path=f'/tmp/st2/out/{pre}{i+1}.jpg', type='jpeg', quality=93))
        await b.close()
asyncio.run(main())
