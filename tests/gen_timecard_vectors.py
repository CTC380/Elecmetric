"""Independent oracle for the Time Card engine (Mode 01).
Written separately from tools/timecard_engine.js and by a different method: every worked minute is classified one at a time, in clock order,
with Fractions and decimal rounding for money. Run: python3 tests/gen_timecard_vectors.py  (writes tests/timecard_vectors.json)."""
import json, random
from fractions import Fraction
from decimal import Decimal, ROUND_HALF_UP

random.seed(20261202)

def hhmm(m): return '%02d:%02d' % (m // 60, m % 60)

def punch_round(m, step, mode):
    if step <= 1: return m
    if mode == 'up': return -(-m // step) * step
    if mode == 'down': return (m // step) * step
    return int(Fraction(m, step) + Fraction(1, 2)) * step if False else ((2 * m + step) // (2 * step)) * step

def day_minutes(shifts, brk, paid, step, mode):
    """shifts: list of (in,out) minute pairs. Returns (elapsed, net) or None if a break exceeds the time."""
    worked = set(); total = 0
    for (a, b) in shifts:
        a2, b2 = punch_round(a, step, mode) % 1440, punch_round(b, step, mode) % 1440
        n = (b2 - a2) % 1440
        total += n
    net = total - (0 if paid else brk)
    return total, net

def money(minutes, rate, mult=Fraction(1)):
    v = Fraction(minutes) * rate * mult / 60
    return int((Decimal(v.numerator) / Decimal(v.denominator) * 100).quantize(Decimal('1'), rounding=ROUND_HALF_UP))

def classify(nets, method, D, W):
    """minute by minute: returns list of (reg, ot) per day"""
    out = []; weekly_reg = 0; weekly_all = 0
    for h in nets:
        reg = ot = 0; day_count = 0
        for _ in range(h):
            if method == 'daily':
                if D is not None and day_count >= D: ot += 1
                else: reg += 1
            elif method == 'weekly':
                if W is not None and weekly_all >= W: ot += 1
                else: reg += 1
            elif method == 'combined':
                if D is not None and day_count >= D: ot += 1
                elif W is not None and weekly_reg >= W: ot += 1; weekly_reg += 0
                else: reg += 1
                if not (D is not None and day_count >= D): weekly_reg += 1
            else: reg += 1
            day_count += 1; weekly_all += 1
        out.append((reg, ot))
    return out

# --- parseTime vectors (hand-derived) ---
parse = [
 ['9', 540], ['09:00', 540], ['9:30', 570], ['9.30', 570], ['0930', 570], ['930', 570], ['17:45', 1065], ['23:59', 1439], ['0:00', 0], ['00:00', 0],
 ['9 am', 540], ['9:30pm', 1290], ['9.30 PM', 1290], ['12am', 0], ['12 pm', 720], ['12:15 am', 15], ['12:15 pm', 735], ['1 pm', 780], ['11:59 PM', 1439],
 ['8:00 AM', 480], ['  6 p.m.', 1080], ['6p', 1080], ['1730', 1050], ['2200', 1320],
]
parse_bad = ['8.5', '9:5', '24:00', '25', '9:60', '13 pm', '0 am', 'abc', '9:30:00', '9::30', '-9', '9 xm', '12345', '1,30']
parse_empty = ['', '   ']

# --- day cases from the CEO decision (section 12B) ---
def T(h, m=0): return h * 60 + m
dayCases = []
def add(name, shifts, brk=0, paid=False, step=0, mode='nearest'):
    ins = [[hhmm(a), hhmm(b)] for a, b in shifts]
    tot, net = day_minutes(shifts, brk, paid, step, mode)
    dayCases.append({'name': name, 'shifts': ins, 'brk': str(brk), 'paid': paid, 'step': step, 'mode': mode, 'elapsed': tot, 'net': None if net < 0 else net})
add('normal 09-18', [(T(9), T(18))])
add('break 9h-1h', [(T(9), T(18))], 60)
add('overnight 22-06', [(T(22), T(6))])
add('split 08-12 + 14-18', [(T(8), T(12)), (T(14), T(18))])
add('decimal 8h30', [(T(9), T(17, 30))])
add('paid break not deducted', [(T(9), T(18))], 60, True)
add('rounding 15 nearest', [(T(8, 53), T(17, 8))], 0, False, 15)
add('rounding 15 up', [(T(8, 53), T(17, 8))], 0, False, 15, 'up')
add('rounding 15 down', [(T(8, 53), T(17, 8))], 0, False, 15, 'down')
add('rounding 5 nearest half up', [(T(9, 2), T(17, 7))], 0, False, 5)
add('midnight end 18-00', [(T(18), T(0))])
add('overnight with break', [(T(22), T(6))], 30)
add('four shifts', [(T(6), T(8)), (T(9), T(11)), (T(12), T(14)), (T(15), T(17))])
add('break equals shift', [(T(9), T(10))], 60)

# --- random weeks ---
weeks = []
for k in range(400):
    nd = 7
    days = []; nets = []; raw = []
    step = random.choice([0, 0, 5, 6, 10, 15, 30]); mode = random.choice(['nearest', 'up', 'down'])
    paid = random.random() < 0.2
    ok = True
    for i in range(nd):
        if random.random() < 0.18:
            days.append({'shifts': [['', '']], 'brk': ''}); nets.append(0); continue
        nsh = random.choice([1, 1, 1, 2])
        starts = sorted(random.sample(range(0, 20 * 4), nsh))
        shifts = []; last_end = -1
        for s in starts:
            a = s * 15
            if a <= last_end: continue
            dur = random.choice([60, 120, 180, 240, 300, 360, 420, 480, 540, 600, 645, 690, 120])
            if nsh > 1: dur = min(dur, 240)
            b = (a + dur) % 1440
            if nsh > 1 and a + dur >= 1440: continue
            last_end = a + dur
            shifts.append((a, b))
        if not shifts: days.append({'shifts': [['', '']], 'brk': ''}); nets.append(0); continue
        el = sum(((punch_round(b, step, mode) % 1440) - (punch_round(a, step, mode) % 1440)) % 1440 for a, b in shifts)
        brk = random.choice([0, 0, 15, 30, 45, 60])
        if not paid and brk > el: brk = 0
        spans = []
        bad = False
        for a, b in shifts:
            ra, rb = punch_round(a, step, mode) % 1440, punch_round(b, step, mode) % 1440
            d = (rb - ra) % 1440; spans.append((ra, ra + d))
        for x in range(len(spans)):
            for y in range(x + 1, len(spans)):
                if spans[x][0] < spans[y][1] and spans[y][0] < spans[x][1] and spans[x][1] > spans[x][0] and spans[y][1] > spans[y][0]: bad = True
        if bad:
            days.append({'shifts': [['', '']], 'brk': ''}); nets.append(0); continue
        # duplicate-in-out are skipped by the generator (a != same twice) so nothing special here
        tot, net = day_minutes(shifts, brk, paid, step, mode)
        days.append({'shifts': [[hhmm(a), hhmm(b)] for a, b in shifts], 'brk': str(brk) if brk else ''}); nets.append(net)
    method = random.choice(['none', 'daily', 'weekly', 'combined', 'combined'])
    D = random.choice([None, 360, 420, 480, 540, 600]); W = random.choice([None, 1800, 2400, 2640, 2880])
    if method == 'daily' and D is None: D = 480
    if method == 'weekly' and W is None: W = 2400
    if method == 'combined' and D is None and W is None: W = 2400
    cls = classify(nets, method, D, W)
    rate = random.choice(['500', '18.75', '12.3333', '0.5', '1250.50', '99.99', '7']); mult = random.choice(['1', '1.5', '2', '1.25', '1.3333'])
    r = Fraction(Decimal(rate)); m = Fraction(Decimal(mult))
    reg = sum(c[0] for c in cls); ot = sum(c[1] for c in cls)
    weeks.append({'days': days, 'paid': paid, 'step': step, 'mode': mode, 'method': method,
                  'daily': ('' if D is None else str(Fraction(D, 60).numerator) if D % 60 == 0 else '%d:%02d' % (D // 60, D % 60)),
                  'weekly': ('' if W is None else str(W // 60)), 'rate': rate, 'mult': mult,
                  'expect': {'nets': nets, 'reg': reg, 'ot': ot, 'regCents': money(reg, r), 'otCents': money(ot, r, m),
                             'perDay': cls}})

json.dump({'parse': parse, 'parseBad': parse_bad, 'parseEmpty': parse_empty, 'dayCases': dayCases, 'weeks': weeks}, open('tests/timecard_vectors.json', 'w'))
print('wrote', len(parse), 'parse,', len(dayCases), 'day cases,', len(weeks), 'weeks')
