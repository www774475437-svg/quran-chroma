"""صور المتجر بكل لغة (طلبه 2026-12-22: «الصور هي نفسها، وعنوانها بلغة الهاتف، في أبل وجوجل والماك»).
يركّب الصور نفسها (تصميم make3.py) ويكتب عنوان كل صورة بلغتها. الشاشات الملتقطة (shoot.py) مجموعتان: عربية للعربية، وإنجليزية لغيرها.

  python3 world.py <raw> <out> <texts.json> [رموز اللغات…]
    raw  : فيه مجلدان ar و en، في كلٍّ منهما ملفات shoot.py  (pd_ pl_ للهاتف، td_ tl_ للوحي، md_ ml_ للماك)
    out  : يخرج فيه لكل لغة مجلد: shot1..9.jpg (1320×2868) ipad1..9.jpg (2732×2048) mac1..8.jpg (2880×1800) play1..8.jpg (1080×2160) fg1.jpg (1024×500)
    texts: {"fr": {"dir":"ltr","title":…,"s1t":…,"s1s":…,…,"b1":…,"b6":…}, …}  (الحقول في tools/i18n/store.py)
  KINDS=shot,ipad,mac,play,fg لاختيار بعض الأنواع فقط.
"""
import asyncio, html, json, os, sys
from playwright.async_api import async_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
A = 'file://' + HERE + '/assets/'
CSS = (open(HERE + '/base.css', encoding='utf-8').read() + open(HERE + '/add.css', encoding='utf-8').read()).replace('file:///tmp/st/comp/', A)
BULB = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>'
# الاسم، الشاشة الأولى، الثانية، رقم العنوان، الميل، ورقي؟، الشارة
SH = [('hero', 'd_fs', 'd_ed', 1, -7, 0, 'b1'), ('watch', 'l_watch', 'l_recwatch', 2, 6, 1, ''), ('reels', 'd_reels', 'd_reciter', 3, -6, 0, ''),
      ('bgs', 'd_pub2', 'd_pub', 4, 7, 0, ''), ('colors', 'l_col', 'l_font', 5, -7, 1, ''), ('timing', 'd_timing', 'd_rec', 6, 6, 0, 'b6'),
      ('tpl', 'd_tpl', 'd_col', 7, -6, 0, ''), ('reciter', 'd_recwatch', 'd_reciter', 8, 7, 0, ''), ('mushaf', 'l_mushaf', 'l_ed', 9, -7, 1, '')]
MAC = ['hero', 'watch', 'reels', 'bgs', 'colors', 'timing', 'tpl', 'mushaf']
LIFT = {'tpl': 250, 'colors': 130, 'timing': 90, 'bgs': 60}
CJK = {'zh': 'SC', 'zht': 'TC', 'ja': 'JP', 'ko': 'KR'}
HL = {'zh': 'zh-Hans', 'zht': 'zh-Hant', 'kmr': 'ku', 'fil': 'tl'}
def fonts(code):
    """العربية بخطّيها كما كانت؛ وغيرها بخطوط Noto التي تحمل حروف كل لغة (تُثبَّت على خادم البناء)"""
    if code == 'ar': return ''
    c = CJK.get(code)
    serif = '"Noto Serif",' + ('"Noto Serif CJK %s",' % c if c else '') + '"Noto Naskh Arabic",serif'
    sans = '"Noto Sans",' + ('"Noto Sans CJK %s",' % c if c else '') + '"Noto Sans Arabic",sans-serif'
    return 'h1{font-family:%s !important;font-weight:700;letter-spacing:0}p,.bdg,.bar span{font-family:%s !important}body.fg h1{font-weight:800}' % (serif, sans)
