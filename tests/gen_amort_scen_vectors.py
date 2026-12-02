"""Independent vectors for tools/amort_engine.js compare() (Loan Amortization Calculator, Mode 05: scenario comparison).
Python Decimal at 60 digits, written separately from the JavaScript. Same rules as Mode 01: annuity payment rounded half up to the cent, interest rounded half up each month on the opening balance,
the last payment clears the balance, extra payments credited to principal after the instalment and capped at the balance, the instalment unchanged. The yearly extra is paid in the month of the start date;
a one-time payment is paid with the first payment of its loan year. Run: python3 tests/gen_amort_scen_vectors.py"""
import json, random, calendar
from decimal import Decimal as D, getcontext, ROUND_HALF_UP
getcontext().prec = 60
Q = D('0.01')
MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
def addm(y, m, d, k):
    t = y * 12 + (m - 1) + k; yy, mm = divmod(t, 12); mm += 1
    return yy, mm, min(d, calendar.monthrange(yy, mm)[1])
def emi_of(P, r, m):
    return (P / m if r == 0 else P * r / (1 - (1 + r) ** -m)).quantize(Q, ROUND_HALF_UP)
def run(P, rate, n, start, mx, yx, lump):
    y0, m0, d0 = start; r = D(rate) / 1200; emi = emi_of(D(P), r, n); bal = D(P); ti = D(0); ex_t = D(0); rows = []; last = None
    for i in range(1, n + 1):
        y, m, d = addm(y0, m0, d0, i)
        it = (bal * r).quantize(Q, ROUND_HALF_UP); pay = bal + it if (i == n or bal + it <= emi) else emi
        after = bal - (pay - it); ex = D(0)
        if after > 0:
            ex = D(mx) + (D(yx) if m == m0 else 0) + (D(lump[1]) if lump and i == (lump[0] - 1) * 12 + 1 else 0); ex = min(ex, after)
        bal = after - ex; ti += it; ex_t += ex; last = (y, m, d); rows.append((i, bal, it, pay - it, ex))
        if bal == 0: break
    return dict(emi=emi, n=len(rows), interest=ti, extra=ex_t, payoff="%d %s %d" % (last[2], MON[last[1]-1], last[0]), rows=rows)
random.seed(20261127)
V = []
def one(P, start, bk, base, scen):
    res = []
    for s in scen:
        n = s['years'] * 12 + s['months']; r0 = D(s['rate']) / 1200
        if r0 > 0 and n > 1 and emi_of(D(P), r0, n) <= (D(P) * r0).quantize(Q, ROUND_HALF_UP): return
        res.append((s, run(P, s['rate'], n, start, s['mx'], s['yx'], (s['ly'], s['la']) if s['ly'] else None)))
    b0 = res[base][1]
    rec = dict(amount=str(P), start='%04d-%02d-%02d' % start, bk=bk, base=base, scen=[], best=None)
    for s, z in res:
        rows = z['rows']; yrs = (len(rows) + 11) // 12
        bal_y = [str(rows[min(12 * k, len(rows)) - 1][1]) for k in range(1, yrs + 1)]
        int_y = [str(sum(x[2] for x in rows[12 * (k - 1):12 * k])) for k in range(1, yrs + 1)]
        bal_k = str(D(P)) if bk == 0 else '0.00' if bk >= len(rows) else str(rows[bk - 1][1])
        rec['scen'].append(dict(inp=s, emi=str(z['emi']), n=z['n'], interest=str(z['interest']), total=str(D(P) + z['interest']), extra=str(z['extra']), payoff=z['payoff'], bal=bal_k, vsInterest=str(b0['interest'] - z['interest']), vsMonths=b0['n'] - z['n'], balYear=bal_y, intYear=int_y))
    mn = lambda key: [i for i, (s, z) in enumerate(res) if key(z) == min(key(w) for _, w in res)]
    rec['best'] = dict(interest=mn(lambda z: z['interest']), duration=mn(lambda z: z['n']), instalment=mn(lambda z: z['emi']))
    V.append(rec)
sp = lambda rate, y, m=0, mx=0, yx=0, ly=None, la=0: dict(rate=rate, years=y, months=m, mx=mx, yx=yx, ly=ly, la=la)
one(5000000, (2027, 1, 15), 60, 0, [sp('8.5', 20), sp('8.5', 20, mx=5000), sp('8.5', 15), sp('8', 20, mx=5000)])   # the CEO note's example
one(5000000, (2027, 1, 1), 12, 0, [sp('8.5', 20), sp('8.5', 20, ly=3, la=200000), sp('8.5', 20, yx=100000)])
one(200000, (2027, 1, 1), 0, 1, [sp('6', 15), sp('5', 15), sp('7', 15), sp('6', 10)])
one(1000, (2027, 3, 31), 5, 0, [sp('0', 1), sp('0', 0, 6)])
one(99999999999, (2027, 1, 1), 600, 0, [sp('0.0001', 100), sp('100', 5)])
for _ in range(45):
    P = str(D(str(random.choice([random.randint(1000, 100000), random.randint(100000, 50000000)]) + random.choice([0, 0, 0.5, 0.99]))).quantize(Q))
    start = (random.randint(2020, 2060), random.randint(1, 12), 1); start = (start[0], start[1], random.randint(1, calendar.monthrange(start[0], start[1])[1]))
    scen = []
    for _k in range(random.randint(2, 6)):
        yrs, mos = random.choice([(random.randint(0, 25), random.randint(0, 11)), (random.randint(1, 35), 0)])
        if yrs * 12 + mos < 1: mos = 5
        s = sp(random.choice(['0', '1', '3.5', '6', '8.5', '10.75', '12', '18', '%.4f' % random.uniform(0.0001, 40)]), yrs, mos)
        if random.random() < .5: s['mx'] = random.choice([100, 500, 2500, 10000])
        if random.random() < .3: s['yx'] = random.choice([5000, 20000])
        if random.random() < .3: s['ly'] = random.randint(1, max(1, yrs)); s['la'] = random.choice([1000, 25000, 100000])
        scen.append(s)
    one(P, start, random.choice([0, 1, 12, 60, 120, 5000 % 1200]), random.randrange(len(scen)), scen)
json.dump(dict(scen=V), open('tests/amort_scen_vectors.json', 'w'))
print(len(V), 'scenario sets,', sum(len(v['scen']) for v in V), 'scenarios')
