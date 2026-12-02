#!/usr/bin/env python3
"""Independent reference vectors for Surface Area Calculator Mode 06 (coating and material). Writes tests/surfarea6_vectors.json.
Nothing here reads the JavaScript engine. Areas are built from the textbook formula of each line type in mpmath at 40 digits (the engine uses its Mode 01 solid engine); the paint, powder and
sheet quantities are written out step by step: area x coats / coverage, / efficiency, x (1 + wastage); whole containers and whole rolls by ceiling.  Run: python3 tests/gen_surfarea6_vectors.py"""
import json, random, os, math
from mpmath import mp, mpf, pi, sqrt
mp.dps = 40
rng = random.Random(20261201)
LEN = {'mm': mpf('0.001'), 'cm': mpf('0.01'), 'm': mpf(1), 'in': mpf('0.0254'), 'ft': mpf('0.3048'), 'yd': mpf('0.9144')}
AREA = {'m2': mpf(1), 'cm2': mpf('1e-4'), 'mm2': mpf('1e-6'), 'ft2': mpf('0.3048') ** 2, 'in2': mpf('0.0254') ** 2, 'yd2': mpf('0.9144') ** 2}
COV = {'m2/L': (1, 1), 'ft2/L': (mpf('0.3048') ** 2, 1), 'm2/gal': (1, mpf('3.785411784')), 'ft2/gal': (mpf('0.3048') ** 2, mpf('3.785411784')), 'm2/kg': (1, 1), 'ft2/kg': (mpf('0.3048') ** 2, 1), 'm2/lb': (1, mpf('0.45359237')), 'ft2/lb': (mpf('0.3048') ** 2, mpf('0.45359237'))}
PER = {'L': mpf(1), 'gal': mpf('3.785411784'), 'kg': mpf(1), 'lb': mpf('0.45359237')}
def dec(a, b, p=3): return str(round(rng.uniform(a, b), p))
cases = []
def line_case(kind):
    unit = rng.choice(['cm', 'm', 'in', 'ft', 'mm']); L = LEN[unit]; qty = rng.choice([1, 1, 2, 3, 5])
    if kind == 'area':
        au = rng.choice(list(AREA)); v = {'a': dec(1, 500)}; return {'type': 'area', 'areaUnit': au, 'values': v, 'qty': str(qty)}, mpf(v['a']) * AREA[au] * qty
    if kind == 'panel':
        v = {'l': dec(1, 300), 'w': dec(1, 200)}; sides = rng.choice(['1', '2']); return {'type': 'panel', 'unit': unit, 'values': v, 'opt': sides, 'qty': str(qty)}, mpf(v['l']) * mpf(v['w']) * L * L * int(sides) * qty
    if kind == 'cyl':
        v = {'r': dec(1, 100), 'h': dec(1, 400)}; o = rng.choice(['curved', 'curved1', 'curved2', 'ends']); r, h = mpf(v['r']) * L, mpf(v['h']) * L; a = {'curved': 2 * pi * r * h, 'curved1': 2 * pi * r * h + pi * r * r, 'curved2': 2 * pi * r * h + 2 * pi * r * r, 'ends': 2 * pi * r * r}[o]
        return {'type': 'cyl', 'unit': unit, 'values': v, 'opt': o, 'qty': str(qty)}, a * qty
    if kind == 'box':
        v = {'l': dec(1, 300), 'w': dec(1, 200), 'h': dec(1, 200)}; o = rng.choice(['all', 'nobottom', 'walls', 'topbottom']); l, w, h = (mpf(v[k]) * L for k in ('l', 'w', 'h'))
        a = {'all': 2 * (l * w + l * h + w * h), 'nobottom': l * w + 2 * l * h + 2 * w * h, 'walls': 2 * h * (l + w), 'topbottom': 2 * l * w}[o]; return {'type': 'box', 'unit': unit, 'values': v, 'opt': o, 'qty': str(qty)}, a * qty
    if kind == 'sphere':
        v = {'r': dec(1, 100)}; r = mpf(v['r']) * L; return {'type': 'sphere', 'unit': unit, 'values': v, 'qty': str(qty)}, 4 * pi * r * r * qty
    if kind == 'cone':
        v = {'r': dec(1, 100), 'h': dec(1, 200)}; o = rng.choice(['lateral', 'total']); r, h = mpf(v['r']) * L, mpf(v['h']) * L; lat = pi * r * sqrt(r * r + h * h); return {'type': 'cone', 'unit': unit, 'values': v, 'opt': o, 'qty': str(qty)}, (lat if o == 'lateral' else lat + pi * r * r) * qty
    v = {'r': dec(1, 100)}; o = rng.choice(['curved', 'total']); r = mpf(v['r']) * L; return {'type': 'hemi', 'unit': unit, 'values': v, 'opt': o, 'qty': str(qty)}, (2 * pi * r * r if o == 'curved' else 3 * pi * r * r) * qty
KINDS = ['area', 'panel', 'cyl', 'box', 'sphere', 'cone', 'hemi']
def lines():
    n = rng.randint(1, 4); out = []; tot = mpf(0)
    for _ in range(n): l, a = line_case(rng.choice(KINDS)); out.append(l); tot += a
    return out, tot
