#!/usr/bin/env python3
"""Independent reference vectors for tools/route_engine.js (Distance Platform, Mode 07, Polyline & Route Distance).
Plane routes: fractions.Fraction, sympy.factorint (radicals and the grouping of like radicals), decimal.Decimal at 250 digits (sums and ratios).
Geographic routes: haversine at 50 digits (mpmath) for the sphere; Vincenty's 1975 iterative inverse (a different algorithm) for the WGS84 ellipsoid.
Formats mirror the page: exact values are shown trimmed, irrational values keep all requested places, and the exact total is a sum of like radicals."""
import json, math, random
from fractions import Fraction
from decimal import Decimal, getcontext, ROUND_HALF_UP
import sympy
from mpmath import mp, mpf, sin, cos, asin, sqrt as msqrt, radians
getcontext().prec = 250; mp.dps = 50
random.seed(20261203)
M_PER = {'none': Fraction(1), 'mm': Fraction(1, 1000), 'cm': Fraction(1, 100), 'm': Fraction(1), 'km': Fraction(1000), 'in': Fraction(254, 10000), 'ft': Fraction(3048, 10000), 'yd': Fraction(9144, 10000), 'mi': Fraction(1609344, 1000), 'nmi': Fraction(1852)}
def rd(s):
    if '/' in s:
        a, b = s.split('/'); return Fraction(a) / Fraction(b)
    return Fraction(s)
def terminates(d):
    while d % 2 == 0: d //= 2
    while d % 5 == 0: d //= 5
    return d == 1
def q(v, k): return Decimal(v).quantize(Decimal(1).scaleb(-k), rounding=ROUND_HALF_UP)
def dec_of(fr, k):  # trimmed when exact
    s = format(q(Decimal(fr.numerator) / Decimal(fr.denominator), k), 'f')
    if (fr * 10 ** k).denominator == 1 and k > 0 and '.' in s: s = s.rstrip('0').rstrip('.')
    return s
def fmt(fr):
    if fr.denominator == 1: return str(fr.numerator)
    if terminates(fr.denominator):
        k = 1
        while (fr * 10 ** k).denominator != 1: k += 1
        return dec_of(fr, k)
    return '%d/%d' % (fr.numerator, fr.denominator)
