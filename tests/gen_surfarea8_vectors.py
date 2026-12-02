#!/usr/bin/env python3
"""Independent reference vectors for Surface Area Calculator Mode 08 (engineering surface analysis). Writes tests/surfarea8_vectors.json.
Nothing here reads the JavaScript engine. Every template is rebuilt in mpmath at 40 digits from its stated geometric model, with the lengths and areas in metres first and converted to the
output unit last: tank (walls, cover, optional bottom, radiator panels, conservator), enclosure (six faces, mounting, openings, sheet allowance, mass), vessel (curved, ends, floor, insulation
cladding), cable (concentric-lay diameter (2k+1)d, metal area, envelope and wire surfaces), foundation (top, sides above ground, wall side) and tube bundle (outer, inner, shell).
Run: python3 tests/gen_surfarea8_vectors.py"""
import json, random, os
from mpmath import mp, mpf, pi
mp.dps = 40
rng = random.Random(20261203)
LEN = {'mm': mpf('0.001'), 'cm': mpf('0.01'), 'm': mpf(1), 'in': mpf('0.0254'), 'ft': mpf('0.3048')}
AREA = {'mm2': mpf('1e-6'), 'cm2': mpf('1e-4'), 'm2': mpf(1), 'in2': mpf('0.0254') ** 2, 'ft2': mpf('0.3048') ** 2}
SQ = {k: k + '2' for k in LEN}
RHO = {'steel': 7850, 'stainless': 7930, 'aluminium': 2700, 'copper': 8960, 'brass': 8500}
cases = []
def dec(a, b, p=3): return str(round(rng.uniform(a, b), p))
def add(tid, vals, ex, unit='cm', out='auto', options=None, extra=None):
    o = SQ[unit] if out == 'auto' else out; row = {'template': tid, 'values': vals, 'unit': unit, 'outUnit': out, 'options': options or {}}
    row.update(extra or {}); row['expect'] = {k: (str(v / AREA[o]) if k not in ('mass', 'csamm', 'diam', 'diamo', 'fill', 'rho') else str(v)) for k, v in ex.items()}; cases.append(row)
# ---- tank
for _ in range(14):
    unit = rng.choice(['cm', 'm', 'in', 'mm']); L = LEN[unit]; sc = {'cm': 1, 'm': 0.01, 'in': 0.4, 'mm': 10}[unit]
    v = {'l': dec(100, 300) if False else str(round(rng.uniform(100, 300) * sc, 3)), 'w': str(round(rng.uniform(60, 160) * sc, 3)), 'h': str(round(rng.uniform(80, 220) * sc, 3))}
    bottom = rng.choice(['no', 'yes']); cons = rng.choice(['no', 'yes']); n = rng.choice([0, 0, 6, 12, 24]); opt = {'bottom': bottom, 'cons': cons}
    v['n'] = str(n)
    if n: v.update({'pw': str(round(rng.uniform(40, 80) * sc, 3)), 'ph': str(round(rng.uniform(80, 160) * sc, 3)), 'pt': str(round(rng.uniform(2, 8) * sc, 3))})
    if cons == 'yes': v.update({'rc': str(round(rng.uniform(15, 40) * sc, 3)), 'lc': str(round(rng.uniform(80, 200) * sc, 3))})
    g = lambda k: mpf(v[k]) * L; l, w, h = g('l'), g('w'), g('h'); walls = 2 * h * (l + w); cover = l * w; bot = l * w if bottom == 'yes' else 0
    rad = n * (2 * g('pw') * g('ph') + 2 * (g('pw') + g('ph')) * g('pt')) if n else mpf(0); con = (2 * pi * g('rc') * g('lc') + 2 * pi * g('rc') ** 2) if cons == 'yes' else mpf(0)
    ex = {'coat': walls + cover + bot + rad + con, 'body': walls + cover + bot}
    if rad: ex['rad'] = rad
    if con: ex['cons'] = con
    add('tank', v, ex, unit, rng.choice(['auto', 'auto', 'm2', 'ft2']), opt)
