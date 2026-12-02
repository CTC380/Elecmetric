#!/usr/bin/env python3
"""Independent reference vectors for Elecmetric Slope Mode 05 (midpoint, distance and intercepts).
Fractions and 40-digit mpmath from the textbook formulas; written without reading the engine."""
import json, random
from fractions import Fraction as F
from math import gcd
import mpmath as mp
mp.mp.dps = 40
random.seed(20261201)
def fr(q): return '%d/%d' % (q.numerator, q.denominator)
def lcm(a, b): return a * b // gcd(a, b)
def norm(A, B, C):
    d = lcm(lcm(A.denominator, B.denominator), C.denominator)
    a, b, c = int(A * d), int(B * d), int(C * d)
    g = gcd(gcd(abs(a), abs(b)), abs(c)) or 1
    a, b, c = a // g, b // g, c // g
    if a < 0 or (a == 0 and b < 0): a, b, c = -a, -b, -c
    return [a, b, c]
def terminating(q):
    d = q.denominator
    for p in (2, 5):
        while d % p == 0: d //= p
    return d == 1
def num(q):
    if q.denominator == 1: return str(q.numerator)
    if terminating(q) and random.random() < .5:
        s = ('%.6f' % float(q)).rstrip('0').rstrip('.')
        if F(s) == q: return s
    return fr(q)
def rnd(): return F(random.randint(-15, 15), random.choice((1, 1, 2, 3, 4, 5, 7)))
def seg_cross(a1, a2):
    """does the segment cross coordinate = 0 ? a1, a2 are the values of that coordinate at A and B"""
    if a1 == a2: return 'along' if a1 == 0 else 'none'
    t = -a1 / (a2 - a1); return 'yes' if 0 <= t <= 1 else 'no'
vecs = []
while len(vecs) < 400:
    x1, y1, x2, y2 = rnd(), rnd(), rnd(), rnd()
    r = random.random()
    if r < .1: x2 = x1
    elif r < .2: y2 = y1
    elif r < .24: x2, y2 = x1, y1
    mode = random.choice(['points', 'points', 'endpoint'])
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2
    inp = {'mode': mode, 'x1': num(x1), 'y1': num(y1)}
    if mode == 'points': inp.update({'x2': num(x2), 'y2': num(y2)})
    else: inp.update({'mx': num(mx), 'my': num(my)})
    ra = rb = None
    if random.random() < .4:
        ra, rb = F(random.randint(0, 9)), F(random.randint(0, 9), random.choice((1, 1, 2)))
        if ra == 0 and rb == 0: ra = F(1)
        inp.update({'ra': num(ra), 'rb': num(rb)})
    dx, dy = x2 - x1, y2 - y1
    o = {'mid': [fr(mx), fr(my)], 'd2': fr(dx * dx + dy * dy), 'dist': mp.nstr(mp.sqrt(mp.mpf((dx * dx + dy * dy).numerator) / (dx * dx + dy * dy).denominator), 30)}
    if (dx, dy) == (0, 0): o['status'] = 'identical'
    else:
        vert, hor = dx == 0, dy == 0
        o['status'] = 'vertical' if vert else ('horizontal' if hor else 'line')
        if vert: o['xint'] = fr(x1); o['yint'] = 'all' if x1 == 0 else 'none'
        else:
            m = dy / dx; b = y1 - m * x1; o['yint'] = fr(b)
            o['xint'] = ('all' if y1 == 0 else 'none') if m == 0 else fr(-b / m)
        o['segx'] = seg_cross(y1, y2); o['segy'] = seg_cross(x1, x2)
        # perpendicular bisector through the midpoint
        if vert: A, B = F(0), F(1); C = my
        elif hor: A, B = F(1), F(0); C = mx
        else: m = dy / dx; A, B = F(1) / m, F(1); C = mx / m + my     # y - my = (-1/m)(x - mx)  ->  (1/m)x + y = mx/m + my
        o['bis'] = norm(A, B, C)
    if ra is not None: s = ra + rb; o['div'] = [fr((rb * x1 + ra * x2) / s), fr((rb * y1 + ra * y2) / s)]
    vecs.append({'in': inp, 'out': o, 'B': [fr(x2), fr(y2)]})
bad = [{'x1': '1', 'y1': '1', 'x2': '2', 'y2': '2', 'ra': '-1', 'rb': '2'}, {'x1': '1', 'y1': '1', 'x2': '2', 'y2': '2', 'ra': '0', 'rb': '0'}, {'x1': '1', 'y1': '1', 'x2': '2', 'y2': '2', 'ra': '1', 'rb': ''}, {'x1': 'a', 'y1': '1', 'x2': '2', 'y2': '2'}, {'mode': 'endpoint', 'x1': '1', 'y1': '1', 'mx': '', 'my': '2'}]
json.dump({'cases': vecs, 'bad': bad}, open('midpoint_vectors.json', 'w'), indent=0)
print(len(vecs), 'cases')
