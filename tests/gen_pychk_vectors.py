"""Independent vectors for the Right Triangle & Engineering Geometry Calculator, Mode 02 (tools/pychk_engine.js), the Right Triangle Checker.
Written without the engine: sides are Python Fractions converted to metres with exact unit factors, sorted, and classified by Fraction arithmetic
(triangle inequality, then s1^2 + s2^2 against L^2). Tolerance cases are decided with Python's decimal module at 200 digits (|L - sqrt(s1^2 + s2^2)| <= t),
cross-checked with mpmath. The largest angle is math.acos of the law-of-cosines ratio.
Row of V.solve: {in: engine input, verdict, sorted: [sorted sides as n/d text in the output unit], lhs, rhs (n/d text or null), inequality, sidesType, angle (degrees or null), within (bool or null)}
Run: python3 tests/gen_pychk_vectors.py -> tests/pychk_vectors.json"""
import json, random, math
from fractions import Fraction as Fr
from decimal import Decimal, getcontext
import mpmath as mp
getcontext().prec = 200; mp.mp.dps = 220
R = random.Random(20261128)
UNITS = {'m': Fr(1), 'cm': Fr(1, 100), 'mm': Fr(1, 1000), 'km': Fr(1000), 'in': Fr(254, 10000), 'ft': Fr(3048, 10000), 'yd': Fr(9144, 10000), 'mi': Fr(1609344, 1000)}
def txt(q): return str(q.numerator) if q.denominator == 1 else '%d/%d' % (q.numerator, q.denominator)
def val_text(q):
    t = R.random()
    if q.denominator == 1: return str(q.numerator)
    return txt(q)

def classify(vals, tol=None):
    s = sorted(vals); s1, s2, L = s
    if s1 + s2 < L: v, ineq = 'invalid', 'invalid'
    elif s1 + s2 == L: v, ineq = 'degenerate', 'degenerate'
    else:
        ineq = 'valid'; lhs, rhs = s1 * s1 + s2 * s2, L * L
        v = 'right' if lhs == rhs else ('acute' if lhs > rhs else 'obtuse')
    typ = 'equilateral' if s1 == s2 == L else ('isosceles' if s1 == s2 or s2 == L else 'scalene')
    out = {'verdict': v, 'sorted': [txt(x) for x in s], 'inequality': ineq, 'sidesType': typ, 'lhs': None, 'rhs': None, 'angle': None, 'within': None}
    if ineq == 'valid':
        out['lhs'] = txt(lhs); out['rhs'] = txt(rhs)
        cs = float((lhs - rhs) / (2 * s1 * s2)); out['angle'] = 90.0 if v == 'right' else math.degrees(math.acos(max(-1, min(1, cs))))
        if tol is not None:
            th = (Decimal(lhs.numerator) / Decimal(lhs.denominator)).sqrt()
            Ld = Decimal(L.numerator) / Decimal(L.denominator); td = Decimal(tol.numerator) / Decimal(tol.denominator)
            assert abs(mp.sqrt(mp.mpf(lhs.numerator) / lhs.denominator) - mp.mpf(str(th))) < mp.mpf(10) ** -150
            out['within'] = abs(Ld - th) <= td + Decimal(10) ** -150
    return out

rows = []
def rnd_side(): 
    k = R.randint(0, 3)
    if k == 0: return Fr(R.randint(1, 60))
    if k == 1: return Fr(R.randint(1, 9999), 100)
    if k == 2: return Fr(R.randint(1, 40), R.randint(2, 12))
    return Fr(R.randint(1, 10 ** 5))

for i in range(520):
    uo = R.choice(list(UNITS)); us = [R.choice(list(UNITS)) if R.random() < .4 else uo for _ in range(3)]
    kind = R.choice(['right', 'right', 'near', 'random', 'degenerate', 'invalid', 'equal'])
    if kind in ('right', 'near'):
        m_, n_ = R.randint(2, 12), R.randint(1, 11)
        if n_ >= m_: n_ = m_ - 1
        k_ = R.randint(1, 6); t = sorted([k_ * (m_ * m_ - n_ * n_), k_ * 2 * m_ * n_, k_ * (m_ * m_ + n_ * n_)]); base = [Fr(x) for x in t]
        if kind == 'near': base[R.randint(0, 2)] += Fr(R.choice([1, -1]), R.choice([1000, 100, 10, 7]))
        outv = base
    elif kind == 'random': outv = [rnd_side() for _ in range(3)]
    elif kind == 'degenerate':
        x, y = rnd_side(), rnd_side(); outv = [x, y, x + y]
    elif kind == 'invalid':
        x, y = rnd_side(), rnd_side(); outv = [x, y, x + y + Fr(R.randint(1, 50), R.choice([1, 10, 100]))]
    else:
        x = rnd_side(); outv = [x, x, x]
    outv = [v for v in outv if v > 0]
    if len(outv) != 3: continue
    R.shuffle(outv)
    # typed value in its own unit: out value / unit factor (exact), so conversion lands on outv exactly
    typed = [outv[j] * UNITS[uo] / UNITS[us[j]] for j in range(3)]
    inp = {'a': txt(typed[0]), 'b': txt(typed[1]), 'c': txt(typed[2]), 'ua': us[0], 'ub': us[1], 'uc': us[2], 'uout': uo, 'places': R.choice([2, 4, 6, 8])}
    tol = None
    if R.random() < .3:
        tol = Fr(R.randint(0, 50), R.choice([1, 10, 100, 1000])); inp['tol'] = txt(tol)
    row = classify(outv, tol); row['in'] = inp; rows.append(row)

fixed = [
    ({'a': '8', 'b': '15', 'c': '17'}, 'right'), ({'a': '3', 'b': '4', 'c': '4.9'}, 'acute'), ({'a': '3', 'b': '4', 'c': '6'}, 'obtuse'),
    ({'a': '3', 'b': '4', 'c': '7'}, 'degenerate'), ({'a': '1', 'b': '2', 'c': '4'}, 'invalid'), ({'a': '3', 'b': '400', 'c': '5', 'ub': 'cm'}, 'right'),
    ({'a': '5', 'b': '12', 'c': '13'}, 'right'), ({'a': '13', 'b': '5', 'c': '12'}, 'right'), ({'a': '5', 'b': '5', 'c': '5'}, 'acute'),
]
bad = [{'a': '-3', 'b': '4', 'c': '5'}, {'a': '0', 'b': '4', 'c': '5'}, {'a': '3', 'b': '4', 'c': '-5'}, {'a': 'x', 'b': '4', 'c': '5'}, {'a': '3', 'b': '4', 'c': '5', 'tol': '-1'},
       {'a': '3', 'b': '4', 'c': '5', 'tol': 'abc'}, {'a': '1e16', 'b': '4', 'c': '5'}, {'a': '3', 'b': '4', 'c': '5', 'places': '51'}, {'a': '3', 'b': '4', 'c': '5', 'uout': 'furlong'}, {'a': '3', 'b': '4', 'c': '5', 'ub': 'parsec'}]
empty = [{}, {'a': '3'}, {'a': '3', 'b': '4'}, {'a': '', 'b': '4', 'c': '5'}, {'a': ' ', 'b': '\t', 'c': ''}]
json.dump({'solve': rows, 'fixed': fixed, 'bad': bad, 'empty': empty}, open('pychk_vectors.json', 'w'), ensure_ascii=False)
from collections import Counter
print(len(rows), Counter(r['verdict'] for r in rows))
