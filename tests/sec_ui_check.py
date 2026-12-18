# Playwright browser check of the eight password pages: no console/CSP errors, no network requests, expected behaviour, downloads.
import sys, re, os
from playwright.sync_api import sync_playwright
import os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'calculators') + '/'; fails = []; reqs = []
def chk(c, m):
    if not c: fails.append(m); print('FAIL', m)
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(accept_downloads=True, permissions=['clipboard-read', 'clipboard-write'])
    def page(slug):
        pg = ctx.new_page(); pg.set_viewport_size({'width': 1000, 'height': 900}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_FILE_NOT_FOUND' not in m.text else None)
        pg.on('request', lambda r: reqs.append((slug, r.url)) if not r.url.startswith(('file:', 'data:', 'blob:')) else None)
        pg.goto('file://' + R + slug + '/index.html'); pg.wait_for_timeout(250); return pg, errs
    def done(pg, errs, n): chk(not errs, n + ' console errors: ' + str(errs)); pg.close()
    # 1 password generator
    pg, e = page('password-generator'); first = pg.inner_text('#list .t'); chk(len(first) == 20, 'm1 default length 20: ' + first)
    chk('130.9' in pg.inner_text('#tiles') and 'bits' in pg.inner_text('#tiles'), 'm1 entropy shown')
    pg.click('#again'); chk(pg.inner_text('#list .t') != first, 'm1 regenerate differs')
    pg.fill('#len', '40'); pg.fill('#count', '5'); pg.click('#go'); chk(pg.locator('#list .secret').count() == 5, 'm1 five passwords')
    pg.uncheck('#upper'); pg.uncheck('#digits'); pg.uncheck('#symbols'); pg.click('#go'); chk(re.fullmatch('[a-z]{40}', pg.inner_text('#list .t')) is not None, 'm1 lowercase only')
    pg.check('#norep'); pg.fill('#len', '20'); pg.click('#go'); t = pg.inner_text('#list .t'); chk(len(set(t)) == 20, 'm1 no repeats')
    pg.fill('#len', '30'); pg.click('#go'); chk(pg.is_visible('#errs') and 'at least 30' in pg.inner_text('#errs'), 'm1 norep too long error')
    pg.fill('#len', '5'); pg.click('#go'); chk(pg.is_visible('#errs'), 'm1 length error'); pg.fill('#len', '20'); pg.uncheck('#norep')
    pg.uncheck('#lower'); pg.click('#go'); chk(pg.is_visible('#errs'), 'm1 nothing selected error'); pg.check('#lower'); pg.check('#digits'); pg.check('#amb'); pg.fill('#len', '100'); pg.click('#go'); chk(not re.search('[Il1|O0o]', pg.inner_text('#list .t')), 'm1 ambiguous excluded')
    pg.click('#hide'); chk('•' in pg.inner_text('#list .t'), 'm1 hide masks'); pg.click('#hide')
    pg.click('#list .cp'); pg.wait_for_timeout(200); clip = pg.evaluate('navigator.clipboard.readText()'); chk(clip == pg.inner_text('#list .t'), 'm1 copy puts password on clipboard')
    pg.check('#remember'); pg.click('#go'); st = pg.evaluate('JSON.stringify(Object.entries(localStorage))'); chk('elecmetric.pwgen.options' in st and pg.inner_text('#list .t') not in st, 'm1 settings stored without password')
    pg.click('#clear'); chk(pg.is_hidden('#out'), 'm1 clear all'); done(pg, e, 'm1')
    # 2 passphrase
    pg, e = page('passphrase-generator'); t = pg.inner_text('#list .t'); chk(re.fullmatch(r'(?:[A-Z][a-z-]+-){5}[A-Z][a-z-]+', t) is not None, 'm2 six words: ' + t); chk('77.55' in pg.inner_text('#tiles'), 'm2 77.55 bits')
    pg.select_option('#wl', 'custom'); pg.fill('#cl', 'alpha\nbeta\ngamma\ndelta'); pg.fill('#n', '3'); pg.click('button[type=submit]'); chk('6.00' in pg.inner_text('#tiles'), 'm2 custom 4^3=64 -> 6 bits')
    pg.fill('#cl', 'one'); pg.click('button[type=submit]'); chk(pg.is_visible('#errs'), 'm2 tiny list error'); done(pg, e, 'm2')
    # 3 pin
    pg, e = page('pin-generator'); chk(re.fullmatch(r'\d{6}', pg.inner_text('#list .t')) is not None and '1,000,000' in pg.inner_text('#tiles') and '19.93' in pg.inner_text('#tiles'), 'm3 6 digit'); pg.click('[data-len="12"]'); chk(len(pg.inner_text('#list .t')) == 12, 'm3 12 digit')
    pg.fill('#len', '2'); pg.click('button[type=submit]'); chk(pg.is_visible('#errs'), 'm3 too short'); done(pg, e, 'm3')
    # 4 analyser
    pg, e = page('password-strength-checker'); pg.fill('#pw', 'Password123!'); chk('Very weak' in pg.inner_text('#summary'), 'm4 Password123! very weak'); pg.fill('#pw', 'kX9#mQ2$vL7@pR4!yT'); chk('Very strong' in pg.inner_text('#summary') or 'Strong' in pg.inner_text('#summary'), 'm4 random strong'); pg.fill('#pw', ''); chk(pg.is_hidden('#out'), 'm4 empty hides'); done(pg, e, 'm4')
    # 5 entropy
    pg, e = page('password-entropy-calculator'); chk('95.27' in pg.inner_text('#tiles'), 'm5 default 16x62 95.27')
    pg.click('[data-ex="chars|20|1,1,1,1"]'); chk('131.09' in pg.inner_text('#tiles'), 'm5 20x94'); pg.click('[data-ex="words|6|"]'); chk('77.55' in pg.inner_text('#tiles'), 'm5 6 words'); pg.click('[data-ex="digits|6|"]'); chk('19.93' in pg.inner_text('#tiles'), 'm5 pin'); done(pg, e, 'm5')
    # 6 recovery
    pg, e = page('recovery-code-generator'); chk(pg.locator('#list .secret').count() == 10, 'm6 ten codes'); codes = [pg.locator('#list .t').nth(i).inner_text() for i in range(10)]; chk(len(set(codes)) == 10 and all(re.fullmatch(r'[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}', c) for c in codes), 'm6 format ' + codes[0]); chk('60.00' in pg.inner_text('#tiles'), 'm6 60 bits')
    with pg.expect_download() as d: pg.click('#dl')
    path = d.value.path(); txt = open(path, encoding='utf-8').read(); chk(codes[0] in txt and 'RECOVERY CODES' in txt, 'm6 download content'); done(pg, e, 'm6')
    # 7 policy
    pg, e = page('password-policy-checker'); pg.fill('#pw', 'short'); pg.click('button[type=submit]'); chk('Does not meet' in pg.inner_text('#summary'), 'm7 short fails')
    pg.select_option('#preset', 'legacy'); pg.click('#gen'); chk('Meets the policy' in pg.inner_text('#summary'), 'm7 generated meets legacy: ' + pg.inner_text('#summary')); chk('Differs' in pg.inner_text('#audit'), 'm7 legacy audit differs')
    pg.select_option('#preset', 'nist1'); pg.click('button[type=submit]'); chk('Differs' not in pg.inner_text('#audit'), 'm7 nist preset aligned: ' + pg.inner_text('#audit')[:200]); done(pg, e, 'm7')
    # 8 random string
    pg, e = page('random-string-generator'); chk(pg.locator('#list .secret').count() == 5 and all(len(pg.locator('#list .t').nth(i).inner_text()) == 32 for i in range(5)), 'm8 five of 32')
    pg.select_option('#fmt', 'uuid'); pg.click('button[type=submit]'); chk(re.fullmatch(r'[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}', pg.inner_text('#list .t')) is not None, 'm8 uuid')
    pg.select_option('#fmt', 'hexl'); pg.fill('#pre', 'id_'); pg.fill('#len', '16'); pg.click('button[type=submit]'); chk(re.fullmatch(r'id_[0-9a-f]{16}', pg.inner_text('#list .t')) is not None and '64.00' in pg.inner_text('#tiles'), 'm8 prefix hex')
    with pg.expect_download() as d: pg.click('#csv')
    chk('id_' in open(d.value.path(), encoding='utf-8').read(), 'm8 csv'); done(pg, e, 'm8')
    # no network requests, mobile overflow
    chk(not reqs, 'network requests made: ' + str(reqs[:5]))
    for slug in ['password-generator','passphrase-generator','pin-generator','password-strength-checker','password-entropy-calculator','recovery-code-generator','password-policy-checker','random-string-generator']:
        pg = ctx.new_page(); pg.set_viewport_size({'width': 375, 'height': 800}); pg.goto('file://' + R + slug + '/index.html'); pg.wait_for_timeout(200)
        w = pg.evaluate('document.documentElement.scrollWidth'); chk(w <= 376, 'mobile overflow ' + slug + ' ' + str(w)); pg.close()
    b.close()
print('UI check:', 'ALL PASS' if not fails else '%d FAILED' % len(fails)); sys.exit(1 if fails else 0)
