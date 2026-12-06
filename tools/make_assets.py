"""
Gera as texturas da floresta a partir da imagem de referência (assets/reference.jpg).
Uso:  python tools/make_assets.py      (requer: pip install numpy pillow)
Saída: assets/forest/*.jpg|png

Estratégia: as CORES/TEXTURAS vêm da foto de referência; as SILHUETAS (máscaras
alpha de folhas, samambaias) são desenhadas proceduralmente, garantindo recortes
orgânicos sem bordas retangulares.
"""
import math
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets", "reference.jpg")
OUT = os.path.join(ROOT, "assets", "forest")
os.makedirs(OUT, exist_ok=True)

img = Image.open(SRC).convert("RGB")
W, H = img.size


def remove_fireflies(im):
    """Apaga os vaga-lumes da foto (serão recriados em 3D) via inpainting por blur normalizado."""
    a = np.asarray(im, np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    lum = 0.3 * r + 0.59 * g + 0.11 * b
    local = np.asarray(Image.fromarray(lum.astype(np.uint8)).filter(ImageFilter.GaussianBlur(25)), np.float32)
    cand = ((r - b > 40) & (r > 0.85 * g) & (lum - local > 16)).astype(np.uint8) * 255
    # abertura morfológica: mantém só pontos redondos (vaga-lumes), descarta folhas finas
    yellow = Image.fromarray(cand).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.MaxFilter(9))
    m = yellow.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(6))
    m = np.clip(np.asarray(m, np.float32) / 255.0 * 2.5, 0, 1)
    keep = 1 - m
    blur = lambda x: np.asarray(Image.fromarray(np.clip(x, 0, 255).astype(np.uint8))
                                .filter(ImageFilter.GaussianBlur(22)), np.float32)
    num = np.dstack([blur(a[..., c] * keep) for c in range(3)])
    den = blur(keep * 255)[..., None] / 255.0
    fill = num / np.maximum(den, 0.05)
    out = a * keep[..., None] + fill * m[..., None]
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


img_raw = img
img = remove_fireflies(img)
S = W / 2000.0  # coordenadas abaixo estão na escala 2000px de largura
FOG = np.array([7, 12, 9], dtype=np.float32)


def crop(x0, y0, x1, y1):
    return img.crop((int(x0 * S), int(y0 * S), int(x1 * S), int(y1 * S)))


def value_noise(w, h, cells, seed):
    r = np.random.default_rng(seed)
    small = Image.fromarray((r.random((cells[1], cells[0])) * 255).astype(np.uint8))
    return np.asarray(small.resize((w, h), Image.BICUBIC), dtype=np.float32) / 255.0


def fbm(w, h, seed, base=4, octaves=4, aspect=None):
    acc = np.zeros((h, w), np.float32)
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        cx = base * (2 ** o)
        cy = max(2, int(cx * (aspect if aspect else h / w)))
        acc += value_noise(w, h, (cx, cy), seed + o) * amp
        tot += amp
        amp *= 0.5
    return acc / tot


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def save_rgba(rgb, alpha, name):
    rgb = np.clip(rgb, 0, 255).astype(np.uint8)
    a = (np.clip(alpha, 0, 1) * 255).astype(np.uint8)
    out = Image.fromarray(np.dstack([rgb, a]), "RGBA")
    out.save(os.path.join(OUT, name), optimize=True)
    print("ok", name, out.size)


def ellipse_poly(cx, cy, rx, ry, ang, n=10):
    ca, sa = math.cos(ang), math.sin(ang)
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x, y = math.cos(t) * rx, math.sin(t) * ry
        pts.append((cx + x * ca - y * sa, cy + x * sa + y * ca))
    return pts


# ---------------------------------------------------------------- backdrop
bd = img.resize((2048, int(2048 * H / W)), Image.LANCZOS)
arr = np.asarray(bd, dtype=np.float32)
h = arr.shape[0]
y = np.linspace(0, 1, h)[:, None, None]
k = smoothstep(0.50, 0.66, y)          # funde o chão da imagem com a névoa
arr = arr * 0.8 * (1 - k) + FOG * k
Image.fromarray(arr.astype(np.uint8)).save(os.path.join(OUT, "backdrop.jpg"), quality=86)
print("ok backdrop.jpg")

