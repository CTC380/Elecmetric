#!/usr/bin/env python3
"""Independent reference vectors for Surface Area Calculator Mode 04 (hollow objects). Writes tests/surfarea4_vectors.json.
Nothing here reads the JavaScript engine. Each case is built from the object's own geometry in mpmath at 40 digits: the pipe from its outside and bore surfaces and ring or capped ends,
the ring from the two faces, edge and bore with holes subtracted, the shell from two spheres, the tubes from four cylinders and four rings, and the box from the solid minus its cavity
(the wall's boundary is found as the outer box surface plus the cavity surface plus the opening rims, computed by subtracting volumes' faces explicitly).
Run: python3 tests/gen_surfarea4_vectors.py"""
import json, random, os
from mpmath import mp, mpf, pi
mp.dps = 40
rng = random.Random(20261129)
LEN = {'mm': mpf('0.001'), 'cm': mpf('0.01'), 'm': mpf(1), 'in': mpf('0.0254'), 'ft': mpf('0.3048')}
AREA = {'mm2': mpf('1e-6'), 'cm2': mpf('1e-4'), 'm2': mpf(1), 'in2': mpf('0.0254') ** 2, 'ft2': mpf('0.3048') ** 2}
SQ = {k: k + '2' for k in LEN}
cases = []
def dec(a, b, p=3): return str(round(rng.uniform(a, b), p))
def add(oid, vals, order, expect, options=None, unit='cm', units=None, out='auto'):
    first = (units or {}).get(order[0], unit); o = SQ[first] if out == 'auto' else out
    cases.append({'object': oid, 'values': vals, 'unit': unit, 'units': units or {}, 'outUnit': out, 'options': options or {}, 'expect': {k: str(v / AREA[o]) for k, v in expect.items()}})
def M(v, units, unit): return lambda k: mpf(v[k]) * LEN[(units or {}).get(k, unit)]

# ---- pipe
for endA in ('open', 'capped'):
    for endB in ('open', 'capped'):
        for mode in ('t', 'r'):
            for _ in range(2):
                R = float(dec(3, 20)); t = round(rng.uniform(0.2, 0.6) * R / 2, 3); L = float(dec(5, 60)) + 2 * t
                v = {'R': str(R), 'L': str(L)}; v['t' if mode == 't' else 'r'] = str(t if mode == 't' else round(R - t, 3))
                g = M(v, None, 'cm'); Rm = g('R'); Lm = g('L'); tm = g('t') if mode == 't' else Rm - g('r'); rm = Rm - tm
                nc = (endA == 'capped') + (endB == 'capped'); no = 2 - nc; bore = Lm - nc * tm
                ext = 2 * pi * Rm * Lm + nc * pi * Rm ** 2; inn = 2 * pi * rm * bore + nc * pi * rm ** 2; ends = no * pi * (Rm ** 2 - rm ** 2)
                add('pipe', v, ['R'], {'external': ext, 'internal': inn, 'ends': ends, 'total': ext + inn + ends} if no else {'external': ext, 'internal': inn, 'total': ext + inn}, {'wall': mode, 'endA': endA, 'endB': endB})
v = {'R': '5', 'r': '4', 'L': '10'}; Rm, rm, Lm = (mpf(x) * LEN['cm'] for x in (5, 4, 10))  # spec section 7 A
add('pipe', v, ['R'], {'external': 2 * pi * Rm * Lm, 'internal': 2 * pi * rm * Lm, 'ends': 2 * pi * (Rm ** 2 - rm ** 2), 'total': 2 * pi * Rm * Lm + 2 * pi * rm * Lm + 2 * pi * (Rm ** 2 - rm ** 2)}, {'wall': 'r'})
Rm, tm, Lm = mpf(3) * LEN['in'], mpf('0.2') * LEN['mm'], mpf('1.5') * LEN['m']; rm = Rm - tm
add('pipe', {'R': '3', 't': '0.2', 'L': '1.5'}, ['R'], {'external': 2 * pi * Rm * Lm, 'internal': 2 * pi * rm * Lm, 'ends': 2 * pi * (Rm ** 2 - rm ** 2), 'total': 2 * pi * Rm * Lm + 2 * pi * rm * Lm + 2 * pi * (Rm ** 2 - rm ** 2)}, {}, units={'R': 'in', 't': 'mm', 'L': 'm'}, out='ft2')

