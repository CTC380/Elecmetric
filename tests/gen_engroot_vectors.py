"""Independent vectors for the Root Calculator, Mode 05 (tools/engroot_engine.js), Engineering Root Calculator. Written without the engine.
Exact forms come from the helpers of tests/gen_nthroot_vectors.py (sympy.factorint, each confirmed against sp.root to 120 digits) applied to the physical formula in
Fractions: impedance Z = sqrt(R^2+X^2) and power factor sqrt(R^2/(R^2+X^2)); RMS V_peak/sqrt(2) = sqrt(V^2/2) and V_rms*sqrt(2) = sqrt(2V^2); vector
magnitude sqrt(sum of squares); geometric mean = n-th root of the product. Angles from math.atan2 (compared within 1e-4 degrees). Arithmetic mean from Fractions.
Run: python3 tests/gen_engroot_vectors.py -> tests/engroot_vectors.json"""
import json, random, math
from fractions import Fraction as Fr
from decimal import Decimal
_src = open('tests/gen_nthroot_vectors.py', encoding='utf-8').read().split('def row(')[0]
exec(compile(_src, 'helpers', 'exec'))
R = random.Random(20261129)
def F(t): return Fr(Decimal(t)) if '/' not in t else Fr(t.split('/')[0]) / Fr(t.split('/')[1])
def typed():
    t = R.random()
    if t < 0.6: return str(R.choice([R.randint(0, 20), R.randint(0, 500), R.randint(0, 5000)]))
    if t < 0.85: return '%d.%d' % (R.randint(0, 99), R.randint(1, 99))
    return '%d/%d' % (R.randint(1, 30), R.randint(2, 12))
def ang(y, x): return math.degrees(math.atan2(float(y), float(x)))
out = {'impedance': [], 'rms': [], 'vec2': [], 'vec3': [], 'gm': []}
fixed_z = [('30', '40'), ('10', '-10'), ('3', '4'), ('5', '12'), ('0', '7'), ('7', '0'), ('1', '1'), ('100', '-75'), ('0.5', '1.2'), ('8', '15'), ('20', '-21'), ('2', '3')]
for _ in range(250): fixed_z.append((typed(), R.choice(['', '-']) + typed()))
for r, x in fixed_z:
    r_, x_ = F(r), F(x)
    if r_ < 0: continue
    S = r_ * r_ + x_ * x_
    if S == 0: continue
    p = R.choice([0, 3, 6, 8, 8, 8, 12])
    ez, perf, _ = exact_form(S, 2); pf = exact_form(r_ * r_ / S, 2)
    out['impedance'].append([r, x.lstrip('+'), p, ez, dec_text(S, 2, p, perf), pf[0], dec_text(r_ * r_ / S, 2, p, pf[1]), round(ang(x_, r_), 4)])
for v in ['325', '230', '1', '0', '100', '311', '10', '0.5', '1/2', '12.7', '400', '5000'] + [typed() for _ in range(150)]:
    q = F(v)
    for d in ['peak', 'rms']:
        S = q * q / 2 if d == 'peak' else q * q * 2
        if S == 0: ex, perf = '0', True
        else: ex, perf, _ = exact_form(S, 2)
        p = R.choice([0, 4, 8, 8, 10])
        if S < 1 and p < 4: p = 4
        out['rms'].append([d, v, p, ex, '0' if S == 0 else dec_text(S, 2, p, perf)])
for _ in range(400):
    x, y = R.choice(['', '-']) + typed(), R.choice(['', '-']) + typed()
    S = F(x) ** 2 + F(y) ** 2
    if S == 0: continue
    ex, perf, _ = exact_form(S, 2); p = R.choice([0, 4, 8, 8, 12])
    out['vec2'].append([x, y, p, ex, dec_text(S, 2, p, perf), round(ang(F(y), F(x)), 4)])
for x, y in [('3', '4'), ('5', '12'), ('1', '1'), ('0', '0')]:
    pass
for _ in range(400):
    x, y, z = [R.choice(['', '-']) + typed() for _ in range(3)]
    if R.random() < 0.15: x, y, z = '1', '2', '2'
    S = F(x) ** 2 + F(y) ** 2 + F(z) ** 2
    if S == 0: continue
    ex, perf, _ = exact_form(S, 2); p = R.choice([0, 4, 8, 8, 12])
    out['vec3'].append([x, y, z, p, ex, dec_text(S, 2, p, perf)])
for lst in ['2 8', '1,2,4,8,16', '4 9 6', '1 1 1', '3 3', '10 1000', '2 4 8', '1/2 2', '0.5 8', '5 20 25', '1 2 3 4 5 6 7 8 9 10']:
    out['gm'].append(lst)
while len(out['gm']) < 330:
    n = R.choice([2, 2, 3, 3, 4, 5, 6, 8, 10])
    out['gm'].append(' '.join(str(R.choice([R.randint(1, 20), R.randint(1, 200)])) if R.random() < 0.85 else '%d.%d' % (R.randint(1, 20), R.randint(1, 9)) for _ in range(n)))
gm = []
for lst in out['gm']:
    parts = lst.replace(',', ' ').split(); vals = [F(t) for t in parts]; n = len(vals); P = Fr(1)
    for v in vals: P *= v
    if len(str(P.numerator)) + len(str(P.denominator)) > 110: continue
    ex, perf, _ = exact_form(P, n); p = R.choice([0, 4, 8, 8, 12])
    am = sum(vals) / n
    gm.append([lst, p, ex, dec_text(P, n, p, perf), txt(am)])
out['gm'] = gm
json.dump(out, open('tests/engroot_vectors.json', 'w', encoding='utf-8'), ensure_ascii=False)
print({k: len(v) for k, v in out.items()})
