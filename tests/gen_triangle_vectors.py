"""Independent vectors for the Triangle Calculator (tools/triangle_engine.js), Mode 01 Universal Triangle Solver and the properties used by Modes 02 to 07.
Written without the engine. The engine solves with the law of cosines, the law of sines and Kahan's Heron formula. These vectors never use any of those:
every case is rebuilt as three vertex coordinates in 50-digit mpmath from the typed values alone, then every property is read from the coordinates.
  SSS  circle intersection (x = (a^2 + c^2 - b^2) / 2a, y = sqrt(c^2 - x^2))
  SAS  the two sides laid out from one vertex at the included angle (cos, sin of the angle)
  ASA / AAS  the side laid on the x axis and the two end rays intersected with a 2x2 linear solve
  SSA  the ray at the known angle meets the circle of radius x: t^2 - 2 y cos X t + (y^2 - x^2) = 0, one triangle per positive root
Properties from coordinates: sides are point distances, angles are atan2(|cross|, dot), area is |cross| / 2, a height is the distance from the vertex to the opposite line,
a median is the distance to the midpoint, an angle bisector runs to the point that divides the opposite side in the ratio of the adjacent sides, the incentre is the
side-weighted mean and r its distance to a side, the circumcentre and orthocentre are 2x2 linear solves (perpendicular bisectors, altitudes), R is the distance from the
circumcentre to a vertex, an exradius is the distance from an excentre to the side line, the nine-point centre is the circumcentre of the medial triangle.
Row of V.solve: { cfg, unit, in: {a,b,c,A,B,C subset typed}, sols: [ {a,b,c,A,B,C (radians), area, ha,hb,hc, ma,mb,mc, la,lb,lc, r, R, ra,rb,rc, G,I,O,H,N (x,y in the engine frame: B at the origin, C on +x, A above), Nr} ] }
V.none: SSA inputs with no triangle (the quadratic has no positive root).
The engine frame is reached from the coordinates by one rigid motion (B to the origin, C onto +x, reflection if A is below the axis), so centres can be compared.
Run: python3 tests/gen_triangle_vectors.py -> tests/triangle_vectors.json"""
import json, random
import mpmath as mp
mp.mp.dps = 50
R = random.Random(20261127)
PI = mp.pi

def sig(x, n=6):
    return float(mp.nstr(mp.mpf(x), n))

def dist(p, q): return mp.sqrt((p[0]-q[0])**2 + (p[1]-q[1])**2)
def cross(u, v): return u[0]*v[1] - u[1]*v[0]
def dot(u, v): return u[0]*v[0] + u[1]*v[1]
def sub(p, q): return (p[0]-q[0], p[1]-q[1])
def add(p, q): return (p[0]+q[0], p[1]+q[1])
def mul(k, p): return (k*p[0], k*p[1])
def mid(p, q): return ((p[0]+q[0])/2, (p[1]+q[1])/2)
def dline(p, a, b): return abs(cross(sub(b, a), sub(p, a))) / dist(a, b)

def solve2(m, v):
    d = m[0][0]*m[1][1] - m[0][1]*m[1][0]
    return ((v[0]*m[1][1] - m[0][1]*v[1]) / d, (m[0][0]*v[1] - v[0]*m[1][0]) / d)

def circum(p, q, r):
    # perpendicular bisector equations: 2 (q-p).O = |q|^2-|p|^2 ; 2 (r-p).O = |r|^2-|p|^2
    m = [[2*(q[0]-p[0]), 2*(q[1]-p[1])], [2*(r[0]-p[0]), 2*(r[1]-p[1])]]
    v = (dot(q, q)-dot(p, p), dot(r, r)-dot(p, p))
    return solve2(m, v)

def frame(V):
    """rigid motion so that B (V[1]) is the origin, C (V[2]) on +x, A (V[0]) above the axis"""
    B, C, A = V[1], V[2], V[0]
    d = sub(C, B); L = dist(B, C); ux = (d[0]/L, d[1]/L); uy = (-ux[1], ux[0])
    out = []
    for P in (A, B, C):
        q = sub(P, B); out.append((dot(q, ux), dot(q, uy)))
    if out[0][1] < 0: out = [(p[0], -p[1]) for p in out]
    return out

