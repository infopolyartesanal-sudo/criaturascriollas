# Pasa a img/*.png los dibujos de tools/dibujos_dic17.js:  python3 tools/dibujos_dic17.py
import base64, os
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
with sync_playwright() as p:
    nav = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pag = nav.new_page()
    for f in ('js/sprites.js', 'tools/dibujos_dic17.js'):
        pag.add_script_tag(content=open(os.path.join(R, f), encoding='utf-8').read())
    d = pag.evaluate('Object.fromEntries(Object.entries(DIBUJOS_DIC17).map(([k, v]) => [k, rasterizar(64, v).toDataURL()]))')
    for k, v in d.items():
        open(os.path.join(R, 'img', k + '.png'), 'wb').write(base64.b64decode(v.split(',')[1]))
    nav.close()
print(list(d))
