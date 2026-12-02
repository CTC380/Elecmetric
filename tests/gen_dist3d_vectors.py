#!/usr/bin/env python3
"""Independent reference vectors for tools/dist3d_engine.js (Distance Platform, Mode 02, 3D Distance Calculator).
Uses fractions.Fraction, sympy.factorint, decimal.Decimal (220 digits, ROUND_HALF_UP) and math; no engine code."""
import json, math, random
from fractions import Fraction
from decimal import Decimal, getcontext, ROUND_HALF_UP
import sympy
getcontext().prec = 220
random.seed(20261128)
M_PER = {'none': Fraction(1), 'mm': Fraction(1, 1000), 'cm': Fraction(1, 100), 'm': Fraction(1), 'km': Fraction(1000), 'in': Fraction(254, 10000), 'ft': Fraction(3048, 10000), 'yd': Fraction(9144, 10000), 'mi': Fraction(1609344, 1000), 'nmi': Fraction(1852)}
def rd(s):
    if '/' in s:
        a, b = s.split('/'); return Fraction(a) / Fraction(b)
    return Fraction(s)
def dec_of(fr, k):
    v = (Decimal(fr.numerator) / Decimal(fr.denominator)).quantize(Decimal(1).scaleb(-k), rounding=ROUND_HALF_UP)
    s = format(v, 'f')
    if (fr * 10 ** k).denominator == 1 and k > 0 and '.' in s: s = s.rstrip('0').rstrip('.')
    return s
def sqrt_val(fr, k):
    sn, sd = math.isqrt(fr.numerator), math.isqrt(fr.denominator)
    if sn * sn == fr.numerator and sd * sd == fr.denominator: return dec_of(Fraction(sn, sd), k), True
    v = (Decimal(fr.numerator) / Decimal(fr.denominator)).sqrt().quantize(Decimal(1).scaleb(-k), rounding=ROUND_HALF_UP)
    return format(v, 'f'), False
def signed(fr_sign, s):
    return ('-' if fr_sign < 0 and any(c in '123456789' for c in s) else '') + s
