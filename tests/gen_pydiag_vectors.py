"""Independent vectors for the Right Triangle & Engineering Geometry Calculator, Mode 04 (tools/pydiag_engine.js), the 2D Diagonal Calculator.
Written without the engine. L and W are Python Fractions in the output unit (typed in their own units by exact factors); D^2 = L^2 + W^2 or W^2 = D^2 - L^2 exactly; the
one possibly irrational dimension is split with sympy.factorint into q*sqrt(m). Area LW, perimeter 2(L+W) and D/2 are computed in Q(sqrt m) with Fractions and
formatted by the documented rules; every decimal, the angle between the diagonal and each side, and the acute and obtuse angles between the two diagonals
(acute = min(2A, 180 - 2A), A = atan(W/L)) come from mpmath at 220 digits, rounded half up; DMS seconds to min(places, 4) decimals. The diagonal in mm, cm, m, in and ft
is built from the exact square scaled by the exact unit factors, with the Mode 01 decimal rule (a rational root that terminates is shown exactly).
Run: python3 tests/gen_pydiag_vectors.py -> tests/pydiag_vectors.json"""
import json, random
from fractions import Fraction as Fr
import sympy as sp
import mpmath as mp
mp.mp.dps = 220
R = random.Random(20261130)
UNITS = {'m': Fr(1), 'cm': Fr(1, 100), 'mm': Fr(1, 1000), 'km': Fr(1000), 'in': Fr(254, 10000), 'ft': Fr(3048, 10000), 'yd': Fr(9144, 10000), 'mi': Fr(1609344, 1000)}
SYM = {'m': 'm', 'cm': 'cm', 'mm': 'mm', 'in': 'in', 'ft': 'ft'}
def txt(q): return str(q.numerator) if q.denominator == 1 else '%d/%d' % (q.numerator, q.denominator)
def sq_form(q):
    n, d = q.numerator, q.denominator; fi = sp.factorint(n * d); s = 1; r = 1
    for p_, e in fi.items(): s *= p_ ** (e // 2); r *= p_ ** (e % 2)
    g = sp.igcd(s, d); return Fr(int(s) // int(g), d // int(g)), int(r)
class F:
    m = 1
    def __init__(s, r, sv=Fr(0)): s.r = Fr(r); s.s = Fr(sv)
    def __add__(a, b): return F(a.r + b.r, a.s + b.s)
    def scale(a, q): return F(a.r * q, a.s * q)
    def mul(a, b): return F(a.r * b.r + a.s * b.s * F.m, a.r * b.s + a.s * b.r)
    def val(a): return mp.mpf(a.r.numerator) / a.r.denominator + ((mp.mpf(a.s.numerator) / a.s.denominator) * mp.sqrt(F.m) if a.s != 0 else 0)
def piece(q, m):
    n, d = abs(q.numerator), q.denominator
    return ('' if n == 1 else str(n)) + '\u221a' + str(m) + ('' if d == 1 else '/' + str(d))
def fmt(x, m):
    if x.s == 0: return txt(x.r)
    neg = x.s < 0; pc = piece(x.s, m)
    if x.r == 0: return ('-' if neg else '') + pc
    if x.r < 0 and not neg: return pc + ' \u2212 ' + txt(-x.r)
    return txt(x.r) + (' \u2212 ' if neg else ' + ') + pc
def rnd(v, p):
    sc = int(mp.floor(v * mp.mpf(10) ** p + mp.mpf('0.5'))); s = str(sc).rjust(p + 1, '0'); return s[:-p] + '.' + s[-p:] if p else s
def terminating(q):
    d = q.denominator
    while d % 2 == 0: d //= 2
    while d % 5 == 0: d //= 5
    return d == 1
def dec30(x, places):      # Mode 03 rule: a terminating rational shows exactly (30 places), otherwise rounded
    if x.s == 0:
        q = x.r
        if terminating(q):
            t = rnd(mp.mpf(q.numerator) / q.denominator, 30)
            if '.' in t: t = t.rstrip('0').rstrip('.')
            return t
        return rnd(mp.mpf(q.numerator) / q.denominator, places)
    return rnd(x.val(), places)
def dec100(q_sq, places):  # Mode 01 rule for a side given by its square (exact decimal up to 100 places when it terminates)
    coef, m = sq_form(q_sq)
    if m == 1 and terminating(coef):
        t = rnd(mp.mpf(coef.numerator) / coef.denominator, 100)
        if '.' in t: t = t.rstrip('0').rstrip('.')
        return t
    return rnd(mp.sqrt(mp.mpf(q_sq.numerator) / q_sq.denominator), places)
def dms(deg, sdp):
    D = 10 ** sdp; tot = int(mp.floor(deg * 3600 * D + mp.mpf('0.5'))); whole = tot // (3600 * D); rem = tot % (3600 * D); mi = rem // (60 * D); se = rem % (60 * D)
    sf = str(se % D).rjust(sdp, '0') if sdp else ''
    return '%d\u00b0 %d\u2032 %d%s\u2033' % (whole, mi, se // D, ('.' + sf) if sdp else '')
def ang(rad, places, exact_deg=None, exact_rad=None):
    sdp = min(places, 4)
    if exact_deg is not None: return {'exact': True, 'deg': str(exact_deg), 'rad': exact_rad + ' \u2248 ' + rnd(mp.pi * exact_deg / 180, places), 'dms': '%d\u00b0 0\u2032 0%s\u2033' % (exact_deg, ('.' + '0' * sdp) if sdp else '')}
    deg = rad * 180 / mp.pi; return {'exact': False, 'deg': rnd(deg, places), 'rad': rnd(rad, places), 'dms': dms(deg, sdp)}
SP_RAD = {30: '\u03c0/6', 45: '\u03c0/4', 60: '\u03c0/3'}

rows = []
for i in range(400):
    uo = R.choice(list(UNITS)); us = {k: (R.choice(list(UNITS)) if R.random() < .3 else uo) for k in 'LWD'}
    places = R.choice([0, 1, 2, 3, 4, 6, 8, 10, 15, 20]); kind = R.choice(['legs', 'legs', 'sidediag', 'triple', 'special'])
    L_ = W_ = D_ = None
    if kind == 'legs': L_, W_ = Fr(R.randint(1, 9999), R.choice([1, 10, 100])), Fr(R.randint(1, 9999), R.choice([1, 10, 100])); given = ('L', 'W')
    elif kind == 'sidediag':
        side = Fr(R.randint(1, 9999), R.choice([1, 10, 100])); D_ = side + Fr(R.randint(1, 500), R.choice([1, 10, 100]))
        if R.random() < .5: L_ = side; given = ('L', 'D')
        else: W_ = side; given = ('W', 'D')
    elif kind == 'triple':
        m_, n_ = R.randint(2, 12), R.randint(1, 11)
        if n_ >= m_: n_ = m_ - 1
        k_ = R.randint(1, 6); x, y, z = k_ * (m_ * m_ - n_ * n_), k_ * 2 * m_ * n_, k_ * (m_ * m_ + n_ * n_)
        if R.random() < .5: x, y = y, x
        L_, W_, D_ = Fr(x), Fr(y), Fr(z); given = R.choice([('L', 'W'), ('L', 'D'), ('W', 'D')])
    else:
        t = R.choice(['sq', 'w30', 'l30']); u = Fr(R.randint(1, 40), R.choice([1, 2, 4]))
        if t == 'sq': L_, W_ = u, u; given = ('L', 'W')
        elif t == 'w30': W_, D_ = u, 2 * u; given = ('W', 'D')
        else: L_, D_ = u, 2 * u; given = ('L', 'D')
    vals = {'L': L_, 'W': W_, 'D': D_}
    have = {k: vals[k] for k in given if vals[k] is not None}
    miss = [k for k in 'LWD' if k not in have][0]
    if miss == 'D': sq = have['L'] ** 2 + have['W'] ** 2
    elif miss == 'L': sq = have['D'] ** 2 - have['W'] ** 2
    else: sq = have['D'] ** 2 - have['L'] ** 2
    if sq <= 0: continue
    coef, mm = sq_form(sq); F.m = mm
    el = {k: F(have[k]) for k in have}; el[miss] = F(coef) if mm == 1 else F(0, coef)
    if mm == 1: F.m = 1
    Lf, Wf, Df = el['L'], el['W'], el['D']
    inp = {'uL': us['L'], 'uW': us['W'], 'uD': us['D'], 'uout': uo, 'places': places}
    for k in 'LWD': inp[k] = txt(have[k] * UNITS[uo] / UNITS[us[k]]) if k in have else ''
    area = Lf.mul(Wf); per = (Lf + Wf).scale(Fr(2)); circ = Df.scale(Fr(1, 2))
    dims = {'L': [fmt(Lf, mm), dec30(Lf, places)], 'W': [fmt(Wf, mm), dec30(Wf, places)], 'D': [fmt(Df, mm), dec30(Df, places)]}
    props = {'area': [fmt(area, mm), dec30(area, places)], 'perimeter': [fmt(per, mm), dec30(per, places)], 'circ': [fmt(circ, mm), dec30(circ, places)]}
    Av = mp.atan2(Wf.val(), Lf.val()); Bv = mp.atan2(Lf.val(), Wf.val()); phi = 2 * Av; theta = phi if phi <= mp.pi / 2 else mp.pi - phi; obt = mp.pi - theta
    specA = None
    for dg in (30, 45, 60):
        if abs(Av * 180 / mp.pi - dg) < mp.mpf(10) ** -150: specA = dg
    angs = {}
    for nm, rad in (('withLength', Av), ('withWidth', Bv)):
        dg_ = rad * 180 / mp.pi; sp_ = next((d for d in (30, 45, 60) if abs(dg_ - d) < mp.mpf(10) ** -150), None)
        angs[nm] = ang(rad, places, sp_, SP_RAD.get(sp_) if sp_ else None)
    if specA is not None:
        te = 90 if specA == 45 else 60
        angs['acute'] = ang(theta, places, te, '\u03c0/2' if te == 90 else '\u03c0/3'); angs['obtuse'] = ang(obt, places, 180 - te, '\u03c0/2' if te == 90 else '2\u03c0/3')
    else: angs['acute'] = ang(theta, places); angs['obtuse'] = ang(obt, places)
    others = {}
    for u in ('mm', 'cm', 'm', 'in', 'ft'):
        sq_u = sq_D = None
        D2 = (have['D'] ** 2 if 'D' in have else (have['L'] ** 2 + have['W'] ** 2)) if miss != 'D' else have['L'] ** 2 + have['W'] ** 2
        D2u = D2 * (UNITS[uo] / UNITS[u]) ** 2
        c_, m_ = sq_form(D2u); ex = txt(c_) if m_ == 1 else piece(c_, m_)
        others[u] = [ex, dec100(D2u, places), float(mp.sqrt(mp.mpf(D2u.numerator) / D2u.denominator))]
    rows.append({'in': inp, 'found': miss, 'm': mm, 'dims': dims, 'props': props, 'ang': angs, 'others': others})
fixed = [({'L': '800', 'W': '600', 'uL': 'mm', 'uW': 'mm', 'uout': 'mm'}, 'D', '1000'), ({'L': '4.8', 'W': '3.6'}, 'D', '6'), ({'L': '1', 'W': '1'}, 'D', '\u221a2'), ({'L': '12', 'D': '13'}, 'W', '5'), ({'L': '400', 'W': '3', 'uL': 'cm'}, 'D', '5')]
bad = [{'L': '-3', 'W': '4'}, {'L': '0', 'W': '4'}, {'L': 'x', 'W': '4'}, {'L': '5', 'D': '4'}, {'W': '4', 'D': '4'}, {'L': '3', 'W': '4', 'D': '5'}, {'L': '3', 'W': '4', 'places': '51'}, {'L': '3', 'W': '4', 'uout': 'furlong'}, {'L': '1e16', 'W': '4'}, {'L': '3', 'W': '4', 'uL': 'parsec'}]
empty = [{}, {'L': '3'}, {'D': '5'}, {'L': ' ', 'W': '\t', 'D': ''}]
json.dump({'solve': rows, 'fixed': fixed, 'bad': bad, 'empty': empty}, open('pydiag_vectors.json', 'w'), ensure_ascii=False)
print(len(rows), 'vectors; irrational:', sum(1 for r in rows if r['m'] != 1))
