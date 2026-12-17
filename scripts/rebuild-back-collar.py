"""Bangun ulang kerah belakang: garis leher dangkal + rib yang mengikuti lengkungannya."""
import sys
import numpy as np
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
C, HW = 705, 135          # sumbu tengah & setengah lebar lubang leher (titik bahu 570 / 840)
TOP, DEPTH = 45, 26       # tinggi titik bahu & kedalaman lekuk di tengah
B0, B = 96, 42            # baris rib asli di tengah (atas) & tinggi pita rib + jahitan
SHIFT = 110               # kain pengganti diambil dari bawah
X0, X1, Y1 = 520, 890, 215

def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)

H, W = 1230, 1400
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
u = (xx - C) / HW
edge = TOP + DEPTH * np.clip(1 - u * u, 0, None)           # garis leher baru
inside = np.abs(u) < 1
# bobot penggantian: penuh di dalam leher, memudar di dekat titik bahu & ke bawah
wx = 1 - smooth((np.abs(u) - 0.92) / 0.25)
wy = 1 - smooth((yy - 165) / (Y1 - 165))
w = (wx * wy).astype(np.float32)
w[:, :X0] = 0
w[:, X1:] = 0

def pingpong(x, a, b):
    L = b - a
    t = np.mod(x - a, 2 * L)
    return a + np.where(t < L, t, 2 * L - t)

def sample(a, ys, xs):
    ys = np.clip(np.round(ys).astype(int), 0, a.shape[0] - 1)
    xs = np.clip(np.round(xs).astype(int), 0, a.shape[1] - 1)
    return a[ys, xs]

def rebuild(a, flip_x_channel=None):
    """a: float32 HxWxC (resolusi penuh). Mengembalikan array baru."""
    d = yy - edge                                            # jarak di bawah garis leher baru
    band_src = sample(a, B0 + d, pingpong(xx, 648, 762))     # rib (pita lurus di tengah)
    fab_src = sample(a, yy + SHIFT, xx)                      # kain polos dari bawah
    # rib → kain: transisi 3 px di bawah jahitan
    kb = smooth((d - B) / 3)[..., None]
    new = band_src * (1 - kb) + fab_src * kb
    # di atas garis leher: transparan (hanya di dalam lebar leher)
    cov = np.where(inside, np.clip(d + 0.5, 0, 1), 1.0)[..., None]
    if a.shape[2] == 4:
        # di dalam lebar leher: alpha mengikuti garis leher baru; di luar: alpha asli
        new[..., 3:] = np.where(inside[..., None], 255 * cov, a[..., 3:])
    ww = w[..., None]
    return a * (1 - ww) + new * ww

for name in ['shade', 'light']:
    a = np.array(Image.open(f'{src}/back-{name}.webp').convert('RGBA')).astype(np.float32)
    r = rebuild(a)
    # transparan → abaikan warna
    Image.fromarray(np.clip(r + 0.5, 0, 255).astype(np.uint8)).save(
        f'{out}/back-{name}.webp', 'WEBP', quality=90, alpha_quality=90)
    print('ok', name)

dimg = Image.open(f'{src}/back-disp.png').convert('RGB')
dw, dh = dimg.size
big = np.array(dimg.resize((W, H), Image.BILINEAR)).astype(np.float32)
r = rebuild(big)
small = Image.fromarray(np.clip(r + 0.5, 0, 255).astype(np.uint8)).resize((dw, dh), Image.BILINEAR)
orig = np.array(dimg).astype(np.float32)
ws = np.array(Image.fromarray((w * 255).astype(np.uint8)).resize((dw, dh), Image.BILINEAR)).astype(np.float32)[..., None] / 255
res = orig * (1 - ws) + np.array(small).astype(np.float32) * ws
Image.fromarray(np.clip(res + 0.5, 0, 255).astype(np.uint8)).save(f'{out}/back-disp.png')
print('ok disp')
