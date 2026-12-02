#!/usr/bin/env python3
"""Independent reference vectors for Elecmetric Slope Mode 07 (engineering gradient).
Fractions and 40-digit mpmath from the textbook relations; written without reading the engine."""
import json, random
from fractions import Fraction as F
import mpmath as mp
mp.mp.dps = 40
random.seed(20261203)
def fr(q): return '%d/%d' % (q.numerator, q.denominator)
def mpf(q): return mp.mpf(q.numerator) / q.denominator
def terminating(q):
    d = q.denominator
    for p in (2, 5):
        while d % p == 0: d //= p
    return d == 1
def num(q):
    if q.denominator == 1: return str(q.numerator)
    if terminating(q) and random.random() < .6:
        s = ('%.6f' % float(q)).rstrip('0').rstrip('.')
        if F(s) == q: return s
    return fr(q)
def pos(lo=1, hi=60, dens=(1, 1, 2, 4, 5)): return F(random.randint(lo, hi), random.choice(dens))
def sgn(): return random.choice([-1, 1])
def deg(m): return mp.atan(mpf(m)) * 180 / mp.pi
vecs = []
# ---- route ----
for _ in range(120):
    e1 = F(random.randint(-50, 400), random.choice((1, 2, 4))); de = F(random.randint(-40, 40), random.choice((1, 2, 5)))
    run = pos(1, 400); m = de / run
    kind = random.choice(['horizontal', 'horizontal', 'slope'])
    if kind == 'horizontal': d = run
    else: d = mp.sqrt(mpf(run * run + de * de))
    o = {'m': fr(m), 'grade': fr(m * 100), 'theta': mp.nstr(deg(m), 30), 'rise': fr(de), 'len': mp.nstr(mp.sqrt(mpf(run * run + de * de)), 30), 'run': mp.nstr(mpf(run), 30)}
    if de != 0: o['n'] = fr(abs(1 / m))
    inp = {'app': 'route', 'e1': num(e1), 'e2': num(e1 + de), 'd': num(d) if kind == 'horizontal' else mp.nstr(d, 28), 'kind': kind}
    if random.random() < .5: x = F(random.randint(-20, 500), random.choice((1, 2))); inp['atd'] = num(x); o['atd'] = fr(e1 + m * x)
    if de != 0 and random.random() < .5: E2 = F(random.randint(-60, 500), random.choice((1, 2))); inp['ate'] = num(E2); o['ate'] = fr((E2 - e1) / m)
    if random.random() < .4: lim = pos(1, 12); inp['lim'] = num(lim); o['within'] = abs(m * 100) <= lim
    vecs.append({'inp': inp, 'out': o, 'exact': kind == 'horizontal'})
# ---- ramp ----
for _ in range(180):
    r = pos(1, 30); x = pos(1, 400); m = r / x; L = mp.sqrt(mpf(r * r + x * x)); th = deg(m)
    know = random.choice(['rise_run', 'rise_len', 'run_len', 'rise_grade', 'run_grade', 'len_grade', 'rise_angle', 'run_angle', 'len_angle'])
    a = {'rise_run': num(r), 'rise_len': num(r), 'run_len': num(x), 'rise_grade': num(r), 'run_grade': num(x), 'len_grade': mp.nstr(L, 28), 'rise_angle': num(r), 'run_angle': num(x), 'len_angle': mp.nstr(L, 28)}[know]
    b = {'rise_run': num(x), 'rise_len': mp.nstr(L, 28), 'run_len': mp.nstr(L, 28), 'rise_grade': mp.nstr(mpf(m) * 100, 28), 'run_grade': mp.nstr(mpf(m) * 100, 28), 'len_grade': mp.nstr(mpf(m) * 100, 28), 'rise_angle': mp.nstr(th, 28), 'run_angle': mp.nstr(th, 28), 'len_angle': mp.nstr(th, 28)}[know]
    # grade given exactly (not via mp) when it terminates, so exact cases stay exact
    if know in ('rise_grade', 'run_grade', 'len_grade') and terminating(m * 100): b = num(m * 100)
    if know == 'rise_run': pass
    vecs.append({'inp': {'app': 'ramp', 'know': know, 'a': a, 'b': b}, 'out': {'rise': mp.nstr(mpf(r), 30), 'run': mp.nstr(mpf(x), 30), 'len': mp.nstr(L, 30), 'm': mp.nstr(mpf(m), 30), 'theta': mp.nstr(th, 30), 'n': mp.nstr(1 / mpf(m), 30)}, 'know': know})
