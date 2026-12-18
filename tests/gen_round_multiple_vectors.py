#!/usr/bin/env python3
"""Independent reference vectors for the Rounding Calculator, Mode 04 (tools/round_multiple_engine.js), computed with fractions.Fraction only, from the definition
R = m * round(x / m): q = Fraction(x) / m, floor and ceiling of q, and each rule picks between them (nearest rules by exact distance, ties by the rule's own definition).
The increment strings are parsed here independently: a decimal through Decimal, 'a/b' and 'w a/b' through Fraction. Expected values: K (the number of increments),
R as a reduced fraction string (Fraction's own str: '5' or '125/8' or '-5/8'), the direction, the tie flag.
Run: python3 tests/gen_round_multiple_vectors.py   (writes tests/round_multiple_vectors.json)"""
import json, math, random
from decimal import Decimal
from fractions import Fraction
RULES = ['away', 'toward0', 'even', 'odd', 'posinf', 'neginf', 'ceiling', 'floor', 'truncate']
def inc_of(t):
    t = t.strip()
    if ' ' in t and '/' in t: w, f = t.split(None, 1); return Fraction(int(w)) + Fraction(f.replace(' ', ''))
    if '/' in t: return Fraction(t.replace(' ', ''))
    return Fraction(Decimal(t))
def pick(q, rule):
    lo, hi = math.floor(q), math.ceil(q)
    if lo == hi: return lo
    dl, dh = q - lo, hi - q
    if rule == 'ceiling': return hi
    if rule == 'floor': return lo
    if rule == 'truncate': return lo if q > 0 else hi
    if dl < dh: return lo
    if dh < dl: return hi
    return {'away': hi if q > 0 else lo, 'toward0': lo if q > 0 else hi, 'even': lo if lo % 2 == 0 else hi, 'odd': lo if lo % 2 != 0 else hi, 'posinf': hi, 'neginf': lo}[rule]
def case(x, inc, rule):
    X = Fraction(Decimal(x.replace(',', ''))); m = inc_of(inc); q = X / m; K = pick(q, rule); Rv = K * m
    tie = q.denominator != 1 and (q - math.floor(q)) == Fraction(1, 2)
    d = 'up' if Rv > X else 'down' if Rv < X else 'none'
    return [x, inc, rule, str(K), str(Rv), d, tie]
random.seed(20261204)
out = []
fixed = [('37', '5'), ('38', '5'), ('12.37', '0.25'), ('12.39', '0.25'), ('15.65', '1/8'), ('15.80', '1/8'), ('1499', '100'), ('2.5', '5'), ('7.5', '5'), ('-7.5', '5'), ('12.5', '25'), ('0.125', '0.25'), ('0.375', '0.25'), ('-0.125', '0.25'),
         ('10', '1/3'), ('1', '1/3'), ('0.5', '1/3'), ('2.5', '1/7'), ('7', '1 1/2'), ('2.25', '1 1/2'), ('3.75', '1 1/2'), ('0.03125', '1/16'), ('0.09375', '1/16'), ('5.0625', '1/8'), ('100.07', '0.05'), ('100.075', '0.05'), ('-100.075', '0.05'),
         ('0', '5'), ('0', '1/8'), ('1e3', '7'), ('1.5e3', '2.5e2'), ('123456789.123456789', '0.000001'), ('0.0000001', '0.00001'), ('999999999999', '7'), ('5', '10'), ('15', '10'), ('25', '10'), ('-15', '10'), ('-25', '10'), ('1,234.5', '0.5'), ('3', '2'), ('1', '2'), ('-1', '2'), ('0.1', '0.2'), ('0.3', '0.2'), ('2.6', '0.2'), ('0.7', '1/2'), ('0.75', '1/2'), ('1.25', '1/2')]
for x, i in fixed:
    for r in RULES: out.append(case(x, i, r))
INCS = ['2', '5', '10', '50', '100', '0.01', '0.05', '0.1', '0.25', '0.5', '1/2', '1/4', '1/8', '1/16', '1/3', '2/3', '3/8', '1 1/2', '2 3/4', '0.3', '7', '12.5', '0.0625', '1/64', '5/16', '100.25']
for _ in range(900):
    ip = random.randint(0, 10 ** random.randint(0, 6)); fp = str(random.randint(0, 10 ** 6)).zfill(6)[:random.randint(0, 6)]
    t = str(ip) + ('.' + fp if fp else '')
    if random.random() < 0.3: t = '-' + t
    inc = random.choice(INCS)
    for r in random.sample(RULES, 3): out.append(case(t, inc, r))
# exact ties generated on purpose: x = (j + 1/2) * m
for _ in range(300):
    inc = random.choice(INCS); m = inc_of(inc); j = random.randint(-40, 40); X = (Fraction(2 * j + 1, 2)) * m
    try:
        d = Decimal(X.numerator) / Decimal(X.denominator)
        if Fraction(d) != X: continue
        t = format(d, 'f')
    except Exception: continue
    for r in RULES: out.append(case(t, inc, r))
for x in ('1' + '0' * 99 + '.5', '9' * 60 + '.999', '0.' + '0' * 80 + '15'):
    for i in ('7', '1/3', '0.25', '1/16'):
        for r in ('away', 'even', 'ceiling', 'truncate'): out.append(case(x, i, r))
err_x = ['abc', '1/8', '1,5', '1e1001', '1..2']
err_i = ['0', '0.0', '-5', '-1/8', '1/0', 'abc', '1/', '/8', '1//8', '1.5/8', '1 1', '5%', '1e1001', '2/3/4', '1 1/2/3', '0/5', '']
print(len(out), 'cases')
json.dump({'cases': out, 'badX': err_x, 'badInc': err_i}, open('tests/round_multiple_vectors.json', 'w'), separators=(',', ':'))
