#!/usr/bin/env python3
"""Independent reference vectors for the Rounding Calculator, Mode 05 (tools/round_eng_engine.js), computed with fractions.Fraction and decimal.Decimal only:
  1. uncertainty reporting: the absolute uncertainty u (a number, or pct % of |x|), rounded to k significant figures (round up = ceiling, or nearest with ties away),
     the place of its last digit, the value rounded to that place with the stated rule, the written statement 'v +/- u' and the compact form v(DD);
  2. engineering notation and SI prefix of a value rounded to n significant figures: mantissa digits, power of ten, exponent that is a multiple of three, prefix (base units only);
  3. 'round at the end': exact A x B, A + B, A - B, the result rounded once to n significant figures (half away from zero), and the result of rounding both inputs to m figures first.
Run: python3 tests/gen_round_eng_vectors.py   (writes tests/round_eng_vectors.json)"""
import json, math, random
from decimal import Decimal
from fractions import Fraction
RULES = ['away', 'toward0', 'even', 'odd', 'posinf', 'neginf', 'ceiling', 'floor', 'truncate']
BASE = {'V', 'A', '\u03a9', 'W', 'VA', 'var', 'Wh', 'J', 'Hz', 'F', 'H', 'm', 'lx', 'cd', 'lm', 'g', 's', 'S', 'T', 'C', 'Pa'}
PREFIX = {-12: 'p', -9: 'n', -6: '\u00b5', -3: 'm', 0: '', 3: 'k', 6: 'M', 9: 'G', 12: 'T'}
def pick(q, rule):
    lo, hi = math.floor(q), math.ceil(q)
    if lo == hi: return lo
    dl, dh = q - lo, hi - q
    if rule == 'ceiling': return hi
    if rule == 'floor': return lo
    if rule == 'truncate': return lo if q > 0 else hi
    if dl < dh: return lo
    if dh < dl: return hi
    return {'away': hi if q > 0 else lo, 'toward0': lo if q > 0 else hi, 'even': lo if lo % 2 == 0 else hi, 'odd': lo if lo % 2 != 0 else hi, 'posinf': hi, 'neginf': lo}[rule]
def F(t): return Fraction(Decimal(t))
def fexp(x):
    """power of ten of the first non-zero digit of a positive Fraction"""
    e = 0
    assert x > 0
    while x >= 10: x /= 10; e += 1
    while x < 1: x *= 10; e -= 1
    return e
def round_sf(x, n, rule):
    """x non-zero Fraction -> (Fraction result, digit string, exponent of first digit)"""
    e = fexp(abs(x)); p = n - 1 - e; m = pick(x * Fraction(10) ** p, rule)
    if len(str(abs(m))) > n: m = m // 10 if m > 0 else -((-m) // 10); p -= 1; e += 1
    return Fraction(m) / Fraction(10) ** p, str(abs(m)), e, p
def fmt_places(v, p):
    """exact decimal text of Fraction v with exactly p decimal places (p may be negative: integer)"""
    neg = v < 0; v = abs(v)
    if p >= 0:
        m = v * 10 ** p; assert m.denominator == 1; s = str(int(m)).rjust(p + 1, '0')
        t = s[:-p] + '.' + s[-p:] if p else s
    else:
        m = v; assert m.denominator == 1; t = str(int(m))
    return ('-' if neg else '') + t
def unc_case(x, tol, mode, usf, uround, rule):
    X = F(x)
    u = F(tol) if mode == 'abs' else abs(X) * F(tol) / 100
    ur, digs, e, pu = round_sf(u, usf, 'ceiling' if uround == 'up' else 'away')
    v = pick(X * Fraction(10) ** pu, rule); vr = Fraction(v) / Fraction(10) ** pu
    vtxt, utxt = fmt_places(vr, pu), fmt_places(ur, pu)
    compact = vtxt + '(' + digs + ')' if pu >= 0 else None
    d = abs(vr - X); contrib = None
    return [x, tol, mode, usf, uround, rule, utxt, vtxt, pu, compact, str(d.numerator) + '/' + str(d.denominator), str(ur.numerator) + '/' + str(ur.denominator)]
def eng_case(x, n, unit):
    X = F(x)
    if X == 0: return None
    r, digs, e, p = round_sf(X, n, 'away'); E = 3 * math.floor(e / 3); ic = e - E + 1
    mant = digs + '0' * (ic - len(digs)) if len(digs) <= ic else digs[:ic] + '.' + digs[ic:]
    sg = '-' if X < 0 else ''; pre = PREFIX.get(E)
    pref = (sg + mant + ' ' + pre + unit) if (pre is not None and unit in BASE) else None
    sci = sg + digs[0] + ('.' + digs[1:] if len(digs) > 1 else '') + 'e' + str(e)
    return [x, n, unit, sg + mant + 'e' + str(E), sci, pref]