def props(V):
    A, B, C = frame(V)
    a = dist(B, C); b = dist(A, C); c = dist(A, B)
    ang = lambda P, Q, S_: mp.atan2(abs(cross(sub(Q, P), sub(S_, P))), dot(sub(Q, P), sub(S_, P)))
    TA, TB, TC = ang(A, B, C), ang(B, A, C), ang(C, A, B)
    area = abs(cross(sub(B, A), sub(C, A))) / 2
    ha, hb, hc = dline(A, B, C), dline(B, A, C), dline(C, A, B)
    ma, mb, mc = dist(A, mid(B, C)), dist(B, mid(A, C)), dist(C, mid(A, B))
    D = mul(1/(b+c), add(mul(b, B), mul(c, C))); E = mul(1/(a+c), add(mul(a, A), mul(c, C))); F = mul(1/(a+b), add(mul(a, A), mul(b, B)))
    la, lb, lc = dist(A, D), dist(B, E), dist(C, F)
    I = mul(1/(a+b+c), add(add(mul(a, A), mul(b, B)), mul(c, C)))
    r = dline(I, B, C); assert abs(r - dline(I, A, C)) < mp.mpf(10)**-40 * (1+r)
    O = circum(A, B, C); Rr = dist(O, A)
    # orthocentre: (H-A).(C-B)=0 and (H-B).(C-A)=0
    H = solve2([[C[0]-B[0], C[1]-B[1]], [C[0]-A[0], C[1]-A[1]]], (dot(A, sub(C, B)), dot(B, sub(C, A))))
    JA = mul(1/(-a+b+c), add(add(mul(-a, A), mul(b, B)), mul(c, C)))
    JB = mul(1/(a-b+c), add(add(mul(a, A), mul(-b, B)), mul(c, C)))
    JC = mul(1/(a+b-c), add(add(mul(a, A), mul(b, B)), mul(-c, C)))
    ra, rb, rc = dline(JA, B, C), dline(JB, A, C), dline(JC, A, B)
    G = mul(mp.mpf(1)/3, add(add(A, B), C))
    Mab, Mbc, Mac = mid(A, B), mid(B, C), mid(A, C)
    N = circum(Mab, Mbc, Mac); Nr = dist(N, Mab)
    f = lambda x: float(x)
    pt = lambda p: [f(p[0]), f(p[1])]
    return dict(a=f(a), b=f(b), c=f(c), A=f(TA), B=f(TB), C=f(TC), area=f(area), ha=f(ha), hb=f(hb), hc=f(hc), ma=f(ma), mb=f(mb), mc=f(mc),
                la=f(la), lb=f(lb), lc=f(lc), r=f(r), R=f(Rr), ra=f(ra), rb=f(rb), rc=f(rc), G=pt(G), I=pt(I), O=pt(O), H=pt(H), N=pt(N), Nr=f(Nr))

# ---- build coordinates from typed values (the independent solvers) ----
def v_sss(a, b, c):
    a, b, c = map(mp.mpf, (a, b, c))
    B = (mp.mpf(0), mp.mpf(0)); C = (a, mp.mpf(0)); x = (a*a + c*c - b*b) / (2*a); y = mp.sqrt(c*c - x*x)
    return [(x, y), B, C]

def v_sas(sides, R_, p, q, r):
    """sides: the two typed side values (index p, q); R_ included angle in radians (mp); returns V[0..2] by label"""
    sp, sq = mp.mpf(sides[0]), mp.mpf(sides[1])
    O0 = (mp.mpf(0), mp.mpf(0)); P1 = (sp, mp.mpf(0)); P2 = (sq*mp.cos(R_), sq*mp.sin(R_))
    V = [None]*3; V[r] = O0; V[q] = P1; V[p] = P2
    return V

def v_angles(ang, i, s):
    """all three angles (mp, radians) and side s_i on side index i"""
    j, k = [t for t in range(3) if t != i]
    Vj = (mp.mpf(0), mp.mpf(0)); Vk = (mp.mpf(s), mp.mpf(0))
    # ray from Vj at angle ang[j]; ray from Vk at angle pi - ang[k]
    m = [[mp.cos(ang[j]), mp.cos(ang[k])], [mp.sin(ang[j]), -mp.sin(ang[k])]]
    t, u = solve2(m, (Vk[0], Vk[1]))
    Vi = (t*mp.cos(ang[j]), t*mp.sin(ang[j]))
    V = [None]*3; V[i] = Vi; V[j] = Vj; V[k] = Vk
    return V

