"""Independent vectors for the Right Triangle & Engineering Geometry Calculator, Mode 03 (tools/pytri_engine.js), Right Triangle Analysis.
Written without the engine. Sides are Python Fractions converted to the output unit with exact unit factors. The one possibly irrational side is split with
sympy.factorint into q*sqrt(m). Every property (area, perimeter, semi-perimeter, altitude, hypotenuse segments, inradius, circumradius) is computed in Q(sqrt m) with Fractions
(r + s*sqrt m) by separate code and formatted by the documented rules; the decimal of every value, the angles A and B in degrees and radians, and the
degrees-minutes-seconds text come from mpmath at 220 digits (mp.atan2, mp.pi), rounded half up.
Run: python3 tests/gen_pytri_vectors.py -> tests/pytri_vectors.json"""
import json, random
from fractions import Fraction as Fr
import sympy as sp
import mpmath as mp
mp.mp.dps = 220
R = random.Random(20261129)
UNITS = {'m': Fr(1), 'cm': Fr(1, 100), 'mm': Fr(1, 1000), 'km': Fr(1000), 'in': Fr(254, 10000), 'ft': Fr(3048, 10000), 'yd': Fr(9144, 10000), 'mi': Fr(1609344, 1000)}
def txt(q): return str(q.numerator) if q.denominator == 1 else '%d/%d' % (q.numerator, q.denominator)
def sq_form(q):
    n, d = q.numerator, q.denominator; fi = sp.factorint(n * d); s = 1; r = 1
    for p_, e in fi.items(): s *= p_ ** (e // 2); r *= p_ ** (e % 2)
    g = sp.igcd(s, d); return Fr(int(s) // int(g), d // int(g)), int(r)       # sqrt(q) = coef * sqrt(r)

class F:  # r + s*sqrt(m)
    m = 1
    def __init__(s, r, sv=Fr(0)): s.r = Fr(r); s.s = Fr(sv)
    def __add__(a, b): return F(a.r + b.r, a.s + b.s)
    def __sub__(a, b): return F(a.r - b.r, a.s - b.s)
    def __mul__(a, b):
        if isinstance(b, Fr): return F(a.r * b, a.s * b)
        return F(a.r * b.r + a.s * b.s * F.m, a.r * b.s + a.s * b.r)
    def inv(a): d = a.r * a.r - a.s * a.s * F.m; return F(a.r / d, -a.s / d)
    def __truediv__(a, b): return a * b.inv()
    def val(a): return mp.mpf(a.r.numerator) / a.r.denominator + (mp.mpf(a.s.numerator) / a.s.denominator) * mp.sqrt(F.m) if a.s != 0 else mp.mpf(a.r.numerator) / a.r.denominator

def piece(q, m):
    n, d = abs(q.numerator), q.denominator
    return ('' if n == 1 else str(n)) + '\u221a' + str(m) + ('' if d == 1 else '/' + str(d))
def fmt(x, m):
    if x.s == 0: return txt(x.r)
    neg = x.s < 0; pc = piece(x.s, m)
    if x.r == 0: return ('-' if neg else '') + pc
    if x.r < 0 and not neg: return pc + ' \u2212 ' + txt(-x.r)
    return txt(x.r) + (' \u2212 ' if neg else ' + ') + pc
def rnd(v, p):  # half up, v >= 0 as mpf -> text with p places
    sc = int(mp.floor(v * mp.mpf(10) ** p + mp.mpf('0.5')))
    s = str(sc).rjust(p + 1, '0')
    return s[:-p] + '.' + s[-p:] if p else s
def terminating(q):
    d = q.denominator
    while d % 2 == 0: d //= 2
    while d % 5 == 0: d //= 5
    return d == 1
def dec(x, places):
    if x.s == 0:
        q = x.r
        if terminating(q):
            t = rnd(mp.mpf(q.numerator) / q.denominator, 30)
            if '.' in t: t = t.rstrip('0').rstrip('.')
            return t
        return rnd(mp.mpf(q.numerator) / q.denominator, places)
    return rnd(x.val(), places)
def dms(deg, sdp):
    D = 10 ** sdp; tot = int(mp.floor(deg * 3600 * D + mp.mpf('0.5'))); whole = tot // (3600 * D); rem = tot % (3600 * D); mi = rem // (60 * D); se = rem % (60 * D)
    sf = str(se % D).rjust(sdp, '0') if sdp else ''
    return '%d\u00b0 %d\u2032 %d%s\u2033' % (whole, mi, se // D, ('.' + sf) if sdp else '')

SPECIAL = {45: '\u03c0/4', 30: '\u03c0/6', 60: '\u03c0/3'}
def analyse(a, b, c, m, places):
    F.m = m
    area = (a * b) * Fr(1, 2); perim = a + b + c; semi = perim * Fr(1, 2); alt = (a * b) / c; ps = (a * a) / c; qs = (b * b) / c; inr = (a + b - c) * Fr(1, 2); circ = c * Fr(1, 2)
    out = {k: [fmt(v, m), dec(v, places)] for k, v in dict(a=a, b=b, c=c, area=area, perimeter=perim, semi=semi, altitude=alt, segP=ps, segQ=qs, inradius=inr, circumradius=circ).items()}
    av, bv = a.val(), b.val(); A = mp.atan2(av, bv); B = mp.atan2(bv, av); sdp = min(places, 4); ang = {}
    for name, rad, other in (('A', A, a), ('B', B, b)):
        deg = rad * 180 / mp.pi; sp_ = None
        for dg in (30, 45, 60):
            if abs(deg - dg) < mp.mpf(10) ** -150: sp_ = dg
        if sp_: ang[name] = {'exact': True, 'deg': str(sp_), 'rad': SPECIAL[sp_] + ' \u2248 ' + rnd(rad, places), 'dms': '%d\u00b0 0\u2032 0%s\u2033' % (sp_, ('.' + '0' * sdp) if sdp else '')}
        else: ang[name] = {'exact': False, 'deg': rnd(deg, places), 'rad': rnd(rad, places), 'dms': dms(deg, sdp)}
    return out, ang

rows = []
for i in range(420):
    uo = R.choice(list(UNITS)); us = {k: (R.choice(list(UNITS)) if R.random() < .35 else uo) for k in 'abc'}
    places = R.choice([0, 1, 2, 3, 4, 6, 8, 10, 15, 20]); kind = R.choice(['legs', 'legs', 'leghyp', 'triple3', 'triple2', 'special'])
    if kind in ('triple3', 'triple2'):
        m_, n_ = R.randint(2, 12), R.randint(1, 11)
        if n_ >= m_: n_ = m_ - 1
        k_ = R.randint(1, 6); x, y, z = k_ * (m_ * m_ - n_ * n_), k_ * 2 * m_ * n_, k_ * (m_ * m_ + n_ * n_)
        if R.random() < .5: x, y = y, x
        A_, B_, C_ = Fr(x), Fr(y), Fr(z)
    elif kind == 'special':
        t = R.choice(['45', '30', '60']); L = Fr(R.randint(1, 40), R.choice([1, 2, 4]))
        if t == '45': A_, B_, C_ = L, L, None
        elif t == '30': A_, B_, C_ = L, None, 2 * L
        else: A_, B_, C_ = None, L, 2 * L
    else:
        A_, B_ = Fr(R.randint(1, 9999), R.choice([1, 10, 100])), Fr(R.randint(1, 9999), R.choice([1, 10, 100])); C_ = None
    # decide which are typed
    inp = {'ua': us['a'], 'ub': us['b'], 'uc': us['c'], 'uout': uo, 'places': places}
    if kind == 'legs': need = ('a', 'b'); vals = {'a': A_, 'b': B_}
    elif kind == 'leghyp':
        # hypotenuse typed as a rational above the leg; the other leg is then sqrt(c^2 - leg^2)
        leg = A_; cc = leg + Fr(R.randint(1, 500), R.choice([1, 10, 100])); vals = {'a': leg, 'c': cc}; need = ('a', 'c')
        if R.random() < .5: vals = {'b': leg, 'c': cc}; need = ('b', 'c')
    elif kind == 'triple3': need = ('a', 'b', 'c'); vals = {'a': A_, 'b': B_, 'c': C_}
    elif kind == 'triple2':
        need = R.choice([('a', 'b'), ('a', 'c'), ('b', 'c')]); vals = {k: {'a': A_, 'b': B_, 'c': C_}[k] for k in need}
    else:
        vals = {k: v for k, v in {'a': A_, 'b': B_, 'c': C_}.items() if v is not None}; need = tuple(vals)
        if len(vals) == 3: pass
    # exact output-unit values of the typed sides and the third side
    outv = dict(vals)
    keys = ['a', 'b', 'c']; miss = [k for k in keys if k not in outv]
    if miss:
        k = miss[0]
        if k == 'c': sq = outv['a'] ** 2 + outv['b'] ** 2
        elif k == 'a': sq = outv['c'] ** 2 - outv['b'] ** 2
        else: sq = outv['c'] ** 2 - outv['a'] ** 2
        if sq <= 0: continue
        coef, mm = sq_form(sq); thirdFr = None
        if mm == 1: third = F(coef) if False else None
    typed = {k: txt(outv[k] * UNITS[uo] / UNITS[us[k]]) for k in outv}
    for k in typed: inp[k] = typed[k]
    for k in keys:
        if k not in typed: inp[k] = ''
    # build field elements
    m = 1; elems = {}
    for k in outv: elems[k] = (outv[k], Fr(0))
    if miss:
        coef, mm = sq_form(sq)
        if mm == 1: elems[miss[0]] = (coef, Fr(0))
        else: m = mm; elems[miss[0]] = (Fr(0), coef)
    if len(outv) == 3 and outv['a'] ** 2 + outv['b'] ** 2 != outv['c'] ** 2: continue
    F.m = m
    ea, eb, ec = [F(*elems[k]) for k in keys]
    out, ang = analyse(ea, eb, ec, m, places)
    rows.append({'in': inp, 'out': out, 'ang': ang, 'm': m, 'given': list(outv.keys())})
fixed = [({'a': '3', 'b': '4'}, 'A', '36.8699', 'B', '53.1301'), ({'a': '5', 'b': '12', 'c': '13'}, 'A', '22.6199', 'B', '67.3801'), ({'a': '1', 'b': '1'}, 'A', '45', 'B', '45'), ({'a': '1', 'c': '2'}, 'A', '30', 'B', '60')]
bad = [{'a': '-3', 'b': '4'}, {'a': '0', 'b': '4'}, {'a': 'x', 'b': '4'}, {'a': '5', 'c': '4'}, {'a': '4', 'c': '4'}, {'a': '3', 'b': '4', 'c': '6'}, {'a': '3', 'b': '5', 'c': '4'}, {'a': '3', 'b': '4', 'c': '-5'},
       {'a': '3', 'b': '4', 'places': '51'}, {'a': '3', 'b': '4', 'uout': 'furlong'}, {'a': '1e16', 'b': '4'}, {'a': '3', 'b': '4', 'c': '5.0001'}]
empty = [{}, {'a': '3'}, {'c': '5'}, {'a': ' ', 'b': '\t', 'c': ''}]
json.dump({'solve': rows, 'fixed': fixed, 'bad': bad, 'empty': empty}, open('pytri_vectors.json', 'w'), ensure_ascii=False)
print(len(rows), 'vectors; irrational:', sum(1 for r in rows if r['m'] != 1))
