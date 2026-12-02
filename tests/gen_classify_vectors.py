"""Independent vectors for Triangle Classification & Special Triangles (Mode 06, solveClassify in tools/triangle_engine.js).
Written without the engine. Truth comes from exact arithmetic wherever the input allows it:
  sides   integer sides: triangle inequality, equal sides, and the angle class from the sign of a^2 + b^2 - c^2 (c the longest) in exact integers; Pythagorean triple = right;
          Heronian = 16 A^2 = (a+b+c)(-a+b+c)(a-b+c)(a+b-c) is a perfect square divisible by 16 (math.isqrt)
  angles  typed decimal angles as fractions.Fraction: third angle = 180 - the others exactly; right iff the largest is exactly 90, obtuse above; equal angles exactly;
          golden (36,72,72), golden gnomon (36,36,108), 30-60-90, 45-45-90, equilateral by exact comparison
  coords  integer points: squared side lengths are integers; equal sides by equal squares; angle class from the squared sides; collinear iff the cross product is zero
  tol     decimal sides with a chosen side tolerance and angle tolerance (degrees), classified in 50-digit mpmath: sides equal iff |u - v| <= tol * max(u, v); the largest
          angle from acos of the law of cosines; right iff |angle - 90 deg| <= angle tolerance. Cases within 0.5 % of a tolerance boundary are skipped.
  ineq    integer triples through the three strict inequalities (valid / flat / violated)
Row kinds in the JSON: sides, angles, coords, tol, ineq. Run: python3 tests/gen_classify_vectors.py -> tests/classify_vectors.json"""
import json, random, math
from fractions import Fraction as Fr
import mpmath as mp
mp.mp.dps = 50
R = random.Random(20261202)
def side_class(vals):
    a, b, c = vals; n = (a == b) + (a == c) + (b == c)
    return ('Equilateral' if n == 3 else 'Isosceles' if n >= 1 else 'Scalene'), n
def pairs_eq(vals):
    L = 'abc'; o = []
    for i, j in ((0, 1), (0, 2), (1, 2)):
        if vals[i] == vals[j]: o.append(L[i] + L[j])
    return o
def ang_class_from_squares(sq):
    s = sorted(sq); d = s[0] + s[1] - s[2]
    return 'Right' if d == 0 else ('Acute' if d > 0 else 'Obtuse')
def heronian(a, b, c):
    N = (a+b+c)*(-a+b+c)*(a-b+c)*(a+b-c)
    if N <= 0: return False
    q = math.isqrt(N); return q*q == N and q % 4 == 0
rows = {'sides': [], 'angles': [], 'coords': [], 'tol': [], 'ineq': []}
# ---- sides: integers, forced families included ----
def add_sides(a, b, c):
    t = [a, b, c]
    if not (a + b > c and a + c > b and b + c > a): return
    sc, n = side_class(t); ac = ang_class_from_squares([x*x for x in t])
    sp = []
    if sc == 'Equilateral': sp.append('equilateral')
    if ac == 'Right': sp.append('triple')
    if heronian(a, b, c): sp.append('heronian')
    rows['sides'].append(dict(inp=dict(a=a, b=b, c=c), side=sc, angle=ac, pairs=pairs_eq(t), two=n >= 1, special=sorted(sp)))
for _ in range(120):
    kind = R.choice(['rand', 'rand', 'iso', 'trip', 'equi', 'near'])
    if kind == 'rand': add_sides(R.randint(1, 60), R.randint(1, 60), R.randint(1, 60))
    elif kind == 'iso': x = R.randint(1, 50); add_sides(x, x, R.randint(1, 2*x))
    elif kind == 'equi': x = R.randint(1, 80); add_sides(x, x, x)
    elif kind == 'trip':
        m = R.randint(2, 8); n = R.randint(1, m-1); k = R.randint(1, 6); a, b, c = k*(m*m-n*n), k*2*m*n, k*(m*m+n*n)
        t = [a, b, c]; R.shuffle(t); add_sides(*t)
    else:   # near right (off by one) so that the exact test must say Acute or Obtuse
        m = R.randint(2, 8); n = R.randint(1, m-1); k = R.randint(1, 5); a, b, c = k*(m*m-n*n), k*2*m*n, k*(m*m+n*n) + R.choice([-1, 1]); t = [a, b, c]; R.shuffle(t); add_sides(*t)