def v_ssa(x, y, X, ix, iy, iz):
    """returns list of V (0, 1 or 2 triangles) from the quadratic; side x opposite angle X at vertex ix, side y opposite vertex iy"""
    x, y = mp.mpf(x), mp.mpf(y)
    b = -2*y*mp.cos(X); c = y*y - x*x; disc = b*b - 4*c
    if abs(disc) < mp.mpf(10)**-30: disc = mp.mpf(0)      # an exact tangent (right angle): one root
    if disc < 0: return [], disc
    roots = []
    if disc == 0: roots = [-b/2]
    else:
        s = mp.sqrt(disc); roots = [(-b - s)/2, (-b + s)/2]
    out = []
    for t in roots:
        if t > 0:
            Vx = (mp.mpf(0), mp.mpf(0)); Viz = (y, mp.mpf(0)); Viy = (t*mp.cos(X), t*mp.sin(X))
            V = [None]*3; V[ix] = Vx; V[iz] = Viz; V[iy] = Viy
            out.append(V)
    return out, disc

LET = 'abc'; ANGL = 'ABC'
def rand_tri():
    """a random triangle (three internal angles 4 to 160 degrees) and a scale, returned as (angles rad mp, sides mp)"""
    while True:
        A = R.uniform(4, 160); B = R.uniform(4, 160); C = 180 - A - B
        if 4 <= C <= 160: break
    sc = 10 ** R.uniform(-3, 4)
    ar = [mp.radians(mp.mpf(A)), mp.radians(mp.mpf(B)), mp.radians(mp.mpf(C))]
    sides = [sc*mp.sin(t)/mp.sin(ar[2]) for t in ar]       # only used to choose the typed numbers
    return ar, sides

def ang_text(v, unit):
    """typed angle in the chosen unit, rounded to 7 significant digits"""
    return sig(v if unit == 'rad' else mp.degrees(v), 7)

rows = []
def add_row(cfg, unit, typed, sols):
    rows.append(dict(cfg=cfg, unit=unit, inp=typed, sols=[props(V) for V in sols]))

def to_rad(v, unit): return mp.mpf(v) if unit == 'rad' else mp.radians(mp.mpf(v))

N_PER = 40
for k in range(N_PER):
    ar, sides = rand_tri(); unit = 'deg' if k % 2 == 0 else 'rad'
    # SSS
    s3 = [sig(s) for s in sides]; add_row('SSS', unit, dict(zip('abc', s3)), [v_sss(*s3)])
    # SAS: random pair of sides, the included angle is the angle with the third index
    r = R.randrange(3); p, q = [t for t in range(3) if t != r]
    sp, sq = sig(sides[p]), sig(sides[q]); at = ang_text(ar[r], unit)
    add_row('SAS', unit, {LET[p]: sp, LET[q]: sq, ANGL[r]: at}, [v_sas((sp, sq), to_rad(at, unit), p, q, r)])
    # ASA: the side with the two other angles
    i = R.randrange(3); j, kk = [t for t in range(3) if t != i]
    aj, ak = ang_text(ar[j], unit), ang_text(ar[kk], unit); si = sig(sides[i])
    angs = [None]*3; angs[j] = to_rad(aj, unit); angs[kk] = to_rad(ak, unit); angs[i] = PI - angs[j] - angs[kk]
    add_row('ASA', unit, {LET[i]: si, ANGL[j]: aj, ANGL[kk]: ak}, [v_angles(angs, i, si)])
    # AAS: side i with the angle opposite it (i) and one other angle
    i = R.randrange(3); o = R.choice([t for t in range(3) if t != i]); third = 3 - i - o
    ai, ao = ang_text(ar[i], unit), ang_text(ar[o], unit); si = sig(sides[i])
    angs = [None]*3; angs[i] = to_rad(ai, unit); angs[o] = to_rad(ao, unit); angs[third] = PI - angs[i] - angs[o]
    add_row('AAS', unit, {LET[i]: si, ANGL[i]: ai, ANGL[o]: ao}, [v_angles(angs, i, si)])

# SSA: random x, y, X until the root count is clear (margin) and record it
def ssa_cases(n_one, n_two, n_none):
    got = {1: 0, 2: 0, 0: 0}; want = {1: n_one, 2: n_two, 0: n_none}
    while any(got[c] < want[c] for c in got):
        unit = R.choice(['deg', 'rad']); X = mp.radians(mp.mpf(R.uniform(3, 170)))
        ix = R.randrange(3); iy = R.choice([t for t in range(3) if t != ix]); iz = 3 - ix - iy
        y = sig(10 ** R.uniform(-2, 3)); x = sig(mp.mpf(y) * 10 ** R.uniform(-0.9, 0.7))
        Xt = ang_text(X, unit); Xm = to_rad(Xt, unit)
        sols, disc = v_ssa(x, y, Xm, ix, iy, iz)
        n = len(sols)
        # keep away from a tangent (discriminant near zero) and from a root near zero
        if disc != 0 and abs(disc) < mp.mpf(10)**-3 * (mp.mpf(y)**2 + mp.mpf(x)**2): continue
        if got[n] >= want[n]: continue
        got[n] += 1
        typed = {LET[ix]: x, LET[iy]: y, ANGL[ix]: Xt}
        if n == 0: none_rows.append(dict(unit=unit, inp=typed))
        else: add_row('SSA', unit, typed, sols)

