# Recorta los 12 cuadros de la abuela zombi (arte/abuela_original.webp) y arma la hoja
# public/assets/personajes/abuela.png: fondo transparente, pies abajo y cabeza centrada.
from PIL import Image, ImageDraw
import numpy as np


def etiquetar(mascara, diagonal):
    # Agrupa los píxeles pegados entre sí y les pone un número a cada grupo.
    alto, ancho = mascara.shape
    etq = np.zeros(mascara.shape, int)
    vecinos = [(1, 0), (-1, 0), (0, 1), (0, -1)]
    if diagonal:
        vecinos += [(1, 1), (1, -1), (-1, 1), (-1, -1)]
    n = 0
    for y, x in zip(*np.nonzero(mascara)):
        if etq[y, x]:
            continue
        n += 1
        etq[y, x] = n
        pila = [(y, x)]
        while pila:
            cy, cx = pila.pop()
            for dy, dx in vecinos:
                v, u = cy + dy, cx + dx
                if 0 <= v < alto and 0 <= u < ancho and mascara[v, u] and not etq[v, u]:
                    etq[v, u] = n
                    pila.append((v, u))
    return etq, n

im = Image.open('arte/abuela_original.webp').convert('RGB')
a = np.array(im).astype(int)
claro = (a.min(axis=2) > 232)
# Solo es fondo lo blanco que toca el borde (así los ojos blancos se conservan).
etq, _ = etiquetar(claro, False)
borde = set(np.unique(np.concatenate([etq[0], etq[-1], etq[:, 0], etq[:, -1]]))) - {0}
opaco = ~np.isin(etq, list(borde))
H, W = opaco.shape
# Huecos blancos encerrados (entre las piernas, dentro del rosario). Los ojos no se tocan.
huecos, m = etiquetar((a.min(axis=2) > 243) & opaco, False)
for i in range(1, m + 1):
    ys, xs = np.nonzero(huecos == i)
    alto_en_celda = ys.min() % (H // 3)
    if len(ys) > 12 and alto_en_celda > 130:
        opaco[ys, xs] = False
# Quitar el borde blanquecino que queda alrededor.
for _ in range(2):
    vecino = np.zeros_like(opaco)
    for eje, paso in [(0, 1), (0, -1), (1, 1), (1, -1)]:
        vecino |= ~np.roll(opaco, paso, axis=eje)
    opaco &= ~(vecino & (a.min(axis=2) > 175))
piezas, n = etiquetar(opaco, True)
celdas = {}
for i in range(1, n + 1):
    ys, xs = np.nonzero(piezas == i)
    if len(ys) < 6:  # motitas sueltas
        continue
    cy, cx = (ys.min() + ys.max()) / 2, (xs.min() + xs.max()) / 2
    celdas.setdefault((int(cy / (H / 3)), int(cx / (W / 4))), []).append(i)
rgba = np.dstack([np.array(im), np.where(opaco, 255, 0).astype(np.uint8)])
cuadros = []
for f in range(3):
    for c in range(4):
        mascara = np.isin(piezas, celdas[(f, c)])
        ys, xs = np.nonzero(mascara)
        # Centro de la cabeza: el pelo rojizo de la parte de arriba.
        r, g, b = a[..., 0], a[..., 1], a[..., 2]
        pelo = mascara & (r > 90) & (r > g * 1.6) & (r > b * 1.4) & (np.arange(H)[:, None] < ys.min() + 90)
        centro = int(np.median(np.nonzero(pelo)[1]))
        recorte = rgba.copy()
        recorte[~mascara] = 0
        cuadros.append((Image.fromarray(recorte[ys.min():ys.max() + 1, xs.min():xs.max() + 1]), centro - xs.min()))
medio = max(max(x, c.width - x) for c, x in cuadros) + 2
ancho, alto = medio * 2, max(c.height for c, _ in cuadros) + 4
hoja = Image.new('RGBA', (ancho * 4, alto * 3))
for i, (c, x) in enumerate(cuadros):
    hoja.paste(c, ((i % 4) * ancho + medio - x, (i // 4) * alto + alto - 2 - c.height))
hoja.save('public/assets/personajes/abuela.png')
print(ancho, alto)
