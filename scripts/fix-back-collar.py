import sys
import numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
C = 706  # sumbu tengah badan (peta 1400 lebar)

def ramp(v, a, b):  # 1 sebelum a, turun halus ke 0 di b
    t = np.clip((v - a) / (b - a), 0, 1)
    return 1 - t * t * (3 - 2 * t)

def mirror_mask(h, w, s=1.0):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32) / s
    m = (x >= C) * ramp(x, C + 175, C + 235) * ramp(y, 150, 215)
    # sedikit lewat sumbu ke kiri supaya tidak ada sambungan di tengah
    return m.astype(np.float32)

def mirrored(a, s=1.0):
    w = a.shape[1]
    xs = np.arange(w)
    src = np.clip(np.round(2 * C * s - xs).astype(int), 0, w - 1)
    return a[:, src]

def smudge(a, m):
    # tutup noda di tengah bawah kerah dengan kain dari bawahnya
    sh = 95
    b = a.copy()
    b[:-sh] = a[sh:]
    return a * (1 - m[..., None]) + b * m[..., None]

def smudge_mask(h, w, s=1.0):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32) / s
    d = np.minimum(np.hypot((x - 712) / 70, (y - 212) / 38), np.hypot((x - 762) / 62, (y - 236) / 34))
    return ramp(d, 0.55, 1.0).astype(np.float32)

for name in ['shade', 'light']:
    im = Image.open(f'{src}/back-{name}.webp')
    mode = im.mode
    a = np.array(im.convert('RGBA')).astype(np.float32)
    h, w = a.shape[:2]
    m = mirror_mask(h, w)[..., None]
    a = a * (1 - m) + mirrored(a) * m
    a = smudge(a, smudge_mask(h, w))
    Image.fromarray(np.clip(a + 0.5, 0, 255).astype(np.uint8), 'RGBA').convert(mode).save(
        f'{out}/back-{name}.webp', 'WEBP', quality=90, alpha_quality=90)
    print(name, mode)

im = Image.open(f'{src}/back-disp.png')
a = np.array(im.convert('RGB')).astype(np.float32)
h, w = a.shape[:2]
s = w / 1400
mi = mirrored(a, s)
mi[..., 0] = 256 - mi[..., 0]  # geser horizontal ikut terbalik
m = mirror_mask(h, w, s)[..., None]
a = a * (1 - m) + mi * m
a = smudge(a, smudge_mask(h, w, s)) if False else a
Image.fromarray(np.clip(a + 0.5, 0, 255).astype(np.uint8), 'RGB').save(f'{out}/back-disp.png')
print('disp', im.mode, w, h)
