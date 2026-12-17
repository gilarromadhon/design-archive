"""
Membuat peta mockup kaos dari FOTO kaos putih polos (flat-lay di latar abu-abu).

Input : scripts/mockup-source/tshirt.jpg   (foto referensi 4500×3000)
Output: public/mockup/
    {side}-shade.webp   RGB = bayangan kain (multiply), A = siluet kaos
    {side}-light.webp   RGB = highlight lipatan (screen) — penting untuk kaos gelap
    {side}-disp.png     R/G = displacement artwork mengikuti lipatan (128 = 0)
    {side}-ground.webp  bayangan kaos di lantai (hitam, alpha)
    mockup.json         ukuran peta + area cetak (dibaca Shirt.jsx)

Sisi belakang = foto dicerminkan, lubang leher depan & rib depan ditutup kain
(seamless clone dari kain dada) sehingga tersisa rib leher belakang yang landai.

Jalankan:  python3 scripts/shirt-from-photo.py
Butuh   :  pip install opencv-python numpy pillow
Koordinat bagian “PERBAIKAN KHUSUS FOTO” hanya berlaku untuk foto ini.
"""
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'scripts' / 'mockup-source' / 'tshirt.jpg'
OUT = ROOT / 'public' / 'mockup'
OUT.mkdir(parents=True, exist_ok=True)

CROP = (760, 270, 3560, 2730)   # x0, y0, x1, y1 di foto asli
SCALE = 0.5                     # peta = 1400 × 1230 px

img = cv2.imread(str(SRC))
g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)
H, W = g.shape


# ------------------------------------------------------------ latar & masker
def background_model(gray, rough):
    far = cv2.dilate(rough, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (161, 161)))
    ys, xs = np.where(far == 0)
    idx = np.random.default_rng(0).choice(len(xs), 40000, replace=False)
    x, y = xs[idx] / W, ys[idx] / H
    terms = lambda X, Y: [np.ones_like(X), X, Y, X * X, Y * Y, X * Y, X ** 3, Y ** 3, X * X * Y, X * Y * Y]
    coef, *_ = np.linalg.lstsq(np.stack(terms(x, y), 1), gray[ys[idx], xs[idx]], rcond=None)
    YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)
    return sum(c * t for c, t in zip(coef, terms(XX / W, YY / H)))


def largest(m):
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    return (lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)


def fill_holes(m):
    inv = 1 - m
    h2 = np.zeros((m.shape[0] + 2, m.shape[1] + 2), np.uint8)
    cv2.floodFill(inv, h2, (0, 0), 0)
    return m | inv


rough = largest((g > 222).astype(np.uint8))
bg = background_model(g, rough)
diff = g - bg
mask = (cv2.GaussianBlur(diff, (5, 5), 1.5) > 5.5).astype(np.uint8)
mask = largest(cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)))

# ---- PERBAIKAN KHUSUS FOTO --------------------------------------------------
# 1) celah sempit (lipatan teduh) di ketiak kanan ikut masuk kain
sliver = np.array([(2833, 1135), (2845, 1135), (2880, 1210), (2906, 1275), (2906, 1330),
                   (2875, 1335), (2860, 1300), (2850, 1230)], np.int32)
cv2.fillPoly(mask, [sliver], 1)
# 2) kelim bawah: tepi dicari dari gradien terkuat (kain terang → bayangan gelap)
gs = cv2.GaussianBlur(g, (0, 0), 2)
row = mask[2480]
xs_body = np.where(row)[0]
xl, xr = xs_body.min() + 6, xs_body.max() - 6
y_lo, y_hi = 2560, 2670
dy = gs[y_lo + 4:y_hi + 4, xl:xr] - gs[y_lo - 4:y_hi - 4, xl:xr]
edge = y_lo + np.argmin(dy, axis=0)
edge = np.convolve(np.pad(edge.astype(np.float32), 30, mode='edge'), np.ones(61) / 61, mode='same')[30:-30]
for i, x in enumerate(range(xl, xr)):
    e = int(round(edge[i]))
    mask[2450:e, x] = 1
    mask[e:, x] = 0
# -----------------------------------------------------------------------------
# 3) lapisan kain tipis di tepi (lengan/kelim bagian bawah) yang terpisah garis bayangan
near = cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25)))
mask |= (near & (cv2.GaussianBlur(diff, (5, 5), 1.5) > 6).astype(np.uint8))
mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
mask = fill_holes(largest(mask))
# rapikan kontur: tutup takik kecil, buang tonjolan kecil, haluskan
mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (35, 35)))
mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17)))
mask = (cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 3) > 0.5).astype(np.uint8)
alpha = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 1.3)


