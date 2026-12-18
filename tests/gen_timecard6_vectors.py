"""Independent oracle for Time Card Mode 06 (whole timesheet). Elapsed time is a set of distinct minutes on the clock; breaks are summed by type; every minute is then given a tier one at a time
inside each workweek (dates from Python's datetime); money uses Fractions. Written separately from the engines. Run: python3 tests/gen_timecard6_vectors.py"""
import json, random
from datetime import date, timedelta
from fractions import Fraction
from decimal import Decimal, ROUND_HALF_UP
random.seed(20261207)
EPOCH = date(1970, 1, 1)
def dn(d): return (d - EPOCH).days
def sun0(d): return (d.weekday() + 1) % 7
def hhmm(m): return '%02d:%02d' % (m // 60, m % 60)
def rh(fr): return int((Decimal(fr.numerator) / Decimal(fr.denominator)).quantize(Decimal('1'), rounding=ROUND_HALF_UP))
def cents(minutes, rate, mult): return rh(Fraction(minutes) * rate * mult / 60 * 100)
def punch(m, step, mode):
    if step <= 1: return m
    if mode == 'up': return -(-m // step) * step
    if mode == 'down': return (m // step) * step
    return ((2 * m + step) // (2 * step)) * step
def simulate(day_minutes, method, dO, dD, wO, wD):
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
PAID = {'ul': False, 'pl': True, 'ur': False, 'pr': True}
def hrs(m): return str(m // 60) if m % 60 == 0 else '%d:%02d' % (m // 60, m % 60)
cases = []
for k in range(300):
    n = random.choice([1, 7, 7, 10, 14, 14, 21, 28, 31]); s = date(2025, 12, 1) + timedelta(days=random.randint(0, 500)); wk = random.randint(0, 6)
    step = random.choice([0, 0, 0, 5, 15]); mode = random.choice(['nearest', 'up', 'down'])
    days = []; nets = []; per_day_types = []
    for i in range(n):
        if random.random() < 0.2: days.append({'shifts': [['', '']], 'breaks': []}); nets.append(0); per_day_types.append({}); continue
        nsh = random.choice([1, 1, 1, 2, 3]); span = 1440 // nsh; shifts = []
        for sh in range(nsh):
            a = sh * span + random.randrange(0, 4) * 15; dur = min(random.choice([60, 120, 180, 240, 300, 360, 480, 540, 600]), span - 90)
            if dur <= 0: continue
            if nsh == 1 and random.random() < 0.25: a = random.choice([1320, 1260, 1200]); dur = random.choice([360, 480, 540])
            shifts.append((a, (a + dur) % 1440))
        if not shifts: days.append({'shifts': [['', '']], 'breaks': []}); nets.append(0); per_day_types.append({}); continue
        spans = []
        for a, b in shifts:
            ra, rb = punch(a, step, mode) % 1440, punch(b, step, mode) % 1440; spans.append((ra, (rb - ra) % 1440))
        bad = any(spans[x][1] > 0 and spans[y][1] > 0 and spans[x][0] < spans[y][0] + spans[y][1] and spans[y][0] < spans[x][0] + spans[x][1] for x in range(len(spans)) for y in range(x + 1, len(spans)))
        if bad: days.append({'shifts': [['', '']], 'breaks': []}); nets.append(0); per_day_types.append({}); continue
        clock = set()
        for ra, d in spans:
            for j in range(d): clock.add(ra + j)
        el = len(clock); brs = []; unpaid = paid = 0; tot = {}
        for _ in range(random.choice([0, 0, 1, 2, 3])):
            t = random.choice(['ul', 'pl', 'ur', 'pr', 'cu']); mins = random.choice([5, 10, 15, 20, 30, 45])
            if t == 'cu': p = random.random() < 0.5; lab = random.choice(['Tea', 'Prayer']); brs.append({'type': t, 'min': str(mins), 'label': lab, 'paid': p}); key = 'cu:' + lab.lower() + ':' + ('p' if p else 'u')
            else: p = PAID[t]; brs.append({'type': t, 'min': str(mins), 'label': '', 'paid': False}); key = t
            tot[key] = tot.get(key, 0) + mins
            if p: paid += mins
            else: unpaid += mins
        d = {'shifts': [[hhmm(a), hhmm(b)] for a, b in shifts], 'breaks': brs}
        if paid + unpaid > el: days.append(d); nets.append(0); per_day_types.append({}); continue
        days.append(d); nets.append(el - unpaid); per_day_types.append(tot)
    method = random.choice(['none', 'daily', 'weekly', 'combined', 'combined']); dO = random.choice([None, 420, 480, 540]); dD = random.choice([None, None, 600, 720]); wO = random.choice([None, 1800, 2400]); wD = random.choice([None, None, 2880, 3000])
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
        res = simulate([nets[i] for i in g], method, dO, dD, wO, wD)
        for i, x in zip(g, res): per[i] = x
        weeks.append({'from': g[0], 'count': len(g), 'net': sum(nets[i] for i in g), **{f: sum(x[f] for x in res) for f in ('reg', 'ot', 'dt')}})
    withrate = random.random() < 0.8
    rate = random.choice(['500', '18.75', '12.3333', '7']); m1 = random.choice(['1', '1.5', '2']); m2 = random.choice(['2', '2.5', '3'])
    if Fraction(Decimal(m2)) < Fraction(Decimal(m1)): m2 = m1
    R = Fraction(Decimal(rate)); M1 = Fraction(Decimal(m1)); M2 = Fraction(Decimal(m2))
    tot = {f: sum(x[f] for x in per) for f in ('reg', 'ot', 'dt', 'dailyOT', 'dailyDT', 'weeklyOT', 'weeklyDT')}
    bt = {}
    for t in per_day_types:
        for kk, v in t.items(): bt[kk] = bt.get(kk, 0) + v
    pay = None
    if withrate:
        pay = {'reg': cents(tot['reg'], R, Fraction(1)), 'ot': cents(tot['ot'], R, M1), 'dt': cents(tot['dt'], R, M2)}; pay['total'] = pay['reg'] + pay['ot'] + pay['dt']
        pay['weeks'] = [[cents(w['reg'], R, Fraction(1)), cents(w['ot'], R, M1), cents(w['dt'], R, M2)] for w in weeks]
    cases.append({'start': dn(s), 'wk': wk, 'step': step, 'mode': mode, 'days': days, 'method': method, 'dO': '' if dO is None else hrs(dO), 'dD': '' if dD is None else hrs(dD), 'wO': '' if wO is None else hrs(wO), 'wD': '' if wD is None else hrs(wD),
                  'rate': rate if withrate else '', 'm1': m1, 'm2': m2, 'expect': {'nets': nets, 'perDay': per, 'weeks': weeks, 'tot': tot, 'byType': bt, 'pay': pay}})
json.dump({'cases': cases}, open('tests/timecard6_vectors.json', 'w')); print('wrote', len(cases), 'timesheets')
