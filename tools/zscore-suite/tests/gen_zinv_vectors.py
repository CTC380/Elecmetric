"""Independent vectors for Z-Score Calculator Mode 03 (tools/zinv_engine.js), Probability to Z-Score.
Written without the engine. Each probability text is read as an exact Fraction; the relevant tail is formed exactly (1 - p, (1 - c)/2, alpha/2 ...), then z solves Q(z) = tail in mpmath at 60 digits
(Newton on erfc, started from scipy.special.ndtri). kinds: left, right, central, twoTailed, percentile, ci, ci1. Result z is the positive tail quantile with a sign for the one-sided kinds.
Run: python3 tests/gen_zinv_vectors.py -> tests/zinv_vectors.json"""
import json, random
from fractions import Fraction
from decimal import Decimal
import mpmath as mp
from scipy import special as sc
mp.mp.dps = 60
R = random.Random(20261130)
def Q(z): return mp.erfc(mp.mpf(z) / mp.sqrt(2)) / 2
def qinv(t):  # z >= 0 side: Q(z) = t, t in (0, 1)
    t = mp.mpf(t.numerator) / mp.mpf(t.denominator); z0 = float(-sc.ndtri(float(t))) if float(t) > 1e-300 else 37.0
    z = mp.findroot(lambda x: Q(x) - t, z0)
    return z
def val(s):
    s = s.strip().rstrip('%')
    if '/' in s: a, b = s.split('/'); return Fraction(int(a), int(b))
    return Fraction(Decimal(s))
rows = []
def add(kind, text, unit):
    p = val(text); pct = text.strip().endswith('%') or unit == 'percent'
    if pct: p = p / 100
    if not (0 < p < 1): return
    if kind in ('left', 'percentile', 'ci1'): z = qinv(p) * -1 if p <= Fraction(1, 2) else qinv(1 - p); sym = False
    elif kind == 'right': z = qinv(p) if p <= Fraction(1, 2) else -qinv(1 - p); sym = False
    elif kind in ('central', 'ci'): z = qinv((1 - p) / 2); sym = True
    else: z = qinv(p / 2); sym = True
    rows.append({'kind': kind, 'p': text, 'unit': unit, 'z': mp.nstr(z, 20), 'sym': sym})
for k in ['left', 'right', 'central', 'twoTailed']:
    for t in ['0.5', '0.9', '0.95', '0.975', '0.99', '0.995', '0.999', '0.05', '0.025', '0.01', '0.001', '0.2', '0.8', '0.84134474606854', '0.999999999', '1e-9', '1e-15', '1e-100', '1/3', '2/3', '1/1000000', '0.123456789', '0.4999', '0.50001', '0.5000000001', '0.4999999999', '0.9999999', '1e-9', '1e-12']:
        add(k, t, 'decimal')
for k in ['percentile', 'ci', 'ci1']:
    for t in ['50', '80', '90', '95', '97.5', '98', '99', '99.9', '99.99', '99.9999999', '0.5', '2.5', '0.01', '12.34', '1e-5']:
        add(k, t, 'percent')
for k in ['left', 'right', 'central', 'twoTailed', 'ci']:
    for t in ['95%', '97.5%', '99.9%', '0.1%', '50%']: add(k, t, 'decimal')
for _ in range(120):
    k = R.choice(['left', 'right', 'central', 'twoTailed']); add(k, '%.*f' % (R.choice([3, 5, 8]), R.random()), 'decimal')
for _ in range(60):
    k = R.choice(['left', 'right']); add(k, '1e-%d' % R.randint(3, 250), 'decimal')
json.dump({'rows': rows}, open('tests/zinv_vectors.json', 'w')); print(len(rows))
