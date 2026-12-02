"""Independent vectors for Inradius & Circumradius (Mode 05, solveCircles / circleData / incircleTouch / exactRadii in tools/triangle_engine.js), coordinate input.
Written without the engine's closed forms (no A/s, no abc/4A, no s - a). Random triangles are typed points (6 significant digits; offsets, negatives, obtuse, right, thin).
In 50-digit mpmath:
  incentre     intersection of two internal angle-bisector rays (directions u1 + u2 of the unit vectors along the adjacent sides)
  inradius     distance from the incentre to a side line (and the same to the other two, asserted)
  touch points projection of the incentre on each side; tangent lengths are the distances from the vertices to those points
  circumcentre intersection of two perpendicular bisectors (2x2 solve); circumradius = distance to a vertex (the other two asserted equal)
  excentres    internal bisector at one vertex meets the external bisector (perpendicular to the internal one) at another vertex; exradius = distance to the nearest side line
  nine-point   circumcentre of the medial triangle, radius = distance to a midpoint (the three feet of the altitudes and the midpoints of H-to-vertex asserted to lie on it)
  OI distance  between the two centres
Row: { pts, r, R, I, O, touch: {a,b,c: [x,y]}, tan: {A,B,C}, ra, rb, rc, exA, exB, exC, N, nineR, dOI, area, ratio }.
Run: python3 tests/gen_circle_vectors.py -> tests/circle_vectors.json"""
import json, random
import mpmath as mp
mp.mp.dps = 50
R_ = random.Random(20261201)
def sig(x, n=6): return float(mp.nstr(mp.mpf(x), n))
def sub(p, q): return (p[0]-q[0], p[1]-q[1])
def add(p, q): return (p[0]+q[0], p[1]+q[1])
def mul(k, p): return (k*p[0], k*p[1])
def dot(u, v): return u[0]*v[0] + u[1]*v[1]
def cross(u, v): return u[0]*v[1] - u[1]*v[0]
def norm(u): return mp.sqrt(dot(u, u))
def dist(p, q): return norm(sub(p, q))
def solve2(m, v):
    d = m[0][0]*m[1][1] - m[0][1]*m[1][0]
    return ((v[0]*m[1][1] - m[0][1]*v[1]) / d, (m[0][0]*v[1] - v[0]*m[1][0]) / d)
def hit(P0, d0, Q0, d1):
    s, t = solve2([[d0[0], -d1[0]], [d0[1], -d1[1]]], sub(Q0, P0)); return add(P0, mul(s, d0))
def circum(p, q, r):
    return solve2([[2*(q[0]-p[0]), 2*(q[1]-p[1])], [2*(r[0]-p[0]), 2*(r[1]-p[1])]], (dot(q, q)-dot(p, p), dot(r, r)-dot(p, p)))
