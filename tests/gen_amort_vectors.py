"""Independent vectors for tools/amort_engine.js (Loan Amortization Calculator, Mode 01).
Python Decimal at 60 digits: annuity payment rounded half up to the cent, interest rounded half up each month, last payment clears the balance,
extra principal credited after the regular instalment and capped at the balance. Run: python3 tests/gen_amort_vectors.py"""
import json, random, calendar
from decimal import Decimal as D, getcontext, ROUND_HALF_UP
getcontext().prec = 60
Q = D('0.01')
def addm(y, m, d, k):
    t = y * 12 + (m - 1) + k; yy, mm = divmod(t, 12); mm += 1
    return yy, mm, min(d, calendar.monthrange(yy, mm)[1])
MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
def run(P, rate, n, start, mx=0, yx=0, ym=None, lumps=()):
    y0, m0, d0 = start; ym = ym or m0
    r = D(rate) / 1200
    emi = (D(P) / n if r == 0 else D(P) * r / (1 - (1 + r) ** -n)).quantize(Q, ROUND_HALF_UP)
    bal = D(P); ti = D(0); ex_t = D(0); lump = {}
    for a, b in lumps: lump[a] = lump.get(a, D(0)) + D(b)
    cnt = 0; last = None; lastpay = None; rows = []
    for i in range(1, n + 1):
        y, m, d = addm(y0, m0, d0, i)
        it = (bal * r).quantize(Q, ROUND_HALF_UP)
        pay = bal + it if (i == n or bal + it <= emi) else emi
        after = bal - (pay - it)
        ex = D(0)
        if after > 0:
            ex = D(mx) + (D(yx) if m == ym else 0) + lump.get(i, 0)
            ex = min(ex, after)
        bal = after - ex; ti += it; ex_t += ex; cnt = i; last = (y, m, d); lastpay = pay
        rows.append((i, str(bal)))
        if bal == 0: break
    return dict(emi=str(emi), interest=str(ti), instalments=cnt, extra=str(ex_t), last=f"{last[2]} {MON[last[1]-1]} {last[0]}", lastpay=str(lastpay), bal=dict(rows))
