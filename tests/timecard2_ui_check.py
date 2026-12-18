"""Browser check for Time Card Mode 02 (needs playwright + chromium). Run from the Elecmetric folder."""
from playwright.sync_api import sync_playwright
import os
errs = []
U = 'file://' + os.path.abspath('calculators/biweekly-timesheet-calculator/index.html')
def check(c, m):
    if not c: errs.append('CHECK FAILED: ' + m)
with sync_playwright() as p:
    b = p.chromium.launch()
    for vp in ({'width': 1280, 'height': 900}, {'width': 390, 'height': 800}):
        pg = b.new_page(viewport=vp); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' and 'ERR_NAME_NOT_RESOLVED' not in m.text else None)
        pg.goto(U); pg.wait_for_selector('.sa-tile')
        t = lambda s: pg.inner_text(s).replace('\n', ' | ')
        check('81:30' in t('#tc-out') and '41,750.00' in t('#tc-out'), 'example on load: ' + t('#tc-out')[:150])
        check('44:00' in t('#tc-weeks') and '37:30' in t('#tc-weeks') and 'less than workweek 1' in t('#tc-weeks'), 'workweek table and comparison: ' + t('#tc-weeks')[:300])
        check(pg.locator('.tc-day').count() == 14 and pg.locator('.tc-wkh').count() == 2, '14 day rows, 2 workweek headings')
        check(not pg.evaluate('document.documentElement.scrollWidth>innerWidth'), 'no horizontal overflow at ' + str(vp['width']))
        if vp['width'] == 1280:
            print(t('#tc-weeks')[:260])
            pg.select_option('#tc-ptype', 'monthly'); pg.wait_for_timeout(100); n = pg.locator('.tc-day').count(); print('monthly days', n, t('#tc-head')[:90]); check(n in (28, 29, 30, 31), 'monthly day count')
            _s = __import__('datetime').date.fromisoformat(pg.input_value('#tc-start').strip()); _e = _s + __import__('datetime').timedelta(days=13)
            if _s.month == _e.month: check('81:30' in t('#tc-out'), 'whole biweekly period lies inside the month, so every entry is kept: ' + t('#tc-out')[:100])
            else: check('81:30' not in t('#tc-out'), 'entries are kept by date when the period changes (days outside the month drop out): ' + t('#tc-out')[:100])
            pg.select_option('#tc-ptype', 'biweekly'); pg.wait_for_timeout(100); check('81:30' in t('#tc-out'), 'switching back restores all entries')
            pg.select_option('#tc-ptype', 'custom'); pg.wait_for_timeout(100); check(pg.is_visible('#tc-end'), 'end date shown for custom')
            pg.fill('#tc-end', '2100-01-01'); pg.wait_for_timeout(100); print('too long:', pg.inner_text('#tc-msg')); check('62 days' in pg.inner_text('#tc-msg') and pg.locator('.tc-day').count() == 0, 'over 62 days refused')
            s = pg.input_value('#tc-start'); pg.fill('#tc-end', '2020-01-01'); pg.wait_for_timeout(100); check('before' in pg.inner_text('#tc-msg'), 'end before start refused')
            pg.select_option('#tc-ptype', 'biweekly'); pg.wait_for_timeout(100)
            pg.click('[data-act="reset"]'); pg.wait_for_timeout(100); pg.fill('#tc-in-0-0', '09:00'); pg.fill('#tc-out-0-0', '17:00'); pg.fill('#tc-in-1-0', '09:00'); pg.fill('#tc-out-1-0', '17:00'); pg.click('[data-act="repeat"]'); pg.wait_for_timeout(100)
            check(pg.input_value('#tc-in-7-0') == '09:00' and pg.input_value('#tc-in-8-0') == '09:00' and pg.input_value('#tc-in-9-0') == '', 'repeat first 7 days'); check('32:00' in t('#tc-out'), 'repeat gives 4 x 8h: ' + t('#tc-out')[:80])
            pg.select_option('#tc-wkstart', '0'); pg.wait_for_timeout(100); print('Sunday workweek headings:', pg.locator('.tc-wkh').count()); check(pg.locator('.tc-wkh').count() == 3, 'Sunday workweek gives 3 groups')
            pg.fill('#tc-weekly', 'abc'); pg.wait_for_timeout(100); check('Weekly overtime threshold' in pg.inner_text('#tc-msg'), 'bad threshold named')
            pg.fill('#tc-company', '<i>Co</i>'); pg.wait_for_timeout(100); check('<i>' not in pg.inner_html('#tc-head'), 'company escaped')
            pg.screenshot(path='/tmp/tc2_desk.png')
        else: pg.screenshot(path='/tmp/tc2_mob.png')
    b.close()
print('ERRORS', errs)
