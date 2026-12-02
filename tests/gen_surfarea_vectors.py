#!/usr/bin/env python3
"""Independent reference vectors for the Surface Area Calculator (Mode 01). Writes tests/surfarea_vectors.json.
Nothing here reads tools/surfarea_engine.js. Every figure is computed with mpmath at 40 digits from the textbook formula for the solid:
  - the ellipsoid uses the classical incomplete elliptic-integral formula (the engine uses Carlson R_G, so the two routes differ);
  - the irregular tetrahedron is built from COORDINATES, its edges are measured from them, and the faces come from cross products (the engine uses Heron);
  - units come from exact definitions: 1 in = 0.0254 m, 1 ft = 0.3048 m, 1 yd = 0.9144 m, 1 acre = 4046.8564224 m2.
Run: python3 tests/gen_surfarea_vectors.py"""
import json, random, os
from mpmath import mp, mpf, pi, sqrt, sin, cos, tan, acos, ellipe, ellipf, atan
mp.dps = 40
rng = random.Random(20261127)
LEN = {'mm': mpf('0.001'), 'cm': mpf('0.01'), 'm': mpf(1), 'km': mpf(1000), 'in': mpf('0.0254'), 'ft': mpf('0.3048'), 'yd': mpf('0.9144')}
AREA = {'mm2': mpf('1e-6'), 'cm2': mpf('1e-4'), 'm2': mpf(1), 'km2': mpf('1e6'), 'in2': mpf('0.0254') ** 2, 'ft2': mpf('0.3048') ** 2, 'yd2': mpf('0.9144') ** 2, 'acre': mpf('4046.8564224'), 'ha': mpf(10000)}
SQ = {k: k + '2' for k in LEN}
cases = []

def dec(lo, hi, places=3):
    return str(round(rng.uniform(lo, hi), places))

def poly_area(n, a):
    return n * a * a / (4 * tan(pi / n))

def add(shape, vals, expect, units=None, unit='cm', out='auto', options=None):
    """vals: dict of decimal strings; expect: dict of areas in METRES SQUARED keyed total/lateral/curved/base/internal/external/ends"""
    u = units or {}
    first = None
    cases.append({'shape': shape, 'values': vals, 'unit': unit, 'units': u, 'outUnit': out, 'options': options or {}, 'expect': {k: str(v) for k, v in expect.items()}})

def L(vals, units, unit, k):  # length in metres
    return mpf(vals[k]) * LEN[(units or {}).get(k, unit)]

def wk_unit(order, vals, units, unit):
    return (units or {}).get(order[0], unit)

def finish(shape, vals, order, expect_m2, units=None, unit='cm', out='auto', options=None):
    """convert expected from m2 into the output unit the engine will use (auto = square of the first length field's unit)"""
    first = (units or {}).get(order[0], unit)
    o = SQ[first] if out == 'auto' else out
    exp = {k: v / AREA[o] for k, v in expect_m2.items()}
    add(shape, vals, exp, units, unit, out, options)

def M(vals, units, unit):
    return lambda k: mpf(vals[k]) * LEN[(units or {}).get(k, unit)]

# ---- boxes and prisms
for _ in range(4):
    v = {'a': dec(0.2, 50)}; a = M(v, None, 'cm')('a')
    finish('cube', v, ['a'], {'total': 6 * a * a, 'lateral': 4 * a * a, 'base': 2 * a * a})
for _ in range(5):
    v = {'l': dec(0.5, 40), 'w': dec(0.5, 40), 'h': dec(0.5, 40)}; g = M(v, None, 'cm'); l, w, h = g('l'), g('w'), g('h')
    finish('rectangular-prism', v, ['l', 'w', 'h'], {'total': 2 * (l * w + l * h + w * h), 'lateral': 2 * h * (l + w), 'base': 2 * l * w})
for _ in range(4):
    while True:
        s = sorted([float(dec(1, 20)) for _ in range(3)])
        if s[2] < s[0] + s[1] - 0.5: break
    v = {'a': str(s[0]), 'b': str(s[1]), 'c': str(s[2]), 'L': dec(1, 30)}; g = M(v, None, 'cm'); a, b, c, Lg = g('a'), g('b'), g('c'), g('L')
    sp = (a + b + c) / 2; A = sqrt(sp * (sp - a) * (sp - b) * (sp - c))
    finish('triangular-prism', v, ['a', 'b', 'c', 'L'], {'total': 2 * A + (a + b + c) * Lg, 'lateral': (a + b + c) * Lg, 'base': 2 * A})
