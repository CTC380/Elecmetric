"""Browser check for Surface Area Mode 06 (needs: pip install playwright; playwright install chromium). Run from the Elecmetric folder."""
from playwright.sync_api import sync_playwright
import os
errs = []
U = 'file://' + os.path.abspath('calculators/surface-coating-material-calculator/index.html')
with sync_playwright() as p:
    b = p.chromium.launch()
    for vp in ({'width': 1280, 'height': 900}, {'width': 390, 'height': 800}):
        pg = b.new_page(viewport=vp); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(U); pg.wait_for_selector('.sa-tile')
        t = lambda s: pg.inner_text(s).replace('\n', ' | ')
        print(vp['width'], t('#cc-out .sa-tiles'), '| overflowX', pg.evaluate('document.documentElement.scrollWidth>innerWidth'))
        if vp['width'] == 1280:
            pg.fill('#cc-p-eff', '80'); pg.fill('#cc-p-waste', '10'); pg.fill('#cc-p-pack', '5'); pg.wait_for_timeout(300); print('eff+waste+pack:', t('#cc-out .sa-tiles'))
            pg.select_option('#cc-p-method', 'film'); pg.fill('#cc-p-vs', '60'); pg.fill('#cc-p-dft', '80'); pg.wait_for_timeout(300); print('film:', t('#cc-out .sa-tiles').split(' | ')[0:5])
            pg.click('[data-act="add"]'); pg.select_option('#cc-t-1', 'cyl'); pg.fill('#cc-l-1-r', '6'); pg.fill('#cc-l-1-h', '120'); pg.select_option('#cc-o-1', 'curved2'); pg.fill('#cc-q-1', '8'); pg.wait_for_timeout(300); print('two lines:', t('#cc-out table'))
            pg.fill('#cc-dv', '0.2'); pg.wait_for_timeout(300); print('deduct ok:', pg.inner_text('#cc-err') or 'ok')
            pg.click('[data-app="powder"]'); pg.wait_for_timeout(200); print('powder:', t('#cc-out .sa-tiles').split(' | ')[0:4], pg.inner_text('#cc-err'))
            pg.click('[data-app="insulation"]'); pg.fill('#cc-p-pieceW', '1'); pg.fill('#cc-p-pieceL', '10'); pg.fill('#cc-p-layers', '2'); pg.wait_for_timeout(300); print('insulation:', t('#cc-out .sa-tiles'))
            pg.click('[data-app="paint"]'); pg.wait_for_timeout(200); print('back to paint:', pg.inner_text('#cc-err') or 'ok')
            pg.fill('#cc-p-cov', '0'); pg.wait_for_timeout(300); print('err:', pg.inner_text('#cc-err'))
            pg.click('[data-act="reset"]'); pg.wait_for_timeout(200); print('cleared:', pg.inner_text('#cc-err') or 'no error', '|', pg.inner_text('#cc-out')[:60])
            pg.click('[data-act="example"]'); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/cc_desk.png')
        else: pg.screenshot(path='/tmp/cc_mob.png')
    b.close()
print('ERRORS', errs)