def case(app, ls, gross, p, deduct=None, expect=None):
    ded = mpf(0)
    if deduct: ded = mpf(deduct['value']) * AREA[deduct['unit']]
    A = gross - ded
    cases.append({'cfg': {'app': app, 'lines': ls, 'deduct': deduct, 'p': p}, 'expect': {k: str(v) for k, v in expect(A).items()}, 'gross': str(gross), 'ded': str(ded)})
def liquid_powder(app, kind):
    ls, gross = lines(); ded = None
    if rng.random() < .4: ded = {'value': dec(0.05, 0.5) if False else '0.01', 'unit': 'm2'}
    coats = rng.choice([1, 2, 3, 4]); eff = rng.choice([100, 100, 85, 65, 50]); waste = rng.choice([0, 5, 10, 12.5]); method = rng.choice(['rate', 'film'])
    unit = rng.choice(['m2/L', 'ft2/L', 'm2/gal', 'ft2/gal']) if kind == 'liquid' else rng.choice(['m2/kg', 'ft2/kg', 'm2/lb', 'ft2/lb'])
    q = rng.choice(['L', 'gal']) if kind == 'liquid' else rng.choice(['kg', 'lb'])
    p = {'coats': str(coats), 'eff': str(eff), 'waste': str(waste), 'method': method, 'covUnit': unit, 'qtyUnit': q}
    if method == 'rate': p['cov'] = dec(2, 30)
    elif kind == 'liquid': p['vs'] = str(rng.choice([40, 55, 60, 75, 100])); p['dft'] = str(rng.choice([25, 40, 50, 80, 120]))
    else: p['dft'] = str(rng.choice([50, 60, 80, 100])); p['density'] = rng.choice(['1.4', '1.5', '1.6'])
    pack = rng.choice([None, '5', '20', '1.5']);
    if pack: p['pack'] = pack; p['price'] = rng.choice([None, '30', '12.5']) or ''
    if p.get('price') == '': del p['price']
    def exp(A):
        covU = COV[unit]
        if method == 'rate': covBase = mpf(p['cov']) * covU[0] / covU[1]
        elif kind == 'liquid': covBase = 10 * mpf(p['vs']) / mpf(p['dft'])
        else: covBase = 1000 / (mpf(p['dft']) * mpf(p['density']))
        base = A * coats / covBase; after = base / (mpf(eff) / 100); fin = after * (1 + mpf(str(waste)) / 100); per = PER[q]
        e = {'area': A, 'theoretical': base / per, 'afterEfficiency': after / per, 'quantity': fin / per, 'covBase': covBase}
        if pack:
            n = math.ceil(float(fin / per / mpf(pack)) - 1e-9); e['packs'] = mpf(n)
            if 'price' in p: e['cost'] = n * mpf(p['price'])
        return e
    case(app, ls, gross, p, ded, exp)
for _ in range(14): liquid_powder('paint', 'liquid')
for _ in range(6): liquid_powder('protective', 'liquid')
for _ in range(10): liquid_powder('powder', 'powder')
def sheet(app):
    ls, gross = lines(); layers = rng.choice([1, 1, 2, 3]); waste = rng.choice([0, 5, 10, 15]); pu = rng.choice(['m', 'cm', 'ft', 'in', 'mm']); pw, pl = dec(0.2, 3), dec(2, 30)
    if pu in ('cm', 'in', 'mm'): pw, pl = dec(20, 150), dec(300, 3000)
    p = {'layers': str(layers), 'waste': str(waste), 'pieceW': pw, 'pieceL': pl, 'pieceUnit': pu}
    price = rng.choice([None, '8', '45.5'])
    if price: p['price'] = price
    def exp(A):
        need = A * layers * (1 + mpf(waste) / 100); pa = mpf(pw) * mpf(pl) * LEN[pu] ** 2; n = math.ceil(float(need / pa) - 1e-9); e = {'area': A, 'areaNeeded': need, 'pieceArea': pa, 'pieces': mpf(n)}
        if price: e['cost'] = n * mpf(price)
        return e
    case(app, ls, gross, p, None, exp)
for app in ('film', 'insulation', 'wrap', 'sheet', 'packaging'):
    for _ in range(3): sheet(app)
