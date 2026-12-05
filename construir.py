#!/usr/bin/env python3
"""Arma dist/index.html (un solo archivo para subir a Netlify).

- Junta plantilla.html con los scripts de js/.
- Convierte los dibujos de img/*.png en js/imagenes.js (data URLs).
  Nombre del archivo = id de la especie (ej: piquibrote.png).
  Opcional: <id>_espalda.png para la vista de espalda.
"""
import base64, json, os, re

RAIZ = os.path.dirname(os.path.abspath(__file__))
ORDEN = ['sprites.js', 'imagenes.js', 'datos.js', 'mapas.js', 'musica.js', 'juego.js', 'multi.js', 'dobles.js', 'animacion.js', 'personajes.js', 'vista3d.js']


def generar_imagenes():
    carpeta = os.path.join(RAIZ, 'img')
    imgs = {}
    if os.path.isdir(carpeta):
        for f in sorted(os.listdir(carpeta)):
            if f.lower().endswith('.png'):
                with open(os.path.join(carpeta, f), 'rb') as fh:
                    imgs[f[:-4]] = 'data:image/png;base64,' + base64.b64encode(fh.read()).decode()
    cuerpo = ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v)}' for k, v in imgs.items())
    with open(os.path.join(RAIZ, 'js', 'imagenes.js'), 'w', encoding='utf-8') as fh:
        fh.write("'use strict';\n// Generado por construir.py a partir de img/. No editar a mano.\n")
        fh.write('const IMAGENES = {\n' + cuerpo + ('\n' if imgs else '') + '};\n')
    return len(imgs)


def construir():
    n = generar_imagenes()
    with open(os.path.join(RAIZ, 'plantilla.html'), encoding='utf-8') as fh:
        html = fh.read()
    bloques = []
    for nombre in ORDEN:
        with open(os.path.join(RAIZ, 'js', nombre), encoding='utf-8') as fh:
            bloques.append(f'<script>\n// ===== {nombre} =====\n{fh.read()}</script>\n')
    html = re.sub(r'(<!--JS:[\w.]+-->\n)+', lambda m: ''.join(bloques), html, count=1)
    serie = construir_serie()
    with open(os.path.join(RAIZ, 'portal.html'), encoding='utf-8') as fh:
        portal = fh.read()
    # Mismo contenido en dist/ (Netlify), docs/ (GitHub Pages) y la raíz del repo.
    # index.html = portal con dos partes; juego.html = el juego; serie.html = la serie.
    for carpeta in ('dist', 'docs', ''):
        destino = os.path.join(RAIZ, carpeta)
        os.makedirs(destino, exist_ok=True)
        for nombre, contenido in (('index.html', portal), ('juego.html', html), ('serie.html', serie)):
            with open(os.path.join(destino, nombre), 'w', encoding='utf-8') as fh:
                fh.write(contenido)
    open(os.path.join(RAIZ, 'docs', '.nojekyll'), 'w').close()
    print(f'Listo: juego.html ({len(html) // 1024} KB, {n} dibujos), serie.html ({len(serie) // 1024} KB) e index.html (portal)')


ORDEN_SERIE = ['imagenes_serie.js', 'musica.js', 'arte.js', 'arte_xy.js', 'arte_anime.js', 'criaturas_img.js', 'motor.js', 'cap1.js']


def imagenes_serie():
    # Dibujos de Felipe recortados (serie/arte_felipe/<id>.png, sin los *_src) → WebP en data URLs
    from io import BytesIO
    from PIL import Image
    carpeta = os.path.join(RAIZ, 'serie', 'arte_felipe')
    datos = {}
    if os.path.isdir(carpeta):
        for f in sorted(os.listdir(carpeta)):
            if f.endswith('.png') and not f.endswith('_src.png'):
                im = Image.open(os.path.join(carpeta, f)).convert('RGBA')
                if im.height > 340:
                    im = im.resize((round(im.width * 340 / im.height), 340), Image.LANCZOS)
                buf = BytesIO(); im.save(buf, 'WEBP', quality=88, method=6)
                datos[f[:-4]] = 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode()
    with open(os.path.join(RAIZ, 'serie', 'imagenes_serie.js'), 'w', encoding='utf-8') as fh:
        fh.write("'use strict';\n// Generado por construir.py desde serie/arte_felipe/. No editar a mano.\n")
        fh.write('const IMAGENES_SERIE = ' + json.dumps(datos) + ';\n')


def construir_serie():
    imagenes_serie()
    carpeta = os.path.join(RAIZ, 'serie')
    with open(os.path.join(carpeta, 'plantilla.html'), encoding='utf-8') as fh:
        html = fh.read()
    bloques = []
    for nombre in ORDEN_SERIE:
        with open(os.path.join(carpeta, nombre), encoding='utf-8') as fh:
            bloques.append(f'<script>\n// ===== {nombre} =====\n{fh.read()}</script>\n')
    return html.replace('<!--JS-->', ''.join(bloques), 1)


if __name__ == '__main__':
    construir()