def zero_sf(n): return '0' if n == 1 else '0.' + '0' * (n - 1)
def chain_case(a, b, op, n):
    A, B = F(a), F(b); ex = A * B if op == '*' else A + B if op == '+' else A - B
    def txt(fr):
        if fr == 0: return '0'
        d = Fraction(fr); neg = d < 0; d = abs(d); k = 0
        while d.denominator != 1: d *= 10; k += 1
        s = str(int(d)); s = s.rjust(k + 1, '0'); t = s[:-k] + '.' + s[-k:] if k else s
        if k: t = t.rstrip('0').rstrip('.')
        return ('-' if neg else '') + t
    fin = round_sf(ex, n, 'away')[0] if ex != 0 else Fraction(0)
    out = [a, b, op, n, txt(ex), fmt_places(*(lambda r: (r[0], r[3]))(round_sf(ex, n, 'away'))) if ex != 0 else zero_sf(n)]
    res = {}
    for m in (n, n + 1):
        ra, rb = round_sf(A, m, 'away')[0], round_sf(B, m, 'away')[0]
        ie = ra * rb if op == '*' else ra + rb if op == '+' else ra - rb
        if ie == 0: res[m] = zero_sf(n)
        else:
            r2 = round_sf(ie, n, 'away'); res[m] = fmt_places(r2[0], r2[3])
    out += [res[n], res[n + 1]]
    return out
random.seed(20261205)
unc = []
for x, tol, mode in [('230.4567', '0.12', 'abs'), ('230.4567', '0.05', 'pct'), ('0.0123456', '1', 'pct'), ('12.3456', '0.096', 'abs'), ('12.3456', '0.0996', 'abs'), ('1500', '25', 'abs'), ('1500', '3', 'pct'), ('-4.7', '0.25', 'abs'), ('0.5', '0.0005', 'abs'), ('99.95', '0.04', 'abs'), ('2.675', '0.001', 'abs'), ('2.675', '0.0015', 'abs'), ('100', '10', 'abs'), ('100', '15', 'abs'), ('1e3', '2.5', 'abs'), ('5', '12', 'abs'), ('0.001', '0.2', 'pct'), ('230.4567', '2', 'abs'), ('230.4567', '0.003', 'abs')]:
    for usf in (1, 2):
        for ur in ('up', 'nearest'):
            for r in RULES: unc.append(unc_case(x, tol, mode, usf, ur, r))
for _ in range(500):
    ip = random.randint(0, 10 ** random.randint(0, 5)); fp = str(random.randint(0, 10 ** 6)).zfill(6)[:random.randint(1, 6)]; x = '%d.%s' % (ip, fp)
    if Decimal(x) == 0: continue
    if random.random() < 0.3: x = '-' + x
    mode = random.choice(['abs', 'pct']); tol = '%d.%s' % (random.randint(0, 20), str(random.randint(0, 999)).zfill(3)[:random.randint(1, 3)])
    if Decimal(tol) == 0: tol = '0.5'
    unc.append(unc_case(x, tol, mode, random.choice([1, 2]), random.choice(['up', 'nearest']), random.choice(RULES)))
eng = []
UNITS = ['V', 'A', '\u03a9', 'W', 'kW', 'kWh', 'mm', '%', 'cd', 'lx', 'kVA', '']
for x, n in [('230.4567', 5), ('0.0123456', 3), ('4700', 3), ('4700', 2), ('1499.5', 4), ('0.000047', 2), ('2.2e-9', 2), ('3.3e6', 2), ('999.5', 3), ('999999', 3), ('1e12', 1), ('1e15', 2), ('1e-15', 2), ('-0.00471', 3), ('12', 5), ('0.5', 1), ('1000', 4), ('1.5', 4)]:
    for u in UNITS: eng.append(eng_case(x, n, u))
for _ in range(400):
    e = random.randint(-14, 14); m = random.randint(1, 99999); x = format(Decimal(m).scaleb(e - 2), 'f') if abs(e) < 10 else '%de%d' % (m, e - 2)
    eng.append(eng_case(x, random.randint(1, 6), random.choice(UNITS)))
eng = [c for c in eng if c]
chain = []
for a, b, op in [('230.4567', '12.3456', '*'), ('1.005', '1.005', '*'), ('2.5', '2.5', '*'), ('0.1', '0.2', '+'), ('100.4', '99.6', '-'), ('1234.567', '0.001', '+'), ('3.14159', '2.71828', '*'), ('9.995', '9.995', '*'), ('15.5', '15.5', '-'), ('12.35', '12.34', '-')]:
    for n in (2, 3, 4, 5): chain.append(chain_case(a, b, op, n))
for _ in range(120):
    a = '%d.%s' % (random.randint(1, 999), str(random.randint(0, 99999)).zfill(5)[:random.randint(1, 5)]); b = '%d.%s' % (random.randint(1, 999), str(random.randint(0, 99999)).zfill(5)[:random.randint(1, 5)])
    op = random.choice(['*', '+', '-']);
    if op == '-' and F(a) == F(b): continue
    chain.append(chain_case(a, b, op, random.randint(2, 6)))
print(len(unc), 'uncertainty cases;', len(eng), 'engineering cases;', len(chain), 'chain cases')
json.dump({'unc': unc, 'eng': eng, 'chain': chain}, open('tests/round_eng_vectors.json', 'w'), separators=(',', ':'), ensure_ascii=False)