for sid, n in (('pentagonal-prism', 5), ('hexagonal-prism', 6)):
    for _ in range(3):
        v = {'a': dec(0.5, 20), 'h': dec(0.5, 30)}; g = M(v, None, 'cm'); a, h = g('a'), g('h'); B = poly_area(n, a)
        finish(sid, v, ['a', 'h'], {'total': 2 * B + n * a * h, 'lateral': n * a * h, 'base': 2 * B})
for n in (3, 4, 7, 8, 12, 50, 200):
    v = {'n': str(n), 'a': dec(0.5, 20), 'h': dec(0.5, 30)}; g = M(v, None, 'cm'); a, h = g('a'), g('h'); B = poly_area(n, a)
    finish('regular-prism', v, ['n', 'a', 'h'], {'total': 2 * B + n * a * h, 'lateral': n * a * h, 'base': 2 * B})

# ---- round solids
for _ in range(4):
    v = {'r': dec(0.2, 40)}; r = M(v, None, 'cm')('r')
    finish('sphere', v, ['r'], {'total': 4 * pi * r * r, 'curved': 4 * pi * r * r})
    finish('hemisphere', v, ['r'], {'total': 3 * pi * r * r, 'lateral': 2 * pi * r * r, 'curved': 2 * pi * r * r, 'base': pi * r * r})
for _ in range(5):
    v = {'r': dec(0.2, 30), 'h': dec(0.2, 50)}; g = M(v, None, 'cm'); r, h = g('r'), g('h')
    finish('cylinder', v, ['r', 'h'], {'total': 2 * pi * r * (r + h), 'lateral': 2 * pi * r * h, 'curved': 2 * pi * r * h, 'base': 2 * pi * r * r})
    finish('capsule', v, ['r', 'h'], {'total': 4 * pi * r * r + 2 * pi * r * h, 'curved': 4 * pi * r * r + 2 * pi * r * h})
    s = sqrt(r * r + h * h)
    finish('cone', v, ['r', 'h'], {'total': pi * r * (r + s), 'lateral': pi * r * s, 'curved': pi * r * s, 'base': pi * r * r})
for _ in range(3):  # cone by slant height
    r = float(dec(1, 20)); s = r + float(dec(0.5, 30)); v = {'r': str(r), 's': str(s)}; g = M(v, None, 'cm'); rr, ss = g('r'), g('s')
    finish('cone', v, ['r', 's'], {'total': pi * rr * (rr + ss), 'lateral': pi * rr * ss, 'curved': pi * rr * ss, 'base': pi * rr * rr}, options={'hmode': 'slant'})
for _ in range(5):
    v = {'R': dec(1, 30), 'r': dec(0.5, 30), 'h': dec(0.5, 40)}; g = M(v, None, 'cm'); R, r, h = g('R'), g('r'), g('h'); s = sqrt((R - r) ** 2 + h * h)
    finish('conical-frustum', v, ['R', 'r', 'h'], {'total': pi * (R * R + r * r) + pi * (R + r) * s, 'lateral': pi * (R + r) * s, 'curved': pi * (R + r) * s, 'base': pi * (R * R + r * r)})
for _ in range(2):
    R = float(dec(5, 30)); r = float(dec(1, 4)); s = abs(R - r) + float(dec(1, 20)); v = {'R': str(R), 'r': str(r), 's': str(s)}; g = M(v, None, 'cm'); RR, rr, ss = g('R'), g('r'), g('s')
    finish('conical-frustum', v, ['R', 'r', 's'], {'total': pi * (RR * RR + rr * rr) + pi * (RR + rr) * ss, 'lateral': pi * (RR + rr) * ss, 'curved': pi * (RR + rr) * ss, 'base': pi * (RR * RR + rr * rr)}, options={'hmode': 'slant'})
for _ in range(4):
    v = {'R': dec(2, 30), 'h': dec(0.2, 3)}; g = M(v, None, 'cm'); R, h = g('R'), g('h')
    if h >= 2 * R: continue
    a2 = h * (2 * R - h)
    finish('spherical-cap', v, ['R', 'h'], {'total': 2 * pi * R * h + pi * a2, 'lateral': 2 * pi * R * h, 'curved': 2 * pi * R * h, 'base': pi * a2}, options={'capmode': 'Rh'})
