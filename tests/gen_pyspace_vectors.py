"""Independent vectors for the Right Triangle & Engineering Geometry Calculator, Mode 05 (tools/pyspace_engine.js), the 3D Space Diagonal Calculator.
Written without the engine. L, W, H (and D) are Python Fractions in the output unit, typed in their own units by exact factors; D^2 = L^2 + W^2 + H^2 or the missing edge from D^2 minus
the other two squares, exactly. Each length is split with sympy.factorint into q*sqrt(m). Volume, surface area 2(LW + LH + WH) and the sphere radius D/2 are computed in Q(sqrt m) with
Fractions (at most one of L, W, H, D is irrational) and formatted by the documented rules. Decimals, the angles arccos(edge/D) with each edge and 90 degrees minus them with each face,
and the degrees-minutes-seconds text come from mpmath at 220 digits, rounded half up (seconds to min(places, 4) decimals); an angle is exact when cos^2 is 1/4, 1/2 or 3/4.
The diagonal in mm, cm, m, in and ft is the exact square scaled by exact unit factors. Run: python3 tests/gen_pyspace_vectors.py -> tests/pyspace_vectors.json"""
import json, random, itertools
from fractions import Fraction as Fr
import sympy as sp
import mpmath as mp
mp.mp.dps = 220
R = random.Random(20261201)
UNITS = {'m': Fr(1), 'cm': Fr(1, 100), 'mm': Fr(1, 1000), 'km': Fr(1000), 'in': Fr(254, 10000), 'ft': Fr(3048, 10000), 'yd': Fr(9144, 10000), 'mi': Fr(1609344, 1000)}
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
def dec30(x, places):
    if x.s == 0:
        q = x.r
        if terminating(q):
            t = rnd(mp.mpf(q.numerator) / q.denominator, 30)
            if '.' in t: t = t.rstrip('0').rstrip('.')
            return t
        return rnd(mp.mpf(q.numerator) / q.denominator, places)
    return rnd(x.val(), places)
def side_text(q_sq, places):   # exact text, decimal (Mode 01 rule), true value
    coef, m = sq_form(q_sq)
    ex = txt(coef) if m == 1 else piece(coef, m)
    if m == 1 and terminating(coef):
        t = rnd(mp.mpf(coef.numerator) / coef.denominator, 100)
        if '.' in t: t = t.rstrip('0').rstrip('.')
    else: t = rnd(mp.sqrt(mp.mpf(q_sq.numerator) / q_sq.denominator), places)
    return [ex, t, float(mp.sqrt(mp.mpf(q_sq.numerator) / q_sq.denominator)), m == 1]
