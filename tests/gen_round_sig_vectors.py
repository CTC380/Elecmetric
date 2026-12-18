#!/usr/bin/env python3
"""Independent reference vectors for the Rounding Calculator, Mode 02 (tools/round_sig_engine.js), written from the definition of significant figures
without reading the engine. Each expected value is computed two ways that must agree:
  route A: decimal.Decimal: e = x.adjusted() (power of ten of the first non-zero digit), quantize to 10^(e-n+1) with the matching rounding mode
           (half to odd, half towards +inf and half towards -inf have no Decimal mode, so route A picks between floor and ceiling with the stated tie rule);
           if the rounding carried into a new digit, adjusted() of the result is e+1 and the digits are 10..0;
  route B: fractions.Fraction: scale by 10^(n-1-e), floor and ceiling of the exact rational, choose by the rule.
The digit string and exponent of the result are then read from the exact value. Counting vectors come from the textbook rules for significant figures.
Run: python3 tests/gen_round_sig_vectors.py   (writes tests/round_sig_vectors.json)"""
import json, random, math
from decimal import Decimal, Context, ROUND_HALF_UP, ROUND_HALF_DOWN, ROUND_HALF_EVEN, ROUND_CEILING, ROUND_FLOOR, ROUND_DOWN
from fractions import Fraction

CTX = Context(prec=4000, Emax=999999, Emin=-999999)
RULES = ['away', 'toward0', 'even', 'odd', 'posinf', 'neginf', 'ceiling', 'floor', 'truncate']
MODE = {'away': ROUND_HALF_UP, 'toward0': ROUND_HALF_DOWN, 'even': ROUND_HALF_EVEN, 'ceiling': ROUND_CEILING, 'floor': ROUND_FLOOR, 'truncate': ROUND_DOWN}

def dec(t): return Decimal(t.replace(',', ''))

def route_a(x, n, rule):
    e = x.adjusted()
    q = Decimal(1).scaleb(e - n + 1)
    if rule in MODE: return x.quantize(q, rounding=MODE[rule], context=CTX)
    lo = x.quantize(q, rounding=ROUND_FLOOR, context=CTX); hi = x.quantize(q, rounding=ROUND_CEILING, context=CTX)
    if lo == hi: return lo
    dl, dh = x - lo, hi - x
    if dl < dh: return lo
    if dh < dl: return hi
    if rule == 'posinf': return hi
    if rule == 'neginf': return lo
    n_lo = int(lo.scaleb(-(e - n + 1)))
    return lo if n_lo % 2 != 0 else hi

def route_b(x, n, rule):
    e = x.adjusted(); p = n - 1 - e
    fx = Fraction(x) * (Fraction(10) ** p)
    lo, hi = math.floor(fx), math.ceil(fx)
    if lo == hi: m = lo
    else:
        dl, dh = fx - lo, hi - fx
        if rule == 'ceiling': m = hi
        elif rule == 'floor': m = lo
        elif rule == 'truncate': m = lo if fx > 0 else hi
        elif dl < dh: m = lo
        elif dh < dl: m = hi
        elif rule == 'away': m = hi if fx > 0 else lo
        elif rule == 'toward0': m = lo if fx > 0 else hi
        elif rule == 'even': m = lo if lo % 2 == 0 else hi
        elif rule == 'odd': m = lo if lo % 2 != 0 else hi
        elif rule == 'posinf': m = hi
        elif rule == 'neginf': m = lo
        else: raise ValueError(rule)
    return Fraction(m) / (Fraction(10) ** p)

def plain_digits(v, n):
    """digit string of exactly n digits and the exponent of the first digit, from an exact non-zero Fraction"""
    neg = v < 0; v = abs(v)
    d = CTX.divide(Decimal(v.numerator), Decimal(v.denominator))
    e = d.adjusted(); m = int(CTX.scaleb(d, n - 1 - e))
    assert Fraction(m) * Fraction(10) ** (e - n + 1) == v, (v, n)
    return str(m), e, neg

def count_sig(t):
    s = t.replace(',', '').replace('\u2212', '-').lstrip('+-')
    mant = s.lower().split('e')[0]; hp = '.' in mant; digs = mant.replace('.', '')
    nz = [i for i, c in enumerate(digs) if c != '0']
    if not nz: return 0
    first, last = nz[0], nz[-1]
    return (last - first + 1) + ((len(digs) - 1 - last) if hp else 0)

def case(text, n, rule):
    x = dec(text)
    if x == 0: return [text, n, rule, '0' if n == 1 else '0.' + '0' * (n - 1), '0', '0', 'none', False, 0]
    a = route_a(x, n, rule); b = route_b(x, n, rule)
    assert Fraction(a) == b, (text, n, rule, a, b)
    digs, e, neg = plain_digits(b, n)
    diff = abs(b - Fraction(x)); fx = Fraction(x) * Fraction(10) ** (n - 1 - x.adjusted())
    tie = (fx.denominator != 1) and (fx - math.floor(fx) == Fraction(1, 2))
    direction = 'up' if b > Fraction(x) else 'down' if b < Fraction(x) else 'none'
    # absolute difference as plain text
    dd = CTX.divide(Decimal(diff.numerator), Decimal(diff.denominator))
    dtxt = '0' if diff == 0 else format(CTX.normalize(dd), 'f')
    return [text, n, rule, digs, str(e), ('-' if neg else '') + '', direction, tie, dtxt]

random.seed(20261202)
cases = []
def add(t, n):
    for r in RULES: cases.append(case(t, n, r))

