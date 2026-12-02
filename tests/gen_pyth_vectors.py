"""Independent vectors for the Right Triangle & Engineering Geometry Calculator, Mode 01 (tools/pyth_engine.js), the Universal Pythagorean Theorem Calculator.
Written without the engine. Every case is built from Python Fractions: the sides are converted to metres with exact unit factors, squared, and the missing side
is found from a^2 + b^2 = c^2. The exact form of each side is built from sympy.factorint of n*d (sqrt(n/d) = sqrt(n*d)/d, split into s^2 * r with r square-free) and then
confirmed numerically against sympy's own sp.sqrt to 100 digits. The decimal comes from Python's decimal module (sqrt at 200 digits, rounded half up) and is cross-checked
against mpmath (mp.sqrt at 220 digits), two routes that differ from the engine's integer square root.
Row of V.solve: {in: engine input, sides: {a|b|c: [exact text, perfect (bool), decimal text]}, square: {a|b|c: side squared in the output unit as n/d text}}
  decimal text: for an irrational side, fixed `places` places; for a perfect square, the exact decimal with trailing zeros removed when it ends, otherwise `places` places.
Run: python3 tests/gen_pyth_vectors.py -> tests/pyth_vectors.json"""
import json, random
from fractions import Fraction as Fr
from decimal import Decimal, getcontext, ROUND_HALF_UP
import sympy as sp
import mpmath as mp
getcontext().prec = 200
mp.mp.dps = 220
R = random.Random(20261127)
UNITS = {'m': Fr(1), 'cm': Fr(1, 100), 'mm': Fr(1, 1000), 'km': Fr(1000), 'in': Fr(254, 10000), 'ft': Fr(3048, 10000), 'yd': Fr(9144, 10000), 'mi': Fr(1609344, 1000)}
def txt(q): return str(q.numerator) if q.denominator == 1 else '%d/%d' % (q.numerator, q.denominator)

