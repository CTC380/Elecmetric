#!/usr/bin/env python3
"""Independent reference vectors for tools/dist2d_engine.js (Distance Platform, Mode 01, 2D Distance Calculator).
Nothing here uses the engine's code: coordinates are read with fractions.Fraction, the radical form comes from sympy.factorint, the decimals from
decimal.Decimal at 200 digits (ROUND_HALF_UP), the angle from math.atan2 on floats, and the fixed cases are the ones in the CEO decision note."""
import json, math, random
from fractions import Fraction
from decimal import Decimal, getcontext, ROUND_HALF_UP
import sympy
getcontext().prec = 220
random.seed(20261127)

M_PER = {'none': Fraction(1), 'mm': Fraction(1, 1000), 'cm': Fraction(1, 100), 'm': Fraction(1), 'km': Fraction(1000),
         'in': Fraction(254, 10000), 'ft': Fraction(3048, 10000), 'yd': Fraction(9144, 10000), 'mi': Fraction(1609344, 1000), 'nmi': Fraction(1852)}

def rd(s):
    s = s.strip()
    if '/' in s:
        a, b = s.split('/')
        return Fraction(a) / Fraction(b)
    return Fraction(s)

def terminates(d):
    while d % 2 == 0: d //= 2
    while d % 5 == 0: d //= 5
    return d == 1

def dec_of(fr, k):
    """fr >= 0 Fraction -> (string, exact)"""
    n, d = fr.numerator, fr.denominator
    v = (Decimal(n) / Decimal(d)).quantize(Decimal(1).scaleb(-k), rounding=ROUND_HALF_UP)
    exact = (fr * 10 ** k).denominator == 1
    s = format(v, 'f')
    if exact and k > 0 and '.' in s: s = s.rstrip('0').rstrip('.')
    return s, exact

def dec_signed(fr, k):
    s, ex = dec_of(abs(fr), k)
    if fr < 0 and any(c in '123456789' for c in s): s = '-' + s
    return s

def sqrt_dec(fr, k):
    v = (Decimal(fr.numerator) / Decimal(fr.denominator)).sqrt().quantize(Decimal(1).scaleb(-k), rounding=ROUND_HALF_UP)
    return format(v, 'f')

