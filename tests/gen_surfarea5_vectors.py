#!/usr/bin/env python3
"""Independent reference vectors for Surface Area Calculator Mode 05 (composite solids). Writes tests/surfarea5_vectors.json.
Nothing here reads the JavaScript engine. The axial stacks are done a different way from the engine: the exposed surface of a stack of coaxial solids is the surface of revolution of the
OUTLINE of the whole composite (up the side of each section, along each step, across the ends), found with Pappus's theorem (area = 2 pi x centroid radius x length) and, for domes,
by numerical integration of 2 pi rho ds along the arc with mpmath. A face where two solids meet is not on the outline, so it is never counted; that is the point of the check.
Blocks with bosses and with cut-outs are done by listing every exposed face.  Run: python3 tests/gen_surfarea5_vectors.py"""
import json, random, os
from mpmath import mp, mpf, pi, sqrt, quad, cos, sin
mp.dps = 40
rng = random.Random(20261130)
LEN = {'mm': mpf('0.001'), 'cm': mpf('0.01'), 'm': mpf(1), 'in': mpf('0.0254'), 'ft': mpf('0.3048')}
AREA = {'mm2': mpf('1e-6'), 'cm2': mpf('1e-4'), 'm2': mpf(1), 'in2': mpf('0.0254') ** 2, 'ft2': mpf('0.3048') ** 2}
SQ = {k: k + '2' for k in LEN}
stacks, blocks = [], []
def dec(a, b, p=3): return str(round(rng.uniform(a, b), p))

# section profile: returns (type, dims, Rb, Rt, H, outline kind)
def sec(t, L):
    if t == 'cyl': R, H = rng.uniform(1, 8), rng.uniform(1, 12); return {'type': t, 'dims': {'R1': str(round(R, 3)), 'H': str(round(H, 3))}}, (R, R, H, 'line')
    if t == 'cone-up': R, H = rng.uniform(1, 8), rng.uniform(1, 12); return {'type': t, 'dims': {'R1': str(round(R, 3)), 'H': str(round(H, 3))}}, (R, 0, H, 'line')
    if t == 'cone-down': R, H = rng.uniform(1, 8), rng.uniform(1, 12); return {'type': t, 'dims': {'R1': str(round(R, 3)), 'H': str(round(H, 3))}}, (0, R, H, 'line')
    if t == 'frustum': a, b, H = rng.uniform(1, 8), rng.uniform(1, 8), rng.uniform(1, 12); return {'type': t, 'dims': {'R1': str(round(a, 3)), 'R2': str(round(b, 3)), 'H': str(round(H, 3))}}, (a, b, H, 'line')
    if t == 'dome-up': R = rng.uniform(1, 8); return {'type': t, 'dims': {'R1': str(round(R, 3))}}, (R, 0, R, 'arc-up')
    R = rng.uniform(1, 8); return {'type': t, 'dims': {'R1': str(round(R, 3))}}, (0, R, R, 'arc-down')
def val(s, k, unit): return mpf(s['dims'][k]) * LEN[unit]
def outline(secs, unit):
    """walk the outline; return dict of exposed faces by the engine's ids, plus naive sum and shared faces"""
    P = []
    for s in secs:
        t = s['type']; d = s['dims']; g = lambda k: mpf(d[k]) * LEN[unit]
        if t == 'cyl': P.append((g('R1'), g('R1'), g('H'), 'line'))
        elif t == 'cone-up': P.append((g('R1'), mpf(0), g('H'), 'line'))
        elif t == 'cone-down': P.append((mpf(0), g('R1'), g('H'), 'line'))
        elif t == 'frustum': P.append((g('R1'), g('R2'), g('H'), 'line'))
        elif t == 'dome-up': P.append((g('R1'), mpf(0), g('R1'), 'arc-up'))
        else: P.append((mpf(0), g('R1'), g('R1'), 'arc-down'))
    faces = {}
    def pappus(r1, r2, length): return 2 * pi * (r1 + r2) / 2 * length
    if P[0][0] > 0: faces['B'] = pappus(0, P[0][0], P[0][0])
    for i, (Rb, Rt, H, kind) in enumerate(P):
        if kind == 'line': faces['L%d' % (i + 1)] = pappus(Rb, Rt, sqrt((Rb - Rt) ** 2 + H ** 2))
        elif kind == 'arc-up': R = Rb; faces['L%d' % (i + 1)] = quad(lambda th: 2 * pi * (R * cos(th)) * R, [0, pi / 2])   # rho = R cos th, ds = R dth
        else: R = Rt; faces['L%d' % (i + 1)] = quad(lambda th: 2 * pi * (R * cos(th)) * R, [0, pi / 2])
        if i < len(P) - 1:
            a, b = Rt, P[i + 1][0]
            if abs(a - b) > 0: faces['S%d' % (i + 1)] = pappus(min(a, b), max(a, b), max(a, b) - min(a, b))
    if P[-1][1] > 0: faces['T'] = pappus(0, P[-1][1], P[-1][1])
    naive = sum(faces_closed(p) for p in P)
    shared = sum(2 * pi * min(P[i][1], P[i + 1][0]) ** 2 for i in range(len(P) - 1))
    return faces, naive, shared