for _ in range(3):
    v = {'a': dec(1, 20), 'h': dec(0.5, 20)}; g = M(v, None, 'cm'); a, h = g('a'), g('h'); R = (a * a + h * h) / (2 * h)
    finish('spherical-cap', v, ['a', 'h'], {'total': 2 * pi * R * h + pi * a * a, 'lateral': 2 * pi * R * h, 'curved': 2 * pi * R * h, 'base': pi * a * a}, options={'capmode': 'ah'})
for size in ('minor', 'major'):
    R = float(dec(5, 20)); a = round(R * rng.uniform(0.3, 0.95), 3); v = {'a': str(a), 'R': str(R)}; g = M(v, None, 'cm'); aa, RR = g('a'), g('R'); d = sqrt(RR * RR - aa * aa); h = RR - d if size == 'minor' else RR + d
    finish('spherical-cap', v, ['a', 'R'], {'total': 2 * pi * RR * h + pi * aa * aa, 'lateral': 2 * pi * RR * h, 'curved': 2 * pi * RR * h, 'base': pi * aa * aa}, options={'capmode': 'aR', 'capsize': size})
for _ in range(4):
    v = {'R': dec(2, 30), 'r': dec(0.2, 1.9)}; g = M(v, None, 'cm'); R, r = g('R'), g('r')
    if r >= R: continue
    finish('torus', v, ['R', 'r'], {'total': 4 * pi * pi * R * r, 'curved': 4 * pi * pi * R * r})

def ellip(a, b, c):
    a, b, c = sorted([a, b, c], reverse=True)
    if a == b == c: return 4 * pi * a * a
    phi = acos(c / a); m = a * a * (b * b - c * c) / (b * b * (a * a - c * c)); sp = sin(phi)
    return 2 * pi * c * c + 2 * pi * a * b / sp * (ellipe(phi, m) * sp * sp + ellipf(phi, m) * cos(phi) ** 2)
def thomsen(a, b, c):
    p = mpf('1.6075'); return 4 * pi * (((a * b) ** p + (a * c) ** p + (b * c) ** p) / 3) ** (1 / p)
shapes = [(3, 2, 1), (5, 5, 2), (2, 7, 7), (10, 4, 4.5), (1, 1, 1), (6, 3, 3), (100, 1, 1), (1, 100, 50), (0.001, 1, 1), (12.5, 7.25, 3.125), (9, 9, 9)]
for t in shapes:
    v = {'a': str(t[0]), 'b': str(t[1]), 'c': str(t[2])}; a, b, c = (mpf(x) * LEN['cm'] for x in t); ex = ellip(a, b, c)
    finish('ellipsoid', v, ['a', 'b', 'c'], {'total': ex, 'curved': ex}, options={'method': 'exact'})
    finish('ellipsoid', v, ['a', 'b', 'c'], {'total': ex, 'curved': ex}, options={'method': 'numeric'}) if max(t) / min(t) < 30 else None
    th = thomsen(a, b, c); finish('ellipsoid', v, ['a', 'b', 'c'], {'total': th, 'curved': th}, options={'method': 'thomsen'})

# ---- pyramids
for _ in range(4):
    v = {'a': dec(1, 30), 'h': dec(0.5, 40)}; g = M(v, None, 'cm'); a, h = g('a'), g('h'); s = sqrt(h * h + a * a / 4)
    finish('square-pyramid', v, ['a', 'h'], {'total': a * a + 2 * a * s, 'lateral': 2 * a * s, 'base': a * a})
for _ in range(2):
    a = float(dec(2, 20)); s = a / 2 + float(dec(0.5, 20)); v = {'a': str(a), 's': str(s)}; g = M(v, None, 'cm'); aa, ss = g('a'), g('s')
    finish('square-pyramid', v, ['a', 's'], {'total': aa * aa + 2 * aa * ss, 'lateral': 2 * aa * ss, 'base': aa * aa}, options={'hmode': 'slant'})
for n in (3, 5, 6, 8, 20, 100):
    v = {'n': str(n), 'a': dec(0.5, 20), 'h': dec(0.5, 30)}; g = M(v, None, 'cm'); a, h = g('a'), g('h'); ap = a / (2 * tan(pi / n)); s = sqrt(h * h + ap * ap)
    finish('regular-pyramid', v, ['n', 'a', 'h'], {'total': n * a * ap / 2 + n * a * s / 2, 'lateral': n * a * s / 2, 'base': n * a * ap / 2})