# ---- enclosure
MOUNT = {'floor': [0], 'floorwall': [0, 3], 'hung': [3], 'hood': [], 'free': []}
for mount in MOUNT:
    for sides in ('out', 'both'):
        for _ in range(2):
            unit = rng.choice(['cm', 'mm', 'in', 'm']); sc = {'cm': 1, 'm': 0.01, 'in': 0.4, 'mm': 10}[unit]; L = LEN[unit]
            v = {'l': str(round(rng.uniform(40, 120) * sc, 3)), 'w': str(round(rng.uniform(30, 80) * sc, 3)), 'h': str(round(rng.uniform(50, 200) * sc, 3))}
            use_cut = rng.random() < .6; use_t = rng.random() < .7
            if use_cut: v['cut'] = str(round(rng.uniform(10, 300) * sc * sc, 3))
            allow = rng.choice([0, 5, 10, 15]);
            if allow: v['allow'] = str(allow)
            tunit = rng.choice(['mm', 'mm', 'in', 'cm']); mat = rng.choice(list(RHO)); extra = {'tUnit': tunit, 'material': mat}
            if use_t: v['t'] = {'mm': dec(0.8, 4), 'in': dec(0.03, 0.15), 'cm': dec(0.08, 0.4)}[tunit]
            g = lambda k: mpf(v[k]) * L; l, w, h = g('l'), g('w'), g('h'); faces = [l * w, l * w, l * h, l * h, w * h, w * h]; present = [1, 2, 3, 4, 5] if mount == 'hood' else [0, 1, 2, 3, 4, 5]
            exposed = sum(faces[i] for i in present if i not in MOUNT[mount]); sheet0 = sum(faces[i] for i in present); cut = mpf(v.get('cut', '0')) * L * L; net = exposed - cut; coat = net * (2 if sides == 'both' else 1)
            sheet = sheet0 * (1 + mpf(allow) / 100); ex = {'coat': coat, 'exposed': exposed, 'sheet': sheet, 'faces': sheet0}
            if use_cut: ex['cut'] = cut
            if use_t: ex['mass'] = sheet * mpf(v['t']) * LEN[tunit] * RHO[mat]
            add('enclosure', v, ex, unit, 'auto', {'mount': mount, 'sides': sides}, extra)
# custom density
v = {'l': '100', 'w': '50', 'h': '60', 't': '3', 'allow': '10'}; l, w, h = (mpf(x) * LEN['cm'] for x in (100, 50, 60)); sheet0 = 2 * l * w + 2 * l * h + 2 * w * h
add('enclosure', v, {'coat': sheet0, 'exposed': sheet0, 'sheet': sheet0 * mpf('1.1'), 'faces': sheet0, 'mass': sheet0 * mpf('1.1') * mpf('0.003') * 2500}, 'cm', 'auto', {'mount': 'free'}, {'tUnit': 'mm', 'material': 'custom', 'density': '2500'})
# ---- vessel
for orient in ('vertical', 'horizontal'):
    for ends in ('both', 'one', 'none'):
        for foot in ('free', 'floor'):
            for _ in range(2):
                unit = rng.choice(['cm', 'm', 'in']); sc = {'cm': 1, 'm': 0.01, 'in': 0.4}[unit]; L = LEN[unit]; v = {'r': str(round(rng.uniform(20, 90) * sc, 3)), 'h': str(round(rng.uniform(60, 300) * sc, 3))}
                ti = rng.random() < .5
                if ti: v['ti'] = str(round(rng.uniform(2, 10) * sc, 3))
                r, h = mpf(v['r']) * L, mpf(v['h']) * L; en = {'both': 2, 'one': 1, 'none': 0}[ends]; hid = 1 if (foot == 'floor' and orient == 'vertical' and en > 0) else 0; curved = 2 * pi * r * h; disc = pi * r * r
                coat = curved + (en - hid) * disc; ex = {'coat': coat, 'curved': curved, 'exposed': coat}
                if en: ex['ends'] = (en - hid) * disc
                if ti: R2 = r + mpf(v['ti']) * L; clad = 2 * pi * R2 * h + (en - hid) * pi * R2 ** 2; ex['clad'] = clad; ex['exposed'] = clad
                add('vessel', v, ex, unit, 'auto', {'orient': orient, 'ends': ends, 'foot': foot})
# ---- cable
KMAP = {1: 0, 7: 1, 19: 2, 37: 3, 61: 4, 91: 5}
for n in KMAP:
    for _ in range(3):
        unit = rng.choice(['mm', 'cm', 'm', 'in']); sc = {'mm': 1, 'cm': 0.1, 'm': 0.001, 'in': 0.04}[unit]; L = LEN[unit]; v = {'ds': str(round(rng.uniform(0.5, 3) * sc, 4)), 'L': str(round(rng.uniform(1000, 100000) * sc, 3))}
        ti = rng.random() < .5
        if ti: v['ti'] = str(round(rng.uniform(0.3, 2) * sc, 4))
        d, Lc = mpf(v['ds']) * L, mpf(v['L']) * L; D = (2 * KMAP[n] + 1) * d; csa = n * pi * d * d / 4; env = pi * D * Lc; strand = n * pi * d * Lc
        ex = {'csa': csa, 'csamm': csa * mpf(10) ** 6, 'env': env, 'strand': strand, 'diam': D / L, 'fill': 100 * csa / (pi * D * D / 4)}; coat = env
        if ti: Di = D + 2 * mpf(v['ti']) * L; coat = pi * Di * Lc; ex['diamo'] = Di / L
        ex['coat'] = coat; add('cable', v, ex, unit, 'auto', {'n': str(n)})