def radical(Q):
    N = Q.numerator * Q.denominator
    if N == 0: return ['0', '1', '1']
    a, b = 1, 1
    for p, e in sympy.factorint(N).items():
        p = int(p); e = int(e)
        a *= p ** (e // 2)
        if e % 2: b *= p
    den = Q.denominator; g = math.gcd(a, den)
    return [str(a // g), str(b), str(den // g)]
def case(pts, k=4, uin='none', uout=None):
    X = [rd(p) for p in pts]
    dx, dy, dz = X[3] - X[0], X[4] - X[1], X[5] - X[2]
    H2 = dx * dx + dy * dy; Q = H2 + dz * dz
    c = {'in': list(pts), 'k': k, 'raw': {'dx': str(dx), 'dy': str(dy), 'dz': str(dz), 'q': str(Q), 'h2': str(H2), 'mx': str((X[0] + X[3]) / 2), 'my': str((X[1] + X[4]) / 2), 'mz': str((X[2] + X[5]) / 2)},
         'rad': radical(Q), 'hrad': radical(H2), 'dec': sqrt_val(Q, k)[0], 'hdec': sqrt_val(H2, k)[0], 'vdec': dec_of(abs(dz), k), 'unit': None, 'elev': None, 'plan': None, 'bearing': None, 'axes': None, 'grade': None, 'conv': None}
    if Q != 0:
        c['unit'] = [signed(v, sqrt_val(v * v / Q, k)[0]) for v in (dx, dy, dz)]
        h = math.sqrt(float(H2)) if H2 else 0.0
        c['elev'] = (90.0 if dz > 0 else -90.0) if H2 == 0 else math.degrees(math.atan2(float(dz), h))
        d = math.sqrt(float(Q))
        c['axes'] = [math.degrees(math.atan2(math.sqrt(float(Q - v * v)), float(v))) for v in (dx, dy, dz)]
        if H2 != 0:
            g = sqrt_val(Fraction(10000) * dz * dz / H2, min(k, 6))[0]
            c['grade'] = signed(dz, g)
    if H2 != 0:
        ang = math.degrees(math.atan2(float(dy), float(dx))) % 360
        c['plan'] = ang; c['bearing'] = (90 - ang) % 360
    if uin != 'none':
        uo = uout or uin; c['unit_pair'] = [uin, uo]
        if uo != uin:
            f = M_PER[uin] / M_PER[uo]
            c['conv'] = {'d': sqrt_val(Q * f * f, k)[0], 'h': sqrt_val(H2 * f * f, k)[0], 'v': dec_of(abs(dz) * f, k)}
    return c
fixed = [(['0', '0', '0', '30', '0', '40'], 4), (['1', '3', '7', '2', '4', '8'], 5), (['1', '3', '7', '2', '4', '8'], 4), (['0', '0', '0', '0', '0', '0'], 4), (['1', '2', '3', '1', '2', '3'], 4),
         (['0', '0', '0', '0', '0', '5'], 4), (['0', '0', '0', '0', '0', '-5'], 4), (['0', '0', '0', '3', '4', '0'], 4), (['0', '0', '0', '1', '2', '2'], 4), (['-1', '-2', '-3', '4', '6', '9'], 6),
         (['1.5', '2.5', '0.5', '4.5', '6.5', '12.5'], 4), (['1/2', '1/3', '1/4', '5/2', '4/3', '9/4'], 4), (['0', '0', '0', '1e3', '0', '1e3'], 4), (['0', '0', '0', '1', '1', '1'], 12),
         (['0', '0', '0', '2', '3', '6'], 0), (['10', '20', '30', '-10', '-20', '-30'], 3), (['0', '0', '0', '12', '16', '15'], 2)]
ok = [case(p, k) for p, k in fixed]
def rn():
    t = random.random()
    if t < .4: return str(random.randint(-30, 30))
    if t < .65: return '%.*f' % (random.randint(1, 3), random.uniform(-50, 50))
    if t < .85: return '%d/%d' % (random.randint(-20, 20), random.randint(1, 12))
    if t < .93: return '%d.%de%d' % (random.randint(1, 9), random.randint(0, 99), random.randint(-3, 5))
    return str(random.randint(-10 ** 10, 10 ** 10))
for i in range(260): ok.append(case([rn() for _ in range(6)], random.choice([0, 1, 2, 3, 4, 4, 4, 6, 8, 10, 12])))
for t in [(2, 3, 6), (1, 4, 8), (2, 6, 9), (4, 4, 7), (6, 6, 7), (2, 10, 11), (1, 2, 2), (9, 12, 20)]:
    for s in ['1', '1/2', '3/7', '0.1']:
        f = rd(s); ok.append(case(['0', '0', '0'] + [str(Fraction(v) * f) for v in t], 5))
for uin, uout in [('m', 'ft'), ('ft', 'm'), ('km', 'mi'), ('mi', 'km'), ('in', 'mm'), ('nmi', 'km'), ('yd', 'm'), ('cm', 'in'), ('mm', 'cm')]:
    for p in (['0', '0', '0', '30', '0', '40'], ['1.5', '-2', '3', '7', '5.25', '-8']): ok.append(case(p, 4, uin, uout))
err = [(['a', '1', '1', '2', '3', '4'], 0), (['1', 'b', '1', '2', '3', '4'], 1), (['1', '2', '', '2', '3', '4'], 2), (['1', '2', '3', '', '3', '4'], 3), (['1', '2', '3', '4', '', '4'], 4), (['1', '2', '3', '4', '5', ''], 5),
       (['1', '2', 'x', '4', '5', '6'], 2), (['1', '2', '3', '4', '5', '1 1/2'], 5), (['1', '2', '3', '4', '5', '1,5'], 5), (['1', '2', '3', '4', '5', '3/0'], 5), (['1', '2', '3', '4', '5', '1e999'], 5), (['1', '2', '3', '4', '5', '--1'], 5)]
empty = [['', '', '', '', '', ''], [' ', '\t', '', ' ', '', '']]
json.dump({'ok': ok, 'err': err, 'empty': empty, 'bad_prec': [-1, 13, 2.5, 'x']}, open('tests/dist3d_vectors.json', 'w'))
print(len(ok), 'ok,', len(err), 'err')