def faces_closed(p):
    Rb, Rt, H, kind = p
    if kind == 'line': s = sqrt((Rb - Rt) ** 2 + H ** 2); return pi * (Rb + Rt) * s + pi * Rb ** 2 + pi * Rt ** 2
    return 2 * pi * (Rb or Rt) ** 2 + pi * (Rb or Rt) ** 2   # hemisphere: dome plus its flat face
def valid_next(prev_top_zero, t): return not prev_top_zero and t not in ('cone-down', 'dome-down')
TY = ['cyl', 'cone-up', 'cone-down', 'frustum', 'dome-up', 'dome-down']
def add_stack(secs, unit='cm', out='auto', exclude=None):
    faces, naive, shared = outline(secs, unit); o = SQ[unit] if out == 'auto' else out; ex = set(exclude or [])
    total = sum(a for k, a in faces.items() if k not in ex)
    stacks.append({'sections': secs, 'unit': unit, 'outUnit': out, 'exclude': list(ex), 'expect': {'faces': {k: str(a / AREA[o]) for k, a in faces.items()}, 'total': str(total / AREA[o]), 'naive': str(naive / AREA[o]), 'shared': str(shared / AREA[o])}})
made = 0
while made < 60:
    n = rng.randint(1, 6); secs = []; ok = True; top0 = False
    for i in range(n):
        choices = TY if i == 0 else [t for t in TY if valid_next(top0, t)]
        if not choices: break
        t = rng.choice(choices); s, (Rb, Rt, H, kind) = sec(t, None); secs.append(s); top0 = Rt == 0
    if not secs: continue
    faces, _, _ = outline(secs, 'cm'); ids = list(faces.keys())
    ex = [] if rng.random() < 0.6 else rng.sample(ids, rng.randint(1, max(1, len(ids) - 1)))
    add_stack(secs, rng.choice(['cm', 'cm', 'in', 'm']), rng.choice(['auto', 'auto', 'm2', 'ft2']), ex); made += 1
# the named presets of the page, and the capsule against its own closed form
for name, secs in {'dome': [('cyl', {'R1': '3', 'H': '10'}), ('dome-up', {'R1': '3'})], 'capsule': [('dome-down', {'R1': '3'}), ('cyl', {'R1': '3', 'H': '10'}), ('dome-up', {'R1': '3'})], 'cone': [('cyl', {'R1': '3', 'H': '8'}), ('cone-up', {'R1': '3', 'H': '4'})],
                   'conebottom': [('cone-down', {'R1': '3', 'H': '3'}), ('cyl', {'R1': '3', 'H': '8'})], 'silo': [('frustum', {'R1': '1', 'R2': '3', 'H': '3'}), ('cyl', {'R1': '3', 'H': '8'}), ('dome-up', {'R1': '3'})], 'shaft': [('cyl', {'R1': '3', 'H': '4'}), ('cyl', {'R1': '2', 'H': '6'}), ('cyl', {'R1': '1', 'H': '3'})]}.items():
    add_stack([{'type': t, 'dims': d} for t, d in secs])