for n in (3, 6):
    a = float(dec(2, 12)); ap = a / (2 * float(tan(pi / n))); s = ap + float(dec(0.5, 10)); v = {'n': str(n), 'a': str(a), 's': str(s)}; g = M(v, None, 'cm'); aa, ss = g('a'), g('s'); apm = aa / (2 * tan(pi / n))
    finish('regular-pyramid', v, ['n', 'a', 's'], {'total': n * aa * apm / 2 + n * aa * ss / 2, 'lateral': n * aa * ss / 2, 'base': n * aa * apm / 2}, options={'hmode': 'slant'})
def cross(u, w): return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
def sub(p, q): return [p[i] - q[i] for i in range(3)]
def tri(p, q, r):
    c = cross(sub(q, p), sub(r, p)); return sqrt(c[0] ** 2 + c[1] ** 2 + c[2] ** 2) / 2
def dist(p, q): d = sub(p, q); return sqrt(d[0] ** 2 + d[1] ** 2 + d[2] ** 2)
for _ in range(6):
    P = [[mpf(rng.randint(-9, 9)), mpf(rng.randint(-9, 9)), mpf(rng.randint(-9, 9))] for _ in range(4)]
    vol = abs(sum(x * y for x, y in zip(cross(sub(P[1], P[0]), sub(P[2], P[0])), sub(P[3], P[0])))) / 6
    if vol < 5: continue
    names = [('AB', 0, 1), ('AC', 0, 2), ('AD', 0, 3), ('BC', 1, 2), ('BD', 1, 3), ('CD', 2, 3)]
    v = {k: mp.nstr(dist(P[i], P[j]), 25) for k, i, j in names}
    tot = tri(P[0], P[1], P[2]) + tri(P[0], P[1], P[3]) + tri(P[0], P[2], P[3]) + tri(P[1], P[2], P[3])
    finish('triangular-pyramid', v, ['AB'], {'total': tot * LEN['cm'] ** 2})
v = {k: '3' for k in ('AB', 'AC', 'AD', 'BC', 'BD', 'CD')}; finish('triangular-pyramid', v, ['AB'], {'total': 4 * sqrt(3) / 4 * 9 * LEN['cm'] ** 2})

# ---- regular polyhedra
for sid, faces in (('regular-tetrahedron', 4), ('regular-octahedron', 8), ('regular-icosahedron', 20)):
    for _ in range(3):
        v = {'a': dec(0.3, 30)}; a = M(v, None, 'cm')('a'); finish(sid, v, ['a'], {'total': faces * sqrt(3) / 4 * a * a})
for _ in range(3):
    v = {'a': dec(0.3, 30)}; a = M(v, None, 'cm')('a'); finish('regular-dodecahedron', v, ['a'], {'total': 3 * sqrt(25 + 10 * sqrt(5)) * a * a})

# ---- hollow
for _ in range(5):
    v = {'R': dec(3, 30), 'r': dec(0.5, 2.9), 'L': dec(1, 60)}; g = M(v, None, 'cm'); R, r, Lg = g('R'), g('r'), g('L')
    finish('hollow-cylinder', v, ['R', 'r', 'L'], {'total': 2 * pi * R * Lg + 2 * pi * r * Lg + 2 * pi * (R * R - r * r), 'external': 2 * pi * R * Lg, 'internal': 2 * pi * r * Lg, 'ends': 2 * pi * (R * R - r * r)})

# ---- units: mixed units, every length unit, every output unit
mixed = [('rectangular-prism', {'l': '1.5', 'w': '120', 'h': '2.5'}, {'l': 'm', 'w': 'cm', 'h': 'in'}),
         ('cylinder', {'r': '2', 'h': '1500'}, {'r': 'ft', 'h': 'mm'}),
         ('cone', {'r': '1', 'h': '0.003'}, {'r': 'yd', 'h': 'km'}),
         ('conical-frustum', {'R': '10', 'r': '300', 'h': '1'}, {'R': 'in', 'r': 'mm', 'h': 'ft'})]
