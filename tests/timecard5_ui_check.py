"""Browser check for Time Card Mode 05 (needs playwright + chromium). Run from the Elecmetric folder."""
from playwright.sync_api import sync_playwright
import os
errs = []
U = 'file://' + os.path.abspath('calculators/pay-calculator-by-hours/index.html')
def check(c, m):
    if not c: errs.append('CHECK FAILED: ' + m)
with sync_playwright() as p:
    b = p.chromium.launch()
    for vp in ({'width': 1280, 'height': 900}, {'width': 390, 'height': 800}):
        pg = b.new_page(viewport=vp); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' and 'ERR_NAME_NOT_RESOLVED' not in m.text else None)
        pg.goto(U); pg.wait_for_selector('.sa-tile')
        t = lambda s: pg.inner_text(s).replace('\n', ' | ')
        check('23,000.00' in t('#tc-out') and '20,000.00' in t('#tc-out') and '3,000.00' in t('#tc-out'), 'spec example on load: ' + t('#tc-out')[:200])
        check('99,666.67' in t('#tc-equiv') and '4,600.00' in t('#tc-equiv') and '11,96,000.00' in t('#tc-equiv') and 'assume' in t('#tc-equiv'), 'equivalents with assumption: ' + t('#tc-equiv')[:260])
        check(not pg.evaluate('document.documentElement.scrollWidth>innerWidth'), 'no horizontal overflow at ' + str(vp['width']))
        if vp['width'] == 1280:
            pg.fill('#tc-dt', '2'); pg.wait_for_timeout(100); check('25,000.00' in t('#tc-out'), 'double-time adds 2,000: ' + t('#tc-out')[:80]); pg.fill('#tc-dt', '')
            pg.click('[data-act="example2"]'); pg.wait_for_timeout(100); check('50,500.00' in t('#tc-out') and '42,975.00' in t('#tc-out'), 'example 2 gross and net: ' + t('#tc-out')[:200]); check('Advance recovery' in t('#tc-adjout') and '2,525.00' in t('#tc-adjout') and 'does not calculate tax' in t('#tc-adjout'), 'adjustments table')
            check('Per month' in t('#tc-equiv') and '6,06,000.00' in t('#tc-equiv'), 'monthly period yearly = 6,06,000: ' + t('#tc-equiv')[:200])
            pg.fill('#tc-rate', 'abc'); pg.wait_for_timeout(100); check('Hourly rate' in pg.inner_text('#tc-msg') and t('#tc-out') == '', 'bad rate: message, no numbers'); pg.fill('#tc-rate', '')
            pg.wait_for_timeout(100); check('Enter the hourly rate' in pg.inner_text('#tc-msg'), 'blank rate asks for it'); pg.fill('#tc-rate', '250')
            pg.fill('#tc-mult', '0.5'); pg.wait_for_timeout(100); check('Overtime multiplier' in pg.inner_text('#tc-msg'), 'multiplier error'); pg.fill('#tc-mult', '1.5')
            pg.fill('#tc-av-0', '99999999'); pg.wait_for_timeout(100); check('more than the gross' in pg.inner_text('#tc-msg'), 'deductions above gross warn: ' + pg.inner_text('#tc-msg'))
            pg.fill('#tc-av-0', '5000')
            pg.fill('#tc-av-1', '150'); pg.wait_for_timeout(100); check('A percentage must be 100 or less' in pg.inner_text('#tc-msg'), 'percentage over 100 refused: ' + pg.inner_text('#tc-msg')); pg.fill('#tc-av-1', '5')
            pg.click('[data-act="reset"]'); pg.wait_for_timeout(100)
            pg.evaluate("document.querySelector('.tc-sal').open = true"); pg.fill('#tc-sal-amt', '1200000'); pg.fill('#tc-sal-hpw', '40'); pg.wait_for_timeout(100); print('salary:', pg.inner_text('#tc-sal-out')); check('576.9231' in pg.inner_text('#tc-sal-out'), 'salary to rate')
            pg.click('[data-act="userate"]'); pg.fill('#tc-reg', '40'); pg.wait_for_timeout(100); check(pg.input_value('#tc-rate') == '576.9231' and '23,076.92' in t('#tc-out'), 'use as the hourly rate: ' + t('#tc-out')[:80])
            pg.fill('#tc-sal-hpw', '0'); pg.wait_for_timeout(100); check('Hours per week' in pg.inner_text('#tc-sal-out'), 'salary error shown')
            pg.select_option('#tc-period', 'biweekly'); pg.wait_for_timeout(100); check('5,99,999.92' in t('#tc-equiv') and '26 biweekly' in t('#tc-equiv'), 'biweekly: 23,076.92 x 26 = 5,99,999.92: ' + t('#tc-equiv')[:260])
            pg.fill('#tc-company', '<b>X</b>'); pg.wait_for_timeout(100); check('&lt;b&gt;X&lt;/b&gt;' in pg.inner_html('#tc-head'), 'company escaped')
            pg.click('[data-act="example"]'); pg.wait_for_timeout(100); pg.screenshot(path='/tmp/tc5_desk.png', full_page=False)
        else: pg.screenshot(path='/tmp/tc5_mob.png')
    b.close()
print('ERRORS', errs)
