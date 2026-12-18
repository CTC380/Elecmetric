#!/usr/bin/env python3
"""Independent reference vectors for the Rounding Calculator, Mode 03 (tools/round_methods_engine.js): the bias of each rounding rule over a list of numbers.
Computed with fractions.Fraction only: every number is scaled by 10^p (decimal places) or by 10^(n-1-e) (significant figures, e = adjusted exponent from Decimal),
floor and ceiling are taken of the exact rational, and each rule picks between them by its definition. The total error of a rule is sum(rounded) - sum(exact).
Run: python3 tests/gen_round_methods_vectors.py   (writes tests/round_methods_vectors.json)"""
import json, math, random
from decimal import Decimal
from fractions import Fraction
RULES = ['away', 'toward0', 'even', 'odd', 'posinf', 'neginf', 'ceiling', 'floor', 'truncate']
def pick(fx, rule):
    lo, hi = math.floor(fx), math.ceil(fx)
    if lo == hi: return lo
    dl, dh = fx - lo, hi - fx
    if rule == 'ceiling': return hi
    if rule == 'floor': return lo
    if rule == 'truncate': return lo if fx > 0 else hi
    if dl < dh: return lo
    if dh < dl: return hi
    return {'away': hi if fx > 0 else lo, 'toward0': lo if fx > 0 else hi, 'even': lo if lo % 2 == 0 else hi, 'odd': lo if lo % 2 != 0 else hi, 'posinf': hi, 'neginf': lo}[rule]
def rnd(t, target, amt, rule):
    x = Fraction(Decimal(t))
    p = amt if target == 'places' else (amt - 1 - Decimal(t).adjusted() if x != 0 else amt - 1)
    return Fraction(pick(x * Fraction(10) ** p, rule)) / Fraction(10) ** p
def txt(fr):
    if fr == 0: return '0'
    d = Fraction(fr); s = '-' if d < 0 else '+'; d = abs(d)
    # exact terminating decimal
    den = d.denominator; k = 0
    while den % 10 != 0 and den != 1 and (den % 2 == 0 or den % 5 == 0):
        if den % 2 == 0: den //= 2
        else: den //= 5
        k += 1
        if den == 1: break
    return s + str(d)
def dec_text(fr):
    """exact decimal text of a Fraction with a terminating expansion"""
    sign = '-' if fr < 0 else ''; fr = abs(fr); k = 0
    while fr.denominator != 1: fr *= 10; k += 1; assert k < 400
    s = str(fr.numerator)
    if k: s = s.rjust(k + 1, '0'); s = s[:-k] + '.' + s[-k:]; s = s.rstrip('0').rstrip('.')
    return sign + s
random.seed(20261203)
lists = [(['0.5', '1.5', '2.5', '3.5', '4.5', '5.5', '6.5', '7.5'], 'places', 0), (['0.5', '0.6', '0.7', '0.8', '0.9'], 'places', 0), (['-2.5', '-1.5', '-0.5', '0.5', '1.5', '2.5'], 'places', 0),
         (['1.25', '2.25', '3.25', '4.25', '5.25', '6.25'], 'places', 1), (['2.675', '1.005', '1.015', '1.025'], 'places', 2), (['12.5', '13.5', '999.5', '0.0125', '2500'], 'sigfig', 2),
         (['1234.567', '3.14159265', '0.004876', '125.678', '0.012345', '98765'], 'sigfig', 3), (['15', '25', '35', '45', '55'], 'places', -1), (['1e3', '1.5e3', '2.5e3', '-2.5e3'], 'sigfig', 1)]
for _ in range(25):
    n = random.randint(2, 40); tg = random.choice(['places', 'sigfig']); amt = random.randint(-2, 4) if tg == 'places' else random.randint(1, 6)
    xs = []
    for _ in range(n):
        ip = random.randint(0, 10 ** random.randint(0, 5)); fp = str(random.randint(0, 10 ** 6)).zfill(6)[:random.randint(1, 6)]
        t = '%d.%s' % (ip, fp)
        if random.random() < 0.3: t = '-' + t
        if Decimal(t) == 0: t = '1.5'
        xs.append(t)
    lists.append((xs, tg, amt))
out = []
for xs, tg, amt in lists:
    exact = sum(Fraction(Decimal(t)) for t in xs)
    rows = {}
    for r in RULES:
        rs = [rnd(t, tg, amt, r) for t in xs]; tot = sum(rs) - exact
        up = sum(1 for t, v in zip(xs, rs) if v > Fraction(Decimal(t))); dn = sum(1 for t, v in zip(xs, rs) if v < Fraction(Decimal(t)))
        rows[r] = [('+' if tot > 0 else '') + dec_text(tot), up, dn, len(xs) - up - dn, ('+' if tot > 0 else '') + dec_text(tot / len(xs)) if False else '']
    out.append([' '.join(xs), tg, amt, dec_text(exact), rows])
print(len(out), 'lists')
json.dump(out, open('tests/round_methods_vectors.json', 'w'), separators=(',', ':'))