for sid, vals, units in mixed:
    g = M(vals, units, 'cm')
    if sid == 'rectangular-prism': l, w, h = g('l'), g('w'), g('h'); exp = {'total': 2 * (l * w + l * h + w * h), 'lateral': 2 * h * (l + w), 'base': 2 * l * w}
    elif sid == 'cylinder': r, h = g('r'), g('h'); exp = {'total': 2 * pi * r * (r + h), 'lateral': 2 * pi * r * h, 'curved': 2 * pi * r * h, 'base': 2 * pi * r * r}
    elif sid == 'cone': r, h = g('r'), g('h'); s = sqrt(r * r + h * h); exp = {'total': pi * r * (r + s), 'lateral': pi * r * s, 'curved': pi * r * s, 'base': pi * r * r}
    else: R, r, h = g('R'), g('r'), g('h'); s = sqrt((R - r) ** 2 + h * h); exp = {'total': pi * (R * R + r * r) + pi * (R + r) * s, 'lateral': pi * (R + r) * s, 'curved': pi * (R + r) * s, 'base': pi * (R * R + r * r)}
    finish(sid, vals, list(vals.keys()), exp, units=units)
    for o in ('mm2', 'cm2', 'm2', 'km2', 'in2', 'ft2', 'yd2', 'acre', 'ha'):
        finish(sid, vals, list(vals.keys()), exp, units=units, out=o)
for lu in LEN:
    v = {'r': '7.25', 'h': '13.5'}; r = mpf('7.25') * LEN[lu]; h = mpf('13.5') * LEN[lu]
    finish('cylinder', v, ['r', 'h'], {'total': 2 * pi * r * (r + h)}, unit=lu)
# extremes
for sid, v, exp in (('sphere', {'r': '1e-9'}, 4 * pi * mpf('1e-9') ** 2 * LEN['cm'] ** 2), ('sphere', {'r': '1e9'}, 4 * pi * mpf('1e9') ** 2 * LEN['cm'] ** 2), ('cube', {'a': '1e-6'}, 6 * mpf('1e-6') ** 2 * LEN['cm'] ** 2), ('cube', {'a': '1e8'}, 6 * mpf('1e8') ** 2 * LEN['cm'] ** 2)):
    finish(sid, v, list(v.keys()), {'total': exp})

# ---- invalid input: the engine must refuse
invalid = [('cube', {'a': '-1'}), ('cube', {'a': '0'}), ('cube', {'a': ''}), ('cube', {'a': 'abc'}), ('cube', {'a': '1e400'}), ('sphere', {'r': '-5'}), ('cylinder', {'r': '3', 'h': '-10'}), ('cylinder', {'r': '0', 'h': '10'}),
           ('regular-prism', {'n': '2', 'a': '1', 'h': '1'}), ('regular-prism', {'n': '5.5', 'a': '1', 'h': '1'}), ('regular-prism', {'n': '201', 'a': '1', 'h': '1'}), ('triangular-prism', {'a': '1', 'b': '2', 'c': '3', 'L': '1'}), ('triangular-prism', {'a': '1', 'b': '1', 'c': '5', 'L': '1'}),
           ('torus', {'R': '1', 'r': '2'}), ('torus', {'R': '2', 'r': '2'}), ('hollow-cylinder', {'R': '3', 'r': '4', 'L': '5'}), ('hollow-cylinder', {'R': '3', 'r': '3', 'L': '5'}),
           ('triangular-pyramid', {'AB': '1', 'AC': '1', 'AD': '1', 'BC': '1', 'BD': '1', 'CD': '5'}), ('triangular-pyramid', {'AB': '1', 'AC': '1.4142135623731', 'AD': '1', 'BC': '1', 'BD': '1.4142135623731', 'CD': '1'}),
           ('rectangular-prism', {'l': '3', 'w': '4'})]
bad = [{'shape': s, 'values': v} for s, v in invalid]
bad.append({'shape': 'cone', 'values': {'r': '5', 's': '4'}, 'options': {'hmode': 'slant'}})
bad.append({'shape': 'spherical-cap', 'values': {'R': '5', 'h': '10'}, 'options': {'capmode': 'Rh'}})
bad.append({'shape': 'spherical-cap', 'values': {'a': '6', 'R': '5'}, 'options': {'capmode': 'aR'}})
bad.append({'shape': 'square-pyramid', 'values': {'a': '10', 's': '4'}, 'options': {'hmode': 'slant'}})
bad.append({'shape': 'conical-frustum', 'values': {'R': '5', 'r': '1', 's': '3'}, 'options': {'hmode': 'slant'}})
out = {'note': 'Independent reference vectors from tests/gen_surfarea_vectors.py (mpmath, 40 digits). expect values are in the output unit the case asks for (auto = square of the first length field unit).', 'cases': cases, 'invalid': bad}
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'surfarea_vectors.json'), 'w') as f: json.dump(out, f, indent=0)
print(len(cases), 'cases,', len(bad), 'invalid')
