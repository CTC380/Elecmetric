"""Independent vectors for the Triangle Area & Perimeter Calculator (Mode 03, solveArea / areaUnits / lenUnits in tools/triangle_engine.js).
Written without the engine. Everything is computed in 50-digit mpmath from the typed values:
  bh      area = b h / 2
  sss     area by Heron's formula in 50 digits (unsorted, no stability tricks), perimeter, semiperimeter, the three heights 2 A / side
  sas     third side by the law of cosines, area = a b sin C / 2
  angles  third angle = pi - A - B, then area = k^2 sin A sin B sin C / 2 and perimeter = k (sin A + sin B + sin C) with k = known side / sin(its opposite angle)
  coords  area from the cross product of the edge vectors, side lengths as point distances
  eq      area = sqrt(3) s^2 / 4, perimeter 3 s
Unit conversion uses the exact definitions: 1 in = 0.0254 m, 1 ft = 0.3048 m, 1 yd = 0.9144 m, 1 km = 1000 m, 1 acre = 4046.8564224 m^2, 1 hectare = 10000 m^2.
Row: { method, unit (angle), len (length unit), inp, area, perimeter, semi, ha, hb, hc, areaU: {label: value}, lenU: {label: value} }.
Run: python3 tests/gen_triangle_area_vectors.py -> tests/triangle_area_vectors.json"""
import json, random
import mpmath as mp
mp.mp.dps = 50
R = random.Random(20261129)
LEN = {'mm': mp.mpf('0.001'), 'cm': mp.mpf('0.01'), 'm': mp.mpf(1), 'km': mp.mpf(1000), 'in': mp.mpf('0.0254'), 'ft': mp.mpf('0.3048'), 'yd': mp.mpf('0.9144')}
AREA = {'mm\u00b2': mp.mpf('1e-6'), 'cm\u00b2': mp.mpf('1e-4'), 'm\u00b2': mp.mpf(1), 'km\u00b2': mp.mpf('1e6'), 'in\u00b2': mp.mpf('0.0254')**2, 'ft\u00b2': mp.mpf('0.3048')**2, 'yd\u00b2': mp.mpf('0.9144')**2, 'acre': mp.mpf('4046.8564224'), 'hectare': mp.mpf(10000)}
LENU = {'mm': mp.mpf('0.001'), 'cm': mp.mpf('0.01'), 'm': mp.mpf(1), 'km': mp.mpf(1000), 'in': mp.mpf('0.0254'), 'ft': mp.mpf('0.3048'), 'yd': mp.mpf('0.9144')}
def sig(x, n=6): return float(mp.nstr(mp.mpf(x), n))
def rad(v, unit): return mp.mpf(v) if unit == 'rad' else mp.radians(mp.mpf(v))
def ang_text(v, unit): return sig(v if unit == 'rad' else mp.degrees(v), 7)
def rand_angles():
    while True:
        A = R.uniform(5, 150); B = R.uniform(5, 150); C = 180 - A - B
        if 5 <= C <= 150: return [mp.radians(mp.mpf(x)) for x in (A, B, C)]
rows = []
def finish(method, unit, inp, area, per, ha=None):
    ln = R.choice(list(LEN))
    row = dict(method=method, unit=unit, len=ln, inp=inp, area=float(area), perimeter=None if per is None else float(per), semi=None if per is None else float(per / 2),
               areaU={k: float(area * LEN[ln]**2 / v) for k, v in AREA.items()}, lenU=None if per is None else {k: float(per * LEN[ln] / v) for k, v in LENU.items()})
    if ha: row.update(ha=float(ha[0]), hb=float(ha[1]), hc=float(ha[2]))
    rows.append(row)
