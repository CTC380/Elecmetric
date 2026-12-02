"""Independent vectors for the Right Triangle & Engineering Geometry Calculator, Mode 06 (tools/pysquare_engine.js), the 3-4-5 Right-Angle Verification.
Written without the engine. A, B (and the optional measured diagonal M and tolerance T) are Python Fractions in the output unit, typed in their own units by exact factors.
The required diagonal D = sqrt(A^2 + B^2) is split with sympy.factorint into q*sqrt(m); the whole-number ratio A:B:D comes from Fractions and gcd. The deviation M - D is held in Q(sqrt m)
and formatted by the documented rules. The corner angle is mpmath acos((A^2 + B^2 - M^2)/(2AB)) at 220 digits (exact 90, 60 or 120 degrees when the cosine is 0, 1/2 or -1/2), the
sideways error at the end of each side is 2*side*sin(|theta - 90|/2), the percentage is 100(M - D)/D, all rounded half away from zero; DMS seconds to min(places, 4) decimals.
The tolerance test is |M - D| <= T decided with the decimal module at 200 digits. The required diagonal in mm, cm, m, in and ft uses the Mode 01 decimal rule.
Run: python3 tests/gen_pysquare_vectors.py -> tests/pysquare_vectors.json"""
import json, random, math
from fractions import Fraction as Fr
from decimal import Decimal, getcontext
import sympy as sp
import mpmath as mp
getcontext().prec = 200; mp.mp.dps = 220
R = random.Random(20261202)
UNITS = {'m': Fr(1), 'cm': Fr(1, 100), 'mm': Fr(1, 1000), 'km': Fr(1000), 'in': Fr(254, 10000), 'ft': Fr(3048, 10000), 'yd': Fr(9144, 10000), 'mi': Fr(1609344, 1000)}
def txt(q): return str(q.numerator) if q.denominator == 1 else '%d/%d' % (q.numerator, q.denominator)
def sq_form(q):
    n, d = q.numerator, q.denominator; fi = sp.factorint(n * d); s = 1; r = 1
    for p_, e in fi.items(): s *= p_ ** (e // 2); r *= p_ ** (e % 2)
    g = sp.igcd(s, d); return Fr(int(s) // int(g), d // int(g)), int(r)
def piece(q, m):
    n, d = abs(q.numerator), q.denominator
    return ('' if n == 1 else str(n)) + '\u221a' + str(m) + ('' if d == 1 else '/' + str(d))
def terminating(q):
    d = q.denominator
    while d % 2 == 0: d //= 2
    while d % 5 == 0: d //= 5
    return d == 1
def rnd(v, p):   # half away from zero, no minus sign on a zero result
    neg = v < 0; a = -v if neg else v
    sc = int(mp.floor(a * mp.mpf(10) ** p + mp.mpf('0.5'))); s = str(sc).rjust(p + 1, '0'); t = s[:-p] + '.' + s[-p:] if p else s
    return ('-' if neg and sc != 0 else '') + t
def mpq(q): return mp.mpf(q.numerator) / q.denominator
def nice(q):
    if q.denominator != 1 and terminating(q):
        t = rnd(mpq(q), 30); return t.rstrip('0').rstrip('.') if '.' in t else t
    return txt(q)
def dms(deg, sdp):
    neg = deg < 0; a = -deg if neg else deg; D = 10 ** sdp; tot = int(mp.floor(a * 3600 * D + mp.mpf('0.5'))); whole = tot // (3600 * D); rem = tot % (3600 * D); mi = rem // (60 * D); se = rem % (60 * D)
    sf = str(se % D).rjust(sdp, '0') if sdp else ''
    return ('-' if neg and tot != 0 else '') + '%d\u00b0 %d\u2032 %d%s\u2033' % (whole, mi, se // D, ('.' + sf) if sdp else '')
def dec100(q_sq, places):
    coef, m = sq_form(q_sq)
    if m == 1 and terminating(coef):
        t = rnd(mpq(coef), 100); return t.rstrip('0').rstrip('.') if '.' in t else t
    return rnd(mp.sqrt(mpq(q_sq)), places)

rows = []
for i in range(420):
    uo = R.choice(list(UNITS)); us = {k: (R.choice(list(UNITS)) if R.random() < .3 else uo) for k in 'ABMT'}; places = R.choice([0, 1, 2, 3, 4, 6, 8, 10, 15, 20])
    kind = R.choice(['free', 'free', 'triple', 'triple', 'scaled'])
    if kind == 'free': A_, B_ = Fr(R.randint(1, 9999), R.choice([1, 10, 100])), Fr(R.randint(1, 9999), R.choice([1, 10, 100]))
    else:
        m_, n_ = R.randint(2, 12), R.randint(1, 11)
        if n_ >= m_: n_ = m_ - 1
        k_ = R.randint(1, 6); x, y = k_ * (m_ * m_ - n_ * n_), k_ * 2 * m_ * n_
        if R.random() < .5: x, y = y, x
        A_, B_ = Fr(x), Fr(y)
        if kind == 'scaled': f = Fr(R.randint(1, 30), R.choice([10, 4, 3, 7])); A_, B_ = A_ * f, B_ * f
    sA, sB = A_ * A_, B_ * B_; sD = sA + sB; coef, mm = sq_form(sD)
    inp = {'uA': us['A'], 'uB': us['B'], 'uM': us['M'], 'uT': us['T'], 'uout': uo, 'places': places, 'A': txt(A_ * UNITS[uo] / UNITS[us['A']]), 'B': txt(B_ * UNITS[uo] / UNITS[us['B']]), 'M': '', 'T': ''}
    Dv = mp.sqrt(mpq(sD)); row = {'in': inp, 'm': mm}
    # required diagonal display (Mode 03 / 06 rule: terminating rational exact up to 30 places, otherwise rounded)
    if mm == 1: req = [txt(coef), (nice(coef) if terminating(coef) else rnd(mpq(coef), places))]
    else: req = [piece(coef, mm), rnd(Dv, places)]
    row['required'] = req
    if mm == 1:
        qs = [A_, B_, coef]; lcm = 1
        for q in qs: lcm = lcm * q.denominator // math.gcd(lcm, q.denominator)
        ints = [int(q * lcm) for q in qs]; g = math.gcd(math.gcd(ints[0], ints[1]), ints[2]); pr = [x // g for x in ints]
        row['ratio'] = {'text': ' : '.join(map(str, pr)), 'scale': txt(A_ / pr[0])}
    else: row['ratio'] = None
    row['others'] = {u: [(txt(c) if m_ == 1 else piece(c, m_)), dec100(sD * (UNITS[uo] / UNITS[u]) ** 2, places)] for u in ('mm', 'cm', 'm', 'in', 'ft') for (c, m_) in [sq_form(sD * (UNITS[uo] / UNITS[u]) ** 2)]}
    row['measured'] = None
    if R.random() < .85:
        mode = R.choice(['exact', 'near', 'near', 'random', 'far'])
        if mode == 'exact' and mm == 1: M_ = coef
        elif mode == 'near' or mode == 'exact': M_ = Fr(int(mp.floor(Dv * 1000)), 1000) + Fr(R.randint(-30, 30), 1000)
        elif mode == 'random': M_ = abs(A_ - B_) + (A_ + B_ - abs(A_ - B_)) * Fr(R.randint(1, 999), 1000)
        else: M_ = Fr(int(mp.floor(Dv * 100)), 100) * Fr(R.choice([1, 2, 3, 4]), R.choice([5, 6, 7, 8, 9, 10]))
        if not (abs(A_ - B_) < M_ < A_ + B_): M_ = None
        if M_ is not None:
            T_ = None
            if R.random() < .6: T_ = Fr(R.randint(0, 80), R.choice([1, 10, 100, 1000]))
            inp['M'] = txt(M_ * UNITS[uo] / UNITS[us['M']])
            if T_ is not None: inp['T'] = txt(T_ * UNITS[uo] / UNITS[us['T']])
            sM = M_ * M_; cmp = (sM > sD) - (sM < sD); cosq = (sA + sB - sM) / (2 * A_ * B_)
            dev_x = F = None
            # deviation M - D in Q(sqrt m)
            if mm == 1: dx = M_ - coef; dev = [txt(dx), nice(dx) if terminating(dx) else rnd(mpq(dx), places)]; devv = mpq(dx)
            else:
                devv = mpq(M_) - Dv; r_, s_ = M_, -coef
                dev = [txt(r_) + ' \u2212 ' + piece(s_, mm), rnd(devv, places)]
            pct = rnd(devv * 100 / Dv, places)
            if cosq == 0: th = mp.pi / 2; ex = 90
            else:
                th = mp.acos(mpq(cosq)); ex = 60 if cosq == Fr(1, 2) else (120 if cosq == Fr(-1, 2) else None)
            sdp = min(places, 4); thdeg = th * 180 / mp.pi; dl = th - mp.pi / 2; dldeg = dl * 180 / mp.pi
            if ex is not None:
                theta = {'exact': True, 'deg': str(ex), 'dms': '%d\u00b0 0\u2032 0%s\u2033' % (ex, ('.' + '0' * sdp) if sdp else ''), 'rad': rnd(th, places)}
                delta = {'deg': str(ex - 90), 'dms': ('0\u00b0 0\u2032 0%s\u2033' % (('.' + '0' * sdp) if sdp else '')) if ex == 90 else dms(mp.mpf(ex - 90), sdp)}
            else:
                theta = {'exact': False, 'deg': rnd(thdeg, places), 'dms': dms(thdeg, sdp), 'rad': rnd(th, places)}; delta = {'deg': rnd(dldeg, places), 'dms': dms(dldeg, sdp)}
            half = abs(dl) / 2; chA = rnd(2 * mpq(A_) * mp.sin(half), places); chB = rnd(2 * mpq(B_) * mp.sin(half), places)
            within = None
            if T_ is not None: within = abs(mpq(M_) - Dv) <= mpq(T_) + mp.mpf(10) ** -150
            verdict = 'exact' if cmp == 0 else ('within' if within else ('long' if cmp > 0 else 'short') if T_ is not None else 'inexact')
            row['measured'] = {'deviation': dev, 'pct': pct, 'cos': txt(cosq), 'theta': theta, 'delta': delta, 'chordA': chA, 'chordB': chB, 'verdict': verdict, 'within': within, 'cmp': cmp}
    rows.append(row)
fixed = [({'A': '3', 'B': '4'}, '5', '3 : 4 : 5'), ({'A': '6', 'B': '8'}, '10', '3 : 4 : 5'), ({'A': '9', 'B': '12'}, '15', '3 : 4 : 5'), ({'A': '12', 'B': '16'}, '20', '3 : 4 : 5'), ({'A': '5', 'B': '12'}, '13', '5 : 12 : 13'), ({'A': '8', 'B': '15'}, '17', '8 : 15 : 17')]
bad = [{'A': '-3', 'B': '4'}, {'A': '0', 'B': '4'}, {'A': 'x', 'B': '4'}, {'A': '3', 'B': '4', 'M': '0'}, {'A': '3', 'B': '4', 'M': '-5'}, {'A': '3', 'B': '4', 'M': '7'}, {'A': '3', 'B': '4', 'M': '8'}, {'A': '3', 'B': '4', 'M': '1'}, {'A': '3', 'B': '4', 'M': '0.5'},
       {'A': '3', 'B': '4', 'M': '5', 'T': '-0.1'}, {'A': '3', 'B': '4', 'M': '5', 'T': 'abc'}, {'A': '1e16', 'B': '4'}, {'A': '3', 'B': '4', 'places': '51'}, {'A': '3', 'B': '4', 'uout': 'furlong'}, {'A': '3', 'B': '4', 'uM': 'parsec', 'M': '5'}]
empty = [{}, {'A': '3'}, {'B': '4'}, {'A': ' ', 'B': '\t'}]
json.dump({'solve': rows, 'fixed': fixed, 'bad': bad, 'empty': empty}, open('pysquare_vectors.json', 'w'), ensure_ascii=False)
from collections import Counter
print(len(rows), 'vectors; with measured:', sum(1 for r in rows if r['measured']), Counter(r['measured']['verdict'] for r in rows if r['measured']))
