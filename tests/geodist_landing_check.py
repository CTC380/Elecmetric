#!/usr/bin/env python3
"""Independent verification of tools/geodist_engine.js (ellipsoidal inverse geodesic) on WGS84, by two routes that share no code or formulas with it:
 1. LANDING: integrate the geodesic differential equations d(phi)/ds = cos(a)/M, d(lambda)/ds = sin(a)/(N cos phi), d(a)/ds = sin(a) tan(phi)/N
    (scipy DOP853, rtol 1e-13) from point 1 with the engine's initial azimuth for the engine's distance; the end must be point 2 with the engine's final azimuth.
 2. VINCENTY: Vincenty's (1975) iterative inverse, a different algorithm, must give the same distance (it fails to converge very near antipodal points, which are skipped).
Run: python3 tests/geodist_landing_check.py   (needs node and scipy)"""
import json, math, subprocess, os, sys
import numpy as np
from scipy.integrate import solve_ivp
here = os.path.dirname(os.path.abspath(__file__))
dump = json.loads(subprocess.check_output(['node', os.path.join(here, 'geodist_dump.js')]))
A = 6378137.0; F = 1 / 298.257223563; B = A * (1 - F); E2 = F * (2 - F)
def rhs(s, y):
    phi, lam, al = y
    W = math.sqrt(1 - E2 * math.sin(phi) ** 2); N = A / W; M = A * (1 - E2) / W ** 3
    return [math.cos(al) / M, math.sin(al) / (N * math.cos(phi)), math.sin(al) * math.tan(phi) / N]
def wrap(x):
    y = (x + math.pi) % (2 * math.pi) - math.pi
    return y
def vincenty(p):
    la1, lo1, la2, lo2 = [math.radians(x) for x in p]
    U1 = math.atan((1 - F) * math.tan(la1)); U2 = math.atan((1 - F) * math.tan(la2)); L = wrap(lo2 - lo1); lam = L
    for _ in range(2000):
        sl, cl = math.sin(lam), math.cos(lam)
        ss = math.hypot(math.cos(U2) * sl, math.cos(U1) * math.sin(U2) - math.sin(U1) * math.cos(U2) * cl)
        if ss == 0: return 0.0
        cs = math.sin(U1) * math.sin(U2) + math.cos(U1) * math.cos(U2) * cl; sig = math.atan2(ss, cs)
        sa = math.cos(U1) * math.cos(U2) * sl / ss; c2a = 1 - sa * sa
        c2sm = cs - 2 * math.sin(U1) * math.sin(U2) / c2a if c2a != 0 else 0
        C = F / 16 * c2a * (4 + F * (4 - 3 * c2a)); lp = lam
        lam = L + (1 - C) * F * sa * (sig + C * ss * (c2sm + C * cs * (-1 + 2 * c2sm ** 2)))
        if abs(lam - lp) < 1e-13: break
    else: return None
    u2 = c2a * (A * A - B * B) / (B * B)
    A1 = 1 + u2 / 16384 * (4096 + u2 * (-768 + u2 * (320 - 175 * u2))); B1 = u2 / 1024 * (256 + u2 * (-128 + u2 * (74 - 47 * u2)))
    ds = B1 * ss * (c2sm + B1 / 4 * (cs * (-1 + 2 * c2sm ** 2) - B1 / 6 * c2sm * (-3 + 4 * ss ** 2) * (-3 + 4 * c2sm ** 2)))
    return B * A1 * (sig - ds)
bad = 0; nl = nv = 0; worst_pos = 0; worst_az = 0; worst_v = 0
for d in dump:
    p, s, a1, a2 = d['p'], d['s'], d['a1'], d['a2']
    if s == 0: continue
    la1, lo1, la2, lo2 = [math.radians(x) for x in p]
    if abs(math.degrees(la1)) < 89.99 and abs(math.degrees(la2)) < 89.99:
        sol = solve_ivp(rhs, [0, s], [la1, lo1, math.radians(a1)], method='DOP853', rtol=1e-13, atol=1e-15)
        phi, lam, al = sol.y[:, -1]
        maxlat = np.max(np.abs(sol.y[0]))
        if maxlat < math.radians(89.5):
            err = math.hypot((phi - la2) * A, wrap(lam - lo2) * A * math.cos(la2)); eaz = abs(wrap(al - math.radians(a2))) * 180 / math.pi
            nl += 1; worst_pos = max(worst_pos, err); worst_az = max(worst_az, eaz)
            if err > 1e-6 or eaz > 1e-8: bad += 1; print('LANDING FAIL', p, 'pos err m', err, 'az err deg', eaz)
    v = vincenty(p)
    if v is not None and abs(math.degrees(wrap(lo2 - lo1))) < 179.0:
        nv += 1; worst_v = max(worst_v, abs(v - s))
        if abs(v - s) > 2e-3: bad += 1; print('VINCENTY FAIL', p, v, s)
print('landing: %d geodesics, worst end-point error %.2e m, worst azimuth error %.2e deg; Vincenty: %d comparisons, worst difference %.2e m' % (nl, worst_pos, worst_az, nv, worst_v))
print('FAILED' if bad else 'geodist landing and Vincenty checks passed'); sys.exit(1 if bad else 0)