random.seed(20261126)
V = []
def add(P, rate, yrs, mos, start, **kw):
    n = yrs * 12 + mos
    r0 = D(rate) / 1200
    if r0 > 0 and n > 1:
        e0 = (D(P) * r0 / (1 - (1 + r0) ** -n)).quantize(Q, ROUND_HALF_UP)
        if e0 <= (D(P) * r0).quantize(Q, ROUND_HALF_UP): return  # the engine refuses these: the instalment does not cover the first interest
    res = run(P, rate, n, start, **kw)
    V.append(dict(amount=str(P), rate=str(rate), years=str(yrs), months=str(mos), start='%04d-%02d-%02d' % start, mx=str(kw.get('mx', 0)), yx=str(kw.get('yx', 0)), ym=str(kw.get('ym', start[1])), lumps=[[str(a), str(b)] for a, b in kw.get('lumps', ())], res={k: v for k, v in res.items() if k != 'bal'}, bal={k: res['bal'][k] for k in list(res['bal'])[::max(1, len(res['bal']) // 8)]}))
# fixed cases: the Calculator.net example in the CEO note, the CEO interface example, edge cases
add(200000, '6', 15, 0, (2027, 1, 1)); add(5000000, '8.5', 20, 0, (2027, 1, 15)); add(5000000, '8.5', 20, 0, (2027, 1, 15), mx=5000)
add(5000000, '8.5', 20, 0, (2027, 1, 15), yx=100000, ym=3); add(5000000, '8.5', 20, 0, (2027, 1, 15), lumps=[(36, 200000)])
add(5000000, '8.5', 20, 0, (2027, 1, 15), lumps=[(24, 100000), (60, 200000)], mx=5000)
add(120000, '0', 10, 0, (2027, 3, 31)); add(1200, '12', 0, 1, (2027, 1, 31)); add(1200, '12', 0, 2, (2027, 12, 31)); add(100000, '7.25', 1, 0, (2028, 2, 29))
add(100000, '9', 5, 0, (2027, 1, 1), mx=100000)   # extra larger than the balance, capped
add(100000, '9', 5, 0, (2027, 1, 1), lumps=[(60, 50000)])   # extra in the final month
add(100000, '9', 5, 0, (2027, 1, 1), lumps=[(70, 50000)])   # after the end, ignored
add(100000, '9', 5, 0, (2027, 1, 1), lumps=[(12, 10000), (12, 5000)])  # same payment number twice
add(1, '5', 0, 1, (2027, 1, 1)); add(5, '100', 1, 0, (2027, 1, 1)); add(99999999999, '0.0001', 100, 0, (2027, 1, 1)); add(1000000, '100', 5, 0, (2027, 1, 1))
add(250000, '3.3333', 30, 0, (2027, 6, 30), mx=250); add(75000, '24', 3, 6, (2027, 8, 31), yx=1000, ym=8)
for _ in range(120):
    P = random.choice([random.randint(1000, 100000), random.randint(100000, 50000000)]) + random.choice([0, 0, 0.25, 0.5, 0.99])
    rate = random.choice(['0', '1', '3.5', '6', '8.5', '10.75', '12', '18', '24', '36', '%.4f' % random.uniform(0.0001, 40)])
    yrs, mos = random.choice([(random.randint(0, 30), random.randint(0, 11)), (random.randint(1, 40), 0)])
    if yrs * 12 + mos < 1: mos = 7
    start = (random.randint(2020, 2060), random.randint(1, 12), random.randint(1, 31))
    try: calendar.monthrange(start[0], start[1])
    except Exception: continue
    start = (start[0], start[1], min(start[2], calendar.monthrange(start[0], start[1])[1]))
    n = yrs * 12 + mos; kw = {}
    if random.random() < .5: kw['mx'] = random.choice([100, 500, 2500, 10000])
    if random.random() < .3: kw['yx'] = random.choice([5000, 20000]); kw['ym'] = random.randint(1, 12)
    if random.random() < .4: kw['lumps'] = [(random.randint(1, n), random.choice([1000, 25000, 100000])) for _ in range(random.randint(1, 3))]
    P = D(str(P)).quantize(Q)
    add(str(P), rate, yrs, mos, start, **kw)
json.dump(dict(solve=V, bad=[
  dict(amount='abc', rate='6', years='5', months='0', start='2027-01-01'), dict(amount='-5', rate='6', years='5', months='0', start='2027-01-01'), dict(amount='0', rate='6', years='5', months='0', start='2027-01-01'),
  dict(amount='1000', rate='-1', years='5', months='0', start='2027-01-01'), dict(amount='1000', rate='101', years='5', months='0', start='2027-01-01'), dict(amount='1000', rate='6', years='0', months='0', start='2027-01-01'),
  dict(amount='1000', rate='6', years='101', months='0', start='2027-01-01'), dict(amount='1000', rate='6', years='5', months='0', start='2027-02-30'), dict(amount='1000', rate='6', years='5', months='0', start='01/01/2027'),
  dict(amount='1000.123', rate='6', years='5', months='0', start='2027-01-01'), dict(amount='1000', rate='6', years='5', months='0', start='2027-01-01', monthlyExtra='x'), dict(amount='1000', rate='6.12345', years='5', months='0', start='2027-01-01'),
  dict(amount='1000', rate='6', years='5.5', months='0', start='2027-01-01'), dict(amount='1000', rate='6', years='5', months='0', start='2027-01-01', lumps=[dict(n='0', amount='10')]),
  dict(amount='1000', rate='6', years='5', months='0', start='2027-01-01', lumps=[dict(n='3', amount='')]), dict(amount='100000000001', rate='6', years='5', months='0', start='2027-01-01'), dict(amount='21780', rate='33.9917', years='36', months='0', start='2032-01-23')],
  empty=[dict(amount='', rate='6', years='5', months='0', start='2027-01-01'), dict(amount='1000', rate='', years='5', months='0', start='2027-01-01'), dict(amount='1000', rate='6', years='', months='', start='2027-01-01'), dict(amount='1000', rate='6', years='5', months='0', start='')]), open('tests/amort_vectors.json', 'w'))
print(len(V), 'vectors')