for t in [(3, 4, 5), (5, 12, 13), (8, 15, 17), (7, 24, 25), (20, 21, 29), (13, 14, 15), (6, 8, 10), (4, 5, 6), (2, 3, 4), (7, 7, 7), (5, 5, 8), (10, 10, 12), (9, 40, 41), (12, 35, 37), (65, 72, 97)]: add_sides(*t)
# ---- angles: exact fractions ----
def dec(x): return Fr(str(x))
def add_angles(typed):
    vals = [dec(x) if x is not None else None for x in typed]; known = [v for v in vals if v is not None]
    if len(known) == 2: third = 180 - sum(known); vals = [v if v is not None else third for v in vals]
    if any(v <= 0 for v in vals) or sum(vals) != 180: return
    A = sorted(vals); n = (vals[0] == vals[1]) + (vals[0] == vals[2]) + (vals[1] == vals[2]); sc = 'Equilateral' if n == 3 else 'Isosceles' if n >= 1 else 'Scalene'
    big = max(vals); ac = 'Right' if big == 90 else 'Obtuse' if big > 90 else 'Acute'; sp = []
    if n == 3: sp.append('equilateral')
    if ac == 'Right' and A[0] == 45 and A[1] == 45: sp.append('45-45-90')
    if ac == 'Right' and A[0] == 30 and A[1] == 60: sp.append('30-60-90')
    if A == [36, 72, 72]: sp.append('golden')
    if A == [36, 36, 108]: sp.append('gnomon')
    L = 'ABC'; pr = [L[i] + L[j] for i, j in ((0, 1), (0, 2), (1, 2)) if vals[i] == vals[j]]
    rows['angles'].append(dict(inp={k: x for k, x in zip('ABC', typed) if x is not None}, side=sc, angle=ac, pairs=pr, special=sorted(sp)))
for t in [(30, 60, 90), (45, 45, 90), (60, 60, 60), (36, 72, 72), (36, 36, 108), (30, 30, 120), (20, 70, None), (50, 60, None), (90, 45, None), (100, 40, 40), (89.5, 45.25, 45.25), (90.0001, 45, None), (80, 50, 50), (72, 36, 72), (None, 60, 60), (45, None, 45)]: add_angles(t)
for _ in range(60):
    a = R.choice([Fr(R.randint(1, 1790), 10) for _ in range(1)]); b = Fr(R.randint(1, 1790), 10)
    if a + b < 180: add_angles((float(a), float(b), None))
# ---- coords: integer points ----
def add_coords(P):
    (x1, y1), (x2, y2), (x3, y3) = P; cr = (x2-x1)*(y3-y1) - (y2-y1)*(x3-x1)
    sq = [(x2-x3)**2 + (y2-y3)**2, (x1-x3)**2 + (y1-y3)**2, (x1-x2)**2 + (y1-y2)**2]
    if cr == 0 or 0 in sq: return
    sc, n = side_class(sq); ac = ang_class_from_squares(sq)
    rows['coords'].append(dict(inp=dict(x1=x1, y1=y1, x2=x2, y2=y2, x3=x3, y3=y3), side=sc, angle=ac, pairs=pairs_eq(sq), two=n >= 1))
