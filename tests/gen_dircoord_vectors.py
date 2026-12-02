#!/usr/bin/env python3
"""Independent reference vectors for tools/dircoord_engine.js (Distance Platform, Mode 05, Midpoint, Direction & Coordinate Analysis).
Uses fractions.Fraction for every exact quantity, sympy.factorint for radicals, decimal.Decimal (220 digits, ROUND_HALF_UP) for decimals, math.atan2 for angles.
Line coefficients are derived independently: A = dy, B = -dx, C = dx*y1 - dy*x1, scaled to coprime integers with the first non-zero coefficient positive."""
import json, math, random
from fractions import Fraction
from decimal import Decimal, getcontext, ROUND_HALF_UP
from functools import reduce
import sympy
getcontext().prec = 220
random.seed(20261201)
def rd(s):
    if '/' in s:
        a, b = s.split('/'); return Fraction(a) / Fraction(b)
    return Fraction(s)
def dec_of(fr, k):
    v = (Decimal(fr.numerator) / Decimal(fr.denominator)).quantize(Decimal(1).scaleb(-k), rounding=ROUND_HALF_UP); s = format(v, 'f')
    if (fr * 10 ** k).denominator == 1 and k > 0 and '.' in s: s = s.rstrip('0').rstrip('.')
    return s
def sqrt_val(fr, k):
    sn, sd = math.isqrt(fr.numerator), math.isqrt(fr.denominator)
    if sn * sn == fr.numerator and sd * sd == fr.denominator: return dec_of(Fraction(sn, sd), k)
    return format((Decimal(fr.numerator) / Decimal(fr.denominator)).sqrt().quantize(Decimal(1).scaleb(-k), rounding=ROUND_HALF_UP), 'f')
def signed(v, s): return ('-' if v < 0 and any(c in '123456789' for c in s) else '') + s
def radical(Q):
    N = Q.numerator * Q.denominator
    if N == 0: return ['0', '1', '1']
    a, b = 1, 1
    for p, e in sympy.factorint(N).items():
        p = int(p); e = int(e); a *= p ** (e // 2)
        if e % 2: b *= p
    den = Q.denominator; g = math.gcd(a, den)
    return [str(a // g), str(b), str(den // g)]
def integer_form(cs):
    L = reduce(lambda x, y: x * y // math.gcd(x, y), [c.denominator for c in cs], 1)
    v = [int(c * L) for c in cs]; g = reduce(math.gcd, [abs(x) for x in v], 0)
    if g > 1: v = [x // g for x in v]
    for x in v:
        if x != 0:
            if x < 0: v = [-y for y in v]
            break
    return [str(x) for x in v]
def case(task, dim, a, b, k=4):
    A = [rd(x) for x in a]; B = [rd(x) for x in b]
    if task == 'analyze': P1, P2 = A, B
    else: P1 = B; P2 = [2 * m - p for m, p in zip(A, B)]
    mid = [(p + q) / 2 for p, q in zip(P1, P2)]; dv = [q - p for p, q in zip(P1, P2)]
    Q = sum(c * c for c in dv); same = Q == 0
    out = {'task': task, 'dim': dim, 'a': a, 'b': b, 'k': k, 'raw': {'p1': [str(x) for x in P1], 'p2': [str(x) for x in P2], 'mid': [str(x) for x in mid], 'diff': [str(x) for x in dv], 'q': str(Q), 'toMid': [str(sum((m - p) ** 2 for m, p in zip(mid, P))) for P in (P1, P2)]},
           'rad': radical(Q), 'half': radical(Q / 4), 'dec': sqrt_val(Q, k), 'halfdec': sqrt_val(Q / 4, k), 'same': same, 'slope': None, 'ang': None, 'unit': None, 'unitdec': None, 'elev': None, 'axes': None, 'general': None, 'bisector': None}
    if dim == 2 and dv[0] != 0: out['slope'] = str(dv[1] / dv[0])
    if not same:
        out['unitdec'] = [signed(c, sqrt_val(c * c / Q, k)) for c in dv]
        out['bisector'] = integer_form(dv + [-sum(c * m for c, m in zip(dv, mid))])
        if dim == 2:
            out['ang'] = math.degrees(math.atan2(float(dv[1]), float(dv[0]))) % 360
            out['general'] = integer_form([dv[1], -dv[0], dv[0] * P1[1] - dv[1] * P1[0]])
        else:
            h = math.sqrt(float(dv[0] ** 2 + dv[1] ** 2)); out['elev'] = (90.0 if dv[2] > 0 else -90.0) if h == 0 else math.degrees(math.atan2(float(dv[2]), h))
            out['axes'] = [math.degrees(math.atan2(math.sqrt(float(Q - c * c)), float(c))) for c in dv]
            if dv[0] != 0 or dv[1] != 0: out['plan'] = math.degrees(math.atan2(float(dv[1]), float(dv[0]))) % 360
    return out
def rn():
    t = random.random()
    if t < .45: return str(random.randint(-25, 25))
    if t < .7: return '%.*f' % (random.randint(1, 3), random.uniform(-40, 40))
    if t < .9: return '%d/%d' % (random.randint(-15, 15), random.randint(1, 9))
    return '%d.%de%d' % (random.randint(1, 9), random.randint(0, 9), random.randint(-2, 4))
cases = []
for dim in (2, 3):
    for task in ('analyze', 'missing'):
        n = 3 * dim
        for _ in range(110): cases.append(case(task, dim, [rn() for _ in range(dim)], [rn() for _ in range(dim)], random.choice([0, 1, 2, 3, 4, 4, 6, 8, 12])))
fixed = [('analyze', 2, ['1', '5'], ['3', '2']), ('analyze', 2, ['0', '0'], ['6', '8']), ('analyze', 2, ['2', '2'], ['2', '2']), ('analyze', 2, ['3', '1'], ['3', '9']), ('analyze', 2, ['1', '4'], ['7', '4']), ('analyze', 2, ['-3', '-4'], ['5', '2']),
         ('analyze', 3, ['1', '3', '7'], ['2', '4', '8']), ('analyze', 3, ['0', '0', '0'], ['2', '3', '6']), ('analyze', 3, ['1', '1', '1'], ['1', '1', '5']), ('analyze', 3, ['1', '2', '3'], ['4', '6', '3']), ('analyze', 3, ['1', '1', '1'], ['1', '1', '1']),
         ('missing', 2, ['4', '6'], ['2', '3']), ('missing', 3, ['2', '3', '4'], ['1', '1', '1']), ('missing', 2, ['0', '0'], ['5', '-7']), ('missing', 2, ['1/2', '1/3'], ['0', '0']), ('missing', 3, ['0', '0', '0'], ['1', '2', '3'])]
for t, d, a, b in fixed: cases.append(case(t, d, a, b))
err = [(['a', '1'], ['2', '3'], 2, 'analyze', 0), (['1', ''], ['2', '3'], 2, 'analyze', 1), (['1', '2'], ['3', '1 1/2'], 2, 'analyze', 3), (['1', '2', ''], ['3', '4', '5'], 3, 'analyze', 2), (['1', '2', '3'], ['3', '4', 'x'], 3, 'missing', 5), (['1', '2'], ['3', '4/0'], 2, 'missing', 3), (['1,5', '2'], ['3', '4'], 2, 'analyze', 0)]
json.dump({'cases': cases, 'err': err, 'bad_prec': [-1, 13, 2.5, 'x']}, open('dircoord_vectors.json', 'w'))
print(len(cases), 'cases')
