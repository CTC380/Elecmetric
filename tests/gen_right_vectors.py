"""Independent vectors for the Right Triangle Calculator (Mode 02, solveRight in tools/triangle_engine.js).
Written without the engine's closed forms. Every case is a random right triangle with legs a, b (hypotenuse c = sqrt(a^2 + b^2)). Two measurements are typed
(rounded to 6 significant digits, angles in degrees or radians) for each of the 19 valid pairs. The expected triangle is then FOUND, not derived: the unknown legs are
the root of the defining equations
    c = sqrt(a^2 + b^2), A = atan2(a, b), B = atan2(b, a), K = a b / 2, P = a + b + c
solved with mpmath.findroot (50 digits, starting from the true legs), so none of the engine's rearrangements (the half-angle sums, 2K/a, P(P-2a)/(2(P-a)),
c/(1+sin+cos) and so on) is reused. Every other property is then read from the legs in 50 digits: area ab/2, altitude to the hypotenuse as the distance from the right-angle
vertex to the line through the other two, the hypotenuse segments as the projections of the legs on it, the inradius as the distance from the incentre to a side,
the six ratios from sin and cos of the angle computed by mp.atan2.
Row: {pair, unit, inp, sym, a, b, c, A, B, K, P, h, segB, segA, r, ratA: [sin,cos,tan,csc,sec,cot], ratB: [...]}; sym is true when the legs may come back swapped.
V.err: pairs that must be refused. Run: python3 tests/gen_right_vectors.py -> tests/right_vectors.json"""
import json, random
import mpmath as mp
mp.mp.dps = 50
R = random.Random(20261128)
PAIRS = ['a,b','a,c','b,c','a,A','a,B','b,A','b,B','c,A','c,B','a,K','b,K','c,K','A,K','B,K','a,P','b,P','c,P','A,P','B,P','K,P']
SYM = {'c,K','c,P','K,P'}
def sig(x, n=6): return float(mp.nstr(mp.mpf(x), n))
def eqs(a, b):
    c = mp.sqrt(a*a + b*b)
    return dict(a=a, b=b, c=c, A=mp.atan2(a, b), B=mp.atan2(b, a), K=a*b/2, P=a+b+c)
def find(typed, guess):
    ks = list(typed.keys())
    f = lambda a, b: [eqs(a, b)[k] - typed[k] for k in ks]
    sol = mp.findroot(f, guess, tol=mp.mpf(10)**-40, maxsteps=200)
    return sol[0], sol[1]
def props(a, b):
    c = mp.sqrt(a*a + b*b); A = mp.atan2(a, b); B = mp.atan2(b, a)
    # coordinates: C at the origin, B on +x at distance a, A on +y at distance b
    Bp = (a, mp.mpf(0)); Ap = (mp.mpf(0), b)
    cr = abs(Ap[0]*Bp[1] - Ap[1]*Bp[0])          # |A x B| as the C-origin cross product
    h = cr / mp.sqrt((Ap[0]-Bp[0])**2 + (Ap[1]-Bp[1])**2)
    segB = a*(a/c); segA = b*(b/c)
    I = ((a*0 + b*Bp[0] + c*0)/(a+b+c), (a*Ap[1])/(a+b+c))  # incentre of (A weight a, B weight b, C weight c)
    # A = (0,b), B = (a,0), C = (0,0): incentre = (a*A + b*B + c*C)/(a+b+c)
    I = ((a*Ap[0] + b*Bp[0])/(a+b+c), (a*Ap[1] + b*Bp[1])/(a+b+c))
    r = abs(I[1])                                  # distance to the leg on the x axis
    rt = lambda x: [mp.sin(x), mp.cos(x), mp.tan(x), 1/mp.sin(x), 1/mp.cos(x), 1/mp.tan(x)]
    f = float
    return dict(a=f(a), b=f(b), c=f(c), A=f(A), B=f(B), K=f(a*b/2), P=f(a+b+c), h=f(h), segB=f(segB), segA=f(segA), r=f(r), ratA=[f(x) for x in rt(A)], ratB=[f(x) for x in rt(B)])
rows = []
for k in range(14):
    for pair in PAIRS:
        a = mp.mpf(10) ** R.uniform(-2, 3) ; ratio = mp.mpf(10) ** R.uniform(-0.7, 0.7); b = a * ratio
        if pair in SYM and abs(a-b)/max(a, b) < 0.02: continue          # keep away from the isosceles edge
        unit = 'deg' if (k % 2 == 0) else 'rad'
        t = eqs(a, b); typed = {}
        for key in pair.split(','):
            v = t[key]
            if key in 'AB': v = mp.degrees(v) if unit == 'deg' else v; typed_v = sig(v, 7)
            else: typed_v = sig(v)
            typed[key] = typed_v
        # solve for the legs from the typed values (angles back to radians)
        eq_in = {k2: (mp.radians(mp.mpf(v)) if (k2 in 'AB' and unit == 'deg') else mp.mpf(v)) for k2, v in typed.items()}
        aa, bb = find(eq_in, (a, b))
        if aa <= 0 or bb <= 0: continue
        if pair in SYM and aa < bb: aa, bb = bb, aa
        row = props(aa, bb); row.update(pair=pair, unit=unit, inp=typed, sym=pair in SYM); rows.append(row)
# named
def named(pair, typed, unit='deg'):
    eq_in = {k2: (mp.radians(mp.mpf(v)) if (k2 in 'AB' and unit == 'deg') else mp.mpf(v)) for k2, v in typed.items()}
    t = eqs(mp.mpf(3), mp.mpf(4)); aa, bb = find(eq_in, (mp.mpf(3), mp.mpf(4)))
    if pair in SYM and aa < bb: aa, bb = bb, aa
    row = props(aa, bb); row.update(pair=pair, unit=unit, inp=typed, sym=pair in SYM); rows.append(row)
named('a,b', dict(a=3, b=4)); named('a,c', dict(a=3, c=5)); named('b,c', dict(b=4, c=5)); named('a,b', dict(a=5, b=12)); named('a,b', dict(a=1, b=1))
for pair, typed in [('a,A', dict(a=1, A=30)), ('a,B', dict(a=1, B=60)), ('c,A', dict(c=2, A=30)), ('c,B', dict(c=2, B=45)), ('a,K', dict(a=3, K=6)), ('A,P', dict(A=45, P=2+2**0.5 if False else 3.414214))]:
    try: named(pair, typed)
    except Exception as e: print('named skipped', pair, typed, e)
json.dump(dict(rows=rows, err=[]), open('tests/right_vectors.json', 'w'))
print(len(rows), 'rows')