# ---- roof ----
for _ in range(120):
    m = F(random.randint(1, 60), random.choice((12, 12, 4, 5, 10)))
    given = random.choice(['x12', 'riserun', 'angle', 'grade', 'ratio'])
    inp = {'app': 'roof', 'given': given}
    if given == 'x12': inp['a'] = num(m * 12)
    elif given == 'riserun': k = random.randint(1, 9); inp['a'] = num(m * k); inp['b'] = num(F(k))
    elif given == 'angle': inp['a'] = mp.nstr(deg(m), 28)
    elif given == 'grade': inp['a'] = num(m * 100)
    else: inp['a'] = num(1 / m)
    o = {'m': mp.nstr(mpf(m), 30), 'x12': mp.nstr(mpf(m) * 12, 30), 'theta': mp.nstr(deg(m), 30), 'sec': mp.nstr(mp.sqrt(1 + mpf(m) ** 2), 30)}
    if random.random() < .5: run = pos(1, 40); inp['run'] = num(run); o['rise'] = mp.nstr(mpf(m * run), 30); o['rafter'] = mp.nstr(mp.sqrt(mpf(run * run + (m * run) ** 2)), 30)
    vecs.append({'inp': inp, 'out': o, 'given': given})
# ---- profile ----
for _ in range(100):
    e1 = F(random.randint(-20, 300), random.choice((1, 2, 4))); gk = random.choice(['grade', 'ratio']); step = pos(1, 40); n = random.randint(1, 12); c0 = F(random.randint(0, 500), random.choice((1, 2)))
    if gk == 'grade': g = F(random.choice([i for i in range(-80, 81) if i]), random.choice((1, 2, 10, 20))); m = g / 100; inp = {'g': num(g)}
    else: nn = pos(5, 400); d = random.choice(['fall', 'rise']); m = (-1 if d == 'fall' else 1) / nn; inp = {'g': num(nn), 'dir': d}
    inp.update({'app': 'profile', 'e1': num(e1), 'gk': gk, 'step': num(step), 'n': str(n), 'c0': num(c0)})
    o = {'rows': [[fr(c0 + step * i), fr(e1 + m * step * i)] for i in range(n + 1)], 'm': fr(m)}
    if random.random() < .5: c = c0 + F(random.randint(-10, 600), 2); inp['atc'] = num(c); o['atc'] = fr(e1 + m * (c - c0))
    if random.random() < .5: E2 = F(random.randint(-60, 400), 2); inp['ate'] = num(E2); o['ate'] = fr(c0 + (E2 - e1) / m)
    vecs.append({'inp': inp, 'out': o})
# ---- surface ----
for _ in range(80):
    l = F(random.randint(-40, 40), random.choice((1, 2, 5, 10))); c = F(random.randint(-40, 40), random.choice((1, 2, 5, 10)))
    inp = {'app': 'surface', 'l': num(l), 'c': num(c)}
    S = mp.sqrt(mpf(l * l + c * c)); o = {'S': mp.nstr(S, 30), 'theta': mp.nstr(mp.atan(S / 100) * 180 / mp.pi, 30)}
    if l != 0 or c != 0:
        flow = mp.atan2(-mpf(c), -mpf(l)) * 180 / mp.pi; asc = mp.atan2(mpf(c), mpf(l)) * 180 / mp.pi
        o['flow'] = mp.nstr(flow % 360, 30); o['asc'] = mp.nstr(asc % 360, 30)
    vecs.append({'inp': inp, 'out': o})
json.dump(vecs, open('engineering_vectors.json', 'w'), indent=0)
print(len(vecs), 'cases')
