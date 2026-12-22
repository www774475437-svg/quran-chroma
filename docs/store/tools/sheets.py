"""ورقة معاينة صغيرة لكل لغة من صور المتجر (للمراجعة قبل الرفع):  python3 sheets.py <out> <sheets> [رموز…]"""
import glob, os, sys
from PIL import Image
OUT, SH = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/'
os.makedirs(SH, exist_ok=True)
num = lambda f: int(''.join(c for c in os.path.basename(f) if c.isdigit()) or 0)
for code in (sys.argv[3:] or sorted(os.listdir(OUT))):
    d = OUT + code + '/'
    if not os.path.isdir(d): continue
    rows = []
    for pat, h in (('shot*.jpg', 430), ('ipad*.jpg', 190), ('mac*.jpg', 190), ('fg*.jpg', 120)):
        ims = [Image.open(f).convert('RGB') for f in sorted(glob.glob(d + pat), key=num)]
        ims = [i.resize((max(1, int(i.width * h / i.height)), h), Image.BILINEAR) for i in ims]
        if ims: rows.append(ims)
    if not rows: continue
    W = max(sum(i.width + 4 for i in r) for r in rows) + 4
    S = Image.new('RGB', (W, sum(r[0].height + 4 for r in rows) + 4), (24, 24, 24)); y = 4
    for r in rows:
        x = 4
        for i in r: S.paste(i, (x, y)); x += i.width + 4
        y += r[0].height + 4
    S.save(SH + code + '.jpg', quality=80)
print('sheets', len(os.listdir(SH)))
