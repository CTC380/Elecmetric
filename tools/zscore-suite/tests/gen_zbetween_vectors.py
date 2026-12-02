"""Independent vectors for Z-Score Calculator Mode 04 (tools/zbetween_engine.js), Probability Between Two Values.
Written without the engine. Boundaries, mean and standard deviation are read as exact Fractions, standardised exactly, and every area is computed with mpmath at 60 digits:
between = Phi(z2) - Phi(z1), lower = Phi(z1), upper = 1 - Phi(z2) = Q(z2), outside = lower + upper; infinite boundaries give lower = 0 or upper = 0.
Where an area is below 1e-300 the expected log10 is stored. Run: python3 tests/gen_zbetween_vectors.py -> tests/zbetween_vectors.json"""
import json, random
from fractions import Fraction
from decimal import Decimal
import mpmath as mp
mp.mp.dps = 80
R = random.Random(20261201)
S2 = mp.sqrt(2)
def Phi(z): return mp.erfc(-z / S2) / 2
def Q(z): return mp.erfc(z / S2) / 2
def val(t):
    t = t.strip()
    if t in ('-inf', '+inf', 'inf'): return t
    if ' ' in t and '/' in t:
        w, fr = t.split(); n, d = fr.split('/'); return Fraction(int(w)) + Fraction(int(n), int(d))
    if '/' in t: n, d = t.split('/'); return Fraction(int(n), int(d))
    return Fraction(Decimal(t))
def mpf(fr): return mp.mpf(fr.numerator) / mp.mpf(fr.denominator)
rows = []
def add(mode, a, b, m='0', s='1'):
    A, B = val(a), val(b); M, Sd = val(m), val(s)
    def z(x):
        if isinstance(x, str): return mp.inf if x in ('inf', '+inf') else -mp.inf
        return mpf((x - M) / Sd) if mode == 'raw' else mpf(x)
    def order(x): return -10**9 if x == '-inf' else (10**9 if x in ('inf', '+inf') else x)
    swapped = order(A) > order(B)
    if swapped: A, B = B, A
    z1, z2 = z(A), z(B)
    equal = (z1 == z2)
    lower = mp.mpf(0) if z1 == -mp.inf else Phi(z1)
    upper = mp.mpf(0) if z2 == mp.inf else Q(z2)
    if equal: between = mp.mpf(0)
    else: between = (mp.mpf(1) if z1 == -mp.inf and z2 == mp.inf else (Phi(z2) if z1 == -mp.inf else (Q(z1) if z2 == mp.inf else (Q(z1) - Q(z2) if z1 >= 0 else (Phi(z2) - Phi(z1))))))
    outside = mp.mpf(1) if equal else lower + upper
    e = {'mode': mode, 'a': a, 'b': b, 'mean': m, 'sd': s, 'swapped': swapped, 'equal': equal,
         'z1': mp.nstr(z1, 20) if z1 != -mp.inf else '-inf', 'z2': mp.nstr(z2, 20) if z2 != mp.inf else 'inf',
         'between': mp.nstr(between, 20), 'outside': mp.nstr(outside, 20), 'lower': mp.nstr(lower, 20), 'upper': mp.nstr(upper, 20)}
    for k, v in (('between', between), ('outside', outside), ('lower', lower), ('upper', upper)):
        e['log_' + k] = mp.nstr(mp.log10(v), 15) if v > 0 else None
    rows.append(e)
for a, b in [('-1', '1'), ('-1.96', '1.96'), ('0', '1.5'), ('-2', '-1'), ('1', '2'), ('-3', '3'), ('0', '0'), ('1', '1'), ('2', '-1'), ('-inf', '1.5'), ('0.5', 'inf'), ('-inf', 'inf'), ('-inf', '-2'), ('2', 'inf'), ('4', '8'), ('-8', '-4'), ('40', '41'), ('-41', '-40'), ('-40', '40'), ('-5', '5'), ('1.2345', '1.2346'), ('1/2', '3/2'), ('1 1/2', '2 3/4'), ('-10', '10'), ('6', '7'), ('0.001', '0.002'), ('-20', '-19'), ('30', 'inf'), ('-inf', '-30')]:
    add('z', a, b)
for _ in range(150):
    a, b = round(R.uniform(-6, 6), R.choice([2, 3])), round(R.uniform(-6, 6), R.choice([2, 3])); add('z', str(a), str(b))
for _ in range(30):
    a, b = R.uniform(-30, 30), R.uniform(-30, 30); add('z', repr(a), repr(b))
for a, b, m, s in [('60', '85', '70', '10'), ('70', '70', '70', '10'), ('50', '90', '70', '10'), ('-inf', '60', '70', '10'), ('85', 'inf', '70', '10'), ('100', '50', '70', '10'), ('0.3', '0.5', '0.4', '0.05'), ('1000', '1250', '1100', '75'), ('1 1/2', '2', '1', '1/2'), ('9.5', '10.5', '10', '0.2'), ('-5', '5', '0', '2.5')]:
    add('raw', a, b, m, s)
for _ in range(80):
    m, s = round(R.uniform(-100, 100), 2), round(R.uniform(0.01, 40), 2); a, b = round(m + R.uniform(-4, 4) * s, 3), round(m + R.uniform(-4, 4) * s, 3); add('raw', str(a), str(b), str(m), str(s))
json.dump({'rows': rows}, open('tests/zbetween_vectors.json', 'w')); print(len(rows))