# ---------------------------------------------------------------- bark
# Cor por linha amostrada do centro dos troncos reais + fibras verticais procedurais.
def bark(column_box, name, seed, gain):
    col = crop(*column_box).resize((1, 1024), Image.LANCZOS)
    colv = np.asarray(col, dtype=np.float32)[:, 0, :]  # (1024, 3)
    # suaviza p/ eliminar vaga-lumes eventuais
    colv = np.asarray(Image.fromarray(colv[:, None, :].astype(np.uint8))
                      .filter(ImageFilter.GaussianBlur(18)), np.float32)[:, 0, :]
    w, hh = 256, 1024
    fib = fbm(w, hh, seed, base=24, octaves=4, aspect=0.08)       # fibras longas verticais
    knots = fbm(w, hh, seed + 50, base=6, octaves=3)
    moss = smoothstep(0.66, 0.85, fbm(w, hh, seed + 90, base=3, octaves=3)) * 0.5
    shade = 0.55 + 0.8 * fib * (0.75 + 0.5 * knots)
    rgb = colv[:, None, :] * shade[..., None] * gain
    moss_col = np.array([70, 92, 45], np.float32)
    rgb = rgb * (1 - moss[..., None] * 0.6) + moss_col * moss[..., None] * 0.6
    Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).save(os.path.join(OUT, name), quality=88)
    print("ok", name)


bark((1262, 120, 1272, 700), "bark1.jpg", 101, 1.15)   # tronco claro (direita)
bark((1825, 120, 1840, 760), "bark2.jpg", 202, 2.2)    # tronco escuro (direita)
bark((495, 120, 505, 540), "bark3.jpg", 303, 1.9)      # tronco grande (esquerda)

# ---------------------------------------------------------------- moss ground
m = crop(1360, 840, 1760, 990).resize((512, 512), Image.LANCZOS)
m = ImageEnhance.Brightness(m).enhance(1.15)
m.save(os.path.join(OUT, "moss.jpg"), quality=88)
print("ok moss.jpg")

# ---------------------------------------------------------------- foliage (galhos com folhas)
def foliage(box, name, seed, size=(1024, 768), leaves=2600, tint=1.0):
    rnd = np.random.default_rng(seed)
    w, hh = size
    photo = np.asarray(crop(*box).resize(size, Image.LANCZOS), np.float32) * tint
    mask = Image.new("L", size, 0)
    shade = Image.new("L", size, 128)
    dm, ds = ImageDraw.Draw(mask), ImageDraw.Draw(shade)
    branch = Image.new("L", size, 0)
    db = ImageDraw.Draw(branch)

    # ramos principais saindo de um lado e se dividindo
    tips = []
    side = rnd.choice([-1, 1])
    for b in range(5):
        x, yv = (0 if side < 0 else w), hh * (0.35 + 0.4 * rnd.random())
        ang = (0 if side < 0 else math.pi) + rnd.normal(0, 0.35) - 0.25 * (yv / hh - 0.3)
        width = 9
        for step in range(40):
            nx, ny = x + math.cos(ang) * 22, yv + math.sin(ang) * 22
            db.line([(x, yv), (nx, ny)], fill=255, width=max(1, int(width)))
            x, yv = nx, ny
            ang += rnd.normal(0, 0.12)
            width *= 0.95
            tips.append((x, yv))
            if rnd.random() < 0.18:  # galho secundário
                a2 = ang + rnd.choice([-1, 1]) * (0.5 + rnd.random() * 0.6)
                x2, y2, w2 = x, yv, width * 0.7
                for s2 in range(12):
                    nx2, ny2 = x2 + math.cos(a2) * 16, y2 + math.sin(a2) * 16
                    db.line([(x2, y2), (nx2, ny2)], fill=255, width=max(1, int(w2)))
                    x2, y2 = nx2, ny2
                    a2 += rnd.normal(0, 0.15)
                    w2 *= 0.9
                    tips.append((x2, y2))
            if not (-40 < x < w + 40 and -40 < yv < hh + 40):
                break

    tips = np.array(tips)
    for _ in range(leaves):
        tx, ty = tips[rnd.integers(len(tips))]
        cx, cy = tx + rnd.normal(0, 26), ty + rnd.normal(0, 22) + 8
        if not (0 < cx < w and 0 < cy < hh):
            continue
        L = rnd.uniform(9, 17)
        ang = rnd.uniform(0, math.pi) + 0.6
        poly = ellipse_poly(cx, cy, L, L * 0.45, ang)
        dm.polygon(poly, fill=255)
        ds.polygon(poly, fill=int(np.clip(rnd.normal(140, 35), 50, 230)))

    # bordas suaves do card (nunca retangular)
    yy, xx = np.mgrid[0:hh, 0:w].astype(np.float32)
    edge = (smoothstep(0, 0.08, xx / w) * smoothstep(1, 0.92, xx / w) *
            smoothstep(0, 0.08, yy / hh) * smoothstep(1, 0.92, yy / hh))

    m = np.asarray(mask.filter(ImageFilter.GaussianBlur(0.8)), np.float32) / 255.0
    sh = np.asarray(shade.filter(ImageFilter.GaussianBlur(0.6)), np.float32) / 128.0
    br = np.asarray(branch.filter(ImageFilter.GaussianBlur(0.8)), np.float32) / 255.0

    leaf_rgb = photo * sh[..., None]
    branch_rgb = np.array([34, 30, 22], np.float32)
    rgb = leaf_rgb * m[..., None] + branch_rgb * (br * (1 - m))[..., None]
    alpha = np.maximum(m, br) * edge
    rgb = np.where(alpha[..., None] > 0.001, rgb / np.maximum(np.maximum(m, br), 1e-3)[..., None], 0)
    save_rgba(rgb, alpha, name)