for _ in range(80): add_coords([(R.randint(-9, 9), R.randint(-9, 9)) for _ in range(3)])
for P in ([(0, 0), (4, 0), (0, 3)], [(0, 0), (2, 0), (1, 1)], [(0, 0), (1, 0), (0, 1)], [(0, 0), (4, 0), (2, 2)], [(0, 0), (3, 0), (1, 5)]): add_coords(P)
# ---- tolerance rows: decimals, 50 digits ----
def tol_row(a, b, c, stol, adeg):
    v = [mp.mpf(str(x)) for x in (a, b, c)]
    if not (v[0] + v[1] > v[2] and v[0] + v[2] > v[1] and v[1] + v[2] > v[0]): return
    L = 'abc'; eq = lambda u, w: abs(u - w) <= mp.mpf(str(stol)) * max(u, w)
    prs = [(i, j) for i, j in ((0, 1), (0, 2), (1, 2))]
    # skip near boundaries
    for i, j in prs:
        d = abs(v[i] - v[j]); lim = mp.mpf(str(stol)) * max(v[i], v[j])
        if lim > 0 and abs(d - lim) < mp.mpf('0.005') * lim: return
        if lim == 0 and d != 0 and d < mp.mpf('1e-12') * max(v[i], v[j]): return
    pe = [L[i] + L[j] for i, j in prs if eq(v[i], v[j])]; n = len(pe); sc = 'Equilateral' if n == 3 else 'Isosceles' if n >= 1 else 'Scalene'
    big = max(v); others = [x for x in v]; others.remove(big); cosC = (others[0]**2 + others[1]**2 - big**2) / (2 * others[0] * others[1]); Cdeg = mp.degrees(mp.acos(cosC))
    dev = Cdeg - 90; lim = mp.mpf(str(adeg))
    if lim > 0 and abs(abs(dev) - lim) < mp.mpf('0.005') * lim: return
    ac = 'Right' if abs(dev) <= lim else ('Obtuse' if dev > 0 else 'Acute')
    rows['tol'].append(dict(inp=dict(a=a, b=b, c=c), sideTol=stol, angTolDeg=adeg, side=sc, angle=ac, pairs=pe))
for _ in range(160):
    stol = R.choice([1e-9, 1e-4, 1e-3, 1e-2, 2e-2]); adeg = R.choice([0, 1e-4, 0.01, 0.1, 0.5, 1.0])
    kind = R.choice(['near-right', 'near-iso', 'rand', 'near-right'])
    if kind == 'near-right':
        x = R.uniform(1, 10); y = R.uniform(1, 10); h = math.hypot(x, y) * (1 + R.uniform(-0.03, 0.03)); t = [float('%.6g' % x), float('%.6g' % y), float('%.6g' % h)]
    elif kind == 'near-iso':
        x = R.uniform(1, 10); t = [float('%.6g' % x), float('%.6g' % (x * (1 + R.uniform(-0.03, 0.03)))), float('%.6g' % R.uniform(0.5 * x, 1.4 * x))]
    else: t = [float('%.6g' % R.uniform(1, 10)) for _ in range(3)]
    R.shuffle(t); tol_row(*t, stol, adeg if adeg else 1e-9 * 180 / math.pi)
# ---- inequality ----
for a, b, c in [(1, 2, 3), (1, 2, 4), (2, 3, 4), (5, 5, 10), (3, 4, 5), (10, 1, 1), (7, 7, 13), (7, 7, 14), (100, 1, 100), (6, 6, 12.0000001), (1, 1, 1.9999999)]:
    t = [mp.mpf(str(x)) for x in (a, b, c)]; m = max(t)
    rows_ = [(t[0] + t[1], t[2]), (t[0] + t[2], t[1]), (t[1] + t[2], t[0])]
    margins = [float(s - o) for s, o in rows_]; tol = mp.mpf('1e-12') * m
    passes = [(s - o) > tol for s, o in rows_]; flats = [abs(s - o) <= tol for s, o in rows_]
    rows['ineq'].append(dict(inp=[a, b, c], passes=passes, flats=flats, margins=margins, ok=all(passes), degenerate=(not all(passes)) and all(f or p for f, p in zip(flats, passes)) and any(flats)))
json.dump(rows, open('tests/classify_vectors.json', 'w'))
print({k: len(v) for k, v in rows.items()})
