#!/usr/bin/env python3
"""Independent reference vectors for Surface Area Calculator Mode 03 (open and closed containers). Writes tests/surfarea3_vectors.json.
Nothing here reads the JavaScript engine. Each case is built from the container's own geometry (offset walls, circular segments for a lying cylinder, similar cones for a
partly filled hopper) in mpmath at 40 digits. Run: python3 tests/gen_surfarea3_vectors.py"""
import json, random, os
from mpmath import mp, mpf, pi, sqrt, acos, sin
mp.dps = 40
rng = random.Random(20261128)
LEN = {'mm': mpf('0.001'), 'cm': mpf('0.01'), 'm': mpf(1), 'in': mpf('0.0254'), 'ft': mpf('0.3048')}
AREA = {'mm2': mpf('1e-6'), 'cm2': mpf('1e-4'), 'm2': mpf(1), 'in2': mpf('0.0254') ** 2, 'ft2': mpf('0.3048') ** 2}
SQ = {k: k + '2' for k in LEN}
cases = []
def dec(a, b, p=3): return str(round(rng.uniform(a, b), p))
def case(cid, vals, order, faces, expect, opts, unit='cm', units=None, out='auto'):
    first = (units or {}).get(order[0], unit); o = SQ[first] if out == 'auto' else out
    ex = {k: str(v / AREA[o]) for k, v in expect.items()}
    cases.append({'container': cid, 'values': vals, 'unit': unit, 'units': units or {}, 'outUnit': out, 'opts': opts, 'faces': faces, 'expect': ex})
def seg(r, f):  # horizontal cylinder: wetted wall angle and end segment
    d = 2 * r * f; th = 2 * acos((r - d) / r); return th, r * r / 2 * (th - sin(th))

# ---- cylinder, vertical
CYL = {'e1': 'bottom', 'e2': 'top', 'shell': 'wall'}
fsets = [dict(e1=True, e2=True, shell=True), dict(e1=True, e2=False, shell=True), dict(e1=False, e2=True, shell=True), dict(e1=False, e2=False, shell=True), dict(e1=True, e2=False, shell=False), dict(e1=False, e2=True, shell=False)]
def cyl_case(orient, fs, thick, given, fill, waste, unit='cm', units=None, out='auto'):
    v = {'r': dec(1, 20), 'h': dec(2, 40)}
    m = lambda k: mpf(v[k]) * LEN[(units or {}).get(k, unit)]
    t = mpf(dec(0.1, 0.9)) * LEN[unit] if thick else mpf(0); tstr = mp.nstr(t / LEN[unit], 12)
    a, b = m('r'), m('h'); n = (1 if fs['e1'] else 0) + (1 if fs['e2'] else 0)
    if thick:
        if given == 'inside': ri, hi, ro, ho = a, b, a + t, b + t * n
        else: ro, ho, ri, hi = a, b, a - t, b - t * n
        if ri <= 0 or hi <= 0: return
    else: ri = ro = a; hi = ho = b
    f = mpf(fill) / 100; w = mpf(waste) / 100
    e = lambda x, on: (pi * x * x if on else 0)
    outside = e(ro, fs['e1']) + e(ro, fs['e2']) + (2 * pi * ro * ho if fs['shell'] else 0)
    inside = e(ri, fs['e1']) + e(ri, fs['e2']) + (2 * pi * ri * hi if fs['shell'] else 0)
    if orient == 'vertical':
        wet = e(ri, fs['e1']) + (2 * pi * ri * f * hi if fs['shell'] else 0) + (e(ri, fs['e2']) if f == 1 else 0)
    else:
        th, sg = seg(ri, f); wet = (sg if fs['e1'] else 0) + (sg if fs['e2'] else 0) + (ri * th * hi if fs['shell'] else 0)
    ex = {'outside': outside, 'inside': inside, 'wetted': wet, 'sheet': outside * (1 + w)}
    if thick:
        rim = (pi * (ro ** 2 - ri ** 2) if not fs['e1'] else 0) + (pi * (ro ** 2 - ri ** 2) if not fs['e2'] else 0); ex['rim'] = rim; ex['boundary'] = outside + inside + rim
    o = {'orient': orient, 'dimsAre': given, 't': tstr if thick else '0', 'tUnit': unit, 'fill': str(fill), 'waste': str(waste)}
    case('cylinder', v, ['r', 'h'], fs, ex, o, unit, units, out)
for orient in ('vertical', 'horizontal'):
    for fs in fsets:
        if orient == 'vertical' or fs['shell']:
            cyl_case(orient, fs, False, 'inside', 100, 0)
            cyl_case(orient, fs, False, 'inside', rng.choice([10, 25, 50, 75, 99.5]), rng.choice([0, 5, 12.5]))
        if fs['shell']:
            for g in ('inside', 'outside'):
                cyl_case(orient, fs, True, g, 100, 0); cyl_case(orient, fs, True, g, rng.choice([20, 60, 90]), rng.choice([0, 8]))
