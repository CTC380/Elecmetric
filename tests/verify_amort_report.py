"""Independent check of the files written by tools/amort_report.js (used by tests/amort_report_test.js).
Reads each case's .xlsx with openpyxl and its .pdf with pdfinfo/pdftotext, recomputes the schedule in Decimal with separate code, and compares.
Usage: python3 tests/verify_amort_report.py DIR   (DIR holds caseN.json, caseN.xlsx, caseN.pdf)"""
import sys, json, glob, subprocess, zipfile, calendar, re, datetime
from decimal import Decimal as D, getcontext, ROUND_HALF_UP
import openpyxl, warnings
warnings.simplefilter('ignore')
getcontext().prec = 60; Q = D('0.01'); bad = 0; n = 0
def addm(y, m, d, k):
    t = y * 12 + m - 1 + k; yy, mm = divmod(t, 12); mm += 1; return yy, mm, min(d, calendar.monthrange(yy, mm)[1])
def run(c):
    P = D(c['amount']); r = D(c['rate']) / 1200; N = int(c['years'] or 0) * 12 + int(c['months'] or 0); y0, m0, d0 = map(int, c['start'].split('-'))
    emi = (P / N if r == 0 else P * r / (1 - (1 + r) ** -N)).quantize(Q, ROUND_HALF_UP); bal = P; rows = []
    for i in range(1, N + 1):
        y, m, d = addm(y0, m0, d0, i); it = (bal * r).quantize(Q, ROUND_HALF_UP); pay = bal + it if (i == N or bal + it <= emi) else emi; after = bal - (pay - it); ex = D(0)
        if after > 0:
            ex = D(c.get('mx') or 0) + (D(c['yx']) if c.get('yx') and m == int(c.get('ym') or m0) else 0) + sum((D(l['amount']) for l in c.get('lumps', []) if int(l['n']) == i), D(0)); ex = min(ex, after)
        rows.append((i, datetime.date(y, m, d), bal, pay, ex, it, pay - it, after - ex)); bal = after - ex
        if bal == 0: break
    return emi, rows
def chk(cond, msg):
    global bad, n
    n += 1
    if not cond: bad += 1; print('FAIL', msg)
for jf in sorted(glob.glob(sys.argv[1] + '/case*.json')):
    base = jf[:-5]; c = json.load(open(jf)); emi, rows = run(c); tag = base.split('/')[-1]
    wb = openpyxl.load_workbook(base + '.xlsx'); chk(zipfile.ZipFile(base + '.xlsx').testzip() is None, tag + ' zip crc')
    ws = wb['Monthly']; data = [[x.value for x in r] for r in ws.iter_rows(min_row=2)]
    body = [r for r in data if isinstance(r[0], int)]; chk(len(body) == len(rows), tag + ' monthly rows %d vs %d' % (len(body), len(rows)))
    for got, e in zip(body, rows):
        chk(got[0] == e[0] and got[1].date() == e[1] and all(abs(D(str(got[k + 2])) - e[k + 2]) < D('0.005') for k in range(6)), tag + ' row %d %s vs %s' % (e[0], got, e))
    tot = [r for r in data if r[0] == 'Total']; chk(len(tot) == 1 and abs(D(str(tot[0][5])) - sum(x[5] for x in rows)) < D('0.005'), tag + ' total interest')
    ti = sum(x[5] for x in rows); summ = {r[0].value: r[1].value for r in wb['Summary'].iter_rows() if r[0].value}
    chk(abs(D(str(summ['Total interest'])) - ti) < D('0.005'), tag + ' summary total interest'); chk(abs(D(str(summ['Initial principal'])) - D(c['amount'])) < D('0.005'), tag + ' summary principal'); chk(abs(D(str(summ['Regular monthly instalment'])) - emi) < D('0.005'), tag + ' summary emi')
    chk(summ['Payments made'] == len(rows) and abs(D(str(summ['Final outstanding balance']))) < D('0.005'), tag + ' summary payments, balance')
    an = wb['Annual']; arows = [[x.value for x in r] for r in an.iter_rows(min_row=2) if str(r[0].value).startswith('Year')]; yrs = (len(rows) + 11) // 12; chk(len(arows) == yrs, tag + ' annual rows')
    for k, a in enumerate(arows):
        seg = rows[12 * k:12 * k + 12]; chk(abs(D(str(a[5])) - sum(x[5] for x in seg)) < D('0.005') and abs(D(str(a[7])) - seg[-1][7]) < D('0.005') and a[1] == len(seg), tag + ' annual year %d' % (k + 1))
    pi = subprocess.run(['pdfinfo', base + '.pdf'], capture_output=True, text=True).stdout; pg = int(re.search(r'Pages:\s+(\d+)', pi).group(1)); txt = subprocess.run(['pdftotext', '-layout', base + '.pdf', '-'], capture_output=True, text=True).stdout
    chk(pg >= 1 and ('Page %d of %d' % (pg, pg)) in txt, tag + ' pdf page footer'); chk('actual lender schedules can differ' in txt.replace('\n', ' ').replace('  ', ' ') or 'actual lender schedules can' in re.sub(r'\s+', ' ', txt), tag + ' pdf disclaimer')
    flat = re.sub(r'\s+', ' ', txt)
    for e in (rows[0], rows[len(rows) // 2], rows[-1]):
        for v in (e[5], e[7]):
            s = '{:,.2f}'.format(v) if c['cur'] != 'INR' else None
            if s: chk(s in flat, tag + ' pdf has ' + s)
            else:
                ip, fp = ('%.2f' % v).split('.'); ip = ip if len(ip) <= 3 else re.sub(r'(\d+?)(?=(\d\d)+\d$)', r'\1,', ip); chk((ip + '.' + fp) in flat, tag + ' pdf has ' + ip + '.' + fp)
    chk(len(rows) >= 1 and ('Rs. ' in txt if c['cur'] == 'INR' else True), tag + ' pdf currency text')
print('verify_amort_report: all %d checks passed' % n if not bad else '%d FAILED of %d' % (bad, n)); sys.exit(1 if bad else 0)
