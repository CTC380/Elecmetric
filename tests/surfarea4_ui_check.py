"""Browser check for Surface Area Mode 04 (needs: pip install playwright; playwright install chromium). Run from the Elecmetric folder."""
from playwright.sync_api import sync_playwright
import os
errs = []
U = 'file://' + os.path.abspath('calculators/hollow-object-surface-area/index.html')
with sync_playwright() as p:
    b = p.chromium.launch()
    for vp in ({'width': 1280, 'height': 900}, {'width': 390, 'height': 800}):
        pg = b.new_page(viewport=vp); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(U); pg.wait_for_selector('.sa-tile')
        t = lambda s: pg.inner_text(s).replace('\n', ' | ')
        print(vp['width'], t('#ho-out .sa-tiles'), '| overflowX', pg.evaluate('document.documentElement.scrollWidth>innerWidth'))
        if vp['width'] == 1280:
            pg.select_option('#ho-o-endA', 'capped'); print('capped A:', t('#ho-out .sa-tiles'))
            pg.select_option('#ho-o-wall', 'r'); pg.fill('#ho-v-r', '4'); pg.wait_for_timeout(300); print('inner radius mode:', t('#ho-out .sa-tiles'))
            for sid in ('annular', 'sphere', 'concentric', 'box'):
                pg.click('[data-shape="%s"]' % sid); pg.wait_for_timeout(100); print(sid, t('#ho-out .sa-tiles'), '| svg paths', pg.evaluate('document.querySelectorAll("#ho-section path, #ho-section circle").length'))
            pg.click('[data-shape="annular"]'); pg.fill('#ho-v-n', '0'); pg.wait_for_timeout(400); print('holes off, d field present:', pg.locator('#ho-v-d').count(), t('#ho-out .sa-tiles'))
            pg.fill('#ho-v-n', '5'); pg.wait_for_timeout(400); print('holes on, d field present:', pg.locator('#ho-v-d').count())
            pg.click('[data-shape="sphere"]'); pg.select_option('#ho-o-form', 'half'); pg.wait_for_timeout(200); print('half:', t('#ho-out .sa-tiles'))
            pg.click('[data-shape="box"]'); pg.select_option('#ho-o-cfg', 'tube-l'); pg.wait_for_timeout(200); print('tube-l:', t('#ho-out .sa-tiles'))
            pg.fill('#ho-v-t', '3'); pg.wait_for_timeout(300); print('err:', pg.inner_text('#ho-err'))
            pg.click('[data-shape="concentric"]'); pg.screenshot(path='/tmp/ho_desk.png')
        else: pg.screenshot(path='/tmp/ho_mob.png')
    b.close()
print('ERRORS', errs)