none_rows = []
ssa_cases(30, 30, 12)

# named cases (inputs chosen by hand, expected still from the coordinate route)
def named(cfg, typed, unit='deg'):
    ks = typed
    if cfg == 'SSS': add_row('SSS', unit, typed, [v_sss(typed['a'], typed['b'], typed['c'])])
named_sss = [dict(a=3, b=4, c=5), dict(a=5, b=5, c=5), dict(a=5, b=6, c=7), dict(a=10, b=10, c=10), dict(a=1, b=1, c=1e-8), dict(a=1e-6, b=1.5e-6, c=2e-6),
             dict(a=1e6, b=1.2e6, c=2e6), dict(a=1, b=1, c=1.999999), dict(a=2, b=3, c=4), dict(a=13, b=14, c=15), dict(a=1e-3, b=1e3, c=1e3)]
for t in named_sss: named('SSS', t)
# SAS 7, 9, 60 degrees (c = sqrt 67); a tiny included angle; an obtuse included angle
add_row('SAS', 'deg', dict(a=7, b=9, C=60), [v_sas((7, 9), mp.radians(60), 0, 1, 2)])
add_row('SAS', 'deg', dict(a=1, b=1, C=1e-6), [v_sas((1, 1), mp.radians(mp.mpf('1e-6')), 0, 1, 2)])
add_row('SAS', 'deg', dict(a=3, b=4, C=90), [v_sas((3, 4), mp.radians(90), 0, 1, 2)])
add_row('SAS', 'deg', dict(b=5, c=8, A=170), [v_sas((5, 8), mp.radians(170), 1, 2, 0)])
# ASA 50, 60, side c = 10 (A, B at the ends of c); AAS; 30-60-90 and 45-45-90
angs = [mp.radians(50), mp.radians(60), mp.radians(70)]; add_row('ASA', 'deg', dict(c=10, A=50, B=60), [v_angles(angs, 2, 10)])
angs = [mp.radians(50), mp.radians(60), mp.radians(70)]; add_row('AAS', 'deg', dict(a=10, A=50, B=60), [v_angles(angs, 0, 10)])
angs = [mp.radians(30), mp.radians(60), mp.radians(90)]; add_row('AAS', 'deg', dict(a=1, A=30, B=60), [v_angles(angs, 0, 1)])
angs = [mp.radians(45), mp.radians(45), mp.radians(90)]; add_row('ASA', 'deg', dict(c=1, A=45, B=45), [v_angles(angs, 2, 1)])
angs = [mp.radians(179.9), mp.radians(0.05), mp.radians(0.05)]; add_row('ASA', 'deg', dict(a=1, B=0.05, C=0.05), [v_angles(angs, 0, 1)])
# SSA named: a = 10, b = 12, A = 30 (two), right-angle tangent a = 5, b = 10, A = 30 (one), a = 4, b = 10, A = 30 (none), a = 12, b = 10, A = 30 (one)
for typed, ix, iy, iz in [(dict(a=10, b=12, A=30), 0, 1, 2), (dict(a=12, b=10, A=30), 0, 1, 2), (dict(a=12, b=10, A=130), 0, 1, 2), (dict(a=7, b=7, A=40), 0, 1, 2)]:
    sols, d = v_ssa(typed[LET[ix]], typed[LET[iy]], mp.radians(typed['A']), ix, iy, iz); add_row('SSA', 'deg', typed, sols)
none_rows.append(dict(unit='deg', inp=dict(a=4, b=10, A=30)))
tangent = dict(inp=dict(a=5, b=10, A=30), unit='deg')       # exact right-angle case: sin B = 1 within 1e-12
sols, d = v_ssa(5, 10, mp.radians(30), 0, 1, 2); assert len(sols) == 1
add_row('SSA', 'deg', tangent['inp'], sols)

out = dict(solve=rows, none=none_rows)
json.dump(out, open('tests/triangle_vectors.json', 'w'))
print(len(rows), 'solve rows,', len(none_rows), 'no-solution rows;', sum(1 for r in rows if r['cfg'] == 'SSA' and len(r['sols']) == 2), 'two-solution SSA rows')
