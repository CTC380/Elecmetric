"""Independent oracle for Time Card Mode 05 (Salary & Pay). All money with Fractions and decimal half-up rounding, written separately from the engine.
Run: python3 tests/gen_timecard5_vectors.py (writes tests/timecard5_vectors.json)"""
import json, random
from fractions import Fraction
from decimal import Decimal, ROUND_HALF_UP
random.seed(20261206)
def rh(fr):  # round a non-negative-or-negative Fraction half up (away from zero is not needed: all inputs here are >= 0)
    return int((Decimal(fr.numerator) / Decimal(fr.denominator)).quantize(Decimal('1'), rounding=ROUND_HALF_UP))
def cents(minutes, rate, mult): return rh(Fraction(minutes) * rate * mult / 60 * 100)
def hours_text(m):
    r = random.random()
    if m % 60 == 0 and r < 0.5: return str(m // 60)
    if r < 0.8: return '%d:%02d' % (m // 60, m % 60)
    return None  # decimal form handled below
PER = {'weekly': 52, 'biweekly': 26, 'semimonthly': 24, 'monthly': 12}
cases = []
for k in range(600):
    rate = random.choice(['500', '18.75', '12.3333', '7', '1250.5', '0.5', '99.99', '250', '0.0001', '3333.3333']); R = Fraction(Decimal(rate))
    # hours as decimal text so the oracle can check exact half-minute rounding too
    def htxt():
        if random.random() < 0.2: return '', 0
        m = random.choice([0, 30, 60, 90, 240, 450, 480, 600, 1200, 2400, 2640, 5400, 10560])
        if random.random() < 0.3:
            t = random.choice(['0.025', '0.0125', '7.3333', '8.0083', '12.5', '0.0084', '40', '176', '.5', '3.1415']); f = Fraction(Decimal(t)) * 60
            return t, int((Decimal(f.numerator) / Decimal(f.denominator)).quantize(Decimal('1'), rounding=ROUND_HALF_UP))
        return (str(m // 60) if m % 60 == 0 else '%d:%02d' % (m // 60, m % 60)), m
    reg_t, reg_m = htxt(); ot_t, ot_m = htxt(); dt_t, dt_m = htxt()
    m1 = random.choice(['1', '1.5', '1.25', '2', '1.3333', '']); m2 = random.choice(['2', '2.5', '3', '1.3333', ''])
    M1 = Fraction(Decimal(m1 or '1.5')); M2 = Fraction(Decimal(m2 or '2'))
    if M2 < M1: m2 = ''; M2 = Fraction(2)
    if M2 < M1: M2 = M1; m2 = m1 or '1.5'
    period = random.choice(list(PER)); days = random.choice(['', '5', '22', '1', '10', '31'])
    reg = cents(reg_m, R, Fraction(1)); ot = cents(ot_m, R, M1); dt = cents(dt_m, R, M2); G = reg + ot + dt
    annual = G * PER[period]; eq = {'weekly': rh(Fraction(annual, 52)), 'monthly': rh(Fraction(annual, 12)), 'annual': annual, 'daily': (rh(Fraction(G, int(days))) if days else None)}
    adj = []; ded = add = 0; exp_adj = []
    for _ in range(random.choice([0, 0, 1, 2, 3, 5])):
        kind = random.choice(['ded', 'add']); how = random.choice(['amt', 'pct'])
        if how == 'amt': v = random.choice(['1000', '250.5', '0.01', '99.99', '5000', '1234.56']); c = rh(Fraction(Decimal(v)) * 100)
        else: v = random.choice(['5', '12', '0.5', '100', '7.25', '33.3333', '0.0001']); c = rh(Fraction(G) * Fraction(Decimal(v)) / 100)
        adj.append({'label': random.choice(['', 'Advance', 'Fund']), 'kind': kind, 'how': how, 'value': v}); exp_adj.append(c)
        if kind == 'ded': ded += c
        else: add += c
    tot = reg_m + ot_m + dt_m
    cases.append({'rate': rate, 'reg': reg_t, 'ot': ot_t, 'dt': dt_t, 'mult': m1, 'dtMult': m2, 'period': period, 'days': days, 'adj': adj,
                  'expect': {'reg': reg, 'ot': ot, 'dt': dt, 'gross': G, 'eq': eq, 'adj': exp_adj, 'ded': ded, 'add': add, 'net': G - ded + add, 'totalMin': tot, 'avg': (rh(Fraction(G * 60, tot)) if tot else None)}})
# salary to hourly rate
derive = []
for k in range(400):
    per = random.choice(['year', 'month', 'week']); amt = random.choice(['1200000', '50000', '1234.56', '30000.5', '999999.9999', '0.0001', '2500', '75000']); hpw = random.choice(['40', '48', '37.5', '44', '8.25', '168', '0.0001']); wpy = random.choice(['', '52', '52', '50', '48.5', '53', '51.9999'])
    A = Fraction(Decimal(amt)); H = Fraction(Decimal(hpw)); W = Fraction(Decimal(wpy or '52'))
    r = A / H if per == 'week' else (A * (12 if per == 'month' else 1)) / (H * W)
    r4 = rh(r * 10000); s = '%d.%04d' % (r4 // 10000, r4 % 10000); s = s.rstrip('0'); 
    if len(s.split('.')[1]) < 2: s = s + '0' * (2 - len(s.split('.')[1]))
    derive.append({'amount': amt, 'per': per, 'hpw': hpw, 'wpy': wpy, 'text': s, 'r4': r4})
json.dump({'cases': cases, 'derive': derive}, open('tests/timecard5_vectors.json', 'w')); print('wrote', len(cases), 'pay cases and', len(derive), 'salary cases')
