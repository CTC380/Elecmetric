"""Browser check for Surface Area Mode 05 (needs: pip install playwright; playwright install chromium). Run from the Elecmetric folder."""
from playwright.sync_api import sync_playwright
import os
errs = []
U = 'file://' + os.path.abspath('calculators/composite-solid-surface-area/index.html')
with sync_playwright() as p:
    b = p.chromium.launch()
    for vp in ({'width': 1280, 'height': 900}, {'width': 390, 'height': 800}):
        pg = b.new_page(viewport=vp); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(U); pg.wait_for_selector('.sa-tile')
        t = lambda s: pg.inner_text(s).replace('\n', ' | ')
        print(vp['width'], t('#cs-out .sa-tiles'), '| overflowX', pg.evaluate('document.documentElement.scrollWidth>innerWidth'))
        if vp['width'] == 1280:
            pg.select_option('#cs-preset', 'shaft'); pg.wait_for_timeout(200); print('shaft:', t('#cs-out .sa-tiles')); print(' joints:', t('#cs-comp table').replace(' | ', ' ')[:160])
            pg.uncheck('#cs-s-T'); print('no top face:', t('#cs-out .sa-tiles').split(' | ')[0])
            pg.select_option('#cs-preset', 'silo'); print('silo:', t('#cs-out .sa-tiles').split(' | ')[0])
            pg.click('[data-act="add"]'); print('add empty row err:', pg.inner_text('#cs-err'))
            pg.fill('#cs-v-3-H', '2'); pg.wait_for_timeout(300); print('on a dome err:', pg.inner_text('#cs-err'))
            pg.click('[data-del="3"]'); pg.wait_for_timeout(200); print('removed:', pg.inner_text('#cs-err') or 'ok', t('#cs-out .sa-tiles').split(' | ')[0])
            pg.select_option('#cs-t-1', 'cone-up'); pg.wait_for_timeout(200); print('cone-up in middle err:', pg.inner_text('#cs-err'))
            pg.click('[data-mode="boss"]'); pg.wait_for_timeout(200); print('boss:', t('#cs-out .sa-tiles'))
            pg.fill('#cs-b-n', '3'); pg.wait_for_timeout(300); print('3 bosses:', t('#cs-out .sa-tiles').split(' | ')[0])
            pg.select_option('#cs-face', 'front'); print('front face:', t('#cs-out .sa-tiles').split(' | ')[0])
            pg.click('[data-mode="cutout"]'); pg.wait_for_timeout(200); print('cutout:', t('#cs-out .sa-tiles'))
            pg.select_option('#cs-depth', 'blind'); pg.select_option('#cs-shape', 'rect'); pg.fill('#cs-b-dp', '2'); pg.fill('#cs-b-a', '2'); pg.fill('#cs-b-b', '3'); pg.wait_for_timeout(300); print('blind rect:', t('#cs-out .sa-tiles').split(' | ')[0])
            pg.fill('#cs-b-dp', '9'); pg.wait_for_timeout(300); print('too deep:', pg.inner_text('#cs-err'))
            pg.click('[data-mode="stack"]'); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/cs_desk.png')
        else: pg.screenshot(path='/tmp/cs_mob.png')
    b.close()
print('ERRORS', errs)
