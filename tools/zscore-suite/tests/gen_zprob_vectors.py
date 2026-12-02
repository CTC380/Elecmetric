"""Independent vectors for Z-Score Calculator Mode 02 (tools/zprob_engine.js), Z-Score to Probability.
Written without the engine. z is read as an exact fractions.Fraction; every area comes from mpmath at 60 digits:
left = erfc(-z/sqrt2)/2, right = erfc(z/sqrt2)/2, central = erf(|z|/sqrt2), two-tailed = erfc(|z|/sqrt2), area from zero = erf(|z|/sqrt2)/2.
For tails below 1e-300 the expected log10 of the one-sided tail is stored. Run: python3 tests/gen_zprob_vectors.py -> tests/zprob_vectors.json"""
import json, random
from fractions import Fraction
from decimal import Decimal
import mpmath as mp
mp.mp.dps = 60
R = random.Random(20261129)
rows = []
def add(t, v):
    z = mp.mpf(v.numerator) / mp.mpf(v.denominator); a = abs(z); s2 = mp.sqrt(2)
    e = {'z': t, 'left': mp.nstr(mp.erfc(-z / s2) / 2, 20), 'right': mp.nstr(mp.erfc(z / s2) / 2, 20), 'central': mp.nstr(mp.erf(a / s2), 20),
         'two': mp.nstr(mp.erfc(a / s2), 20), 'zero': mp.nstr(mp.erf(a / s2) / 2, 20), 'log10tail': mp.nstr(mp.log10(mp.erfc(a / s2) / 2), 15)}
    rows.append(e)
fixed = ['0', '1.5', '-1.5', '1.96', '-1.96', '1', '-1', '2', '3', '-3', '0.5', '1.12', '1.6449', '2.3263', '2.5758', '3.2905', '5', '-5', '8', '-8', '10', '-10', '20', '-30', '-37', '37', '0.001', '1e-9', '3/2', '-7/4', '1 1/2', '2 3/4', '1e1', '1,0', ]
fixed = [t for t in fixed if t != '1,0']
def val(t):
    t = t.strip()
    if ' ' in t and '/' in t:
        w, fr = t.split(); n, d = fr.split('/'); return Fraction(int(w)) + Fraction(int(n), int(d))
    if '/' in t: n, d = t.split('/'); return Fraction(int(n), int(d))
    return Fraction(Decimal(t))
for t in fixed: add(t, val(t))
for _ in range(120):
    k = R.choice([2, 3, 4, 6]); v = round(R.uniform(-9, 9), k); add(str(v), Fraction(Decimal(str(v))))
for _ in range(25):
    d = R.randint(2, 30); n = R.randint(-200, 200); add('%d/%d' % (n, d), Fraction(n, d))
for _ in range(40):
    v = R.uniform(-38, 38); add(repr(v), Fraction(v))
for t, v in [('-100', -100), ('100', 100), ('-500', -500), ('1000', 1000), ('-12345.6', Fraction(-123456, 10))]: add(t, Fraction(v))
json.dump({'rows': rows}, open('tests/zprob_vectors.json', 'w'))
print(len(rows))
