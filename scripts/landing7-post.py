# Pasa a WebP las capturas de landing7-shots.cjs, a pantalla completa (16:9): sin recortar, aclarar ni reencuadrar.
# De exploracion-N y extraccion-N, copia antes la toma elegida a exploracion.png y extraccion.png.
# Uso: python3 scripts/landing7-post.py [origen] [destino]
import sys
from PIL import Image
src = sys.argv[1] if len(sys.argv) > 1 else '/tmp/l9'
dst = sys.argv[2] if len(sys.argv) > 2 else 'public/screenshots/landing'
SHOTS = {'exploracion': 'exploracion', 'combate': 'combate', 'botin': 'botin', 'extraccion': 'extraccion', 'inventario': 'inventario', 'misiones': 'misiones', 'oficios': 'oficios-niveles', 'bastion': 'bastion-mapa'}
for n, f in SHOTS.items():
    im = Image.open(f'{src}/{f}.png').convert('RGB')
    assert im.size == (1920, 1080), f'{f}: {im.size}'
    im.save(f'{dst}/l7-{n}.webp', quality=86, method=6)
    im.resize((800, 450), Image.LANCZOS).save(f'{dst}/l7-{n}-s.webp', quality=88, method=6)
    print(n)
