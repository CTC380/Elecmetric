#!/usr/bin/env python3
"""Independent reference vectors for Elecmetric Slope Mode 03 (slope, angle and gradient converter).
Formulas from the decision document, evaluated with fractions.Fraction and 40-digit mpmath."""
import json, random
from fractions import Fraction as F
import mpmath as mp
mp.mp.dps = 40
random.seed(20261129)

def fr(q): return '%d/%d' % (q.numerator, q.denominator)
vecs = []
while len(vecs) < 300:
    k = random.choice(['int', 'frac', 'frac', 'dec', 'tiny', 'steep'])
    if k == 'int': m = F(random.choice([i for i in range(-20, 21) if i]))
    elif k == 'frac': m = F(random.choice([i for i in range(-40, 41) if i]), random.randint(2, 40))
    elif k == 'dec': m = F(random.choice([i for i in range(-9999, 10000) if i]), 10000)
    elif k == 'tiny': m = F(random.choice([-1, 1]) * random.randint(1, 99), 10**random.randint(4, 8))
    else: m = F(random.choice([-1, 1]) * random.randint(50, 5000), random.randint(1, 5))
    if random.random() < .05: m = F(0)
    mf = mp.mpf(m.numerator) / m.denominator
    th = mp.atan(mf) * 180 / mp.pi
    o = {'m': fr(m), 'grade': fr(m * 100), 'permille': fr(m * 1000), 'theta': mp.nstr(th, 30),
         'rad': mp.nstr(mp.atan(mf), 30), 'grad': mp.nstr(th * 10 / 9, 30),
         'sin': mp.nstr(abs(mp.sin(mp.atan(mf))) * 100, 30), 'sec': mp.nstr(mp.sqrt(1 + mf * mf), 30)}
    if m != 0: o['n'] = fr(abs(1 / m))
    ins = [{'from': 'slope', 'a': fr(m)}, {'from': 'grade', 'a': fr(m * 100)}]
    k2 = random.randint(1, 9); run = F(random.randint(1, 50)); ins.append({'from': 'riserun', 'a': fr(m * run * k2), 'b': fr(run * k2)})
    ins.append({'from': 'ratio', 'a': fr(m * run), 'b': fr(run)})
    ins.append({'from': 'angle', 'a': mp.nstr(th, 28), 'angleUnit': 'deg', 'approx': True})
    if abs(th) < 89.99: ins.append({'from': 'angle', 'a': mp.nstr(mp.atan(mf), 28), 'angleUnit': 'rad', 'approx': True}); ins.append({'from': 'angle', 'a': mp.nstr(th * 10 / 9, 28), 'angleUnit': 'grad', 'approx': True})
    vecs.append({'ins': ins, 'out': o})
json.dump(vecs, open('gradient_vectors.json', 'w'), indent=0)
print(len(vecs), 'cases,', sum(len(v['ins']) for v in vecs), 'inputs')