def dms(deg, sdp):
    D = 10 ** sdp; tot = int(mp.floor(deg * 3600 * D + mp.mpf('0.5'))); whole = tot // (3600 * D); rem = tot % (3600 * D); mi = rem // (60 * D); se = rem % (60 * D)
    sf = str(se % D).rjust(sdp, '0') if sdp else ''
    return '%d\u00b0 %d\u2032 %d%s\u2033' % (whole, mi, se // D, ('.' + sf) if sdp else '')
RAD = {30: '\u03c0/6', 45: '\u03c0/4', 60: '\u03c0/3'}
def ang(rad, places, exact_deg=None):
    sdp = min(places, 4)
    if exact_deg: return {'exact': True, 'deg': str(exact_deg), 'rad': RAD[exact_deg] + ' \u2248 ' + rnd(mp.pi * exact_deg / 180, places), 'dms': '%d\u00b0 0\u2032 0%s\u2033' % (exact_deg, ('.' + '0' * sdp) if sdp else '')}
    deg = rad * 180 / mp.pi; return {'exact': False, 'deg': rnd(deg, places), 'rad': rnd(rad, places), 'dms': dms(deg, sdp)}

quads = [(a, b, c, int(sp.sqrt(a * a + b * b + c * c))) for a in range(1, 13) for b in range(a, 13) for c in range(b, 13) if sp.sqrt(a * a + b * b + c * c).is_integer]
rows = []
for i in range(360):
    uo = R.choice(list(UNITS)); us = {k: (R.choice(list(UNITS)) if R.random() < .3 else uo) for k in 'LWHD'}; places = R.choice([0, 1, 2, 3, 4, 6, 8, 10, 15, 20])
    kind = R.choice(['dims', 'dims', 'diag', 'quad', 'special']); vals = {}
    if kind == 'dims': vals = {'L': Fr(R.randint(1, 999), R.choice([1, 10, 100])), 'W': Fr(R.randint(1, 999), R.choice([1, 10, 100])), 'H': Fr(R.randint(1, 999), R.choice([1, 10, 100]))}; given = ['L', 'W', 'H']
    elif kind == 'diag':
        a, b = Fr(R.randint(1, 999), R.choice([1, 10, 100])), Fr(R.randint(1, 999), R.choice([1, 10, 100])); dd = Fr(sp.sqrt(sp.Rational((a * a + b * b).numerator, (a * a + b * b).denominator)).evalf(30)).limit_denominator(100) if False else None
        face = a * a + b * b; D_ = Fr(int(mp.floor(mp.sqrt(mp.mpf(face.numerator) / face.denominator))) + R.randint(1, 30)); vals = {'D': D_}
        two = R.sample(['L', 'W', 'H'], 2); vals[two[0]] = a; vals[two[1]] = b; given = ['D'] + two
    elif kind == 'quad':
        a, b, c, d = R.choice(quads); k_ = R.randint(1, 5); t = [Fr(a * k_), Fr(b * k_), Fr(c * k_)]; R.shuffle(t); allv = {'L': t[0], 'W': t[1], 'H': t[2], 'D': Fr(d * k_)}
        drop = R.choice(['L', 'W', 'H', 'D']); vals = {k: v for k, v in allv.items() if k != drop}; given = list(vals)
    else:
        t = R.choice(['cube', 'half', 'sqrt']); u = Fr(R.randint(1, 30), R.choice([1, 2, 4]))
        if t == 'cube': vals = {'L': u, 'W': u, 'H': u}
        elif t == 'half': vals = {'L': u, 'W': u, 'D': 2 * u}       # H = u sqrt2 : cos^2 = 1/4, 1/4, 1/2
        else: vals = {'L': u, 'H': u, 'D': 2 * u}
        given = list(vals)
    miss = [k for k in 'LWHD' if k not in vals][0]; have = dict(vals)
    if miss == 'D': sqs = {k: have[k] ** 2 for k in 'LWH'}; sqs['D'] = sum(sqs.values())
    else:
        sqs = {k: have[k] ** 2 for k in have}; oth = [k for k in 'LWH' if k != miss]; sqs[miss] = sqs['D'] - sqs[oth[0]] - sqs[oth[1]]
        if sqs[miss] <= 0: continue
    inp = {'uL': us['L'], 'uW': us['W'], 'uH': us['H'], 'uD': us['D'], 'uout': uo, 'places': places}
    for k in 'LWHD': inp[k] = txt(have[k] * UNITS[uo] / UNITS[us[k]]) if k in have else ''
    sides = {k: side_text(sqs[k], places) for k in 'LWHD'}
    face = {'LW': sqs['L'] + sqs['W'], 'LH': sqs['L'] + sqs['H'], 'WH': sqs['W'] + sqs['H']}; fd = {k: side_text(face[k], places) for k in face}
    irr = [k for k in 'LWHD' if sq_form(sqs[k])[1] != 1]; mm = sq_form(sqs[irr[0]])[1] if irr else 1; F.m = mm
    def el(k): c, m_ = sq_form(sqs[k]); return F(c) if m_ == 1 else F(0, c)
    eL, eW, eH, eD = [el(k) for k in 'LWHD']
    vol = eL.mul(eW).mul(eH); sur = (eL.mul(eW) + eL.mul(eH) + eW.mul(eH)).scale(Fr(2)); sph = eD.scale(Fr(1, 2))
    props = {'volume': [fmt(vol, mm), dec30(vol, places)], 'surface': [fmt(sur, mm), dec30(sur, places)], 'sphere': [fmt(sph, mm), dec30(sph, places)]}
    edge = {}; facea = {}
    for k in 'LWH':
        cs2 = sqs[k] / sqs['D']; sp_ = {Fr(1, 4): 60, Fr(1, 2): 45, Fr(3, 4): 30}.get(cs2)
        c = mp.sqrt(mp.mpf(sqs[k].numerator) / sqs[k].denominator) / mp.sqrt(mp.mpf(sqs['D'].numerator) / sqs['D'].denominator); a_ = mp.acos(c)
        edge[k] = ang(a_, places, sp_); facea[k] = ang(mp.pi / 2 - a_, places, (90 - sp_) if sp_ else None)
    others = {}
    for u in ('mm', 'cm', 'm', 'in', 'ft'):
        D2u = sqs['D'] * (UNITS[uo] / UNITS[u]) ** 2; others[u] = side_text(D2u, places)[:3]
    rows.append({'in': inp, 'found': miss, 'm': mm, 'dims': sides, 'faces': fd, 'props': props, 'edge': edge, 'face': facea, 'others': others, 'given': given})
fixed = [({'L': '3', 'W': '4', 'H': '12'}, 'D', '13'), ({'L': '1', 'W': '1', 'H': '1'}, 'D', '\u221a3'), ({'L': '6', 'W': '4', 'H': '3'}, 'D', '\u221a61'), ({'L': '2', 'W': '3', 'D': '7'}, 'H', '6'), ({'L': '3', 'W': '400', 'H': '1200', 'uW': 'cm', 'uH': 'cm'}, 'D', '13')]
bad = [{'L': '-3', 'W': '4', 'H': '5'}, {'L': '0', 'W': '4', 'H': '5'}, {'L': 'x', 'W': '4', 'H': '5'}, {'L': '2', 'W': '3', 'D': '3'}, {'L': '2', 'W': '3', 'D': '3.6055'}, {'L': '2', 'H': '2', 'D': '2'}, {'L': '3', 'W': '4', 'H': '12', 'D': '13'},
       {'L': '3', 'W': '4', 'H': '5', 'places': '51'}, {'L': '3', 'W': '4', 'H': '5', 'uout': 'furlong'}, {'L': '1e16', 'W': '4', 'H': '5'}, {'L': '3', 'W': '4', 'H': '5', 'uH': 'parsec'}]
empty = [{}, {'L': '3'}, {'L': '3', 'W': '4'}, {'D': '5', 'H': '2'}, {'L': ' ', 'W': '\t', 'H': '', 'D': ''}]
json.dump({'solve': rows, 'fixed': fixed, 'bad': bad, 'empty': empty}, open('pyspace_vectors.json', 'w'), ensure_ascii=False)
print(len(rows), 'vectors; irrational:', sum(1 for r in rows if r['m'] != 1))
