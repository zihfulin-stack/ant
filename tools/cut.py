# 從角色圖組裁出遊戲用的透明背景圖。要換姿勢就改 BOXES 的座標 (左, 上, 右, 下)。
# 用法: python tools/cut.py   (需要 Pillow, numpy, scipy)
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
BOXES = {
    'hero': {
        'stand': (25, 20, 530, 598), 'jump': (672, 716, 835, 882), 'fly': (28, 1285, 276, 1470),
        'dash': (305, 1282, 570, 1470), 'dive': (642, 930, 772, 1100), 'duck': (270, 1165, 482, 1262),
        'hurt': (748, 530, 880, 695), 'win': (772, 115, 898, 308),
    },
    'orange': {'enemy': (385, 815, 535, 1008), 'ball': (558, 950, 662, 1020), 'boss': (34, 8, 530, 608), 'dizzy': (22, 1098, 142, 1205), 'dead': (148, 1125, 288, 1206), 'bloom': (915, 480, 1038, 692),
               'lance': (62, 1232, 232, 1428), 'roll': (815, 760, 908, 882),
               'stalker': (668, 688, 776, 855), 'plump': (272, 1312, 382, 1426),
               'hopper': (842, 338, 928, 455), 'spiky': (452, 1325, 592, 1422),
               'leaper': (752, 372, 830, 456), 'flyer': (500, 1035, 645, 1205)},
}
ERASE = {'flyer': [(496, 1120, 556, 1210), (528, 1170, 562, 1210), (608, 1165, 650, 1210)]}
SHEETS = {'hero': 'hero_sheet.webp', 'orange': 'orange_sheet.webp'}

(ROOT / 'img').mkdir(exist_ok=True)
done = []
for who, boxes in BOXES.items():
    sheet = Image.open(ROOT / 'art' / SHEETS[who]).convert('RGB')
    print(who, sheet.size)
    for name, box in boxes.items():
        src = sheet.copy()
        for r in ERASE.get(name, []):             # 塗白旁邊圖案的碎片
            ImageDraw.Draw(src).rectangle(r, fill='white')
        rgb = np.array(src.crop(box)).astype(int)
        # 白底與淺灰陰影：只清掉和邊緣相連的部分，角色身體的白色有黑框保護
        light = (rgb.min(axis=2) > 175) & (rgb.max(axis=2) - rgb.min(axis=2) < 40)
        labels, _ = ndimage.label(light)
        edge = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
        solid = ~np.isin(labels, edge[edge > 0])
        # 丟掉旁邊的小裝飾和隔壁角色的碎片
        parts, n = ndimage.label(solid)
        sizes = ndimage.sum(solid, parts, range(1, n + 1))
        solid = np.isin(parts, 1 + np.flatnonzero(sizes > sizes.max() * 0.12))
        out = Image.fromarray(np.dstack([rgb, solid * 255]).astype(np.uint8), 'RGBA')
        out = out.crop(out.getbbox())
        out.save(ROOT / 'img' / f'{who}_{name}.png')
        done.append((f'{who}_{name}', out))

# 預覽圖
prev = Image.new('RGB', (1500, 1500), (150, 200, 150))
d = ImageDraw.Draw(prev)
for i, (name, im) in enumerate(done):
    t = im.copy(); t.thumbnail((280, 270))
    x, y = (i % 5) * 300, (i // 5) * 300
    prev.paste(t, (x + 10, y + 20), t)
    d.text((x + 10, y + 5), name, fill='black')
prev.save(ROOT / 'tools' / 'preview.png')
