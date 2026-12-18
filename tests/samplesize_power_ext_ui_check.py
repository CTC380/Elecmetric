# Playwright check of the Mode 04 extension (correlation, ANOVA, chi-square) on the real page.
import os
from playwright.sync_api import sync_playwright
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'calculators', 'statistical-power-calculator', 'index.html')
fails = []
def chk(c, m):
    if not c: fails.append(m); print('FAIL', m)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1000, 'height': 900}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load' not in m.text and 'ERR_' not in m.text else None)
    pg.goto('file://' + P); pg.wait_for_timeout(400)
    big = lambda: pg.inner_text('#ss-big')
    # existing behaviour unchanged
    pg.click('[data-try=two]'); chk('64 + 64' in big(), 'two-sample still 64 + 64: ' + big())
    pg.click('[data-try=prop]'); chk('686 + 686' in big(), 'two-proportion still 686: ' + big())
    # new tests via the Try buttons
    pg.click('[data-try=corr]'); chk(big().strip() == '85', 'corr 85: ' + big()); chk(pg.is_visible('#ss-x-box') and pg.is_hidden('#ss-p-box') and pg.is_hidden('#ss-t-box'), 'corr layout')
    chk(pg.is_visible('#ss-tails-wrap'), 'corr shows tails')
    pg.click('[data-try=anova]'); chk('53 per group = 159 total' in big(), 'anova: ' + big()); chk(pg.is_visible('#ss-k-wrap') and pg.is_hidden('#ss-tails-wrap') and pg.is_hidden('#ss-ratio-wrap'), 'anova layout')
    pg.click('[data-try=chisq]'); chk(big().strip() == '122', 'chisq 122: ' + big()); chk(pg.is_visible('#ss-df-wrap'), 'chisq df visible')
    pg.fill('#ss-df', '1'); chk(big().strip() == '88', 'chisq df1 88: ' + big())
    # solve for power / effect
    pg.select_option('#ss-solve', 'power'); pg.fill('#ss-n', '88'); chk('% power' in big() and big().startswith('80'), 'chisq power: ' + big())
    pg.select_option('#ss-solve', 'effect'); pg.fill('#ss-n', '88'); chk('w = 0.3' in big() or 'w = 0.2' in big(), 'chisq mde: ' + big()); chk(pg.is_hidden('#ss-x-wrap'), 'x hidden when solving effect')
    # chips, validation, chart, actions
    pg.select_option('#ss-solve', 'n'); pg.click('#ss-x-chips button >> nth=0'); chk(pg.input_value('#ss-x') == '0.1', 'chip sets effect')
    pg.fill('#ss-x', '0'); chk('greater than zero' in pg.inner_text('#ss-msg'), 'x=0 error: ' + pg.inner_text('#ss-msg'))
    pg.fill('#ss-x', '0.3'); pg.fill('#ss-df', '0'); chk('Degrees of freedom' in pg.inner_text('#ss-msg'), 'df error')
    pg.fill('#ss-df', '3'); chk(pg.is_visible('#ss-svg') and pg.locator('#ss-svg path').count() >= 1, 'chart drawn'); chk(pg.is_enabled('#ss-copy') and pg.is_enabled('#ss-csv'), 'actions enabled')
    pg.select_option('#ss-test', 'corr'); pg.fill('#ss-x', '-0.3'); chk(big().strip() == '85', 'negative r: ' + big())
    pg.select_option('#ss-tails', '1'); chk(int(big().strip()) < 85, 'one-sided needs fewer: ' + big())
    # history save and reload of an ext design
    pg.click('#ss-save'); pg.select_option('#ss-test', 'two'); pg.locator('#ss-hist button').first.click(); pg.wait_for_timeout(150); chk(pg.input_value('#ss-test') == 'corr', 'history restores corr')
    pg.set_viewport_size({'width': 390, 'height': 800}); pg.wait_for_timeout(150); chk(pg.evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'), 'no sideways scroll at 390')
    chk(not errs, 'console errors: ' + str(errs[:2])); b.close()
print('Mode 04 extension UI check:', 'ALL PASS' if not fails else '%d FAILED' % len(fails)); raise SystemExit(1 if fails else 0)