# ---- foundation
for wall in ('no', 'wall'):
    for _ in range(5):
        unit = rng.choice(['cm', 'm', 'in', 'mm']); sc = {'cm': 1, 'm': 0.01, 'in': 0.4, 'mm': 10}[unit]; L = LEN[unit]; v = {'l': str(round(rng.uniform(100, 300) * sc, 3)), 'w': str(round(rng.uniform(60, 150) * sc, 3)), 'h': str(round(rng.uniform(60, 120) * sc, 3))}
        v['e'] = str(round(float(v['h']) * rng.uniform(0, 0.7), 3)) if rng.random() < .8 else ''
        l, w, h = (mpf(v[k]) * L for k in ('l', 'w', 'h')); e = mpf(v['e']) * L if v['e'] else mpf(0); he = h - e; top = l * w; sides = 2 * (l + w) * he; ws = l * he if wall == 'wall' else 0
        add('foundation', v, {'coat': top + sides - ws, 'top': top, 'sides': sides - ws, 'form': 2 * (l + w) * h}, unit, 'auto', {'wall': wall})
# ---- tube bundle
for _ in range(10):
    unit = rng.choice(['mm', 'cm', 'm', 'in']); sc = {'mm': 10, 'cm': 1, 'm': 0.01, 'in': 0.4}[unit]; L = LEN[unit]; do = round(rng.uniform(1.5, 3.5) * sc, 4); n = rng.randint(1, 300); Ds = round(float(((n * do * do) / 0.85) ** 0.5) * 1.0 + 0.001, 4)
    v = {'n': str(n), 'do': str(do), 'tw': str(round(do * rng.uniform(0.05, 0.2), 4)), 'L': str(round(rng.uniform(100, 500) * sc, 3)), 'Ds': str(Ds)}
    if rng.random() < .5: v['Ls'] = str(round(rng.uniform(100, 500) * sc, 3))
    g = lambda k: mpf(v[k]) * L; dO, tw, Lt, DS = g('do'), g('tw'), g('L'), g('Ds'); Ls = g('Ls') if 'Ls' in v else Lt; di = dO - 2 * tw
    add('bundle', v, {'outer': n * pi * dO * Lt, 'inner': n * pi * di * Lt, 'coat': pi * DS * Ls, 'per': pi * dO * Lt}, unit)
inv = [('tank', {'l': '0', 'w': '1', 'h': '1'}, {}), ('tank', {'l': '-1', 'w': '1', 'h': '1'}, {}), ('tank', {'l': 'x', 'w': '1', 'h': '1'}, {}), ('tank', {'l': '100', 'w': '50'}, {}), ('tank', {'l': '100', 'w': '50', 'h': '80', 'n': '4'}, {}), ('tank', {'l': '100', 'w': '50', 'h': '80', 'n': '-1'}, {}), ('tank', {'l': '100', 'w': '50', 'h': '80', 'n': '2.5'}, {}),
       ('tank', {'l': '100', 'w': '50', 'h': '80'}, {'options': {'cons': 'yes'}}), ('enclosure', {'l': '80', 'w': '40', 'h': '100', 'cut': '99999'}, {}), ('enclosure', {'l': '80', 'w': '40', 'h': '100', 'cut': '-1'}, {}), ('enclosure', {'l': '80', 'w': '40', 'h': '100', 't': '-2'}, {}), ('enclosure', {'l': '80', 'w': '40', 'h': '100', 'allow': '-5'}, {}),
       ('enclosure', {'l': '80', 'w': '40', 'h': '100', 't': '2'}, {'material': 'custom'}), ('enclosure', {'l': '80', 'w': '40', 'h': '100', 't': '2'}, {'material': 'custom', 'density': '-5'}), ('vessel', {'r': '0', 'h': '10'}, {}), ('vessel', {'r': '5'}, {}), ('vessel', {'r': '5', 'h': '10', 'ti': '-1'}, {}),
       ('cable', {'ds': '0', 'L': '10'}, {}), ('cable', {'ds': '2'}, {}), ('cable', {'ds': '2', 'L': '10', 'ti': 'x'}, {}), ('foundation', {'l': '200', 'w': '100', 'h': '80', 'e': '80'}, {}), ('foundation', {'l': '200', 'w': '100', 'h': '80', 'e': '90'}, {}), ('foundation', {'l': '200', 'w': '100', 'h': '80', 'e': '-1'}, {}),
       ('bundle', {'n': '0', 'do': '2', 'tw': '0.2', 'L': '300', 'Ds': '30'}, {}), ('bundle', {'n': '2.5', 'do': '2', 'tw': '0.2', 'L': '300', 'Ds': '30'}, {}), ('bundle', {'n': '10', 'do': '2', 'tw': '1', 'L': '300', 'Ds': '30'}, {}), ('bundle', {'n': '10', 'do': '2', 'tw': '1.2', 'L': '300', 'Ds': '30'}, {}), ('bundle', {'n': '500', 'do': '2', 'tw': '0.2', 'L': '300', 'Ds': '30'}, {}), ('nonsense', {'l': '1'}, {})]
out = {'note': 'Independent reference vectors from tests/gen_surfarea8_vectors.py (mpmath, 40 digits). Areas in the output unit asked for (auto = square of the unit); mass in kg; diameters in the length unit.', 'cases': cases, 'invalid': [{'template': t, 'values': v, 'extra': e} for t, v, e in inv]}
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'surfarea8_vectors.json'), 'w'), indent=0)
print(len(cases), 'cases,', len(inv), 'invalid')
