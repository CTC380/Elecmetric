#!/usr/bin/env python3
"""Independent reference vectors for tools/eng_engine.js and tools/utm_core.js (Distance Platform, Mode 08, Engineering & Surveying Distance).
Site-coordinate results: fractions.Fraction, sympy.factorint (radicals), decimal.Decimal at 250 digits (sums, roots, rounding).
UTM: the classical USGS/Snyder series (Map Projections: A Working Manual, eqs 8-9 to 8-12, a different formulation from the engine's Kruger n-series) with the
meridian arc from mpmath quadrature, valid to well under a millimetre within 3 degrees of the central meridian; the central-meridian northing is also checked
against k0 * (meridian arc) exactly."""
import json, math, random
from fractions import Fraction
from decimal import Decimal, getcontext, ROUND_HALF_UP
from mpmath import mp, mpf, sin, cos, tan, sqrt, quad, radians, pi
import sympy
getcontext().prec = 250; mp.dps = 40
random.seed(20261204)
M_PER = {'mm': Fraction(1, 1000), 'cm': Fraction(1, 100), 'm': Fraction(1), 'km': Fraction(1000), 'in': Fraction(254, 10000), 'ft': Fraction(3048, 10000), 'usft': Fraction(1200, 3937), 'yd': Fraction(9144, 10000), 'mi': Fraction(1609344, 1000), 'nmi': Fraction(1852)}
def rd(s):
    if '/' in s:
        a, b = s.split('/'); return Fraction(a) / Fraction(b)
    return Fraction(s)
def q(v, k): return Decimal(v).quantize(Decimal(1).scaleb(-k), rounding=ROUND_HALF_UP)
def dec_of(fr, k):
    s = format(q(Decimal(fr.numerator) / Decimal(fr.denominator), k), 'f')
    if s.startswith('-') and set(s[1:]) <= set('0.'): s = s[1:]
    if (fr * 10 ** k).denominator == 1 and k > 0 and '.' in s: s = s.rstrip('0').rstrip('.')
    return s
def sqrt_val(fr, k):
    sn, sd = math.isqrt(fr.numerator), math.isqrt(fr.denominator)
    if sn * sn == fr.numerator and sd * sd == fr.denominator: return dec_of(Fraction(sn, sd), k)
    return format(q((Decimal(fr.numerator) / Decimal(fr.denominator)).sqrt(), k), 'f')