# ---- annular
for n in (0, 0, 4, 6, 12):
    for mode in ('t', 'r'):
        R = float(dec(8, 40)); t = round(rng.uniform(0.3, 0.7) * R, 3); T = float(dec(0.5, 10)); d = round(t * rng.uniform(0.05, 0.3), 3)
        v = {'R': str(R), 'T': str(T), 'n': str(n)}; v['t' if mode == 't' else 'r'] = str(t if mode == 't' else round(R - t, 3))
        if n: v['d'] = str(d)
        g = M(v, None, 'cm'); Rm, Tm = g('R'), g('T'); rm = g('r') if mode == 'r' else Rm - g('t'); dm = g('d') if n else mpf(0)
        face = pi * (Rm ** 2 - rm ** 2) - n * pi * dm ** 2 / 4
        ext = 2 * pi * Rm * Tm; inn = 2 * pi * rm * Tm + n * pi * dm * Tm; ends = 2 * face
        add('annular', v, ['R'], {'external': ext, 'internal': inn, 'ends': ends, 'total': ext + inn + ends}, {'wall': mode})

# ---- sphere
for form in ('full', 'half'):
    for mode in ('t', 'r'):
        for _ in range(3):
            R = float(dec(2, 40)); t = round(rng.uniform(0.05, 0.6) * R, 3); v = {'R': str(R)}; v['t' if mode == 't' else 'r'] = str(t if mode == 't' else round(R - t, 3))
            g = M(v, None, 'cm'); Rm = g('R'); rm = Rm - g('t') if mode == 't' else g('r'); k = 4 if form == 'full' else 2
            ext, inn = k * pi * Rm ** 2, k * pi * rm ** 2; rim = pi * (Rm ** 2 - rm ** 2) if form == 'half' else 0
            ex = {'external': ext, 'internal': inn, 'total': ext + inn + rim}
            if rim: ex['ends'] = rim
            add('sphere', v, ['R'], ex, {'wall': mode, 'form': form})

# ---- concentric tubes
for _ in range(6):
    a = float(dec(2, 20)); t1 = round(rng.uniform(0.05, 0.4) * a, 3); gap = float(dec(0.3, 5)); b = round(a + gap, 3); t2 = float(dec(0.1, 2)); L = float(dec(10, 300))
    v = {'a': str(a), 't1': str(t1), 'b': str(b), 't2': str(t2), 'L': str(L)}; g = M(v, None, 'cm'); am, t1m, bm, t2m, Lm = (g(k) for k in ('a', 't1', 'b', 't2', 'L'))
    r1, R2 = am - t1m, bm + t2m
    tube = 2 * pi * r1 * Lm; ann = 2 * pi * am * Lm + 2 * pi * bm * Lm; ext = 2 * pi * R2 * Lm; ends = 2 * pi * (am ** 2 - r1 ** 2) + 2 * pi * (R2 ** 2 - bm ** 2)
    add('concentric', v, ['a'], {'external': ext, 'internal': tube, 'annulus': ann, 'ends': ends, 'total': tube + ann + ext + ends})

