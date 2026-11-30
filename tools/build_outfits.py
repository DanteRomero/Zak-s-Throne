"""Arma src/outfits-art.js a partir de tools/outfits-sheet.png.

Herramienta de desarrollo: el juego no la necesita. Hace falta Python 3 con Pillow (pip install pillow).
Uso: python tools/build_outfits.py

La hoja tiene 6 filas (3 de ropa masculina y 3 de femenina) de 8 conjuntos, y cada conjunto tiene tres vistas:
de frente, de costado (mirando a la izquierda) y de espaldas. El script saca el fondo, achica cada vista al tamaño
de los personajes del juego, le agrega un contorno de un píxel y arma un atlas. Las vistas de costado se guardan
mirando a la derecha, que es como dibuja el juego (para la izquierda las espeja).
Los nombres y qué conjuntos se pueden separar en cabeza y ropa están en src/outfits.js.
"""
from collections import deque
from io import BytesIO
from pathlib import Path
import base64, json

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SHEET = ROOT / 'tools' / 'outfits-sheet.png'
OUT = ROOT / 'src' / 'outfits-art.js'

# Filas y grupos de la hoja (en píxeles de la imagen original de 1536 × 1024).
ROWS = [(50, 195), (196, 352), (352, 498), (548, 698), (698, 858), (858, 1006)]
GROUPS = [(0, 222), (222, 438), (438, 628), (628, 815), (815, 1000), (1000, 1182), (1182, 1358), (1358, 1536)]
BG = (19, 19, 26)
SCALE = 0.25          # 120 px de la hoja quedan en 30 px del juego (los personajes dibujados miden 29).
NECK = 79             # Del piso al mentón, en píxeles de la hoja: arriba es la cabeza; abajo, la ropa.
OUTLINE = (27, 35, 33, 255)


def background(px, x0, y0, x1, y1, th=34):
    """Fondo: lo parecido al color de fondo que se alcanza desde el borde del recuadro."""
    w, h = x1 - x0, y1 - y0
    bg = [[False] * w for _ in range(h)]
    seen = [[False] * w for _ in range(h)]
    q = deque([(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)])
    while q:
        x, y = q.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or seen[y][x]:
            continue
        seen[y][x] = True
        r, g, b = px[x0 + x, y0 + y]
        if abs(r - BG[0]) + abs(g - BG[1]) + abs(b - BG[2]) < th:
            bg[y][x] = True
            q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    return bg


def column_runs(bg, w, h):
    counts = [sum(1 for y in range(h) if not bg[y][x]) for x in range(w)]
    runs, start = [], None
    for i, v in enumerate(counts + [0]):
        if v > 2 and start is None:
            start = i
        if v <= 2 and start is not None:
            runs.append([start, i]); start = None
    merged = []
    for r in runs:  # el humo y las capas dejan huecos chicos
        if merged and r[0] - merged[-1][1] < 4:
            merged[-1][1] = r[1]
        else:
            merged.append(r)
    merged = [r for r in merged if r[1] - r[0] > 8]
    # Dos vistas pegadas (humo, armaduras anchas): se cortan por la columna con menos píxeles.
    while len(merged) < 3:
        widest = max(range(len(merged)), key=lambda i: merged[i][1] - merged[i][0])
        a, b = merged[widest]
        cut = min(range(a + 20, b - 20), key=lambda x: counts[x])
        merged[widest:widest + 1] = [[a, cut], [cut, b]]
    # Partículas sueltas: quedan las tres vistas más anchas, en orden.
    return sorted(sorted(merged, key=lambda r: r[1] - r[0])[-3:])


def extract(px, row, group):
    x0, x1 = GROUPS[group][0] + 4, GROUPS[group][1] - 4
    y0, y1 = ROWS[row]
    bg = background(px, x0, y0, x1, y1)
    w, h = x1 - x0, y1 - y0
    views = []
    for a, b in column_runs(bg, w, h):
        rows = [y for y in range(h) if any(not bg[y][x] for x in range(a, b))]
        top, bottom = min(rows), max(rows) + 1
        img = Image.new('RGBA', (b - a, bottom - top))
        p = img.load()
        for y in range(top, bottom):
            for x in range(a, b):
                if not bg[y][x]:
                    p[x - a, y - top] = px[x0 + x, y0 + y] + (255,)
        views.append(img)
    return views


