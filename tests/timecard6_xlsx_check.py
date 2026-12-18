"""Reads the workbooks and CSV files written by tests/timecard6_test.js with openpyxl and Python's csv module, and compares them with the independent oracle (timecard6_vectors.json).
Run after: node tests/timecard6_test.js"""
import json, csv, zipfile, os, sys
from fractions import Fraction
from decimal import Decimal, ROUND_HALF_UP
import openpyxl
V = json.load(open('tests/timecard6_vectors.json'))['cases']
bad = []
def dec(min_):  # decimal hours, two places, half up
    return Decimal(Fraction(min_ * 100, 60).numerator) / Decimal(Fraction(min_ * 100, 60).denominator)
def d2(min_): return str(dec(min_).quantize(Decimal('1'), rounding=ROUND_HALF_UP) / 100)
def two(x): return '%.2f' % float(x)
n = 0
for i in range(60):
    c = V[i]; e = c['expect']; f = 'tests/_out/case_%d.xlsx' % i
    if zipfile.ZipFile(f).testzip() is not None: bad.append('zip ' + f)
    wb = openpyxl.load_workbook(f)
    if wb.sheetnames != ['Summary', 'Daily', 'Workweeks', 'Overtime', 'Pay']: bad.append('sheets ' + f); continue
    ws = wb['Daily']; rows = list(ws.iter_rows(values_only=True)); hdr = rows[0]; body = rows[1:-1]; tot = rows[-1]
    col = {h: k for k, h in enumerate(hdr)}
    if len(body) != len(c['days']): bad.append('%s: %d daily rows' % (f, len(body)))
    for k, r in enumerate(body):
        net = e['nets'][k]; got = r[col['Net minutes']] or 0
        if got != net: bad.append('%s day %d net minutes %s vs %s' % (f, k, got, net))
        for name, key in (('Regular (decimal h)', 'reg'), ('Overtime (decimal h)', 'ot'), ('Double-time (decimal h)', 'dt')):
            g = r[col[name]]
            if net and two(g) != two(Decimal(d2(e['perDay'][k][key]))): bad.append('%s day %d %s %s vs %s' % (f, k, name, g, d2(e['perDay'][k][key])))
        n += 1
    if (tot[col['Net minutes']]) != sum(e['nets']): bad.append(f + ' total net minutes')
    if two(tot[col['Overtime (decimal h)']]) != two(Decimal(d2(e['tot']['ot']))): bad.append(f + ' total overtime')
    wk = list(wb['Workweeks'].iter_rows(values_only=True)); wh = wk[0]; wc = {h: k for k, h in enumerate(wh)}
    if len(wk) - 2 != len(e['weeks']): bad.append(f + ' workweek count')
    for gi, w in enumerate(e['weeks']):
        r = wk[1 + gi]
        if r[wc['Net minutes']] != w['net'] or r[wc['Days in period']] != w['count']: bad.append('%s week %d net/count' % (f, gi))
        if e['pay']:
            exp = e['pay']['weeks'][gi]
            if [round(r[wc['Regular pay']] * 100), round(r[wc['Overtime pay']] * 100), round(r[wc['Double-time pay']] * 100)] != exp: bad.append('%s week %d pay %s vs %s' % (f, gi, r[wc['Regular pay']:wc['Double-time pay'] + 1], exp))
        elif r[wc['Total pay']] is not None: bad.append(f + ' pay shown without a rate')
    pr = list(wb['Pay'].iter_rows(values_only=True))
    if e['pay']:
        if round(pr[4][4] * 100) != e['pay']['total'] or round(pr[1][4] * 100) != e['pay']['reg']: bad.append(f + ' pay sheet')
    elif pr[1][0] != 'No hourly rate entered': bad.append(f + ' no-rate note')
    ov = list(wb['Overtime'].iter_rows(values_only=True))
    if ov[-1][ov[0].index('Overtime minutes (total)')] != e['tot']['ot'] or ov[-1][ov[0].index('Double-time minutes (total)')] != e['tot']['dt']: bad.append(f + ' overtime sheet totals')
    # the CSV holds the same values as the workbook
    cr = list(csv.reader(open('tests/_out/case_%d_daily.csv' % i, newline='', encoding='utf-8'), delimiter=',')); 
    if len(cr) != len(rows) or cr[0] != list(hdr): bad.append('csv shape %d' % i)
    else:
        for k in range(len(body)):
            if (cr[1 + k][col['Net minutes']] or '0') != str(body[k][col['Net minutes']] or 0): bad.append('csv/xlsx net minutes differ %d/%d' % (i, k))
# the workbook with characters that need escaping
wb = openpyxl.load_workbook('tests/_out/escape.xlsx'); s = {r[0]: r[1] for r in wb['Summary'].iter_rows(values_only=True)}
if s['Company'] != '<&"x">' or s['Employee'] != 'N': bad.append('escaped text: %r %r' % (s['Company'], s['Employee']))
print('checked 60 workbooks,', n, 'daily rows;', 'PROBLEMS:' if bad else 'all agree with the oracle'); [print(' ', b) for b in bad[:20]]
sys.exit(1 if bad else 0)
