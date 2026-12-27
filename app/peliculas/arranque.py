"""
Hace las pantallas de arranque del iPhone (lo que se ve al abrir la app instalada, antes de que cargue): la V
sobre el negro de la app, a la medida exacta de cada pantalla. Uso: python3 peliculas/arranque.py <fotograma.png>
Imprime las líneas que van en index.html.
"""
import sys
from pathlib import Path
from PIL import Image

# ancho, alto y densidad de cada iPhone en vertical
SCREENS = [
    (440, 956, 3), (430, 932, 3), (428, 926, 3), (420, 912, 3), (414, 896, 3), (414, 896, 2),
    (402, 874, 3), (393, 852, 3), (390, 844, 3), (375, 812, 3), (375, 667, 2),
]
BLACK = (10, 6, 7)
out = Path(__file__).parent.parent / 'public' / 'arranque'
out.mkdir(exist_ok=True)
film = Image.open(sys.argv[1]).convert('RGB')
for w, h, d in SCREENS:
    page = Image.new('RGB', (w * d, h * d), BLACK)
    wide = round(w * d * 0.92)
    art = film.resize((wide, round(wide * film.height / film.width)), Image.LANCZOS)
    page.paste(art, ((w * d - wide) // 2, (h * d - art.height) // 2))
    name = f'{w * d}x{h * d}.png'
    page.quantize(96, method=Image.Quantize.MAXCOVERAGE, dither=Image.Dither.FLOYDSTEINBERG).save(
        out / name, optimize=True
    )
    print(
        f'    <link rel="apple-touch-startup-image" href="arranque/{name}" '
        f'media="(device-width: {w}px) and (device-height: {h}px) and (-webkit-device-pixel-ratio: {d})" />'
    )