# العنوان والسطر والشارة تُصغَّر حتى تدخل مكانها، فلا يخرج نص لغة طويلة عن الصورة
FIT = """<script>(function(){
function fit(el,lines,min){ if(!el) return; var fs=parseFloat(getComputedStyle(el).fontSize), f0=fs, n=0;
  function over(){ var c=getComputedStyle(el), lh=parseFloat(c.lineHeight)||fs*1.3, pad=(parseFloat(c.paddingTop)||0)+(parseFloat(c.paddingBottom)||0)+(parseFloat(c.borderTopWidth)||0)+(parseFloat(c.borderBottomWidth)||0);
    return el.scrollWidth>el.clientWidth+2 || el.offsetHeight-pad>lh*lines+lh*0.35; }
  while(over() && fs>f0*min && n++<60){ fs*=0.96; el.style.fontSize=fs+'px'; } }
var mc=document.body.classList.contains('mc'), fg=document.body.classList.contains('fg');
var h=document.querySelector('.tx h1'), p=document.querySelector('.tx p'), b=document.querySelector('.tx .bdg');
fit(h, mc?1:(fg?1:2), 0.5); fit(p, mc?1:2, 0.6); fit(b, mc?1:2, 0.55);
})();</script>"""
def page(mode, sh, W, H, k, pre, T, code, raw):
    name, r1, r2n, n, tilt, paper, bd = sh
    t, s = T.get('s%dt' % n, ''), html.escape(T.get('s%ds' % n, ''))
    t = '<br>'.join(html.escape(x) for x in t.split('<br>'))
    badge = html.escape(T.get(bd, '')) if bd else ''
    d = T.get('dir', 'ltr'); lang = HL.get(code, code)
    head = '<!doctype html><html dir="%s" lang="%s"><head><meta charset="utf-8"><style>%s%s\nbody{width:%dpx;height:%dpx;--k:%s}</style></head>' % (d, lang, CSS, fonts(code), W, H, k)
    name_ = html.escape(T.get('title', 'Quran Chroma'))
    if mode == 'mc':
        cls = ' '.join(filter(None, ['mc', 'pp' if paper else '', name])); lt = ' lt' if r1.startswith('l_') else ''
        r1 = 'd_ed' if name == 'hero' else r1
        bdg = '<div class="bdg">' + BULB + badge + '</div>' if badge else ''
        return head + '<body class="%s"><div class="pat"></div><div class="glow"></div><div class="tx"><h1>%s</h1><p>%s</p>%s</div><div class="win%s"><div class="bar"><i></i><i></i><i></i><span>%s</span></div><img src="file://%sm%s_%s.png"></div>%s</body></html>' % (
            cls, t.replace('<br>', ' '), s, bdg, lt, name_, raw, r1[0], r1[2:], FIT)
    if mode == 'fg':
        return head + '<body class="fg"><div class="pat"></div><div class="glow"></div><div class="ph2" style="--r2:-11deg;--x2:18px"><div class="scr2"><img src="file://%spd_ed.png"></div></div><div class="tx"><h1>%s</h1><p>%s</p></div><div class="ph" style="--r:6deg"><div class="scr"><img src="file://%spd_fs.png"></div><i class="isl"></i></div>%s</body></html>' % (
            raw, name_, t.replace('<br>', ' '), raw, FIT)
    dev = 't' if mode == 'tb' else 'p'
    f = lambda r: 'file://' + raw + dev + r[0] + '_' + r[2:] + '.png'
    if mode == 'tb': tilt = tilt * 0.45
    side = -1 if tilt < 0 else 1
    r2 = 9 if side < 0 else -9; x2 = 'calc(860px*var(--k))' if side < 0 else 'calc(-300px*var(--k))'; x1 = '42%' if side < 0 else '58%'
    cls = ' '.join(filter(None, ['' if mode == 'ph' else mode, 'sg' if pre == 'play' else '', 'pp' if paper else '', name]))
    lt = ' lt' if r1.startswith('l_') else ''; lt2 = ' lt' if r2n.startswith('l_') else ''
    bdg = '<div class="bdg">' + BULB + badge + '</div>' if badge else ''
    return head + '<body class="%s"><div class="pat"></div><div class="glow"></div><div class="ph2%s" style="--r2:%sdeg;--x2:%s"><div class="scr2"><img src="%s"></div></div><div class="tx"><img class="ico" src="%sicon-512.png"><h1>%s</h1><p>%s</p>%s</div><div class="ph%s" style="--r:%sdeg;--x1:%s;--lift:calc(%spx*var(--k))"><div class="scr"><img src="%s"></div><i class="isl"></i></div>%s</body></html>' % (
        cls, lt2, r2, x2, f(r2n), A, t, s, bdg, lt, tilt, x1, LIFT.get(name, 0) if mode == 'ph' else 0, f(r1), FIT)
KINDS = [('shot', 1320, 2868, 'ph', 9), ('ipad', 2732, 2048, 'tb', 9), ('mac', 2880, 1800, 'mc', 8), ('play', 1080, 2160, 'ph', 8), ('fg', 1024, 500, 'fg', 1)]
async def main():
    RAW, OUT, TX = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/', json.load(open(sys.argv[3], encoding='utf-8'))
    codes = sys.argv[4:] or list(TX)
    only = set(filter(None, os.environ.get('KINDS', '').split(',')))
    tmp = OUT + '_p.html'; os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await (await b.new_context(viewport={'width': 1320, 'height': 2868})).new_page()
        for code in codes:
            T = TX[code]; raw = RAW + ('ar' if code == 'ar' else 'en') + '/'; os.makedirs(OUT + code, exist_ok=True)
            for pre, W, H, mode, n in KINDS:
                if only and pre not in only: continue
                k = W / 1320 if mode == 'ph' else W / 2732 if mode == 'tb' else W / 2880 if mode == 'mc' else 1.0
                L = [x for nm in MAC for x in SH if x[0] == nm] if mode == 'mc' else SH[:n]
                await pg.set_viewport_size({'width': W, 'height': H})
                for i, sh in enumerate(L):
                    open(tmp, 'w', encoding='utf-8').write(page(mode, sh, W, H, k, pre, T, code, raw))
                    await pg.goto('file://' + os.path.abspath(tmp)); await pg.wait_for_timeout(450)
                    await pg.screenshot(path='%s%s/%s%d.jpg' % (OUT, code, pre, i + 1), type='jpeg', quality=92)
            print('made', code, flush=True)
        await b.close()
    os.remove(tmp)
asyncio.run(main())
