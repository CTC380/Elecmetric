# Playwright browser check of the six pages: no console errors, expected results, error handling, every example button.
import sys, re
from playwright.sync_api import sync_playwright
import os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'calculators') + '/'
fails = []
def chk(c, m):
    if not c: fails.append(m); print('FAIL', m)
with sync_playwright() as p:
    b = p.chromium.launch()
    def page(slug):
        pg = b.new_page(viewport={'width': 1000, 'height': 900}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load' not in m.text and 'ERR_' not in m.text else None)
        pg.goto('file://' + R + slug + '/index.html'); pg.wait_for_timeout(200); return pg, errs
    def done(pg, errs, name):
        chk(not errs, name + ' console errors: ' + str(errs)); pg.close()
    # Mode 1
    pg, e = page('ip-subnet-calculator'); t = pg.inner_text('#out')
    for s in ['192.168.1.128/26', '255.255.255.192', '0.0.0.63', '192.168.1.191', '192.168.1.129', '192.168.1.190', '62']: chk(s in t, 'm1 default has ' + s)
    pg.fill('#ip', '10.0.0.0'); pg.fill('#pm', '/31'); pg.click('#go'); t = pg.inner_text('#out'); chk('RFC 3021' in t and 'Not used' in t, 'm1 /31')
    pg.fill('#pm', '255.0.255.0'); pg.click('#go'); chk('not a valid subnet mask' in pg.inner_text('#errs'), 'm1 bad mask'); chk(pg.is_hidden('#out'), 'm1 out hidden on error')
    pg.fill('#ip', '300.1.1.1'); pg.fill('#pm', '/24'); pg.click('#go'); chk('255' in pg.inner_text('#errs'), 'm1 bad ip')
    pg.fill('#ip', '192.168.1.130/26'); pg.fill('#pm', ''); pg.click('#go'); chk('192.168.1.128/26' in pg.inner_text('#out'), 'm1 inline cidr')
    pg.select_option('#cls', 'B'); chk(pg.input_value('#pm') == '/16', 'm1 class sets /16')
    for i in range(pg.locator('[data-ex]').count()):
        pg.locator('[data-ex]').nth(i).click(); chk(pg.is_visible('#out') and pg.is_hidden('#errs'), 'm1 example %d' % i)
    done(pg, e, 'm1')
    # Mode 2
    pg, e = page('ipv6-subnet-calculator'); t = pg.inner_text('#out')
    for s in ['2001:db8:abcd:12::/64', '18,446,744,073,709,551,616', '2001:db8:abcd:12::1']: chk(s in t, 'm2 has ' + s)
    pg.fill('#ip', 'zzzz::1'); pg.click('button[type=submit]'); chk(pg.is_visible('#errs'), 'm2 bad')
    pg.fill('#ip', '2001:db8::1'); pg.fill('#pl', '129'); pg.click('button[type=submit]'); chk(pg.is_visible('#errs'), 'm2 /129')
    for i in range(pg.locator('[data-ex]').count()):
        pg.locator('[data-ex]').nth(i).click(); chk(pg.is_visible('#out') and pg.is_hidden('#errs'), 'm2 example %d' % i)
    pg.locator('[data-ex]').nth(3).click(); chk('65,536' in pg.inner_text('#split-n'), 'm2 /48 -> /64 count')
    done(pg, e, 'm2')
    # Mode 3
    pg, e = page('cidr-subnet-mask-converter'); t = pg.inner_text('#out'); chk('255.255.255.192' in t and '0.0.0.63' in t and '0xFFFFFFC0' in t, 'm3 default')
    pg.fill('#v', '255.255.255.1'); pg.click('button[type=submit]'); chk('not a valid' in pg.inner_text('#errs'), 'm3 bad mask')
    pg.fill('#v', '0.0.15.255'); pg.click('button[type=submit]'); chk('/20' in pg.inner_text('#summary'), 'm3 wildcard')
    pg.fill('#v', '0xFFFFF000'); pg.click('button[type=submit]'); chk('/20' in pg.inner_text('#summary'), 'm3 hex')
    for i in range(pg.locator('[data-ex]').count()):
        pg.locator('[data-ex]').nth(i).click()
    done(pg, e, 'm3')
    # Mode 4
    pg, e = page('vlsm-calculator'); t = pg.inner_text('#alloc')
    for s in ['192.168.10.0/26', '192.168.10.64/27', '192.168.10.96/28', '192.168.10.112/30']: chk(s in t, 'm4 has ' + s)
    chk('192.168.10.128/25' in pg.inner_text('#free'), 'm4 free'); chk('passed' in pg.inner_text('#steps'), 'm4 overlap check')
    pg.click('[data-ex=toobig]'); chk('could not be placed' in pg.inner_text('#summary') and pg.is_visible('#failwrap'), 'm4 too big')
    pg.click('[data-ex=agl]'); chk(pg.is_visible('#alloc') and 'GATEWAY' in pg.inner_text('#alloc').upper(), 'm4 agl')
    pg.fill('#res', 'x'); pg.click('button[type=submit]'); chk(pg.is_visible('#errs'), 'm4 bad reserved')
    done(pg, e, 'm4')
    # Mode 5
    pg, e = page('subnet-splitter'); t = pg.inner_text('#tbl')
    for s in ['192.168.0.0/26', '192.168.0.64/26', '192.168.0.128/26', '192.168.0.192/26']: chk(s in t, 'm5 has ' + s)
    pg.click('[data-ex^="192.168.0.0/24|count|5"]'); chk('not a power of two' in pg.inner_text('#notes') and '/27' in pg.inner_text('#summary'), 'm5 count 5')
    pg.click('[data-ex^="2001:db8::/32"]'); chk('65,536' in pg.inner_text('#summary') and pg.is_visible('#more'), 'm5 v6 big'); pg.click('#more'); chk('512 of' in pg.inner_text('#more-n').replace('Showing ', '') or 'Showing 512' in pg.inner_text('#more-n'), 'm5 more')
    for i in range(pg.locator('[data-ex]').count()):
        pg.locator('[data-ex]').nth(i).click(); chk(pg.is_visible('#out') and pg.is_hidden('#errs'), 'm5 example %d' % i)
    pg.fill('#parent', '10.0.0.0/30'); pg.select_option('#mode', 'prefix'); pg.fill('#tp', '33'); pg.click('button[type=submit]'); chk(pg.is_visible('#errs'), 'm5 /33')
    done(pg, e, 'm5')
    # Mode 6
    pg, e = page('ip-address-classification'); t = pg.inner_text('#out'); chk('Private' in t and 'RFC 1918' in t, 'm6 default')
    pg.click('[data-ex^="10.0.0.1"]'); t = pg.inner_text('#tbl')
    for s in ['Private', 'Multicast', 'Link-local', 'Loopback', 'Reserved (Class E)', 'Public (not special-purpose)']: chk(s in t, 'm6 mixed has ' + s)
    pg.fill('#ta', '100.64.0.0/10\n192.0.0.0/16\nbogus'); pg.click('button[type=submit]'); t = pg.inner_text('#out'); chk('Shared address space' in t and 'Not valid' in t and 'spans' in t, 'm6 blocks/invalid')
    for i in range(pg.locator('[data-ex]').count()):
        pg.locator('[data-ex]').nth(i).click(); chk(pg.is_visible('#out'), 'm6 example %d' % i)
    done(pg, e, 'm6')
    # mobile overflow
    for slug in ['ip-subnet-calculator', 'ipv6-subnet-calculator', 'cidr-subnet-mask-converter', 'vlsm-calculator', 'subnet-splitter', 'ip-address-classification']:
        pg = b.new_page(viewport={'width': 375, 'height': 800}); pg.goto('file://' + R + slug + '/index.html'); pg.wait_for_timeout(200)
        chk(pg.evaluate('document.documentElement.scrollWidth') <= 376, 'mobile horizontal overflow ' + slug + ' ' + str(pg.evaluate('document.documentElement.scrollWidth'))); pg.close()
    b.close()
print('UI check:', 'ALL PASS' if not fails else '%d FAILED' % len(fails)); sys.exit(1 if fails else 0)
