"""Browser check for Surface Area Mode 07 (needs: pip install playwright; playwright install chromium). Run from the Elecmetric folder."""
from playwright.sync_api import sync_playwright
import os
errs = []
U = 'file://' + os.path.abspath('calculators/surface-area-unit-converter/index.html')
with sync_playwright() as p:
    b = p.chromium.launch()
    for vp in ({'width': 1280, 'height': 900}, {'width': 390, 'height': 800}):
        pg = b.new_page(viewport=vp); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(U); pg.wait_for_selector('.sa-tile')
        t = lambda s: pg.inner_text(s).replace('\n', ' | ')
        print(vp['width'], t('#uc-out'), '| overflowX', pg.evaluate('document.documentElement.scrollWidth>innerWidth'))
        if vp['width'] == 1280:
            pg.click('[data-act="example"]'); pg.wait_for_timeout(200); print('example:', t('#uc-out .sa-tile'))
            print(' table rows:', pg.locator('#uc-table tbody tr').count(), '| first:', t('#uc-table tbody tr'))
            pg.select_option('#uc-from', 'acre'); pg.select_option('#uc-to', 'm2'); pg.fill('#uc-value', '1'); pg.select_option('#uc-digits', '10'); pg.wait_for_timeout(200); print('acre:', t('#uc-out'))
            pg.click('[data-act="swap"]'); pg.wait_for_timeout(200); print('swap:', t('#uc-out .sa-tile'))
            pg.select_option('#uc-mode', 'sig'); pg.select_option('#uc-digits', '6'); pg.fill('#uc-value', '1e-10'); pg.wait_for_timeout(200); print('sig tiny:', t('#uc-out .sa-tile'))
            pg.fill('#uc-value', '-5'); pg.wait_for_timeout(200); print('neg:', pg.inner_text('#uc-err')); pg.fill('#uc-value', '12abc'); pg.wait_for_timeout(200); print('bad:', pg.inner_text('#uc-err')); pg.fill('#uc-value', '1,234.5'); pg.wait_for_timeout(200); print('grouped ok:', pg.inner_text('#uc-err') or 'ok')
            pg.select_option('#uc-mode', 'dec'); pg.select_option('#uc-to', 'in2'); pg.click('[data-act="paste"]'); pg.wait_for_timeout(200); print('batch:', t('#uc-batchout table')[:300]); print(' note:', pg.inner_text('#uc-batchout p'))
            pg.fill('#uc-batch', 'no area here\n7 acres'); pg.click('[data-act="batch"]'); print('mixed batch:', pg.inner_text('#uc-batchout p'))
            print('length:', pg.inner_text('#uc-length')); pg.select_option('#uc-l1', 'yd'); pg.select_option('#uc-l2', 'in'); print('yd/in:', pg.inner_text('#uc-length'))
            pg.screenshot(path='/tmp/uc_desk.png')
        else: pg.screenshot(path='/tmp/uc_mob.png')
    b.close()
print('ERRORS', errs)
