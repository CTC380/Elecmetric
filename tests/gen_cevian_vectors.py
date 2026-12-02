"""Independent vectors for Heights, Medians & Angle Bisectors (Mode 04, solveCevians / cevians / euler in tools/triangle_engine.js), coordinate input.
Written without the engine's closed forms. Random triangles are given as three typed points (6 significant digits, offsets, negatives, obtuse, right-angled, thin). In 50-digit mpmath:
  altitude   foot = projection of the vertex on the opposite line; length = distance to the foot; inside = the projection parameter t is strictly between 0 and 1
  median     foot = midpoint of the opposite side; length = distance to it
  bisector   direction = u1 + u2 (the unit vectors along the two adjacent sides); foot = intersection of that ray with the opposite line (2x2 solve),
             NOT the angle-bisector theorem the engine uses
  centroid   mean of the vertices;  incentre = intersection of two bisector rays;  circumcentre = intersection of two perpendicular bisectors (2x2 solve);
  orthocentre = intersection of two altitude lines (2x2 solve);  nine-point centre = circumcentre of the medial triangle
  Euler line distances GO, GH, OH between those points
Row: { pts: [[x,y]x3], alt/med/bis: {A,B,C: {len, foot:[x,y], from:[from first end, from second end], inside?}}, G, I, O, H, N, dGO, dGH, dOH, big (largest angle in degrees) }.
'from' is measured along the opposite side from its two endpoints in the order B,C for vertex A; A,C for B; A,B for C (signed: negative when the foot lies beyond the first end).
Run: python3 tests/gen_cevian_vectors.py -> tests/cevian_vectors.json"""
import json, random
import mpmath as mp
mp.mp.dps = 50
R = random.Random(20261130)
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
def line_hit(P0, d0, Q0, d1):
    """P0 + s d0 = Q0 + t d1 -> point"""
    s, t = solve2([[d0[0], -d1[0]], [d0[1], -d1[1]]], sub(Q0, P0))
    return add(P0, mul(s, d0))
def circum(p, q, r):
    m = [[2*(q[0]-p[0]), 2*(q[1]-p[1])], [2*(r[0]-p[0]), 2*(r[1]-p[1])]]
    return solve2(m, (dot(q, q)-dot(p, p), dot(r, r)-dot(p, p)))
def f(x): return float(x)
def pt(p): return [f(p[0]), f(p[1])]
def build(pts):
    P = [(mp.mpf(a), mp.mpf(b)) for a, b in pts]; A, B, C = P
    V = {'A': A, 'B': B, 'C': C}; opp = {'A': ('B', 'C'), 'B': ('A', 'C'), 'C': ('A', 'B')}
    alt, med, bis, dirs = {}, {}, {}, {}
    for k in 'ABC':
        n0, n1 = opp[k]; p, q, v = V[n0], V[n1], V[k]; e = sub(q, p); L = norm(e)
        t = dot(sub(v, p), e) / dot(e, e); foot = add(p, mul(t, e))
        alt[k] = dict(len=f(dist(v, foot)), foot=pt(foot), frm=[f(t*L), f((1-t)*L)], inside=bool(0 < t < 1))
        mid = mul(mp.mpf(1)/2, add(p, q)); med[k] = dict(len=f(dist(v, mid)), foot=pt(mid), frm=[f(L/2), f(L/2)])
        u1 = mul(1/norm(sub(p, v)), sub(p, v)); u2 = mul(1/norm(sub(q, v)), sub(q, v)); d = add(u1, u2); dirs[k] = d
        bf = line_hit(v, d, p, e); bis[k] = dict(len=f(dist(v, bf)), foot=pt(bf), frm=[f(dist(p, bf)), f(dist(q, bf))])
    G = mul(mp.mpf(1)/3, add(add(A, B), C))
    I = line_hit(A, dirs['A'], B, dirs['B'])
    O = circum(A, B, C)
    H = solve2([[C[0]-B[0], C[1]-B[1]], [C[0]-A[0], C[1]-A[1]]], (dot(A, sub(C, B)), dot(B, sub(C, A))))
    N = circum(mul(mp.mpf(1)/2, add(A, B)), mul(mp.mpf(1)/2, add(B, C)), mul(mp.mpf(1)/2, add(A, C)))
    def ang(P_, Q_, R_): u = sub(Q_, P_); w = sub(R_, P_); return mp.degrees(mp.atan2(abs(cross(u, w)), dot(u, w)))
    big = max(ang(A, B, C), ang(B, A, C), ang(C, A, B))
    return dict(pts=[[f(x), f(y)] for x, y in P], alt=alt, med=med, bis=bis, G=pt(G), I=pt(I), O=pt(O), H=pt(H), N=pt(N), dGO=f(dist(G, O)), dGH=f(dist(G, H)), dOH=f(dist(O, H)), big=f(big))
rows = []
def rand_pts(kind):
    while True:
        sc = 10 ** R.uniform(-2, 3); off = [R.uniform(-1000, 1000) * R.choice([0, 1]), R.uniform(-1000, 1000) * R.choice([0, 1])]
        if kind == 'right':
            a, b = sc, sc * 10 ** R.uniform(-0.6, 0.6); th = R.uniform(0, 6.28); c, s_ = mp.cos(th), mp.sin(th)
            raw = [(0, 0), (a, 0), (0, b)]; raw = [(x*c - y*s_, x*s_ + y*c) for x, y in raw]
        elif kind == 'obtuse':
            raw = [(0, 0), (sc, 0), (-sc * R.uniform(0.2, 1.5), sc * R.uniform(0.3, 1.0))]
        else:
            raw = [(R.uniform(-1, 1) * sc, R.uniform(-1, 1) * sc) for _ in range(3)]
        pts = [[sig(off[0] + float(x)), sig(off[1] + float(y))] for x, y in raw]
        P = [(mp.mpf(a), mp.mpf(b)) for a, b in pts]
        cr = abs(cross(sub(P[1], P[0]), sub(P[2], P[0]))); mx = max(dist(P[0], P[1]), dist(P[1], P[2]), dist(P[0], P[2]))
        if cr > mp.mpf('0.05') * mx * mx / 2 * 0.1: return pts
for k in range(90):
    kind = ['random', 'right', 'obtuse'][k % 3]; rows.append(build(rand_pts(kind)))
# named: 3-4-5 with the right angle at A, an equilateral on points close to exact, an isosceles
rows.append(build([[0, 0], [4, 0], [0, 3]])); rows.append(build([[1, 2], [5, 3], [3, 7]])); rows.append(build([[0, 0], [6, 0], [3, 9]]))
rows.append(build([[0, 0], [10, 0], [5, 8.66025]]))
json.dump(dict(rows=rows), open('tests/cevian_vectors.json', 'w'))
print(len(rows), 'rows;', sum(1 for r in rows if not all(r['alt'][k]['inside'] for k in 'ABC')), 'with an altitude foot outside or on the side line ends')
