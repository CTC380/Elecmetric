#!/usr/bin/env python3
"""Independent reference vectors for tools/geodist_engine.js (Distance Platform, Mode 03, GPS & Geographical Distance).
Sphere distances and bearings: mpmath at 50 digits (haversine via asin, bearing via atan2, a different expression from the engine's).
Meridian arcs: mpmath quadrature of the meridional radius of curvature M(phi) on WGS84. Equatorial arcs: a * delta-lambda.
Coordinate parser expectations are computed with fractions.Fraction."""
import json, random
from fractions import Fraction
from mpmath import mp, mpf, sin, cos, asin, atan2, sqrt, pi, quad, radians, degrees
mp.dps = 50
random.seed(20261129)
A = mpf(6378137); F = 1 / mpf('298.257223563'); E2 = F * (2 - F)
def hav(lat1, lon1, lat2, lon2, R):
    p1, p2, dl = radians(mpf(lat1)), radians(mpf(lat2)), radians(mpf(lon2) - mpf(lon1))
    dp = p2 - p1
    a = sin(dp / 2) ** 2 + cos(p1) * cos(p2) * sin(dl / 2) ** 2
    return 2 * R * asin(sqrt(a)), 2 * asin(sqrt(a))
def bearing(lat1, lon1, lat2, lon2):
    p1, p2, dl = radians(mpf(lat1)), radians(mpf(lat2)), radians(mpf(lon2) - mpf(lon1))
    y = sin(dl) * cos(p2); x = cos(p1) * sin(p2) - sin(p1) * cos(p2) * cos(dl)
    return float(degrees(atan2(y, x)) % 360)
def wrap(x):
    y = x % 360
    return y - 360 if y > 180 else y
sph = []
def add_sph(la1, lo1, la2, lo2, R=6371008.8):
    d, c = hav(la1, lo1, la2, lo2, mpf(R))
    same = (la1 == la2 and wrap(lo2 - lo1) == 0)
    sph.append({'p': [la1, lo1, la2, lo2], 'R': R, 'd': float(d), 'c': float(c), 'init': None if same else bearing(la1, lo1, la2, lo2),
                'fin': None if same else (bearing(la2, lo2, la1, lo1) + 180) % 360})
for _ in range(220):
    add_sph(round(random.uniform(-90, 90), 6), round(random.uniform(-180, 180), 6), round(random.uniform(-90, 90), 6), round(random.uniform(-180, 180), 6), random.choice([6371008.8, 6378137, 6356752.314245, 6371007.2, 3389500]))
for p in [(0, 0, 0, 0), (10, 20, 10, 20), (0, 0, 0, 180), (90, 0, -90, 0), (0, 179.9, 0, -179.9), (51.5, -0.12, 40.7, -74.0), (28.6139, 77.2090, 19.0760, 72.8777), (-33.87, 151.21, 51.5, -0.12), (89.9999, 10, 89.9999, 190), (0.000001, 0.000001, 0, 0), (45, 180, 45, -180), (-45, 0, 45, 180)]:
    add_sph(*p)
def M(phi):
    return A * (1 - E2) / (1 - E2 * sin(phi) ** 2) ** mpf('1.5')
mer = []
for _ in range(40):
    la1 = round(random.uniform(-90, 90), 5); la2 = round(random.uniform(-90, 90), 5)
    lon = round(random.uniform(-180, 180), 4)
    s = abs(quad(M, [radians(mpf(la1)), radians(mpf(la2))]))
    mer.append({'p': [la1, lon, la2, lon], 's': float(s)})
mer.append({'p': [0, 10, 90, 10], 's': float(quad(M, [0, pi / 2]))})
mer.append({'p': [-90, 0, 90, 0], 's': float(2 * quad(M, [0, pi / 2]))})
eq = []
for _ in range(25):
    lo1 = round(random.uniform(-180, 180), 4); d = round(random.uniform(0.0001, 179.3), 4)
    lo2 = wrap(lo1 + d) if random.random() < .5 else wrap(lo1 - d)
    eq.append({'p': [0, lo1, 0, lo2], 's': float(A * radians(mpf(d)))})
