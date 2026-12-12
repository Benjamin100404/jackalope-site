"""
Converte as 3 camadas enviadas em bg.png, midground.png e foreground.png,
removendo o padrão quadriculado (checkerboard) cinza/branco do centro com
transparência real (RGBA) e descontaminação de bordas.
"""
import os
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UP = r"C:\Users\igor\.gemini\antigravity\brain\b101ae77-727d-43f8-acc6-5e5f53a62055\.user_uploaded"

BG_SRC = os.path.join(UP, "media_1796550233848_79da730e.jpg")
MID_SRC = os.path.join(UP, "media_1796550233859_5197150f.jpg")
FG_SRC = os.path.join(UP, "media_1796550233864_56e4c68a.jpg")


def remove_checkerboard(src_path, dst_path):
    im = Image.open(src_path).convert("RGB")
    arr = np.asarray(im, dtype=np.float32)
    H, W, _ = arr.shape
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]

    # Checkerboard é cinza/branco neutro e claro (baixa saturação, alta luminância)
    maxc = np.maximum(np.maximum(r, g), b)
    minc = np.minimum(np.minimum(r, g), b)
    chroma = maxc - minc
    lum = 0.299 * r + 0.587 * g + 0.114 * b

    # Candidatos a fundo quadriculado (inclui pixels anti-aliased levemente neutros)
    is_neutral_bg = (chroma < 22) & (lum > 125)

    # Flood-fill a partir do centro + frestas neutras claras conectadas ou isoladas entre folhas
    # Primeiro: flood-fill conectado a partir do grande vazio central
    visited = np.zeros((H, W), dtype=bool)
    q = deque()
    for sx in (W // 2, W // 2 - 40, W // 2 + 40):
        for sy in (H // 2, H // 4, 3 * H // 4):
            if is_neutral_bg[sy, sx] and not visited[sy, sx]:
                visited[sy, sx] = True
                q.append((sy, sx))

    while q:
        y, x = q.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < H and 0 <= nx < W and not visited[ny, nx] and is_neutral_bg[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))

    # Também pega pequenos buracos de checkerboard presos entre folhas (muito neutros e claros)
    # restringindo a regiões muito neutras (chroma < 14 e lum > 142) para não apagar vaga-lumes/folhas
    strict_holes = (chroma < 14) & (lum > 142)
    bg_mask = visited | strict_holes

    # Expande 1px para remover halo cinza nas bordas e suaviza alpha
    fg_alpha = (~bg_mask).astype(np.float32)
    # Leve erosão + blur suave para borda anti-aliased limpa
    a_img = Image.fromarray((fg_alpha * 255).astype(np.uint8))
    a_eroded = np.asarray(a_img.filter(ImageFilter.MinFilter(3)), dtype=np.float32) / 255.0
    a_soft = np.asarray(a_img.filter(ImageFilter.GaussianBlur(0.8)), dtype=np.float32) / 255.0
    alpha = np.clip(a_soft * 0.55 + a_eroded * 0.45, 0.0, 1.0)
    alpha[bg_mask] = 0.0

    # Descontaminação de cor nas bordas semitransparentes: substitui RGB misturado com cinza
    # pela cor do pixel de folhagem opaco mais próximo (via blur ponderado do foreground)
    solid = (alpha > 0.85).astype(np.float32)
    def blur_ch(ch):
        return np.asarray(Image.fromarray(np.clip(ch, 0, 255).astype(np.uint8))
                          .filter(ImageFilter.GaussianBlur(4)), dtype=np.float32)
    den = blur_ch(solid * 255.0) / 255.0
    clean_rgb = np.dstack([blur_ch(arr[..., c] * solid) / np.maximum(den, 0.05) for c in range(3)])
    edge = (alpha > 0.0) & (alpha < 0.92)
    out_rgb = arr.copy()
    out_rgb[edge] = clean_rgb[edge]

    rgba = np.dstack([np.clip(out_rgb, 0, 255).astype(np.uint8), (alpha * 255).astype(np.uint8)])
    Image.fromarray(rgba, "RGBA").save(dst_path, optimize=True)
    print(f"ok {os.path.basename(dst_path)} {im.size} opaque={solid.mean()*100:.1f}%")


# 1. bg.png (fundo opaco original, sem perda)
bg = Image.open(BG_SRC).convert("RGB")
bg.save(os.path.join(ROOT, "bg.png"), optimize=True)
print(f"ok bg.png {bg.size}")

# 2. midground.png e foreground.png (RGBA transparente)
remove_checkerboard(MID_SRC, os.path.join(ROOT, "midground.png"))
remove_checkerboard(FG_SRC, os.path.join(ROOT, "foreground.png"))
