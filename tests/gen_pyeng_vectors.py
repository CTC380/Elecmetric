"""Independent vectors for the Right Triangle & Engineering Geometry Calculator, Mode 08 (tools/pyeng_engine.js), Engineering Applications.
Written without the engine. The parts of Mode 08 that are new logic are checked against separate code: the straight-line displacement of a cable tray and of cable routing between two points
(exact distance in Q(sqrt m) with sympy.factorint, horizontal distance, elevation angle by mpmath atan2 at 220 digits, the route along the axes and its ratio to the straight line), the frame-squareness
verdict with two measured diagonals (exact tolerance decisions with the decimal module), the 3D clearance fit test and its margin, and the bracket mapping of two known sides to the third and the brace angle.
The wrappers of Modes 04, 05 and 06 (panel, transformer, foundation) are verified by the test script against those modes, which have their own independent vectors.
Run: python3 tests/gen_pyeng_vectors.py -> tests/pyeng_vectors.json"""
import json, random
from fractions import Fraction as Fr
from decimal import Decimal, getcontext
import sympy as sp
import mpmath as mp
getcontext().prec = 200; mp.mp.dps = 220
R = random.Random(20261204)
UNITS = {'m': Fr(1), 'cm': Fr(1, 100), 'mm': Fr(1, 1000), 'km': Fr(1000), 'in': Fr(254, 10000), 'ft': Fr(3048, 10000), 'yd': Fr(9144, 10000), 'mi': Fr(1609344, 1000)}
def txt(q): return str(q.numerator) if q.denominator == 1 else '%d/%d' % (q.numerator, q.denominator)
def mpq(q): return mp.mpf(q.numerator) / q.denominator
def terminating(q):
    d = q.denominator
    while d % 2 == 0: d //= 2
    while d % 5 == 0: d //= 5
    return d == 1
def rnd(v, p):
    neg = v < 0; a = -v if neg else v; sc = int(mp.floor(a * mp.mpf(10) ** p + mp.mpf('0.5'))); s = str(sc).rjust(p + 1, '0'); t = s[:-p] + '.' + s[-p:] if p else s
    return ('-' if neg and sc != 0 else '') + t
def nice(q):
    if q.denominator != 1 and terminating(q):
        t = rnd(mpq(q), 30); return t.rstrip('0').rstrip('.') if '.' in t else t
    return txt(q)