# ---- blocks
FACE = {'top': lambda l, w, h: (l, w, h), 'front': lambda l, w, h: (l, h, w), 'side': lambda l, w, h: (w, h, l)}
def block_dims(face): return {'l': dec(8, 40), 'w': dec(6, 30), 'h': dec(4, 25)}
for _ in range(14):
    face = rng.choice(['top', 'front', 'side']); v = block_dims(face); unit = rng.choice(['cm', 'in', 'mm']); l, w, h = (mpf(v[k]) * LEN[unit] for k in ('l', 'w', 'h')); A, B, T = FACE[face](l, w, h)
    n = rng.choice([1, 1, 2, 3, 4])
    rmax = float(min(A, B) / LEN[unit]) / 2; r = round(rng.uniform(0.15, 0.9) * rmax / (n ** 0.5 if n > 1 else 1) * 0.6, 3); hc = round(rng.uniform(1, 15), 3)
    vv = dict(v, r=str(r), hc=str(hc), n=str(n)); rm, hm = mpf(r) * LEN[unit], mpf(hc) * LEN[unit]
    faces = {'F': A * B - n * pi * rm ** 2, 'O': A * B, 'K': 2 * A * T + 2 * B * T, 'BL': n * 2 * pi * rm * hm, 'BT': n * pi * rm ** 2}
    ex = [] if rng.random() < .6 else rng.sample(list(faces), rng.randint(1, 3)); o = SQ[unit]
    naive = 2 * (A * B + A * T + B * T) + n * (2 * pi * rm * hm + 2 * pi * rm ** 2)
    blocks.append({'kind': 'boss', 'values': vv, 'opts': {'face': face}, 'unit': unit, 'outUnit': 'auto', 'exclude': ex, 'expect': {'faces': {k: str(a / AREA[o]) for k, a in faces.items()}, 'total': str(sum(a for k, a in faces.items() if k not in ex) / AREA[o]), 'naive': str(naive / AREA[o]), 'shared': str(2 * n * pi * rm ** 2 / AREA[o])}})
for shape in ('round', 'rect'):
    for through in (True, False):
        for _ in range(4):
            face = rng.choice(['top', 'front', 'side']); v = block_dims(face); unit = rng.choice(['cm', 'in']); l, w, h = (mpf(v[k]) * LEN[unit] for k in ('l', 'w', 'h')); A, B, T = FACE[face](l, w, h); n = rng.choice([1, 1, 2, 3])
            small = float(min(A, B) / LEN[unit]) * 0.5 / (n ** 0.5)
            if shape == 'round': vv = dict(v, d=str(round(rng.uniform(0.2, 1) * small, 3)), n=str(n)); d = mpf(vv['d']) * LEN[unit]; Ah, Ph = pi * d ** 2 / 4, pi * d
            else: vv = dict(v, a=str(round(rng.uniform(0.2, 1) * small, 3)), b=str(round(rng.uniform(0.2, 1) * small, 3)), n=str(n)); a, b = mpf(vv['a']) * LEN[unit], mpf(vv['b']) * LEN[unit]; Ah, Ph = a * b, 2 * (a + b)
            dp = T if through else T * mpf(str(round(rng.uniform(0.2, 0.8), 3)))
            if not through: vv['dp'] = mp.nstr(dp / LEN[unit], 12); dp = mpf(vv['dp']) * LEN[unit]
            faces = {'F': A * B - n * Ah, 'O': (A * B - n * Ah) if through else A * B, 'K': 2 * A * T + 2 * B * T, 'W': n * Ph * dp}
            if not through: faces['FL'] = n * Ah
            ex = [] if rng.random() < .6 else rng.sample(list(faces), rng.randint(1, 2)); o = SQ[unit]; blockT = 2 * (A * B + A * T + B * T)
            blocks.append({'kind': 'cutout', 'values': vv, 'opts': {'face': face, 'shape': shape, 'depthMode': 'through' if through else 'blind'}, 'unit': unit, 'outUnit': 'auto', 'exclude': ex, 'expect': {'faces': {k: str(a / AREA[o]) for k, a in faces.items()}, 'total': str(sum(a for k, a in faces.items() if k not in ex) / AREA[o]), 'naive': str(blockT / AREA[o]), 'shared': str(n * Ah * (2 if through else 1) / AREA[o])}})
