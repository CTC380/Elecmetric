"""Independent reference vectors for the three engineering roots added to Mode 05 (square root of power, cube root of volume, standard deviation).
Uses Python Fractions for the physics and statistics and sympy.factorint for the radical simplification, never the JavaScript engine.
Writes tests/engroot_vectors2.json. Run: python3 tools/gen_engroot_vectors2.py"""
import json, random
from fractions import Fraction as F
from sympy import factorint
from decimal import Decimal, getcontext, ROUND_HALF_UP
getcontext().prec = 120
random.seed(20261201)

def simp(rad, k):
    """k-th root of a non-negative Fraction -> (coeff Fraction, integer radicand m) in simplest form, rationalised"""
    n, d = rad.numerator, rad.denominator
    # k-th root of n/d = k-th root of n*d^(k-1) / d
    if n == 0: return F(0), 1
    N = n * d ** (k - 1)
    c = 1; m = 1
    for p, e in factorint(N).items():
        c *= p ** (e // k); m *= p ** (e % k)
    return F(c, d), m

def text(co, m, k):
    if m == 1: return str(co.numerator) if co.denominator == 1 else f"{co.numerator}/{co.denominator}"
    sym = {2: '√', 3: '∛'}[k]
    core = sym + str(m)
    num = core if co.numerator == 1 else f"{co.numerator}{core}"
    return num if co.denominator == 1 else f"{num}/{co.denominator}"

def dec(rad, k, places, exact=False):
    x = Decimal(rad.numerator) / Decimal(rad.denominator)
    r = x ** (Decimal(1) / Decimal(k))
    q = Decimal(1).scaleb(-places)
    s = str(r.quantize(q, rounding=ROUND_HALF_UP)) if places else str(r.quantize(Decimal(1), rounding=ROUND_HALF_UP))
    if exact and '.' in s: s = s.rstrip('0').rstrip('.')
    if exact and s.startswith('0E'): s = '0'
    return s

def fs(x): return f"{x.numerator}" if x.denominator == 1 else f"{x.numerator}/{x.denominator}"

out = {'power': [], 'volume': [], 'stdev': []}
pairs = [(100, 25), (50, 10), (1, 4), (2, 3), (1000, 10), (7, 5), (0, 8), (36, 1), (45, 5), (3, 8), (12, 7), (500, 2)]
for P, Rr in pairs:
    for find in ('current', 'voltage'):
        rad = F(P, Rr) if find == 'current' else F(P * Rr)
        co, m = simp(rad, 2)
        out['power'].append([find, str(P), str(Rr), 8, text(co, m, 2), dec(rad, 2, 8, m == 1)])
for V in ['27', '8', '54', '2', '0.125', '1/8', '1000', '16', '0', '250']:
    f = F(V) if '/' not in V else F(int(V.split('/')[0]), int(V.split('/')[1]))
    co, m = simp(f, 3)
    fa, fm = simp(f * f, 3); sa, sm = simp(f * f * 6, 3)
    out['volume'].append([V, 6, text(co, m, 3), dec(f, 3, 6, m == 1), text(*simp(f * f, 3), 3) if False else text(fa, fm, 3), text(F(6) * fa, fm, 3)])
sets = ['2 4 4 4 5 5 7 9', '1 2 3 4', '3 3', '10 12 23 23 16 23 21 16', '1/2 3/4 1', '1.5 2.5 3.5', '-2 0 2', '5 5 5 5', '100 98 102 101 99', '7 1', '0.1 0.2 0.3 0.4', '4 8 15 16 23 42']
for lst in sets:
    xs = [F(t) for t in lst.split()]
    n = len(xs); mean = sum(xs) / n; ss = sum((x - mean) ** 2 for x in xs)
    for kind in ('population', 'sample'):
        div = n if kind == 'population' else n - 1
        var = ss / div
        co, m = simp(var, 2)
        out['stdev'].append([kind, lst, 8, text(co, m, 2), dec(var, 2, 8, m == 1), fs(mean), fs(var)])
json.dump(out, open('tests/engroot_vectors2.json', 'w'), ensure_ascii=False, indent=0)
print({k: len(v) for k, v in out.items()})