def sq_form(q):
    n, d = q.numerator, q.denominator; fi = sp.factorint(n * d); s = 1; r = 1
    for p_, e in fi.items(): s *= p_ ** (e // 2); r *= p_ ** (e % 2)
    g = sp.igcd(s, d); return Fr(int(s) // int(g), d // int(g)), int(r)
def piece(q, m):
    n, d = abs(q.numerator), q.denominator
    return ('' if n == 1 else str(n)) + '\u221a' + str(m) + ('' if d == 1 else '/' + str(d))
def sqshow(q_sq, places):      # Mode 01 square-root display: exact, decimal (exact decimal up to 100 places when it terminates), exact flag
    c, m = sq_form(q_sq); ex = txt(c) if m == 1 else piece(c, m)
    if m == 1 and terminating(c): t = rnd(mpq(c), 100); t = t.rstrip('0').rstrip('.') if '.' in t else t; return {'exact': ex, 'decimal': t, 'decimalExact': True}
    return {'exact': ex, 'decimal': rnd(mp.sqrt(mpq(q_sq)), places), 'decimalExact': False}
def fieldshow(r, s, m, places):  # Mode 03 number display of r + s sqrt(m)
    if s == 0:
        ex = txt(r)
        if terminating(r) or r.denominator == 1: t = rnd(mpq(r), 30); t = t.rstrip('0').rstrip('.') if '.' in t else t; return {'exact': ex, 'decimal': t, 'decimalExact': True}
        return {'exact': ex, 'decimal': rnd(mpq(r), places), 'decimalExact': False}
    neg = s < 0; pc = piece(s, m)
    if r == 0: ex = ('-' if neg else '') + pc
    elif r < 0 and not neg: ex = pc + ' \u2212 ' + txt(-r)
    else: ex = txt(r) + (' \u2212 ' if neg else ' + ') + pc
    return {'exact': ex, 'decimal': rnd(mpq(r) + mpq(s) * mp.sqrt(m), places), 'decimalExact': False}
def dms(deg, sdp):
    D = 10 ** sdp; tot = int(mp.floor(deg * 3600 * D + mp.mpf('0.5'))); whole = tot // (3600 * D); rem = tot % (3600 * D); mi = rem // (60 * D); se = rem % (60 * D); sf = str(se % D).rjust(sdp, '0') if sdp else ''
    return '%d\u00b0 %d\u2032 %d%s\u2033' % (whole, mi, se // D, ('.' + sf) if sdp else '')
RADT = {0: '0', 30: '\u03c0/6', 45: '\u03c0/4', 60: '\u03c0/3', 90: '\u03c0/2'}
def elev(dz2, h2, d2, places):
    sdp = min(places, 4); ex = None
    if dz2 == 0: ex = 0
    elif h2 == 0: ex = 90
    else: ex = {Fr(1, 4): 30, Fr(1, 2): 45, Fr(3, 4): 60}.get(dz2 / d2)
    if ex is not None: return {'exact': True, 'deg': str(ex), 'rad': '0' if ex == 0 else RADT[ex] + ' \u2248 ' + rnd(mp.pi * ex / 180, places), 'dms': '%d\u00b0 0\u2032 0%s\u2033' % (ex, ('.' + '0' * sdp) if sdp else '')}
    rad = mp.atan2(mp.sqrt(mpq(dz2)), mp.sqrt(mpq(h2))); deg = rad * 180 / mp.pi; return {'exact': False, 'deg': rnd(deg, places), 'rad': rnd(rad, places), 'dms': dms(deg, sdp)}

def displacement_expect(dx, dy, dz, places):
    ax, ay, az = abs(dx), abs(dy), abs(dz); sx, sy, sz = ax * ax, ay * ay, az * az; h2 = sx + sy; d2 = h2 + sz; c, m = sq_form(d2)
    D = fieldshow(c, Fr(0), 1, places) if m == 1 else fieldshow(Fr(0), c, m, places); route = ax + ay + az
    if m == 1: ratio = fieldshow(route / c, Fr(0), 1, places)
    else: ratio = fieldshow(Fr(0), route / (c * m), m, places)
    return {'D': D, 'horizontal': sqshow(h2, places) if h2 != 0 else {'exact': '0', 'decimal': '0', 'decimalExact': True}, 'route': nice(route), 'ratio': ratio, 'elevation': elev(sz, h2, d2, places), 'dx': nice(ax), 'dy': nice(ay), 'dz': nice(az), 'squares': {'dx': txt(sx), 'dy': txt(sy), 'dz': txt(sz), 'd': txt(d2)}}

def rv(): 
    k = R.randint(0, 3)
    if k == 0: return Fr(R.randint(1, 60))
    if k == 1: return Fr(R.randint(1, 9999), R.choice([10, 100]))
    if k == 2: return Fr(R.randint(1, 40), R.randint(2, 9))
    return Fr(R.randint(1, 999999))
disp = []
for i in range(300):
    uo = R.choice(list(UNITS)); places = R.choice([0, 1, 2, 3, 4, 6, 8, 10, 15]); app = R.choice(['tray', 'tray', 'routing', 'routing', 'routing'])
    if app == 'tray':
        X, Y = rv(), rv() if R.random() < .9 else Fr(0); Zv = R.choice([None, None, rv(), Fr(0)]); us = {k: (R.choice(list(UNITS)) if R.random() < .3 else uo) for k in 'XYZ'}
        inp = {'app': 'tray', 'uout': uo, 'places': places, 'X': txt(X * UNITS[uo] / UNITS[us['X']]), 'Y': txt(Y * UNITS[uo] / UNITS[us['Y']]), 'Z': '' if Zv is None else txt(Zv * UNITS[uo] / UNITS[us['Z']]), 'uX': us['X'], 'uY': us['Y'], 'uZ': us['Z']}
        dx, dy, dz = X, Y, Zv or Fr(0)
    else:
        up = R.choice(list(UNITS)); pts = [Fr(R.randint(-99999, 99999), R.choice([1, 10, 100])) for _ in range(6)]
        if R.random() < .25: pts[4] = pts[1]; pts[2] = Fr(0); pts[5] = Fr(0)       # a level, flat route
        three = R.random() < .6
        P1 = pts[:3]; P2 = pts[3:]
        if not three: P1[2] = Fr(0); P2[2] = Fr(0)
        if P1 == P2: continue
        inp = {'app': 'routing', 'uout': uo, 'places': places, 'uP': up, 'x1': txt(P1[0] * UNITS[uo] / UNITS[up]), 'y1': txt(P1[1] * UNITS[uo] / UNITS[up]), 'x2': txt(P2[0] * UNITS[uo] / UNITS[up]), 'y2': txt(P2[1] * UNITS[uo] / UNITS[up]),
               'z1': txt(P1[2] * UNITS[uo] / UNITS[up]) if three else '', 'z2': txt(P2[2] * UNITS[uo] / UNITS[up]) if three else ''}
        dx, dy, dz = P2[0] - P1[0], P2[1] - P1[1], P2[2] - P1[2]
    if dx == 0 and dy == 0 and dz == 0: continue
    disp.append({'in': inp, 'out': displacement_expect(dx, dy, dz, places)})

# ---- frame squareness with two measured diagonals
def classify(M, D2, T):
    cmp = (M * M > D2) - (M * M < D2); within = None
    if T is not None:
        Dv = mp.sqrt(mpq(D2)); within = abs(mpq(M) - Dv) <= mpq(T) + mp.mpf(10) ** -150
    return 'exact' if cmp == 0 else ('within' if within else ('long' if cmp > 0 else 'short') if T is not None else 'inexact'), within
cab = []
for i in range(260):
    uo = R.choice(list(UNITS)); places = R.choice([0, 2, 4, 6, 10]); us = {k: (R.choice(list(UNITS)) if R.random() < .3 else uo) for k in ['A', 'B', 'M1', 'M2', 'T']}
    if R.random() < .5: m_, n_ = R.randint(2, 12), R.randint(1, 11); n_ = min(n_, m_ - 1); k_ = R.randint(1, 5); x, y = k_ * (m_ * m_ - n_ * n_), k_ * 2 * m_ * n_; A_, B_ = Fr(x), Fr(y)
    else: A_, B_ = Fr(R.randint(1, 9999), R.choice([1, 10, 100])), Fr(R.randint(1, 9999), R.choice([1, 10, 100]))
    D2 = A_ * A_ + B_ * B_; Dv = mp.sqrt(mpq(D2)); c, mm = sq_form(D2)
    def pick():
        mode = R.choice(['exact', 'near', 'near', 'far'])
        if mode == 'exact' and mm == 1: return c
        base = Fr(int(mp.floor(Dv * 1000)), 1000)
        return base + Fr(R.randint(-40, 40), 1000) if mode != 'far' else base * Fr(R.choice([9, 11, 12]), 10)
    M1 = pick() if R.random() < .9 else None; M2 = pick() if R.random() < .75 else None
    ok_ = lambda M: M is not None and abs(A_ - B_) < M < A_ + B_ and M > 0
    if (M1 is not None and not ok_(M1)) or (M2 is not None and not ok_(M2)): continue
    T_ = Fr(R.randint(0, 40), R.choice([1, 10, 100, 1000])) if R.random() < .65 else None
    inp = {'app': 'cabinet', 'uout': uo, 'places': places, 'A': txt(A_ * UNITS[uo] / UNITS[us['A']]), 'B': txt(B_ * UNITS[uo] / UNITS[us['B']]), 'M1': '' if M1 is None else txt(M1 * UNITS[uo] / UNITS[us['M1']]), 'M2': '' if M2 is None else txt(M2 * UNITS[uo] / UNITS[us['M2']]), 'T': '' if T_ is None else txt(T_ * UNITS[uo] / UNITS[us['T']])}
    for k in ['A', 'B', 'M1', 'M2', 'T']: inp['u' + k] = us[k]
    vs = [classify(M, D2, T_) for M in (M1, M2) if M is not None]; verdicts = [v[0] for v in vs]
    overall = None
    if verdicts: overall = 'exact' if all(v == 'exact' for v in verdicts) else 'within' if all(v in ('exact', 'within') for v in verdicts) else 'out' if any(v in ('long', 'short') for v in verdicts) else 'inexact'
    diff = nice(abs(M1 - M2)) if (M1 is not None and M2 is not None) else None
    req = fieldshow(c, Fr(0), 1, places) if mm == 1 else fieldshow(Fr(0), c, mm, places)
    cab.append({'in': inp, 'required': req, 'verdict': overall, 'each': verdicts, 'within': [v[1] for v in vs], 'difference': diff})

# ---- room clearance
room = []
for i in range(260):
    uo = R.choice(list(UNITS)); places = R.choice([0, 2, 4, 6, 10]); us = {k: (R.choice(list(UNITS)) if R.random() < .3 else uo) for k in ['L', 'W', 'H', 'X', 'K']}
    L_, W_, H_ = Fr(R.randint(1, 999), R.choice([1, 10])), Fr(R.randint(1, 999), R.choice([1, 10])), Fr(R.randint(1, 999), R.choice([1, 10])); D2 = L_ ** 2 + W_ ** 2 + H_ ** 2; Dv = mp.sqrt(mpq(D2)); c, mm = sq_form(D2)
    inp = {'app': 'room', 'uout': uo, 'places': places, 'L': txt(L_ * UNITS[uo] / UNITS[us['L']]), 'W': txt(W_ * UNITS[uo] / UNITS[us['W']]), 'H': txt(H_ * UNITS[uo] / UNITS[us['H']]), 'X': '', 'K': ''}
    for k in ['L', 'W', 'H', 'X', 'K']: inp['u' + k] = us[k]
    exp = {'in': inp, 'D': sqshow(D2, places), 'fits': None}
    if R.random() < .85:
        mode = R.choice(['exact', 'under', 'over']); X_ = Fr(int(mp.floor(Dv * 100)), 100)
        if mode == 'exact' and mm == 1: X_ = c
        elif mode == 'over': X_ += Fr(R.randint(1, 500), 100)
        else: X_ -= Fr(R.randint(0, 300), 100)
        if X_ <= 0: continue
        K_ = Fr(R.randint(0, 200), R.choice([1, 10, 100])) if R.random() < .6 else None; need = X_ + (K_ or Fr(0))
        inp['X'] = txt(X_ * UNITS[uo] / UNITS[us['X']]); inp['K'] = '' if K_ is None else txt(K_ * UNITS[uo] / UNITS[us['K']])
        fits = need * need <= D2; exp['fits'] = fits
        exp['margin'] = fieldshow(c - need, Fr(0), 1, places) if mm == 1 else fieldshow(-need, c, mm, places); exp['need'] = nice(need)
    room.append(exp)

# ---- bracket mapping
brk = []
for i in range(160):
    uo = R.choice(list(UNITS)); places = R.choice([0, 2, 4, 6, 10]); us = {k: (R.choice(list(UNITS)) if R.random() < .3 else uo) for k in 'ABC'}
    kind = R.choice(['legs', 'leghyp', 'triple'])
    if kind == 'legs': h, v = Fr(R.randint(1, 9999), R.choice([1, 10, 100])), Fr(R.randint(1, 9999), R.choice([1, 10, 100])); given = ['A', 'B']; vals = {'A': h, 'B': v}; c2 = h * h + v * v; found = 'C'
    elif kind == 'leghyp':
        leg = Fr(R.randint(1, 9999), R.choice([1, 10, 100])); cc = leg + Fr(R.randint(1, 500), R.choice([1, 10, 100])); which = R.choice(['A', 'B']); vals = {which: leg, 'C': cc}; given = [which, 'C']; found = 'B' if which == 'A' else 'A'
    else:
        m_, n_ = R.randint(2, 12), R.randint(1, 11); n_ = min(n_, m_ - 1); k_ = R.randint(1, 5); x, y, z = k_ * (m_ * m_ - n_ * n_), k_ * 2 * m_ * n_, k_ * (m_ * m_ + n_ * n_)
        allv = {'A': Fr(x), 'B': Fr(y), 'C': Fr(z)}; found = R.choice('ABC'); vals = {k: v for k, v in allv.items() if k != found}; given = list(vals)
    if found == 'C': sqs = {'A': vals['A'] ** 2, 'B': vals['B'] ** 2}; sqs['C'] = sqs['A'] + sqs['B']
    else:
        sqs = {k: vals[k] ** 2 for k in vals}; other = 'A' if found == 'B' else 'B'; sqs[found] = sqs['C'] - sqs[other]
        if sqs[found] <= 0: continue
    inp = {'app': 'bracket', 'uout': uo, 'places': places, 'A': '', 'B': '', 'C': ''}
    for k in 'ABC': inp['u' + k] = us[k]
    for k, v_ in vals.items(): inp[k] = txt(v_ * UNITS[uo] / UNITS[us[k]])
    sides = {k: (lambda cm: fieldshow(cm[0], Fr(0), 1, places) if cm[1] == 1 else fieldshow(Fr(0), cm[0], cm[1], places))(sq_form(sqs[k])) for k in 'ABC'}
    rad = mp.atan2(mp.sqrt(mpq(sqs['B'])), mp.sqrt(mpq(sqs['A']))); deg = rad * 180 / mp.pi; specA = next((d for d in (30, 45, 60) if abs(deg - d) < mp.mpf(10) ** -150), None)
    angH = {'exact': True, 'deg': str(specA)} if specA else {'exact': False, 'deg': rnd(deg, places)}
    brk.append({'in': inp, 'sides': sides, 'angleHorizontal': angH, 'found': found})
json.dump({'disp': disp, 'cab': cab, 'room': room, 'brk': brk}, open('pyeng_vectors.json', 'w'), ensure_ascii=False)
from collections import Counter
print(len(disp), 'displacement;', len(cab), 'cabinet', Counter(c['verdict'] for c in cab), ';', len(room), 'room', sum(1 for r in room if r['fits'] is True), 'fit;', len(brk), 'bracket')
