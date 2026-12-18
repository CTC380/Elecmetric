# Playwright check of the three Phase 3 pages: defaults, errors, every example button, no console errors.
import os
from playwright.sync_api import sync_playwright
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'calculators') + '/'
fails = []
def chk(c, m):
    if not c: fails.append(m); print('FAIL', m)
with sync_playwright() as p:
    b = p.chromium.launch()
    def page(slug):
        pg = b.new_page(viewport={'width': 1000, 'height': 900}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load' not in m.text and 'ERR_' not in m.text else None)
        pg.goto('file://' + R + slug + '/index.html'); pg.wait_for_timeout(250); return pg, errs
    def done(pg, errs, n): chk(not errs, n + ' console errors: ' + str(errs)); pg.close()
    # Range to CIDR
    pg, e = page('ip-range-to-cidr'); t = pg.inner_text('#out')
    for s in ['10.0.0.5/32', '10.0.0.6/31', '10.0.0.8/29', '10.0.0.16/30', '10.0.0.20/32', '5 CIDR blocks', 'Pass']: chk(s in t, 'r2c default has ' + s)
    pg.fill('#a', '10.0.0.9'); pg.fill('#b', '10.0.0.1'); pg.click('button[type=submit]'); chk('higher' in pg.inner_text('#errs') and pg.is_hidden('#out'), 'r2c reversed')
    pg.fill('#a', '10.0.0.1'); pg.fill('#b', '::1'); pg.click('button[type=submit]'); chk('same version' in pg.inner_text('#errs'), 'r2c mixed')
    pg.fill('#a', '300.0.0.1'); pg.click('button[type=submit]'); chk(pg.is_visible('#errs'), 'r2c bad ip')
    pg.locator('[data-ex]').nth(1).click(); chk('192.168.1.0/24' in pg.inner_text('#tbl') and 'exactly one CIDR block' in pg.inner_text('#notes'), 'r2c whole /24')
    for i in range(pg.locator('[data-ex]').count()):
        pg.locator('[data-ex]').nth(i).click(); chk(pg.is_visible('#out') and pg.is_hidden('#errs') and 'Pass' in pg.inner_text('#tiles'), 'r2c example %d' % i)
    done(pg, e, 'r2c')
    # Supernet
    pg, e = page('supernet-calculator'); t = pg.inner_text('#out')
    chk('192.168.0.0/22' in t and 'exact match' in t, 'sn default exact /22')
    pg.locator('[data-ex]').nth(1).click(); t = pg.inner_text('#out')
    chk('10.0.0.0/23' in t and '10.0.3.0/24' in t and 'Gap warning' in t and '10.0.0.0/22' in t and '256' in t, 'sn gap case')
    pg.locator('[data-ex]').nth(2).click(); t = pg.inner_text('#out'); chk('172.16.0.0/16' in t and '2 fewer' in t, 'sn nested')
    pg.fill('#list', '10.0.0.0/24\n2001:db8::/48\n2001:db8:1::/48'); pg.click('button[type=submit]'); t = pg.inner_text('#out'); chk('IPv4' in t and 'IPv6' in t and '2001:db8::/47' in t, 'sn mixed versions')
    pg.fill('#list', '10.0.0.0/33'); pg.click('button[type=submit]'); chk(pg.is_visible('#errs'), 'sn bad prefix')
    pg.fill('#list', ''); pg.click('button[type=submit]'); chk('at least one' in pg.inner_text('#errs'), 'sn empty')
    for i in range(pg.locator('[data-ex]').count()):
        pg.locator('[data-ex]').nth(i).click(); chk(pg.is_visible('#out') and pg.is_hidden('#errs'), 'sn example %d' % i)
    done(pg, e, 'sn')
    # Overlap
    pg, e = page('network-overlap-checker'); t = pg.inner_text('#out')
    chk('10.0.0.0/16 contains 10.0.5.0/24' in t and '256' in t, 'ov default nested')
    pg.locator('[data-ex]').nth(1).click(); t = pg.inner_text('#out'); chk('do not overlap' in t and 'cannot merge' in t, 'ov neighbours not mergeable')
    pg.fill('#a', '192.168.0.0/24'); pg.fill('#b', '192.168.1.0/24'); pg.click('button[type=submit]'); chk('merge exactly into 192.168.0.0/23' in pg.inner_text('#out'), 'ov mergeable')
    pg.fill('#a', '10.0.0.0/8'); pg.fill('#b', '2001:db8::/32'); pg.click('button[type=submit]'); chk(pg.is_visible('#errs'), 'ov mixed')
    pg.locator('[data-ex]').nth(4).click(); t = pg.inner_text('#out'); chk('2 conflicting pairs' in t and 'Control' in t and 'Maintenance' in t and 'Gateway' in t and 'Monitoring' not in t.split('Conflicts')[-1], 'ov list conflicts: ' + t[:200])
    pg.select_option('#mode', 'list'); pg.fill('#list', '10.1.0.5\n10.1.0.5\n10.1.0.6'); pg.click('button[type=submit]'); t = pg.inner_text('#out'); chk('Duplicate' in t and '1 conflicting pair' in t, 'ov duplicate hosts')
    pg.fill('#list', '10.0.0.0/24\n10.0.1.0/24'); pg.click('button[type=submit]'); chk('No overlaps' in pg.inner_text('#out'), 'ov clean')
    for i in range(pg.locator('[data-ex]').count()):
        pg.locator('[data-ex]').nth(i).click(); chk(pg.is_visible('#out') and pg.is_hidden('#errs'), 'ov example %d' % i)
    done(pg, e, 'ov')
    # layout: no sideways scroll at 390 px, all three pages
    for slug in ['ip-range-to-cidr', 'supernet-calculator', 'network-overlap-checker']:
        pg = b.new_page(viewport={'width': 390, 'height': 800}); pg.goto('file://' + R + slug + '/index.html'); pg.wait_for_timeout(250)
        chk(pg.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1'), slug + ' sideways scroll at 390px'); pg.close()
    b.close()
print('Phase 3 UI check:', 'ALL PASS' if not fails else '%d FAILED' % len(fails)); raise SystemExit(1 if fails else 0)