def exact_form(q):
    n, d = q.numerator, q.denominator
    fi = sp.factorint(n * d); s = 1; r = 1
    for p_, e in fi.items(): s *= p_ ** (e // 2); r *= p_ ** (e % 2)
    g = sp.igcd(s, d); s //= g; dd = d // g
    if r == 1: text = txt(Fr(s, dd)); perfect = True
    else:
        text = ('' if s == 1 else str(s)) + '\u221a' + str(r) + ('' if dd == 1 else '/' + str(dd)); perfect = False
    # numeric confirmation against sympy
    val = sp.sqrt(sp.Rational(n, d)).evalf(100); chk = (sp.Rational(s, dd) * sp.sqrt(r)).evalf(100)
    assert abs(val - chk) < sp.Float(10) ** -90, (q, text)
    return text, perfect, (s, dd, r)

def dec_text(q, places, perfect, root):
    s, dd, r = root
    if perfect:
        f = Fr(s, dd); den = f.denominator; t = den
        while t % 2 == 0: t //= 2
        while t % 5 == 0: t //= 5
        if t == 1:
            D = Decimal(f.numerator) / Decimal(f.denominator); txt_ = format(D, 'f')
            if '.' in txt_: txt_ = txt_.rstrip('0').rstrip('.')
            return txt_
    x = (Decimal(q.numerator) / Decimal(q.denominator)).sqrt()
    out = x.quantize(Decimal(1).scaleb(-places), rounding=ROUND_HALF_UP)
    mpv = mp.sqrt(mp.mpf(q.numerator) / q.denominator)
    assert abs(mp.mpf(str(out)) - mpv) <= mp.mpf(10) ** (-places) / 2 + mp.mpf(10) ** -150
    return format(out, 'f')

def rnd_val():
    k = R.randint(0, 5)
    if k == 0: return Fr(R.randint(1, 60))
    if k == 1: return Fr(R.randint(1, 9999), 100)
    if k == 2: return Fr(R.randint(1, 40), R.randint(2, 12))
    if k == 3: return Fr(R.randint(1, 5000), 10 ** R.randint(0, 4))
    if k == 4: return Fr(R.randint(1, 10 ** 6))
    return Fr(R.randint(1, 99), 1000)

def fmt(q):
    if q.denominator == 1 or R.random() < .4:
        if q.denominator == 1: return str(q.numerator)
        return '%d/%d' % (q.numerator, q.denominator)
    return None

def num_text(q):
    t = fmt(q)
    if t: return t
    return txt(q)

rows = []
keys = ['a', 'b', 'c']
def make(a_m=None, b_m=None, c_m=None, find=None, uo=None, places=None, ua=None, ub=None, uc=None):
    pass

def case(find, A, B, C, ua, ub, uc, uo, places):
    fo = UNITS[uo]; vals = {'a': A, 'b': B, 'c': C}; us = {'a': ua, 'b': ub, 'c': uc}
    out = {k: vals[k] * UNITS[us[k]] / fo for k in keys}
    return out

for i in range(420):
    find = R.choice(['c', 'c', 'a', 'b'])
    ua, ub, uc = [R.choice(list(UNITS)) for _ in range(3)]
    if R.random() < .5: ub = uc = ua
    uo = R.choice(list(UNITS)) if R.random() < .6 else ua
    places = R.choice([0, 1, 2, 3, 4, 6, 8, 10, 15])
    if R.random() < .15:  # Pythagorean triples
        m_, n_ = R.randint(2, 12), R.randint(1, 11)
        if n_ >= m_: n_ = m_ - 1
        k_ = R.randint(1, 5); x, y, z = k_ * (m_ * m_ - n_ * n_), k_ * 2 * m_ * n_, k_ * (m_ * m_ + n_ * n_)
        if R.random() < .5: x, y = y, x
        a_, b_, c_ = Fr(x), Fr(y), Fr(z)
    else:
        a_, b_ = rnd_val(), rnd_val(); c_ = None
    # build in the unit of each input: legs a,b given in their units; hyp from exact squares
    # entered values are exact fractions in own units; the missing one is blanked
    if find == 'c':
        A, B = a_, b_; cm = None
        inp = {'a': num_text(A), 'b': num_text(B), 'c': '', 'ua': ua, 'ub': ub, 'uc': uc, 'uout': uo, 'places': places}
        sa, sb = (A * UNITS[ua] / UNITS[uo]) ** 2, (B * UNITS[ub] / UNITS[uo]) ** 2; sc = sa + sb
        sq = {'a': sa, 'b': sb, 'c': sc}
    else:
        # choose legs, derive c only when it is exactly representable: use triples or decimal-friendly c
        if c_ is None:
            A, B = a_, b_
            c2 = (A * UNITS[ua]) ** 2 + (B * UNITS[ub]) ** 2   # metres^2
            # a leg-find case needs a typed hypotenuse: use a decimal rational c that is larger than the known leg
            Cm = Fr(sp.floor(sp.sqrt(sp.Rational(c2.numerator, c2.denominator)) * 100 + 1), 100)
            C_in_uc = Cm / UNITS[uc]
            if find == 'a': known_leg = B; ul = ub
            else: known_leg = A; ul = ua
            # known leg: keep as is; hypotenuse is Cm (always > legs since rounded up)
            leg_m = (B if find == 'a' else A) * UNITS[ub if find == 'a' else ua]
            Cval = C_in_uc
        else:
            A, B = a_, b_; Cval = c_
            ul = ub if find == 'a' else ua; known_leg = B if find == 'a' else A
        # normalise so the typed numbers are exact short fractions
        known_t = num_text(known_leg); c_t = num_text(Cval)
        leg_m = known_leg * UNITS[ul]; c_m = Cval * UNITS[uc]
        if c_m <= leg_m: continue
        inp = {'a': '', 'b': '', 'c': c_t, 'ua': ua, 'ub': ub, 'uc': uc, 'uout': uo, 'places': places}
        if find == 'a': inp['b'] = known_t
        else: inp['a'] = known_t
        s_c = (c_m / UNITS[uo]) ** 2; s_l = (leg_m / UNITS[uo]) ** 2
        sq = {'c': s_c}
        if find == 'a': sq['b'] = s_l; sq['a'] = s_c - s_l
        else: sq['a'] = s_l; sq['b'] = s_c - s_l
    sides = {}
    for k in keys:
        e, perf, root = exact_form(sq[k]); sides[k] = [e, perf, dec_text(sq[k], places, perf, root)]
    rows.append({'in': inp, 'sides': sides, 'square': {k: txt(sq[k]) for k in keys}, 'find': find})

# the case list in the CEO decision note: (inputs, find, side exact text, perfect)
fixed = [
    ({'a': '3', 'b': '4'}, 'c', '5'), ({'a': '5', 'b': '12'}, 'c', '13'), ({'a': '1', 'b': '1'}, 'c', '\u221a2'),
    ({'c': '13', 'a': '5'}, 'b', '12'), ({'c': '10', 'a': '6'}, 'b', '8'), ({'a': '3', 'b': '400', 'ub': 'cm', 'uout': 'm'}, 'c', '5'),
]
bad = [
    {'a': '-3', 'b': '4'}, {'a': '0', 'b': '4'}, {'a': '3', 'b': '-4'}, {'a': '3', 'b': '0'}, {'a': 'abc', 'b': '4'}, {'a': '3', 'b': '4x'}, {'a': '3', 'b': '1/0'},
    {'a': '5', 'c': '4'}, {'a': '4', 'c': '4'}, {'b': '6', 'c': '6'}, {'b': '7', 'c': '3'}, {'a': '300', 'c': '2', 'ua': 'cm', 'uc': 'm'}, {'a': '3', 'b': '4', 'c': '5'},
    {'a': '1e16', 'b': '4'}, {'a': '3', 'b': '4', 'places': '51'}, {'a': '3', 'b': '4', 'places': '-1'}, {'a': '3', 'b': '4', 'places': '2.5'}, {'a': '3', 'b': '4', 'uout': 'furlong'},
    {'a': '3', 'b': '4', 'ua': 'parsec'},
]
empty = [{}, {'a': '', 'b': '', 'c': ''}, {'a': '3'}, {'b': '4'}, {'c': '5'}, {'a': '  ', 'b': '\t', 'c': ''}]
json.dump({'solve': rows, 'fixed': fixed, 'bad': bad, 'empty': empty}, open('pyth_vectors.json', 'w'), ensure_ascii=False)
print(len(rows), 'solve vectors')