cyl_case('vertical', fsets[1], True, 'inside', 100, 0, unit='m', out='ft2'); cyl_case('vertical', fsets[0], False, 'inside', 100, 0, unit='in', out='m2'); cyl_case('horizontal', fsets[0], False, 'inside', 0.0001 and 1, 0)
# spec section 6, A to C, as plain numbers
for fs, nm in ((fsets[0], 'A'), (fsets[1], 'B'), (fsets[3], 'C')):
    v = {'r': '3', 'h': '10'}; r, h = mpf(3) * LEN['cm'], mpf(10) * LEN['cm']
    ex = {'outside': 2 * pi * r * h + (2 if nm == 'A' else 1 if nm == 'B' else 0) * pi * r * r}
    case('cylinder', v, ['r', 'h'], fs, ex, {'fill': '100', 'waste': '0'})

# ---- rectangular tank
RF = ['bottom', 'top', 'front', 'back', 'left', 'right']
rsets = [dict(zip(RF, [1, 1, 1, 1, 1, 1])), dict(zip(RF, [1, 0, 1, 1, 1, 1])), dict(zip(RF, [0, 0, 1, 1, 1, 1])), dict(zip(RF, [1, 1, 1, 0, 1, 1])), dict(zip(RF, [1, 0, 1, 1, 0, 1]))]
def rect_case(fs, thick, given, fill, waste, unit='cm', units=None, out='auto'):
    v = {'l': dec(2, 40), 'w': dec(2, 30), 'h': dec(2, 40)}
    m = lambda k: mpf(v[k]) * LEN[(units or {}).get(k, unit)]
    t = mpf(dec(0.1, 0.9)) * LEN[unit] if thick else mpf(0); tstr = mp.nstr(t / LEN[unit], 12); n = fs['bottom'] + fs['top']
    l, w, h = m('l'), m('w'), m('h')
    if thick:
        if given == 'inside': li, wi, hi, lo, wo, ho = l, w, h, l + 2 * t, w + 2 * t, h + t * n
        else: lo, wo, ho, li, wi, hi = l, w, h, l - 2 * t, w - 2 * t, h - t * n
        if min(li, wi, hi) <= 0: return
    else: li = lo = l; wi = wo = w; hi = ho = h
    f = mpf(fill) / 100; wst = mpf(waste) / 100
    def tot(L, W, H): return fs['bottom'] * L * W + fs['top'] * L * W + (fs['front'] + fs['back']) * L * H + (fs['left'] + fs['right']) * W * H
    outside, inside = tot(lo, wo, ho), tot(li, wi, hi)
    wet = fs['bottom'] * li * wi + (fs['front'] + fs['back']) * li * f * hi + (fs['left'] + fs['right']) * wi * f * hi + (fs['top'] * li * wi if f == 1 else 0)
    ex = {'outside': outside, 'inside': inside, 'wetted': wet, 'sheet': outside * (1 + wst)}
    if thick:
        rim = (1 - fs['bottom']) * (lo * wo - li * wi) + (1 - fs['top']) * (lo * wo - li * wi); ex['rim'] = rim; ex['boundary'] = outside + inside + rim
    case('rectangular', v, ['l', 'w', 'h'], fs, ex, {'dimsAre': given, 't': tstr if thick else '0', 'tUnit': unit, 'fill': str(fill), 'waste': str(waste)}, unit, units, out)
for fs in rsets:
    rect_case(fs, False, 'inside', 100, 0); rect_case(fs, False, 'inside', rng.choice([15, 50, 80]), rng.choice([0, 10]))
    if fs['front'] and fs['back'] and fs['left'] and fs['right']:
        for g in ('inside', 'outside'): rect_case(fs, True, g, 100, 0); rect_case(fs, True, g, rng.choice([30, 70]), 5)
rect_case(rsets[1], False, 'inside', 100, 0, unit='cm', units={'l': 'm', 'w': 'cm', 'h': 'in'}, out='m2')
for fs, nm in ((rsets[0], 'closed'), (rsets[1], 'open')):  # spec D: 2(lw+lh+wh) and lw+2lh+2wh
    v = {'l': '4', 'w': '3', 'h': '5'}; l, w, h = (mpf(x) * LEN['cm'] for x in (4, 3, 5))
    case('rectangular', v, ['l', 'w', 'h'], fs, {'outside': 2 * (l * w + l * h + w * h) if nm == 'closed' else l * w + 2 * l * h + 2 * w * h}, {'fill': '100', 'waste': '0'})