# ------------------------------------------------------------ sisi belakang
def make_back(src):
    out = src.copy()
    R = np.zeros(src.shape[:2], np.uint8)
    poly = np.array([
        (1882, 452), (1930, 503), (2000, 528), (2150, 543), (2300, 528), (2372, 503), (2422, 450),
        (2492, 430), (2445, 565), (2335, 645), (2150, 688), (1965, 645), (1862, 565), (1812, 430),
    ], np.int32)
    cv2.fillPoly(R, [poly], 255)
    x, y, w, h = cv2.boundingRect(poly)
    shift = 400                              # ambil tekstur kain dada di bawahnya
    patch = src[y + shift:y + shift + h, x:x + w]
    out = cv2.seamlessClone(patch, out, R[y:y + h, x:x + w], (x + w // 2, y + h // 2), cv2.NORMAL_CLONE)
    return cv2.flip(out, 1)


sides = {
    'front': (img, alpha, bg),
    'back': (make_back(img), cv2.flip(alpha, 1), cv2.flip(bg, 1)),
}

x0, y0, x1, y1 = CROP
# sisi belakang dicerminkan → area potong juga dicerminkan agar kaos tetap di tengah
CROPS = {'front': (x0, x1), 'back': (W - x1, W - x0)}


def crop(a, side):
    cx0, cx1 = CROPS[side]
    a = a[y0:y1, cx0:cx1]
    return cv2.resize(a, None, fx=SCALE, fy=SCALE, interpolation=cv2.INTER_AREA)


def save_gray_alpha(gray, a, path, q=90):
    gch = (np.clip(gray, 0, 1) * 255).astype(np.uint8)
    ach = (np.clip(a, 0, 1) * 255).astype(np.uint8)
    Image.fromarray(np.dstack([gch, gch, gch, ach]), 'RGBA').save(path, 'WEBP', quality=q, method=6, alpha_quality=100)


for side, (im, al, bgm) in sides.items():
    gray = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32)
    A = crop(al, side)
    G = crop(gray, side)
    B = crop(bgm, side)
    inside = A > 0.98
    ref = np.percentile(G[inside], 99.3)
    L = G / ref

    # bayangan kain (multiply): kontras sedikit diperkuat agar terbaca di warna lain
    shade = np.clip(1 - (1 - L) * 1.25, 0, 1)
    # highlight (screen): detail lipatan & tekstur — untuk kaos gelap
    base = cv2.GaussianBlur(L, (0, 0), 14)
    hp = L - base
    hp = cv2.GaussianBlur(hp, (0, 0), 1.1)              # buang butiran foto
    light = np.clip((L - 0.72) / 0.28, 0, 1) ** 2 * 0.12 + np.clip(hp * 2.2 + 0.02, 0, 0.35)
    # tepi silhouet sedikit diredam (hindari garis terang di pinggir)
    edge = cv2.GaussianBlur((A > 0.5).astype(np.float32), (0, 0), 3)
    light *= np.clip(edge * 1.4 - 0.2, 0, 1)

    save_gray_alpha(shade, A, OUT / f'{side}-shade.webp')
    save_gray_alpha(light, A, OUT / f'{side}-light.webp')

    # displacement: dari lipatan (luminance halus)
    D = cv2.GaussianBlur(L, (0, 0), 9)
    dxm = cv2.Sobel(D, cv2.CV_32F, 1, 0, ksize=5) / 48
    dym = cv2.Sobel(D, cv2.CV_32F, 0, 1, ksize=5) / 48
    AMP = 8.0   # px maksimum (= dispAmp)
    K = 650.0  # kekuatan: px geser per satuan gradien luminance
    r = np.clip(128 + dxm * K / AMP * 127, 0, 255).astype(np.uint8)
    gch = np.clip(128 + dym * K / AMP * 127, 0, 255).astype(np.uint8)
    disp = cv2.resize(np.dstack([r, gch, np.full_like(r, 128)]), None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
    Image.fromarray(disp, 'RGB').save(OUT / f'{side}-disp.png')

    # bayangan di lantai (dari foto): rasio terhadap model latar
    raw = 1 - G / B
    outside = (A < 0.5).astype(np.uint8)
    dist = cv2.distanceTransform(outside, cv2.DIST_L2, 5)
    ring = (dist > 50) & (dist < 80)
    raw -= np.median(raw[ring])                          # buang bias model latar
    bright = ((raw < -0.01) & (dist < 30) & (outside > 0)).astype(np.uint8)  # sisa kain di tepi
    sh = np.clip(raw, 0, 1) * outside
    sh8 = (np.clip(sh * 4, 0, 1) * 255).astype(np.uint8)
    sh = cv2.inpaint(sh8, bright, 5, cv2.INPAINT_TELEA).astype(np.float32) / 255 / 4
    sh = cv2.dilate(sh, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))  # tutup celah terang di tepi
    sh = cv2.GaussianBlur(sh, (0, 0), 4)
    sh *= np.exp(-dist / 45) * outside
    sh = np.clip(sh * 2.2, 0, 0.55)
    zero = np.zeros_like(sh)
    Image.fromarray(np.dstack([zero, zero, zero, sh * 255]).astype(np.uint8), 'RGBA').save(
        OUT / f'{side}-ground.webp', 'WEBP', quality=90, alpha_quality=90)
    print(f'✓ {side}  ref={ref:.1f}')

# ------------------------------------------------------------ area cetak
# diukur di foto: badan 1473–2889 px = 52 cm → 27.2 px/cm
PX_CM = 27.2
CX = 2172          # garis tengah badan (foto)


def area(top_y, width_cm, cx, side):
    w = width_cm * PX_CM
    h = w * 1.25
    return [round(((cx - w / 2) - CROPS[side][0]) * SCALE), round((top_y - y0) * SCALE), round(w * SCALE), round(h * SCALE)]


meta = {
    'width': int((x1 - x0) * SCALE),
    'height': int((y1 - y0) * SCALE),
    'dispScale': 0.5,
    'dispAmp': 8,
    'areas': {
        'front': area(800, 27, CX, 'front'),          # ±8 cm di bawah kerah depan
        'back': area(640, 30, W - CX, 'back'),        # ±7 cm di bawah kerah belakang, lebih besar
    },
}
(OUT / 'mockup.json').write_text(json.dumps(meta, indent=2))
print(json.dumps(meta))
for f in sorted(OUT.iterdir()):
    print(f'{f.name:22s} {f.stat().st_size // 1024} KB')
