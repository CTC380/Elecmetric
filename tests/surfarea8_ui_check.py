"""Browser check for Surface Area Mode 08 (needs: pip install playwright; playwright install chromium). Run from the Elecmetric folder."""
from playwright.sync_api import sync_playwright
import os
errs = []
U = 'file://' + os.path.abspath('calculators/engineering-surface-analysis/index.html')
with sync_playwright() as p:
    b = p.chromium.launch()
    for vp in ({'width': 1280, 'height': 900}, {'width': 390, 'height': 800}):
        pg = b.new_page(viewport=vp); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(U); pg.wait_for_selector('.sa-tile')
        t = lambda s: pg.inner_text(s).replace('\n', ' | ')
        print(vp['width'], t('#en-out .sa-tiles'), '| overflowX', pg.evaluate('document.documentElement.scrollWidth>innerWidth'))
        if vp['width'] == 1280:
            print('coat note:', t('#en-coat .en-coatout')[:80]); pg.fill('#en-c-cov', '8'); pg.fill('#en-c-eff', '75'); pg.fill('#en-c-waste', '10'); pg.fill('#en-c-pack', '20'); pg.wait_for_timeout(300); print('paint:', t('#en-coat .en-coatout .sa-tiles'))
            pg.fill('#en-v-n', '0'); pg.wait_for_timeout(400); print('no radiators, fields:', pg.locator('#en-v-pw').count(), t('#en-out .sa-tiles').split(' | ')[0])
            for sid in ('enclosure', 'vessel', 'cable', 'foundation', 'bundle'):
                pg.click('[data-shape="%s"]' % sid); pg.wait_for_timeout(150); print(sid, t('#en-out .sa-tiles')[:150], '| err:', pg.inner_text('#en-err'))
            pg.click('[data-shape="enclosure"]'); pg.select_option('#en-x-material', 'custom'); pg.wait_for_timeout(200); print('custom, no density:', pg.inner_text('#en-err')); pg.fill('#en-x-density', '2500'); pg.wait_for_timeout(300); print('custom ok:', pg.inner_text('#en-err') or 'ok', [x for x in t('#en-out .sa-tiles').split(' | ') if 'mass' in x.lower()])
            pg.select_option('#en-o-mount', 'hood'); pg.wait_for_timeout(200); print('hood:', t('#en-out .sa-tiles').split(' | ')[0:2])
            pg.click('[data-shape="bundle"]'); pg.fill('#en-v-n', '900'); pg.wait_for_timeout(300); print('too many tubes:', pg.inner_text('#en-err'))
            pg.click('[data-shape="foundation"]'); pg.fill('#en-v-e', '95'); pg.wait_for_timeout(300); print('too deep:', pg.inner_text('#en-err'))
            print('thermal:', t('#en-thermal')[:90]); print('model items:', pg.locator('#en-model li').count())
            pg.click('[data-shape="tank"]'); pg.screenshot(path='/tmp/en_desk.png')
        else: pg.screenshot(path='/tmp/en_mob.png')
    b.close()
print('ERRORS', errs)