pairs = []
for _ in range(220): pairs.append([round(random.uniform(-85, 85), 6), round(random.uniform(-180, 180), 6), round(random.uniform(-85, 85), 6), round(random.uniform(-180, 180), 6)])
for _ in range(60):  # short and medium
    la = round(random.uniform(-80, 80), 6); lo = round(random.uniform(-180, 180), 6)
    pairs.append([la, lo, round(la + random.uniform(-0.05, 0.05), 7), round(wrap(lo + random.uniform(-0.05, 0.05)), 7)])
for _ in range(30):  # near antipodal
    la = round(random.uniform(-60, 60), 5); lo = round(random.uniform(-180, 180), 5)
    pairs.append([la, lo, round(-la + random.uniform(-1.5, 1.5), 5), round(wrap(lo + 180 + random.uniform(-3, 3)), 5)])
pairs += [[0.5, 0, 0.5, 10], [-0.5, 170, -0.5, -170], [0, 0, 0.0001, 0.0001], [60, 0, 60, 120], [-60, 30, -60, -150], [10, 0, -10, 170], [89, 0, 89, 179], [-89, 0, -89, 179], [1e-7, 0, 0, 90], [0, 0, 10, 0.1], [45, 45, 45, 45.0001], [0, 0, 0, 179.9]]
def p(t): return Fraction(t)
parse = []
def pk(text, kind, deg=None, err=False):
    parse.append({'t': text, 'k': kind, 'deg': None if deg is None else float(deg), 'err': err})
pk('40.7128', 'lat', Fraction('40.7128')); pk('-74.0060', 'lon', Fraction('-74.0060')); pk('+12.5', 'lat', Fraction('12.5')); pk('0', 'lat', 0)
pk('40\u00b042\u203246\u2033N', 'lat', 40 + Fraction(42, 60) + Fraction(46, 3600)); pk('40\u00b0 42\u2032 46\u2033 N', 'lat', 40 + Fraction(42, 60) + Fraction(46, 3600)); pk('40 42 46 N', 'lat', 40 + Fraction(42, 60) + Fraction(46, 3600))
pk('N 40 42 46', 'lat', 40 + Fraction(42, 60) + Fraction(46, 3600)); pk("40d42m46s S", 'lat', -(40 + Fraction(42, 60) + Fraction(46, 3600))); pk('40:42:46', 'lat', 40 + Fraction(42, 60) + Fraction(46, 3600))
pk('74\u00b00\u203221.6\u2033W', 'lon', -(74 + Fraction('21.6') / 3600)); pk("74 0 21.6 W", 'lon', -(74 + Fraction('21.6') / 3600)); pk("-74 0 21.6", 'lon', -(74 + Fraction('21.6') / 3600))
pk('40 42.767', 'lat', 40 + Fraction('42.767') / 60); pk("40\u00b0 42.767' N", 'lat', 40 + Fraction('42.767') / 60); pk('12.5 S', 'lat', Fraction('-12.5')); pk('12.5 W', 'lon', Fraction('-12.5')); pk('E 12.5', 'lon', Fraction('12.5'))
pk("40''", 'lat', None, True)
pk('90', 'lat', 90); pk('-90', 'lat', -90); pk('180', 'lon', 180); pk('-180', 'lon', -180); pk('90 0 0 N', 'lat', 90); pk('90 0 0', 'lat', 90); pk('179 59 59.9999', 'lon', 179 + Fraction(59, 60) + Fraction('59.9999') / 3600)
for t, k in [('90.0001', 'lat'), ('-91', 'lat'), ('180.1', 'lon'), ('200', 'lon'), ('abc', 'lat'), ('40.7,5', 'lat'), ('12 E', 'lat'), ('12 N', 'lon'), ('-12 S', 'lat'), ('40 60 0', 'lat'), ('40 30 60', 'lat'), ('40.5 30', 'lat'), ('40 30.5 10', 'lat'), ('1 2 3 4', 'lat'), ('N 12 S', 'lat'), ('', 'lat'), ('-', 'lat'), ('.', 'lat'), ('1e5', 'lat'), ('40..5', 'lat'), ('--5', 'lat')]:
    pk(t, k, None, True)
json.dump({'sph': sph, 'mer': mer, 'eq': eq, 'pairs': pairs, 'parse': parse}, open('geodist_vectors.json', 'w'), ensure_ascii=False)
print(len(sph), 'sphere,', len(mer), 'meridian,', len(eq), 'equatorial,', len(pairs), 'pairs,', len(parse), 'parser cases')