def center_of(img, y0, y1):
    p, xs = img.load(), []
    for y in range(max(0, y0), min(img.size[1], y1)):
        xs += [x for x in range(img.size[0]) if p[x, y][3]]
    return (min(xs) + max(xs) + 1) / 2 if xs else img.size[0] / 2


def shrink(img):
    w, h = img.size
    small = img.convert('RGBa').resize((max(1, round(w * SCALE)), max(1, round(h * SCALE))), Image.BOX).convert('RGBA')
    p = small.load()
    for y in range(small.size[1]):
        for x in range(small.size[0]):
            r, g, b, a = p[x, y]
            p[x, y] = (r, g, b, 255) if a >= 115 else (0, 0, 0, 0)
    # Contorno de un píxel, como el de los personajes dibujados.
    out = Image.new('RGBA', (small.size[0] + 2, small.size[1] + 2))
    out.alpha_composite(small, (1, 1))
    q, solid = out.load(), small.load()
    for y in range(out.size[1]):
        for x in range(out.size[0]):
            if q[x, y][3]:
                continue
            near = any(0 <= x - 1 + dx < small.size[0] and 0 <= y - 1 + dy < small.size[1] and solid[x - 1 + dx, y - 1 + dy][3]
                       for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            if near:
                q[x, y] = OUTLINE
    return out


def main():
    sheet = Image.open(SHEET).convert('RGB')
    px = sheet.load()
    pieces = {}
    for row in range(len(ROWS)):
        for group in range(len(GROUPS)):
            front, side, back = extract(px, row, group)
            side = side.transpose(Image.FLIP_LEFT_RIGHT)
            entry = {}
            for name, big in (('front', front), ('side', side), ('back', back)):
                h = big.size[1]
                feet = center_of(big, h - 6, h)                       # centro de los pies
                neck = center_of(big, h - NECK - 4, h - NECK + 4)     # centro del mentón
                small = shrink(big)
                entry[name] = {'img': small, 'ax': round(feet * SCALE) + 1, 'nx': round(neck * SCALE) + 1}
            pieces[f'{row}{group}'] = entry
    # Atlas: una fila por conjunto, con sus tres vistas.
    width = max(sum(v['img'].size[0] + 1 for v in e.values()) for e in pieces.values())
    heights = {k: max(v['img'].size[1] for v in e.values()) for k, e in pieces.items()}
    atlas = Image.new('RGBA', (width, sum(heights.values()) + len(heights)))
    meta, y = {}, 0
    for key, entry in pieces.items():
        x, meta[key] = 0, {}
        for name, v in entry.items():
            w, h = v['img'].size
            atlas.alpha_composite(v['img'], (x, y))
            # [x, y, ancho, alto, centro de los pies, centro del mentón]
            meta[key][name] = [x, y, w, h, v['ax'], v['nx']]
            x += w + 1
        y += heights[key] + 1
    buffer = BytesIO()
    atlas.save(buffer, 'PNG', optimize=True)
    data = base64.b64encode(buffer.getvalue()).decode()
    neck = round(NECK * SCALE) + 1
    OUT.write_text(
        '/* Generado por tools/build_outfits.py a partir de tools/outfits-sheet.png: no lo edites a mano. */\n'
        "(function () {\n'use strict';\nconst Z = window.Zak = window.Zak || {};\n"
        f'// Del piso al mentón, en píxeles del juego. Cada vista: [x, y, ancho, alto, centro de los pies, centro del mentón].\n'
        f'Z.OUTFIT_ART = {{ neck: {neck}, pieces: {json.dumps(meta, separators=(",", ":"))},\n'
        f'  atlas: "data:image/png;base64,{data}" }};\n}})();\n', encoding='utf-8')
    print(f'{OUT.relative_to(ROOT)}: {len(pieces)} conjuntos, atlas de {atlas.size[0]}×{atlas.size[1]}, {len(data) // 1024} KB')


if __name__ == '__main__':
    main()
