#!/usr/bin/env python3
"""Independent reference vectors for Elecmetric Slope Mode 01 (slope between two points).
Written from the textbook formulas with fractions.Fraction and 40-digit mpmath, without reading the engine."""
import json, random
from fractions import Fraction as F
import mpmath as mp
mp.mp.dps = 40
random.seed(20261127)

def rand_coord():
    k = random.choice(['int', 'int', 'dec', 'frac', 'mixed', 'big', 'tiny'])
    if k == 'int': v = F(random.randint(-60, 60)); s = str(v.numerator)
    elif k == 'dec':
        n = random.randint(-9999, 9999); sc = random.choice([1, 2, 3]); v = F(n, 10**sc)
        s = ('%.' + str(sc) + 'f') % (n / 10**sc)
    elif k == 'frac':
        n = random.randint(-40, 40); d = random.randint(2, 17); v = F(n, d); s = '%d/%d' % (n, d)
    elif k == 'mixed':
        w = random.randint(0, 9); n = random.randint(1, 8); d = random.randint(n + 1, 12); neg = random.random() < .5
        v = F(w * d + n, d); s = ('-' if neg else '') + '%d %d/%d' % (w, n, d)
        if neg: v = -v
    elif k == 'big':
        n = random.randint(-9999, 9999); e = random.randint(6, 40); v = F(n) * F(10) ** e; s = '%de%d' % (n, e)
    else:
        n = random.randint(-9999, 9999); e = random.randint(6, 30); v = F(n) / F(10) ** e; s = '%de-%d' % (n, e)
    return s, v

def ref(x1, y1, x2, y2):
    dx, dy = x2 - x1, y2 - y1
    out = {'dx': '%d/%d' % (dx.numerator, dx.denominator), 'dy': '%d/%d' % (dy.numerator, dy.denominator)}
    if dx == 0 and dy == 0: out['status'] = 'identical'; return out
    d2 = dx * dx + dy * dy
    out['dist'] = mp.nstr(mp.sqrt(mp.mpf(d2.numerator) / d2.denominator), 30)
    if dx == 0: out['status'] = 'vertical'; out['theta'] = '90'; return out
    m = dy / dx
    out['status'] = 'horizontal' if dy == 0 else 'line'
    out['m'] = '%d/%d' % (m.numerator, m.denominator)
    out['theta'] = mp.nstr(mp.atan(mp.mpf(m.numerator) / m.denominator) * 180 / mp.pi, 30)
    g = m * 100
    out['grade'] = '%d/%d' % (g.numerator, g.denominator)
    if dy != 0:
        n = abs(dx / dy); out['ratio'] = '%d/%d' % (n.numerator, n.denominator)
    return out

vecs = []
while len(vecs) < 320:
    a = [rand_coord() for _ in range(4)]
    r = random.random()
    if r < .06: a[2], a[3] = a[0], a[1]            # identical
    elif r < .14: a[2] = a[0]                       # vertical
    elif r < .22: a[3] = a[1]                       # horizontal
    vecs.append({'in': [s for s, _ in a], 'out': ref(*[v for _, v in a])})
json.dump(vecs, open('slope_two_points_vectors.json', 'w'), indent=0)
print(len(vecs), 'vectors')
