"""Browser check for Time Card Mode 03 (needs playwright + chromium). Run from the Elecmetric folder."""
from playwright.sync_api import sync_playwright
import os
errs = []
U = 'file://' + os.path.abspath('calculators/time-card-calculator-with-breaks/index.html')
def check(c, m):
    if not c: errs.append('CHECK FAILED: ' + m)
with sync_playwright() as p:
    b = p.chromium.launch()
    for vp in ({'width': 1280, 'height': 900}, {'width': 390, 'height': 800}):
        pg = b.new_page(viewport=vp); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' and 'ERR_NAME_NOT_RESOLVED' not in m.text else None)
        pg.goto(U); pg.wait_for_selector('.sa-tile')
        t = lambda s: pg.inner_text(s).replace('\n', ' | ')
        check('50:30' in t('#tc-out') and '10:30' in t('#tc-out') and '27,875.00' in t('#tc-out'), 'example on load: ' + t('#tc-out')[:200])
        check('Unpaid lunch' in t('#tc-bytype') and 'Paid rest break' in t('#tc-bytype') and '2:30' in t('#tc-bytype'), 'breaks by type: ' + t('#tc-bytype')[:200])
        check('Shift 2' in t('#tc-shifts') and '53:00' in t('#tc-shifts'), 'shift table')
        check(not pg.evaluate('document.documentElement.scrollWidth>innerWidth'), 'no horizontal overflow at ' + str(vp['width']))
        if vp['width'] == 1280:
            check(pg.inner_text('#tc-nv-0') == '8:30', 'Monday net 8:30')
            pg.select_option('#tc-bt-0-0', 'pl'); pg.wait_for_timeout(100); check(pg.inner_text('#tc-nv-0') == '9:00', 'paid lunch is not deducted: ' + pg.inner_text('#tc-nv-0'))
            pg.select_option('#tc-bt-0-0', 'cu'); pg.wait_for_timeout(100); check(pg.is_visible('#tc-bl-0-0') and pg.is_visible('#tc-bp-0-0'), 'custom break shows label and treatment')
            pg.fill('#tc-bl-0-0', 'Prayer'); pg.fill('#tc-bm-0-0', '20'); pg.wait_for_timeout(100); check(pg.inner_text('#tc-nv-0') == '8:40', 'custom unpaid 20 min: ' + pg.inner_text('#tc-nv-0'))
            pg.select_option('#tc-bp-0-0', 'p'); pg.wait_for_timeout(100); check(pg.inner_text('#tc-nv-0') == '9:00' and 'Prayer' in t('#tc-bytype'), 'custom paid; label in the table')
            pg.fill('#tc-bm-0-0', '600'); pg.wait_for_timeout(100); print('too long:', pg.inner_text('#tc-dm-0')); check(pg.inner_text('#tc-nv-0') == 'Error' and 'more than the time on the clock' in pg.inner_text('#tc-dm-0'), 'breaks too long')
            pg.fill('#tc-bm-0-0', '15')
            pg.select_option('#tc-nshifts', '6'); pg.wait_for_timeout(100); check(pg.locator('#tc-in-0-5').count() == 1, 'six shifts offered'); check(pg.input_value('#tc-in-5-1') == '14:00', 'entries kept when the shift count changes')
            pg.select_option('#tc-nbreaks', '4'); pg.wait_for_timeout(100); check(pg.locator('#tc-bt-0-3').count() == 1, 'four breaks offered')
            pg.click('[data-act="reset"]'); pg.wait_for_timeout(100); check('0:00' in t('#tc-out') and 'No breaks entered' in t('#tc-bytype'), 'cleared')
            pg.fill('#tc-in-0-0', '22:00'); pg.fill('#tc-out-0-0', '06:00'); pg.fill('#tc-bm-0-0', '30'); pg.wait_for_timeout(100); check(pg.inner_text('#tc-nv-0') == '7:30', 'overnight with 30 min unpaid lunch: ' + pg.inner_text('#tc-nv-0'))
            pg.fill('#tc-bm-0-0', 'abc'); pg.wait_for_timeout(100); check('Break 1' in pg.inner_text('#tc-dm-0'), 'bad break text named')
            pg.fill('#tc-company', '<b>X</b>'); pg.wait_for_timeout(100); check('&lt;b&gt;X&lt;/b&gt;' in pg.inner_html('#tc-head'), 'company escaped')
            pg.screenshot(path='/tmp/tc3_desk.png')
        else: pg.screenshot(path='/tmp/tc3_mob.png', full_page=False)
    b.close()
print('ERRORS', errs)