def sq(fr): return (Decimal(fr.numerator) / Decimal(fr.denominator)).sqrt()
def radical(Qv):
    N = Qv.numerator * Qv.denominator
    if N == 0: return '0'
    a, b = 1, 1
    for p, e in sympy.factorint(N).items():
        p = int(p); e = int(e); a *= p ** (e // 2)
        if e % 2: b *= p
    den = Qv.denominator; g = math.gcd(a, den); a //= g; den //= g
    if b == 1: return str(a) if den == 1 else '%d/%d' % (a, den)
    core = ('' if a == 1 else str(a)) + '\u221a' + str(b)
    return core if den == 1 else '(' + core + ')/' + str(den)
def rn():
    t = random.random()
    if t < .45: return str(random.randint(-50, 50))
    if t < .8: return '%.*f' % (random.randint(1, 3), random.uniform(-100, 100))
    if t < .95: return '%d/%d' % (random.randint(-20, 20), random.randint(1, 8))
    return str(random.randint(-10 ** 7, 10 ** 7))
def csfs(): return random.choice(['1', '1', '0.9996', '1.0004', '0.99985', '1.0001', '9996/10000'])
two = []
for _ in range(140):
    a = [rn(), rn(), rn()]; b = [rn(), rn(), rn()]; k = random.choice([0, 1, 2, 3, 3, 4, 6, 8]); uin, uout = random.choice([('m', 'm'), ('m', 'ft'), ('ft', 'm'), ('usft', 'm'), ('m', 'usft'), ('km', 'mi'), ('m', 'nmi'), ('mm', 'in'), ('ft', 'usft')]); cs = csfs()
    A = [rd(x) for x in a]; B = [rd(x) for x in b]; f = M_PER[uin] / M_PER[uout]; c = rd(cs)
    dE, dN, dH = B[0] - A[0], B[1] - A[1], B[2] - A[2]; H2 = dE * dE + dN * dN; Q = H2 + dH * dH; Hg2 = H2 / (c * c); Qg = Hg2 + dH * dH; f2 = f * f
    az = None
    if H2 != 0: az = math.degrees(math.atan2(float(dE), float(dN))) % 360
    two.append({'a': a, 'b': b, 'unit': uin, 'out': uout, 'csf': cs, 'k': k, 'dE': str(dE), 'dN': str(dN), 'dH': str(dH), 'hExact': radical(H2), 'sExact': radical(Q), 'hgExact': radical(Hg2), 'sgExact': radical(Qg),
        'hGrid': sqrt_val(H2 * f2, k), 'hGround': sqrt_val(Hg2 * f2, k), 'sGrid': sqrt_val(Q * f2, k), 'sGround': sqrt_val(Qg * f2, k), 'vAbs': dec_of(abs(dH) * f, k), 'az': az, 'mid': [str((x + y) / 2) for x, y in zip(A, B)]})
lay = []
for _ in range(70):
    n = random.randint(2, 9); is3 = random.random() < .6; basis = random.choice(['horizontal', 'spatial']) if is3 else 'horizontal'; k = random.choice([1, 2, 3, 4, 6]); uin, uout = random.choice([('m', 'm'), ('m', 'ft'), ('ft', 'm'), ('usft', 'm')]); cs = csfs(); c = rd(cs); f = M_PER[uin] / M_PER[uout]; f2 = f * f
    pts = [[rn() for _ in range(3 if is3 else 2)] for _ in range(n)]; P = [[rd(x) for x in p] for p in pts]; names = ['P%d' % (i + 1) for i in range(n)]
    ref = [rn() for _ in range(3 if is3 else 2)] if random.random() < .5 else None
    def Qb(a, b):
        h2 = ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) / (c * c)
        return h2 + (b[2] - a[2]) ** 2 if (basis == 'spatial' and is3) else h2
    def D(Qv): return Decimal(Qv.numerator * f2.numerator) / Decimal(Qv.denominator * f2.denominator)
    dist = lambda a, b: D(Qb(a, b)).sqrt()
    pairs = [(Qb(P[i], P[j]), i, j) for i in range(n) for j in range(i + 1, n)]
    mn_, mx_ = min(p[0] for p in pairs), max(p[0] for p in pairs); nn = []
    for i in range(n):
        best = min((Qb(P[i], P[j]), j) for j in range(n) if j != i); nn.append(best)
    sumpair = sum(dist(P[i], P[j]) for _, i, j in pairs); sumnn = sum(D(b[0]).sqrt() for b in nn)
    segs = []; cum = Decimal(0); tot = Decimal(0); totH = Decimal(0); totS = Decimal(0); totV = Fraction(0)
    for i in range(n - 1):
        h2 = ((P[i + 1][0] - P[i][0]) ** 2 + (P[i + 1][1] - P[i][1]) ** 2) / (c * c); v = (P[i + 1][2] - P[i][2]) if is3 else Fraction(0); s2 = h2 + v * v; qb = s2 if basis == 'spatial' else h2
        totH += D(h2).sqrt(); totS += D(s2).sqrt(); tot += D(qb).sqrt(); cum += D(qb).sqrt(); totV += abs(v); segs.append(q(D(qb).sqrt(), k))
    out = {'pts': pts, 'names': names, 'is3': is3, 'basis': basis, 'unit': uin, 'out': uout, 'csf': cs, 'k': k, 'minSep': str(q(D(mn_).sqrt(), k)), 'maxSep': str(q(D(mx_).sqrt(), k)), 'meanPair': str(q(sumpair / len(pairs), k)), 'meanNN': str(q(sumnn / n, k)),
           'nnTo': [names[b[1]] for b in nn], 'nnD': [str(q(D(b[0]).sqrt(), k)) for b in nn], 'route': str(q(tot, k)), 'routeH': str(q(totH, k)), 'routeS': str(q(totS, k)), 'routeV': str(q(Decimal(totV.numerator * f.numerator) / Decimal(totV.denominator * f.denominator), k)), 'segLens': [str(x) for x in segs]}
    if ref:
        R = [rd(x) for x in ref]; rr = [(Qb(R, p), i) for i, p in enumerate(P)]; out['ref'] = ref; out['refNear'] = names[min(rr)[1]]; out['refNearD'] = str(q(D(min(rr)[0]).sqrt(), k))
    lay.append(out)
