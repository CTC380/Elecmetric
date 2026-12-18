"""Independent oracle for Time Card Mode 04 (Overtime). Written by simulation, not by the engine's closed-form splits: every minute of every day is visited in order,
given a tier by the stated rule, and counted. Dates come from Python's datetime. Money uses Fractions. Run: python3 tests/gen_timecard4_vectors.py"""
import json, random
from datetime import date, timedelta
from fractions import Fraction
from decimal import Decimal, ROUND_HALF_UP
random.seed(20261205)
EPOCH = date(1970, 1, 1)
def dn(d): return (d - EPOCH).days
def sun0(d): return (d.weekday() + 1) % 7
def cents(minutes, rate, mult):
    v = Fraction(minutes) * rate * mult / 60
    return int((Decimal(v.numerator) / Decimal(v.denominator) * 100).quantize(Decimal('1'), rounding=ROUND_HALF_UP))
def simulate(day_minutes, method, dO, dD, wO, wD):
    """returns per-day dict of reg/ot/dt and which rule made each overtime or double-time minute"""
    useD = method in ('daily', 'combined'); useW = method in ('weekly', 'combined'); c = 0; out = []
    for h in day_minutes:
        r = dict(reg=0, ot=0, dt=0, dailyOT=0, dailyDT=0, weeklyOT=0, weeklyDT=0)
        for k in range(h):
            if useD and dD is not None and k >= dD: r['dt'] += 1; r['dailyDT'] += 1; continue
            if useD and dO is not None and k >= dO: r['ot'] += 1; r['dailyOT'] += 1; continue
            if useW and wD is not None and c >= wD: r['dt'] += 1; r['weeklyDT'] += 1
            elif useW and wO is not None and c >= wO: r['ot'] += 1; r['weeklyOT'] += 1
            else: r['reg'] += 1
            c += 1
        out.append(r)
    return out
def hrs(m):
    if random.random() < 0.5 or m % 60 == 0: return (str(m // 60) if m % 60 == 0 else '%d:%02d' % (m // 60, m % 60))
    return '%d:%02d' % (m // 60, m % 60)
cases = []
for k in range(500):
    n = random.choice([1, 7, 7, 10, 14, 14, 21, 28, 31, 45]); s = date(2025, 12, 1) + timedelta(days=random.randint(0, 500)); wk = random.randint(0, 6)
    mins = [0 if random.random() < 0.2 else random.choice([60, 120, 240, 300, 360, 420, 450, 480, 510, 540, 600, 660, 720, 780, 840, 900, 1080, 1440]) for _ in range(n)]
    method = random.choice(['daily', 'weekly', 'combined', 'combined', 'combined'])
    dO = random.choice([None, 360, 420, 480, 540]); dD = random.choice([None, None, 600, 720, 780]); wO = random.choice([None, 1800, 2400, 2640]); wD = random.choice([None, None, 2880, 3000, 3600])
    if dO is not None and dD is not None and dD < dO: dD = dO
    if wO is not None and wD is not None and wD < wO: wD = wO
    anyD = dO is not None or dD is not None; anyW = wO is not None or wD is not None
    if method == 'daily' and not anyD: dO = 480
    if method == 'weekly' and not anyW: wO = 2400
    if method == 'combined' and not anyD and not anyW: wO = 2400
    groups = []; cur = []
    for i in range(n):
        dd = s + timedelta(days=i)
        if i == 0 or sun0(dd) == wk:
            if cur: groups.append(cur)
            cur = []
        cur.append(i)
    groups.append(cur)
    per = [None] * n; weeks = []
    for g in groups:
        res = simulate([mins[i] for i in g], method, dO, dD, wO, wD)
        for i, x in zip(g, res): per[i] = x
        weeks.append({'from': g[0], 'count': len(g), **{f: sum(x[f] for x in res) for f in ('reg', 'ot', 'dt')}})
    rate = random.choice(['500', '18.75', '12.3333', '7', '1250.5']); m1 = random.choice(['1', '1.5', '1.25', '2']); m2 = random.choice(['2', '2.5', '3', '1.3333'])
    if Fraction(Decimal(m2)) < Fraction(Decimal(m1)): m2 = m1
    R = Fraction(Decimal(rate)); M1 = Fraction(Decimal(m1)); M2 = Fraction(Decimal(m2))
    tot = {f: sum(x[f] for x in per) for f in ('reg', 'ot', 'dt', 'dailyOT', 'dailyDT', 'weeklyOT', 'weeklyDT')}
    wp = [[cents(w['reg'], R, Fraction(1)), cents(w['ot'], R, M1), cents(w['dt'], R, M2)] for w in weeks]
    cases.append({'start': dn(s), 'wk': wk, 'hours': [hrs(m) if m else random.choice(['', '0', '0:00']) for m in mins], 'mins': mins, 'method': method,
                  'dO': '' if dO is None else hrs(dO), 'dD': '' if dD is None else hrs(dD), 'wO': '' if wO is None else hrs(wO), 'wD': '' if wD is None else hrs(wD), 'rate': rate, 'm1': m1, 'm2': m2,
                  'expect': {'perDay': per, 'weeks': weeks, 'tot': tot, 'pay': [cents(tot['reg'], R, Fraction(1)), cents(tot['ot'], R, M1), cents(tot['dt'], R, M2)], 'weekPay': wp}})
json.dump({'cases': cases}, open('tests/timecard4_vectors.json', 'w')); print('wrote', len(cases), 'cases')
