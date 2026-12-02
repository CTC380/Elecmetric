#!/usr/bin/env python3
"""Independent reference vectors for Surface Area Calculator Mode 07 (unit converter). Writes tests/surfarea7_vectors.json.
Nothing here reads the JavaScript engine. The area factors are derived HERE from the definitions of the length units (1 in = 0.0254 m, 1 ft = 0.3048 m, 1 yd = 0.9144 m, 1 mile = 1609.344 m,
1 acre = 43,560 ft2, 1 hectare = 10,000 m2) with Python Fractions, so they are exact and are not copied from the engine's table. Rounding is done with integer arithmetic, half up.
Run: python3 tests/gen_surfarea7_vectors.py"""
import json, random, os
from fractions import Fraction as F
rng = random.Random(20261202)
m = {'mm': F(1, 1000), 'cm': F(1, 100), 'm': F(1), 'km': F(1000), 'in': F(254, 10000), 'ft': F(3048, 10000), 'yd': F(9144, 10000), 'mi': F(1609344, 1000)}
AREA = {k + '2': v * v for k, v in m.items()}
AREA['acre'] = 43560 * m['ft'] ** 2; AREA['ha'] = F(10000)
UNITS = list(AREA)
def floor_log10(x):
    e = 0
    while x >= 10 ** (e + 1): e += 1
    while x < 10 ** e: e -= 1
    return e
def rhu(num, den): return (2 * num + den) // (2 * den)       # round half up, non-negative
def grp(s, how):
    if how == 'none': return s
    sep = ',' if how == 'comma' else '\u202f'; out = ''
    for i, ch in enumerate(reversed(s)):
        if i and i % 3 == 0: out = sep + out
        out = ch + out
    return out
def fmt(x, mode, digits, gp):
    neg = x < 0; x = abs(x)
    if mode == 'dec':
        q = rhu(x.numerator * 10 ** digits, x.denominator); s = str(q)
        if digits > 0:
            s = s.rjust(digits + 1, '0'); s = grp(s[:-digits], gp) + '.' + s[-digits:]
        else: s = grp(s, gp)
    else:
        if x == 0: s = grp('0', gp) + ('.' + '0' * (digits - 1) if digits > 1 else '')
        else:
            e = floor_log10(x); sc = digits - 1 - e
            q = rhu(x.numerator * 10 ** sc, x.denominator) if sc >= 0 else rhu(x.numerator, x.denominator * 10 ** (-sc))
            if q == 10 ** digits: e += 1; q = 10 ** (digits - 1)
            ds = str(q)
            if e >= 21 or e < -9: s = ds[0] + ('.' + ds[1:] if digits > 1 else '') + 'e' + ('-' if e < 0 else '+') + str(abs(e))
            elif e >= digits - 1: s = grp(ds + '0' * (e - (digits - 1)), gp)
            elif e >= 0: s = grp(ds[:e + 1], gp) + '.' + ds[e + 1:]
            else: s = '0.' + '0' * (-e - 1) + ds
    return ('-' if neg and False else '') + s
def rand_value():
    k = rng.random()
    if k < .35: return str(round(rng.uniform(0, 1000), rng.randint(0, 6)))
    if k < .55: return str(rng.randint(1, 10 ** rng.randint(1, 15)))
    if k < .75: return '%.*e' % (rng.randint(0, 6), 10 ** rng.uniform(-9, 12))
    if k < .85: return str(round(rng.uniform(0, 1), rng.randint(3, 12)))
    return '{:,}'.format(rng.randint(1000, 10 ** 9)) + ('.' + str(rng.randint(0, 999)).zfill(3) if rng.random() < .5 else '')
cases = []
def add(v, f, t, mode, digits, gp='comma'):
    x = F(v.replace(',', '')) * AREA[f] / AREA[t]
    cases.append({'value': v, 'from': f, 'to': t, 'mode': mode, 'digits': digits, 'group': gp, 'expect': fmt(x, mode, digits, gp)})
for _ in range(220):
    mode = rng.choice(['dec', 'sig']); dg = rng.choice([0, 1, 2, 4, 6, 8, 12, 15]) if mode == 'dec' else rng.choice([1, 2, 3, 4, 6, 8, 10, 15, 20])
    add(rand_value(), rng.choice(UNITS), rng.choice(UNITS), mode, dg, rng.choice(['comma', 'comma', 'none', 'space']))
# every unit pair, a clean value, both modes; every spec row
for f in UNITS:
    for t in UNITS: add('1', f, t, 'dec', 4); add('1', f, t, 'sig', 10)
for v, f, t, mode, d in [('1', 'm2', 'ft2', 'dec', 4), ('1', 'm2', 'in2', 'dec', 4), ('1', 'm2', 'yd2', 'dec', 4), ('1', 'm2', 'cm2', 'dec', 0), ('1', 'm2', 'mm2', 'dec', 0), ('1', 'ha', 'm2', 'dec', 0), ('1', 'acre', 'm2', 'dec', 4), ('1', 'acre', 'ft2', 'dec', 0), ('1', 'acre', 'ha', 'dec', 6), ('1', 'mi2', 'acre', 'dec', 4), ('0', 'm2', 'ft2', 'dec', 4), ('0', 'm2', 'ft2', 'sig', 6),
                      ('999.99995', 'm2', 'm2', 'sig', 6), ('9.9999', 'm2', 'm2', 'sig', 4), ('0.99995', 'm2', 'm2', 'dec', 4), ('0.5', 'm2', 'm2', 'dec', 0), ('1.5', 'm2', 'm2', 'dec', 0), ('2.5', 'm2', 'm2', 'dec', 0), ('1e21', 'm2', 'm2', 'sig', 5), ('1e-10', 'm2', 'm2', 'sig', 5), ('123456', 'm2', 'm2', 'sig', 3), ('0.000123', 'm2', 'm2', 'sig', 2)]:
    add(v, f, t, mode, d)
lines = [('Total surface area: 245.0442 cm\u00b2', '245.0442', 'cm2'), ('Base area (all bases): 1,234.5 sq ft', '1,234.5', 'ft2'), ('Curved (lateral) surface area: 188.4956 cm2', '188.4956', 'cm2'), ('Net area to treat: 100.0000 m\u00b2 (1,076.3910 ft\u00b2)', '1,076.3910', 'ft2'), ('area = 2.5 acres', '2.5', 'acre'), ('3 hectares', '3', 'ha'), ('1e3 mm^2', '1e3', 'mm2'),
         ('12 square metres', '12', 'm2'), ('0.5 Square Feet', '0.5', 'ft2'), ('Total: 7 SQ IN', '7', 'in2'), ('area .75 sq yd', '.75', 'yd2'), ('1.5 km\u00b2', '1.5', 'km2'), ('4 sq mi', '4', 'mi2'), ('5ha', '5', 'ha')]
nolines = ['no numbers here', 'r = 3 cm', '12 apples', '', '   ', 'Total surface area: ', 'volume 12 m3']
bad = ['', 'abc', '-5x', '1..2', '1e', '1e999', '1 2', '--1', '1,23', '1,2345.5', '.', 'e5', '12abc', '\u00bd']
out = {'note': 'Independent reference vectors from tests/gen_surfarea7_vectors.py (exact Fractions, integer half-up rounding).', 'cases': cases, 'lines': [{'line': a, 'text': b, 'unit': c} for a, b, c in lines], 'nolines': nolines, 'badValues': bad}
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'surfarea7_vectors.json'), 'w'), indent=0, ensure_ascii=False)
print(len(cases), 'cases')