dev = []
for _ in range(70):
    n = random.randint(1, 8); is3 = random.random() < .6; k = random.choice([2, 3, 4, 6]); uin, uout = random.choice([('m', 'm'), ('m', 'ft'), ('usft', 'm')]); f = M_PER[uin] / M_PER[uout]; f2 = f * f
    rows = []; sumH2 = Fraction(0); sumV2 = Fraction(0); sumDE = Fraction(0); sumDN = Fraction(0); sumH = Decimal(0); maxH = (Fraction(-1), 0)
    tolH = random.choice([None, '0.05', '0.1', '1/20']); tolV = random.choice([None, '0.02', '0.05']) if is3 else None; outn = 0; out_rows = []
    for i in range(n):
        d = [str(round(random.uniform(-50, 50), 3)) for _ in range(3 if is3 else 2)]; b = [str(Fraction(x) + Fraction(str(round(random.uniform(-0.08, 0.08), 3)))) for x in d]
        D_ = [rd(x) for x in d]; B_ = [rd(x) for x in b]; dE, dN = B_[0] - D_[0], B_[1] - D_[1]; dH = B_[2] - D_[2] if is3 else Fraction(0); H2 = dE * dE + dN * dN
        sumH2 += H2; sumV2 += dH * dH; sumDE += dE; sumDN += dN; sumH += (Decimal(H2.numerator * f2.numerator) / Decimal(H2.denominator * f2.denominator)).sqrt()
        if H2 > maxH[0]: maxH = (H2, i)
        passed = True
        if tolH is not None and H2 > rd(tolH) ** 2: passed = False
        if tolV is not None and dH * dH > rd(tolV) ** 2: passed = False
        if not passed: outn += 1
        out_rows.append({'name': 'L%d' % (i + 1), 'design': d, 'built': b, 'dE': dec_of(dE * f, k), 'dN': dec_of(dN * f, k), 'dH': dec_of(dH * f, k) if is3 else None, 'h': sqrt_val(H2 * f2, k), 'hExact': radical(H2), 'pass': (passed if (tolH is not None or tolV is not None) else None),
                         'az': (math.degrees(math.atan2(float(dE), float(dN))) % 360 if H2 != 0 else None)})
    nF = Fraction(n); meanDE, meanDN = sumDE / nF, sumDN / nF; sh2 = meanDE ** 2 + meanDN ** 2
    dev.append({'rows': out_rows, 'is3': is3, 'tolH': tolH, 'tolV': tolV, 'unit': uin, 'out': uout, 'k': k, 'maxName': 'L%d' % (maxH[1] + 1), 'maxH': sqrt_val(maxH[0] * f2, k), 'meanH': str(q(sumH / n, k)), 'rms': sqrt_val(sumH2 / nF * f2, k), 'rmsExact': radical(sumH2 / nF), 'meanDE': dec_of(meanDE * f, k), 'meanDN': dec_of(meanDN * f, k), 'meanOffset': sqrt_val(sh2 * f2, k),
                'rmsV': sqrt_val(sumV2 / nF * f2, k) if is3 else None, 'outside': outn if (tolH is not None or tolV is not None) else None})
# ---- UTM, Snyder series ----
A_ = mpf(6378137); F_ = 1 / mpf('298.257223563'); E2 = F_ * (2 - F_); EP2 = E2 / (1 - E2); K0 = mpf('0.9996')
def M(phi): return A_ * (1 - E2) * quad(lambda t: (1 - E2 * sin(t) ** 2) ** mpf('-1.5'), [0, phi])
def snyder(lat, dlon):
    phi = radians(mpf(lat)); lam = radians(mpf(dlon)); N = A_ / sqrt(1 - E2 * sin(phi) ** 2); T = tan(phi) ** 2; C = EP2 * cos(phi) ** 2; Aa = lam * cos(phi)
    x = K0 * N * (Aa + (1 - T + C) * Aa ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * EP2) * Aa ** 5 / 120)
    y = K0 * (M(phi) + N * tan(phi) * (Aa ** 2 / 2 + (5 - T + 9 * C + 4 * C * C) * Aa ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * EP2) * Aa ** 6 / 720))
    return float(x), float(y)
utm = []
for _ in range(220):
    lat = round(random.uniform(-79.9, 83.9), 6); dl = round(random.uniform(-3, 3), 6); x, y = snyder(lat, dl); utm.append({'lat': lat, 'dlon': dl, 'x': x, 'y': y})
cm = []
for lat in [0, 5, 10, 20, 30, 45, 60, 70, 80, 84, -10, -30, -45, -60, -80]:
    cm.append({'lat': lat, 'y': float(K0 * M(radians(mpf(lat))))})
zones = [[0, 0, 31, 'N'], [60.0, 5.0, 32, 'V'], [78.0, 15.0, 33, 'X'], [75.0, 5.0, 31, 'X'], [75.0, 25.0, 35, 'X'], [75.0, 35.0, 37, 'X'], [51.5, -0.12, 30, 'U'], [28.6139, 77.209, 43, 'R'], [-33.87, 151.21, 56, 'H'], [-80, 179.9, 60, 'C'], [84, -180, 1, 'X'], [40.7128, -74.006, 18, 'T'], [-0.5, 0.5, 31, 'M'], [10, 6, 32, 'P'], [45, 12, 33, 'T']]
json.dump({'two': two, 'lay': lay, 'dev': dev, 'utm': utm, 'cm': cm, 'zones': zones}, open('eng_vectors.json', 'w'))
print(len(two), 'two-point,', len(lay), 'layout,', len(dev), 'deviation,', len(utm), 'UTM points')