invalid = [{'kind': 'stack', 'sections': [{'type': 'cone-up', 'dims': {'R1': '3', 'H': '4'}}, {'type': 'cyl', 'dims': {'R1': '3', 'H': '4'}}]}, {'kind': 'stack', 'sections': [{'type': 'dome-up', 'dims': {'R1': '3'}}, {'type': 'cyl', 'dims': {'R1': '3', 'H': '4'}}]},
           {'kind': 'stack', 'sections': [{'type': 'cyl', 'dims': {'R1': '3', 'H': '4'}}, {'type': 'cone-down', 'dims': {'R1': '3', 'H': '4'}}]}, {'kind': 'stack', 'sections': [{'type': 'cyl', 'dims': {'R1': '3', 'H': '4'}}, {'type': 'dome-down', 'dims': {'R1': '3'}}]},
           {'kind': 'stack', 'sections': []}, {'kind': 'stack', 'sections': [{'type': 'cyl', 'dims': {'R1': '-3', 'H': '4'}}]}, {'kind': 'stack', 'sections': [{'type': 'cyl', 'dims': {'R1': '3'}}]}, {'kind': 'stack', 'sections': [{'type': 'cyl', 'dims': {'R1': 'x', 'H': '4'}}]},
           {'kind': 'stack', 'sections': [{'type': 'nonsense', 'dims': {}}]}, {'kind': 'stack', 'sections': [{'type': 'cyl', 'dims': {'R1': '3', 'H': '4'}}] * 9},
           {'kind': 'boss', 'values': {'l': '10', 'w': '8', 'h': '5', 'r': '5', 'hc': '3'}, 'opts': {}}, {'kind': 'boss', 'values': {'l': '10', 'w': '8', 'h': '5', 'r': '0', 'hc': '3'}, 'opts': {}}, {'kind': 'boss', 'values': {'l': '10', 'w': '8', 'h': '5', 'r': '1', 'hc': '3', 'n': '0'}, 'opts': {}},
           {'kind': 'boss', 'values': {'l': '10', 'w': '8', 'h': '5', 'r': '1', 'hc': '3', 'n': '30'}, 'opts': {}}, {'kind': 'boss', 'values': {'l': '10', 'w': '8', 'h': '5', 'r': '3.9', 'hc': '3', 'n': '4'}, 'opts': {}}, {'kind': 'boss', 'values': {'l': '10', 'w': '8', 'h': '5', 'r': '1'}, 'opts': {}},
           {'kind': 'cutout', 'values': {'l': '10', 'w': '8', 'h': '5', 'd': '9'}, 'opts': {}}, {'kind': 'cutout', 'values': {'l': '10', 'w': '8', 'h': '5', 'a': '11', 'b': '2'}, 'opts': {'shape': 'rect'}}, {'kind': 'cutout', 'values': {'l': '10', 'w': '8', 'h': '5', 'd': '2', 'dp': '5'}, 'opts': {'depthMode': 'blind'}},
           {'kind': 'cutout', 'values': {'l': '10', 'w': '8', 'h': '5', 'd': '2'}, 'opts': {'depthMode': 'blind'}}, {'kind': 'cutout', 'values': {'l': '10', 'w': '8', 'h': '5', 'd': '7', 'n': '3'}, 'opts': {}}, {'kind': 'cutout', 'values': {'l': '10', 'w': '8', 'h': '5', 'd': '-1'}, 'opts': {}}]
out = {'note': 'Independent reference vectors from tests/gen_surfarea5_vectors.py (mpmath, 40 digits). Stack areas come from Pappus on the composite outline; expect values are in the output unit the case asks for (auto = square of the unit).', 'stacks': stacks, 'blocks': blocks, 'invalid': invalid}
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'surfarea5_vectors.json'), 'w'), indent=0)
print(len(stacks), 'stacks,', len(blocks), 'blocks,', len(invalid), 'invalid')