for k in range(30):
    unit = 'deg' if k % 2 == 0 else 'rad'; sc = mp.mpf(10) ** R.uniform(-3, 4); ar = rand_angles()
    sd = [sc * mp.sin(t) / mp.sin(ar[2]) for t in ar]
    # bh
    b, h = sig(sc * mp.mpf(10) ** R.uniform(-1, 1)), sig(sc * mp.mpf(10) ** R.uniform(-1, 1))
    finish('bh', unit, dict(b=b, h=h), mp.mpf(b) * mp.mpf(h) / 2, None)
    # sss: Heron in 50 digits
    s3 = [sig(x) for x in sd]; a, bb, c = map(mp.mpf, s3); s = (a + bb + c) / 2; A = mp.sqrt(s * (s - a) * (s - bb) * (s - c))
    finish('sss', unit, dict(a=s3[0], b=s3[1], c=s3[2]), A, a + bb + c, (2*A/a, 2*A/bb, 2*A/c))
    # sas
    sa, sb = sig(sd[0]), sig(sd[1]); Ct = ang_text(ar[2], unit); C = rad(Ct, unit); a, bb = mp.mpf(sa), mp.mpf(sb)
    c = mp.sqrt(a*a + bb*bb - 2*a*bb*mp.cos(C)); A = a * bb * mp.sin(C) / 2
    finish('sas', unit, dict(a=sa, b=sb, C=Ct), A, a + bb + c, (2*A/a, 2*A/bb, 2*A/c))
    # angles: A and B with side a, b or c
    side = R.choice('abc'); At, Bt = ang_text(ar[0], unit), ang_text(ar[1], unit); Am, Bm = rad(At, unit), rad(Bt, unit); Cm = mp.pi - Am - Bm
    ang = {'a': Am, 'b': Bm, 'c': Cm}; val = sig(sd['abc'.index(side)]); kk = mp.mpf(val) / mp.sin(ang[side])
    A = kk*kk*mp.sin(Am)*mp.sin(Bm)*mp.sin(Cm)/2; sides = [kk*mp.sin(Am), kk*mp.sin(Bm), kk*mp.sin(Cm)]
    finish('angles', unit, dict(A=At, B=Bt, side=side, value=val), A, sum(sides), tuple(2*A/x for x in sides))
    # coords: random points (with offsets and negatives)
    pts = []
    while True:
        off = [sig(R.uniform(-1000, 1000)), sig(R.uniform(-1000, 1000))]
        pts = [[sig(off[0] + R.uniform(-1, 1) * float(sc)), sig(off[1] + R.uniform(-1, 1) * float(sc))] for _ in range(3)]
        P = [[mp.mpf(x) for x in p] for p in pts]; cr = (P[1][0]-P[0][0])*(P[2][1]-P[0][1]) - (P[1][1]-P[0][1])*(P[2][0]-P[0][0])
        d = lambda p, q: mp.sqrt((p[0]-q[0])**2 + (p[1]-q[1])**2); sd3 = [d(P[1], P[2]), d(P[0], P[2]), d(P[0], P[1])]
        if abs(cr) / 2 > 0.02 * max(sd3)**2 / 2 * 0.1: break
    A = abs(cr) / 2
    finish('coords', unit, dict(x1=pts[0][0], y1=pts[0][1], x2=pts[1][0], y2=pts[1][1], x3=pts[2][0], y3=pts[2][1]), A, sum(sd3), tuple(2*A/x for x in sd3))
    # equilateral
    s = sig(sc); finish('eq', unit, dict(s=s), mp.sqrt(3) * mp.mpf(s)**2 / 4, 3 * mp.mpf(s))
named = [('bh', dict(b=6, h=4), 12, None), ('sss', dict(a=3, b=4, c=5), 6, 12), ('sss', dict(a=5, b=6, c=7), mp.sqrt(216)*mp.mpf(1)/1*mp.mpf(1)/1, 18), ('eq', dict(s=10), 25*mp.sqrt(3), 30), ('sss', dict(a=1, b=1, c=mp.mpf('1e-8')), None, None)]
for m, inp, area, per in named:
    if area is None:
        a, bb, c = [mp.mpf(inp[x]) for x in 'abc']; s = (a+bb+c)/2; area = mp.sqrt(s*(s-a)*(s-bb)*(s-c)); per = a + bb + c
    if m == 'sss' and inp == dict(a=5, b=6, c=7): area = 6 * mp.sqrt(6)
    finish(m, 'deg', {k: (float(v) if not isinstance(v, (int, float)) else v) for k, v in inp.items()}, mp.mpf(area), None if per is None else mp.mpf(per))
json.dump(dict(rows=rows), open('tests/triangle_area_vectors.json', 'w'))
print(len(rows), 'rows')