def radical(Qv):
    N = Qv.numerator * Qv.denominator
    if N == 0: return 0, 1, 1
    a, b = 1, 1
    for p, e in sympy.factorint(N).items():
        p = int(p); e = int(e); a *= p ** (e // 2)
        if e % 2: b *= p
    den = Qv.denominator; g = math.gcd(a, den)
    return a // g, b, den // g
def radtext(a, b, qd):
    if a == 0: return '0'
    if b == 1: return str(a) if qd == 1 else '%d/%d' % (a, qd)
    core = ('' if a == 1 else str(a)) + '\u221a' + str(b)
    return core if qd == 1 else '(' + core + ')/' + str(qd)
def sq(fr): return (Decimal(fr.numerator) / Decimal(fr.denominator)).sqrt()
def plane(points, k, uin='none', uout=None, dim=2):
    uout = uout or uin
    if (uin == 'none') != (uout == 'none'): uout = uin
    f = Fraction(1) if uin == 'none' else M_PER[uin] / M_PER[uout]
    P = [[rd(x) for x in p] for p in points]; n = len(P)
    segs = []; cumrat = Fraction(0); cumdec = Decimal(0); totdec = Decimal(0); hor = Decimal(0); vert = Fraction(0); net = Fraction(0); groups = {}; allrat = True
    for i in range(n - 1):
        dv = [b - a for a, b in zip(P[i], P[i + 1])]; Qv = sum(c * c for c in dv); a, b, qd = radical(Qv)
        rational = (b == 1); dd = sq(Qv); totdec += dd; cumdec += dd
        if cumrat is not None: cumrat = cumrat + Fraction(a, qd) if rational else None
        groups[b] = groups.get(b, Fraction(0)) + Fraction(a, qd)
        if not rational: allrat = False
        H2 = dv[0] ** 2 + dv[1] ** 2 if dim == 3 else Qv; hor += sq(H2)
        if dim == 3: vert += abs(dv[2]); net += dv[2]
        ln = dec_of(Fraction(a, qd) * f, k) if rational else format(q(dd * Decimal(f.numerator) / Decimal(f.denominator), k), 'f')
        cm = dec_of(cumrat * f, k) if cumrat is not None else format(q(cumdec * Decimal(f.numerator) / Decimal(f.denominator), k), 'f')
        segs.append({'len': ln, 'cum': cm, 'exact': radtext(a, b, qd), 'rational': rational})
    rat_part = groups.get(1, Fraction(0)); terms = []
    for b in sorted(groups):
        if b == 1 or groups[b] == 0: continue
        c = groups[b]; coef = '' if c == 1 else (str(c.numerator) if c.denominator == 1 else '(%d/%d)' % (c.numerator, c.denominator)); terms.append(coef + '\u221a' + str(b))
    txt = ''
    if rat_part != 0 or not terms: txt = fmt(rat_part)
    if terms: txt += (' + ' if txt else '') + ' + '.join(terms)
    dvv = [b - a for a, b in zip(P[0], P[-1])]; Qd = sum(c * c for c in dvv); da, db, dq = radical(Qd); drat = (db == 1); ddec = sq(Qd)
    fD = Decimal(f.numerator) / Decimal(f.denominator)
    tot = dec_of(rat_part * f, k) if allrat else format(q(totdec * fD, k), 'f')
    direct = dec_of(Fraction(da, dq) * f, k) if drat else format(q(ddec * fD, k), 'f')
    add = dec_of((rat_part - Fraction(da, dq)) * f, k) if (allrat and drat) else format(q((totdec - ddec) * fD, k), 'f')
    out = {'mode': 'plane3' if dim == 3 else 'plane2', 'points': points, 'k': k, 'unitIn': uin, 'unitOut': uout, 'segs': segs, 'total': tot, 'totalExact': txt, 'direct': direct, 'directExact': radtext(da, db, dq), 'additional': add, 'allRational': allrat, 'ratio': None, 'ratioExact': None}
    if Qd != 0:
        if allrat and drat: rr = rat_part / Fraction(da, dq); out['ratio'] = dec_of(rr, max(k, 4)); out['ratioExact'] = fmt(rr)
        else: out['ratio'] = format(q(totdec / ddec, max(k, 4)), 'f')
    if dim == 3: out['horizontal'] = format(q(hor * fD, k), 'f'); out['vertical'] = format(q(Decimal(vert.numerator) / Decimal(vert.denominator) * fD, k), 'f'); out['net'] = format(q(Decimal(net.numerator) / Decimal(net.denominator) * fD, k), 'f'); out['net'] = out['net'][1:] if out['net'].startswith('-') and set(out['net'][1:]) <= set('0.') else out['net']
    return out
A = 6378137.0; F = 1 / 298.257223563; B = A * (1 - F)
def wrap(x): return (x + math.pi) % (2 * math.pi) - math.pi
def vincenty(la1, lo1, la2, lo2):
    la1, lo1, la2, lo2 = map(math.radians, (la1, lo1, la2, lo2)); U1 = math.atan((1 - F) * math.tan(la1)); U2 = math.atan((1 - F) * math.tan(la2)); L = wrap(lo2 - lo1); lam = L
    for _ in range(2000):
        sl, cl = math.sin(lam), math.cos(lam); ss = math.hypot(math.cos(U2) * sl, math.cos(U1) * math.sin(U2) - math.sin(U1) * math.cos(U2) * cl)
        if ss == 0: return 0.0
        cs = math.sin(U1) * math.sin(U2) + math.cos(U1) * math.cos(U2) * cl; sig = math.atan2(ss, cs); sa = math.cos(U1) * math.cos(U2) * sl / ss; c2a = 1 - sa * sa
        c2sm = cs - 2 * math.sin(U1) * math.sin(U2) / c2a if c2a != 0 else 0; C = F / 16 * c2a * (4 + F * (4 - 3 * c2a)); lp = lam
        lam = L + (1 - C) * F * sa * (sig + C * ss * (c2sm + C * cs * (-1 + 2 * c2sm ** 2)))
        if abs(lam - lp) < 1e-13: break
    else: return None
    u2 = c2a * (A * A - B * B) / (B * B); A1 = 1 + u2 / 16384 * (4096 + u2 * (-768 + u2 * (320 - 175 * u2))); B1 = u2 / 1024 * (256 + u2 * (-128 + u2 * (74 - 47 * u2)))
    ds = B1 * ss * (c2sm + B1 / 4 * (cs * (-1 + 2 * c2sm ** 2) - B1 / 6 * c2sm * (-3 + 4 * ss ** 2) * (-3 + 4 * c2sm ** 2)))
    return B * A1 * (sig - ds)
def hav(la1, lo1, la2, lo2, R):
    p1, p2, dl = radians(mpf(la1)), radians(mpf(la2)), radians(mpf(lo2) - mpf(lo1)); a = sin((p2 - p1) / 2) ** 2 + cos(p1) * cos(p2) * sin(dl / 2) ** 2
    return float(2 * R * asin(msqrt(a)))
def geo(points, radius=6371008.8):
    segs = []
    for a, b in zip(points, points[1:]):
        v = vincenty(*map(float, a), *map(float, b))
        if v is None or abs(wrap(math.radians(float(b[1]) - float(a[1])))) > math.radians(178.5): return None
        segs.append({'ell': v, 'sph': hav(*a, *b, mpf(radius))})
    a, b = points[0], points[-1]; v = vincenty(*map(float, a), *map(float, b))
    if v is None: return None
    return {'mode': 'geo', 'points': points, 'segs': segs, 'direct': {'ell': v, 'sph': hav(*a, *b, mpf(radius))}, 'radius': radius}
def rn(dim):
    t = random.random()
    if t < .5: return str(random.randint(-30, 30))
    if t < .75: return '%.*f' % (random.randint(1, 2), random.uniform(-40, 40))
    if t < .92: return '%d/%d' % (random.randint(-12, 12), random.randint(1, 6))
    return str(random.randint(-10 ** 7, 10 ** 7))
cases = [plane([['0', '0'], ['3', '0'], ['3', '4']], 4), plane([['0', '0'], ['1', '1'], ['3', '2'], ['3', '5']], 4), plane([['0', '0', '0'], ['3', '4', '0'], ['3', '4', '12']], 3, 'm', 'ft', 3), plane([['0', '0'], ['6', '8']], 2), plane([['1', '1'], ['4', '5'], ['1', '1']], 4), plane([['0', '0'], ['1', '1'], ['2', '0'], ['3', '1'], ['4', '0']], 6), plane([['0', '0'], ['1/2', '1/3'], ['1', '1']], 6), plane([['2', '2'], ['2', '2'], ['2', '2']], 4)]
for _ in range(120):
    dim = random.choice([2, 2, 3]); n = random.randint(2, 14); pts = [[rn(dim) for _ in range(dim)] for _ in range(n)]
    uin, uout = random.choice([('none', 'none'), ('none', 'none'), ('m', 'ft'), ('ft', 'm'), ('km', 'mi'), ('mm', 'in'), ('m', 'm')])
    cases.append(plane(pts, random.choice([0, 1, 2, 3, 3, 4, 6, 8, 10]), uin, uout, dim))
gcases = []
for _ in range(60):
    n = random.randint(2, 9); pts = [[str(round(random.uniform(-70, 70), 5)), str(round(random.uniform(-175, 175), 5))] for _ in range(n)]
    g = geo(pts, random.choice([6371008.8, 6378137, 6356752.314245]))
    if g: gcases.append(g)
for pts in ([['28.6139', '77.2090'], ['19.0760', '72.8777'], ['12.9716', '77.5946'], ['13.0827', '80.2707']], [['51.5', '-0.12'], ['40.7', '-74.0']], [['0', '0'], ['0', '10'], ['5', '20']], [['-33.87', '151.21'], ['-36.85', '174.76']]):
    g = geo(pts)
    if g: gcases.append(g)
err = [([['0', '0'], ['a', '1']], 'plane2', 1, 0), ([['0', '0'], ['1']], 'plane2', 1, 1), ([['0', '0', '0'], ['1', '1', '']], 'plane3', 1, 2), ([['91', '0'], ['1', '1']], 'geo', 0, 0), ([['0', '181'], ['1', '1']], 'geo', 0, 1), ([['0', '0'], ['1', '1 1/2']], 'plane2', 1, 1), ([['0', '0'], ['1', '1,5']], 'plane2', 1, 1)]
json.dump({'plane': cases, 'geo': gcases, 'err': err}, open('route_vectors.json', 'w'))
print(len(cases), 'plane cases,', len(gcases), 'geographic cases')
