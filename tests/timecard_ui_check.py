"""Browser check for Time Card Mode 01 (needs: pip install playwright; playwright install chromium). Run from the Elecmetric folder."""
from playwright.sync_api import sync_playwright
import os
errs = []
U = 'file://' + os.path.abspath('calculators/time-card-calculator/index.html')
def check(c, m):
    if not c: errs.append('CHECK FAILED: ' + m)
with sync_playwright() as p:
    b = p.chromium.launch()
    for vp in ({'width': 1280, 'height': 900}, {'width': 390, 'height': 800}):
        pg = b.new_page(viewport=vp); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' and 'ERR_NAME_NOT_RESOLVED' not in m.text else None)
        pg.goto(U); pg.wait_for_selector('.sa-tile')
        t = lambda s: pg.inner_text(s).replace('\n', ' | ')
        print(vp['width'], t('#tc-out')[:400], '| overflowX', pg.evaluate('document.documentElement.scrollWidth>innerWidth'))
        check('44:00' in t('#tc-out') and '40:00' in t('#tc-out') and '4:00' in t('#tc-out') and '23,000.00' in t('#tc-out'), 'example result on load')
        check(not pg.evaluate('document.documentElement.scrollWidth>innerWidth'), 'no horizontal overflow at ' + str(vp['width']))
        if vp['width'] == 1280:
            # overnight on Sunday
            pg.fill('#tc-in-6-0', '22:00'); pg.fill('#tc-out-6-0', '06:00'); print('overnight net:', pg.inner_text('#tc-nv-6')); check(pg.inner_text('#tc-nv-6') == '8:00', 'overnight 8:00')
            check('52:00' in t('#tc-out'), 'week total 52:00 after the night shift: ' + t('#tc-out')[:120])
            # break too long
            pg.fill('#tc-in-6-0', '09:00'); pg.fill('#tc-out-6-0', '09:30'); pg.fill('#tc-brk-6', '45'); print('bad break:', pg.inner_text('#tc-dm-6'), pg.inner_text('#tc-nv-6')); check(pg.inner_text('#tc-nv-6') == 'Error', 'break error shown')
            check('44:00' in t('#tc-out') and '1 day' in t('#tc-out'), 'error day left out of totals and flagged')
            pg.fill('#tc-brk-6', ''); pg.fill('#tc-out-6-0', ''); print('missing out:', pg.inner_text('#tc-dm-6')); check(pg.inner_text('#tc-nv-6') == 'Incomplete', 'incomplete shown')
            # two shifts
            pg.select_option('#tc-nshifts', '2'); pg.wait_for_timeout(100)
            pg.fill('#tc-in-6-0', '08:00'); pg.fill('#tc-out-6-0', '12:00'); pg.fill('#tc-in-6-1', '14:00'); pg.fill('#tc-out-6-1', '18:00'); check(pg.inner_text('#tc-nv-6') == '8:00', 'split shift 8:00')
            check(pg.input_value('#tc-in-0-0') == '09:00', 'values kept when the shift count changes')
            # 12 hour display and times
            pg.select_option('#tc-timefmt', '12'); pg.wait_for_timeout(100); print('12h row:', t('#tc-table tbody tr')[:120]); check('9:00 AM' in t('#tc-table tbody tr'), '12-hour display')
            pg.select_option('#tc-timefmt', '24')
            # combined rule
            pg.select_option('#tc-nshifts', '1'); pg.click('[data-act="reset"]'); pg.wait_for_timeout(100)
            check('0:00' in t('#tc-out'), 'cleared week is zero')
            pg.fill('#tc-in-0-0', '09:00'); pg.fill('#tc-out-0-0', '17:00'); pg.click('[data-act="down"]'); pg.wait_for_timeout(100)
            print('after copy down:', t('#tc-out')[:200]); check('56:00' in t('#tc-out'), 'copy first day down gives 7 x 8h = 56:00')
            pg.select_option('#tc-method', 'combined'); pg.fill('#tc-daily', '8'); pg.fill('#tc-weekly', '40'); pg.wait_for_timeout(100); print('combined:', t('#tc-out')[:260]); check('16:00' in t('#tc-out'), 'combined 56h -> 16h overtime')
            pg.fill('#tc-rate', '500'); pg.wait_for_timeout(100); check('500' in t('#tc-steps') and '40:00' in t('#tc-steps'), 'pay working shown')
            pg.select_option('#tc-round', '15'); pg.fill('#tc-in-0-0', '08:53'); print('rounded row:', t('#tc-table tbody tr')[:100])
            pg.fill('#tc-in-0-0', '8.5'); print('bad time:', pg.inner_text('#tc-dm-0')); check('two digits' in pg.inner_text('#tc-dm-0'), 'minutes need two digits')
            pg.fill('#tc-start', ''); pg.wait_for_timeout(100); check('Day 1' in pg.inner_text('#tc-dn-0') and 'week starting date' in pg.inner_text('#tc-msg'), 'no date: Day 1 labels and a note')
            pg.fill('#tc-weekly', 'abc'); pg.wait_for_timeout(100); check('Weekly overtime threshold' in pg.inner_text('#tc-msg'), 'bad threshold named')
            pg.fill('#tc-name', '<b>X</b>'); pg.wait_for_timeout(100); check('<b>' not in pg.inner_html('#tc-head') or '&lt;b&gt;' in pg.inner_html('#tc-head'), 'employee name is escaped')
            pg.screenshot(path='/tmp/tc_desk.png', full_page=False)
        else: pg.screenshot(path='/tmp/tc_mob.png')
    b.close()
print('ERRORS', errs)
