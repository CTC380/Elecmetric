#!/usr/bin/env python3
"""Independent reference vectors for Elecmetric Slope Mode 06 (parallel and perpendicular lines).
Fractions and 40-digit mpmath; the foot of a perpendicular is found by solving the two line equations
(Cramer's rule), not by the projection formula the calculator uses."""
import json, random
from fractions import Fraction as F
from math import gcd
import mpmath as mp
mp.mp.dps = 40
random.seed(20261202)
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
def term(coef, var, first):
    if coef == 0: return ''
    neg = coef < 0; a = -coef if neg else coef
    body = var if a == 1 else (num(a) + var)
    return ('-' if neg else '') + body if first else (' - ' if neg else ' + ') + body
def text_of(A, B, C):
    t = term(A, 'x', True); t += term(B, 'y', t == '')
    return t + ' = ' + num(C)
def spec(A, B, C):
    kind = random.choice(['standard', 'text', 'text'])
    if kind == 'standard': return {'from': 'standard', 'A': num(A), 'B': num(B), 'C': num(C)}
    return {'from': 'text', 'text': text_of(A, B, C)}
def coef(): return F(random.randint(-9, 9), random.choice((1, 1, 1, 2, 3)))
def line():
    while True:
        A, B, C = coef(), coef(), coef()
        if A != 0 or B != 0: return A, B, C
def solve(A1, B1, C1, A2, B2, C2):
    det = A1 * B2 - A2 * B1
    return (C1 * B2 - C2 * B1) / det, (A1 * C2 - A2 * C1) / det
vecs = []
while len(vecs) < 300:
    A1, B1, C1 = line()
    t = random.choice(['generic', 'parallel', 'coincident', 'perp', 'special'])
    if t == 'generic': A2, B2, C2 = line()
    elif t == 'parallel':
        k = F(random.choice([i for i in range(-5, 6) if i]), random.choice((1, 2))); A2, B2, C2 = k * A1, k * B1, k * C1 + coef()
    elif t == 'coincident':
        k = F(random.choice([i for i in range(-5, 6) if i]), random.choice((1, 2))); A2, B2, C2 = k * A1, k * B1, k * C1
    elif t == 'perp':
        k = F(random.choice([i for i in range(-5, 6) if i]), random.choice((1, 2))); A2, B2, C2 = -k * B1, k * A1, coef()
    else:
        A1, B1, A2, B2 = random.choice([(1, 0, 0, 1), (0, 1, 1, 0), (1, 0, 1, 0), (0, 1, 0, 1), (1, 0, 2, 1), (0, 2, 3, 1)]); A1, B1, A2, B2 = F(A1), F(B1), F(A2), F(B2); C2 = coef()
    det = A1 * B2 - A2 * B1; dot = A1 * A2 + B1 * B2
    coin = det == 0 and A1 * C2 - A2 * C1 == 0 and B1 * C2 - B2 * C1 == 0
    rel = 'coincident' if coin else ('parallel' if det == 0 else ('perpendicular' if dot == 0 else 'intersecting'))
    o = {'relation': rel, 'std1': norm(A1, B1, C1), 'std2': norm(A2, B2, C2)}
    if det != 0:
        x, y = solve(A1, B1, C1, A2, B2, C2); o['x'] = fr(x); o['y'] = fr(y)
        o['angle'] = '90' if dot == 0 else mp.nstr(mp.atan(abs(mp.mpf(det.numerator) / det.denominator) / abs(mp.mpf(dot.numerator) / dot.denominator)) * 180 / mp.pi, 30)
    elif not coin:
        x0, y0 = (F(0), C1 / B1) if B1 != 0 else (C1 / A1, F(0))
        n = abs(A2 * x0 + B2 * y0 - C2); K = A2 * A2 + B2 * B2
        o['gap'] = mp.nstr(mp.mpf(n.numerator) / n.denominator / mp.sqrt(mp.mpf(K.numerator) / K.denominator), 30)
    vecs.append({'mode': 'compare', 'in': {'mode': 'compare', 'l1': spec(A1, B1, C1), 'l2': spec(A2, B2, C2)}, 'out': o})
while len(vecs) < 600:
    A, B, C = line(); px, py = F(random.randint(-12, 12), random.choice((1, 1, 2, 3))), F(random.randint(-12, 12), random.choice((1, 1, 2, 3)))
    if random.random() < .15 and B != 0: py = (C - A * px) / B          # force P onto the line
    elif random.random() < .15 and A != 0: px = (C - B * py) / A
    kind = random.choice(['both', 'parallel', 'perpendicular'])
    onl = A * px + B * py == C
    par = norm(A, B, A * px + B * py); perp = norm(-B, A, -B * px + A * py)
    fx, fy = solve(A, B, C, -B, A, -B * px + A * py)           # intersection of the reference with the perpendicular through P
    d = mp.mpf(abs(A * px + B * py - C).numerator) / abs(A * px + B * py - C).denominator / mp.sqrt(mp.mpf((A * A + B * B).numerator) / (A * A + B * B).denominator) if not onl else mp.mpf(0)
    vecs.append({'mode': 'through', 'in': {'mode': 'through', 'ref': spec(A, B, C), 'px': num(px), 'py': num(py), 'kind': kind}, 'out': {'std': norm(A, B, C), 'par': par, 'perp': perp, 'foot': [fr(fx), fr(fy)], 'dist': mp.nstr(d, 30), 'onLine': onl}})
json.dump(vecs, open('line_relations_vectors.json', 'w'), indent=0)
print(len(vecs), 'cases')