for t, n in [('1234.567', 3), ('3.14159265', 4), ('0.004876', 3), ('125.678', 5), ('0.012345', 3), ('98765', 2), ('230.4567', 3), ('230.4567', 4), ('230.4567', 5), ('230.4567', 6), ('1.005', 3), ('2.675', 3), ('999.5', 3), ('9.996', 3)]: add(t, n)
for t in ['0.5', '-0.5', '1.5', '2.5', '-2.5', '3.5', '25', '35', '45', '-25', '0.25', '0.35', '1.25', '1.35', '0.0025', '12.5', '125', '135', '1250', '-1350', '9.5', '95', '9500', '0.095', '99.5', '-99.5', '0.995', '9.95', '99.95']:
    for n in (1, 2, 3, 4): add(t, n)
for t in ['9.995', '99.99', '0.9999', '999.5', '-9.995', '0.0999', '9999.9999', '0.0000999', '99999.5', '1.999999', '9.9', '99', '-99', '0.99']:
    for n in (1, 2, 3, 4, 5): add(t, n)
for t in ['1', '10', '100', '1000', '1.5', '15', '0.1', '0.01', '7.125', '-3.4', '120', '1200']:
    for n in (1, 2, 3, 5, 8, 12): add(t, n)
for t in ['1.5e3', '1.5E3', '1.5e-3', '-2.675e0', '1e2', '1.25e-2', '9.995e1', '1.2345e5', '2.5e0', '3e-1', '123456e-3', '1e0', '5e-1', '0.5e1']:
    for n in (1, 2, 3, 4): add(t, n)
for t in ['1,000', '12,345.678', '-1,234,567.891', '999,999.5']:
    for n in (1, 3, 5, 7): add(t, n)
for _ in range(140):
    ip = random.randint(0, 10 ** random.randint(0, 9)); fp = random.randint(0, 10 ** random.randint(1, 9) - 1)
    k = random.randint(1, 9); t = '%d.%s' % (ip, str(fp).zfill(k)[-k:])
    if random.random() < 0.35: t = '-' + t
    if dec(t) == 0: continue
    add(t, random.randint(1, 12))
for _ in range(70):
    n = random.randint(1, 10); m = random.randint(10 ** (n - 1), 10 ** n - 1); sh = random.randint(-8, 8)
    s = Fraction(2 * m + 1, 2) * (Fraction(10) ** (sh - 1)) if False else Fraction(2 * m + 1, 2) * Fraction(10) ** sh
    d = CTX.divide(Decimal(s.numerator), Decimal(s.denominator))
    t = format(d, 'f')
    if dec(t) == 0: continue
    if random.random() < 0.5: t = '-' + t
    # an exact tie one digit beyond n significant figures: the m.5 digits have n + 1 significant figures
    add(t, n)
for t in ['0.000000000000000000000000000001', '-0.0000000000000000000000000000049', '1e-30', '5.5e-31', '4.9999e-31', '123456789012345678901234567890.5', '99999999999999999999999999999.9999', '1e30', '-1e30', '9.5e29', '1e1000', '1e-1000', '9.995e999', '-5e-1000']:
    for n in (1, 2, 5, 12, 30): add(t, n)
for n_ in (60, 300, 1000):
    for _ in range(2 if n_ < 1000 else 1):
        digs = str(random.randint(1, 9)) + ''.join(random.choice('0123456789') for _ in range(n_ - 1))
        cut = random.randint(1, n_ - 1); t = digs[:cut] + '.' + digs[cut:]
        for n in (1, 7, 30):
            for r in ('away', 'even', 'ceiling', 'truncate', 'odd'): cases.append(case(t, n, r))

# float comparison: toExponential on the binary double against the exact half-away result
def float_case(text, n):
    x = dec(text); f = float(text.replace(',', ''))
    exact = route_a(x, n, 'away'); ex = Decimal(f)
    fl = route_a(ex, n, 'away')
    differs = (fl != exact)
    return [text, n, differs, format(CTX.normalize(ex), 'f') if differs else None]
floats = []
for t in ['2.675', '1.005', '1.015', '1.025', '2.5', '0.125', '0.285', '8.345', '1.45', '4.35', '0.615', '-2.675', '-1.005', '15.496', '3.14159265', '0.1', '0.3', '1.255', '5.015', '10.075', '-0.0005', '0.5', '100.5', '230.4567', '1234.5675', '0.0049999', '1e-7', '5e-7', '0.0001005']:
    for n in (1, 2, 3, 4, 5, 6): floats.append(float_case(t, n))
for _ in range(150):
    t = '%d.%s' % (random.randint(1, 10000), str(random.randint(0, 10 ** 5)).zfill(5)); floats.append(float_case(t, random.randint(2, 7)))

counts = [[t, count_sig(t)] for t in ['4056', '0.00420', '0.0042', '1500', '1500.', '1.500e3', '12.30', '100', '100.', '0.1', '0.10', '10.0', '3.0', '0.0030', '007', '-0.004876', '1,234.50', '1.20e-3', '5', '50', '50.', '90.0e2', '120', '1005', '0.000100', '123456789012345678', '1.0000000000']]
errs = ['abc', '1/8', '1,5', '12,34,567', '1..2', '--1', '1e', 'e5', '1e1001', 'NaN', 'Infinity', '1 2', '.', '+', '$5', '5%', '1.5.2', '0x10', ',5', '5,', '1' * 1001]
bad_sf = ['x', '1.5', '2.0', '0', '-1', '31', '100', '1e2', '--1', ' ', '0.5', 'three']
print(len(cases), 'sig-fig cases;', len(floats), 'float cases;', sum(1 for f in floats if f[2]), 'float disagreements;', len(counts), 'count cases')
json.dump({'cases': cases, 'floats': floats, 'counts': counts, 'err': errs, 'badSf': bad_sf}, open('tests/round_sig_vectors.json', 'w'), separators=(',', ':'))