# ---- box (the boundary of the wall = outer solid surface minus openings plus cavity plus rims, built face by face)
def box_case(cfg, unit='cm', units=None, out='auto'):
    l, w, h = float(dec(8, 40)), float(dec(6, 30)), float(dec(5, 30)); t = round(min(l, w, h) * rng.uniform(0.03, 0.15), 3); v = {'l': str(l), 'w': str(w), 'h': str(h), 't': str(t)}
    g = M(v, units, unit); L, W, H, T = g('l'), g('w'), g('h'), g('t'); gone = {'sealed': [], 'top': ['zt'], 'tube-l': ['xl', 'xr'], 'tube-w': ['yf', 'yb'], 'tube-h': ['zb', 'zt']}[cfg]
    cnt = lambda a, b: (0 if a in gone else 1) + (0 if b in gone else 1)
    li, wi, hi = L - T * cnt('xl', 'xr'), W - T * cnt('yf', 'yb'), H - T * cnt('zb', 'zt')
    outer_faces = {'xl': W * H, 'xr': W * H, 'yf': L * H, 'yb': L * H, 'zb': L * W, 'zt': L * W}; inner_faces = {'xl': wi * hi, 'xr': wi * hi, 'yf': li * hi, 'yb': li * hi, 'zb': li * wi, 'zt': li * wi}
    ext = sum(a for k, a in outer_faces.items() if k not in gone); inn = sum(a for k, a in inner_faces.items() if k not in gone); rim = sum(outer_faces[k] - inner_faces[k] for k in gone)
    ex = {'external': ext, 'internal': inn, 'total': ext + inn + rim}
    if gone: ex['ends'] = rim
    add('box', v, ['l'], ex, {'cfg': cfg}, unit, units, out)
for cfg in ('sealed', 'top', 'tube-l', 'tube-w', 'tube-h'):
    for _ in range(3): box_case(cfg)
box_case('top', unit='in', out='m2'); box_case('tube-l', unit='cm', units={'l': 'm', 'w': 'cm', 'h': 'in', 't': 'mm'}, out='ft2')

invalid = [('pipe', {'R': '5', 't': '5', 'L': '10'}, {}), ('pipe', {'R': '5', 'r': '5', 'L': '10'}, {'wall': 'r'}), ('pipe', {'R': '5', 'r': '6', 'L': '10'}, {'wall': 'r'}), ('pipe', {'R': '5', 't': '1', 'L': '1.5'}, {'endA': 'capped', 'endB': 'capped'}),
           ('pipe', {'R': '5', 't': '-1', 'L': '10'}, {}), ('pipe', {'R': '5', 't': '1'}, {}), ('pipe', {'R': 'x', 't': '1', 'L': '10'}, {}), ('annular', {'R': '10', 't': '4', 'T': '2', 'n': '2', 'd': '5'}, {}), ('annular', {'R': '10', 't': '4', 'T': '2', 'n': '-1', 'd': '1'}, {}), ('annular', {'R': '10', 't': '4', 'T': '2', 'n': '2.5', 'd': '1'}, {}),
           ('annular', {'R': '10', 't': '4', 'T': '2', 'n': '3'}, {}), ('annular', {'R': '10', 't': '12', 'T': '2'}, {}), ('sphere', {'R': '5', 't': '5'}, {}), ('sphere', {'R': '5', 'r': '7'}, {'wall': 'r'}), ('concentric', {'a': '5', 't1': '5', 'b': '6', 't2': '1', 'L': '10'}, {}),
           ('concentric', {'a': '5', 't1': '1', 'b': '5', 't2': '1', 'L': '10'}, {}), ('concentric', {'a': '5', 't1': '1', 'b': '4', 't2': '1', 'L': '10'}, {}), ('box', {'l': '10', 'w': '6', 'h': '4', 't': '3'}, {}), ('box', {'l': '10', 'w': '6', 'h': '4', 't': '2.5'}, {'cfg': 'tube-l'}), ('box', {'l': '10', 'w': '6', 'h': '4'}, {}), ('nonsense', {'R': '1'}, {})]
out = {'note': 'Independent reference vectors from tests/gen_surfarea4_vectors.py (mpmath, 40 digits). expect values are in the output unit the case asks for (auto = square of the first length field unit).', 'cases': cases, 'invalid': [{'object': o, 'values': v, 'options': op} for o, v, op in invalid]}
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'surfarea4_vectors.json'), 'w'), indent=0)
print(len(cases), 'cases,', len(invalid), 'invalid')
