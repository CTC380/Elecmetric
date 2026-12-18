"""Independent oracle for Time Card Mode 02 (periods and workweeks). Uses Python's datetime/calendar for all dates and classifies every worked minute one at a time.
Run: python3 tests/gen_timecard2_vectors.py  (writes tests/timecard2_vectors.json)"""
import json, random, calendar
from datetime import date, timedelta
from fractions import Fraction
from decimal import Decimal, ROUND_HALF_UP
random.seed(20261203)
EPOCH = date(1970, 1, 1)
def dn(d): return (d - EPOCH).days
def hhmm(m): return '%02d:%02d' % (m // 60, m % 60)
def punch(m, step, mode):
    if step <= 1: return m
    if mode == 'up': return -(-m // step) * step
    if mode == 'down': return (m // step) * step
    return ((2 * m + step) // (2 * step)) * step
def money(minutes, rate, mult=Fraction(1)):
    v = Fraction(minutes) * rate * mult / 60
    return int((Decimal(v.numerator) / Decimal(v.denominator) * 100).quantize(Decimal('1'), rounding=ROUND_HALF_UP))
def classify(nets, method, D, W):
    out = []; wreg = 0; wall = 0
    for h in nets:
        reg = ot = 0; dc = 0
        for _ in range(h):
            if method == 'daily': 
                if D is not None and dc >= D: ot += 1
                else: reg += 1
            elif method == 'weekly':
                if W is not None and wall >= W: ot += 1
                else: reg += 1
            elif method == 'combined':
                if D is not None and dc >= D: ot += 1
                elif W is not None and wreg >= W: ot += 1
                else: reg += 1
                if not (D is not None and dc >= D): wreg += 1
            else: reg += 1
            dc += 1; wall += 1
        out.append((reg, ot))
    return out
def sunday_based(d): return (d.weekday() + 1) % 7  # python Monday=0 -> Sunday=0

# ---- period ranges ----
ranges = []
def addr(t, s, e=None):
    r = {'type': t, 'start': dn(s), 'end': None if e is None else dn(e)}
    if t == 'daily': n = 1; st = s
    elif t == 'weekly': n = 7; st = s
    elif t == 'biweekly': n = 14; st = s
    elif t == 'semimonthly':
        last = date(s.year, s.month, 15) if s.day <= 15 else date(s.year, s.month, calendar.monthrange(s.year, s.month)[1]); n = (last - s).days + 1; st = s
    elif t == 'monthly': st = s.replace(day=1); n = calendar.monthrange(s.year, s.month)[1]
    else:
        n = (e - s).days + 1; st = s
        if n < 1: r['expect'] = None; ranges.append(r); return
        if n > 62: r['expect'] = None; ranges.append(r); return
    r['expect'] = {'start': dn(st), 'n': n}; ranges.append(r)
for _ in range(120):
    s = date(2024, 1, 1) + timedelta(days=random.randint(0, 1500)); t = random.choice(['daily', 'weekly', 'biweekly', 'semimonthly', 'monthly'])
    addr(t, s)
for s in [date(2024, 2, 1), date(2024, 2, 20), date(2026, 2, 16), date(2026, 12, 16), date(2026, 12, 15), date(2026, 12, 1), date(2028, 2, 10)]:
    for t in ['semimonthly', 'monthly']: addr(t, s)
addr('custom', date(2026, 12, 1), date(2026, 12, 31)); addr('custom', date(2026, 12, 5), date(2026, 12, 5)); addr('custom', date(2026, 12, 5), date(2026, 12, 4)); addr('custom', date(2026, 1, 1), date(2026, 3, 3)); addr('custom', date(2026, 1, 1), date(2026, 3, 2))

# ---- random periods ----
def make_day(step, mode, paid):
    if random.random() < 0.2: return {'shifts': [['', '']], 'brk': ''}, 0
    nsh = random.choice([1, 1, 1, 2]); starts = sorted(random.sample(range(0, 80), nsh)); shifts = []; last = -1
    for s in starts:
        a = s * 15
        if a <= last: continue
        dur = random.choice([60, 120, 180, 240, 300, 360, 420, 480, 540, 600, 645, 690])
        if nsh > 1: dur = min(dur, 240)
        if nsh > 1 and a + dur >= 1440: continue
        last = a + dur; shifts.append((a, (a + dur) % 1440))
    if not shifts: return {'shifts': [['', '']], 'brk': ''}, 0
    spans = []; el = 0
    for a, b in shifts:
        ra, rb = punch(a, step, mode) % 1440, punch(b, step, mode) % 1440; d = (rb - ra) % 1440; spans.append((ra, ra + d)); el += d
    for x in range(len(spans)):
        for y in range(x + 1, len(spans)):
            if spans[x][1] > spans[x][0] and spans[y][1] > spans[y][0] and spans[x][0] < spans[y][1] and spans[y][0] < spans[x][1]: return {'shifts': [['', '']], 'brk': ''}, 0
    brk = random.choice([0, 0, 15, 30, 45, 60])
    if not paid and brk > el: brk = 0
    return {'shifts': [[hhmm(a), hhmm(b)] for a, b in shifts], 'brk': str(brk) if brk else ''}, el - (0 if paid else brk)
periods = []
for k in range(300):
    n = random.choice([1, 7, 10, 14, 14, 14, 15, 21, 28, 30, 31, 45, 62]); s = date(2025, 11, 1) + timedelta(days=random.randint(0, 400)); wk = random.randint(0, 6)
    step = random.choice([0, 0, 5, 15, 30]); mode = random.choice(['nearest', 'up', 'down']); paid = random.random() < 0.2
    days = []; nets = []
    for i in range(n): d, nt = make_day(step, mode, paid); days.append(d); nets.append(nt)
    method = random.choice(['none', 'daily', 'weekly', 'combined', 'combined']); D = random.choice([None, 420, 480, 540]); W = random.choice([None, 1800, 2400, 2880])
    if method == 'daily' and D is None: D = 480
    if method == 'weekly' and W is None: W = 2400
    if method == 'combined' and D is None and W is None: W = 2400
    # workweeks by python weekday, not by the engine's formula
    groups = []; cur = []
    for i in range(n):
        dd = s + timedelta(days=i)
        if i == 0 or sunday_based(dd) == wk:
            if cur: groups.append(cur)
            cur = []
        cur.append(i)
    groups.append(cur)
    per = [None] * n; weeks = []
    for g in groups:
        c = classify([nets[i] for i in g], method, D, W)
        for i, x in zip(g, c): per[i] = x
        weeks.append({'from': g[0], 'count': len(g), 'reg': sum(x[0] for x in c), 'ot': sum(x[1] for x in c)})
    rate = random.choice(['500', '18.75', '12.3333', '1250.50', '7']); mult = random.choice(['1', '1.5', '2', '1.3333'])
    r = Fraction(Decimal(rate)); m = Fraction(Decimal(mult)); reg = sum(x[0] for x in per); ot = sum(x[1] for x in per)
    periods.append({'start': dn(s), 'wk': wk, 'days': days, 'paid': paid, 'step': step, 'mode': mode, 'method': method,
                    'daily': '' if D is None else str(D // 60), 'weekly': '' if W is None else str(W // 60), 'rate': rate, 'mult': mult,
                    'expect': {'nets': nets, 'perDay': per, 'weeks': weeks, 'reg': reg, 'ot': ot, 'regCents': money(reg, r), 'otCents': money(ot, r, m),
                               'weekPay': [[money(w['reg'], r), money(w['ot'], r, m)] for w in weeks]}})
json.dump({'ranges': ranges, 'periods': periods, 'weekdays': [[dn(date(2020, 1, 1) + timedelta(days=i)), sunday_based(date(2020, 1, 1) + timedelta(days=i))] for i in range(0, 4000, 37)]}, open('tests/timecard2_vectors.json', 'w'))
print('wrote', len(ranges), 'ranges,', len(periods), 'periods')
