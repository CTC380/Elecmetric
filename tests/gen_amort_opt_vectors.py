"""Independent vectors for tools/amort_engine.js optimize() (Loan Amortization Calculator, Mode 04: extra payments, Strategy A and B, step-up, target solver).
Python Decimal at 60 digits, written separately from the JavaScript. Rules: annuity payment rounded half up to the cent; interest rounded half up each month on the opening balance;
the last payment clears the balance; extra principal credited after the instalment and capped at the balance; Strategy A keeps the instalment; Strategy B recalculates the instalment over the
remaining months after every month with an extra payment; the step-up raises the extra monthly payment each loan year (fixed amount, or a percentage rounded half up to the cent each year).
Run: python3 tests/gen_amort_opt_vectors.py"""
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
def sched(P, rate, n, start, mx, yx, ym, lumps, step, strat):
    y0, m0, d0 = start; r = D(rate) / 1200; emi = emi_of(D(P), r, n); bal = D(P); ti = D(0); ex_t = D(0); cnt = 0; last = None; lastpay = None; lastsched = None; rows = []
    lump = {}
    for a, b in lumps: lump[a] = lump.get(a, D(0)) + D(b)
    mon = {1: D(mx)}
    def monthly(k):
        if step is None or k <= 1: return D(mx)
        if k not in mon:
            prev = monthly(k - 1)
            mon[k] = prev + D(step[1]) if step[0] == 'amt' else (prev * (100 + D(step[1])) / 100).quantize(Q, ROUND_HALF_UP)
        return mon[k]
    log = []
    for i in range(1, n + 1):
        y, m, d = addm(y0, m0, d0, i)
        it = (bal * r).quantize(Q, ROUND_HALF_UP)
        sc = emi; pay = bal + it if (i == n or bal + it <= emi) else emi
        after = bal - (pay - it); ex = D(0)
        if after > 0:
            ex = monthly((i + 11) // 12) + (D(yx) if m == ym else 0) + lump.get(i, 0); ex = min(ex, after)
        bal = after - ex; ti += it; ex_t += ex; cnt = i; last = (y, m, d); lastpay = pay; lastsched = sc; rows.append((i, bal, ex))
        if not log or log[-1] != sc: log.append(sc)
        if bal == 0: break
        if strat == 'B' and ex > 0 and i < n: emi = emi_of(bal, r, n - i)
    return dict(first=str(rows and emi_of(D(P), r, n)), instalments=cnt, interest=str(ti), extra=str(ex_t), payoff="%d %s %d" % (last[2], MON[last[1]-1], last[0]), lastpay=str(lastpay), lastsched=str(lastsched), changes=len(log), emilog=[str(x) for x in log[:4]], rows=rows)
def bal_at(rows, k, P):
    if k == 0: return str(D(P))
    if k >= len(rows): return '0.00'
    return str(rows[k - 1][1])
def target(P, rate, n, start, mx, yx, ym, lumps, step, T):
    r = D(rate) / 1200
    def fits(x):
        st = step if (step and (step[0] == 'amt' or x > 0)) else None
        return sched(P, rate, n, start, x, yx, ym, lumps, st, 'A')['instalments'] <= T
    if T >= n: return dict(status='beyond')
    if fits(D(0)): return dict(status='already', monthly='0.00')
    lo, hi = 0, int(D(P) * 100)
    while hi - lo > 1:
        mid = (lo + hi) // 2
        if fits(D(mid) / 100): hi = mid
        else: lo = mid
    return dict(status='found', monthly=str((D(hi) / 100).quantize(Q)))
random.seed(20261127)
V = []
def add(P, rate, yrs, mos, start, mx=0, yx=0, ym=None, lumps=(), step=None, bk=12, T=None):
    n = yrs * 12 + mos; ym = ym or start[1]; r0 = D(rate) / 1200
    if r0 > 0 and n > 1:
        e0 = emi_of(D(P), r0, n)
        if e0 <= (D(P) * r0).quantize(Q, ROUND_HALF_UP): return
    lp = [((y - 1) * 12 + m, a) for y, m, a in lumps]
    o = sched(P, rate, n, start, mx, yx, ym, lp, None, 'A'); a = sched(P, rate, n, start, mx, yx, ym, lp, step, 'A'); b = sched(P, rate, n, start, mx, yx, ym, lp, step, 'B')
    base = sched(P, rate, n, start, 0, 0, ym, [], None, 'A')
    rec = dict(amount=str(P), rate=str(rate), years=str(yrs), months=str(mos), start='%04d-%02d-%02d' % start, mx=str(mx), yx=str(yx), ym=str(ym), lumps=[[str(y), str(m), str(x)] for y, m, x in lumps],
               step=None if step is None else [step[0], str(step[1])], bk=bk, orig=dict(interest=base['interest'], instalments=base['instalments'], payoff=base['payoff']),
               A={k: v for k, v in a.items() if k != 'rows'}, B={k: v for k, v in b.items() if k != 'rows'}, balA=bal_at(a['rows'], bk, P), balB=bal_at(b['rows'], bk, P), balO=bal_at(base['rows'], bk, P))
    if T: rec['T'] = T; rec['target'] = target(P, rate, n, start, mx, yx, ym, lp, step, T)
    V.append(rec)
add(5000000, '8.5', 20, 0, (2027, 1, 15), mx=5000, T=180)
add(5000000, '8.5', 20, 0, (2027, 1, 15), yx=100000, ym=3, bk=60)
add(5000000, '8.5', 20, 0, (2027, 1, 15), lumps=[(3, 1, 200000)], bk=36, T=216)
add(5000000, '8.5', 20, 0, (2027, 1, 15), lumps=[(2, 1, 100000), (5, 6, 200000)], bk=72)
add(5000000, '8.5', 20, 0, (2027, 1, 15), mx=5000, step=('amt', 1000), bk=120, T=120)
add(5000000, '8.5', 20, 0, (2027, 1, 15), mx=5000, step=('pct', 10), bk=24)
add(5000000, '8.5', 20, 0, (2027, 1, 15), step=('amt', 2000), T=150)
add(200000, '6', 15, 0, (2027, 1, 1), mx=500, T=120); add(200000, '6', 15, 0, (2027, 1, 1), lumps=[(1, 1, 50000)], bk=1)
add(100000, '9', 5, 0, (2027, 1, 1), mx=100000); add(100000, '9', 5, 0, (2027, 1, 1), lumps=[(5, 12, 50000)]); add(100000, '9', 5, 0, (2027, 1, 1), lumps=[(6, 1, 50000)])
add(120000, '0', 10, 0, (2027, 3, 31), mx=1000, T=60); add(1200, '12', 0, 2, (2027, 12, 31), mx=100); add(1, '5', 0, 1, (2027, 1, 1), mx=1)
add(99999999999, '0.0001', 100, 0, (2027, 1, 1), mx=100000, T=600); add(1000000, '100', 5, 0, (2027, 1, 1), mx=5000, bk=0)
add(250000, '3.3333', 30, 0, (2027, 6, 30), mx=250, step=('pct', 5.5), T=240); add(75000, '24', 3, 6, (2027, 8, 31), yx=1000, ym=8, bk=100)
for _ in range(110):
    P = random.choice([random.randint(1000, 100000), random.randint(100000, 50000000)]) + random.choice([0, 0, 0.25, 0.5, 0.99])
    rate = random.choice(['0', '1', '3.5', '6', '8.5', '10.75', '12', '18', '24', '36', '%.4f' % random.uniform(0.0001, 40)])
    yrs, mos = random.choice([(random.randint(0, 25), random.randint(0, 11)), (random.randint(1, 35), 0)])
    if yrs * 12 + mos < 1: mos = 7
    s = (random.randint(2020, 2060), random.randint(1, 12), random.randint(1, 31)); s = (s[0], s[1], min(s[2], calendar.monthrange(s[0], s[1])[1]))
    n = yrs * 12 + mos; kw = {}
    if random.random() < .6: kw['mx'] = random.choice([100, 500, 2500, 10000])
    if random.random() < .35: kw['yx'] = random.choice([5000, 20000]); kw['ym'] = random.randint(1, 12)
    if random.random() < .45: kw['lumps'] = [(random.randint(1, max(1, n // 12)), random.randint(1, 12), random.choice([1000, 25000, 100000])) for _ in range(random.randint(1, 3))]
    if random.random() < .3: kw['step'] = random.choice([('amt', 100), ('amt', 1000), ('pct', 10), ('pct', 3.25)])
    if not any(k in kw for k in ('mx', 'yx', 'lumps')) and not (kw.get('step') and kw['step'][0] == 'amt'): kw['mx'] = 250
    kw['bk'] = random.choice([0, 1, 12, 60, n // 2, n + 5])
    if random.random() < .4: kw['T'] = random.randint(1, n + 3)
    add(str(D(str(P)).quantize(Q)), rate, yrs, mos, s, **kw)
json.dump(dict(opt=V), open('tests/amort_opt_vectors.json', 'w'))
print(len(V), 'vectors,', sum(1 for v in V if 'target' in v), 'with a target')
