"""Independent vectors for Z-Score Calculator Mode 06 (tools/ztable_engine.js), Z-Table & Critical Value Calculator.
Written without the engine; mpmath at 80 digits (Phi(z) = erfc(-z/sqrt2)/2) cross-checked against scipy.special.ndtr / ndtri.
  grid     z = h/100 for h = 0..499: left, right, mean-to-z, central, two-tailed at +z, and left, right at -z
  lookup   random z texts (grid and off-grid): the exact z rounded half away from zero to two decimals (hundredths, from the exact Fraction) and the five areas at that grid z
  reverse  random table values per convention: z from the exact rational (0.5 - p, (1 - c)/2, alpha/2 ...) by Newton on erfc
  critical random alpha / confidence and tail, with optional test statistics: critical z, p-value and the decision p <= alpha
  levels   the common-confidence-level and one-tailed alpha tables
Run: python3 tests/gen_ztable_vectors.py -> tests/ztable_vectors.json"""
import json, random
from fractions import Fraction
from decimal import Decimal
import mpmath as mp
from scipy import special as sc
mp.mp.dps = 80
R = random.Random(20261203)
S2 = mp.sqrt(2)
def Phi(z): return mp.erfc(-mp.mpf(z) / S2) / 2
def Q(z): return mp.erfc(mp.mpf(z) / S2) / 2
def ns(x): return mp.nstr(x, 20)
def areas(z):
    z = mp.mpf(z); a = abs(z)
    return {'left': Phi(z), 'right': Q(z), 'zeroTo': mp.erf(a / S2) / 2, 'central': mp.erf(a / S2), 'twoTail': mp.erfc(a / S2)}
grid = []
for h in range(0, 500):
    z = mp.mpf(h) / 100; A = areas(z); N_ = areas(-z)
    if h < 300: assert abs(float(A['left']) - sc.ndtr(h / 100)) < 1e-15
    grid.append([h] + [ns(A[k]) for k in ['left', 'right', 'zeroTo', 'central', 'twoTail']] + [ns(N_['left']), ns(N_['right'])])
def val(t):
    t = t.strip()
    if ' ' in t and '/' in t:
        w, fr = t.split(); n, d = fr.split('/'); return Fraction(int(w)) + Fraction(int(n), int(d))
    if '/' in t: n, d = t.split('/'); return Fraction(int(n), int(d))
    return Fraction(Decimal(t))
def hund(fr):  # half away from zero to hundredths
    n = abs(fr.numerator) * 200 + fr.denominator; h = n // (2 * fr.denominator); return -h if fr < 0 else h
lookup = []
ztexts = ['1.12', '-1.12', '1.96', '-1.96', '0', '0.005', '-0.005', '1.125', '1.115', '-1.125', '2.575', '3.999', '4.99', '-4.99', '5.5', '-7', '1/3', '-2/3', '1 1/2', '1e-3', '10', '0.994', '0.995', '-0.995']
for _ in range(120): ztexts.append(str(round(R.uniform(-5, 5), R.choice([1, 2, 3, 4]))))
for t in ztexts:
    fr = val(t); h = hund(fr); zc = mp.mpf(h) / 100; ze = mp.mpf(fr.numerator) / mp.mpf(fr.denominator)
    A, E = areas(zc), areas(ze)
    lookup.append({'z': t, 'h': h, 'cell': {k: ns(v) for k, v in A.items()}, 'exact': {k: ns(v) for k, v in E.items()}, 'onGrid': (fr * 100).denominator == 1})
def qinv(t):
    t = mp.mpf(t.numerator) / mp.mpf(t.denominator); z0 = float(-sc.ndtri(float(t))) if float(t) > 1e-300 else 37.0
    return mp.findroot(lambda x: Q(x) - t, z0)
