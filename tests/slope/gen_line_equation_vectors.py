#!/usr/bin/env python3
"""Independent reference vectors for Elecmetric Slope Mode 04 (line equation).
Lines are generated from known coefficients with fractions.Fraction; every input string is produced by this
script, and the expected result is the normalised whole-number form of the line it was built from."""
import json, random
from fractions import Fraction as F
from math import gcd
random.seed(20261130)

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
def num(q, style=None):
    """text for a rational: integer, decimal when it terminates, or n/d"""
    if q.denominator == 1: return str(q.numerator)
    if terminating(q) and (style or random.choice(['dec', 'frac'])) == 'dec':
        s = ('%.6f' % float(q)).rstrip('0').rstrip('.')
        if F(s) == q: return s
    return '%d/%d' % (q.numerator, q.denominator)
def rnd(lo=-12, hi=12, dens=(1, 1, 2, 3, 4, 5, 7)):
    return F(random.randint(lo, hi), random.choice(dens))
def nz(lo=-12, hi=12, dens=(1, 1, 2, 3, 4, 5, 7)):
    while True:
        q = rnd(lo, hi, dens)
        if q != 0: return q
def sp(): return random.choice(['', ' '])
def coef_x(q, var='x'):
    """term like 4x, (4/3)x, 4/3x, 4/3 x, -x, x (no leading sign handling here: q != 0)"""
    if q == 1: return var
    if q == -1: return '-' + var
    t = num(q)
    if '/' in t and random.random() < .6: t = '(' + t + ')'
    return t + random.choice(['', ' ']) + var if '/' in t and not t.startswith('(') else t + var
def signed_terms(parts):
    """parts: list of (rational coefficient, var or ''); returns string like '3x - 2y + 5'"""
    out = ''
    for q, v in parts:
        if q == 0: continue
        neg = q < 0; a = -q if neg else q
        t = (v if a == 1 and v else (coef_x(a, v) if v else num(a)))
        if v and a != 1: t = coef_x(a, v)
        out += (' - ' if neg else (' + ' if out else '')) + t if out else (('-' if neg else '') + t)
    return out or '0'

vecs = []
def add(inp, A, B, C, extra=None):
    o = {'std': norm(A, B, C)}
    if extra: o.update(extra)
    vecs.append({'in': inp, 'out': o})

while len(vecs) < 480:
    kind = random.choice(['points', 'pointslope', 'slopeint', 'standard', 'text', 'text', 'text', 'text'])
    if kind == 'points':
        x1, y1, x2, y2 = rnd(), rnd(), rnd(), rnd()
        if random.random() < .12: x2 = x1
        if random.random() < .12: y2 = y1
        if x1 == x2 and y1 == y2: continue
        inp = {'from': 'points', 'x1': num(x1), 'y1': num(y1), 'x2': num(x2), 'y2': num(y2)}
        if x1 == x2: add(inp, F(1), F(0), x1, {'vertical': True})
        else: m = (y2 - y1) / (x2 - x1); add(inp, m, F(-1), m * x1 - y1, {'m': '%d/%d' % (m.numerator, m.denominator)})
    elif kind == 'pointslope':
        x1, y1 = rnd(), rnd()
        if random.random() < .1: add({'from': 'pointslope', 'x1': num(x1), 'y1': num(y1), 'vertical': True}, F(1), F(0), x1, {'vertical': True})
        else: m = rnd(-15, 15); add({'from': 'pointslope', 'x1': num(x1), 'y1': num(y1), 'm': num(m)}, m, F(-1), m * x1 - y1)
    elif kind == 'slopeint':
        m, b = rnd(-15, 15), rnd(); add({'from': 'slopeint', 'm': num(m), 'b': num(b)}, m, F(-1), -b)
    elif kind == 'standard':
        A, B, C = rnd(), rnd(), rnd()
        if A == 0 and B == 0: continue
        add({'from': 'standard', 'A': num(A), 'B': num(B), 'C': num(C)}, A, B, C, {'vertical': B == 0})
    else:
        f = random.choice(['si', 'std', 'ps', 'ic', 'swap', 'dist', 'vert', 'horiz'])
        if f == 'si':
            m, b = nz(-15, 15), rnd(); t = 'y' + sp() + '=' + sp() + signed_terms([(m, 'x'), (b, '')])
            add({'from': 'text', 'text': t}, m, F(-1), -b)
        elif f == 'std':
            A, B, C = nz(), nz(), rnd(); t = signed_terms([(A, 'x'), (B, 'y')]) + sp() + '=' + sp() + num(C)
            add({'from': 'text', 'text': t}, A, B, C)
        elif f == 'ps':
            x1, y1, m = rnd(), rnd(), nz(-9, 9)
            ly = 'y' if y1 == 0 else 'y' + (' - ' if y1 > 0 else ' + ') + num(abs(y1))
            inner = 'x' if x1 == 0 else '(x' + (' - ' if x1 > 0 else ' + ') + num(abs(x1)) + ')'
            mt = '' if m == 1 else ('-' if m == -1 else (('(' + num(m) + ')') if '/' in num(m) else num(m)))
            t = ly + ' = ' + mt + sp() + inner
            add({'from': 'text', 'text': t}, m, F(-1), m * x1 - y1)
        elif f == 'ic':
            a, b = nz(-9, 9), nz(-9, 9)
            def d(q): t = num(abs(q)); return ('(' + t + ')') if '/' in t else t
            t = 'x/' + ('(-' + d(a) + ')' if a < 0 else d(a)) + (' - ' if b < 0 else ' + ') + 'y/' + d(b) + ' = 1'
            add({'from': 'text', 'text': t}, 1 / a, 1 / b, F(1))
        elif f == 'swap':
            A, B, C = nz(), nz(), nz(); t = num(C) + ' = ' + signed_terms([(A, 'x'), (B, 'y')])
            add({'from': 'text', 'text': t}, A, B, C)
        elif f == 'dist':
            k, p, q = nz(-6, 6), rnd(-6, 6, (1, 1, 2)), rnd(-6, 6, (1, 1, 2))
            t = num(k) + '*(x' + (' + ' if p >= 0 else ' - ') + num(abs(p)) + ')' + (' + ' if q >= 0 else ' - ') + num(abs(q)) + ' = y'
            add({'from': 'text', 'text': t}, k, F(-1), -(k * p) - q)
        elif f == 'vert':
            c = rnd(); add({'from': 'text', 'text': 'x = ' + num(c)}, F(1), F(0), c, {'vertical': True})
        else:
            c = rnd(); add({'from': 'text', 'text': 'y = ' + num(c)}, F(0), F(1), c)
bad = [('x^2 + y = 1', 'nonlinear'), ('x*y = 1', 'nonlinear'), ('y = 2z', 'variables'), ('y = 3', None), ('y == 3', 'multiple-equals'), ('y + 3', 'no-equals'), ('2x + 3 = 2x + 3', 'identity'), ('x + 1 = x + 2', 'contradiction'), ('', 'empty'), ('y = 2x +', 'syntax'), ('y = (2x', 'syntax'), ('y = 1/x', 'nonlinear'), ('y = x/0', 'zero-divide'), ('= 5', 'syntax'), ('y = 1,5x', 'syntax'), ('2 3x = y', 'syntax')]
json.dump({'cases': vecs, 'bad': bad}, open('line_equation_vectors.json', 'w'), indent=0)
print(len(vecs), 'cases', len(bad), 'bad')