def dline(p, a, b): return abs(cross(sub(b, a), sub(p, a))) / dist(a, b)
def proj(p, a, b): e = sub(b, a); return add(a, mul(dot(sub(p, a), e) / dot(e, e), e))
def f(x): return float(x)
def pt(p): return [f(p[0]), f(p[1])]
def build(pts):
    P = [(mp.mpf(a), mp.mpf(b)) for a, b in pts]; A, B, C = P
    def bis(v, p, q): return add(mul(1/norm(sub(p, v)), sub(p, v)), mul(1/norm(sub(q, v)), sub(q, v)))
    dA, dB, dC = bis(A, B, C), bis(B, A, C), bis(C, A, B)
    I = hit(A, dA, B, dB); r = dline(I, B, C); tol = mp.mpf(10)**-35 * (1 + r)
    assert abs(r - dline(I, A, C)) < tol and abs(r - dline(I, A, B)) < tol
    ta, tb, tc = proj(I, B, C), proj(I, A, C), proj(I, A, B)
    O = circum(A, B, C); R = dist(O, A); assert abs(R - dist(O, B)) < mp.mpf(10)**-35 * (1 + R) and abs(R - dist(O, C)) < mp.mpf(10)**-35 * (1 + R)
    perp = lambda d: (-d[1], d[0])
    JA = hit(A, dA, B, perp(dB)); JB = hit(B, dB, A, perp(dA)); JC = hit(C, dC, A, perp(dA))
    ra, rb, rc = dline(JA, B, C), dline(JB, A, C), dline(JC, A, B)
    # JA also lies on the external bisector at C, JB on the external at C: tie check
    assert abs(dline(JA, A, B) - ra) < mp.mpf(10)**-30 * (1 + ra) and abs(dline(JA, A, C) - ra) < mp.mpf(10)**-30 * (1 + ra)
    Mab, Mbc, Mac = mul(mp.mpf(1)/2, add(A, B)), mul(mp.mpf(1)/2, add(B, C)), mul(mp.mpf(1)/2, add(A, C))
    N = circum(Mab, Mbc, Mac); nr = dist(N, Mab)
    H = solve2([[C[0]-B[0], C[1]-B[1]], [C[0]-A[0], C[1]-A[1]]], (dot(A, sub(C, B)), dot(B, sub(C, A))))
    for q in (proj(A, B, C), proj(B, A, C), proj(C, A, B), mul(mp.mpf(1)/2, add(H, A)), mul(mp.mpf(1)/2, add(H, B)), mul(mp.mpf(1)/2, add(H, C))):
        assert abs(dist(N, q) - nr) < mp.mpf(10)**-30 * (1 + nr)
    area = abs(cross(sub(B, A), sub(C, A))) / 2
    return dict(pts=[[f(x), f(y)] for x, y in P], r=f(r), R=f(R), I=pt(I), O=pt(O), touch=dict(a=pt(ta), b=pt(tb), c=pt(tc)), tan=dict(A=f(dist(A, tb)), B=f(dist(B, ta)), C=f(dist(C, ta))),
                ra=f(ra), rb=f(rb), rc=f(rc), exA=pt(JA), exB=pt(JB), exC=pt(JC), N=pt(N), nineR=f(nr), dOI=f(dist(I, O)), area=f(area), ratio=f(R / (2*r)))
def cross_(u, v): return cross(u, v)
def rand_pts(kind):
    while True:
        sc = 10 ** R_.uniform(-2, 3); off = [R_.uniform(-1000, 1000) * R_.choice([0, 1]), R_.uniform(-1000, 1000) * R_.choice([0, 1])]
        if kind == 'right':
            a, b = sc, sc * 10 ** R_.uniform(-0.6, 0.6); th = R_.uniform(0, 6.28); c, s_ = mp.cos(th), mp.sin(th); raw = [(0, 0), (a, 0), (0, b)]; raw = [(x*c - y*s_, x*s_ + y*c) for x, y in raw]
        elif kind == 'obtuse': raw = [(0, 0), (sc, 0), (-sc * R_.uniform(0.2, 1.5), sc * R_.uniform(0.3, 1.0))]
        else: raw = [(R_.uniform(-1, 1) * sc, R_.uniform(-1, 1) * sc) for _ in range(3)]
        pts = [[sig(off[0] + float(x)), sig(off[1] + float(y))] for x, y in raw]
        P = [(mp.mpf(a), mp.mpf(b)) for a, b in pts]; cr = abs(cross(sub(P[1], P[0]), sub(P[2], P[0]))); mx = max(dist(P[0], P[1]), dist(P[1], P[2]), dist(P[0], P[2]))
        if cr > mp.mpf('0.005') * mx * mx: return pts
rows = [build(rand_pts(['random', 'right', 'obtuse'][k % 3])) for k in range(90)]
for named in ([[0, 0], [4, 0], [0, 3]], [[1, 2], [5, 3], [3, 7]], [[0, 0], [10, 0], [5, 8.66025]], [[0, 0], [6, 0], [3, 9]], [[0, 0], [12, 0], [0, 5]]): rows.append(build(named))
json.dump(dict(rows=rows), open('tests/circle_vectors.json', 'w'))
print(len(rows), 'rows')