def radical(Q):
    N = Q.numerator * Q.denominator
    if N == 0: return 0, 1, 1
    a, b = 1, 1
    for p, e in sympy.factorint(N).items():
        a *= p ** (e // 2)
        if e % 2: b *= p
    den = Q.denominator
    g = math.gcd(a, den)
    return a // g, b, den // g

def raw(fr):
    return str(fr)

def case(pts, k=4, uin='none', uout=None):
    x1, y1, x2, y2 = pts
    X1, Y1, X2, Y2 = rd(x1), rd(y1), rd(x2), rd(y2)
    dx, dy = X2 - X1, Y2 - Y1
    Q = dx * dx + dy * dy
    a, b, q = radical(Q)
    rational = (b == 1)
    if rational:
        dist_dec, _ = dec_of(Fraction(a, q), k)
    else:
        dist_dec = sqrt_dec(Q, k)
    mx, my = (X1 + X2) / 2, (Y1 + Y2) / 2
    slope = None if dx == 0 else dy / dx
    ang = bearing = None
    if Q != 0:
        ang = math.degrees(math.atan2(float(dy), float(dx))) % 360
        bearing = (90 - ang) % 360
    typ = 'identical' if Q == 0 else 'horizontal' if dy == 0 else 'vertical' if dx == 0 else 'oblique'
    def where(x, y):
        if x == 0 and y == 0: return 'the origin'
        if y == 0: return 'the x-axis'
        if x == 0: return 'the y-axis'
        if x > 0 and y > 0: return 'quadrant I'
        if x < 0 and y > 0: return 'quadrant II'
        if x < 0: return 'quadrant III'
        return 'quadrant IV'
    out = {'in': list(pts), 'k': k, 'raw': {'dx': raw(dx), 'dy': raw(dy), 'q': raw(Q), 'mx': raw(mx), 'my': raw(my), 'slope': None if slope is None else raw(slope)},
           'rad': [str(a), str(b), str(q)], 'rational': rational, 'dec': dist_dec, 'ang': ang, 'bearing': bearing, 'type': typ,
           'w1': where(X1, Y1), 'w2': where(X2, Y2), 'angstr': None, 'unit': None}
    if ang is not None:
        ka = min(k, 10)
        t = ang * 10 ** ka
        out['angstr'] = '%.*f' % (ka, ang) if abs((t - math.floor(t)) - 0.5) > 1e-6 else None
    if uin != 'none':
        uo = uout or uin
        out['unit'] = [uin, uo]
        if uo != uin:
            f = M_PER[uin] / M_PER[uo]
            Qc = Q * f * f
            sn, sd = math.isqrt(Qc.numerator), math.isqrt(Qc.denominator)
            out['conv'] = dec_of(Fraction(sn, sd), k)[0] if sn * sn == Qc.numerator and sd * sd == Qc.denominator else sqrt_dec(Qc, k)
    return out

fixed = [  # CEO note
    (['1', '5', '3', '2'], 4), (['0', '0', '3', '4'], 4), (['1', '5', '3', '2'], 10), (['2', '2', '2', '2'], 4), (['0', '0', '30', '40'], 2),
    (['-3', '-4', '0', '0'], 4), (['5', '5', '5', '9'], 4), (['5', '5', '-1', '5'], 4), (['-2', '-1', '4', '7'], 6), (['0', '0', '1', '1'], 12),
    (['1.5', '2.5', '4.5', '6.5'], 4), (['1/2', '1/3', '5/2', '4/3'], 4), (['1e3', '0', '0', '1e3'], 4), (['-1.5e-2', '2e-2', '0', '0'], 8),
    (['0', '0', '0.1', '0.1'], 12), (['1', '1', '2', '2'], 0), (['0', '0', '1', '1'], 0), (['1.25', '0', '0', '0'], 1), (['0', '0', '7', '24'], 3),
    (['1/3', '0', '0', '2/3'], 6), (['-7', '3', '2', '-9'], 5), (['0.001', '0.002', '0.004', '0.006'], 8),
]
ok = []
for pts, k in fixed: ok.append(case(pts, k))
# randomised
def rnd_num():
    t = random.random()
    if t < .35: return str(random.randint(-30, 30))
    if t < .6:  return '%.*f' % (random.randint(1, 3), random.uniform(-50, 50))
    if t < .8:  return '%d/%d' % (random.randint(-20, 20), random.randint(1, 12))
    if t < .9:  return '%d.%de%d' % (random.randint(1, 9), random.randint(0, 99), random.randint(-3, 6))
    return str(random.randint(-10 ** 12, 10 ** 12))
for i in range(260):
    pts = [rnd_num() for _ in range(4)]
    k = random.choice([0, 1, 2, 3, 4, 4, 4, 6, 8, 10, 12])
    ok.append(case(pts, k))
# pythagorean and scaled triples, perfect squares with fractions
for (a, b) in [(3, 4), (5, 12), (8, 15), (7, 24), (20, 21), (9, 40)]:
    for s in ['1', '2', '1/2', '3/7', '0.1']:
        f = rd(s)
        ok.append(case(['0', '0', str(Fraction(a) * f), str(Fraction(b) * f)], 5))
# non-simplified radicals
for n in [2, 8, 12, 18, 20, 27, 32, 45, 48, 50, 72, 75, 98, 108, 200, 1800]:
    ok.append(case(['0', '0', '1', str(n - 1)], 4))   # d^2 = 1 + (n-1)^2
    ok.append(case(['0', '0', str(n), '0'], 4))
# units
for uin, uout in [('m', 'ft'), ('ft', 'm'), ('km', 'mi'), ('mi', 'km'), ('in', 'mm'), ('nmi', 'km'), ('yd', 'm'), ('cm', 'in'), ('m', 'nmi'), ('mm', 'cm')]:
    for pts in (['0', '0', '3', '4'], ['1.5', '-2', '7', '5.25']):
        ok.append(case(pts, 4, uin, uout))
ok.append(case(['0', '0', '3', '4'], 4, 'm', 'm'))

err = [  # (inputs, field index)
    (['a', '1', '2', '3'], 0), (['1', 'b', '2', '3'], 1), (['1', '2', '', '3'], 2), (['1', '2', '3', ''], 3), (['1 1/2', '0', '0', '0'], 0), (['1,5', '0', '0', '0'], 0),
    (['1', '0', '3/0', '0'], 2), (['1', '0', '0', '--3'], 3), (['1', '0', '0', '1.2.3'], 3), (['1', '0', '0', '1e999'], 3), (['1', '0', '0', '3/4/5'], 3), (['0', '0', '0', '1' * 61], 3),
    (['0', '0', '0', 'infinity'], 3), (['0', '0', '0', 'NaN'], 3), (['0', '0', '0', '5/-2'], 3), (['0', '0', '0', '5/'], 3), (['0', '0', '0', '/5'], 3), (['0', '0', '0', '.'], 3), (['0', '0', '0', '1e'], 3),
    (['0', '0', '0', '+'], 3), (['0', '0', '0', '0x10'], 3), (['0', '0', '0', '1_000'], 3),
]
empty = [['', '', '', ''], [' ', '\t', '', ' ']]
bad_prec = [-1, 13, 2.5, 'x']
json.dump({'ok': ok, 'err': err, 'empty': empty, 'bad_prec': bad_prec}, open('dist2d_vectors.json', 'w'), ensure_ascii=False)
print(len(ok), 'ok vectors,', len(err), 'error vectors')