# ---- cone, frustum, hemisphere (thin wall)
for fs in (dict(shell=True, top=False), dict(shell=True, top=True)):
    for fill in (100, 40, 75):
        v = {'r': dec(1, 15), 'h': dec(2, 30)}; r, h = mpf(v['r']) * LEN['cm'], mpf(v['h']) * LEN['cm']; s = sqrt(r * r + h * h); f = mpf(fill) / 100
        out = pi * r * s + (pi * r * r if fs['top'] else 0); ins = out
        wet = pi * (r * f) * (s * f) + (pi * r * r if fs['top'] and fill == 100 else 0)
        case('cone', v, ['r', 'h'], fs, {'outside': out, 'inside': ins, 'wetted': wet, 'sheet': out * mpf('1.1')}, {'fill': str(fill), 'waste': '10'})
for fs in (dict(shell=True, bottom=True, top=False), dict(shell=True, bottom=True, top=True), dict(shell=True, bottom=False, top=False), dict(shell=True, bottom=False, top=True)):
    for fill in (100, 30, 65):
        v = {'R': dec(4, 15), 'r': dec(1, 12), 'h': dec(2, 30)}; R, r, h = (mpf(v[k]) * LEN['cm'] for k in ('R', 'r', 'h')); s = sqrt((R - r) ** 2 + h * h); f = mpf(fill) / 100
        out = pi * (R + r) * s + (pi * R * R if fs['bottom'] else 0) + (pi * r * r if fs['top'] else 0); rho = R + (r - R) * f
        wet = pi * (R + rho) * s * f + (pi * R * R if fs['bottom'] else 0) + (pi * r * r if fs['top'] and fill == 100 else 0)
        case('frustum', v, ['R', 'r', 'h'], fs, {'outside': out, 'inside': out, 'wetted': wet, 'sheet': out}, {'fill': str(fill), 'waste': '0'})
for fs in (dict(shell=True, top=False), dict(shell=True, top=True)):
    for fill in (100, 20, 50, 90):
        v = {'r': dec(1, 25)}; r = mpf(v['r']) * LEN['cm']; f = mpf(fill) / 100
        out = 2 * pi * r * r + (pi * r * r if fs['top'] else 0); wet = 2 * pi * r * (f * r) + (pi * r * r if fs['top'] and fill == 100 else 0)
        case('hemisphere', v, ['r'], fs, {'outside': out, 'inside': out, 'wetted': wet, 'sheet': out * mpf('1.05')}, {'fill': str(fill), 'waste': '5'})

invalid = [('cylinder', {'r': '3', 'h': '10'}, {'faces': {'e1': False, 'e2': False, 'shell': False}}), ('cylinder', {'r': '-3', 'h': '10'}, {}), ('cylinder', {'r': '3', 'h': '10'}, {'fill': '101'}), ('cylinder', {'r': '3', 'h': '10'}, {'fill': '-1'}),
           ('cylinder', {'r': '3', 'h': '10'}, {'fill': 'abc'}), ('cylinder', {'r': '3', 'h': '10'}, {'waste': '-5'}), ('cylinder', {'r': '3', 'h': '10'}, {'t': '-1'}), ('cylinder', {'r': '3', 'h': '10'}, {'t': 'x'}),
           ('cylinder', {'r': '3', 'h': '10'}, {'t': '3', 'dimsAre': 'outside'}), ('cylinder', {'r': '3', 'h': '10'}, {'t': '1', 'faces': {'e1': True, 'e2': True, 'shell': False}}),
           ('rectangular', {'l': '4', 'w': '3', 'h': '5'}, {'t': '1.5', 'dimsAre': 'outside'}), ('rectangular', {'l': '4', 'w': '3', 'h': '5'}, {'t': '0.5', 'faces': {'bottom': True, 'top': False, 'front': False, 'back': True, 'left': True, 'right': True}}),
           ('cone', {'r': '3', 'h': '4'}, {'t': '1'}), ('frustum', {'R': '3', 'r': '1', 'h': '4'}, {'t': '0.1'}), ('hemisphere', {'r': '3'}, {'t': '0.1'}), ('rectangular', {'l': '4', 'w': '3'}, {}), ('nonsense', {'r': '1'}, {})]
out = {'note': 'Independent reference vectors from tests/gen_surfarea3_vectors.py (mpmath, 40 digits). expect values are in the output unit the case asks for (auto = square of the first length field unit).', 'cases': cases, 'invalid': [{'container': c, 'values': v, 'opts': o} for c, v, o in invalid]}
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'surfarea3_vectors.json'), 'w'), indent=0)
print(len(cases), 'cases,', len(invalid), 'invalid')
