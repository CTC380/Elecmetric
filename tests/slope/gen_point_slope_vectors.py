#!/usr/bin/env python3
"""Independent reference vectors for Elecmetric Slope Mode 02 (point and slope).
Textbook formulas with fractions.Fraction and 40-digit mpmath; written without reading the engine."""
import json, random
from fractions import Fraction as F
from math import gcd
import mpmath as mp
mp.mp.dps = 40
random.seed(20261128)

def coord():
    k = random.choice(['int', 'int', 'dec', 'frac'])
    if k == 'int': v = F(random.randint(-30, 30)); s = str(v.numerator)
    elif k == 'dec': n = random.randint(-999, 999); v = F(n, 100); s = '%.2f' % (n / 100)
    else: n = random.randint(-20, 20); d = random.randint(2, 9); v = F(n, d); s = '%d/%d' % (n, d)
    return s, v
def slope():
    k = random.choice(['int', 'frac', 'frac', 'dec', 'zero'])
    if k == 'zero': return '0', F(0)
    if k == 'int': n = random.choice([i for i in range(-12, 13) if i]); return str(n), F(n)
    if k == 'dec': n = random.choice([i for i in range(-99, 100) if i]); return '%.2f' % (n / 100), F(n, 100)
    n = random.choice([i for i in range(-15, 16) if i]); d = random.randint(2, 11); return '%d/%d' % (n, d), F(n, d)
def fr(q): return '%d/%d' % (q.numerator, q.denominator)
def lcm(a, b): return a * b // gcd(a, b)
def std(x1, y1, m, vertical):
    if vertical: A, B, C = F(x1.denominator), F(0), F(x1.numerator)
    else: A, B, C = F(m.numerator), F(-m.denominator), F(m.numerator) * x1 - F(m.denominator) * y1
    den = lcm(lcm(A.denominator, B.denominator), C.denominator)
    A, B, C = int(A * den), int(B * den), int(C * den)
    g = gcd(gcd(abs(A), abs(B)), abs(C)) or 1
    A, B, C = A // g, B // g, C // g
    if A < 0 or (A == 0 and B < 0): A, B, C = -A, -B, -C
    return [A, B, C]

vecs = []
while len(vecs) < 360:
    sx, x1 = coord(); sy, y1 = coord(); sm, m = slope()
    vertical = random.random() < .1
    find = random.choice(['equation', 'dx', 'dy', 'dist', 'dist', 'atx', 'aty'])
    sv, val = coord()
    if find == 'dist':
        val = abs(val) or F(1); sv = str(val.numerator) if val.denominator == 1 else fr(val)
    direction = random.choice(['both', 'pos', 'neg']) if find == 'dist' else 'both'
    o = {'std': std(x1, y1, m, vertical)}
    if vertical:
        o['xint'] = fr(x1); o['yint'] = 'all' if x1 == 0 else 'none'
    else:
        b = y1 - m * x1; o['b'] = fr(b); o['yint'] = fr(b)
        o['xint'] = ('all' if y1 == 0 else 'none') if m == 0 else fr(-b / m)
    pts = []
    status = 'ok'
    if find == 'dx':
        if vertical: status = 'error'
        else: pts.append([fr(x1 + val), fr(y1 + m * val)])
    elif find == 'dy':
        if vertical: pts.append([fr(x1), fr(y1 + val)])
        elif m == 0: status = 'error' if val != 0 else 'ok'; pts = [[fr(x1), fr(y1)]] if val == 0 else []
        else: pts.append([fr(x1 + val / m), fr(y1 + val)])
    elif find == 'dist':
        signs = {'both': [1, -1], 'pos': [1], 'neg': [-1]}[direction]
        for sg in signs:
            if vertical: pts.append([fr(x1), mp.nstr(mp.mpf(y1.numerator) / y1.denominator + sg * mp.mpf(val.numerator) / val.denominator, 32)])
            elif m == 0: pts.append([mp.nstr(mp.mpf(x1.numerator) / x1.denominator + sg * mp.mpf(val.numerator) / val.denominator, 32), fr(y1)])
            else:
                mm = mp.mpf(m.numerator) / m.denominator; dv = mp.mpf(val.numerator) / val.denominator
                dx = sg * dv / mp.sqrt(1 + mm * mm)
                pts.append([mp.nstr(mp.mpf(x1.numerator) / x1.denominator + dx, 32), mp.nstr(mp.mpf(y1.numerator) / y1.denominator + mm * dx, 32)])
    elif find == 'atx':
        if vertical: status = 'all' if val == x1 else 'none'
        else: pts.append([fr(val), fr(y1 + m * (val - x1))])
    elif find == 'aty':
        if vertical: pts.append([fr(x1), fr(val)])
        elif m == 0: status = 'all' if val == y1 else 'none'
        else: pts.append([fr(x1 + (val - y1) / m), fr(val)])
    o['status'] = status; o['pts'] = pts
    vecs.append({'in': {'x1': sx, 'y1': sy, 'm': sm, 'vertical': vertical, 'find': find, 'val': sv, 'dir': direction}, 'out': o})
json.dump(vecs, open('point_slope_vectors.json', 'w'), indent=0)
print(len(vecs), 'vectors')
