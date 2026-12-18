"""Independent oracle for Time Card Mode 03 (breaks and shifts). Elapsed time is counted as a set of distinct minutes on the clock, breaks are summed by type,
overtime is classified one minute at a time, money uses Fractions. Run: python3 tests/gen_timecard3_vectors.py (writes tests/timecard3_vectors.json)"""
import json, random
from fractions import Fraction
from decimal import Decimal, ROUND_HALF_UP
random.seed(20261204)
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
PAID = {'ul': False, 'pl': True, 'ur': False, 'pr': True}
LABELS = ['Smoke', 'Prayer', 'Tea', 'Walk']
weeks = []
for k in range(400):
    step = random.choice([0, 0, 0, 5, 15]); mode = random.choice(['nearest', 'up', 'down']); days = []; nets = []; by = {}
    for i in range(7):
        if random.random() < 0.2: days.append({'shifts': [['', '']], 'breaks': []}); nets.append(0); continue
        nsh = random.choice([1, 1, 2, 3, 4, 5, 6]); span = 1440 // nsh; shifts = []
        for s in range(nsh):
            a = s * span + random.randrange(0, 4) * 15; dur = random.choice([30, 60, 90, 120, 180, 240]); dur = min(dur, span - 90)
            if dur <= 0: continue
            b = (a + dur) % 1440
            if nsh == 1 and random.random() < 0.3: a = random.choice([1320, 1260, 1200]); dur = random.choice([360, 480, 540, 600]); b = (a + dur) % 1440
            shifts.append((a, b))
        if not shifts: days.append({'shifts': [['', '']], 'breaks': []}); nets.append(0); continue
        spans = []
        for a, b in shifts:
            ra, rb = punch(a, step, mode) % 1440, punch(b, step, mode) % 1440; d = (rb - ra) % 1440; spans.append((ra, d))
        bad = False
        for x in range(len(spans)):
            for y in range(x + 1, len(spans)):
                ax, dx = spans[x]; ay, dy = spans[y]
                if dx > 0 and dy > 0 and ax < ay + dy and ay < ax + dx: bad = True
        if bad: days.append({'shifts': [['', '']], 'breaks': []}); nets.append(0); continue
        clock = set()
        for ra, d in spans:
            for j in range(d): clock.add(ra + j)
        el = len(clock); brs = []; unpaid = paid = 0; tot = {}
        for _ in range(random.choice([0, 0, 1, 2, 3, 4])):
            t = random.choice(['ul', 'pl', 'ur', 'pr', 'cu']); mins = random.choice([5, 10, 15, 20, 30, 45, 60])
            if t == 'cu': p = random.random() < 0.5; lab = random.choice(LABELS); brs.append({'type': t, 'min': str(mins), 'label': lab, 'paid': p}); key = 'cu:' + lab.lower() + ':' + ('p' if p else 'u')
            else: p = PAID[t]; brs.append({'type': t, 'min': str(mins), 'label': '', 'paid': False}); key = t
            tot[key] = tot.get(key, 0) + mins
            if p: paid += mins
            else: unpaid += mins
        if paid + unpaid > el:
            days.append({'shifts': [[hhmm(a), hhmm(b)] for a, b in shifts], 'breaks': brs}); nets.append(0); continue
        for kk, v in tot.items(): by[kk] = by.get(kk, 0) + v
        days.append({'shifts': [[hhmm(a), hhmm(b)] for a, b in shifts], 'breaks': brs}); nets.append(el - unpaid)
    method = random.choice(['none', 'daily', 'weekly', 'combined', 'combined']); D = random.choice([None, 420, 480, 540]); W = random.choice([None, 1800, 2400, 2880])
    if method == 'daily' and D is None: D = 480
    if method == 'weekly' and W is None: W = 2400
    if method == 'combined' and D is None and W is None: W = 2400
    cls = classify(nets, method, D, W); rate = random.choice(['500', '18.75', '12.3333', '7']); mult = random.choice(['1', '1.5', '2'])
    r = Fraction(Decimal(rate)); m = Fraction(Decimal(mult)); reg = sum(c[0] for c in cls); ot = sum(c[1] for c in cls)
    weeks.append({'days': days, 'step': step, 'mode': mode, 'method': method, 'daily': '' if D is None else str(D // 60), 'weekly': '' if W is None else str(W // 60), 'rate': rate, 'mult': mult,
                  'expect': {'nets': nets, 'perDay': cls, 'reg': reg, 'ot': ot, 'regCents': money(reg, r), 'otCents': money(ot, r, m), 'byType': by}})
json.dump({'weeks': weeks}, open('tests/timecard3_vectors.json', 'w')); print('wrote', len(weeks), 'weeks')