foliage((560, 130, 1000, 470), "foliage1.png", 11, tint=1.0)
foliage((1080, 60, 1500, 380), "foliage2.png", 23, tint=0.9)
foliage((0, 420, 430, 620), "foliage3.png", 37, tint=1.6)

# ---------------------------------------------------------------- undergrowth (samambaias/musgo)
def under(box, name, seed, size=(1024, 384), fronds=70, blades=260, gain=1.25):
    rnd = np.random.default_rng(seed)
    w, hh = size
    photo = np.asarray(crop(*box).resize(size, Image.LANCZOS), np.float32) * gain
    mask = Image.new("L", size, 0)
    shade = Image.new("L", size, 128)
    dm, ds = ImageDraw.Draw(mask), ImageDraw.Draw(shade)

    # base de musgo irregular
    base = 0.72 + fbm(w, 1, seed, base=12, octaves=3)[0] * 0.18
    for x in range(w):
        dm.line([(x, int(base[x] * hh)), (x, hh)], fill=255)

    # folhas de grama
    for _ in range(blades):
        x0 = rnd.uniform(0.05, 0.95) * w
        y0 = hh * rnd.uniform(0.8, 0.95)
        L = hh * rnd.uniform(0.15, 0.5)
        lean = rnd.normal(0, 0.35)
        x1, y1 = x0 + math.sin(lean) * L, y0 - math.cos(lean) * L
        wb = rnd.uniform(2, 5)
        poly = [(x0 - wb, y0), (x0 + wb, y0), (x1, y1)]
        dm.polygon(poly, fill=255)
        ds.polygon(poly, fill=int(np.clip(rnd.normal(150, 30), 60, 230)))

    # frondes de samambaia (arcos com folíolos)
    for _ in range(fronds):
        x, yv = rnd.uniform(0.08, 0.92) * w, hh * rnd.uniform(0.82, 0.95)
        ang = -math.pi / 2 + rnd.normal(0, 0.7)
        L = rnd.uniform(0.35, 0.8) * hh
        steps = 16
        seg = L / steps
        bend = rnd.choice([-1, 1]) * rnd.uniform(0.04, 0.1)
        tone = int(np.clip(rnd.normal(150, 30), 70, 230))
        for i in range(steps):
            nx, ny = x + math.cos(ang) * seg, yv + math.sin(ang) * seg
            dm.line([(x, yv), (nx, ny)], fill=255, width=2)
            lf = (1 - i / steps) * seg * 1.6 + 2
            for sgn in (-1, 1):
                a2 = ang + sgn * 1.1
                cx, cy = nx + math.cos(a2) * lf * 0.55, ny + math.sin(a2) * lf * 0.55
                poly = ellipse_poly(cx, cy, lf * 0.6, lf * 0.22, a2, 8)
                dm.polygon(poly, fill=255)
                ds.polygon(poly, fill=tone)
            x, yv = nx, ny
            ang += bend

    yy, xx = np.mgrid[0:hh, 0:w].astype(np.float32)
    edge = smoothstep(0, 0.1, xx / w) * smoothstep(1, 0.9, xx / w) * smoothstep(1, 0.93, yy / hh)
    m = np.asarray(mask.filter(ImageFilter.GaussianBlur(0.7)), np.float32) / 255.0
    sh = np.asarray(shade.filter(ImageFilter.GaussianBlur(0.6)), np.float32) / 128.0
    # escurece levemente a base (oclusão)
    ao = 0.55 + 0.45 * smoothstep(1.0, 0.6, yy / hh)
    rgb = photo * sh[..., None] * ao[..., None]
    save_rgba(rgb, m * edge, name)


under((1360, 840, 1760, 990), "fern1.png", 51, gain=1.35)
under((1330, 760, 1560, 880), "fern2.png", 63, gain=1.2)
under((560, 700, 760, 790), "fern3.png", 77, gain=1.3)

# ---------------------------------------------------------------- light ray
w, hh = 128, 512
yy, xx = np.mgrid[0:hh, 0:w].astype(np.float32)
gx = np.exp(-(((xx / w) - 0.5) / 0.22) ** 2)
gy = smoothstep(0.0, 0.25, yy / hh) * smoothstep(1.0, 0.55, yy / hh)
ray = np.zeros((hh, w, 4), np.uint8)
ray[..., 0], ray[..., 1], ray[..., 2] = 220, 255, 190
ray[..., 3] = (gx * gy * 255).astype(np.uint8)
Image.fromarray(ray, "RGBA").save(os.path.join(OUT, "ray.png"), optimize=True)
print("ok ray.png")
