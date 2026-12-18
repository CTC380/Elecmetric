"""Browser check for Time Card Mode 06 (needs playwright + chromium + openpyxl). Run from the Elecmetric folder."""
from playwright.sync_api import sync_playwright
import os, csv, io, json, openpyxl
errs = []
U = 'file://' + os.path.abspath('calculators/timesheet-report-export/index.html')
def check(c, m):
    if not c: errs.append('CHECK FAILED: ' + m)
os.makedirs('/tmp/tc6dl', exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch()
    for vp in ({'width': 1280, 'height': 900}, {'width': 390, 'height': 800}):
        ctx = b.new_context(viewport=vp, accept_downloads=True); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' and 'ERR_NAME_NOT_RESOLVED' not in m.text else None)
        pg.on('dialog', lambda d: d.accept())
        pg.goto(U); pg.wait_for_selector('.sa-tile')
        t = lambda s: pg.inner_text(s).replace('\n', ' | ')
        check('90:30' in t('#tc-out') and '10:30' in t('#tc-out') and '47,875.00' in t('#tc-out'), 'two-week example on load: ' + t('#tc-out')[:200]); print(vp['width'], t('#tc-out')[:240])
        check(not pg.evaluate('document.documentElement.scrollWidth>innerWidth'), 'no horizontal overflow at ' + str(vp['width']))
        if vp['width'] == 1280:
            check('Workweek 1' in t('#tc-weeks') and 'Workweek 2' in t('#tc-weeks') and 'Period total' in t('#tc-weeks'), 'workweek table: ' + t('#tc-weeks')[:200])
            check('Unpaid lunch' in t('#tc-payout') and 'Estimated gross pay' in t('#tc-payout'), 'breaks by type and earnings: ' + t('#tc-payout')[:160])
            pg.fill('#tc-company', 'Acme, Inc.'); pg.fill('#tc-name', '=HYPERLINK("x")'); pg.fill('#tc-eid', 'E-7'); pg.fill('#tc-notes', 'Approved'); pg.wait_for_timeout(100)
            # downloads
            with pg.expect_download() as dl: pg.click('[data-act="xlsx"]')
            d = dl.value; path = '/tmp/tc6dl/' + d.suggested_filename; d.save_as(path); print('xlsx:', d.suggested_filename)
            check(d.suggested_filename.endswith('.xlsx') and d.suggested_filename.startswith('timesheet_'), 'xlsx file name: ' + d.suggested_filename); check('/' not in d.suggested_filename and '=' not in d.suggested_filename and '"' not in d.suggested_filename, 'file name is safe')
            wb = openpyxl.load_workbook(path); check(wb.sheetnames == ['Summary', 'Daily', 'Workweeks', 'Overtime', 'Pay'], 'sheets ' + str(wb.sheetnames))
            sm = {r[0]: r[1] for r in wb['Summary'].iter_rows(values_only=True)}; check(sm['Company'] == 'Acme, Inc.' and sm['Employee'] == '=HYPERLINK("x")' and sm['Remarks'] == 'Approved', 'summary text kept as text: ' + str(sm)); check(wb['Summary']['B2'].data_type == 's' or wb['Summary']['B3'].data_type in ('s', 'inlineStr'), 'employee cell is text, not a formula')
            dl_rows = list(wb['Daily'].iter_rows(values_only=True)); check(len(dl_rows) == 1 + 14 + 1 and dl_rows[0][0] == 'Date', 'daily rows: ' + str(len(dl_rows))); tot = dl_rows[-1]; check(tot[dl_rows[0].index('Net minutes')] == 3030 + 2400, 'daily total net minutes: ' + str(tot[dl_rows[0].index('Net minutes')]))
            pr = list(wb['Pay'].iter_rows(values_only=True)); print('pay sheet:', pr[-1]); check(pr[-1][0].startswith('Estimated gross pay') and pr[-1][4] == 47875 and pr[-1][1] == 90.5, 'pay sheet gross 47,875.00 for 90.50 hours')
            for kind, fn in (('csv-daily', 'daily-breakdown'), ('csv-weeks', 'workweek-summary'), ('csv-overtime', 'overtime-breakdown'), ('csv-pay', 'pay-summary')):
                with pg.expect_download() as dl: pg.click('[data-act="%s"]' % kind)
                d = dl.value; path = '/tmp/tc6dl/' + d.suggested_filename; d.save_as(path); raw = open(path, 'rb').read(); check(d.suggested_filename.endswith('_' + fn + '.csv'), 'csv name ' + d.suggested_filename); check(b'\r\n' in raw and not raw.startswith(b'\xef\xbb\xbf'), kind + ' CRLF and no BOM')
                rows = list(csv.reader(io.StringIO(raw.decode('utf-8')))); check(len(rows) >= 2 and len(set(len(r) for r in rows)) == 1, kind + ' rectangular: ' + str(set(len(r) for r in rows)))
            check('Downloaded' in pg.inner_text('#tc-ex-msg'), 'download message')
            # an invalid setting blocks the export with a reason
            pg.fill('#tc-wot', ''); pg.wait_for_timeout(100); pg.click('[data-act="xlsx"]'); pg.wait_for_timeout(200); check('Fix the settings' in pg.inner_text('#tc-ex-msg'), 'export blocked on a settings error: ' + pg.inner_text('#tc-ex-msg')); pg.fill('#tc-wot', '40')
            # print layout: only the report is visible
            pg.emulate_media(media='print'); vis = pg.evaluate("(() => { const r = document.getElementById('tc-report'); const c = getComputedStyle(document.getElementById('tc-days')).visibility; const h = getComputedStyle(document.getElementById('tc-head')).visibility; const s = getComputedStyle(document.querySelector('.tc-sign')).display; return [c, h, s]; })()"); print('print:', vis); check(vis == ['hidden', 'visible', 'flex'], 'print shows the report and signature lines only: ' + str(vis)); pg.emulate_media(media='screen')
            # saved timesheets
            pg.fill('#tc-sv-name', 'Week A'); pg.click('[data-act="save"]'); pg.wait_for_timeout(100); check('Saved' in pg.inner_text('#tc-sv-msg') and 'Week A' in pg.inner_text('#tc-sv-list'), 'saved: ' + pg.inner_text('#tc-sv-msg'))
            stored = json.loads(pg.evaluate("localStorage.getItem('elecmetric.timesheets.v1')")); check(stored['v'] == 1 and len(stored['items']) == 1 and stored['items'][0]['data']['fields']['company'] == 'Acme, Inc.', 'stored shape')
            pg.click('[data-act="reset"]'); pg.fill('#tc-company', ''); pg.fill('#tc-name', ''); pg.wait_for_timeout(100); check('0:00 h' in t('#tc-out'), 'cleared')
            pg.click('[data-act="open"]'); pg.wait_for_timeout(150); check(pg.input_value('#tc-company') == 'Acme, Inc.' and pg.input_value('#tc-rate') == '500' and pg.input_value('#tc-in-0-0') == '09:00' and '47,875.00' in t('#tc-payout'), 'opened: ' + pg.input_value('#tc-company') + ' ' + t('#tc-payout')[:120])
            check(pg.input_value('#tc-in-7-0') == '09:00' and pg.input_value('#tc-nshifts') == '2', 'times and settings restored')
            pg.fill('#tc-sv-name', 'Week B'); pg.click('[data-act="save"]'); pg.wait_for_timeout(100); check(pg.locator('#tc-sv-list option').count() == 2, 'two saved')
            pg.fill('#tc-sv-name', 'Week B'); pg.fill('#tc-eid', 'E-8'); pg.click('[data-act="save"]'); pg.wait_for_timeout(100); check(pg.locator('#tc-sv-list option').count() == 2, 'saving the same name updates it')
            pg.click('[data-act="delete"]'); pg.wait_for_timeout(100); check(pg.locator('#tc-sv-list option').count() == 1, 'deleted one')
            # tampered storage must not break the page or run anything
            pg.evaluate("localStorage.setItem('elecmetric.timesheets.v1', JSON.stringify({v:1, items:[{id:'x', name:'<img src=x onerror=window.__pwn=1>', saved:'<b>1</b>', data:{fields:{company:'<script>window.__pwn=2</script>', ptype:'nonsense', nshifts:'99', start:123}, days:{'1':{shifts:'bad', breaks:5}, 'abc':{}, '20000':{shifts:[{in:'9:00',out:'<i>'}], breaks:[{type:'zz',min:'5',label:'',paid:true}]}}}}]}))"); pg.reload(); pg.wait_for_selector('.sa-tile')
            check(pg.evaluate('window.__pwn') is None, 'stored markup in a saved name did not run'); check(pg.locator('#tc-sv-list option img').count() == 0, 'saved name is shown as text')
            pg.select_option('#tc-sv-list', 'x'); pg.click('[data-act="open"]'); pg.wait_for_timeout(150); check(pg.evaluate('window.__pwn') is None, 'tampered record did not run anything'); check(pg.input_value('#tc-ptype') in ('weekly', 'biweekly', 'semimonthly', 'monthly', 'custom') and pg.input_value('#tc-nshifts') in ('1', '2', '3', '4'), 'invalid select values are ignored')
            pg.evaluate("localStorage.setItem('elecmetric.timesheets.v1', '{broken json')"); pg.reload(); pg.wait_for_selector('.sa-tile'); check(pg.locator('.sa-tile').count() > 0, 'page works with corrupt storage')
            pg.click('[data-act="save"]'); pg.wait_for_timeout(100); check('Saved' in pg.inner_text('#tc-sv-msg'), 'saving over corrupt storage works: ' + pg.inner_text('#tc-sv-msg'))
            pg.click('[data-act="clearsaved"]'); pg.wait_for_timeout(100); check(pg.evaluate("localStorage.getItem('elecmetric.timesheets.v1')") is None and 'deleted' in pg.inner_text('#tc-sv-msg').lower(), 'clear all removes the key: ' + pg.inner_text('#tc-sv-msg'))
            # storage blocked entirely
            pg.add_init_script("Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });"); pg.reload(); pg.wait_for_selector('.sa-tile'); pg.click('[data-act="save"]'); pg.wait_for_timeout(100); check('not available' in pg.inner_text('#tc-sv-msg'), 'blocked storage is reported: ' + pg.inner_text('#tc-sv-msg')); check(pg.locator('.sa-tile').count() > 0, 'page works with storage blocked')
            pg.screenshot(path='/tmp/tc6_desk.png')
        else: pg.screenshot(path='/tmp/tc6_mob.png')
        ctx.close()
    b.close()
print('ERRORS', errs)
