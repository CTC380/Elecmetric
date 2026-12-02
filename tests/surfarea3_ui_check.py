"""Browser check for Surface Area Mode 03 (needs: pip install playwright; playwright install chromium). Run from the Elecmetric folder."""
from playwright.sync_api import sync_playwright
import os
errs = []
U = 'file://' + os.path.abspath('calculators/open-closed-container-surface-area/index.html')
with sync_playwright() as p:
    b = p.chromium.launch()
    for vp in ({'width': 1280, 'height': 900}, {'width': 390, 'height': 800}):
        pg = b.new_page(viewport=vp); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(U); pg.wait_for_selector('.sa-tile')
        t = lambda s: pg.inner_text(s).replace('\n', ' | ')
        print(vp['width'], t('#oc-out .sa-tiles'), '| overflowX', pg.evaluate('document.documentElement.scrollWidth>innerWidth'))
        if vp['width'] == 1280:
            print('says:', pg.inner_text('#oc-says'))
            pg.select_option('#oc-preset', 'closed'); print('closed:', t('#oc-out .sa-tiles'))
            pg.select_option('#oc-preset', 'pipe'); print('pipe:', t('#oc-out .sa-tiles'))
            pg.uncheck('[data-f="shell"]'); pg.check('[data-f="e1"]'); print('custom preset =', pg.input_value('#oc-preset'), t('#oc-out .sa-tiles'))
            pg.select_option('#oc-preset', 'open-top'); pg.fill('#oc-t', '0.5'); pg.wait_for_timeout(300); print('thick:', t('#oc-out .sa-tiles'))
            pg.click('[data-q="boundary"]'); print(pg.inner_text('#oc-says'))
            pg.fill('#oc-fill', '60'); pg.wait_for_timeout(300); pg.click('[data-q="wetted"]'); print('wetted:', pg.inner_text('#oc-says')[:120], '|', t('#oc-out .sa-tiles'))
            pg.select_option('#oc-o-orient', 'horizontal'); pg.wait_for_timeout(200); print('horizontal:', pg.input_value('#oc-preset'), t('#oc-out .sa-tiles'), '|', pg.inner_text('label[for="oc-v-h"]'))
            pg.click('[data-shape="rectangular"]'); print('rect:', t('#oc-out .sa-tiles'))
            pg.click('[data-shape="hemisphere"]'); print('bowl:', pg.is_hidden('#oc-wall'), t('#oc-out .sa-tiles'))
            pg.click('[data-shape="cylinder"]'); pg.fill('#oc-v-r', '-2'); pg.wait_for_timeout(300); print('err:', pg.inner_text('#oc-err'))
            pg.screenshot(path='/tmp/oc_desk.png')
        else: pg.screenshot(path='/tmp/oc_mob.png')
    b.close()
print('ERRORS', errs)