reverse = []
HALF = Fraction(1, 2)
def addrev(conv, t):
    p = val(t.rstrip('%'))
    if t.endswith('%'): p = p / 100
    if conv == 'zeroTo':
        if not (0 < p < HALF): return
    elif not (0 < p < 1): return
    if conv == 'left': z = -qinv(p) if p <= HALF else qinv(1 - p)
    elif conv == 'right': z = qinv(p) if p <= HALF else -qinv(1 - p)
    elif conv == 'zeroTo': z = qinv(HALF - p)
    elif conv == 'central': z = qinv((1 - p) / 2)
    else: z = qinv(p / 2)
    zc = mp.mpf(round(abs(z) * 100)) / 100 * (1 if z >= 0 else -1)
    reverse.append({'conv': conv, 'p': t, 'z': ns(z), 'cellValue': ns(areas(zc)[conv]), 'cellH': int(abs(round(abs(z) * 100))) * (1 if z >= 0 else -1)})
for conv in ['left', 'right', 'zeroTo', 'central', 'twoTail']:
    for t in ['0.5', '0.9', '0.95', '0.975', '0.99', '0.001', '0.025', '0.05', '0.36864', '0.49', '0.4999', '0.3413', '0.9999999', '1e-9', '97.5%', '2.5%', '50%', '0.86864', '0.13136', '1/3', '1e-50', '0.123456']: addrev(conv, t)
    for _ in range(40): addrev(conv, '%.*f' % (R.choice([3, 5, 7]), R.random()))
critical = []
def addcrit(kind, t, tail, stat=None, unit=None):
    p = val(t.rstrip('%'))
    pct = t.endswith('%') or unit == 'percent' or (kind == 'confidence' and unit != 'decimal' and p > 1)
    if pct: p = p / 100
    a = p if kind == 'alpha' else 1 - p
    if not (0 < a < 1): return
    if tail == 'two': z = qinv(a / 2)
    elif tail == 'right': z = qinv(a)
    else: z = -qinv(a)
    e = {'kind': kind, 'value': t, 'tail': tail, 'unit': unit, 'z': ns(z), 'alpha': ns(mp.mpf(a.numerator) / a.denominator)}
    if stat is not None:
        s = val(stat); sm = mp.mpf(s.numerator) / s.denominator
        pv = 2 * Q(abs(sm)) if tail == 'two' else (Q(sm) if tail == 'right' else Phi(sm))
        e.update({'stat': stat, 'p': ns(pv), 'reject': bool(pv <= mp.mpf(a.numerator) / a.denominator)})
    critical.append(e)
for tail in ['two', 'right', 'left']:
    for t in ['0.05', '0.01', '0.1', '0.025', '0.001', '1e-6', '0.2']: addcrit('alpha', t, tail)
    for t, u in [('95', None), ('95%', None), ('0.95', None), ('99', None), ('90', 'percent'), ('0.99', 'decimal'), ('99.9', None), ('80%', None), ('99.99', None)]: addcrit('confidence', t, tail, None, u)
    for _ in range(40):
        a = round(R.uniform(0.001, 0.2), 3); s = round(R.uniform(-4, 4), 2); addcrit('alpha', str(a), tail, str(s))
    addcrit('alpha', '0.05', tail, '1.96'); addcrit('alpha', '0.05', tail, '-1.96'); addcrit('alpha', '0.05', tail, '1.6449'); addcrit('alpha', '0.05', tail, '0')
levels = []
for c in ['0.80', '0.85', '0.90', '0.95', '0.98', '0.99', '0.995', '0.999', '0.9999']:
    a = 1 - val(c); levels.append(['conf', c, ns(qinv(a / 2)), ns(qinv(a))])
for a in ['0.10', '0.05', '0.025', '0.01', '0.005', '0.001', '0.0005']: levels.append(['alpha', a, ns(qinv(val(a)))])
json.dump({'grid': grid, 'lookup': lookup, 'reverse': reverse, 'critical': critical, 'levels': levels}, open('tests/ztable_vectors.json', 'w')); print(len(grid), len(lookup), len(reverse), len(critical), len(levels))