# the spec example (section 9 A) and exact boundaries
case('paint', [{'type': 'area', 'areaUnit': 'm2', 'values': {'a': '100'}}], mpf(100), {'coats': '2', 'cov': '10', 'covUnit': 'm2/L'}, None, lambda A: {'quantity': A * 2 / 10, 'area': A})
case('paint', [{'type': 'area', 'areaUnit': 'm2', 'values': {'a': '100'}}], mpf(100), {'coats': '2', 'cov': '10', 'covUnit': 'm2/L', 'eff': '80', 'waste': '10', 'pack': '5'}, None, lambda A: {'quantity': A * 2 / 10 / mpf('0.8') * mpf('1.1'), 'packs': mpf(math.ceil(27.5 / 5)), 'area': A})
case('insulation', [{'type': 'area', 'areaUnit': 'm2', 'values': {'a': '20'}}], mpf(20), {'layers': '1', 'waste': '0', 'pieceW': '1', 'pieceL': '10', 'pieceUnit': 'm'}, None, lambda A: {'pieces': mpf(2), 'areaNeeded': A})
case('paint', [{'type': 'area', 'areaUnit': 'm2', 'values': {'a': '100'}}], mpf(100), {'coats': '1', 'cov': '10', 'covUnit': 'm2/L', 'pack': '10'}, None, lambda A: {'packs': mpf(1), 'quantity': mpf(10)})
case('paint', [{'type': 'area', 'areaUnit': 'm2', 'values': {'a': '100'}}], mpf(100), {'coats': '1', 'cov': '10', 'covUnit': 'm2/L', 'pack': '9.99'}, None, lambda A: {'packs': mpf(2), 'quantity': mpf(10)})
case('paint', [{'type': 'area', 'areaUnit': 'm2', 'values': {'a': '100'}}], mpf(100), {'coats': '1', 'cov': '10', 'covUnit': 'm2/L'}, {'value': '30', 'unit': 'm2'}, lambda A: {'area': mpf(70), 'quantity': mpf(7)})
bad = lambda cfg: {'cfg': cfg}
A100 = [{'type': 'area', 'areaUnit': 'm2', 'values': {'a': '100'}}]
invalid = [{'app': 'paint', 'lines': [], 'p': {'cov': '10'}}, {'app': 'paint', 'lines': A100, 'p': {}}, {'app': 'paint', 'lines': A100, 'p': {'cov': '0'}}, {'app': 'paint', 'lines': A100, 'p': {'cov': '-5'}}, {'app': 'paint', 'lines': A100, 'p': {'cov': 'x'}},
           {'app': 'paint', 'lines': A100, 'p': {'cov': '10', 'coats': '0'}}, {'app': 'paint', 'lines': A100, 'p': {'cov': '10', 'coats': '1.5'}}, {'app': 'paint', 'lines': A100, 'p': {'cov': '10', 'eff': '0'}}, {'app': 'paint', 'lines': A100, 'p': {'cov': '10', 'eff': '120'}},
           {'app': 'paint', 'lines': A100, 'p': {'cov': '10', 'waste': '-1'}}, {'app': 'paint', 'lines': A100, 'p': {'cov': '10', 'covUnit': 'm2/kg'}}, {'app': 'powder', 'lines': A100, 'p': {'cov': '10', 'covUnit': 'm2/L'}}, {'app': 'paint', 'lines': A100, 'deduct': {'value': '100', 'unit': 'm2'}, 'p': {'cov': '10'}},
           {'app': 'paint', 'lines': A100, 'deduct': {'value': '200', 'unit': 'm2'}, 'p': {'cov': '10'}}, {'app': 'paint', 'lines': A100, 'deduct': {'value': '-1', 'unit': 'm2'}, 'p': {'cov': '10'}}, {'app': 'paint', 'lines': A100, 'p': {'method': 'film', 'vs': '120', 'dft': '50'}}, {'app': 'paint', 'lines': A100, 'p': {'method': 'film', 'vs': '60'}},
           {'app': 'powder', 'lines': A100, 'p': {'method': 'film', 'dft': '80'}}, {'app': 'paint', 'lines': A100, 'p': {'cov': '10', 'pack': '0'}}, {'app': 'paint', 'lines': A100, 'p': {'cov': '10', 'pack': '5', 'price': '-3'}}, {'app': 'insulation', 'lines': A100, 'p': {'layers': '0'}}, {'app': 'insulation', 'lines': A100, 'p': {'pieceW': '1'}},
           {'app': 'insulation', 'lines': A100, 'p': {'pieceW': '1', 'pieceL': '0'}}, {'app': 'nonsense', 'lines': A100, 'p': {}}, {'app': 'paint', 'lines': [{'type': 'cyl', 'unit': 'cm', 'values': {'r': '3'}}], 'p': {'cov': '10'}}, {'app': 'paint', 'lines': [{'type': 'cyl', 'unit': 'cm', 'values': {'r': '-3', 'h': '2'}}], 'p': {'cov': '10'}},
           {'app': 'paint', 'lines': [{'type': 'area', 'areaUnit': 'acre', 'values': {'a': '1'}}], 'p': {'cov': '10'}}, {'app': 'paint', 'lines': [{'type': 'area', 'areaUnit': 'm2', 'values': {'a': '5'}, 'qty': '0'}], 'p': {'cov': '10'}}, {'app': 'paint', 'lines': [{'type': 'nonsense', 'values': {}}], 'p': {'cov': '10'}}, {'app': 'paint', 'lines': A100 * 9, 'p': {'cov': '10'}}]
out = {'note': 'Independent reference vectors from tests/gen_surfarea6_vectors.py (mpmath, 40 digits). Areas in square metres; quantities in the output unit asked for.', 'cases': cases, 'invalid': invalid}
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'surfarea6_vectors.json'), 'w'), indent=0)
print(len(cases), 'cases,', len(invalid), 'invalid')
