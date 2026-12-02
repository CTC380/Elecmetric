#!/usr/bin/env python3
"""Independent reference vectors for tools/metrics_engine.js (Distance Platform, Mode 06, Advanced Distance Metrics).
Exact quantities use fractions.Fraction and sympy.factorint; Minkowski decimals use mpmath at 120 digits (a different route from the engine's integer roots and
80-digit fixed-point logarithms), rounded half up with decimal.Decimal. Cases whose true value lies within 1e-9 of a rounding tie are skipped for fractional p."""
import json, math, random
from fractions import Fraction
from decimal import Decimal, getcontext, ROUND_HALF_UP
from mpmath import mp, mpf, root, power
import sympy
getcontext().prec = 250; mp.dps = 120
random.seed(20261202)
def rd(s):
    if '/' in s:
        a, b = s.split('/'); return Fraction(a) / Fraction(b)
    return Fraction(s)
def q(v, k): return Decimal(v).quantize(Decimal(1).scaleb(-k), rounding=ROUND_HALF_UP)
def dec_of(fr, k):
    s = format(q(Decimal(fr.numerator) / Decimal(fr.denominator), k), 'f')
    if (fr * 10 ** k).denominator == 1 and k > 0 and '.' in s: s = s.rstrip('0').rstrip('.')
    return s
def sqrt_dec(fr, k):
    sn, sd = math.isqrt(fr.numerator), math.isqrt(fr.denominator)
    if sn * sn == fr.numerator and sd * sd == fr.denominator: return dec_of(Fraction(sn, sd), k), True
    return format(q((Decimal(fr.numerator) / Decimal(fr.denominator)).sqrt(), k), 'f'), False
def radical(Q):
    N = Q.numerator * Q.denominator
    if N == 0: return ['0', '1', '1']
    a, b = 1, 1
    for p, e in sympy.factorint(N).items():
        p = int(p); e = int(e); a *= p ** (e // 2)
        if e % 2: b *= p
    den = Q.denominator; g = math.gcd(a, den)
    return [str(a // g), str(b), str(den // g)]
def iroot(n, p):
    lo, hi = 0, 1 << (n.bit_length() // p + 2)
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if mid ** p <= n: lo = mid
        else: hi = mid - 1
    return lo
def mdec(x, k):  # mpmath number -> half-up string with k places
    return format(q(Decimal(mp.nstr(x, 110)), k), 'f')
def case(a, b, p, k):
    A = [rd(x) for x in a.replace(',', ' ').split()]; B = [rd(x) for x in b.replace(',', ' ').split()]
    ab = [abs(y - x) for x, y in zip(A, B)]; Q = sum(x * x for x in ab); man = sum(ab); che = max(ab)
    ed, er = sqrt_dec(Q, k)
    c = {'a': a, 'b': b, 'p': p, 'k': k, 'rad': radical(Q), 'eu': ed, 'euRational': er, 'man': dec_of(man, k), 'che': dec_of(che, k), 'rawQ': str(Q), 'rawMan': str(man), 'rawChe': str(che)}
    if p == 'inf': c['mink'] = dec_of(che, k); c['minkExact'] = True
    else:
        P = rd(p)
        if P.denominator == 1:
            pi = int(P); S = sum(x ** pi for x in ab); c['rawS'] = str(S)
            rn, rdn = iroot(S.numerator, pi), iroot(S.denominator, pi)
            if rn ** pi == S.numerator and rdn ** pi == S.denominator: c['mink'] = dec_of(Fraction(rn, rdn), k); c['minkExact'] = True
            else:
                c['mink'] = mdec(root(mpf(S.numerator) / mpf(S.denominator), pi), k); c['minkExact'] = False
        else:
            val = sum(power(mpf(x.numerator) / mpf(x.denominator), mpf(P.numerator) / mpf(P.denominator)) for x in ab if x != 0)
            res = power(val, mpf(P.denominator) / mpf(P.numerator)) if val != 0 else mpf(0)
            t = res * mpf(10) ** k; fracpart = t - mp.floor(t)
            if abs(fracpart - mpf('0.5')) < mpf('1e-9'): return None
            c['mink'] = mdec(res, k); c['minkExact'] = False
    return c
def rn():
    t = random.random()
    if t < .5: return str(random.randint(-15, 15))
    if t < .75: return '%.*f' % (random.randint(1, 2), random.uniform(-20, 20))
    if t < .92: return '%d/%d' % (random.randint(-9, 9), random.randint(1, 7))
    return str(random.randint(-10 ** 8, 10 ** 8))
cases = []
fixed = [('1, 2', '4, 6', '3', 4), ('1, 2', '4, 6', '1', 4), ('1, 2', '4, 6', '2', 4), ('1, 2', '4, 6', 'inf', 4), ('0, 0', '3, 4', '3', 6), ('0 0 0', '1 2 2', '2', 4), ('0 0 0', '1 2 2', '3', 8), ('2, 2', '2, 2', '3', 4), ('0', '5', '3', 4), ('0, 0', '1, 1', '1.5', 6), ('0, 0', '1, 1', '2.5', 8), ('0, 0, 0, 0', '1, 2, 3, 4', '4', 6), ('1/2, 1/3', '0, 0', '3', 6), ('0, 0', '8, 8', '3/2', 4), ('0, 0', '3, 4', '0.5', 6), ('0, 0', '3, 4', '100', 4), ('0, 0', '1, 1', '10', 12)]
for a, b, p, k in fixed:
    c = case(a, b, p, k)
    if c: cases.append(c)
while len(cases) < 330:
    dim = random.choice([1, 2, 2, 3, 3, 4, 5, 8, 12, 20]); a = ', '.join(rn() for _ in range(dim)); b = ', '.join(rn() for _ in range(dim))
    p = random.choice(['1', '2', '3', '4', '5', '6', '7', '10', '20', '50', '100', '1.5', '2.5', '3/2', '7/3', '0.5', '0.75', '1.25', '4.5', 'inf', '3', '3', '2', '5/2'])
    c = case(a, b, p, random.choice([0, 1, 2, 3, 4, 4, 6, 8, 10, 12]))
    if c: cases.append(c)
err = [('1,2', '1,2,3', '3', 1), ('a,2', '1,2', '3', 0), ('1,2', '1,b', '3', 1), ('1,2', '1,2', '0', 2), ('1,2', '1,2', '-1', 2), ('1,2', '1,2', '101', 2), ('1,2', '1,2', 'abc', 2), ('1,2', '1,2', '', 2), ('1,2', '', '3', 1), ('', '1,2', '3', 0), ('1 1/2, 2', '1,2', '3', 1), ('1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21', '1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21', '3', 0), ('1,2', '1,2/0', '3', 1)]
json.dump({'cases': cases, 'err': err, 'bad_prec': [-1, 13, 2.5, 'x']}, open('metrics_vectors.json', 'w'))
print(len(cases), 'cases')
